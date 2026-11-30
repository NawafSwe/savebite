import type { AppData, Listing, Order, PaymentMethod } from './types';
import { isReservable } from './listing';
import { HOUR, MIN, ms, randomCode, round2, uid } from './util';

export const PICKUP_GRACE_MS = 15 * MIN;

export type ReserveError =
  | 'not_found'
  | 'not_reservable'
  | 'sold_out'
  | 'not_enough'
  | 'too_many'
  | 'already_reserved'
  | 'ended';

export type Result<T, E extends string> = { ok: true; value: T } | { ok: false; error: E };

export function activeOrderFor(data: AppData, buyerId: string, listingId: string): Order | undefined {
  return data.orders.find(
    (o) => o.buyerId === buyerId && o.listingId === listingId && (o.status === 'reserved' || o.status === 'ready'),
  );
}

export function createOrder(
  data: AppData,
  args: { buyerId: string; listingId: string; quantity: number; paymentMethod: PaymentMethod },
  now: Date,
): Result<{ data: AppData; order: Order }, ReserveError> {
  const l = data.listings.find((x) => x.id === args.listingId);
  if (!l) return { ok: false, error: 'not_found' };
  const m = data.merchants.find((x) => x.id === l.merchantId);
  if (now.getTime() >= ms(l.pickupEnd)) return { ok: false, error: 'ended' };
  if (l.quantityLeft <= 0) return { ok: false, error: 'sold_out' };
  if (!isReservable(l, m, now)) return { ok: false, error: 'not_reservable' };
  if (args.quantity < 1 || args.quantity > data.settings.maxPerOrder) return { ok: false, error: 'too_many' };
  if (args.quantity > l.quantityLeft) return { ok: false, error: 'not_enough' };
  if (activeOrderFor(data, args.buyerId, l.id)) return { ok: false, error: 'already_reserved' };

  const codes = new Set(data.orders.filter((o) => o.status === 'reserved' || o.status === 'ready').map((o) => o.code));
  const order: Order = {
    id: uid('o_'),
    code: randomCode(codes),
    buyerId: args.buyerId,
    listingId: l.id,
    merchantId: l.merchantId,
    quantity: args.quantity,
    unitPrice: l.price,
    unitOriginalPrice: l.originalPrice,
    total: round2(l.price * args.quantity),
    commissionRate: data.settings.commissionRate,
    paymentMethod: args.paymentMethod,
    status: 'reserved',
    createdAt: now.toISOString(),
    snapshot: snap(l),
  };
  const listings = data.listings.map((x) =>
    x.id === l.id ? { ...x, quantityLeft: x.quantityLeft - args.quantity } : x,
  );
  return { ok: true, value: { data: { ...data, listings, orders: [order, ...data.orders] }, order } };
}

export function snap(l: Listing): Order['snapshot'] {
  return {
    title: l.title,
    titleAr: l.titleAr,
    emoji: l.emoji,
    pickupStart: l.pickupStart,
    pickupEnd: l.pickupEnd,
    estWeightKg: l.estWeightKg,
  };
}

export function canBuyerCancel(o: Order, cutoffMinutes: number, now: Date): boolean {
  if (o.status !== 'reserved' && o.status !== 'ready') return false;
  return now.getTime() <= ms(o.snapshot.pickupStart) - cutoffMinutes * MIN;
}

export type TransitionError = 'invalid_state' | 'wrong_code' | 'outside_window' | 'not_allowed';

export function cancelOrder(
  data: AppData,
  orderId: string,
  by: 'buyer' | 'merchant',
  now: Date,
  reason?: string,
): Result<AppData, TransitionError> {
  const o = data.orders.find((x) => x.id === orderId);
  if (!o || (o.status !== 'reserved' && o.status !== 'ready')) return { ok: false, error: 'invalid_state' };
  if (by === 'buyer' && !canBuyerCancel(o, data.settings.cancelCutoffMinutes, now))
    return { ok: false, error: 'not_allowed' };
  return {
    ok: true,
    value: {
      ...data,
      orders: data.orders.map((x) =>
        x.id === orderId
          ? { ...x, status: 'cancelled', cancelledBy: by, cancelReason: reason, cancelledAt: now.toISOString() }
          : x,
      ),
      listings: data.listings.map((l) =>
        l.id === o.listingId ? { ...l, quantityLeft: Math.min(l.quantityTotal, l.quantityLeft + o.quantity) } : l,
      ),
    },
  };
}

export function markReady(data: AppData, orderId: string, now: Date): Result<AppData, TransitionError> {
  const o = data.orders.find((x) => x.id === orderId);
  if (!o || o.status !== 'reserved') return { ok: false, error: 'invalid_state' };
  return {
    ok: true,
    value: {
      ...data,
      orders: data.orders.map((x) => (x.id === orderId ? { ...x, status: 'ready', readyAt: now.toISOString() } : x)),
    },
  };
}

export function inCollectWindow(o: Order, now: Date): boolean {
  const t = now.getTime();
  return t >= ms(o.snapshot.pickupStart) && t <= ms(o.snapshot.pickupEnd) + PICKUP_GRACE_MS;
}

export function collectOrder(
  data: AppData,
  orderId: string,
  code: string,
  now: Date,
): Result<AppData, TransitionError> {
  const o = data.orders.find((x) => x.id === orderId);
  if (!o || (o.status !== 'reserved' && o.status !== 'ready')) return { ok: false, error: 'invalid_state' };
  if (code.trim() !== o.code) return { ok: false, error: 'wrong_code' };
  if (!inCollectWindow(o, now)) return { ok: false, error: 'outside_window' };
  return {
    ok: true,
    value: {
      ...data,
      orders: data.orders.map((x) =>
        x.id === orderId ? { ...x, status: 'collected', collectedAt: now.toISOString() } : x,
      ),
    },
  };
}

/** Marks reserved/ready orders as no_show once the window (plus grace) has passed. Stock is not restored. */
export function sweepNoShows(data: AppData, now: Date): { data: AppData; changed: Order[] } {
  const changed: Order[] = [];
  const orders = data.orders.map((o) => {
    if ((o.status === 'reserved' || o.status === 'ready') && now.getTime() > ms(o.snapshot.pickupEnd) + PICKUP_GRACE_MS) {
      const n: Order = { ...o, status: 'no_show' };
      changed.push(n);
      return n;
    }
    return o;
  });
  return changed.length ? { data: { ...data, orders }, changed } : { data, changed };
}

/** Orders whose pickup starts within the next hour (used for reminders). */
export function pickupSoon(data: AppData, now: Date): Order[] {
  const t = now.getTime();
  return data.orders.filter(
    (o) =>
      (o.status === 'reserved' || o.status === 'ready') &&
      ms(o.snapshot.pickupStart) - t <= 30 * MIN &&
      ms(o.snapshot.pickupStart) - t > -HOUR * 6,
  );
}
