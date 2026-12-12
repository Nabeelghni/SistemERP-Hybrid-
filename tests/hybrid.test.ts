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
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '1-1100', debit: 100, credit: 0 }, { account_code: '4-1000', debit: 0, credit: 90 }], initialPeriods), /Tidak Seimbang/);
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

import { buildFinancials, rolledBalance, applyLinesToCoa, priceLines, checkSettlement, nextDocNumber, ensureSystemAccounts } from '../src/store/hybridErpStore';

test('Opening books: trial balance and balance sheet balance on posting accounts', () => {
  const fin = buildFinancials(initialCoa);
  assert.ok(fin.tbBalanced, `TB selisih ${fin.tbDebit - fin.tbCredit}`);
  assert.ok(fin.bsBalanced, `Neraca selisih ${fin.assets - fin.liabilities - fin.equity}`);
  // Headers are not counted: revenue is 4-1000 + 4-2000 only, not doubled by 4-0000.
  assert.strictEqual(fin.revenue, 63500000);
  // Accumulated depreciation reduces assets instead of adding to them.
  const fixed = initialCoa.find((a) => a.code === '1-2000')!;
  assert.strictEqual(rolledBalance(fixed, initialCoa), 45000000 - 7500000);
});

test('Posting any balanced journal keeps the trial balance and balance sheet balanced', () => {
  const coa = ensureSystemAccounts(initialCoa);
  const after = applyLinesToCoa(coa, [
    { account_code: '1-1300', debit: 1110, credit: 0 },
    { account_code: '4-1000', debit: 0, credit: 1000 },
    { account_code: '2-1300', debit: 0, credit: 110 },
    { account_code: '6-5100', debit: 500, credit: 0 },
    { account_code: '1-2900', debit: 0, credit: 500 },
  ]);
  const fin = buildFinancials(after);
  assert.ok(fin.tbBalanced && fin.bsBalanced);
  assert.strictEqual(fin.netIncome, buildFinancials(coa).netIncome + 1000 - 500);
});

test('Journal rules: header accounts, negative and two-sided lines are rejected', () => {
  const ok = [{ account_code: '1-1100', debit: 100, credit: 0 }, { account_code: '4-1000', debit: 0, credit: 100 }];
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '4-0000', debit: 0, credit: 100 }, ok[0]], initialPeriods, initialCoa), /akun induk/);
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '9-9999', debit: 0, credit: 100 }, ok[0]], initialPeriods, initialCoa), /tidak ada/);
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '1-1100', debit: -100, credit: 0 }, { account_code: '4-1000', debit: 0, credit: -100 }], initialPeriods, initialCoa), /tidak valid/);
  assert.throws(() => validateJournalPost('2026-11-15', [{ account_code: '1-1100', debit: 100, credit: 100 }, { account_code: '4-1000', debit: 0, credit: 0 }], initialPeriods, initialCoa), /sekaligus/);
  assert.doesNotThrow(() => validateJournalPost('2026-11-15', ok, initialPeriods, initialCoa));
});

test('Invoice pricing uses the company tax rate and splits material vs service revenue', () => {
  const priced = priceLines([
    { qty: 2, unit_price: 100, bu: 'MATERIAL' },
    { qty: 1, unit_price: 300, bu: 'SERVICE' },
  ], 12);
  assert.deepStrictEqual(priced.revenueByAccount, { '4-1000': 200, '4-2000': 300 });
  assert.strictEqual(priced.tax, 60);
  assert.strictEqual(priced.total, 560);
  assert.throws(() => priceLines([{ qty: 0, unit_price: 1, bu: 'MATERIAL' }], 11), /Kuantitas/);
});

test('Settlement cannot exceed what is owed or go to a non-cash account', () => {
  assert.strictEqual(checkSettlement(100, 100, '1-1200'), null);
  assert.match(checkSettlement(101, 100, '1-1200')!, /melebihi/);
  assert.match(checkSettlement(0, 100, '1-1200')!, /lebih dari nol/);
  assert.match(checkSettlement(50, 100, '4-1000')!, /kas atau bank/);
});

