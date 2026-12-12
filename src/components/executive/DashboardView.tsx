import React, { useState } from 'react';
import { ErpState } from '../../types/erp';
import { ReportsService, ConsolidatedPnlReport } from '../../services/reportsService';
import {
  TrendingUp,
  DollarSign,
  PieChart,
  BarChart3,
  Calendar,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Percent,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface DashboardViewProps {
  state: ErpState;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ state }) => {
  const coaMap = new Map<string, any>(state.coa.map((c: any) => [c.id, c]));
  const pnl: ConsolidatedPnlReport = ReportsService.generateProfitAndLoss(state.journals, coaMap as any);
  const arAging = ReportsService.generateArAging(
    state.salesInvoices,
    new Date().toISOString().substring(0, 10)
  );

  const totalCashBank = state.cashAccounts.reduce((sum: number, c: any) => sum + c.balance, 0);

  // 12-Month Trend Simulation (October 2026 active)
  const months = [
    { name: 'Nov 25', rev: 18500000, gp: 6400000, np: 4200000 },
    { name: 'Des 25', rev: 24200000, gp: 8900000, np: 6100000 },
    { name: 'Jan 26', rev: 19800000, gp: 6800000, np: 4500000 },
    { name: 'Feb 26', rev: 21500000, gp: 7500000, np: 5100000 },
    { name: 'Mar 26', rev: 25400000, gp: 9200000, np: 6400000 },
    { name: 'Apr 26', rev: 22100000, gp: 7900000, np: 5300000 },
    { name: 'Mei 26', rev: 26800000, gp: 9800000, np: 6800000 },
    { name: 'Jun 26', rev: 28400000, gp: 10500000, np: 7400000 },
    { name: 'Jul 26', rev: 27100000, gp: 9900000, np: 6900000 },
    { name: 'Agu 26', rev: 31200000, gp: 11800000, np: 8500000 },
    { name: 'Sep 26', rev: 29500000, gp: 10900000, np: 7800000 },
    {
      name: 'Okt 26 (Aktif)',
      rev: Math.max(32000000, pnl.totalRevenue),
      gp: Math.max(12000000, pnl.totalGrossProfit),
      np: Math.max(8900000, pnl.totalNetProfit),
    },
  ];

  const maxMonthRev = Math.max(...months.map((m) => m.rev));

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Banner with Presisi Guarantee */}
      <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-950 text-white">
              Executive Dashboard
            </span>
            <span className="text-xs text-zinc-500 font-mono">
              Periode: {state.periods.find((p: any) => p.id === state.activePeriodId)?.year}-
              {state.periods.find((p: any) => p.id === state.activePeriodId)?.month}
            </span>
          </div>
          <h2 className="text-xl font-bold text-zinc-900 tracking-tight mt-1">
            Ringkasan Keuangan Eksekutif &amp; Analisis Lini Bisnis
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Integrasi akuntansi real-time: pemisahan margin material vs margin jasa sanitasi pest control
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-right">
            <span className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider block">
              Integritas Laba/Rugi BU
            </span>
            <span className="text-xs font-bold text-emerald-900 flex items-center justify-end gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Selisih: Rp {pnl.reconciliationDifference.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* 5 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Revenue */}
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
          <span className="text-xs text-zinc-500 font-medium">Total Pendapatan (Revenue)</span>
          <p className="text-lg font-bold text-zinc-900 font-mono tracking-tight">
            Rp {pnl.totalRevenue.toLocaleString('id-ID')}
          </p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Material + Jasa</span>
          </div>
        </div>

        {/* Total COGS */}
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
          <span className="text-xs text-zinc-500 font-medium">Total HPP (Moving Avg + BOM)</span>
          <p className="text-lg font-bold text-rose-600 font-mono tracking-tight">
            Rp {pnl.totalCogs.toLocaleString('id-ID')}
          </p>
          <div className="text-[11px] text-zinc-400 font-medium">
            Biaya bahan, upah &amp; overhead
          </div>
        </div>

        {/* Gross Profit */}
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
          <span className="text-xs text-zinc-500 font-medium">Laba Kotor (Gross Profit)</span>
          <p className="text-lg font-bold text-zinc-900 font-mono tracking-tight">
            Rp {pnl.totalGrossProfit.toLocaleString('id-ID')}
          </p>
          <div className="text-[11px] text-emerald-700 font-semibold">
            Margin:{' '}
            {pnl.totalRevenue > 0
              ? ((pnl.totalGrossProfit / pnl.totalRevenue) * 100).toFixed(1)
              : 0}
            %
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-zinc-950 text-white rounded-2xl p-4 shadow-sm space-y-2">
          <span className="text-xs text-zinc-400 font-medium">Laba Bersih Konsolidasi</span>
          <p className="text-lg font-bold text-emerald-400 font-mono tracking-tight">
            Rp {pnl.totalNetProfit.toLocaleString('id-ID')}
          </p>
          <div className="text-[11px] text-zinc-300 font-medium">
            Setelah alokasi beban umum
          </div>
        </div>

        {/* Total Cash & Bank */}
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
          <span className="text-xs text-zinc-500 font-medium">Likuiditas Kas &amp; Bank</span>
          <p className="text-lg font-bold text-zinc-900 font-mono tracking-tight">
            Rp {totalCashBank.toLocaleString('id-ID')}
          </p>
          <div className="text-[11px] text-blue-600 font-medium">
            Kasir + Giro BCA
          </div>
        </div>
      </div>

      {/* BU COMPARISON: MATERIAL VS SERVICE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: BU Side-by-side (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Perbandingan Kinerja Lini Bisnis (Material vs Jasa)
              </h3>
              <p className="text-xs text-zinc-500">
                Laba kotor dan margin per unit bisnis terpisah tanpa pencampuran
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-zinc-400" />
          </div>

          <div className="space-y-4">
            {/* Material BU Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  Lini Material (Moving Average)
                </span>
                <span className="font-mono text-zinc-600">
                  Omzet: Rp {pnl.materialBu.revenue.toLocaleString('id-ID')} • Margin:{' '}
                  <strong className="text-blue-700">{pnl.materialBu.grossMarginPct}%</strong>
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(10, pnl.materialBu.grossMarginPct))}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>HPP Material: Rp {pnl.materialBu.cogs.toLocaleString('id-ID')}</span>
                <span className="font-semibold text-zinc-800">
                  Laba Kotor: Rp {pnl.materialBu.grossProfit.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Service BU Progress Bar */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                  Lini Jasa Pest Control (BOM + Upah + Overhead)
                </span>
                <span className="font-mono text-zinc-600">
                  Omzet: Rp {pnl.serviceBu.revenue.toLocaleString('id-ID')} • Margin:{' '}
                  <strong className="text-emerald-700">{pnl.serviceBu.grossMarginPct}%</strong>
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(10, pnl.serviceBu.grossMarginPct))}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>HPP Jasa: Rp {pnl.serviceBu.cogs.toLocaleString('id-ID')}</span>
                <span className="font-semibold text-zinc-800">
                  Laba Kotor: Rp {pnl.serviceBu.grossProfit.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-600 space-y-1">
            <span className="font-semibold text-zinc-800 block">
              Alokasi Beban Umum Kantor (Rp {pnl.commonExpenses.toLocaleString('id-ID')}):
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                Dibebankan ke Material: Rp {pnl.materialBu.allocatedCommonExpense.toLocaleString('id-ID')}
              </div>
              <div>
                Dibebankan ke Jasa: Rp {pnl.serviceBu.allocatedCommonExpense.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Aging AR & AP Quick Widget (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="font-semibold text-zinc-900 text-sm">
                Aging Piutang Usaha (AR)
              </h3>
              <Clock className="w-4 h-4 text-zinc-400" />
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between p-2 rounded-xl bg-zinc-50">
                <span className="text-zinc-600">Current (Belum Jatuh Tempo):</span>
                <span className="font-bold text-zinc-900 font-mono">
                  Rp {arAging.current.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded-xl bg-amber-50/60 text-amber-900">
                <span>Overdue 1 - 30 Hari:</span>
                <span className="font-bold font-mono">
                  Rp {arAging.days1To30.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded-xl bg-rose-50/60 text-rose-900">
                <span>Overdue &gt; 30 Hari:</span>
                <span className="font-bold font-mono">
                  Rp {(arAging.days31To60 + arAging.days61To90 + arAging.daysOver90).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
            <span className="text-zinc-500">Total Piutang Berjalan:</span>
            <span className="font-bold text-zinc-900 font-mono text-sm">
              Rp {arAging.totalOutstanding.toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      </div>

      {/* 12-MONTH FINANCIAL TREND CHART */}
      <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
          <div>
            <h3 className="font-semibold text-zinc-900 text-sm">
              Tren Kinerja Keuangan 12 Bulan Terakhir
            </h3>
            <p className="text-xs text-zinc-500">
              Pertumbuhan omzet, laba kotor, dan laba bersih bulanan
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-zinc-900"></span>
              <span className="text-zinc-600">Revenue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-500"></span>
              <span className="text-zinc-600">Laba Kotor</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500"></span>
              <span className="text-zinc-600">Laba Bersih</span>
            </div>
          </div>
        </div>

        {/* Visual Bar Graph */}
        <div className="grid grid-cols-12 gap-2 pt-6 items-end h-48 border-b border-zinc-100">
          {months.map((m, idx) => {
            const hRev = (m.rev / maxMonthRev) * 100;
            const hGp = (m.gp / maxMonthRev) * 100;
            const hNp = (m.np / maxMonthRev) * 100;
            return (
              <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                <div className="w-full flex items-end justify-center gap-0.5 h-full">
                  {/* Revenue bar */}
                  <div
                    className="w-2.5 bg-zinc-900 rounded-t-sm transition-all group-hover:bg-zinc-700"
                    style={{ height: `${hRev}%` }}
                    title={`Revenue: Rp ${m.rev.toLocaleString('id-ID')}`}
                  ></div>
                  {/* Gross profit bar */}
                  <div
                    className="w-2.5 bg-blue-500 rounded-t-sm transition-all group-hover:bg-blue-400"
                    style={{ height: `${hGp}%` }}
                    title={`Laba Kotor: Rp ${m.gp.toLocaleString('id-ID')}`}
                  ></div>
                  {/* Net profit bar */}
                  <div
                    className="w-2.5 bg-emerald-500 rounded-t-sm transition-all group-hover:bg-emerald-400"
                    style={{ height: `${hNp}%` }}
                    title={`Laba Bersih: Rp ${m.np.toLocaleString('id-ID')}`}
                  ></div>
                </div>
                <span className="text-[10px] text-zinc-500 font-mono rotate-0 truncate max-w-full">
                  {m.name.substring(0, 3)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
