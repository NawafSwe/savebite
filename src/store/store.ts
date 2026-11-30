import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AppData, AppNotification, Buyer, Lang, Listing, Merchant, NotificationKind, PaymentMethod, Review, Role, Session, Settings,
} from '../domain/types';
import { buildSeed, demoStartTime } from '../domain/seed';
import {
  cancelOrder, collectOrder, createOrder, markReady, pickupSoon, sweepNoShows, type ReserveError, type TransitionError,
} from '../domain/orders';
import { isReservable, listingState, type ListingDraft } from '../domain/listing';
import { priceAfterDiscount, merchantPayout } from '../domain/pricing';
import { DAY, MIN, ms, uid } from '../domain/util';
import { safeStorage, STORE_KEY, STORE_VERSION, storageStatus } from './persist';

const SESSION_KEY = 'savebite:session';
const LAST_SESSION_KEY = 'savebite:lastSession';

/* ---------------- time ---------------- */

export function virtualNow(offsetMs: number): Date {
  return new Date(Date.now() + offsetMs);
}

function freshDemo() {
  const real = new Date();
  const start = demoStartTime(real);
  return { data: buildSeed(start), clockOffsetMs: start.getTime() - real.getTime() };
}

/* ---------------- notifications ---------------- */

function notify(
  data: AppData,
  to: { role: Role; id: string },
  kind: NotificationKind,
  params: Record<string, string>,
  now: Date,
  link?: string,
): AppData {
  const n: AppNotification = { id: uid('n_'), to, kind, params, link, at: now.toISOString(), read: false };
  return { ...data, notifications: [n, ...data.notifications].slice(0, 300) };
}

const titleParams = (o: { snapshot: { title: string; titleAr: string } }) => ({
  title: o.snapshot.title,
  titleAr: o.snapshot.titleAr,
});

/* ---------------- state ---------------- */

export interface AppState {
  data: AppData;
  session: Session;
  lang: Lang;
  clockOffsetMs: number;

  now: () => Date;
  setLang: (l: Lang) => void;
  signIn: (s: Session) => void;
  signOut: () => void;

  // buyer
  createBuyer: (name: string, email?: string) => string;
  reserve: (listingId: string, quantity: number, paymentMethod: PaymentMethod) => { ok: true; orderId: string; code: string } | { ok: false; error: ReserveError };
  cancelAsBuyer: (orderId: string) => boolean;
  review: (orderId: string, review: Omit<Review, 'at'>) => void;
  toggleFavorite: (merchantId: string) => void;
  markNotificationsRead: () => void;

  // merchant
  registerMerchant: (m: Omit<Merchant, 'id' | 'joinedAt' | 'verification'> & { verification: Omit<Merchant['verification'], 'status' | 'reviewedAt'> }) => string;
  updateMerchant: (id: string, patch: Partial<Merchant>) => void;
  createListing: (draft: ListingDraft) => Listing;
  updateListing: (id: string, draft: ListingDraft) => void;
  setListingStatus: (id: string, status: Listing['status']) => void;
  duplicateListing: (id: string) => void;
  deleteListing: (id: string) => boolean;
  featureListing: (id: string) => void;
  markOrderReady: (orderId: string) => boolean;
  collect: (orderId: string, code: string) => { ok: true; payout: number } | { ok: false; error: TransitionError };
  cancelAsMerchant: (orderId: string, reason: string) => boolean;

  // admin
  setMerchantStatus: (id: string, status: Merchant['verification']['status']) => void;
  updateSettings: (s: Settings) => void;
  simulateActivity: () => number;
  resetDemo: () => void;
  importData: (raw: unknown) => boolean;

  // clock
  advanceClock: (deltaMs: number) => void;
  jumpToNextWindow: () => void;
  realTime: () => void;
  tick: () => void;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      const init = freshDemo();
      const now = () => virtualNow(get().clockOffsetMs);
      const apply = (fn: (d: AppData, n: Date) => AppData) => set((s) => ({ data: fn(s.data, virtualNow(s.clockOffsetMs)) }));

