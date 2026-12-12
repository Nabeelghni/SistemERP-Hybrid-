// Financial statements by account, for any date range, from the chart of accounts and its journals.
// Pure functions: the screen and the tests share them.
import type { ChartOfAccount, JournalEntry } from '../types/idurarErp';
import { CLOSING_REF, isHeaderAccount, naturalBalance, roundMoney } from './hybridErpStore';

const NOMINAL = new Set(['REVENUE', 'COGS', 'EXPENSE']);
const DEBIT_NATURE = new Set(['ASSET', 'COGS', 'EXPENSE']);

export interface StatementRow {
  code: string;
  name: string;
  category: ChartOfAccount['category'];
  parent?: string;
  amount: number; // in the direction of its category: revenue and liabilities positive when credit
}

// Signed movement of one line for an account in the direction of its category.
const lineAmount = (category: string, debit: number, credit: number) =>
  DEBIT_NATURE.has(category) ? debit - credit : credit - debit;

const posting = (coa: ChartOfAccount[]) => coa.filter((a) => !isHeaderAccount(a, coa));

// Revenue, COGS and expense per account between two dates (inclusive). Year-end closing entries are left out,
// otherwise a closed year would show zero profit.
export const profitLossRows = (coa: ChartOfAccount[], journals: JournalEntry[], from: string, to: string): StatementRow[] => {
  const byCode = new Map(posting(coa).filter((a) => NOMINAL.has(a.category)).map((a) => [a.code, a]));
  const sums = new Map<string, number>();
  journals
    .filter((j) => j.is_posted !== false && j.date >= from && j.date <= to && !(j.source_ref || '').startsWith(CLOSING_REF))
    .forEach((j) => j.lines.forEach((l) => {
      const acc = byCode.get(l.account_code);
      if (!acc) return;
      sums.set(acc.code, (sums.get(acc.code) || 0) + lineAmount(acc.category, l.debit, l.credit));
    }));
  return [...byCode.values()].map((a) => ({
    code: a.code, name: a.name, category: a.category, parent: a.parent_code, amount: roundMoney(sums.get(a.code) || 0),
  }));
};

export const profitLossTotals = (rows: StatementRow[]) => {
  const sum = (cat: string) => roundMoney(rows.filter((r) => r.category === cat).reduce((s, r) => s + r.amount, 0));
  const revenue = sum('REVENUE');
  const cogs = sum('COGS');
  const expense = sum('EXPENSE');
  return { revenue, cogs, grossProfit: roundMoney(revenue - cogs), expense, netIncome: roundMoney(revenue - cogs - expense) };
};

// Account balances that no journal explains (seed data, migrated opening balances) become one opening entry,
// so every report below is built from dated movements only and always agrees with the chart of accounts.
export const OPENING_REF = 'SALDO-AWAL';
export const withOpening = (coa: ChartOfAccount[], journals: JournalEntry[], openingDate: string): JournalEntry[] => {
  const moved = new Map<string, number>();
  journals.filter((j) => j.is_posted !== false).forEach((j) => j.lines.forEach((l) => moved.set(l.account_code, (moved.get(l.account_code) || 0) + l.debit - l.credit)));
  const lines = posting(coa).flatMap((a) => {
    const nat = naturalBalance(a);
    const debitTerms = DEBIT_NATURE.has(a.category) ? nat : -nat;
    const gap = roundMoney(debitTerms - (moved.get(a.code) || 0));
    if (Math.abs(gap) < 0.01) return [];
    return [{ id: `open-${a.code}`, account_code: a.code, account_name: a.name, debit: Math.max(gap, 0), credit: Math.max(-gap, 0) }];
  });
  if (lines.length === 0) return journals;
  const total = roundMoney(lines.reduce((s, l) => s + l.debit, 0));
  const opening = {
    id: 'saldo-awal', journal_number: OPENING_REF, date: openingDate, period_id: '', source_type: 'GENERAL',
    source_ref: OPENING_REF, description: 'Saldo awal (saldo akun sebelum pencatatan jurnal di sistem)', lines,
    total_debit: total, total_credit: total, is_posted: true, is_reversed: false, created_at: openingDate,
  } as unknown as JournalEntry;
  return [opening, ...journals];
};

// Balance of every posting account at the end of `asOf`, from dated movements (use withOpening() first).
export const balanceRows = (coa: ChartOfAccount[], journals: JournalEntry[], asOf: string): StatementRow[] => {
  const upTo = new Map<string, number>();
  journals
    .filter((j) => j.is_posted !== false && j.date <= asOf)
    .forEach((j) => j.lines.forEach((l) => upTo.set(l.account_code, (upTo.get(l.account_code) || 0) + l.debit - l.credit)));
  return posting(coa).map((a) => {
    const debitTerms = upTo.get(a.code) || 0;
    return { code: a.code, name: a.name, category: a.category, parent: a.parent_code, amount: roundMoney(DEBIT_NATURE.has(a.category) ? debitTerms : -debitTerms) };
  });
};

