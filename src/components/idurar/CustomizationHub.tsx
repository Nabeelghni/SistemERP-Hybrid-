import React, { useState } from 'react';
import { AppAccount, AppRole, BusinessPrefs, BrandingSettings, NAV_MODULES, PACKAGE_MODULES, ROLE_LABEL, WorkflowPrefs, settingsLevelAllowed } from '../../auth/access';
import { ProfileView } from '../auth/ProfileView';

interface CustomizationHubProps {
  role: AppRole;
  branding: BrandingSettings;
  onBranding: (next: BrandingSettings) => void;
  enabledModules: string[];
  onEnabledModules: (ids: string[]) => void;
  business: BusinessPrefs;
  onBusiness: (next: BusinessPrefs) => void;
  workflow: WorkflowPrefs;
  onWorkflow: (next: WorkflowPrefs) => void;
  glassStyle: 'frosted' | 'crystal' | 'deep';
  onGlassStyle: (style: 'frosted' | 'crystal' | 'deep') => void;
  canvasMode: 'studio' | 'liquid';
  onCanvasMode: (mode: 'studio' | 'liquid') => void;
  glassLevel: number;
  onGlassLevel: (level: number) => void;
  fontSize: 'small' | 'normal' | 'large';
  onFontSize: (size: 'small' | 'normal' | 'large') => void;
  onDownloadSql: () => void;
  onDownloadJson: () => void;
  onRestoreJson: (json: string) => boolean;
  account?: AppAccount;
  onSaveAccount?: (account: AppAccount) => { ok: boolean; error?: string };
  onLogout?: () => void;
}

const LEVELS = [
  { id: 'account', level: 1 as const, title: 'Account', badge: 'Profile' },
  { id: 'brand', level: 1 as const, title: 'Level 1 · Identity', badge: 'Easy' },
  { id: 'modules', level: 2 as const, title: 'Level 2 · Modul', badge: 'Mudah' },
  { id: 'business', level: 3 as const, title: 'Level 3 · Parameter bisnis', badge: 'Menengah' },
  { id: 'workflow', level: 4 as const, title: 'Level 4 · Alur persetujuan', badge: 'Menengah' },
  { id: 'advanced', level: 5 as const, title: 'Level 5 · Kustomisasi khusus', badge: 'Developer' },
  { id: 'data', level: 1 as const, title: 'Cadangan data', badge: 'Admin' },
];

