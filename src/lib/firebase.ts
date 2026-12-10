import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  type Auth,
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
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type {
  Category,
  KioskOrder,
  MenuItem,
  OpenBill,
  PosDatabaseSnapshot,
  StoreSettings,
  Transaction,
} from '../types/pos';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps()[0] ?? initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) cachedAuth = getAuth(app);
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) cachedDb = getFirestore(app);
  return cachedDb;
}

export async function verifyOrBootstrapAdmin(user: User): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db || user.isAnonymous) return false;

  const adminRef = doc(db, 'admins', user.uid);
  const adminSnap = await getDoc(adminRef);
  if (adminSnap.exists()) return true;

  // Check if very first owner bootstrap is available
  const bootstrapRef = doc(db, 'public', 'bootstrap');
  const bootstrapSnap = await getDoc(bootstrapRef);
  if (!bootstrapSnap.exists()) {
    const batch = writeBatch(db);
    batch.set(adminRef, {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'Owner Tjap Macan',
      role: 'owner',
      createdAt: new Date().toISOString(),
    });
    batch.set(bootstrapRef, {
      initialized: true,
      bootstrapped: true,
      adminUid: user.uid,
      createdAt: new Date().toISOString(),
    });
    await batch.commit();
    return true;
  }

  return false;
}

export async function checkAdminStatus(user: User): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db || user.isAnonymous) return false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function signInAdminEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi.');
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const allowed = await verifyOrBootstrapAdmin(cred.user);
  if (!allowed) {
    await signOut(auth);
    throw new Error('Akun ini tidak memiliki izin Admin Tjap Macan.');
  }
  return cred.user;
}

export async function registerOwnerAdminEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi.');
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const allowed = await verifyOrBootstrapAdmin(cred.user);
  if (!allowed) {
    await signOut(auth);
    throw new Error('Admin utama sudah terdaftar. Minta owner menambahkan akunmu.');
  }
  return cred.user;
}

export async function signInAdminGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi.');
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const allowed = await verifyOrBootstrapAdmin(cred.user);
  if (!allowed) {
    await signOut(auth);
    throw new Error('Akun Google ini belum terdaftar sebagai Admin Tjap Macan.');
  }
  return cred.user;
}

export async function signOutAdminFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function ensureAnonymousCustomerUid(): Promise<string | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

export function observeFirebaseAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

// --- Firestore Public & Admin Data Sync ---

function pickPublicStoreFields(settings: StoreSettings) {
  return {
    storeName: settings.storeName,
    tagline: settings.tagline,
    address: settings.address,
    phone: settings.phone,
    instagram: settings.instagram,
    instagramUrl: settings.instagramUrl,
    receiptFooter: settings.receiptFooter,
    taxEnabled: settings.taxEnabled,
    taxPercent: settings.taxPercent,
    serviceEnabled: settings.serviceEnabled,
    servicePercent: settings.servicePercent,
    qrisImageUrl: settings.qrisImageUrl ?? '',
    qrisStaticString: settings.qrisStaticString ?? '',
    openHours: settings.openHours ?? '',
    whatsappOrder: settings.whatsappOrder ?? '',
  };
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean as Partial<T>;
}

export async function seedInitialFirestoreIfEmpty(snapshot: PosDatabaseSnapshot): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const storeRef = doc(db, 'public', 'store');
  const existing = await getDoc(storeRef);
  if (existing.exists()) return;

  const batch = writeBatch(db);
  batch.set(storeRef, pickPublicStoreFields(snapshot.settings));
  batch.set(doc(db, 'privateSettings', 'store'), {
    cashierName: snapshot.settings.cashierName,
    cashierList: snapshot.settings.cashierList,
    dailyTarget: snapshot.settings.dailyTarget,
    printerWidth: snapshot.settings.printerWidth,
    cashierPinEnabled: snapshot.settings.cashierPinEnabled,
    cashierPin: snapshot.settings.cashierPin,
  });

  for (const cat of snapshot.categories) {
    batch.set(doc(db, 'categories', cat.id), cat);
  }
  for (const menu of snapshot.menus) {
    batch.set(doc(db, 'menus', menu.id), stripUndefined({ ...menu }));
  }
  await batch.commit();
}

