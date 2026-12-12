import React, { useState } from 'react';
import {
  ShoppingBag,
  FileCheck,
  Hammer,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Filter,
  Wrench,
  Scale,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { PurchaseOrder, PurchaseRequisition, WorkOrder, Partner, BusinessUnit } from '../../types/idurarErp';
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
}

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
}: ProcurementViewProps) {
  const [poAction, setPoAction] = useState<{ po: PurchaseOrder; mode: 'receive' | 'bill' } | null>(null);
  const [poNotice, setPoNotice] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isPRModalOpen, setIsPRModalOpen] = useState(false);
  const [isWOModalOpen, setIsWOModalOpen] = useState(false);

  // Form states
  const [requesterName, setRequesterName] = useState('Ahmad Faisal (Head of Ops)');
  const [prDept, setPrDept] = useState('OPERATIONS');
  const [prDate, setPrDate] = useState(() => todayIso());
  const [prItemName, setPrItemName] = useState('');
  const [prItemQty, setPrItemQty] = useState(5);
  const [prItemPrice, setPrItemPrice] = useState(850000);
  const [prJustification, setPrJustification] = useState('');

  const [woTitle, setWoTitle] = useState('');
  const [woContractor, setWoContractor] = useState(
    partners.find((p) => p.type === 'VENDOR')?.name || 'PT Surya Contractor Teknik'
  );
  const [woDate, setWoDate] = useState(() => todayIso());
  const [woDeadline, setWoDeadline] = useState(() => todayIso(14));
  const [woAmount, setWoAmount] = useState(4500000);
  const [woDescription, setWoDescription] = useState('');

  // Service Requisitions State (Point F: Service Requisition)
  const [serviceReqs, setServiceReqs] = useState([
    {
      id: 'sr-001',
      sr_number: 'SR-2026-001',
      service_title: 'Sertifikasi Kalibrasi Sensor Suhu & Tekanan Turbin',
      requested_by: 'Budi Hartono (Plant Engineering)',
      vendor_target: 'Balai Kalibrasi Nasional & Sucofindo',
      target_date: '2026-11-20',
      budget: 8500000,
      sla_days: 7,
      status: 'APPROVED',
      scope: 'Kalibrasi 16 titik sensor suhu tinggi di area geothermal plant PGE',
    },
    {
      id: 'sr-002',
      sr_number: 'SR-2026-002',
      service_title: 'Perawatan Preventif Pompa Injeksi Sentrifugal',
      requested_by: 'Siti Rahmawati (Mechanical Lead)',
      vendor_target: 'PT Torishima Guna Indonesia',
      target_date: '2026-11-28',
      budget: 14200000,
      sla_days: 10,
      status: 'IN_REVIEW',
      scope: 'Penggantian mechanical seal dan balancing rotor pompa 350kW',
    },
  ]);

  // Quotation Comparison Data (Point F: Purchase Quotation)
  const quotationTenders = [
    {
      id: 'quot-1',
      tender_title: 'Pengadaan Pipa Stainless Steel SS-316L 4-Inch Schedule 40',
      qty: '250 Meter',
      estimated_budget: 85000000,
      bidders: [
        {
          vendor: 'PT Metalindo Steel Perkasa',
          quote_price: 81250000,
          lead_time: '14 Hari',
          warranty: '2 Tahun',
          term: 'TOP 30 Hari',
          is_recommended: true,
        },
        {
          vendor: 'PT Cipta Baja Nusantara',
          quote_price: 84500000,
          lead_time: '21 Hari',
          warranty: '1 Tahun',
          term: 'TOP 14 Hari',
          is_recommended: false,
        },
        {
          vendor: 'Global Piping Solutions Ltd',
          quote_price: 87000000,
          lead_time: '10 Hari',
          warranty: '1.5 Tahun',
          term: 'Cash Before Delivery',
          is_recommended: false,
        },
      ],
    },
  ];

  // Tracking Pipeline Data (Point F: Procurement Tracking Report)
  const trackingPipelines = [
    {
      id: 'trk-1',
      tracking_id: 'PR-2026-012',
      item_desc: 'Bahan Kimia Pest Control Termisida 200L',
      dept: 'Operations & Maintenance',
      stages: [
        { step: 'PR Disetujui', done: true, date: '28 Okt' },
        { step: 'Tender Penawaran', done: true, date: '30 Okt' },
        { step: 'PO Terbit (PO-2026-001)', done: true, date: '01 Nov' },
        { step: 'Pengiriman / GRN', done: false, date: 'Estimasi 08 Nov' },
        { step: 'Verifikasi Faktur', done: false, date: 'Pending' },
      ],
      current_status: 'Dalam Pengiriman Vendor',
    },
    {
      id: 'trk-2',
      tracking_id: 'PR-2026-015',
      item_desc: 'Jasa Inspeksi NDT Ketebalan Pipa Uap Geothermal',
      dept: 'Field Services',
      stages: [
        { step: 'PR Disetujui', done: true, date: '02 Nov' },
        { step: 'Tender Penawaran', done: true, date: '03 Nov' },
        { step: 'PO Terbit', done: true, date: '04 Nov' },
        { step: 'Pengiriman / GRN', done: true, date: '04 Nov' },
        { step: 'Verifikasi Faktur', done: true, date: 'Selesai Dibukukan' },
      ],
      current_status: 'Lengkap & Selesai',
    },
  ];

  const handlePRSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreatePR({
      requester_name: requesterName,
      department: prDept,
      date: prDate,
      justification: prJustification,
      items: [
        {
          name: prItemName || 'Bahan Kimia Pest Control',
          sku: 'MAT-PROC-01',
          qty: prItemQty,
          unit_price: prItemPrice,
          bu: 'MATERIAL',
        },
      ],
    });
    setIsPRModalOpen(false);
  };

  const handleWOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateWO({
      title: woTitle || 'Pekerjaan Jasa Lapangan',
      contractor_name: woContractor,
      date: woDate,
      deadline: woDeadline,
      amount: woAmount,
      description: woDescription,
    });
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
            Siklus pengadaan terpadu: Requisition (PR), Orders (PO), Service Requisitions, dan Work Orders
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

      {/* VIEW SUB-MENU: SERVICE REQUISITION (Permintaan Jasa) */}
      {activeSubmenu === 'pr-service-req' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Permintaan Jasa Eksternal (Service Requisitions)</h3>
              <p className="text-xs text-zinc-400">Pengajuan kebutuhan layanan rekayasa, kalibrasi, audit lingkungan, dan subkontrak teknis</p>
            </div>
            <button
              onClick={() => {
                const newSr = {
                  id: `sr-${Date.now()}`,
                  sr_number: `SR-2026-00${serviceReqs.length + 1}`,
                  service_title: 'Uji Emisi Gas Buang & Sertifikasi Proper Lingkungan',
                  requested_by: 'Bambang Sudibyo (HSE Lead)',
                  vendor_target: 'PT Sucofindo / Mutu Agung',
                  target_date: '2026-11-25',
                  budget: 9500000,
                  sla_days: 14,
                  status: 'PENDING_APPROVAL',
                  scope: 'Sampling stack emisi dan analisis laboratorium terakreditasi KAN',
                };
                setServiceReqs([newSr, ...serviceReqs]);
              }}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Permintaan Jasa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {serviceReqs.map((sr) => (
              <div key={sr.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/70 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-sky-700">{sr.sr_number}</span>
                    <h4 className="text-sm font-bold text-zinc-900 mt-0.5">{sr.service_title}</h4>
                    <p className="text-[11px] text-zinc-500">Pemohon: {sr.requested_by}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                    {sr.status}
                  </span>
                </div>

                <div className="text-xs text-zinc-600 bg-white p-2.5 rounded-lg border border-zinc-200/60">
                  <span className="font-semibold text-zinc-800 block text-[10px] uppercase">Scope of Work:</span>
                  {sr.scope}
                </div>

                <div className="flex items-center justify-between text-xs pt-1 font-mono">
                  <div>
                    <span className="text-[10px] text-zinc-400 block font-sans">Vendor Rekomendasi:</span>
                    <span className="font-sans font-semibold text-zinc-800">{sr.vendor_target}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 block font-sans">Estimasi Anggaran:</span>
                    <span className="font-bold text-zinc-900">{formatMoneyRealtime(sr.budget, currencySymbol)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: PURCHASE QUOTATION TENDER (Penawaran Pembelian) */}
      {activeSubmenu === 'pr-quotation' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Matriks Evaluasi Penawaran Pemasok (Purchase Quotation Comparison)</h3>
            <p className="text-xs text-zinc-400">Komparasi teknis dan komersial dari 3 penawaran vendor bersaing</p>
          </div>

          {quotationTenders.map((q) => (
            <div key={q.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-zinc-800">{q.tender_title}</h4>
                  <p className="text-xs text-zinc-400">Volume: {q.qty} • Budget Estimasi: {formatMoneyRealtime(q.estimated_budget, currencySymbol)}</p>
                </div>
              </div>

              <div className="overflow-x-auto border border-zinc-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Nama Vendor Peserta</th>
                      <th className="py-2.5 px-3 text-right">Harga Penawaran</th>
                      <th className="py-2.5 px-3 text-center">Waktu Pengiriman</th>
                      <th className="py-2.5 px-3 text-center">Garansi Produk</th>
                      <th className="py-2.5 px-3 text-center">Termin Pembayaran</th>
                      <th className="py-2.5 px-3 text-center">Rekomendasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 font-mono">
                    {q.bidders.map((b, bIdx) => (
                      <tr key={bIdx} className={b.is_recommended ? 'bg-emerald-50/50' : 'hover:bg-zinc-50'}>
                        <td className="py-3 px-3 font-sans font-bold text-zinc-900">{b.vendor}</td>
                        <td className="py-3 px-3 text-right font-bold text-zinc-900">
                          {formatMoneyRealtime(b.quote_price, currencySymbol)}
                        </td>
                        <td className="py-3 px-3 text-center text-zinc-600 font-sans">{b.lead_time}</td>
                        <td className="py-3 px-3 text-center text-zinc-600 font-sans">{b.warranty}</td>
                        <td className="py-3 px-3 text-center text-zinc-600 font-sans">{b.term}</td>
                        <td className="py-3 px-3 text-center font-sans">
                          {b.is_recommended ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Vendor pemenang
                            </span>
                          ) : (
                            <span className="text-zinc-400 text-xs">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW SUB-MENU: PROCUREMENT TRACKING PIPELINE (Pelacakan Pengadaan) */}
      {activeSubmenu === 'pr-tracking' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Laporan Pelacakan Status Pengadaan (Procurement Pipeline Tracker)</h3>
            <p className="text-xs text-zinc-400">Pemantauan siklus PR ke PO, penerimaan barang fisik di gudang hingga penagihan</p>
          </div>

          <div className="space-y-4">
            {trackingPipelines.map((pipe) => (
              <div key={pipe.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#FF5B22]">{pipe.tracking_id}</span>
                    <h4 className="text-sm font-bold text-zinc-900">{pipe.item_desc}</h4>
                    <p className="text-[11px] text-zinc-400">Dept: {pipe.dept}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-50 text-[#FF5B22] border border-orange-200">
                    {pipe.current_status}
                  </span>
                </div>

                {/* 5-Step Pipeline Stages */}
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {pipe.stages.map((stg, sIdx) => (
                    <div
                      key={sIdx}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        stg.done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white border-zinc-200 text-zinc-400'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider">{stg.step}</div>
                      <div className="text-[11px] font-semibold mt-1">{stg.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: PURCHASE REQUISITIONS (PR) TABLE */}
      {(activeSubmenu === 'pr-requisition' || activeSubmenu === 'overview') && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Daftar Purchase Requisition (PR)</h3>
              <p className="text-xs text-zinc-400">Permintaan pembelian barang kebutuhan operasional dan proyek</p>
            </div>
            <span className="text-xs text-zinc-400">Total: {purchaseRequisitions.length} PR</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">No. PR</th>
                  <th className="py-3 px-4">Pemohon & Dept</th>
                  <th className="py-3 px-4">Tanggal Pengajuan</th>
                  <th className="py-3 px-4">Justifikasi Kebutuhan</th>
                  <th className="py-3 px-4 text-right">Nilai Anggaran</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {purchaseRequisitions.map((pr) => (
                  <tr key={pr.id} className="hover:bg-zinc-50">
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-600">{pr.pr_number}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-zinc-900">{pr.requester_name}</div>
                      <div className="text-[10px] text-zinc-400">{pr.department}</div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600">{pr.date}</td>
                    <td className="py-3.5 px-4 text-zinc-500 max-w-xs truncate">{pr.justification || '-'}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-zinc-900">
                      {formatMoneyRealtime(pr.total, currencySymbol)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-200">
                        {pr.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: PURCHASE ORDERS (PO) TABLE */}
      {(activeSubmenu === 'pr-orders' || activeSubmenu === 'pr-listing') && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Daftar Purchase Orders (PO Listing Report)</h3>
              <p className="text-xs text-zinc-400">Status komitmen pengadaan resmi kepada vendor</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">No. PO</th>
                  <th className="py-3 px-4">Pemasok / Vendor</th>
                  <th className="py-3 px-4">Tgl PO</th>
                  <th className="py-3 px-4">Target Pengiriman</th>
                  <th className="py-3 px-4 text-right">Nilai Total</th>
                  <th className="py-3 px-4 text-center">Status PO</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{po.number}</td>
                    <td className="py-3 px-4 font-semibold text-zinc-900">{po.vendor_name}</td>
                    <td className="py-3 px-4 text-zinc-500">{po.date}</td>
                    <td className="py-3 px-4 text-zinc-500">{po.expected_date}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-zinc-900">
                      {formatMoneyRealtime(po.total, currencySymbol)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700">
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      {onReceivePO && po.status !== 'CANCELLED' && po.items.some((it) => (it.received_qty || 0) < it.qty) && (
                        <button type="button" onClick={() => setPoAction({ po, mode: 'receive' })} className="px-2.5 py-1 rounded-lg border border-zinc-200 font-semibold text-[11px] cursor-pointer">Terima barang</button>
                      )}
                      {onBillPO && po.items.some((it) => (it.received_qty || 0) > (it.billed_qty || 0)) && (
                        <button type="button" onClick={() => setPoAction({ po, mode: 'bill' })} className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white font-semibold text-[11px] cursor-pointer">Catat tagihan</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
      {activeSubmenu === 'pr-work-order' && (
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
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Barang / Kebutuhan</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Drum Pestisida 200L"
                  value={prItemName}
                  onChange={(e) => setPrItemName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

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
