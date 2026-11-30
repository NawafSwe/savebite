import { describe, expect, it } from 'vitest';
import { buildSeed, demoStartTime, SARA_ID } from './seed';
import { filterAndSort, DEFAULT_FILTERS, isVisibleToBuyers, listingState, validateListing } from './listing';
import { cancelOrder, collectOrder, createOrder, markReady, sweepNoShows, canBuyerCancel } from './orders';
import { commissionOn, merchantPayout, priceAfterDiscount, discountPct } from './pricing';
import { buyerImpact, pilotKpis, merchantInsights } from './metrics';
import { HOUR, MIN, atTime } from './util';

const NOW = demoStartTime(new Date('2026-12-05T12:00:00'));
const seed = () => buildSeed(NOW);
const at = (h: number, m = 0) => atTime(NOW, h, m);

describe('pricing', () => {
  it('applies discount and commission', () => {
    expect(priceAfterDiscount(24, 0.4)).toBe(14.4);
    expect(discountPct(24, 14.4)).toBe(40);
    expect(commissionOn(100, 0.15)).toBe(15);
    expect(merchantPayout(28.8, 0.15)).toBe(24.48);
  });
});

describe('seed', () => {
  it('is deterministic', () => {
    expect(JSON.stringify(buildSeed(NOW))).toBe(JSON.stringify(buildSeed(NOW)));
  });
  it('has the required shape', () => {
    const d = seed();
    expect(d.merchants).toHaveLength(8);
    expect(d.merchants.filter((m) => m.verification.status === 'pending')).toHaveLength(1);
    const visible = filterAndSort(d.listings, d.merchants, DEFAULT_FILTERS, NOW);
    expect(visible.length).toBeGreaterThanOrEqual(12);
    expect(visible.some((l) => l.quantityLeft === 0)).toBe(true);
    expect(d.listings.some((l) => l.featuredUntil)).toBe(true);
    expect(buyerImpact(d, SARA_ID).meals).toBeGreaterThan(0);
  });
  it('never has negative stock or duplicate active codes', () => {
    const d = seed();
    expect(d.listings.every((l) => l.quantityLeft >= 0 && l.quantityLeft <= l.quantityTotal)).toBe(true);
    const active = d.orders.filter((o) => o.status === 'reserved' || o.status === 'ready').map((o) => o.code);
    expect(new Set(active).size).toBe(active.length);
  });
  it('pending merchant listings are hidden', () => {
    const d = seed();
    const bean = d.listings.find((l) => l.merchantId === 'm_bean')!;
    expect(isVisibleToBuyers(bean, d.merchants.find((m) => m.id === 'm_bean'), NOW)).toBe(false);
  });
});

describe('listing state', () => {
  it('moves through upcoming → live → closing_soon → ended', () => {
    const l = seed().listings.find((x) => x.id === 'l_t0')!; // 18:00–19:30
    expect(listingState(l, at(17, 30))).toBe('upcoming');
    expect(listingState(l, at(18, 10))).toBe('live');
    expect(listingState(l, at(19, 10))).toBe('closing_soon');
    expect(listingState(l, at(19, 30))).toBe('ended');
  });
  it('sorts featured first and sold out last', () => {
    const d = seed();
    const r = filterAndSort(d.listings, d.merchants, DEFAULT_FILTERS, NOW);
    expect(r[0].featuredUntil).toBeTruthy();
    expect(r[r.length - 1].quantityLeft).toBe(0);
  });
});

