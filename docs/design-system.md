# سر وقت — design system

Source of truth in code: `src/styles/tokens.css`. This file explains it.

### Admin variant

`src/styles/admin.css` extends the app variables inside `.admin` only. Paper, canvas, quiet text,
dividers and chart colours use the core palette. Desktop has a 232px collapsible RTL rail, a 68px
top bar, 16px flat panel corners and 10px inputs. Dense tables use 13px Vazirmatn. No card
shadows, illustrations or gradients. Only the page header borrows the shared glass-on-scroll
behaviour, plus transient menus and feedback; everything else stays flat.

`src/components/admin` holds URL state, `DataTable`, forms, overlays, feedback, status badges,
charts and navigation. A results container under 960px can hide secondary columns; the column
button reveals the full scrollable table. Below 1024px the sidebar becomes a right-hand drawer.
Header actions and overlays reuse the app's press and fade motion, including reduced motion.

## 1. Personality

Soft, luminous, dimensional. Violet dominates and carries structure and interaction.
Orange is a spark, reserved for moments of attention:

- the CTA gradient's warm end, the discount, the key words of the hero headline,
- the promo action button, the active bottom-nav label in dark mode, a favourited heart,
- one orange glow and one sparkle on the discount banner.

Nothing else is orange. Do not colour everything.

## 2. Colour tokens

Used as Tailwind colours: `bg-surface`, `text-text-muted`, `border-border`, …

| Token | Light | Dark |
| --- | --- | --- |
| `bg` | `#F4F4F6` | `#0E0E12` |
| `surface` | `#FFFFFF` | `#17171D` |
| `surface-2` | `#ECECF0` | `#212129` |
| `border` | `rgba(17,17,26,.08)` | `rgba(255,255,255,.08)` |
| `text` | `#15113A` | `#F5F3FF` |
| `text-muted` | `#62626E` | `#A5A5B2` |
| `primary` | `#5B34E6` | `#8B6CFF` |
| `primary-strong` | `#4A23B0` | `#5B3FD9` |
| `accent` | `#FF7A1A` | `#FF9230` |
| `success` / `success-bg` | `#0E7A5F` / `#D3F3E8` | `#5EE6B0` / `#173F3D` |
| `info` / `info-bg` | `#2456D6` / `#DCE6FD` | `#6CB6FF` / `#1B2F5C` |
| `danger` / `danger-bg` | `#C9353F` / `#FDE1E3` | `#FF7C85` / `#4A1F33` |
| `rating` | `#FFB020` | `#FFB020` |

Derived tokens (added because the table above cannot express them; keep this list short):

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `surface-top` | `#FFFFFF` | `#1D1D24` | top stop of the card gradient (the "lit from above" look) |
| `glass` | surface @ 88% | surface @ 86% | bottom nav, glass header |
| `scrim` | `rgba(14,14,18,.45)` | same | buttons and pills over photos |
| `on-primary` | `#FFFFFF` | `#FFFFFF` | text/icons on gradients, scrim, accent |
| `accent-bright` | `#FFA352` | `#FFA352` | orange text/icons sitting on the promo gradient |
| `nav-active` | `primary` | `accent` | label of the active bottom-nav item |
| `promo-action` / `on-promo-action` | `#FFFFFF` / `#4A23B0` | `accent` / `#FFFFFF` | button on the upgrade banner |
| `on-soft` | `#4A23B0` | `#F5F3FF` | text on `surface-2` fills: soft button, price pill |
| `chart-area` | primary @ 28% | primary @ 34% | fill under the income line |
| `icon-from` / `icon-to` | `#8B6CFF` / `#5B34E6` | `#B7A4FF` / `#7C5CFF` | filled violet icon gradient |
| `icon-health-from` / `icon-health-to` | `#FF7AA2` / `#F0364F` | same | filled health icon gradient |
| `--cloud-light` / `-mid` / `-shade` | `#FFFFFF` / `#E4DAFD` / `#C6B4F7` | `#6F58EE` / `#3D2DA8` / `#1C1850` | hero cloud spheres |
| `backdrop` | `#E4E4E8` | `#08080B` | desktop gutter outside the 430px column |
| `tool` / `tool-active` / `on-tool` | neutral | neutral | preview control only |

## 3. Gradients

The three brand gradients have a physical direction — they are **not** mirrored in RTL.

