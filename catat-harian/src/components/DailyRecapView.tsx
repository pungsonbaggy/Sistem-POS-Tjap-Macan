import { useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  ArrowLeftRight,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import type { DailyLog, MenuItem, PaymentMethod } from '../types';
import { formatDateTimeID, formatIDR, formatTimeOnlyID, getTodayDateKey } from '../lib/helpers';
import { exportDailyLogsToExcel } from '../lib/excelExport';

const PAGE_SIZE = 5;
const OWNER_VOID_PIN = '2026';
const VOID_REASONS = [
  'Uji Coba / Maintenance Sistem',
  'Salah Input Kasir',
  'Customer Batal Pesan',
];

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

interface DailyRecapViewProps {
  logs: DailyLog[];
  menus: MenuItem[];
  onPrintReceipt: (log: DailyLog) => void;
  onDeleteLog: (log: DailyLog, reason: string) => Promise<void>;
}

export function DailyRecapView({
  logs,
  menus,
  onPrintReceipt,
  onDeleteLog,
}: DailyRecapViewProps) {
  const todayKey = getTodayDateKey();
  const currentMonthKey = todayKey.slice(0, 7);
  const [filterMode, setFilterMode] = useState<'day' | 'month' | 'all'>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [zoomProof, setZoomProof] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyLog | null>(null);
  const [deletePin, setDeletePin] = useState('');
  const [deleteReason, setDeleteReason] = useState(VOID_REASONS[0]);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const monthOptions = useMemo(
    () => buildMonthOptions(todayKey, logs.map((l) => l.dateKey)),
    [todayKey, logs]
  );

  const filtered = useMemo(() => {
    return logs
      .filter((l) => {
        if (filterMode === 'day' && l.dateKey !== selectedDate) return false;
        if (filterMode === 'month' && !l.dateKey.startsWith(selectedMonth)) return false;
        if (methodFilter !== 'all') {
          if (methodFilter === 'transfer') {
            return l.paymentMethod === 'transfer' || l.paymentMethod === 'qris';
          }
          return l.paymentMethod === methodFilter;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [logs, filterMode, selectedDate, selectedMonth, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedLogs = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, l) => s + l.total, 0);
    const received = filtered.reduce((s, l) => s + l.amountPaid, 0);
    const change = filtered.reduce((s, l) => s + l.changeAmount, 0);
    const transfer = filtered
      .filter((l) => l.paymentMethod === 'transfer' || l.paymentMethod === 'qris')
      .reduce((s, l) => s + l.total, 0);
    const cash = filtered
      .filter((l) => l.paymentMethod === 'cash')
      .reduce((s, l) => s + l.total, 0);
    return { total, received, change, transfer, cash, count: filtered.length };
  }, [filtered]);

  const handleExportExcel = async () => {
    if (filtered.length === 0) return;
    setExporting(true);
    setExportError(null);
    try {
      const label =
        filterMode === 'all'
          ? 'Semua-Tanggal'
          : filterMode === 'month'
          ? `Bulan-${selectedMonth}`
          : selectedDate;
      await exportDailyLogsToExcel(filtered, label, menus);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal membuat file Excel.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Top Filter & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A5624]/18 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFilterMode('day');
              setSelectedDate(todayKey);
              setPage(1);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              filterMode === 'day' && selectedDate === todayKey
                ? 'bg-[#1D140E] text-white'
                : 'bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            Hari Ini
          </button>

          <label
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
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
              className="bg-transparent text-xs font-bold focus:outline-none"
            />
          </label>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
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
              aria-label="Pilih bulan rekap"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setFilterMode('month');
                setPage(1);
              }}
              className={`bg-transparent text-xs font-bold focus:outline-none ${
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
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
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
            className="rounded-full border border-[#8A5624]/20 bg-white px-3 py-1.5 text-xs font-extrabold text-[#1D140E]"
          >
            <option value="all">Semua Metode</option>
            <option value="transfer">Transfer Saja</option>
            <option value="cash">Tunai Saja</option>
          </select>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0 || exporting}
          onClick={handleExportExcel}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-45"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Menyiapkan Excel...' : 'Export Excel (.xlsx + Foto)'}</span>
        </button>
      </div>

      {exportError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-[#C81D1D]"
        >
          {exportError}
        </div>
      )}

      {/* 4 Clean Summary Cards: Cash, Transfer, Total Transaksi, & Separated Change */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <div className="card-hover rounded-2xl border border-emerald-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-emerald-700">Uang Cash</p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-emerald-700">
            {formatIDR(summary.cash)}
          </p>
        </div>
        <div className="card-hover rounded-2xl border border-[#D97724]/25 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#B55B10]">Uang Transfer</p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-[#D97724]">
            {formatIDR(summary.transfer)}
          </p>
        </div>
        <div className="card-hover rounded-2xl border border-[#1D140E]/20 bg-[#1D140E] p-3 sm:p-4 text-white">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#ECA036]">
            Total Uang Transaksi
          </p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-white">
            {formatIDR(summary.total)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#FAF2E2]/75">
            {summary.count} transaksi (Cash + Transfer)
          </p>
        </div>
        <div className="card-hover rounded-2xl border border-dashed border-red-300 bg-red-50/50 p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#C81D1D]">
            Uang Keluar (Kembalian)
          </p>
          <p className="mt-1 font-num text-base sm:text-xl font-extrabold text-[#C81D1D]">
            {formatIDR(summary.change)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#624D3C]">
            Terpisah dari total transaksi
          </p>
        </div>
      </div>

      {/* Recorded Transactions List (Max 5 per page, newest first) */}
      <div className="rounded-3xl border border-[#8A5624]/16 bg-white overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs sm:text-sm font-bold text-[#624D3C]">
            Belum ada catatan transaksi untuk periode ini.
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#8A5624]/10">
              {pagedLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-[#FAF2E2]/45 transition"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {/* Proof Thumbnail */}
                  {log.proofImageUrl ? (
                    <button
                      type="button"
                      onClick={() => setZoomProof(log.proofImageUrl ?? null)}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]"
                      title="Perbesar bukti pembayaran"
                    >
                      <img
                        src={log.proofImageUrl}
                        alt="Bukti pembayaran"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#8A5624]/20 bg-[#FAF2E2]/50 text-[#937A65]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          log.paymentMethod === 'cash'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#D97724]/15 text-[#B55B10]'
                        }`}
                      >
                        {log.paymentMethod === 'cash' ? (
                          <Banknote className="h-3 w-3" />
                        ) : (
                          <ArrowLeftRight className="h-3 w-3" />
                        )}
                        {log.paymentMethod === 'cash' ? 'TUNAI' : 'TRANSFER'}
                      </span>
                      <span className="text-xs font-extrabold text-[#1D140E]">
                        {log.customerName || 'Pelanggan'}
                      </span>
                      {log.cashierName && (
                        <span className="rounded-full bg-[#FAF2E2] px-2 py-0.5 text-[10px] font-bold text-[#624D3C]">
                          Kasir: {log.cashierName}
                        </span>
                      )}
                      <span className="text-[11px] text-[#937A65]">
                        {filterMode !== 'day'
                          ? formatDateTimeID(log.createdAt)
                          : formatTimeOnlyID(log.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#624D3C]">
                      {log.items
                        .map((i) => `${i.qty}x ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
                        .join(', ')}
                    </p>

                    {log.paymentMethod === 'cash' && (
                      <p className="mt-0.5 font-num text-[11px] font-semibold text-emerald-700">
                        Diterima: {formatIDR(log.amountPaid)} • Kembalian:{' '}
                        {formatIDR(log.changeAmount)}
                      </p>
                    )}

                    {log.note && (
                      <p className="mt-0.5 text-[11px] italic text-[#937A65]">
                        Catatan: {log.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span className="font-num text-base font-extrabold text-[#1D140E]">
                    {formatIDR(log.total)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onPrintReceipt(log)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/22 bg-[#FAF2E2]/80 px-3 py-1.5 text-[11px] font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#D97724]" />
                    <span>Struk</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeleteTarget(log);
                      setDeletePin('');
                      setDeleteReason(VOID_REASONS[0]);
                      setDeleteError(null);
                    }}
                    aria-label="Hapus catatan"
                    className="rounded-full p-2 text-[#937A65] hover:bg-red-50 hover:text-[#C81D1D]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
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

      {/* Anti-Fraud Owner PIN + Reason Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1D140E]">
                Otorisasi Hapus Transaksi (Anti-Kecurangan)
              </h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Tutup modal hapus"
                className="rounded-full p-1 text-[#624D3C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF2E2]/70 p-3 text-xs space-y-1">
              <p className="font-extrabold text-[#1D140E]">
                {deleteTarget.customerName || 'Pelanggan'} • {formatIDR(deleteTarget.total)}
              </p>
              <p className="text-[11px] text-[#624D3C]">
                Penghapusan akan tercatat permanen di Log Audit Overview dan tidak bisa dihapus.
              </p>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Alasan Penghapusan
                </label>
                <select
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3 py-2 text-xs font-bold"
                >
                  {VOID_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  PIN Owner (Khusus Owner / Maintenance)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={deletePin}
                  onChange={(e) => setDeletePin(e.target.value)}
                  placeholder="Masukkan PIN Owner"
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3 py-2 font-num text-sm font-bold"
                />
              </div>

              {deleteError && (
                <p className="text-xs font-bold text-[#C81D1D]">{deleteError}</p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-full border border-[#8A5624]/22 bg-white py-2.5 text-xs font-extrabold text-[#1D140E]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingId === deleteTarget.id}
                onClick={async () => {
                  if (deletePin.trim() !== OWNER_VOID_PIN) {
                    setDeleteError('PIN Owner salah. Penghapusan ditolak.');
                    return;
                  }
                  setDeletingId(deleteTarget.id);
                  setDeleteError(null);
                  try {
                    await onDeleteLog(deleteTarget, deleteReason);
                    setDeleteTarget(null);
                  } catch (err) {
                    setDeleteError(
                      err instanceof Error ? err.message : 'Gagal menghapus catatan.'
                    );
                  } finally {
                    setDeletingId(null);
                  }
                }}
                className="flex-1 rounded-full bg-[#C81D1D] py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {deletingId === deleteTarget.id ? 'Menghapus...' : 'Hapus & Catat Audit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof Photo Lightbox */}
      {zoomProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setZoomProof(null)}
        >
          <div className="relative max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomProof(null)}
              aria-label="Tutup pratinjau foto"
              className="absolute -top-10 right-0 rounded-full bg-white p-2 text-[#1D140E]"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={zoomProof}
              alt="Bukti pembayaran penuh"
              className="max-h-[82vh] w-full rounded-2xl bg-white object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
