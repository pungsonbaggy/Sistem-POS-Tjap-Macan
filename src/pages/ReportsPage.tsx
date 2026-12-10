import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Printer, Search, Trash2, Receipt } from 'lucide-react';
import type { PaymentMethod, Transaction } from '../types/pos';
import { downloadTransactionsCSV, formatDateTimeID, formatIDR } from '../lib/storage';
import { InteractiveCard, AnimatedNumber } from '../components/InteractiveCard';

interface ReportsPageProps {
  transactions: Transaction[];
  onInspectReceipt: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
}

export function ReportsPage({
  transactions,
  onInspectReceipt,
  onDeleteTransaction,
}: ReportsPageProps) {
  const [nowTs] = useState(() => Date.now());
  const [dateRange, setDateRange] = useState<'today' | '7d' | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const now = new Date(nowTs);
    const q = search.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((tx) => {
        const d = new Date(tx.createdAt);
        if (dateRange === 'today' && d.toDateString() !== now.toDateString()) return false;
        if (dateRange === '7d' && (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) > 7) {
          return false;
        }
        if (methodFilter !== 'all' && tx.paymentMethod !== methodFilter) return false;
        if (
          q &&
          !tx.receiptNo.toLowerCase().includes(q) &&
          !tx.tableOrCustomer.toLowerCase().includes(q) &&
          !tx.items.some((i) => i.name.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      });
  }, [transactions, dateRange, methodFilter, search, nowTs]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, t) => s + t.total, 0);
    const cash = filtered
      .filter((t) => t.paymentMethod === 'cash')
      .reduce((s, t) => s + t.total, 0);
    const nonCash = total - cash;
    return { total, cash, nonCash, count: filtered.length };
  }, [filtered]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1512]">
            Riwayat &amp; Laporan Penjualan
          </h1>
          <p className="text-sm text-[#68594E]">
            Cek seluruh struk masuk, cetak ulang nota, atau unduh laporan CSV untuk pembukuan.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() =>
            downloadTransactionsCSV(
              filtered,
              `laporan-tjap-macan-${new Date().toISOString().slice(0, 10)}.csv`
            )
          }
          className="inline-flex items-center gap-2 rounded-full bg-[#1C1512] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#C81D1D] transition"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV / Excel</span>
        </motion.button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <InteractiveCard delay={0.04} className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            Omzet Terfilter ({summary.count} Struk)
          </p>
          <p className="mt-1.5 font-mono-num text-xl font-extrabold text-[#1C1512]">
            <AnimatedNumber value={summary.total} formatter={formatIDR} />
          </p>
        </InteractiveCard>
        <InteractiveCard delay={0.09} className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            Pembayaran Tunai (Laci Kasir)
          </p>
          <p className="mt-1.5 font-mono-num text-xl font-extrabold text-emerald-700">
            <AnimatedNumber value={summary.cash} formatter={formatIDR} />
          </p>
        </InteractiveCard>
        <InteractiveCard delay={0.14} className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
            Non-Tunai (QRIS / Transfer / EDC)
          </p>
          <p className="mt-1.5 font-mono-num text-xl font-extrabold text-[#C81D1D]">
            <AnimatedNumber value={summary.nonCash} formatter={formatIDR} />
          </p>
        </InteractiveCard>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#785A3C]/14 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Hari Ini' },
              { id: '7d', label: '7 Hari' },
              { id: 'all', label: 'Semua Waktu' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setDateRange(r.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                dateRange === r.id
                  ? 'bg-[#1C1512] text-white'
                  : 'bg-[#FAF5EA] text-[#68594E] hover:text-[#1C1512]'
              }`}
            >
              {r.label}
            </button>
          ))}

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            aria-label="Filter metode pembayaran"
            className="rounded-full border border-[#785A3C]/20 bg-[#FAF5EA] px-3.5 py-1.5 text-xs font-bold text-[#1C1512] focus:outline-none"
          >
            <option value="all">Semua Metode</option>
            <option value="cash">Tunai</option>
            <option value="qris">QRIS</option>
            <option value="transfer">Transfer</option>
            <option value="card">Kartu / EDC</option>
          </select>
        </div>

        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8B7E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. struk, meja, atau menu..."
            className="w-full rounded-full border border-[#785A3C]/18 bg-[#FAF5EA]/50 py-1.5 pl-9 pr-3 text-xs focus:border-[#C81D1D] focus:outline-none"
          />
        </div>
      </div>

      {/* Transactions List */}
      <div className="rounded-3xl border border-[#785A3C]/14 bg-white overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="mx-auto h-10 w-10 text-[#B47427]/60" />
            <p className="mt-3 text-sm font-bold text-[#1C1512]">Belum ada transaksi cocok</p>
            <p className="mt-1 text-xs text-[#68594E]">
              Coba ubah filter tanggal atau lakukan transaksi baru di Mesin Kasir.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#785A3C]/10">
            {filtered.map((tx, idx) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.025, 0.2) }}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 sm:px-5 transition hover:bg-[#FAF5EA]/55"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-num text-xs font-extrabold text-[#C81D1D]">
                      {tx.receiptNo}
                    </span>
                    <span className="rounded-full bg-[#FAF5EA] border border-[#785A3C]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1C1512]">
                      {tx.paymentMethod}
                    </span>
                    <span className="text-xs font-bold text-[#1C1512] truncate">
                      {tx.tableOrCustomer || '-'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#68594E] line-clamp-2">
                    {tx.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#9B8B7E]">
                    {formatDateTimeID(tx.createdAt)} • {tx.orderType === 'dine-in' ? 'Dine-In' : 'Takeaway'}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  <span className="font-num text-sm font-extrabold text-[#1C1512]">
                    {formatIDR(tx.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectReceipt(tx)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#785A3C]/20 bg-[#FAF5EA] px-3 py-1.5 text-xs font-bold text-[#1C1512] hover:bg-[#EFE3CE]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Struk</span>
                  </button>

                  {confirmDeleteId === tx.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTransaction(tx.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-full bg-[#C81D1D] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Yakin Hapus?
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(tx.id)}
                      aria-label={`Hapus transaksi ${tx.receiptNo}`}
                      className="rounded-full p-2 text-[#9B8B7E] hover:bg-[#C81D1D]/10 hover:text-[#C81D1D]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
