import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';
import {
  isFirebaseConfigured,
  registerOwnerAdminEmail,
  signInAdminEmail,
  signInAdminGoogle,
} from '../lib/firebase';

interface AdminLoginScreenProps {
  localAdminEmail: string;
  localAdminPassword: string;
  onLocalAuthenticated: (email: string) => void;
  onFirebaseAuthenticated: (email: string) => void;
  onBackToKiosk: () => void;
}

export function AdminLoginScreen({
  localAdminEmail,
  localAdminPassword,
  onLocalAuthenticated,
  onFirebaseAuthenticated,
  onBackToKiosk,
}: AdminLoginScreenProps) {
  const firebaseReady = isFirebaseConfigured();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(firebaseReady ? '' : localAdminEmail);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (firebaseReady) {
        const user =
          mode === 'register'
            ? await registerOwnerAdminEmail(email, password)
            : await signInAdminEmail(email, password);
        onFirebaseAuthenticated(user.email || email);
      } else {
        const cleanEmail = email.trim().toLowerCase();
        if (
          cleanEmail === localAdminEmail.trim().toLowerCase() &&
          password === localAdminPassword
        ) {
          onLocalAuthenticated(cleanEmail);
        } else {
          setError('Email atau kata sandi admin tidak sesuai.');
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal masuk ke panel admin. Periksa kredensial Anda.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await signInAdminGoogle();
      onFirebaseAuthenticated(user.email || user.displayName || 'Admin');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-leopard-motif flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#1D140E]/15 bg-[#FFFDF8] shadow-2xl"
      >
        {/* Top dark header strip */}
        <div className="bg-[#1D140E] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="h-12 w-12 rounded-xl object-cover border-2 border-[#D97724]"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#ECA036]">
                Akses Terbatas
              </p>
              <h1 className="font-heritage text-xl font-bold leading-tight">Admin Tjap Macan</h1>
            </div>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#ECA036]">
            <Lock className="h-4 w-4" />
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#8A5624]/18 bg-[#FAF2E2]/80 px-3.5 py-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1D140E]">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              {firebaseReady
                ? 'Terhubung dengan Firebase Auth'
                : 'Mode Login Lokal (Firebase siap dihubungkan)'}
            </span>
          </div>

          {firebaseReady && (
            <div className="grid grid-cols-2 rounded-full bg-[#FAF2E2] p-1 border border-[#8A5624]/15">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-full py-1.5 text-xs font-extrabold transition ${
                  mode === 'login' ? 'bg-[#1D140E] text-white' : 'text-[#624D3C]'
                }`}
              >
                Masuk Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-full py-1.5 text-xs font-extrabold transition ${
                  mode === 'register' ? 'bg-[#D97724] text-white' : 'text-[#624D3C]'
                }`}
              >
                Daftar Owner Awal
              </button>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-[#1D140E] mb-1">
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@tjapmacan.com"
                autoComplete="username"
                className="w-full rounded-xl border border-[#8A5624]/22 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D140E] focus:border-[#D97724] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-bold text-[#1D140E] mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi admin"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-white py-2.5 pl-3.5 pr-10 text-sm font-medium text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#624D3C] hover:text-[#1D140E]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {!firebaseReady && (
            <div className="rounded-xl border border-dashed border-[#D97724]/40 bg-[#FAF2E2]/65 p-3 text-[11px] text-[#624D3C] leading-relaxed">
              Login awal lokal: <strong className="text-[#1D140E]">{localAdminEmail}</strong> /{' '}
              <strong className="text-[#1D140E]">{localAdminPassword}</strong> (dapat diubah di
              menu Pengaturan setelah masuk).
            </div>
          )}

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
            {mode === 'register' ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            <span>
              {loading
                ? 'Memverifikasi...'
                : mode === 'register'
                ? 'Daftarkan Akun Owner'
                : 'Masuk ke Panel Kasir'}
            </span>
          </button>

          {firebaseReady && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#8A5624]/15" />
                <span className="mx-3 shrink-0 text-[11px] font-semibold text-[#937A65]">atau</span>
                <div className="flex-grow border-t border-[#8A5624]/15" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full rounded-full border border-[#8A5624]/24 bg-white py-2.5 text-xs font-extrabold text-[#1D140E] transition hover:bg-[#FAF2E2] disabled:opacity-55"
              >
                Masuk dengan Akun Google
              </button>
            </>
          )}

          <div className="pt-2 border-t border-[#8A5624]/12 text-center">
            <button
              type="button"
              onClick={onBackToKiosk}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#624D3C] hover:text-[#1D140E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Layanan Pelanggan</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
