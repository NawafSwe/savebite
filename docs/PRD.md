# SaveBite — MVP Product Requirements Document

| | |
|---|---|
| Product | SaveBite: discounted surplus food from campus-area cafés, bakeries and restaurants, reserved online and collected in a set pickup window |
| Team | BUS 200 Group 7: Shahad Alfaifi, Raghad Alsugir, Maryam Alsalman, Alaa Alatawi |
| Document owner | Group 7 |
| Version | 1.0 (30 Nov 2026) |
| Build type | **Front-end-only simulation.** No server, no real payments, no real accounts. All data lives in the browser's `localStorage`. |
| Primary use | Live demo during the pitch (Deliverable 4, slide "Solution & Idea", which asks for an MVP or alpha prototype) and at the BUS 200 Expo on 5 Dec 2026 |

---

## 1. Background

### 1.1 Problem
Saudi Arabia loses and wastes about 4.066 million tonnes of food a year, roughly 184 kg per person, worth an estimated SAR 40 billion (MEWA). A national programme targets a 50% cut by 2030. On the merchant side, cafés and bakeries throw away food that is still suitable to eat at closing time. On the buyer side, students want affordable food near campus.

### 1.2 What the team has validated so far (source: Deliverable 3)
Buyer survey, n = 21:

| Signal | Value | What the MVP does with it |
|---|---|---|
| Safety / expiry concern | 71.4% | Every offer shows best-before time, storage note, allergens and the outlet's food-safety status |
| Food quality concern | 61.9% | Ratings after pickup; "what's typically inside" photos and descriptions; item-level listings, not mystery bags |
| Want to reduce food waste | 66.7% | Personal impact page (meals rescued, kg saved) |
| Want large discounts | 61.9% | Discount shown prominently; 30% default starting discount (team assumption to test) |
| Want nearby options | 47.6% | Distance from campus gate on every card; sort by nearest |
| Rated purchase likelihood 4–5 / 5 | 61.9% | Early demand signal, not sales |

Merchant hypotheses (not validated yet; 3–5 interviews pending): merchants join if SaveBite recovers cost with little extra effort, they control quantity, price and pickup window, and they pay commission only on completed orders.

### 1.3 Business model to simulate (from the BMC)
- **Revenue:** 15% merchant commission per *completed* (collected) order. Proposed add-on: paid featured listings. Both are team assumptions, so they are **editable settings** in the app.
- **Differentiation vs Barakah / Peekabox / delivery apps:** campus-first, **item-choice listings** (not surprise bags), **visible pickup windows**, small independent merchants.

---

## 2. Goals and non-goals

### 2.1 Goals
1. Let a judge or investor complete the **full buyer journey in under 60 seconds**: browse → open offer → reserve → see pickup code.
2. Let a presenter switch to the **merchant side** and show listing creation, order handling and pickup verification (the code the buyer got).
3. Show the **business model working** in an admin "pilot dashboard": orders, GMV, 15% commission, featured-listing revenue, collection rate, food rescued.
4. Make the **differentiators visible**: item choice, pickup-window bar, food-safety badge, campus distance.
5. Run **offline** from a laptop at the Expo, survive a page refresh, and reset to a clean demo state in one click.
6. **Arabic and English**, with full RTL layout in Arabic.

### 2.2 Non-goals (explicitly out of scope)
- Real backend, real authentication, real payments, real maps or geolocation, push notifications, emails.
- Real merchant data. All seed merchants and items are **fictional** and must look fictional (no real brand names).
- Real food-safety verification. The app simulates a checklist; it does **not** claim SFDA or municipal approval.
- Native mobile apps. The web app is mobile-first and responsive instead.

### 2.3 Success criteria for the MVP
- All acceptance tests in §9 pass.
- `npm run build` produces a static site with no errors and no console errors at runtime.
- A first-time user can reserve an offer without help (hallway test with 3 classmates).

---

## 3. Users and personas

The app has a **persona switcher** instead of sign-up passwords. Three roles:

| Role | Seed persona | Main jobs |
|---|---|---|
| Buyer (primary) | **Maryam**, 20, engineering student, budget-conscious, worried about freshness | Find a cheap meal near campus tonight, reserve it, collect it |
| Merchant (secondary) | **Crumb & Co. Bakery** (fictional), owner Faisal | List today's surplus in under a minute, see who is coming, confirm pickups |
| Pilot admin (demo/investor view) | **SaveBite team** | Approve merchants, watch pilot metrics, change business assumptions, reset demo |

