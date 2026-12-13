import { useMemo, useState } from 'react';
import { ArrowLeftRight, Banknote, Calendar, TrendingUp } from 'lucide-react';
import type { DailyOverview, PaymentMethod } from '../types';
import { formatDateTimeID, formatIDR, formatTimeOnlyID, getTodayDateKey } from '../lib/helpers';

interface OverviewAnalyticsViewProps {
  loading: boolean;
  items: DailyOverview[];
}

export function OverviewAnalyticsView({ loading, items }: OverviewAnalyticsViewProps) {
  const todayKey = getTodayDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [showAllDates, setShowAllDates] = useState(false);
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (!showAllDates && item.dateKey !== selectedDate) return false;
      if (methodFilter !== 'all') {
        if (methodFilter === 'transfer') {
          return item.paymentMethod === 'transfer' || item.paymentMethod === 'qris';
        }
        return item.paymentMethod === methodFilter;
      }
      return true;
    });
  }, [items, selectedDate, showAllDates, methodFilter]);

  const metrics = useMemo(() => {
    const totalOmzet = filtered.reduce((s, l) => s + l.total, 0);
    const totalReceived = filtered.reduce((s, l) => s + l.amountPaid, 0);
    const totalChange = filtered.reduce((s, l) => s + l.changeAmount, 0);
    const totalTransfer = filtered
      .filter((l) => l.paymentMethod === 'transfer' || l.paymentMethod === 'qris')
      .reduce((s, l) => s + l.total, 0);
    const totalCash = filtered
      .filter((l) => l.paymentMethod === 'cash')
      .reduce((s, l) => s + l.total, 0);
    const transferPct = totalOmzet > 0 ? Math.round((totalTransfer / totalOmzet) * 100) : 0;
    return {
      totalOmzet,
      totalReceived,
      totalChange,
      totalTransfer,
      totalCash,
      transferPct,
      count: filtered.length,
    };
  }, [filtered]);

  // Last 7 days trend from all real-time items
  const dailyTrend = useMemo(() => {
    const map = new Map<string, number>();
    const [y, m, day] = todayKey.split('-').map(Number);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1, day - i));
      const key = d.toISOString().slice(0, 10);
      map.set(key, 0);
    }
    for (const item of items) {
      if (map.has(item.dateKey)) {
        map.set(item.dateKey, (map.get(item.dateKey) ?? 0) + item.total);
      }
    }
    const entries = Array.from(map.entries()).map(([dateKey, value]) => ({
      dateKey,
      label: dateKey.slice(5),
      value,
    }));
    const maxVal = Math.max(1, ...entries.map((e) => e.value));
    return { entries, maxVal };
  }, [items, todayKey]);

  // Top menu breakdown
  const topMenus = useMemo(() => {
    const counts = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const entry of filtered) {
      for (const line of entry.items ?? []) {
        const key = line.name;
        const cur = counts.get(key) ?? { name: key, qty: 0, revenue: 0 };
        cur.qty += line.qty;
        cur.revenue += line.unitPrice * line.qty;
        counts.set(key, cur);
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [filtered]);

  if (loading) {
    return (
      <div className="space-y-5 pb-10">
        <div className="h-16 rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-24 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 h-56 rounded-3xl skeleton-shimmer" />
          <div className="lg:col-span-5 h-56 rounded-3xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Header & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A5624]/18 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="text-base font-extrabold text-[#1D140E]">
            Overview Analitikal &amp; Laporan Harian
          </h2>
          <p className="text-xs text-[#624D3C]">
            Pemantauan real-time khusus owner tanpa perlu login.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowAllDates(false);
              setSelectedDate(todayKey);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              !showAllDates && selectedDate === todayKey
                ? 'bg-[#1D140E] text-white'
                : 'bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            Hari Ini
          </button>

          <label className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/20 bg-[#FAF2E2]/60 px-3 py-1 text-xs font-bold text-[#1D140E]">
            <Calendar className="h-3.5 w-3.5 text-[#D97724]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setShowAllDates(false);
              }}
              className="bg-transparent text-xs font-bold focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowAllDates(true)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              showAllDates ? 'bg-[#1D140E] text-white' : 'bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            Semua Tanggal
          </button>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            aria-label="Filter metode pembayaran"
            className="rounded-full border border-[#8A5624]/20 bg-white px-3 py-1.5 text-xs font-extrabold text-[#1D140E]"
          >
            <option value="all">Semua Metode</option>
            <option value="transfer">Transfer Saja</option>
            <option value="cash">Tunai Saja</option>
          </select>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#624D3C]">Total Tagihan</p>
          <p className="mt-1 font-num text-lg sm:text-xl font-extrabold text-[#1D140E]">
            {formatIDR(metrics.totalOmzet)}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#624D3C]">{metrics.count} transaksi</p>
        </div>

        <div className="card-hover rounded-2xl border border-[#D97724]/25 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#B55B10]">Total Uang Transfer</p>
          <p className="mt-1 font-num text-lg sm:text-xl font-extrabold text-[#D97724]">
            {formatIDR(metrics.totalTransfer)}
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-emerald-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-700">Total Uang Cash</p>
          <p className="mt-1 font-num text-lg sm:text-xl font-extrabold text-emerald-700">
            {formatIDR(metrics.totalCash)}
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-red-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-[#C81D1D]">Total Kembalian</p>
          <p className="mt-1 font-num text-lg sm:text-xl font-extrabold text-[#C81D1D]">
            {formatIDR(metrics.totalChange)}
          </p>
        </div>

        <div className="card-hover col-span-2 lg:col-span-1 rounded-2xl border border-[#1D140E]/20 bg-[#1D140E] p-4 text-white">
          <p className="text-[11px] font-bold uppercase text-[#ECA036]">Total Uang Diterima</p>
          <p className="mt-1 font-num text-lg sm:text-xl font-extrabold text-white">
            {formatIDR(metrics.totalReceived)}
          </p>
        </div>
      </div>

      {/* Analytics Row: 7-Day Trend + Payment Split & Top Menu */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="card-hover lg:col-span-7 rounded-3xl border border-[#8A5624]/16 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#D97724]" />
              <h3 className="text-sm font-extrabold text-[#1D140E]">Tren Omzet 7 Hari Terakhir</h3>
            </div>
            <span className="text-[11px] font-bold text-[#624D3C]">Real-time</span>
          </div>

          <div className="flex h-44 items-end gap-2.5 pt-4">
            {dailyTrend.entries.map((bar) => {
              const pct = Math.max(6, Math.round((bar.value / dailyTrend.maxVal) * 100));
              const isToday = bar.dateKey === todayKey;
              return (
                <div key={bar.dateKey} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-num text-[10px] font-bold text-[#624D3C] truncate max-w-full">
                    {bar.value > 0 ? `${Math.round(bar.value / 1000)}k` : '0'}
                  </span>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-xl transition-all duration-500 ${
                      isToday ? 'bg-[#C81D1D]' : 'bg-[#D97724]/80 hover:bg-[#D97724]'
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

        <div className="card-hover lg:col-span-5 rounded-3xl border border-[#8A5624]/16 bg-white p-5 space-y-4">
          <h3 className="text-sm font-extrabold text-[#1D140E]">Proporsi Metode &amp; Menu Laris</h3>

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

          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
              Menu Terlaris Periode Ini
            </p>
            {topMenus.length === 0 ? (
              <p className="text-xs text-[#937A65]">Belum ada data item terjual.</p>
            ) : (
              <div className="space-y-1.5">
                {topMenus.map((m, idx) => (
                  <div
                    key={m.name}
                    className="flex items-center justify-between rounded-xl bg-[#FAF2E2]/70 px-3 py-2 text-xs"
                  >
                    <span className="font-extrabold text-[#1D140E] truncate">
                      {idx + 1}. {m.name}
                    </span>
                    <span className="font-num font-bold text-[#C81D1D] shrink-0">
                      {m.qty}x ({formatIDR(m.revenue)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real-time Read-only Daily Log List */}
      <div className="rounded-3xl border border-[#8A5624]/16 bg-white overflow-hidden shadow-2xs">
        <div className="border-b border-[#8A5624]/12 px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#1D140E]">Laporan Harian Real-Time</h3>
          <span className="text-[11px] font-semibold text-[#624D3C]">
            {filtered.length} catatan
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm font-bold text-[#624D3C]">
            Belum ada catatan transaksi untuk periode ini.
          </div>
        ) : (
          <div className="divide-y divide-[#8A5624]/10">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF2E2]/45 transition"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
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
                    <span className="text-[11px] font-semibold text-[#624D3C]">
                      {showAllDates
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
                  <p className="font-num text-sm font-extrabold text-[#1D140E]">
                    {formatIDR(item.total)}
                  </p>
                  {item.paymentMethod === 'cash' && (
                    <p className="font-num text-[11px] font-semibold text-emerald-700">
                      Diterima {formatIDR(item.amountPaid)} • Kembali {formatIDR(item.changeAmount)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
