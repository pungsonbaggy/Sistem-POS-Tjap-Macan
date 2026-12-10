import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Coffee,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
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

  const kioskUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?mode=kiosk`
      : '?mode=kiosk';

  return (
    <div className="space-y-7 pb-8">
      {/* Top Full-Width Leopard + Three.js Overall Stage */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#D97724]/30 bg-leopard-motif p-4 sm:p-6 shadow-[0_22px_54px_-24px_rgba(29,20,14,0.3)]">
        <div className="relative overflow-hidden rounded-2xl border border-[#8A5624]/18 bg-[#FFFDF8]/93 p-6 sm:p-8 backdrop-blur-md">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-[#D97724]/16 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-[#C81D1D]/10 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Three.js Logo Stage positioned prominently at the top/left on mobile & right on desktop */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-5 lg:order-2"
            >
              <div className="relative rounded-3xl border border-[#D97724]/28 bg-leopard-subtle p-3 shadow-inner">
                <div className="flex items-center justify-between px-3 pt-1 text-[11px] font-extrabold text-[#624D3C]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#D97724]" />
                    <span>Logo 3D Kafe Tjap Macan</span>
                  </span>
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#B55B10] border border-[#D97724]/25">
                    Interaktif 360°
                  </span>
                </div>
                <MacanThreeScene variant="hero" className="h-[250px] sm:h-[295px] w-full" />
              </div>
            </motion.div>

            {/* Hero Copy */}
            <div className="lg:col-span-7 lg:order-1 text-center lg:text-left space-y-5">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#D97724]/30 bg-[#FAF2E2] px-3.5 py-1.5 text-xs font-bold text-[#1D140E]"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
                </span>
                <span className="text-emerald-700 font-extrabold">Live</span>
                <span className="text-[#624D3C]">
                  POS Kasir + Self-Ordering Kiosk • {settings.instagram}
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1D140E] leading-[1.12]"
              >
                Operasional kasir{' '}
                <span className="font-heritage text-[#D97724] underline decoration-[#C81D1D]/55 decoration-4 underline-offset-6">
                  Tjap Macan
                </span>{' '}
                cepat, berkarakter &amp; modern.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="mx-auto lg:mx-0 max-w-xl text-sm sm:text-base leading-relaxed text-[#624D3C]"
              >
                Satu sistem untuk <strong>Kasir Admin</strong>,{' '}
                <strong>Self-Ordering Kiosk (SOK)</strong> dengan QRIS dinamis &amp; notifikasi
                cash real-time, serta <strong>Katalog Bio IG</strong> resmi{' '}
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#C81D1D] underline hover:text-[#D97724]"
                >
                  {settings.instagram}
                </a>
                .
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 }}
                className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1"
              >
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('pos')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#C81D1D] px-6 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(200,29,29,0.55)] transition hover:bg-[#A61414]"
                >
                  <span>Buka Mesin Kasir</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>

                <a
                  href={kioskUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D97724] px-5 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(217,119,36,0.6)] transition hover:bg-[#B55B10]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Buka Tab Kiosk (Customer)</span>
                </a>

                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#8A5624]/25 bg-white px-5 py-3 text-sm font-bold text-[#1D140E] transition hover:border-[#D97724] hover:bg-[#FAF2E2]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#D97724]" />
                  <span>Overview</span>
                </button>
              </motion.div>

              {/* Live Stats Pill */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28 }}
                className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-3 rounded-2xl border border-[#8A5624]/18 bg-[#FAF2E2] px-4 py-2.5 text-xs text-[#624D3C]"
              >
                <div className="flex items-center gap-1.5 font-extrabold text-[#1D140E]">
                  <TigerEmblem size={22} />
                  <span>{menuCount} Menu Aktif</span>
                </div>
                <span className="text-[#8A5624]/35">•</span>
                <div>
                  Omzet Hari Ini:{' '}
                  <span className="font-num font-extrabold text-[#1D140E]">
                    <AnimatedNumber value={todayRevenue} formatter={formatIDR} />
                  </span>
                </div>
                <span className="text-[#8A5624]/35">•</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Real-Time 2-Tab Sync
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <InteractiveCard delay={0.05} onClick={() => onNavigate('kiosk-queue')} className="p-5 cursor-pointer bg-leopard-subtle">
          <div className="rounded-2xl bg-white/92 p-4 flex items-start gap-3.5 h-full">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D97724]/15 text-[#D97724]">
              <Tablet className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#1D140E]">Self-Ordering Kiosk (SOK)</h3>
              <p className="text-xs leading-relaxed text-[#624D3C]">
                Customer pilih menu sendiri ala McD, bayar QRIS dinamis otomatis atau kirim notif tunai ke kasir.
              </p>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.12} onClick={() => onNavigate('menu')} className="p-5 cursor-pointer bg-leopard-subtle">
          <div className="rounded-2xl bg-white/92 p-4 flex items-start gap-3.5 h-full">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C81D1D]/12 text-[#C81D1D]">
              <Coffee className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#1D140E]">Best Seller &amp; Menu Baru</h3>
              <p className="text-xs leading-relaxed text-[#624D3C]">
                Isi &amp; ubah menu sendiri, tandai Best Seller / Menu Baru, serta unggah foto langsung dari iPad.
              </p>
            </div>
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.19} onClick={() => onNavigate('ig-display')} className="p-5 cursor-pointer bg-leopard-subtle">
          <div className="rounded-2xl bg-white/92 p-4 flex items-start gap-3.5 h-full">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600/12 text-emerald-700">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#1D140E]">Katalog Bio {settings.instagram}</h3>
              <p className="text-xs leading-relaxed text-[#624D3C]">
                Link etalase khusus pengunjung Instagram yang terpisah aman dari mesin kasir &amp; laporan omzet.
              </p>
            </div>
          </div>
        </InteractiveCard>
      </div>
    </div>
  );
}
