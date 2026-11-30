import type { AppData, Order } from './types';
import { commissionOn, merchantPayout } from './pricing';
import { DAY, ms, round2, startOfDay } from './util';

const collected = (o: Order) => o.status === 'collected';

export interface BuyerImpact {
  meals: number;
  kg: number;
  saved: number;
  spent: number;
  orders: number;
}

export function buyerImpact(data: AppData, buyerId: string): BuyerImpact {
  const os = data.orders.filter((o) => o.buyerId === buyerId && collected(o));
  return {
    meals: os.reduce((s, o) => s + o.quantity, 0),
    kg: round2(os.reduce((s, o) => s + o.quantity * o.snapshot.estWeightKg, 0)),
    saved: round2(os.reduce((s, o) => s + (o.unitOriginalPrice - o.unitPrice) * o.quantity, 0)),
    spent: round2(os.reduce((s, o) => s + o.total, 0)),
    orders: os.length,
  };
}

export function merchantRating(data: AppData, merchantId: string): { avg: number; count: number } {
  const rs = data.orders.filter((o) => o.merchantId === merchantId && o.review).map((o) => o.review!.stars);
  if (!rs.length) return { avg: 0, count: 0 };
  return { avg: round2(rs.reduce((a, b) => a + b, 0) / rs.length), count: rs.length };
}

export interface MerchantToday {
  toCollect: number;
  collectedToday: number;
  payoutToday: number;
  itemsToday: number;
}

export function merchantToday(data: AppData, merchantId: string, now: Date): MerchantToday {
  const d0 = startOfDay(now).getTime();
  const mine = data.orders.filter((o) => o.merchantId === merchantId);
  const today = mine.filter((o) => o.collectedAt && ms(o.collectedAt) >= d0 && collected(o));
  return {
    toCollect: mine.filter((o) => o.status === 'reserved' || o.status === 'ready').length,
    collectedToday: today.length,
    payoutToday: round2(today.reduce((s, o) => s + merchantPayout(o.total, o.commissionRate), 0)),
    itemsToday: today.reduce((s, o) => s + o.quantity, 0),
  };
}

export interface MerchantInsights {
  days: { date: Date; items: number }[];
  listedUnits: number;
  collectedUnits: number;
  sellThrough: number;
  noShowRate: number;
  gross: number;
  commission: number;
  payout: number;
  rating: { avg: number; count: number };
}

export function merchantInsights(data: AppData, merchantId: string, now: Date): MerchantInsights {
  const mine = data.orders.filter((o) => o.merchantId === merchantId);
  const done = mine.filter(collected);
  const d0 = startOfDay(now).getTime();
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = d0 - (6 - i) * DAY;
    const items = done
      .filter((o) => o.collectedAt && ms(o.collectedAt) >= start && ms(o.collectedAt) < start + DAY)
      .reduce((s, o) => s + o.quantity, 0);
    return { date: new Date(start), items };
  });
  const listedUnits = data.listings.filter((l) => l.merchantId === merchantId).reduce((s, l) => s + l.quantityTotal, 0);
  const collectedUnits = done.reduce((s, o) => s + o.quantity, 0);
  const closed = mine.filter((o) => o.status === 'collected' || o.status === 'no_show');
  const gross = round2(done.reduce((s, o) => s + o.total, 0));
  const commission = round2(done.reduce((s, o) => s + commissionOn(o.total, o.commissionRate), 0));
  return {
    days,
    listedUnits,
    collectedUnits,
    sellThrough: listedUnits ? collectedUnits / listedUnits : 0,
    noShowRate: closed.length ? mine.filter((o) => o.status === 'no_show').length / closed.length : 0,
    gross,
    commission,
    payout: round2(gross - commission),
    rating: merchantRating(data, merchantId),
  };
}

export interface PilotKpis {
  orders: number;
  collected: number;
  collectionRate: number;
  gmv: number;
  commission: number;
  featuredFees: number;
  platformRevenue: number;
  merchantPayout: number;
  meals: number;
  kg: number;
  buyerSavings: number;
  activeBuyers: number;
  verifiedMerchants: number;
  pendingMerchants: number;
  avgDiscount: number;
  byStatus: Record<Order['status'], number>;
  byMerchant: { merchantId: string; orders: number; gmv: number; commission: number; fees: number }[];
}

export function pilotKpis(data: AppData): PilotKpis {
  const done = data.orders.filter(collected);
  const closed = data.orders.filter((o) => o.status === 'collected' || o.status === 'no_show');
  const gmv = round2(done.reduce((s, o) => s + o.total, 0));
  const commission = round2(done.reduce((s, o) => s + commissionOn(o.total, o.commissionRate), 0));
  const featuredFees = round2(data.fees.reduce((s, f) => s + f.amount, 0));
  const byStatus = { reserved: 0, ready: 0, collected: 0, cancelled: 0, no_show: 0 } as PilotKpis['byStatus'];
  data.orders.forEach((o) => (byStatus[o.status] += 1));
  const byMerchant = data.merchants
    .map((m) => {
      const mo = done.filter((o) => o.merchantId === m.id);
      return {
        merchantId: m.id,
        orders: mo.length,
        gmv: round2(mo.reduce((s, o) => s + o.total, 0)),
        commission: round2(mo.reduce((s, o) => s + commissionOn(o.total, o.commissionRate), 0)),
        fees: round2(data.fees.filter((f) => f.merchantId === m.id).reduce((s, f) => s + f.amount, 0)),
      };
    })
    .sort((a, b) => b.gmv - a.gmv);
  const discounts = done.map((o) => 1 - o.unitPrice / o.unitOriginalPrice);
  return {
    orders: data.orders.length,
    collected: done.length,
    collectionRate: closed.length ? done.length / closed.length : 0,
    gmv,
    commission,
    featuredFees,
    platformRevenue: round2(commission + featuredFees),
    merchantPayout: round2(gmv - commission),
    meals: done.reduce((s, o) => s + o.quantity, 0),
    kg: round2(done.reduce((s, o) => s + o.quantity * o.snapshot.estWeightKg, 0)),
    buyerSavings: round2(done.reduce((s, o) => s + (o.unitOriginalPrice - o.unitPrice) * o.quantity, 0)),
    activeBuyers: new Set(data.orders.map((o) => o.buyerId)).size,
    verifiedMerchants: data.merchants.filter((m) => m.verification.status === 'verified').length,
    pendingMerchants: data.merchants.filter((m) => m.verification.status === 'pending').length,
    avgDiscount: discounts.length ? discounts.reduce((a, b) => a + b, 0) / discounts.length : 0,
    byStatus,
    byMerchant,
  };
}