| Utility | Value |
| --- | --- |
| `bg-gradient-cta` | `linear-gradient(to right, #FF8A3D 0%, #C45FB5 28%, #6A3BD9 58%, #4A23B0 100%)`, white text |
| `bg-gradient-promo` | `linear-gradient(135deg, #4828C4, #6E4BF5 55%, #823DDC)` |
| `bg-gradient-brand` | `linear-gradient(160deg, #7C4DFF, #5B34E6 60%, #F08A5D)` — business logo |
| `bg-gradient-card` | `surface-top` → `surface` (top 80%) |
| `bg-gradient-card-health` | card gradient ending in a faint `danger-bg` tint — the health tile only |
| `bg-gradient-page` | two very subtle neutral glows over `bg` — never more than two; the hero clouds supply the violet |
| `bg-gradient-cloud` | shaded sphere for the hero clouds (highlight top-left, shade bottom-right) |
| `bg-gradient-photo` / `bg-gradient-cover` | dark shade at the bottom / top of a photo, under chips and buttons |
| `bg-gradient-orb` | the one orange glow on the discount banner |
| `bg-gradient-placeholder` | soft fill shown while a photo loads |
| `bg-gradient-fade` | `bg` fading to transparent, behind the sticky CTA |

## 4. Depth: three levels

| Level | What sits there | Recipe |
| --- | --- | --- |
| 0 — background | page, hero clouds | `bg` + `bg-gradient-page`; clouds are gradients masked into the page (`mask-cloud`) |
| 1 — cards | cards, tiles, rows, chips, search, tabs | `bg-gradient-card` + 1px `border` + `shadow-card` |
| 2 — floating | bottom nav, glass header, sticky CTA, active nav circle | `bg-glass` + `backdrop-blur-glass` + `shadow-float`; CTA `shadow-cta`; circle `shadow-raised` |

| Shadow | Light | Dark |
| --- | --- | --- |
| `shadow-card` | `0 1px 2px rgba(17,17,26,.05)`, `0 8px 24px rgba(17,17,26,.08)` | inset top highlight `rgba(255,255,255,.05)`, `0 10px 28px rgba(0,0,0,.42)` |
| `shadow-float` | `0 2px 6px rgba(17,17,26,.06)`, `0 14px 36px rgba(17,17,26,.14)` | inset top highlight `.07`, `0 14px 36px rgba(0,0,0,.55)` |
| `shadow-cta` | `0 8px 24px rgba(106,59,217,.40)` | same |
| `shadow-raised` | `0 6px 14px rgba(17,17,26,.22)` | `0 6px 18px rgba(0,0,0,.5)` |

In dark mode a surface is never a flat fill: lighter top stop, faint violet border, 1px top highlight,
dark drop shadow plus a violet-tinted one.

Things over photos (heart, back, share, rating, image counter) use `bg-scrim`, no blur; the photo
gets `bg-gradient-photo` / `bg-gradient-cover` underneath so they read the same on any picture.

**Blur budget:** at most two static `backdrop-filter` layers per screen — the bottom nav and, on
screens that scroll, the page header's glass band. Glows, clouds and orbs are gradients, never
`filter: blur`, and no blur is ever animated: the glass band only fades in through opacity.

## 5. Shape, spacing, rhythm

| Radius | Value | Used for |
| --- | --- | --- |
| `rounded-sm` | 12px | thumbnails, inner shapes |
| `rounded-md` | 16px | tiles, logo tile |
| `rounded-lg` | 20px | cards, rows, banners, tabs |
| `rounded-xl` | 32px | panel over the cover photo, bottom nav |
| `rounded-full` | pill | chips, search, CTA, icon buttons |

**Radius nesting:** inner radius = outer radius − padding. Row `lg` (20) with 8px padding → thumb `sm` (12).
Panel `xl` (32) with 16px padding → logo tile `md` (16). Preview panel `md` (16) with 4px padding → items `sm` (12).
Content that touches the edge (card photos) is clipped by the card itself.

**One vertical rhythm** on the 4px scale:

| Gap | Class | Between |
| --- | --- | --- |
| 20 | `gap-5` | sections |
| 12 | `gap-3` | a section title (or tabs) and its content; grid cards |
| 8 | `gap-2` | sibling rows and tiles |

Page padding `px-4` (16). `SectionHeader` is exactly as tall as its title, so these gaps are real.
App column: `max-w-app` = 430px. Touch target ≥ 44px (visually smaller controls extend with `::after`).

**Safe areas:** `pt-safe` and `pb-safe` add `env(safe-area-inset-*)` to a 12px base. Scrolling content
ends with `pb-nav` or `pb-cta`, so the last item clears the floating bar and the home indicator.

