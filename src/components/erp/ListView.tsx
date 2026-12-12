import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

export interface ListColumn<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  /** Numeric columns are right-aligned and totalled per group and overall. */
  amount?: (row: T) => number;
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
}

// Odoo-style list: one search box, toggleable filters, group by, column totals; a row opens its form.
export function ListView<T>({ title, rows, rowKey, columns, searchText, filters = [], groups = [], initialFilters = [], onOpen, formatAmount, emptyText = 'Belum ada data.' }: ListViewProps<T>) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string[]>(initialFilters);
  const [groupId, setGroupId] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const on = filters.filter((f) => active.includes(f.id));
    return rows.filter((row) => (!q || searchText(row).toLowerCase().includes(q)) && on.every((f) => f.test(row)));
  }, [rows, query, active, filters, searchText]);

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

  return (
    <section className="bg-white rounded-2xl border border-zinc-200 overflow-hidden" aria-label={title}>
      <div className="px-4 py-3 border-b border-zinc-100 flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-zinc-900 mr-auto">{title}</h3>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label={`Cari ${title.toLowerCase()}`}
            placeholder="Cari..."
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
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${active.includes(f.id) ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300'}`}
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

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 text-[11px] font-semibold">
              {columns.map((col) => (
                <th key={col.key} scope="col" className={`py-2.5 px-4 ${col.amount ? 'text-right' : ''}`}>{col.label}</th>
              ))}
            </tr>
          </thead>
          {grouped.map((group) => (
            <tbody key={group.name || 'all'} className="divide-y divide-zinc-100">
              {group.name && (
                <tr className="bg-zinc-50/70">
                  {columns.map((col, i) => (
                    <td key={col.key} className={`py-2 px-4 font-semibold ${col.amount ? 'text-right font-mono tabular-nums text-zinc-700' : 'text-zinc-800'}`}>
                      {i === 0 ? <>{group.name} <span className="text-zinc-400 font-normal">({group.rows.length})</span></> : col.amount ? formatAmount(sum(group.rows, col)) : ''}
                    </td>
                  ))}
                </tr>
              )}
              {group.rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  tabIndex={onOpen ? 0 : undefined}
                  onClick={onOpen ? () => onOpen(row) : undefined}
                  onKeyDown={onOpen ? (e) => { if (e.key === 'Enter') onOpen(row); } : undefined}
                  className={onOpen ? 'cursor-pointer hover:bg-zinc-50 focus:outline-none focus:bg-zinc-100' : ''}
                >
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
                <td colSpan={columns.length} className="py-8 px-4 text-center text-zinc-400">{emptyText}</td>
              </tr>
            ) : (
              <tr className="border-t border-zinc-200 bg-zinc-50 font-semibold">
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
