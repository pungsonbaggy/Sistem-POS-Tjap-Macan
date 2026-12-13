export type PaymentMethod = 'cash' | 'transfer' | 'qris';

export interface Category {
  id: string;
  name: string;
  emoji?: string;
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
  isBestSeller?: boolean;
  isNewMenu?: boolean;
  variants: MenuVariant[];
  createdAt: string;
  updatedAt?: string;
}

export interface LogCartItem {
  cartKey: string;
  menuId: string;
  name: string;
  unitPrice: number;
  qty: number;
  variantName?: string;
  note?: string;
}

export interface DailyLog {
  id: string;
  dateKey: string; // YYYY-MM-DD (local date)
  createdAt: string;
  customerName?: string;
  note?: string;
  items: LogCartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  proofImageUrl?: string;
  recordedBy?: string;
}

export interface DailyOverview {
  id: string;
  dateKey: string;
  createdAt: string;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  itemCount: number;
  itemSummary?: string;
  items?: LogCartItem[];
}
