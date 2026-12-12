import React, { useState, useMemo } from 'react';
import {
  ArrowDownLeft,
  Plus,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Building2,
  DollarSign,
  Search,
  Eye,
  CreditCard,
  Coins,
  RotateCcw,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { SalesInvoice, Partner, AgingBucket, BusinessUnit, FxOpenItem } from '../../types/idurarErp';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

interface ReceivablesViewProps {
  activeSubmenu?: string;
  invoices: SalesInvoice[];
  partners: Partner[];
  agingAR: AgingBucket;
  currencySymbol: string;
  onCreateInvoice: (payload: {
    client_id: string;
    client_name?: string;
    so_ref?: string;
    date: string;
    due_date: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
    notes?: string;
  }) => void;
  onReceivePayment: (invoiceId: string, amount: number, paymentAccount: string, paymentDate?: string) => { ok: boolean; error?: string };
  fxItems?: FxOpenItem[];
  onPostCreditNote?: (invoiceId: string, amount: number, reason: string) => { ok: boolean; error?: string };
  onRevalueFx?: (side: 'AP' | 'AR', rate: number, date: string) => { ok: boolean; error?: string };
}

export const ReceivablesView: React.FC<ReceivablesViewProps> = ({
  activeSubmenu = 'ar-invoices',
  invoices,
  partners,
  agingAR,
  currencySymbol,
  onCreateInvoice,
  onReceivePayment,
  fxItems = [],
  onPostCreditNote,
  onRevalueFx,
}) => {
  const fmt = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<SalesInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccount, setPayAccount] = useState<string>('1-1200');
  const [payDate, setPayDate] = useState(() => todayIso());
  const [selectedClientForStatement, setSelectedClientForStatement] = useState<string>(
    partners.find((p) => p.type === 'CUSTOMER')?.id || 'p-1'
  );

  // New Invoice Form State
  const [clientId, setClientId] = useState<string>(partners[0]?.id || '');
  const [invDate, setInvDate] = useState(() => todayIso());
  const [invDueDate, setInvDueDate] = useState(() => todayIso(30));
  const [invItems, setInvItems] = useState([
    { name: 'Paket Termite Elimination Treatment', sku: 'SRV-TERM-01', qty: 1, unit_price: 2500000, bu: 'SERVICE' as BusinessUnit },
  ]);

  // Credit / Debit Notes A/R State (Point C)
  const [creditNotes, setCreditNotes] = useState([
    {
      id: 'cn-001',
      number: 'CN-AR-2026-001',
      client_name: 'PT Indofood Sukses Makmur',
      invoice_ref: 'INV-2026-001',
      date: '2026-10-30',
      reason: 'Diskon kemitraan program loyalitas pelanggan industri',
      amount: 500000,
      status: 'APPLIED',
    },
    {
      id: 'cn-002',
      number: 'CN-AR-2026-002',
      client_name: 'PT Unilever Indonesia Tbk',
      invoice_ref: 'INV-2026-002',
      date: '2026-11-02',
      reason: 'Penyesuaian klaim SLA keterlambatan dispatch bahan',
      amount: 750000,
      status: 'ISSUED',
    },
  ]);

  const [fxRate, setFxRate] = useState(16150);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const forexReceivables = fxItems.filter((item) => item.side === 'AR').map((item) => ({
    id: item.id,
    invoice_no: item.number,
    client: item.partner,
    currency: item.currency,
    original_amount: item.foreignAmount,
    book_rate: item.bookRate,
    current_bi_rate: item.currency === 'USD' ? fxRate : item.bookRate,
    unrealized_gain: Math.round(item.foreignAmount * ((item.currency === 'USD' ? fxRate : item.bookRate) - item.bookRate)),
  }));

  const filteredInvoices = useMemo(() => {
    return invoices.filter((i) => {
      const matchSearch =
        i.number.toLowerCase().includes(search.toLowerCase()) ||
        i.client_name.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'ALL' || i.status === filterStatus;

      if (activeSubmenu === 'ar-outstanding') {
        return matchSearch && i.due_amount > 0;
      }
      if (activeSubmenu === 'ar-due-overdue') {
        return matchSearch && (i.status === 'OVERDUE' || i.due_amount > 0);
      }
      return matchSearch && matchStatus;
    });
  }, [invoices, search, filterStatus, activeSubmenu]);

  const handleOpenReceive = (inv: SalesInvoice) => {
    setFormError(null);
    setPaymentModalInvoice(inv);
    setPayAmount(inv.due_amount);
  };

  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    const result = onReceivePayment(paymentModalInvoice.id, payAmount, payAccount, payDate);
    if (!result.ok) {
      setFormError(result.error || 'Pembayaran gagal dicatat.');
      return;
    }
    setPaymentModalInvoice(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = partners.find((p) => p.id === clientId);
    try {
      onCreateInvoice({
        client_id: clientId,
        client_name: partner?.name || 'Pelanggan Enterprise',
        date: invDate,
        due_date: invDueDate,
        items: invItems,
        notes: 'Faktur Penjualan diterbitkan via HYBRID ERP.',
      });
    } catch (err) {
      setFormError((err as Error).message);
      return;
    }
    setShowAddModal(false);
  };

  const invExportColumns: ExportColumn<SalesInvoice>[] = [
    { header: 'No. Faktur AR', key: 'number' },
    { header: 'Klien / Pelanggan', key: 'client_name' },
    { header: 'Ref SO', key: 'so_ref' },
    { header: 'Tgl Faktur', key: 'date' },
    { header: 'Jatuh Tempo', key: 'due_date' },
    { header: 'Status', key: 'status' },
    {
      header: 'Total Nilai',
      key: 'total',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Diterima',
      key: 'paid_amount',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Sisa Piutang',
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
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/60">
              Account Receivable
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Piutang Usaha & Pelanggan (A/R)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Faktur penjualan, penerimaan pelunasan, nota kredit, dan pemantauan umur tagihan
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Piutang_AR_HYBRID"
            title="Laporan Piutang Usaha & Pelanggan (A/R)"
            columns={invExportColumns}
            data={invoices}
          />

          <button
            onClick={() => { setFormError(null); setShowAddModal(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Terbitkan Faktur Baru</span>
          </button>
        </div>
      </div>

      {/* Aging AR Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-zinc-400">Belum Jatuh Tempo</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.current)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-500">1 - 30 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days30)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-600">31 - 60 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days60)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-500">61 - 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days90)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-600">&gt; 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days90Plus)}
          </p>
        </div>
      </div>

      {/* VIEW SUB-MENU: A/R DEBIT NOTE / CREDIT NOTE */}
      {activeSubmenu === 'ar-debit-note' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Nota Kredit / Nota Penyesuaian A/R</h3>
              <p className="text-xs text-zinc-400">Pengurangan piutang pelanggan untuk retur jasa, diskon khusus, atau kompensasi klaim</p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <button
              onClick={() => {
                const invoice = invoices.find((item) => item.due_amount > 0);
                if (!invoice || !onPostCreditNote) {
                  setActionMessage('Tidak ada piutang terbuka untuk dikurangi.');
                  return;
                }
                const amount = Math.min(350000, invoice.due_amount);
                try {
                  const result = onPostCreditNote(invoice.id, amount, 'Retur atau diskon');
                  if (!result.ok) {
                    setActionMessage(result.error || 'Nota kredit ditolak.');
                    return;
                  }
                  setCreditNotes([{
                    id: `cn-${Date.now()}`,
                    number: `CN-AR-${invoice.number}`,
                    client_name: invoice.client_name,
                    invoice_ref: invoice.number,
                    date: new Date().toISOString().slice(0, 10),
                    reason: 'Retur atau diskon',
                    amount,
                    status: 'POSTED',
                  }, ...creditNotes]);
                  setActionMessage(`Piutang ${invoice.number} berkurang ${fmt(amount)} dan jurnal sudah masuk buku besar.`);
                } catch (error) {
                  setActionMessage(error instanceof Error ? error.message : 'Nota kredit ditolak.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Nota Penyesuaian</span>
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">No. Nota</th>
                <th className="py-2.5 px-3">Pelanggan</th>
                <th className="py-2.5 px-3">Ref Faktur Asal</th>
                <th className="py-2.5 px-3">Alasan Koreksi</th>
                <th className="py-2.5 px-3 text-right">Nilai Koreksi</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-mono">
              {creditNotes.map((cn) => (
                <tr key={cn.id} className="hover:bg-zinc-50">
                  <td className="py-2.5 px-3 font-bold text-emerald-700">{cn.number}</td>
                  <td className="py-2.5 px-3 font-sans font-semibold text-zinc-800">{cn.client_name}</td>
                  <td className="py-2.5 px-3 text-zinc-500">{cn.invoice_ref}</td>
                  <td className="py-2.5 px-3 font-sans text-zinc-600">{cn.reason}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                    -{fmt(cn.amount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-sans">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {cn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW SUB-MENU: STATEMENT OF ACCOUNT (Pelanggan) */}
      {activeSubmenu === 'ar-statement' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Statement of Account (Rekening Koran Pelanggan)</h3>
              <p className="text-xs text-zinc-400">Kartu piutang, mutasi penagihan dan histori pembayaran per klien</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-medium">Pilih Pelanggan:</span>
              <select
                value={selectedClientForStatement}
                onChange={(e) => setSelectedClientForStatement(e.target.value)}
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

          <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200/60 text-xs font-mono">
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase font-sans">Saldo Piutang Awal</span>
              <span className="font-bold text-zinc-800">{fmt(0)}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase font-sans">Total Faktur Diterbitkan</span>
              <span className="font-bold text-emerald-600">{fmt(14500000)}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase font-sans">Sisa Piutang Berjalan</span>
              <span className="font-bold text-amber-600">{fmt(8250000)}</span>
            </div>
          </div>

          <div className="border border-zinc-100 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] font-sans">
                <tr>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">No. Dokumen</th>
                  <th className="py-2.5 px-3">Deskripsi Transaksi</th>
                  <th className="py-2.5 px-3 text-right">Debit (Penagihan)</th>
                  <th className="py-2.5 px-3 text-right">Kredit (Pelunasan)</th>
                  <th className="py-2.5 px-3 text-right">Saldo Piutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="py-2.5 px-3 text-zinc-600">2026-10-18</td>
                  <td className="py-2.5 px-3 font-bold text-emerald-700">INV-2026-001</td>
                  <td className="py-2.5 px-3 font-sans text-zinc-700">Penjualan Pest Control Chemical Drum 200L</td>
                  <td className="py-2.5 px-3 text-right text-emerald-600 font-bold">14.500.000</td>
                  <td className="py-2.5 px-3 text-right text-zinc-400">-</td>
                  <td className="py-2.5 px-3 text-right font-bold text-zinc-900">14.500.000</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-zinc-600">2026-10-28</td>
                  <td className="py-2.5 px-3 font-bold text-blue-700">REC-2026-081</td>
                  <td className="py-2.5 px-3 font-sans text-zinc-700">Penerimaan Kas Termin 1 Rekening Mandiri</td>
                  <td className="py-2.5 px-3 text-right text-zinc-400">-</td>
                  <td className="py-2.5 px-3 text-right text-blue-600 font-bold">6.250.000</td>
                  <td className="py-2.5 px-3 text-right font-bold text-zinc-900">8.250.000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: AGING ANALYSIS SCHEDULE (Matrix Table) */}
      {activeSubmenu === 'ar-aging' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Jadwal Umur Piutang Pelanggan (A/R Aging Schedule Matrix)</h3>
            <p className="text-xs text-zinc-400">Analisis kolektibilitas dan batas kredit piutang per klien</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] font-sans">
                <tr>
                  <th className="py-3 px-4">Nama Pelanggan</th>
                  <th className="py-3 px-4 text-right">Belum Tempo</th>
                  <th className="py-3 px-4 text-right">1-30 Hari</th>
                  <th className="py-3 px-4 text-right">31-60 Hari</th>
                  <th className="py-3 px-4 text-right">61-90 Hari</th>
                  <th className="py-3 px-4 text-right">&gt; 90 Hari</th>
                  <th className="py-3 px-4 text-right">Total Piutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {Array.from(invoices.filter((item) => item.due_amount > 0).reduce((map, item) => {
                  const row = map.get(item.client_name) || { current: 0, d30: 0, d60: 0, d90: 0, d90p: 0 };
                  const diff = Math.floor((new Date('2026-11-06').getTime() - new Date(item.due_date).getTime()) / 86400000);
                  if (diff <= 0) row.current += item.due_amount;
                  else if (diff <= 30) row.d30 += item.due_amount;
                  else if (diff <= 60) row.d60 += item.due_amount;
                  else if (diff <= 90) row.d90 += item.due_amount;
                  else row.d90p += item.due_amount;
                  map.set(item.client_name, row);
                  return map;
                }, new Map<string, { current: number; d30: number; d60: number; d90: number; d90p: number }>())).map(([name, row]) => (
                  <tr key={name} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-sans font-bold text-zinc-900">{name}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.current)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d30)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d60)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90p)}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600">{fmt(row.current + row.d30 + row.d60 + row.d90 + row.d90p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: AUTO FOREX A/R REVALUATION */}
      {activeSubmenu === 'ar-forex' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Revaluasi Otomatis Piutang Valuta Asing (Auto Forex A/R)</h3>
              <p className="text-xs text-zinc-400">Selisih kurs USD dibukukan sekali ke piutang dan akun laba atau rugi kurs.</p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <label className="text-[11px] font-bold text-slate-600">Kurs USD
              <input type="number" value={fxRate} onChange={(event) => setFxRate(Number(event.target.value))} className="mt-1 w-28 rounded-xl border border-slate-200 px-2 py-1.5 text-xs" />
            </label>
            <button
              onClick={() => {
                try {
                  const result = onRevalueFx?.('AR', fxRate, '2026-11-30');
                  setActionMessage(result?.ok ? 'Jurnal revaluasi piutang USD masuk ke 1-1300, 7-1100, dan 8-1100.' : result?.error || 'Revaluasi ditolak.');
                } catch (error) {
                  setActionMessage(error instanceof Error ? error.message : 'Revaluasi ditolak.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hitung Ulang Kurs Tengah BI</span>
            </button>
          </div>

          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] font-sans">
              <tr>
                <th className="py-3 px-3">No. Faktur Valas</th>
                <th className="py-3 px-3">Klien Internasional</th>
                <th className="py-3 px-3">Mata Uang</th>
                <th className="py-3 px-3 text-right">Nilai Tagihan</th>
                <th className="py-3 px-3 text-right">Kurs Asal</th>
                <th className="py-3 px-3 text-right">Kurs BI Hari Ini</th>
                <th className="py-3 px-3 text-right">Potensi Laba Kurs (IDR)</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {forexReceivables.map((fx) => (
                <tr key={fx.id} className="hover:bg-zinc-50">
                  <td className="py-3 px-3 font-bold text-emerald-700">{fx.invoice_no}</td>
                  <td className="py-3 px-3 font-sans text-zinc-800">{fx.client}</td>
                  <td className="py-3 px-3 font-bold text-[#FF5B22]">{fx.currency}</td>
                  <td className="py-3 px-3 text-right font-bold">{fx.original_amount.toLocaleString('en-US')}</td>
                  <td className="py-3 px-3 text-right text-zinc-500">Rp {fx.book_rate.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-right text-zinc-900 font-bold">Rp {fx.current_bi_rate.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-right font-bold text-emerald-600">+Rp {fx.unrealized_gain.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-center font-sans">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Laba Kurs Akrual
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Main Invoices Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              {activeSubmenu === 'ar-outstanding'
                ? 'Laporan Piutang Belum Tertagih (Outstanding Invoices)'
                : activeSubmenu === 'ar-due-overdue'
                ? 'Daftar Piutang Jatuh Tempo & Overdue'
                : 'Daftar Faktur Penjualan (Sales Invoices)'}
            </h3>
            <p className="text-xs text-zinc-400">
              Memantau piutang dagang, tanggal jatuh tempo, dan realisasi penerimaan kas/bank
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari faktur atau klien..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">No. Faktur</th>
                <th className="py-3 px-4">Pelanggan / Klien</th>
                <th className="py-3 px-4">Tanggal / Jatuh Tempo</th>
                <th className="py-3 px-4 text-right">Nilai Faktur</th>
                <th className="py-3 px-4 text-right">Sisa Piutang</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi Pelunasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-emerald-700">{inv.number}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-zinc-900">{inv.client_name}</div>
                    {inv.so_ref && (
                      <div className="text-[11px] text-zinc-400 font-mono">SO: {inv.so_ref}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-zinc-600">
                    <div>{inv.date}</div>
                    <div className="text-[10px] text-zinc-400">Due: {inv.due_date}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-zinc-900">
                    {fmt(inv.total)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-amber-600">
                    {fmt(inv.due_amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : inv.status === 'UNPAID'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {inv.due_amount > 0 ? (
                      <button
                        onClick={() => handleOpenReceive(inv)}
                        className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                      >
                        Terima Pembayaran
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

      {/* Payment Receive Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Terima Pembayaran Pelanggan</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Faktur: {paymentModalInvoice.number} • {paymentModalInvoice.client_name}
            </p>

            <form onSubmit={handleConfirmReceive} className="mt-4 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Akun Rekening Kas/Bank Tujuan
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
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal penerimaan</label>
                <input type="date" value={payDate} onChange={(event) => setPayDate(event.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Jumlah Penerimaan (IDR)
                </label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  max={paymentModalInvoice.due_amount}
                  min={1}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Konfirmasi Penerimaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Terbitkan Faktur Penjualan Baru</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Menerbitkan invoice piutang resmi dan otomatis mencatat piutang di General Ledger
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Pilih Pelanggan / Klien
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Faktur
                  </label>
                  <input
                    type="date"
                    value={invDate}
                    onChange={(e) => setInvDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Item Layanan / Barang
                </label>
                <input
                  type="text"
                  value={invItems[0].name}
                  onChange={(e) => {
                    const updated = [...invItems];
                    updated[0].name = e.target.value;
                    setInvItems(updated);
                  }}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Jumlah</label>
                  <input
                    type="number"
                    value={invItems[0].qty}
                    onChange={(e) => {
                      const updated = [...invItems];
                      updated[0].qty = Number(e.target.value);
                      setInvItems(updated);
                    }}
                    min={1}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Harga Satuan (IDR)
                  </label>
                  <input
                    type="number"
                    value={invItems[0].unit_price}
                    onChange={(e) => {
                      const updated = [...invItems];
                      updated[0].unit_price = Number(e.target.value);
                      setInvItems(updated);
                    }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Unit Bisnis</label>
                  <select
                    value={invItems[0].bu}
                    onChange={(e) => {
                      const updated = [...invItems];
                      updated[0].bu = e.target.value as BusinessUnit;
                      setInvItems(updated);
                    }}
                    className="w-full text-xs px-2 py-2 rounded-xl border border-zinc-200 bg-white"
                  >
                    <option value="MATERIAL">Material</option>
                    <option value="SERVICE">Jasa (Service)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Simpan & Terbitkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
