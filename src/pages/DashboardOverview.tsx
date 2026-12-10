import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Flame,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { MenuItem, NavTab, OpenBill, StoreSettings, Transaction } from '../types/pos';
import { InteractiveCard, AnimatedNumber } from '../components/InteractiveCard';
import { MacanThreeScene } from '../components/MacanThreeScene';
import { TigerEmblem } from '../components/TigerEmblem';
import { formatDateTimeID, formatIDR, formatShortIDR } from '../lib/storage';

interface DashboardOverviewProps {
  transactions: Transaction[];
  menus: MenuItem[];
  openBills: OpenBill[];
  settings: StoreSettings;
  onNavigate: (tab: NavTab) => void;
  onInspectReceipt: (tx: Transaction) => void;
}

type RangeFilter = 'today' | '7d' | 'all';

const METHOD_BADGE: Record<Transaction['paymentMethod'], { label: string; cls: string }> = {
  cash: { label: 'Tunai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  qris: { label: 'QRIS', cls: 'bg-[#C81D1D]/10 text-[#C81D1D] border-[#C81D1D]/25' },
  transfer: { label: 'Transfer', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  card: { label: 'EDC', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

export function DashboardOverview({
  transactions,
  menus,
  openBills,
  settings,
  onNavigate,
  onInspectReceipt,
}: DashboardOverviewProps) {
  const [nowTs] = useState(() => Date.now());
  const [range, setRange] = useState<RangeFilter>('7d');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const filteredTx = useMemo(() => {
    const now = new Date(nowTs);
    return transactions.filter((t) => {
      const d = new Date(t.createdAt);
      if (range === 'today') {
        return d.toDateString() === now.toDateString();
      }
      if (range === '7d') {
        const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        return diffDays <= 7;
      }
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

  // 7-day bar chart data (inspired by reference 1 "Sales Overview")
  const chartData = useMemo(() => {
    const days: Array<{ key: string; label: string; total: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowTs);
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const label =
        i === 0
          ? 'Hari Ini'
          : new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(d);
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

  // Top selling menu items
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

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row matching reference 1 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1512]">
            Overview
          </h1>
          <p className="text-sm text-[#68594E]">
            Ringkasan penjualan &amp; aktivitas kasir <span className="font-semibold text-[#1C1512]">{settings.storeName}</span> secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#785A3C]/16 bg-white p-1 shadow-2xs">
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
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  range === item.id ? 'text-white' : 'text-[#68594E] hover:text-[#1C1512]'
                }`}
              >
                {range === item.id && (
                  <motion.span
                    layoutId="dashRangePill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#1C1512]"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A61414]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Transaksi Baru</span>
          </motion.button>
        </div>
      </div>

      {/* 4 KPI Cards with animated golden-amber progress bars (matching reference 3) & 3D Card Over */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InteractiveCard delay={0.04} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            <span>Total Omzet</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C81D1D]/10 text-[#C81D1D]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1A1412] leading-none">
            <AnimatedNumber value={stats.revenue} formatter={formatIDR} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#68594E] mb-1.5">
            <span>Target tercapai</span>
            <span className="font-bold text-[#1A1412]">{stats.targetPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(8, stats.targetPct)}%` }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#E5A93B]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.09} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            <span>Total Transaksi</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1A1412] leading-none">
            <AnimatedNumber value={stats.count} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#68594E] mb-1.5">
            <span>Open Bill aktif</span>
            <span className="font-bold text-[#1A1412]">{openBills.length} meja</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(18, stats.count * 8))}%` }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#E5A93B]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.14} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            <span>Rata-rata Order</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B47427]/12 text-[#B47427]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1A1412] leading-none">
            <AnimatedNumber value={stats.avg} formatter={formatIDR} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#68594E] mb-1.5">
            <span>Per struk belanja</span>
            <span className="font-bold text-[#B47427]">Stabil</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(16, Math.round((stats.avg / 150000) * 100)))}%` }}
              transition={{ duration: 0.85, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#E5A93B]"
            />
          </div>
        </InteractiveCard>

        <InteractiveCard delay={0.19} className="p-5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            <span>Item Terjual</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A1412]/8 text-[#1A1412]">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-[28px] font-extrabold font-num text-[#1A1412] leading-none">
            <AnimatedNumber value={stats.itemsSold} />
          </div>
          <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#68594E] mb-1.5">
            <span>Menu tersedia</span>
            <span className="font-bold text-[#1A1412]">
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
              className="h-full rounded-full bg-[#E5A93B]"
            />
          </div>
        </InteractiveCard>
      </div>

      {/* Main Analytics Row: Sales Overview Chart + Recent Activity & System Health */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Sales Overview Interactive Bar Chart */}
        <InteractiveCard delay={0.22} className="lg:col-span-8 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A6A5C]">
                Sales Overview (7 Hari Terakhir)
              </h2>
              <p className="text-xs text-[#68594E] mt-0.5">
                Arahkan kursor atau ketuk batang grafik untuk melihat detail omzet harian.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 rounded-full border border-[#785A3C]/20 bg-[#FAF5EA] px-3 py-1.5 text-xs font-bold text-[#1C1512] transition hover:bg-[#F0E5D1]"
            >
              <span>Laporan Lengkap</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative h-60 flex items-end gap-2.5 sm:gap-4 pt-10 pb-2 px-1">
            {chartData.days.map((day, idx) => {
              const heightPct = day.total > 0 ? Math.max(12, Math.round((day.total / chartData.maxVal) * 100)) : 6;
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
                  {/* Floating Tooltip */}
                  <motion.div
                    initial={false}
                    animate={{
                      opacity: isHovered ? 1 : 0,
                      y: isHovered ? -6 : 2,
                      scale: isHovered ? 1 : 0.92,
                    }}
                    className="pointer-events-none absolute -top-2 z-20 whitespace-nowrap rounded-xl bg-[#1C1512] px-2.5 py-1.5 text-center text-[11px] font-semibold text-white shadow-lg"
                  >
                    <div className="font-mono-num">{formatIDR(day.total)}</div>
                    <div className="text-[10px] text-[#F5D6A3]">{day.count} transaksi</div>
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
                          ? 'bg-gradient-to-t from-[#C81D1D] to-[#E0533C]'
                          : day.total > 0
                          ? 'bg-[#E9D7BC] group-hover:bg-[#D5A76B]'
                          : 'bg-[#F3ECE0]'
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-2.5 text-[11px] font-semibold ${
                      isHovered || isPeak ? 'text-[#C81D1D]' : 'text-[#68594E]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </InteractiveCard>

        {/* Right Column: Recent Activity + Floating System Health Card (like reference 1) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <InteractiveCard delay={0.26} className="p-5 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5C]">
                Aktivitas Terbaru
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-bold text-[#C81D1D] hover:underline"
              >
                Semua
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-xs text-[#68594E] py-6 text-center">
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
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent bg-[#FAF5EA]/70 p-2.5 text-left transition hover:border-[#785A3C]/18 hover:bg-[#FAF5EA]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-[#785A3C]/15 text-xs font-bold text-[#C81D1D]">
                          {tx.receiptNo.slice(-2)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1C1512] truncate">
                            {tx.tableOrCustomer || tx.receiptNo}
                          </p>
                          <p className="text-[11px] text-[#68594E] truncate">
                            {formatDateTimeID(tx.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold font-mono-num text-[#1C1512]">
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

          {/* Floating System Health card inspired directly by reference 1 */}
          <InteractiveCard
            delay={0.32}
            glowColor="rgba(25, 135, 84, 0.12)"
            className="p-4 border-emerald-600/20 bg-gradient-to-br from-white to-[#F7FBF8]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-bold text-[#1C1512]">Kesehatan Sistem Kasir</span>
              </div>
              <span className="font-mono-num text-xs font-extrabold text-emerald-700">100%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.9, delay: 0.25 }}
                className="h-full rounded-full bg-emerald-600"
              />
            </div>
            <p className="mt-2 text-[11px] text-[#68594E]">
              Database lokal IndexedDB aktif • {menus.length} menu siap dipakai offline di iPad.
            </p>
          </InteractiveCard>
        </div>
      </div>

      {/* Bottom Row: Menu Terlaris + Compact 3D Three.js Macan Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <InteractiveCard delay={0.34} className="lg:col-span-7 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#C81D1D]" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#7A6A5C]">
                Menu Terlaris
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="text-xs font-bold text-[#C81D1D] hover:underline"
            >
              Kelola Menu →
            </button>
          </div>

          {topMenus.list.length === 0 ? (
            <p className="text-xs text-[#68594E] py-8 text-center">
              Belum ada penjualan menu pada rentang waktu ini.
            </p>
          ) : (
            <div className="space-y-3.5">
              {topMenus.list.map((item, idx) => {
                const pct = Math.round((item.qty / topMenus.maxQty) * 100);
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-bold text-[#1C1512]">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FAF5EA] border border-[#785A3C]/20 text-[10px] text-[#C81D1D]">
                          {idx + 1}
                        </span>
                        <span>{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono-num">
                        <span className="text-[#68594E]">{item.qty} terjual</span>
                        <span className="font-bold text-[#1C1512]">{formatIDR(item.revenue)}</span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2E9DA]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.75, delay: 0.1 + idx * 0.08 }}
                        className="h-full rounded-full bg-gradient-to-r from-[#1C1512] via-[#8F4A20] to-[#C81D1D]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </InteractiveCard>

        <InteractiveCard delay={0.38} className="lg:col-span-5 overflow-hidden bg-leopard-subtle">
          <div className="h-2.5 w-full bg-leopard-motif border-b border-[#785A3C]/12" />
          <div className="p-4">
            <div className="flex items-center justify-between px-1 mb-1">
              <div className="flex items-center gap-2">
                <TigerEmblem size={24} />
                <span className="text-xs font-extrabold text-[#1A1412]">Logo 3D Tjap Macan</span>
              </div>
              <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-[#68594E] border border-[#785A3C]/15">
                Interaktif • Klik Putar
              </span>
            </div>
            <MacanThreeScene variant="compact" className="h-[205px] w-full" />
          </div>
        </InteractiveCard>
      </div>
    </div>
  );
}
