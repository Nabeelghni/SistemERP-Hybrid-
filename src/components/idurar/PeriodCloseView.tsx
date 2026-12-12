import React, { useState } from 'react';
import { CashBankTransaction, FiscalPeriod, FixedAsset, JournalEntry } from '../../types/idurarErp';
import { periodCloseCheck, periodReopenCheck } from '../../store/hybridErpStore';

type Result = { ok: boolean; error?: string };

interface PeriodCloseViewProps {
  periods: FiscalPeriod[];
  journals: JournalEntry[];
  cashBankTxs: CashBankTransaction[];
  fixedAssets: FixedAsset[];
  canManage: boolean;
  onClose: (id: string) => Result;
  onReopen: (id: string, reason: string) => Result;
  onAddNext: () => FiscalPeriod;
}

// Month-end close: checks first, then lock. Reopening needs a reason and is audited.
export const PeriodCloseView: React.FC<PeriodCloseViewProps> = ({ periods, journals, cashBankTxs, fixedAssets, canManage, onClose, onReopen, onAddNext }) => {
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [reopenId, setReopenId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const sorted = [...periods].sort((a, b) => a.start_date.localeCompare(b.start_date));

  const run = (result: Result, success: string) => setMessage(result.ok ? { tone: 'ok', text: success } : { tone: 'error', text: result.error || 'Gagal.' });

  return (
    <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-zinc-900">Tutup periode</h3>
          <p className="text-xs text-zinc-500">Periode tertutup menolak semua jurnal bertanggal di dalamnya. Tutup berurutan dari bulan paling lama.</p>
        </div>
        {canManage && (
          <button type="button" className="px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 cursor-pointer" onClick={() => { const next = onAddNext(); setMessage({ tone: 'ok', text: `${next.name} ditambahkan.` }); }}>
            Tambah bulan berikutnya
          </button>
        )}
      </div>

      {message && (
        <p role={message.tone === 'error' ? 'alert' : 'status'} className={`text-xs font-semibold rounded-xl px-3 py-2 border ${message.tone === 'error' ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200'}`}>
          {message.text}
        </p>
      )}
      {!canManage && <p className="text-xs text-zinc-500">Hanya admin yang dapat menutup atau membuka periode.</p>}

      <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-zinc-50 text-zinc-500 border-b border-zinc-200 font-semibold uppercase tracking-wider text-[10px]">
            <th className="py-3 px-4">Periode</th>
            <th className="py-3 px-4">Tanggal</th>
            <th className="py-3 px-4 text-right">Jurnal</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4">Pemeriksaan</th>
            <th className="py-3 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {sorted.map((period) => {
            const open = period.status === 'OPEN';
            const check = open ? periodCloseCheck(period.id, periods, { cashBankTxs, fixedAssets, journals }) : { blockers: [] as string[], warnings: [] as string[] };
            const reopenBlocker = open ? null : periodReopenCheck(period.id, periods);
            const count = journals.filter((j) => j.date >= period.start_date && j.date <= period.end_date).length;
            return (
              <tr key={period.id} className="align-top">
                <td className="py-3 px-4 font-semibold text-zinc-900">{period.name}</td>
                <td className="py-3 px-4 font-mono text-zinc-500">{period.start_date} s.d. {period.end_date}</td>
                <td className="py-3 px-4 text-right font-mono">{count}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${open ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-100 text-zinc-600 border-zinc-200'}`}>{open ? 'Terbuka' : 'Ditutup'}</span>
                </td>
                <td className="py-3 px-4 text-[11px]">
                  {check.blockers.map((b) => <p key={b} className="text-rose-700">{b}</p>)}
                  {check.warnings.map((w) => <p key={w} className="text-amber-700">{w}</p>)}
                  {open && !check.blockers.length && !check.warnings.length && <p className="text-emerald-700">Siap ditutup.</p>}
                  {reopenBlocker && <p className="text-zinc-500">{reopenBlocker}</p>}
                </td>
                <td className="py-3 px-4 text-right">
                  {canManage && open && (
                    <button type="button" disabled={check.blockers.length > 0} className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" onClick={() => run(onClose(period.id), `${period.name} ditutup.`)}>
                      Tutup
                    </button>
                  )}
                  {canManage && !open && !reopenBlocker && (
                    reopenId === period.id ? (
                      <form className="flex flex-col items-end gap-1.5" onSubmit={(e) => { e.preventDefault(); const r = onReopen(period.id, reason); run(r, `${period.name} dibuka kembali.`); if (r.ok) { setReopenId(null); setReason(''); } }}>
                        <input aria-label="Alasan membuka kembali" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan membuka kembali" className="w-48 rounded-lg border border-zinc-200 px-2 py-1.5" />
                        <div className="flex gap-1.5">
                          <button type="button" className="px-2 py-1 rounded-lg border border-zinc-200 cursor-pointer" onClick={() => setReopenId(null)}>Batal</button>
                          <button type="submit" className="px-2 py-1 rounded-lg bg-zinc-900 text-white font-semibold cursor-pointer">Buka</button>
                        </div>
                      </form>
                    ) : (
                      <button type="button" className="px-3 py-1.5 rounded-lg border border-zinc-200 font-semibold cursor-pointer" onClick={() => { setReopenId(period.id); setReason(''); }}>
                        Buka kembali
                      </button>
                    )
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
};
