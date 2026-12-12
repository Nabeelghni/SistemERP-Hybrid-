import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ShoppingBag,
  ShoppingCart,
  ScanLine,
  Calendar,
  Globe,
  ChevronDown,
} from 'lucide-react';
import { FiscalPeriod } from '../../types/idurarErp';

interface TopNavProps {
  activeTab: 'dashboard' | 'gl' | 'ar' | 'ap' | 'cash' | 'procure' | 'pos';
  onSelectTab: (tab: 'dashboard' | 'gl' | 'ar' | 'ap' | 'cash' | 'procure' | 'pos') => void;
  activePeriodId: string;
  periods: FiscalPeriod[];
  onSelectPeriod: (id: string) => void;
  currencySymbol: string;
  onSelectCurrency: (curr: string) => void;
  onOpenScanner: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  activePeriodId,
  periods,
  onSelectPeriod,
  currencySymbol,
  onSelectCurrency,
  onOpenScanner,
}) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'gl', label: 'General Ledger', sub: '(Buku Besar)', icon: BookOpen },
    { id: 'ar', label: 'Piutang A/R', sub: '(Pelanggan)', icon: ArrowDownLeft },
    { id: 'ap', label: 'Hutang A/P', sub: '(Pemasok)', icon: ArrowUpRight },
    { id: 'cash', label: 'Kas & Bank', sub: '(Operasional)', icon: Wallet },
    { id: 'procure', label: 'Pengadaan', sub: '(PO)', icon: ShoppingBag },
    { id: 'pos', label: 'POS Kasir', sub: '(Sales)', icon: ShoppingCart },
  ] as const;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200/80 shadow-xs">
      {/* Top Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onSelectTab('dashboard')}>
            <img src="/idurar-logo.svg" alt="Idurar ERP" className="h-8 w-auto object-contain" onError={(e) => {
              // fallback if svg not ready
              (e.target as HTMLElement).style.display = 'none';
            }} />
            <div className="leading-tight">
              <span className="font-bold text-base tracking-tight text-zinc-900 flex items-center gap-1.5">
                IDURAR
                <span className="text-[11px] font-semibold tracking-wider text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">
                  CRM/ERP
                </span>
              </span>
              <p className="text-[10px] text-zinc-400 font-medium">Enterprise Finance & Operations</p>
            </div>
          </div>
        </div>

        {/* Global Controls & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Smart Scanner Button (Camera & OCR) */}
          <button
            onClick={onOpenScanner}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold shadow-xs hover:from-blue-700 hover:to-indigo-700 transition-all cursor-pointer"
            title="Scan Nota / Faktur dengan Kamera atau Berkas"
          >
            <ScanLine className="w-3.5 h-3.5 animate-pulse" />
            <span className="hidden sm:inline">Smart Scan Nota</span>
          </button>

          {/* Currency Switcher */}
          <div className="relative flex items-center">
            <select
              value={currencySymbol}
              onChange={(e) => onSelectCurrency(e.target.value)}
              className="appearance-none bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-semibold pl-6 pr-6 py-1.5 rounded-xl border border-zinc-200 cursor-pointer transition-colors focus:outline-none"
            >
              <option value="₴">₴ UAH (Idurar)</option>
              <option value="Rp">Rp IDR (Rupiah)</option>
              <option value="$">$ USD (Dollar)</option>
            </select>
            <span className="text-xs font-bold text-zinc-500 absolute left-2 pointer-events-none">
              {currencySymbol}
            </span>
          </div>

          {/* Fiscal Period Switcher */}
          <div className="relative hidden md:flex items-center">
            <select
              value={activePeriodId}
              onChange={(e) => onSelectPeriod(e.target.value)}
              className="appearance-none bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-semibold pl-7 pr-7 py-1.5 rounded-xl border border-zinc-200 cursor-pointer transition-colors focus:outline-none"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status === 'OPEN' ? 'Terbuka' : 'Tutup'})
                </option>
              ))}
            </select>
            <Calendar className="w-3.5 h-3.5 text-zinc-500 absolute left-2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 pointer-events-none" />
          </div>

          {/* User Profile Avatar (matching screenshot peach circle with "S") */}
          <div className="flex items-center gap-2 pl-1 border-l border-zinc-200">
            <div className="w-8 h-8 rounded-full bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-700 font-bold text-xs shadow-2xs">
              S
            </div>
          </div>
        </div>
      </div>

      {/* Fluid Sub-Navigation Bar (Modules A, B, C, E, F, H) */}
      <div className="bg-zinc-50/90 border-t border-zinc-200/60 overflow-x-auto no-scrollbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 py-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold shadow-2xs border border-blue-200/60'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : 'text-zinc-400'}`} />
                <span>{tab.label}</span>
                <span className={`text-[10px] hidden lg:inline ${isActive ? 'text-blue-500 font-normal' : 'text-zinc-400'}`}>
                  {(tab as any).sub || ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
