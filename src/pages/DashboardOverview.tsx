import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  BellRing,
  ExternalLink,
  Flame,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  KioskOrder,
  MenuItem,
  NavTab,
  OpenBill,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { InteractiveCard, AnimatedNumber } from '../components/InteractiveCard';
import { MacanThreeScene } from '../components/MacanThreeScene';
import { formatDateTimeID, formatIDR, formatShortIDR } from '../lib/storage';

interface DashboardOverviewProps {
  transactions: Transaction[];
  menus: MenuItem[];
  openBills: OpenBill[];
  kioskOrders: KioskOrder[];
  settings: StoreSettings;
  onNavigate: (tab: NavTab) => void;
  onInspectReceipt: (tx: Transaction) => void;
}

type RangeFilter = 'today' | '7d' | 'all';

const METHOD_BADGE: Record<Transaction['paymentMethod'], { label: string; cls: string }> = {
  cash: { label: 'Tunai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  qris: { label: 'QRIS', cls: 'bg-[#D97724]/15 text-[#B55B10] border-[#D97724]/30' },
  transfer: { label: 'Transfer', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  card: { label: 'EDC', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

export function DashboardOverview({
  transactions,
  menus,
  openBills,
  kioskOrders,
  settings,
  onNavigate,
  onInspectReceipt,
}: DashboardOverviewProps) {
  const [nowTs] = useState(() => Date.now());
  const [range, setRange] = useState<RangeFilter>('7d');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const pendingKioskCount = useMemo(
    () =>
      kioskOrders.filter((o) => o.status === 'waiting_cash' || o.status === 'waiting_qris').length,
    [kioskOrders]
  );

  const filteredTx = useMemo(() => {
    const now = new Date(nowTs);
    return transactions.filter((t) => {
      const d = new Date(t.createdAt);
      if (range === 'today') return d.toDateString() === now.toDateString();
      if (range === '7d') return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) <= 7;
      return true;
    });
  }, [transactions, range, nowTs]);

  const stats = useMemo(() => {
    const revenue = filteredTx.reduce((s, t) => s + t.total, 0);
    const count = filteredTx.length;
    const avg = count > 0 ? Math.round(revenue / count) : 0;
    const itemsSold = filteredTx.reduce(
      (s, t) => s + t.items.reduce((acc, i) => acc + i.qty, 0),
      0
    );
    const targetMultiplier = range === 'today' ? 1 : range === '7d' ? 7 : 30;
    const targetPct = Math.min(
      100,
      Math.round((revenue / Math.max(1, settings.dailyTarget * targetMultiplier)) * 100)
    );
    return { revenue, count, avg, itemsSold, targetPct };
  }, [filteredTx, range, settings.dailyTarget]);

  const chartData = useMemo(() => {
    const days: Array<{ key: string; label: string; total: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowTs);
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const label =
        i === 0 ? 'Hari Ini' : new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(d);
      const dayTxs = transactions.filter((t) => new Date(t.createdAt).toDateString() === key);
      days.push({
        key,
        label,
        total: dayTxs.reduce((s, t) => s + t.total, 0),
        count: dayTxs.length,
      });
    }
    const maxVal = Math.max(...days.map((d) => d.total), 100000);
    const peakIdx = days.reduce((best, cur, idx, arr) => (cur.total > arr[best].total ? idx : best), 0);
    return { days, maxVal, peakIdx };
  }, [transactions, nowTs]);

  const topMenus = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const tx of filteredTx) {
      for (const item of tx.items) {
        const cur = map.get(item.name) ?? { name: item.name, qty: 0, revenue: 0 };
        cur.qty += item.qty;
        cur.revenue += item.qty * item.unitPrice;
        map.set(item.name, cur);
      }
    }
    const list = Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 4);
    const maxQty = Math.max(...list.map((i) => i.qty), 1);
    return { list, maxQty };
  }, [filteredTx]);

  const recentActivity = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [transactions]
  );

  const availableMenusCount = menus.filter((m) => m.available).length;
  const kioskUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?mode=kiosk`
      : '?mode=kiosk';

  return (
    <div className="space-y-6 pb-8">
      {/* TOP OVERALL THREE.JS + LEOPARD HERITAGE BANNER (Visible immediately above the fold!) */}
      <section className="overflow-hidden rounded-3xl border-2 border-[#D97724]/30 bg-leopard-motif p-3 sm:p-4 shadow-[0_18px_46px_-22px_rgba(29,20,14,0.28)]">
        <div className="grid grid-cols-1 items-center gap-5 rounded-2xl bg-[#FFFDF8]/93 p-5 sm:p-6 backdrop-blur-md lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97724]/15 px-3 py-1 text-[11px] font-extrabold text-[#B55B10]">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Admin Kasir • {settings.storeName}
              </span>
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-[#8A5624]/20 bg-white px-3 py-1 text-[11px] font-bold text-[#1D140E] hover:border-[#D97724] hover:text-[#D97724]"
              >
                {settings.instagram}
              </a>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D140E]">
                Dashboard Overview
              </h1>
              <p className="text-xs sm:text-sm text-[#624D3C] mt-0.5">
                Pantau omzet real-time, kelola pesanan kasir, dan terima notifikasi{' '}
                <strong>Self-Ordering Kiosk</strong> dalam satu layar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="inline-flex rounded-full border border-[#8A5624]/18 bg-[#FAF2E2] p-1">
                {(
                  [
                    { id: 'today', label: 'Hari Ini' },
                    { id: '7d', label: '7 Hari' },
                    { id: 'all', label: 'Semua' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRange(item.id)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      range === item.id ? 'text-white' : 'text-[#624D3C] hover:text-[#1D140E]'
                    }`}
                  >
                    {range === item.id && (
                      <motion.span
                        layoutId="dashRangePill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[#1D140E]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                ))}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigate('pos')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Transaksi Kasir</span>
              </motion.button>

              <a
                href={kioskUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D97724] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#B55B10]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Tab Kiosk</span>
              </a>

              {pendingKioskCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('kiosk-queue')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3.5 py-2 text-xs font-extrabold text-amber-900 animate-pulse"
                >
                  <BellRing className="h-3.5 w-3.5 text-[#C81D1D]" />
                  <span>{pendingKioskCount} Kiosk Menunggu</span>
                </button>
              )}
            </div>
          </div>

          {/* Elevated 3D Three.js Tjap Macan Original Logo Stage right in the Top Banner */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#D97724]/25 bg-leopard-subtle p-2">
              <MacanThreeScene variant="banner" className="h-[195px] sm:h-[215px] w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards with crisp geometric numbers & warm orange-amber progress bars */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InteractiveCard delay={0.04} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A624D]">
            <span>Total Omzet</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D97724]/15 text-[#D97724]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1D140E] leading-none">
            <AnimatedNumber value={stats.revenue} formatter={formatIDR} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#624D3C] mb-1.5">
            <span>Target tercapai</span>
            <span className="font-bold text-[#1D140E]">{stats.targetPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(8, stats.targetPct)}%` }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#ECA036]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.09} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A624D]">
            <span>Total Transaksi</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1D140E] leading-none">
            <AnimatedNumber value={stats.count} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#624D3C] mb-1.5">
            <span>Open Bill aktif</span>
            <span className="font-bold text-[#1D140E]">{openBills.length} meja</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(18, stats.count * 8))}%` }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#ECA036]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.14} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A624D]">
            <span>Rata-rata Order</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D97724]/15 text-[#B55B10]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1D140E] leading-none">
            <AnimatedNumber value={stats.avg} formatter={formatIDR} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#624D3C] mb-1.5">
            <span>Per struk belanja</span>
            <span className="font-bold text-[#B55B10]">Stabil</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(16, Math.round((stats.avg / 150000) * 100)))}%` }}
              transition={{ duration: 0.85, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#ECA036]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.19} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A624D]">
            <span>Item Terjual</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C81D1D]/10 text-[#C81D1D]">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1D140E] leading-none">
            <AnimatedNumber value={stats.itemsSold} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#624D3C] mb-1.5">
            <span>Menu tersedia</span>
            <span className="font-bold text-[#1D140E]">
              {availableMenusCount}/{menus.length}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${menus.length ? Math.round((availableMenusCount / menus.length) * 100) : 0}%`,
              }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#ECA036]"
            />
          </div>
        </InteractiveCard>
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Sales Bar Chart */}
        <InteractiveCard delay={0.22} className="lg:col-span-8 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#7A624D]">
                Sales Overview (7 Hari Terakhir)
              </h2>
              <p className="text-xs text-[#624D3C] mt-0.5">
                Arahkan kursor atau ketuk batang grafik untuk melihat detail omzet harian.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/22 bg-[#FAF2E2] px-3.5 py-1.5 text-xs font-extrabold text-[#1D140E] transition hover:bg-[#D97724] hover:text-white"
            >
              <span>Laporan Lengkap</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative h-60 flex items-end gap-2.5 sm:gap-4 pt-10 pb-2 px-1">
            {chartData.days.map((day, idx) => {
              const heightPct =
                day.total > 0 ? Math.max(12, Math.round((day.total / chartData.maxVal) * 100)) : 6;
              const isPeak = idx === chartData.peakIdx && day.total > 0;
              const isHovered = hoveredBarIdx === idx;

              return (
                <div
                  key={day.key}
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                  onClick={() => setHoveredBarIdx(hoveredBarIdx === idx ? null : idx)}
                  className="relative flex flex-1 flex-col items-center h-full justify-end cursor-pointer group"
                >
                  <motion.div
                    initial={false}
                    animate={{
                      opacity: isHovered ? 1 : 0,
                      y: isHovered ? -6 : 2,
                      scale: isHovered ? 1 : 0.92,
                    }}
                    className="pointer-events-none absolute -top-2 z-20 whitespace-nowrap rounded-xl bg-[#1D140E] px-2.5 py-1.5 text-center text-[11px] font-bold text-white shadow-lg"
                  >
                    <div className="font-num">{formatIDR(day.total)}</div>
                    <div className="text-[10px] text-[#ECA036]">{day.count} transaksi</div>
                  </motion.div>

                  <div className="w-full flex-1 flex items-end justify-center">
                    <motion.div
                      initial={{ height: '0%' }}
                      animate={{ height: `${heightPct}%` }}
                      whileHover={{ scaleY: 1.04 }}
                      transition={{
                        type: 'spring',
                        stiffness: 210,
                        damping: 22,
                        delay: idx * 0.045,
                      }}
                      style={{ transformOrigin: 'bottom' }}
                      className={`w-full max-w-[52px] rounded-t-xl transition-colors duration-200 ${
                        isHovered
                          ? 'bg-[#C81D1D] shadow-[0_8px_20px_-6px_rgba(200,29,29,0.5)]'
                          : isPeak
                          ? 'bg-gradient-to-t from-[#C86A19] to-[#ECA036]'
                          : day.total > 0
                          ? 'bg-[#EED2A5] group-hover:bg-[#D97724]'
                          : 'bg-[#F3E9D8]'
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-2.5 text-[11px] font-bold ${
                      isHovered || isPeak ? 'text-[#B55B10]' : 'text-[#624D3C]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </InteractiveCard>

        {/* Right Column: Recent Activity + System Health */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <InteractiveCard delay={0.26} className="p-5 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#7A624D]">
                Aktivitas Terbaru
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-extrabold text-[#D97724] hover:underline"
              >
                Semua
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-xs text-[#624D3C] py-6 text-center">
                Belum ada transaksi tercatat.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((tx, i) => {
                  const badge = METHOD_BADGE[tx.paymentMethod];
                  return (
                    <motion.button
                      key={tx.id}
                      type="button"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.05 }}
                      whileHover={{ x: 3 }}
                      onClick={() => onInspectReceipt(tx)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent bg-[#FAF2E2]/80 p-2.5 text-left transition hover:border-[#D97724]/30 hover:bg-[#FAF2E2]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-[#D97724]/25 font-num text-xs font-extrabold text-[#C81D1D]">
                          {tx.receiptNo.slice(-2)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1D140E] truncate">
                            {tx.tableOrCustomer || tx.receiptNo}
                          </p>
                          <p className="text-[11px] text-[#624D3C] truncate">
                            {formatDateTimeID(tx.createdAt)} • {tx.cashierName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-extrabold font-num text-[#1D140E]">
                          {formatShortIDR(tx.total)}
                        </p>
                        <span
                          className={`inline-block rounded-full border px-1.5 py-0.2 text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </InteractiveCard>

          <InteractiveCard
            delay={0.32}
            glowColor="rgba(25, 135, 84, 0.12)"
            className="p-4 border-emerald-600/20 bg-gradient-to-br from-white to-[#F7FBF8]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-extrabold text-[#1D140E]">Kesehatan Sistem Kasir</span>
              </div>
              <span className="font-num text-xs font-extrabold text-emerald-700">100%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.9, delay: 0.25 }}
                className="h-full rounded-full bg-emerald-600"
              />
            </div>
            <p className="mt-2 text-[11px] text-[#624D3C]">
              Database IndexedDB &amp; Sinkronisasi Kiosk 2-Tab aktif • {menus.length} menu siap.
            </p>
          </InteractiveCard>
        </div>
      </div>

      {/* Menu Terlaris Full Width Row */}
      <InteractiveCard delay={0.34} className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#C81D1D]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#7A624D]">
              Menu Terlaris
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="text-xs font-extrabold text-[#D97724] hover:underline"
          >
            Kelola Menu →
          </button>
        </div>

        {topMenus.list.length === 0 ? (
          <p className="text-xs text-[#624D3C] py-6 text-center">
            Belum ada penjualan menu pada rentang waktu ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {topMenus.list.map((item, idx) => {
              const pct = Math.round((item.qty / topMenus.maxQty) * 100);
              return (
                <div key={item.name} className="rounded-2xl bg-[#FAF2E2]/70 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-extrabold text-[#1D140E]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D97724] text-[11px] font-extrabold text-white">
                        {idx + 1}
                      </span>
                      <span>{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3 font-num">
                      <span className="text-[#624D3C] font-semibold">{item.qty} terjual</span>
                      <span className="font-extrabold text-[#1D140E]">{formatIDR(item.revenue)}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.75, delay: 0.1 + idx * 0.08 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#D97724] to-[#C81D1D]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </InteractiveCard>
    </div>
  );
}
