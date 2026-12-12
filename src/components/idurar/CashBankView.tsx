import React, { useState } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  CheckCircle2,
  Calendar,
  Building2,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Receipt,
  Scale,
  BarChart3,
  PieChart as PieIcon,
  Activity,
  Layers,
} from 'lucide-react';
import { CashBankTransaction, ChartOfAccount, BusinessUnit, CashInAdvance, BankReconciliationRecord, JournalEntry } from '../../types/idurarErp';
import { monthlyCashFlow } from '../../store/hybridErpStore';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

interface CashBankViewProps {
  activeSubmenu?: string;
  cashBankTxs: CashBankTransaction[];
  cashAdvances?: CashInAdvance[];
  bankReconciliations?: BankReconciliationRecord[];
  coa: ChartOfAccount[];
  journals?: JournalEntry[];
  currencySymbol: string;
  onToggleReconcile?: (id: string) => void;
  onCreateTransaction: (payload: {
    type: 'IN' | 'OUT';
    account_code: string;
    offset_account_code: string;
    bu_code?: BusinessUnit;
    date: string;
    amount: number;
    partner_name?: string;
    reference?: string;
    description: string;
  }) => void;
}

export const CashBankView: React.FC<CashBankViewProps> = ({
  activeSubmenu = 'cb-operational-pay',
  cashBankTxs,
  cashAdvances = [],
  bankReconciliations = [],
  coa,
  journals = [],
  currencySymbol = 'Rp',
  onCreateTransaction,
  onToggleReconcile,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [statementBalance, setStatementBalance] = useState(0);
  const [txType, setTxType] = useState<'IN' | 'OUT'>('OUT');
  const [bankAccount, setBankAccount] = useState('1-1100'); // Kas Operasional
  const [offsetAccount, setOffsetAccount] = useState('6-2000'); // Beban Listrik
  const [buCode, setBuCode] = useState<BusinessUnit>('COMMON');
  const [txDate, setTxDate] = useState(() => todayIso());
  const [formError, setFormError] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [recipient, setRecipient] = useState('');
  const [desc, setDesc] = useState('');

  // Live Balances
  const kasBalance = coa.find((c) => c.code === '1-1100')?.balance ?? 0;
  const bankBcaBalance = coa.find((c) => c.code === '1-1200')?.balance ?? 0;
  const bankMandiriBalance = coa.find((c) => c.code === '1-1210')?.balance ?? 0;
  const totalLiquid = kasBalance + bankBcaBalance + bankMandiriBalance;

  const formatVal = (val: number) => formatMoneyRealtime(val, currencySymbol);

  // Cashflow comparison data (Requested: grafik perbandingan kas & bank)
  const lastMonth = journals.reduce((max, j) => (j.date.slice(0, 7) > max ? j.date.slice(0, 7) : max), todayIso().slice(0, 7));
  const monthlyCashflowCompare = monthlyCashFlow(journals, lastMonth);
  const chartMax = Math.max(1, ...monthlyCashflowCompare.flatMap((m) => [m.inFlow, m.outFlow]));
  const avgNet = monthlyCashflowCompare.reduce((sum, m) => sum + m.inFlow - m.outFlow, 0) / monthlyCashflowCompare.length;
  const avgOut = monthlyCashflowCompare.reduce((sum, m) => sum + m.outFlow, 0) / monthlyCashflowCompare.length;
  const monthName = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short' });

  const handleOpenModal = (type: 'IN' | 'OUT') => {
    setTxType(type);
    setAmount(0);
    setRecipient('');
    setDesc('');
    setFormError(null);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !desc.trim()) return;

    try {
      onCreateTransaction({
        type: txType,
        account_code: bankAccount,
        offset_account_code: offsetAccount,
        bu_code: buCode,
        date: txDate,
        amount,
        partner_name: recipient,
        description: desc,
      });
    } catch (err) {
      setFormError((err as Error).message);
      return;
    }
    setShowModal(false);
  };

  const cbExportColumns: ExportColumn<CashBankTransaction>[] = [
    { header: 'No. Voucher', key: 'tx_number' },
    { header: 'Tanggal', key: 'date' },
    { header: 'Akun Kas/Bank', key: 'account_name' },
    { header: 'Tipe', key: 'type' },
    { header: 'Kategori', key: 'category' },
    { header: 'Mitra / Penerima', key: 'partner_name' },
    { header: 'Keterangan', key: 'description' },
    {
      header: 'Jumlah',
      key: 'amount',
      format: (val) => formatMoneyRealtime(Number(val), currencySymbol),
    },
    {
      header: 'Rekonsiliasi',
      key: 'is_reconciled',
      format: (val) => (val ? 'Sudah Rekon' : 'Belum Rekon'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60">
              Kas &amp; Bank
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Kas, Bank &amp; Rekonsiliasi (Cash &amp; Bank)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manajemen rekening kas operasional, rekening bank escrow, dana talangan, dan rekonsiliasi
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Mutasi_KasBank_HYBRID"
            title="Laporan Mutasi Kas & Rekening Bank"
            columns={cbExportColumns}
            data={cashBankTxs}
          />

          <button
            onClick={() => handleOpenModal('IN')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Kas Masuk</span>
          </button>
          <button
            onClick={() => handleOpenModal('OUT')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Kas Keluar</span>
          </button>
        </div>
      </div>

      {/* 3 Liquidity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-zinc-400">Kas Operasional &amp; Kasir</span>
            <p className="text-lg font-bold text-zinc-900 font-mono mt-1">{formatVal(kasBalance)}</p>
            <span className="text-[10px] text-zinc-400">Akun: 1-1100 • Petty Cash</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-zinc-400">Bank BCA Utama (IDR)</span>
            <p className="text-lg font-bold text-zinc-900 font-mono mt-1">{formatVal(bankBcaBalance)}</p>
            <span className="text-[10px] text-zinc-400">Akun: 1-1200 • Rek. Operasional</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-zinc-400">Bank Mandiri Escrow</span>
            <p className="text-lg font-bold text-zinc-900 font-mono mt-1">{formatVal(bankMandiriBalance)}</p>
            <span className="text-[10px] text-zinc-400">Akun: 1-1210 • Dana Talangan</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* VISUALISASI GRAFIK KOMPARASI KAS & BANK (Requested by User) */}
      <div className="rounded-3xl bg-white/80 backdrop-blur-xl border border-white/80 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#FF5B22]" />
              <h3 className="text-base font-bold text-zinc-900">
                Visualisasi Komparasi Likuiditas Rekening &amp; Arus Kas
              </h3>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Komparasi proporsi saldo per rekening bank serta dinamika arus kas masuk (inflow) vs keluar (outflow).
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 font-medium">Total Dana Likuid:</span>
            <span className="font-bold text-zinc-900 font-mono bg-zinc-100 px-2.5 py-1 rounded-xl">
              {formatVal(totalLiquid)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1: Rekening Liquidity Share Visualizer */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-3">
            <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider">
              Komposisi Saldo per Rekening
            </h4>

            {/* Visual Multi-Segment Bar */}
            <div className="w-full h-4 rounded-full bg-zinc-200 flex overflow-hidden shadow-inner">
              <div
                className="bg-blue-600 h-full"
                style={{ width: `${(bankBcaBalance / totalLiquid) * 100}%` }}
                title={`Bank BCA: ${Math.round((bankBcaBalance / totalLiquid) * 100)}%`}
              />
              <div
                className="bg-indigo-600 h-full"
                style={{ width: `${(bankMandiriBalance / totalLiquid) * 100}%` }}
                title={`Bank Mandiri: ${Math.round((bankMandiriBalance / totalLiquid) * 100)}%`}
              />
              <div
                className="bg-amber-500 h-full"
                style={{ width: `${(kasBalance / totalLiquid) * 100}%` }}
                title={`Kas Kasir: ${Math.round((kasBalance / totalLiquid) * 100)}%`}
              />
            </div>

            {/* Account Breakdown List */}
            <div className="space-y-2 pt-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-zinc-200/60">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-600" />
                  <span className="font-semibold text-zinc-800">Bank BCA Utama</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold text-zinc-900">{formatVal(bankBcaBalance)}</span>
                  <span className="text-[10px] text-zinc-400 block">{Math.round((bankBcaBalance / totalLiquid) * 100)}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-zinc-200/60">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-indigo-600" />
                  <span className="font-semibold text-zinc-800">Bank Mandiri Escrow</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold text-zinc-900">{formatVal(bankMandiriBalance)}</span>
                  <span className="text-[10px] text-zinc-400 block">{Math.round((bankMandiriBalance / totalLiquid) * 100)}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-zinc-200/60">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500" />
                  <span className="font-semibold text-zinc-800">Kas Operasional &amp; Kasir</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold text-zinc-900">{formatVal(kasBalance)}</span>
                  <span className="text-[10px] text-zinc-400 block">{Math.round((kasBalance / totalLiquid) * 100)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart 2: 6-Month Inflow vs Outflow Comparison Bar Chart */}
          <div className="lg:col-span-7 p-4 rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider">
                Tren Komparasi Kas Masuk (In) vs Kas Keluar (Out)
              </h4>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Kas Masuk
                </span>
                <span className="flex items-center gap-1 font-semibold text-rose-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Kas Keluar
                </span>
              </div>
            </div>

            {/* Grouped Bar Chart */}
            <div className="h-40 flex items-end justify-between gap-3 px-2 pt-4 border-b border-zinc-200">
              {monthlyCashflowCompare.map((m, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-end justify-center gap-1 h-28">
                    <div
                      className="w-4 bg-emerald-500 rounded-t-sm transition-all hover:brightness-110"
                      style={{ height: `${(m.inFlow / chartMax) * 100}%` }}
                      title={`Masuk: ${formatVal(m.inFlow)}`}
                    />
                    <div
                      className="w-4 bg-rose-400 rounded-t-sm transition-all hover:brightness-110"
                      style={{ height: `${(m.outFlow / chartMax) * 100}%` }}
                      title={`Keluar: ${formatVal(m.outFlow)}`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-600">{monthName(m.month)}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-zinc-600">
              <span>Ketahanan kas: <strong className="text-emerald-600">{avgOut > 0 ? `${(totalLiquid / avgOut).toFixed(1)} bulan pengeluaran` : 'belum ada pengeluaran'}</strong></span>
              <span className="text-[11px] text-zinc-400">Rata-rata bersih 6 bulan: {avgNet >= 0 ? '+' : ''}{formatVal(avgNet)}/bln</span>
            </div>
          </div>
        </div>
      </div>

      {/* Submenu: Cash Advance (Kas di Muka) */}
      {activeSubmenu === 'cb-advance' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Kas di Muka Karyawan (Cash in Advance)</h3>
              <p className="text-xs text-zinc-400">Pengajuan dana talangan tugas luar kota tim operasional &amp; pertanggungjawaban</p>
            </div>
          </div>

          <div className="space-y-3">
            {cashAdvances.map((ca) => (
              <div key={ca.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60 flex items-center justify-between">
                <div>
                  <div className="font-bold text-zinc-900 text-xs font-mono">{ca.advance_number} • {ca.employee_name}</div>
                  <div className="text-[11px] text-zinc-500">{ca.purpose}</div>
                  <div className="text-[10px] text-zinc-400 mt-1">Tanggal Cair: {ca.request_date} • Dept: {ca.department}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono font-bold text-zinc-900 text-sm">
                      {formatVal(ca.amount)}
                    </div>
                    <div className="text-[10px] text-zinc-400">Selesai: {ca.settlement_date || 'Belum'}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                    {ca.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submenu: Bank Reconciliation */}
      {activeSubmenu === 'cb-reconciliation' && (() => {
        const bankLines = cashBankTxs.filter((tx) => tx.account_code === '1-1200');
        const signed = (tx: typeof bankLines[number]) => tx.type === 'IN' ? tx.amount : -tx.amount;
        const cleared = bankLines.filter((tx) => tx.is_reconciled).reduce((sum, tx) => sum + signed(tx), 0);
        const openItems = bankLines.filter((tx) => !tx.is_reconciled).reduce((sum, tx) => sum + signed(tx), 0);
        const book = coa.find((account) => account.code === '1-1200')?.balance || 0;
        const difference = statementBalance - (book - openItems);
        return (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Rekonsiliasi Bank (Bank Reconciliation)</h3>
              <p className="text-xs text-zinc-400">Centang mutasi Bank BCA 1-1200 yang sudah muncul di rekening koran.</p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${Math.abs(difference) < 1 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
              Selisih {formatVal(difference)}
            </span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <label className="font-semibold text-zinc-700">Saldo rekening koran
              <input type="number" value={statementBalance} onChange={(event) => setStatementBalance(Number(event.target.value))} className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono" />
            </label>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3"><p className="text-zinc-500">Saldo buku 1-1200</p><p className="font-mono font-bold">{formatVal(book)}</p></div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3"><p className="text-zinc-500">Mutasi tercocokkan</p><p className="font-mono font-bold">{formatVal(cleared)}</p></div>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-zinc-500">
              <tr><th className="py-2">Cocok</th><th>Tanggal</th><th>Voucher</th><th>Keterangan</th><th className="text-right">Jumlah</th></tr>
            </thead>
            <tbody>
              {bankLines.map((tx) => (
                <tr key={tx.id} className="border-t border-zinc-100">
                  <td className="py-2"><input type="checkbox" checked={tx.is_reconciled} onChange={() => onToggleReconcile?.(tx.id)} /></td>
                  <td>{tx.date}</td>
                  <td className="font-mono">{tx.tx_number}</td>
                  <td>{tx.description}</td>
                  <td className="text-right font-mono">{tx.type === 'OUT' ? '-' : ''}{formatVal(tx.amount)}</td>
                </tr>
              ))}
              {bankLines.length === 0 && <tr><td colSpan={5} className="py-4 text-zinc-400">Belum ada mutasi pada akun 1-1200.</td></tr>}
            </tbody>
          </table>
        </div>
        );
      })()}

      {/* Main Transactions List */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">Buku Mutasi Kas &amp; Bank</h3>
            <p className="text-xs text-zinc-400">Riwayat penerimaan dan pengeluaran kas operasional</p>
          </div>
          <span className="text-xs text-zinc-400">Total: {cashBankTxs.length} transaksi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">No. Voucher</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Akun Kas/Bank</th>
                <th className="py-3 px-4">Keterangan / Memo</th>
                <th className="py-3 px-4 text-center">Tipe</th>
                <th className="py-3 px-4 text-right">Jumlah ({currencySymbol})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {cashBankTxs.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-zinc-800">{tx.tx_number}</td>
                  <td className="py-3 px-4 text-zinc-500">{tx.date}</td>
                  <td className="py-3 px-4 font-semibold text-zinc-900">{tx.account_name}</td>
                  <td className="py-3 px-4 text-zinc-700">
                    <div>{tx.description}</div>
                    {tx.partner_name && (
                      <div className="text-[10px] text-zinc-400">Mitra: {tx.partner_name}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.type === 'IN'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {tx.type === 'IN' ? 'KAS MASUK' : 'KAS KELUAR'}
                    </span>
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-bold ${
                      tx.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'IN' ? '+' : '-'} {formatVal(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Kas Masuk / Kas Keluar */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">
              {txType === 'IN' ? 'Voucher Kas / Bank Masuk' : 'Voucher Kas / Bank Keluar'}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Membukukan mutasi kas riil sekaligus mencatat jurnal penyeimbang di General Ledger
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Akun Kas / Bank
                  </label>
                  <select
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  >
                    <option value="1-1100">1-1100 - Kas Kasir / Operasional</option>
                    <option value="1-1110">1-1110 - Kas Kecil (Petty Cash)</option>
                    <option value="1-1200">1-1200 - Bank BCA Utama (IDR)</option>
                    <option value="1-1210">1-1210 - Bank Mandiri Escrow</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Akun Lawan (Offset)
                  </label>
                  <select
                    value={offsetAccount}
                    onChange={(e) => setOffsetAccount(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  >
                    <option value="6-2000">6-2000 - Beban Listrik, Air &amp; Utilitas</option>
                    <option value="6-1000">6-1000 - Beban Gaji &amp; Upah</option>
                    <option value="4-1000">4-1000 - Pendapatan Penjualan Material</option>
                    <option value="4-2000">4-2000 - Pendapatan Jasa Rekayasa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Transaksi
                  </label>
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Jumlah Nominal (IDR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Mitra / Penerima / Penyetor
                </label>
                <input
                  type="text"
                  placeholder="Nama orang atau vendor..."
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Keterangan / Memo
                </label>
                <textarea
                  rows={2}
                  placeholder="Catatan keperluan pengeluaran kas..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Simpan Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
