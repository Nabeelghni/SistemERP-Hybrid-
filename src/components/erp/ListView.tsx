import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { animate, spring, stagger, utils } from 'animejs';

export interface ListColumn<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  /** Numeric columns are right-aligned and totalled per group and overall. */
  amount?: (row: T) => number;
  /** Value to sort by when the header is clicked; amount columns sort by amount without it. */
  sortValue?: (row: T) => string | number;
}

export interface BulkAction<T> {
  label: string;
  run: (rows: T[]) => void;
  /** Disable the action for this selection (e.g. nothing in it can be paid). */
  disabled?: (rows: T[]) => boolean;
}

export interface ListFilter<T> {
  id: string;
  label: string;
  test: (row: T) => boolean;
}

export interface ListGroup<T> {
  id: string;
  label: string;
  key: (row: T) => string;
}

interface ListViewProps<T> {
  title: string;
  rows: T[];
  rowKey: (row: T) => string;
  columns: ListColumn<T>[];
  searchText: (row: T) => string;
  filters?: ListFilter<T>[];
  groups?: ListGroup<T>[];
  initialFilters?: string[];
  onOpen?: (row: T) => void;
  formatAmount: (value: number) => string;
  emptyText?: string;
  bulkActions?: BulkAction<T>[];
}

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Odoo-style list: one search box, toggleable filters, group by, sortable columns, column totals,
// multi-select with bulk actions, keyboard navigation; a row opens its form.
export function ListView<T>({ title, rows, rowKey, columns, searchText, filters = [], groups = [], initialFilters = [], onOpen, formatAmount, emptyText = 'Belum ada data.', bulkActions = [] }: ListViewProps<T>) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string[]>(initialFilters);
  const [groupId, setGroupId] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const rootRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const selectable = bulkActions.length > 0;
  const span = columns.length + (selectable ? 1 : 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const on = filters.filter((f) => active.includes(f.id));
    const list = rows.filter((row) => (!q || searchText(row).toLowerCase().includes(q)) && on.every((f) => f.test(row)));
    const col = sort && columns.find((c) => c.key === sort.key);
    const value = col && (col.sortValue || col.amount);
    if (!col || !value) return list;
    return [...list].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id')) * sort.dir;
    });
  }, [rows, query, active, filters, searchText, sort, columns]);

  // Selection only ever holds rows the user can still see.
  const visibleKeys = useMemo(() => new Set(visible.map(rowKey)), [visible, rowKey]);
  const chosen = visible.filter((row) => selected.includes(rowKey(row)));
  useEffect(() => {
    setSelected((prev) => (prev.every((k) => visibleKeys.has(k)) ? prev : prev.filter((k) => visibleKeys.has(k))));
  }, [visibleKeys]);

  // Rows settle in whenever the result set changes (search, filter, group, sort).
  const signature = `${query}|${active.join()}|${groupId}|${sort?.key}${sort?.dir}`;
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || reduceMotion()) return;
    const targets = Array.from(body.querySelectorAll('tbody tr')).slice(0, 40);
    const anim = animate(targets, { opacity: [0, 1], y: [6, 0], duration: 420, delay: stagger(18), ease: 'out(3)', onComplete: (a) => utils.cleanInlineStyles(a) });
    return () => { anim.revert(); };
  }, [signature]);

  // The bulk bar springs in when the first row is picked.
  const hasSelection = chosen.length > 0;
  useEffect(() => {
    if (!hasSelection || !barRef.current || reduceMotion()) return;
    const anim = animate(barRef.current, { opacity: [0, 1], y: [-8, 0], ease: spring({ bounce: 0.3, duration: 450 }), onComplete: (a) => utils.cleanInlineStyles(a) });
    return () => { anim.revert(); };
  }, [hasSelection]);

  const grouped = useMemo(() => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return [{ name: '', rows: visible }];
    const map = new Map<string, T[]>();
    visible.forEach((row) => {
      const name = group.key(row) || '(kosong)';
      map.set(name, [...(map.get(name) || []), row]);
    });
    return [...map.entries()].map(([name, list]) => ({ name, rows: list }));
  }, [visible, groups, groupId]);

  const sum = (list: T[], col: ListColumn<T>) => list.reduce((s, row) => s + (col.amount ? col.amount(row) : 0), 0);
  const toggle = (id: string) => setActive((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const pick = (key: string) => setSelected((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  const allChosen = visible.length > 0 && chosen.length === visible.length;
  const sortBy = (key: string) => setSort((prev) => (prev?.key !== key ? { key, dir: 1 } : prev.dir === 1 ? { key, dir: -1 } : null));
  const fold = (name: string) => setCollapsed((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));

  // Keyboard: "/" jumps to search, arrows or j/k walk rows, Enter opens, x/space selects, Escape clears.
  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const typing = (e.target as HTMLElement).closest('input, select, textarea');
    if (e.key === '/' && !typing) { e.preventDefault(); searchRef.current?.focus(); return; }
    if (e.key === 'Escape') { if (typing) (e.target as HTMLElement).blur(); setSelected([]); return; }
    if (typing && e.key !== 'ArrowDown') return;
    const rowsEls = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('tr[data-row]') || []);
    const at = rowsEls.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => { e.preventDefault(); rowsEls[Math.max(0, Math.min(rowsEls.length - 1, to))]?.focus(); };
    if (e.key === 'ArrowDown' || e.key === 'j') move(at + 1);
    else if (e.key === 'ArrowUp' || e.key === 'k') move(at - 1);
    else if ((e.key === 'x' || e.key === ' ') && at >= 0 && selectable) { e.preventDefault(); pick(rowsEls[at].dataset.row || ''); }
  };

  return (
    <section ref={rootRef} data-erp-list onKeyDown={onKeyDown} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden" aria-label={title}>
      <div className="px-4 py-3 border-b border-zinc-100 flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-zinc-900 mr-auto">{title}</h3>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label={`Cari ${title.toLowerCase()}`}
            ref={searchRef}
            placeholder="Cari...  ( / )"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 w-56 text-xs rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </div>
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={active.includes(f.id)}
            onClick={() => toggle(f.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${active.includes(f.id) ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300'}`}
          >
            {f.label}
          </button>
        ))}
        {groups.length > 0 && (
          <select aria-label="Kelompokkan menurut" value={groupId} onChange={(e) => setGroupId(e.target.value)} className="text-xs border border-zinc-200 rounded-lg px-2 py-1.5 bg-white text-zinc-700">
            <option value="">Tanpa kelompok</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>Kelompok: {g.label}</option>
            ))}
          </select>
        )}
      </div>

      {hasSelection && (
        <div ref={barRef} role="toolbar" aria-label="Aksi untuk baris terpilih" className="px-4 py-2 flex flex-wrap items-center gap-2 bg-emerald-50/70 border-b border-emerald-100 text-xs">
          <span className="font-bold text-emerald-900">{chosen.length} dipilih</span>
          {bulkActions.map((a) => (
            <button
              key={a.label}
              type="button"
              disabled={a.disabled?.(chosen)}
              onClick={() => { a.run(chosen); setSelected([]); }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 font-semibold text-emerald-900 hover:border-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              {a.label}
            </button>
          ))}
          <button type="button" onClick={() => setSelected([])} className="ml-auto px-2 py-1 text-emerald-800 hover:underline cursor-pointer">Batal pilih</button>
        </div>
      )}

      <div ref={bodyRef} className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 text-[11px] font-semibold">
              {selectable && (
                <th scope="col" className="py-2.5 pl-4 w-8">
                  <input type="checkbox" aria-label="Pilih semua baris" checked={allChosen} onChange={() => setSelected(allChosen ? [] : visible.map(rowKey))} className="accent-emerald-600 cursor-pointer" />
                </th>
              )}
              {columns.map((col) => {
                const sortable = Boolean(col.sortValue || col.amount);
                const dir = sort?.key === col.key ? sort.dir : 0;
                return (
                  <th key={col.key} scope="col" aria-sort={dir === 1 ? 'ascending' : dir === -1 ? 'descending' : undefined} className={`py-2.5 px-4 ${col.amount ? 'text-right' : ''}`}>
                    {sortable ? (
                      <button type="button" onClick={() => sortBy(col.key)} className={`inline-flex items-center gap-1 hover:text-zinc-900 cursor-pointer ${dir ? 'text-zinc-900' : ''}`}>
                        {col.label}
                        {dir === 1 && <ArrowUp className="w-3 h-3" aria-hidden="true" />}
                        {dir === -1 && <ArrowDown className="w-3 h-3" aria-hidden="true" />}
                      </button>
                    ) : col.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          {grouped.map((group) => (
            <tbody key={group.name || 'all'} className="divide-y divide-zinc-100">
              {group.name && (
                <tr className="bg-zinc-50/70">
                  {selectable && <td className="pl-4" />}
                  {columns.map((col, i) => (
                    <td key={col.key} className={`py-2 px-4 font-semibold ${col.amount ? 'text-right font-mono tabular-nums text-zinc-700' : 'text-zinc-800'}`}>
                      {i === 0 ? (
                        <button type="button" aria-expanded={!collapsed.includes(group.name)} onClick={() => fold(group.name)} className="inline-flex items-center gap-1 cursor-pointer hover:text-zinc-950">
                          {collapsed.includes(group.name) ? <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
                          {group.name} <span className="text-zinc-400 font-normal">({group.rows.length})</span>
                        </button>
                      ) : col.amount ? formatAmount(sum(group.rows, col)) : ''}
                    </td>
                  ))}
                </tr>
              )}
              {!collapsed.includes(group.name) && group.rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  data-row={rowKey(row)}
                  tabIndex={0}
                  aria-selected={selectable ? selected.includes(rowKey(row)) : undefined}
                  onClick={onOpen ? () => onOpen(row) : undefined}
                  onKeyDown={onOpen ? (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(row); } : undefined}
                  className={`${onOpen ? 'cursor-pointer' : ''} hover:bg-zinc-50 focus:outline-none focus:bg-emerald-50/60 ${selected.includes(rowKey(row)) ? 'bg-emerald-50/50' : ''}`}
                >
                  {selectable && (
                    <td className="py-2.5 pl-4" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" aria-label={`Pilih baris ${rowKey(row)}`} checked={selected.includes(rowKey(row))} onChange={() => pick(rowKey(row))} className="accent-emerald-600 cursor-pointer" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={`py-2.5 px-4 ${col.amount ? 'text-right font-mono tabular-nums' : ''}`}>{col.render(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
          <tfoot>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={span} className="py-8 px-4 text-center text-zinc-400">{emptyText}</td>
              </tr>
            ) : (
              <tr className="border-t border-zinc-200 bg-zinc-50 font-semibold">
                {selectable && <td className="pl-4" />}
                {columns.map((col, i) => (
                  <td key={col.key} className={`py-2.5 px-4 ${col.amount ? 'text-right font-mono tabular-nums text-zinc-900' : 'text-zinc-500'}`}>
                    {col.amount ? formatAmount(sum(visible, col)) : i === 0 ? `${visible.length} baris` : ''}
                  </td>
                ))}
              </tr>
            )}
          </tfoot>
        </table>
      </div>
    </section>
  );
}

const STATUS: Record<string, { label: string; tone: string }> = {
  DRAFT: { label: 'Draft', tone: 'bg-zinc-100 text-zinc-600' },
  UNPAID: { label: 'Belum dibayar', tone: 'bg-amber-50 text-amber-800' },
  PARTIALLY: { label: 'Dibayar sebagian', tone: 'bg-sky-50 text-sky-800' },
  OVERDUE: { label: 'Lewat tempo', tone: 'bg-rose-50 text-rose-700' },
  PAID: { label: 'Lunas', tone: 'bg-emerald-50 text-emerald-700' },
  CANCELLED: { label: 'Dibatalkan', tone: 'bg-zinc-100 text-zinc-500 line-through' },
  CONFIRMED: { label: 'Dikonfirmasi', tone: 'bg-sky-50 text-sky-800' },
  PARTIALLY_DELIVERED: { label: 'Dikirim sebagian', tone: 'bg-amber-50 text-amber-800' },
  DELIVERED: { label: 'Terkirim', tone: 'bg-sky-50 text-sky-800' },
  BILLED: { label: 'Ditagih', tone: 'bg-emerald-50 text-emerald-700' },
  CLOSED: { label: 'Selesai', tone: 'bg-zinc-100 text-zinc-600' },
  ORDERED: { label: 'Dipesan', tone: 'bg-sky-50 text-sky-800' },
  RECEIVED: { label: 'Diterima', tone: 'bg-amber-50 text-amber-800' },
  SUBMITTED: { label: 'Menunggu persetujuan', tone: 'bg-amber-50 text-amber-800' },
  APPROVED: { label: 'Disetujui', tone: 'bg-sky-50 text-sky-800' },
  REJECTED: { label: 'Ditolak', tone: 'bg-rose-50 text-rose-700' },
  PO_GENERATED: { label: 'PO dibuat', tone: 'bg-emerald-50 text-emerald-700' },
  PLANNED: { label: 'Direncanakan', tone: 'bg-zinc-100 text-zinc-600' },
  IN_PROGRESS: { label: 'Berjalan', tone: 'bg-sky-50 text-sky-800' },
  COMPLETED: { label: 'Selesai', tone: 'bg-emerald-50 text-emerald-700' },
  TO_INVOICE: { label: 'Belum ditagih', tone: 'bg-amber-50 text-amber-800' },
  PARTLY_INVOICED: { label: 'Ditagih sebagian', tone: 'bg-sky-50 text-sky-800' },
  INVOICED: { label: 'Sudah ditagih', tone: 'bg-emerald-50 text-emerald-700' },
};

export const statusLabel = (status: string) => STATUS[status]?.label || status;

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS[status]?.tone || 'bg-zinc-100 text-zinc-600'}`}>{statusLabel(status)}</span>
);

/** Download rows as a CSV file the user can open in Excel (semicolon-separated, as Excel in Indonesia expects). */
export function downloadCsv<T>(filename: string, rows: T[], fields: [string, (row: T) => string | number][]) {
  const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const lines = [fields.map(([h]) => cell(h)).join(';'), ...rows.map((row) => fields.map(([, get]) => cell(get(row))).join(';'))];
  const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
