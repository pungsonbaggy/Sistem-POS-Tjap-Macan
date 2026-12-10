import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellRing,
  CheckCircle2,
  Coffee,
  Globe,
  Home,
  LayoutDashboard,
  Lock,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Tablet,
} from 'lucide-react';
import type {
  AppEntryMode,
  CartItem,
  Category,
  KioskOrder,
  MenuItem,
  NavTab,
  OpenBill,
  OrderType,
  PosDatabaseSnapshot,
  StoreSettings,
  Transaction,
} from './types/pos';
import {
  createInitialSnapshot,
  formatIDR,
  loadSnapshot,
  saveSnapshot,
} from './lib/storage';
import { broadcastPosUpdate, playOrderChime, subscribePosUpdates } from './lib/sync';
import { BrandBadge, TigerEmblem } from './components/TigerEmblem';
import tjapMacanLogo from './assets/tjap-macan-logo.jpg';
import { TabSkeleton } from './components/Skeletons';
import { ReceiptModal } from './components/ReceiptModal';
import { WelcomeHero } from './pages/WelcomeHero';
import { DashboardOverview } from './pages/DashboardOverview';
import { PosCashier } from './pages/PosCashier';
import { KioskQueuePage } from './pages/KioskQueuePage';
import { MenuManager } from './pages/MenuManager';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { PublicMenuDisplay } from './pages/PublicMenuDisplay';
import { SelfOrderKiosk } from './pages/SelfOrderKiosk';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'pos', label: 'Mesin Kasir', icon: ShoppingBag },
  { id: 'kiosk-queue', label: 'Antrean Kiosk', icon: Tablet },
  { id: 'menu', label: 'Kelola Menu', icon: Coffee },
  { id: 'reports', label: 'Laporan', icon: Receipt },
  { id: 'ig-display', label: 'Katalog IG', icon: Globe },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

function detectEntryMode(): AppEntryMode {
  if (typeof window === 'undefined') return 'admin';
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const view = params.get('view');
  if (mode === 'kiosk' || window.location.hash === '#kiosk') return 'kiosk';
  if (mode === 'katalog' || view === 'katalog' || window.location.hash === '#katalog') {
    return 'katalog';
  }
  return 'admin';
}