      return {
        data: init.data,
        session: loadSession(),
        lang: 'en',
        clockOffsetMs: init.clockOffsetMs,

        now,
        setLang: (lang) => set({ lang }),
        signIn: (session) => set({ session }),
        signOut: () => set({ session: { role: null } }),

        /* ---------- buyer ---------- */
        createBuyer: (name, email) => {
          const b: Buyer = { id: uid('b_'), name: name.trim(), email: email?.trim() || undefined, favorites: [], createdAt: now().toISOString() };
          set((s) => ({ data: { ...s.data, buyers: [...s.data.buyers, b] }, session: { role: 'buyer', buyerId: b.id } }));
          return b.id;
        },

        reserve: (listingId, quantity, paymentMethod) => {
          const s = get();
          const buyerId = s.session.buyerId;
          if (!buyerId) return { ok: false, error: 'not_reservable' };
          const n = now();
          const r = createOrder(s.data, { buyerId, listingId, quantity, paymentMethod }, n);
          if (!r.ok) return r;
          const o = r.value.order;
          const buyer = s.data.buyers.find((b) => b.id === buyerId);
          const d = notify(r.value.data, { role: 'merchant', id: o.merchantId }, 'order_reserved',
            { code: o.code, qty: String(o.quantity), ...titleParams(o), buyer: buyer?.name ?? '' }, n, '/merchant/orders');
          set({ data: d });
          return { ok: true, orderId: o.id, code: o.code };
        },

        cancelAsBuyer: (orderId) => {
          const n = now();
          const r = cancelOrder(get().data, orderId, 'buyer', n);
          if (!r.ok) return false;
          const o = r.value.orders.find((x) => x.id === orderId)!;
          set({ data: notify(r.value, { role: 'merchant', id: o.merchantId }, 'order_cancelled', titleParams(o), n, '/merchant/orders') });
          return true;
        },

        review: (orderId, review) =>
          apply((d, n) => ({
            ...d,
            orders: d.orders.map((o) => (o.id === orderId && o.status === 'collected' && !o.review ? { ...o, review: { ...review, at: n.toISOString() } } : o)),
          })),

        toggleFavorite: (merchantId) => {
          const id = get().session.buyerId;
          if (!id) return;
          apply((d) => ({
            ...d,
            buyers: d.buyers.map((b) =>
              b.id === id ? { ...b, favorites: b.favorites.includes(merchantId) ? b.favorites.filter((x) => x !== merchantId) : [...b.favorites, merchantId] } : b,
            ),
          }));
        },

        markNotificationsRead: () => {
          const { session } = get();
          const me = meKey(session);
          if (!me) return;
          apply((d) => ({ ...d, notifications: d.notifications.map((n) => (n.to.role === me.role && n.to.id === me.id ? { ...n, read: true } : n)) }));
        },

        /* ---------- merchant ---------- */
        registerMerchant: (m) => {
          const n = now();
          const merchant: Merchant = { ...m, id: uid('m_'), joinedAt: n.toISOString(), verification: { ...m.verification, status: 'pending' } };
          set((s) => ({
            data: notify({ ...s.data, merchants: [...s.data.merchants, merchant] }, { role: 'admin', id: 'admin' }, 'merchant_pending',
              { merchant: merchant.name, merchantAr: merchant.nameAr || merchant.name }, n, '/admin/merchants'),
            session: { role: 'merchant', merchantId: merchant.id },
          }));
          return merchant.id;
        },

        updateMerchant: (id, patch) => apply((d) => ({ ...d, merchants: d.merchants.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),

        createListing: (draft) => {
          const s = get();
          const n = now();
          const merchantId = s.session.merchantId!;
          const l: Listing = {
            id: uid('l_'),
            merchantId,
            ...fromDraft(draft),
            quantityLeft: draft.quantity,
            status: 'active',
            createdAt: n.toISOString(),
          };
          let d: AppData = { ...s.data, listings: [l, ...s.data.listings] };
          const m = d.merchants.find((x) => x.id === merchantId);
          if (m?.verification.status === 'verified') {
            const alreadyToday = (b: Buyer) =>
              d.notifications.some((x) => x.kind === 'new_listing_favorite' && x.to.id === b.id && x.params.merchantId === merchantId && n.getTime() - ms(x.at) < 3 * 60 * MIN);
            for (const b of d.buyers.filter((b) => b.favorites.includes(merchantId) && !b.synthetic && !alreadyToday(b))) {
              d = notify(d, { role: 'buyer', id: b.id }, 'new_listing_favorite', { merchant: m.name, merchantAr: m.nameAr || m.name, merchantId }, n, `/offer/${l.id}`);
            }
          }
          set({ data: d });
          return l;
        },

        updateListing: (id, draft) =>
          apply((d) => ({
            ...d,
            listings: d.listings.map((l) => {
              if (l.id !== id) return l;
              const reserved = l.quantityTotal - l.quantityLeft;
              return { ...l, ...fromDraft(draft), quantityLeft: Math.max(0, draft.quantity - reserved) };
            }),
          })),

        setListingStatus: (id, status) => apply((d) => ({ ...d, listings: d.listings.map((l) => (l.id === id ? { ...l, status } : l)) })),

        duplicateListing: (id) =>
          apply((d, n) => {
            const l = d.listings.find((x) => x.id === id);
            if (!l) return d;
            const shift = (iso: string) => new Date(ms(iso) + DAY).toISOString();
            const copy: Listing = {
              ...l, id: uid('l_'), quantityLeft: l.quantityTotal, status: 'active', featuredUntil: undefined,
              pickupStart: shift(l.pickupStart), pickupEnd: shift(l.pickupEnd), bestBefore: shift(l.bestBefore), createdAt: n.toISOString(),
            };
            return { ...d, listings: [copy, ...d.listings] };
          }),

        deleteListing: (id) => {
          if (get().data.orders.some((o) => o.listingId === id)) return false;
          apply((d) => ({ ...d, listings: d.listings.filter((l) => l.id !== id) }));
          return true;
        },

        featureListing: (id) =>
          apply((d, n) => {
            const l = d.listings.find((x) => x.id === id);
            if (!l) return d;
            return {
              ...d,
              listings: d.listings.map((x) => (x.id === id ? { ...x, featuredUntil: x.pickupEnd } : x)),
              fees: [...d.fees, { id: uid('f_'), merchantId: l.merchantId, listingId: id, amount: d.settings.featuredFeePerDay, at: n.toISOString() }],
            };
          }),

        markOrderReady: (orderId) => {
          const n = now();
          const r = markReady(get().data, orderId, n);
          if (!r.ok) return false;
          const o = r.value.orders.find((x) => x.id === orderId)!;
          set({ data: notify(r.value, { role: 'buyer', id: o.buyerId }, 'order_ready', { ...titleParams(o), code: o.code }, n, `/orders/${o.id}`) });
          return true;
        },

        collect: (orderId, code) => {
          const n = now();
          const r = collectOrder(get().data, orderId, code, n);
          if (!r.ok) return r;
          const o = r.value.orders.find((x) => x.id === orderId)!;
          set({ data: notify(r.value, { role: 'buyer', id: o.buyerId }, 'order_collected', titleParams(o), n, `/orders/${o.id}`) });
          return { ok: true, payout: merchantPayout(o.total, o.commissionRate) };
        },

        cancelAsMerchant: (orderId, reason) => {
          const n = now();
          const r = cancelOrder(get().data, orderId, 'merchant', n, reason);
          if (!r.ok) return false;
          const o = r.value.orders.find((x) => x.id === orderId)!;
          set({ data: notify(r.value, { role: 'buyer', id: o.buyerId }, 'order_cancelled', titleParams(o), n, `/orders/${o.id}`) });
          return true;
        },

        /* ---------- admin ---------- */
        setMerchantStatus: (id, status) =>
          apply((d, n) => {
            const m = d.merchants.find((x) => x.id === id);
            if (!m) return d;
            let next: AppData = {
              ...d,
              merchants: d.merchants.map((x) => (x.id === id ? { ...x, verification: { ...x.verification, status, reviewedAt: n.toISOString() } } : x)),
            };
            if (status === 'verified') next = notify(next, { role: 'merchant', id }, 'merchant_verified', { merchant: m.name, merchantAr: m.nameAr || m.name }, n, '/merchant');
            return next;
          }),

        updateSettings: (settings) => apply((d) => ({ ...d, settings })),

        simulateActivity: () => {
          const s = get();
          const n = now();
          let d = s.data;
          const synth = d.buyers.filter((b) => b.synthetic);
          const mById = new Map(d.merchants.map((m) => [m.id, m]));
          const pool = d.listings.filter((l) => isReservable(l, mById.get(l.merchantId), n));
          const target = 5 + Math.floor(Math.random() * 6);
          let made = 0;
          for (let i = 0; i < target * 4 && made < target && pool.length; i++) {
            const l = pool[Math.floor(Math.random() * pool.length)];
            const b = synth[Math.floor(Math.random() * synth.length)];
            const fresh = d.listings.find((x) => x.id === l.id)!;
            if (fresh.quantityLeft < 1) continue;
            const r = createOrder(d, { buyerId: b.id, listingId: l.id, quantity: 1 + Math.floor(Math.random() * Math.min(2, fresh.quantityLeft)), paymentMethod: Math.random() < 0.5 ? 'pay_at_pickup' : 'demo_card' }, n);
            if (!r.ok) continue;
            d = notify(r.value.data, { role: 'merchant', id: l.merchantId }, 'order_reserved', { code: r.value.order.code, qty: String(r.value.order.quantity), ...titleParams(r.value.order), buyer: b.name }, n, '/merchant/orders');
            made++;
            const st = listingState(fresh, n);
            if ((st === 'live' || st === 'closing_soon') && Math.random() < 0.6) {
              const c = collectOrder(d, r.value.order.id, r.value.order.code, n);
              if (c.ok) d = c.value;
            }
          }
          set({ data: d });
          return made;
        },

        resetDemo: () => {
          const f = freshDemo();
          set((s) => ({ data: f.data, clockOffsetMs: f.clockOffsetMs, session: s.session.role === 'merchant' && !f.data.merchants.some((m) => m.id === s.session.merchantId) ? { role: null } : s.session }));
        },

        importData: (raw) => {
          const x = raw as { data?: AppData; clockOffsetMs?: number };
          const d = x?.data;
          const ok = !!d && ['merchants', 'listings', 'orders', 'buyers', 'notifications', 'fees'].every((k) => Array.isArray((d as unknown as Record<string, unknown>)[k])) && typeof d.settings === 'object';
          if (!ok) return false;
          set({ data: d!, clockOffsetMs: typeof x.clockOffsetMs === 'number' ? x.clockOffsetMs : get().clockOffsetMs });
          return true;
        },

        /* ---------- clock ---------- */
        advanceClock: (delta) => {
          set((s) => ({ clockOffsetMs: s.clockOffsetMs + delta }));
          get().tick();
        },
        jumpToNextWindow: () => {
          const s = get();
          const t = now().getTime();
          const starts = [
            ...s.data.listings.filter((l) => l.status === 'active' && l.quantityLeft > 0).map((l) => ms(l.pickupStart)),
            ...s.data.orders.filter((o) => o.status === 'reserved' || o.status === 'ready').map((o) => ms(o.snapshot.pickupStart)),
          ].filter((x) => x > t);
          if (!starts.length) return;
          const next = Math.min(...starts) + MIN;
          set((st) => ({ clockOffsetMs: st.clockOffsetMs + (next - t) }));
          get().tick();
        },
        realTime: () => {
          set({ clockOffsetMs: 0 });
          get().tick();
        },
        tick: () => {
          const s = get();
          const n = now();
          let { data, changed } = sweepNoShows(s.data, n);
          for (const o of changed) {
            data = notify(data, { role: 'buyer', id: o.buyerId }, 'no_show', titleParams(o), n, `/orders/${o.id}`);
          }
          for (const o of pickupSoon(data, n)) {
            const sent = data.notifications.some((x) => x.kind === 'pickup_soon' && x.params.orderId === o.id);
            if (!sent && ms(o.snapshot.pickupStart) >= n.getTime() - 60 * MIN) {
              data = notify(data, { role: 'buyer', id: o.buyerId }, 'pickup_soon',
                { ...titleParams(o), orderId: o.id, time: new Date(o.snapshot.pickupStart).toISOString() }, n, `/orders/${o.id}`);
            }
          }
          if (data !== s.data) set({ data });
        },
      };
    },
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => safeStorage),
      // Session is NOT shared: each tab keeps its own role (see loadSession), so a buyer tab and an outlet tab can run side by side.
      partialize: (s) => ({ data: s.data, lang: s.lang, clockOffsetMs: s.clockOffsetMs }),
      merge: (persisted, current) => ({ ...current, ...(persisted as Partial<AppState>), session: current.session }),
      migrate: (persisted) => persisted as AppState,
    },
  ),
);