A buyer can also create a new profile (name + optional email, no password) to show onboarding.

---

## 4. Core concepts and data model

All entities live in a single persisted store (see §7). IDs are short random strings. Times are stored as ISO strings and compared against the **demo clock** (§5.6), never `Date.now()` directly.

```ts
type Lang = 'en' | 'ar';
type Role = 'buyer' | 'merchant' | 'admin';
type Category = 'bakery' | 'cafe' | 'meals' | 'desserts' | 'healthy' | 'grocery';
type Allergen = 'gluten' | 'dairy' | 'eggs' | 'nuts' | 'soy' | 'sesame' | 'fish';

interface Merchant {
  id: string;
  name: string; nameAr: string;
  category: Category;
  description: string; descriptionAr: string;
  area: string; areaAr: string;          // neighbourhood label
  distanceKm: number;                    // from the campus main gate (simulated)
  address: string; addressAr: string;
  phone: string;                         // fictional
  logoEmoji: string; brandColor: string; // visual identity in cards
  verification: {
    status: 'pending' | 'verified' | 'suspended';
    licenseNo: string;                   // free text, fictional
    lastInspection: string;              // ISO date, self-declared
    checklist: { coldChain: boolean; labelling: boolean; handlerTraining: boolean; cleanPremises: boolean };
    reviewedAt?: string;
  };
  joinedAt: string;
}

interface Listing {
  id: string;
  merchantId: string;
  title: string; titleAr: string;
  description: string; descriptionAr: string;
  category: Category;
  emoji: string;                         // stands in for a photo
  originalPrice: number;                 // SAR
  price: number;                         // SAR, after discount
  quantityTotal: number;
  quantityLeft: number;                  // decremented on reservation, restored on cancel
  pickupStart: string; pickupEnd: string;// ISO, same day
  bestBefore: string;                    // ISO
  storage: 'ambient' | 'chilled' | 'hot';
  allergens: Allergen[];
  estWeightKg: number;                   // per unit, for impact maths
  status: 'active' | 'paused';
  featuredUntil?: string;                // ISO; featured add-on
  createdAt: string;
}

type OrderStatus = 'reserved' | 'ready' | 'collected' | 'cancelled' | 'no_show';

interface Order {
  id: string;
  code: string;                          // 4-digit pickup code shown to buyer
  buyerId: string; listingId: string; merchantId: string;
  quantity: number;
  unitPrice: number; unitOriginalPrice: number;
  total: number;                         // quantity × unitPrice
  commissionRate: number;                // snapshot of settings at order time
  paymentMethod: 'pay_at_pickup' | 'demo_card';
  status: OrderStatus;
  cancelledBy?: 'buyer' | 'merchant';
  createdAt: string; readyAt?: string; collectedAt?: string; cancelledAt?: string;
  review?: { stars: 1|2|3|4|5; tags: ReviewTag[]; comment?: string; at: string };
}
type ReviewTag = 'fresh' | 'as_described' | 'easy_pickup' | 'great_value' | 'friendly';

interface Buyer { id: string; name: string; email?: string; favorites: string[] /* merchantIds */; createdAt: string; }

interface Notification { id: string; to: { role: Role; id: string }; kind: NotificationKind; params: Record<string,string>; at: string; read: boolean; }
type NotificationKind = 'order_reserved' | 'order_ready' | 'order_collected' | 'order_cancelled' | 'pickup_soon' | 'no_show' | 'merchant_verified' | 'new_listing_favorite';

interface Settings {
  commissionRate: number;      // default 0.15  (BMC assumption)
  defaultDiscount: number;     // default 0.30  (VPC: "test a 30% starting discount")
  minDiscount: number;         // default 0.20  (listings below this are rejected)
  featuredFeePerDay: number;   // default 10 SAR (team assumption, editable)
  maxPerOrder: number;         // default 3
  cancelCutoffMinutes: number; // default 30: buyer can cancel until 30 min before pickupStart
}

interface Session { role: Role; buyerId?: string; merchantId?: string; lang: Lang; }
interface DemoClock { offsetMs: number; }   // virtual now = real now + offsetMs
```

### 4.1 Derived listing state (never stored)
| Derived state | Rule |
|---|---|
| `upcoming` | now < pickupStart and quantityLeft > 0 and status = active |
| `live` (pickup open) | pickupStart ≤ now < pickupEnd and quantityLeft > 0 and status = active |
| `closing_soon` | live and pickupEnd − now ≤ 30 min |
| `sold_out` | quantityLeft = 0 |
| `ended` | now ≥ pickupEnd |
| `paused` | status = paused |
| Visible to buyers | (upcoming or live) and merchant.verification.status = verified |

