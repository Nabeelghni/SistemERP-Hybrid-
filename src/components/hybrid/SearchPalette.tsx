import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';

export interface SearchRecord {
  id: string;
  label: string;
  detail: string;
  category: string;
  module: string;
  submenu?: string;
  actionLabel?: string;
}

interface SearchPaletteProps {
  open: boolean;
  records: SearchRecord[];
  onClose: () => void;
  onNavigate: (module: string, submenu?: string) => void;
}

export const SearchPalette: React.FC<SearchPaletteProps> = ({ open, records, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return records.slice(0, 8);
    return records.filter((record) =>
      `${record.label} ${record.detail} ${record.category}`.toLowerCase().includes(q),
    ).slice(0, 20);
  }, [query, records]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[85] flex items-start justify-center p-4 sm:pt-24">
      <button type="button" className="absolute inset-0 bg-slate-900/25" aria-label="Tutup pencarian" onClick={onClose} />
      <div className="relative w-full max-w-xl rounded-3xl glass-apple-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/70">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((index) => Math.min(results.length - 1, index + 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((index) => Math.max(0, index - 1));
              } else if (event.key === 'Enter' && results[activeIndex]) {
                const item = results[activeIndex];
                onNavigate(item.module, item.submenu);
                onClose();
              }
            }}
            placeholder="Cari produk, faktur, mitra, atau jurnal"
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="p-1 cursor-pointer text-slate-500" aria-label="Tutup">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {query.trim() && results.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-slate-500">Tidak ada data yang cocok.</p>
          )}
          {results.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => {
                onNavigate(item.module, item.submenu);
                onClose();
              }}
              className={`w-full text-left px-3 py-2 rounded-xl cursor-pointer ${index === activeIndex ? 'bg-emerald-50' : 'hover:bg-white/70'}`}
            >
              <span className="block text-xs font-bold text-slate-900">{item.label}</span>
              <span className="block text-[11px] text-slate-500">{item.category} · {item.detail}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};
