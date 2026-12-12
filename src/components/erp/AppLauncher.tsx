import React from 'react';
import { BookOpen, FileText, Receipt, Wallet, ShoppingCart, Truck, Package, Settings } from 'lucide-react';

export interface LauncherApp {
  id: string;
  label: string;
  module: string;
  submenu: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  needs: string[]; // any of these role-access ids
  pkg?: string; // module package that must be enabled for the company
}

export const LAUNCHER_APPS: LauncherApp[] = [
  { id: 'sales', label: 'Penjualan', module: 'sales', submenu: 'so-orders', icon: ShoppingCart, tone: 'bg-sky-600', needs: ['produk', 'transaksi'], pkg: 'sales' },
  { id: 'invoicing', label: 'Faktur', module: 'ar', submenu: 'ar-invoices', icon: FileText, tone: 'bg-emerald-600', needs: ['transaksi', 'laporan'], pkg: 'ar' },
  { id: 'purchase', label: 'Pembelian', module: 'procure', submenu: 'pr-requisition', icon: Truck, tone: 'bg-amber-600', needs: ['produk', 'transaksi'], pkg: 'procure' },
  { id: 'bills', label: 'Tagihan', module: 'ap', submenu: 'ap-invoices', icon: Receipt, tone: 'bg-rose-600', needs: ['transaksi', 'laporan'], pkg: 'ap' },
  { id: 'cash', label: 'Kas & Bank', module: 'cb', submenu: 'cb-operational-pay', icon: Wallet, tone: 'bg-teal-600', needs: ['transaksi', 'laporan'], pkg: 'cb' },
  { id: 'accounting', label: 'Akuntansi', module: 'gl', submenu: 'gl-reports', icon: BookOpen, tone: 'bg-indigo-600', needs: ['transaksi', 'laporan'], pkg: 'gl' },
  { id: 'inventory', label: 'Produk & Stok', module: 'produk', submenu: 'produk-material', icon: Package, tone: 'bg-violet-600', needs: ['produk'], pkg: 'produk' },
  { id: 'settings', label: 'Pengaturan', module: 'settings', submenu: '', icon: Settings, tone: 'bg-zinc-700', needs: ['settings'] },
];

// Which apps this user sees: allowed by role and switched on for the company.
export const visibleApps = (allowed: string[], packages?: string[]) =>
  LAUNCHER_APPS.filter((app) => app.needs.some((id) => allowed.includes(id)) && (!app.pkg || !packages || packages.includes(app.pkg)));

// Odoo-style home: one tile per app, straight into its main list.
export const AppLauncher: React.FC<{ apps: LauncherApp[]; onOpen: (module: string, submenu: string) => void }> = ({ apps, onOpen }) => (
  <nav aria-label="Aplikasi" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
    <ul className="grid grid-cols-4 sm:grid-cols-8 gap-3">
      {apps.map((app) => {
        const Icon = app.icon;
        return (
          <li key={app.id}>
            <button
              type="button"
              onClick={() => onOpen(app.module, app.submenu)}
              className="group w-full flex flex-col items-center gap-1.5 rounded-xl py-2 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-zinc-900 cursor-pointer"
            >
              <span className={`w-12 h-12 rounded-xl ${app.tone} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                <Icon className="w-6 h-6" />
              </span>
              <span className="text-[11px] font-semibold text-zinc-800 text-center leading-tight">{app.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);
