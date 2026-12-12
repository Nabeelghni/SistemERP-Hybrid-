import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ShoppingBag,
  TrendingUp,
  Database,
  Building2,
  ShieldCheck,
  BookMarked,
  MessageCircle,
  Mail,
  Calendar,
  Sparkles,
  ExternalLink,
  Phone,
  RefreshCw,
  X,
  Send,
  Users,
} from 'lucide-react';
import { MainNavModule, FiscalPeriod } from '../../types/idurarErp';
import { syncLiveExchangeRates, getLastSyncTime } from '../../utils/currencyUtils';

interface NavItemConfig {
  id: MainNavModule;
  label: string;
  sublabel: string;
  icon: React.ElementType;
}

interface SidebarProps {
  activeModule: MainNavModule;
  activeSubmenu?: string;
  onSelectModule: (module: MainNavModule, submenuId?: string) => void;
  companyName?: string;
  // Controls moved from Header to bottom of navbar per User Request (Gambar 1)
  periods?: FiscalPeriod[];
  activePeriodId?: string;
  onSelectPeriod?: (periodId: string) => void;
  currencySymbol?: string;
  onSelectCurrency?: (symbol: string) => void;
  onOpenScanner?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  companyName = 'PT HYBRID ENTERPRISE NUSANTARA',
  periods = [],
  activePeriodId = 'p-2026-11',
  onSelectPeriod,
  currencySymbol = 'Rp',
  onSelectCurrency,
  onOpenScanner,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isTalkModalOpen, setIsTalkModalOpen] = useState<'wa' | 'email' | null>(null);
  const [isSyncingRates, setIsSyncingRates] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('Online');

  const navItems: NavItemConfig[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      sublabel: 'Analitik & BI Enterprise',
      icon: LayoutDashboard,
    },
    {
      id: 'gl',
      label: 'General Ledger',
      sublabel: 'Buku Besar & Jurnal',
      icon: BookOpen,
    },
    {
      id: 'ap',
      label: 'Account Payable',
      sublabel: 'Hutang Pemasok & Bills',
      icon: ArrowUpRight,
    },
    {
      id: 'ar',
      label: 'Account Receivable',
      sublabel: 'Piutang Pelanggan',
      icon: ArrowDownLeft,
    },
    {
      id: 'cb',
      label: 'Cash & Bank',
      sublabel: 'Kas, Bank & Likuiditas',
      icon: Wallet,
    },
    {
      id: 'procure',
      label: 'Procurement',
      sublabel: 'Pengadaan, PR & PO',
      icon: ShoppingBag,
    },
    {
      id: 'sales',
      label: 'Sales Module',
      sublabel: 'Penjualan, SO & DO',
      icon: TrendingUp,
    },
    {
      id: 'guide',
      label: 'Buku Panduan',
      sublabel: 'SOP, ERD & Manual',
      icon: BookMarked,
    },
    {
      id: 'database',
      label: 'Database & SQL',
      sublabel: 'Backup & 1 PT Dump',
      icon: Database,
    },
  ];

  const handleSyncForex = async () => {
    setIsSyncingRates(true);
    const success = await syncLiveExchangeRates();
    setIsSyncingRates(false);
    setSyncStatus(success ? 'Synced' : 'Fallback');
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden animate-fade-in"
        />
      )}

      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed md:relative inset-y-0 left-0 md:inset-auto z-50 md:z-40 flex flex-col glass-panel my-0 md:my-3 ml-0 md:ml-3 rounded-none md:rounded-3xl border-r md:border border-white/80 transition-all duration-300 ease-in-out shrink-0 select-none text-zinc-900 ${
          isMobileOpen
            ? 'translate-x-0 w-72 shadow-2xl bg-white/95 backdrop-blur-2xl'
            : '-translate-x-full md:translate-x-0'
        } ${isHovered || isMobileOpen ? 'md:w-68 md:shadow-[0_12px_45px_rgba(15,23,42,0.08)]' : 'md:w-20'}`}
        style={{ minHeight: 'calc(100vh - 24px)' }}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 border-b border-zinc-200/60 gap-3 shrink-0 justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF5B22] via-[#F95724] to-[#FFA07A] flex items-center justify-center text-white shadow-md shadow-orange-500/25 shrink-0 transition-transform duration-300 hover:scale-105">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>

            {(isHovered || isMobileOpen) && (
              <div className="flex-1 min-w-0 transition-opacity duration-200">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold tracking-tight text-lg text-zinc-900 font-sans">
                    HYBRID
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-full bg-orange-100 text-[#FF5B22] border border-orange-200">
                    ERP
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 font-medium truncate">
                  Material & Jasa Platform
                </p>
              </div>
            )}
          </div>

          {/* Close button on Mobile Drawer */}
          {isMobileOpen && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-xl hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900"
              title="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 1 PT Entity Badge */}
        {isHovered && (
          <div className="mx-3 mt-3 px-3 py-2 rounded-2xl bg-white/70 border border-zinc-200/70 flex items-center gap-2 shrink-0 transition-all shadow-xs">
            <div className="w-6 h-6 rounded-lg bg-orange-100 text-[#FF5B22] flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] uppercase tracking-wider font-semibold text-zinc-400">Entitas Tunggal (1 PT)</p>
              <p className="text-xs font-semibold text-zinc-800 truncate" title={companyName}>
                {companyName}
              </p>
            </div>
          </div>
        )}

        {/* Scrollable Center Section (Main Menu + TALK Section) */}
        <div className="flex-1 px-3 py-3 space-y-3 overflow-y-auto scrollbar-thin">
          {/* Main Menu Label & Items */}
          <div>
            <div className={`text-[10px] uppercase tracking-wider font-bold text-zinc-400 px-3 mb-1.5 ${isHovered ? '' : 'text-center'}`}>
              {isHovered ? 'Main Menu' : '•••'}
            </div>

            <div className="space-y-1">
              {navItems.map((item) => {
                const isActive = activeModule === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectModule(item.id)}
                    title={!isHovered ? item.label : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition-all group relative cursor-pointer ${
                      isActive
                        ? 'bg-[#FF5B22] text-white shadow-md shadow-orange-500/25 font-semibold'
                        : 'text-zinc-600 hover:bg-white/80 hover:text-zinc-900 font-medium'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-zinc-100/90 text-zinc-600 group-hover:bg-white group-hover:text-zinc-900 shadow-xs'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    {isHovered && (
                      <div className="flex-1 min-w-0">
                        <span className="text-xs block font-semibold truncate">
                          {item.label}
                        </span>
                        <p
                          className={`text-[10px] truncate ${
                            isActive ? 'text-orange-100' : 'text-zinc-400'
                          }`}
                        >
                          {item.sublabel}
                        </p>
                      </div>
                    )}

                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-r-full shadow-xs" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TALK Section (Requested by User) */}
          <div className="pt-2 border-t border-zinc-200/60">
            <div className={`text-[10px] uppercase tracking-wider font-bold text-zinc-400 px-3 mb-1.5 ${isHovered ? '' : 'text-center'}`}>
              {isHovered ? 'Talk' : '💬'}
            </div>

            <div className="space-y-1">
              {/* WhatsApp Divisi */}
              <button
                onClick={() => setIsTalkModalOpen('wa')}
                title="WhatsApp Divisi & Staff"
                className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition-all text-zinc-600 hover:bg-emerald-50 hover:text-emerald-700 font-medium group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-200 shadow-xs">
                  <MessageCircle className="w-4 h-4" />
                </div>
                {isHovered && (
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-semibold block text-zinc-800 group-hover:text-emerald-700">
                      WhatsApp Divisi
                    </span>
                    <p className="text-[10px] text-zinc-400 group-hover:text-emerald-600 truncate">
                      Grup & Nomor Staff Langsung
                    </p>
                  </div>
                )}
              </button>

              {/* Email Komunikasi */}
              <button
                onClick={() => setIsTalkModalOpen('email')}
                title="Email Koordinasi Internal"
                className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition-all text-zinc-600 hover:bg-sky-50 hover:text-sky-700 font-medium group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0 group-hover:bg-sky-200 shadow-xs">
                  <Mail className="w-4 h-4" />
                </div>
                {isHovered && (
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-semibold block text-zinc-800 group-hover:text-sky-700">
                      Email Internal
                    </span>
                    <p className="text-[10px] text-zinc-400 group-hover:text-sky-600 truncate">
                      Finance & Operasional
                    </p>
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: 3 Controls Moved from Head (Gambar 1 Request) */}
        <div className="p-3 border-t border-zinc-200/60 bg-white/40 shrink-0 space-y-2 rounded-b-3xl">
          {isHovered ? (
            <div className="space-y-2 animate-in fade-in duration-200">
              {/* 1. Periode Selector */}
              {onSelectPeriod && (
                <div className="p-2.5 rounded-xl bg-white/80 border border-zinc-200/70 shadow-xs backdrop-blur-md">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#FF5B22]" />
                      <span>Periode Fiskal</span>
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 font-semibold border border-emerald-200">
                      Aktif
                    </span>
                  </div>
                  <select
                    value={activePeriodId}
                    onChange={(e) => onSelectPeriod(e.target.value)}
                    className="w-full bg-white border border-zinc-200/80 rounded-lg px-2 py-1.5 text-xs font-semibold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#FF5B22] cursor-pointer shadow-2xs"
                  >
                    {periods.map((p) => (
                      <option key={p.id} value={p.id} className="text-zinc-800">
                        {p.name} {p.status === 'CLOSED' ? '(Tutup)' : '(Buka)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 2. Mata Uang (Currency) Selector with Live Sync */}
              {onSelectCurrency && (
                <div className="p-2.5 rounded-xl bg-white/80 border border-zinc-200/70 shadow-xs backdrop-blur-md">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Mata Uang</span>
                    <button
                      type="button"
                      onClick={handleSyncForex}
                      title="Sinkronisasi kurs realtime via API"
                      className="text-[9px] text-zinc-500 hover:text-[#FF5B22] flex items-center gap-1 cursor-pointer font-medium"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${isSyncingRates ? 'animate-spin text-[#FF5B22]' : ''}`} />
                      <span>{syncStatus}</span>
                    </button>
                  </div>
                  <select
                    value={currencySymbol}
                    onChange={(e) => onSelectCurrency(e.target.value)}
                    className="w-full bg-white border border-zinc-200/80 rounded-lg px-2 py-1.5 text-xs font-bold text-[#FF5B22] focus:outline-none focus:ring-1 focus:ring-[#FF5B22] cursor-pointer shadow-2xs"
                  >
                    <option value="Rp" className="text-zinc-800">Rp - IDR (Rupiah)</option>
                    <option value="$" className="text-zinc-800">$ - USD (~18.000)</option>
                    <option value="€" className="text-zinc-800">€ - EUR (~19.200)</option>
                    <option value="₴" className="text-zinc-800">₴ - UAH (Hryvnia)</option>
                  </select>
                </div>
              )}

              {/* 3. Pindai OCR Button */}
              {onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FF5B22] to-[#FF7744] hover:from-[#e04e1c] hover:to-[#e06633] text-white text-xs font-bold shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Pindai Nota OCR</span>
                </button>
              )}
            </div>
          ) : (
            /* Collapsed Icons */
            <div className="space-y-2 flex flex-col items-center">
              <button
                type="button"
                onClick={onOpenScanner}
                title="Pindai Dokumen Nota OCR"
                className="w-9 h-9 rounded-xl bg-[#FF5B22] text-white flex items-center justify-center shadow-md shadow-orange-500/25 cursor-pointer hover:scale-105 transition-transform"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <div
                title={`Mata Uang: ${currencySymbol}`}
                className="w-9 h-9 rounded-xl bg-white/80 text-[#FF5B22] border border-zinc-200/70 flex items-center justify-center text-xs font-bold cursor-default shadow-xs"
              >
                {currencySymbol}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* WhatsApp Modal / Drawer */}
      {isTalkModalOpen === 'wa' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900">WhatsApp Divisi</h3>
                  <p className="text-xs text-zinc-500">Integrasi Komunikasi Tim ERP</p>
                </div>
              </div>
              <button
                onClick={() => setIsTalkModalOpen(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3">
              {/* WhatsApp Division Group Card */}
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-950">Grup Divisi Operasional & Finansial</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800 font-semibold">
                    Group Chat
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 mt-1.5 leading-relaxed">
                  Semua staf divisi Material, Jasa Lapangan, dan Controller Keuangan terhubung di grup koordinasi ini.
                </p>
                <a
                  href="https://chat.whatsapp.com/sample-hybrid-erp-divisi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <span>Buka Grup WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Individual Staff Direct Numbers */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Kontak Langsung Staf Divisi:
                </span>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200 hover:border-emerald-300 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-zinc-800 block">Staf Gudang & Material (Budi)</span>
                    <span className="text-[11px] text-zinc-400">+62 812-3456-7890</span>
                  </div>
                  <a
                    href="https://wa.me/6281234567890?text=Halo%20Staf%20Gudang,%20mohon%20konfirmasi%20pengeluaran%20material%20ERP"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Chat
                  </a>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200 hover:border-emerald-300 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-zinc-800 block">Koordinator Jasa Lapangan (Rian)</span>
                    <span className="text-[11px] text-zinc-400">+62 812-9876-5432</span>
                  </div>
                  <a
                    href="https://wa.me/6281298765432?text=Halo%20Koordinator%20Jasa,%20mohon%20update%20jadwal%20dan%20SLA%20Work%20Order"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Chat
                  </a>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200 hover:border-emerald-300 transition-colors">
                  <div>
                    <span className="text-xs font-bold text-zinc-800 block">Chief Financial Controller (Finance)</span>
                    <span className="text-[11px] text-zinc-400">+62 811-2233-4455</span>
                  </div>
                  <a
                    href="https://wa.me/6281122334455?text=Halo%20Finance,%20mohon%20approval%20faktur%20dan%20pembayaran"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Chat
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 text-right">
              <button
                onClick={() => setIsTalkModalOpen(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {isTalkModalOpen === 'email' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Email Internal Sistem</h3>
                  <p className="text-xs text-zinc-500">Koordinasi Surat Menyurat Resmi</p>
                </div>
              </div>
              <button
                onClick={() => setIsTalkModalOpen(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3">
              <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 text-xs text-sky-950">
                <span className="font-bold">Email Resmi Perusahaan:</span>
                <p className="mt-1 text-[11px] text-zinc-600">
                  finance@hybrid.id • operations@hybrid.id • procurement@hybrid.id
                </p>
              </div>

              <div className="space-y-2">
                <a
                  href="mailto:finance@hybrid.id?subject=Laporan%20Keuangan%20Bulanan%20PT%20HYBRID"
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 hover:border-sky-300 hover:bg-zinc-50 transition-all text-xs"
                >
                  <div>
                    <span className="font-bold text-zinc-800 block">Kirim ke Divisi Finance</span>
                    <span className="text-[11px] text-zinc-400">finance@hybrid.id</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-sky-600" />
                </a>

                <a
                  href="mailto:operations@hybrid.id?subject=Koordinasi%20Jasa%20dan%20Material%20Lapangan"
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 hover:border-sky-300 hover:bg-zinc-50 transition-all text-xs"
                >
                  <div>
                    <span className="font-bold text-zinc-800 block">Kirim ke Divisi Operasional</span>
                    <span className="text-[11px] text-zinc-400">operations@hybrid.id</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-sky-600" />
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 text-right">
              <button
                onClick={() => setIsTalkModalOpen(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
