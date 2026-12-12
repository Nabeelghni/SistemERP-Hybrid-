import React, { useState, useMemo } from 'react';
import { askConfirm } from '../common/DialogHost';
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
import { ChartOfAccount, JournalEntry, BusinessUnit, FiscalPeriod, BudgetPlan, JournalTemplate, RecurringJournal } from '../../types/idurarErp';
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
  journalTemplates?: JournalTemplate[];
  recurringJournals?: RecurringJournal[];
  onSaveTemplate?: (tpl: { id?: string; name: string; desc: string; lines: JournalTemplate['lines'] }) => { ok: boolean; error?: string };
  onDeleteTemplate?: (id: string) => void;
  onScheduleRecurring?: (templateId: string, firstRun: string) => { ok: boolean; error?: string; number?: string };
  onStopRecurring?: (id: string) => void;
  onRunRecurring?: (today: string) => { posted: string[]; errors: string[] };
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
  journalTemplates = [],
  recurringJournals = [],
  onSaveTemplate,
  onDeleteTemplate,
  onScheduleRecurring,
  onStopRecurring,
  onRunRecurring,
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
  const [recTemplateId, setRecTemplateId] = useState('');
  const [recFirstRun, setRecFirstRun] = useState(() => todayIso());
  const [recurringNotice, setRecurringNotice] = useState<string | null>(null);
  const [tplError, setTplError] = useState<string | null>(null);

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

      {/* Main Tab: Jurnal Berulang */}
      {effectiveTab === 'recurring' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Jurnal berulang</h3>
              <p className="text-xs text-zinc-400">Template jurnal yang diposting otomatis tiap bulan pada tanggal yang sama.</p>
            </div>
            <button
              type="button"
              disabled={!onRunRecurring}
              onClick={() => {
                if (!onRunRecurring) return;
                const { posted, errors } = onRunRecurring(todayIso());
                setRecurringNotice(
                  [posted.length ? `Diposting: ${posted.join(', ')}.` : 'Tidak ada jadwal yang jatuh tempo hari ini.', ...errors].join(' ')
                );
              }}
              className="px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Posting yang jatuh tempo</span>
            </button>
          </div>

          <form
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (!onScheduleRecurring) return;
              const result = onScheduleRecurring(recTemplateId || journalTemplates[0]?.id || '', recFirstRun);
              setRecurringNotice(result.ok ? `Jadwal ${result.number} dibuat.` : result.error || 'Jadwal ditolak.');
            }}
          >
            <div className="md:col-span-2">
              <label htmlFor="rec-template" className="text-xs font-semibold text-zinc-700 block mb-1">Template</label>
              <select id="rec-template" value={recTemplateId || journalTemplates[0]?.id || ''} onChange={(e) => setRecTemplateId(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white">
                {journalTemplates.length === 0 && <option value="">Belum ada template. Buat di Journal Templates.</option>}
                {journalTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rec-first" className="text-xs font-semibold text-zinc-700 block mb-1">Posting pertama</label>
              <input id="rec-first" type="date" value={recFirstRun} onChange={(e) => setRecFirstRun(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
            </div>
            <button type="submit" disabled={journalTemplates.length === 0} className="px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer disabled:opacity-50">
              Jadwalkan bulanan
            </button>
          </form>
          {recurringNotice && <p role="status" className="text-xs font-semibold text-slate-700">{recurringNotice}</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th scope="col" className="py-3 px-3">No. jadwal</th>
                  <th scope="col" className="py-3 px-3">Template</th>
                  <th scope="col" className="py-3 px-3 text-right">Nilai</th>
                  <th scope="col" className="py-3 px-3">Terakhir</th>
                  <th scope="col" className="py-3 px-3">Berikutnya</th>
                  <th scope="col" className="py-3 px-3">Status</th>
                  <th scope="col" className="py-3 px-3"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recurringJournals.length === 0 && (
                  <tr><td colSpan={7} className="py-6 text-center text-zinc-400">Belum ada jurnal berulang.</td></tr>
                )}
                {recurringJournals.map((rec) => {
                  const tpl = journalTemplates.find((t) => t.id === rec.template_id);
                  const amount = tpl ? tpl.lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0) : 0;
                  return (
                    <tr key={rec.id}>
                      <td className="py-3 px-3 font-mono font-semibold text-zinc-900">{rec.number}</td>
                      <td className="py-3 px-3 text-zinc-800">{tpl?.name || `${rec.title} (template dihapus)`}</td>
                      <td className="py-3 px-3 text-right font-mono">{fmt(amount)}</td>
                      <td className="py-3 px-3 text-zinc-600">{rec.last_run || '-'}</td>
                      <td className="py-3 px-3 text-zinc-600">{rec.active ? rec.next_run : '-'}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${rec.active ? 'bg-sky-50 text-sky-800' : 'bg-zinc-100 text-zinc-500'}`}>{rec.active ? 'Aktif' : 'Berhenti'}</span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {rec.active && onStopRecurring && (
                          <button type="button" onClick={() => onStopRecurring(rec.id)} className="text-[11px] font-semibold text-zinc-600 hover:text-rose-700 cursor-pointer">Hentikan</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
                  { code: '', name: '', debit: 0, credit: 0 },
                  { code: '', name: '', debit: 0, credit: 0 },
                ]);
                setTplError(null);
                setShowTemplateModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Template Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {journalTemplates.length === 0 && (
              <p className="text-xs text-zinc-400 md:col-span-3">Belum ada template. Buat template untuk pola jurnal yang sering dipakai, misalnya sewa atau gaji.</p>
            )}
            {journalTemplates.map((t) => (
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
                          setTplLines(t.lines.map((l) => ({ ...l })));
                          setTplError(null);
                          setShowTemplateModal(true);
                        }}
                        className="px-2 py-1 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-100 text-[11px] font-semibold text-zinc-700 cursor-pointer"
                      >
                        Ubah
                      </button>
                      <button
                        title="Hapus Template"
                        onClick={async () => {
                          if (onDeleteTemplate && await askConfirm(`Hapus template "${t.name}"? Jadwal berulang yang memakainya ikut berhenti.`)) {
                            onDeleteTemplate(t.id);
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
                        setExecutionNotice(`Gagal mengeksekusi template: ${err.message}`);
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
                      <option value="">Pilih akun</option>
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
                if (!onSaveTemplate) return;
                const result = onSaveTemplate({ id: editingTemplateId || undefined, name: tplName, desc: tplDesc, lines: tplLines });
                if (!result.ok) {
                  setTplError(result.error || 'Template ditolak.');
                  return;
                }
                setTplError(null);
                setShowTemplateModal(false);
              }}
              className="mt-4 space-y-4"
            >
              {tplError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{tplError}</p>}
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