// Balance sheet at a date. Current-year earnings = nominal accounts not yet closed into retained earnings.
export const balanceSheet = (coa: ChartOfAccount[], journals: JournalEntry[], asOf: string) => {
  const rows = balanceRows(coa, journals, asOf);
  const sum = (cat: string) => roundMoney(rows.filter((r) => r.category === cat).reduce((s, r) => s + r.amount, 0));
  const currentEarnings = roundMoney(sum('REVENUE') - sum('COGS') - sum('EXPENSE'));
  const assets = sum('ASSET');
  const liabilities = sum('LIABILITY');
  const equity = roundMoney(sum('EQUITY') + currentEarnings);
  return {
    assets: rows.filter((r) => r.category === 'ASSET'),
    liabilities: rows.filter((r) => r.category === 'LIABILITY'),
    equity: rows.filter((r) => r.category === 'EQUITY'),
    currentEarnings,
    totals: { assets, liabilities, equity },
    balanced: Math.abs(assets - liabilities - equity) < 0.01,
  };
};

// Cash flow (direct method): every movement on a cash or bank account, classed by what the other side of the journal is.
const CASH = /^1-1[12]/;
export type CashFlowClass = 'OPERASI' | 'INVESTASI' | 'PENDANAAN';
export const cashFlowClassOf = (otherCodes: string[], coa: ChartOfAccount[]): CashFlowClass => {
  const cat = new Map(coa.map((a) => [a.code, a.category]));
  if (otherCodes.some((c) => /^1-2/.test(c))) return 'INVESTASI';
  if (otherCodes.some((c) => cat.get(c) === 'EQUITY' || /^2-2/.test(c))) return 'PENDANAAN';
  return 'OPERASI';
};

export const cashFlow = (coa: ChartOfAccount[], journals: JournalEntry[], from: string, to: string) => {
  const items: { date: string; number: string; description: string; cls: CashFlowClass; amount: number }[] = [];
  journals
    .filter((j) => j.is_posted !== false && j.date >= from && j.date <= to)
    .forEach((j) => {
      const cashLines = j.lines.filter((l) => CASH.test(l.account_code));
      const others = j.lines.filter((l) => !CASH.test(l.account_code)).map((l) => l.account_code);
      const net = roundMoney(cashLines.reduce((s, l) => s + l.debit - l.credit, 0));
      // Transfers between two cash accounts net to zero and are not a cash flow.
      if (cashLines.length === 0 || Math.abs(net) < 0.01) return;
      items.push({ date: j.date, number: j.journal_number, description: j.description, cls: cashFlowClassOf(others, coa), amount: net });
    });
  const total = (cls: CashFlowClass) => roundMoney(items.filter((i) => i.cls === cls).reduce((s, i) => s + i.amount, 0));
  const opening = roundMoney(balanceRows(coa, journals, prevDay(from)).filter((r) => CASH.test(r.code)).reduce((s, r) => s + r.amount, 0));
  const net = roundMoney(total('OPERASI') + total('INVESTASI') + total('PENDANAAN'));
  return { items, operating: total('OPERASI'), investing: total('INVESTASI'), financing: total('PENDANAAN'), net, opening, closing: roundMoney(opening + net) };
};

// Journal lines of one account in a range, with a running balance in the account's direction.
export const accountLedger = (coa: ChartOfAccount[], journals: JournalEntry[], code: string, from: string, to: string) => {
  const acc = coa.find((a) => a.code === code);
  if (!acc) return { opening: 0, lines: [], closing: 0 };
  const opening = balanceRows(coa, journals, prevDay(from)).find((r) => r.code === code)?.amount || 0;
  let running = opening;
  const lines = journals
    .filter((j) => j.is_posted !== false && j.date >= from && j.date <= to)
    .flatMap((j) => j.lines.filter((l) => l.account_code === code).map((l) => ({ j, l })))
    .sort((a, b) => a.j.date.localeCompare(b.j.date) || a.j.journal_number.localeCompare(b.j.journal_number))
    .map(({ j, l }) => {
      running = roundMoney(running + lineAmount(acc.category, l.debit, l.credit));
      return { date: j.date, number: j.journal_number, description: l.memo || j.description, debit: l.debit, credit: l.credit, balance: running };
    });
  return { opening, lines, closing: running };
};

export const prevDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

// The same span one step back: a month before a month, a year before a year.
export const previousRange = (from: string, to: string) => {
  const f = new Date(`${from}T00:00:00Z`);
  const t = new Date(`${to}T00:00:00Z`);
  const months = (t.getUTCFullYear() - f.getUTCFullYear()) * 12 + t.getUTCMonth() - f.getUTCMonth() + 1;
  const pf = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() - months, 1));
  const pt = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), 0));
  return { from: pf.toISOString().slice(0, 10), to: pt.toISOString().slice(0, 10) };
};