describe('order lifecycle', () => {
  it('reserve → ready → collect', () => {
    let d = seed();
    const before = d.listings.find((l) => l.id === 'l_t4')!.quantityLeft;
    const r = createOrder(d, { buyerId: SARA_ID, listingId: 'l_t4', quantity: 2, paymentMethod: 'pay_at_pickup' }, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    d = r.value.data;
    const o = r.value.order;
    expect(d.listings.find((l) => l.id === 'l_t4')!.quantityLeft).toBe(before - 2);
    expect(o.code).toMatch(/^\d{4}$/);
    // duplicate booking blocked
    const dup = createOrder(d, { buyerId: SARA_ID, listingId: 'l_t4', quantity: 1, paymentMethod: 'pay_at_pickup' }, NOW);
    expect(dup.ok).toBe(false);
    const rd = markReady(d, o.id, NOW);
    expect(rd.ok).toBe(true);
    if (!rd.ok) return;
    d = rd.value;
    // before window: outside_window
    expect(collectOrder(d, o.id, o.code, NOW)).toEqual({ ok: false, error: 'outside_window' });
    expect(collectOrder(d, o.id, '0000', at(19, 10))).toEqual({ ok: false, error: 'wrong_code' });
    const c = collectOrder(d, o.id, o.code, at(19, 10));
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.value.orders.find((x) => x.id === o.id)!.status).toBe('collected');
  });

  it('blocks sold out and over-limit', () => {
    const d = seed();
    expect(createOrder(d, { buyerId: SARA_ID, listingId: 'l_t10', quantity: 1, paymentMethod: 'pay_at_pickup' }, NOW)).toEqual({ ok: false, error: 'sold_out' });
    expect(createOrder(d, { buyerId: SARA_ID, listingId: 'l_t4', quantity: 9, paymentMethod: 'pay_at_pickup' }, NOW)).toEqual({ ok: false, error: 'too_many' });
  });

  it('cancel restores stock and respects cutoff', () => {
    let d = seed();
    const r = createOrder(d, { buyerId: SARA_ID, listingId: 'l_t4', quantity: 1, paymentMethod: 'pay_at_pickup' }, NOW); // 19:00 start
    if (!r.ok) throw new Error();
    d = r.value.data;
    expect(canBuyerCancel(r.value.order, 30, at(18, 30))).toBe(true);
    expect(canBuyerCancel(r.value.order, 30, at(18, 31))).toBe(false);
    const c = cancelOrder(d, r.value.order.id, 'buyer', NOW);
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.value.listings.find((l) => l.id === 'l_t4')!.quantityLeft).toBe(5);
  });

  it('sweeps no-shows after window + grace without restoring stock', () => {
    let d = seed();
    const r = createOrder(d, { buyerId: SARA_ID, listingId: 'l_t2', quantity: 1, paymentMethod: 'pay_at_pickup' }, NOW); // 17:45–18:45
    if (!r.ok) throw new Error();
    d = r.value.data;
    const left = d.listings.find((l) => l.id === 'l_t2')!.quantityLeft;
    expect(sweepNoShows(d, at(18, 55)).changed.find((o) => o.id === r.value.order.id)).toBeUndefined();
    const s = sweepNoShows(d, at(19, 5));
    expect(s.data.orders.find((o) => o.id === r.value.order.id)!.status).toBe('no_show');
    expect(s.data.listings.find((l) => l.id === 'l_t2')!.quantityLeft).toBe(left);
  });
});

describe('metrics', () => {
  it('commission is rate × GMV of collected orders', () => {
    const k = pilotKpis(seed());
    expect(k.commission).toBeCloseTo(k.gmv * 0.15, 0);
    expect(k.platformRevenue).toBeCloseTo(k.commission + k.featuredFees, 2);
    expect(k.collectionRate).toBeGreaterThan(0.8);
  });
  it('merchant insights cover 7 days', () => {
    const i = merchantInsights(seed(), 'm_crumb', NOW);
    expect(i.days).toHaveLength(7);
    expect(i.collectedUnits).toBeLessThanOrEqual(i.listedUnits);
  });
});

describe('listing validation', () => {
  const s = seed().settings;
  const base = {
    title: 'Test', titleAr: '', description: '', descriptionAr: '', category: 'bakery' as const, emoji: '🥐',
    originalPrice: 20, discount: 0.3, quantity: 3,
    pickupStart: at(18).toISOString(), pickupEnd: at(19).toISOString(), bestBefore: at(23).toISOString(),
    storage: 'ambient' as const, allergens: [], estWeightKg: 0.3,
  };
  it('accepts a valid draft', () => expect(validateListing(base, s, NOW)).toEqual({}));
  it('rejects low discount and bad window', () => {
    expect(validateListing({ ...base, discount: 0.1 }, s, NOW).discount).toBe('discount_too_low');
    expect(validateListing({ ...base, pickupEnd: at(17, 50).toISOString() }, s, NOW).pickupEnd).toBe('end_before_start');
    expect(validateListing({ ...base, quantity: 1 }, s, NOW, 2).quantity).toBe('quantity_below_reserved');
  });
});

void HOUR; void MIN;
