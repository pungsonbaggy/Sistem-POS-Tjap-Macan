import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Banknote,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AuditLog, Category, DailyOverview, MenuItem, PaymentMethod } from '../types';
import { formatDateTimeID, formatIDR, formatTimeOnlyID, getTodayDateKey } from '../lib/helpers';

const PAGE_SIZE = 5;

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatMonthLabelID(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return ym;
  return `${MONTH_NAMES_ID[m - 1]} ${y}`;
}

function buildMonthOptions(todayKey: string, existingDateKeys: string[]): string[] {
  const set = new Set<string>();
  const [y, m] = todayKey.split('-').map(Number);
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    set.add(d.toISOString().slice(0, 7));
  }
  for (const dk of existingDateKeys) {
    if (dk && dk.length >= 7) set.add(dk.slice(0, 7));
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

interface OverviewAnalyticsViewProps {
  loading: boolean;
  items: DailyOverview[];
  menus: MenuItem[];
  categories: Category[];
  auditLogs: AuditLog[];
}

export function OverviewAnalyticsView({
  loading,
  items,
  menus,
  categories,
  auditLogs,
}: OverviewAnalyticsViewProps) {
  const todayKey = getTodayDateKey();
  const currentMonthKey = todayKey.slice(0, 7);
  const [filterMode, setFilterMode] = useState<'day' | 'month' | 'all'>('day');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [bestSellerPeriod, setBestSellerPeriod] = useState<'week' | 'month'>('week');
  const [page, setPage] = useState(1);

  const monthOptions = useMemo(
    () => buildMonthOptions(todayKey, items.map((i) => i.dateKey)),
    [todayKey, items]
  );

  const menuById = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const m of menus) map.set(m.id, m);
    return map;
  }, [menus]);

  const catNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    return items
      .filter((item) => {
        if (filterMode === 'day' && item.dateKey !== selectedDate) return false;
        if (filterMode === 'month' && !item.dateKey.startsWith(selectedMonth)) return false;
        if (methodFilter !== 'all') {
          if (methodFilter === 'transfer') {
            return item.paymentMethod === 'transfer' || item.paymentMethod === 'qris';
          }
          return item.paymentMethod === methodFilter;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [items, filterMode, selectedDate, selectedMonth, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const metrics = useMemo(() => {
    const totalOmzet = filtered.reduce((s, l) => s + l.total, 0);
    const totalChange = filtered.reduce((s, l) => s + l.changeAmount, 0);
    const transferItems = filtered.filter(
      (l) => l.paymentMethod === 'transfer' || l.paymentMethod === 'qris'
    );
    const cashItems = filtered.filter((l) => l.paymentMethod === 'cash');
    const totalTransfer = transferItems.reduce((s, l) => s + l.total, 0);
    const totalCash = cashItems.reduce((s, l) => s + l.total, 0);
    const transferPct = totalOmzet > 0 ? Math.round((totalTransfer / totalOmzet) * 100) : 0;

    // Estimated HPP & Gross Profit for filtered period
    let totalHpp = 0;
    for (const entry of filtered) {
      for (const line of entry.items ?? []) {
        const m = menuById.get(line.menuId);
        if (m?.hpp != null) {
          totalHpp += m.hpp * line.qty;
        }
      }
    }
    const grossProfit = totalOmzet - totalHpp;

    return {
      totalOmzet,
      totalChange,
      totalTransfer,
      totalCash,
      transferCount: transferItems.length,
      cashCount: cashItems.length,
      avgTransfer: transferItems.length > 0 ? Math.round(totalTransfer / transferItems.length) : 0,
      avgCash: cashItems.length > 0 ? Math.round(totalCash / cashItems.length) : 0,
      transferPct,
      totalHpp,
      grossProfit,
      count: filtered.length,
    };
  }, [filtered, menuById]);

  // All-time Average Sales: per Day, per Month, per Year
  const periodAverages = useMemo(() => {
    const dayTotals = new Map<string, number>();
    const monthTotals = new Map<string, number>();
    const yearTotals = new Map<string, number>();
    for (const item of items) {
      dayTotals.set(item.dateKey, (dayTotals.get(item.dateKey) ?? 0) + item.total);
      const ym = item.dateKey.slice(0, 7);
      monthTotals.set(ym, (monthTotals.get(ym) ?? 0) + item.total);
      const yr = item.dateKey.slice(0, 4);
      yearTotals.set(yr, (yearTotals.get(yr) ?? 0) + item.total);
    }
    const avgPerDay =
      dayTotals.size > 0
        ? Math.round(Array.from(dayTotals.values()).reduce((a, b) => a + b, 0) / dayTotals.size)
        : 0;
    const avgPerMonth =
      monthTotals.size > 0
        ? Math.round(
            Array.from(monthTotals.values()).reduce((a, b) => a + b, 0) / monthTotals.size
          )
        : 0;
    const avgPerYear =
      yearTotals.size > 0
        ? Math.round(Array.from(yearTotals.values()).reduce((a, b) => a + b, 0) / yearTotals.size)
        : 0;
    return {
      avgPerDay,
      avgPerMonth,
      avgPerYear,
      activeDays: dayTotals.size,
      activeMonths: monthTotals.size,
      activeYears: yearTotals.size,
    };
  }, [items]);

  // Breakdown per Item & per Category for filtered period
  const itemAndCategoryStats = useMemo(() => {
    const itemMap = new Map<string, { name: string; qty: number; total: number; trxCount: number }>();
    const catMap = new Map<string, { name: string; qty: number; total: number; trxCount: number }>();

    for (const entry of filtered) {
      const seenItems = new Set<string>();
      const seenCats = new Set<string>();
      for (const line of entry.items ?? []) {
        const curItem = itemMap.get(line.menuId) ?? {
          name: line.name,
          qty: 0,
          total: 0,
          trxCount: 0,
        };
        curItem.qty += line.qty;
        curItem.total += line.unitPrice * line.qty;
        if (!seenItems.has(line.menuId)) {
          curItem.trxCount += 1;
          seenItems.add(line.menuId);
        }
        itemMap.set(line.menuId, curItem);

        const m = menuById.get(line.menuId);
        const catId = m?.categoryId ?? 'lainnya';
        const catLabel = catNameById.get(catId) ?? 'Lainnya';
        const curCat = catMap.get(catId) ?? { name: catLabel, qty: 0, total: 0, trxCount: 0 };
        curCat.qty += line.qty;
        curCat.total += line.unitPrice * line.qty;
        if (!seenCats.has(catId)) {
          curCat.trxCount += 1;
          seenCats.add(catId);
        }
        catMap.set(catId, curCat);
      }
    }

    return {
      perItem: Array.from(itemMap.values()).sort((a, b) => b.total - a.total),
      perCategory: Array.from(catMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [filtered, menuById, catNameById]);

  // Dynamic trend chart synced to active filter
  const dailyTrend = useMemo(() => {
    const methodMatched = items.filter((item) => {
      if (methodFilter === 'all') return true;
      if (methodFilter === 'transfer') {
        return item.paymentMethod === 'transfer' || item.paymentMethod === 'qris';
      }
      return item.paymentMethod === methodFilter;
    });

    if (filterMode === 'month') {
      const buckets = [
        { key: 'b1', label: '1-5', minDay: 1, maxDay: 5, value: 0 },
        { key: 'b2', label: '6-10', minDay: 6, maxDay: 10, value: 0 },
        { key: 'b3', label: '11-15', minDay: 11, maxDay: 15, value: 0 },
        { key: 'b4', label: '16-20', minDay: 16, maxDay: 20, value: 0 },
        { key: 'b5', label: '21-25', minDay: 21, maxDay: 25, value: 0 },
        { key: 'b6', label: '26-31', minDay: 26, maxDay: 31, value: 0 },
      ];
      for (const item of methodMatched) {
        if (!item.dateKey.startsWith(selectedMonth)) continue;
        const dayNum = Number(item.dateKey.slice(8, 10));
        const bucket = buckets.find((b) => dayNum >= b.minDay && dayNum <= b.maxDay);
        if (bucket) bucket.value += item.total;
      }
      const entries = buckets.map((b) => ({
        dateKey: `${selectedMonth} (${b.label})`,
        label: `Tgl ${b.label}`,
        value: b.value,
        highlight: false,
      }));
      const maxVal = Math.max(1, ...entries.map((e) => e.value));
      return {
        title: `Tren Omzet ${formatMonthLabelID(selectedMonth)}`,
        entries,
        maxVal,
      };
    }

    const anchorKey = filterMode === 'day' ? selectedDate : todayKey;
    const map = new Map<string, number>();
    const [y, m, day] = anchorKey.split('-').map(Number);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1, day - i));
      const key = d.toISOString().slice(0, 10);
      map.set(key, 0);
    }
    for (const item of methodMatched) {
      if (map.has(item.dateKey)) {
        map.set(item.dateKey, (map.get(item.dateKey) ?? 0) + item.total);
      }
    }
    const entries = Array.from(map.entries()).map(([dateKey, value]) => ({
      dateKey,
      label: dateKey.slice(5),
      value,
      highlight: dateKey === anchorKey,
    }));
    const maxVal = Math.max(1, ...entries.map((e) => e.value));
    return {
      title:
        filterMode === 'day' && selectedDate !== todayKey
          ? `Tren Omzet 7 Hari (s/d ${selectedDate})`
          : 'Tren Omzet 7 Hari Terakhir',
      entries,
      maxVal,
    };
  }, [items, filterMode, selectedDate, selectedMonth, todayKey, methodFilter]);

  // Weekly (last 7 days) & Current Monthly Best Seller ranking
  const bestSellerByPeriod = useMemo(() => {
    const [y, m, day] = todayKey.split('-').map(Number);
    const weekStart = new Date(Date.UTC(y, m - 1, day - 6)).toISOString().slice(0, 10);

    const scoped = items.filter((item) => {
      if (bestSellerPeriod === 'week') {
        return item.dateKey >= weekStart && item.dateKey <= todayKey;
      }
      return item.dateKey.startsWith(currentMonthKey);
    });

    const sales = new Map<string, { qty: number; revenue: number }>();
    for (const entry of scoped) {
      for (const line of entry.items ?? []) {
        const prev = sales.get(line.menuId) ?? { qty: 0, revenue: 0 };
        prev.qty += line.qty;
        prev.revenue += line.unitPrice * line.qty;
        sales.set(line.menuId, prev);
      }
    }

    return menus
      .filter((menu) => menu.isBestSeller || (sales.get(menu.id)?.qty ?? 0) > 0)
      .map((menu) => ({
        menu,
        qty: sales.get(menu.id)?.qty ?? 0,
        revenue: sales.get(menu.id)?.revenue ?? 0,
      }))
      .sort((a, b) => {
        if (b.qty !== a.qty) return b.qty - a.qty;
        return Number(Boolean(b.menu.isBestSeller)) - Number(Boolean(a.menu.isBestSeller));
      })
      .slice(0, 5);
  }, [items, menus, bestSellerPeriod, todayKey, currentMonthKey]);

  const newReleaseMenus = useMemo(() => {
    return [...menus]
      .sort((a, b) => {
        if (Boolean(b.isNewMenu) !== Boolean(a.isNewMenu)) {
          return Number(Boolean(b.isNewMenu)) - Number(Boolean(a.isNewMenu));
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 5);
  }, [menus]);

  if (loading) {
    return (
      <div className="space-y-4 pb-10">
        <div className="h-14 rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-20 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 h-48 rounded-3xl skeleton-shimmer" />
          <div className="lg:col-span-5 h-48 rounded-3xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 pb-10">
      {/* Header & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#8A5624]/18 bg-white p-3.5 sm:p-4 shadow-sm">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-[#1D140E]">
            Overview Analitikal &amp; Laporan Harian
          </h2>
          <p className="text-[11px] sm:text-xs text-[#624D3C]">
            Pemantauan real-time khusus owner tanpa perlu login.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setFilterMode('day');
              setSelectedDate(todayKey);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-extrabold ${
              filterMode === 'day' && selectedDate === todayKey
                ? 'bg-[#1D140E] text-white'
                : 'bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            Hari Ini
          </button>

          <label
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs font-bold ${
              filterMode === 'day' && selectedDate !== todayKey
                ? 'border-[#1D140E] bg-[#1D140E] text-white'
                : 'border-[#8A5624]/20 bg-[#FAF2E2]/60 text-[#1D140E]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-[#D97724]" />
            <input
              type="date"
              aria-label="Pilih tanggal"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setFilterMode('day');
                setPage(1);
              }}
              className="bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none"
            />
          </label>

          <div
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs font-bold ${
              filterMode === 'month'
                ? 'border-[#D97724] bg-[#D97724] text-white'
                : 'border-[#8A5624]/20 bg-[#FAF2E2]/60 text-[#1D140E]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setFilterMode('month');
                setPage(1);
              }}
              className="font-extrabold"
            >
              Per Bulan:
            </button>
            <select
              aria-label="Pilih bulan overview"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setFilterMode('month');
                setPage(1);
              }}
              className={`bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none ${
                filterMode === 'month' ? 'text-white' : 'text-[#1D140E]'
              }`}
            >
              {monthOptions.map((ym) => (
                <option key={ym} value={ym} className="text-[#1D140E] bg-white">
                  {formatMonthLabelID(ym)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setPage(1);
            }}
            className={`rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-extrabold ${
              filterMode === 'all' ? 'bg-[#1D140E] text-white' : 'bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            Semua Tanggal
          </button>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as 'all' | PaymentMethod);
              setPage(1);
            }}
            aria-label="Filter metode pembayaran"
            className="rounded-full border border-[#8A5624]/20 bg-white px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#1D140E]"
          >
            <option value="all">Semua Metode</option>
            <option value="transfer">Transfer Saja</option>
            <option value="cash">Tunai Saja</option>
          </select>
        </div>
      </div>

      {/* 4 Clean Summary Cards: Cash, Transfer, Total Transaksi, & Separated Change */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <div className="card-hover rounded-2xl border border-emerald-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-emerald-700">Uang Cash</p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-emerald-700">
            {formatIDR(metrics.totalCash)}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-[#624D3C]">
            {metrics.cashCount} trx • Rata2 {formatIDR(metrics.avgCash)}
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-[#D97724]/25 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#B55B10]">Uang Transfer</p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-[#D97724]">
            {formatIDR(metrics.totalTransfer)}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-[#624D3C]">
            {metrics.transferCount} trx • Rata2 {formatIDR(metrics.avgTransfer)}
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-[#1D140E]/20 bg-[#1D140E] p-3 sm:p-4 text-white">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#ECA036]">
            Total Uang Transaksi
          </p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-white">
            {formatIDR(metrics.totalOmzet)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#FAF2E2]/75">
            {metrics.count} transaksi (Cash + Transfer)
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-dashed border-red-300 bg-red-50/50 p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#C81D1D]">
            Uang Keluar (Kembalian)
          </p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-[#C81D1D]">
            {formatIDR(metrics.totalChange)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#624D3C]">
            Terpisah dari total transaksi
          </p>
        </div>
      </div>

      {/* Averages (Per Day, Per Month, Per Year) & HPP / Gross Profit Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-5">
        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase text-[#624D3C]">Rata-rata / Hari</p>
          <p className="mt-1 font-num text-sm sm:text-lg font-extrabold text-[#1D140E]">
            {formatIDR(periodAverages.avgPerDay)}
          </p>
          <p className="text-[10px] text-[#624D3C]">{periodAverages.activeDays} hari aktif</p>
        </div>
        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase text-[#624D3C]">Rata-rata / Bulan</p>
          <p className="mt-1 font-num text-sm sm:text-lg font-extrabold text-[#1D140E]">
            {formatIDR(periodAverages.avgPerMonth)}
          </p>
          <p className="text-[10px] text-[#624D3C]">{periodAverages.activeMonths} bulan aktif</p>
        </div>
        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase text-[#624D3C]">Rata-rata / Tahun</p>
          <p className="mt-1 font-num text-sm sm:text-lg font-extrabold text-[#1D140E]">
            {formatIDR(periodAverages.avgPerYear)}
          </p>
          <p className="text-[10px] text-[#624D3C]">{periodAverages.activeYears} tahun aktif</p>
        </div>
        <div className="card-hover rounded-2xl border border-[#D97724]/25 bg-white p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase text-[#B55B10]">Estimasi HPP (Modal)</p>
          <p className="mt-1 font-num text-sm sm:text-lg font-extrabold text-[#B55B10]">
            {formatIDR(metrics.totalHpp)}
          </p>
          <p className="text-[10px] text-[#624D3C]">Atur HPP di tab Menu</p>
        </div>
        <div className="card-hover col-span-2 lg:col-span-1 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase text-emerald-800">Estimasi Laba Kotor</p>
          <p className="mt-1 font-num text-sm sm:text-lg font-extrabold text-emerald-700">
            {formatIDR(metrics.grossProfit)}
          </p>
          <p className="text-[10px] text-emerald-800/80">Omzet dikurangi HPP</p>
        </div>
      </div>

      {/* Analytics Row: Trend Chart + Breakdown per Category & Payment Method */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="card-hover lg:col-span-7 rounded-3xl border border-[#8A5624]/16 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#D97724]" />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
                {dailyTrend.title}
              </h3>
            </div>
            <span className="text-[11px] font-bold text-[#624D3C]">Real-time</span>
          </div>

          <div className="flex h-32 sm:h-44 items-end gap-2 pt-3">
            {dailyTrend.entries.map((bar) => {
              const pct =
                bar.value > 0
                  ? Math.max(10, Math.round((bar.value / dailyTrend.maxVal) * 100))
                  : 4;
              return (
                <div
                  key={bar.dateKey}
                  className="flex flex-1 flex-col items-center gap-1 h-full justify-end"
                >
                  <span className="font-num text-[10px] font-bold text-[#624D3C] truncate max-w-full">
                    {bar.value > 0 ? `${Math.round(bar.value / 1000)}k` : '0'}
                  </span>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-xl transition-all duration-500 ${
                      bar.value === 0
                        ? 'bg-[#8A5624]/15'
                        : bar.highlight
                        ? 'bg-[#C81D1D]'
                        : 'bg-[#D97724]/80 hover:bg-[#D97724]'
                    }`}
                    title={`${bar.dateKey}: ${formatIDR(bar.value)}`}
                  />
                  <span className="font-num text-[10px] font-bold text-[#1D140E]">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-hover lg:col-span-5 rounded-3xl border border-[#8A5624]/16 bg-white p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
            Penjualan per Kategori &amp; Metode
          </h3>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-[#B55B10]">Transfer ({metrics.transferPct}%)</span>
              <span className="text-emerald-700">Cash ({100 - metrics.transferPct}%)</span>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-emerald-100">
              <div
                style={{ width: `${metrics.transferPct}%` }}
                className="bg-[#D97724] transition-all duration-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#624D3C]">
              Total &amp; Rata-rata per Kategori
            </p>
            {itemAndCategoryStats.perCategory.length === 0 ? (
              <p className="text-xs text-[#937A65]">Belum ada penjualan pada periode ini.</p>
            ) : (
              itemAndCategoryStats.perCategory.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded-xl bg-[#FAF2E2]/65 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-[#1D140E]">{c.name}</p>
                    <p className="text-[10px] text-[#624D3C]">
                      {c.qty} cup • Rata2 {formatIDR(c.trxCount > 0 ? Math.round(c.total / c.trxCount) : 0)}/trx
                    </p>
                  </div>
                  <span className="font-num font-extrabold text-[#1D140E]">
                    {formatIDR(c.total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Best Seller (Weekly & Monthly) + New Release + Per-Item Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card-hover rounded-3xl border border-[#8A5624]/16 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#D97724]" />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
                Laporan Menu Best Seller Terkini
              </h3>
            </div>
            <div className="inline-flex rounded-full bg-[#FAF2E2] p-0.5 border border-[#8A5624]/16">
              <button
                type="button"
                onClick={() => setBestSellerPeriod('week')}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  bestSellerPeriod === 'week' ? 'bg-[#D97724] text-white' : 'text-[#624D3C]'
                }`}
              >
                Per Minggu
              </button>
              <button
                type="button"
                onClick={() => setBestSellerPeriod('month')}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  bestSellerPeriod === 'month' ? 'bg-[#1D140E] text-white' : 'text-[#624D3C]'
                }`}
              >
                Per Bulan
              </button>
            </div>
          </div>

          {bestSellerByPeriod.length === 0 ? (
            <p className="text-xs text-[#937A65]">
              Belum ada data Best Seller untuk periode ini.
            </p>
          ) : (
            <div className="space-y-2">
              {bestSellerByPeriod.map(({ menu, qty, revenue }, idx) => (
                <div
                  key={menu.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF2E2]/65 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-num font-extrabold text-[#B55B10]">{idx + 1}.</span>
                    <span className="font-extrabold text-[#1D140E] truncate">{menu.name}</span>
                    {menu.isBestSeller && (
                      <span className="shrink-0 rounded-full bg-[#D97724] px-2 py-0.5 text-[9px] font-extrabold text-white">
                        Best Seller
                      </span>
                    )}
                  </div>
                  <span className="font-num font-bold text-[#1D140E] shrink-0">
                    {qty}x ({formatIDR(revenue)})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-hover rounded-3xl border border-[#8A5624]/16 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#C81D1D]" />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
                Laporan Menu Baru / Release
              </h3>
            </div>
            <span className="rounded-full bg-[#C81D1D]/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#C81D1D]">
              Terbaru
            </span>
          </div>

          {newReleaseMenus.length === 0 ? (
            <p className="text-xs text-[#937A65]">Belum ada menu ditambahkan.</p>
          ) : (
            <div className="space-y-2">
              {newReleaseMenus.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF2E2]/65 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-[#1D140E] truncate">{m.name}</span>
                      {m.isNewMenu && (
                        <span className="shrink-0 rounded-full bg-[#C81D1D] px-2 py-0.5 text-[9px] font-extrabold text-white">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#624D3C]">
                      Ditambahkan: {formatDateTimeID(m.createdAt)}
                    </p>
                  </div>
                  <span className="font-num font-extrabold text-[#C81D1D] shrink-0">
                    {formatIDR(m.price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Per-Item Sales Total & Average */}
      {itemAndCategoryStats.perItem.length > 0 && (
        <div className="card-hover rounded-3xl border border-[#8A5624]/16 bg-white p-4 sm:p-5 space-y-3">
          <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
            Penjualan Total &amp; Rata-rata per Item (Periode Terpilih)
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {itemAndCategoryStats.perItem.map((it) => (
              <div
                key={it.name}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF2E2]/65 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-[#1D140E] truncate">{it.name}</p>
                  <p className="text-[10px] text-[#624D3C]">
                    {it.qty} cup • Rata2 {formatIDR(Math.round(it.total / Math.max(1, it.trxCount)))}/trx
                  </p>
                </div>
                <span className="font-num font-extrabold text-[#C81D1D] shrink-0">
                  {formatIDR(it.total)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-time Read-only Daily Log List (Max 5 per page, newest first) */}
      <div className="rounded-3xl border border-[#8A5624]/16 bg-white overflow-hidden shadow-sm">
        <div className="border-b border-[#8A5624]/12 px-4 py-3 flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
            Laporan Harian Real-Time
          </h3>
          <span className="text-[11px] font-semibold text-[#624D3C]">
            {filtered.length} catatan (maks 5/hal)
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs sm:text-sm font-bold text-[#624D3C]">
            Belum ada catatan transaksi untuk periode ini.
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#8A5624]/10">
              {pagedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 hover:bg-[#FAF2E2]/45 transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          item.paymentMethod === 'cash'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#D97724]/15 text-[#B55B10]'
                        }`}
                      >
                        {item.paymentMethod === 'cash' ? (
                          <Banknote className="h-3 w-3" />
                        ) : (
                          <ArrowLeftRight className="h-3 w-3" />
                        )}
                        {item.paymentMethod === 'cash' ? 'TUNAI' : 'TRANSFER'}
                      </span>
                      {item.cashierName && (
                        <span className="rounded-full bg-[#FAF2E2] px-2 py-0.5 text-[10px] font-bold text-[#624D3C]">
                          Kasir: {item.cashierName}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-[#624D3C]">
                        {filterMode !== 'day'
                          ? formatDateTimeID(item.createdAt)
                          : formatTimeOnlyID(item.createdAt)}
                      </span>
                      <span className="text-[11px] font-bold text-[#937A65]">
                        • {item.itemCount} item
                      </span>
                    </div>
                    {item.itemSummary && (
                      <p className="text-xs font-semibold text-[#1D140E] truncate">
                        {item.itemSummary}
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-num text-xs sm:text-sm font-extrabold text-[#1D140E]">
                      {formatIDR(item.total)}
                    </p>
                    {item.paymentMethod === 'cash' && (
                      <p className="font-num text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                        Diterima {formatIDR(item.amountPaid)} • Kembali {formatIDR(item.changeAmount)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {filtered.length > PAGE_SIZE && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8A5624]/12 bg-[#FAF2E2]/45 px-4 py-3">
                <span className="text-[11px] font-bold text-[#624D3C]">
                  Halaman {currentPage} dari {totalPages} ({filtered.length} transaksi)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/22 bg-white px-3 py-1.5 text-xs font-extrabold text-[#1D140E] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-full bg-[#1D140E] px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Immutable Anti-Fraud Audit Log (Visible to Owner in Real Time) */}
      <div className="rounded-3xl border border-red-200 bg-white overflow-hidden shadow-sm">
        <div className="border-b border-red-100 bg-red-50/60 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#C81D1D]" />
            <h3 className="text-xs sm:text-sm font-extrabold text-[#1D140E]">
              Log Audit Penghapusan Transaksi (Anti-Kecurangan)
            </h3>
          </div>
          <span className="text-[10px] font-extrabold text-[#C81D1D]">Permanen / Tidak Bisa Dihapus</span>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-xs font-semibold text-[#624D3C]">
            Belum ada riwayat penghapusan transaksi. Semua transaksi bersih.
          </div>
        ) : (
          <div className="divide-y divide-red-100">
            {auditLogs.slice(0, 5).map((a) => (
              <div
                key={a.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-[#C81D1D]">
                      DIHAPUS
                    </span>
                    <span className="font-extrabold text-[#1D140E]">{a.reason}</span>
                    {a.cashierName && (
                      <span className="text-[10px] font-semibold text-[#624D3C]">
                        • Kasir: {a.cashierName}
                      </span>
                    )}
                  </div>
                  {a.itemSummary && (
                    <p className="text-[11px] text-[#624D3C] truncate">{a.itemSummary}</p>
                  )}
                  <p className="text-[10px] text-[#937A65]">{formatDateTimeID(a.createdAt)}</p>
                </div>
                <span className="font-num text-xs font-extrabold text-[#C81D1D] shrink-0">
                  {formatIDR(a.total)} ({a.paymentMethod === 'cash' ? 'TUNAI' : 'TRANSFER'})
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
