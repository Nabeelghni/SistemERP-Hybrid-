import React, { useState } from 'react';
import { ChartOfAccount, Partner } from '../../types/idurarErp';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';
import { isHeaderAccount } from '../../store/hybridErpStore';

export type DirectBillPayload = { vendor_id: string; number: string; date: string; due_date: string; account_code: string; amount: number; withTax: boolean; description: string };

interface Props {
  partners: Partner[];
  coa: ChartOfAccount[];
  currencySymbol: string;
  taxRate: number;
  paymentTermDays: number;
  onSubmit: (payload: DirectBillPayload) => { ok: boolean; error?: string };
  onClose: (message?: string) => void;
}

// Supplier bill without a PO: rent, utilities, services, small purchases charged straight to an account.
export function DirectBillModal({ partners, coa, currencySymbol, taxRate, paymentTermDays, onSubmit, onClose }: Props) {
  const vendors = partners.filter((p) => p.type === 'VENDOR');
  const accounts = coa.filter((a) => !isHeaderAccount(a, coa) && (a.category === 'EXPENSE' || a.category === 'COGS' || (a.category === 'ASSET' && !/^1-1[1-3]/.test(a.code))));
  const [form, setForm] = useState<DirectBillPayload>({
    vendor_id: vendors[0]?.id || '',
    number: '',
    date: todayIso(),
    due_date: todayIso(paymentTermDays),
    account_code: accounts.find((a) => a.category === 'EXPENSE')?.code || accounts[0]?.code || '',
    amount: 0,
    withTax: true,
    description: '',
  });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<DirectBillPayload>) => setForm({ ...form, ...patch });
  const tax = form.withTax ? Math.round((form.amount || 0) * taxRate) / 100 : 0;
  const input = 'mt-1 w-full text-xs px-3 py-2 rounded-xl border border-zinc-200';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = onSubmit(form);
    if (!result.ok) {
      setError(result.error || 'Tagihan gagal dicatat.');
      return;
    }
    onClose(`Tagihan ${form.number} dicatat.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200">
        <h3 className="text-base font-bold text-zinc-900">Tagihan pemasok tanpa PO</h3>
        <p className="text-xs text-zinc-500 mt-1">Untuk sewa, listrik, jasa, atau pembelian kecil. Barang stok sebaiknya lewat PO dan penerimaan barang.</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
          <label className="block text-xs font-semibold text-zinc-700">
            Pemasok
            <select required value={form.vendor_id} onChange={(e) => set({ vendor_id: e.target.value })} className={input}>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-zinc-700">
              Nomor tagihan pemasok
              <input required value={form.number} onChange={(e) => set({ number: e.target.value })} className={`${input} font-mono`} />
            </label>
            <label className="text-xs font-semibold text-zinc-700">
              Nilai sebelum pajak
              <input type="number" min="0" step="any" required value={form.amount || ''} onChange={(e) => set({ amount: Number(e.target.value) })} className={`${input} font-mono`} />
            </label>
            <label className="text-xs font-semibold text-zinc-700">
              Tanggal tagihan
              <input type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} className={input} />
            </label>
            <label className="text-xs font-semibold text-zinc-700">
              Jatuh tempo
              <input type="date" required value={form.due_date} onChange={(e) => set({ due_date: e.target.value })} className={input} />
            </label>
          </div>
          <label className="block text-xs font-semibold text-zinc-700">
            Dibebankan ke akun
            <select required value={form.account_code} onChange={(e) => set({ account_code: e.target.value })} className={input}>
              {accounts.map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-zinc-700">
            Keterangan
            <input required value={form.description} onChange={(e) => set({ description: e.target.value })} className={input} />
          </label>
          <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-xs space-y-1.5">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.withTax} onChange={(e) => set({ withTax: e.target.checked })} />
              PPN Masukan {taxRate}%
              <span className="ml-auto font-mono">{formatMoneyRealtime(tax, currencySymbol)}</span>
            </label>
            <div className="flex justify-between font-bold"><span>Total tagihan</span><span className="font-mono">{formatMoneyRealtime((form.amount || 0) + tax, currencySymbol)}</span></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => onClose()} className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-white">Simpan tagihan</button>
          </div>
        </form>
      </div>
    </div>
  );
}
