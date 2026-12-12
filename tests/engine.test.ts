import test from 'node:test';
import assert from 'node:assert/strict';
import { InventoryService } from '../src/services/inventoryService';
import { JournalService } from '../src/services/journalService';
import { BomCostingService } from '../src/services/bomCostingService';
import { ReportsService } from '../src/services/reportsService';
import {
  INITIAL_COA,
  INITIAL_PERIODS,
  INITIAL_BOMS,
  INITIAL_ITEMS,
} from '../src/data/initialData';
import { ChartOfAccount, StockBalance, Journal } from '../src/types/erp';

test('PRD Lampiran B.1: Moving Average calculation follows exact formula', () => {
  // Scenario 1: Beli 10 @ 10.000
  const step1 = InventoryService.calculateMovingAverage(0, 0, 10, 10000);
  assert.equal(step1.newQty, 10);
  assert.equal(step1.newAvgCost, 10000);
  assert.equal(step1.totalValue, 100000);

  // Beli lagi 10 @ 12.000 -> avg harus 11.000
  const step2 = InventoryService.calculateMovingAverage(
    step1.newQty,
    step1.newAvgCost,
    10,
    12000
  );
  assert.equal(step2.newQty, 20);
  assert.equal(step2.newAvgCost, 11000);
  assert.equal(step2.totalValue, 220000);

  // Jual 5 unit -> avg_cost tetap 11.000, HPP = 55.000, sisa 15 unit
  const balanceBeforeSale: StockBalance = {
    itemId: 'test-item',
    warehouseId: 'WH-1',
    qtyOnHand: step2.newQty,
    avgCost: step2.newAvgCost,
    totalValue: step2.totalValue,
    updatedAt: '',
  };

  const saleResult = InventoryService.issueStock(
    balanceBeforeSale,
    'test-item',
    'WH-1',
    5,
    'SALES_INVOICE',
    'INV-001'
  );

  assert.equal(saleResult.unitCogs, 11000);
  assert.equal(saleResult.totalCogs, 55000);
  assert.equal(saleResult.updatedBalance.qtyOnHand, 15);
  assert.equal(saleResult.updatedBalance.avgCost, 11000);
  assert.equal(saleResult.updatedBalance.totalValue, 165000);

  // Beli lagi 10 @ 13.000 -> (15 * 11.000 + 10 * 13.000) / 25 = 295.000 / 25 = 11.800
  const step3 = InventoryService.calculateMovingAverage(
    saleResult.updatedBalance.qtyOnHand,
    saleResult.updatedBalance.avgCost,
    10,
    13000
  );
  assert.equal(step3.newQty, 25);
  assert.equal(step3.newAvgCost, 11800);
  assert.equal(step3.totalValue, 295000);
});

test('PRD Section 4.1: Stock deduction rejects negative stock by default', () => {
  const lowStockBalance: StockBalance = {
    itemId: 'item-1',
    warehouseId: 'WH-1',
    qtyOnHand: 3,
    avgCost: 10000,
    totalValue: 30000,
    updatedAt: '',
  };

  assert.throws(() => {
    InventoryService.issueStock(
      lowStockBalance,
      'item-1',
      'WH-1',
      5, // requesting 5 when only 3 available
      'SALES',
      'INV-002',
      'SALE_OUT',
      false // do not allow negative
    );
  }, /Stok tidak mencukupi/);
});

test('PRD Lampiran B.2: BOM & Service Costing calculates material with waste, labor & overhead', () => {
  const bom = INITIAL_BOMS[0]; // Fogging Service
  const stockMap = new Map<string, StockBalance>([
    [
      'item-bah-1',
      {
        itemId: 'item-bah-1',
        warehouseId: 'WH-MAIN',
        qtyOnHand: 50,
        avgCost: 80000,
        totalValue: 4000000,
        updatedAt: '',
      },
    ],
    [
      'item-bah-3',
      {
        itemId: 'item-bah-3',
        warehouseId: 'WH-MAIN',
        qtyOnHand: 50,
        avgCost: 20000,
        totalValue: 1000000,
        updatedAt: '',
      },
    ],
  ]);

  const itemsMap = new Map(INITIAL_ITEMS.map((i) => [i.id, i]));

  // Calculate 1 service unit:
  // Item 1 (Chemical): 0.5L * 1.05 waste = 0.525 L @ 80.000 = 42.000
  // Item 2 (APD): 1 set * 1.0 waste = 1 set @ 20.000 = 20.000
  // Total Material Cost = 62.000
  // Labor = 150.000 flat
  // Overhead = 50.000 flat
  // Total COGS = 262.000
  const cost = BomCostingService.calculateServiceCost(
    bom,
    1,
    stockMap,
    itemsMap,
    450000
  );

  assert.equal(cost.materialCost, 62000);
  assert.equal(cost.laborCost, 150000);
  assert.equal(cost.overheadCost, 50000);
  assert.equal(cost.totalCogs, 262000);
});

