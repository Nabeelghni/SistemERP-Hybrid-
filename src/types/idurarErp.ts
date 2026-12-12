export type BusinessUnit = 'MATERIAL' | 'SERVICE' | 'COMMON';

export interface AgingBucket {
  current: number;
  days30: number;
  days60: number;
  days90: number;
  days90Plus: number;
}

export interface ScannedDocumentResult {
  doc_type: 'PURCHASE_INVOICE' | 'EXPENSE_RECEIPT' | 'SALES_INVOICE';
  doc_number: string;
  date: string;
  entity_name: string;
  subtotal: number;
  tax: number;
  total: number;
  suggested_bu: BusinessUnit;
  suggested_account_code: string;
  items: { description: string; qty: number; unit_price: number; total: number }[];
  raw_text?: string;
  confidence?: number;
}

export type AccountCategory =
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'COGS'
  | 'EXPENSE';

export interface ChartOfAccount {
  code: string;
  name: string;
  category: AccountCategory;
  normal_balance: 'DEBIT' | 'CREDIT';
  requires_bu: boolean;
  level: number;
  balance: number;
  parent_code?: string;
  division?: string;
  department?: string;
}

export interface JournalLine {
  id: string;
  account_code: string;
  account_name: string;
  bu_code?: BusinessUnit;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  journal_number: string;
  date: string;
  period_id: string;
  source_type: 'SALES' | 'PURCHASE' | 'CASH_BANK' | 'GENERAL' | 'REVERSAL' | 'DEPRECIATION';
  source_ref?: string;
  description: string;
  lines: JournalLine[];
  total_debit: number;
  total_credit: number;
  is_posted: boolean;
  is_reversed: boolean;
  is_recurring?: boolean;
  recurring_schedule?: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  division?: string;
  department?: string;
  created_at: string;
}

export interface FixedAsset {
  id: string;
  code: string;
  name: string;
  location: string;
  division: string;
  method: 'STRAIGHT_LINE' | 'DECLINING';
  cost: number;
  salvage: number;
  usefulLifeMonths: number;
  acquired_date: string;
  accum_depreciation: number;
  status: 'ACTIVE' | 'WRITTEN_OFF';
  asset_account: string;
  accum_account: string;
  expense_account: string;
}

export interface FxOpenItem {
  id: string;
  side: 'AR' | 'AP';
  number: string;
  partner: string;
  currency: string;
  foreignAmount: number;
  bookRate: number;
  account_code: string;
}

export interface FiscalPeriod {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: 'OPEN' | 'CLOSED';
}

export type InvoiceStatus = 'DRAFT' | 'PENDING' | 'UNPAID' | 'OVERDUE' | 'PARTIALLY' | 'PAID' | 'CANCELLED';
export type QuoteStatus = 'DRAFT' | 'PENDING' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
export type SalesOrderStatus = 'DRAFT' | 'CONFIRMED' | 'PARTIALLY_DELIVERED' | 'DELIVERED' | 'BILLED' | 'CLOSED';

export interface InvoiceItem {
  id: string;
  name: string;
  sku: string;
  qty: number;
  unit_price: number;
  total: number;
  bu: BusinessUnit;
  received_qty?: number; // purchase order lines: quantity received into stock (GRN)
  billed_qty?: number; // purchase order lines: quantity already on a supplier bill
}

export interface SalesInvoice {
  id: string;
  number: string;
  so_ref?: string;
  client_id: string;
  client_name: string;
  date: string;
  due_date: string;
  status: InvoiceStatus;
  subtotal: number;
  tax: number;
  total: number;
  paid_amount: number;
  due_amount: number;
  currency: string;
  items: InvoiceItem[];
  notes?: string;
  created_at: string;
}

export interface Quote {
  id: string;
  number: string;
  client_id: string;
  client_name: string;
  date: string;
  expired_date: string;
  status: QuoteStatus;
  subtotal: number;
  tax: number;
  total: number;
  division?: string;
  department?: string;
  items: InvoiceItem[];
  terms?: string;
}

/* -------------------------------------------------------------
 * Point H: Sales Module (Module Penjualan Enterprise)
 * -----------------------------------------------------------*/
export interface SalesOrderItem extends InvoiceItem {
  delivered_qty: number;
  invoiced_qty: number;
  remaining_qty: number;
}

export interface SalesOrder {
  id: string;
  order_number: string;
  quotation_ref?: string;
  customer_id: string;
  customer_name: string;
  order_date: string;
  delivery_date: string;
  division: string;
  department: string;
  project?: string;
  status: SalesOrderStatus;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  delivered_amount: number;
  items: SalesOrderItem[];
  notes?: string;
  delivery_order_ref?: string;
  created_at: string;
}

/* -------------------------------------------------------------
 * Point F: Procurement Module (Module Pembelian & Pengadaan)
 * -----------------------------------------------------------*/
export interface PurchaseRequisition {
  id: string;
  pr_number: string;
  requester_name: string;
  department: string;
  date: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PO_GENERATED' | 'REJECTED';
  total: number;
  items: InvoiceItem[];
  justification?: string;
  decided_by?: string; // who approved or rejected it
  decision_note?: string; // rejection reason or approval note
  po_ref?: string; // purchase order created from this requisition
}

