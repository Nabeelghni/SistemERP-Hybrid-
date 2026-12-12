import { useState, useEffect } from 'react';
import {
  Role,
  BusinessUnit,
  ChartOfAccount,
  Item,
  Bom,
  Partner,
  CashAccount,
  FiscalPeriod,
  StockBalance,
  StockMovement,
  Journal,
  PurchaseInvoice,
  SalesInvoice,
  ServiceOrder,
  CashTransaction,
  AuditLog,
  BusinessUnitCode,
} from '../types/erp';
import {
  INITIAL_BUSINESS_UNITS,
  INITIAL_COA,
  INITIAL_ITEMS,
  INITIAL_BOMS,
  INITIAL_PARTNERS,
  INITIAL_CASH_ACCOUNTS,
  INITIAL_PERIODS,
  INITIAL_STOCK_BALANCES,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_JOURNALS,
  INITIAL_AUDIT_LOGS,
} from '../data/initialData';
import { InventoryService } from '../services/inventoryService';
import { JournalService } from '../services/journalService';
import { BomCostingService } from '../services/bomCostingService';

const STORAGE_KEY = 'finance_engine_erp_v1';

export interface ErpState {
  currentRole: Role;
  businessUnits: BusinessUnit[];
  coa: ChartOfAccount[];
  items: Item[];
  boms: Bom[];
  partners: Partner[];
  cashAccounts: CashAccount[];
  periods: FiscalPeriod[];
  activePeriodId: string;
  stockBalances: StockBalance[];
  stockMovements: StockMovement[];
  journals: Journal[];
  purchaseInvoices: PurchaseInvoice[];
  salesInvoices: SalesInvoice[];
  serviceOrders: ServiceOrder[];
  cashTransactions: CashTransaction[];
  auditLogs: AuditLog[];
}

