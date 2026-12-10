import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Coffee,
  CreditCard,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Tablet,
} from 'lucide-react';
import type { NavTab, StoreSettings, Transaction } from '../types/pos';
import { MacanThreeScene } from '../components/MacanThreeScene';
import { InteractiveCard, AnimatedNumber } from '../components/InteractiveCard';
import { TigerEmblem } from '../components/TigerEmblem';
import { formatIDR } from '../lib/storage';

interface WelcomeHeroProps {
  settings: StoreSettings;
  menuCount: number;
  transactions: Transaction[];
  onNavigate: (tab: NavTab) => void;
}

export function WelcomeHero({ settings, menuCount, transactions, onNavigate }: WelcomeHeroProps) {
  const [today] = useState(() => new Date().toDateString());
  const todayRevenue = transactions
    .filter((t) => new Date(t.createdAt).toDateString() === today)
    .reduce((acc, t) => acc + t.total, 0);

  return (
    <div className="space-y-8 pb-6">
      {/* Hero Section with Leopard Motif top trim + Tjap Macan 3D original logo */}
      <section className="relative overflow-hidden rounded-3xl border border-[#785A3C]/16 bg-white/92 shadow-[0_20px_50px_-24px_rgba(28,21,18,0.16)] backdrop-blur-sm">
        <div className="h-3 w-full bg-leopard-motif border-b border-[#785A3C]/12" />
        <div className="p-6 sm:p-10 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#C81D1D]/8 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-[#E5A93B]/12 blur-3xl"
          />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-5">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#785A3C]/18 bg-[#FAF5EA] px-3.5 py-1.5 text-xs font-semibold text-[#1C1512] shadow-2xs"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
              </span>
              <span className="text-emerald-700 font-bold">Live</span>
              <span className="text-[#68594E]">Kasir POS {settings.storeName} • Gratis &amp; Siap iPad</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1C1512] leading-[1.12]"
            >
              Operasional kasir{' '}
              <span className="font-heritage text-[#C81D1D] underline decoration-[#B47427]/40 decoration-4 underline-offset-6">
                Tjap Macan
              </span>{' '}
              lebih cepat &amp; rapi.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16 }}
              className="mx-auto lg:mx-0 max-w-xl text-sm sm:text-base leading-relaxed text-[#68594E]"
            >
              Kelola pesanan kasir, tambah atau ubah menu sendiri kapan saja, cetak struk thermal,
              dan pantau omzet harian dari iPad maupun laptop tanpa biaya langganan.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigate('pos')}
                className="inline-flex items-center gap-2 rounded-full bg-[#C81D1D] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(200,29,29,0.55)] transition hover:bg-[#A61414]"
              >
                <span>Buka Mesin Kasir</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 rounded-full border border-[#785A3C]/22 bg-white px-5 py-3 text-sm font-bold text-[#1C1512] shadow-2xs transition hover:border-[#C81D1D]/40 hover:bg-[#FAF5EA]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#B47427]" />
                <span>Lihat Dashboard</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate('ig-display')}
                className="inline-flex items-center gap-2 rounded-full border border-[#785A3C]/16 bg-[#FAF5EA] px-5 py-3 text-sm font-semibold text-[#1C1512] transition hover:bg-[#F1E6D4]"
              >
                <PlusCircle className="h-4 w-4 text-[#C81D1D]" />
                <span>Katalog Bio IG</span>
              </motion.button>
            </motion.div>

            {/* Bottom floating proof / live status pill (inspired by reference 2) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-3 rounded-2xl border border-[#785A3C]/14 bg-[#FAF5EA]/90 px-4 py-2.5 text-xs text-[#68594E]"
            >
              <div className="flex items-center gap-1.5 font-semibold text-[#1C1512]">
                <TigerEmblem size={20} />
                <span>{menuCount} Menu Aktif</span>
              </div>
              <span className="text-[#785A3C]/35">•</span>
              <div>
                Omzet Hari Ini:{' '}
                <span className="font-mono-num font-bold text-[#1C1512]">
                  <AnimatedNumber value={todayRevenue} formatter={formatIDR} />
                </span>
              </div>
              <span className="text-[#785A3C]/35">•</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Data Tersimpan Lokal
              </span>
            </motion.div>
          </div>

          {/* Right Three.js Interactive 3D Tjap Macan Original Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl border border-[#785A3C]/16 bg-leopard-subtle p-3 shadow-inner">
              <div className="flex items-center justify-between px-3 pt-1 pb-0.5 text-[11px] font-semibold text-[#68594E]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#C81D1D]" />
                  <span>Logo 3D Tjap Macan</span>
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#A86A28] border border-[#A86A28]/25">
                  Gerakkan / klik putar
                </span>
              </div>
              <MacanThreeScene variant="hero" className="h-[270px] sm:h-[310px] w-full" />
            </div>
          </motion.div>
        </div>
        </div>
      </section>

      {/* Interactive "Card Over" Feature Highlights */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <InteractiveCard delay={0.05} onClick={() => onNavigate('pos')} className="p-5 cursor-pointer">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C81D1D]/10 text-[#C81D1D]">
              <Tablet className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#1C1512]">Ramah Layar Sentuh iPad</h3>
              <p className="text-xs leading-relaxed text-[#68594E]">
                Tombol besar, catat varian Hot/Ice, simpan Open Bill meja, dan cetak struk 58mm/80mm.
              </p>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.12} onClick={() => onNavigate('menu')} className="p-5 cursor-pointer">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#B47427]/12 text-[#B47427]">
              <Coffee className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#1C1512]">Menu Isi &amp; Edit Sendiri</h3>
              <p className="text-xs leading-relaxed text-[#68594E]">
                Tambah menu baru, upload foto dari galeri iPad, atur varian harga, atau tandai stok habis.
              </p>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.19} onClick={() => onNavigate('settings')} className="p-5 cursor-pointer">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600/10 text-emerald-700">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#1C1512]">Tunai, QRIS &amp; Laporan</h3>
              <p className="text-xs leading-relaxed text-[#68594E]">
                Pasang gambar QRIS statis toko agar tampil saat checkout, plus export laporan ke CSV/Excel.
              </p>
            </div>
          </div>
        </InteractiveCard>
      </div>
    </div>
  );
}