test('Document numbers are sequential and never repeat within one click', () => {
  const a = nextDocNumber('JV-209901', []);
  const b = nextDocNumber('JV-209901', []);
  assert.strictEqual(a, 'JV-209901-0001');
  assert.strictEqual(b, 'JV-209901-0002');
});

import { costOfSale } from '../src/store/hybridErpStore';

test('BL-003: cost of sale counts stocked goods at cost and skips services', () => {
  const products = [
    { sku: 'MAT-1', item_type: 'MATERIAL', purchase_price: 40 },
    { sku: 'SRV-1', item_type: 'SERVICE', purchase_price: 999 },
  ] as never;
  assert.strictEqual(costOfSale([{ sku: 'mat-1', qty: 3 }, { sku: 'SRV-1', qty: 1 }, { sku: 'UNKNOWN', qty: 5 }], products), 120);
});

import { periodCloseCheck, periodReopenCheck, nextPeriod } from '../src/store/hybridErpStore';

test('F-01: periods close in order and reopen from the latest', () => {
  const periods = [
    { id: 'a', name: 'Okt', start_date: '2026-10-01', end_date: '2026-10-31', status: 'CLOSED' as const },
    { id: 'b', name: 'Nov', start_date: '2026-11-01', end_date: '2026-11-30', status: 'OPEN' as const },
    { id: 'c', name: 'Des', start_date: '2026-12-01', end_date: '2026-12-31', status: 'OPEN' as const },
  ];
  const books = {
    cashBankTxs: [{ date: '2026-11-05', is_reconciled: false }],
    fixedAssets: [{ code: 'FA-1', status: 'ACTIVE', acquired_date: '2026-01-01' }],
    journals: [],
  };
  assert.match(periodCloseCheck('c', periods, books).blockers.join(), /Nov/);
  const nov = periodCloseCheck('b', periods, books);
  assert.deepStrictEqual(nov.blockers, []);
  assert.strictEqual(nov.warnings.length, 2);
  assert.strictEqual(periodReopenCheck('a', periods), null);
  const closedNov = periods.map((p) => (p.id === 'b' ? { ...p, status: 'CLOSED' as const } : p));
  assert.match(periodReopenCheck('a', closedNov)!, /Nov/);
});

test('F-01: next period follows the latest month, across the year end', () => {
  const next = nextPeriod(initialPeriods);
  assert.deepStrictEqual(next, { id: 'period-2027-01', name: 'Januari 2027', start_date: '2027-01-01', end_date: '2027-01-31', status: 'OPEN' });
  assert.strictEqual(nextPeriod([{ ...next, end_date: '2027-01-31' }]).end_date, '2027-02-28');
});

import { salesOrderStatus, soInvoiceStatus, checkSoInvoiceQty } from '../src/store/hybridErpStore';

test('F-02: SO status follows both delivery and billing', () => {
  assert.strictEqual(salesOrderStatus([{ qty: 2, delivered_qty: 0, invoiced_qty: 0 }]), 'CONFIRMED');
  assert.strictEqual(salesOrderStatus([{ qty: 2, delivered_qty: 1, invoiced_qty: 0 }]), 'PARTIALLY_DELIVERED');
  assert.strictEqual(salesOrderStatus([{ qty: 2, delivered_qty: 2, invoiced_qty: 1 }]), 'DELIVERED');
  // Invoiced before delivery: still waiting for delivery, billing side is done (Odoo invoice status).
  assert.strictEqual(salesOrderStatus([{ qty: 2, delivered_qty: 0, invoiced_qty: 2 }]), 'CONFIRMED');
  assert.strictEqual(salesOrderStatus([{ qty: 2, delivered_qty: 2, invoiced_qty: 2 }]), 'BILLED');
  assert.strictEqual(soInvoiceStatus([{ qty: 2, delivered_qty: 0, invoiced_qty: 2 }]), 'INVOICED');
  assert.strictEqual(soInvoiceStatus([{ qty: 2, delivered_qty: 2, invoiced_qty: 1 }]), 'PARTLY_INVOICED');
  assert.strictEqual(soInvoiceStatus([{ qty: 2, delivered_qty: 2, invoiced_qty: 0 }]), 'TO_INVOICE');
});

