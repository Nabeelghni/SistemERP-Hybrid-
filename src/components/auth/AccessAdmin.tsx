import React, { useState } from 'react';
import { AppAccount, AppRole, NAV_MODULES, ROLE_LABEL } from '../../auth/access';
import { recoveryKeyFor } from '../../auth/password';

interface AccessAdminProps {
  actorRole: AppRole;
  accounts: AppAccount[];
  roleAccess: Record<AppRole, string[]>;
  onSaveAccount: (account: AppAccount) => { ok: boolean; error?: string };
  onToggleAccount: (id: string, active: boolean) => void;
  onSaveAccess: (role: AppRole, modules: string[]) => void;
}

const ROLES: AppRole[] = ['staff', 'admin', 'superadmin', 'developer'];

export const AccessAdmin: React.FC<AccessAdminProps> = ({
  actorRole,
  accounts,
  roleAccess,
  onSaveAccount,
  onToggleAccount,
  onSaveAccess,
}) => {
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'staff' as AppRole, division: 'Operasional' });
  const [error, setError] = useState<string | null>(null);

  const editableRoles = actorRole === 'developer' ? ROLES : ROLES.filter((role) => role !== 'developer');

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Pemisahan tugas</p>
        <h2 className="text-xl font-black text-slate-900">Akses dan akun</h2>
        <p className="text-xs text-slate-600 mt-1">Super Admin mengatur menu tiap peran dan mendaftarkan akun. Peran Developer tidak dapat diubah oleh Super Admin.</p>
      </div>
      {error && <p className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{error}</p>}
      <form
        className="rounded-3xl glass-apple-card p-4 grid sm:grid-cols-5 gap-2 items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const result = onSaveAccount({
            id: `acc-${Date.now()}`,
            name: form.name.trim(),
            username: form.username.trim().toLowerCase(),
            password: form.password,
            role: form.role,
            division: form.division.trim(),
            active: true,
          });
          if (!result.ok) {
            setError(result.error || 'Akun gagal disimpan');
            return;
          }
          setError(null);
          setForm({ name: '', username: '', password: '', role: 'staff', division: 'Operasional' });
        }}
      >
        <input required placeholder="Nama" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
        <input required placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
        <input required placeholder="Kata sandi" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900" />
        <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as AppRole })} className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-900">
          {editableRoles.map((role) => <option key={role} value={role}>{ROLE_LABEL[role]}</option>)}
        </select>
        <button type="submit" className="rounded-xl glass-apple-active px-3 py-2 text-xs font-bold cursor-pointer">Daftarkan</button>
      </form>
      <div className="rounded-3xl glass-apple-card overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500">
            <tr>
              <th className="p-3">Nama</th>
              <th className="p-3">Username</th>
              <th className="p-3">Kunci pemulihan</th>
              <th className="p-3">Peran</th>
              <th className="p-3">Divisi</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => {
              const locked = account.role === 'developer' && actorRole !== 'developer';
              return (
                <tr key={account.id} className="border-t border-white/70 text-slate-800">
                  <td className="p-3 font-bold">{account.name}</td>
                  <td className="p-3 font-mono">{account.username}</td>
                  <td className="p-3 font-mono text-[11px]">{account.recoveryKey || recoveryKeyFor(account.username)}</td>
                  <td className="p-3">{ROLE_LABEL[account.role]}</td>
                  <td className="p-3">{account.division}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onToggleAccount(account.id, !account.active)}
                      className="px-2 py-1 rounded-lg glass-pill font-bold cursor-pointer disabled:opacity-40"
                    >
                      {account.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="rounded-3xl glass-apple-card overflow-x-auto p-4">
        <h3 className="text-sm font-black text-slate-900 mb-3">Menu yang boleh dibuka</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-slate-500">
              <th className="text-left p-2">Menu</th>
              {editableRoles.map((role) => <th key={role} className="p-2">{ROLE_LABEL[role]}</th>)}
            </tr>
          </thead>
          <tbody>
            {NAV_MODULES.map((item) => (
              <tr key={item.id} className="border-t border-white/70">
                <td className="p-2 font-semibold text-slate-800">{item.label}</td>
                {editableRoles.map((role) => {
                  const checked = roleAccess[role].includes(item.id);
                  const lockAccess = item.id === 'access' && role === 'superadmin';
                  return (
                    <td key={role} className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={lockAccess}
                        onChange={() => {
                          const next = checked
                            ? roleAccess[role].filter((id) => id !== item.id)
                            : [...roleAccess[role], item.id];
                          onSaveAccess(role, next);
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
