export type AppRole = 'staff' | 'admin' | 'superadmin' | 'developer';

export interface AppAccount {
  id: string;
  username: string;
  password: string;
  name: string;
  role: AppRole;
  division: string;
  active: boolean;
  recoveryKey?: string;
}

export interface PasswordResetRequest {
  id: string;
  username: string;
  name: string;
  at: string;
  status: 'OPEN' | 'DONE';
}

export interface BrandingSettings {
  appName: string;
  titleText: string;
  footerText: string;
  primaryColor: string;
  logoDataUrl: string;
}

export interface BusinessPrefs {
  taxRate: number;
  invoicePrefix: string;
  paymentTermDays: number;
  units: string;
  approvalLimit: number;
  reportingCurrency: string;
  reportingRate: number;
}

export interface WorkflowPrefs {
  salesStatuses: string;
  approvalSteps: string;
}

export interface WaGroup {
  id: string;
  name: string;
  division: string;
  phone: string;
}

export interface ChannelMessage {
  id: string;
  channel: 'wa' | 'email';
  fromDivision: string;
  toDivision: string;
  subject: string;
  body: string;
  at: string;
  read: boolean;
}

export const ROLE_LABEL: Record<AppRole, string> = {
  staff: 'Staf',
  admin: 'Admin',
  superadmin: 'Super Admin',
  developer: 'Developer',
};

export const NAV_MODULES: { id: string; label: string }[] = [
  { id: 'dashboard', label: 'Home' },
  { id: 'transaksi', label: 'Transaksi' },
  { id: 'laporan', label: 'Laporan' },
  { id: 'produk', label: 'Produk' },
  { id: 'settings', label: 'Pengaturan' },
  { id: 'guide', label: 'Bantuan' },
  { id: 'access', label: 'Akses & Akun' },
];

export const PACKAGE_MODULES: { id: string; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'gl', label: 'Jurnal & laporan' },
  { id: 'ar', label: 'Piutang' },
  { id: 'ap', label: 'Hutang' },
  { id: 'cb', label: 'Kas & bank' },
  { id: 'produk', label: 'Produk' },
  { id: 'procure', label: 'Pengadaan' },
  { id: 'sales', label: 'Penjualan' },
];

export const DEFAULT_ACCOUNTS: AppAccount[] = [
  { id: 'acc-staff', username: 'staff', password: 'staff', name: 'Sari Operasional', role: 'staff', division: 'Operasional', active: true },
  { id: 'acc-admin', username: 'admin', password: 'admin', name: 'Nabeel Ghani', role: 'admin', division: 'Finance', active: true },
  { id: 'acc-super', username: 'superadmin', password: 'superadmin', name: 'Pengendali Akses', role: 'superadmin', division: 'Finance', active: true },
  { id: 'acc-dev', username: 'developer', password: 'developer', name: 'Developer', role: 'developer', division: 'Sistem', active: true },
];

export const DEFAULT_ROLE_ACCESS: Record<AppRole, string[]> = {
  staff: ['dashboard', 'transaksi', 'produk', 'guide'],
  admin: ['dashboard', 'transaksi', 'laporan', 'produk', 'settings', 'guide'],
  superadmin: ['dashboard', 'transaksi', 'laporan', 'produk', 'settings', 'guide', 'access'],
  developer: ['dashboard', 'transaksi', 'laporan', 'produk', 'settings', 'guide', 'access'],
};

export const DEFAULT_ENABLED = PACKAGE_MODULES.map((item) => item.id);

export const DEFAULT_BRANDING: BrandingSettings = {
  appName: 'HYBRID ERP',
  titleText: 'HYBRID ERP',
  footerText: 'PT HYBRID ENTERPRISE NUSANTARA',
  primaryColor: '#2563EB',
  logoDataUrl: '',
};

export const DEFAULT_BUSINESS: BusinessPrefs = {
  taxRate: 11,
  invoicePrefix: 'INV',
  paymentTermDays: 30,
  units: 'unit, liter, layanan, kg',
  approvalLimit: 5000000,
  // Screens show the book currency unless a PT chooses a translation currency.
  reportingCurrency: 'IDR',
  reportingRate: 1,
};

export const DEFAULT_WORKFLOW: WorkflowPrefs = {
  salesStatuses: 'DRAFT, CONFIRMED, DELIVERED, BILLED',
  approvalSteps: 'Staf operasional, Finance verifier, Controller',
};

export const DEFAULT_WA_GROUPS: WaGroup[] = [
  { id: 'wa-fin', name: 'Divisi Finance', division: 'Finance', phone: '628111000001' },
  { id: 'wa-ops', name: 'Divisi Operasional', division: 'Operasional', phone: '628111000002' },
  { id: 'wa-wh', name: 'Divisi Gudang', division: 'Gudang', phone: '628111000003' },
  { id: 'wa-dir', name: 'Direksi', division: 'Direksi', phone: '628111000004' },
];

export const DEFAULT_CHANNEL_MESSAGES: ChannelMessage[] = [
  {
    id: 'msg-wa-1',
    channel: 'wa',
    fromDivision: 'Gudang',
    toDivision: 'Finance',
    subject: 'Cek stok Premise',
    body: 'Divisi Gudang menghubungi divisi Anda. Stok Premise 200 SC perlu dicek sebelum faktur pemasok dibayar.',
    at: '2026-11-06T08:10:00',
    read: false,
  },
  {
    id: 'msg-mail-1',
    channel: 'email',
    fromDivision: 'Operasional',
    toDivision: 'Finance',
    subject: 'Permohonan persetujuan biaya',
    body: 'Pengajuan biaya fogging lapangan minggu ini menunggu keputusan manajer Finance.',
    at: '2026-11-06T09:00:00',
    read: false,
  },
];

export function normalizeRole(role: string | undefined): AppRole {
  const value = (role || '').toLowerCase();
  if (value.includes('develop')) return 'developer';
  if (value.includes('super')) return 'superadmin';
  if (value.includes('staff') || value === 'user' || value.includes('staf')) return 'staff';
  return 'admin';
}

export function canUseEmail(role: AppRole): boolean {
  return role !== 'staff';
}

export function settingsLevelAllowed(role: AppRole, level: 1 | 2 | 3 | 4 | 5): boolean {
  if (role === 'developer') return true;
  if (role === 'staff') return false;
  if (level === 5) return false;
  return role === 'admin' || role === 'superadmin';
}
