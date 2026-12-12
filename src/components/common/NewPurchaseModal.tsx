import React, { useState } from 'react';
import { Item, Partner, StockBalance } from '../../types/erp';
import { X, Plus, Trash2, ShoppingBag, AlertCircle } from 'lucide-react';

interface NewPurchaseModalProps {
  items: Item[];
  partners: Partner[];
  stockBalances: StockBalance[];
  onClose: () => void;
  onSubmit: (params: {
    vendorId: string;
    invoiceDate: string;
    dueDate: string;
    paymentMethod: 'CASH' | 'CREDIT';
    lines: Array<{ itemId: string; qty: number; unitPrice: number; discount: number }>;
    notes?: string;
  }) => void;
}

interface PurchaseLineForm {
  itemId: string;
  qty: number;
  unitPrice: number;
  discount: number;
}

export const NewPurchaseModal: React.FC<NewPurchaseModalProps> = ({
  items,
  partners,
  stockBalances,
  onClose,
  onSubmit,
}) => {
  const vendors = partners.filter((p) => p.type === 'VENDOR' || p.type === 'BOTH');
  const stockableItems = items.filter((i) => i.isStockable && i.isActive);

  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().substring(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  );
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CREDIT'>('CREDIT');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [lines, setLines] = useState<PurchaseLineForm[]>([
    {
      itemId: stockableItems[0]?.id || '',
      qty: 10,
      unitPrice: 50000,
      discount: 0,
    },
  ]);

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        itemId: stockableItems[0]?.id || '',
        qty: 1,
        unitPrice: 10000,
        discount: 0,
      },
    ]);
  };

  const updateLine = (index: number, field: keyof PurchaseLineForm, value: any) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const totalGrand = lines.reduce(
    (sum, l) => sum + (l.qty * l.unitPrice - l.discount),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorId) {
      setErrorMsg('Pilih vendor pemasok terlebih dahulu');
      return;
    }
    if (lines.length === 0) {
      setErrorMsg('Minimal satu baris item barang diperlukan');
      return;
    }

    try {
      onSubmit({
        vendorId,
        invoiceDate,
        dueDate,
        paymentMethod,
        lines,
        notes,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses faktur pembelian');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-zinc-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-zinc-900" />
              <div>
                <h3 className="font-semibold text-zinc-900 text-sm">
                  Buat Faktur Pembelian (Purchase Invoice)
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Stok barang bertambah &amp; harga rata-rata (Moving Average) dihitung ulang otomatis
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Top Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-zinc-600 mb-1">Pilih Vendor</label>
                <select
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code} — {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-600 mb-1">Metode Pembelian</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CREDIT')}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium ${
                      paymentMethod === 'CREDIT'
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200'
                    }`}
                  >
                    Kredit (Hutang AP)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium ${
                      paymentMethod === 'CASH'
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200'
                    }`}
                  >
                    Tunai (Kas Keluar)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-zinc-600 mb-1">Tanggal Faktur</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-600 mb-1">Tanggal Jatuh Tempo</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
                />
              </div>
            </div>

            {/* Line items table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-800">Daftar Barang Diterima:</span>
                <button
                  type="button"
                  onClick={addLine}
                  className="flex items-center gap-1 text-[11px] font-semibold text-zinc-900 hover:text-zinc-600 px-2 py-1 rounded-lg bg-zinc-100"
                >
                  <Plus className="w-3 h-3" /> Tambah Baris
                </button>
              </div>

              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200/80 grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-5">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Item Barang</label>
                      <select
                        value={line.itemId}
                        onChange={(e) => updateLine(idx, 'itemId', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-900"
                      >
                        {stockableItems.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.sku} - {it.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={line.qty}
                        onChange={(e) => updateLine(idx, 'qty', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-900"
                      />
                    </div>

                    <div className="col-span-4">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Harga Beli Satuan (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={line.unitPrice}
                        onChange={(e) => updateLine(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-900"
                      />
                    </div>

                    <div className="col-span-1 text-right pt-4">
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        disabled={lines.length <= 1}
                        className="text-zinc-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-600 mb-1">Catatan Faktur (Opsional)</label>
              <input
                type="text"
                placeholder="mis. Pengadaan darurat chemical atau nomor PO..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div>
              <span className="text-[11px] text-zinc-500">Total Pembelian:</span>
              <p className="text-base font-bold text-zinc-900">
                Rp {totalGrand.toLocaleString('id-ID')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-all cursor-pointer"
              >
                Posting Faktur Beli &amp; Stok Masuk
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
