# CLAUDE.md — build rules for SaveBite

You are building (or extending) the SaveBite front-end MVP. Read `docs/PRD.md` and `docs/DESIGN.md` first.

## Ground rules
- **Front-end only.** No server, no network calls at runtime, no analytics. All state goes through the Zustand store in `src/store/` and persists to `localStorage` key `savebite:v1`. The signed-in role is per tab (`sessionStorage`), so never put it back into the shared persisted state.
- **Domain logic is pure** and lives in `src/domain/`. Every function that depends on time takes `now: Date` as a parameter. Never call `Date.now()` or `new Date()` without arguments inside `src/domain/`.
- UI reads time from `useNow()` (`src/hooks/useNow.ts`), which applies the demo clock offset.
- **Every user-facing string** goes through `t()` with keys in both `src/i18n/en.ts` and `src/i18n/ar.ts`. `npm test` fails if keys differ.
- Use **logical CSS properties** only (`margin-inline-start`, `padding-inline`, `inset-inline-end`) so RTL works.
- No real brand names, phone numbers or claims of official certification in seed data or copy.
- Payments are simulated. Never render inputs for card numbers, CVV or bank details.
- If you change the data shape, bump `STORE_VERSION` in `src/store/persist.ts` and add a `migrate` step.

## Commands
```bash
npm install
npm run dev          # http://localhost:5173
npm test             # vitest, domain + i18n
npm run typecheck
npm run build        # dist/
npm run build:single # dist-single/index.html (one offline file)
```

## Definition of done for any change
1. `npm run typecheck && npm test && npm run build` all pass.
2. The relevant acceptance tests in PRD §9 pass manually, in English **and** Arabic.
3. No console errors.

## Map
| Path | What |
|---|---|
| `src/domain/types.ts` | Data model (PRD §4) |
| `src/domain/listing.ts` | Derived listing state, visibility, sorting |
| `src/domain/orders.ts` | Order transitions, no-show sweep |
| `src/domain/pricing.ts` | Discount, commission, payout maths |
| `src/domain/metrics.ts` | Buyer impact, merchant insights, pilot KPIs |
| `src/domain/seed.ts` | `buildSeed(now)` |
| `src/store/` | Zustand store, actions, persistence, cross-tab sync |
| `src/i18n/` | Dictionaries + `useT()` |
| `src/components/` | Shared UI: `WindowBar` (signature pickup-window bar), `bits.tsx` (OfferCard, Plate, PickupCode, Stat, Dialog, Toasts), `Charts.tsx`, `Layout.tsx` (header, demo clock, role switcher, tab bar) |
| `src/pages/buyer|merchant|admin/` | Screens |
| `src/styles/` | Tokens and global CSS |
