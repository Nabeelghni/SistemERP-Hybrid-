import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChartOfAccount,
  JournalEntry,
  JournalLine,
  FiscalPeriod,
  SalesInvoice,
  Quote,
  PurchaseOrder,
  PurchaseInvoice,
  Partner,
  CashBankTransaction,
  SalesOrder,
  PurchaseRequisition,
  JournalTemplate,
  RecurringJournal,
  WorkOrder,
  CashInAdvance,
  BankReconciliationRecord,
  BudgetPlan,
  MainNavModule,
  BusinessUnit,
  CatalogProduct,
  StockAdjustment,
  FixedAsset,
  FxOpenItem,
} from '../types/idurarErp';
import { generateHybridSqlDump, CURRENT_COMPANY } from '../db/hybridDatabase';
import { deriveCatalog, skuIsReferenced } from './productCatalog';
import {
  AppAccount,
  AppRole,
  PasswordResetRequest,
  BrandingSettings,
  BusinessPrefs,
  ChannelMessage,
  DEFAULT_ACCOUNTS,
  DEFAULT_BRANDING,
  DEFAULT_BUSINESS,
  DEFAULT_CHANNEL_MESSAGES,
  DEFAULT_ENABLED,
  DEFAULT_ROLE_ACCESS,
  DEFAULT_WA_GROUPS,
  DEFAULT_WORKFLOW,
  WaGroup,
  WorkflowPrefs,
} from '../auth/access';
import { hashPassword, recoveryKeyFor } from '../auth/password';
import { todayIso } from '../utils/dateUtils';

// Standard 9-Level CoA for PT HYBRID ENTERPRISE NUSANTARA
export const initialCoa: ChartOfAccount[] = [
  // Level 1 - Header Aset
  { code: '1-0000', name: 'AKTIVA / ASET', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 1, balance: 187648185.53 },
  // Level 2 - Aset Lancar
  { code: '1-1000', name: 'Aset Lancar', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 2, parent_code: '1-0000', balance: 150148185.53 },
  // Level 3 & Level 4 Details
  { code: '1-1100', name: 'Kas Kasir / Operasional', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-1000', balance: 14500000, division: 'FINANCE', department: 'TREASURY' },
  { code: '1-1110', name: 'Kas Kecil (Petty Cash Operasional)', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 4, parent_code: '1-1100', balance: 5000000, division: 'OPERATIONS', department: 'GENERAL' },
  { code: '1-1200', name: 'Bank BCA Utama (IDR)', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-1000', balance: 85200000, division: 'FINANCE', department: 'TREASURY' },
  { code: '1-1210', name: 'Bank Mandiri Escrow & Payroll', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 4, parent_code: '1-1200', balance: 25000000, division: 'FINANCE', department: 'PAYROLL' },
  { code: '1-1220', name: 'Bank Mandiri USD Account ($)', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 4, parent_code: '1-1200', balance: 18450000, division: 'COMMERCIAL', department: 'EXIM' },
  { code: '1-1300', name: 'Piutang Usaha (A/R Dagang)', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-1000', balance: 3648185.53, division: 'COMMERCIAL', department: 'SALES' },
  { code: '1-1350', name: 'Uang Muka Pembelian (Advance to Vendor)', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-1000', balance: 3500000, division: 'PROCUREMENT', department: 'PURCHASING' },
  { code: '1-1400', name: 'Persediaan Barang Material', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-1000', balance: 24500000, division: 'SUPPLY_CHAIN', department: 'WAREHOUSE' },
  { code: '1-1410', name: 'Persediaan Bahan Kimia & Treatment', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 4, parent_code: '1-1400', balance: 12800000, division: 'SERVICES', department: 'SANITATION' },
  // Level 2 - Aset Tetap
  { code: '1-2000', name: 'Aset Tetap & Peralatan', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 2, parent_code: '1-0000', balance: 37500000 },
  { code: '1-2100', name: 'Aktiva Tetap - Mesin Fogging & ULV', category: 'ASSET', normal_balance: 'DEBIT', requires_bu: false, level: 3, parent_code: '1-2000', balance: 45000000, division: 'OPERATIONS', department: 'MAINTENANCE' },
  { code: '1-2900', name: 'Akumulasi Penyusutan Mesin (Kontra)', category: 'ASSET', normal_balance: 'CREDIT', requires_bu: false, level: 3, parent_code: '1-2000', balance: 7500000 },

  // Kewajiban (2)
  { code: '2-0000', name: 'KEWAJIBAN & HUTANG', category: 'LIABILITY', normal_balance: 'CREDIT', requires_bu: false, level: 1, balance: 27150000 },
  { code: '2-1000', name: 'Kewajiban Jangka Pendek', category: 'LIABILITY', normal_balance: 'CREDIT', requires_bu: false, level: 2, parent_code: '2-0000', balance: 27150000 },
  { code: '2-1100', name: 'Hutang Usaha Pemasok (A/P)', category: 'LIABILITY', normal_balance: 'CREDIT', requires_bu: false, level: 3, parent_code: '2-1000', balance: 18250000, division: 'PROCUREMENT', department: 'PURCHASING' },
  { code: '2-1200', name: 'Hutang Gaji & Upah Teknisi', category: 'LIABILITY', normal_balance: 'CREDIT', requires_bu: false, level: 3, parent_code: '2-1000', balance: 6500000, division: 'HR', department: 'PAYROLL' },
  { code: '2-1300', name: 'Hutang Pajak PPN Keluaran & PPh 23', category: 'LIABILITY', normal_balance: 'CREDIT', requires_bu: false, level: 3, parent_code: '2-1000', balance: 2400000, division: 'FINANCE', department: 'TAX' },

  // Ekuitas (3)
  { code: '3-0000', name: 'EKUITAS & MODAL', category: 'EQUITY', normal_balance: 'CREDIT', requires_bu: false, level: 1, balance: 154500000 },
  { code: '3-1000', name: 'Modal Disetor Pemegang Saham', category: 'EQUITY', normal_balance: 'CREDIT', requires_bu: false, level: 2, parent_code: '3-0000', balance: 120000000 },
  // Opening retained earnings set so the opening trial balance of posting accounts balances.
  { code: '3-2000', name: 'Laba Ditahan (Retained Earnings)', category: 'EQUITY', normal_balance: 'CREDIT', requires_bu: false, level: 2, parent_code: '3-0000', balance: 67698185.53 },

  // Pendapatan (4)
  { code: '4-0000', name: 'PENDAPATAN USAHA', category: 'REVENUE', normal_balance: 'CREDIT', requires_bu: false, level: 1, balance: 63500000 },
  { code: '4-1000', name: 'Pendapatan Penjualan Material', category: 'REVENUE', normal_balance: 'CREDIT', requires_bu: true, level: 2, parent_code: '4-0000', balance: 35000000, division: 'COMMERCIAL', department: 'SALES' },
  { code: '4-2000', name: 'Pendapatan Jasa Pest Control & Sanitasi', category: 'REVENUE', normal_balance: 'CREDIT', requires_bu: true, level: 2, parent_code: '4-0000', balance: 28500000, division: 'COMMERCIAL', department: 'SERVICES' },

  // HPP (5)
  { code: '5-0000', name: 'HARGA POKOK PENJUALAN (HPP)', category: 'COGS', normal_balance: 'DEBIT', requires_bu: false, level: 1, balance: 31400000 },
  { code: '5-1000', name: 'HPP Penjualan Material', category: 'COGS', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '5-0000', balance: 19800000, division: 'SUPPLY_CHAIN', department: 'WAREHOUSE' },
  { code: '5-2100', name: 'HPP Jasa - Pemakaian Bahan Kimia', category: 'COGS', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '5-0000', balance: 6400000, division: 'SERVICES', department: 'SANITATION' },
  { code: '5-2200', name: 'HPP Jasa - Upah Teknisi Lapangan', category: 'COGS', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '5-0000', balance: 5200000, division: 'OPERATIONS', department: 'FIELD' },

  // Beban (6)
  { code: '6-0000', name: 'BEBAN OPERASIONAL & UMUM', category: 'EXPENSE', normal_balance: 'DEBIT', requires_bu: false, level: 1, balance: 16850000 },
  { code: '6-1000', name: 'Beban Gaji & Tunjangan Karyawan', category: 'EXPENSE', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '6-0000', balance: 8500000, division: 'HR', department: 'PAYROLL' },
  { code: '6-2000', name: 'Beban Listrik, Air & Internet', category: 'EXPENSE', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '6-0000', balance: 2100000, division: 'GA', department: 'FACILITIES' },
  { code: '6-3000', name: 'Beban Sewa Kantor Sudirman', category: 'EXPENSE', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '6-0000', balance: 4500000, division: 'GA', department: 'FACILITIES' },
  { code: '6-4000', name: 'Beban Pemasaran & Iklan Digital', category: 'EXPENSE', normal_balance: 'DEBIT', requires_bu: true, level: 2, parent_code: '6-0000', balance: 1750000, division: 'COMMERCIAL', department: 'MARKETING' },
];

export const initialPeriods: FiscalPeriod[] = [
  { id: 'period-2026-10', name: 'Oktober 2026', start_date: '2026-10-01', end_date: '2026-10-31', status: 'CLOSED' },
  { id: 'period-2026-11', name: 'November 2026', start_date: '2026-11-01', end_date: '2026-11-30', status: 'OPEN' },
  { id: 'period-2026-12', name: 'Desember 2026', start_date: '2026-12-01', end_date: '2026-12-31', status: 'OPEN' },
];

export const initialPartners: Partner[] = [
  { id: 'c-1', name: 'PT Indofood Sukses Makmur Tbk', type: 'CUSTOMER', email: 'procure@indofood.co.id', phone: '+62 21 5795 8822', tax_number: '01.345.678.9-054.000', address: 'Sudirman Plaza Lt. 23, Jakarta Selatan', balance: 1450000 },
  { id: 'c-2', name: 'Hotel Grand Indonesia', type: 'CUSTOMER', email: 'finance@grandindo.com', phone: '+62 21 2358 0001', tax_number: '02.456.789.0-071.000', address: 'Jl. MH Thamrin No. 1, Jakarta Pusat', balance: 2198185.53 },
  { id: 'c-3', name: 'Gudang Logistik Nusantara Hub 4', type: 'CUSTOMER', email: 'account@logistiknusantara.id', phone: '+62 21 8840 1234', tax_number: '03.567.890.1-012.000', address: 'Kawasan Industri MM2100 Blok C, Cikarang Barat', balance: 1450000 },
  { id: 'v-1', name: 'PT Bayer CropScience Indonesia', type: 'VENDOR', email: 'orders@bayer.co.id', phone: '+62 21 5790 1200', tax_number: '01.111.222.3-061.000', address: 'Menara Astra Lt. 35, Jl. Jend. Sudirman, Jakarta', balance: 8500000 },
  { id: 'v-2', name: 'CV Mitra Safety Mandiri', type: 'VENDOR', email: 'sales@mitrasafety.com', phone: '+62 21 7234 9900', tax_number: '02.222.333.4-015.000', address: 'Ruko Glodok Plaza No. 18, Jakarta Barat', balance: 9750000 },
  { id: 'v-3', name: 'PT Surya Contractor Teknik', type: 'VENDOR', email: 'proyek@suryateknik.co.id', phone: '+62 21 4455 6677', tax_number: '03.333.444.5-021.000', address: 'Jl. Daan Mogot Km. 11, Jakarta Barat', balance: 12500000 },
];

export const initialInvoices: SalesInvoice[] = [
  {
    id: 'inv-101',
    number: 'INV-2026-001',
    so_ref: 'SO-2026-001',
    client_id: 'c-1',
    client_name: 'PT Indofood Sukses Makmur Tbk',
    date: '2026-11-01',
    due_date: '2026-11-15',
    status: 'PAID',
    subtotal: 1666954.95,
    tax: 183365.05,
    total: 1850320.00,
    paid_amount: 1850320.00,
    due_amount: 0,
    currency: 'IDR',
    items: [
      { id: 'i-1', name: 'Termite Guard Treatment 500m²', sku: 'SRV-TERM-01', qty: 1, unit_price: 1850320.00, total: 1850320.00, bu: 'SERVICE' }
    ],
    notes: 'Pelunasan lunas via Transfer Bank BCA',
    created_at: '2026-11-01T09:00:00Z',
  },
  {
    id: 'inv-102',
    number: 'INV-2026-002',
    so_ref: 'SO-2026-002',
    client_id: 'c-2',
    client_name: 'Hotel Grand Indonesia',
    date: '2026-11-02',
    due_date: '2026-11-20',
    status: 'UNPAID',
    subtotal: 2198185.53,
    tax: 0,
    total: 2198185.53,
    paid_amount: 0,
    due_amount: 2198185.53,
    currency: 'IDR',
    items: [
      { id: 'i-2', name: 'Paket Sanitasi Rodent Control Bulanan', sku: 'SRV-ROD-01', qty: 2, unit_price: 1099092.765, total: 2198185.53, bu: 'SERVICE' }
    ],
    notes: 'Menunggu konfirmasi Finance Hotel Grand Indonesia',
    created_at: '2026-11-02T11:30:00Z',
  },
  {
    id: 'inv-103',
    number: 'INV-2026-003',
    so_ref: 'SO-2026-003',
    client_id: 'c-3',
    client_name: 'Gudang Logistik Nusantara Hub 4',
    date: '2026-11-03',
    due_date: '2026-11-17',
    status: 'UNPAID',
    subtotal: 1450000.00,
    tax: 0,
    total: 1450000.00,
    paid_amount: 0,
    due_amount: 1450000.00,
    currency: 'IDR',
    items: [
      { id: 'i-3', name: 'Fogging Disinfectant 200L Drum', sku: 'MAT-FOG-20', qty: 5, unit_price: 290000, total: 1450000.00, bu: 'MATERIAL' }
    ],
    notes: 'Pengiriman barang tahap 1 selesai',
    created_at: '2026-11-03T08:15:00Z',
  },
];

export const initialQuotes: Quote[] = [
  {
    id: 'qt-101',
    number: 'SQ-2026-001',
    client_id: 'c-1',
    client_name: 'PT Indofood Sukses Makmur Tbk',
    date: '2026-11-01',
    expired_date: '2026-11-30',
    status: 'SENT',
    subtotal: 4953187.00,
    tax: 544850.53,
    total: 5498037.53,
    division: 'COMMERCIAL',
    department: 'SERVICES',
    items: [
      { id: 'qi-1', name: 'Full Industrial Facility Pest Elimination Contract', sku: 'SRV-ANNUAL-01', qty: 1, unit_price: 5498037.53, total: 5498037.53, bu: 'SERVICE' }
    ],
    terms: 'Termin pembayaran 30 hari kalender setelah faktur diterima.'
  }
];

// Point H: Enterprise Sales Orders (Monitoring SO Against DO)
export const initialSalesOrders: SalesOrder[] = [
  {
    id: 'so-001',
    order_number: 'SO-2026-001',
    quotation_ref: 'SQ-2026-001',
    customer_id: 'c-1',
    customer_name: 'PT Indofood Sukses Makmur Tbk',
    order_date: '2026-11-01',
    delivery_date: '2026-11-10',
    division: 'COMMERCIAL',
    department: 'SERVICES',
    project: 'Proyek Sanitasi Pabrik Cibitung',
    status: 'BILLED',
    subtotal: 1666954.95,
    tax_amount: 183365.05,
    total_amount: 1850320.00,
    delivered_amount: 1850320.00,
    delivery_order_ref: 'DO-2026-088',
    created_at: '2026-11-01T08:00:00Z',
    items: [
      { id: 'soi-1', name: 'Termite Guard Treatment 500m²', sku: 'SRV-TERM-01', qty: 1, unit_price: 1850320.00, total: 1850320.00, delivered_qty: 1, invoiced_qty: 1, remaining_qty: 0, bu: 'SERVICE' }
    ]
  },
  {
    id: 'so-002',
    order_number: 'SO-2026-002',
    quotation_ref: 'SQ-2026-003',
    customer_id: 'c-2',
    customer_name: 'Hotel Grand Indonesia',
    order_date: '2026-11-02',
    delivery_date: '2026-11-15',
    division: 'COMMERCIAL',
    department: 'SERVICES',
    project: 'Pest Control Rutin Ballroom & Restoran',
    status: 'PARTIALLY_DELIVERED',
    subtotal: 2198185.53,
    tax_amount: 0,
    total_amount: 2198185.53,
    delivered_amount: 1099092.76,
    delivery_order_ref: 'DO-2026-092',
    created_at: '2026-11-02T10:00:00Z',
    items: [
      { id: 'soi-2', name: 'Paket Sanitasi Rodent Control Bulanan', sku: 'SRV-ROD-01', qty: 2, unit_price: 1099092.765, total: 2198185.53, delivered_qty: 1, invoiced_qty: 2, remaining_qty: 1, bu: 'SERVICE' }
    ]
  },
  {
    id: 'so-003',
    order_number: 'SO-2026-003',
    quotation_ref: '',
    customer_id: 'c-3',
    customer_name: 'Gudang Logistik Nusantara Hub 4',
    order_date: '2026-11-03',
    delivery_date: '2026-11-07',
    division: 'COMMERCIAL',
    department: 'SALES',
    project: 'Pengadaan Disinfectant Kuartal 4',
    status: 'CONFIRMED',
    subtotal: 1450000.00,
    tax_amount: 0,
    total_amount: 1450000.00,
    delivered_amount: 0,
    created_at: '2026-11-03T07:45:00Z',
    items: [
      { id: 'soi-3', name: 'Fogging Disinfectant 200L Drum', sku: 'MAT-FOG-20', qty: 5, unit_price: 290000, total: 1450000.00, delivered_qty: 0, invoiced_qty: 5, remaining_qty: 5, bu: 'MATERIAL' }
    ]
  }
];

// Point F: Procurement Data
export const initialPurchaseRequisitions: PurchaseRequisition[] = [
  {
    id: 'pr-001',
    pr_number: 'PR-2026-014',
    requester_name: 'Ahmad Faisal (Head of Ops)',
    department: 'OPERATIONS',
    date: '2026-11-01',
    status: 'PO_GENERATED',
    po_ref: 'PO-2026-088',
    total: 8500000,
    justification: 'Stok insektisida premise kritis untuk jadwal treatment hotel minggu depan.',
    items: [
      { id: 'pri-1', name: 'Insektisida Premise 200 SC (1 Liter)', sku: 'BOM-CHM-01', qty: 10, unit_price: 850000, total: 8500000, bu: 'MATERIAL' }
    ]
  },
  {
    id: 'pr-002',
    pr_number: 'PR-2026-015',
    requester_name: 'Siti Rahma (Warehouse Admin)',
    department: 'SUPPLY_CHAIN',
    date: '2026-11-03',
    status: 'SUBMITTED',
    total: 3500000,
    justification: 'Sarung tangan nitrile & masker respirator N95 tambahan tim lapangan.',
    items: [
      { id: 'pri-2', name: 'Masker Respirator N95 Box (50 pcs)', sku: 'EQP-N95-01', qty: 10, unit_price: 350000, total: 3500000, bu: 'MATERIAL' }
    ]
  }
];

export const initialWorkOrders: WorkOrder[] = [
  {
    id: 'wo-001',
    wo_number: 'WO-2026-004',
    title: 'Perawatan Berkala & Kalibrasi 8 Unit Mesin ULV Sprayer',
    contractor_name: 'PT Surya Contractor Teknik',
    date: '2026-11-02',
    deadline: '2026-11-10',
    status: 'IN_PROGRESS',
    amount: 4200000,
    description: 'Pembersihan nozzle ultrasonic, ganti gasket kompresor, dan sertifikasi kalibrasi presisi.'
  }
];

export const initialPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'po-201',
    number: 'PO-2026-088',
    pr_ref: 'PR-2026-014',
    vendor_id: 'v-1',
    vendor_name: 'PT Bayer CropScience Indonesia',
    date: '2026-11-02',
    expected_date: '2026-11-08',
    // Seed: received and billed (BILL-2026-042) before the opening balance date.
    status: 'BILLED',
    subtotal: 8500000,
    tax: 0,
    total: 8500000,
    received_status: 'COMPLETE',
    items: [
      { id: 'poi-1', name: 'Insektisida Premise 200 SC (1 Liter)', sku: 'BOM-CHM-01', qty: 10, unit_price: 850000, total: 8500000, bu: 'MATERIAL', received_qty: 10, billed_qty: 10 }
    ]
  }
];

export const initialPurchaseInvoices: PurchaseInvoice[] = [
  {
    id: 'pi-301',
    number: 'BILL-2026-042',
    vendor_id: 'v-1',
    vendor_name: 'PT Bayer CropScience Indonesia',
    po_ref: 'PO-2026-088',
    date: '2026-11-02',
    due_date: '2026-11-25',
    status: 'UNPAID',
    subtotal: 8500000,
    tax: 0,
    total: 8500000,
    paid_amount: 0,
    due_amount: 8500000,
    currency: 'IDR',
    items: [
      { id: 'pii-1', name: 'Insektisida Premise 200 SC (1 Liter)', sku: 'BOM-CHM-01', qty: 10, unit_price: 850000, total: 8500000, bu: 'MATERIAL' }
    ],
    created_at: '2026-11-02T14:00:00Z',
    from_receipt: true,
  },
  {
    id: 'pi-302',
    number: 'BILL-2026-039',
    vendor_id: 'v-2',
    vendor_name: 'CV Mitra Safety Mandiri',
    date: '2026-10-28',
    due_date: '2026-11-12',
    status: 'UNPAID',
    subtotal: 9750000,
    tax: 0,
    total: 9750000,
    paid_amount: 0,
    due_amount: 9750000,
    currency: 'IDR',
    items: [
      { id: 'pii-2', name: 'Safety Respirator & Cartridge Filter', sku: 'EQP-RESP-01', qty: 15, unit_price: 650000, total: 9750000, bu: 'MATERIAL' }
    ],
    created_at: '2026-10-28T10:00:00Z'
  }
];

// Point E: Cash & Bank Data
export const initialCashBankTxs: CashBankTransaction[] = [
  {
    id: 'cb-1',
    tx_number: 'CBV-2026-01',
    account_code: '1-1200',
    account_name: 'Bank BCA Utama (IDR)',
    date: '2026-11-01',
    type: 'IN',
    category: 'BILL_RECEIVE',
    amount: 1850320,
    partner_id: 'c-1',
    partner_name: 'PT Indofood Sukses Makmur Tbk',
    reference: 'INV-2026-001',
    description: 'Penerimaan pembayaran tagihan INV-2026-001 via Real-Time Transfer BCA',
    is_reconciled: true,
    division: 'COMMERCIAL'
  },
  {
    id: 'cb-2',
    tx_number: 'CBV-2026-02',
    account_code: '1-1100',
    account_name: 'Kas Kasir / Operasional',
    date: '2026-11-02',
    type: 'OUT',
    category: 'OPERATIONAL',
    amount: 450000,
    reference: 'BBM-OPS-09',
    description: 'Bahan bakar armada operasional teknisi cabang Jakarta Timur',
    is_reconciled: false,
    division: 'OPERATIONS'
  },
  {
    id: 'cb-3',
    tx_number: 'CBV-2026-03',
    account_code: '1-1110',
    account_name: 'Kas Kecil (Petty Cash Operasional)',
    date: '2026-11-02',
    type: 'OUT',
    category: 'ADVANCE',
    amount: 1500000,
    partner_name: 'Budi Prasetyo (Supervisor)',
    reference: 'CIA-2026-001',
    description: 'Uang Muka Operasional Survey Lapangan Kawasan Industri Karawang',
    is_reconciled: false,
    division: 'FIELD'
  }
];

export const initialCashAdvances: CashInAdvance[] = [
  {
    id: 'cia-1',
    advance_number: 'CIA-2026-001',
    employee_name: 'Budi Prasetyo (Supervisor)',
    department: 'OPERATIONS',
    request_date: '2026-11-02',
    settlement_date: '2026-11-09',
    amount: 1500000,
    settled_amount: 0,
    status: 'DISBURSED',
    purpose: 'Biaya akomodasi & konsumsi tim survey 3 pabrik di Karawang.'
  }
];

export const initialBankReconciliations: BankReconciliationRecord[] = [
  {
    id: 'rec-1',
    account_code: '1-1200',
    statement_date: '2026-10-31',
    bank_statement_balance: 85200000,
    book_balance: 85200000,
    unreconciled_difference: 0,
    cleared_items_count: 18,
    status: 'BALANCED'
  }
];

// Point A: Budgeting Plans
export const initialBudgets: BudgetPlan[] = [
  { id: 'bdg-1', year: 2026, account_code: '6-1000', account_name: 'Beban Gaji & Tunjangan Karyawan', allocated_budget: 120000000, actual_spent: 85000000, department: 'HR' },
  { id: 'bdg-2', year: 2026, account_code: '6-2000', account_name: 'Beban Listrik, Air & Internet', allocated_budget: 30000000, actual_spent: 21000000, department: 'GA' },
  { id: 'bdg-3', year: 2026, account_code: '6-3000', account_name: 'Beban Sewa Kantor Sudirman', allocated_budget: 60000000, actual_spent: 45000000, department: 'GA' },
  { id: 'bdg-4', year: 2026, account_code: '6-4000', account_name: 'Beban Pemasaran & Iklan Digital', allocated_budget: 25000000, actual_spent: 17500000, department: 'MARKETING' },
];

export const initialJournals: JournalEntry[] = [
  {
    id: 'j-001',
    journal_number: 'JV-2026-11-0001',
    date: '2026-11-01',
    period_id: 'period-2026-11',
    source_type: 'SALES',
    source_ref: 'INV-2026-001',
    description: 'Pelunasan Faktur INV-2026-001 PT Indofood',
    lines: [
      { id: 'jl-1', account_code: '1-1200', account_name: 'Bank BCA Utama (IDR)', debit: 1850320, credit: 0 },
      { id: 'jl-2', account_code: '4-2000', account_name: 'Pendapatan Jasa Pest Control & Sanitasi', bu_code: 'SERVICE', debit: 0, credit: 1850320 }
    ],
    total_debit: 1850320,
    total_credit: 1850320,
    is_posted: true,
    is_reversed: false,
    created_at: '2026-11-01T09:10:00Z'
  },
  {
    id: 'j-002',
    journal_number: 'JV-2026-11-0002',
    date: '2026-11-02',
    period_id: 'period-2026-11',
    source_type: 'PURCHASE',
    source_ref: 'BILL-2026-042',
    description: 'Penerimaan Tagihan Pembelian Insektisida PT Bayer (PO-2026-088)',
    lines: [
      { id: 'jl-3', account_code: '1-1400', account_name: 'Persediaan Barang Material', debit: 8500000, credit: 0 },
      { id: 'jl-4', account_code: '2-1100', account_name: 'Hutang Usaha Pemasok (A/P)', debit: 0, credit: 8500000 }
    ],
    total_debit: 8500000,
    total_credit: 8500000,
    is_posted: true,
    is_reversed: false,
    created_at: '2026-11-02T14:05:00Z'
  }
];

const LOCAL_STORAGE_KEY = 'hybrid_erp_single_pt_v1';
let lastStorageError: string | null = null;

function getStoredOrDefault<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return defaultValue;
    const parsed = JSON.parse(raw);
    return parsed[key] !== undefined ? parsed[key] : defaultValue;
  } catch {
    lastStorageError = 'Berkas basis data lokal rusak dan tidak dapat dibaca.';
    return defaultValue;
  }
}

export interface AuditEvent {
  id: string;
  at: string;
  username: string;
  name: string;
  role: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  entity: string;
  detail: string;
}

type AgingItem = { due_date: string; due_amount: number };
export type AgingBuckets = { current: number; days30: number; days60: number; days90: number; days90Plus: number };

// Age open items as of the reporting date (YYYY-MM-DD), not a fixed calendar day.
export const calculateAging = (items: AgingItem[], asOf: string): AgingBuckets => {
  const reportDay = new Date(asOf);
  const buckets = { current: 0, days30: 0, days60: 0, days90: 0, days90Plus: 0 };
  items.forEach((item) => {
    const dueDate = new Date(item.due_date);
    const diffDays = Math.floor((reportDay.getTime() - dueDate.getTime()) / (1000 * 3600 * 24));
    if (diffDays <= 0) buckets.current += item.due_amount;
    else if (diffDays <= 30) buckets.days30 += item.due_amount;
    else if (diffDays <= 60) buckets.days60 += item.due_amount;
    else if (diffDays <= 90) buckets.days90 += item.due_amount;
    else buckets.days90Plus += item.due_amount;
  });
  return buckets;
};

// Reporting date = end of the selected period, but never later than today.
export const agingReportDate = (period: FiscalPeriod | undefined, today: string): string =>
  period && period.end_date < today ? period.end_date : today;

type PostLine = { account_code: string; debit: number; credit: number };

// Rules every journal post must pass in the mounted store: balanced, dated in an open period.
export const validateJournalPost = (date: string, lines: PostLine[], periods: FiscalPeriod[], coa?: ChartOfAccount[]) => {
  if (lines.length < 2) throw new Error('Jurnal minimal dua baris (debit dan kredit).');
  lines.forEach((l) => {
    const debit = l.debit || 0;
    const credit = l.credit || 0;
    if (!Number.isFinite(debit) || !Number.isFinite(credit) || debit < 0 || credit < 0) {
      throw new Error(`Nilai baris akun ${l.account_code} tidak valid.`);
    }
    if (debit > 0 && credit > 0) throw new Error(`Baris akun ${l.account_code} tidak boleh berisi debit dan kredit sekaligus.`);
    if (coa) {
      const account = coa.find((c) => c.code === l.account_code);
      if (!account) throw new Error(`Akun ${l.account_code} tidak ada di bagan akun.`);
      if (isHeaderAccount(account, coa)) throw new Error(`Akun ${l.account_code} adalah akun induk dan tidak bisa dijurnal.`);
    }
  });
  const totalDebit = lines.reduce((acc, l) => acc + (l.debit || 0), 0);
  const totalCredit = lines.reduce((acc, l) => acc + (l.credit || 0), 0);

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(`Jurnal Tidak Seimbang! Total Debit (${totalDebit.toLocaleString()}) != Total Kredit (${totalCredit.toLocaleString()})`);
  }
  if (totalDebit <= 0) throw new Error('Jurnal bernilai nol tidak bisa diposting.');

  const period = periods.find((p) => date >= p.start_date && date <= p.end_date);
  if (!period) {
    throw new Error(`Tidak ada periode fiskal untuk tanggal ${date}.`);
  }
  if (period.status === 'CLOSED') {
    throw new Error(`Periode ${period.name} sudah ditutup. Jurnal tanggal ${date} ditolak.`);
  }
  return { totalDebit, totalCredit, period };
};