**Narrow screens:** `xs:` starts at 384px. Below it, optional chevrons are dropped and chip padding
tightens so nothing truncates at 360px.

## 6. Typography

Vazirmatn variable, self-hosted. Each utility sets size, line-height and weight.

| Utility | Size / weight | Line height | Used for |
| --- | --- | --- | --- |
| `text-hero` | 24 / 800 | 1.5 | Home headline |
| `text-title` | 20 / 800 | 1.5 | page titles, business name, logo word |
| `text-section` | 16 / 700 | 1.5 | section titles, CTA label |
| `text-body` | 14 / 400 | 1.8 | body copy; add `font-bold` for row titles |
| `text-small` | 12 / 500 | 1.6 | meta, labels, chips, badges |
| `text-figure` | 28 / 800 | 1.3 | income figure |

Numbers use Persian digits. Paragraphs use `text-pretty`, short banner copy `text-balance` (no orphan words).

## 7. Icons and imagery

Tabler icons only. One size scale; the stroke is tuned per size so lines look equally heavy.

| Utility | Size | Stroke (24 grid) | Used for |
| --- | --- | --- | --- |
| `icon-sm` | 16 | 2.1 | inside chips, badges, meta lines, links |
| `icon-md` | 20 | 1.9 | section titles, search, row chevrons, small scrim buttons |
| `icon-lg` | 24 | 1.75 | header actions, bottom nav, stat and amenity tiles, CTA |
| `icon-xl` | 28 | 1.75 | category and quick-access tiles, logo mark |

- Outline everywhere, except category and quick-access tiles, which are filled with the violet gradient
  (`icon-gradient`), health in pink-red (`icon-gradient-health`). Tabler has no filled scissors or users
  icon, so those two take the same gradient on their stroke.
- Filled is also used for four state glyphs, never for decoration: rating star, verified badge,
  favourited heart, active bottom-nav icon.
- Logo: violet calendar with an orange check + «سر وقت».
- Hero: 3D violet calendar with an orange clock on the physical right, headline hugging the left edge,
  cloud spheres behind it (`CloudBackdrop`).
- Photos go through `Photo`: a box with a fixed size or aspect ratio and a soft placeholder; the image
  fades in when loaded. Nothing shifts while images load. Card photos are 3:2.
- Category tiles use soft 3D objects (`assets/media/categories/*.png`, transparent, 200px) with one
  consistent angle, light and scale; a category without an image falls back to the gradient icon.
- Page headers go through `StickyHeader`: sticky, transparent at rest, then a blurred glass band once
  content scrolls underneath, with the safe area built in.
- Banner photos are transparent cut-outs (WebP), so there is no photo edge to blend.

## 8. Motion

Calm and barely noticed. No bouncing lists, no long waits, no animation library.

### Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 120ms | press down |
| `--duration-base` | 220ms | state changes, entrance of one section |
| `--duration-slow` | 360ms | screen change, theme crossfade, favourite pop |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` | everything |
| `--stagger` | 40ms | entrance delay per section |
| `--enter-rise` | 8px | entrance distance |
| `--nav-shift` | 16px | slide on screen change |
| `--duration-draw` | 720ms (2 × slow) | chart line and income count-up |
| `--duration-float` / `--float-distance` | 4s each way / 4px | the one loop |
| `--parallax-range` / `--parallax-shift` | 288px / 80px | cover parallax |

### Rules

- Animate **transform and opacity only**. Exceptions: the chart line (`stroke-dashoffset`) and theme
  colours (fallback path). In components use `transition-motion`, `pressable` or the utilities below;
  ESLint rejects `transition`, `transition-all`, `transition-colors`.
- Colour state changes (active label, icon colour on the glass header) switch instantly; anything that
  should feel soft is done by crossfading two layers.
- One looping animation in the whole app (the calendar). Its easing is `ease-in-out` so the loop has no seam.
- Never animate blur. The glass header changes opacity only.
- No scroll listeners: parallax is scroll-driven CSS, the header uses `IntersectionObserver`.

### Catalogue

| Motion | Trigger | What happens | Timing |
| --- | --- | --- | --- |
| Press (`pressable`) | pointer down | scale to .97, released smoothly | fast down, base up |
| Screen entrance (`enter enter-N`) | first visit to a screen | sections fade in and rise 8px, 40ms apart (index capped at 7) | base each, all done within 500ms |
| Screen change | navigation | old and new fade and slide 16px along the reading direction; the salon card photo grows into the cover and back (shared element) | slow |
| Screen change, fallback | no View Transitions | new screen fades in (`animate-screen`) | slow |
| Favourite | tap | filled orange heart fades and scales in, one pop to 1.25 | base, pop slow |
| Tabs, bottom nav (`slide-indicator`) | tap | one indicator slides to the active item; nav icons crossfade and the active one lifts 2px | base |
| Glass header | cover scrolled away | glass layer and title fade in, button circles fade out | base |
| Cover parallax (`parallax`) | scroll | cover image lags, up to 80px over the cover height | scroll-driven, compositor |
| Income count-up | first visit to Management | 0 → value, width reserved so nothing moves | draw, after 120ms |
| Chart line (`chart-line`, `chart-reveal`) | first visit to Management | line draws left to right, then area and dots fade in | draw, then slow |
| Calendar float (`animate-float`) | always | 4px up and down | 4s each way |
| Theme switch | toggle | snapshot crossfade; fallback transitions the colours | slow |
| Photo | image loaded | fades in over its placeholder | base |

"First visit" is tracked in `App` (`data-enter="true"` on the screen root): entrance, count-up and chart
never replay when you come back to a screen.

### View transitions

`runTransition()` in `src/lib/motion.ts` wraps the state change in `document.startViewTransition` and sets
`data-transition="forward|back|theme"` on `<html>`; tokens.css styles the snapshots.
Named elements: `vt-cover` (salon card photo and cover — same name, so the browser morphs one into the
other), `vt-panel`, `vt-header` (they fade above the moving photo), `vt-tool` (preview control stays still).
Only one element per name may exist at a time.

### Reduced motion

With `prefers-reduced-motion: reduce`: no view transitions, no CSS animations, transitions are instant,
the count-up shows the final value, parallax and float are off. Everything still works.

## 9. Components (`src/components/base`)

| Component | Notes |
| --- | --- |
| `Button` | variants `cta` (gradient, glow), `primary`, `soft`, `accent` (promo only), `promo` (upgrade banner). Sizes `sm` `md` `lg`. `block` = full width with content centred together; add `spread` to push icons to the edges. |
| `IconButton` | 44px circle. `plain`, or `scrim` over photos; `onSurface` fades the scrim when the button sits on a glass bar. Optional `dot`. |
| `FavoriteButton` | scrim button + heart; fills orange with one pop. Position it with a wrapper. |
| `Card` | the level-1 surface. `radius` `md` or `lg`. |
| `Chip` | pill, card recipe, leading icon, optional trailing chevron. |
| `SearchField` | pill input with leading search icon. |
| `CategoryTile` | gradient icon over a label. `tone` `violet` or `health`. |
| `SectionHeader` | icon + title at the start, optional «مشاهده همه» at the end; as tall as the title. |
| `Tabs` | equal-width tabs, one sliding underline. |
| `ListRow` | leading media, title + subtitle, trailing slot. Radius `lg`, 8px padding. |
| `StatusBadge` | tones `success`, `info`, `danger`; optional dot. |
| `StatTile` | icon, number, label. |
| `BusinessCard` | 3:2 photo with bottom shade, heart, rating, name, distance. `sharedCover` marks the photo that morphs into the cover. |
| `PromoBanner` | `bg-gradient-promo`; `stack` (discount, cut-out photo, sparkle + orange glow) or `inline` (upgrade). Decoration is static. |
| `BottomNav` | level-2 glass bar; a violet circle slides to the active item and stays inside the bar; labels share one line. |
| `Photo` / `Thumb` | fixed box + placeholder + fade-in. |
| `Sparkline` | smooth line + area; draws once on first visit. Time runs left → right. |
| `CloudBackdrop` | hero cloud spheres. |
| `Logo`, `BrandMark`, `Rating`, `IconGradients` | small helpers. |

Position components from the outside (a wrapper), not by passing `absolute` into a component that
already sets `relative`: class names are joined, not merged.

## 10. Known trade-offs

- White text on `accent` (the promo buttons) matches the reference but is below WCAG AA contrast for
  small text. It is kept bold and limited to two buttons; revisit before production.
- Cover parallax needs scroll-driven animations (Chrome 115+, Safari 26+). Other browsers show a still cover.
- The photo morph and the snapshot crossfades need View Transitions (Chrome 111+, Safari 18+,
  Firefox 144+). Other browsers get the plain fades.
