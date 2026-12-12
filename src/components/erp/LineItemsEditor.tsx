import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BusinessUnit, CatalogProduct } from '../../types/idurarErp';

export interface DocLine {
  name: string;
  sku: string;
  qty: number;
  unit_price: number;
  bu: BusinessUnit;
}

export const emptyLine = (): DocLine => ({ name: '', sku: '', qty: 1, unit_price: 0, bu: 'SERVICE' });

// Why the lines cannot be saved yet, or null. Mirrors priceLines() in the store so the form explains before it posts.
export const checkLines = (lines: DocLine[]) => {
  if (lines.length === 0) return 'Tambahkan minimal satu baris.';
  const bad = lines.findIndex((l) => !l.name.trim() || !l.sku.trim());
  if (bad >= 0) return `Baris ${bad + 1}: pilih produk dari katalog, atau isi nama dan SKU item baru.`;
  const qty = lines.findIndex((l) => !(l.qty > 0) || !(l.unit_price >= 0));
  if (qty >= 0) return `Baris ${qty + 1}: jumlah harus lebih dari nol dan harga tidak boleh negatif.`;
  return null;
};

const cell = 'w-full text-xs px-2 py-1.5 rounded-lg border border-zinc-200 bg-white';
const rp = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;

interface Props {
  lines: DocLine[];
  onChange: (lines: DocLine[]) => void;
  products: CatalogProduct[];
  side: 'sell' | 'buy';
  taxRate: number;
}

// Odoo-style order lines: one row per product, add/remove rows, totals and VAT shown live.
export const LineItemsEditor: React.FC<Props> = ({ lines, onChange, products, side, taxRate }) => {
  const active = products.filter((p) => p.status !== 'INACTIVE');
  const set = (i: number, patch: Partial<DocLine>) => onChange(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const pick = (i: number, sku: string) => {
    const p = active.find((item) => item.sku === sku);
    if (!p) return set(i, { name: '', sku: '' });
    set(i, {
      name: p.name,
      sku: p.sku,
      unit_price: side === 'sell' ? p.sell_price : p.purchase_price,
      bu: p.item_type === 'SERVICE' ? 'SERVICE' : 'MATERIAL',
    });
  };
  const subtotal = lines.reduce((s, l) => s + (l.qty > 0 ? l.qty : 0) * (l.unit_price > 0 ? l.unit_price : 0), 0);
  const tax = Math.round(subtotal * (taxRate || 0)) / 100;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-zinc-200">
        <table className="w-full text-xs">
          <thead className="bg-zinc-50 text-zinc-600">
            <tr>
              <th className="text-left font-semibold px-2 py-2 w-[38%]">Produk / jasa</th>
              <th className="text-left font-semibold px-2 py-2">Unit</th>
              <th className="text-right font-semibold px-2 py-2 w-16">Jumlah</th>
              <th className="text-right font-semibold px-2 py-2 w-28">Harga satuan</th>
              <th className="text-right font-semibold px-2 py-2 w-28">Subtotal</th>
              <th className="w-8" aria-label="Hapus baris" />
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const known = active.some((p) => p.sku === l.sku);
              return (
                <tr key={i} className="border-t border-zinc-100 align-top">
                  <td className="px-2 py-1.5 space-y-1">
                    <select aria-label={`Produk baris ${i + 1}`} value={known ? l.sku : ''} onChange={(e) => pick(i, e.target.value)} className={cell}>
                      <option value="">Item baru (belum ada di katalog)</option>
                      {active.map((p) => <option key={p.sku} value={p.sku}>{p.name} · {p.sku}</option>)}
                    </select>
                    {!known && (
                      <div className="grid grid-cols-3 gap-1">
                        <input aria-label={`Nama item baris ${i + 1}`} placeholder="Nama item" value={l.name} onChange={(e) => set(i, { name: e.target.value })} className={`${cell} col-span-2`} />
                        <input aria-label={`SKU baris ${i + 1}`} placeholder="SKU" value={l.sku} onChange={(e) => set(i, { sku: e.target.value.toUpperCase() })} className={cell} />
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <select aria-label={`Unit bisnis baris ${i + 1}`} value={l.bu} onChange={(e) => set(i, { bu: e.target.value as BusinessUnit })} className={cell}>
                      <option value="MATERIAL">Barang</option>
                      <option value="SERVICE">Jasa</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input aria-label={`Jumlah baris ${i + 1}`} type="number" min={0} step="any" value={l.qty} onChange={(e) => set(i, { qty: Number(e.target.value) })} className={`${cell} text-right tabular-nums`} />
                  </td>
                  <td className="px-2 py-1.5">
                    <input aria-label={`Harga baris ${i + 1}`} type="number" min={0} step="any" value={l.unit_price} onChange={(e) => set(i, { unit_price: Number(e.target.value) })} className={`${cell} text-right tabular-nums`} />
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums font-semibold text-zinc-800">{rp(l.qty * l.unit_price || 0)}</td>
                  <td className="px-1 py-1.5">
                    <button
                      type="button"
                      aria-label={`Hapus baris ${i + 1}`}
                      disabled={lines.length === 1}
                      onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => onChange([...lines, emptyLine()])}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 px-2 py-1.5 rounded-lg hover:bg-zinc-100 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah baris
        </button>
        <dl className="text-xs tabular-nums min-w-52 space-y-1">
          <div className="flex justify-between gap-6"><dt className="text-zinc-500">Subtotal</dt><dd>{rp(subtotal)}</dd></div>
          <div className="flex justify-between gap-6"><dt className="text-zinc-500">PPN {taxRate}%</dt><dd>{rp(tax)}</dd></div>
          <div className="flex justify-between gap-6 border-t border-zinc-200 pt-1 font-bold text-zinc-900"><dt>Total</dt><dd>{rp(subtotal + tax)}</dd></div>
        </dl>
      </div>
    </div>
  );
};