test('F-02: an SO cannot be billed beyond what is left unbilled', () => {
  const items = [{ id: 'x', name: 'Drum', qty: 5, delivered_qty: 0, invoiced_qty: 3 }];
  assert.strictEqual(checkSoInvoiceQty(items, { x: 2 }), null);
  assert.match(checkSoInvoiceQty(items, { x: 3 })!, /hanya 2/);
  assert.match(checkSoInvoiceQty(items, { x: 0 })!, /Isi jumlah/);
});

import { checkReceiptQty, unbilledReceipt } from '../src/store/hybridErpStore';
import { stockOnHand } from '../src/store/productCatalog';

test('F-03: receipts cannot exceed the PO and bills cover only received, unbilled goods', () => {
  const items = [{ id: 'a', name: 'Kain', qty: 10, unit_price: 50, received_qty: 4, billed_qty: 1 }];
  assert.strictEqual(checkReceiptQty(items, { a: 6 }), null);
  assert.match(checkReceiptQty(items, { a: 7 })!, /hanya 6/);
  const unbilled = unbilledReceipt(items);
  assert.strictEqual(unbilled.lines[0].billQty, 3);
  assert.strictEqual(unbilled.subtotal, 150);
});

test('F-03: stock counts goods at receipt, not again when the receipt is billed', () => {
  const product = { sku: 'KAIN', item_type: 'MATERIAL' } as never;
  const line = { id: 'l', name: 'Kain', sku: 'KAIN', qty: 10, unit_price: 50, total: 500, bu: 'MATERIAL' as const };
  const sources = {
    purchaseOrders: [{ items: [{ ...line, received_qty: 6 }] }],
    purchaseInvoices: [{ items: [{ ...line, qty: 6 }], from_receipt: true }, { items: [{ ...line, qty: 2 }] }],
    invoices: [{ items: [{ ...line, qty: 3 }] }],
  };
  assert.strictEqual(stockOnHand(product, sources, []), 6 + 2 - 3);
});

import { partnerStatement } from '../src/store/hybridErpStore';

test('F-05: partner statement runs from real documents, payments and notes', () => {
  const docs = [{ number: 'INV-1', date: '2026-12-01', total: 1000, due_amount: 500 }];
  const cash = [{ tx_number: 'BKM-1', date: '2026-12-05', amount: 400, reference: 'INV-1' }];
  const st = partnerStatement(docs, cash);
  assert.deepStrictEqual(st.rows.map((r) => r.balance), [1000, 600, 500]);
  assert.strictEqual(st.rows[2].settle, 100);
  assert.strictEqual(st.balance, 500);
  assert.strictEqual(st.charged, 1000);
  assert.strictEqual(st.settled, 500);
});

import { periodProfitLoss, yearCloseLines, CLOSING_REF } from '../src/store/hybridErpStore';

test('F-06: profit and loss per period counts only that period, without closing entries', () => {
  const coa = [
    { code: '4-1000', category: 'REVENUE', normal_balance: 'CREDIT' },
    { code: '4-9000', category: 'REVENUE', normal_balance: 'DEBIT' },
    { code: '6-1000', category: 'EXPENSE', normal_balance: 'DEBIT' },
    { code: '1-1100', category: 'ASSET', normal_balance: 'DEBIT' },
  ] as never;
  const j = (date: string, lines: { account_code: string; debit: number; credit: number }[], source_ref?: string) => ({ date, lines, source_ref }) as never;
  const journals = [
    j('2026-11-10', [{ account_code: '1-1100', debit: 500, credit: 0 }, { account_code: '4-1000', debit: 0, credit: 500 }]),
    j('2026-12-05', [{ account_code: '1-1100', debit: 1000, credit: 0 }, { account_code: '4-1000', debit: 0, credit: 1000 }]),
    j('2026-12-06', [{ account_code: '4-9000', debit: 100, credit: 0 }, { account_code: '1-1100', debit: 0, credit: 100 }]),
    j('2026-12-07', [{ account_code: '6-1000', debit: 300, credit: 0 }, { account_code: '1-1100', debit: 0, credit: 300 }]),
    j('2026-12-31', [{ account_code: '4-1000', debit: 1500, credit: 0 }, { account_code: '3-2000', debit: 0, credit: 1500 }], `${CLOSING_REF}-2026`),
  ];
  const dec = periodProfitLoss(journals, coa, '2026-12-01', '2026-12-31');
  assert.deepStrictEqual([dec.revenue, dec.expense, dec.netIncome], [900, 300, 600]);
  assert.strictEqual(periodProfitLoss(journals, coa, '2026-11-01', '2026-11-30').netIncome, 500);
});

