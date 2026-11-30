import { round2 } from './util';

export function priceAfterDiscount(original: number, discount: number): number {
  return round2(original * (1 - discount));
}

export function discountOf(original: number, price: number): number {
  if (original <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - price / original));
}

/** Rounded whole-number percentage, e.g. 0.3 -> 30 */
export function discountPct(original: number, price: number): number {
  return Math.round(discountOf(original, price) * 100);
}

export function commissionOn(total: number, rate: number): number {
  return round2(total * rate);
}

export function merchantPayout(total: number, rate: number): number {
  return round2(total - commissionOn(total, rate));
}

export function formatSAR(n: number, lang: 'en' | 'ar' = 'en'): string {
  const v = Number.isInteger(n) ? n.toFixed(0) : n.toFixed(2);
  return lang === 'ar' ? `${v} ر.س` : `SAR ${v}`;
}
