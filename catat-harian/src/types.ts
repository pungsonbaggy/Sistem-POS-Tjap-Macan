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
  hpp?: number;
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

export interface PromoConfig {
  enabled: boolean;
  name: string;
  discountType: 'percent' | 'nominal';
  discountValue: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface DailyLog {
  id: string;
  dateKey: string; // YYYY-MM-DD (local date)
  createdAt: string;
  customerName?: string;
  cashierName?: string;
  note?: string;
  items: LogCartItem[];
  subtotal?: number;
  discountAmount?: number;
  promoName?: string;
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
  subtotal?: number;
  discountAmount?: number;
  promoName?: string;
  cashierName?: string;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  itemCount: number;
  itemSummary?: string;
  items?: LogCartItem[];
}

export interface AuditLog {
  id: string;
  action: 'delete_transaction';
  targetId: string;
  createdAt: string;
  reason: string;
  total: number;
  paymentMethod: PaymentMethod;
  cashierName?: string;
  itemSummary?: string;
  performedBy?: string;
}