### 4.2 Order state machine
```
            buyer reserves
   ───────────────────────────▶ reserved ──merchant "Mark ready"──▶ ready
                                  │  │                                │
   buyer cancels (≥ cutoff) ◀─────┘  │                                │ merchant enters correct code
   merchant cancels ◀────────────────┤                                ▼
                                     │                             collected ──▶ buyer may review once
   now ≥ pickupEnd and not collected ┴──────────────▶ no_show  (applies to reserved and ready)
```
- Collecting is allowed from `reserved` or `ready`, only between pickupStart and pickupEnd + 15 min grace, and only with the matching 4-digit code.
- Cancelling (either side) restores `quantityLeft`.
- `no_show` is computed by a **sweep** that runs on app load and whenever the demo clock changes; it does **not** restore stock (food is past its window).
- Commission is earned **only** on `collected` orders (BMC: commission on completed orders only).

---

## 5. Functional requirements

Priority: **P0** = must ship for the pitch demo, **P1** = should ship, **P2** = nice to have.

### 5.1 Entry and persona switcher
| ID | Requirement | P |
|---|---|---|
| F-01 | First visit shows a welcome screen with the value proposition in one sentence, and three cards: "I want to buy food", "I run a café or bakery", "Pilot dashboard". | P0 |
| F-02 | Buyer card offers "Continue as Maryam" or "Create my profile" (name required, email optional, validated). | P0 |
| F-03 | Merchant card lists seed merchants to sign in as, and "Register my outlet" (goes to F-41). | P0 |
| F-04 | A role switcher is always reachable from the header menu, so a presenter can jump between buyer, merchant and admin in one click. | P0 |
| F-05 | Language toggle EN / العربية in the header; switching sets `dir="rtl"`, swaps fonts and mirrors layout. Choice persists. | P0 |

### 5.2 Buyer — discover
| ID | Requirement | P |
|---|---|---|
| F-10 | Discover page lists all buyer-visible listings as cards: emoji image on the merchant's colour, title, merchant name, distance, original price struck through, price, discount %, quantity left ("3 left"), and the **pickup-window bar** (§DESIGN 4.2). | P0 |
| F-11 | Category chips (All, Bakery, Café, Meals, Desserts, Healthy, Grocery) filter the list. | P0 |
| F-12 | Text search matches title, merchant name and description in both languages. | P0 |
| F-13 | Sort: Pickup soonest (default), Biggest discount, Nearest, Lowest price. | P0 |
| F-14 | "Open now" toggle shows only `live` listings. | P1 |
| F-15 | Filter "Exclude allergens" (multi-select) hides listings containing any selected allergen. | P1 |
| F-16 | Featured listings appear first within the chosen sort, with a "Featured" tag. | P1 |
| F-17 | Empty state explains why nothing shows (e.g. filters too strict) and offers "Clear filters". When every listing has ended, it says new offers usually appear in the late afternoon and suggests moving the demo clock. | P0 |
| F-18 | Hero strip at the top shows the buyer's running total ("You've rescued 4 meals and saved SAR 62") or, for new buyers, a one-line explainer. | P1 |

### 5.3 Buyer — offer detail and reservation
| ID | Requirement | P |
|---|---|---|
| F-20 | Offer page shows everything on the card plus description, best-before time, storage (ambient/chilled/hot), allergens, estimated weight, merchant card (address, distance, rating, food-safety badge), and "You save SAR X". | P0 |
| F-21 | Food-safety block: if verified, shows "Food-safety checklist completed", the checklist items and last inspection date, with a note that SaveBite checks are self-declared in this pilot. | P0 |
| F-22 | Quantity stepper limited by `quantityLeft` and `settings.maxPerOrder`. | P0 |
| F-23 | Payment choice: "Pay at pickup" (default) or "Demo card payment". The demo card option **never asks for card numbers**; it shows a 1.5 s simulated processing state and a "Paid (demo)" label. | P0 |
| F-24 | "Reserve" creates the order atomically: re-checks stock and listing visibility at click time; on failure shows a specific message (sold out / pickup ended / outlet paused). | P0 |
| F-25 | Confirmation screen: big 4-digit pickup code, merchant address, pickup window, total, "Add to my orders", and short pickup instructions ("Show this code at the counter"). | P0 |
| F-26 | Reserve is disabled when the buyer already has an active order for the same listing (prevent double-booking), with the reason shown. | P1 |
| F-27 | Heart button on merchant cards and pages toggles favourite. | P1 |

