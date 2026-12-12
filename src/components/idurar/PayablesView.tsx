import React, { useState, useMemo } from 'react';
import {
  ArrowUpRight,
  Plus,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Building2,
  DollarSign,
  Search,
  Clock,
  Coins,
  FileText,
  TrendingDown,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PurchaseInvoice, PurchaseOrder, Partner, AgingBucket, FxOpenItem } from '../../types/idurarErp';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';
import { ChartOfAccount } from '../../types/idurarErp';
import { DirectBillModal, DirectBillPayload } from './DirectBillModal';

interface PayablesViewProps {
  activeSubmenu?: string;
  purchaseInvoices: PurchaseInvoice[];
  purchaseOrders: PurchaseOrder[];
  partners: Partner[];
  agingAP: AgingBucket;
  currencySymbol: string;
  onPayBill: (piId: string, amount: number, paymentAccount: string, payDate?: string) => { ok: boolean; error?: string };
  fxItems?: FxOpenItem[];
  onPostDebitNote?: (billId: string, amount: number, reason: string) => { ok: boolean; error?: string };
  onRevalueFx?: (side: 'AP' | 'AR', rate: number, date: string) => { ok: boolean; error?: string };
  coa?: ChartOfAccount[];
  taxRate?: number;
  paymentTermDays?: number;
  onCreateDirectBill?: (payload: DirectBillPayload) => { ok: boolean; error?: string };
}