// Group headers (level 1-2 with children) only total their children; journals never post to them.
export const isHeaderAccount = (account: ChartOfAccount, coa: ChartOfAccount[]) =>
  account.level <= 2 && coa.some((child) => child.parent_code === account.code);

const DEBIT_NATURE = new Set(['ASSET', 'COGS', 'EXPENSE']);

// Balance in the direction of its category: a contra account (e.g. akumulasi penyusutan) comes out negative.
export const naturalBalance = (account: ChartOfAccount) =>
  (account.normal_balance === 'DEBIT') === DEBIT_NATURE.has(account.category) ? account.balance : -account.balance;

// Header balance = sum of its children; a posting account keeps its own balance.
export const rolledBalance = (account: ChartOfAccount, coa: ChartOfAccount[]): number => {
  if (!isHeaderAccount(account, coa)) return account.balance;
  return coa
    .filter((child) => child.parent_code === account.code)
    .reduce((sum, child) => {
      const value = rolledBalance(child, coa);
      return sum + (child.normal_balance === account.normal_balance ? value : -value);
    }, 0);
};

// Trial balance and statements from posting accounts only, so headers are never counted twice.
export const buildFinancials = (coa: ChartOfAccount[]) => {
  const posting = coa.filter((account) => !isHeaderAccount(account, coa));
  const total = (category: string) =>
    posting.filter((account) => account.category === category).reduce((sum, account) => sum + naturalBalance(account), 0);
  const trialBalance = posting.map((account) => {
    const debitSide = account.normal_balance === 'DEBIT' ? account.balance : -account.balance;
    return { ...account, debitBalance: Math.max(0, debitSide), creditBalance: Math.max(0, -debitSide) };
  });
  const revenue = total('REVENUE');
  const cogs = total('COGS');
  const expense = total('EXPENSE');
  const netIncome = revenue - cogs - expense;
  const assets = total('ASSET');
  const liabilities = total('LIABILITY');
  const equity = total('EQUITY') + netIncome;
  const tbDebit = trialBalance.reduce((sum, row) => sum + row.debitBalance, 0);
  const tbCredit = trialBalance.reduce((sum, row) => sum + row.creditBalance, 0);
  return {
    trialBalance,
    tbDebit,
    tbCredit,
    tbBalanced: Math.abs(tbDebit - tbCredit) < 0.01,
    revenue,
    cogs,
    grossProfit: revenue - cogs,
    expense,
    netIncome,
    assets,
    liabilities,
    equity,
    bsBalanced: Math.abs(assets - liabilities - equity) < 0.01,
  };
};

