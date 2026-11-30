export type Lang = 'en' | 'ar';
export type Role = 'buyer' | 'merchant' | 'admin';
export type Category = 'bakery' | 'cafe' | 'meals' | 'desserts' | 'healthy' | 'grocery';
export type Allergen = 'gluten' | 'dairy' | 'eggs' | 'nuts' | 'soy' | 'sesame' | 'fish';
export type Storage = 'ambient' | 'chilled' | 'hot';

export const CATEGORIES: Category[] = ['bakery', 'cafe', 'meals', 'desserts', 'healthy', 'grocery'];
export const ALLERGENS: Allergen[] = ['gluten', 'dairy', 'eggs', 'nuts', 'soy', 'sesame', 'fish'];
export const STORAGES: Storage[] = ['ambient', 'chilled', 'hot'];

export interface SafetyChecklist {
  coldChain: boolean;
  labelling: boolean;
  handlerTraining: boolean;
  cleanPremises: boolean;
}

export interface Merchant {
  id: string;
  name: string;
  nameAr: string;
  category: Category;
  description: string;
  descriptionAr: string;
  area: string;
  areaAr: string;
  distanceKm: number;
  address: string;
  addressAr: string;
  phone: string;
  logoEmoji: string;
  brandColor: string;
  verification: {
    status: 'pending' | 'verified' | 'suspended';
    licenseNo: string;
    lastInspection: string;
    checklist: SafetyChecklist;
    reviewedAt?: string;
  };
  joinedAt: string;
}

export interface Listing {
  id: string;
  merchantId: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  category: Category;
  emoji: string;
  originalPrice: number;
  price: number;
  quantityTotal: number;
  quantityLeft: number;
  pickupStart: string;
  pickupEnd: string;
  bestBefore: string;
  storage: Storage;
  allergens: Allergen[];
  estWeightKg: number;
  status: 'active' | 'paused';
  featuredUntil?: string;
  createdAt: string;
}

export type OrderStatus = 'reserved' | 'ready' | 'collected' | 'cancelled' | 'no_show';
export type ReviewTag = 'fresh' | 'as_described' | 'easy_pickup' | 'great_value' | 'friendly';
export const REVIEW_TAGS: ReviewTag[] = ['fresh', 'as_described', 'easy_pickup', 'great_value', 'friendly'];
export type PaymentMethod = 'pay_at_pickup' | 'demo_card';

export interface Review {
  stars: 1 | 2 | 3 | 4 | 5;
  tags: ReviewTag[];
  comment?: string;
  at: string;
}

export interface Order {
  id: string;
  code: string;
  buyerId: string;
  listingId: string;
  merchantId: string;
  quantity: number;
  unitPrice: number;
  unitOriginalPrice: number;
  total: number;
  commissionRate: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  cancelledBy?: 'buyer' | 'merchant';
  cancelReason?: string;
  createdAt: string;
  readyAt?: string;
  collectedAt?: string;
  cancelledAt?: string;
  review?: Review;
  /** Denormalised so history survives listing deletion. */
  snapshot: { title: string; titleAr: string; emoji: string; pickupStart: string; pickupEnd: string; estWeightKg: number };
}

export interface Buyer {
  id: string;
  name: string;
  email?: string;
  favorites: string[];
  synthetic?: boolean;
  createdAt: string;
}

export type NotificationKind =
  | 'order_reserved'
  | 'order_ready'
  | 'order_collected'
  | 'order_cancelled'
  | 'pickup_soon'
  | 'no_show'
  | 'merchant_verified'
  | 'merchant_pending'
  | 'new_listing_favorite';

export interface AppNotification {
  id: string;
  to: { role: Role; id: string };
  kind: NotificationKind;
  params: Record<string, string>;
  link?: string;
  at: string;
  read: boolean;
}

export interface FeeRecord {
  id: string;
  merchantId: string;
  listingId: string;
  amount: number;
  at: string;
}

export interface Settings {
  commissionRate: number;
  defaultDiscount: number;
  minDiscount: number;
  featuredFeePerDay: number;
  maxPerOrder: number;
  cancelCutoffMinutes: number;
}

export const DEFAULT_SETTINGS: Settings = {
  commissionRate: 0.15,
  defaultDiscount: 0.3,
  minDiscount: 0.2,
  featuredFeePerDay: 10,
  maxPerOrder: 3,
  cancelCutoffMinutes: 30,
};

export interface AppData {
  merchants: Merchant[];
  listings: Listing[];
  orders: Order[];
  buyers: Buyer[];
  notifications: AppNotification[];
  fees: FeeRecord[];
  settings: Settings;
}

export interface Session {
  role: Role | null;
  buyerId?: string;
  merchantId?: string;
}
