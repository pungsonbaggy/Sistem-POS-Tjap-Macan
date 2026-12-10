import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Banknote,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { KioskOrder, StoreSettings } from '../types/pos';
import { formatDateTimeID, formatIDR } from '../lib/storage';
import { InteractiveCard } from '../components/InteractiveCard';

interface KioskQueuePageProps {
  kioskOrders: KioskOrder[];
  activeCashier: string;
  settings: StoreSettings;
  onChangeActiveCashier: (name: string) => void;
  onConfirmCashPayment: (order: KioskOrder, amountPaid: number, cashierName: string) => void;
  onConfirmQrisPayment: (order: KioskOrder, cashierName: string) => void;
  onCancelOrder: (orderId: string) => void;
  onMarkCompleted: (orderId: string) => void;
}

export function KioskQueuePage({
  kioskOrders,
  activeCashier,
  settings,
  onChangeActiveCashier,
  onConfirmCashPayment,
  onConfirmQrisPayment,
  onCancelOrder,
  onMarkCompleted,
}: KioskQueuePageProps) {
  const [cashInputs, setCashInputs] = useState<Record<string, string>>({});
  const [copiedKioskLink, setCopiedKioskLink] = useState(false);

  const kioskUrl = useMemo(() => {
    if (typeof window === 'undefined') return '?mode=kiosk';
    const u = new URL(window.location.href);
    u.searchParams.delete('view');
    u.searchParams.set('mode', 'kiosk');
    return u.toString();
  }, []);

  const pendingOrders = useMemo(
    () =>
      kioskOrders.filter(
        (o) => o.status === 'waiting_cash' || o.status === 'waiting_qris'
      ),
    [kioskOrders]
  );

  const paidOrders = useMemo(
    () => kioskOrders.filter((o) => o.status === 'paid' || o.status === 'completed'),
    [kioskOrders]
  );

  const handleCopyKiosk = async () => {
    try {
      await navigator.clipboard.writeText(kioskUrl);
      setCopiedKioskLink(true);
      setTimeout(() => setCopiedKioskLink(false), 2200);
    } catch {
      setCopiedKioskLink(false);
    }
  };

  const getCashValue = (order: KioskOrder) => {
    const raw = cashInputs[order.id];
    if (raw === undefined) return order.total;
    return Number(raw.replace(/\D/g, '')) || 0;
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header with 1-Click 2-Tab Kiosk Launch */}
      <div className="overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-leopard-motif p-3 sm:p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFFDF8]/96 p-5 backdrop-blur-xs">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#D97724]/15 px-3 py-1 text-[11px] font-extrabold text-[#B55B10]">
              <BellRing className="h-3.5 w-3.5" />
              <span>Sinkronisasi Real-Time 2 Tab Aktif</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1D140E]">
              Antrean Self-Ordering Kiosk (User → Admin)
            </h1>
            <p className="text-xs sm:text-sm text-[#624D3C]">
              Buka Tab Kiosk di sebelah untuk simulasi customer pesan mandiri. Pesanan Cash &amp; QRIS langsung masuk ke layar ini!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyKiosk}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/25 bg-white px-4 py-2.5 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]"
            >
              {copiedKioskLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#D97724]" />
              )}
              <span>{copiedKioskLink ? 'Link Kiosk Tersalin!' : 'Salin Link Kiosk'}</span>
            </button>
            <a
              href={kioskUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka Tab Kiosk Customer</span>
            </a>
          </div>
        </div>
      </div>

      {/* Active Cashier Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A5624]/16 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D140E]">
          <UserCheck className="h-4 w-4 text-[#D97724]" />
          <span>Kasir Bertugas (tercetak di struk):</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            list="kiosk-cashier-presets"
            value={activeCashier}
            onChange={(e) => onChangeActiveCashier(e.target.value)}
            placeholder="Ketik nama kasir..."
            className="rounded-full border border-[#8A5624]/22 bg-[#FAF2E2]/65 px-4 py-1.5 text-xs font-bold text-[#1D140E] focus:border-[#D97724] focus:outline-none"
          />
          <datalist id="kiosk-cashier-presets">
            {settings.cashierList.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Pending Payment Orders from Customer Kiosk */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1D140E]">
            Menunggu Pembayaran ({pendingOrders.length})
          </h2>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#8A5624]/25 bg-white/80 p-10 text-center space-y-2">
            <BellRing className="mx-auto h-10 w-10 text-[#D97724]/60" />
            <p className="text-sm font-extrabold text-[#1D140E]">
              Belum ada pesanan masuk dari Kiosk
            </p>
            <p className="text-xs text-[#624D3C] max-w-md mx-auto">
              Klik <strong>"Buka Tab Kiosk Customer"</strong> di atas, pilih menu &amp; klik bayar
              Cash atau QRIS, maka pesanan akan muncul otomatis di sini secara real-time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {pendingOrders.map((order) => {
              const isCash = order.paymentMethod === 'cash';
              const paidVal = getCashValue(order);
              const changeVal = Math.max(0, paidVal - order.total);
              const insufficient = isCash && paidVal < order.total;

              return (
                <InteractiveCard
                  key={order.id}
                  className="overflow-hidden border-2 border-[#D97724]/40"
                >
                  <div
                    className={`flex items-center justify-between px-5 py-3 text-white ${
                      isCash ? 'bg-[#C81D1D]' : 'bg-[#D97724]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isCash ? <Banknote className="h-5 w-5" /> : <QrCode className="h-5 w-5" />}
                      <div>
                        <p className="text-xs font-extrabold">
                          {isCash
                            ? 'NOTIF CASH KIOSK — Terima Uang Tunai'
                            : 'NOTIF QRIS KIOSK — Cek Dana Masuk'}
                        </p>
                        <p className="text-[11px] text-white/85">
                          {order.customerName}
                          {order.tableNo ? ` • Meja ${order.tableNo}` : ''} •{' '}
                          {order.orderType === 'dine-in' ? 'Dine-In' : 'Takeaway'}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/20 px-3 py-1 font-num text-sm font-extrabold">
                      #{order.queueNo}
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="divide-y divide-[#8A5624]/10 rounded-2xl bg-[#FAF2E2]/65 px-3.5 py-2 text-xs">
                      {order.items.map((i) => (
                        <div key={i.cartKey} className="flex justify-between py-1.5">
                          <span className="font-semibold text-[#1D140E]">
                            {i.qty}x {i.name}
                            {i.variantName ? ` (${i.variantName})` : ''}
                          </span>
                          <span className="font-num font-bold">
                            {formatIDR(i.unitPrice * i.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-base font-extrabold">
                      <span>Total Tagihan</span>
                      <span className="font-num text-xl text-[#C81D1D]">
                        {formatIDR(order.total)}
                      </span>
                    </div>

                    {isCash ? (
                      <div className="rounded-2xl border border-[#8A5624]/18 bg-[#FAF2E2]/70 p-4 space-y-3">
                        <label className="block text-xs font-extrabold text-[#1D140E]">
                          Input Uang Tunai dari Customer (Rp)
                        </label>
                        <input
                          type="number"
                          value={cashInputs[order.id] ?? String(order.total)}
                          onChange={(e) =>
                            setCashInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#8A5624]/25 bg-white px-4 py-2.5 font-num text-lg font-extrabold text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                        />

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setCashInputs((prev) => ({
                                ...prev,
                                [order.id]: String(order.total),
                              }))
                            }
                            className="rounded-full bg-[#1D140E] px-3 py-1 text-[11px] font-bold text-white"
                          >
                            Uang Pas
                          </button>
                          {[20000, 50000, 100000, 150000, 200000].map((nom) => (
                            <button
                              key={nom}
                              type="button"
                              onClick={() =>
                                setCashInputs((prev) => ({ ...prev, [order.id]: String(nom) }))
                              }
                              className="rounded-full border border-[#8A5624]/22 bg-white px-3 py-1 font-num text-[11px] font-bold text-[#1D140E] hover:bg-[#D97724]/15"
                            >
                              {formatIDR(nom)}
                            </button>
                          ))}
                        </div>

                        {/* Giant Live Change Box */}
                        <div
                          className={`flex items-center justify-between rounded-2xl px-4 py-3 ${
                            insufficient
                              ? 'bg-red-50 border border-red-200 text-[#C81D1D]'
                              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          }`}
                        >
                          <span className="text-xs font-extrabold uppercase tracking-wider">
                            {insufficient ? 'Uang Kurang' : 'Nominal Kembalian'}
                          </span>
                          <span className="font-num text-2xl font-extrabold">
                            {insufficient
                              ? formatIDR(order.total - paidVal)
                              : formatIDR(changeVal)}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onCancelOrder(order.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#8A5624]/22 bg-white px-3.5 py-2.5 text-xs font-bold text-[#624D3C] hover:text-[#C81D1D]"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Batal</span>
                          </button>
                          <button
                            type="button"
                            disabled={insufficient}
                            onClick={() =>
                              onConfirmCashPayment(
                                order,
                                paidVal,
                                activeCashier.trim() || settings.cashierName
                              )
                            }
                            className="flex-1 rounded-full bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-45"
                          >
                            Terima Tunai, Hitung Kembalian &amp; Cetak Struk
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                          Pastikan dana QRIS sebesar{' '}
                          <strong className="font-num">{formatIDR(order.total)}</strong> sudah
                          masuk di aplikasi GoPay Merchant / Bank QRIS sebelum menekan konfirmasi.
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onCancelOrder(order.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#8A5624]/22 bg-white px-3.5 py-2.5 text-xs font-bold text-[#624D3C]"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Batal</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onConfirmQrisPayment(
                                order,
                                activeCashier.trim() || settings.cashierName
                              )
                            }
                            className="flex-1 rounded-full bg-[#D97724] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#B55B10]"
                          >
                            Konfirmasi QRIS Lunas &amp; Cetak Struk
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </InteractiveCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Paid / Preparing Orders */}
      {paidOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#624D3C]">
            Sudah Dibayar &amp; Sedang Disiapkan ({paidOrders.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {paidOrders.slice(0, 9).map((order) => (
              <motion.div
                key={order.id}
                layout
                className="rounded-2xl border border-[#8A5624]/15 bg-white p-4 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#1D140E] px-2.5 py-0.5 font-num text-xs font-extrabold text-[#ECA036]">
                      #{order.queueNo}
                    </span>
                    <span className="text-xs font-extrabold text-[#1D140E]">
                      {order.customerName}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      order.status === 'completed'
                        ? 'bg-stone-100 text-stone-600'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {order.status === 'completed' ? 'Selesai Disajikan' : 'Lunas • Diproses'}
                  </span>
                </div>
                <p className="text-[11px] text-[#624D3C] line-clamp-2">
                  {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[#8A5624]/10 text-xs">
                  <span className="text-[11px] text-[#937A65]">
                    {formatDateTimeID(order.createdAt)} • {order.handledByCashier}
                  </span>
                  {order.status === 'paid' && (
                    <button
                      type="button"
                      onClick={() => onMarkCompleted(order.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Sajikan
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