### 5.4 Buyer — orders, reviews, impact, notifications
| ID | Requirement | P |
|---|---|---|
| F-30 | "My orders" with tabs Active (reserved, ready) and Past (collected, cancelled, no_show). Each row shows status chip, code (active only), window, total. | P0 |
| F-31 | Order detail with a progress tracker: Reserved → Ready → Collected. Shows cancellation button until `cancelCutoffMinutes` before pickupStart, then explains why it is gone. | P0 |
| F-32 | After `collected`, the buyer can rate once: 1–5 stars, optional tags (Fresh, As described, Easy pickup, Great value, Friendly staff), optional comment ≤ 280 chars. | P1 |
| F-33 | Impact page: meals rescued (collected units), kg of food saved (Σ units × estWeightKg), SAR saved (Σ (original − price) × qty), favourite outlets. A note marks weight as an estimate entered by merchants. | P1 |
| F-34 | Notification bell with unread count; list of in-app notifications (order ready, pickup in 30 min, cancelled by outlet, collected, new listing from a favourite). | P1 |
| F-35 | Favourites page lists favourite outlets and their live offers. | P2 |

### 5.5 Merchant
| ID | Requirement | P |
|---|---|---|
| F-40 | Merchant dashboard "Today": stat tiles (orders to collect, collected today, revenue recovered today after commission, items rescued today), then "Next pickups" queue sorted by pickup start, then active listings. | P0 |
| F-41 | "Register my outlet": name (EN required, AR optional), category, area, distance from campus (km), address, phone, emoji logo picker, brand colour picker, food-safety checklist (4 toggles + licence no. + last inspection date). Creates merchant with status `pending`. | P0 |
| F-42 | Pending merchants see a banner: "Your outlet is waiting for review. Listings stay hidden from buyers until SaveBite verifies your food-safety checklist." They can still create listings. | P0 |
| F-43 | "New listing" form, completable in < 60 s: title (EN required, AR optional), description, category (defaults to the merchant's), emoji, original price, **discount slider** defaulting to `settings.defaultDiscount` with live "Buyer pays SAR X / you receive SAR Y after 15% commission", quantity (1–50), pickup start/end time pickers (today, end > start, end > now), best-before time (≥ pickupEnd), storage, allergens, estimated weight per unit. | P0 |
| F-44 | Validation messages are specific (e.g. "Discount must be at least 20% so the offer stands out"; "Pickup must end after it starts"). | P0 |
| F-45 | Listing management: edit (price/qty/window; quantity cannot go below reserved units), pause/resume, duplicate for tomorrow (copies with the same times next day), delete only if it has no orders. | P1 |
| F-46 | Orders tab: filter by status; actions "Mark ready", "Cancel" (with reason), and **"Confirm pickup"** which opens a 4-digit code input; wrong code shakes and shows "Code doesn't match this order". | P0 |
| F-47 | A global "Verify code" box at the top of the merchant orders page finds the matching active order by code alone (fast counter flow). | P1 |
| F-48 | Feature a listing: toggle "Feature until pickup ends" shows the fee (`featuredFeePerDay`), adds `featuredUntil`. Fee is recorded as platform revenue. | P1 |
| F-49 | Merchant insights: last-7-days bars of items rescued, sell-through rate (collected ÷ listed), no-show rate, average rating, gross sales, commission paid, net payout. | P1 |

### 5.6 Pilot admin and demo controls
| ID | Requirement | P |
|---|---|---|
| F-50 | Pilot dashboard KPIs: total orders, collected orders, collection rate, GMV (collected), SaveBite revenue (commission + featured fees), merchant payout, meals rescued, kg saved, active buyers, verified merchants. | P0 |
| F-51 | Revenue breakdown by merchant (table) and orders by status (bar). | P1 |
| F-52 | Merchant review queue: view checklist, **Approve** / **Suspend**. Approving notifies the merchant and makes their listings visible. | P0 |
| F-53 | Business assumptions panel editing `Settings` (commission, default discount, minimum discount, featured fee, max per order, cancel cutoff). Changes apply to new orders only; a note says so. | P1 |
| F-54 | **Demo clock** widget (header, all roles): shows virtual time; buttons +15 min, +1 h, "Jump to next pickup window", "Back to real time". Changing time runs the no-show sweep and "pickup soon" notifications. | P0 |
| F-55 | **Reset demo data** (with confirm dialog) reloads the seed and sets the clock to 17:30 today so seed windows are upcoming/live. | P0 |
| F-56 | Export all data as JSON file; import JSON (validated against schema version; reject with message if invalid). | P2 |
| F-57 | "Simulate activity" button: creates 5–10 random orders from synthetic buyers across live listings and collects some, so the dashboards have data in a cold demo. | P1 |

### 5.7 Cross-cutting
| ID | Requirement | P |
|---|---|---|
| F-60 | All state persists in `localStorage` under one versioned key; refreshing keeps everything. | P0 |
| F-61 | **Cross-tab sync:** a change in one tab (e.g. merchant marks ready) appears in another tab (buyer) within 1 s, via the `storage` event. The signed-in role is **per tab** (`sessionStorage`), so one window can be the buyer and another the outlet. A new tab starts with the last role used. | P1 |
| F-62 | Toasts confirm every write action using the same verb as the button ("Reserve" → "Reserved"). | P0 |
| F-63 | Every price is SAR with 2 decimals max, Latin digits in both languages. | P0 |
| F-64 | A small persistent "Demo — no real orders or payments" tag in the footer. | P0 |

---

## 6. Seed data

Seed must make the demo look alive at 17:30. Required content:

- **8 merchants**, all fictional, within 0.3–2.5 km of "Campus main gate": 3 bakeries, 2 cafés, 1 restaurant (meals), 1 desserts shop, 1 healthy/salad bar. 7 verified, **1 pending** (to demo approval). Bilingual names, e.g. "Crumb & Co. Bakery / مخبز كرمب آند كو".
- **16–20 listings** across them, pickup windows spread from 17:45 to 23:00 today, discounts 25–60%, prices SAR 5–35, quantities 2–10. At least: one `closing_soon` after a +1 h jump, one sold-out, one featured, one with nuts, one chilled.
- **Maryam** with 3 past collected orders (with reviews) and 1 favourite, so her impact page and history are not empty.
- **12 synthetic buyers** (first names only) with historical collected orders over the last 7 days so admin and merchant charts have data.
- No real brand names, no real phone numbers (use `05X XXX XXXX` format with obviously fake digits like `050 000 0001`).

The seed is a pure function `buildSeed(now: Date): AppData` so tests can call it with a fixed date.

---

## 7. Technical requirements

| Area | Decision |
|---|---|
| Stack | Vite + React 18 + TypeScript (strict) |
| Routing | `react-router-dom` with **HashRouter**, so the build works from any static host, a file share, or a single HTML file |
| State | **Zustand** with `persist` middleware → `localStorage` key `savebite:v1` (data, language, demo clock); `version` + `migrate` for schema changes. Session (current role) lives in `sessionStorage` per tab. |
| Domain logic | Pure functions in `src/domain/` (pricing, listing state, order transitions, metrics, seed). UI never mutates data directly; all writes go through store actions that call domain functions. |
| Time | `useNow()` hook ticking every 30 s, returning real time + `clock.offsetMs`. All domain functions take `now` as a parameter. |
| i18n | Own lightweight dictionary (`src/i18n/en.ts`, `ar.ts`) with a typed `t(key, params)`; key parity enforced by a test. |
| Styling | Plain CSS with design tokens (CSS variables) from `docs/DESIGN.md`; no UI framework. |
| Fonts | Self-hosted via `@fontsource` packages so the app works offline. |
| Tests | Vitest for domain logic (pricing, transitions, sweep, metrics, seed invariants, i18n parity). |
| Build outputs | `npm run build` → `dist/` static site. `npm run build:single` → one self-contained `dist-single/index.html` for sharing or offline demo. |
| Browser support | Last 2 versions of Chrome, Safari, Edge, Firefox; iOS Safari 16+. |
| Accessibility | WCAG 2.1 AA colour contrast, keyboard reachable, visible focus, `prefers-reduced-motion` respected, form errors linked with `aria-describedby`. |
| Performance | First load < 300 KB gzipped JS; Lighthouse performance ≥ 90 on desktop. |
| Errors | `localStorage` failures (quota, private mode) caught; app falls back to in-memory state and shows a banner "Changes won't be saved in this browser". |

---

## 8. Screens (summary; detail in DESIGN.md)

| Route | Screen | Role |
|---|---|---|
| `#/welcome` | Welcome + persona picker | any |
| `#/` | Discover | buyer |
| `#/offer/:id` | Offer detail + reserve panel | buyer |
| `#/orders`, `#/orders/:id` | My orders, order detail / confirmation | buyer |
| `#/outlet/:id` | Outlet page with its live offers and reviews | buyer |
| `#/saved` | Favourite outlets | buyer |
| `#/impact` | My impact | buyer |
| `#/notifications` | Notifications | any |
| `#/merchant` | Today dashboard | merchant |
| `#/merchant/listings`, `/new`, `/:id/edit` | Listings | merchant |
| `#/merchant/orders` | Orders + verify code | merchant |
| `#/merchant/insights` | Insights | merchant |
| `#/merchant/profile` | Outlet profile + food-safety checklist | merchant |
| `#/merchant/register` | Register outlet | any |
| `#/admin` | Pilot dashboard | admin |
| `#/admin/merchants` | Review queue | admin |
| `#/admin/settings` | Business assumptions + demo data | admin |

Route guards redirect to `#/welcome` if the session role doesn't match.

---

## 9. Acceptance tests (manual, run before the pitch)

1. **Fresh start:** Reset demo → welcome screen → Continue as Maryam → Discover shows ≥ 12 offers sorted by pickup time.
2. **Reserve:** open any live offer → qty 2 → Pay at pickup → Reserve → confirmation shows a 4-digit code; quantity left on the card dropped by 2.
3. **Sold out race:** with 2 tabs on the same last item, reserving in tab B after tab A shows "Sorry, this just sold out".
4. **Merchant flow:** switch to that merchant → order appears in Next pickups → Mark ready → (buyer tab shows "Ready" and a notification) → Confirm pickup with the code → status Collected; dashboard revenue increased by total × 0.85.
5. **Wrong code:** entering a wrong code shows the error and doesn't change status.
6. **Cancel cutoff:** buyer can cancel a reserved order; after advancing the clock past (pickupStart − 30 min) the cancel button is gone with an explanation.
7. **No-show:** reserve, then "+1 h" until past pickupEnd → order becomes No-show; stock not restored.
8. **New listing:** merchant creates a listing with 20% discount at 17:45–19:00 → it appears on Discover within one refresh / instantly in another tab.
9. **Validation:** discount 10% → blocked with message; end before start → blocked.
10. **Pending merchant:** register new outlet, create listing → not visible to buyers → admin approves → visible.
11. **Admin maths:** commission equals 15% × GMV of collected orders; changing commission to 12% affects only new orders.
12. **Arabic:** switch to العربية → whole UI in Arabic, RTL, prices still SAR with Latin digits, no English left in chrome.
13. **Persistence:** refresh on any page keeps state and route.
14. **Offline:** open `dist-single/index.html` with Wi-Fi off → app works.

---

## 10. Metrics the pilot would track (shown in admin, simulated here)
Orders per day, collection rate (collected ÷ (collected + no-show)), average discount, GMV, platform revenue, sell-through per merchant, repeat-buyer rate, average rating, meals and kg rescued.

## 11. Risks and open questions
| Risk / question | Note |
|---|---|
| Food-safety claims | MVP must not imply official SFDA or municipal approval. Badge text says "checklist completed", not "certified". Real requirements still to be verified (Progress Report next step 3). |
| Assumed numbers | 15% commission, 30% discount, featured fee and weights are assumptions; they are editable and labelled as such. |
| Demo fragility | Demo clock + reset button + offline single-file build mitigate live-demo failures. |
| Academic integrity | The BUS 200 brief limits AI use for submitted work. The team should check with the instructor how to present a prototype built with AI help, and disclose it. |

## 12. Milestones (for the build agent)
| M | Scope | Done when |
|---|---|---|
| M0 | Scaffold, tokens, fonts, i18n, router, store with persist, demo clock | App boots, language toggle works, tests run |
| M1 | Domain functions + seed + unit tests | `npm test` green |
| M2 | Welcome, Discover, Offer detail, Reserve, Orders | Acceptance 1–2, 6–7 |
| M3 | Merchant dashboard, listings form, orders + code verification, register | Acceptance 4–5, 8–10 |
| M4 | Admin dashboard, review queue, settings, simulate activity, reset/export/import | Acceptance 11 |
| M5 | Notifications, reviews, impact, favourites, insights, cross-tab sync, Arabic polish | Acceptance 3, 12–13 |
| M6 | Single-file build, accessibility pass, README handover | Acceptance 14; Lighthouse ≥ 90 |
