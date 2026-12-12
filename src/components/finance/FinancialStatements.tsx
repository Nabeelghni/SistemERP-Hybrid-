import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CheckCircle2, X, AlertTriangle } from 'lucide-react';
import type { ChartOfAccount, FiscalPeriod, JournalEntry } from '../../types/idurarErp';
import {
  accountLedger, balanceSheet, cashFlow, previousRange, profitLossRows, profitLossTotals, withOpening, type StatementRow,
} from '../../store/statements';
import { downloadCsv } from '../erp/ListView';
import { todayIso } from '../../utils/dateUtils';

type Report = 'pl' | 'bs' | 'cf';

interface Props {
  coa: ChartOfAccount[];
  journals: JournalEntry[];
  periods: FiscalPeriod[];
  fmt: (n: number) => string;
  initial?: Report;
}

const pct = (now: number, before: number) => (Math.abs(before) < 0.01 ? null : ((now - before) / Math.abs(before)) * 100);
const monthName = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Laba rugi, neraca and arus kas per account, any period, compared with the period before, every amount opens its ledger.
export const FinancialStatements: React.FC<Props> = ({ coa, journals: posted, periods, fmt, initial = 'pl' }) => {
  // Balances without journals (seed or migrated data) enter as one opening entry at the start of the books.
  const openingDate = useMemo(() => [...periods.map((p) => p.start_date), ...posted.map((j) => j.date)].sort()[0] || todayIso(), [periods, posted]);
  const journals = useMemo(() => withOpening(coa, posted, openingDate), [coa, posted, openingDate]);
  const today = todayIso();
  const year = today.slice(0, 4);
  const ranges = useMemo(() => [
    { id: 'ytd', label: `Tahun berjalan ${year}`, from: `${year}-01-01`, to: today },
    ...[...periods].sort((a, b) => b.start_date.localeCompare(a.start_date)).map((p) => ({ id: p.id, label: p.name, from: p.start_date, to: p.end_date })),
    { id: 'ly', label: `Tahun ${Number(year) - 1}`, from: `${Number(year) - 1}-01-01`, to: `${Number(year) - 1}-12-31` },
  ], [periods, today, year]);

  const [report, setReport] = useState<Report>(initial);
  const [rangeId, setRangeId] = useState('ytd');
  const [compare, setCompare] = useState(true);
  const [showZero, setShowZero] = useState(false);
  const [drill, setDrill] = useState<StatementRow | null>(null);

  const range = ranges.find((r) => r.id === rangeId) || ranges[0];
  const prev = rangeId === 'ytd' ? { from: `${Number(year) - 1}-01-01`, to: `${Number(year) - 1}${today.slice(4)}` } : previousRange(range.from, range.to);
  const prevLabel = rangeId === 'ytd' ? `s.d. ${longDate(prev.to)}` : range.from.slice(5, 7) === range.to.slice(5, 7) ? monthName(prev.from) : `${prev.from} s.d. ${prev.to}`;

  const pl = useMemo(() => profitLossRows(coa, journals, range.from, range.to), [coa, journals, range.from, range.to]);
  const plPrev = useMemo(() => profitLossRows(coa, journals, prev.from, prev.to), [coa, journals, prev.from, prev.to]);
  const plT = profitLossTotals(pl);
  const plPrevT = profitLossTotals(plPrev);
  const bs = useMemo(() => balanceSheet(coa, journals, range.to), [coa, journals, range.to]);
  const bsPrev = useMemo(() => balanceSheet(coa, journals, prev.to), [coa, journals, prev.to]);
  const cf = useMemo(() => cashFlow(coa, journals, range.from, range.to), [coa, journals, range.from, range.to]);
  const prevAmount = (rows: StatementRow[], code: string) => rows.find((r) => r.code === code)?.amount || 0;

  // One sentence that explains the result: direction, size, and the account that moved it most.
  const insight = useMemo(() => {
    const change = pct(plT.netIncome, plPrevT.netIncome);
    const drivers = pl.map((r) => {
      const before = prevAmount(plPrev, r.code);
      const effect = (r.category === 'REVENUE' ? 1 : -1) * (r.amount - before);
      return { r, effect, delta: r.amount - before };
    }).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
    const top = drivers[0];
    const head = change === null
      ? `Laba bersih ${fmt(plT.netIncome)}.`
      : `Laba bersih ${change >= 0 ? 'naik' : 'turun'} ${Math.abs(change).toFixed(0)}% dibanding ${prevLabel}.`;
    if (!top || Math.abs(top.effect) < 1) return head;
    return `${head} Penggerak terbesar: ${top.r.name} ${top.delta >= 0 ? 'naik' : 'turun'} ${fmt(Math.abs(top.delta))}.`;
  }, [pl, plPrev, plT.netIncome, plPrevT.netIncome, fmt, prevLabel]);

  const visible = (rows: StatementRow[], before: StatementRow[]) =>
    rows.filter((r) => showZero || Math.abs(r.amount) >= 0.01 || Math.abs(prevAmount(before, r.code)) >= 0.01);

  const Delta: React.FC<{ now: number; before: number; good?: 'up' | 'down' }> = ({ now, before, good = 'up' }) => {
    const p = pct(now, before);
    if (p === null) return <span className="text-zinc-400">–</span>;
    const up = p >= 0;
    const positive = good === 'up' ? up : !up;
    return (
      <span className={`inline-flex items-center gap-0.5 font-semibold ${Math.abs(p) < 0.5 ? 'text-zinc-500' : positive ? 'text-emerald-700' : 'text-rose-700'}`}>
        {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{Math.abs(p).toFixed(1)}%
      </span>
    );
  };

  const Row: React.FC<{ r: StatementRow; before: StatementRow[]; good?: 'up' | 'down' }> = ({ r, before, good }) => (
    <tr className="border-t border-zinc-100 hover:bg-zinc-50 cursor-pointer" onClick={() => setDrill(r)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setDrill(r)}>
      <td className="py-2 pl-6 pr-2 text-zinc-500 tabular-nums whitespace-nowrap w-24">{r.code}</td>
      <td className="py-2 pr-2 text-zinc-800">{r.name}</td>
      <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap text-zinc-900">{fmt(r.amount)}</td>
      {compare && <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap text-zinc-500">{fmt(prevAmount(before, r.code))}</td>}
      {compare && <td className="py-2 pr-4 text-right text-xs w-20"><Delta now={r.amount} before={prevAmount(before, r.code)} good={good} /></td>}
    </tr>
  );

  const Total: React.FC<{ label: string; now: number; before: number; strong?: boolean; good?: 'up' | 'down' }> = ({ label, now, before, strong, good }) => (
    <tr className={strong ? 'bg-zinc-900 text-white' : 'bg-zinc-50 border-t border-zinc-200'}>
      <td colSpan={2} className={`py-2.5 pl-3 font-bold ${strong ? 'rounded-l-lg' : ''}`}>{label}</td>
      <td className="py-2.5 pr-3 text-right tabular-nums whitespace-nowrap font-bold">{fmt(now)}</td>
      {compare && <td className={`py-2.5 pr-3 text-right tabular-nums whitespace-nowrap ${strong ? 'text-zinc-300' : 'text-zinc-500'}`}>{fmt(before)}</td>}
      {compare && <td className={`py-2.5 pr-4 text-right text-xs ${strong ? 'rounded-r-lg [&_*]:text-white' : ''}`}><Delta now={now} before={before} good={good} /></td>}
    </tr>
  );

  const Section: React.FC<{ title: string }> = ({ title }) => (
    <tr><td colSpan={compare ? 5 : 3} className="pt-5 pb-1.5 pl-3 text-[11px] font-bold uppercase tracking-wide text-zinc-500">{title}</td></tr>
  );

  const head = (
    <thead>
      <tr className="text-xs text-zinc-500">
        <th className="text-left font-semibold py-2 pl-3" colSpan={2}>Akun</th>
        <th className="text-right font-semibold py-2 pr-3">{report === 'bs' ? `Per ${longDate(range.to)}` : range.label}</th>
        {compare && <th className="text-right font-semibold py-2 pr-3">{report === 'bs' ? `Per ${longDate(prev.to)}` : prevLabel}</th>}
        {compare && <th className="text-right font-semibold py-2 pr-4">Perubahan</th>}
      </tr>
    </thead>
  );

  const exportCsv = () => {
    if (report === 'pl') downloadCsv(`laba-rugi-${range.from}-${range.to}.csv`, pl, [
      ['Kode', (r) => r.code], ['Akun', (r) => r.name], ['Kategori', (r) => r.category],
      [range.label, (r) => r.amount], [prevLabel, (r) => prevAmount(plPrev, r.code)],
    ]);
    else if (report === 'bs') downloadCsv(`neraca-${range.to}.csv`, [...bs.assets, ...bs.liabilities, ...bs.equity], [
      ['Kode', (r) => r.code], ['Akun', (r) => r.name], ['Kategori', (r) => r.category],
      [`Per ${range.to}`, (r) => r.amount],
    ]);
    else downloadCsv(`arus-kas-${range.from}-${range.to}.csv`, cf.items, [
      ['Tanggal', (i) => i.date], ['Jurnal', (i) => i.number], ['Keterangan', (i) => i.description],
      ['Aktivitas', (i) => i.cls], ['Jumlah', (i) => i.amount],
    ]);
  };

  const ledger = drill ? accountLedger(coa, journals, drill.code, report === 'bs' ? '1900-01-01' : range.from, range.to) : null;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 flex flex-wrap items-center gap-3 justify-between">
        <div role="tablist" aria-label="Jenis laporan" className="inline-flex rounded-xl bg-zinc-100 p-1">
          {([['pl', 'Laba rugi'], ['bs', 'Neraca'], ['cf', 'Arus kas']] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={report === id} type="button" onClick={() => setReport(id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${report === id ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-zinc-600">
            Periode
            <select value={rangeId} onChange={(e) => setRangeId(e.target.value)} className="border border-zinc-200 rounded-lg px-2 py-1.5 bg-white text-zinc-800">
              {ranges.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
          {report !== 'cf' && (
            <label className="flex items-center gap-1.5 text-zinc-700 cursor-pointer">
              <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} /> Bandingkan
            </label>
          )}
          {report !== 'cf' && (
            <label className="flex items-center gap-1.5 text-zinc-700 cursor-pointer">
              <input type="checkbox" checked={showZero} onChange={(e) => setShowZero(e.target.checked)} /> Akun bersaldo nol
            </label>
          )}
          <button type="button" onClick={exportCsv} className="px-3 py-1.5 rounded-lg border border-zinc-200 font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">Ekspor CSV</button>
        </div>
      </div>

      {report === 'pl' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Pendapatan', plT.revenue, plPrevT.revenue, 'up'],
              ['Laba kotor', plT.grossProfit, plPrevT.grossProfit, 'up'],
              ['Beban operasional', plT.expense, plPrevT.expense, 'down'],
              ['Laba bersih', plT.netIncome, plPrevT.netIncome, 'up'],
            ].map(([label, now, before, good]) => (
              <div key={label as string} className="bg-white rounded-2xl border border-zinc-200 p-4">
                <p className="text-xs text-zinc-500">{label as string}</p>
                <p className="text-lg font-bold text-zinc-900 tabular-nums whitespace-nowrap mt-1">{fmt(now as number)}</p>
                <p className="text-xs mt-1"><Delta now={now as number} before={before as number} good={good as 'up' | 'down'} /> <span className="text-zinc-400">vs {prevLabel}</span></p>
              </div>
            ))}
          </div>
          <p className="text-sm text-zinc-700 bg-white rounded-2xl border border-zinc-200 px-4 py-3">{insight}
            {plT.revenue > 0 && <span className="text-zinc-500"> Marjin kotor {(plT.grossProfit / plT.revenue * 100).toFixed(1)}%, marjin bersih {(plT.netIncome / plT.revenue * 100).toFixed(1)}%.</span>}
          </p>
          <div className="bg-white rounded-2xl border border-zinc-200 p-2 overflow-x-auto">
            <table className="w-full text-sm">
              {head}
              <tbody>
                <Section title="Pendapatan" />
                {visible(pl.filter((r) => r.category === 'REVENUE'), plPrev).map((r) => <Row key={r.code} r={r} before={plPrev} />)}
                <Total label="Total pendapatan" now={plT.revenue} before={plPrevT.revenue} />
                <Section title="Harga pokok penjualan" />
                {visible(pl.filter((r) => r.category === 'COGS'), plPrev).map((r) => <Row key={r.code} r={r} before={plPrev} good="down" />)}
                <Total label="Laba kotor" now={plT.grossProfit} before={plPrevT.grossProfit} />
                <Section title="Beban" />
                {visible(pl.filter((r) => r.category === 'EXPENSE'), plPrev).map((r) => <Row key={r.code} r={r} before={plPrev} good="down" />)}
                <Total label="Total beban" now={plT.expense} before={plPrevT.expense} good="down" />
                <tr><td className="h-2" /></tr>
                <Total label="Laba bersih" now={plT.netIncome} before={plPrevT.netIncome} strong />
              </tbody>
            </table>
          </div>
        </>
      )}

      {report === 'bs' && (
        <>
          <div className={`flex items-center gap-2 text-sm rounded-2xl border px-4 py-3 ${bs.balanced ? 'bg-white border-zinc-200 text-zinc-700' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
            {bs.balanced ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4" />}
            {bs.balanced
              ? `Neraca seimbang per ${longDate(range.to)}: aset ${fmt(bs.totals.assets)} = kewajiban ${fmt(bs.totals.liabilities)} + ekuitas ${fmt(bs.totals.equity)}.`
              : `Neraca tidak seimbang per ${longDate(range.to)}: selisih ${fmt(bs.totals.assets - bs.totals.liabilities - bs.totals.equity)}. Periksa saldo awal di Bagan Akun.`}
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-2 overflow-x-auto">
            <table className="w-full text-sm">
              {head}
              <tbody>
                <Section title="Aset" />
                {visible(bs.assets, bsPrev.assets).map((r) => <Row key={r.code} r={r} before={bsPrev.assets} />)}
                <Total label="Total aset" now={bs.totals.assets} before={bsPrev.totals.assets} strong />
                <Section title="Kewajiban" />
                {visible(bs.liabilities, bsPrev.liabilities).map((r) => <Row key={r.code} r={r} before={bsPrev.liabilities} good="down" />)}
                <Total label="Total kewajiban" now={bs.totals.liabilities} before={bsPrev.totals.liabilities} good="down" />
                <Section title="Ekuitas" />
                {visible(bs.equity, bsPrev.equity).map((r) => <Row key={r.code} r={r} before={bsPrev.equity} />)}
                <tr className="border-t border-zinc-100">
                  <td className="py-2 pl-6 pr-2 text-zinc-500 w-24">–</td>
                  <td className="py-2 pr-2 text-zinc-800">Laba tahun berjalan</td>
                  <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap">{fmt(bs.currentEarnings)}</td>
                  {compare && <td className="py-2 pr-3 text-right tabular-nums whitespace-nowrap text-zinc-500">{fmt(bsPrev.currentEarnings)}</td>}
                  {compare && <td className="py-2 pr-4 text-right text-xs"><Delta now={bs.currentEarnings} before={bsPrev.currentEarnings} /></td>}
                </tr>
                <Total label="Total ekuitas" now={bs.totals.equity} before={bsPrev.totals.equity} />
                <tr><td className="h-2" /></tr>
                <Total label="Total kewajiban dan ekuitas" now={bs.totals.liabilities + bs.totals.equity} before={bsPrev.totals.liabilities + bsPrev.totals.equity} strong />
              </tbody>
            </table>
          </div>
        </>
      )}

      {report === 'cf' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[['Kas awal', cf.opening], ['Operasi', cf.operating], ['Investasi', cf.investing], ['Pendanaan', cf.financing], ['Kas akhir', cf.closing]].map(([label, v]) => (
              <div key={label as string} className="bg-white rounded-2xl border border-zinc-200 p-4">
                <p className="text-xs text-zinc-500">{label as string}</p>
                <p className={`text-lg font-bold tabular-nums whitespace-nowrap mt-1 ${(v as number) < 0 ? 'text-rose-700' : 'text-zinc-900'}`}>{fmt(v as number)}</p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-zinc-500"><th className="text-left font-semibold py-2 pl-3">Tanggal</th><th className="text-left font-semibold py-2">Jurnal</th><th className="text-left font-semibold py-2">Keterangan</th><th className="text-right font-semibold py-2 pr-4">Kas masuk (keluar)</th></tr></thead>
              <tbody>
                {(['OPERASI', 'INVESTASI', 'PENDANAAN'] as const).map((cls) => {
                  const items = cf.items.filter((i) => i.cls === cls);
                  const total = cls === 'OPERASI' ? cf.operating : cls === 'INVESTASI' ? cf.investing : cf.financing;
                  return (
                    <React.Fragment key={cls}>
                      <tr><td colSpan={4} className="pt-5 pb-1.5 pl-3 text-[11px] font-bold uppercase tracking-wide text-zinc-500">Aktivitas {cls.toLowerCase()}</td></tr>
                      {items.length === 0 && <tr><td colSpan={4} className="py-2 pl-6 text-zinc-400">Tidak ada arus kas pada periode ini.</td></tr>}
                      {items.map((i) => (
                        <tr key={i.number + i.cls} className="border-t border-zinc-100">
                          <td className="py-2 pl-6 tabular-nums whitespace-nowrap text-zinc-500">{i.date}</td>
                          <td className="py-2 tabular-nums whitespace-nowrap text-zinc-600">{i.number}</td>
                          <td className="py-2 text-zinc-800">{i.description}</td>
                          <td className={`py-2 pr-4 text-right tabular-nums whitespace-nowrap ${i.amount < 0 ? 'text-rose-700' : 'text-zinc-900'}`}>{i.amount < 0 ? `(${fmt(-i.amount)})` : fmt(i.amount)}</td>
                        </tr>
                      ))}
                      <tr className="bg-zinc-50 border-t border-zinc-200"><td colSpan={3} className="py-2.5 pl-3 font-bold">Kas bersih dari aktivitas {cls.toLowerCase()}</td><td className="py-2.5 pr-4 text-right font-bold tabular-nums whitespace-nowrap">{fmt(total)}</td></tr>
                    </React.Fragment>
                  );
                })}
                <tr><td className="h-2" /></tr>
                <tr className="bg-zinc-900 text-white"><td colSpan={3} className="py-2.5 pl-3 font-bold rounded-l-lg">Kenaikan (penurunan) kas bersih</td><td className="py-2.5 pr-4 text-right font-bold tabular-nums whitespace-nowrap rounded-r-lg">{fmt(cf.net)}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {drill && ledger && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Buku besar ${drill.name}`} onKeyDown={(e) => e.key === 'Escape' && setDrill(null)}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/30 cursor-default" onClick={() => setDrill(null)} />
          <aside className="relative w-full max-w-2xl h-full bg-white shadow-2xl p-6 overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-500 tabular-nums whitespace-nowrap">{drill.code}</p>
                <h3 className="text-lg font-bold text-zinc-900">{drill.name}</h3>
                <p className="text-xs text-zinc-500 mt-1">{report === 'bs' ? `Semua mutasi s.d. ${longDate(range.to)}` : `${longDate(range.from)} s.d. ${longDate(range.to)}`}</p>
              </div>
              <button type="button" autoFocus onClick={() => setDrill(null)} className="p-2 rounded-lg hover:bg-zinc-100 cursor-pointer" aria-label="Tutup buku besar"><X className="w-4 h-4" /></button>
            </div>
            <table className="w-full text-xs mt-5">
              <thead><tr className="text-zinc-500 border-b border-zinc-200"><th className="text-left py-2">Tanggal</th><th className="text-left py-2">Jurnal</th><th className="text-left py-2">Keterangan</th><th className="text-right py-2 pl-3">Debit</th><th className="text-right py-2 pl-3">Kredit</th><th className="text-right py-2 pl-3">Saldo</th></tr></thead>
              <tbody>
                <tr className="text-zinc-500"><td colSpan={5} className="py-2">Saldo awal</td><td className="py-2 text-right tabular-nums whitespace-nowrap">{fmt(ledger.opening)}</td></tr>
                {ledger.lines.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-zinc-400">Tidak ada mutasi pada periode ini.</td></tr>}
                {ledger.lines.map((l, i) => (
                  <tr key={i} className="border-t border-zinc-100">
                    <td className="py-2 tabular-nums whitespace-nowrap text-zinc-500">{l.date}</td>
                    <td className="py-2 tabular-nums whitespace-nowrap">{l.number}</td>
                    <td className="py-2 text-zinc-700">{l.description}</td>
                    <td className="py-2 text-right tabular-nums whitespace-nowrap">{l.debit ? fmt(l.debit) : ''}</td>
                    <td className="py-2 text-right tabular-nums whitespace-nowrap">{l.credit ? fmt(l.credit) : ''}</td>
                    <td className="py-2 text-right tabular-nums whitespace-nowrap font-semibold">{fmt(l.balance)}</td>
                  </tr>
                ))}
                <tr className="border-t border-zinc-300 font-bold"><td colSpan={5} className="py-2">Saldo akhir</td><td className="py-2 text-right tabular-nums whitespace-nowrap">{fmt(ledger.closing)}</td></tr>
              </tbody>
            </table>
          </aside>
        </div>
      )}
    </div>
  );
};
