import React, { useState } from 'react';
import { todayIso } from '../../utils/dateUtils';

type Result = { ok: boolean; error?: string };

interface CancelDocModalProps {
  title: string;
  docLabel: string;
  note: string;
  confirmLabel: string;
  onConfirm: (reason: string, date: string) => Result;
  onDone: () => void;
}

// Cancel / reverse a posted document: asks for a reason and a date; the journal is reversed, never deleted.
export const CancelDocModal: React.FC<CancelDocModalProps> = ({ title, docLabel, note, confirmLabel, onConfirm, onDone }) => {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(() => todayIso());
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = onConfirm(reason, date);
    if (!result.ok) {
      setError(result.error || 'Gagal membatalkan.');
      return;
    }
    onDone();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cancel-doc-title">
      <form onSubmit={submit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200 space-y-4">
        <div>
          <h3 id="cancel-doc-title" className="text-base font-bold text-zinc-900">{title}</h3>
          <p className="text-xs text-zinc-500 mt-1">{docLabel}</p>
        </div>
        <p className="text-xs text-zinc-600">{note}</p>
        {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
        <div>
          <label htmlFor="cancel-doc-reason" className="text-xs font-semibold text-zinc-700 block mb-1">Alasan</label>
          <input id="cancel-doc-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" placeholder="Contoh: salah pelanggan" />
        </div>
        <div>
          <label htmlFor="cancel-doc-date" className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal jurnal balik</label>
          <input id="cancel-doc-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onDone} className="px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold cursor-pointer">Tutup</button>
          <button type="submit" className="px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer">{confirmLabel}</button>
        </div>
      </form>
    </div>
  );
};
