import React from 'react';
import { SalesInvoice, SalesOrder } from '../../types/idurarErp';
import { FormView } from '../erp/FormView';
import { StatusBadge } from '../erp/ListView';
import { salesOrderStatus, soInvoiceStatus } from '../../store/hybridErpStore';

interface Props {
  order: SalesOrder;
  invoices: SalesInvoice[];
  fmt: (value: number) => string;
  onBack: () => void;
  onInvoice?: () => void;
  onDeliver?: () => void;
}

const STEPS = [
  { id: 'CONFIRMED', label: 'Dikonfirmasi' },
  { id: 'PARTIALLY_DELIVERED', label: 'Dikirim sebagian' },
  { id: 'DELIVERED', label: 'Terkirim' },
  { id: 'BILLED', label: 'Selesai' },
];

// Sales order form: ordered vs delivered vs invoiced per line, with the invoices it produced.
export const SalesOrderForm: React.FC<Props> = ({ order, invoices, fmt, onBack, onInvoice, onDeliver }) => {
  const own = invoices.filter((inv) => inv.so_ref === order.order_number && inv.status !== 'CANCELLED');
  const liveStatus = ['CONFIRMED', 'PARTIALLY_DELIVERED', 'DELIVERED', 'BILLED'].includes(order.status) ? salesOrderStatus(order.items) : order.status;
  return (
    <FormView
      crumbs={[{ label: 'Sales order', onClick: onBack }, { label: order.order_number }]}
      actions={
        <>
          {onInvoice && (
            <button type="button" onClick={onInvoice} className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer">Buat faktur</button>
          )}
          {onDeliver && (
            <button type="button" onClick={onDeliver} className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer">Catat pengiriman</button>
          )}
        </>
      }
      steps={STEPS}
      current={order.status === 'CLOSED' ? 'BILLED' : order.status === 'DRAFT' ? 'CONFIRMED' : liveStatus}
      smartButtons={[
        { label: 'Faktur', value: own.length },
        { label: 'Pengiriman', value: order.delivery_order_ref || '-' },
        ...(order.quotation_ref ? [{ label: 'Penawaran', value: order.quotation_ref }] : []),
      ]}
      history={[
        { at: order.order_date, text: `Sales order ${order.order_number} untuk ${order.customer_name}, ${fmt(order.total_amount)}.` },
        ...own.map((inv) => ({ at: inv.date, text: `Faktur ${inv.number} diterbitkan, ${fmt(inv.total)}.` })),
      ]}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] text-zinc-500">Sales order</p>
          <h2 className="text-2xl font-bold text-zinc-900 font-mono">{order.order_number}</h2>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={liveStatus} />
          <StatusBadge status={soInvoiceStatus(order.items)} />
        </div>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mb-6">
        <div><dt className="text-zinc-500">Pelanggan</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.customer_name}</dd></div>
        <div><dt className="text-zinc-500">Tanggal order</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.order_date}</dd></div>
        <div><dt className="text-zinc-500">Rencana kirim</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.delivery_date}</dd></div>
        <div><dt className="text-zinc-500">Proyek / divisi</dt><dd className="font-semibold text-zinc-900 mt-0.5">{order.project || order.division}</dd></div>
      </dl>

      <table className="w-full text-xs">
        <thead>
          <tr className="text-zinc-500 border-b border-zinc-200">
            <th scope="col" className="py-2 text-left font-semibold">Deskripsi</th>
            <th scope="col" className="py-2 text-right font-semibold">Dipesan</th>
            <th scope="col" className="py-2 text-right font-semibold">Dikirim</th>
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
              <td className={`py-2 text-right tabular-nums ${it.delivered_qty < it.qty ? 'text-amber-700' : ''}`}>{it.delivered_qty}</td>
              <td className={`py-2 text-right tabular-nums ${it.invoiced_qty < it.qty ? 'text-amber-700' : ''}`}>{it.invoiced_qty}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.unit_price)}</td>
              <td className="py-2 text-right font-mono tabular-nums">{fmt(it.qty * it.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-4 w-full max-w-xs text-xs space-y-1.5">
        <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono tabular-nums">{fmt(order.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-zinc-500">PPN</dt><dd className="font-mono tabular-nums">{fmt(order.tax_amount)}</dd></div>
        <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-bold"><dt>Total</dt><dd className="font-mono tabular-nums">{fmt(order.total_amount)}</dd></div>
      </dl>
      {order.notes && <p className="mt-4 text-xs text-zinc-500">Catatan: {order.notes}</p>}
    </FormView>
  );
};
