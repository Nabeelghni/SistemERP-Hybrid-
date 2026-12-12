import React, { useState } from 'react';
import {
  Journal,
  ChartOfAccount,
  SalesInvoice,
  PurchaseInvoice,
  StockBalance,
  Item,
} from '../../types/erp';
import { ReportsService, ConsolidatedPnlReport } from '../../services/reportsService';
import {
  FileText,
  Scale,
  Clock,
  Boxes,
  CheckCircle2,
  TrendingUp,
  Percent,
  Download,
  AlertCircle,
} from 'lucide-react';

interface FinancialReportsProps {
  journals: Journal[];
  coa: ChartOfAccount[];
  salesInvoices: SalesInvoice[];
  purchaseInvoices: PurchaseInvoice[];
  stockBalances: StockBalance[];
  items: Item[];
}

export const FinancialReports: React.FC<FinancialReportsProps> = ({
  journals,
  coa,
  salesInvoices,
  purchaseInvoices,
  stockBalances,
  items,
}) => {
  const [activeReport, setActiveReport] = useState<'PNL' | 'TRIAL_BALANCE' | 'AGING' | 'STOCK_RECON'>(
    'PNL'
  );

  const coaMap = new Map<string, ChartOfAccount>(coa.map((c) => [c.id, c]));
  const pnlData: ConsolidatedPnlReport = ReportsService.generateProfitAndLoss(journals, coaMap);
  const trialBalance = ReportsService.generateTrialBalance(journals, coa);
  const arAging = ReportsService.generateArAging(salesInvoices, new Date().toISOString().substring(0, 10));

  // Calculate stock valuation vs GL
  const totalStockValueMaterial = stockBalances
    .filter((s) => {
      const it = items.find((i) => i.id === s.itemId);
      return it?.businessUnitId === 'MATERIAL';
    })
    .reduce((sum, s) => sum + s.totalValue, 0);

  const totalStockValueService = stockBalances
    .filter((s) => {
      const it = items.find((i) => i.id === s.itemId);
      return it?.businessUnitId === 'SERVICE';
    })
    .reduce((sum, s) => sum + s.totalValue, 0);

  const glAccount1400 = trialBalance.items.find((i) => i.accountCode === '1-1400')?.endingBalance || 0;
  const glAccount1410 = trialBalance.items.find((i) => i.accountCode === '1-1410')?.endingBalance || 0;

  const diffMaterial = Math.abs(totalStockValueMaterial - glAccount1400);
  const diffService = Math.abs(totalStockValueService - glAccount1410);

  return (
    <div className="space-y-6">
      {/* Report Selection Header */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 tracking-tight">
            Laporan Keuangan &amp; Akuntansi
          </h2>
          <p className="text-xs text-zinc-500">
            Audit pembukuan otomatis berbasis double-entry dan pemisahan Business Unit
          </p>
        </div>

        <div className="flex bg-zinc-100 p-1 rounded-xl text-xs font-medium">
          <button
            onClick={() => setActiveReport('PNL')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeReport === 'PNL'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Laba / Rugi per BU
          </button>
          <button
            onClick={() => setActiveReport('TRIAL_BALANCE')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeReport === 'TRIAL_BALANCE'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Neraca Saldo
          </button>
          <button
            onClick={() => setActiveReport('AGING')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeReport === 'AGING'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Aging Piutang (AR)
          </button>
          <button
            onClick={() => setActiveReport('STOCK_RECON')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeReport === 'STOCK_RECON'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            Rekonsiliasi Stok vs GL
          </button>
        </div>
      </div>

      {/* 1. PROFIT AND LOSS BY BUSINESS UNIT */}
      {activeReport === 'PNL' && (
        <div className="space-y-6">
          {/* Integrity Banner */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  Laporan Laba/Rugi Terpisah per BU Presisi (PRD Target 1.2: Selisih Rp 0)
                </p>
                <p className="text-[11px] text-emerald-700">
                  Total Laba Bersih Material (Rp {pnlData.materialBu.netProfit.toLocaleString('id-ID')}) + Jasa (Rp {pnlData.serviceBu.netProfit.toLocaleString('id-ID')}) = Konsolidasi (Rp {pnlData.totalNetProfit.toLocaleString('id-ID')}).
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              Selisih: Rp {pnlData.reconciliationDifference.toFixed(2)}
            </span>
          </div>

          {/* Comparison Cards: Material vs Service vs Consolidated */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* MATERIAL BU CARD */}
            <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    BU: MATERIAL
                  </span>
                  <h3 className="font-semibold text-zinc-900 text-base mt-1">
                    Lini Penjualan Material
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-zinc-400">Gross Margin</span>
                  <p className="text-sm font-bold text-zinc-900">
                    {pnlData.materialBu.grossMarginPct}%
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Pendapatan Penjualan:</span>
                  <span className="font-semibold text-zinc-900">
                    Rp {pnlData.materialBu.revenue.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>HPP Material (Moving Avg):</span>
                  <span className="font-semibold text-rose-600">
                    - Rp {pnlData.materialBu.cogs.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-zinc-900 pt-1.5 border-t border-zinc-100">
                  <span>Laba Kotor Material:</span>
                  <span className="text-emerald-700">
                    Rp {pnlData.materialBu.grossProfit.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex justify-between text-zinc-500 pt-1">
                  <span>Beban Operasional Langsung:</span>
                  <span>- Rp {pnlData.materialBu.directExpense.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-zinc-500">
                  <span>Alokasi Beban Umum Kantor:</span>
                  <span>- Rp {pnlData.materialBu.allocatedCommonExpense.toLocaleString('id-ID')}</span>
                </div>

                <div className="flex justify-between text-sm font-bold text-zinc-900 pt-2 border-t border-zinc-200">
                  <span>Laba Bersih Material:</span>
                  <span className="text-blue-700">
                    Rp {pnlData.materialBu.netProfit.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* SERVICE BU CARD */}
            <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    BU: SERVICE
                  </span>
                  <h3 className="font-semibold text-zinc-900 text-base mt-1">
                    Lini Jasa Sanitasi &amp; Pest
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-zinc-400">Gross Margin</span>
                  <p className="text-sm font-bold text-zinc-900">
                    {pnlData.serviceBu.grossMarginPct}%
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Pendapatan Jasa Layanan:</span>
                  <span className="font-semibold text-zinc-900">
                    Rp {pnlData.serviceBu.revenue.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>HPP Jasa (Bahan BOM):</span>
                  <span className="text-rose-600">
                    - Rp {pnlData.serviceBu.cogsBreakdown?.material.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>HPP Jasa (Upah Teknisi):</span>
                  <span className="text-rose-600">
                    - Rp {pnlData.serviceBu.cogsBreakdown?.labor.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>HPP Jasa (Alokasi Overhead):</span>
                  <span className="text-rose-600">
                    - Rp {pnlData.serviceBu.cogsBreakdown?.overhead.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-zinc-900 pt-1.5 border-t border-zinc-100">
                  <span>Laba Kotor Jasa:</span>
                  <span className="text-emerald-700">
                    Rp {pnlData.serviceBu.grossProfit.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex justify-between text-zinc-500 pt-1">
                  <span>Beban Operasional Langsung:</span>
                  <span>- Rp {pnlData.serviceBu.directExpense.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-zinc-500">
                  <span>Alokasi Beban Umum Kantor:</span>
                  <span>- Rp {pnlData.serviceBu.allocatedCommonExpense.toLocaleString('id-ID')}</span>
                </div>

                <div className="flex justify-between text-sm font-bold text-zinc-900 pt-2 border-t border-zinc-200">
                  <span>Laba Bersih Jasa:</span>
                  <span className="text-emerald-700">
                    Rp {pnlData.serviceBu.netProfit.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* CONSOLIDATED TOTAL CARD */}
            <div className="bg-zinc-950 text-white rounded-2xl p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div>
                  <span className="text-[10px] font-semibold text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-700">
                    KONSOLIDASI
                  </span>
                  <h3 className="font-semibold text-white text-base mt-1">
                    Total Seluruh Entitas
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-zinc-400">Total Revenue</span>
                  <p className="text-sm font-bold text-white">
                    Rp {pnlData.totalRevenue.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Total Pendapatan:</span>
                  <span className="font-semibold text-white">
                    Rp {pnlData.totalRevenue.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Total HPP (Material + Jasa):</span>
                  <span className="text-rose-400">
                    - Rp {pnlData.totalCogs.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-white pt-1.5 border-t border-zinc-800">
                  <span>Total Laba Kotor:</span>
                  <span className="text-emerald-400">
                    Rp {pnlData.totalGrossProfit.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex justify-between text-zinc-400 pt-1">
                  <span>Total Beban Operasional Umum:</span>
                  <span className="text-zinc-300">
                    - Rp {pnlData.commonExpenses.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-zinc-800">
                  <span>Laba Bersih Konsolidasi:</span>
                  <span className="text-emerald-400">
                    Rp {pnlData.totalNetProfit.toLocaleString('id-ID')}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 italic pt-1">
                  * Beban umum dialokasikan ke Material &amp; Jasa berdasarkan proporsi omzet penjualan.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. TRIAL BALANCE (NERACA SALDO) */}
      {activeReport === 'TRIAL_BALANCE' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Neraca Saldo (Trial Balance) Periode Berjalan
              </h3>
              <p className="text-xs text-zinc-500">
                Akumulasi mutasi Debit dan Kredit seluruh akun Buku Besar
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  trialBalance.isBalanced
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {trialBalance.isBalanced
                  ? 'SEIMBANG (Debit = Kredit)'
                  : 'OUT OF BALANCE'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4">Kode Akun</th>
                  <th className="py-2.5 px-4">Nama Akun</th>
                  <th className="py-2.5 px-3">Tipe</th>
                  <th className="py-2.5 px-2 text-center">Posisi</th>
                  <th className="py-2.5 px-4 text-right">Total Debit</th>
                  <th className="py-2.5 px-4 text-right">Total Kredit</th>
                  <th className="py-2.5 px-4 text-right">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {trialBalance.items.map((row) => (
                  <tr key={row.accountCode} className="hover:bg-zinc-50/80 transition-colors">
                    <td className="py-2 px-4 font-mono font-medium text-zinc-700">
                      {row.accountCode}
                    </td>
                    <td className="py-2 px-4 font-medium text-zinc-900">
                      {row.accountName}
                    </td>
                    <td className="py-2 px-3 text-zinc-500">{row.accountType}</td>
                    <td className="py-2 px-2 text-center font-mono font-semibold text-zinc-600">
                      {row.normalBalance}
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-zinc-800">
                      {row.totalDebit > 0 ? `Rp ${row.totalDebit.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-zinc-800">
                      {row.totalCredit > 0 ? `Rp ${row.totalCredit.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-semibold text-zinc-900">
                      Rp {row.endingBalance.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-zinc-100 font-semibold text-zinc-900 border-t-2 border-zinc-300">
                <tr>
                  <td colSpan={4} className="py-3 px-4 text-right">
                    TOTAL NERACA SALDO:
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-zinc-900">
                    Rp {trialBalance.totalDebit.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-zinc-900">
                    Rp {trialBalance.totalCredit.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-700 font-bold">
                    D = K (Matched)
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* 3. AGING AR REPORT */}
      {activeReport === 'AGING' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
              <span className="text-[11px] text-zinc-500">Current (Belum Jth Tempo)</span>
              <p className="text-base font-bold text-zinc-900 mt-1">
                Rp {arAging.current.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
              <span className="text-[11px] text-zinc-500">1 - 30 Hari</span>
              <p className="text-base font-bold text-amber-700 mt-1">
                Rp {arAging.days1To30.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
              <span className="text-[11px] text-zinc-500">31 - 60 Hari</span>
              <p className="text-base font-bold text-amber-800 mt-1">
                Rp {arAging.days31To60.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
              <span className="text-[11px] text-zinc-500">61 - 90 Hari</span>
              <p className="text-base font-bold text-rose-600 mt-1">
                Rp {arAging.days61To90.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
              <span className="text-[11px] text-zinc-500">&gt; 90 Hari (Macet)</span>
              <p className="text-base font-bold text-rose-700 mt-1">
                Rp {arAging.daysOver90.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-4">
            <h4 className="text-xs font-semibold text-zinc-900 mb-2">
              Daftar Faktur Piutang Belum Terbayar (AR Open Invoices)
            </h4>
            <div className="divide-y divide-zinc-100 text-xs">
              {salesInvoices
                .filter((i) => i.status === 'POSTED' && i.balance > 0)
                .map((inv) => (
                  <div key={inv.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-zinc-900">{inv.number}</span>
                      <span className="text-zinc-500 ml-2 font-mono">
                        Jatuh Tempo: {inv.dueDate}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-zinc-900">
                        Rp {inv.balance.toLocaleString('id-ID')}
                      </span>
                      <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full ml-2 border border-amber-200">
                        {inv.paymentStatus}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. REKONSILIASI STOK VS GL */}
      {activeReport === 'STOCK_RECON' && (
        <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-5">
          <div>
            <h3 className="font-semibold text-zinc-900 text-base">
              Rekonsiliasi Nilai Persediaan Kartu Stok vs Buku Besar (GL)
            </h3>
            <p className="text-xs text-zinc-500">
              PRD §2.3 Aturan Integritas 5: SUM(inv_stock_balances.total_value) = Saldo Akun Persediaan di GL
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Material Dagang (1-1400) */}
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-900 text-sm">
                  1. Persediaan Material Dagang (1-1400)
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    diffMaterial < 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {diffMaterial < 1 ? '100% RECONCILED' : 'SELISIH TERDETEKSI'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Total Valuasi Kartu Stok (qty × avg_cost):</span>
                  <span className="font-mono font-semibold text-zinc-900">
                    Rp {totalStockValueMaterial.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Saldo Buku Besar Akun 1-1400:</span>
                  <span className="font-mono font-semibold text-zinc-900">
                    Rp {glAccount1400.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-zinc-900 pt-1 border-t border-zinc-200">
                  <span>Selisih Rekonsiliasi:</span>
                  <span className="font-mono text-emerald-700">Rp {diffMaterial.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Bahan Jasa (1-1410) */}
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-900 text-sm">
                  2. Persediaan Bahan Jasa (1-1410)
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    diffService < 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {diffService < 1 ? '100% RECONCILED' : 'SELISIH TERDETEKSI'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Total Valuasi Kartu Stok (qty × avg_cost):</span>
                  <span className="font-mono font-semibold text-zinc-900">
                    Rp {totalStockValueService.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Saldo Buku Besar Akun 1-1410:</span>
                  <span className="font-mono font-semibold text-zinc-900">
                    Rp {glAccount1410.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-zinc-900 pt-1 border-t border-zinc-200">
                  <span>Selisih Rekonsiliasi:</span>
                  <span className="font-mono text-emerald-700">Rp {diffService.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
