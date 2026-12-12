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
import { SalesOrder, Quote, Partner, BusinessUnit } from '../../types/idurarErp';
import { ExportDropdown } from './ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

interface SalesModuleViewProps {
  activeSubmenu: string;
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
}

export function SalesModuleView({
  activeSubmenu,
  salesOrders,
  quotes,
  partners,
  currencySymbol,
  onCreateSalesOrder,
  onDeliverOrder,
  onInvoiceOrder,
}: SalesModuleViewProps) {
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
  const [searchTerm, setSearchTerm] = useState('');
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
  const [itemSku, setItemSku] = useState('SRV-COMM-01');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(1500000);
  const [itemBu, setItemBu] = useState<BusinessUnit>('SERVICE');

  // Filtered Orders
  const filteredOrders = salesOrders.filter(
    (so) =>
      so.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      so.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (so.project && so.project.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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
    try {
      onCreateSalesOrder({
      customer_id: customerId,
      customer_name: partner?.name || 'Pelanggan Enterprise',
      order_date: orderDate,
      delivery_date: deliveryDate,
      division,
      department,
      project,
      items: [
        {
          name: itemName || 'Layanan Jasa Sanitasi & Pest Control',
          sku: itemSku,
          qty: Number(itemQty),
          unit_price: Number(itemPrice),
          bu: itemBu,
        },
      ],
      notes: 'Pesanan resmi terdaftar melalui Sales Order Wizard.',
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
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-xs">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari No. SO, Pelanggan, atau Nama Proyek..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs bg-transparent focus:outline-none text-zinc-800"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Total SO: <strong className="text-zinc-900">{filteredOrders.length}</strong></span>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  {activeSubmenu === 'so-monitoring'
                    ? 'Monitoring SO Against Delivery Order (DO)'
                    : 'Daftar Sales Order (Pesanan Penjualan)'}
                </h3>
                <p className="text-xs text-zinc-400">
                  Pelacakan realisasi kuantitas pesanan vs kuantitas surat jalan pengiriman fisik
                </p>
              </div>
              <div className="text-xs text-zinc-400">
                Multi-Divisi: <span className="font-semibold text-zinc-700">COMMERCIAL</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">No. Order / Tanggal</th>
                    <th className="py-3 px-4">Pelanggan & Proyek</th>
                    <th className="py-3 px-4">Divisi / Dept</th>
                    <th className="py-3 px-4 text-right">Nilai Total</th>
                    <th className="py-3 px-4 text-center">Realisasi Kirim (DO)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Aksi DO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredOrders.map((so) => {
                    const percentDelivered = so.total_amount > 0 ? Math.round((so.delivered_amount / so.total_amount) * 100) : 0;
                    return (
                      <tr key={so.id} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-zinc-900">{so.order_number}</div>
                          <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {so.order_date}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-zinc-800">{so.customer_name}</div>
                          {so.project && (
                            <div className="text-[11px] text-blue-600 font-medium">
                              📁 {so.project}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-zinc-600">
                          <div>{so.division}</div>
                          <div className="text-[10px] text-zinc-400">{so.department}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-zinc-900">
                          {formatMoneyRealtime(so.total_amount, currencySymbol)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="w-36 mx-auto">
                            <div className="flex justify-between text-[10px] mb-1">
                              <span className="font-medium text-zinc-700">{percentDelivered}%</span>
                              <span className="text-zinc-400 font-mono">
                                {formatMoneyRealtime(so.delivered_amount, currencySymbol)}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-zinc-100 overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 rounded-full ${
                                  percentDelivered === 100
                                    ? 'bg-emerald-500'
                                    : percentDelivered > 0
                                    ? 'bg-amber-500'
                                    : 'bg-zinc-300'
                                }`}
                                style={{ width: `${Math.min(100, percentDelivered)}%` }}
                              />
                            </div>
                            {so.delivery_order_ref && (
                              <div className="text-[9px] text-zinc-400 mt-0.5 text-center">
                                Ref: {so.delivery_order_ref}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              so.status === 'DELIVERED' || so.status === 'BILLED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : so.status === 'PARTIALLY_DELIVERED'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {so.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center space-y-1">
                          {onInvoiceOrder && so.items.some((it) => it.invoiced_qty < it.qty) && (
                            <button
                              onClick={() => openInvoice(so)}
                              className="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-[11px] transition-colors inline-flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Buat faktur</span>
                            </button>
                          )}
                          {so.items.some((it) => it.remaining_qty > 0) ? (
                            <button
                              onClick={() => handleOpenDelivery(so)}
                              className="px-2.5 py-1 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium text-[11px] transition-colors inline-flex items-center gap-1"
                            >
                              <Truck className="w-3 h-3 text-zinc-500" />
                              <span>Catat DO</span>
                            </button>
                          ) : (
                            <span className="text-emerald-600 inline-flex items-center gap-1 text-[11px] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lengkap
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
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
                <div>
                  <label className="text-xs text-zinc-600 block mb-1">Deskripsi Item</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Paket Sanitasi Rodent & Termite Control"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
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
