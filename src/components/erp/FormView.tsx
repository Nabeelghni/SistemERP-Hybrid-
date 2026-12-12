import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface Crumb {
  label: string;
  onClick?: () => void;
}

export interface SmartButton {
  label: string;
  value: React.ReactNode;
  onClick?: () => void;
}

export interface HistoryEntry {
  at: string;
  text: string;
}

interface FormViewProps {
  crumbs: Crumb[];
  actions?: React.ReactNode;
  steps: { id: string; label: string }[];
  current: string;
  smartButtons?: SmartButton[];
  history?: HistoryEntry[];
  children: React.ReactNode;
}

// Odoo-style document form: breadcrumb, next actions left, status bar right, smart buttons, body, history.
export const FormView: React.FC<FormViewProps> = ({ crumbs, actions, steps, current, smartButtons = [], history = [], children }) => (
  <div className="space-y-4">
    <nav aria-label="Jejak halaman" className="flex items-center gap-1 text-sm">
      {crumbs.map((c, i) => (
        <React.Fragment key={`${c.label}-${i}`}>
          {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-zinc-300" aria-hidden="true" />}
          {c.onClick ? (
            <button type="button" onClick={c.onClick} className="text-zinc-500 hover:text-zinc-900 hover:underline cursor-pointer">{c.label}</button>
          ) : (
            <span className="font-semibold text-zinc-900" aria-current="page">{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>

    <div className="bg-white rounded-2xl border border-zinc-200">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-zinc-100">
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
        <ol className="flex items-center text-[11px] font-semibold" aria-label="Status dokumen">
          {steps.map((s) => (
            <li
              key={s.id}
              aria-current={s.id === current ? 'step' : undefined}
              className={`px-3 py-1.5 border first:rounded-l-lg last:rounded-r-lg -ml-px ${s.id === current ? 'bg-zinc-900 text-white border-zinc-900 relative z-10' : 'bg-white text-zinc-400 border-zinc-200'}`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </div>

      {smartButtons.length > 0 && (
        <div className="flex flex-wrap justify-end border-b border-zinc-100">
          {smartButtons.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.onClick}
              disabled={!b.onClick}
              className="px-4 py-2 border-l border-zinc-100 text-left hover:bg-zinc-50 disabled:cursor-default disabled:hover:bg-white cursor-pointer"
            >
              <span className="block text-sm font-bold text-zinc-900 tabular-nums">{b.value}</span>
              <span className="block text-[11px] text-zinc-500">{b.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="p-6">{children}</div>
    </div>

    {history.length > 0 && (
      <section aria-label="Riwayat dokumen" className="bg-white rounded-2xl border border-zinc-200 p-4">
        <h4 className="text-xs font-bold text-zinc-900 mb-3">Riwayat</h4>
        <ol className="space-y-2">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="flex gap-3 text-xs">
              <time className="text-zinc-400 font-mono shrink-0 w-24">{h.at}</time>
              <span className="text-zinc-700">{h.text}</span>
            </li>
          ))}
        </ol>
      </section>
    )}
  </div>
);
