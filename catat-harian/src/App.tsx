import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Coffee,
  FileSpreadsheet,
  LogOut,
} from 'lucide-react';
import type { Category, DailyLog, MenuItem } from './types';
import {
  isAuthorizedAdmin,
  logoutAdmin,
  removeCategory,
  removeDailyLog,
  removeMenu,
  saveCategory,
  saveDailyLog,
  saveMenu,
  subscribeAuth,
  subscribeCatalog,
  subscribeDailyLogs,
} from './lib/firebase';
import { getTodayDateKey } from './lib/helpers';
import tjapMacanLogo from './assets/tjap-macan-logo.jpg';
import { LoginScreen } from './components/LoginScreen';
import { LogbookRecorder } from './components/LogbookRecorder';
import { DailyRecapView } from './components/DailyRecapView';
import { SimpleMenuManager } from './components/SimpleMenuManager';

type Tab = 'record' | 'recap' | 'menu';

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('record');
  const [categories, setCategories] = useState<Category[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [toast, setToast] = useState<string | null>(null);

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

  useEffect(() => {
    if (!adminEmail) return;
    const unsubCat = subscribeCatalog({
      onCategories: setCategories,
      onMenus: setMenus,
      onError: (err) => showToast(`Gagal memuat menu: ${err.message}`),
    });
    const unsubLogs = subscribeDailyLogs(setLogs, (err) =>
      showToast(`Gagal memuat catatan: ${err.message}`)
    );
    return () => {
      unsubCat();
      unsubLogs();
    };
  }, [adminEmail]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF2E2] flex items-center justify-center text-sm font-bold text-[#624D3C]">
        Memuat Catatan Kasir Tjap Macan...
      </div>
    );
  }

  if (!adminEmail) {
    return <LoginScreen />;
  }

  const todayCount = logs.filter((l) => l.dateKey === getTodayDateKey()).length;

  return (
    <div className="min-h-screen bg-[#FAF2E2] text-[#1D140E]">
      {/* Sleek Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#8A5624]/16 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src={tjapMacanLogo}
              alt="Logo Tjap Macan"
              className="h-10 w-10 rounded-xl object-cover border border-[#D97724]/35"
            />
            <div>
              <h1 className="font-heritage text-lg font-bold leading-tight text-[#1D140E]">
                Tjap Macan
              </h1>
              <p className="text-[11px] font-semibold text-[#624D3C]">
                Catatan Kasir Harian • {adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="inline-flex rounded-full bg-[#FAF2E2] p-1 border border-[#8A5624]/16">
              <button
                type="button"
                onClick={() => setActiveTab('record')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  activeTab === 'record'
                    ? 'bg-[#C81D1D] text-white'
                    : 'text-[#624D3C] hover:text-[#1D140E]'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Catat</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('recap')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  activeTab === 'recap'
                    ? 'bg-[#D97724] text-white'
                    : 'text-[#624D3C] hover:text-[#1D140E]'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Rekap &amp; Excel ({todayCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('menu')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  activeTab === 'menu'
                    ? 'bg-[#1D140E] text-white'
                    : 'text-[#624D3C] hover:text-[#1D140E]'
                }`}
              >
                <Coffee className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={() => void logoutAdmin()}
              aria-label="Keluar"
              className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/22 bg-white px-3 py-2 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {activeTab === 'record' && (
          <LogbookRecorder
            categories={categories}
            menus={menus}
            recordedBy={adminEmail}
            onSaveLog={async (entry) => {
              await saveDailyLog(entry);
              showToast('Catatan transaksi tersimpan ke Firebase');
            }}
            onGoToMenu={() => setActiveTab('menu')}
          />
        )}

        {activeTab === 'recap' && (
          <DailyRecapView
            logs={logs}
            onDeleteLog={async (id) => {
              await removeDailyLog(id);
              showToast('Catatan dihapus');
            }}
          />
        )}

        {activeTab === 'menu' && (
          <SimpleMenuManager
            categories={categories}
            menus={menus}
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
