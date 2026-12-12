import React from 'react';
import { PurchaseInvoice, PurchaseOrder } from '../../types/idurarErp';
import { FormView } from '../erp/FormView';
import { StatusBadge } from '../erp/ListView';

interface Props {
  order: PurchaseOrder;
  bills: PurchaseInvoice[];
  fmt: (value: number) => string;
  onBack: () => void;
  onReceive?: () => void;
  onBill?: () => void;
}

const STEPS = [
  { id: 'ORDERED', label: 'Dipesan' },
  { id: 'RECEIVED', label: 'Diterima' },
  { id: 'BILLED', label: 'Ditagih' },
];

// Purchase order form: ordered vs received vs billed per line, with the supplier bills it produced.
export const PurchaseOrderForm: React.FC<Props> = ({ order, bills, fmt, onBack, onReceive, onBill }) => {
  const own = bills.filter((b) => b.po_ref === order.number && b.status !== 'CANCELLED');
  const cancelled = order.status === 'CANCELLED';
  return (
    <FormView
      crumbs={[{ label: 'Pesanan pembelian', onClick: onBack }, { label: order.number }]}
      actions={
        <>
          {onReceive && (
            <button type="button" onClick={onReceive} className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer">Terima barang</button>
          )}
          {onBill && (
            <button type="button" onClick={onBill} className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer">Catat tagihan</button>
          )}
        </>
      }
      steps={cancelled ? [{ id: 'ORDERED', label: 'Dipesan' }, { id: 'CANCELLED', label: 'Dibatalkan' }] : STEPS}
      current={order.status === 'DRAFT' ? 'ORDERED' : order.status}
      smartButtons={[
        { label: 'Tagihan', value: own.length },
        ...(order.pr_ref ? [{ label: 'Permintaan', value: order.pr_ref }] : []),
      ]}
      history={[
        { at: order.date, text: `Purchase order ${order.number} ke ${order.vendor_name}, ${fmt(order.total)}.` },
        ...own.map((b) => ({ at: b.date, text: `Tagihan ${b.number} dicatat, ${fmt(b.total)}.` })),
      ]}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] text-zinc-500">Pesanan pembelian</p>
          <h2 className="text-2xl font-bold text-zinc-900 font-mono">{order.number}</h2>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mb-6">
        <div><dt className="text-zinc-500">Pemasok</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.vendor_name}</dd></div>
        <div><dt className="text-zinc-500">Tanggal PO</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.date}</dd></div>
        <div><dt className="text-zinc-500">Rencana terima</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.expected_date}</dd></div>
        <div><dt className="text-zinc-500">Penerimaan</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.received_status === 'COMPLETE' ? 'Lengkap' : order.received_status === 'PARTIAL' ? 'Sebagian' : 'Belum'}</dd></div>
      </dl>

      <table className="w-full text-xs">
        <thead>
          <tr className="text-zinc-500 border-b border-zinc-200">
            <th scope="col" className="py-2 text-left font-semibold">Deskripsi</th>
            <th scope="col" className="py-2 text-right font-semibold">Dipesan</th>
            <th scope="col" className="py-2 text-right font-semibold">Diterima</th>
            <th scope="col" className="py-2 text-right font-semibold">Ditagih</th>
            <th scope="col" className="py-2 text-right font-semibold">Harga satuan</th>
            <th scope="col" className="py-2 text-right font-semibold">Subtotal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {order.items.map((it) => (
            <tr key={it.id}>
              <td className="py-2 text-zinc-900">{it.name}{it.sku && <span className="text-zinc-400 font-mono ml-2">{it.sku}</span>}</td>
              <td className="py-2 text-right tabular-nums">{it.qty}</td>
              <td className={`py-2 text-right tabular-nums ${(it.received_qty || 0) < it.qty ? 'text-amber-700' : ''}`}>{it.received_qty || 0}</td>
              <td className={`py-2 text-right tabular-nums ${(it.billed_qty || 0) < (it.received_qty || 0) ? 'text-amber-700' : ''}`}>{it.billed_qty || 0}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.unit_price)}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.qty * it.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-4 w-full max-w-xs text-xs space-y-1.5">
        <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono tabular-nums">{fmt(order.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-zinc-500">PPN</dt><dd className="font-mono tabular-nums">{fmt(order.tax)}</dd></div>
        <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-bold"><dt>Total</dt><dd className="font-mono tabular-nums">{fmt(order.total)}</dd></div>
      </dl>
    </FormView>
  );
};