export const PayablesView: React.FC<PayablesViewProps> = ({
  activeSubmenu = 'ap-invoices',
  purchaseInvoices,
  purchaseOrders,
  partners,
  agingAP,
  currencySymbol,
  onPayBill,
  fxItems = [],
  onPostDebitNote,
  onRevalueFx,
  coa = [],
  taxRate = 11,
  paymentTermDays = 30,
  onCreateDirectBill,
}) => {
  const [showDirectBill, setShowDirectBill] = useState(false);
  const [billNotice, setBillNotice] = useState<string | null>(null);
  const fmt = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const [search, setSearch] = useState('');
  const [payModalBill, setPayModalBill] = useState<PurchaseInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccount, setPayAccount] = useState<string>('1-1200');
  const [payDate, setPayDate] = useState(() => todayIso());
  const [selectedVendorForStatement, setSelectedVendorForStatement] = useState<string>(
    partners.find((p) => p.type === 'VENDOR')?.id || 'p-4'
  );

  // Debit Notes State (Point B: A/P Debit Note)
  const [debitNotes, setDebitNotes] = useState([
    {
      id: 'dn-001',
      number: 'DN-AP-2026-001',
      vendor_name: 'PT Bayer CropScience Indonesia',
      invoice_ref: 'BILL-2026-001',
      date: '2026-10-28',
      reason: 'Retur drum bahan kimia rusak dalam pengiriman kontainer',
      amount: 1500000,
      status: 'APPROVED',
    },
    {
      id: 'dn-002',
      number: 'DN-AP-2026-002',
      vendor_name: 'PT Mitra Pestisida Nusantara',
      invoice_ref: 'BILL-2026-002',
      date: '2026-11-02',
      reason: 'Koreksi diskon volume pembelian bahan aktif',
      amount: 850000,
      status: 'POSTED',
    },
  ]);

  const [fxRate, setFxRate] = useState(16150);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const forexBills = fxItems.filter((item) => item.side === 'AP').map((item) => {
    const current = item.currency === 'USD' ? fxRate : item.bookRate;
    return {
      id: item.id,
      bill_no: item.number,
      vendor: item.partner,
      currency: item.currency,
      original_amount: item.foreignAmount,
      book_rate: item.bookRate,
      current_bi_rate: current,
      unrealized_loss: Math.round(item.foreignAmount * (current - item.bookRate)),
    };
  });

  const filteredBills = useMemo(() => {
    return purchaseInvoices.filter((b) => {
      const matchText =
        b.number.toLowerCase().includes(search.toLowerCase()) ||
        b.vendor_name.toLowerCase().includes(search.toLowerCase());

      if (activeSubmenu === 'ap-outstanding') {
        return matchText && b.due_amount > 0;
      }
      if (activeSubmenu === 'ap-due-overdue') {
        return matchText && (b.status === 'OVERDUE' || b.due_amount > 0);
      }
      return matchText;
    });
  }, [purchaseInvoices, search, activeSubmenu]);

  const handleOpenPay = (bill: PurchaseInvoice) => {
    setFormError(null);
    setPayModalBill(bill);
    setPayAmount(bill.due_amount);
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalBill) return;
    const result = onPayBill(payModalBill.id, payAmount, payAccount, payDate);
    if (!result.ok) {
      setFormError(result.error || 'Pembayaran gagal dicatat.');
      return;
    }
    setPayModalBill(null);
  };

  const billExportColumns: ExportColumn<PurchaseInvoice>[] = [
    { header: 'No. Tagihan (Bill)', key: 'number' },
    { header: 'Pemasok / Vendor', key: 'vendor_name' },
    { header: 'Ref PO', key: 'po_ref' },
    { header: 'Tgl Tagihan', key: 'date' },
    { header: 'Jatuh Tempo', key: 'due_date' },
    { header: 'Status', key: 'status' },
    {
      header: 'Total Tagihan',
      key: 'total',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Sudah Dibayar',
      key: 'paid_amount',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Sisa Hutang',
      key: 'due_amount',
      format: (val) => fmt(Number(val)),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Sleek Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/60">
              Account Payable
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Hutang Usaha & Pemasok (A/P)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Tagihan vendor, jadwal jatuh tempo, nota debit, dan rekonsiliasi umur hutang
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Hutang_AP_HYBRID"
            title="Laporan Hutang Usaha & Tagihan Pemasok (A/P)"
            columns={billExportColumns}
            data={purchaseInvoices}
          />
        </div>
      </div>

      {/* Aging AP Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-zinc-400">Belum Jatuh Tempo</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAP.current)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-500">1 - 30 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAP.days30)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-600">31 - 60 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAP.days60)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-500">61 - 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAP.days90)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-600">&gt; 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAP.days90Plus)}
          </p>
        </div>
      </div>

      {/* VIEW SUB-MENU: A/P DEBIT NOTE */}
      {activeSubmenu === 'ap-debit-note' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Nota Debit A/P (Debit Notes & Retur Pembelian)</h3>
              <p className="text-xs text-zinc-400">Pengurangan hutang kepada pemasok akibat retur barang atau koreksi harga</p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <button
              onClick={() => {
                const bill = purchaseInvoices.find((item) => item.due_amount > 0);
                if (!bill || !onPostDebitNote) {
                  setActionMessage('Tidak ada utang terbuka untuk dikurangi.');
                  return;
                }
                const amount = Math.min(750000, bill.due_amount);
                try {
                  const result = onPostDebitNote(bill.id, amount, 'Retur atau koreksi harga');
                  if (!result.ok) {
                    setActionMessage(result.error || 'Nota debit ditolak.');
                    return;
                  }
                  setDebitNotes([{
                    id: `dn-${Date.now()}`,
                    number: `DN-AP-${bill.number}`,
                    vendor_name: bill.vendor_name,
                    invoice_ref: bill.number,
                    date: new Date().toISOString().slice(0, 10),
                    reason: 'Retur atau koreksi harga',
                    amount,
                    status: 'POSTED',
                  }, ...debitNotes]);
                  setActionMessage(`Utang ${bill.number} berkurang ${fmt(amount)} dan jurnal sudah masuk buku besar.`);
                } catch (error) {
                  setActionMessage(error instanceof Error ? error.message : 'Nota debit ditolak.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Nota Debit Baru</span>
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">No. Nota Debit</th>
                <th className="py-2.5 px-3">Pemasok</th>
                <th className="py-2.5 px-3">Ref Faktur Asal</th>
                <th className="py-2.5 px-3">Alasan Retur / Koreksi</th>
                <th className="py-2.5 px-3 text-right">Nilai Pengurangan</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {debitNotes.map((dn) => (
                <tr key={dn.id} className="hover:bg-zinc-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-rose-700">{dn.number}</td>
                  <td className="py-2.5 px-3 font-semibold text-zinc-800">{dn.vendor_name}</td>
                  <td className="py-2.5 px-3 font-mono text-zinc-500">{dn.invoice_ref}</td>
                  <td className="py-2.5 px-3 text-zinc-600">{dn.reason}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">
                    -{fmt(dn.amount)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {dn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW SUB-MENU: STATEMENT OF ACCOUNT (Rekening Pemasok) */}
      {activeSubmenu === 'ap-statement' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Statement of Account (Rekening Koran Pemasok)</h3>
              <p className="text-xs text-zinc-400">Riwayat transaksi faktur, pembayaran, dan saldo berjalan per vendor</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-medium">Pilih Vendor:</span>
              <select
                value={selectedVendorForStatement}
                onChange={(e) => setSelectedVendorForStatement(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-xl border border-zinc-200 font-semibold text-zinc-800"
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200/60 text-xs">
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase">Saldo Awal</span>
              <span className="font-mono font-bold text-zinc-800">{fmt(0)}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase">Total Faktur Pembelian</span>
              <span className="font-mono font-bold text-rose-600">{fmt(14700000)}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase">Saldo Akhir Terutang</span>
              <span className="font-mono font-bold text-zinc-900">{fmt(8500000)}</span>
            </div>
          </div>

          <div className="border border-zinc-100 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Dokumen</th>
                  <th className="py-2.5 px-3">Keterangan</th>
                  <th className="py-2.5 px-3 text-right">Debit (Bayar)</th>
                  <th className="py-2.5 px-3 text-right">Kredit (Tagihan)</th>
                  <th className="py-2.5 px-3 text-right">Saldo Terutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono">
                <tr>
                  <td className="py-2.5 px-3 text-zinc-600">2026-10-15</td>
                  <td className="py-2.5 px-3 font-bold text-rose-700">BILL-2026-001</td>
                  <td className="py-2.5 px-3 text-zinc-700 font-sans">Pengadaan Bahan Kimia Termisida</td>
                  <td className="py-2.5 px-3 text-right text-zinc-400">-</td>
                  <td className="py-2.5 px-3 text-right text-rose-600">14.700.000</td>
                  <td className="py-2.5 px-3 text-right font-bold text-zinc-900">14.700.000</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-zinc-600">2026-10-25</td>
                  <td className="py-2.5 px-3 font-bold text-emerald-700">PAY-2026-092</td>
                  <td className="py-2.5 px-3 text-zinc-700 font-sans">Pelunasan Termin 1 via Transfer Bank BCA</td>
                  <td className="py-2.5 px-3 text-right text-emerald-600">6.200.000</td>
                  <td className="py-2.5 px-3 text-right text-zinc-400">-</td>
                  <td className="py-2.5 px-3 text-right font-bold text-zinc-900">8.500.000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: AGING ANALYSIS REPORT TABLE */}
      {activeSubmenu === 'ap-aging' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Tabel Analisis Umur Hutang (A/P Aging Schedule Matrix)</h3>
            <p className="text-xs text-zinc-400">Pengelompokan kewajiban tempo pembayaran per entitas vendor</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Nama Vendor</th>
                  <th className="py-3 px-4 text-right">Belum Tempo</th>
                  <th className="py-3 px-4 text-right">1-30 Hari</th>
                  <th className="py-3 px-4 text-right">31-60 Hari</th>
                  <th className="py-3 px-4 text-right">61-90 Hari</th>
                  <th className="py-3 px-4 text-right">&gt; 90 Hari</th>
                  <th className="py-3 px-4 text-right">Total Hutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono">
                {Array.from(purchaseInvoices.filter((item) => item.due_amount > 0).reduce((map, item) => {
                  const row = map.get(item.vendor_name) || { current: 0, d30: 0, d60: 0, d90: 0, d90p: 0 };
                  const diff = Math.floor((new Date('2026-11-06').getTime() - new Date(item.due_date).getTime()) / 86400000);
                  if (diff <= 0) row.current += item.due_amount;
                  else if (diff <= 30) row.d30 += item.due_amount;
                  else if (diff <= 60) row.d60 += item.due_amount;
                  else if (diff <= 90) row.d90 += item.due_amount;
                  else row.d90p += item.due_amount;
                  map.set(item.vendor_name, row);
                  return map;
                }, new Map<string, { current: number; d30: number; d60: number; d90: number; d90p: number }>())).map(([name, row]) => (
                  <tr key={name} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-sans font-bold text-zinc-900">{name}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.current)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d30)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d60)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90p)}</td>
                    <td className="py-3 px-4 text-right font-bold text-rose-600">{fmt(row.current + row.d30 + row.d60 + row.d90 + row.d90p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: AUTO FOREX REVALUATION (Point B Forex) */}
      {activeSubmenu === 'ap-forex' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Revaluasi & Realisasi Forex Otomatis (Auto Forex A/P)</h3>
              <p className="text-xs text-zinc-400">
                Selisih USD dibukukan sekali. Baris EUR ditampilkan, tetapi tidak dijurnal dengan kurs USD.
              </p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <label className="text-[11px] font-bold text-slate-600">Kurs USD
              <input type="number" value={fxRate} onChange={(event) => setFxRate(Number(event.target.value))} className="mt-1 w-28 rounded-xl border border-slate-200 px-2 py-1.5 text-xs" />
            </label>
            <button
              onClick={() => {
                try {
                  const result = onRevalueFx?.('AP', fxRate, '2026-11-30');
                  setActionMessage(result?.ok ? 'Jurnal revaluasi utang USD masuk ke 2-1100, 7-1100, dan 8-1100.' : result?.error || 'Revaluasi ditolak.');
                } catch (error) {
                  setActionMessage(error instanceof Error ? error.message : 'Revaluasi ditolak.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Jalankan Revaluasi Akhir Bulan</span>
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-3">No. Faktur Valas</th>
                <th className="py-3 px-3">Vendor Luar Negeri</th>
                <th className="py-3 px-3">Mata Uang</th>
                <th className="py-3 px-3 text-right">Nilai Valas</th>
                <th className="py-3 px-3 text-right">Kurs Pembukuan</th>
                <th className="py-3 px-3 text-right">Kurs BI Hari Ini</th>
                <th className="py-3 px-3 text-right">Selisih Kurs (IDR)</th>
                <th className="py-3 px-3 text-center">Status Akuntansi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-mono">
              {forexBills.map((fx) => (
                <tr key={fx.id} className="hover:bg-zinc-50">
                  <td className="py-3 px-3 font-bold text-zinc-800">{fx.bill_no}</td>
                  <td className="py-3 px-3 font-sans text-zinc-700">{fx.vendor}</td>
                  <td className="py-3 px-3 font-bold text-[#FF5B22]">{fx.currency}</td>
                  <td className="py-3 px-3 text-right font-bold">{fx.original_amount.toLocaleString('en-US')}</td>
                  <td className="py-3 px-3 text-right text-zinc-500">Rp {fx.book_rate.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-right text-zinc-900 font-bold">Rp {fx.current_bi_rate.toLocaleString('id-ID')}</td>
                  <td
                    className={`py-3 px-3 text-right font-bold ${
                      fx.unrealized_loss > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {fx.unrealized_loss > 0 ? '+' : ''}Rp {fx.unrealized_loss.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-3 text-center font-sans">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        fx.unrealized_loss > 0
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {fx.unrealized_loss > 0 ? 'Rugi Kurs (Beban)' : 'Laba Kurs (Pendapatan)'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Main Bills Table (Always accessible or when in ap-invoices, ap-outstanding, ap-due-overdue) */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              {activeSubmenu === 'ap-outstanding'
                ? 'Laporan Faktur Belum Dibayar (Outstanding Bills)'
                : activeSubmenu === 'ap-due-overdue'
                ? 'Laporan Tagihan Jatuh Tempo & Overdue'
                : 'Daftar Tagihan Pemasok (Receive Invoice / Bills)'}
            </h3>
            <p className="text-xs text-zinc-400">
              Pengelolaan kewajiban pembayaran tempo kepada mitra vendor
            </p>
            {billNotice && <p role="status" className="text-xs font-semibold text-emerald-700 mt-1">{billNotice}</p>}
          </div>

          <div className="flex items-center gap-2">
            {onCreateDirectBill && (
              <button type="button" onClick={() => { setBillNotice(null); setShowDirectBill(true); }} className="px-3 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
                Tagihan tanpa PO
              </button>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari faktur atau vendor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">No. Faktur Pemasok</th>
                <th className="py-3 px-4">Vendor & Ref PO</th>
                <th className="py-3 px-4">Tanggal / Jatuh Tempo</th>
                <th className="py-3 px-4 text-right">Total Tagihan</th>
                <th className="py-3 px-4 text-right">Sisa Hutang</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi Bayar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-rose-700">{bill.number}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-zinc-900">{bill.vendor_name}</div>
                    {bill.po_ref && (
                      <div className="text-[11px] text-zinc-400 font-mono">PO: {bill.po_ref}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-zinc-600">
                    <div>{bill.date}</div>
                    <div className="text-[10px] text-zinc-400">Due: {bill.due_date}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-zinc-900">
                    {fmt(bill.total)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                    {fmt(bill.due_amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        bill.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {bill.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {bill.due_amount > 0 ? (
                      <button
                        onClick={() => handleOpenPay(bill)}
                        className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                      >
                        Bayar Tagihan
                      </button>
                    ) : (
                      <span className="text-emerald-600 text-xs font-semibold flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Lunas
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Modal */}
      {payModalBill && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Pembayaran Tagihan Pemasok</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Faktur: {payModalBill.number} • {payModalBill.vendor_name}
            </p>

            <form onSubmit={handleConfirmPay} className="mt-4 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Akun Sumber Pembayaran
                </label>
                <select
                  value={payAccount}
                  onChange={(e) => setPayAccount(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                >
                  <option value="1-1200">1-1200 - Bank BCA Utama (IDR)</option>
                  <option value="1-1210">1-1210 - Bank Mandiri Operasional</option>
                  <option value="1-1100">1-1100 - Kas Kasir / Tunai</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal pembayaran</label>
                <input type="date" value={payDate} onChange={(event) => setPayDate(event.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Jumlah Pelunasan (IDR)
                </label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  max={payModalBill.due_amount}
                  min={1}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayModalBill(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Konfirmasi Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDirectBill && onCreateDirectBill && (
        <DirectBillModal
          partners={partners}
          coa={coa}
          currencySymbol={currencySymbol}
          taxRate={taxRate}
          paymentTermDays={paymentTermDays}
          onSubmit={onCreateDirectBill}
          onClose={(message) => { setShowDirectBill(false); if (message) setBillNotice(message); }}
        />
      )}
    </div>
  );
};
