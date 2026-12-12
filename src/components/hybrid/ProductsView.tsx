import React, { useEffect, useMemo, useState } from 'react';
import { askConfirm } from '../common/DialogHost';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Archive,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CatalogProduct, StockAdjustment } from '../../types/idurarErp';
import { CatalogSources, skuIsReferenced, stockOnHand } from '../../store/productCatalog';
import { exportToCsv } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';

interface ProductsViewProps {
  products: CatalogProduct[];
  stockAdjustments: StockAdjustment[];
  sources: CatalogSources;
  currencySymbol: string;
  activeSubmenu: string;
  storageError: string | null;
  onDismissError: () => void;
  onSave: (product: CatalogProduct) => { ok: boolean; error?: string };
  onSetStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') => void;
  onDelete: (id: string) => { ok: boolean; error?: string };
  onAdjust: (sku: string, qtyDelta: number, reason: string) => { ok: boolean; error?: string };
}

type SortKey = 'name' | 'sku' | 'sell_price' | 'stock' | 'status';
type FormState = Omit<CatalogProduct, 'created_at'> & { created_at?: string };

const emptyForm = (): FormState => ({
  id: `prd-${Date.now()}`,
  sku: '',
  name: '',
  category: 'Material',
  description: '',
  uom: 'unit',
  item_type: 'MATERIAL',
  business_unit: 'MATERIAL',
  purchase_price: 0,
  sell_price: 0,
  min_stock: 0,
  status: 'ACTIVE',
});

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  stockAdjustments,
  sources,
  currencySymbol,
  activeSubmenu,
  storageError,
  onDismissError,
  onSave,
  onSetStatus,
  onDelete,
  onAdjust,
}) => {
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CatalogProduct | null>(null);
  const [adjustFor, setAdjustFor] = useState<CatalogProduct | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const pageSize = 8;

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 280);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setForm(null);
        setDetail(null);
        setAdjustFor(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const rows = useMemo(() => {
    return products.map((product) => ({
      product,
      stock: stockOnHand(product, sources, stockAdjustments),
      referenced: skuIsReferenced(product.sku, sources),
    }));
  }, [products, sources, stockAdjustments]);

  const scoped = useMemo(() => {
    return rows.filter(({ product }) => {
      if (activeSubmenu === 'produk-jasa') return product.item_type === 'SERVICE';
      if (activeSubmenu === 'produk-stok') return product.item_type === 'MATERIAL';
      if (activeSubmenu === 'produk-material') return product.item_type === 'MATERIAL';
      return true;
    });
  }, [rows, activeSubmenu]);

  const metrics = useMemo(() => {
    const active = scoped.filter((row) => row.product.status === 'ACTIVE').length;
    const inactive = scoped.filter((row) => row.product.status === 'INACTIVE').length;
    const stocked = scoped.filter((row) => row.stock !== null);
    const low = stocked.filter((row) => (row.stock || 0) <= row.product.min_stock).length;
    const value = stocked.reduce((sum, row) => sum + Math.max(0, row.stock || 0) * row.product.purchase_price, 0);
    return { total: scoped.length, active, inactive, low, value, hasStock: stocked.length > 0 };
  }, [scoped]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scoped.filter(({ product }) => {
      if (statusFilter !== 'ALL' && product.status !== statusFilter) return false;
      if (!q) return true;
      return [product.name, product.sku, product.category, product.uom].some((field) =>
        field.toLowerCase().includes(q),
      );
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      const stockA = a.stock ?? -1;
      const stockB = b.stock ?? -1;
      const left = sortKey === 'stock' ? stockA : sortKey === 'sell_price' ? a.product.sell_price : a.product[sortKey];
      const right = sortKey === 'stock' ? stockB : sortKey === 'sell_price' ? b.product.sell_price : b.product[sortKey];
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * dir;
      return String(left).localeCompare(String(right), 'id') * dir;
    });
    return list;
  }, [scoped, query, statusFilter, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, activeSubmenu, sortKey, sortDir]);

  const money = (value: number) => formatMoneyRealtime(value, currencySymbol);

  const submitForm = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const result = onSave({ ...form, created_at: form.created_at || new Date().toISOString() });
    if (!result.ok) {
      setFormError(result.error || 'Produk gagal disimpan.');
      return;
    }
    setForm(null);
    setFormError(null);
  };

  const submitAdjust = (event: React.FormEvent) => {
    event.preventDefault();
    if (!adjustFor) return;
    const result = onAdjust(adjustFor.sku, Number(adjustQty), adjustReason);
    if (!result.ok) {
      setActionError(result.error || 'Penyesuaian gagal.');
      return;
    }
    setAdjustFor(null);
    setAdjustQty('');
    setAdjustReason('');
    setActionError(null);
  };

  const title = activeSubmenu === 'produk-jasa'
    ? 'Entitas Jasa'
    : activeSubmenu === 'produk-stok'
      ? 'Monitoring Inventori'
      : 'Entitas Material';

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Master Produk</p>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">Katalog berasal dari SKU yang sudah dipakai transaksi, lalu disimpan di basis data lokal yang sama.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportToCsv('produk-hybrid-erp', [
              { header: 'SKU', key: 'sku' },
              { header: 'Nama', key: 'name' },
              { header: 'Kategori', key: 'category' },
              { header: 'Satuan', key: 'uom' },
              { header: 'Harga Jual', key: 'sell' },
              { header: 'Harga Beli', key: 'buy' },
              { header: 'Stok', key: 'stock' },
              { header: 'Status', key: 'status' },
            ], filtered.map((row) => ({
              sku: row.product.sku,
              name: row.product.name,
              category: row.product.category,
              uom: row.product.uom,
              sell: row.product.sell_price,
              buy: row.product.purchase_price,
              stock: row.stock ?? '',
              status: row.product.status,
            })))}
            className="px-3 py-2 rounded-xl glass-pill text-xs font-bold text-slate-700 cursor-pointer"
          >
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => {
              const next = emptyForm();
              if (activeSubmenu === 'produk-jasa') {
                next.item_type = 'SERVICE';
                next.business_unit = 'SERVICE';
                next.category = 'Jasa';
                next.uom = 'layanan';
              }
              setFormError(null);
              setForm(next);
            }}
            className="px-3 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Produk
          </button>
        </div>
      </div>

      {storageError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start justify-between gap-3">
          <div className="flex gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Basis data tidak terbaca</p>
              <p>{storageError} Ini bukan daftar produk kosong.</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button type="button" onClick={onDismissError} className="px-2 py-1 rounded-lg bg-white border border-rose-200 font-bold cursor-pointer">Tutup</button>
            <button type="button" onClick={() => window.location.reload()} className="px-2 py-1 rounded-lg bg-white border border-rose-200 font-bold cursor-pointer">Coba lagi</button>
          </div>
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex justify-between gap-3">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-bold cursor-pointer">Tutup</button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          ['Total', metrics.total],
          ['Aktif', metrics.active],
          ['Nonaktif', metrics.inactive],
          ['Stok rendah', metrics.low],
          ['Nilai persediaan', metrics.hasStock ? money(metrics.value) : 'Tidak ada stok'],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl glass-apple-card p-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">{label}</p>
            <p className="text-sm font-black text-slate-900 mt-1 truncate">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl glass-apple-card p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, SKU, atau kategori"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/80 border border-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="rounded-xl bg-white/80 border border-white text-xs px-3 py-2">
            <option value="ALL">Semua status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
          </select>
          <select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)} className="rounded-xl bg-white/80 border border-white text-xs px-3 py-2">
            <option value="name">Urutkan nama</option>
            <option value="sku">Urutkan SKU</option>
            <option value="sell_price">Urutkan harga jual</option>
            <option value="stock">Urutkan stok</option>
            <option value="status">Urutkan status</option>
          </select>
          <button type="button" onClick={() => setSortDir((dir) => dir === 'asc' ? 'desc' : 'asc')} className="rounded-xl glass-pill px-3 py-2 text-xs font-bold cursor-pointer">
            {sortDir === 'asc' ? 'Naik' : 'Turun'}
          </button>
          {(query || statusFilter !== 'ALL') && (
            <button type="button" onClick={() => { setQuery(''); setStatusFilter('ALL'); }} className="rounded-xl px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer">
              Bersihkan
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-12 rounded-xl bg-white/50 animate-pulse" />
            ))}
          </div>
        ) : storageError ? null : scoped.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Package className="w-8 h-8 mx-auto text-emerald-600" />
            <p className="text-sm font-bold text-slate-800">Belum ada produk pada tampilan ini</p>
            <p className="text-xs text-slate-500">Daftarkan produk pertama. Stok fisik hanya berubah lewat pembelian, penjualan, atau penyesuaian.</p>
            <button type="button" onClick={() => setForm(emptyForm())} className="px-3 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer">Tambah Produk</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">Tidak ada produk yang cocok dengan pencarian atau filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Produk</th>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Kategori</th>
                  <th className="py-2 pr-3">Satuan</th>
                  <th className="py-2 pr-3">Harga jual</th>
                  <th className="py-2 pr-3">Harga beli</th>
                  <th className="py-2 pr-3">Stok</th>
                  <th className="py-2 pr-3">Min</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map(({ product, stock, referenced }) => (
                  <tr key={product.id} className="border-t border-white/70 text-slate-800">
                    <td className="py-2.5 pr-3 font-bold">{product.name}</td>
                    <td className="py-2.5 pr-3 font-mono">{product.sku}</td>
                    <td className="py-2.5 pr-3">{product.category}</td>
                    <td className="py-2.5 pr-3">{product.uom}</td>
                    <td className="py-2.5 pr-3">{money(product.sell_price)}</td>
                    <td className="py-2.5 pr-3">{money(product.purchase_price)}</td>
                    <td className="py-2.5 pr-3">{stock === null ? '—' : stock}</td>
                    <td className="py-2.5 pr-3">{product.item_type === 'SERVICE' ? '—' : product.min_stock}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${product.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                        {product.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-1">
                        <button type="button" title="Lihat" onClick={() => setDetail(product)} className="p-1.5 rounded-lg hover:bg-white cursor-pointer"><Package className="w-3.5 h-3.5" /></button>
                        <button type="button" title="Ubah" onClick={() => { setFormError(null); setForm(product); }} className="p-1.5 rounded-lg hover:bg-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                        {product.item_type === 'MATERIAL' && (
                          <button type="button" title="Penyesuaian stok" onClick={() => { setActionError(null); setAdjustFor(product); }} className="p-1.5 rounded-lg hover:bg-white cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
                        )}
                        <button
                          type="button"
                          title={product.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                          onClick={() => onSetStatus(product.id, product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                          className="p-1.5 rounded-lg hover:bg-white cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Hapus"
                          onClick={async () => {
                            if (referenced) {
                              setActionError('Produk masih dipakai transaksi. Nonaktifkan saja agar riwayat keuangan tetap utuh.');
                              return;
                            }
                            if (await askConfirm(`Hapus ${product.name}? Produk yang belum pernah dipakai transaksi akan dihapus dari katalog.`)) {
                              const result = onDelete(product.id);
                              if (!result.ok) setActionError(result.error || 'Gagal menghapus.');
                            }
                          }}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > pageSize && (
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>{filtered.length} produk</span>
            <div className="flex gap-2">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="px-2 py-1 rounded-lg glass-pill disabled:opacity-40 cursor-pointer">Sebelumnya</button>
              <span className="py-1">{safePage} / {pageCount}</span>
              <button type="button" disabled={safePage >= pageCount} onClick={() => setPage((value) => value + 1)} className="px-2 py-1 rounded-lg glass-pill disabled:opacity-40 cursor-pointer">Berikutnya</button>
            </div>
          </div>
        )}
      </div>

      {form && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-3 sm:p-6">
          <button type="button" className="absolute inset-0 bg-slate-900/30" aria-label="Tutup formulir" onClick={() => setForm(null)} />
          <form onSubmit={submitForm} className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl glass-apple-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">{form.created_at ? 'Ubah produk' : 'Produk baru'}</h3>
              <button type="button" onClick={() => setForm(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            {formError && <p className="text-xs text-rose-700 bg-rose-50 rounded-xl p-2">{formError}</p>}
            <label className="block text-[11px] font-bold text-slate-600">Nama
              <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </label>
            <label className="block text-[11px] font-bold text-slate-600">SKU
              <input required value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[11px] font-bold text-slate-600">Kategori
                <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </label>
              <label className="block text-[11px] font-bold text-slate-600">Satuan
                <input value={form.uom} onChange={(event) => setForm({ ...form, uom: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </label>
            </div>
            <label className="block text-[11px] font-bold text-slate-600">Deskripsi
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" rows={2} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[11px] font-bold text-slate-600">Jenis
                <select value={form.item_type} onChange={(event) => setForm({ ...form, item_type: event.target.value as FormState['item_type'], business_unit: event.target.value === 'SERVICE' ? 'SERVICE' : 'MATERIAL' })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">
                  <option value="MATERIAL">Material</option>
                  <option value="SERVICE">Jasa</option>
                </select>
              </label>
              <label className="block text-[11px] font-bold text-slate-600">Status
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as FormState['status'] })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">
                  <option value="ACTIVE">Aktif</option>
                  <option value="INACTIVE">Nonaktif</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-[11px] font-bold text-slate-600">Harga beli
                <input type="number" min="0" value={form.purchase_price} onChange={(event) => setForm({ ...form, purchase_price: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </label>
              <label className="block text-[11px] font-bold text-slate-600">Harga jual
                <input type="number" min="0" value={form.sell_price} onChange={(event) => setForm({ ...form, sell_price: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </label>
              <label className="block text-[11px] font-bold text-slate-600">Stok minimum
                <input type="number" min="0" disabled={form.item_type === 'SERVICE'} value={form.min_stock} onChange={(event) => setForm({ ...form, min_stock: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:opacity-50" />
              </label>
            </div>
            <p className="text-[10px] text-slate-500">Stok saat ini tidak diubah di formulir ini. Gunakan penyesuaian stok, pembelian, atau penjualan.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">Batal</button>
              <button type="submit" className="px-3 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer">Simpan</button>
            </div>
          </form>
        </div>,
        document.body,
      )}

      {detail && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-3">
          <button type="button" className="absolute inset-0 bg-slate-900/30" aria-label="Tutup detail" onClick={() => setDetail(null)} />
          <div className="relative w-full max-w-md rounded-3xl glass-apple-card p-5 space-y-2 text-xs text-slate-700">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-black text-slate-900">{detail.name}</h3>
                <p className="font-mono text-[11px]">{detail.sku}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p>{detail.description || 'Tidak ada deskripsi.'}</p>
            <p>Dipakai transaksi: {skuIsReferenced(detail.sku, sources) ? 'Ya, riwayat dipertahankan' : 'Belum'}</p>
            <p>Stok: {stockOnHand(detail, sources, stockAdjustments) ?? 'Tidak berlaku untuk jasa'}</p>
            <p>Harga jual {money(detail.sell_price)} · Harga beli {money(detail.purchase_price)}</p>
          </div>
        </div>,
        document.body,
      )}

      {adjustFor && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-3">
          <button type="button" className="absolute inset-0 bg-slate-900/30" aria-label="Tutup penyesuaian" onClick={() => setAdjustFor(null)} />
          <form onSubmit={submitAdjust} className="relative w-full max-w-md rounded-3xl glass-apple-card p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900">Penyesuaian stok · {adjustFor.sku}</h3>
            <p className="text-[11px] text-slate-500">Catatan ini menambah atau mengurangi stok. Jurnal akuntansi tidak diubah otomatis.</p>
            {actionError && <p className="text-xs text-rose-700">{actionError}</p>}
            <label className="block text-[11px] font-bold text-slate-600">Perubahan jumlah
              <input required type="number" step="any" value={adjustQty} onChange={(event) => setAdjustQty(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </label>
            <label className="block text-[11px] font-bold text-slate-600">Alasan
              <input required value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustFor(null)} className="px-3 py-2 text-xs font-bold cursor-pointer">Batal</button>
              <button type="submit" className="px-3 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer">Catat</button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </div>
  );
};
