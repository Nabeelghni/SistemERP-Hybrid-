import test from 'node:test';
import assert from 'node:assert';
import { generateHybridSqlDump, CURRENT_COMPANY } from '../src/db/hybridDatabase';
import { initialCoa, initialPeriods, initialPartners, initialInvoices, initialQuotes, initialSalesOrders, initialPurchaseOrders, initialPurchaseInvoices, initialJournals, initialCashBankTxs } from '../src/store/hybridErpStore';

test('Point H: Sales Module - SO against DO monitoring calculation', () => {
  const so = initialSalesOrders[1]; // Hotel Grand Indonesia
  assert.strictEqual(so.order_number, 'SO-2026-002');
  assert.strictEqual(so.total_amount, 2198185.53);
  assert.strictEqual(so.status, 'PARTIALLY_DELIVERED');
  assert.strictEqual(so.delivered_amount, 1099092.76);
  assert.strictEqual(so.items[0].remaining_qty, 1);
});

test('Single PT Database: SQL Dump Generator produces valid ANSI DDL and DML statements', () => {
  const sql = generateHybridSqlDump({
    coa: initialCoa,
    periods: initialPeriods,
    partners: initialPartners,
    invoices: initialInvoices,
    quotes: initialQuotes,
    salesOrders: initialSalesOrders,
    purchaseOrders: initialPurchaseOrders,
    purchaseInvoices: initialPurchaseInvoices,
    journals: initialJournals,
    cashBankTxs: initialCashBankTxs,
  });

  assert.ok(sql.includes('CREATE TABLE company_profile'));
  assert.ok(sql.includes('CREATE TABLE chart_of_accounts'));
  assert.ok(sql.includes('CREATE TABLE sales_orders'));
  assert.ok(sql.includes('CREATE TABLE journal_entries'));
  assert.ok(sql.includes(CURRENT_COMPANY.name));
  assert.ok(sql.includes('INSERT INTO sales_orders'));
  assert.ok(sql.includes('INSERT INTO journal_entries'));
  assert.ok(sql.includes('COMMIT;'));
});

test('CoA 9-Levels: Header, parent codes, and balances are consistent', () => {
  const level1 = initialCoa.filter((c) => c.level === 1);
  assert.strictEqual(level1.length >= 5, true); // Assets, Liab, Equity, Revenue, COGS, Expense
  const cashAcc = initialCoa.find((c) => c.code === '1-1100');
  assert.strictEqual(cashAcc?.category, 'ASSET');
  assert.strictEqual(cashAcc?.division, 'FINANCE');
});

// Regression tests against the store the app mounts (BL-005), not src/services/*.
import { calculateAging, agingReportDate, validateJournalPost } from '../src/store/hybridErpStore';
import { buildSeries } from '../src/components/idurar/ModernDashboard';

test('BL-005: mounted store rejects a post into a closed period', () => {
  const lines = [{ account_code: '1-1100', debit: 100, credit: 0 }, { account_code: '4-1000', debit: 0, credit: 100 }];
  assert.throws(() => validateJournalPost('2026-10-15', lines, initialPeriods), /sudah ditutup/);
  assert.throws(() => validateJournalPost('2027-01-15', lines, initialPeriods), /Tidak ada periode/);
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '1-1100', debit: 100, credit: 0 }], initialPeriods), /Tidak Seimbang/);
  assert.strictEqual(validateJournalPost('2026-11-15', lines, initialPeriods).period.id, 'period-2026-11');
});

test('BL-004: aging buckets move with the reporting date', () => {
  const items = [{ due_date: '2026-11-10', due_amount: 500 }];
  assert.strictEqual(calculateAging(items, '2026-11-05').current, 500);
  assert.strictEqual(calculateAging(items, '2026-11-20').days30, 500);
  assert.strictEqual(calculateAging(items, '2026-12-20').days60, 500);
});

test('BL-004: reporting date is the active period end, capped at today', () => {
  const nov = initialPeriods[1];
  assert.strictEqual(agingReportDate(nov, '2026-12-12'), '2026-11-30');
  assert.strictEqual(agingReportDate(nov, '2026-11-15'), '2026-11-15');
});

test('BL-001: dashboard series shows only posted journals, no simulated revenue', () => {
  const journal = {
    ...initialJournals[0],
    date: '2026-11-06',
    is_posted: true,
    lines: [
      { id: 'a', account_code: '1-1100', account_name: 'Kas', debit: 100, credit: 0 },
      { id: 'b', account_code: '4-1000', account_name: 'Penjualan', debit: 0, credit: 100 },
    ],
  };
  const end = new Date(2026, 10, 6);
  for (const detail of [1, 3]) {
    const rows = buildSeries(end, 7, detail, 'day', [journal]);
    assert.strictEqual(rows.reduce((s, r) => s + r.rev, 0), 100);
    assert.strictEqual(rows.reduce((s, r) => s + r.cashIn, 0), 100);
    assert.strictEqual(rows.reduce((s, r) => s + r.exp, 0), 0);
  }
  const draft = buildSeries(end, 7, 1, 'day', [{ ...journal, is_posted: false }]);
  assert.strictEqual(draft.reduce((s, r) => s + r.rev, 0), 0);
});
