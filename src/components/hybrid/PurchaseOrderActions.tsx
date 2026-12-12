import React, { useState } from 'react';
import { PurchaseOrder } from '../../types/idurarErp';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';

type Result = { ok: boolean; error?: string; number?: string };

interface Props {
  po: PurchaseOrder;
  mode: 'receive' | 'bill';
  currencySymbol: string;
  taxRate: number;
  paymentTermDays: number;
  onReceive: (poId: string, qtyMap: Record<string, number>, date: string) => Result;
  onBill: (poId: string, payload: { number: string; date: string; due_date: string; withTax: boolean }) => Result;
  onDone: (message: string) => void;
  onCancel: () => void;
}

// Goods receipt or supplier bill for one PO, in one modal.
export function PurchaseOrderActions({ po, mode, currencySymbol, taxRate, paymentTermDays, onReceive, onBill, onDone, onCancel }: Props) {
  const [date, setDate] = useState(() => todayIso());
  const [due, setDue] = useState(() => todayIso(paymentTermDays));
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(po.items.map((it) => [it.id, Math.max(0, it.qty - (it.received_qty || 0))])));
  const [billNo, setBillNo] = useState('');
  const [withTax, setWithTax] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const billLines = po.items.filter((it) => (it.received_qty || 0) > (it.billed_qty || 0));
  const subtotal = billLines.reduce((sum, it) => sum + ((it.received_qty || 0) - (it.billed_qty || 0)) * it.unit_price, 0);
  const tax = withTax ? Math.round(subtotal * taxRate) / 100 : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = mode === 'receive'
      ? onReceive(po.id, qty, date)
      : onBill(po.id, { number: billNo, date, due_date: due, withTax });
    if (!result.ok) {
      setError(result.error || 'Gagal disimpan.');
      return;
    }
    onDone(mode === 'receive' ? `Penerimaan ${result.number} dicatat untuk ${po.number}.` : `Tagihan ${billNo} dicatat untuk ${po.number}.`);
  };

  const input = 'mt-1 w-full text-xs px-3 py-2 rounded-xl border border-zinc-200';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200">
        <h3 className="text-base font-bold text-zinc-900">{mode === 'receive' ? 'Terima barang' : 'Catat tagihan pemasok'}</h3>
        <p className="text-xs text-zinc-500 mt-1">
          {po.number} · {po.vendor_name}.{' '}
          {mode === 'receive' ? 'Stok bertambah dan dicatat sebagai barang diterima belum ditagih.' : 'Hanya barang yang sudah diterima yang bisa ditagih.'}
        </p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-zinc-700">
              {mode === 'receive' ? 'Tanggal terima' : 'Tanggal tagihan'}
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={input} />
            </label>
            {mode === 'bill' && (
              <label className="text-xs font-semibold text-zinc-700">
                Jatuh tempo
                <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} className={input} />
              </label>
            )}
          </div>
          {mode === 'bill' && (
            <label className="block text-xs font-semibold text-zinc-700">
              Nomor tagihan dari pemasok
              <input required value={billNo} onChange={(e) => setBillNo(e.target.value)} className={`${input} font-mono`} />
            </label>
          )}
          {mode === 'receive' ? (
            <div className="space-y-2">
              {po.items.map((it) => (
                <div key={it.id} className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-zinc-800">{it.name}</div>
                    <div className="text-[11px] text-zinc-500">Pesan {it.qty} · Sudah diterima {it.received_qty || 0}</div>
                  </div>
                  <input type="number" min="0" step="any" aria-label={`Jumlah diterima ${it.name}`} value={qty[it.id] ?? 0} onChange={(e) => setQty({ ...qty, [it.id]: Number(e.target.value) })} className="w-20 text-xs px-2 py-1 rounded-lg border border-zinc-300 text-center font-bold" />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-xs space-y-1.5">
              {billLines.length === 0 && <p className="text-zinc-500">Belum ada barang diterima yang belum ditagih.</p>}
              {billLines.map((it) => (
                <div key={it.id} className="flex justify-between"><span>{it.name} × {(it.received_qty || 0) - (it.billed_qty || 0)}</span><span className="font-mono">{formatMoneyRealtime(((it.received_qty || 0) - (it.billed_qty || 0)) * it.unit_price, currencySymbol)}</span></div>
              ))}
              <label className="flex items-center gap-2 pt-1.5 border-t border-zinc-200">
                <input type="checkbox" checked={withTax} onChange={(e) => setWithTax(e.target.checked)} />
                PPN Masukan {taxRate}%
                <span className="ml-auto font-mono">{formatMoneyRealtime(tax, currencySymbol)}</span>
              </label>
              <div className="flex justify-between font-bold"><span>Total tagihan</span><span className="font-mono">{formatMoneyRealtime(subtotal + tax, currencySymbol)}</span></div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-white">{mode === 'receive' ? 'Simpan penerimaan' : 'Simpan tagihan'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
