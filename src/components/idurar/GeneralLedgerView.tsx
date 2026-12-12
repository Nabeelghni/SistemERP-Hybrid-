import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  CheckCircle2,
  AlertCircle,
  Filter,
  ArrowRight,
  TrendingUp,
  Scale,
  FileSpreadsheet,
  Trash2,
  Calendar,
  Layers,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { ChartOfAccount, JournalEntry, BusinessUnit, FiscalPeriod, BudgetPlan } from '../../types/idurarErp';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { CLOSING_REF, buildFinancials, isHeaderAccount, periodProfitLoss, rolledBalance } from '../../store/hybridErpStore';
import { CancelDocModal } from './CancelDocModal';
import { todayIso } from '../../utils/dateUtils';

interface GeneralLedgerViewProps {
  coa: ChartOfAccount[];
  journals: JournalEntry[];
  activePeriod: FiscalPeriod;
  periods?: FiscalPeriod[];
  currencySymbol: string;
  activeSubmenu?: string;
  budgets?: BudgetPlan[];
  onCreateJournal: (
    date: string,
    description: string,
    lines: { account_code: string; bu_code?: BusinessUnit; debit: number; credit: number; memo?: string }[]
  ) => void;
  reportingCurrency?: string;
  reportingRate?: number;
  onReverseJournal?: (journalId: string, reason: string, date: string) => { ok: boolean; error?: string };
}

