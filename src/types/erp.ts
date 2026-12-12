export type BusinessUnitCode = 'MATERIAL' | 'SERVICE' | 'COMMON';

export type CoaType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'COGS' | 'EXPENSE';
export type NormalBalance = 'D' | 'C';
export type ErpState = any;

export interface BusinessUnit {
  id: string;
  code: BusinessUnitCode;
  name: string;
  isActive: boolean;
}

export interface ChartOfAccount {
  id: string;
  code: string;
  name: string;
  type: CoaType;
  normalBalance: NormalBalance;
  parentId?: string | null;
  isPostable: boolean;
  requiresBu: boolean;
  isActive: boolean;
}

export type ItemType = 'MATERIAL' | 'SERVICE' | 'ASSET';

export interface Item {
  id: string;
  sku: string;
  name: string;
  type: ItemType;
  category: string;
  uom: string;
  businessUnitId: BusinessUnitCode;
  sellPrice: number;
  isStockable: boolean;
  inventoryAccountId?: string;
  revenueAccountId?: string;
  cogsAccountId?: string;
  isActive: boolean;
}

export interface BomLine {
  id: string;
  materialItemId: string;
  qty: number;
  wastePct: number;
  uom: string;
}

export interface ServiceRate {
  laborMode: 'FLAT' | 'HOURLY';
  laborRate: number;
  overheadMode: 'FLAT' | 'PCT_REVENUE' | 'PCT_LABOR' | 'NONE';
  overheadValue: number;
}

export interface Bom {
  id: string;
  serviceItemId: string;
  version: number;
  effectiveDate: string;
  isActive: boolean;
  notes?: string;
  lines: BomLine[];
  rates: ServiceRate;
}

export interface Partner {
  id: string;
  code: string;
  name: string;
  type: 'CUSTOMER' | 'VENDOR' | 'BOTH';
  phone?: string;
  email?: string;
  address?: string;
  paymentTermDays: number;
  creditLimit: number;
  isActive: boolean;
}

export interface StockBalance {
  itemId: string;
  warehouseId: string;
  qtyOnHand: number;
  avgCost: number;
  totalValue: number;
  updatedAt: string;
}

export type MovementType =
  | 'PURCHASE_IN'
  | 'PURCHASE_RETURN'
  | 'SALE_OUT'
  | 'SALE_RETURN'
  | 'SERVICE_USAGE'
  | 'ADJUSTMENT'
  | 'OPENING';

export interface StockMovement {
  id: string;
  itemId: string;
  warehouseId: string;
  movementDate: string;
  movementType: MovementType;
  qtyIn: number;
  qtyOut: number;
  unitCost: number;
  totalCost: number;
  qtyAfter: number;
  avgCostAfter: number;
  sourceType: string;
  sourceId: string;
  journalId?: string;
}

export interface FiscalPeriod {
  id: string;
  year: number;
  month: number;
  startDate: string;
  endDate: string;
  status: 'OPEN' | 'CLOSED';
}

export interface JournalLine {
  id: string;
  lineNo: number;
  accountId: string;
  businessUnitId?: BusinessUnitCode | null;
  partnerId?: string | null;
  debit: number;
  credit: number;
  memo?: string;
}

export interface Journal {
  id: string;
  journalNo: string;
  journalDate: string;
  periodId: string;
  sourceType: string;
  sourceId: string;
  event: string;
  description: string;
  totalDebit: number;
  totalCredit: number;
  status: 'POSTED' | 'REVERSED';
  reversalOfId?: string;
  postedBy: string;
  createdAt: string;
  lines: JournalLine[];
}

export interface PurchaseInvoiceLine {
  id: string;
  itemId: string;
  qty: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  netUnitCost: number;
}

export interface PurchaseInvoice {
  id: string;
  number: string;
  vendorId: string;
  invoiceDate: string;
  dueDate: string;
  warehouseId: string;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  status: 'DRAFT' | 'POSTED' | 'VOID';
  journalId?: string;
  notes?: string;
  lines: PurchaseInvoiceLine[];
}

export interface SalesInvoiceLine {
  id: string;
  itemId: string;
  qty: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  unitCogs: number;
  totalCogs: number;
}

export interface SalesInvoice {
  id: string;
  number: string;
  customerId: string;
  invoiceDate: string;
  dueDate: string;
  businessUnitId: BusinessUnitCode;
  salesType: 'DIRECT_SALE' | 'SERVICE';
  paymentMethod: 'CASH' | 'CREDIT';
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  status: 'DRAFT' | 'POSTED' | 'VOID';
  journalId?: string;
  serviceOrderId?: string;
  lines: SalesInvoiceLine[];
  notes?: string;
}

export interface ServiceMaterialUsage {
  id: string;
  itemId: string;
  bomQty: number;
  actualQty: number;
  unitCost: number;
  totalCost: number;
}

export interface ServiceLabor {
  id: string;
  workerName: string;
  hours: number;
  rate: number;
  amount: number;
}

export interface ServiceOrder {
  id: string;
  invoiceId?: string;
  serviceItemId: string;
  bomId: string;
  bomVersion: number;
  scheduledAt: string;
  completedAt?: string;
  status: 'DRAFT' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  materialCost: number;
  laborCost: number;
  overheadCost: number;
  totalCogs: number;
  location: string;
  notes?: string;
  materialUsage: ServiceMaterialUsage[];
  labor: ServiceLabor[];
}

export interface CashAccount {
  id: string;
  code: string;
  name: string;
  type: 'CASH' | 'BANK';
  coaId: string;
  accountNumber?: string;
  bankName?: string;
  balance: number;
  isActive: boolean;
}

export interface CashTransaction {
  id: string;
  number: string;
  trxDate: string;
  type: 'IN' | 'OUT' | 'TRANSFER';
  cashAccountId: string;
  counterAccountId: string;
  businessUnitId?: BusinessUnitCode;
  partnerId?: string;
  amount: number;
  description: string;
  sourceType?: string;
  sourceId?: string;
  status: 'POSTED' | 'VOID';
  journalId?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  event: string;
  auditableType: string;
  auditableId: string;
  details: string;
  createdAt: string;
}

export type Role = 'cashier' | 'finance' | 'executive' | 'admin';