export const CustomizationHub: React.FC<CustomizationHubProps> = (props) => {
  const visible = LEVELS.filter((item) => {
    if (item.id === 'account') return true;
    if (item.id === 'data') return props.role !== 'staff';
    if (item.level === 5) return props.role === 'developer';
    return settingsLevelAllowed(props.role, item.level);
  });
  const [section, setSection] = useState(visible[0]?.id || 'brand');
  const [notice, setNotice] = useState<string | null>(null);
  const [draftBrand, setDraftBrand] = useState(props.branding);
  const [draftBusiness, setDraftBusiness] = useState(props.business);
  const [draftWorkflow, setDraftWorkflow] = useState(props.workflow);
  const tell = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const readLogo = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = { ...draftBrand, logoDataUrl: String(reader.result || '') };
      setDraftBrand(next);
      props.onBranding(next);
      tell('Logo perusahaan diterapkan.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-4">
      <div className="mb-4">
        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Lima tingkat kustomisasi</p>
        <h2 className="text-xl font-black text-slate-900">Pengaturan perusahaan</h2>
      </div>
      {notice && <p className="mb-3 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-xl px-3 py-2">{notice}</p>}
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-start">
        <nav className="rounded-3xl glass-apple-card p-2 space-y-1">
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`w-full text-left px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer ${section === item.id ? 'glass-apple-active' : 'text-slate-700 hover:bg-white/60'}`}
            >
              <span className="block">{item.title}</span>
              <span className="block text-[10px] font-semibold opacity-80">{item.badge}</span>
            </button>
          ))}
        </nav>
        <section key={section} className="section-swap rounded-3xl glass-apple-card p-5 space-y-4 min-w-0">
          {section === 'account' && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Akun yang sedang masuk</h3>
                  <p className="mt-1 text-xs text-slate-500">{props.account?.name} · {props.account?.role} · {props.account?.username}</p>
                </div>
                <button type="button" onClick={props.onLogout} className="rounded-2xl border border-rose-200 bg-white/80 px-4 py-2 text-xs font-bold text-rose-700 shadow-sm cursor-pointer hover:bg-rose-50">Keluar dari sesi</button>
              </div>
              <ProfileView account={props.account} onSave={(next) => props.onSaveAccount?.(next) || { ok: false, error: 'Profil tidak dapat disimpan.' }} />
            </div>
          )}
          {section === 'brand' && (
            <>
              <h3 className="text-sm font-black text-slate-900">Identitas yang tampil di aplikasi dan dokumen</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-[11px] font-bold text-slate-600">Nama aplikasi
                  <input value={draftBrand.appName} onChange={(event) => setDraftBrand({ ...draftBrand, appName: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Judul dokumen
                  <input value={draftBrand.titleText} onChange={(event) => setDraftBrand({ ...draftBrand, titleText: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600 sm:col-span-2">Teks kaki dokumen
                  <input value={draftBrand.footerText} onChange={(event) => setDraftBrand({ ...draftBrand, footerText: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className={`text-[11px] font-bold text-slate-600 ${props.canvasMode === 'liquid' ? 'opacity-50' : ''}`}>Warna aksen
                  <input type="color" disabled={props.canvasMode === 'liquid'} value={draftBrand.primaryColor} onChange={(event) => {
                    const next = { ...draftBrand, primaryColor: event.target.value };
                    setDraftBrand(next);
                    props.onBranding(next);
                  }} className="mt-1 h-10 w-full rounded-xl bg-transparent disabled:cursor-not-allowed" />
                </label>
                {props.role === 'superadmin' ? (
                  <label className="text-[11px] font-bold text-slate-600">Logo perusahaan
                    <input type="file" accept="image/*" onChange={(event) => readLogo(event.target.files?.[0])} className="mt-1 block w-full text-xs text-slate-700" />
                  </label>
                ) : (
                  <p className="text-[11px] font-semibold text-slate-500 self-end">Logo perusahaan hanya dapat diubah oleh Super Admin.</p>
                )}
              </div>
              {draftBrand.logoDataUrl && <img src={draftBrand.logoDataUrl} alt="Logo perusahaan" className="h-12 object-contain" />}
              <div className="grid sm:grid-cols-2 gap-3">
                <button type="button" onClick={() => props.onCanvasMode('studio')} className={`rounded-2xl border p-4 text-left cursor-pointer ${props.canvasMode === 'studio' ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-white/60'}`}>
                  <span className="block text-xs font-black text-slate-900">Helios</span>
                  <span className="mt-1 block text-[11px] text-slate-500">Kanvas kerja terang. Warna aksen mengikuti pilihan di atas.</span>
                </button>
                <button type="button" onClick={() => props.onCanvasMode('liquid')} className={`rounded-2xl border p-4 text-left cursor-pointer ${props.canvasMode === 'liquid' ? 'border-white bg-[#07110d] text-white' : 'border-slate-200 bg-white/60'}`}>
                  <span className="block text-xs font-black">Nocturne</span>
                  <span className={`mt-1 block text-[11px] ${props.canvasMode === 'liquid' ? 'text-emerald-100' : 'text-slate-500'}`}>Kaca gelap seperti halaman masuk. Warna aksen terkunci. Yang diatur adalah tingkat kaca.</span>
                </button>
              </div>
              {props.canvasMode === 'liquid' && (
                <label className="block text-[11px] font-bold text-slate-600">Tingkat kaca {props.glassLevel}%
                  <input type="range" min={1} max={100} value={props.glassLevel} onChange={(event) => props.onGlassLevel(Number(event.target.value))} className="mt-2 w-full accent-emerald-700" />
                </label>
              )}
              <p className="text-[11px] text-slate-500">Tampilan kaca aktif: {props.glassStyle === 'frosted' ? 'Buram' : props.glassStyle === 'crystal' ? 'Kristal' : 'Pekat'}.</p>
              <div className="flex flex-wrap gap-2 text-xs">
                {([
                  ['frosted', 'Buram'],
                  ['crystal', 'Kristal'],
                  ['deep', 'Pekat'],
                ] as const).map(([style, label]) => (
                  <button key={style} type="button" onClick={() => props.onGlassStyle(style)} className={`px-3 py-2 rounded-xl cursor-pointer font-bold ${props.glassStyle === style ? 'glass-apple-active' : 'glass-pill text-slate-700'}`}>{label}</button>
                ))}
                {([
                  ['small', 'Kecil'],
                  ['normal', 'Normal'],
                  ['large', 'Besar'],
                ] as const).map(([size, label]) => (
                  <button key={size} type="button" onClick={() => props.onFontSize(size)} className={`px-3 py-2 rounded-xl cursor-pointer font-bold ${props.fontSize === size ? 'glass-apple-active' : 'glass-pill text-slate-700'}`}>{label}</button>
                ))}
              </div>
              <button type="button" disabled={JSON.stringify(draftBrand) === JSON.stringify(props.branding)} onClick={() => { props.onBranding(draftBrand); tell('Identitas disimpan'); }} className="px-4 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">Simpan perubahan</button>
            </>
          )}
          {section === 'modules' && (
            <>
              <h3 className="text-sm font-black text-slate-900">Paket modul yang aktif untuk perusahaan ini</h3>
              <p className="text-xs text-slate-600">Modul yang dimatikan tidak tampil di menu, termasuk untuk admin. Developer tetap dapat membukanya.</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {PACKAGE_MODULES.map((item) => {
                  const on = props.enabledModules.includes(item.id);
                  return (
                    <label key={item.id} className="flex items-center gap-2 rounded-xl bg-white/60 px-3 py-2 text-xs font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => {
                          const next = on ? props.enabledModules.filter((id) => id !== item.id) : [...props.enabledModules, item.id];
                          props.onEnabledModules(next);
                        }}
                      />
                      {item.label}
                    </label>
                  );
                })}
              </div>
            </>
          )}
          {section === 'business' && (
            <>
              <h3 className="text-sm font-black text-slate-900">Aturan bisnis</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-[11px] font-bold text-slate-600">Mata uang laporan
                  <input value={draftBusiness.reportingCurrency || 'USD'} onChange={(event) => setDraftBusiness({ ...draftBusiness, reportingCurrency: event.target.value.toUpperCase() })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Kurs laporan (IDR per 1)
                  <input type="number" min="1" value={draftBusiness.reportingRate || 16150} onChange={(event) => setDraftBusiness({ ...draftBusiness, reportingRate: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Tarif pajak (%)
                  <input type="number" min="0" value={draftBusiness.taxRate} onChange={(event) => setDraftBusiness({ ...draftBusiness, taxRate: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Awalan nomor faktur
                  <input value={draftBusiness.invoicePrefix} onChange={(event) => setDraftBusiness({ ...draftBusiness, invoicePrefix: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Tempo bayar (hari)
                  <input type="number" min="0" value={draftBusiness.paymentTermDays} onChange={(event) => setDraftBusiness({ ...draftBusiness, paymentTermDays: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600">Batas nilai yang wajib persetujuan
                  <input type="number" min="0" value={draftBusiness.approvalLimit} onChange={(event) => setDraftBusiness({ ...draftBusiness, approvalLimit: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
                <label className="text-[11px] font-bold text-slate-600 sm:col-span-2">Satuan barang
                  <input value={draftBusiness.units} onChange={(event) => setDraftBusiness({ ...draftBusiness, units: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
                </label>
              </div>
              <p className="text-[11px] text-slate-500">Menyimpan kurs ini mengganti angka di dashboard, jurnal, piutang, utang, dan laporan. Buku tetap rupiah. 1 {draftBusiness.reportingCurrency || 'USD'} = {(draftBusiness.reportingRate || 1).toLocaleString('id-ID')} IDR.</p>
              <button type="button" disabled={JSON.stringify(draftBusiness) === JSON.stringify(props.business)} onClick={() => { props.onBusiness(draftBusiness); tell('Aturan bisnis disimpan'); }} className="px-4 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">Simpan perubahan</button>
            </>
          )}
          {section === 'workflow' && (
            <>
              <h3 className="text-sm font-black text-slate-900">Status dan tahap persetujuan</h3>
              <label className="block text-[11px] font-bold text-slate-600">Status penjualan, pisahkan dengan koma
                <input value={draftWorkflow.salesStatuses} onChange={(event) => setDraftWorkflow({ ...draftWorkflow, salesStatuses: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
              </label>
              <label className="block text-[11px] font-bold text-slate-600">Urutan persetujuan
                <input value={draftWorkflow.approvalSteps} onChange={(event) => setDraftWorkflow({ ...draftWorkflow, approvalSteps: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
              </label>
              <button type="button" disabled={JSON.stringify(draftWorkflow) === JSON.stringify(props.workflow)} onClick={() => { props.onWorkflow(draftWorkflow); tell('Alur kerja disimpan'); }} className="px-4 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">Simpan perubahan</button>
            </>
          )}
          {section === 'advanced' && props.role === 'developer' && (
            <div className="space-y-3 text-xs text-slate-700">
              <h3 className="text-sm font-black text-slate-900">Level 5 terbuka untuk Developer</h3>
              <p>Akun {props.account?.username} sedang masuk sebagai Developer. Semua modul tetap dapat dibuka dari menu, termasuk yang dimatikan pada Level 2.</p>
              <p>Helios dan Nocturne diatur di Level 1. Pada Nocturne, warna aksen tidak dipakai. Kata sandi baru disimpan sebagai hash ber-garam di peramban ini. Buku tetap dapat dibaca oleh siapa pun yang membuka profil peramban yang sama, karena tidak ada server yang menyimpan kunci terpisah.</p>
              <p className="rounded-2xl bg-white/70 px-3 py-2 font-semibold text-slate-800">Akses Level 5 aktif.</p>
            </div>
          )}
          {section === 'data' && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { props.onDownloadSql(); tell('SQL diunduh'); }} className="px-3 py-2 rounded-xl glass-pill text-xs font-bold text-slate-800 cursor-pointer">Unduh SQL</button>
              <button type="button" onClick={() => { props.onDownloadJson(); tell('JSON diunduh'); }} className="px-3 py-2 rounded-xl glass-pill text-xs font-bold text-slate-800 cursor-pointer">Unduh JSON</button>
              <label className="px-3 py-2 rounded-xl glass-pill text-xs font-bold text-slate-800 cursor-pointer">
                Pulihkan JSON
                <input type="file" accept="application/json,.json" className="hidden" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => tell(props.onRestoreJson(String(reader.result || '')) ? 'Cadangan dipulihkan' : 'Berkas tidak valid');
                  reader.readAsText(file);
                }} />
              </label>
            </div>
          )}
        </section>
      </div>
      <p className="sr-only">{ROLE_LABEL[props.role]} {NAV_MODULES.length}</p>
    </div>
  );
};
