import React from 'react';
import { Role, FiscalPeriod } from '../types/erp';
import {
  Wallet,
  ShieldCheck,
  TrendingUp,
  CreditCard,
  Building2,
  Lock,
  Unlock,
  RotateCcw,
} from 'lucide-react';

interface NavbarProps {
  currentRole: Role;
  onSelectRole: (role: Role) => void;
  activePeriodId: string;
  periods: FiscalPeriod[];
  onSelectPeriod: (periodId: string) => void;
  onResetSeed: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onSelectRole,
  activePeriodId,
  periods,
  onSelectPeriod,
  onResetSeed,
}) => {
  const activePeriod = periods.find((p) => p.id === activePeriodId);
  const isPeriodOpen = activePeriod ? activePeriod.status === 'OPEN' : true;
  const roles: Array<{ id: Role; label: string; icon: React.ReactNode; desc: string }> = [
    {
      id: 'cashier',
      label: 'Kasir / Operasional',
      icon: <CreditCard className="w-4 h-4" />,
      desc: 'POS Penjualan Cepat',
    },
    {
      id: 'finance',
      label: 'Finance & Akuntansi',
      icon: <Wallet className="w-4 h-4" />,
      desc: 'GL, Jurnal, CoA & Laporan',
    },
    {
      id: 'executive',
      label: 'Eksekutif / Manajemen',
      icon: <TrendingUp className="w-4 h-4" />,
      desc: 'Executive Analytics & KPI',
    },
    {
      id: 'admin',
      label: 'Super Admin',
      icon: <ShieldCheck className="w-4 h-4" />,
      desc: 'Audit & Konfigurasi',
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-zinc-950 text-white flex items-center justify-center font-semibold tracking-tight shadow-sm">
            <Building2 className="w-5 h-5 text-zinc-100" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-900 tracking-tight text-base">
                Finance Engine
              </span>
              <span className="text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200">
                ERP v1.0
              </span>
            </div>
            <p className="text-xs text-zinc-500 font-normal">
              Hybrid Accounting • Material &amp; Pest Services
            </p>
          </div>
        </div>

        {/* Center: Role Switcher (Apple segmented control) */}
        <nav aria-label="Role Switcher" className="hidden md:flex items-center bg-zinc-100/80 p-1 rounded-2xl border border-zinc-200/60 shadow-inner">
          {roles.map((r) => {
            const isActive = currentRole === r.id;
            return (
              <button
                key={r.id}
                onClick={() => onSelectRole(r.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-white text-zinc-900 shadow-sm font-semibold'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {r.icon}
                <span>{r.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Info: Fiscal Period & Quick Actions */}
        <div className="flex items-center gap-3">
          {/* Mobile role select */}
          <div className="md:hidden">
            <select
              aria-label="Pilih Role Sistem"
              value={currentRole}
              onChange={(e) => onSelectRole(e.target.value as Role)}
              className="text-xs font-medium bg-zinc-100 border border-zinc-200 rounded-xl px-2 py-1.5 text-zinc-800"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs">
            {isPeriodOpen ? (
              <Unlock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            )}
            <span className="text-zinc-400 text-[11px] hidden sm:inline">Periode:</span>
            <select
              aria-label="Pilih Periode Fiskal"
              value={activePeriodId}
              onChange={(e) => onSelectPeriod(e.target.value)}
              className="bg-transparent font-semibold text-zinc-900 text-xs border-none focus:outline-none cursor-pointer pr-1"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.year}-{String(p.month).padStart(2, '0')} ({p.status})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              if (window.confirm('Reset database ke data awal standar?')) {
                onResetSeed();
              }
            }}
            title="Reset ke Data Awal Standar"
            className="p-2 rounded-xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