function fromDraft(d: ListingDraft) {
  return {
    title: d.title.trim(),
    titleAr: d.titleAr.trim(),
    description: d.description.trim(),
    descriptionAr: d.descriptionAr.trim(),
    category: d.category,
    emoji: d.emoji,
    originalPrice: d.originalPrice,
    price: priceAfterDiscount(d.originalPrice, d.discount),
    quantityTotal: d.quantity,
    pickupStart: d.pickupStart,
    pickupEnd: d.pickupEnd,
    bestBefore: d.bestBefore,
    storage: d.storage,
    allergens: d.allergens,
    estWeightKg: d.estWeightKg,
  };
}

export function meKey(session: Session): { role: Role; id: string } | null {
  if (session.role === 'buyer' && session.buyerId) return { role: 'buyer', id: session.buyerId };
  if (session.role === 'merchant' && session.merchantId) return { role: 'merchant', id: session.merchantId };
  if (session.role === 'admin') return { role: 'admin', id: 'admin' };
  return null;
}

export { storageStatus };

/* ---------------- per-tab session ---------------- */
function loadSession(): Session {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY) ?? window.localStorage.getItem(LAST_SESSION_KEY);
    if (raw) return JSON.parse(raw) as Session;
  } catch {
    /* storage unavailable */
  }
  return { role: null };
}

if (typeof window !== 'undefined') {
  useApp.subscribe((s, prev) => {
    if (s.session === prev.session) return;
    try {
      const v = JSON.stringify(s.session);
      window.sessionStorage.setItem(SESSION_KEY, v);
      window.localStorage.setItem(LAST_SESSION_KEY, v); // a newly opened tab starts where you left off
    } catch {
      /* ignore */
    }
  });
}

/* ---------------- cross-tab sync ---------------- */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY) void useApp.persist.rehydrate();
  });
}
