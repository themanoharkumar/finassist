# Design System — FinAssist AI (Coral)

Locked Hallmark theme: **Coral** (`modern-minimal`, `light/grotesk-sans/warm`, dealt 2/3, seed `b2b-company-finance-payroll-8215`).

## Aesthetic Direction
Warm grey paper desk, crisp cotton ledger sheets lit from the top-left, charcoal ink, `General Sans` for interface & headings, `Geist Mono` (`tabular-nums`) for currency/IDs/dates, and one restrained terracotta/coral accent (`--color-accent`) reserved for settled states (`Paid`, `Approved`), active focus rings, and selection indicators.

## Explicitly Forbidden (Anti-Slop Floor)
- Purple-to-blue gradients, dark-navy neon glowing borders, and glassmorphism backdrops.
- Tracked uppercase eyebrows, small-caps table headers, and middle-dot meta strings.
- Nested cards (cards inside cards) and icon-tile KPI card templates.
- `transition: all` and animating layout properties (`width`, `height`, `top`, `left`).
- Emojis as icons (use crisp `lucide-react` strokes consistently).
- Arbitrary hardcoded hex colors or `!important` utility overrides.

## Token Reference
All semantic tokens live in `src/tokens.css`, base layer rules in `src/base.css`, and Tailwind `@theme inline` bindings in `src/index.css`.