test('PRD Section 3.5 & 4.3: Double-entry journal enforces D=K and requires_bu validation', () => {
  const coaMap = new Map<string, ChartOfAccount>(INITIAL_COA.map((c) => [c.id, c]));

  // 1. Valid journal creates cleanly
  const validJournal = JournalService.createJournal(
    {
      journalDate: '2026-10-15',
      periodId: 'period-2026-10',
      sourceType: 'SALES_INVOICE',
      sourceId: 'INV-100',
      event: 'POST',
      description: 'Penjualan Material Kredit',
      postedBy: 'Kasir',
      lines: [
        { accountId: 'coa-1300', debit: 500000, credit: 0, memo: 'Piutang' },
        { accountId: 'coa-4100', debit: 0, credit: 500000, businessUnitId: 'MATERIAL', memo: 'Pendapatan' },
      ],
    },
    coaMap,
    INITIAL_PERIODS,
    []
  );

  assert.equal(validJournal.totalDebit, 500000);
  assert.equal(validJournal.totalCredit, 500000);
  assert.equal(validJournal.status, 'POSTED');

  // 2. Reject out-of-balance
  assert.throws(() => {
    JournalService.createJournal(
      {
        journalDate: '2026-10-15',
        periodId: 'period-2026-10',
        sourceType: 'TEST',
        sourceId: 'T1',
        event: 'POST',
        description: 'Imbalanced',
        postedBy: 'Test',
        lines: [
          { accountId: 'coa-1300', debit: 500000, credit: 0 },
          { accountId: 'coa-4100', debit: 0, credit: 400000, businessUnitId: 'MATERIAL' },
        ],
      },
      coaMap,
      INITIAL_PERIODS,
      []
    );
  }, /tidak seimbang/);

  // 3. Reject revenue account missing Business Unit
  assert.throws(() => {
    JournalService.createJournal(
      {
        journalDate: '2026-10-15',
        periodId: 'period-2026-10',
        sourceType: 'TEST',
        sourceId: 'T2',
        event: 'POST',
        description: 'Missing BU',
        postedBy: 'Test',
        lines: [
          { accountId: 'coa-1300', debit: 500000, credit: 0 },
          { accountId: 'coa-4100', debit: 0, credit: 500000 }, // missing businessUnitId
        ],
      },
      coaMap,
      INITIAL_PERIODS,
      []
    );
  }, /mewajibkan dimensi Business Unit/);

  // 4. Reject posting in closed period
  assert.throws(() => {
    JournalService.createJournal(
      {
        journalDate: '2026-09-15',
        periodId: 'period-2026-09', // CLOSED
        sourceType: 'TEST',
        sourceId: 'T3',
        event: 'POST',
        description: 'Closed period',
        postedBy: 'Test',
        lines: [
          { accountId: 'coa-1100', debit: 100000, credit: 0 },
          { accountId: 'coa-4100', debit: 0, credit: 100000, businessUnitId: 'MATERIAL' },
        ],
      },
      coaMap,
      INITIAL_PERIODS,
      []
    );
  }, /DITUTUP/);
});

test('PRD Lampiran B.3: Voiding invoice generates exact reversal journal', () => {
  const coaMap = new Map<string, ChartOfAccount>(INITIAL_COA.map((c) => [c.id, c]));

  const orig = JournalService.createJournal(
    {
      journalDate: '2026-10-15',
      periodId: 'period-2026-10',
      sourceType: 'SALES_INVOICE',
      sourceId: 'INV-200',
      event: 'POST',
      description: 'Penjualan Material',
      postedBy: 'Kasir',
      lines: [
        { accountId: 'coa-1100', debit: 250000, credit: 0, memo: 'Kas' },
        { accountId: 'coa-4100', debit: 0, credit: 250000, businessUnitId: 'MATERIAL', memo: 'Pendapatan' },
      ],
    },
    coaMap,
    INITIAL_PERIODS,
    []
  );

  const reversal = JournalService.createReversalJournal(
    orig,
    'Salah input customer',
    'Finance Manager',
    '2026-10-15'
  );

  assert.equal(reversal.totalDebit, 250000);
  assert.equal(reversal.totalCredit, 250000);
  assert.equal(reversal.lines[0].debit, 0);
  assert.equal(reversal.lines[0].credit, 250000); // Flipped Kas
  assert.equal(reversal.lines[1].debit, 250000); // Flipped Pendapatan
  assert.equal(reversal.lines[1].credit, 0);
  assert.equal(reversal.reversalOfId, orig.id);
});