function getInitialState(): ErpState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.coa && parsed.items) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load saved state, using seed defaults', e);
  }

  // Pre-seed a few realistic transactions so Executive dashboard & reports are alive immediately
  const seedPurchaseInvoices: PurchaseInvoice[] = [
    {
      id: 'pur-1',
      number: 'PUR-202610-001',
      vendorId: 'part-v-1',
      invoiceDate: '2026-10-05',
      dueDate: '2026-11-04',
      warehouseId: 'WH-MAIN',
      subtotal: 7800000,
      discountTotal: 0,
      taxTotal: 0,
      grandTotal: 7800000,
      paidAmount: 7800000,
      balance: 0,
      paymentStatus: 'PAID',
      status: 'POSTED',
      journalId: 'jrn-pur-01',
      notes: 'Pengadaan bahan kimia fogging 100 liter',
      lines: [
        {
          id: 'pline-1',
          itemId: 'item-bah-1',
          qty: 100,
          unitPrice: 78000,
          discount: 0,
          lineTotal: 7800000,
          netUnitCost: 78000,
        },
      ],
    },
  ];

  const seedSalesInvoices: SalesInvoice[] = [
    {
      id: 'sal-1',
      number: 'INV-202610-001',
      customerId: 'part-c-1',
      invoiceDate: '2026-10-08',
      dueDate: '2026-11-07',
      businessUnitId: 'MATERIAL',
      salesType: 'DIRECT_SALE',
      paymentMethod: 'CASH',
      subtotal: 1440000,
      discountTotal: 0,
      taxTotal: 0,
      grandTotal: 1440000,
      paidAmount: 1440000,
      balance: 0,
      paymentStatus: 'PAID',
      status: 'POSTED',
      journalId: 'jrn-sal-01',
      notes: 'Penjualan Pipa PVC AW 30 batang',
      lines: [
        {
          id: 'sline-1',
          itemId: 'item-mat-1',
          qty: 30,
          unitPrice: 48000,
          discount: 0,
          lineTotal: 1440000,
          unitCogs: 35000,
          totalCogs: 1050000,
        },
      ],
    },
    {
      id: 'sal-2',
      number: 'INV-202610-002',
      customerId: 'part-c-2',
      invoiceDate: '2026-10-12',
      dueDate: '2026-10-12',
      businessUnitId: 'SERVICE',
      salesType: 'SERVICE',
      paymentMethod: 'CASH',
      subtotal: 450000,
      discountTotal: 0,
      taxTotal: 0,
      grandTotal: 450000,
      paidAmount: 450000,
      balance: 0,
      paymentStatus: 'PAID',
      status: 'POSTED',
      journalId: 'jrn-sal-02',
      serviceOrderId: 'so-1',
      notes: 'Layanan Fogging Nyamuk Residence Emerald',
      lines: [
        {
          id: 'sline-2',
          itemId: 'item-srv-1',
          qty: 1,
          unitPrice: 450000,
          discount: 0,
          lineTotal: 450000,
          unitCogs: 260900,
          totalCogs: 260900,
        },
      ],
    },
  ];

  const seedServiceOrders: ServiceOrder[] = [
    {
      id: 'so-1',
      invoiceId: 'sal-2',
      serviceItemId: 'item-srv-1',
      bomId: 'bom-srv-1',
      bomVersion: 1,
      scheduledAt: '2026-10-12 09:00',
      completedAt: '2026-10-12 11:30',
      status: 'COMPLETED',
      materialCost: 60900,
      laborCost: 150000,
      overheadCost: 50000,
      totalCogs: 260900,
      location: 'Emerald Residence No. B-12',
      notes: 'Telah disemprot area taman dan interior',
      materialUsage: [
        {
          id: 'smu-1',
          itemId: 'item-bah-1',
          bomQty: 0.5,
          actualQty: 0.525,
          unitCost: 78000,
          totalCost: 40950,
        },
        {
          id: 'smu-2',
          itemId: 'item-bah-3',
          bomQty: 1,
          actualQty: 1,
          unitCost: 22000,
          totalCost: 22000,
        },
      ],
      labor: [
        {
          id: 'slb-1',
          workerName: 'Agus Santoso (Teknisi)',
          hours: 2.5,
          rate: 150000,
          amount: 150000,
        },
      ],
    },
  ];

  const initialJournals = [
    ...INITIAL_JOURNALS,
    // Journal for Material Sale (sal-1)
    {
      id: 'jrn-sal-01',
      journalNo: 'JRN-202610-0002',
      journalDate: '2026-10-08',
      periodId: 'period-2026-10',
      sourceType: 'SALES_INVOICE',
      sourceId: 'sal-1',
      event: 'POST',
      description: 'Penjualan Material Tunai: INV-202610-001',
      totalDebit: 2490000,
      totalCredit: 2490000,
      status: 'POSTED' as const,
      postedBy: 'Kasir Utama',
      createdAt: '2026-10-08 10:15:00',
      lines: [
        // Event 5: Kas vs Pendapatan Material
        { id: 'jl-s1-1', lineNo: 1, accountId: 'coa-1100', debit: 1440000, credit: 0, memo: 'Penerimaan Kasir' },
        { id: 'jl-s1-2', lineNo: 2, accountId: 'coa-4100', businessUnitId: 'MATERIAL' as const, debit: 0, credit: 1440000, memo: 'Penjualan Material Pipa' },
        // Event 4b: HPP Material vs Persediaan
        { id: 'jl-s1-3', lineNo: 3, accountId: 'coa-5100', businessUnitId: 'MATERIAL' as const, debit: 1050000, credit: 0, memo: 'HPP 30 Batang Pipa' },
        { id: 'jl-s1-4', lineNo: 4, accountId: 'coa-1400', debit: 0, credit: 1050000, memo: 'Pengurangan Persediaan Material' },
      ],
    },
    // Journal for Service Order (so-1)
    {
      id: 'jrn-sal-02',
      journalNo: 'JRN-202610-0003',
      journalDate: '2026-10-12',
      periodId: 'period-2026-10',
      sourceType: 'SERVICE_ORDER',
      sourceId: 'so-1',
      event: 'POST',
      description: 'Penyelesaian Jasa Fogging: INV-202610-002',
      totalDebit: 710900,
      totalCredit: 710900,
      status: 'POSTED' as const,
      postedBy: 'Finance Lead',
      createdAt: '2026-10-12 11:35:00',
      lines: [
        // Event 6: Kas vs Pendapatan Jasa
        { id: 'jl-s2-1', lineNo: 1, accountId: 'coa-1100', debit: 450000, credit: 0, memo: 'Pembayaran Jasa Fogging' },
        { id: 'jl-s2-2', lineNo: 2, accountId: 'coa-4200', businessUnitId: 'SERVICE' as const, debit: 0, credit: 450000, memo: 'Pendapatan Jasa Fogging' },
        // Event 6a: HPP Bahan
        { id: 'jl-s2-3', lineNo: 3, accountId: 'coa-5210', businessUnitId: 'SERVICE' as const, debit: 60900, credit: 0, memo: 'BOM Chemical + APD' },
        { id: 'jl-s2-4', lineNo: 4, accountId: 'coa-1410', debit: 0, credit: 60900, memo: 'Persediaan Bahan Jasa' },
        // Event 6b: HPP Upah
        { id: 'jl-s2-5', lineNo: 5, accountId: 'coa-5220', businessUnitId: 'SERVICE' as const, debit: 150000, credit: 0, memo: 'Upah Teknisi Fogging' },
        { id: 'jl-s2-6', lineNo: 6, accountId: 'coa-2200', debit: 0, credit: 150000, memo: 'Hutang Upah Teknisi' },
        // Event 6c: HPP Overhead
        { id: 'jl-s2-7', lineNo: 7, accountId: 'coa-5230', businessUnitId: 'SERVICE' as const, debit: 50000, credit: 0, memo: 'Alokasi Overhead Fogging' },
        { id: 'jl-s2-8', lineNo: 8, accountId: 'coa-5290', businessUnitId: 'SERVICE' as const, debit: 0, credit: 50000, memo: 'Alokasi Overhead Kontra' },
      ],
    },
    // Common Office Utility Expense (Event 9)
    {
      id: 'jrn-exp-01',
      journalNo: 'JRN-202610-0004',
      journalDate: '2026-10-15',
      periodId: 'period-2026-10',
      sourceType: 'CASH_TRX',
      sourceId: 'ctx-1',
      event: 'POST',
      description: 'Pembayaran Listrik & Internet Kantor',
      totalDebit: 320000,
      totalCredit: 320000,
      status: 'POSTED' as const,
      postedBy: 'Finance Staff',
      createdAt: '2026-10-15 14:00:00',
      lines: [
        { id: 'jl-e1', lineNo: 1, accountId: 'coa-6200', businessUnitId: 'COMMON' as const, debit: 320000, credit: 0, memo: 'Listrik & Wifi' },
        { id: 'jl-e2', lineNo: 2, accountId: 'coa-1100', debit: 0, credit: 320000, memo: 'Kas Keluar' },
      ],
    },
  ];

  return {
    currentRole: 'finance',
    businessUnits: INITIAL_BUSINESS_UNITS,
    coa: INITIAL_COA,
    items: INITIAL_ITEMS,
    boms: INITIAL_BOMS,
    partners: INITIAL_PARTNERS,
    cashAccounts: INITIAL_CASH_ACCOUNTS,
    periods: INITIAL_PERIODS,
    activePeriodId: 'period-2026-11',
    stockBalances: INITIAL_STOCK_BALANCES,
    stockMovements: INITIAL_STOCK_MOVEMENTS,
    journals: initialJournals,
    purchaseInvoices: seedPurchaseInvoices,
    salesInvoices: seedSalesInvoices,
    serviceOrders: seedServiceOrders,
    cashTransactions: [
      {
        id: 'ctx-1',
        number: 'CSH-OUT-001',
        trxDate: '2026-10-15',
        type: 'OUT',
        cashAccountId: 'cash-1',
        counterAccountId: 'coa-6200',
        businessUnitId: 'COMMON',
        amount: 320000,
        description: 'Pembayaran Listrik & Internet Kantor',
        status: 'POSTED',
        journalId: 'jrn-exp-01',
      },
    ],
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

let globalState = getInitialState();
const listeners = new Set<() => void>();

export function resolveOrCreatePeriod(dateString: string): FiscalPeriod {
  let period = globalState.periods.find(
    (p) => dateString >= p.startDate && dateString <= p.endDate
  );
  if (period) return period;

  const parts = dateString.split('-');
  const year = parseInt(parts[0], 10) || new Date().getFullYear();
  const month = parseInt(parts[1], 10) || new Date().getMonth() + 1;

  period = globalState.periods.find((p) => p.year === year && p.month === month);
  if (period) return period;

  const lastDay = new Date(year, month, 0).getDate();
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const newPeriod: FiscalPeriod = {
    id: `period-${year}-${String(month).padStart(2, '0')}`,
    year,
    month,
    startDate,
    endDate,
    status: 'OPEN',
  };

  globalState.periods = [newPeriod, ...globalState.periods];
  return newPeriod;
}

function notify() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(globalState));
  } catch (e) {
    console.error('Failed to sync to local storage', e);
  }
  listeners.forEach((l) => l());
}

