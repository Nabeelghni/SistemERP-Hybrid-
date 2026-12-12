import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Bell, Menu } from 'lucide-react';
import { SearchPalette, SearchRecord } from './SearchPalette';
import { ChannelDock } from './ChannelDock';
import { ChannelMessage, WaGroup } from '../../auth/access';
import { FiscalPeriod } from '../../types/idurarErp';
import { useForexExchangeRates } from '../../utils/currencyUtils';

interface GlassHeaderProps {
  currentModule: string;
  activeSubmenu?: string;
  records: SearchRecord[];
  notifications: SearchRecord[];
  onNavigate: (module: string, submenu?: string) => void;
  onNoticeAction?: (id: string) => void;
  currentUser?: {
    name: string;
    role: string;
  };
  onToggleMobileMenu?: () => void;
  showEmail?: boolean;
  division?: string;
  waGroups?: WaGroup[];
  channelMessages?: ChannelMessage[];
  onReadChannel?: (id: string) => void;
  periods?: FiscalPeriod[];
  activePeriodId?: string;
  onPeriodChange?: (id: string) => void;
  currencySymbol?: string;
  onSelectCurrency?: (symbol: string) => void;
}

export const GlassHeader: React.FC<GlassHeaderProps> = ({
  currentModule,
  activeSubmenu = '',
  records = [],
  notifications = [],
  showEmail = false,
  division = 'Finance',
  waGroups = [],
  channelMessages = [],
  onReadChannel,
  periods = [],
  activePeriodId = '',
  onPeriodChange,
  currencySymbol = 'Rp',
  onSelectCurrency,
  onNavigate,
  onNoticeAction,
  currentUser = { name: 'Administrator', role: 'Superadmin' },
  onToggleMobileMenu,
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [channel, setChannel] = useState<'wa' | 'email' | null>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const [noticePos, setNoticePos] = useState({ top: 72, right: 16 });
  const { rates } = useForexExchangeRates();
  const activeRate = rates[currencySymbol] || rates.Rp;
  const idrPerUnit = activeRate && activeRate.rateFromIdr > 0 ? Math.round(1 / activeRate.rateFromIdr) : 1;
  const hour = new Date().getHours();
  const MODULE_TITLE: Record<string, [string, string]> = {
    gl: ['Akuntansi', 'Jurnal, buku besar, dan laporan keuangan'],
    ar: ['Penjualan · Piutang', 'Faktur pelanggan, nota kredit, dan umur piutang'],
    ap: ['Pembelian · Utang', 'Tagihan pemasok, nota debit, dan jatuh tempo'],
    cb: ['Kas & Bank', 'Mutasi kas, rekonsiliasi, dan saldo bank'],
    procure: ['Pembelian', 'Permintaan, pesanan pembelian, dan penerimaan barang'],
    sales: ['Penjualan', 'Penawaran, pesanan penjualan, dan pengiriman'],
    produk: ['Produk & Stok', 'Katalog, harga pokok, dan pergerakan stok'],
    settings: ['Pengaturan', 'Perusahaan, pajak, nomor dokumen, dan modul'],
    access: ['Akses Pengguna', 'Pengguna, peran, dan hak akses'],
    profile: ['Profil Saya', 'Data akun dan kata sandi'],
    audit: ['Log Audit', 'Riwayat perubahan data'],
    database: ['Basis Data', 'Cadangan dan pemulihan data'],
    guide: ['Panduan', 'Cara memakai setiap modul'],
    pos: ['Kasir (POS)', 'Penjualan langsung di toko'],
  };
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsNotifOpen(false);
        setIsSearchOpen(true);
      }
      if (event.key === 'Escape') {
        setIsNotifOpen(false);
        setChannel(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="w-full px-4 sm:px-6 lg:px-8 pt-5 pb-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Left Side: Mobile Menu Button + Greeting + Subtitle + Segmented Pills */}
        <div className="space-y-3 min-w-0">
          <div className="flex items-center gap-3">
            {onToggleMobileMenu && (
              <button
                type="button"
                onClick={onToggleMobileMenu}
                className="md:hidden w-9 h-9 rounded-2xl glass-pill flex items-center justify-center text-slate-700 cursor-pointer shadow-xs"
                title="Buka Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2 truncate">
                <span>{MODULE_TITLE[currentModule]?.[0] ?? `${greeting}, ${currentUser.name}`}</span>
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {MODULE_TITLE[currentModule]?.[1] ?? 'Ringkasan keuangan periode buku yang sedang dibuka.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Global Smart Search + Notification Bell + Settings Shortcut */}
        <div className="flex items-center gap-3 self-end md:self-center">
          <label className="flex items-center gap-2 rounded-2xl glass-pill px-2 py-1.5 text-xs font-bold text-slate-700">
            <span className="hidden lg:inline text-slate-500">Konversi</span>
            <select
              aria-label="Konversi mata uang tampilan"
              value={currencySymbol}
              onChange={(event) => onSelectCurrency?.(event.target.value)}
              className="bg-transparent font-bold text-slate-900 cursor-pointer focus:outline-none"
            >
              <option value="Rp">IDR</option>
              <option value="$">USD</option>
              <option value="€">EUR</option>
            </select>
            <span className="hidden md:inline font-mono text-[11px] text-slate-500">
              {currencySymbol === 'Rp' ? 'buku' : `1 = ${idrPerUnit.toLocaleString('id-ID')} IDR`}
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen(false);
              setIsSearchOpen(true);
            }}
            className="hidden sm:flex items-center gap-2 pl-3 pr-2 py-2 w-56 lg:w-72 rounded-2xl glass-pill text-xs text-slate-400 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span className="flex-1 text-left truncate">Cari faktur, jurnal, akun...</span>
            <span className="px-1.5 py-0.5 rounded-md bg-white/70 border border-slate-200/80 text-[11px] font-mono">Ctrl + K</span>
          </button>
          <ChannelDock
            showEmail={showEmail}
            division={division}
            groups={waGroups}
            messages={channelMessages}
            open={channel}
            onOpen={(next) => {
              setIsNotifOpen(false);
              setChannel(next);
            }}
            onRead={(id) => onReadChannel?.(id)}
          />

          {/* Notification Bell with Badge 2 (Image 4 exact) */}
          <div className="relative">
            <button
              ref={bellRef}
              type="button"
              onClick={() => {
                const rect = bellRef.current?.getBoundingClientRect();
                if (rect) {
                  const panelWidth = Math.min(320, window.innerWidth - 24);
                  const rawRight = Math.max(12, window.innerWidth - rect.right);
                  const maxRight = Math.max(12, window.innerWidth - panelWidth - 12);
                  setNoticePos({ top: rect.bottom + 8, right: Math.min(rawRight, maxRight) });
                }
                setChannel(null);
                setIsNotifOpen((prev) => !prev);
              }}
              className="p-2.5 rounded-2xl glass-pill hover:bg-white text-slate-700 hover:text-slate-900 transition-all cursor-pointer relative shadow-2xs"
              title="Pemberitahuan"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center shadow-xs">
                  {notifications.length}
                </span>
              )}
            </button>

            {isNotifOpen && createPortal(
              <div
                ref={noticeRef}
                style={{ position: 'fixed', top: noticePos.top, right: noticePos.right, zIndex: 85 }}
                className="fixed z-[85] w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl glass-apple-card shadow-2xl p-3 text-xs space-y-2"
              >
                  <div className="font-bold text-slate-900">Pemberitahuan</div>
                  {notifications.length === 0 && <p className="text-slate-500">Tidak ada pemberitahuan.</p>}
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.module, item.submenu);
                          setIsNotifOpen(false);
                        }}
                        className="w-full text-left p-2 rounded-xl bg-white/70 cursor-pointer"
                      >
                        <div className="font-semibold text-slate-900">{item.label}</div>
                        <div className="text-xs text-slate-600">{item.detail}</div>
                        {item.actionLabel && (
                          <span
                            className="mt-2 inline-flex rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-bold text-white"
                            onClick={(event) => {
                              event.stopPropagation();
                              onNoticeAction?.(item.id);
                              setIsNotifOpen(false);
                            }}
                          >
                            {item.actionLabel}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
              </div>,
              document.body,
            )}
          </div>
        </div>
      </div>
      <SearchPalette
        open={isSearchOpen}
        records={records}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onNavigate}
      />
    </header>
  );
};
