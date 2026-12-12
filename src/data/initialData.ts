import {
  BusinessUnit,
  ChartOfAccount,
  Item,
  Bom,
  Partner,
  StockBalance,
  StockMovement,
  FiscalPeriod,
  CashAccount,
  Journal,
  SalesInvoice,
  PurchaseInvoice,
  ServiceOrder,
  AuditLog,
} from '../types/erp';

export const INITIAL_BUSINESS_UNITS: BusinessUnit[] = [
  { id: 'bu-1', code: 'MATERIAL', name: 'Lini Penjualan Material', isActive: true },
  { id: 'bu-2', code: 'SERVICE', name: 'Lini Jasa Sanitasi & Pest Control', isActive: true },
  { id: 'bu-3', code: 'COMMON', name: 'Beban Umum & Kantor (Common)', isActive: true },
];

export const INITIAL_COA: ChartOfAccount[] = [
  // ASET (1-xxxx)
  { id: 'coa-1100', code: '1-1100', name: 'Kas Kasir / Operasional', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-1200', code: '1-1200', name: 'Bank BCA Utama', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-1300', code: '1-1300', name: 'Piutang Usaha', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-1400', code: '1-1400', name: 'Persediaan Material Dagang', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-1410', code: '1-1410', name: 'Persediaan Bahan Jasa (Pestisida & Alat)', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-1500', code: '1-1500', name: 'PPN Masukan', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-2000', code: '1-2000', name: 'Aset Tetap - Peralatan & Mesin', type: 'ASSET', normalBalance: 'D', isPostable: true, requiresBu: false, isActive: true },

  // LIABILITAS (2-xxxx)
  { id: 'coa-2100', code: '2-1100', name: 'Hutang Usaha (Vendor)', type: 'LIABILITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-2200', code: '2-1200', name: 'Hutang Upah Tukang / Teknisi', type: 'LIABILITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-2300', code: '2-1300', name: 'PPN Keluaran', type: 'LIABILITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-2400', code: '2-1400', name: 'Uang Muka Pelanggan', type: 'LIABILITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },

  // EKUITAS (3-xxxx)
  { id: 'coa-3100', code: '3-1000', name: 'Modal Pemilik', type: 'EQUITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },
  { id: 'coa-3200', code: '3-2000', name: 'Laba Ditahan', type: 'EQUITY', normalBalance: 'C', isPostable: true, requiresBu: false, isActive: true },

  // PENDAPATAN (4-xxxx) — Wajib BU
  { id: 'coa-4100', code: '4-1000', name: 'Pendapatan Penjualan Material', type: 'REVENUE', normalBalance: 'C', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-4200', code: '4-2000', name: 'Pendapatan Jasa Layanan Pest Control', type: 'REVENUE', normalBalance: 'C', isPostable: true, requiresBu: true, isActive: true },

  // HPP (5-xxxx) — Wajib BU
  { id: 'coa-5100', code: '5-1000', name: 'HPP Penjualan Material', type: 'COGS', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-5210', code: '5-2100', name: 'HPP Jasa – Pemakaian Bahan (BOM)', type: 'COGS', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-5220', code: '5-2200', name: 'HPP Jasa – Upah Tukang / Teknisi', type: 'COGS', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-5230', code: '5-2300', name: 'HPP Jasa – Alokasi Biaya Overhead', type: 'COGS', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-5290', code: '5-2900', name: 'Alokasi Overhead (Kontra Beban)', type: 'COGS', normalBalance: 'C', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-5900', code: '5-9000', name: 'Selisih Persediaan (Inventory Adj.)', type: 'COGS', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },

  // BEBAN OPERASIONAL (6-xxxx) — Wajib BU
  { id: 'coa-6100', code: '6-1000', name: 'Beban Gaji & Administrasi', type: 'EXPENSE', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-6200', code: '6-2000', name: 'Beban Sewa & Utilitas', type: 'EXPENSE', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-6300', code: '6-3000', name: 'Beban Transportasi & BBM Operasional', type: 'EXPENSE', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
  { id: 'coa-6900', code: '6-9000', name: 'Beban Umum & Operasional Lainnya', type: 'EXPENSE', normalBalance: 'D', isPostable: true, requiresBu: true, isActive: true },
];

export const INITIAL_ITEMS: Item[] = [
  // MATERIAL DAGANG
  {
    id: 'item-mat-1',
    sku: 'MAT-PVC-01',
    name: 'Pipa PVC AW 3/4" (4 meter)',
    type: 'MATERIAL',
    category: 'Material Bangunan',
    uom: 'batang',
    businessUnitId: 'MATERIAL',
    sellPrice: 48000,
    isStockable: true,
    inventoryAccountId: 'coa-1400',
    revenueAccountId: 'coa-4100',
    cogsAccountId: 'coa-5100',
    isActive: true,
  },
  {
    id: 'item-mat-2',
    sku: 'MAT-CAT-01',
    name: 'Cat Tembok Propan 5kg Super White',
    type: 'MATERIAL',
    category: 'Cat & Kimia',
    uom: 'pail',
    businessUnitId: 'MATERIAL',
    sellPrice: 165000,
    isStockable: true,
    inventoryAccountId: 'coa-1400',
    revenueAccountId: 'coa-4100',
    cogsAccountId: 'coa-5100',
    isActive: true,
  },
  {
    id: 'item-mat-3',
    sku: 'MAT-SMN-01',
    name: 'Semen Mortar Instan 40kg',
    type: 'MATERIAL',
    category: 'Material Bangunan',
    uom: 'sak',
    businessUnitId: 'MATERIAL',
    sellPrice: 72000,
    isStockable: true,
    inventoryAccountId: 'coa-1400',
    revenueAccountId: 'coa-4100',
    cogsAccountId: 'coa-5100',
    isActive: true,
  },

  // BAHAN JASA (Pestisida & Alat Habis Pakai)
  {
    id: 'item-bah-1',
    sku: 'BAH-FOG-01',
    name: 'Fogging Chemical Liquid (Insektisida)',
    type: 'MATERIAL',
    category: 'Bahan Pest Control',
    uom: 'liter',
    businessUnitId: 'SERVICE',
    sellPrice: 110000,
    isStockable: true,
    inventoryAccountId: 'coa-1410',
    revenueAccountId: 'coa-4200',
    cogsAccountId: 'coa-5210',
    isActive: true,
  },
  {
    id: 'item-bah-2',
    sku: 'BAH-TERM-01',
    name: 'Termisida Anti Rayap Konsentrat',
    type: 'MATERIAL',
    category: 'Bahan Pest Control',
    uom: 'liter',
    businessUnitId: 'SERVICE',
    sellPrice: 195000,
    isStockable: true,
    inventoryAccountId: 'coa-1410',
    revenueAccountId: 'coa-4200',
    cogsAccountId: 'coa-5210',
    isActive: true,
  },
  {
    id: 'item-bah-3',
    sku: 'BAH-APD-01',
    name: 'Paket APD & Masker Respirator Khusus',
    type: 'MATERIAL',
    category: 'Perlengkapan Kerja',
    uom: 'set',
    businessUnitId: 'SERVICE',
    sellPrice: 35000,
    isStockable: true,
    inventoryAccountId: 'coa-1410',
    revenueAccountId: 'coa-4200',
    cogsAccountId: 'coa-5210',
    isActive: true,
  },

  // JASA LAYANAN
  {
    id: 'item-srv-1',
    sku: 'SRV-FOG-01',
    name: 'Jasa Fogging Nyamuk & Hama Perumahan',
    type: 'SERVICE',
    category: 'Jasa Sanitasi',
    uom: 'layanan',
    businessUnitId: 'SERVICE',
    sellPrice: 450000,
    isStockable: false,
    inventoryAccountId: undefined,
    revenueAccountId: 'coa-4200',
    cogsAccountId: 'coa-5210',
    isActive: true,
  },
  {
    id: 'item-srv-2',
    sku: 'SRV-RAY-01',
    name: 'Jasa Injeksi & Penyemprotan Anti Rayap',
    type: 'SERVICE',
    category: 'Jasa Pest Control',
    uom: 'titik/m2',
    businessUnitId: 'SERVICE',
    sellPrice: 1250000,
    isStockable: false,
    inventoryAccountId: undefined,
    revenueAccountId: 'coa-4200',
    cogsAccountId: 'coa-5210',
    isActive: true,
  },
];

export const INITIAL_BOMS: Bom[] = [
  {
    id: 'bom-srv-1',
    serviceItemId: 'item-srv-1',
    version: 1,
    effectiveDate: '2026-10-01',
    isActive: true,
    notes: 'Resep standar Fogging rumah residensial (luas s/d 200m2)',
    lines: [
      { id: 'bline-1', materialItemId: 'item-bah-1', qty: 0.5, wastePct: 5, uom: 'liter' },
      { id: 'bline-2', materialItemId: 'item-bah-3', qty: 1, wastePct: 0, uom: 'set' },
    ],
    rates: {
      laborMode: 'FLAT',
      laborRate: 150000,
      overheadMode: 'FLAT',
      overheadValue: 50000,
    },
  },
  {
    id: 'bom-srv-2',
    serviceItemId: 'item-srv-2',
    version: 1,
    effectiveDate: '2026-10-01',
    isActive: true,
    notes: 'Resep standar Injeksi Anti Rayap Bangunan Rumah / Ruko',
    lines: [
      { id: 'bline-3', materialItemId: 'item-bah-2', qty: 2.0, wastePct: 10, uom: 'liter' },
      { id: 'bline-4', materialItemId: 'item-bah-3', qty: 2, wastePct: 0, uom: 'set' },
    ],
    rates: {
      laborMode: 'FLAT',
      laborRate: 350000,
      overheadMode: 'FLAT',
      overheadValue: 120000,
    },
  },
];

export const INITIAL_PARTNERS: Partner[] = [
  {
    id: 'part-c-1',
    code: 'CUST-001',
    name: 'PT Mitra Graha Sentosa',
    type: 'CUSTOMER',
    phone: '0812-8877-6655',
    email: 'purchasing@mitragraha.co.id',
    address: 'Jl. Sudirman Kav 24, Jakarta Pusat',
    paymentTermDays: 30,
    creditLimit: 25000000,
    isActive: true,
  },
  {
    id: 'part-c-2',
    code: 'CUST-002',
    name: 'Ibu Ratna Dewi (Residence Emerald)',
    type: 'CUSTOMER',
    phone: '0819-3322-1100',
    email: 'ratna.dewi@gmail.com',
    address: 'Emerald Residence No. B-12, Tangerang',
    paymentTermDays: 0,
    creditLimit: 0,
    isActive: true,
  },
  {
    id: 'part-v-1',
    code: 'VEND-001',
    name: 'PT Indo Kimia Pestama',
    type: 'VENDOR',
    phone: '021-5544-3322',
    email: 'sales@indokimia.com',
    address: 'Kawasan Industri Cikarang Blok F4',
    paymentTermDays: 30,
    creditLimit: 50000000,
    isActive: true,
  },
  {
    id: 'part-v-2',
    code: 'VEND-002',
    name: 'CV Bangun Sejahtera Mandiri',
    type: 'VENDOR',
    phone: '021-7788-9900',
    email: 'order@bangunsejahtera.com',
    address: 'Jl. Daan Mogot KM 12, Jakarta Barat',
    paymentTermDays: 14,
    creditLimit: 30000000,
    isActive: true,
  },
];

export const INITIAL_CASH_ACCOUNTS: CashAccount[] = [
  {
    id: 'cash-1',
    code: 'CSH-01',
    name: 'Kas Operasional & Kasir',
    type: 'CASH',
    coaId: 'coa-1100',
    balance: 14500000,
    isActive: true,
  },
  {
    id: 'cash-2',
    code: 'BNK-01',
    name: 'Bank BCA Giro Bisnis',
    type: 'BANK',
    coaId: 'coa-1200',
    bankName: 'Bank Central Asia',
    accountNumber: '884-0129-918',
    balance: 85200000,
    isActive: true,
  },
];

export const INITIAL_PERIODS: FiscalPeriod[] = [
  {
    id: 'period-2026-11',
    year: 2026,
    month: 11,
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    status: 'OPEN',
  },
  {
    id: 'period-2026-10',
    year: 2026,
    month: 10,
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    status: 'OPEN',
  },
  {
    id: 'period-2026-09',
    year: 2026,
    month: 9,
    startDate: '2026-09-01',
    endDate: '2026-09-30',
    status: 'CLOSED',
  },
  {
    id: 'period-2026-12',
    year: 2026,
    month: 12,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    status: 'OPEN',
  },
];

export const INITIAL_STOCK_BALANCES: StockBalance[] = [
  // Pipa PVC: 80 batang @ 35.000 = 2.800.000
  {
    itemId: 'item-mat-1',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 80,
    avgCost: 35000,
    totalValue: 2800000,
    updatedAt: '2026-10-01 08:00:00',
  },
  // Cat Propan: 30 pail @ 125.000 = 3.750.000
  {
    itemId: 'item-mat-2',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 30,
    avgCost: 125000,
    totalValue: 3750000,
    updatedAt: '2026-10-01 08:00:00',
  },
  // Semen Mortar: 100 sak @ 52.000 = 5.200.000
  {
    itemId: 'item-mat-3',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 100,
    avgCost: 52000,
    totalValue: 5200000,
    updatedAt: '2026-10-01 08:00:00',
  },
  // Fogging Chemical: 40 liter @ 78.000 = 3.120.000
  {
    itemId: 'item-bah-1',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 40,
    avgCost: 78000,
    totalValue: 3120000,
    updatedAt: '2026-10-01 08:00:00',
  },
  // Termisida: 25 liter @ 140.000 = 3.500.000
  {
    itemId: 'item-bah-2',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 25,
    avgCost: 140000,
    totalValue: 3500000,
    updatedAt: '2026-10-01 08:00:00',
  },
  // Paket APD: 50 set @ 22.000 = 1.100.000
  {
    itemId: 'item-bah-3',
    warehouseId: 'WH-MAIN',
    qtyOnHand: 50,
    avgCost: 22000,
    totalValue: 1100000,
    updatedAt: '2026-10-01 08:00:00',
  },
];

// Initial opening stock movements
export const INITIAL_STOCK_MOVEMENTS: StockMovement[] = INITIAL_STOCK_BALANCES.map((sb, idx) => ({
  id: `mov-init-${idx + 1}`,
  itemId: sb.itemId,
  warehouseId: 'WH-MAIN',
  movementDate: '2026-10-01 08:00:00',
  movementType: 'OPENING',
  qtyIn: sb.qtyOnHand,
  qtyOut: 0,
  unitCost: sb.avgCost,
  totalCost: sb.totalValue,
  qtyAfter: sb.qtyOnHand,
  avgCostAfter: sb.avgCost,
  sourceType: 'OPENING_BALANCE',
  sourceId: 'OB-001',
}));

// Opening Balances matching GL
// Total Material Inventory = 2.800.000 + 3.750.000 + 5.200.000 = 11.750.000 (coa-1400)
// Total Service Inventory = 3.120.000 + 3.500.000 + 1.100.000 = 7.720.000 (coa-1410)
// Total Inventory = 19.470.000
// Cash = 14.500.000 (coa-1100)
// Bank = 85.200.000 (coa-1200)
// Piutang = 18.500.000 (coa-1300)
// Aset Tetap = 45.000.000 (coa-2000)
// Total Assets = 182.670.000
// Hutang Usaha = 32.670.000 (coa-2100)
// Modal Pemilik = 150.000.000 (coa-3100)
// Total Liabilities + Equity = 182.670.000 (Balanced!)
export const INITIAL_JOURNALS: Journal[] = [
  {
    id: 'jrn-ob-01',
    journalNo: 'JRN-202610-0001',
    journalDate: '2026-10-01',
    periodId: 'period-2026-10',
    sourceType: 'OPENING_BALANCE',
    sourceId: 'OB-2026',
    event: 'POST',
    description: 'Saldo Awal Buku Besar Periode Oktober 2026',
    totalDebit: 182670000,
    totalCredit: 182670000,
    status: 'POSTED',
    postedBy: 'Finance Lead',
    createdAt: '2026-10-01 08:00:00',
    lines: [
      { id: 'jl-1', lineNo: 1, accountId: 'coa-1100', debit: 14500000, credit: 0, memo: 'Kas Kasir' },
      { id: 'jl-2', lineNo: 2, accountId: 'coa-1200', debit: 85200000, credit: 0, memo: 'Bank BCA' },
      { id: 'jl-3', lineNo: 3, accountId: 'coa-1300', debit: 18500000, credit: 0, memo: 'Piutang Pelanggan Berjalan' },
      { id: 'jl-4', lineNo: 4, accountId: 'coa-1400', debit: 11750000, credit: 0, memo: 'Persediaan Material Dagang' },
      { id: 'jl-5', lineNo: 5, accountId: 'coa-1410', debit: 7720000, credit: 0, memo: 'Persediaan Bahan Jasa' },
      { id: 'jl-6', lineNo: 6, accountId: 'coa-2000', debit: 45000000, credit: 0, memo: 'Peralatan Fogger & Injektor' },
      { id: 'jl-7', lineNo: 7, accountId: 'coa-2100', debit: 0, credit: 32670000, memo: 'Hutang Vendor Berjalan' },
      { id: 'jl-8', lineNo: 8, accountId: 'coa-3100', debit: 0, credit: 150000000, memo: 'Modal Disetor' },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-1',
    userId: 'usr-1',
    userName: 'System Architect',
    event: 'SYSTEM_BOOTSTRAP',
    auditableType: 'SYS_CORE',
    auditableId: 'CORE-001',
    details: 'Initial system bootstrap with standard Chart of Accounts & Moving Average engine.',
    createdAt: '2026-10-01 08:00:00',
  },
];