export function App() {
  const [entryMode, setEntryMode] = useState<AppEntryMode>(() => detectEntryMode());
  const [snapshot, setSnapshot] = useState<PosDatabaseSnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [tabLoading, setTabLoading] = useState(false);
  const [activeCashier, setActiveCashier] = useState<string>('');
  const [receiptTarget, setReceiptTarget] = useState<{ tx: Transaction; justPaid: boolean } | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  // Optional Cashier PIN Gate
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  useEffect(() => {
    let mounted = true;
    loadSnapshot().then((data) => {
      if (mounted) {
        setSnapshot(data);
        setActiveCashier((cur) => cur || data.settings.cashierName || 'Kasir Utama');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Subscribe to real-time 2-tab BroadcastChannel updates (Kiosk <-> Admin Kasir)
  useEffect(() => {
    return subscribePosUpdates((env) => {
      setSnapshot(env.snapshot);
      if (env.type === 'NEW_KIOSK_ORDER' && entryMode === 'admin') {
        playOrderChime();
        const methodTxt = env.paymentMethod === 'cash' ? 'TUNAI' : 'QRIS';
        showToast(
          `Pesanan Kiosk #${env.queueNo ?? ''} masuk (${methodTxt} ${formatIDR(env.total ?? 0)})!`
        );
      }
    });
  }, [entryMode]);

  const commitSnapshot = (
    updater: (prev: PosDatabaseSnapshot) => PosDatabaseSnapshot,
    broadcastMeta?: {
      type?: 'SNAPSHOT_UPDATED' | 'NEW_KIOSK_ORDER';
      queueNo?: string;
      paymentMethod?: 'cash' | 'qris';
      total?: number;
    }
  ) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void saveSnapshot(next);
      broadcastPosUpdate(next, broadcastMeta);
      return next;
    });
  };

  const pendingKioskOrders = useMemo(
    () =>
      (snapshot?.kioskOrders ?? []).filter(
        (o) => o.status === 'waiting_cash' || o.status === 'waiting_qris'
      ),
    [snapshot]
  );

  const navigateTo = (tab: NavTab) => {
    if (tab === activeTab) return;
    setTabLoading(true);
    setActiveTab(tab);
    setTimeout(() => setTabLoading(false), 160);
  };

  const handleCompleteTransaction = (tx: Transaction, resolvedBillId?: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      openBills: resolvedBillId
        ? prev.openBills.filter((b) => b.id !== resolvedBillId)
        : prev.openBills,
    }));
    setReceiptTarget({ tx, justPaid: true });
    showToast(`Transaksi ${tx.receiptNo} berhasil dicatat!`);
  };

  // Customer submits an order from Self-Ordering Kiosk (?mode=kiosk)
  const handleSubmitKioskOrder = (draft: {
    orderType: OrderType;
    customerName: string;
    tableNo?: string;
    items: CartItem[];
    subtotal: number;
    taxAmount: number;
    serviceAmount: number;
    total: number;
    paymentMethod: 'cash' | 'qris';
  }): KioskOrder => {
    const nextNum = (snapshot?.queueCounter ?? 1) + 1;
    const queueNo = `A${String(nextNum).padStart(2, '0')}`;
    const order: KioskOrder = {
      id: `kiosk-${Date.now()}`,
      queueNo,
      createdAt: new Date().toISOString(),
      orderType: draft.orderType,
      customerName: draft.customerName,
      tableNo: draft.tableNo,
      items: draft.items,
      subtotal: draft.subtotal,
      taxAmount: draft.taxAmount,
      serviceAmount: draft.serviceAmount,
      total: draft.total,
      paymentMethod: draft.paymentMethod,
      status: draft.paymentMethod === 'cash' ? 'waiting_cash' : 'waiting_qris',
    };

    commitSnapshot(
      (prev) => ({
        ...prev,
        queueCounter: nextNum,
        kioskOrders: [order, ...prev.kioskOrders],
      }),
      {
        type: 'NEW_KIOSK_ORDER',
        queueNo,
        paymentMethod: draft.paymentMethod,
        total: draft.total,
      }
    );

    return order;
  };

  // Admin confirms Cash payment from Kiosk Queue with instant change + receipt
  const handleConfirmKioskCash = (order: KioskOrder, amountPaid: number, cashierName: string) => {
    const now = new Date();
    const receiptNo = `TM-${String(now.getTime()).slice(-4)}`;
    const changeAmount = Math.max(0, amountPaid - order.total);

    const tx: Transaction = {
      id: `tx-${now.getTime()}`,
      receiptNo,
      createdAt: now.toISOString(),
      orderType: order.orderType,
      tableOrCustomer: order.tableNo
        ? `${order.customerName} (Meja ${order.tableNo})`
        : order.customerName,
      items: order.items,
      subtotal: order.subtotal,
      discountAmount: 0,
      taxAmount: order.taxAmount,
      serviceAmount: order.serviceAmount,
      total: order.total,
      paymentMethod: 'cash',
      amountPaid,
      changeAmount,
      cashierName,
      source: 'kiosk',
      queueNo: order.queueNo,
    };

    commitSnapshot((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      kioskOrders: prev.kioskOrders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'paid',
              handledByCashier: cashierName,
              receiptNo,
              amountPaid,
              changeAmount,
            }
          : o
      ),
    }));

    setReceiptTarget({ tx, justPaid: true });
    showToast(`Kiosk #${order.queueNo} LUNAS • Kembalian ${formatIDR(changeAmount)}`);
  };

  // Admin confirms QRIS payment from Kiosk Queue
  const handleConfirmKioskQris = (order: KioskOrder, cashierName: string) => {
    const now = new Date();
    const receiptNo = `TM-${String(now.getTime()).slice(-4)}`;

    const tx: Transaction = {
      id: `tx-${now.getTime()}`,
      receiptNo,
      createdAt: now.toISOString(),
      orderType: order.orderType,
      tableOrCustomer: order.tableNo
        ? `${order.customerName} (Meja ${order.tableNo})`
        : order.customerName,
      items: order.items,
      subtotal: order.subtotal,
      discountAmount: 0,
      taxAmount: order.taxAmount,
      serviceAmount: order.serviceAmount,
      total: order.total,
      paymentMethod: 'qris',
      amountPaid: order.total,
      changeAmount: 0,
      cashierName,
      source: 'kiosk',
      queueNo: order.queueNo,
    };

    commitSnapshot((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      kioskOrders: prev.kioskOrders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'paid',
              handledByCashier: cashierName,
              receiptNo,
              amountPaid: order.total,
              changeAmount: 0,
            }
          : o
      ),
    }));

    setReceiptTarget({ tx, justPaid: true });
    showToast(`QRIS Kiosk #${order.queueNo} dikonfirmasi lunas!`);
  };

  const handleCancelKioskOrder = (orderId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      kioskOrders: prev.kioskOrders.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelled' } : o
      ),
    }));
    showToast('Pesanan Kiosk dibatalkan');
  };

  const handleMarkKioskCompleted = (orderId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      kioskOrders: prev.kioskOrders.map((o) =>
        o.id === orderId ? { ...o, status: 'completed' } : o
      ),
    }));
    showToast('Pesanan ditandai selesai disajikan');
  };

  const handleSaveOpenBill = (bill: OpenBill) => {
    commitSnapshot((prev) => {
      const exists = prev.openBills.some((b) => b.id === bill.id);
      return {
        ...prev,
        openBills: exists
          ? prev.openBills.map((b) => (b.id === bill.id ? bill : b))
          : [bill, ...prev.openBills],
      };
    });
    showToast(`Open Bill "${bill.label}" disimpan`);
  };

  const handleDeleteOpenBill = (billId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      openBills: prev.openBills.filter((b) => b.id !== billId),
    }));
  };

  const handleSaveMenu = (menu: MenuItem) => {
    commitSnapshot((prev) => {
      const exists = prev.menus.some((m) => m.id === menu.id);
      return {
        ...prev,
        menus: exists
          ? prev.menus.map((m) => (m.id === menu.id ? menu : m))
          : [menu, ...prev.menus],
      };
    });
    showToast(`Menu "${menu.name}" tersimpan`);
  };

  const handleDeleteMenu = (menuId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      menus: prev.menus.filter((m) => m.id !== menuId),
    }));
    showToast('Menu dihapus');
  };

  const handleToggleAvailability = (menuId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      menus: prev.menus.map((m) => (m.id === menuId ? { ...m, available: !m.available } : m)),
    }));
  };

  const handleAddCategory = (cat: Category) => {
    commitSnapshot((prev) => ({
      ...prev,
      categories: [...prev.categories, cat],
    }));
    showToast(`Kategori "${cat.name}" ditambahkan`);
  };

  const handleDeleteCategory = (catId: string) => {
    commitSnapshot((prev) => {
      const remaining = prev.categories.filter((c) => c.id !== catId);
      const fallbackId = remaining[0]?.id ?? '';
      return {
        ...prev,
        categories: remaining,
        menus: prev.menus.map((m) =>
          m.categoryId === catId ? { ...m, categoryId: fallbackId } : m
        ),
      };
    });
  };

  const handleDeleteTransaction = (txId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
    showToast('Transaksi dihapus dari riwayat');
  };

  const handleUpdateSettings = (nextSettings: StoreSettings) => {
    commitSnapshot((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    if (nextSettings.cashierName) {
      setActiveCashier(nextSettings.cashierName);
    }
    showToast('Pengaturan kafe diperbarui');
  };

  const handleImportSnapshot = (imported: PosDatabaseSnapshot) => {
    setSnapshot(imported);
    void saveSnapshot(imported);
    broadcastPosUpdate(imported);
    showToast('Backup database berhasil dipulihkan!');
  };

  const handleClearTransactions = () => {
    commitSnapshot((prev) => ({
      ...prev,
      transactions: [],
      openBills: [],
      kioskOrders: [],
    }));
    showToast('Riwayat transaksi & antrean dikosongkan');
  };

  const handleResetDemo = () => {
    const fresh = createInitialSnapshot();
    setSnapshot(fresh);
    void saveSnapshot(fresh);
    broadcastPosUpdate(fresh);
    showToast('Data demo berhasil direset');
  };

  // ENTRY MODE 1: Standalone Customer Self-Ordering Kiosk (?mode=kiosk)
  if (entryMode === 'kiosk') {
    if (!snapshot) {
      return (
        <div className="min-h-screen bg-tjap-grid p-6">
          <TabSkeleton tab="pos" />
        </div>
      );
    }
    return (
      <SelfOrderKiosk
        categories={snapshot.categories}
        menus={snapshot.menus}
        kioskOrders={snapshot.kioskOrders}
        settings={snapshot.settings}
        onSubmitKioskOrder={handleSubmitKioskOrder}
      />
    );
  }

  // ENTRY MODE 2: Standalone Public Instagram Bio Catalog (?view=katalog)
  if (entryMode === 'katalog') {
    return (
      <div className="min-h-screen bg-tjap-grid text-[#1D140E]">
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          {!snapshot ? (
            <TabSkeleton tab="menu" />
          ) : (
            <PublicMenuDisplay
              categories={snapshot.categories}
              menus={snapshot.menus}
              settings={snapshot.settings}
              isStandalonePublic
            />
          )}
        </main>
      </div>
    );
  }

  // ENTRY MODE 3: Optional Admin Cashier PIN Lock
  const needsPin =
    Boolean(snapshot?.settings.cashierPinEnabled) &&
    Boolean(snapshot?.settings.cashierPin) &&
    !pinUnlocked;

  if (snapshot && needsPin) {
    const handleUnlock = (e: React.FormEvent) => {
      e.preventDefault();
      if (pinInput === snapshot.settings.cashierPin) {
        setPinUnlocked(true);
        setPinError(false);
        setPinInput('');
      } else {
        setPinError(true);
      }
    };

    return (
      <div className="min-h-screen bg-leopard-motif flex items-center justify-center p-4">
        <motion.form
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          onSubmit={handleUnlock}
          className="w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#1D140E]/15 bg-[#FFFDF8] shadow-2xl p-6 text-center space-y-4"
        >
          <img
            src={tjapMacanLogo}
            alt="Logo Tjap Macan"
            className="mx-auto h-20 w-20 rounded-2xl object-cover border-2 border-[#D97724]/45 shadow-xs"
          />
          <div>
            <h1 className="text-lg font-extrabold text-[#1D140E]">Mode Admin Kasir Terkunci</h1>
            <p className="text-xs text-[#624D3C] mt-1">
              Masukkan PIN kasir untuk membuka mesin kasir &amp; dashboard omzet.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            placeholder="••••"
            autoFocus
            className="w-full rounded-2xl border border-[#8A5624]/25 bg-[#FAF2E2] px-4 py-3 text-center font-num text-xl font-extrabold tracking-[0.4em] focus:border-[#D97724] focus:outline-none"
          />
          {pinError && <p className="text-xs font-bold text-[#C81D1D]">PIN salah, coba lagi.</p>}
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C81D1D] py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
          >
            <Lock className="h-4 w-4" />
            <span>Buka Mode Admin</span>
          </button>
          <div className="flex items-center justify-center gap-4 pt-1 text-xs font-bold text-[#624D3C]">
            <button type="button" onClick={() => setEntryMode('kiosk')} className="hover:text-[#D97724] underline">
              Buka Kiosk Customer
            </button>
            <button type="button" onClick={() => setEntryMode('katalog')} className="hover:text-[#D97724] underline">
              Katalog IG
            </button>
          </div>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-tjap-grid text-[#1D140E] flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop & iPad Landscape) with Authentic Leopard Crown */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#8A5624]/16 bg-[#FFFDF8]/95 backdrop-blur-md">
        <div className="bg-leopard-motif p-3 border-b border-[#8A5624]/18">
          <div className="rounded-2xl bg-[#FFFDF8]/95 p-3 shadow-xs backdrop-blur-xs">
            <BrandBadge />
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount = item.id === 'kiosk-queue' ? pendingKioskOrders.length : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'text-[#1D140E]'
                    : 'text-[#624D3C] hover:text-[#1D140E] hover:bg-[#FAF2E2]/80'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-[#FAF2E2] border border-[#D97724]/30 shadow-2xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      active ? 'bg-[#D97724] text-white' : 'bg-[#FAF2E2] text-[#624D3C]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span className="relative z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C81D1D] px-1.5 font-num text-[10px] font-extrabold text-white animate-pulse">
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Leopard Heritage Footer Card */}
        <div className="p-3.5">
          <div className="rounded-2xl border border-[#D97724]/25 bg-leopard-subtle p-3 space-y-2.5">
            <div className="rounded-xl bg-white/90 p-2.5 flex items-center gap-2.5">
              <TigerEmblem size={32} />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1D140E] truncate">
                  {activeCashier || 'Kasir Utama'}
                </p>
                <p className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" /> Admin Kasir Aktif
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('pos')}
              className="w-full rounded-full bg-[#C81D1D] py-2 text-[11px] font-extrabold text-white transition hover:bg-[#A61414]"
            >
              Buka Mesin Kasir
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Tablet Bar */}
        <header className="sticky top-0 z-30 border-b border-[#8A5624]/15 bg-[#FFFDF8]/95 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between px-4 py-2.5">
            <BrandBadge />
            <div className="flex items-center gap-2">
              {pendingKioskOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigateTo('kiosk-queue')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#C81D1D] px-3 py-1.5 text-xs font-extrabold text-white animate-pulse"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span>{pendingKioskOrders.length}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('pos')}
                className="rounded-full bg-[#D97724] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs"
              >
                Kasir
              </button>
            </div>
          </div>
        </header>

        {/* Global Real-Time Kiosk Order Alert Banner in Admin */}
        <AnimatePresence>
          {pendingKioskOrders.length > 0 && activeTab !== 'kiosk-queue' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-[#C81D1D] text-white"
            >
              <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
                <div className="flex items-center gap-2.5 text-xs font-extrabold">
                  <BellRing className="h-4 w-4 animate-bounce shrink-0" />
                  <span>
                    {pendingKioskOrders.length} Pesanan Self-Ordering Kiosk menunggu pembayaran (
                    #{pendingKioskOrders[0].queueNo} •{' '}
                    {pendingKioskOrders[0].paymentMethod === 'cash' ? 'TUNAI' : 'QRIS'}{' '}
                    {formatIDR(pendingKioskOrders[0].total)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('kiosk-queue')}
                  className="rounded-full bg-white px-4 py-1 text-xs font-extrabold text-[#C81D1D] shadow-xs hover:bg-[#FAF2E2]"
                >
                  Terima &amp; Hitung Kembalian →
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {!snapshot || tabLoading ? (
            <TabSkeleton tab={activeTab} />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeTab === 'home' && (
                  <WelcomeHero
                    settings={snapshot.settings}
                    menuCount={snapshot.menus.length}
                    transactions={snapshot.transactions}
                    onNavigate={navigateTo}
                  />
                )}

                {activeTab === 'dashboard' && (
                  <DashboardOverview
                    transactions={snapshot.transactions}
                    menus={snapshot.menus}
                    openBills={snapshot.openBills}
                    kioskOrders={snapshot.kioskOrders}
                    settings={snapshot.settings}
                    onNavigate={navigateTo}
                    onInspectReceipt={(tx) => setReceiptTarget({ tx, justPaid: false })}
                  />
                )}

                {activeTab === 'pos' && (
                  <PosCashier
                    categories={snapshot.categories}
                    menus={snapshot.menus}
                    openBills={snapshot.openBills}
                    settings={snapshot.settings}
                    activeCashier={activeCashier}
                    onChangeActiveCashier={setActiveCashier}
                    onCompleteTransaction={handleCompleteTransaction}
                    onSaveOpenBill={handleSaveOpenBill}
                    onDeleteOpenBill={handleDeleteOpenBill}
                    onGoToMenu={() => navigateTo('menu')}
                  />
                )}

                {activeTab === 'kiosk-queue' && (
                  <KioskQueuePage
                    kioskOrders={snapshot.kioskOrders}
                    activeCashier={activeCashier}
                    settings={snapshot.settings}
                    onChangeActiveCashier={setActiveCashier}
                    onConfirmCashPayment={handleConfirmKioskCash}
                    onConfirmQrisPayment={handleConfirmKioskQris}
                    onCancelOrder={handleCancelKioskOrder}
                    onMarkCompleted={handleMarkKioskCompleted}
                  />
                )}

                {activeTab === 'menu' && (
                  <MenuManager
                    categories={snapshot.categories}
                    menus={snapshot.menus}
                    onSaveMenu={handleSaveMenu}
                    onDeleteMenu={handleDeleteMenu}
                    onToggleAvailability={handleToggleAvailability}
                    onAddCategory={handleAddCategory}
                    onDeleteCategory={handleDeleteCategory}
                  />
                )}

                {activeTab === 'reports' && (
                  <ReportsPage
                    transactions={snapshot.transactions}
                    onInspectReceipt={(tx) => setReceiptTarget({ tx, justPaid: false })}
                    onDeleteTransaction={handleDeleteTransaction}
                  />
                )}

                {activeTab === 'ig-display' && (
                  <PublicMenuDisplay
                    categories={snapshot.categories}
                    menus={snapshot.menus}
                    settings={snapshot.settings}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsPage
                    settings={snapshot.settings}
                    snapshot={snapshot}
                    onUpdateSettings={handleUpdateSettings}
                    onImportSnapshot={handleImportSnapshot}
                    onClearTransactions={handleClearTransactions}
                    onResetDemo={handleResetDemo}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Bottom Mobile/iPad Portrait Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#8A5624]/16 bg-[#FFFDF8]/96 px-1 py-1.5 backdrop-blur-md lg:hidden overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badgeCount = item.id === 'kiosk-queue' ? pendingKioskOrders.length : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`relative flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-extrabold transition ${
                active ? 'text-[#D97724]' : 'text-[#624D3C]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {badgeCount > 0 && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C81D1D] px-1 text-[9px] text-white">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Receipt Modal */}
      {snapshot && receiptTarget && (
        <ReceiptModal
          transaction={receiptTarget.tx}
          settings={snapshot.settings}
          justPaid={receiptTarget.justPaid}
          onClose={() => setReceiptTarget(null)}
        />
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            className="fixed bottom-20 lg:bottom-6 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#1D140E] px-4 py-2.5 text-xs font-extrabold text-white shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 text-[#ECA036]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
