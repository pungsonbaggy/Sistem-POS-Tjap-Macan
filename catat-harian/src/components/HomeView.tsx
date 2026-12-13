import { ArrowRight, BarChart3, ClipboardList, Landmark, ShieldCheck } from 'lucide-react';
import type { DailyOverview, MenuItem } from '../types';
import { formatIDR, getTodayDateKey } from '../lib/helpers';
import { ThreeMacanBadge } from './ThreeMacanBadge';

interface HomeViewProps {
  loading: boolean;
  overviewItems: DailyOverview[];
  menus: MenuItem[];
  isAdmin: boolean;
  onNavigate: (tab: 'overview' | 'transfer' | 'record') => void;
}

export function HomeView({
  loading,
  overviewItems,
  menus,
  isAdmin,
  onNavigate,
}: HomeViewProps) {
  const todayKey = getTodayDateKey();
  const todayItems = overviewItems.filter((i) => i.dateKey === todayKey);

  const todayTotal = todayItems.reduce((s, i) => s + i.total, 0);
  const todayTransfer = todayItems
    .filter((i) => i.paymentMethod === 'transfer' || i.paymentMethod === 'qris')
    .reduce((s, i) => s + i.total, 0);
  const todayCash = todayItems
    .filter((i) => i.paymentMethod === 'cash')
    .reduce((s, i) => s + i.total, 0);

  return (
    <div className="space-y-6 pb-10">
      {/* Interactive Hero with Three.js Tjap Macan Emblem */}
      <section className="leopard-accent relative overflow-hidden rounded-3xl border border-[#D97724]/30 p-6 sm:p-8 text-white shadow-xl">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="md:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ECA036]/40 bg-white/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#ECA036]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Real-Time Owner Monitor • Tjap Macan</span>
            </span>

            <h2 className="font-heritage text-3xl sm:text-4xl font-bold leading-tight text-[#FAF2E2]">
              Pantau Penjualan &amp; Rekening Tjap Macan Secara Real-Time.
            </h2>

            <p className="max-w-xl text-sm text-[#FAF2E2]/80 leading-relaxed">
              Beranda dan Overview analitikal dapat langsung dicek oleh owner kapan saja tanpa perlu
              login. Gunakan mode Kasir untuk mencatat pesanan manual dan export Excel lengkap
              dengan foto bukti pembayaran.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 rounded-full bg-[#D97724] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#B55B10]"
              >
                <BarChart3 className="h-4 w-4" />
                <span>Buka Overview Analitikal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('transfer')}
                className="inline-flex items-center gap-2 rounded-full border border-[#ECA036]/50 bg-white/10 px-5 py-2.5 text-xs font-extrabold text-[#FAF2E2] transition hover:bg-white/20"
              >
                <Landmark className="h-4 w-4 text-[#ECA036]" />
                <span>Info Transfer BCA</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('record')}
                className="inline-flex items-center gap-2 rounded-full bg-[#C81D1D] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#A61414]"
              >
                <ClipboardList className="h-4 w-4" />
                <span>{isAdmin ? 'Mulai Catat Pesanan' : 'Masuk Mode Kasir'}</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col items-center justify-center">
            <ThreeMacanBadge size={210} />
            <p className="mt-1 text-[11px] font-semibold text-[#ECA036]/85">
              Arahkan kursor pada emblem 3D Tjap Macan
            </p>
          </div>
        </div>
      </section>

      {/* Live Today's Snapshot with Skeleton & Card Hover */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#624D3C]">
            Ringkasan Hari Ini ({todayKey})
          </h3>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#8A5624]/14 bg-white p-4 space-y-2.5"
              >
                <div className="h-3 w-24 rounded-full skeleton-shimmer" />
                <div className="h-7 w-32 rounded-lg skeleton-shimmer" />
                <div className="h-2.5 w-20 rounded-full skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-[#624D3C]">Omzet Hari Ini</p>
              <p className="mt-1 font-num text-xl sm:text-2xl font-extrabold text-[#1D140E]">
                {formatIDR(todayTotal)}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#624D3C]">
                {todayItems.length} transaksi tercatat
              </p>
            </div>

            <div className="card-hover rounded-2xl border border-[#D97724]/25 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-[#B55B10]">Transfer Hari Ini</p>
              <p className="mt-1 font-num text-xl sm:text-2xl font-extrabold text-[#D97724]">
                {formatIDR(todayTransfer)}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#624D3C]">Rekening BCA</p>
            </div>

            <div className="card-hover rounded-2xl border border-emerald-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-emerald-700">Cash Hari Ini</p>
              <p className="mt-1 font-num text-xl sm:text-2xl font-extrabold text-emerald-700">
                {formatIDR(todayCash)}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#624D3C]">Pembayaran tunai</p>
            </div>

            <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-[#624D3C]">Menu Aktif</p>
              <p className="mt-1 font-num text-xl sm:text-2xl font-extrabold text-[#1D140E]">
                {menus.filter((m) => m.available).length}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#624D3C]">
                dari {menus.length} total menu
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="card-hover flex flex-col justify-between rounded-3xl border border-[#8A5624]/16 bg-white p-5 text-left"
        >
          <div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D97724]/15 text-[#B55B10]">
              <BarChart3 className="h-5 w-5" />
            </span>
            <h4 className="mt-3 text-base font-extrabold text-[#1D140E]">
              Overview &amp; Analitikal
            </h4>
            <p className="mt-1 text-xs text-[#624D3C] leading-relaxed">
              Grafik pemasukan 7 hari terakhir, rasio Transfer vs Cash, menu terlaris, dan laporan
              harian real-time tanpa login.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#D97724]">
            Lihat Analitikal <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transfer')}
          className="card-hover flex flex-col justify-between rounded-3xl border border-[#8A5624]/16 bg-white p-5 text-left"
        >
          <div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1D140E] text-[#ECA036]">
              <Landmark className="h-5 w-5" />
            </span>
            <h4 className="mt-3 text-base font-extrabold text-[#1D140E]">
              Rekening Transfer BCA
            </h4>
            <p className="mt-1 text-xs text-[#624D3C] leading-relaxed">
              Tampilkan nomor rekening BCA <strong>2940798054</strong> lengkap dengan logo 3D Tjap
              Macan dan tombol salin cepat untuk customer.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#1D140E]">
            Buka Halaman Transfer <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('record')}
          className="card-hover flex flex-col justify-between rounded-3xl border border-[#8A5624]/16 bg-white p-5 text-left"
        >
          <div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#C81D1D]/12 text-[#C81D1D]">
              <ClipboardList className="h-5 w-5" />
            </span>
            <h4 className="mt-3 text-base font-extrabold text-[#1D140E]">
              Catat Kasir &amp; Export Excel
            </h4>
            <p className="mt-1 text-xs text-[#624D3C] leading-relaxed">
              Catat pesanan manual, hitung kembalian otomatis, lampirkan foto bukti pembayaran,
              dan unduh laporan Excel (.xlsx).
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#C81D1D]">
            {isAdmin ? 'Buka Kasir' : 'Login Admin Kasir'} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </section>
    </div>
  );
}
