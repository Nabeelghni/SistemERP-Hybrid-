import React, { useEffect, useRef } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { animate, spring, stagger, utils } from 'animejs';

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
export const FormView: React.FC<FormViewProps> = ({ crumbs, actions, steps, current, smartButtons = [], history = [], children }) => {
  const stepsRef = useRef<HTMLOListElement>(null);
  const historyRef = useRef<HTMLOListElement>(null);
  const firstRender = useRef(true);
  const currentIndex = steps.findIndex((s) => s.id === current);

  // When the document moves to a new state, the new step pops in on a spring so the change is noticed.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const el = stepsRef.current?.querySelector('[aria-current="step"]');
    if (!el || still()) return;
    const anim = animate(el, { scale: [0.88, 1], ease: spring({ bounce: 0.45, duration: 600 }), onComplete: (a) => utils.cleanInlineStyles(a) });
    return () => { anim.revert(); };
  }, [current]);

  // History entries cascade in, newest first.
  useEffect(() => {
    const list = historyRef.current;
    if (!list || still()) return;
    const anim = animate(list.children, { opacity: [0, 1], x: [-8, 0], delay: stagger(40), duration: 500, ease: 'out(3)', onComplete: (a) => utils.cleanInlineStyles(a) });
    return () => { anim.revert(); };
  }, [history.length]);

  return (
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
        <ol ref={stepsRef} className="flex items-center text-[11px] font-semibold" aria-label="Status dokumen">
          {steps.map((s, i) => {
            const done = currentIndex >= 0 && i < currentIndex;
            const now = s.id === current;
            return (
              <li
                key={s.id}
                aria-current={now ? 'step' : undefined}
                style={{ clipPath: i === 0 ? 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)' : 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%)' }}
                className={`inline-flex items-center gap-1 py-1.5 pl-5 pr-5 first:pl-3 -ml-1.5 first:ml-0 transition-colors duration-300 ${now ? 'bg-emerald-600 text-white relative z-10' : done ? 'bg-emerald-50 text-emerald-800' : 'bg-zinc-100 text-zinc-500'}`}
              >
                {done && <Check className="w-3 h-3" aria-hidden="true" />}
                {s.label}
              </li>
            );
          })}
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
        <ol ref={historyRef} className="space-y-2">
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
};