test('F-06: year close moves the year result to retained earnings and keeps the books balanced', () => {
  const coa = initialCoa;
  const before = buildFinancials(coa);
  const lines = yearCloseLines(coa);
  const debit = lines.reduce((s, l) => s + l.debit, 0);
  const credit = lines.reduce((s, l) => s + l.credit, 0);
  assert.ok(Math.abs(debit - credit) < 0.01);
  const after = buildFinancials(applyLinesToCoa(coa, lines));
  assert.ok(Math.abs(after.revenue) < 0.01 && Math.abs(after.expense) < 0.01 && Math.abs(after.cogs) < 0.01);
  assert.ok(Math.abs(after.equity - before.equity) < 0.01);
  assert.ok(after.bsBalanced === before.bsBalanced);
  assert.deepStrictEqual(yearCloseLines(applyLinesToCoa(coa, lines)), []);
});

import { reversalLines, cancelDocCheck, journalReversalCheck } from '../src/store/hybridErpStore';

test('F-07: a reversal swaps debit and credit so the original nets to zero', () => {
  const lines = [{ account_code: '6-1000', debit: 300, credit: 0 }, { account_code: '1-1100', debit: 0, credit: 300 }];
  const rev = reversalLines(lines);
  assert.deepStrictEqual(rev.map((l) => [l.account_code, l.debit, l.credit]), [['6-1000', 0, 300], ['1-1100', 300, 0]]);
});

test('F-07: only untouched documents can be cancelled, and only manual journals reversed from the ledger', () => {
  const doc = { status: 'UNPAID', total: 1110, paid_amount: 0, due_amount: 1110 };
  assert.strictEqual(cancelDocCheck(doc, 'salah pelanggan'), null);
  assert.match(cancelDocCheck(doc, ' ')!, /Alasan/);
  assert.match(cancelDocCheck({ ...doc, paid_amount: 100, due_amount: 1010 }, 'x')!, /pembayaran atau nota/);
  assert.match(cancelDocCheck({ ...doc, due_amount: 1000 }, 'x')!, /pembayaran atau nota/);
  assert.match(cancelDocCheck({ ...doc, status: 'CANCELLED' }, 'x')!, /sudah dibatalkan/);
  const j = { date: '2026-12-05', source_type: 'GENERAL', is_reversed: false } as never;
  assert.strictEqual(journalReversalCheck(j, '2026-12-06'), null);
  assert.match(journalReversalCheck(j, '2026-12-01')!, /sebelum/);
  assert.match(journalReversalCheck({ ...(j as object), source_type: 'SALES' } as never, '2026-12-06')!, /dokumennya/);
  assert.match(journalReversalCheck({ ...(j as object), is_reversed: true } as never, '2026-12-06')!, /sudah dibalik/);
});

test('F-07: a cancelled invoice no longer takes goods out of stock', () => {
  const product = { sku: 'KAIN', item_type: 'MATERIAL' } as never;
  const line = { id: 'l', name: 'Kain', sku: 'KAIN', qty: 3, unit_price: 50, total: 150, bu: 'MATERIAL' as const };
  const sources = { purchaseOrders: [{ items: [{ ...line, qty: 10, received_qty: 10 }] }], invoices: [{ items: [line], status: 'CANCELLED' }, { items: [line] }] };
  assert.strictEqual(stockOnHand(product, sources, []), 7);
});

import { debitNoteLines } from '../src/store/hybridErpStore';

