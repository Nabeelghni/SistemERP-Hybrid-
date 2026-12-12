import React, { useEffect, useState } from 'react';
import { ArrowRight, Lock, User } from 'lucide-react';
import { passwordMatches } from '../../auth/password';

interface LoginViewProps {
  accounts: { username: string; password: string; role: string; name: string; active: boolean; division: string; recoveryKey?: string }[];
  onLoginSuccess: (user: { username: string; role: string; name: string; division: string }) => void;
  onForgotPassword?: (username: string, recoveryKey: string) => { ok: boolean; error?: string };
  companyName?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({
  accounts,
  onLoginSuccess,
  onForgotPassword,
  companyName = 'PT HYBRID ENTERPRISE NUSANTARA',
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const [typed, setTyped] = useState('');
  const line = 'Buku besar berpasangan, satu perusahaan.';

  useEffect(() => {
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTyped(line.slice(0, index));
      if (index >= line.length) window.clearInterval(timer);
    }, 42);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (forgot) {
      const result = onForgotPassword?.(username, recoveryKey) || { ok: false, error: 'Pemulihan belum tersedia.' };
      if (!result.ok) setError(result.error || 'Permintaan ditolak.');
      else setNotice('Permintaan terkirim. Super Admin menekan Atur ke default. Username tetap. Kata sandi kembali sama dengan username akun ini.');
      return;
    }
    const account = accounts.find((item) => item.active && item.username.toLowerCase() === username.trim().toLowerCase());
    if (!account || !(await passwordMatches(password, account.password))) {
      setError('Nama pengguna atau kata sandi tidak sesuai.');
      return;
    }
    const userData = { username: account.username, role: account.role, name: account.name, division: account.division };
    if (rememberMe) localStorage.setItem('hybrid_auth_session', JSON.stringify(userData));
    else sessionStorage.setItem('hybrid_auth_session', JSON.stringify(userData));
    onLoginSuccess(userData);
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1.1fr_1fr] bg-slate-50 font-sans text-slate-900">
      <aside className="hidden lg:flex flex-col justify-between p-12 text-white bg-brand">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center font-black">H</div>
          <div>
            <div className="text-sm font-black tracking-[0.18em]">HYBRID ERP</div>
            <div className="text-xs text-white/80">{companyName}</div>
          </div>
        </div>
        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">Pembukuan, penjualan, pembelian, dan stok dalam satu sistem.</h2>
          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex gap-3"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-white shrink-0" />Setiap faktur, tagihan, dan pembayaran langsung menjadi jurnal yang seimbang.</li>
            <li className="flex gap-3"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-white shrink-0" />PPN keluaran dan masukan, umur piutang, dan tutup buku sesuai PSAK.</li>
            <li className="flex gap-3"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-white shrink-0" />Hak akses per peran, persetujuan pembelian, dan log audit.</li>
          </ul>
        </div>
        <p className="text-xs text-white/70">Data perusahaan Anda hanya bisa dibuka oleh pengguna yang didaftarkan admin.</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm"
      >
        <div className="flex items-center gap-3 lg:hidden">
          <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center font-black">H</div>
          <div>
            <div className="text-sm font-black tracking-[0.18em]">HYBRID ERP</div>
            <div className="text-xs text-slate-500">{companyName}</div>
          </div>
        </div>
        <h1 className="mt-8 lg:mt-0 text-2xl font-bold tracking-tight">Masuk ke akun Anda</h1>
        <p className="mt-2 h-5 text-sm text-slate-500" aria-hidden="true">{typed}<span className="inline-block w-2 motion-safe:animate-pulse">|</span></p>

        <label className="mt-8 block text-sm font-semibold text-slate-700">Nama pengguna
          <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:border-[var(--brand,#2563EB)] focus-within:ring-2 focus-within:ring-[var(--brand,#2563EB)]/20">
            <User className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-400" placeholder="username" />
          </div>
        </label>
        {!forgot && (
          <label className="mt-4 block text-sm font-semibold text-slate-700">Kata sandi
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:border-[var(--brand,#2563EB)] focus-within:ring-2 focus-within:ring-[var(--brand,#2563EB)]/20">
              <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-400" placeholder="kata sandi" />
            </div>
          </label>
        )}
        {forgot && (
          <label className="mt-4 block text-sm font-semibold text-slate-700">Kunci pemulihan
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:border-[var(--brand,#2563EB)] focus-within:ring-2 focus-within:ring-[var(--brand,#2563EB)]/20">
              <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <input value={recoveryKey} onChange={(event) => setRecoveryKey(event.target.value)} className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-400" placeholder="HY-......" />
            </div>
          </label>
        )}

        <div className="mt-4 flex items-center justify-between text-sm">
          {!forgot && (
            <label className="flex items-center gap-2 text-slate-600">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
              Ingat sesi
            </label>
          )}
          <button type="button" className="font-semibold text-[var(--brand,#2563EB)] underline-offset-2 hover:underline cursor-pointer" onClick={() => { setForgot((value) => !value); setError(null); setNotice(null); }}>
            {forgot ? 'Kembali ke masuk' : 'Lupa kata sandi'}
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
        {notice && <p role="status" className="mt-3 text-sm font-semibold text-green-700">{notice}</p>}
        <button
          type="submit"
          onMouseDown={() => setPressed(true)}
          onMouseUp={() => setPressed(false)}
          onMouseLeave={() => setPressed(false)}
          className={`mt-6 w-full rounded-xl bg-brand text-white py-2.5 text-sm font-bold cursor-pointer transition-[filter,transform] duration-150 hover:brightness-110 ${pressed ? 'scale-[0.98]' : ''}`}
        >
          <span className="inline-flex items-center gap-2">{forgot ? 'Kirim ke Super Admin' : 'Masuk'} <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
        </button>
      </form>
      </main>
    </div>
  );
};
