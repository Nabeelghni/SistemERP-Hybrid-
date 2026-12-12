import React, { useState } from 'react';
import { Partner, PurchaseRequisition } from '../../types/idurarErp';
import { FormView } from '../erp/FormView';
import { StatusBadge } from '../erp/ListView';
import { todayIso } from '../../utils/dateUtils';

type Result = { ok: boolean; error?: string; number?: string };

interface Props {
  pr: PurchaseRequisition;
  vendors: Partner[];
  fmt: (value: number) => string;
  taxRate: number;
  onBack: () => void;
  onDecide?: (approve: boolean, note: string) => Result;
  onCreatePo?: (payload: { vendor_id: string; date: string; expected_date: string; withTax: boolean }) => Result;
  onOpenPo?: (number: string) => void;
  onNotice: (message: string) => void;
}

const STEPS = [
  { id: 'SUBMITTED', label: 'Diajukan' },
  { id: 'APPROVED', label: 'Disetujui' },
  { id: 'PO_GENERATED', label: 'PO dibuat' },
];

const btnDark = 'px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer';
const btnLight = 'px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer';
const input = 'w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white';

// Purchase requisition form: approve or reject, then turn an approved request into a purchase order.
export const RequisitionForm: React.FC<Props> = ({ pr, vendors, fmt, taxRate, onBack, onDecide, onCreatePo, onOpenPo, onNotice }) => {
  const [mode, setMode] = useState<'none' | 'reject' | 'po'>('none');
  const [note, setNote] = useState('');
  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [date, setDate] = useState(() => todayIso());
  const [expected, setExpected] = useState(() => todayIso(7));
  const [withTax, setWithTax] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const run = (result: Result, message: string) => {
    if (!result.ok) {
      setError(result.error || 'Aksi ditolak.');
      return;
    }
    setError(null);
    setMode('none');
    onNotice(message);
  };

  const canDecide = pr.status === 'SUBMITTED' && !!onDecide;
  const canOrder = pr.status === 'APPROVED' && !!onCreatePo;

  return (
    <FormView
      crumbs={[{ label: 'Permintaan pembelian', onClick: onBack }, { label: pr.pr_number }]}
      actions={
        <>
          {canDecide && (
            <>
              <button type="button" className={btnDark} onClick={() => run(onDecide!(true, ''), `${pr.pr_number} disetujui.`)}>Setujui</button>
              <button type="button" className={btnLight} onClick={() => { setMode('reject'); setError(null); }}>Tolak</button>
            </>
          )}
          {canOrder && (
            <button type="button" className={btnDark} onClick={() => { setMode('po'); setError(null); }}>Buat purchase order</button>
          )}
        </>
      }
      steps={pr.status === 'REJECTED' ? [{ id: 'SUBMITTED', label: 'Diajukan' }, { id: 'REJECTED', label: 'Ditolak' }] : STEPS}
      current={pr.status === 'DRAFT' ? 'SUBMITTED' : pr.status}
      smartButtons={pr.po_ref ? [{ label: 'Pesanan pembelian', value: pr.po_ref, onClick: onOpenPo ? () => onOpenPo(pr.po_ref!) : undefined }] : []}
      history={[
        { at: pr.date, text: `Diajukan oleh ${pr.requester_name}, ${fmt(pr.total)}.` },
        ...(pr.decided_by ? [{ at: '', text: `${pr.status === 'REJECTED' ? 'Ditolak' : 'Disetujui'} oleh ${pr.decided_by}${pr.decision_note ? `: ${pr.decision_note}` : ''}.` }] : []),
        ...(pr.po_ref ? [{ at: '', text: `Purchase order ${pr.po_ref} dibuat.` }] : []),
      ]}
    >
      {error && <p role="alert" className="mb-4 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}

      {mode === 'reject' && (
        <form
          className="mb-6 p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-3"
          onSubmit={(e) => { e.preventDefault(); run(onDecide!(false, note), `${pr.pr_number} ditolak.`); }}
        >
          <label htmlFor="pr-reject-note" className="text-xs font-semibold text-zinc-700 block">Alasan penolakan</label>
          <input id="pr-reject-note" value={note} onChange={(e) => setNote(e.target.value)} className={input} />
          <div className="flex justify-end gap-2">
            <button type="button" className={btnLight} onClick={() => setMode('none')}>Batal</button>
            <button type="submit" className={btnDark}>Tolak permintaan</button>
          </div>
        </form>
      )}

      {mode === 'po' && (
        <form
          className="mb-6 p-4 rounded-xl border border-zinc-200 bg-zinc-50 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const result = onCreatePo!({ vendor_id: vendorId, date, expected_date: expected, withTax });
            run(result, `Purchase order ${result.number || ''} dibuat dari ${pr.pr_number}.`);
          }}
        >
          <div className="md:col-span-2">
            <label htmlFor="po-vendor" className="text-xs font-semibold text-zinc-700 block mb-1">Pemasok</label>
            <select id="po-vendor" value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={input}>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="po-date" className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal PO</label>
            <input id="po-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="po-expected" className="text-xs font-semibold text-zinc-700 block mb-1">Rencana terima</label>
            <input id="po-expected" type="date" value={expected} onChange={(e) => setExpected(e.target.value)} className={input} />
          </div>
          <label className="md:col-span-2 flex items-center gap-2 text-xs text-zinc-700">
            <input type="checkbox" checked={withTax} onChange={(e) => setWithTax(e.target.checked)} />
            Pemasok memungut PPN {taxRate}%
          </label>
          <div className="md:col-span-2 flex justify-end gap-2">
            <button type="button" className={btnLight} onClick={() => setMode('none')}>Batal</button>
            <button type="submit" className={btnDark}>Konfirmasi purchase order</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] text-zinc-500">Permintaan pembelian</p>
          <h2 className="text-2xl font-bold text-zinc-900 font-mono">{pr.pr_number}</h2>
        </div>
        <StatusBadge status={pr.status} />
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mb-6">
        <div><dt className="text-zinc-500">Pemohon</dt><dd className="font-semibold text-zinc-900 mt-0.5">{pr.requester_name}</dd></div>
        <div><dt className="text-zinc-500">Departemen</dt><dd className="font-semibold text-zinc-900 mt-0.5">{pr.department}</dd></div>
        <div><dt className="text-zinc-500">Tanggal</dt><dd className="font-semibold text-zinc-900 mt-0.5">{pr.date}</dd></div>
        <div><dt className="text-zinc-500">Alasan kebutuhan</dt><dd className="text-zinc-900 mt-0.5">{pr.justification || '-'}</dd></div>
      </dl>

      <table className="w-full text-xs">
        <thead>
          <tr className="text-zinc-500 border-b border-zinc-200">
            <th scope="col" className="py-2 text-left font-semibold">Deskripsi</th>
            <th scope="col" className="py-2 text-right font-semibold">Jumlah</th>
            <th scope="col" className="py-2 text-right font-semibold">Perkiraan harga</th>
            <th scope="col" className="py-2 text-right font-semibold">Subtotal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {pr.items.map((it) => (
            <tr key={it.id}>
              <td className="py-2 text-zinc-900">{it.name}{it.sku && <span className="text-zinc-400 font-mono ml-2">{it.sku}</span>}</td>
              <td className="py-2 text-right tabular-nums">{it.qty}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.unit_price)}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.qty * it.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-4 w-full max-w-xs text-xs">
        <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-bold"><dt>Total perkiraan (tanpa PPN)</dt><dd className="font-mono tabular-nums">{fmt(pr.total)}</dd></div>
      </dl>
    </FormView>
  );
};