const NOMINAL = new Set(['REVENUE', 'COGS', 'EXPENSE']);
export const RETAINED_EARNINGS = '3-2000';
export const CLOSING_REF = 'TUTUP-BUKU';

// Profit and loss from journals dated in [from, to]; year-end closing entries are left out.
export const periodProfitLoss = (journals: JournalEntry[], coa: ChartOfAccount[], from: string, to: string) => {
  const category = new Map(coa.map((a) => [a.code, a.category]));
  const sums: Record<string, number> = { REVENUE: 0, COGS: 0, EXPENSE: 0 };
  journals
    .filter((j) => j.date >= from && j.date <= to && !(j.source_ref || '').startsWith(CLOSING_REF))
    .forEach((j) => j.lines.forEach((line) => {
      const cat = category.get(line.account_code);
      if (!cat || !NOMINAL.has(cat)) return;
      sums[cat] += cat === 'REVENUE' ? line.credit - line.debit : line.debit - line.credit;
    }));
  const revenue = roundMoney(sums.REVENUE);
  const cogs = roundMoney(sums.COGS);
  const expense = roundMoney(sums.EXPENSE);
  return { revenue, cogs, grossProfit: roundMoney(revenue - cogs), expense, netIncome: roundMoney(revenue - cogs - expense) };
};

// Year-end close: zero every revenue, COGS and expense account into retained earnings.
export const yearCloseLines = (coa: ChartOfAccount[]) => {
  const lines = coa
    .filter((a) => NOMINAL.has(a.category) && !isHeaderAccount(a, coa) && Math.abs(a.balance) >= 0.01)
    .map((a) => {
      const b = roundMoney(a.balance);
      const zeroBy = a.normal_balance === 'DEBIT' ? 'credit' : 'debit';
      const other = zeroBy === 'debit' ? 'credit' : 'debit';
      return { account_code: a.code, [zeroBy]: Math.max(b, 0), [other]: Math.max(-b, 0) } as { account_code: string; debit: number; credit: number };
    });
  if (lines.length === 0) return [];
  const net = roundMoney(lines.reduce((s, l) => s + l.debit - l.credit, 0));
  return [...lines, { account_code: RETAINED_EARNINGS, debit: Math.max(-net, 0), credit: Math.max(net, 0) }];
};

// Accounts that automatic postings (depreciation, disposal, FX) need even in books saved before they existed.
const SYSTEM_ACCOUNTS: ChartOfAccount[] = [
  { code: '6-5100', name: 'Beban Penyusutan', category: 'EXPENSE', normal_balance: 'DEBIT', parent_code: '6-0000', division: 'OPERATIONS', requires_bu: false, level: 3, balance: 0 },
  { code: '6-5200', name: 'Rugi Pelepasan Aset', category: 'EXPENSE', normal_balance: 'DEBIT', parent_code: '6-0000', division: 'OPERATIONS', requires_bu: false, level: 3, balance: 0 },
  { code: '7-1100', name: 'Rugi Selisih Kurs', category: 'EXPENSE', normal_balance: 'DEBIT', parent_code: '6-0000', division: 'FINANCE', requires_bu: false, level: 3, balance: 0 },
  { code: '1-1500', name: 'PPN Masukan', category: 'ASSET', normal_balance: 'DEBIT', parent_code: '1-1000', division: 'FINANCE', requires_bu: false, level: 3, balance: 0 },
  { code: '2-1150', name: 'Barang Diterima Belum Ditagih', category: 'LIABILITY', normal_balance: 'CREDIT', parent_code: '2-1000', division: 'PROCUREMENT', requires_bu: false, level: 3, balance: 0 },
  { code: '5-1900', name: 'Selisih Persediaan (Penyesuaian Stok)', category: 'COGS', normal_balance: 'DEBIT', parent_code: '5-0000', division: 'SUPPLY_CHAIN', requires_bu: false, level: 2, balance: 0 },
  { code: '8-1100', name: 'Laba Selisih Kurs', category: 'REVENUE', normal_balance: 'CREDIT', parent_code: '4-0000', division: 'FINANCE', requires_bu: false, level: 3, balance: 0 },
];

export const ensureSystemAccounts = (coa: ChartOfAccount[]) => {
  const missing = SYSTEM_ACCOUNTS.filter((extra) => !coa.some((acc) => acc.code === extra.code));
  return missing.length ? [...coa, ...missing] : coa;
};

// Apply posted lines to account balances in each account's normal direction.
export const applyLinesToCoa = (coa: ChartOfAccount[], lines: PostLine[]) =>
  coa.map((acc) => {
    const matched = lines.filter((line) => line.account_code === acc.code);
    if (matched.length === 0) return acc;
    const change = matched.reduce((sum, line) => sum + (acc.normal_balance === 'DEBIT' ? (line.debit || 0) - (line.credit || 0) : (line.credit || 0) - (line.debit || 0)), 0);
    return { ...acc, balance: Math.round((acc.balance + change) * 100) / 100 };
  });

// Sequential document numbers (PREFIX-0001) that never repeat, even for several posts in one click.
const issuedNumbers = new Set<string>();
export const nextDocNumber = (prefix: string, existing: string[]) => {
  let n = existing.filter((num) => num.startsWith(`${prefix}-`)).length + 1;
  let candidate = `${prefix}-${String(n).padStart(4, '0')}`;
  while (issuedNumbers.has(candidate) || existing.includes(candidate)) {
    n += 1;
    candidate = `${prefix}-${String(n).padStart(4, '0')}`;
  }
  issuedNumbers.add(candidate);
  return candidate;
};

const CASH_ACCOUNT = /^1-1[12]/;

export const roundMoney = (value: number) => Math.round(value * 100) / 100;
// Amounts under one cent count as settled.
const settle = (value: number) => (value < 0.01 ? 0 : roundMoney(value));

// Subtotal, VAT at the company's rate, and revenue split by business line.
export const priceLines = (items: { qty: number; unit_price: number; bu: BusinessUnit }[], taxRatePct: number) => {
  if (items.length === 0) throw new Error('Minimal satu baris barang atau jasa.');
  items.forEach((it) => {
    if (!(it.qty > 0) || !(it.unit_price >= 0)) throw new Error('Kuantitas harus lebih dari nol dan harga tidak boleh negatif.');
  });
  const revenueByAccount: Record<string, number> = {};
  items.forEach((it) => {
    const account = it.bu === 'SERVICE' ? '4-2000' : '4-1000';
    revenueByAccount[account] = roundMoney((revenueByAccount[account] || 0) + it.qty * it.unit_price);
  });
  const subtotal = roundMoney(Object.values(revenueByAccount).reduce((sum, v) => sum + v, 0));
  const rate = Number.isFinite(taxRatePct) && taxRatePct >= 0 ? taxRatePct : 0;
  const tax = roundMoney(subtotal * rate / 100);
  return { subtotal, tax, total: roundMoney(subtotal + tax), revenueByAccount };
};

// Why a settlement (payment, receipt) is not allowed, or null when it is.
export const checkSettlement = (amount: number, due: number, accountCode: string) => {
  if (!Number.isFinite(amount) || amount <= 0) return 'Nominal pembayaran harus lebih dari nol.';
  if (amount > due + 0.01) return `Nominal melebihi sisa tagihan (${due.toLocaleString('id-ID')}).`;
  if (!CASH_ACCOUNT.test(accountCode)) return 'Pilih akun kas atau bank.';
  return null;
};

// Cost of goods sold for stocked items at their recorded purchase cost (perpetual system, PSAK 14).
// shortcut: uses the product's purchase_price as unit cost; switch to moving average once purchase receipts are posted.
export const costOfSale = (items: { sku: string; qty: number }[], products: CatalogProduct[]) =>
  roundMoney(items.reduce((sum, it) => {
    const product = products.find((p) => p.sku.trim().toUpperCase() === (it.sku || '').trim().toUpperCase());
    if (!product || product.item_type === 'SERVICE') return sum;
    return sum + it.qty * (Number(product.purchase_price) || 0);
  }, 0));

type PeriodBooks = {
  cashBankTxs: { date: string; is_reconciled: boolean }[];
  fixedAssets: { code: string; status: string; acquired_date: string }[];
  journals: { source_type: string; source_ref?: string; date: string; description: string }[];
};

// What stops a period from closing (blockers) and what the closer should look at first (warnings).
export const periodCloseCheck = (periodId: string, periods: FiscalPeriod[], books: PeriodBooks) => {
  const period = periods.find((p) => p.id === periodId);
  if (!period) return { blockers: ['Periode tidak ditemukan.'], warnings: [] as string[] };
  const blockers: string[] = [];
  const warnings: string[] = [];
  if (period.status === 'CLOSED') blockers.push(`${period.name} sudah ditutup.`);
  const earlierOpen = periods.filter((p) => p.end_date < period.start_date && p.status === 'OPEN');
  if (earlierOpen.length) blockers.push(`Tutup dulu periode sebelumnya: ${earlierOpen.map((p) => p.name).join(', ')}.`);
  const inPeriod = (date: string) => date >= period.start_date && date <= period.end_date;
  const unreconciled = books.cashBankTxs.filter((tx) => inPeriod(tx.date) && !tx.is_reconciled).length;
  if (unreconciled) warnings.push(`${unreconciled} transaksi kas/bank di periode ini belum direkonsiliasi.`);
  const month = period.start_date.slice(0, 7);
  const missingDep = books.fixedAssets.filter((a) => a.status === 'ACTIVE' && a.acquired_date <= period.end_date
    && !books.journals.some((j) => j.source_type === 'DEPRECIATION' && j.source_ref === a.code && j.date.slice(0, 7) === month && j.description.startsWith('Penyusutan')));
  if (missingDep.length) warnings.push(`Penyusutan belum dijalankan untuk ${missingDep.map((a) => a.code).join(', ')}.`);
  if (period.end_date.slice(5, 7) === '12') warnings.push('Ini akhir tahun buku: saat ditutup, saldo pendapatan dan beban dipindahkan ke Laba Ditahan (jurnal tutup buku).');
  return { blockers, warnings };
};

// Periods close in date order, so only the latest closed period can be reopened.
export const periodReopenCheck = (periodId: string, periods: FiscalPeriod[]) => {
  const period = periods.find((p) => p.id === periodId);
  if (!period) return 'Periode tidak ditemukan.';
  if (period.status === 'OPEN') return `${period.name} masih terbuka.`;
  const laterClosed = periods.filter((p) => p.start_date > period.end_date && p.status === 'CLOSED');
  if (laterClosed.length) return `Buka dulu periode sesudahnya: ${laterClosed.map((p) => p.name).join(', ')}.`;
  return null;
};

const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// The calendar month after the latest period.
export const nextPeriod = (periods: FiscalPeriod[]): FiscalPeriod => {
  const last = [...periods].sort((a, b) => a.end_date.localeCompare(b.end_date)).at(-1);
  const [y, m] = last ? last.end_date.slice(0, 7).split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth()];
  const year = m === 12 ? y + 1 : y;
  const month = m === 12 ? 1 : m + 1;
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { id: `period-${year}-${mm}`, name: `${MONTHS_ID.at(month - 1)} ${year}`, start_date: `${year}-${mm}-01`, end_date: `${year}-${mm}-${lastDay}`, status: 'OPEN' };
};

type SoLine = { qty: number; delivered_qty: number; invoiced_qty: number };

// SO status from both what was shipped and what was billed: billed only when everything is billed.
// Odoo keeps delivery and invoicing apart: the order is done (BILLED) only when everything is delivered and
// invoiced; otherwise the status follows delivery and soInvoiceStatus tells the billing side.
export const salesOrderStatus = (items: SoLine[]): 'CONFIRMED' | 'PARTIALLY_DELIVERED' | 'DELIVERED' | 'BILLED' => {
  const delivered = items.every((it) => it.delivered_qty >= it.qty);
  if (delivered && items.every((it) => it.invoiced_qty >= it.qty)) return 'BILLED';
  if (delivered) return 'DELIVERED';
  if (items.some((it) => it.delivered_qty > 0)) return 'PARTIALLY_DELIVERED';
  return 'CONFIRMED';
};

export const soInvoiceStatus = (items: SoLine[]): 'TO_INVOICE' | 'PARTLY_INVOICED' | 'INVOICED' => {
  if (items.every((it) => it.invoiced_qty >= it.qty)) return 'INVOICED';
  if (items.some((it) => it.invoiced_qty > 0)) return 'PARTLY_INVOICED';
  return 'TO_INVOICE';
};

// Quantities to bill per SO line, checked against what is still unbilled.
export const checkSoInvoiceQty = (items: (SoLine & { id: string; name: string })[], qtyMap: Record<string, number>) => {
  let any = false;
  for (const it of items) {
    const q = Number(qtyMap[it.id]) || 0;
    if (q < 0) return `Jumlah ${it.name} tidak boleh negatif.`;
    if (q > it.qty - it.invoiced_qty + 1e-9) return `${it.name}: sisa yang belum difakturkan hanya ${it.qty - it.invoiced_qty}.`;
    if (q > 0) any = true;
  }
  return any ? null : 'Isi jumlah yang akan difakturkan.';
};

type PoLine = { id: string; name: string; qty: number; unit_price: number; received_qty?: number; billed_qty?: number };

// Quantities to receive per PO line, checked against what is still outstanding.
export const checkReceiptQty = (items: PoLine[], qtyMap: Record<string, number>) => {
  let any = false;
  for (const it of items) {
    const q = Number(qtyMap[it.id]) || 0;
    const left = it.qty - (it.received_qty || 0);
    if (q < 0) return `Jumlah ${it.name} tidak boleh negatif.`;
    if (q > left + 1e-9) return `${it.name}: sisa yang belum diterima hanya ${left}.`;
    if (q > 0) any = true;
  }
  return any ? null : 'Isi jumlah barang yang diterima.';
};

// Received but not yet billed, per line and in value.
export const unbilledReceipt = <T extends PoLine>(items: T[]) => {
  const lines = items
    .map((it) => ({ ...it, billQty: (it.received_qty || 0) - (it.billed_qty || 0) }))
    .filter((it) => it.billQty > 0);
  return { lines, subtotal: roundMoney(lines.reduce((sum, it) => sum + it.billQty * it.unit_price, 0)) };
};

export type StatementRow = { date: string; doc: string; desc: string; charge: number; settle: number; balance: number };

// Statement of account built from the documents themselves, so it always ends at what is still owed.
// Settlements come from cash rows referencing the document; anything else that reduced it (credit/debit notes) shows as an adjustment.
export const partnerStatement = (
  docs: { number: string; date: string; total: number; due_amount: number }[],
  cashRows: { tx_number: string; date: string; amount: number; reference?: string }[],
) => {
  const events: Omit<StatementRow, 'balance'>[] = [];
  docs.forEach((doc) => {
    events.push({ date: doc.date, doc: doc.number, desc: 'Faktur / tagihan', charge: doc.total, settle: 0 });
    const paid = cashRows.filter((r) => r.reference === doc.number);
    paid.forEach((r) => events.push({ date: r.date, doc: r.tx_number, desc: `Pembayaran ${doc.number}`, charge: 0, settle: r.amount }));
    const other = roundMoney(doc.total - doc.due_amount - paid.reduce((sum, r) => sum + r.amount, 0));
    if (Math.abs(other) >= 0.01) {
      const last = [doc.date, ...paid.map((r) => r.date)].sort().at(-1)!;
      events.push({ date: last, doc: doc.number, desc: other > 0 ? `Nota / penyesuaian ${doc.number}` : `Koreksi ${doc.number}`, charge: other < 0 ? -other : 0, settle: other > 0 ? other : 0 });
    }
  });
  events.sort((a, b) => a.date.localeCompare(b.date));
  let balance = 0;
  const rows: StatementRow[] = events.map((e) => {
    balance = roundMoney(balance + e.charge - e.settle);
    return { ...e, balance };
  });
  return { rows, charged: roundMoney(events.reduce((s2, e) => s2 + e.charge, 0)), settled: roundMoney(events.reduce((s2, e) => s2 + e.settle, 0)), balance };
};

