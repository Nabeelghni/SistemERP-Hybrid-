import React, { useEffect, useRef, useState } from 'react';
import { useHeroReveal } from '../../motion/useErpMotion';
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
  const formRef = useRef<HTMLFormElement>(null);
  useHeroReveal(formRef);
  const [typed, setTyped] = useState('');
  const line = 'Debet sama dengan kredit, setiap hari.';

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

  const field = 'mt-1.5 flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100';
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1.1fr_1fr] bg-[var(--paper)] font-sans text-zinc-900">
      <aside className="hidden lg:flex flex-col justify-between bg-zinc-900 text-zinc-100 p-12 relative overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent)] flex items-center justify-center font-bold text-white">H</div>
          <div>
            <div className="text-sm font-semibold tracking-[0.2em]">HYBRID ERP</div>
            <div className="text-xs text-zinc-400">{companyName}</div>
          </div>
        </div>
        <div aria-hidden="true" className="max-w-md">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Jurnal JV-0001 · seimbang</p>
          <div className="mt-4 border-t border-zinc-600 text-sm tabular-nums">
            {[
              ['1-1200', 'Bank', '1.850.320', ''],
              ['4-1000', 'Pendapatan jasa', '', '1.667.856'],
              ['2-1300', 'PPN keluaran', '', '182.464'],
            ].map(([code, name, d, k]) => (
              <div key={code} className="grid grid-cols-[4.5rem_1fr_6.5rem_6.5rem] gap-2 border-b border-zinc-700 py-2.5">
                <span className="text-zinc-400">{code}</span><span>{name}</span>
                <span className="text-right">{d}</span><span className="text-right">{k}</span>
              </div>
            ))}
            <div className="grid grid-cols-[4.5rem_1fr_6.5rem_6.5rem] gap-2 py-2.5 font-semibold">
              <span /><span>Total</span><span className="text-right">1.850.320</span><span className="text-right">1.850.320</span>
            </div>
          </div>
          <h2 className="mt-10 text-3xl font-semibold leading-tight">Satu buku besar untuk penjualan, pembelian, stok, kas, dan laporan.</h2>
          <p className="mt-3 text-sm text-zinc-400">Setiap transaksi langsung menjadi jurnal berpasangan. Periode yang ditutup tidak bisa diubah diam-diam.</p>
        </div>
        <p className="text-xs text-zinc-500">Data demo tersimpan di peramban ini saja.</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <form ref={formRef} onSubmit={handleSubmit} className="w-full max-w-sm">
          <div className="lg:hidden mb-8 text-sm font-semibold tracking-[0.2em]">HYBRID ERP</div>
          <h1 className="text-2xl font-semibold tracking-tight">{forgot ? 'Pulihkan akses' : 'Masuk ke buku perusahaan'}</h1>
          <p className="mt-1 h-5 text-sm text-zinc-500">{typed}</p>

          <label className="mt-8 block text-xs font-semibold text-zinc-700">Nama pengguna
            <div className={field}>
              <User className="w-4 h-4 text-zinc-400" />
              <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-zinc-400" placeholder="contoh: admin" />
            </div>
          </label>
          {!forgot && (
            <label className="mt-4 block text-xs font-semibold text-zinc-700">Kata sandi
              <div className={field}>
                <Lock className="w-4 h-4 text-zinc-400" />
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-zinc-400" placeholder="kata sandi" />
              </div>
            </label>
          )}
          {forgot && (
            <label className="mt-4 block text-xs font-semibold text-zinc-700">Kunci pemulihan
              <div className={field}>
                <Lock className="w-4 h-4 text-zinc-400" />
                <input value={recoveryKey} onChange={(event) => setRecoveryKey(event.target.value)} className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-zinc-400" placeholder="HY-......" />
              </div>
            </label>
          )}

          <div className="mt-4 flex items-center justify-between text-xs">
            {!forgot && (
              <label className="flex items-center gap-2 text-zinc-600">
                <input type="checkbox" className="accent-[var(--brand)]" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
                Ingat sesi
              </label>
            )}
            <button type="button" className="text-emerald-700 font-medium underline-offset-2 hover:underline cursor-pointer" onClick={() => { setForgot((value) => !value); setError(null); setNotice(null); }}>
              {forgot ? 'Kembali ke masuk' : 'Lupa kata sandi'}
            </button>
          </div>
          {error && <p role="alert" className="mt-3 text-xs font-semibold text-bata-700">{error}</p>}
          {notice && <p className="mt-3 text-xs font-semibold text-emerald-700">{notice}</p>}
          <button
            type="submit"
            onMouseDown={() => setPressed(true)}
            onMouseUp={() => setPressed(false)}
            onMouseLeave={() => setPressed(false)}
            className={`mt-6 w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-sm font-semibold cursor-pointer transition-transform duration-150 ${pressed ? 'scale-[0.98]' : ''}`}
          >
            <span className="inline-flex items-center gap-2">{forgot ? 'Kirim ke Super Admin' : 'Masuk'} <ArrowRight className="w-4 h-4" /></span>
          </button>
          <p className="mt-6 text-xs text-zinc-500">Akun demo: <b>admin</b> / <b>admin</b>, atau superadmin / superadmin.</p>
        </form>
      </main>
    </div>
  );
};
