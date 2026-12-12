import React, { useMemo } from 'react';
import { Partner } from '../../types/idurarErp';
import { partnerStatement } from '../../store/hybridErpStore';

interface Props {
  title: string;
  subtitle: string;
  partnerLabel: string;
  chargeLabel: string;
  settleLabel: string;
  partners: Partner[];
  selectedId: string;
  onSelect: (id: string) => void;
  docs: { number: string; date: string; total: number; due_amount: number }[];
  cashRows: { tx_number: string; date: string; amount: number; reference?: string }[];
  fmt: (value: number) => string;
}

// Statement of account for one customer or supplier, computed from its documents and payments.
export function PartnerStatement({ title, subtitle, partnerLabel, chargeLabel, settleLabel, partners, selectedId, onSelect, docs, cashRows, fmt }: Props) {
  const statement = useMemo(() => partnerStatement(docs, cashRows), [docs, cashRows]);
  return (
    <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
        <div>
          <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-500 font-medium">
          {partnerLabel}
          <select value={selectedId} onChange={(e) => onSelect(e.target.value)} className="text-xs px-3 py-1.5 rounded-xl border border-zinc-200 font-semibold text-zinc-800">
            {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200/60 text-xs">
        <div>
          <span className="text-[10px] text-zinc-500 block uppercase">{chargeLabel}</span>
          <span className="font-mono font-bold text-zinc-800">{fmt(statement.charged)}</span>
        </div>
        <div>
          <span className="text-[10px] text-zinc-500 block uppercase">{settleLabel}</span>
          <span className="font-mono font-bold text-zinc-800">{fmt(statement.settled)}</span>
        </div>
        <div>
          <span className="text-[10px] text-zinc-500 block uppercase">Saldo akhir</span>
          <span className="font-mono font-bold text-zinc-900">{fmt(statement.balance)}</span>
        </div>
      </div>

      <div className="border border-zinc-100 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-2.5 px-3">Tanggal</th>
              <th className="py-2.5 px-3">Dokumen</th>
              <th className="py-2.5 px-3">Keterangan</th>
              <th className="py-2.5 px-3 text-right">{chargeLabel}</th>
              <th className="py-2.5 px-3 text-right">{settleLabel}</th>
              <th className="py-2.5 px-3 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 font-mono">
            {statement.rows.length === 0 && (
              <tr><td colSpan={6} className="py-6 px-3 text-center text-zinc-500 font-sans">Belum ada transaksi dengan mitra ini.</td></tr>
            )}
            {statement.rows.map((row, i) => (
              <tr key={`${row.doc}-${i}`}>
                <td className="py-2.5 px-3 text-zinc-600">{row.date}</td>
                <td className="py-2.5 px-3 font-bold text-zinc-800">{row.doc}</td>
                <td className="py-2.5 px-3 text-zinc-700 font-sans">{row.desc}</td>
                <td className="py-2.5 px-3 text-right">{row.charge ? fmt(row.charge) : '-'}</td>
                <td className="py-2.5 px-3 text-right">{row.settle ? fmt(row.settle) : '-'}</td>
                <td className="py-2.5 px-3 text-right font-bold text-zinc-900">{fmt(row.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