// Supplier debit note: reduce the payable, reverse input VAT in the bill's proportion, and credit what the
// bill debited (stock for goods bills and opening bills, the chosen expense/asset account for direct bills).
export const debitNoteLines = (bill: { total: number; tax: number; from_receipt?: boolean }, amount: number, billJournal?: JournalEntry) => {
  const taxPart = bill.total > 0 ? roundMoney((amount * bill.tax) / bill.total) : 0;
  const direct = !bill.from_receipt && billJournal?.lines.find((l) => l.debit > 0 && l.account_code !== '1-1500' && l.account_code !== '2-1150');
  const costAccount = direct ? direct.account_code : '1-1400';
  return [
    { account_code: '2-1100', debit: amount, credit: 0 },
    { account_code: costAccount, debit: 0, credit: roundMoney(amount - taxPart) },
    { account_code: '1-1500', debit: 0, credit: taxPart },
  ].filter((l) => l.debit > 0 || l.credit > 0);
};

// Purchase requisition approval (Odoo-style double validation): above the company's approval limit
// only an admin may decide.
export const APPROVER_ROLES = ['admin', 'superadmin', 'developer'];
export const prDecisionCheck = (pr: PurchaseRequisition | undefined, role: string, limit: number) => {
  if (!pr) return 'Permintaan pembelian tidak ditemukan.';
  if (pr.status !== 'SUBMITTED') return 'Hanya permintaan berstatus Diajukan yang bisa disetujui atau ditolak.';
  if (pr.total > limit && !APPROVER_ROLES.includes(role))
    return 'Nilai permintaan di atas batas persetujuan perusahaan. Keputusan harus diambil admin.';
  return null;
};

// Same day next month, clamped to the month's last day (31 Jan -> 28/29 Feb).
export const addMonth = (iso: string, day?: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(Date.UTC(y, m, 1)); // first day of next month
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day || d, last));
  return target.toISOString().slice(0, 10);
};

// Postings a recurring journal owes up to `today`: one per missed month, capped so a long gap never floods the ledger.
export const dueRecurringRuns = (schedule: RecurringJournal, today: string, cap = 12) => {
  const runs: string[] = [];
  if (!schedule.active) return runs;
  const day = schedule.day || Number(schedule.next_run.slice(8, 10));
  let next = schedule.next_run;
  while (next <= today && runs.length < cap) {
    runs.push(next);
    next = addMonth(next, day);
  }
  return runs;
};

// Cash and bank accounts (1-1100 .. 1-1299). Monthly inflow/outflow from posted journals; a transfer between two
// cash accounts nets to zero inside its journal and is not counted.
export const isCashAccount = (code: string) => /^1-1[12]\d\d$/.test(code);
export const monthlyCashFlow = (journals: JournalEntry[], endMonth: string, months = 6) => {
  const keys: string[] = [];
  const [y, m] = endMonth.split('-').map(Number);
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  const rows = keys.map((month) => ({ month, inFlow: 0, outFlow: 0 }));
  journals.forEach((j) => {
    if (!j.is_posted) return;
    const row = rows.find((r) => r.month === j.date.slice(0, 7));
    if (!row) return;
    const net = j.lines.filter((l) => isCashAccount(l.account_code)).reduce((sum, l) => sum + l.debit - l.credit, 0);
    if (net > 0) row.inFlow = roundMoney(row.inFlow + net);
    else if (net < 0) row.outFlow = roundMoney(row.outFlow - net);
  });
  return rows;
};

// Reversal: same accounts, debit and credit swapped.
export const reversalLines = (lines: { account_code: string; debit: number; credit: number; bu_code?: BusinessUnit; memo?: string }[]) =>
  lines.map((l) => ({ account_code: l.account_code, bu_code: l.bu_code, memo: l.memo, debit: l.credit, credit: l.debit }));

// A posted invoice or bill can be cancelled only while nothing has been paid or noted against it.
export const cancelDocCheck = (doc: { status: string; total: number; paid_amount: number; due_amount: number }, reason: string) => {
  if (doc.status === 'CANCELLED') return 'Dokumen ini sudah dibatalkan.';
  if (!reason.trim()) return 'Alasan pembatalan wajib diisi.';
  if (doc.paid_amount > 0.004 || Math.abs(doc.total - doc.due_amount) > 0.004)
    return 'Sudah ada pembayaran atau nota atas dokumen ini. Batalkan pembayaran/nota itu dulu.';
  return null;
};

// Manual journals can be reversed; document journals are reversed by cancelling the document.
export const journalReversalCheck = (journal: JournalEntry | undefined, date: string) => {
  if (!journal) return 'Jurnal tidak ditemukan.';
  if (journal.is_reversed) return 'Jurnal ini sudah dibalik.';
  if (journal.source_type !== 'GENERAL' || (journal.source_ref || '').startsWith(CLOSING_REF))
    return 'Jurnal otomatis dibatalkan dari dokumennya (faktur, tagihan, kas), bukan dari buku besar.';
  if (date < journal.date) return 'Tanggal jurnal balik tidak boleh sebelum tanggal jurnal asal.';
  return null;
};

let idCounter = 0;
const uid = (prefix: string) => `${prefix}-${Date.now()}-${(idCounter += 1)}`;


