# SaveBite: Handover Document

Last updated: 2026-11-30

## 1. What this is

SaveBite is a **front-end-only MVP** (simulation) for selling discounted surplus food from cafés and bakeries near campus. Buyers reserve an item, then collect it in a pickup window using a 4-digit code. Outlets list surplus and confirm pickups. A pilot dashboard shows the business model (15% commission + featured listings).

- No server, no network calls at runtime, no analytics.
- Payments are simulated. There are no card, CVV or bank inputs.
- All data is fictional and lives in the browser (`localStorage`, key `savebite:v1`).
- Three roles: **Buyer** (demo user: Maryam / مريم), **Outlet (merchant)**, **Pilot admin**. The signed-in role is per browser tab (`sessionStorage`).
- Languages: English and Arabic (full RTL).

Stack: Vite 8, React 18, TypeScript, Zustand, React Router (hash routes). Fonts are bundled, so it works fully offline.

## 2. Prerequisites

| Tool | Version | Check |
|---|---|---|
| Node.js | **20.19+ or 22.12+** | `node -v` |
| npm | comes with Node | `npm -v` |
| A modern browser | Chrome, Edge, Safari or Firefox (use a normal window, not private mode) | |

Install Node from https://nodejs.org (LTS). On macOS you can also use `brew install node`; on Windows `winget install OpenJS.NodeJS.LTS`.

## 3. Run it on your machine

### macOS / Linux
```bash
cd savebite
npm install
npm run dev
```

### Windows (PowerShell or Command Prompt)
```powershell
cd savebite
npm install
npm run dev
```

Open the address printed in the terminal (usually **http://localhost:5173**). The app opens on the welcome screen. Stop the server with `Ctrl+C`.

If port 5173 is busy: `npm run dev -- --port 5180`.
To open it from another device on the same Wi-Fi: `npm run dev -- --host`, then use the "Network" address it prints.

### Run with no install (offline backup)
If someone only needs to view the demo, send them the single file **`dist-single/index.html`** (create it with `npm run build:single`). Double-click to open in a browser. No Node needed.

## 4. Commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies (first time, or after `package.json` changes) |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Vitest: domain logic + English/Arabic key parity (18 tests) |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build into `dist/` (host on any static host) |
| `npm run preview` | Serve `dist/` locally to check the production build |
| `npm run build:single` | One self-contained file at `dist-single/index.html` |

**Definition of done for any change:** `npm run typecheck && npm test && npm run build` pass, the relevant PRD §9 acceptance tests pass manually in English and Arabic, and the browser console has no errors.

## 5. Quick tour (3 minutes)

The demo clock starts at **17:30 today** so tonight's offers are upcoming.

1. Welcome → **Continue as Maryam** (Arabic: المتابعة باسم مريم). Browse offers, filter, open one.
2. Choose quantity → **Pay at pickup** → **Reserve**. You get a 4-digit pickup code.
3. Menu (☰) → pick the outlet. Under **Next pickups** use **Mark ready**.
4. Header clock → **Next pickup window**. Enter the code under **Verify a code** → **Confirm pickup**.
5. Menu → **Pilot dashboard** for KPIs. **Outlets** → approve the pending outlet.
6. Switch to **العربية** to see the RTL layout.

Two-window demo: open the app in two windows. Use one as the buyer and one as the outlet. Changes sync across tabs within about a second.

Useful controls: demo clock (+15 min, +1 hour, next pickup window, back to real time), **Simulate activity**, **Reset demo** (Pilot dashboard → Assumptions & data), Export / Import state as JSON.

## 6. Project structure

| Path | What |
|---|---|
| `docs/PRD.md` | Requirements, data model, order rules, acceptance tests |
| `docs/DESIGN.md` | Design system and layout |
| `docs/HANDOVER.md` | This file |
| `CLAUDE.md` | Build rules for anyone (or Claude Code) extending the app |
| `src/domain/` | Pure business logic: `types`, `listing`, `orders`, `pricing`, `metrics`, `seed` |
| `src/store/` | Zustand store, actions, persistence, cross-tab sync |
| `src/i18n/` | `en.ts`, `ar.ts`, `useT()` |
| `src/components/` | `WindowBar`, `bits.tsx`, `Charts.tsx`, `Layout.tsx`, `Icon` |
| `src/pages/` | `buyer/`, `merchant/`, `admin/`, `Welcome`, `Notifications` |
| `src/hooks/useNow.ts` | Current time with the demo clock offset |
| `src/styles/` | Tokens and global CSS |

## 7. Rules to keep when changing the code

1. **Front-end only.** State goes through the Zustand store and persists to `savebite:v1`. Never put the signed-in role in the shared persisted state.
2. **Domain logic is pure.** Functions that depend on time take `now: Date`. Never call `Date.now()` or `new Date()` without arguments in `src/domain/`. UI uses `useNow()`.
3. **Every user-facing string** uses `t()` with keys in both `en.ts` and `ar.ts`. `npm test` fails if the key sets differ.
4. **Logical CSS only** (`margin-inline-start`, `padding-inline`, `inset-inline-end`) so RTL works.
5. No real brand names, phone numbers or certification claims. No card, CVV or bank inputs.
6. If the data shape changes, bump `STORE_VERSION` in `src/store/persist.ts` and add a `migrate` step.

## 8. Recent change: buyer renamed Sara → Maryam / مريم

- Display name is now **Maryam** (English) and **مريم** (Arabic) in the welcome button, role switcher, Discover greeting, outlet reviews, seed data (`maryam@student.example`), README and docs.
- The name for the demo buyer comes from the i18n key `role.buyerName`, so it shows correctly in both languages.
- **Internal IDs were intentionally not renamed**: the buyer id is still `b_sara` and the constant is still `SARA_ID` (`src/domain/seed.ts`). Renaming them would orphan existing saved data and sessions. It is safe to rename later if you add a `migrate` step and bump `STORE_VERSION`.
- Browsers that already have saved demo data still show "Sara" until you press **Reset demo** (or run the console reset below).

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `npm install` fails with an engine error | Update Node to 20.19+ or 22.12+ |
| `command not found: npm` | Install Node.js, then reopen the terminal |
| Port 5173 busy | `npm run dev -- --port 5180` |
| "Tonight's pickups have ended" | Opened on a later day, or the clock passed 23:00. Press **Reset demo** |
| Old name or stale data showing | **Reset demo**, or in the browser console: `localStorage.clear(); sessionStorage.clear(); location.reload()` |
| Banner: browser isn't saving | Private/incognito mode or blocked storage. Use a normal window |
| Blank page after opening `dist/index.html` directly | Use `npm run preview`, or use `dist-single/index.html` |

## 10. Deploying

`npm run build`, then upload the `dist/` folder to any static host (Netlify Drop, GitHub Pages, Vercel, S3). Routes are hash-based, so no server rewrites are needed.

## 11. Known limits

- Food-safety status is a self-declared checklist, not SFDA or municipal certification, and the app says so.
- Survey figures on the welcome screen come from the team's 21-response survey. Commission, discount and featured fee are assumptions, not validated numbers.
- No real map or GPS: distances are typed in by outlets.
- Data is per browser. Use Export / Import to move a demo state between machines.
- This is not production-ready: no backend, auth, real payments or notifications.

## 12. Suggested next steps

- Backend + real auth, and a payment provider.
- Map and distance from device location.
- Real notifications (push/SMS).
- Rename `b_sara` / `SARA_ID` with a store migration.
