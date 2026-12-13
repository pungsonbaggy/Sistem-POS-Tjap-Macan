import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import type { AuditLog, Category, DailyLog, DailyOverview, MenuItem, PromoConfig } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
};

const app = getApps()[0] ?? initializeApp(firebaseConfig);
export const auth = getAuth(app);
void setPersistence(auth, browserLocalPersistence);
export const db = getFirestore(app);

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean as Partial<T>;
}

export async function isAuthorizedAdmin(user: User): Promise<boolean> {
  if (user.isAnonymous) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loginAdminEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const ok = await isAuthorizedAdmin(cred.user);
  if (!ok) {
    await signOut(auth);
    throw new Error('Akun ini tidak terdaftar sebagai Admin Tjap Macan.');
  }
  return cred.user;
}

export async function loginAdminGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, new GoogleAuthProvider());
  const ok = await isAuthorizedAdmin(cred.user);
  if (!ok) {
    await signOut(auth);
    throw new Error('Akun Google ini belum terdaftar sebagai Admin Tjap Macan.');
  }
  return cred.user;
}

export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export function subscribeCatalog(callbacks: {
  onCategories: (cats: Category[]) => void;
  onMenus: (menus: MenuItem[]) => void;
  onError?: (err: Error) => void;
}): () => void {
  const unsubCats = onSnapshot(
    query(collection(db, 'categories'), orderBy('order', 'asc')),
    (snap) => {
      callbacks.onCategories(snap.docs.map((d) => d.data() as Category));
    },
    (err) => callbacks.onError?.(err)
  );

  const unsubMenus = onSnapshot(
    collection(db, 'menus'),
    (snap) => {
      callbacks.onMenus(snap.docs.map((d) => d.data() as MenuItem));
    },
    (err) => callbacks.onError?.(err)
  );

  return () => {
    unsubCats();
    unsubMenus();
  };
}

export function subscribeDailyLogs(
  onLogs: (logs: DailyLog[], fromCache: boolean) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'dailyLogs'), orderBy('createdAt', 'desc')),
    (snap) => {
      onLogs(
        snap.docs.map((d) => d.data() as DailyLog),
        snap.metadata.fromCache
      );
    },
    (err) => {
      console.error('[Tjap Macan] subscribeDailyLogs error:', err);
      onError?.(err);
    }
  );
}

export function subscribePublicOverview(
  onItems: (items: DailyOverview[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'dailyOverview'), orderBy('createdAt', 'desc')),
    (snap) => {
      onItems(snap.docs.map((d) => d.data() as DailyOverview));
    },
    (err) => onError?.(err)
  );
}

export function subscribePromo(
  onPromo: (promo: PromoConfig) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    doc(db, 'public', 'promo'),
    (snap) => {
      if (snap.exists()) {
        onPromo(snap.data() as PromoConfig);
      } else {
        onPromo({ enabled: false, name: 'Promo Tjap Macan', discountType: 'percent', discountValue: 0 });
      }
    },
    (err) => onError?.(err)
  );
}

export async function savePromo(promo: PromoConfig): Promise<void> {
  await setDoc(doc(db, 'public', 'promo'), stripUndefined({ ...promo }));
}

export function subscribeAuditLogs(
  onAudit: (items: AuditLog[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc')),
    (snap) => {
      onAudit(snap.docs.map((d) => d.data() as AuditLog));
    },
    (err) => onError?.(err)
  );
}

function buildOverviewDoc(entry: DailyLog): Record<string, unknown> {
  const itemCount = entry.items.reduce((s, i) => s + i.qty, 0);
  const itemSummary = entry.items
    .map((i) => `${i.qty}x ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
    .join(', ')
    .slice(0, 480);

  return stripUndefined({
    id: entry.id,
    dateKey: entry.dateKey,
    createdAt: entry.createdAt,
    subtotal: entry.subtotal,
    discountAmount: entry.discountAmount,
    promoName: entry.promoName,
    cashierName: entry.cashierName,
    total: entry.total,
    paymentMethod: entry.paymentMethod,
    amountPaid: entry.amountPaid,
    changeAmount: entry.changeAmount,
    itemCount: Math.max(1, itemCount),
    itemSummary,
    items: entry.items.map((item) => stripUndefined({ ...item })),
  });
}

export async function saveDailyLog(entry: DailyLog): Promise<void> {
  const payload = stripUndefined({
    ...entry,
    items: entry.items.map((item) => stripUndefined({ ...item })),
  });
  await Promise.all([
    setDoc(doc(db, 'dailyLogs', entry.id), payload),
    setDoc(doc(db, 'dailyOverview', entry.id), buildOverviewDoc(entry)),
  ]);
}

export async function reconcileOverviewWithLogs(
  logs: DailyLog[],
  overviewItems: DailyOverview[]
): Promise<void> {
  const logIds = new Set(logs.map((l) => l.id));
  const overviewIds = new Set(overviewItems.map((o) => o.id));

  const missingInOverview = logs.filter((l) => !overviewIds.has(l.id));
  const orphanedInOverview = overviewItems.filter((o) => !logIds.has(o.id));

  if (missingInOverview.length === 0 && orphanedInOverview.length === 0) return;

  await Promise.all([
    ...missingInOverview.map((entry) =>
      setDoc(doc(db, 'dailyOverview', entry.id), buildOverviewDoc(entry))
    ),
    ...orphanedInOverview.map((orphan) => deleteDoc(doc(db, 'dailyOverview', orphan.id))),
  ]);
}

export async function removeDailyLogWithAudit(
  log: DailyLog,
  reason: string,
  performedBy: string
): Promise<void> {
  const auditId = `audit-${Date.now()}`;
  const itemSummary = log.items
    .map((i) => `${i.qty}x ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
    .join(', ')
    .slice(0, 300);

  const auditPayload = stripUndefined({
    id: auditId,
    action: 'delete_transaction',
    targetId: log.id,
    createdAt: new Date().toISOString(),
    reason: reason.trim() || 'Penghapusan transaksi',
    total: log.total,
    paymentMethod: log.paymentMethod,
    cashierName: log.cashierName || log.recordedBy || 'Kasir',
    itemSummary,
    performedBy,
  });

  await setDoc(doc(db, 'auditLogs', auditId), auditPayload);
  await Promise.all([
    deleteDoc(doc(db, 'dailyLogs', log.id)),
    deleteDoc(doc(db, 'dailyOverview', log.id)),
  ]);
}

export async function removeDailyLog(logId: string): Promise<void> {
  await Promise.all([
    deleteDoc(doc(db, 'dailyLogs', logId)),
    deleteDoc(doc(db, 'dailyOverview', logId)),
  ]);
}

export async function saveMenu(menu: MenuItem): Promise<void> {
  await setDoc(doc(db, 'menus', menu.id), stripUndefined({ ...menu }));
}

export async function removeMenu(menuId: string): Promise<void> {
  await deleteDoc(doc(db, 'menus', menuId));
}

export async function saveCategory(cat: Category): Promise<void> {
  await setDoc(doc(db, 'categories', cat.id), cat);
}

export async function removeCategory(catId: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', catId));
}
