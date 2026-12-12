import React, { useState } from 'react';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  Table,
  CheckCircle2,
  FileCode,
  Building2,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { CURRENT_COMPANY } from '../../db/hybridDatabase';

interface DatabaseViewProps {
  activeSubmenu: string;
  dataSummary: {
    coaCount: number;
    periodsCount: number;
    partnersCount: number;
    invoicesCount: number;
    salesOrdersCount: number;
    purchaseOrdersCount: number;
    purchaseInvoicesCount: number;
    journalsCount: number;
    cashBankCount: number;
  };
  onDownloadSql: () => void;
  onDownloadJson: () => void;
  onRestoreJson: (jsonStr: string) => boolean;
  onResetFactory: () => void;
}

export function DatabaseView({
  activeSubmenu,
  dataSummary,
  onDownloadSql,
  onDownloadJson,
  onRestoreJson,
  onResetFactory,
}: DatabaseViewProps) {
  const [restoreText, setRestoreText] = useState('');
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null);

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreText.trim()) return;
    const ok = onRestoreJson(restoreText);
    if (ok) {
      setRestoreStatus('SUCCESS');
      setRestoreText('');
      setTimeout(() => setRestoreStatus(null), 3000);
    } else {
      setRestoreStatus('ERROR');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const ok = onRestoreJson(content);
      if (ok) {
        setRestoreStatus('SUCCESS');
        setTimeout(() => setRestoreStatus(null), 3000);
      } else {
        setRestoreStatus('ERROR');
      }
    };
    reader.readAsText(file);
  };

  const tables = [
    { name: 'company_profile', label: 'Profil Entitas PT', count: 1, desc: 'Identitas legal, NPWP & alamat kantor' },
    { name: 'chart_of_accounts', label: 'Bagan Akun (CoA 9-Level)', count: dataSummary.coaCount, desc: 'Struktur akun bertingkat & saldo' },
    { name: 'fiscal_periods', label: 'Periode Akuntansi', count: dataSummary.periodsCount, desc: 'Batas tanggal pelaporan fiskal' },
    { name: 'partners', label: 'Mitra Usaha (Customer & Vendor)', count: dataSummary.partnersCount, desc: 'Data pelanggan B2B dan supplier' },
    { name: 'sales_orders', label: 'Sales Orders (Point H)', count: dataSummary.salesOrdersCount, desc: 'Pesanan resmi & monitoring SO vs DO' },
    { name: 'sales_invoices', label: 'Faktur Penjualan (Point C)', count: dataSummary.invoicesCount, desc: 'Piutang dagang dan termin tagihan' },
    { name: 'purchase_orders', label: 'Purchase Orders (Point F)', count: dataSummary.purchaseOrdersCount, desc: 'Pesanan pengadaan dan bahan baku' },
    { name: 'purchase_invoices', label: 'Faktur Pemasok / Bills (Point B)', count: dataSummary.purchaseInvoicesCount, desc: 'Hutang usaha dan jadwal jatuh tempo' },
    { name: 'journal_entries', label: 'Jurnal Umum Double-Entry (Point A)', count: dataSummary.journalsCount, desc: 'Buku besar dengan validasi debit = kredit' },
    { name: 'cash_bank_transactions', label: 'Kas & Rekening Bank (Point E)', count: dataSummary.cashBankCount, desc: 'Buku kas operasional & rekonsiliasi' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Sleek Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/60">
              1 PT Database
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Database & Backup 1 PT
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Penyimpanan persisten lokal untuk {CURRENT_COMPANY.name} dengan ekspor ANSI SQL dan JSON
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onDownloadSql}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/70 text-zinc-800 font-semibold text-xs transition-all cursor-pointer"
          >
            <FileCode className="w-4 h-4 text-zinc-600" />
            <span>Unduh SQL Dump (.sql)</span>
          </button>
          <button
            onClick={onDownloadJson}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white font-semibold text-xs shadow-xs shadow-orange-500/20 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Backup Data JSON</span>
          </button>
        </div>
      </div>

      {/* Grid: Company Identity & Quick Action Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Entitas Tunggal</p>
            <h4 className="font-bold text-zinc-900 text-sm mt-0.5">{CURRENT_COMPANY.legal_name}</h4>
            <p className="text-xs text-zinc-500 mt-1">NPWP: {CURRENT_COMPANY.tax_id}</p>
            <p className="text-[11px] text-zinc-400">{CURRENT_COMPANY.address}, {CURRENT_COMPANY.city}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Dialek Database</p>
            <h4 className="font-bold text-zinc-900 text-sm mt-0.5">PostgreSQL & MySQL Compatible</h4>
            <p className="text-xs text-zinc-500 mt-1">ANSI SQL 92/2016 Compliant</p>
            <p className="text-[11px] text-zinc-400">Termasuk DDL CREATE TABLE &amp; DML INSERT</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Penyimpanan Aktif</p>
            <h4 className="font-bold text-zinc-900 text-sm mt-0.5">In-Memory + Local Persistence</h4>
            <p className="text-xs text-zinc-500 mt-1">10 Tabel Relasional Terhubung</p>
            <p className="text-[11px] text-emerald-600 font-medium">Status: Sinkron &amp; Terverifikasi</p>
          </div>
        </div>
      </div>

      {/* Table Browser */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Katalog Tabel Skema HYBRID ERP</h3>
            <p className="text-xs text-zinc-400">Ringkasan tabel relasional dalam database 1 PT</p>
          </div>
          <button
            onClick={onResetFactory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset ke Data Awal Demo</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {tables.map((t) => (
            <div key={t.name} className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/60 hover:border-zinc-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-zinc-800">{t.name}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                  {t.count} baris
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-700 mt-1.5">{t.label}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Restore Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-3">
              <Download className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-zinc-900">Ekspor File SQL Dump (HYBRID_ERP.sql)</h3>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Buat dan unduh berkas SQL dump lengkap berisi perintah <code>CREATE TABLE</code>, kunci primer, kunci asing, dan seluruh baris transaksi nyata <code>INSERT INTO</code> yang dapat dieksekusi langsung pada server database PostgreSQL, MySQL, atau Cloud SQL.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between">
            <span className="text-xs text-zinc-400">File: HYBRID_ERP_PT-01.sql</span>
            <button
              onClick={onDownloadSql}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold transition-all"
            >
              <FileCode className="w-4 h-4 text-purple-400" />
              <span>Unduh Berkas SQL</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-3">
              <Upload className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-zinc-900">Pulihkan / Restore Data Cadangan</h3>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Impor kembali cadangan data dari file JSON sebelumnya atau tempelkan payload JSON cadangan.
            </p>

            <form onSubmit={handleRestoreSubmit} className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <label className="cursor-pointer px-3 py-1.5 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Pilih File JSON</span>
                  <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                </label>
                {restoreStatus === 'SUCCESS' && (
                  <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Data Berhasil Dipulihkan!
                  </span>
                )}
                {restoreStatus === 'ERROR' && (
                  <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Format JSON Tidak Valid!
                  </span>
                )}
              </div>

              <textarea
                rows={3}
                placeholder="Atau tempelkan isi teks JSON cadangan di sini..."
                value={restoreText}
                onChange={(e) => setRestoreText(e.target.value)}
                className="w-full text-xs font-mono p-3 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-zinc-50"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!restoreText.trim()}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold"
                >
                  Proses Pulihkan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
