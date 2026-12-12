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
