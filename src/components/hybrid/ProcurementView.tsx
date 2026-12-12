import React, { useEffect, useState } from 'react';
import { Hammer, Plus } from 'lucide-react';
import { PurchaseOrder, PurchaseRequisition, WorkOrder, Partner, BusinessUnit, PurchaseInvoice, CatalogProduct } from '../../types/idurarErp';
import { ListView, StatusBadge, statusLabel } from '../erp/ListView';
import { PurchaseOrderForm } from './PurchaseOrderForm';
import { RequisitionForm } from './RequisitionForm';
import { ExportDropdown } from './ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';
import { PurchaseOrderActions } from './PurchaseOrderActions';

interface ProcurementViewProps {
  activeSubmenu: string;
  purchaseOrders: PurchaseOrder[];
  purchaseRequisitions: PurchaseRequisition[];
  workOrders: WorkOrder[];
  partners: Partner[];
  currencySymbol: string;
  onCreatePR: (payload: {
    requester_name: string;
    department: string;
    date: string;
    justification?: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
  }) => void;
  onCreateWO: (payload: {
    title: string;
    contractor_name: string;
    date: string;
    deadline: string;
    amount: number;
    description: string;
  }) => void;
  taxRate?: number;
  paymentTermDays?: number;
  onReceivePO?: (poId: string, qtyMap: Record<string, number>, date: string) => { ok: boolean; error?: string; number?: string };
  onBillPO?: (poId: string, payload: { number: string; date: string; due_date: string; withTax: boolean }) => { ok: boolean; error?: string };
  purchaseInvoices?: PurchaseInvoice[];
  products?: CatalogProduct[];
  onDecidePR?: (prId: string, approve: boolean, note: string) => { ok: boolean; error?: string };
  onCreatePoFromPR?: (prId: string, payload: { vendor_id: string; date: string; expected_date: string; withTax: boolean }) => { ok: boolean; error?: string; number?: string };
}

type ProcureTab = 'pr' | 'po' | 'wo';
const tabFor = (submenu: string): ProcureTab => (submenu === 'pr-orders' || submenu === 'pr-listing' ? 'po' : submenu === 'pr-work-order' ? 'wo' : 'pr');

