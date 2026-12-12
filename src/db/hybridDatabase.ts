/**
 * Single PT Database Engine & SQL Generator for HYBRID ERP
 * Target Entity: PT HYBRID ENTERPRISE NUSANTARA
 */

export interface CompanyEntity {
  id: string;
  name: string;
  legal_name: string;
  tax_id: string;
  address: string;
  city: string;
  currency: string;
  fiscal_year: number;
}

export const CURRENT_COMPANY: CompanyEntity = {
  id: 'PT-01',
  name: 'PT HYBRID ENTERPRISE NUSANTARA',
  legal_name: 'PT Hybrid Enterprise Nusantara Tbk.',
  tax_id: '01.234.567.8-012.000',
  address: 'Kawasan Industri Sudirman Park Kav. 12',
  city: 'Jakarta Selatan 12190',
  currency: 'IDR',
  fiscal_year: 2026,
};

export function generateHybridSqlDump(state: {
  coa: any[];
  periods: any[];
  partners: any[];
  invoices: any[];
  quotes: any[];
  salesOrders?: any[];
  purchaseOrders: any[];
  purchaseInvoices: any[];
  journals: any[];
  cashBankTxs: any[];
  cashAdvances?: any[];
  budgets?: any[];
  products?: any[];
  stockAdjustments?: any[];
}): string {
  const timestamp = new Date().toISOString();
  let sql = `-- ============================================================
-- HYBRID ERP DATABASE DUMP (SINGLE PT ENTERPRISE)
-- Company: ${CURRENT_COMPANY.name}
-- Generated At: ${timestamp}
-- Dialect: ANSI SQL / PostgreSQL / MySQL Compatible
-- ============================================================

-- Disable foreign key checks during import
SET FOREIGN_KEY_CHECKS = 0;
BEGIN TRANSACTION;

-- Table 1: Company Profile
DROP TABLE IF EXISTS company_profile;
CREATE TABLE company_profile (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    tax_id VARCHAR(64),
    address TEXT,
    city VARCHAR(100),
    currency VARCHAR(10) DEFAULT 'IDR',
    fiscal_year INT DEFAULT 2026,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO company_profile (id, name, legal_name, tax_id, address, city, currency, fiscal_year)
VALUES ('${CURRENT_COMPANY.id}', '${escapeSql(CURRENT_COMPANY.name)}', '${escapeSql(CURRENT_COMPANY.legal_name)}', '${CURRENT_COMPANY.tax_id}', '${escapeSql(CURRENT_COMPANY.address)}', '${CURRENT_COMPANY.city}', '${CURRENT_COMPANY.currency}', ${CURRENT_COMPANY.fiscal_year});

-- Table 2: Fiscal Periods
DROP TABLE IF EXISTS fiscal_periods;
CREATE TABLE fiscal_periods (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'OPEN'
);

`;

  // Fiscal periods
  for (const p of state.periods || []) {
    sql += `INSERT INTO fiscal_periods (id, name, start_date, end_date, status) VALUES ('${escapeSql(p.id)}', '${escapeSql(p.name)}', '${p.start_date}', '${p.end_date}', '${p.status}');\n`;
  }

  // Chart of Accounts (9 levels)
  sql += `\n-- Table 3: Chart of Accounts (COA Multi-Level 9 Levels)
DROP TABLE IF EXISTS chart_of_accounts;
CREATE TABLE chart_of_accounts (
    code VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(32) NOT NULL,
    normal_balance VARCHAR(10) NOT NULL,
    level INT DEFAULT 1,
    parent_code VARCHAR(64),
    requires_bu BOOLEAN DEFAULT FALSE,
    balance NUMERIC(18, 2) DEFAULT 0.00
);

`;

  for (const a of state.coa || []) {
    sql += `INSERT INTO chart_of_accounts (code, name, category, normal_balance, level, requires_bu, balance) VALUES ('${escapeSql(a.code)}', '${escapeSql(a.name)}', '${a.category}', '${a.normal_balance}', ${a.level || 1}, ${a.requires_bu ? 'TRUE' : 'FALSE'}, ${a.balance || 0});\n`;
  }

  // Partners
  sql += `\n-- Table 4: Partners (Customers, Vendors & Contractors)
DROP TABLE IF EXISTS partners;
CREATE TABLE partners (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(32) NOT NULL,
    email VARCHAR(128),
    phone VARCHAR(64),
    tax_number VARCHAR(64),
    address TEXT,
    balance NUMERIC(18, 2) DEFAULT 0.00
);

`;

  for (const pt of state.partners || []) {
    sql += `INSERT INTO partners (id, name, type, email, phone, tax_number, address, balance) VALUES ('${escapeSql(pt.id)}', '${escapeSql(pt.name)}', '${pt.type}', '${escapeSql(pt.email || '')}', '${escapeSql(pt.phone || '')}', '${escapeSql(pt.tax_number || '')}', '${escapeSql(pt.address || '')}', ${pt.balance || 0});\n`;
  }

  // Sales Orders (Module Penjualan - Point H)
  sql += `\n-- Table 5: Sales Orders (Point H - Enterprise Sales Module)
DROP TABLE IF EXISTS sales_orders;
CREATE TABLE sales_orders (
    id VARCHAR(64) PRIMARY KEY,
    order_number VARCHAR(64) NOT NULL UNIQUE,
    quotation_ref VARCHAR(64),
    customer_id VARCHAR(64) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    order_date DATE NOT NULL,
    delivery_date DATE,
    division VARCHAR(64) DEFAULT 'COMMERCIAL',
    department VARCHAR(64) DEFAULT 'SALES',
    project VARCHAR(64),
    subtotal NUMERIC(18, 2) DEFAULT 0.00,
    tax_amount NUMERIC(18, 2) DEFAULT 0.00,
    total_amount NUMERIC(18, 2) DEFAULT 0.00,
    delivered_amount NUMERIC(18, 2) DEFAULT 0.00,
    status VARCHAR(32) DEFAULT 'CONFIRMED'
);

`;

  for (const so of state.salesOrders || []) {
    sql += `INSERT INTO sales_orders (id, order_number, quotation_ref, customer_id, customer_name, order_date, delivery_date, division, department, project, subtotal, tax_amount, total_amount, delivered_amount, status) VALUES ('${escapeSql(so.id)}', '${escapeSql(so.order_number)}', '${escapeSql(so.quotation_ref || '')}', '${escapeSql(so.customer_id)}', '${escapeSql(so.customer_name)}', '${so.order_date}', '${so.delivery_date}', '${so.division || 'COMMERCIAL'}', '${so.department || 'SALES'}', '${escapeSql(so.project || '')}', ${so.subtotal || 0}, ${so.tax_amount || 0}, ${so.total_amount || 0}, ${so.delivered_amount || 0}, '${so.status || 'CONFIRMED'}');\n`;
  }

  // Invoices
  sql += `\n-- Table 6: Sales Invoices (Point C - Account Receivable)
DROP TABLE IF EXISTS sales_invoices;
CREATE TABLE sales_invoices (
    id VARCHAR(64) PRIMARY KEY,
    invoice_number VARCHAR(64) NOT NULL UNIQUE,
    so_ref VARCHAR(64),
    client_id VARCHAR(64) NOT NULL,
    client_name VARCHAR(255) NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    tax NUMERIC(18, 2) DEFAULT 0.00,
    total NUMERIC(18, 2) NOT NULL,
    paid_amount NUMERIC(18, 2) DEFAULT 0.00,
    due_amount NUMERIC(18, 2) DEFAULT 0.00,
    status VARCHAR(32) NOT NULL,
    currency VARCHAR(10) DEFAULT 'IDR'
);

`;

  for (const inv of state.invoices || []) {
    sql += `INSERT INTO sales_invoices (id, invoice_number, so_ref, client_id, client_name, invoice_date, due_date, subtotal, tax, total, paid_amount, due_amount, status, currency) VALUES ('${escapeSql(inv.id)}', '${escapeSql(inv.number)}', '${escapeSql(inv.so_ref || '')}', '${escapeSql(inv.client_id)}', '${escapeSql(inv.client_name)}', '${inv.date}', '${inv.due_date}', ${inv.subtotal}, ${inv.tax}, ${inv.total}, ${inv.paid_amount}, ${inv.due_amount}, '${inv.status}', '${inv.currency || 'IDR'}');\n`;
  }

  // Purchase Bills (Point B - Account Payable)
  sql += `\n-- Table 7: Purchase Invoices / Bills (Point B - Account Payable)
DROP TABLE IF EXISTS purchase_invoices;
CREATE TABLE purchase_invoices (
    id VARCHAR(64) PRIMARY KEY,
    bill_number VARCHAR(64) NOT NULL UNIQUE,
    po_ref VARCHAR(64),
    vendor_id VARCHAR(64) NOT NULL,
    vendor_name VARCHAR(255) NOT NULL,
    bill_date DATE NOT NULL,
    due_date DATE NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    tax NUMERIC(18, 2) DEFAULT 0.00,
    total NUMERIC(18, 2) NOT NULL,
    paid_amount NUMERIC(18, 2) DEFAULT 0.00,
    due_amount NUMERIC(18, 2) DEFAULT 0.00,
    status VARCHAR(32) NOT NULL
);

`;

  for (const bill of state.purchaseInvoices || []) {
    sql += `INSERT INTO purchase_invoices (id, bill_number, po_ref, vendor_id, vendor_name, bill_date, due_date, subtotal, tax, total, paid_amount, due_amount, status) VALUES ('${escapeSql(bill.id)}', '${escapeSql(bill.number)}', '${escapeSql(bill.po_ref || '')}', '${escapeSql(bill.vendor_id)}', '${escapeSql(bill.vendor_name)}', '${bill.date}', '${bill.due_date}', ${bill.subtotal}, ${bill.tax || 0}, ${bill.total}, ${bill.paid_amount || 0}, ${bill.due_amount || 0}, '${bill.status}');\n`;
  }

  // General Ledger Journals (Point A - General Ledger)
  sql += `\n-- Table 8: Journal Entries & Lines (Point A - General Ledger Double-Entry)
DROP TABLE IF EXISTS journal_lines;
DROP TABLE IF EXISTS journal_entries;

CREATE TABLE journal_entries (
    id VARCHAR(64) PRIMARY KEY,
    journal_number VARCHAR(64) NOT NULL UNIQUE,
    entry_date DATE NOT NULL,
    period_id VARCHAR(64) NOT NULL,
    source_type VARCHAR(32) NOT NULL,
    source_ref VARCHAR(64),
    description TEXT NOT NULL,
    total_debit NUMERIC(18, 2) NOT NULL,
    total_credit NUMERIC(18, 2) NOT NULL,
    is_posted BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE journal_lines (
    id VARCHAR(64) PRIMARY KEY,
    journal_id VARCHAR(64) NOT NULL,
    account_code VARCHAR(64) NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    bu_code VARCHAR(32),
    debit NUMERIC(18, 2) DEFAULT 0.00,
    credit NUMERIC(18, 2) DEFAULT 0.00,
    memo TEXT,
    FOREIGN KEY (journal_id) REFERENCES journal_entries(id)
);

`;

  for (const j of state.journals || []) {
    sql += `INSERT INTO journal_entries (id, journal_number, entry_date, period_id, source_type, source_ref, description, total_debit, total_credit, is_posted) VALUES ('${escapeSql(j.id)}', '${escapeSql(j.journal_number)}', '${j.date}', '${j.period_id}', '${j.source_type}', '${escapeSql(j.source_ref || '')}', '${escapeSql(j.description)}', ${j.total_debit}, ${j.total_credit}, ${j.is_posted ? 'TRUE' : 'FALSE'});\n`;
    for (const l of j.lines || []) {
      sql += `  INSERT INTO journal_lines (id, journal_id, account_code, account_name, bu_code, debit, credit, memo) VALUES ('${escapeSql(l.id)}', '${escapeSql(j.id)}', '${escapeSql(l.account_code)}', '${escapeSql(l.account_name)}', '${l.bu_code || ''}', ${l.debit}, ${l.credit}, '${escapeSql(l.memo || '')}');\n`;
    }
  }

  // Cash & Bank (Point E)
  sql += `\n-- Table 9: Cash & Bank Transactions (Point E - Cash & Bank)
DROP TABLE IF EXISTS cash_bank_transactions;
CREATE TABLE cash_bank_transactions (
    id VARCHAR(64) PRIMARY KEY,
    tx_number VARCHAR(64) NOT NULL UNIQUE,
    account_code VARCHAR(64) NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    type VARCHAR(32) NOT NULL,
    category VARCHAR(64) NOT NULL,
    amount NUMERIC(18, 2) NOT NULL,
    partner_id VARCHAR(64),
    partner_name VARCHAR(255),
    reference VARCHAR(64),
    description TEXT,
    is_reconciled BOOLEAN DEFAULT FALSE
);

`;

  for (const cb of state.cashBankTxs || []) {
    sql += `INSERT INTO cash_bank_transactions (id, tx_number, account_code, account_name, date, type, category, amount, partner_id, partner_name, reference, description, is_reconciled) VALUES ('${escapeSql(cb.id)}', '${escapeSql(cb.tx_number)}', '${escapeSql(cb.account_code)}', '${escapeSql(cb.account_name)}', '${cb.date}', '${cb.type}', '${escapeSql(cb.category)}', ${cb.amount}, '${escapeSql(cb.partner_id || '')}', '${escapeSql(cb.partner_name || '')}', '${escapeSql(cb.reference || '')}', '${escapeSql(cb.description || '')}', ${cb.is_reconciled ? 'TRUE' : 'FALSE'});\n`;
  }

  sql += `\n-- Table 10: Product catalog & stock adjustments
DROP TABLE IF EXISTS stock_adjustments;
DROP TABLE IF EXISTS products;
CREATE TABLE products (
    id VARCHAR(64) PRIMARY KEY,
    sku VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(128) NOT NULL,
    description TEXT,
    uom VARCHAR(32) NOT NULL,
    item_type VARCHAR(32) NOT NULL,
    business_unit VARCHAR(32) NOT NULL,
    purchase_price NUMERIC(18, 2) NOT NULL,
    sell_price NUMERIC(18, 2) NOT NULL,
    min_stock NUMERIC(18, 4) NOT NULL,
    status VARCHAR(16) NOT NULL
);
CREATE TABLE stock_adjustments (
    id VARCHAR(64) PRIMARY KEY,
    sku VARCHAR(64) NOT NULL,
    qty_delta NUMERIC(18, 4) NOT NULL,
    reason TEXT NOT NULL,
    adjustment_date DATE NOT NULL
);

`;
  for (const p of state.products || []) {
    sql += `INSERT INTO products (id, sku, name, category, description, uom, item_type, business_unit, purchase_price, sell_price, min_stock, status) VALUES ('${escapeSql(p.id)}', '${escapeSql(p.sku)}', '${escapeSql(p.name)}', '${escapeSql(p.category)}', '${escapeSql(p.description || '')}', '${escapeSql(p.uom)}', '${escapeSql(p.item_type)}', '${escapeSql(p.business_unit)}', ${Number(p.purchase_price) || 0}, ${Number(p.sell_price) || 0}, ${Number(p.min_stock) || 0}, '${escapeSql(p.status)}');\n`;
  }
  for (const adj of state.stockAdjustments || []) {
    sql += `INSERT INTO stock_adjustments (id, sku, qty_delta, reason, adjustment_date) VALUES ('${escapeSql(adj.id)}', '${escapeSql(adj.sku)}', ${Number(adj.qty_delta) || 0}, '${escapeSql(adj.reason)}', '${escapeSql(adj.date)}');\n`;
  }

  sql += `\nCOMMIT;\nSET FOREIGN_KEY_CHECKS = 1;\n-- END OF SQL DUMP\n`;
  return sql;
}

function escapeSql(str: string): string {
  if (!str) return '';
  return String(str).replace(/'/g, "''");
}
