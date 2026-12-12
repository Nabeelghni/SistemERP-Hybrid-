import React, { useState } from 'react';
import { AppAccount } from '../../auth/access';
import { recoveryKeyFor } from '../../auth/password';

interface ProfileViewProps {
  account?: AppAccount;
  onSave: (account: AppAccount) => { ok: boolean; error?: string };
}

export const ProfileView: React.FC<ProfileViewProps> = ({ account, onSave }) => {
  const [name, setName] = useState(account?.name || '');
  const [division, setDivision] = useState(account?.division || '');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!account) {
    return <p className="text-sm text-slate-600">Profil akun tidak ditemukan pada basis data lokal.</p>;
  }

  return (
    <section className="space-y-4 max-w-xl">
      <div>
        <h2 className="text-sm font-black text-slate-900">Profil pengguna</h2>
        <p className="text-xs text-slate-500 mt-1">Perbarui nama, divisi, dan kata sandi untuk akun yang sedang masuk.</p>
      </div>
      <label className="block text-[11px] font-bold text-slate-600">Nama tampilan
        <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
      </label>
      <label className="block text-[11px] font-bold text-slate-600">Divisi
        <input value={division} onChange={(event) => setDivision(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
      </label>
      <label className="block text-[11px] font-bold text-slate-600">Kata sandi baru
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Kosongkan jika tidak diubah" className="mt-1 w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
      </label>
      <p className="text-[11px] text-slate-500">Username {account.username} adalah identitas akun dan tidak berubah saat kata sandi direset. Kunci pemulihan: {account.recoveryKey || recoveryKeyFor(account.username)}. Setelah Super Admin menekan Atur ke default, masuk lagi dengan username ini dan kata sandi yang sama dengan username.</p>
      {notice && <p className="text-xs font-semibold text-slate-700">{notice}</p>}
      <button
        type="button"
        disabled={name.trim() === account.name && division.trim() === account.division && !password.trim()}
        className="px-4 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        onClick={() => {
          const result = onSave({ ...account, name: name.trim(), division: division.trim(), password: password.trim() || account.password });
          setNotice(result.ok ? 'Profil disimpan.' : result.error || 'Profil gagal disimpan.');
          if (result.ok) setPassword('');
        }}
      >
        Simpan profil
      </button>
    </section>
  );
};
