import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  TrendingUp,
  MessageCircle,
  X,
  LogOut,
  ChevronDown,
  User,
  ShieldCheck,
  Building2,
  Menu,
} from 'lucide-react';
import { MainNavModule, SubMenuOption } from '../../types/idurarErp';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'success' | 'info' | 'warning' | 'chat';
  isRead: boolean;
}

interface SubmenuHeaderProps {
  activeModule: MainNavModule;
  activeSubmenu: string;
  onSelectSubmenu: (id: string) => void;
  currentUser?: {
    username: string;
    role: string;
    name: string;
  };
  onLogout?: () => void;
  onSearchGlobal?: (query: string) => void;
  onToggleMobileMenu?: () => void;
  autoSaveStatus?: 'saved' | 'saving';
  lastAutoSavedAt?: string;
  glassStyle?: 'frosted' | 'crystal' | 'deep';
  onSelectGlassStyle?: (style: 'frosted' | 'crystal' | 'deep') => void;
}

export const SubmenuHeader: React.FC<SubmenuHeaderProps> = ({
  activeModule,
  activeSubmenu,
  onSelectSubmenu,
  currentUser = {
    username: 'admin',
    name: 'Administrator',
    role: 'Superadmin / Chief Financial Controller',
  },
  onLogout,
  onSearchGlobal,
  onToggleMobileMenu,
  autoSaveStatus = 'saved',
  lastAutoSavedAt = 'Tersimpan Otomatis',
  glassStyle = 'frosted',
  onSelectGlassStyle,
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Dynamic notifications for updates, creates, chats, and charts
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      title: 'Pembaruan Grafik Realtime',
      description: 'Kurs USD (~18.000 IDR) dan periode fiskal berhasil disinkronkan secara realtime.',
      time: 'Baru saja',
      type: 'info',
      isRead: false,
    },
    {
      id: 'n-2',
      title: 'Transaksi Penjualan Material Dibuat',
      description: 'Invoice #INV-2026-008 senilai Rp 18.500.000 (Termisida) telah diverifikasi.',
      time: '5 mnt lalu',
      type: 'success',
      isRead: false,
    },
    {
      id: 'n-3',
      title: 'Pesan Baru di WhatsApp Divisi',
      description: 'Koordinator Jasa Lapangan mengupdate jadwal SLA fumigasi pabrik.',
      time: '18 mnt lalu',
      type: 'chat',
      isRead: false,
    },
    {
      id: 'n-4',
      title: 'Double-Entry Terverifikasi',
      description: 'Audit otomatis: Total Debit sama dengan Total Kredit (D = K seimbang).',
      time: '1 jam lalu',
      type: 'success',
      isRead: true,
    },
    {
      id: 'n-5',
      title: 'Penerimaan Tagihan Vendor (A/P)',
      description: 'Bill PO-2026-012 dari PT Kimia Agro Sentosa menunggu konfirmasi pembayaran.',
      time: '2 jam lalu',
      type: 'warning',
      isRead: true,
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  // Formatted date string like in User Image 7: e.g. "Wednesday, November 4 · Dashboard"
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const moduleNames: Record<MainNavModule, string> = {
    dashboard: 'Dashboard',
    gl: 'General Ledger',
    ap: 'Account Payable',
    ar: 'Account Receivable',
    cb: 'Cash & Bank',
    procure: 'Procurement',
    sales: 'Sales Module',
    guide: 'Buku Panduan',
    settings: 'Pengaturan',
    database: 'Database & SQL',
    produk: 'Produk',
    access: 'Pengendalian Akses',
    profile: 'Profil',
    audit: 'Log Aktivitas',
  };

  // Submenus configuration for each module
  const submenusByModule: Record<MainNavModule, SubMenuOption[]> = {
    dashboard: [
      { id: 'overview', label: 'Ringkasan Utama' },
      { id: 'preview-bars', label: 'Material vs Jasa' },
      { id: 'analytics', label: 'Cashflow Bulanan' },
      { id: 'bi-kpi', label: 'BI Target & Entitas' },
    ],
    gl: [
      { id: 'gl-general', label: 'Jurnal Umum' },
      { id: 'gl-recurring', label: 'Jurnal Berulang' },
      { id: 'gl-template', label: 'Template Jurnal' },
      { id: 'gl-ledger', label: 'Buku Besar CoA' },
      { id: 'gl-trial-balance', label: 'Neraca Saldo' },
      { id: 'gl-balance-sheet', label: 'Neraca' },
      { id: 'gl-income-statement', label: 'Laba Rugi' },
      { id: 'gl-budgeting', label: 'Budgeting' },
      { id: 'gl-coa9', label: 'Bagan Akun (CoA)' },
      { id: 'gl-periods', label: 'Tutup Periode' },
    ],
    ap: [
      { id: 'ap-invoices', label: 'Terima Faktur (Bills)' },
      { id: 'ap-debit-note', label: 'Nota Debit A/P' },
      { id: 'ap-outstanding', label: 'Faktur Belum Dibayar' },
      { id: 'ap-statement', label: 'Rekening Pemasok' },
      { id: 'ap-aging', label: 'Laporan Umur Hutang' },
      { id: 'ap-due-overdue', label: 'Jatuh / Lewat Tempo' },
      { id: 'ap-forex', label: 'Revaluasi Forex Otomatis' },
    ],
    ar: [
      { id: 'ar-invoices', label: 'Faktur Penjualan (Invoices)' },
      { id: 'ar-debit-note', label: 'Nota Debit A/R' },
      { id: 'ar-outstanding', label: 'Piutang Belum Tertagih' },
      { id: 'ar-statement', label: 'Rekening Pelanggan' },
      { id: 'ar-aging', label: 'Laporan Umur Piutang' },
      { id: 'ar-due-overdue', label: 'Jatuh / Lewat Tempo' },
      { id: 'ar-forex', label: 'Revaluasi Forex Otomatis' },
    ],
    cb: [
      { id: 'cb-operational-pay', label: 'Pembayaran Operasional' },
      { id: 'cb-operational-rec', label: 'Penerimaan Operasional' },
      { id: 'cb-advance', label: 'Kas Dimuka (Advance)' },
      { id: 'cb-reimbursement', label: 'Reimburse Kas' },
      { id: 'cb-reconciliation', label: 'Rekonsiliasi Bank' },
    ],
    procure: [
      { id: 'pr-requisition', label: 'Purchase Requisition (PR)' },
      { id: 'pr-orders', label: 'Purchase Order (PO)' },
      { id: 'pr-service-req', label: 'Permintaan Jasa' },
      { id: 'pr-work-order', label: 'Work Order (Perintah Kerja)' },
      { id: 'pr-quotation', label: 'Penawaran Pembelian' },
      { id: 'pr-tracking', label: 'Pelacakan Pengadaan' },
    ],
    sales: [
      { id: 'so-orders', label: 'Pesanan Penjualan (SO)' },
      { id: 'so-quotation', label: 'Penawaran (Sales Quotation)' },
      { id: 'so-monitoring', label: 'Monitoring SO vs DO' },
      { id: 'so-detail-summary', label: 'Analisis Detail & Ringkasan' },
      { id: 'so-tracing', label: 'Laporan Pelacakan Penjualan' },
      { id: 'so-wizard', label: 'Wizard Transaksi' },
    ],
    guide: [
      { id: 'guide-intro', label: 'Pendahuluan & Konsep' },
      { id: 'guide-dashboard', label: 'Panduan Dashboard' },
      { id: 'guide-gl', label: 'Panduan General Ledger' },
      { id: 'guide-ar', label: 'Panduan Piutang (AR)' },
      { id: 'guide-ap', label: 'Panduan Hutang (AP)' },
      { id: 'guide-cb', label: 'Panduan Kas & Bank' },
      { id: 'guide-procure', label: 'Panduan Pengadaan' },
      { id: 'guide-sales', label: 'Panduan Penjualan' },
      { id: 'guide-erd', label: 'Skema Database ERD' },
    ],
    settings: [
      { id: 'display', label: 'Tampilan & Ukuran Font' },
      { id: 'language', label: 'Bahasa (ID / EN)' },
      { id: 'database', label: 'Database SQL Backup' },
    ],
    database: [
      { id: 'db-overview', label: 'Struktur Tabel 1 PT' },
      { id: 'db-sql-dump', label: 'Generator SQL Dump' },
      { id: 'db-backup-restore', label: 'Backup & Pulihkan JSON' },
    ],
    produk: [
      { id: 'produk-material', label: 'Entitas Material' },
      { id: 'produk-jasa', label: 'Entitas Jasa' },
      { id: 'produk-stok', label: 'Monitoring Inventori' },
    ],
    access: [
      { id: 'users', label: 'Akun dan peran' },
    ],
    profile: [
      { id: 'profile', label: 'Profil pengguna' },
    ],
    audit: [
      { id: 'audit', label: 'Log aktivitas' },
    ],
  };

  const currentSubmenus = submenusByModule[activeModule] || [];

  return (
    <>
      <header className="sticky top-0 z-30 glass-panel border-b border-zinc-200/60 shadow-xs text-zinc-900">
        {/* 1. TOP HEADER (Greeting + Date + Auto-Save Status + Search + Notification) */}
      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between border-b border-zinc-200/60 gap-3">
        {/* Left Side: Mobile Menu Button + Greeting & Small Subtitle Date/Module */}
        <div className="flex items-center gap-3 min-w-0">
          {onToggleMobileMenu && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="md:hidden w-9 h-9 rounded-2xl bg-white/80 hover:bg-white border border-zinc-200 text-zinc-700 flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0"
              title="Buka Menu Navigasi"
            >
              <Menu className="w-5 h-5 text-zinc-800" />
            </button>
          )}

          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2 truncate">
              <span>Good morning, {currentUser.name}</span>
            </h1>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-500 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">
                {todayFormatted} · {moduleNames[activeModule]}
              </span>

              {/* Auto-Save Live Badge */}
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/80 border border-zinc-200/80 text-[10px] text-zinc-600 shadow-2xs">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    autoSaveStatus === 'saving'
                      ? 'bg-amber-500 animate-ping'
                      : 'bg-emerald-500'
                  }`}
                />
                <span className="font-semibold text-zinc-700">
                  {autoSaveStatus === 'saving' ? 'Menyimpan...' : 'Tersimpan Otomatis'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Search Icon/Input + Notification Bell (with popover) + User Profile Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search Trigger / Expandable Input */}
          <div className="relative">
            {isSearchOpen ? (
              <div className="flex items-center bg-white/90 backdrop-blur-md rounded-full pl-3 pr-2 py-1.5 border border-zinc-300 w-52 sm:w-64 transition-all shadow-xs">
                <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (onSearchGlobal) onSearchGlobal(e.target.value);
                  }}
                  placeholder="Cari transaksi, akun, faktur..."
                  className="w-full bg-transparent text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none ml-2"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="text-zinc-400 hover:text-zinc-700 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                title="Pencarian Cepat Sistem"
                className="w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center transition-all cursor-pointer shadow-xs"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Notification Bell with Live Counter & Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotifOpen(!isNotifOpen);
                setIsProfileOpen(false);
              }}
              title="Notifikasi Sistem & Update Data"
              className="w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center relative transition-all cursor-pointer shadow-xs"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0ea5e9] text-white text-[10px] font-bold flex items-center justify-center shadow-md shadow-sky-500/30">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Popover Drawer (Light Frosted Glass) */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 glass-panel rounded-3xl border border-white/90 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150 shadow-xl text-zinc-900">
                <div className="flex items-center justify-between px-4 pb-2.5 border-b border-zinc-200/60">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-900">Notifikasi & Log Update</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200 font-semibold">
                        {unreadCount} baru
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-[11px] text-[#FF5B22] hover:underline font-medium cursor-pointer"
                    >
                      Tandai dibaca
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 scrollbar-thin">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 hover:bg-zinc-50/80 transition-colors flex items-start gap-3 ${
                        !item.isRead ? 'bg-orange-50/60' : ''
                      }`}
                    >
                      <div className="shrink-0 mt-0.5">
                        {item.type === 'success' && (
                          <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center border border-emerald-200">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                        )}
                        {item.type === 'info' && (
                          <div className="w-7 h-7 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200">
                            <TrendingUp className="w-4 h-4" />
                          </div>
                        )}
                        {item.type === 'warning' && (
                          <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center border border-amber-200">
                            <AlertCircle className="w-4 h-4" />
                          </div>
                        )}
                        {item.type === 'chat' && (
                          <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center border border-emerald-200">
                            <MessageCircle className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-900 truncate">{item.title}</span>
                          <span className="text-[10px] text-zinc-400 shrink-0">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-zinc-600 mt-0.5 leading-snug line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Liquid Glass Style Switcher (Frosted, Crystal, Deep) */}
          {onSelectGlassStyle && (
            <div className="hidden lg:flex items-center p-1 rounded-2xl bg-white/70 border border-zinc-200/80 text-[11px] font-semibold gap-1 backdrop-blur-md shadow-2xs">
              <span className="text-zinc-400 pl-1.5 pr-0.5 text-[10px] uppercase font-bold tracking-wider">Glass:</span>
              <button
                type="button"
                onClick={() => onSelectGlassStyle('frosted')}
                className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                  glassStyle === 'frosted'
                    ? 'bg-[#FF5B22] text-white shadow-xs font-bold'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
                title="Apple Frosted Glass Translusen"
              >
                Frosted
              </button>
              <button
                type="button"
                onClick={() => onSelectGlassStyle('crystal')}
                className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                  glassStyle === 'crystal'
                    ? 'bg-[#FF5B22] text-white shadow-xs font-bold'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
                title="Ultra-Clear Bening Crystal"
              >
                Crystal
              </button>
              <button
                type="button"
                onClick={() => onSelectGlassStyle('deep')}
                className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                  glassStyle === 'deep'
                    ? 'bg-[#FF5B22] text-white shadow-xs font-bold'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
                title="Deep Layered Liquid Glass"
              >
                Deep
              </button>
            </div>
          )}

          {/* User Profile Avatar with Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsProfileOpen(!isProfileOpen);
                setIsNotifOpen(false);
              }}
              title="Profil & Pengaturan Akun"
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/80 hover:bg-white border border-zinc-200 text-zinc-800 transition-all cursor-pointer shadow-xs"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#FF5B22] to-[#FFA07A] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                {currentUser.name.charAt(0)}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-3 w-64 glass-panel rounded-3xl border border-white/90 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150 shadow-xl text-zinc-900">
                <div className="px-4 py-2 border-b border-zinc-200/60">
                  <div className="font-bold text-xs text-zinc-900">{currentUser.name}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 truncate">{currentUser.role}</div>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Auditor Access Verified</span>
                  </div>
                </div>

                {/* Mobile Glass Switcher in profile popover */}
                {onSelectGlassStyle && (
                  <div className="p-3 border-b border-zinc-200/60 lg:hidden">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-1.5">Gaya Kartu Liquid Glass</span>
                    <div className="grid grid-cols-3 gap-1 text-center text-xs">
                      {(['frosted', 'crystal', 'deep'] as const).map((style) => (
                        <button
                          key={style}
                          onClick={() => onSelectGlassStyle(style)}
                          className={`py-1 rounded-lg font-semibold capitalize ${
                            glassStyle === style
                              ? 'bg-[#FF5B22] text-white'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 px-2">
                  {onLogout && (
                    <button
                      onClick={onLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar (Logout)</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>

    {/* 2. FLOATING DETACHED SUB-MENU CARD (Placed BELOW Head Bar as independent card) */}
    {currentSubmenus.length > 0 && (
      <nav aria-label="Sub Navigation" className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 mt-3 mb-3">
        <div className="glass-panel rounded-2xl px-4 py-2 flex items-center justify-between gap-3 shadow-xs border border-white/90 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-400 tracking-wider uppercase shrink-0 mr-1 select-none">
              SUB-MENU:
            </span>

            <div className="flex items-center gap-1.5 flex-nowrap">
              {currentSubmenus.map((sub) => {
                const isActive = activeSubmenu === sub.id;

                return (
                  <button
                    key={sub.id}
                    onClick={() => onSelectSubmenu(sub.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#FF5B22] text-white shadow-md shadow-orange-500/30 scale-[1.02]'
                        : 'bg-white/70 border border-zinc-200/70 text-zinc-600 hover:bg-white hover:text-zinc-900 shadow-2xs'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
    )}
  </>
  );
};