export function useIdurarErp() {
  // Auto-Save Status Tracking
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string>('Tersimpan Otomatis');

  // Navigation State: Left Sidebar Main Module + Head Sub-menu Panel
  const [activeModule, setActiveModule] = useState<MainNavModule>('dashboard');
  const [activeSubmenu, setActiveSubmenu] = useState<string>('overview');

  // Master Settings & UI Personalization
  const [currencySymbol, setCurrencySymbol] = useState<string>(() =>
    getStoredOrDefault('currencySymbol', 'Rp')
  );
  const [activePeriodId, setActivePeriodId] = useState<string>(() =>
    getStoredOrDefault('activePeriodId', 'period-2026-11')
  );
  const [glassStyle, setGlassStyle] = useState<'frosted' | 'crystal' | 'deep'>(() =>
    getStoredOrDefault('glassStyle', 'frosted')
  );
  const [fontSize, setFontSize] = useState<'small' | 'normal' | 'large'>(() =>
    getStoredOrDefault('fontSize', 'normal')
  );
  const [language, setLanguage] = useState<'ID' | 'EN'>(() =>
    getStoredOrDefault('language', 'ID')
  );
  const [dateFormat, setDateFormat] = useState<'DD/MM/YYYY' | 'YYYY-MM-DD'>(() =>
    getStoredOrDefault('dateFormat', 'DD/MM/YYYY')
  );
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    getStoredOrDefault('isDarkMode', false)
  );
  const [canvasMode, setCanvasMode] = useState<'studio' | 'liquid'>(() =>
    getStoredOrDefault('canvasMode', getStoredOrDefault('isDarkMode', false) ? 'liquid' : 'studio')
  );
  const [glassLevel, setGlassLevel] = useState<number>(() =>
    getStoredOrDefault('glassLevel', 70)
  );
  const [accounts, setAccounts] = useState<AppAccount[]>(() =>
    getStoredOrDefault('accounts', DEFAULT_ACCOUNTS)
  );
  const [passwordResets, setPasswordResets] = useState<PasswordResetRequest[]>(() =>
    getStoredOrDefault('passwordResets', [])
  );
  const [roleAccess, setRoleAccess] = useState<Record<AppRole, string[]>>(() =>
    getStoredOrDefault('roleAccess', DEFAULT_ROLE_ACCESS)
  );
  const [branding, setBranding] = useState<BrandingSettings>(() =>
    getStoredOrDefault('branding', DEFAULT_BRANDING)
  );
  const [enabledModules, setEnabledModules] = useState<string[]>(() =>
    getStoredOrDefault('enabledModules', DEFAULT_ENABLED)
  );
  const [businessPrefs, setBusinessPrefs] = useState<BusinessPrefs>(() => ({
    ...DEFAULT_BUSINESS,
    ...getStoredOrDefault('businessPrefs', DEFAULT_BUSINESS),
  }));
  const [workflowPrefs, setWorkflowPrefs] = useState<WorkflowPrefs>(() =>
    getStoredOrDefault('workflowPrefs', DEFAULT_WORKFLOW)
  );
  const [waGroups, setWaGroups] = useState<WaGroup[]>(() =>
    getStoredOrDefault('waGroups', DEFAULT_WA_GROUPS)
  );
  const [channelMessages, setChannelMessages] = useState<ChannelMessage[]>(() =>
    getStoredOrDefault('channelMessages', DEFAULT_CHANNEL_MESSAGES)
  );
  const [storageError, setStorageError] = useState<string | null>(lastStorageError);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const next = await Promise.all(accounts.map(async (account) => ({
        ...account,
        recoveryKey: account.recoveryKey || recoveryKeyFor(account.username),
        password: account.password.startsWith('sha256:') ? account.password : await hashPassword(account.password),
      })));
      const changed = next.some((account, index) => account.password !== accounts[index]?.password || account.recoveryKey !== accounts[index]?.recoveryKey);
      if (!cancel && changed) setAccounts(next);
    })();
    return () => { cancel = true; };
  }, [accounts]);

  // Core ERP Collections with Auto-Restore from LocalStorage
  const [coa, setCoa] = useState<ChartOfAccount[]>(() =>
    getStoredOrDefault('coa', initialCoa)
  );
  const [periods, setPeriods] = useState<FiscalPeriod[]>(() =>
    getStoredOrDefault('periods', initialPeriods)
  );
  const [partners, setPartners] = useState<Partner[]>(() =>
    getStoredOrDefault('partners', initialPartners)
  );
  const [invoices, setInvoices] = useState<SalesInvoice[]>(() =>
    getStoredOrDefault('invoices', initialInvoices)
  );
  const [quotes, setQuotes] = useState<Quote[]>(() =>
    getStoredOrDefault('quotes', initialQuotes)
  );
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>(() =>
    getStoredOrDefault('salesOrders', initialSalesOrders)
  );
  const [purchaseRequisitions, setPurchaseRequisitions] = useState<PurchaseRequisition[]>(() =>
    getStoredOrDefault('purchaseRequisitions', initialPurchaseRequisitions)
  );
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() =>
    getStoredOrDefault('workOrders', initialWorkOrders)
  );
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    getStoredOrDefault('purchaseOrders', initialPurchaseOrders)
  );
  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>(() =>
    getStoredOrDefault('purchaseInvoices', initialPurchaseInvoices)
  );
  const [cashBankTxs, setCashBankTxs] = useState<CashBankTransaction[]>(() =>
    getStoredOrDefault('cashBankTxs', initialCashBankTxs)
  );
  const [cashAdvances, setCashAdvances] = useState<CashInAdvance[]>(() =>
    getStoredOrDefault('cashAdvances', initialCashAdvances)
  );
  const [bankReconciliations, setBankReconciliations] = useState<BankReconciliationRecord[]>(() =>
    getStoredOrDefault('bankReconciliations', initialBankReconciliations)
  );
  const [budgets, setBudgets] = useState<BudgetPlan[]>(() =>
    getStoredOrDefault('budgets', initialBudgets)
  );
  const [journals, setJournals] = useState<JournalEntry[]>(() =>
    getStoredOrDefault('journals', initialJournals)
  );
  const [products, setProducts] = useState<CatalogProduct[]>(() => {
    const stored = getStoredOrDefault<CatalogProduct[] | null>('products', null);
    if (Array.isArray(stored)) return stored;
    return deriveCatalog({
      invoices: getStoredOrDefault('invoices', initialInvoices),
      quotes: getStoredOrDefault('quotes', initialQuotes),
      salesOrders: getStoredOrDefault('salesOrders', initialSalesOrders),
      purchaseRequisitions: getStoredOrDefault('purchaseRequisitions', initialPurchaseRequisitions),
      purchaseOrders: getStoredOrDefault('purchaseOrders', initialPurchaseOrders),
      purchaseInvoices: getStoredOrDefault('purchaseInvoices', initialPurchaseInvoices),
    });
  });
  const [stockAdjustments, setStockAdjustments] = useState<StockAdjustment[]>(() =>
    getStoredOrDefault('stockAdjustments', [])
  );
  const [auditLog, setAuditLog] = useState<AuditEvent[]>(() => getStoredOrDefault('auditLog', []));
  const [fixedAssets, setFixedAssets] = useState<FixedAsset[]>(() => getStoredOrDefault('fixedAssets', [
    { id: 'fa-1', code: 'FA-MESIN-01', name: 'Mesin Fogging & ULV', location: 'Gudang Operasional', division: 'OPERATIONS', method: 'STRAIGHT_LINE', cost: 45000000, salvage: 0, usefulLifeMonths: 60, acquired_date: '2024-11-01', accum_depreciation: 7500000, status: 'ACTIVE', asset_account: '1-2100', accum_account: '1-2900', expense_account: '6-5100' },
  ]));
  const [fxItems, setFxItems] = useState<FxOpenItem[]>(() => getStoredOrDefault('fxItems', [
    { id: 'fx-ap-1', side: 'AP', number: 'BILL-VALAS-088', partner: 'Syngenta Global Pte Ltd', currency: 'USD', foreignAmount: 12500, bookRate: 15800, account_code: '2-1100' },
    { id: 'fx-ap-2', side: 'AP', number: 'BILL-VALAS-092', partner: 'BASF Chemical Solutions Inc', currency: 'EUR', foreignAmount: 8400, bookRate: 17200, account_code: '2-1100' },
    { id: 'fx-ar-1', side: 'AR', number: 'INV-VALAS-014', partner: 'Kerry Ingredients', currency: 'USD', foreignAmount: 18000, bookRate: 15750, account_code: '1-1300' },
  ]));
  const [journalTemplates, setJournalTemplates] = useState<JournalTemplate[]>(() => getStoredOrDefault('journalTemplates', []));
  const [recurringJournals, setRecurringJournals] = useState<RecurringJournal[]>(() => getStoredOrDefault('recurringJournals', []));
  const actorRef = useRef({ username: '', name: '', role: 'staff' });
  const setAuditActor = useCallback((actor: { username: string; name: string; role: string }) => {
    actorRef.current = actor;
  }, []);
  const pushAudit = (action: AuditEvent['action'], entity: string, detail: string) => {
    const actor = actorRef.current;
    if (!actor.username || actor.role === 'superadmin' || actor.role === 'developer') return;
    const row: AuditEvent = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      username: actor.username,
      name: actor.name || actor.username,
      role: actor.role,
      action,
      entity,
      detail,
    };
    setAuditLog((prev) => [row, ...prev].slice(0, 300));
  };

  // Auto-Save Effect (Debounced persistence to localStorage on any state mutation)
  useEffect(() => {
    setAutoSaveStatus('saving');
    const timer = setTimeout(() => {
      try {
        const payload = {
          currencySymbol,
          activePeriodId,
          coa,
          periods,
          partners,
          invoices,
          quotes,
          salesOrders,
          purchaseRequisitions,
          workOrders,
          purchaseOrders,
          purchaseInvoices,
          cashBankTxs,
          cashAdvances,
          bankReconciliations,
          budgets,
          journals,
          glassStyle,
          fontSize,
          language,
          dateFormat,
          isDarkMode,
          canvasMode,
          glassLevel,
          products,
          stockAdjustments,
          accounts,
          passwordResets,
          roleAccess,
          branding,
          enabledModules,
          businessPrefs,
          workflowPrefs,
          waGroups,
          channelMessages,
          auditLog,
          fixedAssets,
          fxItems,
          journalTemplates,
          recurringJournals,
        };
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
        const now = new Date();
        const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastAutoSavedAt(`Tersimpan Otomatis ${timeStr}`);
        setAutoSaveStatus('saved');
      } catch (_err) {
        setAutoSaveStatus('saved');
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [
    currencySymbol,
    activePeriodId,
    coa,
    periods,
    partners,
    invoices,
    quotes,
    salesOrders,
    purchaseRequisitions,
    workOrders,
    purchaseOrders,
    purchaseInvoices,
    cashBankTxs,
    cashAdvances,
    bankReconciliations,
    budgets,
    journals,
    glassStyle,
    fontSize,
    language,
    dateFormat,
    isDarkMode,
    products,
    stockAdjustments,
    accounts,
    passwordResets,
    canvasMode,
    glassLevel,
    roleAccess,
    branding,
    enabledModules,
    businessPrefs,
    workflowPrefs,
    waGroups,
    channelMessages,
    auditLog,
    fixedAssets,
    fxItems,
    journalTemplates,
    recurringJournals,
  ]);

  // Active Fiscal Period lookup
  const activePeriod = useMemo(
    () => periods.find((p) => p.id === activePeriodId) || periods[0],
    [periods, activePeriodId]
  );

  // Sync default sub-menu when switching main module
  useEffect(() => {
    const defaults: Record<string, string> = {
      dashboard: 'overview',
      gl: 'gl-general',
      ap: 'ap-invoices',
      ar: 'ar-invoices',
      cb: 'cb-operational-pay',
      procure: 'pr-requisition',
      sales: 'so-orders',
      database: 'db-overview',
      produk: 'produk-material',
      settings: 'display',
      guide: 'sop',
      access: 'users',
    };
    const belongs: Record<string, (submenu: string) => boolean> = {
      gl: (submenu) => submenu.startsWith('gl-'),
      ap: (submenu) => submenu.startsWith('ap-'),
      ar: (submenu) => submenu.startsWith('ar-'),
      cb: (submenu) => submenu.startsWith('cb-'),
      procure: (submenu) => submenu.startsWith('pr-') || submenu.startsWith('wo-') || submenu.startsWith('po-'),
      sales: (submenu) => submenu.startsWith('so-') || submenu.startsWith('qt-'),
      produk: (submenu) => submenu.startsWith('produk-'),
      settings: (submenu) => ['display', 'language', 'database', 'guide'].includes(submenu),
      guide: (submenu) => ['sop', 'bpmn', 'erd'].includes(submenu),
      access: () => true,
      database: (submenu) => submenu.startsWith('db-'),
      dashboard: (submenu) => submenu === 'overview',
    };
    setActiveSubmenu((current) => {
      const check = belongs[activeModule];
      if (check && check(current)) return current;
      return defaults[activeModule] || 'overview';
    });
  }, [activeModule]);

  // Dashboard Stats calculation matching Idurar analytics
  const dashboardStats = useMemo(() => {
    const totalInvoicesMonth = invoices.reduce((sum, i) => sum + i.total, 0);
    const totalQuotesMonth = quotes.reduce((sum, q) => sum + q.total, 0);
    const paymentThisMonth = invoices.reduce((sum, i) => sum + i.paid_amount, 0);
    const dueBalance = invoices.reduce((sum, i) => sum + i.due_amount, 0);

    const invoicesCount = {
      draft: invoices.filter((i) => i.status === 'DRAFT').length,
      pending: invoices.filter((i) => i.status === 'PENDING').length,
      unpaid: invoices.filter((i) => i.status === 'UNPAID').length,
      overdue: invoices.filter((i) => i.status === 'OVERDUE').length,
      partially: invoices.filter((i) => i.status === 'PARTIALLY').length,
      paid: invoices.filter((i) => i.status === 'PAID').length,
    };

    const quotesCount = {
      draft: quotes.filter((q) => q.status === 'DRAFT').length,
      pending: quotes.filter((q) => q.status === 'PENDING').length,
      sent: quotes.filter((q) => q.status === 'SENT').length,
      declined: quotes.filter((q) => q.status === 'DECLINED').length,
      accepted: quotes.filter((q) => q.status === 'ACCEPTED').length,
      expired: quotes.filter((q) => q.status === 'EXPIRED').length,
    };

    return {
      invoicesThisMonth: totalInvoicesMonth,
      quotesThisMonth: totalQuotesMonth,
      paymentThisMonth: paymentThisMonth,
      dueBalance: dueBalance,
      invoicesCount,
      quotesCount,
    };
  }, [invoices, quotes]);

  // Aging Calculations for AR & AP
  const today = todayIso();
  const reportDate = agingReportDate(activePeriod, today);

  const agingAR = useMemo(() => calculateAging(invoices, reportDate), [invoices, reportDate]);
  const agingAP = useMemo(() => calculateAging(purchaseInvoices, reportDate), [purchaseInvoices, reportDate]);

  // General Ledger: Double-Entry Journal Creation
  const createJournalEntry = (
    date: string,
    description: string,
    rawLines: { account_code: string; debit: number; credit: number; bu_code?: BusinessUnit; memo?: string }[],
    sourceType: JournalEntry['source_type'] = 'GENERAL',
    sourceRef?: string,
    isRecurring = false
  ) => {
    const lines = rawLines
      .map((l) => ({ ...l, debit: Number(l.debit) || 0, credit: Number(l.credit) || 0 }))
      .filter((l) => l.debit !== 0 || l.credit !== 0);
    const bookCoa = ensureSystemAccounts(coa);
    const { totalDebit, totalCredit, period: assignedPeriod } = validateJournalPost(date, lines, periods, bookCoa);

    const journalNum = nextDocNumber(`JV-${date.slice(0, 7).replace('-', '')}`, journals.map((j) => j.journal_number));
    const newEntry: JournalEntry = {
      id: uid('j'),
      journal_number: journalNum,
      date,
      period_id: assignedPeriod.id,
      source_type: sourceType,
      source_ref: sourceRef,
      description,
      total_debit: totalDebit,
      total_credit: totalCredit,
      is_posted: true,
      is_reversed: false,
      is_recurring: isRecurring,
      created_at: new Date().toISOString(),
      lines: lines.map((l) => {
        const found = bookCoa.find((c) => c.code === l.account_code);
        return {
          id: uid('jl'),
          account_code: l.account_code,
          account_name: found ? found.name : 'Unknown Account',
          bu_code: l.bu_code || (found?.requires_bu ? 'COMMON' : undefined),
          debit: l.debit,
          credit: l.credit,
          memo: l.memo,
        };
      }),
    };

    setJournals((prev) => [newEntry, ...prev]);
    pushAudit('CREATE', 'Jurnal umum', `${journalNum} · ${description}`);
    setCoa((prevCoa) => applyLinesToCoa(ensureSystemAccounts(prevCoa), lines));

    // Manual and automatic GL postings that touch cash/bank appear in the cash book.
    // Sales, purchase, and cash-bank flows write their own cash-book row, so they are skipped here.
    if (sourceType === 'GENERAL' || sourceType === 'DEPRECIATION' || sourceType === 'REVERSAL') {
      lines.filter((l) => CASH_ACCOUNT.test(l.account_code)).forEach((cl) => {
        const isDebit = cl.debit > 0;
        const foundAcc = bookCoa.find((c) => c.code === cl.account_code);
        const cbTx: CashBankTransaction = {
          id: uid('cb-auto'),
          tx_number: journalNum,
          account_code: cl.account_code,
          account_name: foundAcc ? foundAcc.name : 'Kas & Bank',
          date,
          type: isDebit ? 'IN' : 'OUT',
          category: isDebit ? 'BILL_RECEIVE' : 'OPERATIONAL',
          amount: isDebit ? cl.debit : cl.credit,
          reference: journalNum,
          description: `${description} (${cl.memo || (isDebit ? 'Penerimaan Kas' : 'Pengeluaran Kas')})`,
          is_reconciled: false,
          division: 'COMMERCIAL',
        };
        setCashBankTxs((prev) => [cbTx, ...prev]);
      });
    }

    return newEntry;
  };

  const closePeriod = (id: string): { ok: boolean; error?: string } => {
    const { blockers } = periodCloseCheck(id, periods, { cashBankTxs, fixedAssets, journals });
    if (blockers.length) return { ok: false, error: blockers.join(' ') };
    const period = periods.find((p) => p.id === id);
    // shortcut: fiscal year = calendar year (closes on December); make the year-end month a company setting when needed.
    if (period && period.end_date.slice(5, 7) === '12') {
      const lines = yearCloseLines(ensureSystemAccounts(coa));
      if (lines.length) {
        try {
          createJournalEntry(period.end_date, `Tutup buku tahun ${period.end_date.slice(0, 4)}: laba rugi ke Laba Ditahan`, lines, 'GENERAL', `${CLOSING_REF}-${period.end_date.slice(0, 4)}`);
        } catch (err) {
          return { ok: false, error: (err as Error).message };
        }
      }
    }
    setPeriods((prev) => prev.map((period) => (period.id === id ? { ...period, status: 'CLOSED' as const } : period)));
    pushAudit('UPDATE', 'Tutup periode', periods.find((p) => p.id === id)?.name || id);
    return { ok: true };
  };

  const reopenPeriod = (id: string, reason: string): { ok: boolean; error?: string } => {
    if (!reason.trim()) return { ok: false, error: 'Alasan membuka kembali wajib diisi.' };
    const blocker = periodReopenCheck(id, periods);
    if (blocker) return { ok: false, error: blocker };
    setPeriods((prev) => prev.map((period) => (period.id === id ? { ...period, status: 'OPEN' as const } : period)));
    pushAudit('UPDATE', 'Buka kembali periode', `${periods.find((p) => p.id === id)?.name || id} · ${reason.trim()}`);
    return { ok: true };
  };

  const addNextPeriod = () => {
    const next = nextPeriod(periods);
    setPeriods((prev) => (prev.some((p) => p.id === next.id) ? prev : [...prev, next]));
    pushAudit('CREATE', 'Periode fiskal', next.name);
    return next;
  };

  const postApDebitNote = (billId: string, amount: number, reason: string) => {
    const bill = purchaseInvoices.find((item) => item.id === billId);
    if (!bill) return { ok: false, error: 'Tagihan pemasok tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, error: 'Alasan nota wajib diisi.' };
    if (!(amount > 0) || amount > bill.due_amount + 0.01) return { ok: false, error: 'Nilai nota harus lebih dari nol dan tidak melebihi sisa utang.' };
    const date = todayIso();
    try {
      const billJournal = journals.find((j) => j.source_type === 'PURCHASE' && j.source_ref === bill.number && !j.is_reversed
        && j.lines.some((l) => l.account_code === '2-1100' && Math.abs(l.credit - bill.total) < 0.01));
      createJournalEntry(date, `Nota debit utang ${bill.number}: ${reason}`, debitNoteLines(bill, amount, billJournal), 'PURCHASE', bill.number);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setPurchaseInvoices((prev) => prev.map((item) => {
      if (item.id !== billId) return item;
      const due = settle(item.due_amount - amount);
      return { ...item, due_amount: due, status: due === 0 ? 'PAID' as const : 'PARTIALLY' as const };
    }));
    pushAudit('CREATE', 'Nota debit utang', `${bill.number} · ${amount}`);
    return { ok: true };
  };

  const postArCreditNote = (invoiceId: string, amount: number, reason: string) => {
    const invoice = invoices.find((item) => item.id === invoiceId);
    if (!invoice) return { ok: false, error: 'Faktur penjualan tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, error: 'Alasan nota wajib diisi.' };
    if (!(amount > 0) || amount > invoice.due_amount + 0.01) return { ok: false, error: 'Nilai nota harus lebih dari nol dan tidak melebihi sisa piutang.' };
    const date = todayIso();
    // Reverse revenue and output VAT in the invoice's own proportion (PSAK 72 / UU PPN retur).
    const taxPart = invoice.total > 0 ? Math.round((amount * invoice.tax / invoice.total) * 100) / 100 : 0;
    const revenueAccount = invoice.items.every((it) => it.bu === 'SERVICE') ? '4-2000' : '4-1000';
    try {
      createJournalEntry(date, `Nota kredit piutang ${invoice.number}: ${reason}`, [
        { account_code: revenueAccount, debit: amount - taxPart, credit: 0 },
        { account_code: '2-1300', debit: taxPart, credit: 0 },
        { account_code: '1-1300', debit: 0, credit: amount },
      ], 'SALES', invoice.number);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setInvoices((prev) => prev.map((item) => {
      if (item.id !== invoiceId) return item;
      const due = settle(item.due_amount - amount);
      return { ...item, due_amount: due, status: due === 0 ? 'PAID' as const : 'PARTIALLY' as const };
    }));
    pushAudit('CREATE', 'Nota kredit piutang', `${invoice.number} · ${amount}`);
    return { ok: true };
  };

  const revalueFx = (side: 'AR' | 'AP', currentRate: number, date: string) => {
    const items = fxItems.filter((item) => item.side === side && item.currency === 'USD');
    let gain = 0;
    let loss = 0;
    items.forEach((item) => {
      const diff = Math.round(item.foreignAmount * (currentRate - item.bookRate));
      if (side === 'AR') {
        if (diff > 0) gain += diff;
        else loss += -diff;
      } else if (diff > 0) loss += diff;
      else gain += -diff;
    });
    if (gain + loss < 1) return { ok: false, error: 'Tidak ada selisih kurs USD yang perlu dijurnal.' };
    const control = side === 'AR' ? '1-1300' : '2-1100';
    const lines = side === 'AR'
      ? [
          ...(gain > 0 ? [{ account_code: control, debit: gain, credit: 0 }, { account_code: '8-1100', debit: 0, credit: gain }] : []),
          ...(loss > 0 ? [{ account_code: '7-1100', debit: loss, credit: 0 }, { account_code: control, debit: 0, credit: loss }] : []),
        ]
      : [
          ...(loss > 0 ? [{ account_code: '7-1100', debit: loss, credit: 0 }, { account_code: control, debit: 0, credit: loss }] : []),
          ...(gain > 0 ? [{ account_code: control, debit: gain, credit: 0 }, { account_code: '8-1100', debit: 0, credit: gain }] : []),
        ];
    createJournalEntry(date, `Revaluasi kurs ${side} ke ${currentRate}`, lines, 'GENERAL', `FX-${side}`);
    setFxItems((prev) => prev.map((item) => (item.side === side && item.currency === 'USD' ? { ...item, bookRate: currentRate } : item)));
    pushAudit('CREATE', 'Revaluasi kurs', `${side} · ${currentRate}`);
    return { ok: true };
  };

  const runDepreciation = (assetId: string, date: string) => {
    const asset = fixedAssets.find((item) => item.id === assetId);
    if (!asset || asset.status !== 'ACTIVE') return { ok: false, error: 'Aset aktif tidak ditemukan.' };
    if (date < asset.acquired_date) return { ok: false, error: 'Tanggal penyusutan sebelum tanggal perolehan aset.' };
    // One monthly charge per asset (PSAK 16): a second run in the same month would double the expense.
    const month = date.slice(0, 7);
    if (journals.some((j) => j.source_type === 'DEPRECIATION' && j.source_ref === asset.code && j.date.slice(0, 7) === month && j.description.startsWith('Penyusutan'))) {
      return { ok: false, error: `Penyusutan ${asset.code} untuk bulan ${month} sudah dibukukan.` };
    }
    const straight = (asset.cost - asset.salvage) / Math.max(1, asset.usefulLifeMonths);
    const declining = (asset.cost - asset.accum_depreciation) * (2 / Math.max(1, asset.usefulLifeMonths));
    const room = Math.max(0, asset.cost - asset.salvage - asset.accum_depreciation);
    const amount = Math.min(room, Math.round(asset.method === 'STRAIGHT_LINE' ? straight : declining));
    if (amount <= 0) return { ok: false, error: 'Nilai buku sudah mencapai nilai sisa.' };
    createJournalEntry(date, `Penyusutan ${asset.code} dialokasikan ke ${asset.division}`, [
      { account_code: asset.expense_account, debit: amount, credit: 0, memo: asset.division },
      { account_code: asset.accum_account, debit: 0, credit: amount, memo: asset.division },
    ], 'DEPRECIATION', asset.code);
    setFixedAssets((prev) => prev.map((item) => (item.id === assetId ? { ...item, accum_depreciation: item.accum_depreciation + amount } : item)));
    pushAudit('CREATE', 'Penyusutan', `${asset.code} · ${amount}`);
    return { ok: true, amount };
  };

  const writeOffAsset = (assetId: string, date: string) => {
    const asset = fixedAssets.find((item) => item.id === assetId);
    if (!asset || asset.status !== 'ACTIVE') return { ok: false, error: 'Aset aktif tidak ditemukan.' };
    const nbv = Math.max(0, asset.cost - asset.accum_depreciation);
    createJournalEntry(date, `Penghapusan aset ${asset.code}`, [
      ...(asset.accum_depreciation > 0 ? [{ account_code: asset.accum_account, debit: asset.accum_depreciation, credit: 0 }] : []),
      ...(nbv > 0 ? [{ account_code: '6-5200', debit: nbv, credit: 0 }] : []),
      { account_code: asset.asset_account, debit: 0, credit: asset.cost },
    ], 'DEPRECIATION', asset.code);
    setFixedAssets((prev) => prev.map((item) => (item.id === assetId ? { ...item, status: 'WRITTEN_OFF' as const, accum_depreciation: item.cost } : item)));
    pushAudit('UPDATE', 'Penghapusan aset', asset.code);
    return { ok: true };
  };

  const addFixedAsset = (draft: Omit<FixedAsset, 'id' | 'accum_depreciation' | 'status'>) => {
    createJournalEntry(draft.acquired_date, `Perolehan aset ${draft.code}`, [
      { account_code: draft.asset_account, debit: draft.cost, credit: 0, memo: draft.division },
      { account_code: '1-1200', debit: 0, credit: draft.cost, memo: draft.division },
    ], 'GENERAL', draft.code);
    setFixedAssets((prev) => [{ ...draft, id: `fa-${Date.now()}`, accum_depreciation: 0, status: 'ACTIVE' }, ...prev]);
    pushAudit('CREATE', 'Aset tetap', draft.code);
    return { ok: true };
  };

  const toggleReconcile = (id: string) => {
    setCashBankTxs((prev) => prev.map((tx) => (tx.id === id ? { ...tx, is_reconciled: !tx.is_reconciled } : tx)));
    pushAudit('UPDATE', 'Rekonsiliasi bank', id);
  };

  // Point H: Sales Module Actions
  const createSalesOrder = (payload: {
    customer_id: string;
    customer_name: string;
    order_date: string;
    delivery_date: string;
    division: string;
    department: string;
    project?: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
    notes?: string;
  }) => {
    if (!payload.customer_id) throw new Error('Pelanggan wajib dipilih.');
    const { subtotal, tax, total } = priceLines(payload.items, businessPrefs.taxRate);
    const soNumber = nextDocNumber(`SO-${payload.order_date.slice(0, 4)}`, salesOrders.map((so) => so.order_number));
    const newSO: SalesOrder = {
      id: uid('so'),
      order_number: soNumber,
      customer_id: payload.customer_id,
      customer_name: payload.customer_name,
      order_date: payload.order_date,
      delivery_date: payload.delivery_date,
      division: payload.division,
      department: payload.department,
      project: payload.project,
      status: 'CONFIRMED',
      subtotal,
      tax_amount: tax,
      total_amount: total,
      delivered_amount: 0,
      notes: payload.notes,
      items: payload.items.map((it, idx) => ({
        id: `soi-${idx}`,
        ...it,
        total: it.qty * it.unit_price,
        delivered_qty: 0,
        invoiced_qty: 0,
        remaining_qty: it.qty,
      })),
      created_at: new Date().toISOString(),
    };

    setSalesOrders((prev) => [newSO, ...prev]);
    pushAudit('CREATE', 'Pesanan penjualan', soNumber);
    return newSO;
  };

  const deliverSalesOrder = (orderId: string, deliveredQtyMap: Record<string, number>, doNumber: string) => {
    setSalesOrders((prev) =>
      prev.map((so) => {
        if (so.id !== orderId) return so;
        let deliveredSum = 0;
        const updatedItems = so.items.map((it) => {
          const newlyDelivered = Math.max(0, Number(deliveredQtyMap[it.id]) || 0);
          const totalDelivered = Math.min(it.qty, it.delivered_qty + newlyDelivered);
          deliveredSum += totalDelivered * it.unit_price;
          return {
            ...it,
            delivered_qty: totalDelivered,
            remaining_qty: Math.max(0, it.qty - totalDelivered),
          };
        });
        return {
          ...so,
          items: updatedItems,
          delivered_amount: roundMoney(deliveredSum),
          delivery_order_ref: doNumber,
          status: salesOrderStatus(updatedItems),
        };
      })
    );
  };

  // Point C: Sales Invoice Actions
  const createSalesInvoice = (payload: {
    client_id: string;
    client_name?: string;
    so_ref?: string;
    date: string;
    due_date: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
    notes?: string;
  }) => {
    if (!payload.client_id) throw new Error('Pelanggan wajib dipilih.');
    if (payload.due_date < payload.date) throw new Error('Jatuh tempo tidak boleh sebelum tanggal faktur.');
    const { subtotal, tax, total, revenueByAccount } = priceLines(payload.items, businessPrefs.taxRate);
    const cost = costOfSale(payload.items, products);

    const partner = partners.find((p) => p.id === payload.client_id);
    const resolvedClientName = payload.client_name || partner?.name || 'Pelanggan Enterprise';
    const invNum = nextDocNumber(`${businessPrefs.invoicePrefix || 'INV'}-${payload.date.slice(0, 4)}`, invoices.map((i) => i.number));

    // Post first: a closed period or a bad line rejects the invoice before anything is saved.
    // Dr Piutang, Cr Pendapatan (material 4-1000 / jasa 4-2000), Cr PPN Keluaran.
    createJournalEntry(payload.date, `Faktur Penjualan: ${invNum} - ${resolvedClientName}`, [
      { account_code: '1-1300', debit: total, credit: 0 },
      ...Object.entries(revenueByAccount).map(([account_code, amount]) => ({
        account_code,
        debit: 0,
        credit: amount,
        bu_code: (account_code === '4-2000' ? 'SERVICE' : 'MATERIAL') as BusinessUnit,
      })),
      { account_code: '2-1300', debit: 0, credit: tax },
      // Goods leave stock: Dr HPP, Cr Persediaan.
      { account_code: '5-1000', debit: cost, credit: 0, bu_code: 'MATERIAL' as BusinessUnit },
      { account_code: '1-1400', debit: 0, credit: cost },
    ], 'SALES', invNum);

    const newInvoice: SalesInvoice = {
      id: uid('inv'),
      number: invNum,
      so_ref: payload.so_ref,
      client_id: payload.client_id,
      client_name: resolvedClientName,
      date: payload.date,
      due_date: payload.due_date,
      status: 'UNPAID',
      subtotal,
      tax,
      total,
      paid_amount: 0,
      due_amount: total,
      currency: 'IDR',
      items: payload.items.map((it, idx) => ({
        id: `inv-item-${idx}`,
        ...it,
        total: roundMoney(it.qty * it.unit_price),
      })),
      notes: payload.notes,
      created_at: new Date().toISOString(),
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    pushAudit('CREATE', 'Faktur penjualan', invNum);
    return newInvoice;
  };

  // Bill an SO (fully or partly): the invoice copies its prices, the SO remembers what was billed.
  const invoiceSalesOrder = (orderId: string, qtyMap: Record<string, number>, date: string): { ok: boolean; error?: string; number?: string } => {
    const so = salesOrders.find((item) => item.id === orderId);
    if (!so) return { ok: false, error: 'Sales order tidak ditemukan.' };
    const check = checkSoInvoiceQty(so.items, qtyMap);
    if (check) return { ok: false, error: check };
    const due = new Date(`${date}T00:00:00Z`);
    due.setUTCDate(due.getUTCDate() + (Number(businessPrefs.paymentTermDays) || 0));
    let invoice: SalesInvoice;
    try {
      invoice = createSalesInvoice({
        client_id: so.customer_id,
        client_name: so.customer_name,
        so_ref: so.order_number,
        date,
        due_date: due.toISOString().slice(0, 10),
        items: so.items
          .filter((it) => (Number(qtyMap[it.id]) || 0) > 0)
          .map((it) => ({ name: it.name, sku: it.sku, qty: Number(qtyMap[it.id]), unit_price: it.unit_price, bu: it.bu })),
        notes: `Dari ${so.order_number}`,
      });
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setSalesOrders((prev) => prev.map((item) => {
      if (item.id !== orderId) return item;
      const items = item.items.map((it) => ({ ...it, invoiced_qty: it.invoiced_qty + (Number(qtyMap[it.id]) || 0) }));
      return { ...item, items, status: salesOrderStatus(items) };
    }));
    return { ok: true, number: invoice.number };
  };

  // Payments reduce what is still owed (after credit notes), never more than that.
  const receiveInvoicePayment = (invoiceId: string, amount: number, accountCode = '1-1200', paymentDate = todayIso()): { ok: boolean; error?: string } => {
    const inv = invoices.find((item) => item.id === invoiceId);
    if (!inv) return { ok: false, error: 'Faktur tidak ditemukan.' };
    const check = checkSettlement(amount, inv.due_amount, accountCode);
    if (check) return { ok: false, error: check };
    if (paymentDate < inv.date) return { ok: false, error: 'Tanggal pembayaran tidak boleh sebelum tanggal faktur.' };
    try {
      createJournalEntry(paymentDate, `Penerimaan Pelunasan Faktur ${inv.number}`, [
        { account_code: accountCode, debit: amount, credit: 0 },
        { account_code: '1-1300', debit: 0, credit: amount },
      ], 'SALES', inv.number);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    const newDue = settle(inv.due_amount - amount);
    setInvoices((prev) => prev.map((item) => item.id === invoiceId
      ? { ...item, paid_amount: roundMoney(item.paid_amount + amount), due_amount: newDue, status: newDue === 0 ? 'PAID' as const : 'PARTIALLY' as const }
      : item));
    const foundAcc = coa.find((c) => c.code === accountCode);
    setCashBankTxs((prev) => [{
      id: uid('cb'),
      tx_number: nextDocNumber(`RCV-${paymentDate.slice(0, 7).replace('-', '')}`, prev.map((tx) => tx.tx_number)),
      account_code: accountCode,
      account_name: foundAcc?.name || 'Kas & Bank',
      date: paymentDate,
      type: 'IN',
      category: 'BILL_RECEIVE',
      amount,
      partner_id: inv.client_id,
      partner_name: inv.client_name,
      reference: inv.number,
      description: `Penerimaan pelunasan ${inv.number}`,
      is_reconciled: false,
    }, ...prev]);
    pushAudit('UPDATE', 'Penerimaan piutang', `${inv.number} · ${amount}`);
    return { ok: true };
  };

  // Point B: Pay Purchase Invoice
  const payPurchaseInvoice = (billId: string, amount: number, accountCode = '1-1200', payDate = todayIso()): { ok: boolean; error?: string } => {
    const bill = purchaseInvoices.find((item) => item.id === billId);
    if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan.' };
    const check = checkSettlement(amount, bill.due_amount, accountCode);
    if (check) return { ok: false, error: check };
    if (payDate < bill.date) return { ok: false, error: 'Tanggal pembayaran tidak boleh sebelum tanggal tagihan.' };
    try {
      createJournalEntry(payDate, `Pembayaran Tagihan Pemasok ${bill.number}`, [
        { account_code: '2-1100', debit: amount, credit: 0 },
        { account_code: accountCode, debit: 0, credit: amount },
      ], 'PURCHASE', bill.number);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    const newDue = settle(bill.due_amount - amount);
    setPurchaseInvoices((prev) => prev.map((item) => item.id === billId
      ? { ...item, paid_amount: roundMoney(item.paid_amount + amount), due_amount: newDue, status: newDue === 0 ? 'PAID' as const : 'PARTIALLY' as const }
      : item));
    const foundAcc = coa.find((c) => c.code === accountCode);
    setCashBankTxs((prev) => [{
      id: uid('cb'),
      tx_number: nextDocNumber(`PAY-${payDate.slice(0, 7).replace('-', '')}`, prev.map((tx) => tx.tx_number)),
      account_code: accountCode,
      account_name: foundAcc?.name || 'Kas & Bank',
      date: payDate,
      type: 'OUT',
      category: 'BILL_PAYMENT',
      amount,
      partner_id: bill.vendor_id,
      partner_name: bill.vendor_name,
      reference: bill.number,
      description: `Pembayaran tagihan ${bill.number}`,
      is_reconciled: false,
    }, ...prev]);
    pushAudit('UPDATE', 'Pembayaran utang usaha', `${bill.number} · ${amount}`);
    return { ok: true };
  };

  // Goods receipt (GRN): stock in at PO price, owed to the supplier but not billed yet (PSAK 14).
  const receivePurchaseOrder = (poId: string, qtyMap: Record<string, number>, date: string): { ok: boolean; error?: string; number?: string } => {
    const po = purchaseOrders.find((item) => item.id === poId);
    if (!po) return { ok: false, error: 'Purchase order tidak ditemukan.' };
    if (po.status === 'CANCELLED') return { ok: false, error: 'PO sudah dibatalkan.' };
    const check = checkReceiptQty(po.items, qtyMap);
    if (check) return { ok: false, error: check };
    const value = roundMoney(po.items.reduce((sum, it) => sum + (Number(qtyMap[it.id]) || 0) * it.unit_price, 0));
    const grn = nextDocNumber(`GRN-${date.slice(0, 7).replace('-', '')}`, journals.map((j) => j.source_ref || ''));
    try {
      createJournalEntry(date, `Penerimaan barang ${grn} dari ${po.number} (${po.vendor_name})`, [
        { account_code: '1-1400', debit: value, credit: 0 },
        { account_code: '2-1150', debit: 0, credit: value },
      ], 'PURCHASE', grn);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setPurchaseOrders((prev) => prev.map((item) => {
      if (item.id !== poId) return item;
      const items = item.items.map((it) => ({ ...it, received_qty: (it.received_qty || 0) + (Number(qtyMap[it.id]) || 0) }));
      const complete = items.every((it) => (it.received_qty || 0) >= it.qty);
      return { ...item, items, received_status: complete ? 'COMPLETE' as const : 'PARTIAL' as const, status: complete ? 'RECEIVED' as const : item.status };
    }));
    pushAudit('CREATE', 'Penerimaan barang', `${grn} · ${po.number}`);
    return { ok: true, number: grn };
  };

  // Supplier bill for what was received: clears the receipt accrual, books input VAT, raises the payable.
  const billPurchaseOrder = (poId: string, payload: { number: string; date: string; due_date: string; withTax: boolean }): { ok: boolean; error?: string } => {
    const po = purchaseOrders.find((item) => item.id === poId);
    if (!po) return { ok: false, error: 'Purchase order tidak ditemukan.' };
    if (!payload.number.trim()) return { ok: false, error: 'Nomor tagihan pemasok wajib diisi.' };
    if (purchaseInvoices.some((b) => b.vendor_id === po.vendor_id && b.number === payload.number.trim())) return { ok: false, error: 'Nomor tagihan ini sudah tercatat untuk pemasok yang sama.' };
    if (payload.due_date < payload.date) return { ok: false, error: 'Jatuh tempo tidak boleh sebelum tanggal tagihan.' };
    const { lines, subtotal } = unbilledReceipt(po.items);
    if (!lines.length) return { ok: false, error: 'Belum ada barang diterima yang belum ditagih. Catat penerimaan barang dulu.' };
    const tax = payload.withTax ? roundMoney(subtotal * (Number(businessPrefs.taxRate) || 0) / 100) : 0;
    const total = roundMoney(subtotal + tax);
    try {
      createJournalEntry(payload.date, `Tagihan pemasok ${payload.number.trim()} atas ${po.number}`, [
        { account_code: '2-1150', debit: subtotal, credit: 0 },
        { account_code: '1-1500', debit: tax, credit: 0 },
        { account_code: '2-1100', debit: 0, credit: total },
      ], 'PURCHASE', payload.number.trim());
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    const bill: PurchaseInvoice = {
      id: uid('pi'),
      number: payload.number.trim(),
      vendor_id: po.vendor_id,
      vendor_name: po.vendor_name,
      po_ref: po.number,
      date: payload.date,
      due_date: payload.due_date,
      status: 'UNPAID',
      subtotal,
      tax,
      total,
      paid_amount: 0,
      due_amount: total,
      currency: 'IDR',
      items: lines.map((it) => ({ id: it.id, name: it.name, sku: it.sku, qty: it.billQty, unit_price: it.unit_price, total: roundMoney(it.billQty * it.unit_price), bu: it.bu })),
      created_at: new Date().toISOString(),
      from_receipt: true,
    };
    setPurchaseInvoices((prev) => [bill, ...prev]);
    setPurchaseOrders((prev) => prev.map((item) => {
      if (item.id !== poId) return item;
      const items = item.items.map((it) => ({ ...it, billed_qty: it.received_qty || 0 }));
      return { ...item, items, status: items.every((it) => (it.billed_qty || 0) >= it.qty) ? 'BILLED' as const : item.status };
    }));
    pushAudit('CREATE', 'Tagihan pemasok', `${bill.number} · ${po.number}`);
    return { ok: true };
  };

  // Bill without a PO (rent, utilities, services): expense or asset account chosen by the user.
  const createDirectBill = (payload: { vendor_id: string; number: string; date: string; due_date: string; account_code: string; amount: number; withTax: boolean; description: string }): { ok: boolean; error?: string } => {
    const vendor = partners.find((p) => p.id === payload.vendor_id && p.type === 'VENDOR');
    if (!vendor) return { ok: false, error: 'Pilih pemasok.' };
    if (!payload.number.trim()) return { ok: false, error: 'Nomor tagihan pemasok wajib diisi.' };
    if (purchaseInvoices.some((b) => b.vendor_id === vendor.id && b.number === payload.number.trim())) return { ok: false, error: 'Nomor tagihan ini sudah tercatat untuk pemasok yang sama.' };
    if (!(payload.amount > 0)) return { ok: false, error: 'Nilai tagihan harus lebih dari nol.' };
    if (payload.due_date < payload.date) return { ok: false, error: 'Jatuh tempo tidak boleh sebelum tanggal tagihan.' };
    if (payload.account_code === '2-1100' || CASH_ACCOUNT.test(payload.account_code)) return { ok: false, error: 'Pilih akun beban atau aset, bukan hutang atau kas.' };
    const subtotal = roundMoney(payload.amount);
    const tax = payload.withTax ? roundMoney(subtotal * (Number(businessPrefs.taxRate) || 0) / 100) : 0;
    const total = roundMoney(subtotal + tax);
    try {
      createJournalEntry(payload.date, `Tagihan pemasok ${payload.number.trim()}: ${payload.description}`, [
        { account_code: payload.account_code, debit: subtotal, credit: 0 },
        { account_code: '1-1500', debit: tax, credit: 0 },
        { account_code: '2-1100', debit: 0, credit: total },
      ], 'PURCHASE', payload.number.trim());
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setPurchaseInvoices((prev) => [{
      id: uid('pi'),
      number: payload.number.trim(),
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      date: payload.date,
      due_date: payload.due_date,
      status: 'UNPAID',
      subtotal,
      tax,
      total,
      paid_amount: 0,
      due_amount: total,
      currency: 'IDR',
      items: [{ id: 'pii-0', name: payload.description || 'Tagihan', sku: '', qty: 1, unit_price: subtotal, total: subtotal, bu: 'COMMON' }],
      created_at: new Date().toISOString(),
    }, ...prev]);
    pushAudit('CREATE', 'Tagihan pemasok', payload.number.trim());
    return { ok: true };
  };

  // F-07: post the swapped lines, then mark the originals reversed (nothing is deleted).
  const postReversal = (originals: JournalEntry[], date: string, reason: string) => {
    originals.forEach((j) => createJournalEntry(date, `Balik ${j.journal_number}: ${reason.trim()}`, reversalLines(j.lines), 'REVERSAL', j.journal_number));
    const ids = new Set(originals.map((j) => j.id));
    setJournals((prev) => prev.map((j) => (ids.has(j.id) ? { ...j, is_reversed: true } : j)));
  };

  const reverseJournal = (journalId: string, reason: string, date = todayIso()): { ok: boolean; error?: string } => {
    const journal = journals.find((j) => j.id === journalId);
    const check = journalReversalCheck(journal, date) || (!reason.trim() ? 'Alasan pembalikan wajib diisi.' : null);
    if (check) return { ok: false, error: check };
    try {
      postReversal([journal!], date, reason);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    pushAudit('UPDATE', 'Jurnal balik', `${journal!.journal_number} · ${reason.trim()}`);
    return { ok: true };
  };

  const cancelSalesInvoice = (invoiceId: string, reason: string, date = todayIso()): { ok: boolean; error?: string } => {
    const inv = invoices.find((item) => item.id === invoiceId);
    if (!inv) return { ok: false, error: 'Faktur tidak ditemukan.' };
    const check = cancelDocCheck(inv, reason);
    if (check) return { ok: false, error: check };
    if (date < inv.date) return { ok: false, error: 'Tanggal pembatalan tidak boleh sebelum tanggal faktur.' };
    const posted = journals.filter((j) => j.source_type === 'SALES' && j.source_ref === inv.number && !j.is_reversed);
    try {
      postReversal(posted, date, `batal faktur ${inv.number}, ${reason}`);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setInvoices((prev) => prev.map((item) => (item.id === invoiceId
      ? { ...item, status: 'CANCELLED' as const, due_amount: 0, notes: [item.notes, `Dibatalkan ${date}: ${reason.trim()}`].filter(Boolean).join(' · ') }
      : item)));
    if (inv.so_ref) {
      // Free the quantities again on the sales order (lines matched by SKU, then name).
      setSalesOrders((prev) => prev.map((so) => {
        if (so.order_number !== inv.so_ref) return so;
        const items = so.items.map((it) => {
          const billed = inv.items.filter((line) => (line.sku ? line.sku === it.sku : line.name === it.name)).reduce((sum, line) => sum + line.qty, 0);
          return billed ? { ...it, invoiced_qty: Math.max(0, it.invoiced_qty - billed) } : it;
        });
        return { ...so, items, status: salesOrderStatus(items) };
      }));
    }
    pushAudit('UPDATE', 'Batal faktur', `${inv.number} · ${reason.trim()}`);
    return { ok: true };
  };

  const cancelPurchaseBill = (billId: string, reason: string, date = todayIso()): { ok: boolean; error?: string } => {
    const bill = purchaseInvoices.find((item) => item.id === billId);
    if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan.' };
    const check = cancelDocCheck(bill, reason);
    if (check) return { ok: false, error: check };
    if (date < bill.date) return { ok: false, error: 'Tanggal pembatalan tidak boleh sebelum tanggal tagihan.' };
    // Bill numbers are unique per supplier only, so match the payable amount too.
    const posted = journals.filter((j) => j.source_type === 'PURCHASE' && j.source_ref === bill.number && !j.is_reversed
      && j.lines.some((l) => l.account_code === '2-1100' && Math.abs(l.credit - bill.total) < 0.01));
    try {
      postReversal(posted.slice(0, 1), date, `batal tagihan ${bill.number}, ${reason}`);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    setPurchaseInvoices((prev) => prev.map((item) => (item.id === billId ? { ...item, status: 'CANCELLED' as const, due_amount: 0 } : item)));
    if (bill.po_ref && bill.from_receipt) {
      setPurchaseOrders((prev) => prev.map((po) => {
        if (po.number !== bill.po_ref) return po;
        const items = po.items.map((it) => {
          const line = bill.items.find((b) => b.id === it.id);
          return line ? { ...it, billed_qty: Math.max(0, (it.billed_qty || 0) - line.qty) } : it;
        });
        return { ...po, items, status: po.status === 'BILLED' ? 'RECEIVED' as const : po.status };
      }));
    }
    pushAudit('UPDATE', 'Batal tagihan pemasok', `${bill.number} · ${reason.trim()}`);
    return { ok: true };
  };

  // Point E: Cash & Bank Actions
  const createCashBankTransaction = (payload: {
    type: 'IN' | 'OUT';
    account_code: string;
    offset_account_code: string;
    category?: CashBankTransaction['category'];
    date: string;
    amount: number;
    partner_name?: string;
    reference?: string;
    description: string;
    bu_code?: BusinessUnit;
  }) => {
    if (!CASH_ACCOUNT.test(payload.account_code)) throw new Error('Pilih akun kas atau bank.');
    if (!(payload.amount > 0)) throw new Error('Nominal harus lebih dari nol.');
    if (payload.offset_account_code === payload.account_code) throw new Error('Akun lawan tidak boleh sama dengan akun kas/bank.');
    const acc = coa.find((c) => c.code === payload.account_code);
    const txNum = nextDocNumber(`CB-${payload.date.slice(0, 7).replace('-', '')}`, cashBankTxs.map((tx) => tx.tx_number));

    // Journal first: if the period is closed nothing is written to the cash book.
    const lines = payload.type === 'OUT'
      ? [
          { account_code: payload.offset_account_code, debit: payload.amount, credit: 0, bu_code: payload.bu_code || 'COMMON' as BusinessUnit },
          { account_code: payload.account_code, debit: 0, credit: payload.amount },
        ]
      : [
          { account_code: payload.account_code, debit: payload.amount, credit: 0 },
          { account_code: payload.offset_account_code, debit: 0, credit: payload.amount, bu_code: payload.bu_code || 'COMMON' as BusinessUnit },
        ];
    createJournalEntry(payload.date, `${txNum}: ${payload.description}`, lines, 'CASH_BANK', txNum);

    const newTx: CashBankTransaction = {
      id: uid('cb'),
      tx_number: txNum,
      account_code: payload.account_code,
      account_name: acc?.name || 'Kas / Bank',
      date: payload.date,
      type: payload.type,
      category: payload.category || 'OPERATIONAL',
      amount: payload.amount,
      partner_name: payload.partner_name,
      reference: payload.reference,
      description: payload.description,
      is_reconciled: false,
    };
    setCashBankTxs((prev) => [newTx, ...prev]);
    pushAudit('CREATE', 'Kas dan bank', txNum);
    return newTx;
  };

  // Point F: Procurement Requisition & Work Order Actions
  const createPurchaseRequisition = (payload: {
    requester_name: string;
    department: string;
    date: string;
    justification?: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
  }) => {
    if (!payload.requester_name.trim()) throw new Error('Nama pemohon wajib diisi.');
    if (payload.items.some((it) => !(it.unit_price > 0))) throw new Error('Perkiraan harga satuan harus lebih dari nol.');
    const { subtotal: total } = priceLines(payload.items, 0);
    const prNum = nextDocNumber(`PR-${payload.date.slice(0, 4)}`, purchaseRequisitions.map((pr) => pr.pr_number));
    const newPr: PurchaseRequisition = {
      id: `pr-${Date.now()}`,
      pr_number: prNum,
      requester_name: payload.requester_name,
      department: payload.department,
      date: payload.date,
      status: 'SUBMITTED',
      total,
      justification: payload.justification,
      items: payload.items.map((it, idx) => ({
        id: `pri-${idx}`,
        ...it,
        total: it.qty * it.unit_price,
      })),
    };
    setPurchaseRequisitions((prev) => [newPr, ...prev]);
    return newPr;
  };

  // Journal templates: balanced account patterns the user saves and reuses.
  const saveJournalTemplate = (tpl: Omit<JournalTemplate, 'id'> & { id?: string }) => {
    const lines = tpl.lines.filter((l) => l.code && (l.debit > 0 || l.credit > 0));
    const debit = roundMoney(lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0));
    const credit = roundMoney(lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0));
    if (!tpl.name.trim()) return { ok: false, error: 'Nama template wajib diisi.' };
    if (lines.length < 2) return { ok: false, error: 'Template butuh minimal dua baris akun.' };
    if (Math.abs(debit - credit) > 0.004) return { ok: false, error: 'Template tidak seimbang: total debit harus sama dengan total kredit.' };
    const unknown = lines.find((l) => !coa.some((a) => a.code === l.code));
    if (unknown) return { ok: false, error: `Akun ${unknown.code} tidak ada di bagan akun.` };
    const header = lines.find((l) => { const acc = coa.find((a) => a.code === l.code); return acc ? isHeaderAccount(acc, coa) : false; });
    if (header) return { ok: false, error: `Akun ${header.code} adalah akun induk dan tidak bisa diposting.` };
    const saved: JournalTemplate = { id: tpl.id || uid('tpl'), name: tpl.name.trim(), desc: tpl.desc.trim(), lines };
    setJournalTemplates((prev) => (tpl.id ? prev.map((item) => (item.id === tpl.id ? saved : item)) : [...prev, saved]));
    pushAudit(tpl.id ? 'UPDATE' : 'CREATE', 'Template jurnal', saved.name);
    return { ok: true };
  };

  const deleteJournalTemplate = (id: string) => {
    setJournalTemplates((prev) => prev.filter((item) => item.id !== id));
    setRecurringJournals((prev) => prev.map((item) => (item.template_id === id ? { ...item, active: false } : item)));
    pushAudit('DELETE', 'Template jurnal', id);
  };

  const scheduleRecurringJournal = (templateId: string, firstRun: string) => {
    const tpl = journalTemplates.find((item) => item.id === templateId);
    if (!tpl) return { ok: false, error: 'Template tidak ditemukan.' };
    if (!firstRun) return { ok: false, error: 'Tanggal posting pertama wajib diisi.' };
    const number = nextDocNumber(`REC-${firstRun.slice(0, 4)}`, recurringJournals.map((item) => item.number));
    setRecurringJournals((prev) => [{ id: uid('rec'), number, template_id: tpl.id, title: tpl.name, next_run: firstRun, day: Number(firstRun.slice(8, 10)), active: true }, ...prev]);
    pushAudit('CREATE', 'Jurnal berulang', `${number} · ${tpl.name}`);
    return { ok: true, number };
  };

  const stopRecurringJournal = (id: string) => {
    setRecurringJournals((prev) => prev.map((item) => (item.id === id ? { ...item, active: false } : item)));
    pushAudit('UPDATE', 'Jurnal berulang', `${id} dihentikan`);
  };

  // Post every run that is due up to `today`, then move each schedule to its next date. A failed posting
  // (closed period, missing account) stops that schedule at the failed date so nothing is skipped silently.
  const runRecurringJournals = (today: string) => {
    const posted: string[] = [];
    const errors: string[] = [];
    const updates: Record<string, Partial<RecurringJournal>> = {};
    recurringJournals.forEach((schedule) => {
      const tpl = journalTemplates.find((item) => item.id === schedule.template_id);
      const runs = dueRecurringRuns(schedule, today);
      if (!tpl || runs.length === 0) return;
      const day = schedule.day || Number(schedule.next_run.slice(8, 10));
      for (const date of runs) {
        try {
          createJournalEntry(date, `${schedule.number} ${tpl.name}`, tpl.lines.map((l) => ({
            account_code: l.code, bu_code: 'COMMON' as BusinessUnit, debit: l.debit, credit: l.credit, memo: tpl.name,
          })), 'GENERAL', schedule.number, true);
        } catch (err) {
          errors.push(`${schedule.number} ${date}: ${(err as Error).message}`);
          break;
        }
        posted.push(`${schedule.number} ${date}`);
        updates[schedule.id] = { last_run: date, next_run: addMonth(date, day) };
      }
    });
    if (Object.keys(updates).length > 0)
      setRecurringJournals((prev) => prev.map((item) => (updates[item.id] ? { ...item, ...updates[item.id] } : item)));
    return { posted, errors };
  };

  const decidePurchaseRequisition = (prId: string, approve: boolean, note: string) => {
    const pr = purchaseRequisitions.find((item) => item.id === prId);
    const actor = actorRef.current;
    const error = prDecisionCheck(pr, actor.role, businessPrefs.approvalLimit);
    if (error || !pr) return { ok: false, error: error || 'Permintaan pembelian tidak ditemukan.' };
    if (!approve && !note.trim()) return { ok: false, error: 'Alasan penolakan wajib diisi.' };
    const status = approve ? 'APPROVED' as const : 'REJECTED' as const;
    setPurchaseRequisitions((prev) => prev.map((item) => (item.id === prId
      ? { ...item, status, decided_by: actor.name || actor.username, decision_note: note.trim() || undefined }
      : item)));
    pushAudit('UPDATE', 'Permintaan pembelian', `${pr.pr_number} · ${approve ? 'disetujui' : 'ditolak'}`);
    return { ok: true };
  };

  // Approved requisition -> purchase order (Odoo: RFQ confirmed). Lines are copied with nothing received or billed yet.
  const createPoFromRequisition = (prId: string, payload: { vendor_id: string; date: string; expected_date: string; withTax: boolean }) => {
    const pr = purchaseRequisitions.find((item) => item.id === prId);
    if (!pr) return { ok: false, error: 'Permintaan pembelian tidak ditemukan.' };
    if (pr.status !== 'APPROVED') return { ok: false, error: 'Purchase order hanya dibuat dari permintaan yang sudah disetujui.' };
    const vendor = partners.find((p) => p.id === payload.vendor_id && p.type === 'VENDOR');
    if (!vendor) return { ok: false, error: 'Pemasok wajib dipilih.' };
    if (!payload.date || !payload.expected_date || payload.expected_date < payload.date)
      return { ok: false, error: 'Tanggal rencana terima tidak boleh sebelum tanggal PO.' };
    let priced;
    try {
      priced = priceLines(pr.items, payload.withTax ? businessPrefs.taxRate : 0);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    const number = nextDocNumber(`PO-${payload.date.slice(0, 4)}`, purchaseOrders.map((po) => po.number));
    const po: PurchaseOrder = {
      id: uid('po'),
      number,
      pr_ref: pr.pr_number,
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      date: payload.date,
      expected_date: payload.expected_date,
      status: 'ORDERED',
      subtotal: priced.subtotal,
      tax: priced.tax,
      total: priced.total,
      received_status: 'PENDING',
      items: pr.items.map((it) => ({ ...it, id: uid('poi'), total: roundMoney(it.qty * it.unit_price), received_qty: 0, billed_qty: 0 })),
    };
    setPurchaseOrders((prev) => [po, ...prev]);
    setPurchaseRequisitions((prev) => prev.map((item) => (item.id === prId ? { ...item, status: 'PO_GENERATED' as const, po_ref: number } : item)));
    pushAudit('CREATE', 'Purchase order', `${number} dari ${pr.pr_number}`);
    return { ok: true, number };
  };

  const createWorkOrder = (payload: {
    title: string;
    contractor_name: string;
    date: string;
    deadline: string;
    amount: number;
    description: string;
  }) => {
    if (!payload.title.trim()) throw new Error('Judul pekerjaan wajib diisi.');
    if (!payload.contractor_name.trim()) throw new Error('Kontraktor wajib dipilih.');
    if (!(payload.amount > 0)) throw new Error('Nilai kontrak harus lebih dari nol.');
    if (payload.deadline < payload.date) throw new Error('Batas waktu tidak boleh sebelum tanggal mulai.');
    const woNum = nextDocNumber(`WO-${payload.date.slice(0, 4)}`, workOrders.map((wo) => wo.wo_number));
    const newWo: WorkOrder = {
      id: `wo-${Date.now()}`,
      wo_number: woNum,
      title: payload.title,
      contractor_name: payload.contractor_name,
      date: payload.date,
      deadline: payload.deadline,
      status: 'PLANNED',
      amount: payload.amount,
      description: payload.description,
    };
    setWorkOrders((prev) => [newWo, ...prev]);
    return newWo;
  };

  // Database Tools: Export SQL Dump & Backup
  const downloadDatabaseSql = () => {
    const sqlContent = generateHybridSqlDump({
      coa,
      periods,
      partners,
      invoices,
      quotes,
      salesOrders,
      purchaseOrders,
      purchaseInvoices,
      journals,
      cashBankTxs,
      cashAdvances,
      budgets,
      products,
      stockAdjustments,
    });
    const blob = new Blob([sqlContent], { type: 'application/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HYBRID_ERP_${CURRENT_COMPANY.id}_${todayIso()}.sql`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadJsonBackup = () => {
    const backupState = {
      company: CURRENT_COMPANY,
      exportedAt: new Date().toISOString(),
      coa,
      periods,
      partners,
      invoices,
      quotes,
      salesOrders,
      purchaseRequisitions,
      workOrders,
      purchaseOrders,
      purchaseInvoices,
      journals,
      cashBankTxs,
      cashAdvances,
      bankReconciliations,
      budgets,
      products,
      stockAdjustments,
      fixedAssets,
      fxItems,
      journalTemplates,
      recurringJournals,
      glassStyle,
      fontSize,
      language,
      dateFormat,
      isDarkMode,
      canvasMode,
      glassLevel,
    };
    const jsonStr = JSON.stringify(backupState, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HYBRID_ERP_BACKUP_${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const restoreFromJson = (jsonStr: string) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.coa) setCoa(data.coa);
      if (data.invoices) setInvoices(data.invoices);
      if (data.quotes) setQuotes(data.quotes);
      if (data.salesOrders) setSalesOrders(data.salesOrders);
      if (data.purchaseOrders) setPurchaseOrders(data.purchaseOrders);
      if (data.purchaseInvoices) setPurchaseInvoices(data.purchaseInvoices);
      if (data.journals) setJournals(data.journals);
      if (data.cashBankTxs) setCashBankTxs(data.cashBankTxs);
      if (data.partners) setPartners(data.partners);
      if (Array.isArray(data.periods)) setPeriods(data.periods);
      if (Array.isArray(data.purchaseRequisitions)) setPurchaseRequisitions(data.purchaseRequisitions);
      if (Array.isArray(data.workOrders)) setWorkOrders(data.workOrders);
      if (Array.isArray(data.cashAdvances)) setCashAdvances(data.cashAdvances);
      if (Array.isArray(data.bankReconciliations)) setBankReconciliations(data.bankReconciliations);
      if (Array.isArray(data.budgets)) setBudgets(data.budgets);
      if (Array.isArray(data.fixedAssets)) setFixedAssets(data.fixedAssets);
      if (Array.isArray(data.fxItems)) setFxItems(data.fxItems);
      if (Array.isArray(data.journalTemplates)) setJournalTemplates(data.journalTemplates);
      if (Array.isArray(data.recurringJournals)) setRecurringJournals(data.recurringJournals);
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.stockAdjustments)) setStockAdjustments(data.stockAdjustments);
      if (data.glassStyle) setGlassStyle(data.glassStyle);
      if (data.fontSize) setFontSize(data.fontSize);
      if (data.language) setLanguage(data.language);
      if (data.dateFormat) setDateFormat(data.dateFormat);
      if (typeof data.isDarkMode === 'boolean') setIsDarkMode(data.isDarkMode);
      if (data.canvasMode === 'studio' || data.canvasMode === 'liquid') setCanvasMode(data.canvasMode);
      if (typeof data.glassLevel === 'number') setGlassLevel(Math.min(100, Math.max(1, data.glassLevel)));
      return true;
    } catch {
      return false;
    }
  };

  const resetToFactoryDefaults = () => {
    setCoa(initialCoa);
    setPeriods(initialPeriods);
    setPartners(initialPartners);
    setInvoices(initialInvoices);
    setQuotes(initialQuotes);
    setSalesOrders(initialSalesOrders);
    setPurchaseRequisitions(initialPurchaseRequisitions);
    setWorkOrders(initialWorkOrders);
    setPurchaseOrders(initialPurchaseOrders);
    setPurchaseInvoices(initialPurchaseInvoices);
    setCashBankTxs(initialCashBankTxs);
    setCashAdvances(initialCashAdvances);
    setBankReconciliations(initialBankReconciliations);
    setBudgets(initialBudgets);
    setJournals(initialJournals);
    setProducts(deriveCatalog({
      invoices: initialInvoices,
      quotes: initialQuotes,
      salesOrders: initialSalesOrders,
      purchaseRequisitions: initialPurchaseRequisitions,
      purchaseOrders: initialPurchaseOrders,
      purchaseInvoices: initialPurchaseInvoices,
    }));
    setStockAdjustments([]);
    setJournalTemplates([]);
    setRecurringJournals([]);
  };

  const catalogSources = {
    invoices,
    quotes,
    salesOrders,
    purchaseRequisitions,
    purchaseOrders,
    purchaseInvoices,
  };

  const saveProduct = (draft: CatalogProduct): { ok: boolean; error?: string } => {
    const sku = draft.sku.trim();
    if (!draft.name.trim()) return { ok: false, error: 'Nama produk wajib diisi.' };
    if (!sku) return { ok: false, error: 'SKU wajib diisi.' };
    const duplicate = products.some(
      (item) => item.id !== draft.id && item.sku.trim().toUpperCase() === sku.toUpperCase(),
    );
    if (duplicate) return { ok: false, error: 'SKU sudah dipakai produk lain.' };
    const next: CatalogProduct = { ...draft, sku, name: draft.name.trim(), purchase_price: Number(draft.purchase_price) || 0, sell_price: Number(draft.sell_price) || 0, min_stock: Number(draft.min_stock) || 0 };
    setProducts((prev) => {
      const exists = prev.some((item) => item.id === next.id);
      return exists ? prev.map((item) => (item.id === next.id ? next : item)) : [next, ...prev];
    });
    pushAudit(products.some((item) => item.id === next.id) ? 'UPDATE' : 'CREATE', 'Barang dan jasa', `${next.sku} · ${next.name}`);
    return { ok: true };
  };

  const setProductStatus = (id: string, status: 'ACTIVE' | 'INACTIVE') => {
    setProducts((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    pushAudit('UPDATE', 'Status barang', `${id} · ${status}`);
  };

  const deleteProduct = (id: string): { ok: boolean; error?: string } => {
    const product = products.find((item) => item.id === id);
    if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };
    if (skuIsReferenced(product.sku, catalogSources)) {
      return { ok: false, error: 'Produk masih dipakai transaksi. Nonaktifkan saja agar riwayat keuangan tetap utuh.' };
    }
    setProducts((prev) => prev.filter((item) => item.id !== id));
    setStockAdjustments((prev) => prev.filter((row) => row.sku.trim().toUpperCase() !== product.sku.trim().toUpperCase()));
    pushAudit('DELETE', 'Barang dan jasa', product.sku);
    return { ok: true };
  };

  const adjustStock = (sku: string, qtyDelta: number, reason: string): { ok: boolean; error?: string } => {
    const product = products.find((item) => item.sku.trim().toUpperCase() === sku.trim().toUpperCase());
    if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };
    if (product.item_type === 'SERVICE') return { ok: false, error: 'Jasa tidak memiliki stok.' };
    if (!reason.trim()) return { ok: false, error: 'Alasan penyesuaian wajib diisi.' };
    if (!Number.isFinite(qtyDelta) || qtyDelta === 0) return { ok: false, error: 'Jumlah penyesuaian tidak boleh nol.' };
    const date = todayIso();
    // Value the quantity change at cost: Dr/Cr Persediaan against Selisih Persediaan.
    const value = roundMoney(Math.abs(qtyDelta) * (Number(product.purchase_price) || 0));
    if (value > 0) {
      try {
        createJournalEntry(date, `Penyesuaian stok ${product.sku}: ${reason.trim()}`, qtyDelta > 0
          ? [{ account_code: '1-1400', debit: value, credit: 0 }, { account_code: '5-1900', debit: 0, credit: value }]
          : [{ account_code: '5-1900', debit: value, credit: 0 }, { account_code: '1-1400', debit: 0, credit: value }],
        'GENERAL', product.sku);
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }
    const row: StockAdjustment = {
      id: uid('adj'),
      sku: product.sku,
      qty_delta: qtyDelta,
      reason: reason.trim(),
      date,
      created_at: new Date().toISOString(),
    };
    setStockAdjustments((prev) => [row, ...prev]);
    pushAudit('UPDATE', 'Penyesuaian persediaan', `${product.sku} · ${qtyDelta}`);
    return { ok: true };
  };

  const saveAccount = (account: AppAccount): { ok: boolean; error?: string } => {
    if (!account.username || !account.password || !account.name) return { ok: false, error: 'Nama, username, dan kata sandi wajib diisi.' };
    if (accounts.some((item) => item.username === account.username && item.id !== account.id)) {
      return { ok: false, error: 'Username sudah dipakai.' };
    }
    const next = { ...account, recoveryKey: account.recoveryKey || recoveryKeyFor(account.username) };
    setAccounts((prev) => prev.some((item) => item.id === next.id) ? prev.map((item) => item.id === next.id ? next : item) : [...prev, next]);
    pushAudit(accounts.some((item) => item.id === account.id) ? 'UPDATE' : 'CREATE', 'Akun pengguna', account.username);
    return { ok: true };
  };

  const requestPasswordReset = (username: string, recoveryKey: string) => {
    const account = accounts.find((item) => item.username.toLowerCase() === username.trim().toLowerCase() && item.active);
    if (!account) return { ok: false, error: 'Akun tidak ditemukan.' };
    const expected = account.recoveryKey || recoveryKeyFor(account.username);
    if (recoveryKey.trim().toUpperCase() !== expected.toUpperCase()) return { ok: false, error: 'Kunci pemulihan tidak cocok.' };
    setPasswordResets((prev) => prev.some((item) => item.username === account.username && item.status === 'OPEN')
      ? prev
      : [{ id: `reset-${account.username}`, username: account.username, name: account.name, at: new Date().toISOString(), status: 'OPEN' as const }, ...prev]);
    return { ok: true };
  };

  const resetPasswordToDefault = (username: string) => {
    const account = accounts.find((item) => item.username === username);
    if (!account) return { ok: false, error: 'Akun tidak ditemukan.' };
    setAccounts((prev) => prev.map((item) => item.id === account.id
      ? { ...item, password: item.username }
      : item));
    setPasswordResets((prev) => prev.map((item) => item.username === account.username ? { ...item, status: 'DONE' as const } : item));
    pushAudit('UPDATE', 'Reset kata sandi', account.username);
    return { ok: true };
  };

  const setAccountActive = (id: string, active: boolean) => {
    setAccounts((prev) => prev.map((item) => item.id === id ? { ...item, active } : item));
  };

  const saveRoleAccess = (role: AppRole, modules: string[]) => {
    const next = role === 'superadmin' && !modules.includes('access') ? [...modules, 'access'] : modules;
    setRoleAccess((prev) => ({ ...prev, [role]: next }));
  };

  const markChannelRead = (id: string) => {
    setChannelMessages((prev) => prev.map((item) => item.id === id ? { ...item, read: true } : item));
  };

  // Backward compatibility alias for activeTab -> activeModule
  const activeTab = activeModule;
  const setActiveTab = (tab: any) => setActiveModule(tab);

  return {
    // Navigation
    activeModule,
    setActiveModule,
    activeSubmenu,
    setActiveSubmenu,
    activeTab,
    setActiveTab,

    // Settings & Master
    currencySymbol,
    setCurrencySymbol,
    activePeriodId,
    setActivePeriodId: (id: string) => {
      setActivePeriodId(id);
      pushAudit('UPDATE', 'Periode fiskal', periods.find((item) => item.id === id)?.name || id);
    },
    activePeriod,
    setBranding: (next: BrandingSettings) => {
      setBranding(next);
      pushAudit('UPDATE', 'Identitas perusahaan', next.appName);
    },
    setBusinessPrefs: (next: BusinessPrefs) => {
      setBusinessPrefs(next);
      pushAudit('UPDATE', 'Parameter bisnis', `Pajak ${next.taxRate}% · ${next.invoicePrefix}`);
    },
    setWorkflowPrefs: (next: WorkflowPrefs) => {
      setWorkflowPrefs(next);
      pushAudit('UPDATE', 'Alur persetujuan', next.approvalSteps);
    },
    setGlassStyle: (style: 'frosted' | 'crystal' | 'deep') => {
      setGlassStyle(style);
      pushAudit('UPDATE', 'Tampilan', style === 'crystal' ? 'Kristal' : style === 'deep' ? 'Pekat' : 'Buram');
    },

    // Auto-Save Status
    autoSaveStatus,
    lastAutoSavedAt,

    // Liquid Glass UI Personalization
    glassStyle,
    fontSize,
    setFontSize,
    language,
    setLanguage,
    dateFormat,
    setDateFormat,
    isDarkMode,
    setIsDarkMode,
    canvasMode,
    setCanvasMode,
    glassLevel,
    setGlassLevel,
    accounts,
    passwordResets,
    saveAccount,
    requestPasswordReset,
    resetPasswordToDefault,
    setAccountActive,
    roleAccess,
    saveRoleAccess,
    branding,
    enabledModules,
    setEnabledModules,
    businessPrefs,
    workflowPrefs,
    waGroups,
    channelMessages,
    markChannelRead,
    auditLog,
    setAuditActor,
    storageError,
    dismissStorageError: () => setStorageError(null),

    // Data Collections
    coa,
    periods,
    partners,
    invoices,
    quotes,
    salesOrders,
    purchaseRequisitions,
    workOrders,
    purchaseOrders,
    purchaseInvoices,
    journals,
    cashBankTxs,
    cashAdvances,
    bankReconciliations,
    budgets,
    products,
    stockAdjustments,
    fixedAssets,
    fxItems,
    journalTemplates,
    recurringJournals,

    // Analytics & Stats
    dashboardStats,
    agingAR,
    agingAP,

    // Operations / Mutations
    createJournalEntry,
    closePeriod,
    reopenPeriod,
    addNextPeriod,
    postApDebitNote,
    postArCreditNote,
    revalueFx,
    runDepreciation,
    writeOffAsset,
    addFixedAsset,
    toggleReconcile,
    createSalesOrder,
    deliverSalesOrder,
    createSalesInvoice,
    invoiceSalesOrder,
    receiveInvoicePayment,
    payPurchaseInvoice,
    receivePurchaseOrder,
    billPurchaseOrder,
    createDirectBill,
    reverseJournal,
    cancelSalesInvoice,
    cancelPurchaseBill,
    createCashBankTransaction,
    createPurchaseRequisition,
    decidePurchaseRequisition,
    createPoFromRequisition,
    saveJournalTemplate,
    deleteJournalTemplate,
    scheduleRecurringJournal,
    stopRecurringJournal,
    runRecurringJournals,
    createWorkOrder,
    saveProduct,
    setProductStatus,
    deleteProduct,
    adjustStock,

    // Database Actions
    downloadDatabaseSql,
    downloadJsonBackup,
    restoreFromJson,
    resetToFactoryDefaults,
  };
}