test('Debit note: reduces the payable, reverses VAT in proportion and credits stock or the direct expense', () => {
  const goods = debitNoteLines({ total: 1_110_000, tax: 110_000, from_receipt: true }, 555_000);
  assert.deepStrictEqual(goods, [
    { account_code: '2-1100', debit: 555_000, credit: 0 },
    { account_code: '1-1400', debit: 0, credit: 500_000 },
    { account_code: '1-1500', debit: 0, credit: 55_000 },
  ]);
  const billJournal = { lines: [
    { account_code: '6-1100', debit: 1_000_000, credit: 0 },
    { account_code: '2-1100', debit: 0, credit: 1_000_000 },
  ] } as any;
  const direct = debitNoteLines({ total: 1_000_000, tax: 0 }, 200_000, billJournal);
  assert.deepStrictEqual(direct, [
    { account_code: '2-1100', debit: 200_000, credit: 0 },
    { account_code: '6-1100', debit: 0, credit: 200_000 },
  ]);
});

import { prDecisionCheck } from '../src/store/hybridErpStore';

test('Purchase request: only submitted requests are decided, and above the limit only an admin decides', () => {
  const pr = { ...initialPurchaseRequisitionsForTest(), status: 'SUBMITTED' as const, total: 6_000_000 };
  assert.match(prDecisionCheck(pr, 'staff', 5_000_000) || '', /batas persetujuan/);
  assert.strictEqual(prDecisionCheck(pr, 'admin', 5_000_000), null);
  assert.strictEqual(prDecisionCheck({ ...pr, total: 4_000_000 }, 'staff', 5_000_000), null);
  assert.match(prDecisionCheck({ ...pr, status: 'APPROVED' }, 'admin', 5_000_000) || '', /Diajukan/);
  assert.match(prDecisionCheck(undefined, 'admin', 5_000_000) || '', /tidak ditemukan/);
});

function initialPurchaseRequisitionsForTest() {
  return { id: 'pr-x', pr_number: 'PR-2026-0001', requester_name: 'A', department: 'OPS', date: '2026-12-01', status: 'SUBMITTED' as const, total: 0, items: [] };
}

import { addMonth, dueRecurringRuns } from '../src/store/hybridErpStore';

test('Recurring journals: monthly dates keep the day, clamp at month end, and post each missed month once', () => {
  assert.strictEqual(addMonth('2026-01-31'), '2026-02-28');
  assert.strictEqual(addMonth('2026-02-28', 31), '2026-03-31');
  assert.strictEqual(addMonth('2026-12-15'), '2027-01-15');
  const schedule = { id: 'r', number: 'REC-2026-0001', template_id: 't', title: 'Sewa', next_run: '2026-09-30', active: true };
  assert.deepStrictEqual(dueRecurringRuns(schedule, '2026-12-12'), ['2026-09-30', '2026-10-30', '2026-11-30']);
  assert.deepStrictEqual(dueRecurringRuns(schedule, '2026-09-29'), []);
  assert.deepStrictEqual(dueRecurringRuns({ ...schedule, active: false }, '2026-12-12'), []);
  assert.deepStrictEqual(dueRecurringRuns({ ...schedule, next_run: '2027-02-28', day: 31 }, '2027-04-01'), ['2027-02-28', '2027-03-31']);
  assert.strictEqual(dueRecurringRuns({ ...schedule, next_run: '2020-01-01' }, '2026-12-12').length, 12);
});

import { monthlyCashFlow } from '../src/store/hybridErpStore';

test('Cash flow chart: monthly in/out from posted journals, transfers between cash accounts not counted', () => {
  const j = (date: string, lines: [string, number, number][]) => ({ date, is_posted: true, lines: lines.map(([account_code, debit, credit]) => ({ account_code, debit, credit })) }) as any;
  const rows = monthlyCashFlow([
    j('2026-11-05', [['1-1200', 1_000_000, 0], ['1-1300', 0, 1_000_000]]),
    j('2026-11-10', [['6-1000', 300_000, 0], ['1-1100', 0, 300_000]]),
    j('2026-11-12', [['1-1100', 200_000, 0], ['1-1200', 0, 200_000]]),
    j('2026-04-01', [['1-1200', 9, 0], ['4-1000', 0, 9]]),
  ], '2026-11', 6);
  assert.deepStrictEqual(rows.map((r) => r.month), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  assert.deepStrictEqual(rows[5], { month: '2026-11', inFlow: 1_000_000, outFlow: 300_000 });
  assert.strictEqual(rows.reduce((s, r) => s + r.inFlow, 0), 1_000_000);
});
