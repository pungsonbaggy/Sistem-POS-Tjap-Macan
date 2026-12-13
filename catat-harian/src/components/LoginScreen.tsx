import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-react';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';
import { loginAdminEmail, loginAdminGoogle } from '../lib/firebase';

export function LoginScreen() {
  const [email, setEmail] = useState('morgenbrise.co@gmail.com');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginAdminEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk. Periksa email dan kata sandi.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginAdminGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF2E2] flex items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-white shadow-xl">
        <div className="bg-[#1D140E] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="h-12 w-12 rounded-xl object-cover border-2 border-[#D97724]"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#ECA036]">
                Catatan Kasir Pribadi
              </p>
              <h1 className="font-heritage text-xl font-bold leading-tight">Tjap Macan</h1>
            </div>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#ECA036]">
            <Lock className="h-4 w-4" />
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Sinkronisasi Firebase Cloud Aktif</span>
          </div>

          <div>
            <label htmlFor="log-email" className="block text-xs font-bold text-[#1D140E] mb-1">
              Email Kasir / Admin
            </label>
            <input
              id="log-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2.5 text-sm font-medium focus:border-[#D97724] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="log-pass" className="block text-xs font-bold text-[#1D140E] mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="log-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 py-2.5 pl-3.5 pr-10 text-sm font-medium focus:border-[#D97724] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Tampilkan sandi"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#624D3C]"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-[#C81D1D]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C81D1D] py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#A61414] disabled:opacity-55"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? 'Memverifikasi...' : 'Masuk Catatan Kasir'}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full rounded-full border border-[#8A5624]/24 bg-white py-2.5 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2] disabled:opacity-55"
          >
            Masuk dengan Akun Google
          </button>

          <p className="text-center text-[11px] font-medium text-[#624D3C]">
            Cukup masuk 1 kali per perangkat — sesi tetap tersimpan otomatis sampai Anda klik Keluar.
          </p>
        </form>
      </div>
    </div>
  );
}
