import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Type,
  Globe,
  Database,
  BookOpen,
  CheckCircle2,
  Download,
  Upload,
  RefreshCw,
  Workflow,
  Sparkles,
  ShieldCheck,
  HardDrive,
  Layers,
} from 'lucide-react';

interface SettingsViewProps {
  glassStyle: 'frosted' | 'crystal' | 'deep';
  onSelectGlassStyle: (style: 'frosted' | 'crystal' | 'deep') => void;
  currencySymbol: string;
  onSelectCurrency?: (sym: string) => void;
  onNavigateToGuide?: () => void;
  onResetData?: () => void;
  activeSubmenu?: string;
  fontSize: 'small' | 'normal' | 'large';
  onFontSize: (size: 'small' | 'normal' | 'large') => void;
  language: 'ID' | 'EN';
  onLanguage: (language: 'ID' | 'EN') => void;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  onDateFormat: (format: 'DD/MM/YYYY' | 'YYYY-MM-DD') => void;
  onDownloadSql: () => void;
  onDownloadJson: () => void;
  onRestoreJson: (json: string) => boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  glassStyle,
  onSelectGlassStyle,
  currencySymbol,
  onSelectCurrency,
  onNavigateToGuide,
  onResetData,
  activeSubmenu = 'display',
  fontSize,
  onFontSize,
  language,
  onLanguage,
  dateFormat,
  onDateFormat,
  onDownloadSql,
  onDownloadJson,
  onRestoreJson,
}) => {
  const [activeTab, setActiveTab] = useState<'display' | 'language' | 'database' | 'guide'>('display');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    if (activeSubmenu === 'database' || activeSubmenu === 'language' || activeSubmenu === 'guide' || activeSubmenu === 'display') {
      setActiveTab(activeSubmenu);
    }
  }, [activeSubmenu]);

  const triggerNotice = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 3500);
  };

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-white/80 min-w-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Sistem & Preferensi
            </span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Pusat Pengaturan
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola tampilan antarmuka, ukuran font, bahasa, pemeliharaan basis data SQL, dan dokumentasi
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/60 border border-white/80 shadow-2xs overflow-x-auto max-w-full">
          {[
            { id: 'display', label: 'Tampilan & Font', icon: Type },
            { id: 'language', label: 'Bahasa & Format', icon: Globe },
            { id: 'database', label: 'Database & SQL', icon: Database },
            { id: 'guide', label: 'Manual & Diagram', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'glass-apple-active'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {saveToast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* TAB 1: DISPLAY & FONT SIZE */}
      {activeTab === 'display' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card: Gaya Apple Liquid Glass */}
          <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Gaya Kaca Apple Liquid Glass (Glassmorphism)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Pilih tingkat translusensi dan pembiasan cahaya pada kartu sistem</p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { id: 'frosted', label: 'Frosted Glass', desc: 'Lembut & Tersebar (Default)' },
                { id: 'crystal', label: 'Crystal Glass', desc: 'Bening Tembus Cahaya' },
                { id: 'deep', label: 'Deep Layered', desc: 'Berlapis & Optik Tebal' },
              ].map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => {
                    onSelectGlassStyle(style.id as any);
                    triggerNotice(`Gaya kaca diubah ke ${style.label}`);
                  }}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                    glassStyle === style.id
                      ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                      : 'border-white bg-white/60 hover:bg-white'
                  }`}
                >
                  <span className="font-bold text-xs text-slate-900 block">{style.label}</span>
                  <span className="text-[10px] text-slate-500 mt-1 block leading-tight">{style.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Card: Ukuran Font Sistem */}
          <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Ukuran Font Antarmuka (Typography Scaling)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Sesuaikan ukuran font untuk kenyamanan membaca di berbagai resolusi layar</p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { id: 'small', label: 'Kecil (Compact)', val: '12px' },
                { id: 'normal', label: 'Normal (Standar)', val: '14px' },
                { id: 'large', label: 'Besar (Nyaman)', val: '16px' },
              ].map((fs) => (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => {
                    onFontSize(fs.id as 'small' | 'normal' | 'large');
                    triggerNotice(`Ukuran font diatur ke ${fs.label}`);
                  }}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                    fontSize === fs.id
                      ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                      : 'border-white bg-white/60 hover:bg-white'
                  }`}
                >
                  <span className="font-bold text-xs text-slate-900 block">{fs.label}</span>
                  <span className="text-[10px] text-emerald-700 font-mono mt-1 block">{fs.val}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LANGUAGE & CURRENCY */}
      {activeTab === 'language' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Bahasa Aplikasi (Application Language)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Pilih bahasa untuk navigasi, laporan, dan dokumen</p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onLanguage('ID');
                  triggerNotice('Bahasa diatur ke Bahasa Indonesia');
                }}
                className={`flex-1 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  language === 'ID'
                    ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                    : 'border-white bg-white/60 hover:bg-white'
                }`}
              >
                <span className="font-bold text-xs text-slate-900 block">Bahasa Indonesia</span>
                <span className="text-[10px] text-slate-500 mt-1 block">Bahasa operasional default</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLanguage('EN');
                  triggerNotice('Language switched to English');
                }}
                className={`flex-1 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  language === 'EN'
                    ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                    : 'border-white bg-white/60 hover:bg-white'
                }`}
              >
                <span className="font-bold text-xs text-slate-900 block">English (US)</span>
                <span className="text-[10px] text-slate-500 mt-1 block">International reporting</span>
              </button>
            </div>
          </div>

          <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Format Tanggal & Periode Pembukuan</h3>
              <p className="text-xs text-slate-500 mt-0.5">Konvensi penanggalan pada faktur dan voucher jurnal</p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onDateFormat('DD/MM/YYYY');
                  triggerNotice('Format tanggal diatur ke DD/MM/YYYY');
                }}
                className={`flex-1 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  dateFormat === 'DD/MM/YYYY'
                    ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                    : 'border-white bg-white/60 hover:bg-white'
                }`}
              >
                <span className="font-bold text-xs text-slate-900 block">DD/MM/YYYY</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">Contoh: 05/11/2026</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onDateFormat('YYYY-MM-DD');
                  triggerNotice('Format tanggal diatur ke YYYY-MM-DD');
                }}
                className={`flex-1 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  dateFormat === 'YYYY-MM-DD'
                    ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                    : 'border-white bg-white/60 hover:bg-white'
                }`}
              >
                <span className="font-bold text-xs text-slate-900 block">YYYY-MM-DD (ISO)</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">Contoh: 2026-11-05</span>
              </button>
            </div>
          </div>
          <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-3 md:col-span-2">
            <h3 className="text-sm font-bold text-slate-900">Mata uang tampilan</h3>
            <div className="flex gap-2">
              {['Rp', 'USD'].map((symbol) => (
                <button
                  key={symbol}
                  type="button"
                  onClick={() => {
                    onSelectCurrency?.(symbol);
                    triggerNotice(`Mata uang tampilan: ${symbol}`);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer border ${currencySymbol === symbol ? 'border-emerald-500 bg-emerald-50' : 'border-white bg-white/70'}`}
                >
                  {symbol}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DATABASE SQL BACKUP & RESTORE */}
      {activeTab === 'database' && (
        <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-white/80">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <span>Pemeliharaan Basis Data SQL (SQL Dump & Backup Hub)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cadangkan seluruh skema relasional, CoA, jurnal, faktur, dan mutasi kas dalam format SQL/JSON
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              PostgreSQL 16 Compatible
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white/70 border border-white space-y-3">
              <div className="font-bold text-xs text-slate-900">1. Unduh SQL Schema & Dump</div>
              <p className="text-[11px] text-slate-500">
                Ekspor file `.sql` berisi perintah DDL `CREATE TABLE` dan `INSERT` untuk seluruh data transaksi.
              </p>
              <button
                type="button"
                onClick={() => {
                  onDownloadSql();
                  triggerNotice('SQL dump dari data tersimpan berhasil diunduh');
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .SQL Dump</span>
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white/70 border border-white space-y-3">
              <div className="font-bold text-xs text-slate-900">2. Unduh Backup Snapshot JSON</div>
              <p className="text-[11px] text-slate-500">
                Cadangan JSON dari basis data lokal: jurnal, faktur, mitra, produk, dan pengaturan.
              </p>
              <button
                type="button"
                onClick={() => {
                  onDownloadJson();
                  triggerNotice('Snapshot JSON dari data tersimpan berhasil diunduh');
                }}
                className="w-full py-2 px-3 rounded-xl glass-apple-active text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Download Snapshot JSON</span>
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white/70 border border-white space-y-3">
              <div className="font-bold text-xs text-slate-900">3. Reset Basis Data ke Standar Demo</div>
              <p className="text-[11px] text-slate-500">
                Mengembalikan seluruh data saldo, transaksi jurnal, dan stok ke default perusahaan awal gladiresik.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Apakah Anda yakin ingin mereset seluruh data kembali ke kondisi default gladiresik demo?')) {
                    onResetData?.();
                    triggerNotice('Basis data berhasil direset ke standar demo');
                  }
                }}
                className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Data Default</span>
              </button>
            </div>
          </div>
          <label className="block text-xs font-bold text-slate-700">
            Pulihkan dari cadangan JSON
            <input
              type="file"
              accept="application/json,.json"
              className="mt-2 block w-full text-xs"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const ok = onRestoreJson(String(reader.result || ''));
                  triggerNotice(ok ? 'Cadangan JSON dipulihkan' : 'Berkas JSON tidak valid');
                };
                reader.readAsText(file);
                event.target.value = '';
              }}
            />
          </label>
        </div>
      )}

      {/* TAB 4: MANUAL & SYSTEM DIAGRAM LINK */}
      {activeTab === 'guide' && (
        <div className="p-6 rounded-3xl glass-apple-card shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/80">
            <div>
              <h3 className="text-base font-bold text-slate-900">Buku Panduan, Visual BPMN 2.0 & Diagram ERD</h3>
              <p className="text-xs text-slate-500 mt-0.5">Akses dokumentasi lengkap tata laksana operasional dan diagram relasional sistem</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white/70 border border-white space-y-3">
              <div className="flex items-center gap-2">
                <Workflow className="w-5 h-5 text-emerald-600" />
                <h4 className="text-xs font-bold text-slate-900">Visual BPMN 2.0 (6 Swimlane Aktor)</h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Diagram alur kerja proses bisnis lengkap tanpa cacat garis, menghubungkan Requester, Gudang, Finance Verifier, Controller, Internal Auditor, dan Direksi.
              </p>
              <button
                type="button"
                onClick={onNavigateToGuide}
                className="px-4 py-2 rounded-xl glass-apple-active text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Buka Visual BPMN</span>
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-white/70 border border-white space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600" />
                <h4 className="text-xs font-bold text-slate-900">Buku Panduan Operasional (SOP) & ERD</h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Panduan langkah demi langkah (SOP) seluruh modul sistem dan diagram relasi antar tabel database (Normalized 3NF).
              </p>
              <button
                type="button"
                onClick={onNavigateToGuide}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Buka Buku Panduan & ERD</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
