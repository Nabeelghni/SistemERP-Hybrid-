import React, { useState } from 'react';

type Result = { ok: boolean; error?: string };

interface NoteModalProps {
  title: string;
  docLabel: string;
  docs: { id: string; label: string; due: number }[];
  fmt: (value: number) => string;
  onPost: (docId: string, amount: number, reason: string) => Result;
  onDone: (message: string) => void;
  onClose: () => void;
}

// Credit / debit note against one open invoice or bill: the user picks the document, amount and reason.
export const NoteModal: React.FC<NoteModalProps> = ({ title, docLabel, docs, fmt, onPost, onDone, onClose }) => {
  const [docId, setDocId] = useState(docs[0]?.id || '');
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const doc = docs.find((d) => d.id === docId);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!doc) {
      setError(`Pilih ${docLabel.toLowerCase()}.`);
      return;
    }
    const result = onPost(doc.id, Number(amount), reason);
    if (!result.ok) {
      setError(result.error || 'Nota ditolak.');
      return;
    }
    onDone(`${title} atas ${doc.label} sebesar ${fmt(Number(amount))} sudah diposting.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="note-modal-title">
      <form onSubmit={submit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200 space-y-4">
        <h3 id="note-modal-title" className="text-base font-bold text-zinc-900">{title}</h3>
        {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
        {docs.length === 0 ? (
          <p className="text-xs text-zinc-500">Tidak ada {docLabel.toLowerCase()} yang masih terbuka.</p>
        ) : (
          <>
            <div>
              <label htmlFor="note-doc" className="text-xs font-semibold text-zinc-700 block mb-1">{docLabel}</label>
              <select id="note-doc" value={docId} onChange={(e) => setDocId(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white">
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>{d.label} · sisa {fmt(d.due)}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="note-amount" className="text-xs font-semibold text-zinc-700 block mb-1">Nilai nota (termasuk PPN)</label>
              <input id="note-amount" type="number" min={0} step="0.01" value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
              {doc && <p className="text-[11px] text-zinc-500 mt-1">Maksimal {fmt(doc.due)}.</p>}
            </div>
            <div>
              <label htmlFor="note-reason" className="text-xs font-semibold text-zinc-700 block mb-1">Alasan</label>
              <input id="note-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" placeholder="Contoh: retur 2 unit rusak" />
            </div>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold cursor-pointer">Tutup</button>
          {docs.length > 0 && <button type="submit" className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer">Posting nota</button>}
        </div>
      </form>
    </div>
  );
};
