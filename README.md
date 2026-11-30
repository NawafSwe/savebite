# SaveBite: front-end MVP

Discounted surplus food from cafés and bakeries near campus. Buyers pick the exact item, reserve it, and collect it in a visible pickup window with a 4-digit code. Outlets list surplus in under a minute and confirm pickups. A pilot dashboard shows the business model at work (15% commission + featured listings).

**This is a simulation.** It's a front end only: no server, no real accounts and no real payments. Everything is saved in your browser (`localStorage`). All outlets, people and phone numbers are fictional.

BUS 200 Group 7: Shahad Alfaifi, Raghad Alsugir, Maryam Alsalman, Alaa Alatawi.

---

## 1. Install

You need **Node.js 20.19+ or 22.12+** (check with `node -v`). Get it from nodejs.org if needed.

```bash
cd savebite
npm install
```

## 2. Run

```bash
npm run dev
```
Open the address it prints (usually http://localhost:5173). The app opens on the welcome screen.

## 3. Other commands

| Command | What it does |
|---|---|
| `npm test` | Runs 18 unit tests (order rules, pricing, metrics, seed data, Arabic/English key match) |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production site in `dist/` (upload to any static host, e.g. Netlify Drop, GitHub Pages, Vercel) |
| `npm run preview` | Serves `dist/` locally to check the build |
| `npm run build:single` | One self-contained file: `dist-single/index.html`. Double-click it to run the whole app offline, no install. **Use this at the Expo as a backup.** |

---

## 4. Demo script (about 3 minutes)

The demo always starts at **17:30 today** (simulated) so tonight's offers are upcoming. The orange clock pill in the header shows when time is simulated.

**Buyer (Maryam)**
1. Welcome → **Continue as Maryam**. Point out the pickup-window bar on each card (the green segment is the window, the lime marker is "now").
2. Filter **Bakery**, sort **Biggest discount**, open an offer. Show freshness and safety info (best-before, storage, allergens, food-safety checklist). These answer the 71.4% safety concern from the survey.
3. Quantity 2 → **Pay at pickup** → **Reserve**. You get the 4-digit pickup code.

**Outlet**
4. Menu (☰) → pick the outlet you ordered from. Maryam's order is in **Next pickups**.
5. **Mark ready** (Maryam gets a notification). Click the clock → **Next pickup window** so pickup is open.
6. Type Maryam's code into **Verify a code** → **Confirm pickup**. Earnings go up by the total minus 15%.
7. **New listing**: the discount slider shows what the buyer pays and what the outlet receives after commission.

**Pilot dashboard**
8. Menu → **Pilot dashboard**: SaveBite revenue (commission + featured), collection rate, meals and kg rescued.
9. **Outlets** → approve **Bean Lab** (pending). Its offer now appears for buyers.
10. Switch to **العربية**: the whole app flips to Arabic, right to left.

**Two-window version (more impressive):** open the app in two browser windows side by side. Use one as Maryam and one as the outlet. Changes appear in the other window within a second, no refresh needed. Each window keeps its own role.

### Handy controls
- **Demo clock** (header): +15 min, +1 hour, Next pickup window, Back to real time. Moving time opens and closes windows, marks uncollected orders as "Not collected", and sends pickup reminders.
- **Simulate activity** (Pilot dashboard): adds a burst of orders from synthetic buyers.
- **Reset demo** (Pilot dashboard → Assumptions & data): back to the clean seed at 17:30. Do this right before presenting.
- **Business assumptions** (same page): commission %, default and minimum discount, featured fee, max per order, cancel cutoff. They are team assumptions, not validated numbers, and apply to new orders only.
- **Export / Import**: save the current demo state to a JSON file and load it on another laptop.

---

## 5. What's in the box

```
docs/PRD.md        Product requirements: scope, data model, order rules, 60+ requirements, acceptance tests, milestones
docs/DESIGN.md     Design system (HelloFresh-inspired palette and type, own identity), components, layout
CLAUDE.md          Rules for Claude Code if you want it to extend the app
src/domain/        Pure business logic + seed data (tested)
src/store/         Zustand store, localStorage persistence, cross-tab sync, per-tab session
src/i18n/          English and Arabic strings
src/components/    Pickup-window bar, offer card, header + demo clock, charts, dialogs
src/pages/         buyer/, merchant/, admin/ screens + Welcome + Notifications
```

Stack: Vite 8, React 18, TypeScript, Zustand, React Router (hash routes, so it works from any folder or a single file). Fonts are bundled (Bricolage Grotesque, Figtree, IBM Plex Sans Arabic), so nothing loads from the internet.

## 6. Extending it with Claude Code

Open the folder in Claude Code and say, for example:
> Read CLAUDE.md, docs/PRD.md and docs/DESIGN.md. Add a map view to Discover that places outlets around the campus gate by distance. Keep everything front-end only and add the strings in both languages.

CLAUDE.md tells it the ground rules: pure domain functions, demo clock instead of `Date.now()`, every string in both languages, logical CSS for RTL, no real card fields.

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| "Tonight's pickups have ended" | You opened it on a later day, or the clock passed 23:00. Press **Reset demo**. |
| Banner says the browser isn't saving | Private/incognito mode or storage blocked. Use a normal window. |
| `npm install` fails with an engine error | Update Node to 20.19+ or 22.12+. |
| Port 5173 is busy | `npm run dev -- --port 5180` |
| Want a clean start without the UI | In the browser console: `localStorage.clear(); sessionStorage.clear(); location.reload()` |

## 8. Honest limits
- Food-safety status is a self-declared checklist the team reviews. It is **not** SFDA or municipal certification, and the app says so.
- Survey numbers on the welcome screen come from the team's 21-response survey (Deliverable 3). Commission, discount and featured fee are assumptions.
- Distances are typed in by outlets; there is no real map or GPS.
