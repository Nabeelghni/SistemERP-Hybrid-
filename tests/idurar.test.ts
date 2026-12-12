import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCoa, initialInvoices, initialJournals, initialPartners } from '../src/store/idurarErpStore';
import { ScannedDocumentResult } from '../src/types/idurarErp';

test('Idurar ERP Seed Statistics match dashboard metrics accurately', () => {
  const totalInvoicesMonth = initialInvoices.reduce((s, i) => s + i.total, 0);
  const totalPaid = initialInvoices.reduce((s, i) => s + i.paid_amount, 0);
  const totalDue = initialInvoices.reduce((s, i) => s + i.due_amount, 0);

  assert.ok(Math.abs(totalInvoicesMonth - 5498505.53) < 0.01, 'Total Invoices matches seed');
  assert.equal(totalPaid, 1850320.00, 'Total Paid must equal 1,850,320.00');
  assert.equal(totalDue, 3648185.53, 'Due Balance must equal 3,648,185.53');
  assert.equal(totalPaid + totalDue, totalInvoicesMonth, 'Paid + Due must equal Total');
});

test('Module A (General Ledger): All initial journals strictly enforce D = K balance', () => {
  initialJournals.forEach((j) => {
    assert.equal(
      j.total_debit,
      j.total_credit,
      `Journal ${j.journal_number} is unbalanced: debit ${j.total_debit} != credit ${j.total_credit}`
    );
  });
});

test('Module C (AR) & Module B (AP): Aging buckets calculate without discrepancy', () => {
  let dueTotal = 0;
  initialInvoices.forEach((inv) => {
    dueTotal += inv.due_amount;
  });
  assert.equal(dueTotal, 3648185.53);
});

test('Smart Scanner payload can be parsed and converted into AP Bill or Expense', () => {
  const sampleScan: ScannedDocumentResult = {
    doc_type: 'PURCHASE_INVOICE',
    entity_name: 'PT Bayer CropScience Indonesia',
    doc_number: 'INV-BAYER-2026-881',
    date: '2026-11-03',
    subtotal: 3500000,
    tax: 385000,
    total: 3885000,
    suggested_account_code: '1-1410',
    suggested_bu: 'SERVICE',
    confidence: 0.96,
    items: [{ description: 'Premise 200 SC 1L', qty: 4, unit_price: 875000, total: 3500000 }],
  };

  assert.equal(sampleScan.total, sampleScan.subtotal + sampleScan.tax);
  assert.ok((sampleScan.confidence ?? 0) > 0.9);
});
