import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  BookmarkCheck,
  Check,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type {
  CartItem,
  Category,
  MenuItem,
  OpenBill,
  OrderType,
  PaymentMethod,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { formatIDR } from '../lib/storage';
import { TigerEmblem } from '../components/TigerEmblem';

interface PosCashierProps {
  categories: Category[];
  menus: MenuItem[];
  openBills: OpenBill[];
  settings: StoreSettings;
  onCompleteTransaction: (tx: Transaction, resolvedBillId?: string) => void;
  onSaveOpenBill: (bill: OpenBill) => void;
  onDeleteOpenBill: (billId: string) => void;
  onGoToMenu: () => void;
}

export function PosCashier({
  categories,
  menus,
  openBills,
  settings,
  onCompleteTransaction,
  onSaveOpenBill,
  onDeleteOpenBill,
  onGoToMenu,
}: PosCashierProps) {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [tableOrCustomer, setTableOrCustomer] = useState('');
  const [discountType, setDiscountType] = useState<'nominal' | 'percent'>('nominal');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [activeBillId, setActiveBillId] = useState<string | undefined>(undefined);

  // Modals & mobile cart drawer
  const [variantTarget, setVariantTarget] = useState<MenuItem | null>(null);
  const [pickedVariantId, setPickedVariantId] = useState<string>('');
  const [itemNote, setItemNote] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashReceived, setCashReceived] = useState<string>('');

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      const catMatch = selectedCat === 'all' || m.categoryId === selectedCat;
      const qMatch =
        !q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [menus, selectedCat, search]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const rawDiscount =
      discountType === 'percent'
        ? Math.round((subtotal * Math.min(100, Math.max(0, discountValue))) / 100)
        : Math.max(0, discountValue);
    const discountAmount = Math.min(subtotal, rawDiscount);
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const serviceAmount = settings.serviceEnabled
      ? Math.round((afterDiscount * settings.servicePercent) / 100)
      : 0;
    const taxAmount = settings.taxEnabled
      ? Math.round(((afterDiscount + serviceAmount) * settings.taxPercent) / 100)
      : 0;
    const total = afterDiscount + serviceAmount + taxAmount;
    const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

    return { subtotal, discountAmount, serviceAmount, taxAmount, total, itemCount };
  }, [cart, discountType, discountValue, settings]);

  const addItemToCart = (menu: MenuItem, variantName?: string, priceDelta = 0, note = '') => {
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

  const handleMenuCardClick = (menu: MenuItem) => {
    if (!menu.available) return;
    if (menu.variants.length > 0) {
      setVariantTarget(menu);
      setPickedVariantId(menu.variants[0].id);
      setItemNote('');
    } else {
      addItemToCart(menu);
    }
  };

  const confirmVariantAdd = () => {
    if (!variantTarget) return;
    const v = variantTarget.variants.find((item) => item.id === pickedVariantId);
    addItemToCart(variantTarget, v?.name, v?.priceDelta ?? 0, itemNote);
    setVariantTarget(null);
    setItemNote('');
  };

  const updateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.cartKey === cartKey ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const clearCart = () => {
    setCart([]);
    setDiscountValue(0);
    setTableOrCustomer('');
    setActiveBillId(undefined);
  };

  const handleSaveBill = () => {
    if (cart.length === 0) return;
    const label = tableOrCustomer.trim() || `Bill #${openBills.length + 1}`;
    const now = new Date().toISOString();
    const bill: OpenBill = {
      id: activeBillId ?? `bill-${Date.now()}`,
      label,
      orderType,
      items: cart,
      discountType,
      discountValue,
      createdAt: now,
      updatedAt: now,
    };
    onSaveOpenBill(bill);
    clearCart();
    setMobileCartOpen(false);
  };

  const handleLoadBill = (bill: OpenBill) => {
    setCart(bill.items);
    setOrderType(bill.orderType);
    setTableOrCustomer(bill.label);
    setDiscountType(bill.discountType);
    setDiscountValue(bill.discountValue);
    setActiveBillId(bill.id);
  };

  const openCheckoutModal = () => {
    if (cart.length === 0) return;
    setPaymentMethod('cash');
    setCashReceived(String(totals.total));
    setCheckoutOpen(true);
  };

  const numericCash = Number(cashReceived.replace(/\D/g, '')) || 0;
  const cashChange = Math.max(0, numericCash - totals.total);
  const canConfirmPayment = paymentMethod !== 'cash' || numericCash >= totals.total;

  const handleConfirmCheckout = () => {
    if (!canConfirmPayment || cart.length === 0) return;
    const now = new Date();
    const receiptSuffix = String(now.getTime()).slice(-4);
    const tx: Transaction = {
      id: `tx-${now.getTime()}`,
      receiptNo: `TM-${receiptSuffix}`,
      createdAt: now.toISOString(),
      orderType,
      tableOrCustomer: tableOrCustomer.trim() || (orderType === 'dine-in' ? 'Meja Umum' : 'Takeaway'),
      items: cart,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      serviceAmount: totals.serviceAmount,
      total: totals.total,
      paymentMethod,
      amountPaid: paymentMethod === 'cash' ? numericCash : totals.total,
      changeAmount: paymentMethod === 'cash' ? cashChange : 0,
      cashierName: settings.cashierName || 'Kasir',
    };

    onCompleteTransaction(tx, activeBillId);
    setCheckoutOpen(false);
    setMobileCartOpen(false);
    clearCart();
  };

  const renderCartPanel = () => (
    <div className="flex h-full flex-col rounded-3xl border border-[#785A3C]/16 bg-white shadow-[0_14px_38px_-16px_rgba(28,21,18,0.14)] overflow-hidden">
      {/* Cart Header */}
      <div className="border-b border-[#785A3C]/12 bg-[#FAF5EA]/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#C81D1D]" />
            <h2 className="text-sm font-extrabold text-[#1C1512]">
              Pesanan Aktif {totals.itemCount > 0 ? `(${totals.itemCount})` : ''}
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-[11px] font-bold text-[#C81D1D] hover:underline"
            >
              Kosongkan
            </button>
          )}
        </div>

        {/* Order type toggle */}
        <div className="grid grid-cols-2 rounded-full bg-white p-1 border border-[#785A3C]/15">
          {(
            [
              { id: 'dine-in', label: 'Makan di Tempat' },
              { id: 'takeaway', label: 'Bawa Pulang' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setOrderType(opt.id)}
              className={`relative rounded-full py-1.5 text-xs font-bold transition ${
                orderType === opt.id ? 'text-white' : 'text-[#68594E]'
              }`}
            >
              {orderType === opt.id && (
                <motion.span
                  layoutId="orderTypePill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#1C1512]"
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          ))}
        </div>

        <input
          type="text"
          value={tableOrCustomer}
          onChange={(e) => setTableOrCustomer(e.target.value)}
          placeholder={orderType === 'dine-in' ? 'No. Meja / Nama Pelanggan (mis. Meja 03)' : 'Nama Pemesan (mis. Kak Dito)'}
          aria-label="Nomor meja atau nama pelanggan"
          className="w-full rounded-xl border border-[#785A3C]/18 bg-white px-3 py-2 text-xs font-medium text-[#1C1512] placeholder:text-[#9B8B7E] focus:border-[#C81D1D] focus:outline-none"
        />
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[180px]">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <TigerEmblem size={54} className="opacity-75 mb-2.5" />
            <p className="text-xs font-bold text-[#1C1512]">Belum ada pesanan</p>
            <p className="mt-1 max-w-[210px] text-[11px] text-[#68594E]">
              Ketuk menu di sebelah kiri untuk menambahkan kopi atau makanan ke nota.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {cart.map((item) => (
              <motion.div
                key={item.cartKey}
                layout
                initial={{ opacity: 0, x: 14, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -14, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#785A3C]/12 bg-[#FAF5EA]/55 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#1C1512] leading-snug">{item.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#68594E]">
                    {item.variantName && (
                      <span className="rounded-md bg-white px-1.5 py-0.5 font-semibold border border-[#785A3C]/15">
                        {item.variantName}
                      </span>
                    )}
                    <span className="font-mono-num">{formatIDR(item.unitPrice)}</span>
                  </div>
                  {item.note && (
                    <p className="mt-1 text-[11px] italic text-[#B47427]">Catatan: {item.note}</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex items-center gap-1 rounded-full border border-[#785A3C]/18 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, -1)}
                      aria-label={`Kurangi ${item.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[#1C1512] hover:bg-[#FAF5EA] active:scale-90"
                    >
                      {item.qty === 1 ? <Trash2 className="h-3 w-3 text-[#C81D1D]" /> : <Minus className="h-3 w-3" />}
                    </button>
                    <span className="min-w-[20px] text-center font-mono-num text-xs font-bold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, 1)}
                      aria-label={`Tambah ${item.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1512] text-white hover:bg-[#C81D1D] active:scale-90"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="font-mono-num text-xs font-extrabold text-[#1C1512]">
                    {formatIDR(item.unitPrice * item.qty)}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Discount & Totals */}
      <div className="border-t border-[#785A3C]/14 bg-[#FAF5EA]/75 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#68594E] shrink-0">Diskon:</span>
          <div className="flex flex-1 items-center rounded-xl border border-[#785A3C]/18 bg-white px-2.5 py-1">
            <input
              type="number"
              min={0}
              value={discountValue || ''}
              onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
              placeholder="0"
              aria-label="Nominal atau persen diskon"
              className="w-full bg-transparent font-mono-num text-xs font-semibold text-[#1C1512] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setDiscountType((t) => (t === 'nominal' ? 'percent' : 'nominal'))}
              className="ml-1 rounded-lg bg-[#FAF5EA] px-2 py-0.5 text-[11px] font-bold text-[#1C1512] border border-[#785A3C]/15"
            >
              {discountType === 'nominal' ? 'Rp' : '%'}
            </button>
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#68594E]">
            <span>Subtotal</span>
            <span className="font-mono-num font-semibold">{formatIDR(totals.subtotal)}</span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Diskon</span>
              <span className="font-mono-num font-semibold">-{formatIDR(totals.discountAmount)}</span>
            </div>
          )}
          {settings.serviceEnabled && (
            <div className="flex justify-between text-[#68594E]">
              <span>Service ({settings.servicePercent}%)</span>
              <span className="font-mono-num">{formatIDR(totals.serviceAmount)}</span>
            </div>
          )}
          {settings.taxEnabled && (
            <div className="flex justify-between text-[#68594E]">
              <span>Pajak ({settings.taxPercent}%)</span>
              <span className="font-mono-num">{formatIDR(totals.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#785A3C]/15 pt-2 text-base font-extrabold text-[#1C1512]">
            <span>Total</span>
            <span className="font-mono-num text-[#C81D1D]">{formatIDR(totals.total)}</span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 pt-1">
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleSaveBill}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/22 bg-white px-3 py-2.5 text-xs font-bold text-[#1C1512] transition hover:bg-[#FAF5EA] disabled:opacity-45"
          >
            <BookmarkCheck className="h-3.5 w-3.5 text-[#B47427]" />
            <span>Simpan Bill</span>
          </button>
          <motion.button
            type="button"
            disabled={cart.length === 0}
            whileHover={cart.length > 0 ? { scale: 1.02 } : undefined}
            whileTap={cart.length > 0 ? { scale: 0.98 } : undefined}
            onClick={openCheckoutModal}
            className="col-span-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C81D1D] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A61414] disabled:opacity-45"
          >
            <Receipt className="h-4 w-4" />
            <span>Bayar Sekarang</span>
          </motion.button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 pb-20 lg:pb-6">
      {/* Left: Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {/* Search & Quick Manage */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8B7E]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kopi, matcha, roti bakar..."
              aria-label="Cari menu kasir"
              className="w-full rounded-full border border-[#785A3C]/18 bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1512] shadow-2xs placeholder:text-[#9B8B7E] focus:border-[#C81D1D] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onGoToMenu}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#785A3C]/20 bg-white px-4 py-2.5 text-xs font-bold text-[#1C1512] shadow-2xs transition hover:border-[#C81D1D]/35 hover:bg-[#FAF5EA]"
          >
            <Plus className="h-3.5 w-3.5 text-[#C81D1D]" />
            <span>Tambah / Edit Menu</span>
          </button>
        </div>

        {/* Open Bills Bar if any */}
        {openBills.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#7A6A5C]">
              Open Bill ({openBills.length}):
            </span>
            {openBills.map((bill) => (
              <div
                key={bill.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shrink-0 transition ${
                  activeBillId === bill.id
                    ? 'border-[#C81D1D] bg-[#C81D1D]/10 text-[#C81D1D]'
                    : 'border-[#785A3C]/20 bg-white text-[#1C1512]'
                }`}
              >
                <button type="button" onClick={() => handleLoadBill(bill)} className="hover:underline">
                  {bill.label} ({bill.items.reduce((s, i) => s + i.qty, 0)})
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteOpenBill(bill.id)}
                  aria-label={`Hapus open bill ${bill.label}`}
                  className="text-[#9B8B7E] hover:text-[#C81D1D]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Animated Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedCat === 'all' ? 'text-white' : 'bg-white text-[#68594E] border border-[#785A3C]/14 hover:text-[#1C1512]'
            }`}
          >
            {selectedCat === 'all' && (
              <motion.span
                layoutId="posCatPill"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[#1C1512]"
              />
            )}
            <span className="relative z-10">Semua Menu ({menus.length})</span>
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                selectedCat === cat.id
                  ? 'text-white'
                  : 'bg-white text-[#68594E] border border-[#785A3C]/14 hover:text-[#1C1512]'
              }`}
            >
              {selectedCat === cat.id && (
                <motion.span
                  layoutId="posCatPill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#C81D1D]"
                />
              )}
              <span className="relative z-10">
                {cat.emoji} {cat.name}
              </span>
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        {filteredMenus.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#785A3C]/25 bg-white/75 p-10 text-center">
            <Utensils className="mx-auto h-10 w-10 text-[#B47427]/60" />
            <h3 className="mt-3 text-sm font-bold text-[#1C1512]">Menu tidak ditemukan</h3>
            <p className="mt-1 text-xs text-[#68594E]">
              Coba kata kunci lain atau tambahkan menu baru di halaman Kelola Menu.
            </p>
            <button
              type="button"
              onClick={onGoToMenu}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Menu</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4">
            {filteredMenus.map((menu, idx) => {
              const cat = categoryMap.get(menu.categoryId);
              return (
                <motion.button
                  key={menu.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.025, 0.25) }}
                  whileHover={menu.available ? { y: -4, scale: 1.01 } : undefined}
                  whileTap={menu.available ? { scale: 0.96 } : undefined}
                  disabled={!menu.available}
                  onClick={() => handleMenuCardClick(menu)}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                    menu.available
                      ? 'border-[#785A3C]/14 bg-white shadow-[0_6px_20px_-10px_rgba(28,21,18,0.1)] hover:border-[#C81D1D]/40 hover:shadow-[0_14px_28px_-12px_rgba(200,29,29,0.2)]'
                      : 'border-stone-200 bg-stone-50/80 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="relative mb-2.5 h-28 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#FAF4E6] to-[#EFE3CE] flex items-center justify-center">
                      {menu.imageUrl ? (
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1">
                          <span className="text-3xl">{cat?.emoji || '☕'}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9B8B7E]">
                            Tjap Macan
                          </span>
                        </div>
                      )}

                      {menu.isFeatured && menu.available && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#C81D1D] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          <Sparkles className="h-2.5 w-2.5" />
                          Andalan
                        </span>
                      )}

                      {!menu.available && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-extrabold uppercase tracking-wider text-white">
                          Habis
                        </span>
                      )}
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-[#1C1512] line-clamp-2 leading-snug">
                      {menu.name}
                    </h3>
                    {menu.variants.length > 0 && (
                      <p className="mt-1 text-[10px] font-medium text-[#7A6A5C]">
                        {menu.variants.length} pilihan varian
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[#C81D1D]">
                      {formatIDR(menu.price)}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF5EA] text-[#1C1512] transition group-hover:bg-[#C81D1D] group-hover:text-white">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Desktop / iPad Landscape Cart */}
      <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
        <div className="sticky top-4 h-[calc(100vh-5.5rem)]">{renderCartPanel()}</div>
      </div>

      {/* Mobile / Portrait iPad Floating Cart Bar */}
      {totals.itemCount > 0 && (
        <div className="fixed bottom-16 left-4 right-4 z-30 lg:hidden">
          <motion.button
            type="button"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            onClick={() => setMobileCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#1C1512] px-4 py-3 text-white shadow-xl"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C81D1D] font-mono-num text-xs font-bold">
                {totals.itemCount}
              </span>
              <span className="text-xs font-bold">Lihat Keranjang</span>
            </div>
            <span className="font-mono-num text-sm font-extrabold">{formatIDR(totals.total)}</span>
          </motion.button>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      <AnimatePresence>
        {mobileCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden flex justify-end"
            onClick={() => setMobileCartOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full max-w-md bg-[#FAF5EA] p-3"
            >
              <div className="flex justify-end pb-2">
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#1C1512]"
                >
                  <X className="h-3.5 w-3.5" /> Tutup
                </button>
              </div>
              <div className="h-[calc(100%-2.5rem)]">{renderCartPanel()}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Variant & Note Picker Modal */}
      <AnimatePresence>
        {variantTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1512]/50 p-4 backdrop-blur-xs"
            onClick={() => setVariantTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-[#785A3C]/20 bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#1C1512]">{variantTarget.name}</h3>
                  <p className="text-xs text-[#68594E] mt-0.5">{variantTarget.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setVariantTarget(null)}
                  className="rounded-full p-1 text-[#68594E] hover:bg-[#FAF5EA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7A6A5C]">
                  Pilih Varian
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {variantTarget.variants.map((v) => {
                    const active = pickedVariantId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setPickedVariantId(v.id)}
                        className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                          active
                            ? 'border-[#C81D1D] bg-[#C81D1D]/8 text-[#C81D1D]'
                            : 'border-[#785A3C]/16 bg-[#FAF5EA]/50 text-[#1C1512] hover:bg-[#FAF5EA]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              active ? 'border-[#C81D1D] bg-[#C81D1D] text-white' : 'border-[#9B8B7E]'
                            }`}
                          >
                            {active && <Check className="h-2.5 w-2.5" />}
                          </span>
                          {v.name}
                        </span>
                        <span className="font-mono-num">
                          {formatIDR(variantTarget.price + v.priceDelta)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#7A6A5C]">
                  Catatan Pesanan (Opsional)
                </label>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="Mis. Es sedikit, gula terpisah..."
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-xs text-[#1C1512] focus:border-[#C81D1D] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={confirmVariantAdd}
                className="w-full rounded-full bg-[#C81D1D] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A61414]"
              >
                Tambahkan ke Pesanan
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {checkoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1512]/55 p-4 backdrop-blur-xs"
            onClick={() => setCheckoutOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-[#785A3C]/20 bg-white p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-[#1C1512]">Pembayaran Kasir</h3>
                  <p className="text-xs text-[#68594E]">
                    Total tagihan:{' '}
                    <span className="font-mono-num font-extrabold text-[#C81D1D]">
                      {formatIDR(totals.total)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="rounded-full p-1.5 text-[#68594E] hover:bg-[#FAF5EA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Payment Method Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'cash', label: 'Tunai', icon: Banknote },
                    { id: 'qris', label: 'QRIS', icon: QrCode },
                    { id: 'transfer', label: 'Transfer', icon: Sparkles },
                    { id: 'card', label: 'Kartu/EDC', icon: CreditCard },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border py-3 px-2 text-xs font-bold transition ${
                        active
                          ? 'border-[#C81D1D] bg-[#C81D1D]/10 text-[#C81D1D]'
                          : 'border-[#785A3C]/16 bg-[#FAF5EA]/50 text-[#68594E] hover:text-[#1C1512]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Method Details */}
              {paymentMethod === 'cash' ? (
                <div className="space-y-3 rounded-2xl border border-[#785A3C]/15 bg-[#FAF5EA]/60 p-4">
                  <label className="block text-xs font-bold text-[#1C1512]">
                    Uang Tunai Diterima (Rp)
                  </label>
                  <input
                    type="number"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    className="w-full rounded-xl border border-[#785A3C]/22 bg-white px-3.5 py-2.5 font-mono-num text-base font-extrabold text-[#1C1512] focus:border-[#C81D1D] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCashReceived(String(totals.total))}
                      className="rounded-full bg-[#1C1512] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Uang Pas
                    </button>
                    {[20000, 50000, 100000, 150000, 200000].map((nom) => (
                      <button
                        key={nom}
                        type="button"
                        onClick={() => setCashReceived(String(nom))}
                        className="rounded-full border border-[#785A3C]/20 bg-white px-3 py-1.5 font-mono-num text-xs font-bold text-[#1C1512] hover:bg-[#FAF5EA]"
                      >
                        {formatIDR(nom)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#785A3C]/15 pt-2.5 text-sm font-bold">
                    <span>Kembalian</span>
                    <span
                      className={`font-mono-num ${
                        numericCash >= totals.total ? 'text-emerald-700' : 'text-[#C81D1D]'
                      }`}
                    >
                      {numericCash >= totals.total
                        ? formatIDR(cashChange)
                        : `Kurang ${formatIDR(totals.total - numericCash)}`}
                    </span>
                  </div>
                </div>
              ) : paymentMethod === 'qris' ? (
                <div className="rounded-2xl border border-[#785A3C]/15 bg-[#FAF5EA]/60 p-4 text-center space-y-2.5">
                  {settings.qrisImageUrl ? (
                    <img
                      src={settings.qrisImageUrl}
                      alt="QRIS Kafe Tjap Macan"
                      className="mx-auto max-h-52 rounded-xl border border-[#785A3C]/20 bg-white p-2 object-contain"
                    />
                  ) : (
                    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl bg-white border border-[#785A3C]/18 text-[#C81D1D]">
                      <QrCode className="h-12 w-12" />
                    </div>
                  )}
                  <p className="text-xs font-semibold text-[#1C1512]">
                    {settings.qrisImageUrl
                      ? 'Minta pelanggan scan QRIS di atas senilai '
                      : 'Arahkan pelanggan scan stiker QRIS kasir senilai '}
                    <span className="font-mono-num font-extrabold text-[#C81D1D]">
                      {formatIDR(totals.total)}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#68594E]">
                    Pastikan notifikasi dana masuk muncul di aplikasi merchant QRIS sebelum klik Lunas.
                    {!settings.qrisImageUrl && ' (Kamu bisa upload foto QRIS di halaman Pengaturan.)'}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#785A3C]/15 bg-[#FAF5EA]/60 p-4 text-xs text-[#68594E]">
                  Catat pembayaran via <strong className="text-[#1C1512]">{paymentMethod === 'transfer' ? 'Transfer Bank' : 'Mesin EDC / Kartu'}</strong> sebesar{' '}
                  <strong className="font-mono-num text-[#1C1512]">{formatIDR(totals.total)}</strong>.
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="flex-1 rounded-full border border-[#785A3C]/22 bg-white py-3 text-xs font-bold text-[#1C1512]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!canConfirmPayment}
                  onClick={handleConfirmCheckout}
                  className="flex-[2] rounded-full bg-[#C81D1D] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A61414] disabled:opacity-45"
                >
                  Konfirmasi Lunas &amp; Cetak Struk
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