test('PRD Goal 1.2: Laba/Rugi per BU Material vs Jasa has 0 discrepancy with consolidated', () => {
  const coaMap = new Map<string, ChartOfAccount>(INITIAL_COA.map((c) => [c.id, c]));

  // Mock test journals
  const testJournals: Journal[] = [
    // Material Sale: Revenue 1.000.000, COGS 600.000
    {
      id: 'j-1',
      journalNo: 'J-1',
      journalDate: '2026-10-10',
      periodId: 'p-1',
      sourceType: 'SALES',
      sourceId: 'S-1',
      event: 'POST',
      description: 'Sale Material',
      totalDebit: 1600000,
      totalCredit: 1600000,
      status: 'POSTED',
      postedBy: 'user',
      createdAt: '',
      lines: [
        { id: 'l1', lineNo: 1, accountId: 'coa-1100', debit: 1000000, credit: 0 },
        { id: 'l2', lineNo: 2, accountId: 'coa-4100', businessUnitId: 'MATERIAL', debit: 0, credit: 1000000 },
        { id: 'l3', lineNo: 3, accountId: 'coa-5100', businessUnitId: 'MATERIAL', debit: 600000, credit: 0 },
        { id: 'l4', lineNo: 4, accountId: 'coa-1400', debit: 0, credit: 600000 },
      ],
    },
    // Service Sale: Revenue 2.000.000, COGS Bahan 300.000, Upah 400.000, Overhead 100.000
    {
      id: 'j-2',
      journalNo: 'J-2',
      journalDate: '2026-10-11',
      periodId: 'p-1',
      sourceType: 'SERVICE',
      sourceId: 'S-2',
      event: 'POST',
      description: 'Service Pest Control',
      totalDebit: 2800000,
      totalCredit: 2800000,
      status: 'POSTED',
      postedBy: 'user',
      createdAt: '',
      lines: [
        { id: 'l5', lineNo: 1, accountId: 'coa-1100', debit: 2000000, credit: 0 },
        { id: 'l6', lineNo: 2, accountId: 'coa-4200', businessUnitId: 'SERVICE', debit: 0, credit: 2000000 },
        { id: 'l7', lineNo: 3, accountId: 'coa-5210', businessUnitId: 'SERVICE', debit: 300000, credit: 0 },
        { id: 'l8', lineNo: 4, accountId: 'coa-1410', debit: 0, credit: 300000 },
        { id: 'l9', lineNo: 5, accountId: 'coa-5220', businessUnitId: 'SERVICE', debit: 400000, credit: 0 },
        { id: 'l10', lineNo: 6, accountId: 'coa-2200', debit: 0, credit: 400000 },
        { id: 'l11', lineNo: 7, accountId: 'coa-5230', businessUnitId: 'SERVICE', debit: 100000, credit: 0 },
        { id: 'l12', lineNo: 8, accountId: 'coa-5290', businessUnitId: 'SERVICE', debit: 0, credit: 100000 },
      ],
    },
    // Common Office Expense: 300.000 (Sewa/Listrik)
    {
      id: 'j-3',
      journalNo: 'J-3',
      journalDate: '2026-10-12',
      periodId: 'p-1',
      sourceType: 'CASH',
      sourceId: 'C-1',
      event: 'POST',
      description: 'Sewa & Listrik',
      totalDebit: 300000,
      totalCredit: 300000,
      status: 'POSTED',
      postedBy: 'user',
      createdAt: '',
      lines: [
        { id: 'l13', lineNo: 1, accountId: 'coa-6200', businessUnitId: 'COMMON', debit: 300000, credit: 0 },
        { id: 'l14', lineNo: 2, accountId: 'coa-1100', debit: 0, credit: 300000 },
      ],
    },
  ];

  const pnl = ReportsService.generateProfitAndLoss(testJournals, coaMap);

  // Material: Gross Profit = 1.000.000 - 600.000 = 400.000
  assert.equal(pnl.materialBu.grossProfit, 400000);

  // Service: Gross Profit = 2.000.000 - 800.000 = 1.200.000
  assert.equal(pnl.serviceBu.grossProfit, 1200000);

  // Total Revenue = 3.000.000
  assert.equal(pnl.totalRevenue, 3000000);

  // Common expense 300.000 allocated:
  // Material (1/3 of revenue) = 100.000 -> Net Profit = 400.000 - 100.000 = 300.000
  // Service (2/3 of revenue) = 200.000 -> Net Profit = 1.200.000 - 200.000 = 1.000.000
  // Consolidated Net Profit = 1.300.000
  assert.equal(pnl.materialBu.netProfit, 300000);
  assert.equal(pnl.serviceBu.netProfit, 1000000);
  assert.equal(pnl.totalNetProfit, 1300000);

  // Reconciliation difference must be exactly 0!
  assert.equal(pnl.reconciliationDifference, 0);
});
