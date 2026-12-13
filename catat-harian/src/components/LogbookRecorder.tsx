import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Banknote,
  Camera,
  Check,
  CheckCircle2,
  Coffee,
  Image as ImageIcon,
  Minus,
  Plus,
  Search,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  Category,
  DailyLog,
  LogCartItem,
  MenuItem,
  PaymentMethod,
  PromoConfig,
} from '../types';
import { compressImageFile, formatIDR, getTodayDateKey } from '../lib/helpers';

const CASHIERS = ['Fasya', 'Arya'] as const;
const CASHIER_STORAGE_KEY = 'tjap_macan_active_cashier';

function getInitialCashier(): string {
  try {
    const saved = localStorage.getItem(CASHIER_STORAGE_KEY);
    if (saved && (CASHIERS as readonly string[]).includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'Fasya';
}

interface LogbookRecorderProps {
  loadingMenus?: boolean;
  categories: Category[];
  menus: MenuItem[];
  promo: PromoConfig;
  recordedBy: string;
  onSaveLog: (entry: DailyLog) => Promise<void>;
  onGoToMenu: () => void;
}

export function LogbookRecorder({
  loadingMenus = false,
  categories,
  menus,
  promo,
  recordedBy,
  onSaveLog,
  onGoToMenu,
}: LogbookRecorderProps) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<LogCartItem[]>([]);
  const [cashierName, setCashierName] = useState<string>(getInitialCashier);
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [cashInput, setCashInput] = useState('');
  const [proofImageUrl, setProofImageUrl] = useState<string | undefined>(undefined);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Variant + Ice Level + Sugar Level Modal
  const [variantTarget, setVariantTarget] = useState<MenuItem | null>(null);
  const [pickedVariantId, setPickedVariantId] = useState('');
  const [iceLevel, setIceLevel] = useState<'Normal Ice' | 'Less Ice'>('Normal Ice');
  const [sugarLevel, setSugarLevel] = useState<'Normal Sugar' | 'Less Sugar'>('Normal Sugar');
  const [itemNote, setItemNote] = useState('');

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      if (selectedCat !== 'all' && m.categoryId !== selectedCat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menus, selectedCat, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [cart]
  );

  const promoActive = promo.enabled && promo.discountValue > 0;

  const discountAmount = useMemo(() => {
    if (!promoActive || subtotal <= 0) return 0;
    if (promo.discountType === 'percent') {
      const pct = Math.min(100, Math.max(0, promo.discountValue));
      return Math.round((subtotal * pct) / 100);
    }
    return Math.min(subtotal, Math.max(0, Math.round(promo.discountValue)));
  }, [promoActive, promo.discountType, promo.discountValue, subtotal]);

  const total = Math.max(0, subtotal - discountAmount);

  const getPromoDisplayPrice = (basePrice: number): number => {
    if (!promoActive) return basePrice;
    if (promo.discountType === 'percent') {
      const pct = Math.min(100, Math.max(0, promo.discountValue));
      return Math.max(0, Math.round(basePrice - (basePrice * pct) / 100));
    }
    return Math.max(0, basePrice - promo.discountValue);
  };

  const handleSelectCashier = (name: string) => {
    setCashierName(name);
    try {
      localStorage.setItem(CASHIER_STORAGE_KEY, name);
    } catch {
      // ignore
    }
  };

  const numericCash = Number(cashInput.replace(/\D/g, '')) || 0;
  const effectivePaid = paymentMethod === 'cash' ? (cashInput === '' ? total : numericCash) : total;
  const changeAmount = paymentMethod === 'cash' ? Math.max(0, effectivePaid - total) : 0;
  const cashInsufficient = paymentMethod === 'cash' && cashInput !== '' && numericCash < total;

  const addItem = (menu: MenuItem, variantName?: string, priceDelta = 0, itemNoteVal = '') => {
    const unitPrice = menu.price + priceDelta;
    const cleanNote = itemNoteVal.trim();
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
        },
      ];
    });
  };

  const handleMenuTap = (menu: MenuItem) => {
    if (!menu.available) return;
    setVariantTarget(menu);
    setPickedVariantId(menu.variants && menu.variants.length > 0 ? menu.variants[0].id : '');
    setIceLevel('Normal Ice');
    setSugarLevel('Normal Sugar');
    setItemNote('');
  };

  const confirmVariant = () => {
    if (!variantTarget) return;
    const v = variantTarget.variants?.find((x) => x.id === pickedVariantId);
    const parts: string[] = [];
    if (v?.name) parts.push(v.name);
    parts.push(iceLevel);
    parts.push(sugarLevel);
    const combinedVariant = parts.join(', ').slice(0, 78);
    addItem(variantTarget, combinedVariant, v?.priceDelta ?? 0, itemNote);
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

  const handleProofPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file, 540, 0.72);
      setProofImageUrl(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memproses foto bukti pembayaran.'
      );
    } finally {
      e.target.value = '';
      setUploadingProof(false);
    }
  };

  const handleSave = async () => {
    if (cart.length === 0 || cashInsufficient) return;
    setSaving(true);
    setError(null);
    try {
      const now = new Date();
      const entry: DailyLog = {
        id: `log-${now.getTime()}`,
        dateKey: getTodayDateKey(),
        createdAt: now.toISOString(),
        customerName: customerName.trim() || 'Pelanggan',
        cashierName,
        note: note.trim() || undefined,
        items: cart,
        subtotal,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        promoName: discountAmount > 0 ? promo.name || 'Promo' : undefined,
        total,
        paymentMethod,
        amountPaid: effectivePaid,
        changeAmount,
        proofImageUrl,
        recordedBy,
      };
      await onSaveLog(entry);
      setCart([]);
      setCustomerName('');
      setNote('');
      setCashInput('');
      setProofImageUrl(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 pb-10">
      {/* Left: Fast Menu Picker */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#937A65]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu yang dipesan customer..."
              className="w-full rounded-full border border-[#8A5624]/20 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#D97724] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onGoToMenu}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-white px-4 py-2.5 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]"
          >
            <Plus className="h-3.5 w-3.5 text-[#D97724]" />
            <span>Tambah Menu</span>
          </button>
        </div>

        {/* Active Promo Banner */}
        {promoActive && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C81D1D]/25 bg-[#C81D1D]/10 px-4 py-2.5 text-xs font-extrabold text-[#C81D1D]">
            <span className="inline-flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              <span>
                Promo Aktif: {promo.name || 'Diskon Promo'} (
                {promo.discountType === 'percent'
                  ? `${promo.discountValue}%`
                  : formatIDR(promo.discountValue)}
                )
              </span>
            </span>
            <span className="text-[11px] font-bold">Otomatis terpotong di total</span>
          </div>
        )}

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              selectedCat === 'all'
                ? 'bg-[#1D140E] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
            }`}
          >
            Semua ({menus.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                selectedCat === cat.id
                  ? 'bg-[#D97724] text-white'
                  : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Cards */}
        {loadingMenus ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl border border-[#8A5624]/14 bg-white p-3.5 space-y-3"
              >
                <div className="h-4 w-3/4 rounded-full skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
                <div className="h-5 w-20 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : filteredMenus.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#8A5624]/25 bg-white p-10 text-center space-y-2">
            <Coffee className="mx-auto h-9 w-9 text-[#D97724]/60" />
            <p className="text-sm font-extrabold text-[#1D140E]">Belum ada menu cocok</p>
            <button
              type="button"
              onClick={onGoToMenu}
              className="rounded-full bg-[#D97724] px-4 py-2 text-xs font-extrabold text-white"
            >
              Kelola / Tambah Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {filteredMenus.map((menu) => (
              <button
                key={menu.id}
                type="button"
                disabled={!menu.available}
                onClick={() => handleMenuTap(menu)}
                className={`card-hover flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                  menu.available
                    ? 'border-[#8A5624]/16 bg-white shadow-sm hover:border-[#D97724] active:scale-[0.98]'
                    : 'border-stone-200 bg-stone-50 opacity-55 cursor-not-allowed'
                }`}
              >
                <div>
                  <h3 className="text-sm font-extrabold text-[#1D140E] leading-snug line-clamp-2">
                    {menu.name}
                  </h3>
                  {menu.variants && menu.variants.length > 0 && (
                    <p className="mt-1 text-[10px] font-semibold text-[#624D3C]">
                      {menu.variants.length} varian
                    </p>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    {promoActive && promo.discountType === 'percent' ? (
                      <div className="flex flex-col">
                        <span className="font-num text-[10px] font-semibold text-[#937A65] line-through">
                          {formatIDR(menu.price)}
                        </span>
                        <span className="font-num text-sm font-extrabold text-[#C81D1D]">
                          {formatIDR(getPromoDisplayPrice(menu.price))}
                        </span>
                      </div>
                    ) : (
                      <span className="font-num text-sm font-extrabold text-[#C81D1D]">
                        {formatIDR(menu.price)}
                      </span>
                    )}
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF2E2] text-[#1D140E]">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Cashier Recording Form */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-3xl border border-[#8A5624]/20 bg-white shadow-md overflow-hidden">
          <div className="bg-[#1D140E] px-5 py-3.5 text-white flex items-center justify-between">
            <h2 className="text-sm font-extrabold">Catat Pesanan Customer</h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  setCashInput('');
                  setProofImageUrl(undefined);
                }}
                className="text-[11px] font-bold text-[#ECA036] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Items List */}
            {cart.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#8A5624]/20 bg-[#FAF2E2]/55 py-7 text-center text-xs text-[#624D3C]">
                Ketuk menu di sebelah kiri untuk menjumlahkan pesanan customer.
              </div>
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {cart.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF2E2]/70 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#1D140E] truncate">
                        {item.name}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </p>
                      <p className="font-num text-[11px] text-[#624D3C]">
                        {formatIDR(item.unitPrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.cartKey, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white border border-[#8A5624]/20"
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
                    <span className="min-w-[76px] text-right font-num text-xs font-extrabold text-[#1D140E]">
                      {formatIDR(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Kasir Selector (Fasya / Arya) */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#8A5624]/16 bg-[#FAF2E2]/55 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#624D3C]">
                <UserCheck className="h-3.5 w-3.5 text-[#D97724]" />
                <span>Kasir Bertugas</span>
              </span>
              <div className="inline-flex gap-1.5">
                {CASHIERS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleSelectCashier(name)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                      cashierName === name
                        ? 'bg-[#1D140E] text-white'
                        : 'border border-[#8A5624]/20 bg-white text-[#624D3C]'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Total Display */}
            <div className="rounded-2xl bg-[#FAF2E2] px-4 py-3 space-y-1">
              {discountAmount > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs text-[#624D3C]">
                    <span className="font-semibold">Subtotal</span>
                    <span className="font-num font-bold line-through">{formatIDR(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-emerald-700">
                    <span className="font-bold">Diskon ({promo.name || 'Promo'})</span>
                    <span className="font-num font-extrabold">-{formatIDR(discountAmount)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#624D3C]">
                  Total Tagihan
                </span>
                <span className="font-num text-2xl font-extrabold text-[#C81D1D]">
                  {formatIDR(total)}
                </span>
              </div>
            </div>

            {/* Customer Name & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama customer (opsional)"
                className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/40 px-3 py-2 text-xs font-semibold focus:border-[#D97724] focus:outline-none"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (opsional)"
                className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/40 px-3 py-2 text-xs font-semibold focus:border-[#D97724] focus:outline-none"
              />
            </div>

            {/* Payment Method Toggle: TRANSFER vs TUNAI */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
                Metode Pembayaran
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('transfer')}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2.5 text-xs font-extrabold transition ${
                    paymentMethod === 'transfer'
                      ? 'border-[#D97724] bg-[#D97724]/12 text-[#B55B10]'
                      : 'border-[#8A5624]/16 bg-white text-[#624D3C]'
                  }`}
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>TRANSFER</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2.5 text-xs font-extrabold transition ${
                    paymentMethod === 'cash'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-[#8A5624]/16 bg-white text-[#624D3C]'
                  }`}
                >
                  <Banknote className="h-4 w-4" />
                  <span>TUNAI</span>
                </button>
              </div>
            </div>

            {/* Cash Input & Live Change Calculator */}
            {paymentMethod === 'cash' && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
                <label className="block text-xs font-extrabold text-[#1D140E]">
                  Uang Tunai Diterima (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  placeholder={total > 0 ? String(total) : '0'}
                  className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2 font-num text-lg font-extrabold text-[#1D140E] focus:border-emerald-600 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCashInput(String(total))}
                    className="rounded-full bg-[#1D140E] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Uang Pas
                  </button>
                  {[20000, 50000, 100000, 150000, 200000].map((nom) => (
                    <button
                      key={nom}
                      type="button"
                      onClick={() => setCashInput(String(nom))}
                      className="rounded-full border border-emerald-300 bg-white px-2.5 py-1 font-num text-[11px] font-bold text-[#1D140E]"
                    >
                      {formatIDR(nom)}
                    </button>
                  ))}
                </div>
                <div
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 ${
                    cashInsufficient
                      ? 'bg-red-100 text-[#C81D1D]'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  <span className="text-xs font-extrabold uppercase">
                    {cashInsufficient ? 'Uang Kurang' : 'Uang Kembalian'}
                  </span>
                  <span className="font-num text-xl font-extrabold">
                    {cashInsufficient ? formatIDR(total - numericCash) : formatIDR(changeAmount)}
                  </span>
                </div>
              </div>
            )}

            {/* Proof of Payment Photo Upload / Camera */}
            <div className="rounded-2xl border border-[#8A5624]/18 bg-[#FAF2E2]/55 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1D140E]">
                  Foto Bukti Pembayaran ({paymentMethod === 'transfer' ? 'Transfer' : 'Tunai'})
                </span>
                {proofImageUrl && (
                  <button
                    type="button"
                    onClick={() => setProofImageUrl(undefined)}
                    className="text-[11px] font-bold text-[#C81D1D] hover:underline"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>

              {proofImageUrl ? (
                <img
                  src={proofImageUrl}
                  alt="Preview bukti pembayaran"
                  className="mx-auto max-h-40 rounded-xl border border-[#8A5624]/20 bg-white object-contain"
                />
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#8A5624]/25 bg-white py-3.5 px-2 text-center hover:border-[#D97724]">
                      <Camera className="h-5 w-5 text-[#D97724]" />
                      <span className="text-[11px] font-extrabold text-[#1D140E]">
                        {uploadingProof ? 'Memproses...' : 'Kamera Langsung'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleProofPick}
                        className="hidden"
                      />
                    </label>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#8A5624]/25 bg-white py-3.5 px-2 text-center hover:border-[#D97724]">
                      <ImageIcon className="h-5 w-5 text-[#C81D1D]" />
                      <span className="text-[11px] font-extrabold text-[#1D140E]">
                        {uploadingProof ? 'Memproses...' : 'Pilih dari Galeri'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProofPick}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-center text-[10px] text-[#624D3C]">
                    Jika kamera tablet menghasilkan gambar hijau, foto dulu lewat aplikasi Kamera
                    lalu pilih lewat <strong>Pilih dari Galeri</strong>.
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-[#C81D1D]">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={cart.length === 0 || cashInsufficient || saving}
              onClick={handleSave}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C81D1D] py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#A61414] disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Catatan Transaksi'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Variant Picker Modal */}
      {variantTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setVariantTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1D140E]">{variantTarget.name}</h3>
              <button
                type="button"
                onClick={() => setVariantTarget(null)}
                className="rounded-full p-1 text-[#624D3C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {variantTarget.variants && variantTarget.variants.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
                  Varian
                </p>
                <div className="space-y-2">
                  {variantTarget.variants.map((v) => {
                    const active = pickedVariantId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setPickedVariantId(v.id)}
                        className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold ${
                          active
                            ? 'border-[#D97724] bg-[#D97724]/10 text-[#B55B10]'
                            : 'border-[#8A5624]/18 bg-[#FAF2E2]/50 text-[#1D140E]'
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
                        <span className="font-num">
                          {formatIDR(variantTarget.price + v.priceDelta)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ice Level: Normal Ice vs Less Ice */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
                Takaran Es
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['Normal Ice', 'Less Ice'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setIceLevel(opt)}
                    className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                      iceLevel === opt
                        ? 'border-[#1D140E] bg-[#1D140E] text-white'
                        : 'border-[#8A5624]/18 bg-[#FAF2E2]/50 text-[#1D140E]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Sugar / Syrup Level: Normal Sugar vs Less Sugar */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
                Takaran Gula / Sirup
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['Normal Sugar', 'Less Sugar'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSugarLevel(opt)}
                    className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                      sugarLevel === opt
                        ? 'border-[#D97724] bg-[#D97724] text-white'
                        : 'border-[#8A5624]/18 bg-[#FAF2E2]/50 text-[#1D140E]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
              placeholder="Catatan item (opsional)"
              className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3.5 py-2 text-xs"
            />

            <button
              type="button"
              onClick={confirmVariant}
              className="w-full rounded-full bg-[#D97724] py-3 text-xs font-extrabold text-white"
            >
              Tambahkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
