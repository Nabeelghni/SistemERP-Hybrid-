import React, { useState } from 'react';
import { FixedAsset } from '../../types/idurarErp';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

interface FixedAssetsViewProps {
  assets: FixedAsset[];
  currencySymbol: string;
  onDepreciate: (assetId: string, date: string) => { ok: boolean; error?: string; amount?: number };
  onWriteOff: (assetId: string, date: string) => { ok: boolean; error?: string };
  onAdd: (draft: Omit<FixedAsset, 'id' | 'accum_depreciation' | 'status'>) => { ok: boolean; error?: string };
}

const money = (symbol: string, value: number) => formatMoneyRealtime(value, symbol);

export const FixedAssetsView: React.FC<FixedAssetsViewProps> = ({ assets, currencySymbol, onDepreciate, onWriteOff, onAdd }) => {
  const [message, setMessage] = useState<string | null>(null);
  const [date, setDate] = useState(() => todayIso());
  const [draft, setDraft] = useState({
    code: 'FA-BARU-01',
    name: '',
    location: 'Kantor Pusat',
    division: 'OPERATIONS',
    method: 'STRAIGHT_LINE' as FixedAsset['method'],
    cost: 0,
    salvage: 0,
    usefulLifeMonths: 60,
    acquired_date: '2026-11-06',
  });

  const act = (work: () => { ok: boolean; error?: string; amount?: number }, success: string) => {
    try {
      const result = work();
      setMessage(result.ok ? success : result.error || 'Jurnal ditolak.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Jurnal ditolak.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs">
        <h3 className="text-base font-bold text-zinc-900">Register Aset Tetap</h3>
        <p className="text-xs text-zinc-500 mt-1">Penyusutan, alokasi per divisi, dan penghapusan membukukan jurnal berpasangan. Buku besar tetap dalam IDR.</p>
        {message && <p className="mt-3 text-xs font-semibold text-slate-700">{message}</p>}
        <label className="mt-3 block text-[11px] font-bold text-slate-600">Tanggal jurnal
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-xs" />
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-3">Aset</th>
              <th className="py-3 px-3">Divisi</th>
              <th className="py-3 px-3">Metode</th>
              <th className="py-3 px-3 text-right">Perolehan</th>
              <th className="py-3 px-3 text-right">Akumulasi</th>
              <th className="py-3 px-3 text-right">Nilai buku</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {assets.map((asset) => {
              const nbv = asset.cost - asset.accum_depreciation;
              return (
                <tr key={asset.id}>
                  <td className="py-3 px-3"><div className="font-bold text-zinc-900">{asset.code}</div><div className="text-zinc-500">{asset.name} · {asset.location}</div></td>
                  <td className="py-3 px-3">{asset.division}</td>
                  <td className="py-3 px-3">{asset.method === 'STRAIGHT_LINE' ? 'Garis lurus' : 'Saldo menurun'} · {asset.usefulLifeMonths} bln</td>
                  <td className="py-3 px-3 text-right font-mono">{money(currencySymbol, asset.cost)}</td>
                  <td className="py-3 px-3 text-right font-mono">{money(currencySymbol, asset.accum_depreciation)}</td>
                  <td className="py-3 px-3 text-right font-mono font-bold">{money(currencySymbol, nbv)}</td>
                  <td className="py-3 px-3">{asset.status === 'ACTIVE' ? 'Aktif' : 'Dihapus'}</td>
                  <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                    {asset.status === 'ACTIVE' && (
                      <>
                        <button type="button" className="px-2 py-1 rounded-lg bg-zinc-900 text-white cursor-pointer" onClick={() => act(() => onDepreciate(asset.id, date), `Penyusutan ${asset.code} dibukukan dan dialokasikan ke ${asset.division}.`)}>Susutkan</button>
                        <button type="button" className="px-2 py-1 rounded-lg border border-rose-200 text-rose-700 cursor-pointer" onClick={() => act(() => onWriteOff(asset.id, date), `${asset.code} dihapus dari buku.`)}>Hapus buku</button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs grid sm:grid-cols-2 gap-3" onSubmit={(event) => {
        event.preventDefault();
        act(() => onAdd({ ...draft, asset_account: '1-2100', accum_account: '1-2900', expense_account: '6-5100' }), `Aset ${draft.code} dicatat. Kas bank berkurang sebesar harga perolehan.`);
      }}>
        <h3 className="sm:col-span-2 text-sm font-bold text-zinc-900">Perolehan aset</h3>
        <input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Kode" />
        <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Nama aset" required />
        <input value={draft.division} onChange={(event) => setDraft({ ...draft, division: event.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Divisi alokasi" />
        <select value={draft.method} onChange={(event) => setDraft({ ...draft, method: event.target.value as FixedAsset['method'] })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
          <option value="STRAIGHT_LINE">Garis lurus</option>
          <option value="DECLINING">Saldo menurun</option>
        </select>
        <input type="number" min="1" value={draft.cost || ''} onChange={(event) => setDraft({ ...draft, cost: Number(event.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Harga perolehan" required />
        <input type="number" min="1" value={draft.usefulLifeMonths} onChange={(event) => setDraft({ ...draft, usefulLifeMonths: Number(event.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Umur (bulan)" />
        <button type="submit" className="sm:col-span-2 w-fit px-3 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold cursor-pointer">Catat perolehan</button>
      </form>
    </div>
  );
};
