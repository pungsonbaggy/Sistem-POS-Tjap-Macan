import type {
  Category,
  KioskOrder,
  MenuItem,
  OpenBill,
  PosDatabaseSnapshot,
  StoreSettings,
  Transaction,
} from '../types/pos';
import {
  DEFAULT_SETTINGS,
  OFFICIAL_IG_URL,
  STARTER_CATEGORIES,
  STARTER_MENUS,
  STARTER_MENU_IMAGES,
  createStarterTransactions,
} from '../data/starterData';

const DB_NAME = 'tjap-macan-pos-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const SNAPSHOT_KEY = 'pos_snapshot_v1';
const LS_FALLBACK_KEY = 'tjap_macan_pos_snapshot_v1';

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export function createInitialSnapshot(): PosDatabaseSnapshot {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    categories: STARTER_CATEGORIES,
    menus: STARTER_MENUS,
    transactions: createStarterTransactions(),
    openBills: [],
    kioskOrders: [],
    queueCounter: 3,
    settings: DEFAULT_SETTINGS,
  };
}

function migrateSnapshot(raw: PosDatabaseSnapshot): PosDatabaseSnapshot {
  const starterById = new Map(STARTER_MENUS.map((m) => [m.id, m]));
  const existingIds = new Set(raw.menus.map((m) => m.id));
  const butterscotch = starterById.get('menu-11');

  const upgradedCategories: Category[] = raw.categories.map((c) => ({
    ...c,
    emoji: '',
  }));

  const upgradedMenus: MenuItem[] = raw.menus.map((m) => {
    const starter = starterById.get(m.id);
    if (m.id === 'menu-2' && m.name === 'Kopi Hitam Tubruk Heritage' && starter) {
      return { ...starter, imageUrl: m.imageUrl || starter.imageUrl };
    }
    const cleanName = m.name === 'Caffè Latte Klasik' ? 'Latte Klasik' : m.name;
    const starterImg = STARTER_MENU_IMAGES[m.id];
    return {
      ...m,
      name: cleanName,
      imageUrl: m.imageUrl || starterImg,
      isBestSeller: m.isBestSeller ?? starter?.isBestSeller ?? Boolean(m.isFeatured),
      isNewMenu: m.isNewMenu ?? starter?.isNewMenu ?? false,
    };
  });

  if (butterscotch && !existingIds.has('menu-11')) {
    upgradedMenus.splice(1, 0, butterscotch);
  }

  const rawStoreName = raw.settings?.storeName;
  const cleanStoreName =
    !rawStoreName || rawStoreName === 'Kafe Tjap Macan' ? 'Tjap Macan' : rawStoreName;

  const mergedSettings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...raw.settings,
    storeName: cleanStoreName,
    receiptFooter: (raw.settings?.receiptFooter || DEFAULT_SETTINGS.receiptFooter).replace(
      /Kafe Tjap Macan/gi,
      'Tjap Macan'
    ),
    instagram:
      !raw.settings?.instagram || raw.settings.instagram === '@kafetjapmacan'
        ? '@tjapmacancoffee'
        : raw.settings.instagram,
    instagramUrl: raw.settings?.instagramUrl || OFFICIAL_IG_URL,
    cashierList:
      Array.isArray(raw.settings?.cashierList) && raw.settings.cashierList.length > 0
        ? raw.settings.cashierList
        : DEFAULT_SETTINGS.cashierList,
  };

  return {
    ...raw,
    version: 3,
    categories: upgradedCategories,
    menus: upgradedMenus,
    kioskOrders: Array.isArray(raw.kioskOrders) ? raw.kioskOrders : [],
    queueCounter: typeof raw.queueCounter === 'number' ? raw.queueCounter : 3,
    settings: mergedSettings,
  };
}

export async function loadSnapshot(): Promise<PosDatabaseSnapshot> {
  try {
    const db = await openIDB();
    const result = await new Promise<PosDatabaseSnapshot | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result as PosDatabaseSnapshot | undefined);
      req.onerror = () => reject(req.error);
    });
    if (result && Array.isArray(result.menus) && Array.isArray(result.categories)) {
      return migrateSnapshot(result);
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PosDatabaseSnapshot;
      if (parsed && Array.isArray(parsed.menus)) {
        return migrateSnapshot(parsed);
      }
    }
  } catch {
    // Ignore parse errors
  }

  const initial = createInitialSnapshot();
  await saveSnapshot(initial);
  return initial;
}

export async function saveSnapshot(snapshot: PosDatabaseSnapshot): Promise<void> {
  const payload: PosDatabaseSnapshot = {
    ...snapshot,
    exportedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // Ignore localStorage quota overflow if large custom photos exist
  }

  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // IndexedDB unavailable
  }
}

export function buildAppUrl(params: Record<string, string>): string {
  if (typeof window === 'undefined') return './';
  const url = new URL(window.location.href);
  url.pathname = url.pathname.replace(/\/(admin|kiosk|katalog)\/?$/i, '/');
  url.search = '';
  url.hash = '';
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return url.toString();
}

export function formatIDR(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatShortIDR(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace('.0', '')}jt`;
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}rb`;
  }
  return formatIDR(amount);
}

export function formatDateTimeID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function compressImageFile(file: File, maxSize = 480, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

export function downloadJSON(data: PosDatabaseSnapshot, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadTransactionsCSV(transactions: Transaction[], filename: string): void {
  const headers = [
    'No Struk',
    'Tanggal',
    'Sumber',
    'Kasir',
    'Tipe',
    'Meja/Pelanggan',
    'Metode Bayar',
    'Subtotal',
    'Diskon',
    'Pajak',
    'Service',
    'Total',
    'Dibayar',
    'Kembalian',
    'Item Pesanan',
  ];

  const rows = transactions.map((tx) => {
    const itemSummary = tx.items
      .map((i) => `${i.qty}x ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
      .join(' | ');
    return [
      tx.receiptNo,
      formatDateTimeID(tx.createdAt),
      tx.source === 'kiosk' ? 'KIOSK' : 'KASIR',
      `"${(tx.cashierName || '').replace(/"/g, '""')}"`,
      tx.orderType,
      `"${(tx.tableOrCustomer || '').replace(/"/g, '""')}"`,
      tx.paymentMethod.toUpperCase(),
      tx.subtotal,
      tx.discountAmount,
      tx.taxAmount,
      tx.serviceAmount,
      tx.total,
      tx.amountPaid,
      tx.changeAmount,
      `"${itemSummary.replace(/"/g, '""')}"`,
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export type { Category, KioskOrder, MenuItem, OpenBill, StoreSettings, Transaction };
