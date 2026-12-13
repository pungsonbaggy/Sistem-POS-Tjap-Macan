import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Coffee,
  FileSpreadsheet,
  Home,
  Landmark,
  LogIn,
  LogOut,
} from 'lucide-react';
import type { AuditLog, Category, DailyLog, DailyOverview, MenuItem, PromoConfig } from './types';
import {
  isAuthorizedAdmin,
  logoutAdmin,
  removeCategory,
  removeDailyLogWithAudit,
  removeMenu,
  saveCategory,
  saveDailyLog,
  saveMenu,
  savePromo,
  subscribeAuditLogs,
  subscribeAuth,
  subscribeCatalog,
  subscribeDailyLogs,
  subscribePromo,
  subscribePublicOverview,
  reconcileOverviewWithLogs,
} from './lib/firebase';
import { getTodayDateKey } from './lib/helpers';
import tjapMacanLogo from './assets/tjap-macan-logo.jpg';
import { LoginScreen } from './components/LoginScreen';
import { LogbookRecorder } from './components/LogbookRecorder';
import { DailyRecapView } from './components/DailyRecapView';
import { SimpleMenuManager } from './components/SimpleMenuManager';
import { HomeView } from './components/HomeView';
import { OverviewAnalyticsView } from './components/OverviewAnalyticsView';
import { BankTransferPage } from './components/BankTransferPage';
import { ReceiptModal } from './components/ReceiptModal';

type Tab = 'home' | 'overview' | 'transfer' | 'record' | 'recap' | 'menu';

