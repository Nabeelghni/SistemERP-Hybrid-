import {
  Journal,
  ChartOfAccount,
  StockBalance,
  SalesInvoice,
  PurchaseInvoice,
  BusinessUnitCode,
} from '../types/erp';

export interface BuProfitLossSummary {
  buCode: BusinessUnitCode;
  buName: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
  directExpense: number;
  allocatedCommonExpense: number;
  netProfit: number;
  netMarginPct: number;
  cogsBreakdown?: {
    material: number;
    labor: number;
    overhead: number;
    variance: number;
  };
}

export interface ConsolidatedPnlReport {
  materialBu: BuProfitLossSummary;
  serviceBu: BuProfitLossSummary;
  commonExpenses: number;
  totalRevenue: number;
  totalCogs: number;
  totalGrossProfit: number;
  totalNetProfit: number;
  reconciliationDifference: number; // Must be 0
}

export interface TrialBalanceItem {
  accountCode: string;
  accountName: string;
  accountType: string;
  normalBalance: 'D' | 'C';
  totalDebit: number;
  totalCredit: number;
  endingBalance: number;
}

export interface AgingBucket {
  bucket: string;
  count: number;
  amount: number;
}

export interface AgingReport {
  current: number;
  days1To30: number;
  days31To60: number;
  days61To90: number;
  daysOver90: number;
  totalOutstanding: number;
  partnerBreakdown: Array<{
    partnerId: string;
    partnerName: string;
    totalAmount: number;
    current: number;
    overdue: number;
  }>;
}

export class ReportsService {
  /**
   * Generates P&L separated by Business Unit (Material vs Service) and Consolidated
   * Common operating expenses are allocated by revenue ratio per PRD Section 4.3.
   */
  static generateProfitAndLoss(
    journals: Journal[],
    coaMap: Map<string, ChartOfAccount>
  ): ConsolidatedPnlReport {
    // Only count active posted journals
    const postedJournals = journals.filter((j) => j.status === 'POSTED');

    let revenueMat = 0;
    let revenueSrv = 0;
    let cogsMat = 0;
    let cogsSrvBahan = 0;
    let cogsSrvUpah = 0;
    let cogsSrvOverhead = 0;
    let expMat = 0;
    let expSrv = 0;
    let expCommon = 0;

    for (const jrn of postedJournals) {
      for (const line of jrn.lines) {
        const coa = coaMap.get(line.accountId);
        if (!coa) continue;

        const bu = line.businessUnitId;
        const netAmount = line.debit - line.credit; // Positive if debit, negative if credit

        if (coa.type === 'REVENUE') {
          // Normal balance C: credit increases revenue
          const val = line.credit - line.debit;
          if (bu === 'MATERIAL' || coa.code === '4-1000') {
            revenueMat += val;
          } else if (bu === 'SERVICE' || coa.code === '4-2000') {
            revenueSrv += val;
          }
        } else if (coa.type === 'COGS') {
          // Normal balance D: debit increases COGS
          const val = line.debit - line.credit;
          if (bu === 'MATERIAL' || coa.code === '5-1000' || coa.code === '5-9000') {
            cogsMat += val;
          } else if (bu === 'SERVICE' || coa.code.startsWith('5-2')) {
            if (coa.code === '5-2100') cogsSrvBahan += val;
            else if (coa.code === '5-2200') cogsSrvUpah += val;
            else if (coa.code === '5-2300') cogsSrvOverhead += val;
            else if (coa.code === '5-2900') {
              // Contra overhead clearing account tracked for period-end reconciliation
            } else {
              cogsSrvBahan += val;
            }
          }
        } else if (coa.type === 'EXPENSE') {
          // Normal balance D
          const val = line.debit - line.credit;
          if (bu === 'MATERIAL') {
            expMat += val;
          } else if (bu === 'SERVICE') {
            expSrv += val;
          } else {
            expCommon += val;
          }
        }
      }
    }

    const totalCogsSrv = cogsSrvBahan + cogsSrvUpah + cogsSrvOverhead;
    const grossProfitMat = revenueMat - cogsMat;
    const grossProfitSrv = revenueSrv - totalCogsSrv;

    const totalRevenue = revenueMat + revenueSrv;
    const totalCogs = cogsMat + totalCogsSrv;
    const totalGrossProfit = grossProfitMat + grossProfitSrv;

    // Common expense allocation based on revenue ratio
    let allocMat = 0;
    let allocSrv = 0;
    if (totalRevenue > 0 && expCommon > 0) {
      allocMat = Number(((expCommon * revenueMat) / totalRevenue).toFixed(2));
      allocSrv = Number((expCommon - allocMat).toFixed(2));
    }

    const netProfitMat = Number((grossProfitMat - expMat - allocMat).toFixed(2));
    const netProfitSrv = Number((grossProfitSrv - expSrv - allocSrv).toFixed(2));
    const totalNetProfit = Number((totalGrossProfit - (expMat + expSrv + expCommon)).toFixed(2));

    const reconDiff = Number(Math.abs(totalNetProfit - (netProfitMat + netProfitSrv)).toFixed(2));

    return {
      materialBu: {
        buCode: 'MATERIAL',
        buName: 'Lini Material',
        revenue: Number(revenueMat.toFixed(2)),
        cogs: Number(cogsMat.toFixed(2)),
        grossProfit: Number(grossProfitMat.toFixed(2)),
        grossMarginPct: revenueMat > 0 ? Number(((grossProfitMat / revenueMat) * 100).toFixed(1)) : 0,
        directExpense: Number(expMat.toFixed(2)),
        allocatedCommonExpense: allocMat,
        netProfit: netProfitMat,
        netMarginPct: revenueMat > 0 ? Number(((netProfitMat / revenueMat) * 100).toFixed(1)) : 0,
      },
      serviceBu: {
        buCode: 'SERVICE',
        buName: 'Lini Jasa Sanitasi & Pest Control',
        revenue: Number(revenueSrv.toFixed(2)),
        cogs: Number(totalCogsSrv.toFixed(2)),
        grossProfit: Number(grossProfitSrv.toFixed(2)),
        grossMarginPct: revenueSrv > 0 ? Number(((grossProfitSrv / revenueSrv) * 100).toFixed(1)) : 0,
        directExpense: Number(expSrv.toFixed(2)),
        allocatedCommonExpense: allocSrv,
        netProfit: netProfitSrv,
        netMarginPct: revenueSrv > 0 ? Number(((netProfitSrv / revenueSrv) * 100).toFixed(1)) : 0,
        cogsBreakdown: {
          material: Number(cogsSrvBahan.toFixed(2)),
          labor: Number(cogsSrvUpah.toFixed(2)),
          overhead: Number(cogsSrvOverhead.toFixed(2)),
          variance: 0,
        },
      },
      commonExpenses: Number(expCommon.toFixed(2)),
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalCogs: Number(totalCogs.toFixed(2)),
      totalGrossProfit: Number(totalGrossProfit.toFixed(2)),
      totalNetProfit,
      reconciliationDifference: reconDiff,
    };
  }