export function ProcurementView({
  activeSubmenu,
  purchaseOrders,
  purchaseRequisitions,
  workOrders,
  partners,
  currencySymbol,
  onCreatePR,
  onCreateWO,
  taxRate = 11,
  paymentTermDays = 30,
  onReceivePO,
  onBillPO,
  purchaseInvoices = [],
  onDecidePR,
  onCreatePoFromPR,
  products = [],
}: ProcurementViewProps) {
  const [tab, setTab] = useState<ProcureTab>(() => tabFor(activeSubmenu));
  useEffect(() => setTab(tabFor(activeSubmenu)), [activeSubmenu]);
  const [openPrId, setOpenPrId] = useState<string | null>(null);
  const openPr = purchaseRequisitions.find((pr) => pr.id === openPrId) || null;
  const vendors = partners.filter((p) => p.type === 'VENDOR');
  const [openPoId, setOpenPoId] = useState<string | null>(null);
  const openPo = purchaseOrders.find((po) => po.id === openPoId) || null;
  const fmtMoney = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const canReceive = (po: PurchaseOrder) => !!onReceivePO && po.status !== 'CANCELLED' && po.items.some((it) => (it.received_qty || 0) < it.qty);
  const canBill = (po: PurchaseOrder) => !!onBillPO && po.items.some((it) => (it.received_qty || 0) > (it.billed_qty || 0));
  const [poAction, setPoAction] = useState<{ po: PurchaseOrder; mode: 'receive' | 'bill' } | null>(null);
  const [poNotice, setPoNotice] = useState<string | null>(null);
  const [isPRModalOpen, setIsPRModalOpen] = useState(false);
  const [isWOModalOpen, setIsWOModalOpen] = useState(false);

  // Form states
  const [requesterName, setRequesterName] = useState('');
  const [prDept, setPrDept] = useState('OPERATIONS');
  const [prDate, setPrDate] = useState(() => todayIso());
  const [prItemName, setPrItemName] = useState('');
  const [prItemSku, setPrItemSku] = useState('');
  const [prProductSku, setPrProductSku] = useState('');
  const [prItemQty, setPrItemQty] = useState(1);
  const [prItemPrice, setPrItemPrice] = useState(0);
  const [prError, setPrError] = useState<string | null>(null);
  const goods = products.filter((item) => item.item_type !== 'SERVICE' && item.status !== 'INACTIVE');
  const pickProduct = (sku: string) => {
    setPrProductSku(sku);
    const item = goods.find((g) => g.sku === sku);
    if (item) {
      setPrItemName(item.name);
      setPrItemSku(item.sku);
      setPrItemPrice(item.purchase_price);
    } else {
      setPrItemName('');
      setPrItemSku('');
    }
  };
  const [prJustification, setPrJustification] = useState('');

  const [woTitle, setWoTitle] = useState('');
  const [woContractor, setWoContractor] = useState(
    partners.find((p) => p.type === 'VENDOR')?.name || ''
  );
  const [woDate, setWoDate] = useState(() => todayIso());
  const [woDeadline, setWoDeadline] = useState(() => todayIso(14));
  const [woAmount, setWoAmount] = useState(0);
  const [woError, setWoError] = useState<string | null>(null);
  const [woDescription, setWoDescription] = useState('');

  const handlePRSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prItemName.trim() || !prItemSku.trim()) {
      setPrError('Pilih barang dari katalog, atau isi nama dan SKU barang baru.');
      return;
    }
    try {
      onCreatePR({
        requester_name: requesterName,
        department: prDept,
        date: prDate,
        justification: prJustification,
        items: [{ name: prItemName.trim(), sku: prItemSku.trim(), qty: Number(prItemQty), unit_price: Number(prItemPrice), bu: 'MATERIAL' }],
      });
    } catch (err) {
      setPrError((err as Error).message);
      return;
    }
    setPrError(null);
    setIsPRModalOpen(false);
    setOpenPrId(null);
    setTab('pr');
  };

  const handleWOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onCreateWO({
        title: woTitle.trim(),
        contractor_name: woContractor,
        date: woDate,
        deadline: woDeadline,
        amount: Number(woAmount),
        description: woDescription,
      });
    } catch (err) {
      setWoError((err as Error).message);
      return;
    }
    setWoError(null);
    setIsWOModalOpen(false);
  };

  const prExportColumns: ExportColumn<PurchaseRequisition>[] = [
    { header: 'No. PR', key: 'pr_number' },
    { header: 'Pemohon', key: 'requester_name' },
    { header: 'Departemen', key: 'department' },
    { header: 'Tanggal', key: 'date' },
    { header: 'Justifikasi', key: 'justification' },
    {
      header: 'Total Anggaran',
      key: 'total',
      format: (val) => formatMoneyRealtime(Number(val), currencySymbol),
    },
    { header: 'Status', key: 'status' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-600 border border-sky-200/60">
              Procurement
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Pengadaan & Pembelian (Procurement Module)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Permintaan pembelian, persetujuan, purchase order, penerimaan barang, dan work order
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Pengadaan_HYBRID"
            title="Laporan Pengadaan & Pembelian (Procurement)"
            columns={prExportColumns}
            data={purchaseRequisitions}
          />

          <button
            onClick={() => setIsPRModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat PR Baru</span>
          </button>
        </div>
      </div>

      <nav aria-label="Menu pengadaan" className="flex items-center gap-1 border-b border-zinc-200 -mt-2">
        {([['pr', 'Permintaan'], ['po', 'Purchase order'], ['wo', 'Work order']] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => { setTab(id); setOpenPoId(null); setOpenPrId(null); }}
            aria-current={tab === id ? 'page' : undefined}
            className={`px-3 py-2 text-xs font-semibold border-b-2 -mb-px cursor-pointer ${tab === id ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* PURCHASE REQUISITIONS */}
      {tab === 'pr' && (
        openPr ? (
          <RequisitionForm
            key={openPr.id}
            pr={openPr}
            vendors={vendors}
            fmt={fmtMoney}
            taxRate={taxRate}
            onBack={() => setOpenPrId(null)}
            onDecide={onDecidePR ? (approve, note) => onDecidePR(openPr.id, approve, note) : undefined}
            onCreatePo={onCreatePoFromPR ? (payload) => onCreatePoFromPR(openPr.id, payload) : undefined}
            onOpenPo={(number) => {
              const po = purchaseOrders.find((item) => item.number === number);
              if (po) { setTab('po'); setOpenPrId(null); setOpenPoId(po.id); }
            }}
            onNotice={setPoNotice}
          />
        ) : (
          <ListView
            key={`pr-${activeSubmenu}`}
            title="Permintaan pembelian"
            rows={purchaseRequisitions}
            rowKey={(pr) => pr.id}
            searchText={(pr) => `${pr.pr_number} ${pr.requester_name} ${pr.department} ${pr.justification || ''}`}
            filters={[
              { id: 'to-approve', label: 'Menunggu persetujuan', test: (pr) => pr.status === 'SUBMITTED' },
              { id: 'to-order', label: 'Siap dibuat PO', test: (pr) => pr.status === 'APPROVED' },
            ]}
            groups={[
              { id: 'dept', label: 'Departemen', key: (pr) => pr.department },
              { id: 'status', label: 'Status', key: (pr) => statusLabel(pr.status) },
              { id: 'month', label: 'Bulan', key: (pr) => pr.date.slice(0, 7) },
            ]}
            columns={[
              { key: 'number', label: 'Nomor', render: (pr) => <span className="font-mono font-semibold text-zinc-900">{pr.pr_number}</span> },
              { key: 'requester', label: 'Pemohon', render: (pr) => <span className="text-zinc-800">{pr.requester_name}</span> },
              { key: 'dept', label: 'Departemen', render: (pr) => <span className="text-zinc-600">{pr.department}</span> },
              { key: 'date', label: 'Tanggal', render: (pr) => <span className="text-zinc-600">{pr.date}</span> },
              { key: 'status', label: 'Status', render: (pr) => <StatusBadge status={pr.status} /> },
              { key: 'total', label: 'Perkiraan', render: (pr) => fmtMoney(pr.total), amount: (pr) => (pr.status === 'REJECTED' ? 0 : pr.total) },
            ]}
            onOpen={(pr) => setOpenPrId(pr.id)}
            formatAmount={fmtMoney}
            emptyText="Tidak ada permintaan pembelian yang cocok."
          />
        )
      )}

      {/* VIEW SUB-MENU: PURCHASE ORDERS (PO) TABLE */}
      {tab === 'po' && (
        openPo ? (
          <PurchaseOrderForm
            order={openPo}
            bills={purchaseInvoices}
            fmt={fmtMoney}
            onBack={() => setOpenPoId(null)}
            onReceive={canReceive(openPo) ? () => setPoAction({ po: openPo, mode: 'receive' }) : undefined}
            onBill={canBill(openPo) ? () => setPoAction({ po: openPo, mode: 'bill' }) : undefined}
          />
        ) : (
          <ListView
            key={`po-${activeSubmenu}`}
            title="Purchase order"
            rows={purchaseOrders}
            rowKey={(po) => po.id}
            searchText={(po) => `${po.number} ${po.vendor_name} ${po.pr_ref || ''}`}
            filters={[
              { id: 'to-receive', label: 'Perlu diterima', test: canReceive },
              { id: 'to-bill', label: 'Perlu ditagih', test: canBill },
            ]}
            groups={[
              { id: 'vendor', label: 'Pemasok', key: (po) => po.vendor_name },
              { id: 'status', label: 'Status', key: (po) => statusLabel(po.status) },
              { id: 'month', label: 'Bulan', key: (po) => po.date.slice(0, 7) },
            ]}
            columns={[
              { key: 'number', label: 'Nomor', render: (po) => <span className="font-mono font-semibold text-zinc-900">{po.number}</span> },
              { key: 'vendor', label: 'Pemasok', render: (po) => <span className="text-zinc-800">{po.vendor_name}</span> },
              { key: 'date', label: 'Tanggal', render: (po) => <span className="text-zinc-600">{po.date}</span> },
              { key: 'expected', label: 'Rencana terima', render: (po) => <span className="text-zinc-600">{po.expected_date}</span> },
              { key: 'status', label: 'Status', render: (po) => <StatusBadge status={po.status} /> },
              { key: 'total', label: 'Total', render: (po) => fmtMoney(po.total), amount: (po) => (po.status === 'CANCELLED' ? 0 : po.total) },
            ]}
            onOpen={(po) => setOpenPoId(po.id)}
            formatAmount={fmtMoney}
            emptyText="Tidak ada purchase order yang cocok."
          />
        )
      )}

      {poNotice && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-zinc-900 text-white text-xs font-semibold px-4 py-2.5 shadow-lg flex items-center gap-3">
          {poNotice}
          <button type="button" className="text-zinc-300 hover:text-white" onClick={() => setPoNotice(null)}>Tutup</button>
        </div>
      )}
      {poAction && onReceivePO && onBillPO && (
        <PurchaseOrderActions
          po={poAction.po}
          mode={poAction.mode}
          currencySymbol={currencySymbol}
          taxRate={taxRate}
          paymentTermDays={paymentTermDays}
          onReceive={onReceivePO}
          onBill={onBillPO}
          onDone={(message) => { setPoNotice(message); setPoAction(null); }}
          onCancel={() => setPoAction(null)}
        />
      )}

      {/* VIEW SUB-MENU: WORK ORDERS */}
      {tab === 'wo' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Work Orders (Perintah Kerja Kontraktor & Jasa)</h3>
              <p className="text-xs text-zinc-400">Penugasan subkontraktor teknis, perbaikan armada, dan kalibrasi mesin</p>
            </div>
            <button
              onClick={() => setIsWOModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Work Order</span>
            </button>
          </div>

          <div className="space-y-3">
            {workOrders.map((wo) => (
              <div key={wo.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Hammer className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-zinc-900 text-sm">{wo.wo_number} • {wo.title}</div>
                    <div className="text-xs text-zinc-500">
                      Kontraktor: <span className="font-semibold text-zinc-700">{wo.contractor_name}</span> • Batas Waktu: {wo.deadline}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">{wo.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] text-zinc-400 font-semibold uppercase">Nilai Kontrak</div>
                    <div className="font-mono font-bold text-zinc-900 text-sm">
                      {formatMoneyRealtime(wo.amount, currencySymbol)}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                    {wo.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Buat PR Baru */}
      {isPRModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Buat Purchase Requisition (PR)</h3>
            <p className="text-xs text-zinc-400 mt-1">Pengajuan pengadaan resmi untuk persetujuan manajemen</p>

            <form onSubmit={handlePRSubmit} className="mt-4 space-y-3">
              {prError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{prError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Nama Pemohon</label>
                <input
                  type="text"
                  required
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Departemen</label>
                  <select
                    value={prDept}
                    onChange={(e) => setPrDept(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  >
                    <option value="OPERATIONS">Operations</option>
                    <option value="SUPPLY_CHAIN">Supply Chain & Warehouse</option>
                    <option value="SERVICES">Field Services</option>
                    <option value="GA">General Affairs</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={prDate}
                    onChange={(e) => setPrDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pr-product" className="text-xs font-semibold text-zinc-700 block mb-1">Barang</label>
                <select
                  id="pr-product"
                  value={prProductSku}
                  onChange={(e) => pickProduct(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                >
                  <option value="">Barang baru (belum ada di katalog)</option>
                  {goods.map((g) => <option key={g.sku} value={g.sku}>{g.name} · {g.sku}</option>)}
                </select>
              </div>
              {!prProductSku && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="pr-item-name" className="text-xs font-semibold text-zinc-700 block mb-1">Nama barang</label>
                    <input id="pr-item-name" type="text" value={prItemName} onChange={(e) => setPrItemName(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
                  </div>
                  <div>
                    <label htmlFor="pr-item-sku" className="text-xs font-semibold text-zinc-700 block mb-1">SKU</label>
                    <input id="pr-item-sku" type="text" value={prItemSku} onChange={(e) => setPrItemSku(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Kuantitas</label>
                  <input
                    type="number"
                    min={1}
                    value={prItemQty}
                    onChange={(e) => setPrItemQty(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Estimasi Harga Satuan (IDR)
                  </label>
                  <input
                    type="number"
                    value={prItemPrice}
                    onChange={(e) => setPrItemPrice(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Justifikasi Pengadaan</label>
                <textarea
                  rows={2}
                  placeholder="Penjelasan urgensi kebutuhan operasional..."
                  value={prJustification}
                  onChange={(e) => setPrJustification(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPRModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Ajukan PR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Buat Work Order */}
      {isWOModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Buat Work Order (Perintah Kerja)</h3>
            <p className="text-xs text-zinc-400 mt-1">Penugasan pekerjaan teknis atau jasa subkontraktor</p>

            <form onSubmit={handleWOSubmit} className="mt-4 space-y-3">
              {woError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{woError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Judul Pekerjaan</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Perbaikan Pompa Turbin Geothermal"
                  value={woTitle}
                  onChange={(e) => setWoTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Kontraktor / Vendor</label>
                <input
                  type="text"
                  required
                  value={woContractor}
                  onChange={(e) => setWoContractor(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={woDate}
                    onChange={(e) => setWoDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Batas Waktu (Deadline)</label>
                  <input
                    type="date"
                    value={woDeadline}
                    onChange={(e) => setWoDeadline(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Nilai Kontrak / Biaya Jasa (IDR)
                </label>
                <input
                  type="number"
                  value={woAmount}
                  onChange={(e) => setWoAmount(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Uraian Pekerjaan (Scope)</label>
                <textarea
                  rows={2}
                  placeholder="Detail instruksi kerja spesifik..."
                  value={woDescription}
                  onChange={(e) => setWoDescription(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsWOModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Terbitkan Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
