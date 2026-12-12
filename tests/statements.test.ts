import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCoa, initialJournals, buildFinancials } from '../src/store/hybridErpStore';
import { balanceSheet, balanceRows, cashFlow, accountLedger, profitLossRows, profitLossTotals, previousRange, withOpening } from '../src/store/statements';

const OPEN = [...initialJournals.map((j) => j.date)].sort()[0];
const J = withOpening(initialCoa, initialJournals, OPEN);

const FAR = '2999-12-31';

test('statements: balance sheet today matches the ledger totals and balances', () => {
  const bs = balanceSheet(initialCoa, J, FAR);
  const fin = buildFinancials(initialCoa);
  assert.equal(bs.totals.assets, Math.round(fin.assets * 100) / 100);
  assert.equal(bs.totals.liabilities, Math.round(fin.liabilities * 100) / 100);
  assert.equal(bs.totals.equity, Math.round(fin.equity * 100) / 100);
  assert.equal(bs.balanced, fin.bsBalanced);
});

test('statements: a balance sheet at any past date still balances', () => {
  const dates = [...new Set(initialJournals.map((j) => j.date))].sort();
  for (const d of dates) assert.ok(balanceSheet(initialCoa, J, d).balanced, `neraca tidak seimbang per ${d}`);
});

test('statements: opening balance plus the movements of a range gives the closing balance', () => {
  const dates = J.map((j) => j.date).sort();
  const from = dates[0], to = dates[dates.length - 1];
  for (const code of ['1-1200', '1-1300', '2-1100']) {
    const led = accountLedger(initialCoa, J, code, from, to);
    const closing = balanceRows(initialCoa, J, to).find((r) => r.code === code)!.amount;
    assert.equal(led.closing, closing, code);
  }
});

test('statements: cash flow opening + net = closing cash', () => {
  const dates = J.map((j) => j.date).sort();
  const cf = cashFlow(initialCoa, J, dates[0], dates[dates.length - 1]);
  const cash = balanceRows(initialCoa, J, dates[dates.length - 1]).filter((r) => /^1-1[12]/.test(r.code)).reduce((s, r) => s + r.amount, 0);
  assert.equal(cf.closing, Math.round(cash * 100) / 100);
});

test('statements: profit and loss of a range sums its accounts', () => {
  const rows = profitLossRows(initialCoa, J, '2000-01-01', FAR);
  const t = profitLossTotals(rows);
  assert.equal(t.netIncome, Math.round((t.revenue - t.cogs - t.expense) * 100) / 100);
  assert.ok(rows.every((r) => ['REVENUE', 'COGS', 'EXPENSE'].includes(r.category)));
});

test('statements: previous range steps back by the same number of months', () => {
  assert.deepEqual(previousRange('2026-11-01', '2026-11-30'), { from: '2026-10-01', to: '2026-10-31' });
  assert.deepEqual(previousRange('2026-01-01', '2026-12-31'), { from: '2025-01-01', to: '2025-12-31' });
  assert.deepEqual(previousRange('2026-03-01', '2026-03-31'), { from: '2026-02-01', to: '2026-02-28' });
});

test('statements: the opening entry balances and makes today equal to the chart of accounts', () => {
  const open = J[0];
  const d = open.lines.reduce((s, l) => s + l.debit, 0), c = open.lines.reduce((s, l) => s + l.credit, 0);
  assert.ok(Math.abs(d - c) < 0.01, 'saldo awal tidak seimbang');
  const pl = profitLossTotals(profitLossRows(initialCoa, J, '1900-01-01', FAR));
  const fin = buildFinancials(initialCoa);
  assert.equal(pl.netIncome, Math.round(fin.netIncome * 100) / 100);
});