const PROTECTED_TABS: ReadonlySet<Tab> = new Set(['record', 'recap', 'menu']);

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [categories, setCategories] = useState<Category[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [overviewItems, setOverviewItems] = useState<DailyOverview[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [promo, setPromo] = useState<PromoConfig>({
    enabled: false,
    name: 'Promo Tjap Macan',
    discountType: 'percent',
    discountValue: 0,
  });
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [logsServerSynced, setLogsServerSynced] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [receiptLog, setReceiptLog] = useState<DailyLog | null>(null);
  const [receiptJustSaved, setReceiptJustSaved] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  useEffect(() => {
    return subscribeAuth((user) => {
      if (!user) {
        setAdminEmail(null);
        setAuthReady(true);
        return;
      }
      isAuthorizedAdmin(user).then((ok) => {
        setAdminEmail(ok ? user.email || user.displayName || 'Admin' : null);
        setAuthReady(true);
      });
    });
  }, []);

  // Public real-time listeners (Beranda, Overview, and Menu catalog work without login)
  useEffect(() => {
    const unsubCat = subscribeCatalog({
      onCategories: setCategories,
      onMenus: (m) => {
        setMenus(m);
        setCatalogLoading(false);
      },
      onError: () => setCatalogLoading(false),
    });
    const unsubOverview = subscribePublicOverview(
      (items) => {
        setOverviewItems(items);
        setOverviewLoading(false);
      },
      () => setOverviewLoading(false)
    );
    const unsubPromo = subscribePromo(setPromo);
    const unsubAudit = subscribeAuditLogs(setAuditLogs);
    return () => {
      unsubCat();
      unsubOverview();
      unsubPromo();
      unsubAudit();
    };
  }, []);

  // Admin-only real-time listener for full dailyLogs (including proof photos)
  useEffect(() => {
    if (!adminEmail) return;
    return subscribeDailyLogs(
      (items, fromCache) => {
        setLogs(items);
        setLogsError(null);
        if (!fromCache) {
          setLogsServerSynced(true);
        }
      },
      (err) => {
        setLogsError(err.message);
        showToast(`Gagal memuat catatan: ${err.message}`);
      }
    );
  }, [adminEmail]);

  // Keep dailyOverview 100% in sync with server-confirmed dailyLogs
  // (backfills missing entries AND removes orphaned entries deleted from dailyLogs)
  useEffect(() => {
    if (!adminEmail || !logsServerSynced || overviewLoading) return;
    void reconcileOverviewWithLogs(logs, overviewItems);
  }, [adminEmail, logsServerSynced, overviewLoading, logs, overviewItems]);

  const todayCount = (adminEmail ? logs : overviewItems).filter(
    (l) => l.dateKey === getTodayDateKey()
  ).length;

  const needsAdminLogin = PROTECTED_TABS.has(activeTab) && !adminEmail;

  const navItems: Array<{ id: Tab; label: string; icon: typeof Home; activeBg: string }> = [
    { id: 'home', label: 'Beranda', icon: Home, activeBg: 'bg-[#1D140E] text-white' },
    { id: 'overview', label: 'Overview', icon: BarChart3, activeBg: 'bg-[#D97724] text-white' },
    { id: 'transfer', label: 'Transfer BCA', icon: Landmark, activeBg: 'bg-[#00529C] text-white' },
    { id: 'record', label: 'Catat', icon: ClipboardList, activeBg: 'bg-[#C81D1D] text-white' },
    {
      id: 'recap',
      label: `Rekap & Excel (${todayCount})`,
      icon: FileSpreadsheet,
      activeBg: 'bg-[#D97724] text-white',
    },
    { id: 'menu', label: 'Menu', icon: Coffee, activeBg: 'bg-[#1D140E] text-white' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF2E2] text-[#1D140E]">
      {/* Sleek Top Header (Compact on iOS & Android) */}
      <header className="sticky top-0 z-30 border-b border-[#8A5624]/16 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-3 sm:px-4 py-2 sm:py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 text-left min-w-0"
            >
              <img
                src={tjapMacanLogo}
                alt="Logo Tjap Macan"
                className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl object-cover border border-[#D97724]/35 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="font-heritage text-base sm:text-lg font-bold leading-tight text-[#1D140E] truncate">
                  Tjap Macan
                </h1>
                <p className="text-[10px] sm:text-[11px] font-semibold text-[#624D3C] truncate">
                  {adminEmail ? `Admin • ${adminEmail}` : 'Monitor Owner & Kasir'}
                </p>
              </div>
            </button>

            <div className="shrink-0">
              {adminEmail ? (
                <button
                  type="button"
                  onClick={() => void logoutAdmin()}
                  aria-label="Keluar"
                  className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/22 bg-white px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('record')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#C81D1D] px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-white hover:bg-[#A61414]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login Kasir</span>
                </button>
              )}
            </div>
          </div>

          <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full bg-[#FAF2E2] p-1 border border-[#8A5624]/16">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-extrabold transition ${
                    active ? item.activeBg : 'text-[#624D3C] hover:text-[#1D140E]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-3 sm:p-6">
        {activeTab === 'home' && (
          <HomeView
            loading={overviewLoading}
            overviewItems={overviewItems}
            menus={menus}
            isAdmin={Boolean(adminEmail)}
            onNavigate={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewAnalyticsView
            loading={overviewLoading}
            items={overviewItems}
            menus={menus}
            categories={categories}
            auditLogs={auditLogs}
          />
        )}

        {activeTab === 'transfer' && <BankTransferPage />}

        {needsAdminLogin && !authReady && (
          <div className="mx-auto max-w-md rounded-3xl border border-[#8A5624]/16 bg-white p-8 space-y-4">
            <div className="h-12 w-full rounded-2xl skeleton-shimmer" />
            <div className="h-10 w-full rounded-xl skeleton-shimmer" />
            <div className="h-10 w-full rounded-xl skeleton-shimmer" />
          </div>
        )}

        {needsAdminLogin && authReady && <LoginScreen />}

        {!needsAdminLogin && activeTab === 'record' && (
          <LogbookRecorder
            loadingMenus={catalogLoading}
            categories={categories}
            menus={menus}
            promo={promo}
            recordedBy={adminEmail ?? 'Admin'}
            onSaveLog={async (entry) => {
              await saveDailyLog(entry);
              setReceiptLog(entry);
              setReceiptJustSaved(true);
              showToast('Catatan transaksi tersimpan ke Firebase');
            }}
            onGoToMenu={() => setActiveTab('menu')}
          />
        )}

        {!needsAdminLogin && activeTab === 'recap' && (
          <div className="space-y-4">
            {logsError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-[#C81D1D]">
                Error memuat Rekap &amp; Excel: {logsError}
              </div>
            )}
            <DailyRecapView
              logs={logs}
              menus={menus}
              onPrintReceipt={(log) => {
                setReceiptLog(log);
                setReceiptJustSaved(false);
              }}
              onDeleteLog={async (log, reason) => {
                await removeDailyLogWithAudit(log, reason, adminEmail ?? 'Admin');
                showToast('Catatan dihapus & tercatat di Log Audit');
              }}
            />
          </div>
        )}

        {!needsAdminLogin && activeTab === 'menu' && (
          <SimpleMenuManager
            categories={categories}
            menus={menus}
            promo={promo}
            onSavePromo={async (p) => {
              await savePromo({ ...p, updatedBy: adminEmail ?? 'Admin' });
              showToast(p.enabled ? `Promo "${p.name}" diaktifkan` : 'Promo dinonaktifkan');
            }}
            onSaveMenu={async (m) => {
              await saveMenu(m);
              showToast(`Menu "${m.name}" disimpan`);
            }}
            onDeleteMenu={async (id) => {
              await removeMenu(id);
              showToast('Menu dihapus');
            }}
            onSaveCategory={async (c) => {
              await saveCategory(c);
              showToast(`Kategori "${c.name}" ditambahkan`);
            }}
            onDeleteCategory={async (id) => {
              await removeCategory(id);
            }}
          />
        )}
      </main>

      <ReceiptModal
        log={receiptLog}
        justSaved={receiptJustSaved}
        onClose={() => setReceiptLog(null)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#1D140E] px-4 py-2.5 text-xs font-extrabold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#ECA036]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
