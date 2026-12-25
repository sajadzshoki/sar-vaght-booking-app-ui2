# سر وقت (Sar Vaght) — project rules

Read this before touching code. Visual and motion decisions live in [design-system.md](./design-system.md).

## 1. Current scope

The full mock product supersedes the initial screen-only scope below. See `docs/decisions.md`
and `progress.md` for the current admin rules, persistence, billing and permissions. Preserve the
approved mobile layouts. The admin area uses the scoped extension in `src/styles/admin.css` and
its own Persian dictionaries alongside `src/i18n/fa.json`.

### Original visual prototype (historical)

Only three screens exist: **Home** (customer), **Business Page** (customer), **Business Management** (business).
No other screen, sheet, modal or flow — not even an empty page. The goal is look and feel.

Working interactions (everything else is visual only and leads nowhere):

| Interaction | Result |
| --- | --- |
| «سالن زیبایی آریا» card on Home | opens Business Page; the card photo grows into the cover |
| Back button on Business Page | returns to Home at the scroll position you left |
| Preview control (floating, not part of the app) | switches screen, toggles light/dark |
| Heart buttons | toggle their own filled state (shared between Home and Business Page) |
| Business tabs, bottom-nav items | the active item changes and the indicator slides; content stays, no page opens |
| Any button | press feedback only |

## 2. Stack

The brief specifies Nuxt 4 + Vue 3. The build environment for this stage only produces a
React + Vite single-file bundle, so the work is implemented with:

- React 19, TypeScript (strict), Vite 7, Tailwind CSS 4
- `@tabler/icons-react`, `@fontsource-variable/vazirmatn` (self-hosted, bundled)

Everything that is not framework syntax is kept portable so a move to Nuxt is mechanical:
`src/styles/tokens.css` (plain CSS variables, keyframes and Tailwind 4 `@theme`/`@utility`),
`src/i18n/fa.json` (flat enough for `@nuxtjs/i18n`), `src/data/*.json`, and one component per file with props only.
All motion is CSS; the three small hooks in `src/lib` map directly to Vue composables.

## 3. Structure

```
src/
  styles/tokens.css      all design tokens (light + dark), keyframes and the custom utilities
  i18n/fa.json           every UI string;  i18n/index.ts exports t(key, params)
  data/*.json            API-shaped payloads;  data/index.ts types and exports them
  assets/media/**        images, addressed by the API-style path in the JSON
  lib/                   format.ts (digits, money, Jalali), media.ts, chart.ts
                         motion.ts (view transitions), useTheme, useCountUp, useScrolledPast
  components/base/       reusable components (see design-system.md §9)
  components/preview/    the floating preview control (not part of the app design)
  screens/               HomeScreen, BusinessScreen, ManageScreen
  App.tsx                shell: theme, current screen, first-visit tracking, favourites
```

## 4. Language and direction

- Persian only, `lang="fa" dir="rtl"`.
- **No string literals in components.** UI copy comes from `t('…')`; content (names, services,
  categories, campaign text) comes from the data JSON.
- Logical utilities only: `ms- me- ps- pe- start- end- text-start text-end border-s rounded-s-…`.
  Never `ml- mr- pl- pr- left- right-`.
- Transforms that follow the reading direction multiply by `--dir` (1 in LTR, −1 in RTL).
- Things that are physical on purpose: the three brand gradients, the income chart
  (time runs left → right), the curved photo edge on the management card, the cloud mask.

## 5. Styling

- Tailwind utilities that resolve to tokens. No hex, rgb, px, or arbitrary values (`[...]`) in
  components. If a value is missing, add a token in `tokens.css` and document it.
- Spacing and sizes use the 4px scale (`p-4` = 16px). One rhythm: 20 between sections, 12 between a
  title and its content, 8 between sibling rows and tiles.
- Radius: `rounded-sm|md|lg|xl|full` only, nested (inner = outer − padding).
- Shadows: `shadow-card|float|cta|raised` only. Three depth levels: background, cards, floating.
- Type: `text-hero|title|section|body|small|figure` only (each carries size, line-height, weight).
- Icons: `icon-sm|md|lg|xl` only (size and stroke together).
- Theme is switched with `data-theme="dark"` on `<html>`; components never branch on theme, tokens do.
- Minimum touch target 44px for anything pressable.
- Mobile-first. App column `max-w-app` (430px), centred on desktop. Must hold from 360px to 430px.
- Scrolling content ends with `pb-nav` or `pb-cta`; bars use `pb-safe` / `pt-safe`.

## 6. Components

- One component per file, typed props, no global state, no context unless two screens need it.
- Compose from the base components before writing new markup.
- Photos go through `Photo` (fixed box, placeholder, fade-in). Never a bare `<img>` for content photos.
- No abstractions for things that are used once. No overengineering.

## 7. Data

- JSON files are shaped like the future API responses (ids, enums, ISO dates, numbers as numbers,
  money in Toman as integers, media as server paths). They are imported directly.
- Enums (`status`, amenity keys, category icon keys) are mapped to labels/icons in the UI.
- Media paths are resolved with `mediaUrl()`; swapping it for a CDN base later is a one-line change.

## 8. Formatting

All through `src/lib/format.ts`, never by hand:

- Persian digits everywhere (`۰۱۲۳۴۵۶۷۸۹`), thousands separator `٬`, decimal separator `٫`, percent `٪`.
- Money: `۱٬۲۵۰٬۰۰۰ تومان`.
- Dates are Jalali (`۱۹ آذر`), times 24h (`۱۰:۳۰`), time zone `Asia/Tehran`.
- "Today" is decided against `serverTime` from the payload, not the device clock.

## 9. Icons

- Tabler icons only, used with restraint. Outline by default.
- Filled + gradient only for category tiles and quick-access tiles (health is pink-red).
- The only custom SVG is the «سر وقت» logo mark.

## 10. Motion and accessibility

Full detail in design-system.md §8. The hard rules:

- CSS only, no animation library. Three durations (120 / 220 / 360ms), one easing.
- Animate transform and opacity only (exceptions: chart line, theme colours).
  Use `transition-motion`, `pressable`, `enter enter-N`, `slide-indicator` — not `transition-all`.
- Entrance, count-up and chart play on a screen's first visit only.
- One looping animation in the app (the calendar). Do not add another.
- One blurred layer per screen; never animate blur. No scroll listeners.
- Everything is switched off by `prefers-reduced-motion`, and the UI must still work.
- Icon-only buttons need an `aria-label`. Decorative images get `alt=""`.
- Visible focus ring on keyboard focus.

## 11. Quality gates

No tests in this stage. These must pass before a change is done:

```
npx tsc --noEmit      # typecheck
npx eslint .          # lint
npm run build         # production build
```

ESLint also enforces five of the rules above inside `src/App.tsx`, `src/components` and
`src/screens`: no Persian literals, no physical `ml- mr- pl- pr- left- right-` classes, no arbitrary
Tailwind values, no raw colours, no colour/all transitions (see `eslint.config.js`).

## 12. Where the brief and the reference images disagree

- Name is «سر وقت» everywhere (images say «نوبتی»).
- Copy, numbers and item order follow the brief.
- **Hero follows the reference image:** illustration on the physical right, headline hugging the left edge.
- The management business card, the income card and today's stats are laid out right to left in the
  order the brief lists them, which mirrors the reference images for those three blocks.
- Rating, review count, category and distance of «سالن زیبایی آریا» are the same on all three
  screens (`۴٫۹`, `۳۸۶`, «خدمات زیبایی و آرایشی», `۱٫۶ کیلومتر`).
