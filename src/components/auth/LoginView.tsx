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
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden px-4 font-sans [perspective:1200px]">
      <div className="absolute inset-0 bg-[#07110d]" />
      <div className="absolute -top-24 left-1/4 w-[520px] h-[520px] rounded-full bg-emerald-400/30 blur-[120px]" />
      <div className="absolute bottom-0 right-0 w-[480px] h-[480px] rounded-full bg-teal-300/20 blur-[130px]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.16),transparent_42%)]" />

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-[32px] border border-white/30 bg-white/10 p-8 text-white shadow-[0_40px_120px_-30px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.8)] flex items-center justify-center font-black">H</div>
          <div>
            <div className="text-sm font-black tracking-[0.18em]">HYBRID</div>
            <div className="text-[11px] text-white/70">{companyName}</div>
          </div>
        </div>
        <h1 className="mt-8 text-3xl font-black tracking-tight">Masuk</h1>
        <p className="mt-2 h-5 text-sm text-emerald-100/80">{typed}<span className="inline-block w-2 animate-pulse">|</span></p>

        <label className="mt-8 block text-[11px] font-bold tracking-wide text-white/70">Nama pengguna
          <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-white/20 bg-black/20 px-3 shadow-inner focus-within:border-white/50 focus-within:shadow-[0_0_0_4px_rgba(255,255,255,0.08)]">
            <User className="w-4 h-4 text-white/50" />
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30" placeholder="username" />
          </div>
        </label>
        {!forgot && (
          <label className="mt-4 block text-[11px] font-bold tracking-wide text-white/70">Kata sandi
            <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-white/20 bg-black/20 px-3 shadow-inner focus-within:border-white/50 focus-within:shadow-[0_0_0_4px_rgba(255,255,255,0.08)]">
              <Lock className="w-4 h-4 text-white/50" />
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30" placeholder="kata sandi" />
            </div>
          </label>
        )}
        {forgot && (
          <label className="mt-4 block text-[11px] font-bold tracking-wide text-white/70">Kunci pemulihan
            <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-white/20 bg-black/20 px-3 shadow-inner focus-within:border-white/50">
              <Lock className="w-4 h-4 text-white/50" />
              <input value={recoveryKey} onChange={(event) => setRecoveryKey(event.target.value)} className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30" placeholder="HY-......" />
            </div>
          </label>
        )}

        <div className="mt-4 flex items-center justify-between text-[11px]">
          {!forgot && (
            <label className="flex items-center gap-2 text-white/75">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
              Ingat sesi
            </label>
          )}
          <button type="button" className="text-emerald-100 underline-offset-2 hover:underline cursor-pointer" onClick={() => { setForgot((value) => !value); setError(null); setNotice(null); }}>
            {forgot ? 'Kembali ke masuk' : 'Lupa kata sandi'}
          </button>
        </div>
        {error && <p className="mt-3 text-xs font-semibold text-rose-200">{error}</p>}
        {notice && <p className="mt-3 text-xs font-semibold text-emerald-100">{notice}</p>}
        <button
          type="submit"
          onMouseDown={() => setPressed(true)}
          onMouseUp={() => setPressed(false)}
          onMouseLeave={() => setPressed(false)}
          className={`mt-6 w-full rounded-2xl bg-white text-slate-900 py-3 text-sm font-black shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)] cursor-pointer transition-transform duration-150 ${pressed ? 'scale-[0.98] translate-y-px' : 'hover:-translate-y-0.5'}`}
        >
          <span className="inline-flex items-center gap-2">{forgot ? 'Kirim ke Super Admin' : 'Masuk'} <ArrowRight className="w-4 h-4" /></span>
        </button>
      </form>
    </div>
  );
};
