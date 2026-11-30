import type { Allergen, Category, Listing, Merchant, Settings } from './types';
import { discountOf } from './pricing';
import { MIN, ms } from './util';

export type ListingState = 'upcoming' | 'live' | 'closing_soon' | 'sold_out' | 'ended' | 'paused';

export const CLOSING_SOON_MS = 30 * MIN;

export function listingState(l: Listing, now: Date): ListingState {
  const t = now.getTime();
  if (t >= ms(l.pickupEnd)) return 'ended';
  if (l.status === 'paused') return 'paused';
  if (l.quantityLeft <= 0) return 'sold_out';
  if (t < ms(l.pickupStart)) return 'upcoming';
  if (ms(l.pickupEnd) - t <= CLOSING_SOON_MS) return 'closing_soon';
  return 'live';
}

export function isReservable(l: Listing, m: Merchant | undefined, now: Date): boolean {
  if (!m || m.verification.status !== 'verified') return false;
  const s = listingState(l, now);
  return s === 'upcoming' || s === 'live' || s === 'closing_soon';
}

/** Buyers also see sold-out listings until the window ends (social proof), but cannot reserve them. */
export function isVisibleToBuyers(l: Listing, m: Merchant | undefined, now: Date): boolean {
  if (!m || m.verification.status !== 'verified') return false;
  const s = listingState(l, now);
  return s === 'upcoming' || s === 'live' || s === 'closing_soon' || s === 'sold_out';
}

export function isFeatured(l: Listing, now: Date): boolean {
  return !!l.featuredUntil && ms(l.featuredUntil) > now.getTime();
}

export type SortKey = 'soonest' | 'discount' | 'nearest' | 'price';

export interface DiscoverFilters {
  category: Category | 'all';
  query: string;
  sort: SortKey;
  openNow: boolean;
  excludeAllergens: Allergen[];
}

export const DEFAULT_FILTERS: DiscoverFilters = {
  category: 'all',
  query: '',
  sort: 'soonest',
  openNow: false,
  excludeAllergens: [],
};

export function filterAndSort(
  listings: Listing[],
  merchants: Merchant[],
  f: DiscoverFilters,
  now: Date,
): Listing[] {
  const mById = new Map(merchants.map((m) => [m.id, m]));
  const q = f.query.trim().toLowerCase();
  const out = listings.filter((l) => {
    const m = mById.get(l.merchantId);
    if (!isVisibleToBuyers(l, m, now)) return false;
    if (f.category !== 'all' && l.category !== f.category) return false;
    if (f.openNow) {
      const s = listingState(l, now);
      if (s !== 'live' && s !== 'closing_soon') return false;
    }
    if (f.excludeAllergens.some((a) => l.allergens.includes(a))) return false;
    if (q) {
      const hay = [l.title, l.titleAr, l.description, l.descriptionAr, m?.name, m?.nameAr]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const soldOutLast = (a: Listing, b: Listing) =>
    Number(a.quantityLeft <= 0) - Number(b.quantityLeft <= 0);
  const featuredFirst = (a: Listing, b: Listing) =>
    Number(isFeatured(b, now)) - Number(isFeatured(a, now));
  const by: Record<SortKey, (a: Listing, b: Listing) => number> = {
    soonest: (a, b) => ms(a.pickupStart) - ms(b.pickupStart) || ms(a.pickupEnd) - ms(b.pickupEnd),
    discount: (a, b) => discountOf(b.originalPrice, b.price) - discountOf(a.originalPrice, a.price),
    nearest: (a, b) => (mById.get(a.merchantId)?.distanceKm ?? 99) - (mById.get(b.merchantId)?.distanceKm ?? 99),
    price: (a, b) => a.price - b.price,
  };
  return out.sort((a, b) => soldOutLast(a, b) || featuredFirst(a, b) || by[f.sort](a, b));
}

/* ---------- Listing form validation ---------- */

export interface ListingDraft {
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  category: Category;
  emoji: string;
  originalPrice: number;
  discount: number;
  quantity: number;
  pickupStart: string; // ISO
  pickupEnd: string;
  bestBefore: string;
  storage: Listing['storage'];
  allergens: Allergen[];
  estWeightKg: number;
}

export type ListingErrorKey =
  | 'title_required'
  | 'price_invalid'
  | 'discount_too_low'
  | 'discount_too_high'
  | 'quantity_invalid'
  | 'quantity_below_reserved'
  | 'end_before_start'
  | 'end_in_past'
  | 'best_before_too_early'
  | 'weight_invalid';

export function validateListing(
  d: ListingDraft,
  settings: Settings,
  now: Date,
  reservedUnits = 0,
): Partial<Record<keyof ListingDraft, ListingErrorKey>> {
  const e: Partial<Record<keyof ListingDraft, ListingErrorKey>> = {};
  if (!d.title.trim()) e.title = 'title_required';
  if (!(d.originalPrice > 0) || d.originalPrice > 1000) e.originalPrice = 'price_invalid';
  if (d.discount < settings.minDiscount - 1e-9) e.discount = 'discount_too_low';
  else if (d.discount > 0.9 + 1e-9) e.discount = 'discount_too_high';
  if (!Number.isInteger(d.quantity) || d.quantity < 1 || d.quantity > 50) e.quantity = 'quantity_invalid';
  else if (d.quantity < reservedUnits) e.quantity = 'quantity_below_reserved';
  if (ms(d.pickupEnd) <= ms(d.pickupStart)) e.pickupEnd = 'end_before_start';
  else if (ms(d.pickupEnd) <= now.getTime()) e.pickupEnd = 'end_in_past';
  if (ms(d.bestBefore) < ms(d.pickupEnd)) e.bestBefore = 'best_before_too_early';
  if (!(d.estWeightKg > 0) || d.estWeightKg > 20) e.estWeightKg = 'weight_invalid';
  return e;
}
