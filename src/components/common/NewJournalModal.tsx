import React, { useState } from 'react';
import { ChartOfAccount, BusinessUnitCode } from '../../types/erp';
import { X, Plus, Trash2, BookOpen, AlertCircle } from 'lucide-react';

interface NewJournalModalProps {
  coa: ChartOfAccount[];
  onClose: () => void;
  onSubmit: (payload: {
    journalDate: string;
    description: string;
    lines: Array<{
      accountId: string;
      businessUnitId?: BusinessUnitCode | null;
      debit: number;
      credit: number;
      memo?: string;
    }>;
  }) => void;
}

interface FormLine {
  accountId: string;
  businessUnitId: BusinessUnitCode;
  debit: number;
  credit: number;
  memo: string;
}

export const NewJournalModal: React.FC<NewJournalModalProps> = ({
  coa,
  onClose,
  onSubmit,
}) => {
  const postableAccounts = coa.filter((c) => c.isPostable && c.isActive);

  const [journalDate, setJournalDate] = useState(new Date().toISOString().substring(0, 10));
  const [description, setDescription] = useState('Jurnal Penyesuaian / Koreksi Akuntansi');
  const [lines, setLines] = useState<FormLine[]>([
    {
      accountId: postableAccounts.find((c) => c.code === '6-9000')?.id || postableAccounts[0]?.id || '',
      businessUnitId: 'COMMON',
      debit: 100000,
      credit: 0,
      memo: 'Penyesuaian Beban Lain-lain',
    },
    {
      accountId: postableAccounts.find((c) => c.code === '1-1100')?.id || postableAccounts[1]?.id || '',
      businessUnitId: 'COMMON',
      debit: 0,
      credit: 100000,
      memo: 'Kas Operasional',
    },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalDebit = lines.reduce((s, l) => s + (l.debit || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (l.credit || 0), 0);
  const difference = Math.abs(totalDebit - totalCredit);
  const isBalanced = difference < 0.01;

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        accountId: postableAccounts[0]?.id || '',
        businessUnitId: 'COMMON',
        debit: 0,
        credit: 0,
        memo: '',
      },
    ]);
  };

  const updateLine = (index: number, field: keyof FormLine, value: any) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) {
      setErrorMsg(`Jurnal tidak seimbang (Selisih: Rp ${difference.toLocaleString('id-ID')}). Total Debit harus sama dengan Total Kredit.`);
      return;
    }

    try {
      onSubmit({
        journalDate,
        description,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          businessUnitId: l.businessUnitId,
          debit: l.debit || 0,
          credit: l.credit || 0,
          memo: l.memo,
        })),
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan jurnal umum');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full border border-zinc-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-zinc-900" />
              <div>
                <h3 className="font-semibold text-zinc-900 text-sm">
                  Buat Jurnal Manual (General Journal Voucher)
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Double-entry voucher dengan verifikasi otomatis Debit = Kredit &amp; Dimensi BU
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-zinc-600 mb-1">Tanggal Jurnal</label>
                <input
                  type="date"
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-600 mb-1">Keterangan / Deskripsi</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 font-medium text-zinc-900"
                />
              </div>
            </div>

            {/* Line items table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-800">Baris Jurnal (Debit / Kredit):</span>
                <button
                  type="button"
                  onClick={addLine}
                  className="flex items-center gap-1 text-[11px] font-semibold text-zinc-900 hover:text-zinc-600 px-2 py-1 rounded-lg bg-zinc-100"
                >
                  <Plus className="w-3 h-3" /> Tambah Baris
                </button>
              </div>

              <div className="space-y-2">
                {lines.map((l, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200/80 grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-4">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Akun CoA</label>
                      <select
                        value={l.accountId}
                        onChange={(e) => updateLine(idx, 'accountId', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-900"
                      >
                        {postableAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} — {a.name} ({a.type})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Business Unit</label>
                      <select
                        value={l.businessUnitId}
                        onChange={(e) => updateLine(idx, 'businessUnitId', e.target.value as BusinessUnitCode)}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-900"
                      >
                        <option value="COMMON">COMMON</option>
                        <option value="MATERIAL">MATERIAL</option>
                        <option value="SERVICE">SERVICE</option>
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Debit (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={l.debit}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          updateLine(idx, 'debit', val);
                          if (val > 0) updateLine(idx, 'credit', 0);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-900"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Kredit (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={l.credit}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          updateLine(idx, 'credit', val);
                          if (val > 0) updateLine(idx, 'debit', 0);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-900"
                      />
                    </div>

                    <div className="col-span-2 text-right pt-4 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        disabled={lines.length <= 2}
                        className="text-zinc-400 hover:text-rose-600 disabled:opacity-30 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-zinc-500 mr-1">Total Debit:</span>
                <span className="font-bold text-zinc-900">
                  Rp {totalDebit.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 mr-1">Total Kredit:</span>
                <span className="font-bold text-zinc-900">
                  Rp {totalCredit.toLocaleString('id-ID')}
                </span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isBalanced
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {isBalanced ? 'SEIMBANG' : `SELISIH: Rp ${difference.toLocaleString('id-ID')}`}
              </span>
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
                disabled={!isBalanced}
                className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-40 transition-all cursor-pointer"
              >
                Posting Jurnal
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
