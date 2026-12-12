import { BusinessUnit, CatalogProduct, InvoiceItem, StockAdjustment } from '../types/idurarErp';

export interface CatalogSources {
  invoices?: { items?: InvoiceItem[]; status?: string }[];
  quotes?: { items?: InvoiceItem[] }[];
  salesOrders?: { items?: InvoiceItem[] }[];
  purchaseRequisitions?: { items?: InvoiceItem[] }[];
  purchaseOrders?: { items?: InvoiceItem[] }[];
  purchaseInvoices?: { items?: InvoiceItem[]; from_receipt?: boolean; status?: string }[];
}

interface Bucket {
  sku: string;
  name: string;
  bu: BusinessUnit;
  sellPrices: number[];
  buyPrices: number[];
}

function linesOf(docs: { items?: InvoiceItem[] }[] | undefined): InvoiceItem[] {
  return (docs || []).flatMap((doc) => doc.items || []);
}

export function deriveCatalog(sources: CatalogSources): CatalogProduct[] {
  const map = new Map<string, Bucket>();
  const remember = (item: InvoiceItem, side: 'sell' | 'buy') => {
    const sku = (item.sku || '').trim();
    if (!sku) return;
    const key = sku.toUpperCase();
    const current = map.get(key) || {
      sku,
      name: item.name || sku,
      bu: item.bu || 'MATERIAL',
      sellPrices: [],
      buyPrices: [],
    };
    if (item.name) current.name = item.name;
    if (item.bu) current.bu = item.bu;
    if (side === 'sell') current.sellPrices.push(Number(item.unit_price) || 0);
    else current.buyPrices.push(Number(item.unit_price) || 0);
    map.set(key, current);
  };

  for (const item of linesOf(sources.invoices)) remember(item, 'sell');
  for (const item of linesOf(sources.quotes)) remember(item, 'sell');
  for (const item of linesOf(sources.salesOrders)) remember(item, 'sell');
  for (const item of linesOf(sources.purchaseInvoices)) remember(item, 'buy');
  for (const item of linesOf(sources.purchaseOrders)) remember(item, 'buy');
  for (const item of linesOf(sources.purchaseRequisitions)) remember(item, 'buy');

  const last = (values: number[]) => (values.length ? values[values.length - 1] : 0);
  const now = new Date().toISOString();

  return Array.from(map.values())
    .map((bucket) => {
      const service = bucket.sku.toUpperCase().startsWith('SRV') || bucket.bu === 'SERVICE';
      return {
        id: `prd-${bucket.sku.toUpperCase()}`,
        sku: bucket.sku,
        name: bucket.name,
        category: service ? 'Jasa' : 'Material',
        description: '',
        uom: service ? 'layanan' : 'unit',
        item_type: service ? 'SERVICE' as const : 'MATERIAL' as const,
        business_unit: service ? 'SERVICE' as const : bucket.bu === 'COMMON' ? 'MATERIAL' as const : bucket.bu,
        purchase_price: last(bucket.buyPrices),
        sell_price: last(bucket.sellPrices),
        min_stock: 0,
        status: 'ACTIVE' as const,
        created_at: now,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id'));
}

export function skuIsReferenced(sku: string, sources: CatalogSources): boolean {
  const key = sku.trim().toUpperCase();
  const all = [
    ...linesOf(sources.invoices),
    ...linesOf(sources.quotes),
    ...linesOf(sources.salesOrders),
    ...linesOf(sources.purchaseRequisitions),
    ...linesOf(sources.purchaseOrders),
    ...linesOf(sources.purchaseInvoices),
  ];
  return all.some((item) => (item.sku || '').trim().toUpperCase() === key);
}

export function quantityMoved(sku: string, items: InvoiceItem[] | undefined): number {
  const key = sku.trim().toUpperCase();
  return (items || [])
    .filter((item) => (item.sku || '').trim().toUpperCase() === key)
    .reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
}

export function stockOnHand(
  product: CatalogProduct,
  sources: CatalogSources,
  adjustments: StockAdjustment[],
): number | null {
  if (product.item_type === 'SERVICE') return null;
  // Goods arrive by receipt (GRN on a PO) or by a bill entered without one; never both.
  const key = product.sku.trim().toUpperCase();
  const received = (sources.purchaseOrders || []).reduce(
    (sum, po) => sum + (po.items || []).filter((it) => (it.sku || '').trim().toUpperCase() === key).reduce((s, it) => s + (Number(it.received_qty) || 0), 0),
    0,
  );
  const inbound = received + (sources.purchaseInvoices || []).filter((doc) => !doc.from_receipt && doc.status !== 'CANCELLED').reduce(
    (sum, doc) => sum + quantityMoved(product.sku, doc.items),
    0,
  );
  const outbound = (sources.invoices || []).filter((doc) => doc.status !== 'CANCELLED').reduce(
    (sum, doc) => sum + quantityMoved(product.sku, doc.items),
    0,
  );
  const adjusted = adjustments
    .filter((row) => row.sku.trim().toUpperCase() === product.sku.trim().toUpperCase())
    .reduce((sum, row) => sum + (Number(row.qty_delta) || 0), 0);
  return inbound - outbound + adjusted;
}