export const GeneralLedgerView: React.FC<GeneralLedgerViewProps> = ({
  coa,
  journals,
  activePeriod,
  periods = [],
  currencySymbol,
  activeSubmenu,
  budgets = [],
  onCreateJournal,
  reportingCurrency = 'USD',
  reportingRate = 16150,
  onReverseJournal,
}) => {
  const [reverseTarget, setReverseTarget] = useState<JournalEntry | null>(null);
  const fmt = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const [internalTab, setInternalTab] = useState<'journals' | 'ledger' | 'trial_balance' | 'financials' | 'budgeting' | 'coa9'>('journals');
  const [selectedAccount, setSelectedAccount] = useState<string>(coa[0]?.code || '1-1100');
  const [showAddModal, setShowAddModal] = useState(false);
  const [executionNotice, setExecutionNotice] = useState<string | null>(null);

  // Template CRUD state
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplLines, setTplLines] = useState<{ code: string; name: string; debit: number; credit: number }[]>([
    { code: '6-2000', name: 'Beban Operasional', debit: 1000000, credit: 0 },
    { code: '1-1100', name: 'Kas Operasional', debit: 0, credit: 1000000 },
  ]);

  // New Journal Form state
  const [journalDate, setJournalDate] = useState(() => todayIso());
  const [journalDesc, setJournalDesc] = useState('');
  const [journalLines, setJournalLines] = useState<
    { account_code: string; bu_code: BusinessUnit; debit: number; credit: number; memo: string }[]
  >([
    { account_code: '1-1100', bu_code: 'COMMON', debit: 0, credit: 0, memo: '' },
    { account_code: '6-2000', bu_code: 'COMMON', debit: 0, credit: 0, memo: '' },
  ]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [divisionBook, setDivisionBook] = useState('ALL');
  const [recurringSchedules, setRecurringSchedules] = useState([
    {
      id: 'rec-001',
      number: 'REC-2026-001',
      title: 'Sewa kantor Sudirman',
      freq: 'Bulanan (Tgl 28)',
      debit_code: '6-3000',
      credit_code: '1-1200',
      debit_acc: '6-3000 Beban Sewa Kantor',
      credit_acc: '1-1200 Bank BCA',
      amount: 4500000,
      next_run: '2026-11-28',
      status: 'SCHEDULED',
    },
    {
      id: 'rec-002',
      number: 'REC-2026-002',
      title: 'Akrual gaji teknisi',
      freq: 'Bulanan (Akhir Bulan)',
      debit_code: '6-1000',
      credit_code: '2-1200',
      debit_acc: '6-1000 Beban Gaji',
      credit_acc: '2-1200 Hutang Gaji',
      amount: 6500000,
      next_run: '2026-11-30',
      status: 'SCHEDULED',
    },
  ]);

  const [templatesList, setTemplatesList] = useState([
    {
      id: 'tmpl-1',
      name: 'Beban Gaji & Upah Karyawan',
      desc: 'Pencatatan payroll bulanan dengan potongan PPh 21 dan BPJS',
      lines: [
        { code: '6-1000', name: 'Beban Gaji & Upah', debit: 25000000, credit: 0 },
        { code: '2-1200', name: 'Hutang PPh 21 & BPJS', debit: 0, credit: 1500000 },
        { code: '1-1200', name: 'Bank BCA Utama', debit: 0, credit: 23500000 },
      ],
    },
    {
      id: 'tmpl-2',
      name: 'Pembayaran Utilitas & Operasional Kantor',
      desc: 'Listrik PLN, PDAM, Internet Fiber Optic kantor perwakilan',
      lines: [
        { code: '6-2000', name: 'Beban Listrik, Air & Komunikasi', debit: 3200000, credit: 0 },
        { code: '1-1100', name: 'Kas Kasir / Operasional', debit: 0, credit: 3200000 },
      ],
    },
    {
      id: 'tmpl-3',
      name: 'Pendapatan Diterima di Muka (Unearned Revenue)',
      desc: 'Penerimaan uang muka termin proyek jasa sebelum pekerjaan selesai',
      lines: [
        { code: '1-1200', name: 'Bank BCA Utama', debit: 15000000, credit: 0 },
        { code: '2-1300', name: 'Pendapatan Diterima di Muka', debit: 0, credit: 15000000 },
      ],
    },
  ]);

  // Sync with activeSubmenu passed from Top Submenu Header
  const effectiveTab = useMemo(() => {
    if (!activeSubmenu) return internalTab;
    if (activeSubmenu === 'gl-general') return 'journals';
    if (activeSubmenu === 'gl-recurring') return 'recurring';
    if (activeSubmenu === 'gl-template') return 'templates';
    if (activeSubmenu === 'gl-ledger') return 'ledger';
    if (activeSubmenu === 'gl-trial-balance') return 'trial_balance';
    if (activeSubmenu === 'gl-balance-sheet' || activeSubmenu === 'gl-income-statement' || activeSubmenu === 'gl-reports') return 'financials';
    if (activeSubmenu === 'gl-budgeting') return 'budgeting';
    if (activeSubmenu === 'gl-coa9') return 'coa9';
    return internalTab;
  }, [activeSubmenu, internalTab]);

  const totalDebit = journalLines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = journalLines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const handleAddLine = () => {
    setJournalLines([
      ...journalLines,
      { account_code: postingAccounts[0]?.code || '1-1100', bu_code: 'COMMON', debit: 0, credit: 0, memo: '' },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (journalLines.length <= 2) return;
    setJournalLines(journalLines.filter((_, i) => i !== idx));
  };

  const handleSubmitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!journalDesc.trim()) {
      setErrorMessage('Deskripsi / keterangan jurnal wajib diisi.');
      return;
    }
    if (!isBalanced) {
      setErrorMessage(`Jurnal tidak seimbang! Total Debet (${totalDebit.toLocaleString()}) != Total Kredit (${totalCredit.toLocaleString()}).`);
      return;
    }

    try {
      onCreateJournal(journalDate, journalDesc, journalLines);
      setShowAddModal(false);
      setJournalDesc('');
      setJournalLines([
        { account_code: '1-1100', bu_code: 'COMMON', debit: 0, credit: 0, memo: '' },
        { account_code: '6-2000', bu_code: 'COMMON', debit: 0, credit: 0, memo: '' },
      ]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan jurnal.');
    }
  };

  // Trial balance and statements from posting accounts only (headers roll up, contra accounts subtract).
  const fin = useMemo(() => buildFinancials(coa), [coa]);
  const postingAccounts = useMemo(() => coa.filter((a) => !isHeaderAccount(a, coa)), [coa]);
  const trialBalanceData = useMemo(
    () => fin.trialBalance.filter((acc) => divisionBook === 'ALL' || acc.division === divisionBook),
    [fin, divisionBook]
  );
  const totalTbDebit = trialBalanceData.reduce((s, a) => s + a.debitBalance, 0);
  const totalTbCredit = trialBalanceData.reduce((s, a) => s + a.creditBalance, 0);
  const tbBalanced = Math.abs(totalTbDebit - totalTbCredit) < 0.01;

  const { assets: totalAssets, liabilities: totalLiabilities, equity: totalEquity } = fin;
  // Income statement: year to date from account balances, or one period from its journals.
  const [plPeriodId, setPlPeriodId] = useState<string>('YTD');
  const plPeriod = periods.find((p) => p.id === plPeriodId);
  const pl = useMemo(
    () => (plPeriod ? periodProfitLoss(journals, coa, plPeriod.start_date, plPeriod.end_date) : fin),
    [plPeriod, journals, coa, fin]
  );
  const { revenue: totalRevenue, cogs: totalCogs, grossProfit, expense: totalExpense, netIncome } = pl;

  // Selected ledger lines
  const ledgerLines = useMemo(() => {
    const list: {
      date: string;
      journal_number: string;
      desc: string;
      debit: number;
      credit: number;
      memo?: string;
    }[] = [];

    journals.forEach((j) => {
      j.lines.forEach((l) => {
        if (l.account_code === selectedAccount) {
          list.push({
            date: j.date,
            journal_number: j.journal_number,
            desc: j.description,
            debit: l.debit,
            credit: l.credit,
            memo: l.memo,
          });
        }
      });
    });
    return list;
  }, [journals, selectedAccount]);

  // Export column definitions
  const journalExportCols: ExportColumn<JournalEntry>[] = [
    { header: 'No. Jurnal', key: 'journal_number' },
    { header: 'Tanggal', key: 'date' },
    { header: 'Sumber', key: 'source_type' },
    { header: 'Keterangan', key: 'description' },
    { header: 'Total Debet', key: 'total_debit', format: (v) => fmt(Number(v)) },
    { header: 'Total Kredit', key: 'total_credit', format: (v) => fmt(Number(v)) },
  ];

  const trialBalanceCols: ExportColumn<any>[] = [
    { header: 'Kode Akun', key: 'code' },
    { header: 'Nama Akun', key: 'name' },
    { header: 'Kategori', key: 'category' },
    { header: 'Debet', key: 'debitBalance', format: (v) => fmt(Number(v)) },
    { header: 'Kredit', key: 'creditBalance', format: (v) => fmt(Number(v)) },
  ];

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Sleek Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-50 text-[#FF5B22] border border-orange-200/60">
              Modul A
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              General Ledger & Jurnal
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Pembukuan berimbang otomatis D = K dan Laporan Keuangan multi-level
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {effectiveTab === 'journals' && (
            <ExportDropdown
              filename="Jurnal_Umum_HYBRID"
              title="Laporan Jurnal Transaksi Umum"
              columns={journalExportCols}
              data={journals}
            />
          )}
          {effectiveTab === 'trial_balance' && (
            <ExportDropdown
              filename="Neraca_Saldo_HYBRID"
              title="Laporan Neraca Saldo (Trial Balance)"
              columns={trialBalanceCols}
              data={trialBalanceData}
            />
          )}
          {/* Strictly only display "+ Entri Jurnal" on Jurnal Umum tab as requested */}
          {effectiveTab === 'journals' && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white font-semibold text-xs shadow-xs shadow-orange-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Entri Jurnal Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Execution Notice Feedback Toast */}
      {executionNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs font-semibold">{executionNotice}</span>
          </div>
          <button
            onClick={() => setExecutionNotice(null)}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 px-2 py-1 rounded-lg hover:bg-emerald-100"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Tab 1: Jurnal Transaksi */}
      {effectiveTab === 'journals' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                {activeSubmenu === 'gl-recurring'
                  ? 'Jurnal Berulang (Recurring Journals)'
                  : activeSubmenu === 'gl-template'
                  ? 'Template Jurnal Transaksi Standar'
                  : 'Daftar Jurnal Transaksi (General Journal)'}
              </h3>
              <p className="text-xs text-zinc-400">
                Setiap baris divalidasi dengan aturan baku Debet = Kredit
              </p>
            </div>
            <div className="text-xs text-zinc-500">
              Periode Aktif: <strong className="text-zinc-800">{activePeriod.name}</strong>
            </div>
          </div>

          <div className="space-y-3">
            {journals.map((j) => (
              <div
                key={j.id}
                className="p-4 rounded-xl border border-zinc-200/70 hover:border-zinc-300 transition-colors bg-zinc-50/50"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200/60">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                      {j.journal_number}
                    </span>
                    <span className="text-xs font-semibold text-zinc-900">{j.description}</span>
                    {j.source_ref && (
                      <span className="text-[10px] text-zinc-400 font-mono">Ref: {j.source_ref}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-zinc-500">
                    {j.is_reversed && <span className="text-[10px] font-semibold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">Sudah dibalik</span>}
                    <span>{j.date}</span>
                    <span className="font-mono font-bold text-zinc-900">
                      {fmt(j.total_debit)}
                    </span>
                    {onReverseJournal && j.source_type === 'GENERAL' && !j.is_reversed && !(j.source_ref || '').startsWith(CLOSING_REF) && (
                      <button type="button" onClick={() => setReverseTarget(j)} className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer">
                        Balik jurnal
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="text-[10px] uppercase font-semibold text-zinc-400 border-b border-zinc-100">
                        <th className="py-1 px-2">Kode Akun</th>
                        <th className="py-1 px-2">Nama Akun</th>
                        <th className="py-1 px-2">BU</th>
                        <th className="py-1 px-2 text-right">Debet</th>
                        <th className="py-1 px-2 text-right">Kredit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {j.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="py-1.5 px-2 font-mono text-zinc-600">{l.account_code}</td>
                          <td className="py-1.5 px-2 font-medium text-zinc-800">{l.account_name}</td>
                          <td className="py-1.5 px-2 text-[10px] text-zinc-400">{l.bu_code || '-'}</td>
                          <td className="py-1.5 px-2 text-right font-mono text-zinc-900">
                            {l.debit > 0 ? fmt(l.debit) : '-'}
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono text-zinc-900">
                            {l.credit > 0 ? fmt(l.credit) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {reverseTarget && onReverseJournal && (
        <CancelDocModal
          title="Balik jurnal"
          docLabel={`${reverseTarget.journal_number} · ${reverseTarget.description} · ${fmt(reverseTarget.total_debit)}`}
          note="Jurnal asal tetap tersimpan. Jurnal baru dengan debit dan kredit ditukar diposting pada tanggal di bawah."
          confirmLabel="Balik jurnal"
          onConfirm={(reason, date) => onReverseJournal(reverseTarget.id, reason, date)}
          onDone={() => setReverseTarget(null)}
        />
      )}

      {/* Main Tab: Jurnal Berulang (Recurring Journals Schedule) */}
      {effectiveTab === 'recurring' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Jadwal Jurnal Berulang (Recurring Journal Schedule)</h3>
              <p className="text-xs text-zinc-400">Otomasi penjurnalan berkala untuk depresiasi, amortisasi sewa, dan akrual periodik</p>
            </div>
            <button
              onClick={() => {
                const due = recurringSchedules.filter((item) => item.status === 'SCHEDULED');
                if (due.length === 0) {
                  setErrorMessage('Tidak ada jadwal yang belum dijalankan.');
                  return;
                }
                try {
                  due.forEach((item) => onCreateJournal(item.next_run, item.title, [
                    { account_code: item.debit_code, debit: item.amount, credit: 0 },
                    { account_code: item.credit_code, debit: 0, credit: item.amount },
                  ]));
                  setRecurringSchedules((prev) => prev.map((item) => {
                    if (item.status !== 'SCHEDULED') return item;
                    const next = new Date(`${item.next_run}T00:00:00`);
                    next.setMonth(next.getMonth() + 1);
                    return { ...item, status: 'POSTED', next_run: next.toISOString().slice(0, 10) };
                  }));
                  setErrorMessage(`Jurnal berulang dibukukan: ${due.map((item) => item.number).join(', ')}.`);
                } catch (error) {
                  setErrorMessage(error instanceof Error ? error.message : 'Jurnal berulang ditolak.');
                }
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Jalankan Jurnal Berulang Sekarang</span>
            </button>
            <button
              type="button"
              onClick={() => setRecurringSchedules((prev) => prev.map((item) => ({ ...item, status: 'SCHEDULED' })))}
              className="px-3.5 py-1.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              Aktifkan jadwal berikutnya
            </button>
          </div>
          {errorMessage && <p className="text-xs font-semibold text-slate-700">{errorMessage}</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-3">No. Jadwal</th>
                  <th className="py-3 px-3">Nama Transaksi Berulang</th>
                  <th className="py-3 px-3">Frekuensi</th>
                  <th className="py-3 px-3">Akun Debet</th>
                  <th className="py-3 px-3">Akun Kredit</th>
                  <th className="py-3 px-3 text-right">Nilai Voucher</th>
                  <th className="py-3 px-3 text-center">Jatuh Tempo Berikutnya</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono">
                {recurringSchedules.map((rec) => (
                  <tr key={rec.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-3 font-bold text-indigo-700">{rec.number}</td>
                    <td className="py-3 px-3 font-sans font-semibold text-zinc-900">{rec.title}</td>
                    <td className="py-3 px-3 font-sans text-zinc-600">{rec.freq}</td>
                    <td className="py-3 px-3 text-emerald-700 text-[11px]">{rec.debit_acc}</td>
                    <td className="py-3 px-3 text-rose-700 text-[11px]">{rec.credit_acc}</td>
                    <td className="py-3 px-3 text-right font-bold text-zinc-900">
                      {fmt(rec.amount)}
                    </td>
                    <td className="py-3 px-3 text-center text-zinc-600">{rec.next_run}</td>
                    <td className="py-3 px-3 text-center font-sans">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Tab: Template Jurnal Standar dengan CRUD & Eksekusi Langsung */}
      {effectiveTab === 'templates' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Template Jurnal Standar (Quick Presets)</h3>
              <p className="text-xs text-zinc-400">
                Pola pencatatan transaksi baku yang dapat digunakan atau dieksekusi langsung untuk mempercepat pembukuan
              </p>
            </div>
            <button
              onClick={() => {
                setEditingTemplateId(null);
                setTplName('');
                setTplDesc('');
                setTplLines([
                  { code: '6-2000', name: 'Beban Listrik, Air & Komunikasi', debit: 2500000, credit: 0 },
                  { code: '1-1100', name: 'Kas Kasir / Operasional', debit: 0, credit: 2500000 },
                ]);
                setShowTemplateModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Template Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {templatesList.map((t) => (
              <div key={t.id} className="p-5 rounded-2xl bg-zinc-50/80 border border-zinc-200/80 flex flex-col justify-between space-y-4 hover:shadow-md transition-all">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-zinc-900">{t.name}</h4>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        title="Ubah Template"
                        onClick={() => {
                          setEditingTemplateId(t.id);
                          setTplName(t.name);
                          setTplDesc(t.desc);
                          setTplLines(t.lines);
                          setShowTemplateModal(true);
                        }}
                        className="px-2 py-1 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-100 text-[11px] font-semibold text-zinc-700 cursor-pointer"
                      >
                        Ubah
                      </button>
                      <button
                        title="Hapus Template"
                        onClick={() => {
                          if (confirm(`Hapus template "${t.name}"?`)) {
                            setTemplatesList((prev) => prev.filter((item) => item.id !== t.id));
                          }
                        }}
                        className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{t.desc}</p>
                </div>

                {/* Slices of Accounts */}
                <div className="bg-white rounded-xl p-3 border border-zinc-200/70 text-xs space-y-1.5 font-mono shadow-2xs">
                  {t.lines.map((l, lIdx) => (
                    <div key={lIdx} className="flex justify-between items-center text-[11px]">
                      <span className="text-zinc-700 truncate max-w-[170px]">{l.code} {l.name}</span>
                      <span className={`font-bold ${l.debit > 0 ? 'text-emerald-700' : 'text-zinc-900'}`}>
                        {l.debit > 0 ? `D: ${fmt(l.debit)}` : `K: ${fmt(l.credit)}`}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Direct Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-200/60">
                  <button
                    onClick={() => {
                      try {
                        onCreateJournal(
                          journalDate,
                          `[Posting Otomatis] ${t.name}`,
                          t.lines.map((l) => ({
                            account_code: l.code,
                            bu_code: 'COMMON',
                            debit: l.debit,
                            credit: l.credit,
                            memo: t.name,
                          }))
                        );
                        setExecutionNotice(`Template "${t.name}" berhasil dieksekusi. Jurnal masuk ke General Ledger dan Cash & Bank.`);
                        setTimeout(() => setExecutionNotice(null), 6000);
                      } catch (err: any) {
                        alert(`Gagal mengeksekusi template: ${err.message}`);
                      }
                    }}
                    className="py-2 px-3 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Eksekusi</span>
                  </button>
                  <button
                    onClick={() => {
                      setJournalDesc(t.name);
                      setJournalLines(
                        t.lines.map((l) => ({
                          account_code: l.code,
                          bu_code: 'COMMON',
                          debit: l.debit,
                          credit: l.credit,
                          memo: t.name,
                        }))
                      );
                      setShowAddModal(true);
                    }}
                    className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Sesuaikan</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Tab 2: Buku Besar (Ledger by CoA) */}
      {effectiveTab === 'ledger' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Buku Besar Pembantu Akun (Ledger)</h3>
              <p className="text-xs text-zinc-400">Kartu mutasi transaksi untuk akun yang dipilih</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-medium">Pilih Akun:</span>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 focus:outline-none"
              >
                {coa.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} - {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">No. Jurnal</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4 text-right">Debet</th>
                  <th className="py-3 px-4 text-right">Kredit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {ledgerLines.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-zinc-400">
                      Belum ada mutasi jurnal untuk akun ini pada periode terpilih.
                    </td>
                  </tr>
                ) : (
                  ledgerLines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-4 text-zinc-500">{line.date}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-indigo-700">{line.journal_number}</td>
                      <td className="py-2.5 px-4 font-medium text-zinc-900">{line.desc}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-900">
                        {line.debit > 0 ? fmt(line.debit) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-900">
                        {line.credit > 0 ? fmt(line.credit) : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Tab 3: Neraca Saldo (Trial Balance) */}
      {effectiveTab === 'trial_balance' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Laporan Neraca Saldo (Trial Balance)</h3>
              <p className="text-xs text-zinc-400">Buku divisi memakai saldo akun. Kolom {reportingCurrency} adalah translasi 1 {reportingCurrency} = {reportingRate.toLocaleString('id-ID')} IDR, bukan jurnal kedua.</p>
            </div>
            <select value={divisionBook} onChange={(event) => setDivisionBook(event.target.value)} className="rounded-xl border border-zinc-200 px-3 py-2 text-xs">
              <option value="ALL">Semua divisi</option>
              {Array.from(new Set(coa.map((item) => item.division).filter(Boolean))).map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${tbBalanced ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                {tbBalanced ? 'Seimbang' : `Selisih ${fmt(Math.abs(totalTbDebit - totalTbCredit))}`}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Kode Akun</th>
                  <th className="py-3 px-4">Nama Akun</th>
                  <th className="py-3 px-4">Klasifikasi</th>
                  <th className="py-3 px-4 text-right">Saldo Debet</th>
                  <th className="py-3 px-4 text-right">Saldo Kredit</th>
                  <th className="py-3 px-4">Divisi</th>
                  <th className="py-3 px-4 text-right">{reportingCurrency}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {trialBalanceData.map((acc) => (
                  <tr key={acc.code} className="hover:bg-zinc-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-zinc-700">{acc.code}</td>
                    <td className="py-2.5 px-4 font-medium text-zinc-900">{acc.name}</td>
                    <td className="py-2.5 px-4 text-[10px] uppercase font-bold text-zinc-400">{acc.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                      {acc.debitBalance > 0 ? fmt(acc.debitBalance) : '-'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                      {acc.creditBalance > 0 ? fmt(acc.creditBalance) : '-'}
                    </td>
                    <td className="py-2.5 px-4 text-[10px] font-bold text-zinc-500">{acc.division || '-'}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-zinc-700">
                      {((acc.debitBalance - acc.creditBalance) / Math.max(1, reportingRate)).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-zinc-100/80 font-bold border-t-2 border-zinc-300">
                  <td colSpan={3} className="py-3 px-4 text-right uppercase text-zinc-700">Total Neraca Saldo:</td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-700">
                    {fmt(totalTbDebit)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-700">
                    {fmt(totalTbCredit)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Main Tab 4: Laporan Keuangan (Neraca & Laba Rugi) */}
      {effectiveTab === 'financials' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeSubmenu !== 'gl-balance-sheet' && (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-zinc-900">Laporan Laba Rugi</h3>
              <select
                aria-label="Periode laporan laba rugi"
                value={plPeriodId}
                onChange={(e) => setPlPeriodId(e.target.value)}
                className="text-xs border border-zinc-200 rounded-lg px-2 py-1.5 bg-white text-zinc-700"
              >
                <option value="YTD">Tahun berjalan (s.d. hari ini)</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Total Pendapatan Usaha</span>
                <span className="font-mono font-bold text-zinc-900">{fmt(totalRevenue)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Harga Pokok Penjualan (HPP)</span>
                <span className="font-mono text-rose-600">({fmt(totalCogs)})</span>
              </div>
              <div className="flex justify-between py-2 bg-zinc-50 px-3 rounded-xl font-bold">
                <span>Laba Kotor</span>
                <span className="font-mono text-indigo-700">{fmt(grossProfit)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Total Beban Operasional</span>
                <span className="font-mono text-rose-600">({fmt(totalExpense)})</span>
              </div>
              <div className="flex justify-between py-3 bg-emerald-50 text-emerald-900 px-3 rounded-xl font-extrabold text-sm border border-emerald-200">
                <span>{plPeriod ? `Laba Bersih ${plPeriod.name}` : 'Laba Bersih Tahun Berjalan'}</span>
                <span className="font-mono">{fmt(netIncome)}</span>
              </div>
            </div>
          </div>
          )}

          {activeSubmenu !== 'gl-income-statement' && (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-zinc-900">Neraca (Balance Sheet)</h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Total Aktiva / Aset</span>
                <span className="font-mono font-bold text-zinc-900">{fmt(totalAssets)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Total Kewajiban (Hutang)</span>
                <span className="font-mono font-semibold text-zinc-800">{fmt(totalLiabilities)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-zinc-100">
                <span className="font-semibold text-zinc-700">Ekuitas & Laba Berjalan</span>
                <span className="font-mono font-semibold text-zinc-800">{fmt(totalEquity)}</span>
              </div>
              <div className="flex justify-between py-3 bg-blue-50 text-blue-900 px-3 rounded-xl font-extrabold text-sm border border-blue-200">
                <span>Total Kewajiban & Ekuitas</span>
                <span className="font-mono">{fmt(totalLiabilities + totalEquity)}</span>
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Main Tab 5: Budgeting */}
      {effectiveTab === 'budgeting' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Budgeting & Pengendalian Anggaran (Point A)</h3>
              <p className="text-xs text-zinc-400">Monitoring plafon anggaran tahun fiskal 2026 vs realisasi pembukuan riil</p>
            </div>
          </div>

          <div className="space-y-3">
            {budgets.map((b) => {
              const pct = b.allocated_budget > 0 ? Math.round((b.actual_spent / b.allocated_budget) * 100) : 0;
              return (
                <div key={b.id} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <span className="font-bold text-zinc-900 text-xs">{b.account_code} - {b.account_name}</span>
                      <span className="ml-2 text-[10px] text-zinc-400 font-semibold uppercase">Dept: {b.department}</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-zinc-800">
                      {fmt(b.actual_spent)} / {fmt(b.allocated_budget)} ({pct}%)
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 90 ? 'bg-rose-500' : pct > 75 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Tab 6: CoA 9-Levels */}
      {effectiveTab === 'coa9' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Chart of Accounts Bertingkat 9 Level (CoA 9-Levels)</h3>
              <p className="text-xs text-zinc-400">Hierarki bagan akun enterprise dengan pemisahan Divisi & Departemen</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4">Kode Akun</th>
                  <th className="py-3 px-4">Nama Akun</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Divisi & Dept</th>
                  <th className="py-3 px-4 text-right">Saldo Terkini</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {coa.map((a) => (
                  <tr key={a.code} className={`hover:bg-zinc-50 ${a.level === 1 ? 'bg-zinc-50/60 font-bold' : ''}`}>
                    <td className="py-2.5 px-4 font-mono text-zinc-400">L{a.level || 1}</td>
                    <td className="py-2.5 px-4 font-mono text-indigo-700">{a.code}</td>
                    <td className="py-2.5 px-4" style={{ paddingLeft: `${(a.level || 1) * 16}px` }}>
                      {a.name}
                    </td>
                    <td className="py-2.5 px-4 text-[10px] uppercase font-bold text-zinc-400">{a.category}</td>
                    <td className="py-2.5 px-4 text-[11px] text-zinc-500">{a.division || '-'}{a.department ? ` / ${a.department}` : ''}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                      {fmt(rolledBalance(a, coa))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Entri Jurnal Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Entri Jurnal Umum Double-Entry</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Setiap transaksi wajib memenuhi kaidah Akuntansi Baku (Debit = Kredit)
            </p>

            {errorMessage && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2 border border-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitJournal} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal Transaksi</label>
                  <input
                    type="date"
                    required
                    value={journalDate}
                    onChange={(e) => setJournalDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Keterangan / Memo</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pembayaran Biaya Listrik Kantor"
                    value={journalDesc}
                    onChange={(e) => setJournalDesc(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Lines */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-zinc-700">Baris Akun Jurnal:</span>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-xs text-indigo-600 font-semibold hover:underline"
                  >
                    + Tambah Baris
                  </button>
                </div>

                {journalLines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={line.account_code}
                      onChange={(e) => {
                        const copy = [...journalLines];
                        copy[idx].account_code = e.target.value;
                        setJournalLines(copy);
                      }}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white"
                    >
                      {postingAccounts.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.code} - {a.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      placeholder="Debet"
                      value={line.debit || ''}
                      onChange={(e) => {
                        const copy = [...journalLines];
                        copy[idx].debit = Number(e.target.value);
                        setJournalLines(copy);
                      }}
                      className="w-28 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 font-mono text-right"
                    />

                    <input
                      type="number"
                      placeholder="Kredit"
                      value={line.credit || ''}
                      onChange={(e) => {
                        const copy = [...journalLines];
                        copy[idx].credit = Number(e.target.value);
                        setJournalLines(copy);
                      }}
                      className="w-28 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 font-mono text-right"
                    />

                    {journalLines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="text-zinc-400 hover:text-rose-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Balance Summary */}
              <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200 flex justify-between items-center text-xs">
                <div>
                  Total Debet:{' '}
                  <strong className="font-mono">{fmt(totalDebit)}</strong>
                </div>
                <div>
                  Total Kredit:{' '}
                  <strong className="font-mono">{fmt(totalCredit)}</strong>
                </div>
                <div>
                  {isBalanced ? (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Seimbang
                    </span>
                  ) : (
                    <span className="text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" /> Belum Seimbang
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isBalanced}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white shadow-xs"
                >
                  Posting Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat / Ubah Template Jurnal Standar */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">
              {editingTemplateId ? 'Ubah Template Jurnal' : 'Buat Template Jurnal Baru'}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Konfigurasi template voucher debit dan kredit yang dapat dieksekusi sewaktu-waktu
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tDeb = tplLines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
                const tCred = tplLines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
                if (Math.abs(tDeb - tCred) > 0.01) {
                  alert(`Template tidak seimbang! Total Debet (${tDeb.toLocaleString()}) != Total Kredit (${tCred.toLocaleString()})`);
                  return;
                }
                if (!tplName.trim()) {
                  alert('Nama template wajib diisi.');
                  return;
                }

                if (editingTemplateId) {
                  setTemplatesList((prev) =>
                    prev.map((item) =>
                      item.id === editingTemplateId
                        ? { ...item, name: tplName, desc: tplDesc, lines: tplLines }
                        : item
                    )
                  );
                } else {
                  const newTpl = {
                    id: `tmpl-${Date.now()}`,
                    name: tplName,
                    desc: tplDesc,
                    lines: tplLines,
                  };
                  setTemplatesList((prev) => [...prev, newTpl]);
                }
                setShowTemplateModal(false);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Nama Template</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pembayaran Biaya Listrik & Air PLN"
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#FF5B22]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Keterangan / Deskripsi Operasional</label>
                <input
                  type="text"
                  placeholder="Keterangan singkat fungsi transaksi ini"
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#FF5B22]"
                />
              </div>

              {/* Template Line items */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-zinc-700">Baris Akun Preset:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTplLines([
                        ...tplLines,
                        { code: coa[0]?.code || '1-1100', name: coa[0]?.name || '', debit: 0, credit: 0 },
                      ]);
                    }}
                    className="text-xs text-[#FF5B22] font-semibold hover:underline cursor-pointer"
                  >
                    + Tambah Baris Akun
                  </button>
                </div>

                {tplLines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={line.code}
                      onChange={(e) => {
                        const copy = [...tplLines];
                        const found = coa.find((a) => a.code === e.target.value);
                        copy[idx].code = e.target.value;
                        copy[idx].name = found?.name || '';
                        setTplLines(copy);
                      }}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white"
                    >
                      {postingAccounts.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.code} - {a.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      placeholder="Debet"
                      value={line.debit || ''}
                      onChange={(e) => {
                        const copy = [...tplLines];
                        copy[idx].debit = Number(e.target.value);
                        setTplLines(copy);
                      }}
                      className="w-28 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 font-mono text-right"
                    />

                    <input
                      type="number"
                      placeholder="Kredit"
                      value={line.credit || ''}
                      onChange={(e) => {
                        const copy = [...tplLines];
                        copy[idx].credit = Number(e.target.value);
                        setTplLines(copy);
                      }}
                      className="w-28 text-xs px-2.5 py-1.5 rounded-xl border border-zinc-200 font-mono text-right"
                    />

                    {tplLines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setTplLines(tplLines.filter((_, i) => i !== idx))}
                        className="text-zinc-400 hover:text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Template Balance summary */}
              <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200 flex justify-between items-center text-xs">
                <div>
                  Total Debet:{' '}
                  <strong className="font-mono">{fmt(tplLines.reduce((s, l) => s + (Number(l.debit) || 0), 0))}</strong>
                </div>
                <div>
                  Total Kredit:{' '}
                  <strong className="font-mono">{fmt(tplLines.reduce((s, l) => s + (Number(l.credit) || 0), 0))}</strong>
                </div>
                <div>
                  {Math.abs(tplLines.reduce((s, l) => s + (Number(l.debit) || 0), 0) - tplLines.reduce((s, l) => s + (Number(l.credit) || 0), 0)) < 0.01 && tplLines.reduce((s, l) => s + (Number(l.debit) || 0), 0) > 0 ? (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Seimbang
                    </span>
                  ) : (
                    <span className="text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" /> Belum Seimbang
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#FF5B22] hover:bg-[#e04e1c] text-white shadow-xs cursor-pointer"
                >
                  {editingTemplateId ? 'Simpan Perubahan' : 'Buat Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
