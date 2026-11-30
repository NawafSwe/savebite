# SaveBite — Design system

Inspired by the fresh, food-forward feel of HelloFresh (deep green, crisp lime, generous white, chunky friendly type, appetising cards). This is **our own identity**: no HelloFresh name, logo, illustration or photography is used.

## 1. Principles
1. **Food first, then price, then time.** A card is read in that order.
2. **The pickup window is the hero.** SaveBite's differentiator is a visible, honest collection time, so every offer carries a window bar with a live "now" marker. This is the one bold element; everything else stays quiet.
3. **Trust is shown, not claimed.** Safety info (best-before, storage, allergens, checklist) sits next to the price, never hidden behind a tab.
4. **Savings get the lime.** Lime is reserved for money saved and food rescued. It is never used for decoration.
5. **One app, two directions.** Every layout must mirror cleanly in Arabic (logical CSS properties only: `margin-inline-start`, `inset-inline-end`, etc.).

## 2. Tokens

### Colour
| Token | Hex | Use |
|---|---|---|
| `--basil` | `#0F5B35` | Primary: header, primary buttons, links, headings accents |
| `--basil-700` | `#0A4427` | Hover / pressed primary |
| `--lime` | `#9BCB3C` | Savings, discount badge, impact numbers, window "now" marker |
| `--lime-100` | `#EAF5D3` | Savings backgrounds |
| `--leaf` | `#F1F6EC` | App background |
| `--white` | `#FFFFFF` | Cards, sheets |
| `--ink` | `#1E2B22` | Body text (green-tinted, not grey-black) |
| `--ink-2` | `#56635A` | Secondary text |
| `--line` | `#DCE5D6` | Borders, dividers |
| `--saffron` | `#F2A516` | Closing soon, pending |
| `--tomato` | `#D9432B` | Sold out, errors, destructive |
| `--sky` | `#2F7FB8` | Info, "ready" status |

Text on `--lime` uses `--ink`; text on `--basil` uses white. All pairs meet WCAG AA.

### Type
| Role | Family | Size / line-height | Weight |
|---|---|---|---|
| Display (welcome) | Bricolage Grotesque Variable | 44/48 desktop, 34/38 mobile | 750 |
| H1 | Bricolage Grotesque | 30/36 | 700 |
| H2 | Bricolage Grotesque | 22/28 | 700 |
| Price | Bricolage Grotesque | 22/24 | 750, tabular numbers |
| Body | Figtree Variable | 16/24 | 400 / 600 for emphasis |
| Small | Figtree | 14/20 | 500 |
| Arabic (all roles) | IBM Plex Sans Arabic | same scale, +2 px body | 400 / 600 / 700 |

Sentence case everywhere. No all-caps labels.

### Shape and depth
- Radii by hierarchy: sheets and hero `28px`, cards `20px`, inputs `12px`, buttons and chips `999px` (pill).
- One shadow, only on floating things (sheets, sticky reserve bar, toasts): `0 12px 32px -12px rgba(15,91,53,.28)`. Cards sit on borders, not shadows.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64.

### Motion
- Only in response to actions: sheet slide-in (200 ms), toast in/out, code-input shake on error, reservation success "stamp" (one 400 ms scale on the pickup code).
- `prefers-reduced-motion: reduce` turns all of these into instant changes.

## 3. Layout
- Buyer: mobile-first, single column ≤ 640 px with a bottom tab bar (Discover, Orders, Impact, Saved). ≥ 900 px: top nav, 3-column card grid, max width 1200 px.
- Offer detail: ≥ 900 px two columns (info left, sticky reserve panel right); mobile has a sticky bottom reserve bar.
- Merchant and admin: top nav with sections, content max 1200 px, tables become stacked rows on mobile.

```
Buyer — Discover (mobile)                  Offer card
┌────────────────────────────┐             ┌──────────────────────────┐
│ SaveBite      ⏱17:30  🔔 ☰ │             │ [ 🥐 on merchant colour ] │
│ Hi Maryam — 4 meals rescued  │             │  -40%            3 left   │
│ [ search ……………………………… ]  │             │ Butter croissant box      │
│ (All)(Bakery)(Café)(Meals) │             │ Crumb & Co. · 0.6 km      │
│ Sort: Pickup soonest ▾     │             │ SAR 18.00  SAR 10.80      │
│ ┌card┐ ┌card┐             │             │ 18:00 ▕██▒▒▒▒▒▏ 19:30    │
│ ┌card┐ ┌card┐             │             │  pickup opens in 30 min   │
│ ─────────────────────────  │             └──────────────────────────┘
│ Discover Orders Impact Saved│
└────────────────────────────┘
```

## 4. Components

### 4.1 Offer card
Image area 4:3 using the merchant `brandColor` at 18% tint with the listing emoji at 64 px; discount badge (lime pill, ink text) top-start; quantity tag top-end ("3 left", saffron when ≤ 2, tomato "Sold out"); featured tag replaces discount position shift (stacked). Whole card is a link.

### 4.2 Pickup-window bar (signature element)
A horizontal track representing the evening (17:00–23:00 by default, or widened to fit the window). The window is a basil-filled segment with rounded ends; a lime vertical marker with a small dot shows "now". Labels: start time at the segment start, end time at the segment end. Caption under it, by state:
- upcoming: "Pickup opens in 30 min"
- live: "Pickup open · closes in 1 h 10 min" (basil)
- closing soon: "Closes in 20 min" (saffron segment)
- ended: "Pickup ended" (segment greyed)
Mirrors in RTL (time flows right-to-left). `role="img"` with an `aria-label` that reads the full sentence.

### 4.3 Buttons
Primary: basil fill, white text, pill, 48 px tall. Secondary: white with basil border. Ghost: text only. Destructive: tomato outline. Disabled: 40% opacity plus a reason text below (never a silent disabled button).

### 4.4 Status chips
reserved (basil outline), ready (sky fill), collected (lime fill), cancelled (grey), no_show (tomato outline), pending (saffron).

### 4.5 Pickup code
Four large digits in separate boxes, Bricolage 44 px, basil on lime-100, letter-spaced. Under it: "Show this code at the counter".

### 4.6 Demo clock
Small pill in the header: clock icon + virtual time; opens a popover with +15 min, +1 h, Next window, Real time. When offset ≠ 0 the pill turns saffron so presenters remember time is simulated.

### 4.7 Stat tile
Label (small, ink-2), value (Bricolage 28 px), optional delta or note. Savings/impact values in basil with a lime underline bar.

## 5. Voice
Plain, warm, specific. "Reserve for SAR 10.80", not "Submit". "Reserved — show code 4821 at Crumb & Co. between 18:00 and 19:30." Errors say what happened and what to do: "This offer just sold out. Try another from Crumb & Co." Empty states invite action.

## 6. Imagery
Emoji on brand-colour tints stand in for photography in the MVP (consistent, offline, no licensing). The data model keeps an `emoji` field so real photos can replace it later.
