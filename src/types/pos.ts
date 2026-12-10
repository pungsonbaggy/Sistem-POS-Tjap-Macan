export type NavTab = 'home' | 'dashboard' | 'pos' | 'menu' | 'reports' | 'ig-display' | 'settings';

export type OrderType = 'dine-in' | 'takeaway';

export type PaymentMethod = 'cash' | 'qris' | 'transfer' | 'card';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  order: number;
}

export interface MenuVariant {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  description: string;
  imageUrl?: string;
  available: boolean;
  isFeatured?: boolean;
  variants: MenuVariant[];
  createdAt: string;
}

export interface CartItem {
  cartKey: string;
  menuId: string;
  name: string;
  unitPrice: number;
  qty: number;
  variantName?: string;
  note?: string;
  imageUrl?: string;
}

export interface OpenBill {
  id: string;
  label: string; // e.g., "Meja 04" or "Kak Rina"
  orderType: OrderType;
  items: CartItem[];
  discountType: 'nominal' | 'percent';
  discountValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  receiptNo: string;
  createdAt: string;
  orderType: OrderType;
  tableOrCustomer: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  serviceAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  cashierName: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  instagram: string;
  receiptFooter: string;
  cashierName: string;
  taxEnabled: boolean;
  taxPercent: number;
  serviceEnabled: boolean;
  servicePercent: number;
  printerWidth: '58mm' | '80mm';
  qrisImageUrl?: string;
  dailyTarget: number;
  openHours: string;
  whatsappOrder: string;
  cashierPinEnabled: boolean;
  cashierPin: string;
}

export interface PosDatabaseSnapshot {
  version: number;
  exportedAt: string;
  categories: Category[];
  menus: MenuItem[];
  transactions: Transaction[];
  openBills: OpenBill[];
  settings: StoreSettings;
}