export function useErpStore() {
  const [state, setState] = useState<ErpState>(globalState);

  useEffect(() => {
    const listener = () => setState({ ...globalState });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const coaMap = new Map<string, ChartOfAccount>(globalState.coa.map((c) => [c.id, c]));
  const itemsMap = new Map<string, Item>(globalState.items.map((i) => [i.id, i]));
  const stockMap = new Map<string, StockBalance>(globalState.stockBalances.map((s) => [s.itemId, s]));

  const setRole = (role: Role) => {
    globalState.currentRole = role;
    notify();
  };

  const setActivePeriod = (periodId: string) => {
    const p = globalState.periods.find((x) => x.id === periodId);
    if (p) {
      globalState.activePeriodId = periodId;
      notify();
    }
  };

  const createFiscalPeriod = (year: number, month: number, status: 'OPEN' | 'CLOSED' = 'OPEN') => {
    const lastDay = new Date(year, month, 0).getDate();
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const id = `period-${year}-${String(month).padStart(2, '0')}`;

    const existing = globalState.periods.find((p) => p.id === id);
    if (existing) {
      existing.status = status;
      notify();
      return existing;
    }

    const newP: FiscalPeriod = {
      id,
      year,
      month,
      startDate,
      endDate,
      status,
    };
    globalState.periods = [newP, ...globalState.periods];
    globalState.activePeriodId = id;
    notify();
    return newP;
  };

  /**
   * Post a new Sales Invoice (from POS or Direct Sales)
   */
  const createSalesInvoice = (params: {
    customerId: string;
    invoiceDate: string;
    dueDate: string;
    businessUnitId: BusinessUnitCode;
    salesType: 'DIRECT_SALE' | 'SERVICE';
    paymentMethod: 'CASH' | 'CREDIT';
    lines: Array<{ itemId: string; qty: number; unitPrice: number; discount: number }>;
    notes?: string;
  }) => {
    const targetPeriod = resolveOrCreatePeriod(params.invoiceDate);
    if (targetPeriod.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${targetPeriod.year}-${String(targetPeriod.month).padStart(2, '0')} telah DITUTUP (LOCKED). Transaksi ditolak.`
      );
    }
    globalState.activePeriodId = targetPeriod.id;

    const invId = 'sal-' + Math.random().toString(36).substring(2, 9);
    const invoiceNumber = `INV-${params.invoiceDate.replace(/-/g, '').substring(0, 6)}-${String(
      globalState.salesInvoices.length + 1
    ).padStart(4, '0')}`;

    let subtotal = 0;
    const invoiceLines = [];
    const stockDeductions: Array<{ balance: StockBalance; movement: StockMovement }> = [];
    let totalCogsOverall = 0;

    // Process items & COGS
    for (const line of params.lines) {
      const item = itemsMap.get(line.itemId);
      if (!item) throw new Error(`Item ${line.itemId} tidak ditemukan`);

      const lineTotal = line.qty * line.unitPrice - line.discount;
      subtotal += lineTotal;

      let unitCogs = 0;
      let totalCogs = 0;

      if (item.type === 'MATERIAL') {
        const currentBal = stockMap.get(item.id);
        const deduction = InventoryService.issueStock(
          currentBal,
          item.id,
          'WH-MAIN',
          line.qty,
          'SALES_INVOICE',
          invId,
          'SALE_OUT',
          false
        );
        unitCogs = deduction.unitCogs;
        totalCogs = deduction.totalCogs;
        totalCogsOverall += totalCogs;
        stockDeductions.push({ balance: deduction.updatedBalance, movement: deduction.movement });
      }

      invoiceLines.push({
        id: 'sline-' + Math.random().toString(36).substring(2, 9),
        itemId: line.itemId,
        qty: line.qty,
        unitPrice: line.unitPrice,
        discount: line.discount,
        lineTotal,
        unitCogs,
        totalCogs,
      });
    }

    const grandTotal = subtotal;
    const isCash = params.paymentMethod === 'CASH';
    const paidAmount = isCash ? grandTotal : 0;
    const balance = grandTotal - paidAmount;
    const paymentStatus = isCash ? ('PAID' as const) : ('UNPAID' as const);

    // Prepare Double-Entry Journal Lines
    const journalLines: Array<{
      accountId: string;
      businessUnitId?: BusinessUnitCode | null;
      debit: number;
      credit: number;
      memo?: string;
    }> = [];

    // Revenue Recognition
    const debitAccount = isCash ? 'coa-1100' : 'coa-1300'; // Kas vs Piutang
    const revenueAccount = params.businessUnitId === 'MATERIAL' ? 'coa-4100' : 'coa-4200';

    journalLines.push({
      accountId: debitAccount,
      debit: grandTotal,
      credit: 0,
      memo: isCash ? 'Penerimaan Kasir' : 'Piutang Usaha Pelanggan',
    });
    journalLines.push({
      accountId: revenueAccount,
      businessUnitId: params.businessUnitId,
      debit: 0,
      credit: grandTotal,
      memo: `Pendapatan Faktur ${invoiceNumber}`,
    });

    // Material COGS Journaling (Event 4b)
    if (params.businessUnitId === 'MATERIAL' && totalCogsOverall > 0) {
      journalLines.push({
        accountId: 'coa-5100', // HPP Material
        businessUnitId: 'MATERIAL',
        debit: totalCogsOverall,
        credit: 0,
        memo: `HPP Material Faktur ${invoiceNumber}`,
      });
      journalLines.push({
        accountId: 'coa-1400', // Persediaan Material
        debit: 0,
        credit: totalCogsOverall,
        memo: `Pengeluaran Stok Faktur ${invoiceNumber}`,
      });
    }

    // Create Balanced Journal
    const journal = JournalService.createJournal(
      {
        journalDate: params.invoiceDate,
        periodId: targetPeriod.id,
        sourceType: 'SALES_INVOICE',
        sourceId: invId,
        event: 'POST',
        description: `Penjualan ${params.businessUnitId} (${params.paymentMethod}): ${invoiceNumber}`,
        postedBy: globalState.currentRole === 'cashier' ? 'Kasir Operasional' : 'Finance Staff',
        lines: journalLines,
      },
      coaMap,
      globalState.periods,
      globalState.journals
    );

    // Apply stock balances
    const newStockBalances = [...globalState.stockBalances];
    const newStockMovements = [...globalState.stockMovements];
    for (const d of stockDeductions) {
      const idx = newStockBalances.findIndex((s) => s.itemId === d.balance.itemId);
      if (idx >= 0) newStockBalances[idx] = d.balance;
      else newStockBalances.push(d.balance);
      newStockMovements.unshift({ ...d.movement, journalId: journal.id });
    }

    // Cash Account update if cash
    const newCashAccounts = [...globalState.cashAccounts];
    if (isCash) {
      const cIdx = newCashAccounts.findIndex((c) => c.id === 'cash-1');
      if (cIdx >= 0) {
        newCashAccounts[cIdx] = {
          ...newCashAccounts[cIdx],
          balance: newCashAccounts[cIdx].balance + grandTotal,
        };
      }
    }

    const newInvoice: SalesInvoice = {
      id: invId,
      number: invoiceNumber,
      customerId: params.customerId,
      invoiceDate: params.invoiceDate,
      dueDate: params.dueDate,
      businessUnitId: params.businessUnitId,
      salesType: params.salesType,
      paymentMethod: params.paymentMethod,
      subtotal,
      discountTotal: 0,
      taxTotal: 0,
      grandTotal,
      paidAmount,
      balance,
      paymentStatus,
      status: 'POSTED',
      journalId: journal.id,
      notes: params.notes,
      lines: invoiceLines,
    };

    // Audit log
    const audit: AuditLog = {
      id: 'aud-' + Math.random().toString(36).substring(2, 9),
      userId: globalState.currentRole,
      userName: globalState.currentRole.toUpperCase(),
      event: 'SALES_INVOICE_POSTED',
      auditableType: 'SALES_INVOICE',
      auditableId: invId,
      details: `Faktur ${invoiceNumber} senilai Rp ${grandTotal.toLocaleString()} berhasil diposting.`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    globalState.salesInvoices = [newInvoice, ...globalState.salesInvoices];
    globalState.journals = [journal, ...globalState.journals];
    globalState.stockBalances = newStockBalances;
    globalState.stockMovements = newStockMovements;
    globalState.cashAccounts = newCashAccounts;
    globalState.auditLogs = [audit, ...globalState.auditLogs];

    notify();
    return newInvoice;
  };

  /**
   * Create & Post Purchase Invoice (Moving Average recalculated on receipt)
   */
  const createPurchaseInvoice = (params: {
    vendorId: string;
    invoiceDate: string;
    dueDate: string;
    paymentMethod: 'CASH' | 'CREDIT';
    lines: Array<{ itemId: string; qty: number; unitPrice: number; discount: number }>;
    notes?: string;
  }) => {
    const targetPeriod = resolveOrCreatePeriod(params.invoiceDate);
    if (targetPeriod.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${targetPeriod.year}-${String(targetPeriod.month).padStart(2, '0')} telah DITUTUP (LOCKED). Transaksi ditolak.`
      );
    }
    globalState.activePeriodId = targetPeriod.id;

    const invId = 'pur-' + Math.random().toString(36).substring(2, 9);
    const invoiceNumber = `PUR-${params.invoiceDate.replace(/-/g, '').substring(0, 6)}-${String(
      globalState.purchaseInvoices.length + 1
    ).padStart(4, '0')}`;

    let subtotal = 0;
    const invoiceLines = [];
    const stockReceipts: Array<{ balance: StockBalance; movement: StockMovement }> = [];

    // Group inventory amounts for journal: 1-1400 (Material) vs 1-1410 (Bahan Jasa)
    let totalMatInventory = 0;
    let totalSrvInventory = 0;

    for (const line of params.lines) {
      const item = itemsMap.get(line.itemId);
      if (!item) throw new Error(`Item ${line.itemId} tidak ditemukan`);

      const netUnitCost = line.unitPrice - line.discount / line.qty;
      const lineTotal = line.qty * netUnitCost;
      subtotal += lineTotal;

      if (item.businessUnitId === 'MATERIAL') totalMatInventory += lineTotal;
      else totalSrvInventory += lineTotal;

      const currentBal = stockMap.get(item.id);
      const receipt = InventoryService.receiveStock(
        currentBal,
        item.id,
        'WH-MAIN',
        line.qty,
        netUnitCost,
        'PURCHASE_INVOICE',
        invId,
        'PURCHASE_IN'
      );

      stockReceipts.push({ balance: receipt.updatedBalance, movement: receipt.movement });

      invoiceLines.push({
        id: 'pline-' + Math.random().toString(36).substring(2, 9),
        itemId: line.itemId,
        qty: line.qty,
        unitPrice: line.unitPrice,
        discount: line.discount,
        lineTotal,
        netUnitCost,
      });
    }

    const grandTotal = subtotal;
    const isCash = params.paymentMethod === 'CASH';
    const creditAccount = isCash ? 'coa-1100' : 'coa-2100'; // Kas vs Hutang Usaha

    const journalLines: Array<{
      accountId: string;
      businessUnitId?: BusinessUnitCode | null;
      debit: number;
      credit: number;
      memo?: string;
    }> = [];

    if (totalMatInventory > 0) {
      journalLines.push({
        accountId: 'coa-1400',
        debit: totalMatInventory,
        credit: 0,
        memo: `Persediaan Material Faktur Beli ${invoiceNumber}`,
      });
    }
    if (totalSrvInventory > 0) {
      journalLines.push({
        accountId: 'coa-1410',
        debit: totalSrvInventory,
        credit: 0,
        memo: `Persediaan Bahan Jasa Faktur Beli ${invoiceNumber}`,
      });
    }

    journalLines.push({
      accountId: creditAccount,
      debit: 0,
      credit: grandTotal,
      memo: isCash ? 'Pengeluaran Kas Pembelian' : `Hutang Vendor Faktur ${invoiceNumber}`,
    });

    const journal = JournalService.createJournal(
      {
        journalDate: params.invoiceDate,
        periodId: targetPeriod.id,
        sourceType: 'PURCHASE_INVOICE',
        sourceId: invId,
        event: 'POST',
        description: `Pembelian (${params.paymentMethod}): ${invoiceNumber}`,
        postedBy: 'Finance Staff',
        lines: journalLines,
      },
      coaMap,
      globalState.periods,
      globalState.journals
    );

    // Apply stock balances
    const newStockBalances = [...globalState.stockBalances];
    const newStockMovements = [...globalState.stockMovements];
    for (const r of stockReceipts) {
      const idx = newStockBalances.findIndex((s) => s.itemId === r.balance.itemId);
      if (idx >= 0) newStockBalances[idx] = r.balance;
      else newStockBalances.push(r.balance);
      newStockMovements.unshift({ ...r.movement, journalId: journal.id });
    }

    // Update cash balance if cash purchase
    const newCashAccounts = [...globalState.cashAccounts];
    if (isCash) {
      const cIdx = newCashAccounts.findIndex((c) => c.id === 'cash-1');
      if (cIdx >= 0) {
        newCashAccounts[cIdx] = {
          ...newCashAccounts[cIdx],
          balance: newCashAccounts[cIdx].balance - grandTotal,
        };
      }
    }

    const newInvoice: PurchaseInvoice = {
      id: invId,
      number: invoiceNumber,
      vendorId: params.vendorId,
      invoiceDate: params.invoiceDate,
      dueDate: params.dueDate,
      warehouseId: 'WH-MAIN',
      subtotal,
      discountTotal: 0,
      taxTotal: 0,
      grandTotal,
      paidAmount: isCash ? grandTotal : 0,
      balance: isCash ? 0 : grandTotal,
      paymentStatus: isCash ? 'PAID' : 'UNPAID',
      status: 'POSTED',
      journalId: journal.id,
      notes: params.notes,
      lines: invoiceLines,
    };

    const audit: AuditLog = {
      id: 'aud-' + Math.random().toString(36).substring(2, 9),
      userId: globalState.currentRole,
      userName: globalState.currentRole.toUpperCase(),
      event: 'PURCHASE_INVOICE_POSTED',
      auditableType: 'PURCHASE_INVOICE',
      auditableId: invId,
      details: `Faktur Beli ${invoiceNumber} senilai Rp ${grandTotal.toLocaleString()} berhasil diposting. Moving Average diperbarui.`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    globalState.purchaseInvoices = [newInvoice, ...globalState.purchaseInvoices];
    globalState.journals = [journal, ...globalState.journals];
    globalState.stockBalances = newStockBalances;
    globalState.stockMovements = newStockMovements;
    globalState.cashAccounts = newCashAccounts;
    globalState.auditLogs = [audit, ...globalState.auditLogs];

    notify();
    return newInvoice;
  };

  /**
   * Execute Service Order Completion with BOM recipe deductions and 3-part HPP journals
   */
  const completeServiceOrder = (orderId: string) => {
    const order = globalState.serviceOrders.find((o) => o.id === orderId);
    if (!order) throw new Error(`Service Order ${orderId} tidak ditemukan`);
    if (order.status === 'COMPLETED') throw new Error(`Service Order ini sudah berstatus COMPLETED`);

    const bom = globalState.boms.find((b) => b.id === order.bomId);
    if (!bom) throw new Error(`BOM tidak ditemukan untuk layanan ini`);

    const serviceItem = itemsMap.get(order.serviceItemId);
    const servicePrice = serviceItem ? serviceItem.sellPrice : 0;

    // Calculate BOM and Costing
    const costing = BomCostingService.calculateServiceCost(
      bom,
      1,
      stockMap,
      itemsMap,
      servicePrice
    );

    // Issue materials from stock
    const newStockBalances = [...globalState.stockBalances];
    const newStockMovements = [...globalState.stockMovements];

    for (const mu of costing.materialUsage) {
      const cur = stockMap.get(mu.itemId);
      const res = InventoryService.issueStock(
        cur,
        mu.itemId,
        'WH-MAIN',
        mu.actualQty,
        'SERVICE_ORDER',
        order.id,
        'SERVICE_USAGE',
        false
      );
      const bIdx = newStockBalances.findIndex((s) => s.itemId === mu.itemId);
      if (bIdx >= 0) newStockBalances[bIdx] = res.updatedBalance;
      newStockMovements.unshift(res.movement);
    }

    const now = new Date().toISOString().substring(0, 10);
    const completedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const targetPeriod = resolveOrCreatePeriod(now);
    if (targetPeriod.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${targetPeriod.year}-${String(targetPeriod.month).padStart(2, '0')} telah DITUTUP (LOCKED).`
      );
    }
    globalState.activePeriodId = targetPeriod.id;

    // Prepare 3-part HPP Journal (Table 4.3 Events 6a, 6b, 6c)
    const journalLines: Array<{
      accountId: string;
      businessUnitId?: BusinessUnitCode | null;
      debit: number;
      credit: number;
      memo?: string;
    }> = [
      // 6a: HPP Bahan vs Persediaan Bahan
      {
        accountId: 'coa-5210',
        businessUnitId: 'SERVICE',
        debit: costing.materialCost,
        credit: 0,
        memo: `HPP Bahan BOM Jasa #${order.id}`,
      },
      {
        accountId: 'coa-1410',
        debit: 0,
        credit: costing.materialCost,
        memo: `Pengurangan Bahan Jasa #${order.id}`,
      },
      // 6b: HPP Upah vs Hutang Upah
      {
        accountId: 'coa-5220',
        businessUnitId: 'SERVICE',
        debit: costing.laborCost,
        credit: 0,
        memo: `HPP Upah Teknisi Jasa #${order.id}`,
      },
      {
        accountId: 'coa-2200',
        debit: 0,
        credit: costing.laborCost,
        memo: `Alokasi Hutang Upah #${order.id}`,
      },
      // 6c: HPP Overhead vs Alokasi Overhead Kontra
      {
        accountId: 'coa-5230',
        businessUnitId: 'SERVICE',
        debit: costing.overheadCost,
        credit: 0,
        memo: `HPP Overhead Jasa #${order.id}`,
      },
      {
        accountId: 'coa-5290',
        businessUnitId: 'SERVICE',
        debit: 0,
        credit: costing.overheadCost,
        memo: `Alokasi Overhead Kontra #${order.id}`,
      },
    ];

    const journal = JournalService.createJournal(
      {
        journalDate: now,
        periodId: targetPeriod.id,
        sourceType: 'SERVICE_ORDER',
        sourceId: order.id,
        event: 'POST',
        description: `Pengakuan HPP Jasa Selesai #${order.id} (${serviceItem?.name || ''})`,
        postedBy: 'Finance Lead',
        lines: journalLines,
      },
      coaMap,
      globalState.periods,
      globalState.journals
    );

    // Update order
    const updatedOrder: ServiceOrder = {
      ...order,
      status: 'COMPLETED',
      completedAt,
      materialCost: costing.materialCost,
      laborCost: costing.laborCost,
      overheadCost: costing.overheadCost,
      totalCogs: costing.totalCogs,
      materialUsage: costing.materialUsage,
      labor: costing.laborItems,
    };

    const soIdx = globalState.serviceOrders.findIndex((o) => o.id === orderId);
    if (soIdx >= 0) globalState.serviceOrders[soIdx] = updatedOrder;

    globalState.journals = [journal, ...globalState.journals];
    globalState.stockBalances = newStockBalances;
    globalState.stockMovements = newStockMovements;

    // Audit log
    globalState.auditLogs = [
      {
        id: 'aud-' + Math.random().toString(36).substring(2, 9),
        userId: globalState.currentRole,
        userName: globalState.currentRole.toUpperCase(),
        event: 'SERVICE_ORDER_COMPLETED',
        auditableType: 'SERVICE_ORDER',
        auditableId: orderId,
        details: `Service Order #${orderId} diselesaikan. HPP Bahan: Rp ${costing.materialCost.toLocaleString()}, Upah: Rp ${costing.laborCost.toLocaleString()}, Overhead: Rp ${costing.overheadCost.toLocaleString()}.`,
        createdAt: completedAt,
      },
      ...globalState.auditLogs,
    ];

    notify();
  };

  /**
   * Void a posted Sales Invoice with automatic reversal journal and inventory restoration
   */
  const voidSalesInvoice = (invoiceId: string, reason: string) => {
    const inv = globalState.salesInvoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Faktur tidak ditemukan');
    if (inv.status === 'VOID') throw new Error('Faktur sudah berstatus VOID');

    // Find original journal
    const origJournal = globalState.journals.find((j) => j.id === inv.journalId);
    let reversalJournal: Journal | null = null;
    if (origJournal) {
      reversalJournal = JournalService.createReversalJournal(
        origJournal,
        reason,
        globalState.currentRole.toUpperCase()
      );
    }

    // Revert inventory for material lines
    const newBalances = [...globalState.stockBalances];
    const newMovements = [...globalState.stockMovements];
    for (const line of inv.lines) {
      const it = itemsMap.get(line.itemId);
      if (it && it.type === 'MATERIAL') {
        const curBal = stockMap.get(line.itemId);
        const receipt = InventoryService.receiveStock(
          curBal,
          line.itemId,
          'WH-MAIN',
          line.qty,
          line.unitCogs || (curBal ? curBal.avgCost : 0),
          'SALES_VOID',
          inv.id,
          'SALE_RETURN'
        );
        const bIdx = newBalances.findIndex((s) => s.itemId === line.itemId);
        if (bIdx >= 0) newBalances[bIdx] = receipt.updatedBalance;
        newMovements.unshift(receipt.movement);
      }
    }

    // Revert cash balance if it was paid cash
    const newCash = [...globalState.cashAccounts];
    if (inv.paymentMethod === 'CASH' && inv.paidAmount > 0) {
      const cIdx = newCash.findIndex((c) => c.id === 'cash-1');
      if (cIdx >= 0) {
        newCash[cIdx] = {
          ...newCash[cIdx],
          balance: newCash[cIdx].balance - inv.paidAmount,
        };
      }
    }

    // Update invoice status
    const invIdx = globalState.salesInvoices.findIndex((i) => i.id === invoiceId);
    globalState.salesInvoices[invIdx] = {
      ...inv,
      status: 'VOID',
      notes: (inv.notes ? inv.notes + ' | ' : '') + `VOID: ${reason}`,
    };

    if (reversalJournal) {
      globalState.journals = [reversalJournal, ...globalState.journals];
    }
    globalState.stockBalances = newBalances;
    globalState.stockMovements = newMovements;
    globalState.cashAccounts = newCash;

    globalState.auditLogs = [
      {
        id: 'aud-' + Math.random().toString(36).substring(2, 9),
        userId: globalState.currentRole,
        userName: globalState.currentRole.toUpperCase(),
        event: 'SALES_INVOICE_VOIDED',
        auditableType: 'SALES_INVOICE',
        auditableId: invoiceId,
        details: `Faktur ${inv.number} di-VOID: ${reason}. Jurnal pembalik otomatis dibuat.`,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      },
      ...globalState.auditLogs,
    ];

    notify();
  };

  /**
   * Record a Cash & Bank Transaction (Kas Masuk / Keluar / Transfer)
   */
  const createCashTransaction = (params: {
    trxDate: string;
    type: 'IN' | 'OUT' | 'TRANSFER';
    cashAccountId: string;
    counterAccountId: string;
    businessUnitId?: BusinessUnitCode;
    amount: number;
    description: string;
  }) => {
    const targetPeriod = resolveOrCreatePeriod(params.trxDate);
    if (targetPeriod.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${targetPeriod.year}-${String(targetPeriod.month).padStart(2, '0')} telah DITUTUP (LOCKED). Transaksi ditolak.`
      );
    }
    globalState.activePeriodId = targetPeriod.id;

    const ctxId = 'ctx-' + Math.random().toString(36).substring(2, 9);
    const trxNumber = `CSH-${params.type}-${String(globalState.cashTransactions.length + 1).padStart(4, '0')}`;

    const cashAcc = globalState.cashAccounts.find((c) => c.id === params.cashAccountId);
    if (!cashAcc) throw new Error('Akun Kas/Bank tidak valid');

    const journalLines = [];
    if (params.type === 'OUT') {
      // Event 9: Debit Beban (BU), Credit Kas
      journalLines.push({
        accountId: params.counterAccountId,
        businessUnitId: params.businessUnitId || 'COMMON',
        debit: params.amount,
        credit: 0,
        memo: params.description,
      });
      journalLines.push({
        accountId: cashAcc.coaId,
        debit: 0,
        credit: params.amount,
        memo: `Pengeluaran dari ${cashAcc.name}`,
      });
    } else if (params.type === 'IN') {
      // Kas Masuk: Debit Kas, Credit Counter Account
      journalLines.push({
        accountId: cashAcc.coaId,
        debit: params.amount,
        credit: 0,
        memo: `Penerimaan ke ${cashAcc.name}`,
      });
      journalLines.push({
        accountId: params.counterAccountId,
        businessUnitId: params.businessUnitId || 'COMMON',
        debit: 0,
        credit: params.amount,
        memo: params.description,
      });
    }

    const journal = JournalService.createJournal(
      {
        journalDate: params.trxDate,
        periodId: targetPeriod.id,
        sourceType: 'CASH_TRX',
        sourceId: ctxId,
        event: 'POST',
        description: `${trxNumber}: ${params.description}`,
        postedBy: 'Finance Staff',
        lines: journalLines,
      },
      coaMap,
      globalState.periods,
      globalState.journals
    );

    // Update cash balance
    const newCash = [...globalState.cashAccounts];
    const cIdx = newCash.findIndex((c) => c.id === params.cashAccountId);
    if (cIdx >= 0) {
      newCash[cIdx] = {
        ...newCash[cIdx],
        balance:
          params.type === 'OUT'
            ? newCash[cIdx].balance - params.amount
            : newCash[cIdx].balance + params.amount,
      };
    }

    const newTrx: CashTransaction = {
      id: ctxId,
      number: trxNumber,
      trxDate: params.trxDate,
      type: params.type,
      cashAccountId: params.cashAccountId,
      counterAccountId: params.counterAccountId,
      businessUnitId: params.businessUnitId,
      amount: params.amount,
      description: params.description,
      status: 'POSTED',
      journalId: journal.id,
    };

    globalState.cashTransactions = [newTrx, ...globalState.cashTransactions];
    globalState.journals = [journal, ...globalState.journals];
    globalState.cashAccounts = newCash;

    notify();
    return newTrx;
  };

  /**
   * Create Manual General Journal (Finance Voucher)
   */
  const createManualJournal = (payload: {
    journalDate: string;
    description: string;
    lines: Array<{
      accountId: string;
      businessUnitId?: BusinessUnitCode | null;
      debit: number;
      credit: number;
      memo?: string;
    }>;
  }) => {
    const targetPeriod = resolveOrCreatePeriod(payload.journalDate);
    if (targetPeriod.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${targetPeriod.year}-${String(targetPeriod.month).padStart(2, '0')} telah DITUTUP (LOCKED). Transaksi ditolak.`
      );
    }
    globalState.activePeriodId = targetPeriod.id;

    const journal = JournalService.createJournal(
      {
        journalDate: payload.journalDate,
        periodId: targetPeriod.id,
        sourceType: 'MANUAL',
        sourceId: 'MJ-' + Math.random().toString(36).substring(2, 7),
        event: 'POST',
        description: payload.description,
        postedBy: 'Finance Officer',
        lines: payload.lines,
      },
      coaMap,
      globalState.periods,
      globalState.journals
    );

    globalState.journals = [journal, ...globalState.journals];
    globalState.auditLogs = [
      {
        id: 'aud-' + Math.random().toString(36).substring(2, 9),
        userId: globalState.currentRole,
        userName: globalState.currentRole.toUpperCase(),
        event: 'MANUAL_JOURNAL_POSTED',
        auditableType: 'JOURNAL',
        auditableId: journal.id,
        details: `Jurnal manual ${journal.journalNo} senilai Rp ${journal.totalDebit.toLocaleString()} diposting.`,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      },
      ...globalState.auditLogs,
    ];

    notify();
    return journal;
  };

  /**
   * Toggle Fiscal Period Lock
   */
  const togglePeriodLock = (periodId: string) => {
    const pIdx = globalState.periods.findIndex((p) => p.id === periodId);
    if (pIdx < 0) return;
    const current = globalState.periods[pIdx];
    const newStatus = current.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    globalState.periods[pIdx] = { ...current, status: newStatus };

    globalState.auditLogs = [
      {
        id: 'aud-' + Math.random().toString(36).substring(2, 9),
        userId: globalState.currentRole,
        userName: globalState.currentRole.toUpperCase(),
        event: 'PERIOD_STATUS_CHANGED',
        auditableType: 'FISCAL_PERIOD',
        auditableId: periodId,
        details: `Periode fiskal ${current.year}-${String(current.month).padStart(2, '0')} diubah menjadi ${newStatus}.`,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      },
      ...globalState.auditLogs,
    ];

    notify();
  };

  /**
   * Reset database to seed
   */
  const resetToSeed = () => {
    localStorage.removeItem(STORAGE_KEY);
    globalState = getInitialState();
    notify();
  };

  return {
    state,
    setRole,
    setActivePeriod,
    createFiscalPeriod,
    createSalesInvoice,
    createPurchaseInvoice,
    completeServiceOrder,
    voidSalesInvoice,
    createCashTransaction,
    createManualJournal,
    togglePeriodLock,
    resetToSeed,
  };
}
