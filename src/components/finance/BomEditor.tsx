import React, { useState } from 'react';
import { Bom, Item, StockBalance } from '../../types/erp';
import { BomCostingService } from '../../services/bomCostingService';
import { Layers, Plus, Sparkles, AlertCircle, Clock, ShieldCheck } from 'lucide-react';

interface BomEditorProps {
  boms: Bom[];
  items: Item[];
  stockBalances: StockBalance[];
}

export const BomEditor: React.FC<BomEditorProps> = ({ boms, items, stockBalances }) => {
  const [selectedBomId, setSelectedBomId] = useState<string>(boms[0]?.id || '');

  const itemsMap = new Map(items.map((i) => [i.id, i]));
  const stockMap = new Map(stockBalances.map((s) => [s.itemId, s]));

  const selectedBom = boms.find((b) => b.id === selectedBomId) || boms[0];
  const serviceItem = selectedBom ? itemsMap.get(selectedBom.serviceItemId) : undefined;

  const simulation = selectedBom && serviceItem
    ? BomCostingService.calculateServiceCost(
        selectedBom,
        1,
        stockMap,
        itemsMap,
        serviceItem.sellPrice
      )
    : null;

  const estimatedMargin =
    simulation && serviceItem && serviceItem.sellPrice > 0
      ? Number((((serviceItem.sellPrice - simulation.totalCogs) / serviceItem.sellPrice) * 100).toFixed(1))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 tracking-tight">
            Bill of Materials (BOM) &amp; Biaya Standar Jasa
          </h2>
          <p className="text-xs text-zinc-500">
            Resep standar bahan baku, tarif upah teknisi, dan alokasi overhead per unit layanan
          </p>
        </div>

        {/* BOM selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-zinc-600">Pilih Resep Jasa:</label>
          <select
            value={selectedBomId}
            onChange={(e) => setSelectedBomId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
          >
            {boms.map((b) => {
              const srv = itemsMap.get(b.serviceItemId);
              return (
                <option key={b.id} value={b.id}>
                  {srv?.name || b.id} (v{b.version})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {selectedBom && serviceItem && simulation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Recipe details (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <div>
                <span className="text-[10px] font-mono font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {serviceItem.sku} • v{selectedBom.version}
                </span>
                <h3 className="text-base font-bold text-zinc-900 mt-1">
                  {serviceItem.name}
                </h3>
                <p className="text-xs text-zinc-400">{selectedBom.notes}</p>
              </div>

              <div className="text-right">
                <span className="text-xs text-zinc-400">Harga Jual Standar</span>
                <p className="text-base font-bold text-zinc-900">
                  Rp {serviceItem.sellPrice.toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            {/* Material Recipe Table */}
            <div>
              <h4 className="text-xs font-semibold text-zinc-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-zinc-500" />
                1. Komposisi Bahan Baku (BOM Lines)
              </h4>
              <div className="overflow-x-auto rounded-xl border border-zinc-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                    <tr>
                      <th className="py-2 px-3">Bahan / SKU</th>
                      <th className="py-2 px-2 text-right">Qty Resep</th>
                      <th className="py-2 px-2 text-right">Waste %</th>
                      <th className="py-2 px-2 text-right">Qty Aktual</th>
                      <th className="py-2 px-3 text-right">Avg Cost</th>
                      <th className="py-2 px-3 text-right">Total Biaya</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {simulation.materialUsage.map((mu) => {
                      const mat = itemsMap.get(mu.itemId);
                      return (
                        <tr key={mu.id} className="hover:bg-zinc-50/50">
                          <td className="py-2 px-3 font-medium text-zinc-900">
                            <div>{mat?.name}</div>
                            <span className="text-[10px] font-mono text-zinc-400">
                              {mat?.sku}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-zinc-700">
                            {mu.bomQty} {mat?.uom}
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-amber-700">
                            {selectedBom.lines.find((l) => l.materialItemId === mu.itemId)?.wastePct || 0}%
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-medium text-zinc-900">
                            {mu.actualQty} {mat?.uom}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-zinc-600">
                            Rp {mu.unitCost.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-zinc-900">
                            Rp {mu.totalCost.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-zinc-50 font-semibold border-t border-zinc-200">
                    <tr>
                      <td colSpan={5} className="py-2 px-3 text-right text-zinc-600">
                        Subtotal HPP Bahan:
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-900">
                        Rp {simulation.materialCost.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Labor & Overhead Rates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <span className="text-[11px] font-medium text-zinc-500">2. Tarif Upah Teknisi</span>
                <p className="text-sm font-bold text-zinc-900 mt-1">
                  Rp {selectedBom.rates.laborRate.toLocaleString('id-ID')}
                  <span className="text-xs font-normal text-zinc-500 ml-1">
                    ({selectedBom.rates.laborMode})
                  </span>
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Dicatat ke akun HPP Jasa Upah (5-2200) vs Hutang Upah (2-1200)
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <span className="text-[11px] font-medium text-zinc-500">3. Tarif Alokasi Overhead</span>
                <p className="text-sm font-bold text-zinc-900 mt-1">
                  Rp {selectedBom.rates.overheadValue.toLocaleString('id-ID')}
                  <span className="text-xs font-normal text-zinc-500 ml-1">
                    ({selectedBom.rates.overheadMode})
                  </span>
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Dicatat ke akun HPP Jasa Overhead (5-2300) vs Alokasi Kontra (5-2900)
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: Costing & Margin Simulation (5 cols) */}
          <div className="lg:col-span-5 bg-zinc-950 text-white rounded-2xl p-5 shadow-sm space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-semibold text-white text-sm">
                    Simulasi Margin &amp; HPP Real-time
                  </h3>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800">
                  Margin: {estimatedMargin}%
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Harga Jual Jasa:</span>
                  <span className="font-semibold text-white font-mono">
                    Rp {serviceItem.sellPrice.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="pt-2 border-t border-zinc-800 space-y-1.5">
                  <div className="flex justify-between text-zinc-400">
                    <span>(a) HPP Bahan (BOM × Avg Cost):</span>
                    <span className="text-rose-400 font-mono">
                      - Rp {simulation.materialCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>(b) Biaya Upah Teknisi:</span>
                    <span className="text-rose-400 font-mono">
                      - Rp {simulation.laborCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>(c) Alokasi Biaya Overhead:</span>
                    <span className="text-rose-400 font-mono">
                      - Rp {simulation.overheadCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between font-bold text-white pt-2 border-t border-zinc-800">
                  <span>Total HPP Jasa:</span>
                  <span className="text-rose-400 font-mono">
                    Rp {simulation.totalCogs.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="flex justify-between font-bold text-base text-emerald-400 pt-2 border-t-2 border-zinc-800">
                  <span>Estimasi Laba Kotor:</span>
                  <span className="font-mono">
                    Rp {(serviceItem.sellPrice - simulation.totalCogs).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400 space-y-1">
                <p className="font-semibold text-zinc-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Jaminan Otomasi (PRD §3.3 &amp; §3.6):
                </p>
                <p>
                  Saat Service Order berstatus <strong>COMPLETED</strong>, sistem otomatis memotong stok bahan kimia di gudang dan membentuk 3 jurnal HPP secara simultan.
                </p>
              </div>
            </div>

            <div className="text-[11px] text-zinc-500 italic text-center">
              * Versi BOM v{selectedBom.version} berlaku efektif sejak {selectedBom.effectiveDate}.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
