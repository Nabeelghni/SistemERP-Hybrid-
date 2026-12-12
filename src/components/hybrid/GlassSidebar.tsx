import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Home,
  ArrowLeftRight,
  FileText,
  ShoppingBag,
  Settings,
  HelpCircle,
  Sun,
  Moon,
  ChevronDown,
  Layers,
  BookOpen,
  DollarSign,
  Package,
  ShieldCheck,
  Database,
  BarChart3,
  Calendar,
  UserRound,
  ClipboardList,
} from 'lucide-react';

interface GlassSidebarProps {
  activeModule: string;
  activeSubmenu?: string;
  onNavigate: (module: string, submenu?: string) => void;
  currentUser?: {
    name: string;
    role: string;
    avatar?: string;
  };
  isDark?: boolean;
  onToggleTheme?: () => void;
  onSetTheme?: (dark: boolean) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  allowedIds?: string[];
  onLogout?: () => void;
  appName?: string;
  logoUrl?: string;
  enabledModules?: string[];
  periods?: { id: string; name: string; status: string }[];
  activePeriodId?: string;
  onPeriodChange?: (id: string) => void;
  onManagePeriods?: () => void;
}

export const GlassSidebar: React.FC<GlassSidebarProps> = ({
  activeModule,
  activeSubmenu = '',
  onNavigate,
  currentUser = {
    name: 'Nabeel Ghani',
    role: 'Admin',
  },
  isDark = false,
  onToggleTheme,
  onSetTheme,
  mobileOpen = false,
  onCloseMobile,
  allowedIds,
  onLogout,
  appName = 'HYBRID ERP',
  logoUrl,
  enabledModules,
  periods = [],
  activePeriodId = '',
  onPeriodChange,
  onManagePeriods,
}) => {
  const groupOf = (module: string) =>
    module === 'gl' ? 'ledger'
    : module === 'ar' || module === 'ap' ? 'finance'
    : module === 'cb' ? 'cash'
    : module === 'produk' || module === 'sales' || module === 'procure' ? 'sales'
    : null;
  const [expandedMenu, setExpandedMenu] = useState<string | null>(() => groupOf(activeModule));
  const [wide, setWide] = useState(false);
  // Keep the group of the open page unfolded when navigation happens elsewhere (dashboard tasks, assistant).
  useEffect(() => {
    const g = groupOf(activeModule);
    if (g) setExpandedMenu(g);
  }, [activeModule]);

  const toggleExpand = (menuKey: string) => {
    setExpandedMenu((prev) => (prev === menuKey ? null : menuKey));
  };

  const canSee = (id: string) => {
    if (!allowedIds) return true;
    if (id === 'settings') return true;
    if (id === 'ledger' || id === 'finance' || id === 'cash') return allowedIds.includes('transaksi') || allowedIds.includes('laporan');
    if (id === 'sales') return allowedIds.includes('produk') || allowedIds.includes('transaksi');
    return allowedIds.includes(id);
  };

  const navItems = [
    { id: 'dashboard', label: 'Beranda', icon: Home, hasChildren: false },
    {
      id: 'ledger',
      label: 'Akuntansi',
      icon: BookOpen,
      hasChildren: true,
      children: [
        { id: 'gl', submenu: 'gl-general', label: 'Jurnal' },
        { id: 'gl', submenu: 'gl-recurring', label: 'Jurnal Berulang' },
        { id: 'gl', submenu: 'fa-register', label: 'Aset Tetap' },
        { id: 'gl', submenu: 'gl-template', label: 'Template Jurnal' },
        { id: 'gl', submenu: 'gl-reports', label: 'Laporan Keuangan' },
        { id: 'gl', submenu: 'gl-trial-balance', label: 'Neraca Saldo' },
        { id: 'gl', submenu: 'gl-coa9', label: 'Bagan Akun' },
        { id: 'gl', submenu: 'gl-periods', label: 'Tutup Periode' },
      ],
    },
    {
      id: 'finance',
      label: 'Piutang & Utang',
      icon: DollarSign,
      hasChildren: true,
      children: [
        { id: 'ar', submenu: 'ar-invoices', label: 'Faktur Pelanggan' },
        { id: 'ap', submenu: 'ap-invoices', label: 'Tagihan Pemasok' },
        { id: 'ar', submenu: 'ar-outstanding', label: 'Piutang Terbuka' },
        { id: 'ap', submenu: 'ap-outstanding', label: 'Utang Terbuka' },
        { id: 'ar', submenu: 'ar-aging', label: 'Umur Piutang' },
        { id: 'ap', submenu: 'ap-aging', label: 'Umur Utang' },
        { id: 'ar', submenu: 'ar-debit-note', label: 'Nota Kredit' },
        { id: 'ap', submenu: 'ap-debit-note', label: 'Nota Debit' },
        { id: 'ar', submenu: 'ar-forex', label: 'Revaluasi Kurs Piutang' },
        { id: 'ap', submenu: 'ap-forex', label: 'Revaluasi Kurs Utang' },
      ],
    },
    {
      id: 'cash',
      label: 'Kas & Bank',
      icon: Layers,
      hasChildren: true,
      children: [
        { id: 'cb', submenu: 'cb-operational-pay', label: 'Mutasi Kas' },
        { id: 'cb', submenu: 'cb-advance', label: 'Uang Muka Kerja' },
        { id: 'cb', submenu: 'cb-reconciliation', label: 'Rekonsiliasi Bank' },
      ],
    },
    {
      id: 'sales',
      label: 'Penjualan & Pembelian',
      icon: ShoppingBag,
      hasChildren: true,
      children: [
        { id: 'produk', submenu: 'produk-material', label: 'Produk' },
        { id: 'produk', submenu: 'produk-jasa', label: 'Jasa' },
        { id: 'produk', submenu: 'produk-stok', label: 'Stok' },
        { id: 'sales', submenu: 'so-orders', label: 'Pesanan Penjualan' },
        { id: 'procure', submenu: 'pr-requisition', label: 'Permintaan Pembelian' },
        { id: 'procure', submenu: 'pr-orders', label: 'Pesanan Pembelian' },
      ],
    },
    { id: 'settings', label: 'Pengaturan', icon: Settings, hasChildren: false },
    { id: 'audit', label: 'Log Audit', icon: ClipboardList, hasChildren: false },
    { id: 'guide', label: 'Panduan', icon: HelpCircle, hasChildren: false },
    { id: 'access', label: 'Akses Pengguna', icon: ShieldCheck, hasChildren: false },
  ].filter((item) => canSee(item.id));

  // Helper to determine if a group is active
  const isGroupActive = (item: typeof navItems[0]) => {
    if (item.id === 'ledger') return activeModule === 'gl';
    if (item.id === 'finance') return activeModule === 'ar' || activeModule === 'ap';
    if (item.id === 'cash') return activeModule === 'cb';
    if (item.id === 'sales') return activeModule === 'produk' || activeModule === 'sales' || activeModule === 'procure';
    return item.id === activeModule;
  };

  const go = (module: string, submenu?: string) => {
    onNavigate(module, submenu);
    onCloseMobile?.();
  };

  return (
    <>
    <aside
      onMouseEnter={() => setWide(true)}
      onMouseLeave={() => setWide(false)}
      onFocus={() => setWide(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setWide(false); }}
      className={`hidden md:flex flex-col justify-between h-[calc(100vh-2rem)] sticky top-4 my-4 ml-4 rounded-3xl glass-apple-sidebar p-3 shadow-xl z-30 select-none overflow-hidden transition-[width] duration-300 ease-in-out ${wide ? 'w-64' : 'w-[76px]'}`}
      aria-label="Sidebar Navigasi"
    >
      {/* Top Section: Logo & Navigation */}
      <div className="space-y-6 flex-1 min-h-0 flex flex-col">
        {/* Logo Squircle (Matched to Image 4 top logo) */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 overflow-hidden">
            {logoUrl ? <img src={logoUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-black text-xl tracking-tighter">A</span>}
          </div>
          {wide && (
          <div className="min-w-0">
            <span className="text-xs font-black tracking-wider text-slate-900 uppercase block truncate">
              {appName}
            </span>
            <span className="text-[10px] text-emerald-600 font-semibold block">Sistem ERP</span>
          </div>
          )}
        </div>

        {/* Navigation Menu List */}
        <nav className="space-y-1.5 overflow-y-auto min-h-0 pr-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isGroupActive(item);
            const isExpanded = expandedMenu === item.id;
            const children = (item.children || []).filter((child) => {
              if (!enabledModules) return true;
              if (item.id === 'ledger') return enabledModules.includes('gl');
              if (item.id === 'finance' || item.id === 'cash') return enabledModules.includes(child.id);
              if (item.id === 'sales') return enabledModules.includes(child.id === 'sales' ? 'sales' : child.id);
              return true;
            });
            if (item.hasChildren && children.length === 0) return null;

            return (
              <div key={item.id} className="space-y-1">
                <button
                  type="button"
                  aria-expanded={item.hasChildren ? isExpanded : undefined}
                  title={wide ? undefined : item.label}
                  onClick={() => {
                    if (item.hasChildren) {
                      setWide(true);
                      toggleExpand(item.id);
                    } else {
                      go(item.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    active && !item.hasChildren
                      ? 'glass-apple-active'
                      : active
                      ? 'bg-emerald-50/80 text-emerald-800 border border-emerald-200/80 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {wide && <span className="truncate">{item.label}</span>}
                  </div>

                  {wide && item.hasChildren && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-emerald-600' : ''
                      }`}
                    />
                  )}
                </button>

                {/* Submenu Accordion Items */}
                {wide && item.hasChildren && isExpanded && (
                  <div className="pl-9 pr-2 py-1 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                    {children.map((child, cIdx) => {
                      const childSubmenu = child.submenu;
                      const current = activeModule === child.id && activeSubmenu === childSubmenu;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          aria-current={current ? 'page' : undefined}
                          onClick={() => {
                            go(child.id, childSubmenu);
                          }}
                          className={`w-full text-left py-1.5 px-2.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer truncate block ${current ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/60'}`}
                        >
                          {child.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: User Profile & Light/Dark Theme Switcher */}
      <div className="pt-3 border-t border-white/70">
        <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 px-1">
          {wide ? 'Periode buku' : 'Periode'}
        </label>
        <select
          value={activePeriodId}
          onChange={(event) => onPeriodChange?.(event.target.value)}
          className="mt-1 w-full rounded-xl glass-pill px-2 py-2 text-[11px] text-slate-800 cursor-pointer"
          title="Periode buku"
        >
          {periods.map((period) => (
            <option key={period.id} value={period.id}>
              {wide ? `${period.name} · ${period.status === 'OPEN' ? 'Buka' : 'Tutup'}` : period.name.slice(0, 3)}
            </option>
          ))}
        </select>
        {wide && onManagePeriods && (
          <button
            type="button"
            className="mt-2 w-full rounded-xl glass-pill px-2 py-2 text-[11px] font-bold text-slate-700 cursor-pointer"
            onClick={onManagePeriods}
          >
            Kelola periode
          </button>
        )}
      </div>
    </aside>
    {mobileOpen && createPortal(
      <div className="md:hidden">
        <button type="button" className="fixed inset-0 z-[65] bg-slate-900/30" aria-label="Tutup menu" onClick={onCloseMobile} />
        <aside className="fixed inset-y-3 left-3 z-[70] w-72 max-w-[calc(100vw-1.5rem)] rounded-3xl glass-apple-sidebar p-4 shadow-xl flex flex-col justify-between overflow-y-auto">
          <p className="text-xs font-bold text-slate-800 px-2">Menu</p>
          <nav className="space-y-1.5 mt-3">
            {navItems.map((item) => (
              <div key={item.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => go(item.hasChildren && item.children ? item.children[0].id : item.id, item.hasChildren && item.children && 'submenu' in item.children[0] ? (item.children[0] as { submenu?: string }).submenu : undefined)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-white/70 cursor-pointer"
                >
                  {item.label}
                </button>
                {item.children?.map((child, index) => (
                  <button
                    key={`${child.id}-${index}`}
                    type="button"
                    onClick={() => go(child.id, 'submenu' in child ? child.submenu : undefined)}
                    className="w-full text-left pl-6 pr-3 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 hover:bg-white/70 cursor-pointer"
                  >
                    {child.label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>
      </div>,
      document.body,
    )}
    </>
  );
};
