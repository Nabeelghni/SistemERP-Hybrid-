import React from 'react';
import { SalesInvoice, Item, Partner } from '../../types/erp';
import { Printer, X, CheckCircle, Building2 } from 'lucide-react';

interface ReceiptModalProps {
  invoice: SalesInvoice | null;
  items: Item[];
  partners: Partner[];
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  invoice,
  items,
  partners,
  onClose,
}) => {
  if (!invoice) return null;

  const itemsMap = new Map(items.map((i) => [i.id, i]));
  const customer = partners.find((p) => p.id === invoice.customerId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-zinc-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Actions */}
        <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50 print:hidden">
          <span className="text-xs font-semibold text-zinc-600">
            Preview Faktur &amp; Kuitansi
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Faktur
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-6 sm:p-8 space-y-6 text-zinc-900">
          {/* Company Branding */}
          <div className="flex items-start justify-between border-b border-zinc-100 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-bold text-xs">
                  FE
                </div>
                <h3 className="font-bold text-zinc-900 text-base tracking-tight">
                  FINANCE ENGINE ERP
                </h3>
              </div>
              <p className="text-xs text-zinc-500">
                Material Bangunan &amp; Jasa Sanitasi Pest Control
              </p>
              <p className="text-[11px] text-zinc-400">
                Jl. Sudirman No. 102, Jakarta • Telp: (021) 555-8822
              </p>
            </div>

            <div className="text-right space-y-1">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  invoice.paymentStatus === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {invoice.paymentStatus === 'PAID' ? 'LUNAS (PAID)' : 'BELUM LUNAS'}
              </span>
              <p className="text-xs font-mono font-semibold text-zinc-900">
                {invoice.number}
              </p>
              <p className="text-[11px] text-zinc-500">
                Tgl: {invoice.invoiceDate}
              </p>
            </div>
          </div>

          {/* Customer & Details */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-zinc-400 font-medium">Ditagihkan Kepada:</span>
              <p className="font-semibold text-zinc-900 mt-0.5">{customer?.name || 'Pelanggan Tunai'}</p>
              <p className="text-zinc-500 text-[11px]">{customer?.phone}</p>
              <p className="text-zinc-500 text-[11px]">{customer?.address}</p>
            </div>

            <div className="text-right">
              <span className="text-zinc-400 font-medium">Metode Pembayaran:</span>
              <p className="font-semibold text-zinc-900 mt-0.5">
                {invoice.paymentMethod === 'CASH' ? 'Tunai / Kasir Langsung' : 'Kredit (Termin Piutang)'}
              </p>
              <span className="text-[11px] text-zinc-500">
                BU: <strong>{invoice.businessUnitId}</strong>
              </span>
            </div>
          </div>

          {/* Item Table */}
          <div className="border-t border-b border-zinc-100 py-3">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-zinc-400 border-b border-zinc-100 pb-2">
                  <th className="text-left font-medium pb-2">Item Deskripsi</th>
                  <th className="text-center font-medium pb-2">Qty</th>
                  <th className="text-right font-medium pb-2">Harga</th>
                  <th className="text-right font-medium pb-2">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {invoice.lines.map((l) => {
                  const it = itemsMap.get(l.itemId);
                  return (
                    <tr key={l.id} className="py-2">
                      <td className="py-2 text-zinc-900 font-medium">
                        {it?.name || 'Item'}
                        <div className="text-[10px] font-mono text-zinc-400">{it?.sku}</div>
                      </td>
                      <td className="py-2 text-center text-zinc-700 font-mono">
                        {l.qty} {it?.uom}
                      </td>
                      <td className="py-2 text-right text-zinc-700 font-mono">
                        Rp {l.unitPrice.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 text-right text-zinc-900 font-mono font-semibold">
                        Rp {l.lineTotal.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="space-y-1.5 text-xs text-right">
            <div className="flex justify-between text-zinc-500">
              <span>Subtotal:</span>
              <span className="font-mono text-zinc-800">
                Rp {invoice.subtotal.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-zinc-500">
              <span>Diskon:</span>
              <span className="font-mono text-zinc-800">Rp 0</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-zinc-900 pt-2 border-t border-zinc-200">
              <span>Grand Total:</span>
              <span className="font-mono">
                Rp {invoice.grandTotal.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-xs text-zinc-600 pt-1">
              <span>Jumlah Terbayar:</span>
              <span className="font-mono font-semibold text-emerald-700">
                Rp {invoice.paidAmount.toLocaleString('id-ID')}
              </span>
            </div>
            {invoice.balance > 0 && (
              <div className="flex justify-between text-xs text-rose-600 font-bold">
                <span>Sisa Piutang:</span>
                <span className="font-mono">
                  Rp {invoice.balance.toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>

          {/* Footer Note */}
          <div className="pt-4 border-t border-dashed border-zinc-200 text-center text-[11px] text-zinc-400 space-y-1">
            <p>Terima kasih atas kepercayaan Anda bertransaksi dengan kami.</p>
            <p className="font-mono text-[10px]">
              Jurnal Otomatis Terbentuk • System ID: {invoice.id}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
