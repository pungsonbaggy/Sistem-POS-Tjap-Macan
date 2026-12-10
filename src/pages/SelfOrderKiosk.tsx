import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  Category,
  KioskOrder,
  MenuItem,
  OrderType,
  StoreSettings,
} from '../types/pos';
import { formatIDR } from '../lib/storage';
import { generateDynamicQrisCode, type DynamicQrisResult } from '../lib/qris';
import { isFirebaseConfigured, subscribeCustomerKioskOrderFirestore } from '../lib/firebase';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface SelfOrderKioskProps {
  categories: Category[];
  menus: MenuItem[];
  kioskOrders: KioskOrder[];
  settings: StoreSettings;
  onSubmitKioskOrder: (draft: {
    orderType: OrderType;
    customerName: string;
    tableNo?: string;
    items: CartItem[];
    subtotal: number;
    taxAmount: number;
    serviceAmount: number;
    total: number;
    paymentMethod: 'cash' | 'qris';
  }) => KioskOrder;
}

type KioskFilter = 'all' | 'bestseller' | 'new' | string;

export function SelfOrderKiosk({
  categories,
  menus,
  kioskOrders,
  settings,
  onSubmitKioskOrder,
}: SelfOrderKioskProps) {
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [filter, setFilter] = useState<KioskFilter>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [tableNo, setTableNo] = useState('');

  // Variant Modal
  const [variantTarget, setVariantTarget] = useState<MenuItem | null>(null);
  const [pickedVariantId, setPickedVariantId] = useState('');
  const [itemNote, setItemNote] = useState('');

  // Payment Step & Active Submitted Ticket
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPayMethod, setSelectedPayMethod] = useState<'qris' | 'cash'>('qris');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [liveFirestoreOrder, setLiveFirestoreOrder] = useState<KioskOrder | null>(null);
  const [qrisResult, setQrisResult] = useState<DynamicQrisResult | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Subscribe to customer's own order document in Cloud Firestore when Firebase is configured
  useEffect(() => {
    if (!activeOrderId || !isFirebaseConfigured()) {
      queueMicrotask(() => setLiveFirestoreOrder(null));
      return;
    }
    return subscribeCustomerKioskOrderFirestore(activeOrderId, (order) => {
      setLiveFirestoreOrder(order);
    });
  }, [activeOrderId]);

  const activeOrder = useMemo(() => {
    if (!activeOrderId) return null;
    if (liveFirestoreOrder && liveFirestoreOrder.id === activeOrderId) return liveFirestoreOrder;
    return kioskOrders.find((o) => o.id === activeOrderId) ?? null;
  }, [activeOrderId, kioskOrders, liveFirestoreOrder]);

  // Generate dynamic EMVCo QRIS whenever an active QRIS order is open
  useEffect(() => {
    let active = true;
    if (!activeOrder || activeOrder.paymentMethod !== 'qris') {
      queueMicrotask(() => {
        if (active) setQrisResult(null);
      });
      return;
    }
    generateDynamicQrisCode(
      settings.qrisStaticString || '',
      activeOrder.total,
      settings.storeName
    ).then((res) => {
      if (active) setQrisResult(res);
    });
    return () => {
      active = false;
    };
  }, [activeOrder, settings.qrisStaticString, settings.storeName]);

  const catMap = useMemo(() => {
    const m = new Map<string, Category>();
    for (const c of categories) m.set(c.id, c);
    return m;
  }, [categories]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      if (filter === 'bestseller' && !m.isBestSeller && !m.isFeatured) return false;
      if (filter === 'new' && !m.isNewMenu) return false;
      if (filter !== 'all' && filter !== 'bestseller' && filter !== 'new' && m.categoryId !== filter) {
        return false;
      }
      if (q && !m.name.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menus, filter, search]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    const serviceAmount = settings.serviceEnabled
      ? Math.round((subtotal * settings.servicePercent) / 100)
      : 0;
    const taxAmount = settings.taxEnabled
      ? Math.round(((subtotal + serviceAmount) * settings.taxPercent) / 100)
      : 0;
    const total = subtotal + serviceAmount + taxAmount;
    const itemCount = cart.reduce((s, i) => s + i.qty, 0);
    return { subtotal, serviceAmount, taxAmount, total, itemCount };
  }, [cart, settings]);

  const addItem = (menu: MenuItem, variantName?: string, priceDelta = 0, note = '') => {
    if (!menu.available) return;
    const unitPrice = menu.price + priceDelta;
    const cleanNote = note.trim();
    const cartKey = `${menu.id}__${variantName ?? 'std'}__${cleanNote}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          cartKey,
          menuId: menu.id,
          name: menu.name,
          unitPrice,
          qty: 1,
          variantName,
          note: cleanNote || undefined,
          imageUrl: menu.imageUrl,
        },
      ];
    });
  };

  const handleCardTap = (menu: MenuItem) => {
    if (!menu.available) return;
    if (menu.variants.length > 0) {
      setVariantTarget(menu);
      setPickedVariantId(menu.variants[0].id);
      setItemNote('');
    } else {
      addItem(menu);
    }
  };

  const confirmVariant = () => {
    if (!variantTarget) return;
    const v = variantTarget.variants.find((item) => item.id === pickedVariantId);
    addItem(variantTarget, v?.name, v?.priceDelta ?? 0, itemNote);
    setVariantTarget(null);
    setItemNote('');
  };

  const updateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    const created = onSubmitKioskOrder({
      orderType,
      customerName: customerName.trim() || 'Tamu Kiosk',
      tableNo: orderType === 'dine-in' ? tableNo.trim() || undefined : undefined,
      items: cart,
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      serviceAmount: totals.serviceAmount,
      total: totals.total,
      paymentMethod: selectedPayMethod,
    });
    setActiveOrderId(created.id);
    setPayModalOpen(false);
    setMobileCartOpen(false);
    setCart([]);
  };

  const startFreshOrder = () => {
    setActiveOrderId(null);
    setCustomerName('');
    setTableNo('');
    setQrisResult(null);
  };

  // Fullscreen Ticket / Dynamic QRIS Live Status View after Customer Places Order
  if (activeOrder) {
    const isPaid = activeOrder.status === 'paid' || activeOrder.status === 'completed';
    const isCancelled = activeOrder.status === 'cancelled';

    return (
      <div className="min-h-screen bg-leopard-motif p-4 sm:p-8 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-lg overflow-hidden rounded-3xl border-2 border-[#1D140E]/15 bg-[#FFFDF8] shadow-2xl"
        >
          {/* Ticket Header */}
          <div className="bg-[#1D140E] px-6 py-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={tjapMacanLogo}
                alt="Logo Tjap Macan"
                className="h-12 w-12 rounded-xl object-cover border-2 border-[#D97724]"
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#ECA036]">
                  Self-Ordering Kiosk
                </p>
                <h1 className="font-heritage text-xl font-bold">{settings.storeName}</h1>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-white/70">No. Antrean</p>
              <p className="font-num text-3xl font-extrabold text-[#ECA036]">
                #{activeOrder.queueNo}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5 text-center">
            {isPaid ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-2"
              >
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <h2 className="text-xl font-extrabold text-emerald-900">
                  Pembayaran Lunas!
                </h2>
                <p className="text-xs text-emerald-800">
                  Pesananmu sedang diracik oleh barista. Tunggu panggilan nomor antrean{' '}
                  <strong className="font-num">#{activeOrder.queueNo}</strong>.
                </p>
                {activeOrder.paymentMethod === 'cash' &&
                  typeof activeOrder.changeAmount === 'number' &&
                  activeOrder.changeAmount > 0 && (
                    <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-emerald-800 border border-emerald-200">
                      <span>Kembalian Tunai:</span>
                      <span className="font-num text-sm">{formatIDR(activeOrder.changeAmount)}</span>
                    </div>
                  )}
                {activeOrder.handledByCashier && (
                  <p className="text-[11px] text-emerald-700 pt-1">
                    Dikonfirmasi oleh kasir: <strong>{activeOrder.handledByCashier}</strong>
                  </p>
                )}
              </motion.div>
            ) : isCancelled ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-5 space-y-2">
                <X className="mx-auto h-10 w-10 text-[#C81D1D]" />
                <h2 className="text-lg font-extrabold text-[#C81D1D]">Pesanan Dibatalkan</h2>
                <p className="text-xs text-[#624D3C]">
                  Silakan buat pesanan baru atau hubungi kasir jika butuh bantuan.
                </p>
              </div>
            ) : activeOrder.paymentMethod === 'qris' ? (
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#D97724]/15 px-3.5 py-1 text-xs font-extrabold text-[#B55B10]">
                  <QrCode className="h-3.5 w-3.5" />
                  <span>
                    {qrisResult?.isLiveMerchantQris
                      ? 'QRIS Resmi Tjap Macan • Nominal Terkunci Otomatis'
                      : 'QRIS Dinamis EMVCo • Nominal Otomatis'}
                  </span>
                </div>

                <div className="mx-auto w-fit rounded-3xl border-2 border-[#D97724]/35 bg-white p-4 shadow-md">
                  {qrisResult?.qrDataUrl ? (
                    <img
                      src={qrisResult.qrDataUrl}
                      alt={`QRIS Dinamis ${formatIDR(activeOrder.total)}`}
                      className="h-56 w-56 object-contain"
                    />
                  ) : (
                    <div className="skeleton-shimmer h-56 w-56 rounded-xl" />
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#624D3C]">Total yang Harus Dibayar</p>
                  <p className="font-num text-3xl font-extrabold text-[#C81D1D]">
                    {formatIDR(activeOrder.total)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FAF2E2] p-3 text-xs text-[#624D3C] flex items-center justify-center gap-2">
                  <Clock className="h-4 w-4 text-[#D97724] animate-pulse shrink-0" />
                  <span>
                    Scan pakai GoPay / OVO / DANA / ShopeePay / m-Banking. Layar otomatis berubah
                    begitu kasir menerima konfirmasi dana masuk.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-dashed border-[#D97724]/45 bg-[#FAF2E2] p-5 space-y-2">
                  <Banknote className="mx-auto h-10 w-10 text-[#D97724]" />
                  <h2 className="text-lg font-extrabold text-[#1D140E]">
                    Silakan Bayar Tunai di Meja Kasir
                  </h2>
                  <p className="text-xs text-[#624D3C]">
                    Notifikasi pesananmu sudah dikirim ke layar kasir. Sebutkan nomor antrean{' '}
                    <strong className="font-num text-[#C81D1D]">#{activeOrder.queueNo}</strong> atas
                    nama <strong>{activeOrder.customerName}</strong>.
                  </p>
                  <p className="font-num text-3xl font-extrabold text-[#1D140E] pt-1">
                    {formatIDR(activeOrder.total)}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-bold text-amber-800">
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  <span>Menunggu konfirmasi kasir secara real-time...</span>
                </div>
              </div>
            )}

            {/* Order Items Mini Summary */}
            <div className="rounded-2xl border border-[#8A5624]/15 bg-white p-4 text-left space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#624D3C]">
                <span>Ringkasan Pesanan ({activeOrder.customerName})</span>
                <span>{activeOrder.orderType === 'dine-in' ? 'Dine-In' : 'Takeaway'}</span>
              </div>
              <div className="divide-y divide-[#8A5624]/10 text-xs">
                {activeOrder.items.map((item) => (
                  <div key={item.cartKey} className="flex justify-between py-1.5">
                    <span className="font-semibold text-[#1D140E]">
                      {item.qty}x {item.name}
                      {item.variantName ? ` (${item.variantName})` : ''}
                    </span>
                    <span className="font-num font-bold text-[#1D140E]">
                      {formatIDR(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startFreshOrder}
              className="w-full rounded-full bg-[#1D140E] py-3.5 text-xs font-extrabold text-white transition hover:bg-[#D97724]"
            >
              {isPaid || isCancelled ? 'Buat Pesanan Baru' : 'Kembali & Pesan Lagi'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const renderTray = () => (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-white shadow-xl">
      <div className="bg-leopard-motif p-3.5">
        <div className="rounded-2xl bg-white/95 backdrop-blur-xs p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#D97724]" />
              <h2 className="text-sm font-extrabold text-[#1D140E]">
                Keranjangmu {totals.itemCount > 0 ? `(${totals.itemCount})` : ''}
              </h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-bold text-[#C81D1D] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 rounded-full bg-[#FAF2E2] p-1 border border-[#8A5624]/15">
            {(
              [
                { id: 'dine-in', label: 'Makan Sini' },
                { id: 'takeaway', label: 'Bawa Pulang' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrderType(opt.id)}
                className={`rounded-full py-1.5 text-xs font-extrabold transition ${
                  orderType === opt.id
                    ? 'bg-[#D97724] text-white shadow-xs'
                    : 'text-[#624D3C] hover:text-[#1D140E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Namamu (mis. Kak Rina)"
              className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/55 px-3 py-2 text-xs font-semibold text-[#1D140E] focus:border-[#D97724] focus:outline-none"
            />
            {orderType === 'dine-in' && (
              <input
                type="text"
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                placeholder="No. Meja (opsional)"
                className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/55 px-3 py-2 text-xs font-semibold text-[#1D140E] focus:border-[#D97724] focus:outline-none"
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="h-16 w-16 rounded-full object-cover opacity-80 border border-[#D97724]/30 mb-3"
            />
            <p className="text-xs font-extrabold text-[#1D140E]">Pilih Menu Favoritmu!</p>
            <p className="mt-1 max-w-[200px] text-[11px] text-[#624D3C]">
              Sentuh kopi atau makanan di sebelah kiri, lalu bayar QRIS dinamis atau tunai ke kasir.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {cart.map((item) => (
              <motion.div
                key={item.cartKey}
                layout
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#8A5624]/14 bg-[#FAF2E2]/65 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#1D140E] leading-snug">{item.name}</p>
                  {item.variantName && (
                    <span className="mt-0.5 inline-block rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#624D3C] border border-[#8A5624]/15">
                      {item.variantName}
                    </span>
                  )}
                  {item.note && (
                    <p className="mt-1 text-[10px] italic text-[#B55B10]">"{item.note}"</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex items-center gap-1 rounded-full bg-white border border-[#8A5624]/20 p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.cartKey, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#FAF2E2]"
                    >
                      {item.qty === 1 ? (
                        <Trash2 className="h-3 w-3 text-[#C81D1D]" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                    </button>
                    <span className="min-w-[20px] text-center font-num text-xs font-extrabold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.cartKey, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D97724] text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="font-num text-xs font-extrabold text-[#1D140E]">
                    {formatIDR(item.unitPrice * item.qty)}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <div className="border-t border-[#8A5624]/14 bg-[#FAF2E2]/80 p-4 space-y-3">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#624D3C]">
            <span>Subtotal</span>
            <span className="font-num font-bold">{formatIDR(totals.subtotal)}</span>
          </div>
          {settings.serviceEnabled && (
            <div className="flex justify-between text-[#624D3C]">
              <span>Service ({settings.servicePercent}%)</span>
              <span className="font-num">{formatIDR(totals.serviceAmount)}</span>
            </div>
          )}
          {settings.taxEnabled && (
            <div className="flex justify-between text-[#624D3C]">
              <span>Pajak ({settings.taxPercent}%)</span>
              <span className="font-num">{formatIDR(totals.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#8A5624]/15 pt-2 text-base font-extrabold text-[#1D140E]">
            <span>Total</span>
            <span className="font-num text-[#C81D1D]">{formatIDR(totals.total)}</span>
          </div>
        </div>

        <motion.button
          type="button"
          disabled={cart.length === 0}
          whileHover={cart.length > 0 ? { scale: 1.02 } : undefined}
          whileTap={cart.length > 0 ? { scale: 0.98 } : undefined}
          onClick={() => setPayModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C81D1D] py-3.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#A61414] disabled:opacity-45"
        >
          <span>Pilih Metode Bayar</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-tjap-grid text-[#1D140E]">
      {/* Leopard Top Header */}
      <header className="bg-leopard-motif border-b-2 border-[#1D140E]/12 px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFFDF8]/95 px-5 py-3.5 shadow-md backdrop-blur-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="h-14 w-14 rounded-2xl object-cover border-2 border-[#D97724]/45 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heritage text-xl sm:text-2xl font-bold text-[#1D140E]">
                  {settings.storeName}
                </h1>
                <span className="rounded-full bg-[#D97724] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Pesan Mandiri
                </span>
              </div>
              <p className="text-xs text-[#624D3C]">
                Pilih menu favoritmu, bayar pakai <strong>QRIS Dinamis</strong> atau{' '}
                <strong>Tunai di Kasir</strong>.
              </p>
            </div>
          </div>

          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D97724]/35 bg-[#FAF2E2] px-4 py-2 text-xs font-extrabold text-[#1D140E] hover:bg-[#D97724] hover:text-white transition"
          >
            <span>{settings.instagram}</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 grid grid-cols-1 gap-6 lg:grid-cols-12 pb-24 lg:pb-8">
        {/* Left: Kiosk Menu Showcase */}
        <div className="lg:col-span-8 space-y-5">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#937A65]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Kopi Susu, Butterscotch, Americano, Matcha..."
              className="w-full rounded-full border border-[#8A5624]/20 bg-white py-3 pl-11 pr-5 text-sm shadow-2xs focus:border-[#D97724] focus:outline-none"
            />
          </div>

          {/* Categories + Best Seller + Menu Baru */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Semua Menu', accent: 'dark' },
                { id: 'bestseller', label: 'Best Seller', accent: 'crimson' },
                { id: 'new', label: 'Menu Baru', accent: 'orange' },
              ] as const
            ).map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    active
                      ? pill.accent === 'crimson'
                        ? 'bg-[#C81D1D] text-white shadow-sm'
                        : pill.accent === 'orange'
                        ? 'bg-[#D97724] text-white shadow-sm'
                        : 'bg-[#1D140E] text-white shadow-sm'
                      : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:border-[#D97724]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  filter === cat.id
                    ? 'bg-[#D97724] text-white shadow-sm'
                    : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:border-[#D97724]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Kiosk Menu Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {filteredMenus.map((menu) => {
              const cat = catMap.get(menu.categoryId);
              return (
                <motion.button
                  key={menu.id}
                  type="button"
                  whileHover={menu.available ? { y: -4 } : undefined}
                  whileTap={menu.available ? { scale: 0.96 } : undefined}
                  disabled={!menu.available}
                  onClick={() => handleCardTap(menu)}
                  className={`group flex flex-col justify-between overflow-hidden rounded-3xl border bg-white p-3 text-left shadow-xs transition ${
                    menu.available
                      ? 'border-[#8A5624]/16 hover:border-[#D97724] hover:shadow-lg'
                      : 'border-stone-200 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-2xl bg-leopard-subtle flex items-center justify-center">
                      {menu.imageUrl ? (
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[#937A65]">
                          <Coffee className="h-9 w-9 opacity-65" />
                          <span className="text-[10px] font-extrabold uppercase tracking-wider">
                            {cat?.name || 'Tjap Macan'}
                          </span>
                        </div>
                      )}

                      <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                        {(menu.isBestSeller || menu.isFeatured) && menu.available && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C81D1D] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                            <Flame className="h-2.5 w-2.5" /> Best Seller
                          </span>
                        )}
                        {menu.isNewMenu && menu.available && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D97724] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                            <Sparkles className="h-2.5 w-2.5" /> Baru
                          </span>
                        )}
                      </div>

                      {!menu.available && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-extrabold uppercase text-white">
                          Habis
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-extrabold text-[#1D140E] leading-snug line-clamp-2">
                      {menu.name}
                    </h3>
                    <p className="mt-1 text-[11px] text-[#624D3C] line-clamp-2">
                      {menu.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#8A5624]/10">
                    <span className="font-num text-sm font-extrabold text-[#C81D1D]">
                      {formatIDR(menu.price)}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF2E2] text-[#1D140E] group-hover:bg-[#D97724] group-hover:text-white transition">
                      <Plus className="h-4 w-4" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Right: Persistent Tray on Desktop/iPad Landscape */}
        <div className="hidden lg:block lg:col-span-4">
          <div className="sticky top-6 h-[calc(100vh-3rem)]">{renderTray()}</div>
        </div>
      </main>

      {/* Mobile Floating Cart Button */}
      {totals.itemCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#1D140E] px-5 py-3.5 text-white shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D97724] font-num text-xs font-extrabold">
                {totals.itemCount}
              </span>
              <span className="text-xs font-extrabold">Lihat Keranjang &amp; Bayar</span>
            </div>
            <span className="font-num text-sm font-extrabold">{formatIDR(totals.total)}</span>
          </button>
        </div>
      )}

      {/* Mobile Tray Drawer */}
      <AnimatePresence>
        {mobileCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs flex justify-end lg:hidden"
            onClick={() => setMobileCartOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full max-w-md bg-[#FAF2E2] p-3"
            >
              <div className="flex justify-end pb-2">
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
              <div className="h-[calc(100%-2.5rem)]">{renderTray()}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Variant Picker Modal */}
      <AnimatePresence>
        {variantTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/55 p-4 backdrop-blur-xs"
            onClick={() => setVariantTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-[#8A5624]/20 bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#1D140E]">{variantTarget.name}</h3>
                  <p className="text-xs text-[#624D3C] mt-0.5">{variantTarget.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setVariantTarget(null)}
                  className="rounded-full p-1 text-[#624D3C]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2">
                {variantTarget.variants.map((v) => {
                  const active = pickedVariantId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setPickedVariantId(v.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
                        active
                          ? 'border-[#D97724] bg-[#D97724]/10 text-[#B55B10]'
                          : 'border-[#8A5624]/18 bg-[#FAF2E2]/55 text-[#1D140E]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            active ? 'border-[#D97724] bg-[#D97724] text-white' : 'border-[#937A65]'
                          }`}
                        >
                          {active && <Check className="h-2.5 w-2.5" />}
                        </span>
                        {v.name}
                      </span>
                      <span className="font-num">{formatIDR(variantTarget.price + v.priceDelta)}</span>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="Catatan khusus (mis. Less sugar, es sedikit...)"
                className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2.5 text-xs focus:border-[#D97724] focus:outline-none"
              />

              <button
                type="button"
                onClick={confirmVariant}
                className="w-full rounded-full bg-[#D97724] py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#B55B10]"
              >
                Tambahkan ke Keranjang
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment Method Selection Modal */}
      <AnimatePresence>
        {payModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/60 p-4 backdrop-blur-xs"
            onClick={() => setPayModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-white shadow-2xl"
            >
              <div className="bg-leopard-motif p-4">
                <div className="flex items-center justify-between rounded-2xl bg-white/95 px-4 py-3">
                  <div>
                    <p className="text-[11px] font-bold text-[#624D3C]">Total Pembayaran</p>
                    <p className="font-num text-2xl font-extrabold text-[#C81D1D]">
                      {formatIDR(totals.total)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(false)}
                    className="rounded-full p-1.5 text-[#624D3C] hover:bg-[#FAF2E2]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#624D3C]">
                  Pilih Cara Pembayaran
                </p>

                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPayMethod('qris')}
                    className={`flex items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                      selectedPayMethod === 'qris'
                        ? 'border-[#D97724] bg-[#D97724]/10'
                        : 'border-[#8A5624]/16 bg-[#FAF2E2]/45 hover:border-[#D97724]/50'
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D97724] text-white">
                      <QrCode className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#1D140E]">
                        QRIS Dinamis (Langsung Scan)
                      </p>
                      <p className="text-[11px] text-[#624D3C]">
                        QR otomatis berisi nominal <strong>{formatIDR(totals.total)}</strong>.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPayMethod('cash')}
                    className={`flex items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                      selectedPayMethod === 'cash'
                        ? 'border-[#C81D1D] bg-[#C81D1D]/10'
                        : 'border-[#8A5624]/16 bg-[#FAF2E2]/45 hover:border-[#C81D1D]/50'
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C81D1D] text-white">
                      <Banknote className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#1D140E]">
                        Bayar Tunai (Cash) di Kasir
                      </p>
                      <p className="text-[11px] text-[#624D3C]">
                        Notifikasi langsung masuk ke kasir &amp; kamu dapat nomor antrean.
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="w-full rounded-full bg-[#1D140E] py-3.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#C81D1D]"
                >
                  {selectedPayMethod === 'qris'
                    ? 'Tampilkan QRIS Pembayaran'
                    : 'Kirim Pesanan & Bayar ke Kasir'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
