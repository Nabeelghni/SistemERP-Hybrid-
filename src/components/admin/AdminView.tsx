import React from 'react';
import { ErpState, FiscalPeriod } from '../../types/erp';
import {
  ShieldCheck,
  Lock,
  Unlock,
  RotateCcw,
  BookOpen,
  History,
  CheckCircle2,
  Database,
  Plus,
} from 'lucide-react';

interface AdminViewProps {
  state: ErpState;
  onTogglePeriodLock: (periodId: string) => void;
  onCreateFiscalPeriod: (year: number, month: number, status?: 'OPEN' | 'CLOSED') => void;
  onResetSeed: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  state,
  onTogglePeriodLock,
  onCreateFiscalPeriod,
  onResetSeed,
}) => {
  const [newYear, setNewYear] = React.useState(2026);
  const [newMonth, setNewMonth] = React.useState(11);
  const [showAddPeriod, setShowAddPeriod] = React.useState(false);

  const postingRules = [
    { id: 1, event: 'Pembelian kredit', debit: 'Persediaan (1-1400/1-1410)', credit: 'Hutang Usaha (2-1100)', bu: '-' },
    { id: 2, event: 'Pembelian tunai', debit: 'Persediaan (1-1400/1-1410)', credit: 'Kas/Bank (1-1100/1-1200)', bu: '-' },
    { id: 3, event: 'Pembayaran hutang', debit: 'Hutang Usaha (2-1100)', credit: 'Kas/Bank (1-1100)', bu: '-' },
    { id: 4, event: 'Penjualan material kredit', debit: 'Piutang Usaha (1-1300)', credit: 'Pendapatan Material (4-1000)', bu: 'MATERIAL' },
    { id: '4b', event: 'HPP material (otomatis)', debit: 'HPP Material (5-1000)', credit: 'Persediaan (1-1400)', bu: 'MATERIAL' },
    { id: 5, event: 'Penjualan material tunai', debit: 'Kas/Bank (1-1100)', credit: 'Pendapatan Material (4-1000)', bu: 'MATERIAL' },
    { id: 6, event: 'Jasa selesai (revenue)', debit: 'Kas/Piutang (1-1100/1-1300)', credit: 'Pendapatan Jasa (4-2000)', bu: 'SERVICE' },
    { id: '6a', event: 'HPP Bahan Jasa (BOM)', debit: 'HPP Jasa - Bahan (5-2100)', credit: 'Persediaan Bahan (1-1410)', bu: 'SERVICE' },
    { id: '6b', event: 'HPP Upah Jasa', debit: 'HPP Jasa - Upah (5-2200)', credit: 'Hutang Upah (2-1200)', bu: 'SERVICE' },
    { id: '6c', event: 'HPP Overhead Jasa', debit: 'HPP Jasa - Overhead (5-2300)', credit: 'Alokasi Overhead Kontra (5-2900)', bu: 'SERVICE' },
    { id: 7, event: 'Penerimaan piutang', debit: 'Kas/Bank (1-1100)', credit: 'Piutang Usaha (1-1300)', bu: '-' },
    { id: 9, event: 'Kas keluar biaya operasional', debit: 'Akun Beban (6-xxxx)', credit: 'Kas/Bank (1-1100)', bu: 'COMMON / SERVICE / MATERIAL' },
    { id: 10, event: 'Void / Reversal', debit: 'Jurnal Pembalik (Flipped)', credit: 'Jurnal Pembalik (Flipped)', bu: 'Sama' },
  ];

  const handleAddPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateFiscalPeriod(newYear, newMonth, 'OPEN');
    setShowAddPeriod(false);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-950 text-white">
              Super Admin Panel
            </span>
            <span className="text-xs text-zinc-500 font-mono">
              RBAC &amp; Audit Engine
            </span>
          </div>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight mt-1">
            Konfigurasi Sistem, Kunci Periode &amp; Jejak Audit
          </h2>
          <p className="text-xs text-zinc-500">
            Kendali penuh periode akuntansi, aturan posting, dan audit log transaksi
          </p>
        </div>

        <button
          onClick={() => {
            if (window.confirm('Reset database ke data awal standar?')) {
              onResetSeed();
            }
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-200 text-xs font-semibold border border-zinc-200 transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Database ke Default
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Fiscal Period Lock (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Manajemen Periode Fiskal (Lock / Unlock)
              </h3>
              <p className="text-xs text-zinc-500">
                PRD §3.5: Transaksi pada periode DITUTUP (CLOSED) akan ditolak oleh sistem
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddPeriod(!showAddPeriod)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-900 text-white text-[11px] font-semibold hover:bg-zinc-800 transition-all cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Tambah Periode
              </button>
            </div>
          </div>

          {showAddPeriod && (
            <form onSubmit={handleAddPeriod} className="p-3.5 rounded-2xl bg-zinc-100/70 border border-zinc-200 space-y-3">
              <span className="text-xs font-semibold text-zinc-900 block">
                Buka / Daftarkan Periode Fiskal Baru
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-0.5">Tahun</label>
                  <input
                    type="number"
                    value={newYear}
                    onChange={(e) => setNewYear(parseInt(e.target.value, 10) || 2026)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-0.5">Bulan (1-12)</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={newMonth}
                    onChange={(e) => setNewMonth(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddPeriod(false)}
                  className="px-2.5 py-1 rounded-lg text-xs text-zinc-600 hover:bg-zinc-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
                >
                  Simpan &amp; Buka
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {state.periods.map((p: any) => {
              const isOpen = p.status === 'OPEN';
              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-zinc-900 text-sm font-mono">
                      {p.year} - Bulan {String(p.month).padStart(2, '0')}
                    </span>
                    <p className="text-xs text-zinc-500">
                      {p.startDate} s/d {p.endDate}
                    </p>
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                        isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <button
                    onClick={() => onTogglePeriodLock(p.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isOpen
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Kunci Periode
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" /> Buka Periode
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Audit Log (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Jejak Audit Sistem (sys_audit_logs)
              </h3>
              <p className="text-xs text-zinc-500">
                Catatan immutable aktivitas pengguna, posting faktur, dan void reversal
              </p>
            </div>
            <History className="w-4 h-4 text-zinc-400" />
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {state.auditLogs.map((log: any) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-zinc-50 border border-zinc-200/60 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-zinc-900">
                    {log.event}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {log.createdAt}
                  </span>
                </div>
                <p className="text-zinc-600">{log.details}</p>
                <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                  <span>User: <strong>{log.userName}</strong></span>
                  <span>•</span>
                  <span>Target: {log.auditableType} #{log.auditableId}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Posting Rules Table (PRD Section 4.3) */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-zinc-100">
          <h3 className="font-semibold text-zinc-900 text-sm">
            Template Jurnal Otomatis Standar (Posting Rules Engine)
          </h3>
          <p className="text-xs text-zinc-500">
            Daftar aturan pemetaan akun debit/kredit sesuai PRD Bagian 1 §4.3
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
              <tr>
                <th className="py-2.5 px-3 text-center">#</th>
                <th className="py-2.5 px-4">Event Transaksi</th>
                <th className="py-2.5 px-4">Posisi Debit</th>
                <th className="py-2.5 px-4">Posisi Kredit</th>
                <th className="py-2.5 px-3 text-center">Dimensi BU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {postingRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-zinc-50/60">
                  <td className="py-2 px-3 text-center font-mono font-semibold text-zinc-500">
                    {rule.id}
                  </td>
                  <td className="py-2 px-4 font-semibold text-zinc-900">{rule.event}</td>
                  <td className="py-2 px-4 font-mono text-zinc-700">{rule.debit}</td>
                  <td className="py-2 px-4 font-mono text-zinc-700">{rule.credit}</td>
                  <td className="py-2 px-3 text-center">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700">
                      {rule.bu}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
