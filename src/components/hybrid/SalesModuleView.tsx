import React, { useState } from 'react';
import {
  FileText,
  ShoppingBag,
  Truck,
  BarChart3,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  Printer,
  ChevronRight,
  Filter,
  DollarSign,
  AlertCircle,
  Building,
} from 'lucide-react';
import { SalesOrder, Quote, Partner, BusinessUnit, SalesInvoice, CatalogProduct } from '../../types/idurarErp';
import { ProductPicker } from '../erp/ProductPicker';
import { ListView, StatusBadge, statusLabel } from '../erp/ListView';
import { salesOrderStatus, soInvoiceStatus } from '../../store/hybridErpStore';

// Status from the lines, so orders saved before delivery and billing were split still show correctly.
const liveStatus = (so: SalesOrder) => (so.status === 'CONFIRMED' || so.status === 'PARTIALLY_DELIVERED' || so.status === 'DELIVERED' || so.status === 'BILLED'
  ? salesOrderStatus(so.items)
  : so.status);
import { SalesOrderForm } from './SalesOrderForm';
import { ExportDropdown } from './ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

interface SalesModuleViewProps {
  activeSubmenu: string;
  products?: CatalogProduct[];
  salesOrders: SalesOrder[];
  quotes: Quote[];
  partners: Partner[];
  currencySymbol: string;
  onCreateSalesOrder: (payload: {
    customer_id: string;
    customer_name: string;
    order_date: string;
    delivery_date: string;
    division: string;
    department: string;
    project?: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
    notes?: string;
  }) => void;
  onDeliverOrder: (orderId: string, deliveryMap: Record<string, number>, doNumber: string) => void;
  onInvoiceOrder?: (orderId: string, qtyMap: Record<string, number>, date: string) => { ok: boolean; error?: string; number?: string };
  invoices?: SalesInvoice[];
}