export interface WorkOrder {
  id: string;
  wo_number: string;
  title: string;
  contractor_name: string;
  date: string;
  deadline: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  amount: number;
  description: string;
}

export interface PurchaseOrder {
  id: string;
  number: string;
  pr_ref?: string;
  vendor_id: string;
  vendor_name: string;
  date: string;
  expected_date: string;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'BILLED' | 'CANCELLED';
  subtotal: number;
  tax: number;
  total: number;
  received_status: 'PENDING' | 'PARTIAL' | 'COMPLETE';
  items: InvoiceItem[];
}

export interface PurchaseInvoice {
  id: string;
  number: string;
  vendor_id: string;
  vendor_name: string;
  po_ref?: string;
  date: string;
  due_date: string;
  status: 'UNPAID' | 'PARTIALLY' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  subtotal: number;
  tax: number;
  total: number;
  paid_amount: number;
  due_amount: number;
  currency: string;
  items: InvoiceItem[];
  created_at: string;
  from_receipt?: boolean; // billed from a goods receipt: stock already counted at receipt
}

/* -------------------------------------------------------------
 * Point E: Cash & Bank Module
 * -----------------------------------------------------------*/
export interface CashBankTransaction {
  id: string;
  tx_number: string;
  account_code: string;
  account_name: string;
  date: string;
  type: 'IN' | 'OUT';
  category: 'OPERATIONAL' | 'BILL_PAYMENT' | 'BILL_RECEIVE' | 'ADVANCE' | 'REIMBURSE' | 'TRANSFER';
  amount: number;
  partner_id?: string;
  partner_name?: string;
  reference?: string;
  description: string;
  is_reconciled: boolean;
  division?: string;
}

export interface CashInAdvance {
  id: string;
  advance_number: string;
  employee_name: string;
  department: string;
  request_date: string;
  settlement_date?: string;
  amount: number;
  settled_amount: number;
  status: 'PENDING' | 'APPROVED' | 'DISBURSED' | 'SETTLED';
  purpose: string;
}

export interface BankReconciliationRecord {
  id: string;
  account_code: string;
  statement_date: string;
  bank_statement_balance: number;
  book_balance: number;
  unreconciled_difference: number;
  cleared_items_count: number;
  status: 'DRAFT' | 'BALANCED' | 'PENDING_AUDIT';
}

/* -------------------------------------------------------------
 * Partner & Budget
 * -----------------------------------------------------------*/
export interface Partner {
  id: string;
  name: string;
  type: 'CUSTOMER' | 'VENDOR' | 'BOTH';
  email: string;
  phone: string;
  tax_number: string;
  address: string;
  balance: number;
}

export interface BudgetPlan {
  id: string;
  year: number;
  account_code: string;
  account_name: string;
  allocated_budget: number;
  actual_spent: number;
  department: string;
}

/* -------------------------------------------------------------
 * Navigation Structure (Left Sidebar & Top Head Submenu)
 * -----------------------------------------------------------*/
export type MainNavModule =
  | 'dashboard'
  | 'gl'        // Point A: General Ledger
  | 'ap'        // Point B: Account Payable
  | 'ar'        // Point C: Account Receivable
  | 'cb'        // Point E: Cash & Bank
  | 'procure'   // Point F: Procurement
  | 'sales'     // Point H: Sales Module (Not POS Kasir!)
  | 'guide'     // Buku Panduan, ERD & BPMN
  | 'settings'  // Pengaturan Tampilan, Bahasa, Database
  | 'database'  // Single PT Database & SQL Export
  | 'produk'    // Master produk & inventori
  | 'access'   // Akun dan matriks peran
  | 'profile'
  | 'audit';

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  uom: string;
  item_type: 'MATERIAL' | 'SERVICE';
  business_unit: BusinessUnit;
  purchase_price: number;
  sell_price: number;
  min_stock: number;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
}

export interface StockAdjustment {
  id: string;
  sku: string;
  qty_delta: number;
  reason: string;
  date: string;
  created_at: string;
}

export interface SubMenuOption {
  id: string;
  label: string;
  badge?: string | number;
  description?: string;
}

export interface DashboardStats {
  invoicesThisMonth: number;
  quotesThisMonth: number;
  paymentThisMonth: number;
  dueBalance: number;
  invoicesCount: {
    draft: number;
    pending: number;
    unpaid: number;
    overdue: number;
    partially: number;
    paid: number;
  };
  quotesCount: {
    draft: number;
    pending: number;
    sent: number;
    declined: number;
    accepted: number;
    expired: number;
  };
}

/* Journal templates and recurring journals (user-defined, persisted per company). */
export interface JournalTemplate {
  id: string;
  name: string;
  desc: string;
  lines: { code: string; name: string; debit: number; credit: number }[];
}

export interface RecurringJournal {
  id: string;
  number: string;
  template_id: string;
  title: string;
  next_run: string; // ISO date of the next posting
  day?: number; // day of month chosen at creation, kept after short months (31 -> 28 Feb -> 31 Mar)
  last_run?: string;
  active: boolean;
}
