import React, { useState } from 'react';
import { CashAccount, ChartOfAccount, BusinessUnitCode } from '../../types/erp';
import { X, ArrowDownRight, ArrowUpRight, DollarSign } from 'lucide-react';

interface NewCashTrxModalProps {
  cashAccounts: CashAccount[];
  coa: ChartOfAccount[];
  onClose: () => void;
  onSubmit: (params: {
    trxDate: string;
    type: 'IN' | 'OUT' | 'TRANSFER';
    cashAccountId: string;
    counterAccountId: string;
    businessUnitId?: BusinessUnitCode;
    amount: number;
    description: string;
  }) => void;
}

export const NewCashTrxModal: React.FC<NewCashTrxModalProps> = ({
  cashAccounts,
  coa,
  onClose,
  onSubmit,
}) => {
  const expenseAccounts = coa.filter(
    (c) => (c.type === 'EXPENSE' || c.type === 'LIABILITY') && c.isPostable && c.isActive
  );

  const [type, setType] = useState<'IN' | 'OUT'>('OUT');
  const [cashAccountId, setCashAccountId] = useState(cashAccounts[0]?.id || '');
  const [counterAccountId, setCounterAccountId] = useState(expenseAccounts[0]?.id || '');
  const [businessUnitId, setBusinessUnitId] = useState<BusinessUnitCode>('COMMON');
  const [amount, setAmount] = useState<number>(250000);
  const [trxDate, setTrxDate] = useState(new Date().toISOString().substring(0, 10));
  const [description, setDescription] = useState('BBM operasional mobil teknisi pest control');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMsg('Nominal transaksi harus lebih besar dari 0');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Keterangan transaksi wajib diisi');
      return;
    }

    try {
      onSubmit({
        trxDate,
        type,
        cashAccountId,
        counterAccountId,
        businessUnitId,
        amount,
        description,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses transaksi kas');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full border border-zinc-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-zinc-900" />
              <div>
                <h3 className="font-semibold text-zinc-900 text-sm">
                  Transaksi Kas &amp; Bank
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Pencatatan kas masuk, kas keluar, dan beban operasional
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

          <div className="p-6 space-y-4 text-xs">
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Type selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('OUT')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border font-medium ${
                  type === 'OUT'
                    ? 'bg-rose-50 text-rose-700 border-rose-300 font-semibold'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Kas Keluar (Biaya)</span>
              </button>
              <button
                type="button"
                onClick={() => setType('IN')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border font-medium ${
                  type === 'IN'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <ArrowDownRight className="w-4 h-4" />
                <span>Kas Masuk</span>
              </button>
            </div>

            <div>
              <label className="block font-medium text-zinc-600 mb-1">Akun Kas / Bank Sumber</label>
              <select
                value={cashAccountId}
                onChange={(e) => setCashAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
              >
                {cashAccounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} (Saldo: Rp {c.balance.toLocaleString('id-ID')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-zinc-600 mb-1">
                Akun Lawan (Beban / Kategori Biaya)
              </label>
              <select
                value={counterAccountId}
                onChange={(e) => setCounterAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
              >
                {expenseAccounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-zinc-600 mb-1">Dimensi Business Unit</label>
                <select
                  value={businessUnitId}
                  onChange={(e) => setBusinessUnitId(e.target.value as BusinessUnitCode)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-semibold text-zinc-900"
                >
                  <option value="COMMON">COMMON (Umum Kantor)</option>
                  <option value="SERVICE">SERVICE (Jasa Sanitasi)</option>
                  <option value="MATERIAL">MATERIAL (Penjualan Material)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-zinc-600 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={trxDate}
                  onChange={(e) => setTrxDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-600 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                min="1000"
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-bold text-sm text-zinc-900"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-600 mb-1">Deskripsi &amp; Memo</label>
              <input
                type="text"
                placeholder="mis. Beli bensin mobil pick-up atau pembayaran listrik"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-zinc-100 flex items-center justify-end gap-2 bg-zinc-50/50">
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
              Simpan &amp; Buat Jurnal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
