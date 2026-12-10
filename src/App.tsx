import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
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
} from 'lucide-react';
import type {
  Category,
  MenuItem,
  NavTab,
  OpenBill,
  PosDatabaseSnapshot,
  StoreSettings,
  Transaction,
} from './types/pos';
import {
  createInitialSnapshot,
  loadSnapshot,
  saveSnapshot,
} from './lib/storage';
import { BrandBadge, TigerEmblem } from './components/TigerEmblem';
import tjapMacanLogo from './assets/tjap-macan-logo.jpg';
import { TabSkeleton } from './components/Skeletons';
import { ReceiptModal } from './components/ReceiptModal';
import { WelcomeHero } from './pages/WelcomeHero';
import { DashboardOverview } from './pages/DashboardOverview';
import { PosCashier } from './pages/PosCashier';
import { MenuManager } from './pages/MenuManager';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { PublicMenuDisplay } from './pages/PublicMenuDisplay';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'pos', label: 'Mesin Kasir', icon: ShoppingBag },
  { id: 'menu', label: 'Kelola Menu', icon: Coffee },
  { id: 'reports', label: 'Laporan', icon: Receipt },
  { id: 'ig-display', label: 'Katalog IG', icon: Globe },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

function isPublicKatalogUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('view') === 'katalog' || window.location.hash === '#katalog';
}

export function App() {
  const [snapshot, setSnapshot] = useState<PosDatabaseSnapshot | null>(null);
  const [standalonePublic, setStandalonePublic] = useState<boolean>(() => isPublicKatalogUrl());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [tabLoading, setTabLoading] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<{ tx: Transaction; justPaid: boolean } | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  // Optional Cashier PIN Gate
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadSnapshot().then((data) => {
      if (mounted) setSnapshot(data);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const commitSnapshot = (updater: (prev: PosDatabaseSnapshot) => PosDatabaseSnapshot) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void saveSnapshot(next);
      return next;
    });
  };

  const navigateTo = (tab: NavTab) => {
    if (tab === activeTab) return;
    setTabLoading(true);
    setActiveTab(tab);
    setTimeout(() => setTabLoading(false), 180);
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
      menus: prev.menus.map((m) =>
        m.id === menuId ? { ...m, available: !m.available } : m
      ),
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
    showToast('Pengaturan kafe diperbarui');
  };

  const handleImportSnapshot = (imported: PosDatabaseSnapshot) => {
    setSnapshot(imported);
    void saveSnapshot(imported);
    showToast('Backup database berhasil dipulihkan!');
  };

  const handleClearTransactions = () => {
    commitSnapshot((prev) => ({
      ...prev,
      transactions: [],
      openBills: [],
    }));
    showToast('Riwayat transaksi dikosongkan');
  };

  const handleResetDemo = () => {
    const fresh = createInitialSnapshot();
    setSnapshot(fresh);
    void saveSnapshot(fresh);
    showToast('Data demo berhasil direset');
  };

  // Standalone Public Display Mode (?view=katalog) for Instagram Bio Link
  if (standalonePublic) {
    return (
      <div className="min-h-screen bg-tjap-grid text-[#1A1412]">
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

  // Optional Cashier PIN Gate when enabled in Settings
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
      <div className="min-h-screen bg-tjap-grid flex items-center justify-center p-4">
        <motion.form
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          onSubmit={handleUnlock}
          className="w-full max-w-sm overflow-hidden rounded-3xl border border-[#785A3C]/20 bg-white shadow-2xl"
        >
          <div className="h-3 bg-leopard-motif border-b border-[#785A3C]/14" />
          <div className="p-6 text-center space-y-4">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="mx-auto h-20 w-20 rounded-2xl object-cover border border-[#C81D1D]/30 shadow-xs"
            />
            <div>
              <h1 className="text-lg font-extrabold text-[#1A1412]">Mode Kasir Terkunci</h1>
              <p className="text-xs text-[#68594E] mt-1">
                Masukkan PIN kasir untuk membuka mesin kasir &amp; laporan omzet.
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
              className="w-full rounded-2xl border border-[#785A3C]/22 bg-[#FAF5EA] px-4 py-3 text-center font-num text-xl font-extrabold tracking-[0.4em] focus:border-[#C81D1D] focus:outline-none"
            />
            {pinError && (
              <p className="text-xs font-bold text-[#C81D1D]">PIN salah, coba lagi.</p>
            )}
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C81D1D] py-3 text-xs font-bold text-white shadow-sm hover:bg-[#A61414]"
            >
              <Lock className="h-4 w-4" />
              <span>Buka Kasir</span>
            </button>
            <button
              type="button"
              onClick={() => setStandalonePublic(true)}
              className="text-xs font-semibold text-[#68594E] hover:text-[#1A1412] underline"
            >
              Buka Tampilan Katalog IG (Tanpa PIN)
            </button>
          </div>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-tjap-grid text-[#1A1412] flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop & iPad Landscape) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#785A3C]/14 bg-white/90 backdrop-blur-md">
        <div className="h-2.5 w-full bg-leopard-motif border-b border-[#785A3C]/12" />
        <div className="p-5 border-b border-[#785A3C]/10">
          <BrandBadge />
        </div>

        <nav className="flex-1 p-3.5 space-y-1.5" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  active ? 'text-[#1A1412]' : 'text-[#68594E] hover:text-[#1A1412] hover:bg-[#FAF5EA]/70'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-[#FAF4E6] border border-[#C81D1D]/20 shadow-2xs"
                  />
                )}
                <span
                  className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-lg ${
                    active ? 'bg-[#C81D1D] text-white' : 'bg-[#FAF5EA] text-[#68594E]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Tiger Footer Card with subtle leopard motif */}
        <div className="p-4">
          <div className="rounded-2xl border border-[#785A3C]/15 bg-leopard-subtle p-3.5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <TigerEmblem size={32} />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1A1412] truncate">Kafe Tjap Macan</p>
                <p className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" /> Offline &amp; iPad Ready
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('pos')}
              className="w-full rounded-full bg-[#1A1412] py-2 text-[11px] font-bold text-white transition hover:bg-[#C81D1D]"
            >
              Buka Kasir Cepat
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Tablet Bar */}
        <header className="sticky top-0 z-30 border-b border-[#785A3C]/12 bg-white/90 backdrop-blur-md lg:hidden">
          <div className="h-1.5 w-full bg-leopard-motif" />
          <div className="flex items-center justify-between px-4 py-2.5">
            <BrandBadge />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo('ig-display')}
                className="rounded-full border border-[#785A3C]/20 bg-[#FAF5EA] px-3 py-1.5 text-xs font-bold text-[#1A1412]"
              >
                Link IG
              </button>
              <button
                type="button"
                onClick={() => navigateTo('pos')}
                className="rounded-full bg-[#C81D1D] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs"
              >
                Kasir
              </button>
            </div>
          </div>
        </header>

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
                    onCompleteTransaction={handleCompleteTransaction}
                    onSaveOpenBill={handleSaveOpenBill}
                    onDeleteOpenBill={handleDeleteOpenBill}
                    onGoToMenu={() => navigateTo('menu')}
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
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#785A3C]/14 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-bold transition ${
                active ? 'text-[#C81D1D]' : 'text-[#68594E]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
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
            className="fixed bottom-20 lg:bottom-6 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#1A1412] px-4 py-2.5 text-xs font-bold text-white shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
