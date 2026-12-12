import React from 'react';
import { BusinessUnit, CatalogProduct } from '../../types/idurarErp';

export interface PickedLine {
  name: string;
  sku: string;
  unit_price?: number;
  bu?: BusinessUnit;
}

interface Props {
  id: string;
  products: CatalogProduct[];
  side: 'sell' | 'buy';
  value: { name: string; sku: string };
  onChange: (line: PickedLine) => void;
}

const input = 'w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white';

// Line product: pick from the catalog (fills name, SKU, price, business unit) or type a new item with its own SKU,
// so stock and the catalog always follow the SKU the user meant.
export const ProductPicker: React.FC<Props> = ({ id, products, side, value, onChange }) => {
  const active = products.filter((p) => p.status !== 'INACTIVE');
  const selected = active.find((p) => p.sku === value.sku);
  const fromProduct = (p: CatalogProduct): PickedLine => ({
    name: p.name,
    sku: p.sku,
    unit_price: side === 'sell' ? p.sell_price : p.purchase_price,
    bu: p.item_type === 'SERVICE' ? 'SERVICE' : 'MATERIAL',
  });
  return (
    <div className="space-y-2">
      <div>
        <label htmlFor={id} className="text-xs text-zinc-600 block mb-1">Produk / jasa</label>
        <select
          id={id}
          value={selected ? selected.sku : ''}
          onChange={(e) => {
            const p = active.find((item) => item.sku === e.target.value);
            onChange(p ? fromProduct(p) : { name: '', sku: '' });
          }}
          className={input}
        >
          <option value="">Item baru (belum ada di katalog)</option>
          {active.map((p) => <option key={p.sku} value={p.sku}>{p.name} · {p.sku}</option>)}
        </select>
      </div>
      {!selected && (
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label htmlFor={`${id}-name`} className="text-xs text-zinc-600 block mb-1">Nama item</label>
            <input id={`${id}-name`} value={value.name} onChange={(e) => onChange({ name: e.target.value, sku: value.sku })} className={input} />
          </div>
          <div>
            <label htmlFor={`${id}-sku`} className="text-xs text-zinc-600 block mb-1">SKU</label>
            <input id={`${id}-sku`} value={value.sku} onChange={(e) => {
              const sku = e.target.value.toUpperCase();
              const p = active.find((item) => item.sku.toUpperCase() === sku);
              onChange(p ? fromProduct(p) : { name: value.name, sku });
            }} className={`${input} font-mono`} />
          </div>
        </div>
      )}
    </div>
  );
};