  /**
   * Generates Trial Balance (Neraca Saldo)
   */
  static generateTrialBalance(
    journals: Journal[],
    coaList: ChartOfAccount[]
  ): { items: TrialBalanceItem[]; totalDebit: number; totalCredit: number; isBalanced: boolean } {
    const postedJournals = journals.filter((j) => j.status === 'POSTED');

    const debitSums = new Map<string, number>();
    const creditSums = new Map<string, number>();

    for (const j of postedJournals) {
      for (const line of j.lines) {
        debitSums.set(line.accountId, (debitSums.get(line.accountId) || 0) + line.debit);
        creditSums.set(line.accountId, (creditSums.get(line.accountId) || 0) + line.credit);
      }
    }

    let overallDebit = 0;
    let overallCredit = 0;

    const items: TrialBalanceItem[] = coaList.map((account) => {
      const d = debitSums.get(account.id) || 0;
      const c = creditSums.get(account.id) || 0;
      overallDebit += d;
      overallCredit += c;

      const ending = account.normalBalance === 'D' ? d - c : c - d;

      return {
        accountCode: account.code,
        accountName: account.name,
        accountType: account.type,
        normalBalance: account.normalBalance,
        totalDebit: Number(d.toFixed(2)),
        totalCredit: Number(c.toFixed(2)),
        endingBalance: Number(ending.toFixed(2)),
      };
    });

    const isBalanced = Math.abs(overallDebit - overallCredit) < 0.01;

    return {
      items,
      totalDebit: Number(overallDebit.toFixed(2)),
      totalCredit: Number(overallCredit.toFixed(2)),
      isBalanced,
    };
  }

  /**
   * Generates Accounts Receivable Aging
   */
  static generateArAging(invoices: SalesInvoice[], asOfDate: string): AgingReport {
    const openInvoices = invoices.filter((i) => i.status === 'POSTED' && i.balance > 0);

    let current = 0;
    let days1To30 = 0;
    let days31To60 = 0;
    let days61To90 = 0;
    let daysOver90 = 0;
    let totalOutstanding = 0;

    const partnerMap = new Map<string, { total: number; current: number; overdue: number }>();

    const asOf = new Date(asOfDate).getTime();

    for (const inv of openInvoices) {
      const due = new Date(inv.dueDate).getTime();
      const diffDays = Math.floor((asOf - due) / (1000 * 60 * 60 * 24));
      const bal = inv.balance;
      totalOutstanding += bal;

      let isCurrent = false;
      if (diffDays <= 0) {
        current += bal;
        isCurrent = true;
      } else if (diffDays <= 30) {
        days1To30 += bal;
      } else if (diffDays <= 60) {
        days31To60 += bal;
      } else if (diffDays <= 90) {
        days61To90 += bal;
      } else {
        daysOver90 += bal;
      }

      const p = partnerMap.get(inv.customerId) || { total: 0, current: 0, overdue: 0 };
      p.total += bal;
      if (isCurrent) p.current += bal;
      else p.overdue += bal;
      partnerMap.set(inv.customerId, p);
    }

    const partnerBreakdown = Array.from(partnerMap.entries()).map(([partnerId, data]) => ({
      partnerId,
      partnerName: partnerId,
      totalAmount: data.total,
      current: data.current,
      overdue: data.overdue,
    }));

    return {
      current: Number(current.toFixed(2)),
      days1To30: Number(days1To30.toFixed(2)),
      days31To60: Number(days31To60.toFixed(2)),
      days61To90: Number(days61To90.toFixed(2)),
      daysOver90: Number(daysOver90.toFixed(2)),
      totalOutstanding: Number(totalOutstanding.toFixed(2)),
      partnerBreakdown,
    };
  }
}
