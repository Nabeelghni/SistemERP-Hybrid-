import React, { useState } from 'react';
import { Item, Partner, StockBalance, SalesInvoice, BusinessUnitCode } from '../../types/erp';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  CreditCard,
  Banknote,
  Receipt,
  Package,
  Sparkles,
  Calendar,
} from 'lucide-react';

interface PosViewProps {
  items: Item[];
  partners: Partner[];
  stockBalances: StockBalance[];
  onCheckout: (params: {
    customerId: string;
    invoiceDate: string;
    dueDate: string;
    businessUnitId: BusinessUnitCode;
    salesType: 'DIRECT_SALE' | 'SERVICE';
    paymentMethod: 'CASH' | 'CREDIT';
    lines: Array<{ itemId: string; qty: number; unitPrice: number; discount: number }>;
    notes?: string;
  }) => SalesInvoice;
  onViewReceipt: (invoice: SalesInvoice) => void;
}

interface CartItem {
  item: Item;
  qty: number;
}

export const PosView: React.FC<PosViewProps> = ({
  items,
  partners,
  stockBalances,
  onCheckout,
  onViewReceipt,
}) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    partners[0]?.id || ''
  );
  const [invoiceDate, setInvoiceDate] = useState<string>(
    new Date().toISOString().substring(0, 10)
  );
  const [activeTab, setActiveTab] = useState<'ALL' | 'MATERIAL' | 'SERVICE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CREDIT'>('CASH');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stockMap = new Map<string, number>(
    stockBalances.map((s) => [s.itemId, s.qtyOnHand])
  );

  const filteredItems = items
    .filter((it) => it.isActive)
    .filter((it) => {
      if (activeTab === 'MATERIAL') return it.type === 'MATERIAL';
      if (activeTab === 'SERVICE') return it.type === 'SERVICE';
      return true;
    })
    .filter(
      (it) =>
        it.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        it.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        it.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const addToCart = (item: Item) => {
    setErrorMsg(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        if (item.type === 'MATERIAL') {
          const available = stockMap.get(item.id) || 0;
          if (existing.qty + 1 > available) {
            setErrorMsg(`Stok tidak mencukupi untuk ${item.name}. Tersedia: ${available}`);
            return prev;
          }
        }
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c
        );
      } else {
        if (item.type === 'MATERIAL') {
          const available = stockMap.get(item.id) || 0;
          if (available <= 0) {
            setErrorMsg(`Stok habis untuk ${item.name}. Tersedia: 0`);
            return prev;
          }
        }
        return [...prev, { item, qty: 1 }];
      }
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setErrorMsg(null);
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.item.id === itemId) {
            const newQty = c.qty + delta;
            if (newQty <= 0) return null;
            if (c.item.type === 'MATERIAL') {
              const available = stockMap.get(c.item.id) || 0;
              if (newQty > available) {
                setErrorMsg(`Stok tidak mencukupi. Tersedia: ${available}`);
                return c;
              }
            }
            return { ...c, qty: newQty };
          }
          return c;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.item.id !== itemId));
  };

  const totalAmount = cart.reduce(
    (sum, c) => sum + c.qty * c.item.sellPrice,
    0
  );

  const totalQty = cart.reduce((sum, c) => sum + c.qty, 0);

  const handleProcessCheckout = () => {
    if (cart.length === 0) {
      setErrorMsg('Keranjang belanja masih kosong');
      return;
    }
    if (!selectedCustomerId) {
      setErrorMsg('Pilih pelanggan terlebih dahulu');
      return;
    }

    try {
      const invDate = invoiceDate || new Date().toISOString().substring(0, 10);
      const dueDate =
        paymentMethod === 'CASH'
          ? invDate
          : new Date(new Date(invDate).getTime() + 30 * 24 * 60 * 60 * 1000)
              .toISOString()
              .substring(0, 10);

      // Determine predominant BU for invoice header
      const hasService = cart.some((c) => c.item.type === 'SERVICE');
      const businessUnitId: BusinessUnitCode = hasService ? 'SERVICE' : 'MATERIAL';
      const salesType = hasService ? 'SERVICE' : 'DIRECT_SALE';

      const lines = cart.map((c) => ({
        itemId: c.item.id,
        qty: c.qty,
        unitPrice: c.item.sellPrice,
        discount: 0,
      }));

      const invoice = onCheckout({
        customerId: selectedCustomerId,
        invoiceDate: invDate,
        dueDate,
        businessUnitId,
        salesType,
        paymentMethod,
        lines,
        notes: notes || 'Transaksi Penjualan POS Kasir',
      });

      // Clear cart
      setCart([]);
      setCashTendered('');
      setNotes('');
      setErrorMsg(null);

      // Open receipt
      onViewReceipt(invoice);
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat memproses transaksi');
    }
  };

  const changeDue =
    paymentMethod === 'CASH' && cashTendered
      ? Math.max(0, parseFloat(cashTendered) - totalAmount)
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* LEFT: Catalog Selection (7 cols) */}
      <div className="lg:col-span-7 space-y-4">
        {/* Step indicator header */}
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 tracking-tight">
              Katalog Penjualan Kasir
            </h2>
            <p className="text-xs text-zinc-500">
              Pilih item material atau paket jasa untuk ditambahkan ke faktur
            </p>
          </div>

          {/* Quick tab filter */}
          <div className="flex bg-zinc-100 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'ALL'
                  ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setActiveTab('MATERIAL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'MATERIAL'
                  ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Material
            </button>
            <button
              onClick={() => setActiveTab('SERVICE')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'SERVICE'
                  ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Jasa &amp; Pest Control
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari item berdasarkan SKU, nama barang, atau kategori..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-zinc-200/80 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 shadow-xs transition-all"
          />
        </div>

        {/* Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
          {filteredItems.map((item) => {
            const isMat = item.type === 'MATERIAL';
            const availableStock = stockMap.get(item.id) ?? 0;
            const inCart = cart.find((c) => c.item.id === item.id)?.qty || 0;
            const isOutOfStock = isMat && availableStock <= 0;

            return (
              <div
                key={item.id}
                onClick={() => !isOutOfStock && addToCart(item)}
                className={`group relative bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between ${
                  isOutOfStock ? 'opacity-50 cursor-not-allowed bg-zinc-50' : 'hover:border-zinc-400'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-mono font-medium text-zinc-500 uppercase tracking-wider">
                      {item.sku}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        isMat
                          ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                      }`}
                    >
                      {isMat ? 'Material' : 'Jasa / BOM'}
                    </span>
                  </div>

                  <h3 className="font-semibold text-zinc-900 text-sm mt-1 line-clamp-2">
                    {item.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{item.category}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-zinc-400">Harga:</span>
                    <p className="text-sm font-semibold text-zinc-900">
                      Rp {item.sellPrice.toLocaleString('id-ID')}
                      <span className="text-[11px] font-normal text-zinc-500">
                        /{item.uom}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    {isMat ? (
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                          availableStock > 10
                            ? 'bg-zinc-100 text-zinc-700'
                            : availableStock > 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        Stok: {availableStock} {item.uom}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Siap Jadwal
                      </span>
                    )}

                    {inCart > 0 && (
                      <div className="text-[11px] font-semibold text-zinc-900 mt-1">
                        Di keranjang: {inCart}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Cart & 5-Step Checkout (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-sm flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-zinc-900" />
              <h2 className="font-semibold text-zinc-900 text-base">
                Faktur Kasir (Keranjang)
              </h2>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
              {totalQty} item
            </span>
          </div>

          {/* Customer & Transaction Date Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                1. Pelanggan (Customer)
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
              >
                {partners
                  .filter((p) => p.type === 'CUSTOMER' || p.type === 'BOTH')
                  .map((cust) => (
                    <option key={cust.id} value={cust.id}>
                      {cust.code} — {cust.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-zinc-600 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  Tanggal Transaksi &amp; Jurnal
                </label>
              </div>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
              />
              <span className="text-[10px] text-zinc-400 block mt-0.5">
                Otomatis masuk ke Periode: <strong>{invoiceDate.substring(0, 7)}</strong>
              </span>
            </div>
          </div>

          {/* Cart Item List */}
          <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-zinc-400 space-y-2">
                <Package className="w-8 h-8 mx-auto stroke-1" />
                <p className="text-xs">Keranjang masih kosong. Klik item di sebelah kiri untuk menambahkan.</p>
              </div>
            ) : (
              cart.map((c) => (
                <div
                  key={c.item.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/60"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="text-xs font-semibold text-zinc-900 truncate">
                      {c.item.name}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Rp {c.item.sellPrice.toLocaleString('id-ID')} × {c.qty} {c.item.uom}
                    </p>
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQty(c.item.id, -1)}
                      className="p-1 rounded-lg bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-semibold text-zinc-900">
                      {c.qty}
                    </span>
                    <button
                      onClick={() => updateQty(c.item.id, 1)}
                      className="p-1 rounded-lg bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeFromCart(c.item.id)}
                      className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">
              2. Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium transition-all ${
                  paymentMethod === 'CASH'
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <Banknote className="w-4 h-4" />
                <span>Tunai / Lunas</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('CREDIT')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium transition-all ${
                  paymentMethod === 'CREDIT'
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>Kredit / Piutang</span>
              </button>
            </div>
          </div>

          {/* Cash Tendered & Change (only if cash) */}
          {paymentMethod === 'CASH' && (
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Uang Diterima (Rp)
              </label>
              <input
                type="number"
                placeholder={totalAmount.toString()}
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
              />
              {changeDue > 0 && (
                <div className="mt-1 text-xs text-emerald-600 font-medium">
                  Kembalian: Rp {changeDue.toLocaleString('id-ID')}
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Summary & Checkout Button */}
        <div className="pt-3 border-t border-zinc-100 space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-zinc-500">
              <span>Subtotal ({totalQty} item):</span>
              <span className="font-medium text-zinc-800">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-zinc-500">
              <span>Diskon &amp; PPN:</span>
              <span className="font-medium text-zinc-800">Rp 0</span>
            </div>
            <div className="flex justify-between text-base font-bold text-zinc-900 pt-1 border-t border-zinc-100">
              <span>Total Tagihan:</span>
              <span>Rp {totalAmount.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button
            onClick={handleProcessCheckout}
            disabled={cart.length === 0}
            className="w-full py-3 px-4 rounded-xl bg-zinc-950 text-white font-semibold text-sm hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-40 disabled:hover:bg-zinc-950 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Proses Transaksi &amp; Cetak Faktur</span>
          </button>
        </div>
      </div>
    </div>
  );
};
