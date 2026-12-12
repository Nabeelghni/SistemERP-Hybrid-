import React, { useMemo, useState } from 'react';
import { CashBankTransaction, JournalEntry, PurchaseInvoice, SalesInvoice } from '../../types/idurarErp';
import { FormView, HistoryEntry } from '../erp/FormView';
import { StatusBadge } from '../erp/ListView';

interface Props {
  invoice: SalesInvoice | PurchaseInvoice;
  kind: 'sale' | 'purchase';
  journals: JournalEntry[];
  cashRows: CashBankTransaction[];
  fmt: (value: number) => string;
  onBack: () => void;
  onReceive?: () => void;
  onCancel?: () => void;
}

type Tab = 'lines' | 'journal' | 'payments';

// Invoice or supplier bill form: what was billed, the journals it posted, its payments and its history.
export const InvoiceForm: React.FC<Props> = ({ invoice, kind, journals, cashRows, fmt, onBack, onReceive, onCancel }) => {
  const sale = kind === 'sale';
  const docLabel = sale ? 'Faktur penjualan' : 'Tagihan pemasok';
  const partner = 'client_name' in invoice ? invoice.client_name : invoice.vendor_name;
  const origin = 'so_ref' in invoice ? invoice.so_ref : 'po_ref' in invoice ? invoice.po_ref : undefined;
  const notes = 'notes' in invoice ? invoice.notes : undefined;
  const [tab, setTab] = useState<Tab>('lines');
  const docJournals = useMemo(() => {
    // Supplier bill numbers repeat across suppliers, so bills match on their payable amount too.
    const own = journals.filter((j) => j.source_ref === invoice.number && (sale || j.lines.some((l) => l.account_code === '2-1100')));
    const ownNumbers = new Set(own.map((j) => j.journal_number));
    return [...own, ...journals.filter((j) => j.source_type === 'REVERSAL' && ownNumbers.has(j.source_ref || ''))]
      .sort((a, b) => a.date.localeCompare(b.date) || a.journal_number.localeCompare(b.journal_number));
  }, [journals, invoice.number, sale]);
  const payments = cashRows.filter((tx) => tx.reference === invoice.number);

  const history: HistoryEntry[] = [
    { at: invoice.date, text: `${docLabel} ${invoice.number} ${sale ? 'diterbitkan untuk' : 'dicatat dari'} ${partner}, ${fmt(invoice.total)}.` },
    ...docJournals.map((j) => ({ at: j.date, text: `${j.journal_number}: ${j.description}` })),
  ];

  const cancelled = invoice.status === 'CANCELLED';
  const steps = cancelled
    ? [{ id: 'posted', label: 'Diposting' }, { id: 'cancelled', label: 'Dibatalkan' }]
    : [{ id: 'posted', label: 'Diposting' }, { id: 'partial', label: 'Dibayar sebagian' }, { id: 'paid', label: 'Lunas' }];
  const current = cancelled ? 'cancelled' : invoice.status === 'PAID' ? 'paid' : invoice.status === 'PARTIALLY' ? 'partial' : 'posted';

  const tabButton = (id: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer ${tab === id ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
    >
      {label}
    </button>
  );

  return (
    <FormView
      crumbs={[{ label: docLabel, onClick: onBack }, { label: invoice.number }]}
      actions={
        <>
          {onReceive && (
            <button type="button" onClick={onReceive} className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer">
              {sale ? 'Terima pembayaran' : 'Bayar tagihan'}
            </button>
          )}
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer">
              Batalkan
            </button>
          )}
        </>
      }
      steps={steps}
      current={current}
      smartButtons={[
        ...(origin ? [{ label: sale ? 'Pesanan penjualan' : 'Pesanan pembelian', value: origin }] : []),
        { label: 'Jurnal', value: docJournals.length, onClick: () => setTab('journal') },
        { label: 'Pembayaran', value: payments.length, onClick: () => setTab('payments') },
      ]}
      history={history}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] text-zinc-500">{docLabel}</p>
          <h2 className="text-2xl font-bold text-zinc-900 font-mono">{invoice.number}</h2>
        </div>
        <StatusBadge status={invoice.status} />
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mb-6">
        <div><dt className="text-zinc-500">{sale ? 'Pelanggan' : 'Pemasok'}</dt><dd className="font-semibold text-zinc-900 mt-0.5">{partner}</dd></div>
        <div><dt className="text-zinc-500">Tanggal</dt><dd className="font-semibold text-zinc-900 mt-0.5">{invoice.date}</dd></div>
        <div><dt className="text-zinc-500">Jatuh tempo</dt><dd className="font-semibold text-zinc-900 mt-0.5">{invoice.due_date}</dd></div>
        <div><dt className="text-zinc-500">Mata uang</dt><dd className="font-semibold text-zinc-900 mt-0.5">{invoice.currency}</dd></div>
      </dl>

      <div role="tablist" aria-label={`Isi ${docLabel.toLowerCase()}`} className="flex gap-1 border-b border-zinc-200 mb-3">
        {tabButton('lines', 'Baris')}
        {tabButton('journal', 'Jurnal')}
        {tabButton('payments', 'Pembayaran')}
      </div>

      {tab === 'lines' && (
        <>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-zinc-500 border-b border-zinc-200">
                <th scope="col" className="py-2 text-left font-semibold">Deskripsi</th>
                <th scope="col" className="py-2 text-right font-semibold">Jumlah</th>
                <th scope="col" className="py-2 text-right font-semibold">Harga satuan</th>
                <th scope="col" className="py-2 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {invoice.items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2 text-zinc-900">{it.name}{it.sku && <span className="text-zinc-400 font-mono ml-2">{it.sku}</span>}</td>
                  <td className="py-2 text-right tabular-nums">{it.qty}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{fmt(it.unit_price)}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{fmt(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="ml-auto mt-4 w-full max-w-xs text-xs space-y-1.5">
            <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono tabular-nums">{fmt(invoice.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">PPN</dt><dd className="font-mono tabular-nums">{fmt(invoice.tax)}</dd></div>
            <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-bold"><dt>Total</dt><dd className="font-mono tabular-nums">{fmt(invoice.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">Sudah dibayar</dt><dd className="font-mono tabular-nums">{fmt(invoice.paid_amount)}</dd></div>
            <div className="flex justify-between font-bold"><dt>Sisa tagihan</dt><dd className="font-mono tabular-nums">{fmt(invoice.due_amount)}</dd></div>
          </dl>
          {notes && <p className="mt-4 text-xs text-zinc-500">Catatan: {notes}</p>}
        </>
      )}

      {tab === 'journal' && (
        docJournals.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4">Dokumen ini berasal dari saldo awal, belum ada jurnal tercatat.</p>
        ) : (
          <div className="space-y-4">
            {docJournals.map((j) => (
              <div key={j.id}>
                <p className="text-xs font-semibold text-zinc-800 mb-1">
                  <span className="font-mono">{j.journal_number}</span> · {j.date} · {j.description}
                  {j.is_reversed && <span className="ml-2 text-zinc-400">(sudah dibalik)</span>}
                </p>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-zinc-100">
                    {j.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="py-1.5 font-mono text-zinc-500 w-20">{l.account_code}</td>
                        <td className="py-1.5 text-zinc-800">{l.account_name}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums w-36">{l.debit ? fmt(l.debit) : ''}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums w-36">{l.credit ? fmt(l.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'payments' && (
        payments.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4">Belum ada pembayaran.</p>
        ) : (
          <table className="w-full text-xs">
            <tbody className="divide-y divide-zinc-100">
              {payments.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2 font-mono text-zinc-700">{tx.tx_number}</td>
                  <td className="py-2 text-zinc-600">{tx.date}</td>
                  <td className="py-2 text-zinc-600">{tx.account_name}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{fmt(tx.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
    </FormView>
  );
};