export function SalesModuleView({
  activeSubmenu,
  products = [],
  salesOrders,
  quotes,
  partners,
  currencySymbol,
  onCreateSalesOrder,
  onDeliverOrder,
  onInvoiceOrder,
  invoices = [],
}: SalesModuleViewProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openOrder = salesOrders.find((so) => so.id === openId) || null;
  const fmt = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const [invoiceOrder, setInvoiceOrder] = useState<SalesOrder | null>(null);
  const [invoiceQty, setInvoiceQty] = useState<Record<string, number>>({});
  const [invoiceDate, setInvoiceDate] = useState(() => todayIso());
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openInvoice = (order: SalesOrder) => {
    setInvoiceError(null);
    setInvoiceOrder(order);
    setInvoiceQty(Object.fromEntries(order.items.map((it) => [it.id, Math.max(0, it.qty - it.invoiced_qty)])));
  };

  const confirmInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceOrder || !onInvoiceOrder) return;
    const result = onInvoiceOrder(invoiceOrder.id, invoiceQty, invoiceDate);
    if (!result.ok) {
      setInvoiceError(result.error || 'Faktur gagal dibuat.');
      return;
    }
    setNotice(`Faktur ${result.number} dibuat dari ${invoiceOrder.order_number}.`);
    setInvoiceOrder(null);
  };
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [deliveryModalOrder, setDeliveryModalOrder] = useState<SalesOrder | null>(null);
  const [deliveryQtyInput, setDeliveryQtyInput] = useState<Record<string, number>>({});
  const [doNumberInput, setDoNumberInput] = useState('');

  // Form State for new Sales Order
  const [customerId, setCustomerId] = useState(partners[0]?.id || '');
  const [orderDate, setOrderDate] = useState(() => todayIso());
  const [formError, setFormError] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState(() => todayIso(14));
  const [division, setDivision] = useState('COMMERCIAL');
  const [department, setDepartment] = useState('SALES');
  const [project, setProject] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [itemBu, setItemBu] = useState<BusinessUnit>('SERVICE');

  const handleOpenDelivery = (order: SalesOrder) => {
    setDeliveryModalOrder(order);
    const initialMap: Record<string, number> = {};
    order.items.forEach((it) => {
      initialMap[it.id] = it.remaining_qty;
    });
    setDeliveryQtyInput(initialMap);
    setDoNumberInput(`DO-${new Date().getFullYear()}-${String(salesOrders.filter((so) => so.delivery_order_ref).length + 1).padStart(4, '0')}`);
  };

  const handleConfirmDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryModalOrder) return;
    onDeliverOrder(deliveryModalOrder.id, deliveryQtyInput, doNumberInput);
    setDeliveryModalOrder(null);
  };

  const handleCreateOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = partners.find((p) => p.id === customerId);
    if (!partner) {
      setFormError('Pelanggan wajib dipilih.');
      return;
    }
    if (!itemName.trim() || !itemSku.trim()) {
      setFormError('Pilih produk dari katalog, atau isi nama dan SKU item baru.');
      return;
    }
    try {
      onCreateSalesOrder({
      customer_id: customerId,
      customer_name: partner.name,
      order_date: orderDate,
      delivery_date: deliveryDate,
      division,
      department,
      project,
      items: [
        {
          name: itemName.trim(),
          sku: itemSku.trim(),
          qty: Number(itemQty),
          unit_price: Number(itemPrice),
          bu: itemBu,
        },
      ],
      });
    } catch (err) {
      setFormError((err as Error).message);
      return;
    }
    setIsCreateModalOpen(false);
  };

  // Export Columns for Sales Orders
  const soExportColumns: ExportColumn<SalesOrder>[] = [
    { header: 'No. Order', key: 'order_number' },
    { header: 'Pelanggan', key: 'customer_name' },
    { header: 'Tgl Order', key: 'order_date' },
    { header: 'Estimasi Kirim', key: 'delivery_date' },
    { header: 'Divisi', key: 'division' },
    { header: 'Proyek', key: 'project' },
    { header: 'Status', key: 'status' },
    {
      header: 'Total Nilai',
      key: 'total_amount',
      format: (val) => formatMoneyRealtime(Number(val), currencySymbol),
    },
    {
      header: 'Terkirim (DO)',
      key: 'delivered_amount',
      format: (val) => formatMoneyRealtime(Number(val), currencySymbol),
    },
    { header: 'No. DO Ref', key: 'delivery_order_ref' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Sleek Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-50 text-[#FF5B22] border border-orange-200/60">
              Modul H
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Penjualan B2B (Sales Module)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Quotation, Sales Order (SO), monitoring SO against DO, dan pelacakan transaksi
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Modul_Penjualan_HYBRID"
            title="Laporan Pesanan Penjualan (SO vs DO)"
            subtitle="PT HYBRID ENTERPRISE NUSANTARA"
            columns={soExportColumns}
            data={salesOrders}
          />
          <button
            onClick={() => { setFormError(null); setIsCreateModalOpen(true); }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white font-semibold text-xs shadow-xs shadow-orange-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Sales Order</span>
          </button>
        </div>
      </div>

      {/* Submenu 1: Monitoring SO Against DO (The Core requirement from screenshot) */}
      {(activeSubmenu === 'so-monitoring' || activeSubmenu === 'so-orders') && (
        openOrder ? (
          <SalesOrderForm
            order={openOrder}
            invoices={invoices}
            fmt={fmt}
            onBack={() => setOpenId(null)}
            onInvoice={onInvoiceOrder && openOrder.items.some((it) => it.invoiced_qty < it.qty) ? () => openInvoice(openOrder) : undefined}
            onDeliver={openOrder.items.some((it) => it.remaining_qty > 0) ? () => handleOpenDelivery(openOrder) : undefined}
          />
        ) : (
          <ListView
            key={activeSubmenu}
            title="Sales order"
            rows={salesOrders}
            rowKey={(so) => so.id}
            searchText={(so) => `${so.order_number} ${so.customer_name} ${so.project || ''}`}
            filters={[
              { id: 'to-deliver', label: 'Perlu dikirim', test: (so) => so.items.some((it) => it.remaining_qty > 0) },
              { id: 'to-invoice', label: 'Perlu ditagih', test: (so) => so.items.some((it) => it.invoiced_qty < it.qty) },
            ]}
            initialFilters={activeSubmenu === 'so-monitoring' ? ['to-deliver'] : []}
            groups={[
              { id: 'customer', label: 'Pelanggan', key: (so) => so.customer_name },
              { id: 'status', label: 'Pengiriman', key: (so) => statusLabel(liveStatus(so)) },
              { id: 'invoice', label: 'Penagihan', key: (so) => statusLabel(soInvoiceStatus(so.items)) },
              { id: 'month', label: 'Bulan', key: (so) => so.order_date.slice(0, 7) },
            ]}
            columns={[
              { key: 'number', label: 'Nomor', render: (so) => <span className="font-mono font-semibold text-zinc-900">{so.order_number}</span> },
              { key: 'customer', label: 'Pelanggan', render: (so) => <span className="text-zinc-800">{so.customer_name}</span> },
              { key: 'date', label: 'Tanggal', render: (so) => <span className="text-zinc-600">{so.order_date}</span> },
              { key: 'delivered', label: 'Terkirim', render: (so) => <span className="text-zinc-600 tabular-nums">{so.total_amount > 0 ? Math.round((so.delivered_amount / so.total_amount) * 100) : 0}%</span> },
              { key: 'status', label: 'Pengiriman', render: (so) => <StatusBadge status={liveStatus(so)} /> },
              { key: 'invoice', label: 'Penagihan', render: (so) => <StatusBadge status={soInvoiceStatus(so.items)} /> },
              { key: 'total', label: 'Total', render: (so) => fmt(so.total_amount), amount: (so) => so.total_amount },
            ]}
            onOpen={(so) => setOpenId(so.id)}
            formatAmount={fmt}
            emptyText="Tidak ada sales order yang cocok."
          />
        )
      )}

      {/* Submenu 2: Sales Quotation (Penawaran Penjualan) */}
      {activeSubmenu === 'so-quotation' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-zinc-900">Daftar Penawaran Harga (Sales Quotations)</h3>
                <p className="text-xs text-zinc-400">Penawaran formal harga tender dan proposal fasilitas pest control</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">No. Penawaran</th>
                    <th className="py-3 px-4">Klien / Perusahaan</th>
                    <th className="py-3 px-4">Tgl Penawaran</th>
                    <th className="py-3 px-4">Batas Berlaku</th>
                    <th className="py-3 px-4 text-right">Nilai Total</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {quotes.map((q) => (
                    <tr key={q.id} className="hover:bg-zinc-50">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">{q.number}</td>
                      <td className="py-3 px-4 font-medium text-zinc-900">{q.client_name}</td>
                      <td className="py-3 px-4 text-zinc-500">{q.date}</td>
                      <td className="py-3 px-4 text-zinc-500">{q.expired_date}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-zinc-900">
                        {formatMoneyRealtime(q.total, currencySymbol)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700">
                          {q.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 3: Sales Detail & Summary Analysis Report */}
      {activeSubmenu === 'so-detail-summary' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
            <p className="text-xs text-zinc-400 font-medium">Total Pesanan Diterima</p>
            <h3 className="text-2xl font-extrabold text-zinc-900 mt-1">
              {formatMoneyRealtime(salesOrders.reduce((acc, so) => acc + so.total_amount, 0), currencySymbol)}
            </h3>
            <p className="text-[11px] text-emerald-600 mt-2 font-medium">↑ 100% dari kontrak B2B resmi</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
            <p className="text-xs text-zinc-400 font-medium">Realisasi Pengiriman (DO)</p>
            <h3 className="text-2xl font-extrabold text-blue-600 mt-1">
              {formatMoneyRealtime(salesOrders.reduce((acc, so) => acc + so.delivered_amount, 0), currencySymbol)}
            </h3>
            <p className="text-[11px] text-zinc-400 mt-2 font-medium">Fisik barang & jasa terlaksana</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
            <p className="text-xs text-zinc-400 font-medium">Outstanding Backlog Kirim</p>
            <h3 className="text-2xl font-extrabold text-amber-600 mt-1">
              {formatMoneyRealtime(
                salesOrders.reduce((acc, so) => acc + so.total_amount, 0) -
                salesOrders.reduce((acc, so) => acc + so.delivered_amount, 0),
                currencySymbol,
              )}
            </h3>
            <p className="text-[11px] text-amber-600 mt-2 font-medium">Menunggu jadwal pengiriman armada</p>
          </div>
        </div>
      )}

      {/* Submenu 4: Sales Tracing Report & Wizard */}
      {(activeSubmenu === 'so-tracing' || activeSubmenu === 'so-wizard') && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
          <h3 className="text-base font-bold text-zinc-900 mb-2">Sales Tracing & Flow Matrix</h3>
          <p className="text-xs text-zinc-400 mb-6">
            Alur audit jejak digital: Quotation → Sales Order → Delivery Order → Faktur AR → Jurnal Umum GL.
          </p>

          <div className="space-y-4">
            {salesOrders.map((so, idx) => (
              <div key={so.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-900">{so.order_number} • {so.customer_name}</div>
                    <div className="text-[11px] text-zinc-400">
                      Tgl: {so.order_date} • Divisi: {so.division} • Proyek: {so.project || '-'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold">
                    Quotation Ref: {so.quotation_ref || 'Direct SO'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
                    DO Ref: {so.delivery_order_ref || 'Proses'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                    Status: {so.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-zinc-900 text-white text-xs font-semibold px-4 py-2.5 shadow-lg flex items-center gap-3">
          {notice}
          <button type="button" className="text-zinc-300 hover:text-white" onClick={() => setNotice(null)}>Tutup</button>
        </div>
      )}

      {/* Modal: Faktur dari Sales Order */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200">
            <h3 className="text-base font-bold text-zinc-900">Buat faktur dari sales order</h3>
            <p className="text-xs text-zinc-500 mt-1">{invoiceOrder.order_number} · {invoiceOrder.customer_name}. Harga mengikuti SO; PPN dan jatuh tempo mengikuti Pengaturan.</p>
            <form onSubmit={confirmInvoice} className="mt-5 space-y-4">
              {invoiceError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{invoiceError}</p>}
              <label className="block text-xs font-semibold text-zinc-700">
                Tanggal faktur
                <input type="date" required value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="mt-1 w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
              </label>
              <div className="space-y-2">
                {invoiceOrder.items.map((it) => (
                  <div key={it.id} className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-zinc-800">{it.name}</div>
                      <div className="text-[10px] text-zinc-500">Pesan {it.qty} · Terkirim {it.delivered_qty} · Sudah difakturkan {it.invoiced_qty}</div>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      max={it.qty - it.invoiced_qty}
                      aria-label={`Jumlah difakturkan ${it.name}`}
                      value={invoiceQty[it.id] ?? 0}
                      onChange={(e) => setInvoiceQty({ ...invoiceQty, [it.id]: Number(e.target.value) })}
                      className="w-20 text-xs px-2 py-1 rounded-lg border border-zinc-300 text-center font-bold"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setInvoiceOrder(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100">Batal</button>
                <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-white">Buat faktur</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Catat Pengiriman (DO Delivery Order) */}
      {deliveryModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">
              Catat Surat Jalan Pengiriman (DO)
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              SO: {deliveryModalOrder.order_number} • {deliveryModalOrder.customer_name}
            </p>

            <form onSubmit={handleConfirmDelivery} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Nomor Delivery Order (DO)
                </label>
                <input
                  type="text"
                  required
                  value={doNumberInput}
                  onChange={(e) => setDoNumberInput(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-700 block">
                  Kuantitas Barang/Jasa yang Dikirim:
                </label>
                {deliveryModalOrder.items.map((it) => (
                  <div key={it.id} className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-zinc-800">{it.name}</div>
                      <div className="text-[10px] text-zinc-400">
                        Total Pesan: {it.qty} • Sisa Kirim: {it.remaining_qty}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-500 text-[11px]">Kirim:</span>
                      <input
                        type="number"
                        min="0"
                        max={it.remaining_qty}
                        value={deliveryQtyInput[it.id] ?? it.remaining_qty}
                        onChange={(e) =>
                          setDeliveryQtyInput({
                            ...deliveryQtyInput,
                            [it.id]: Number(e.target.value),
                          })
                        }
                        className="w-20 text-xs px-2 py-1 rounded-lg border border-zinc-300 text-center font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setDeliveryModalOrder(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                >
                  Konfirmasi Pengiriman DO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Buat Sales Order Baru */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">
              Formulir Sales Order Baru (B2B)
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Mendaftarkan kontrak pesanan resmi penjualan barang & jasa
            </p>

            <form onSubmit={handleCreateOrderSubmit} className="mt-5 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Pilih Pelanggan
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Nama Proyek / Tender
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Sanitasi Pabrik Karawang"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Order
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Target Tanggal Kirim
                  </label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200/80 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Item Pesanan Penjualan
                </p>
                <ProductPicker
                  id="so-product"
                  products={products}
                  side="sell"
                  value={{ name: itemName, sku: itemSku }}
                  onChange={(line) => {
                    setItemName(line.name);
                    setItemSku(line.sku);
                    if (line.unit_price !== undefined) setItemPrice(line.unit_price);
                    if (line.bu) setItemBu(line.bu);
                  }}
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-zinc-600 block mb-1">Jumlah (Qty)</label>
                    <input
                      type="number"
                      min="1"
                      value={itemQty}
                      onChange={(e) => setItemQty(Number(e.target.value))}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-600 block mb-1">Harga Satuan (IDR)</label>
                    <input
                      type="number"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(Number(e.target.value))}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-600 block mb-1">Tipe BU</label>
                    <select
                      value={itemBu}
                      onChange={(e) => setItemBu(e.target.value as BusinessUnit)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                    >
                      <option value="SERVICE">Jasa (Service)</option>
                      <option value="MATERIAL">Barang (Material)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                >
                  Simpan & Terbitkan Sales Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