export function subscribePublicCatalogFirestore(callbacks: {
  onCategories: (categories: Category[]) => void;
  onMenus: (menus: MenuItem[]) => void;
  onPublicStore: (partial: Partial<StoreSettings>) => void;
}): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const unsubCats = onSnapshot(
    query(collection(db, 'categories'), orderBy('order', 'asc')),
    (snap) => {
      if (!snap.empty) {
        callbacks.onCategories(snap.docs.map((d) => d.data() as Category));
      }
    },
    () => {}
  );

  const unsubMenus = onSnapshot(
    collection(db, 'menus'),
    (snap) => {
      if (!snap.empty) {
        callbacks.onMenus(snap.docs.map((d) => d.data() as MenuItem));
      }
    },
    () => {}
  );

  const unsubStore = onSnapshot(
    doc(db, 'public', 'store'),
    (snap) => {
      if (snap.exists()) {
        callbacks.onPublicStore(snap.data() as Partial<StoreSettings>);
      }
    },
    () => {}
  );

  return () => {
    unsubCats();
    unsubMenus();
    unsubStore();
  };
}

export function subscribeAdminFirestore(callbacks: {
  onTransactions: (txs: Transaction[]) => void;
  onOpenBills: (bills: OpenBill[]) => void;
  onKioskOrders: (orders: KioskOrder[]) => void;
}): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const unsubTx = onSnapshot(
    query(collection(db, 'transactions'), orderBy('createdAt', 'desc')),
    (snap) => {
      callbacks.onTransactions(snap.docs.map((d) => d.data() as Transaction));
    },
    () => {}
  );

  const unsubBills = onSnapshot(
    collection(db, 'openBills'),
    (snap) => {
      callbacks.onOpenBills(snap.docs.map((d) => d.data() as OpenBill));
    },
    () => {}
  );

  const unsubKiosk = onSnapshot(
    query(collection(db, 'kioskOrders'), orderBy('createdAt', 'desc')),
    (snap) => {
      callbacks.onKioskOrders(snap.docs.map((d) => d.data() as KioskOrder));
    },
    () => {}
  );

  return () => {
    unsubTx();
    unsubBills();
    unsubKiosk();
  };
}

export function subscribeCustomerKioskOrderFirestore(
  orderId: string,
  onOrder: (order: KioskOrder) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};
  return onSnapshot(
    doc(db, 'kioskOrders', orderId),
    (snap) => {
      if (snap.exists()) {
        onOrder(snap.data() as KioskOrder);
      }
    },
    () => {}
  );
}

export async function createKioskOrderFirestore(
  order: KioskOrder
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const uid = await ensureAnonymousCustomerUid();
  if (!uid) return;
  const payload = stripUndefined({
    id: order.id,
    customerUid: uid,
    queueNo: order.queueNo,
    createdAt: order.createdAt,
    orderType: order.orderType,
    customerName: order.customerName,
    tableNo: order.tableNo ?? null,
    items: order.items.map((item) => stripUndefined({ ...item })),
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    serviceAmount: order.serviceAmount,
    total: order.total,
    paymentMethod: order.paymentMethod,
    status: order.status,
  });
  await setDoc(doc(db, 'kioskOrders', order.id), payload);
}

export async function upsertKioskOrderFirestore(order: KioskOrder): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const cleanOrder = stripUndefined({
    ...order,
    items: order.items.map((i) => stripUndefined({ ...i })),
  });
  await setDoc(doc(db, 'kioskOrders', order.id), cleanOrder, { merge: true });
}

export async function upsertTransactionFirestore(tx: Transaction): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const cleanTx = stripUndefined({
    ...tx,
    items: tx.items.map((i) => stripUndefined({ ...i })),
  });
  await setDoc(doc(db, 'transactions', tx.id), cleanTx);
}

export async function deleteTransactionFirestore(txId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'transactions', txId));
}

export async function upsertMenuFirestore(menu: MenuItem): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(doc(db, 'menus', menu.id), stripUndefined({ ...menu }));
}

export async function deleteMenuFirestore(menuId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'menus', menuId));
}

export async function upsertCategoryFirestore(cat: Category): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(doc(db, 'categories', cat.id), cat);
}

export async function deleteCategoryFirestore(catId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'categories', catId));
}

export async function upsertOpenBillFirestore(bill: OpenBill): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const cleanBill = stripUndefined({
    ...bill,
    items: bill.items.map((i) => stripUndefined({ ...i })),
  });
  await setDoc(doc(db, 'openBills', bill.id), cleanBill);
}

export async function deleteOpenBillFirestore(billId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'openBills', billId));
}

export async function saveSettingsFirestore(settings: StoreSettings): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const batch = writeBatch(db);
  batch.set(doc(db, 'public', 'store'), pickPublicStoreFields(settings), { merge: true });
  batch.set(
    doc(db, 'privateSettings', 'store'),
    {
      cashierName: settings.cashierName,
      cashierList: settings.cashierList,
      dailyTarget: settings.dailyTarget,
      printerWidth: settings.printerWidth,
      cashierPinEnabled: settings.cashierPinEnabled,
      cashierPin: settings.cashierPin,
    },
    { merge: true }
  );
  await batch.commit();
}
