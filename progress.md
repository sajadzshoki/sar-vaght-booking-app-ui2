# Progress

## Stage 4: Admin operations

1. [x] Shared admin shell, URL state, tables, forms, confirmations, feedback, charts and shared mock domain.
2. [x] Dashboard, businesses, users, bookings, finance.
3. [x] Packages, campaigns, locations, categories.
4. [x] Moderation, notification rules, policy settings, admin roles and audit.
5. [x] Verify data changes across roles, desktop/tablet layouts, both themes and quality gates.

### Delivery

All thirteen requested admin sections are implemented against the shared local mock data. The
default demo opens `#/admin/overview`; existing sessions keep their role. The desktop account
switcher is under the adjustments icon. The audit log has its own sidebar link next to admin roles.
See `docs/decisions.md` for policy, access, accounting and persistence assumptions.

### Verification

- TypeScript, ESLint and the Vite production build passed. The self-contained production HTML
  also opened directly in Chromium.
- Checked 34 route/tab combinations including the seven business details in light and dark at
  1280px and 768px, plus 26 first-row drill-downs per theme at 1280px. No page overflow or
  browser errors in the final pass. Checked the three approved mobile screens at 390px.
- 53 browser workflow checks passed across management, cross-role updates, permissions, list
  states, history/URL navigation, CSV downloads, OTP, migration, mobile baseline and resets.
- Starting fixture: 32 businesses, 267 accounts, 706 bookings, 725 financial entries. The
  cross-role run added three bookings and reconciled all 709 with no payment or commission
  discrepancies. It covered deposit, full and venue payment, package activation, campaign
  exhaustion, a partial refund and a completed appointment with a balance collected on site.
- Scope remains frontend only: no remote identity, payment processor, settlement transfer or
  external notification delivery. Audit data persists locally and resets with the demo database.

## Stage 1 & 2 — Approved base (Done)
Home, Business Page, Business Management, design tokens, light/dark, motion and polish pass.

## Stage 3 — Full Sar Vaght frontend (Done)

Build order completed:
1. [x] Plan in `progress.md` and architecture choices in `docs/decisions.md`
2. [x] Foundations: `--container-admin` token, full Persian i18n (`fa.json`), domain types (`src/types/domain.ts`), realistic Persian seed (`src/data/seed.json`), `localStorage` reactive store (`sarvaght_db_v1`), modular event-driven notification registry (`NOTIFICATION_EVENTS`), slot conflict & live business stats queries, async-shaped service layer
3. [x] Shared components (`ListState`, `PageHeader`, `Sheet`, `FormField`, `TextInput`, `TextArea`, `SelectField`, `ToggleSwitch`, `StarInput`, `MapPinPicker`, `ToastStack`, expanded `DevPanel` in `PreviewControl`)
4. [x] Auth flow (`AuthScreen`: mobile entry + role selector + quick test personas + optional password login + OTP verification with fixed test code `1234` + routing new business owners to onboarding)
5. [x] Customer app (`CustomerShell`, `HomeScreen` with nearby + top rated, `CityPickerSheet`, `SearchScreen`, `BusinessScreen` with working Services/Reviews/Info tabs + review submission, `BookingScreen` with automatic confirmation + promo code + payment policies, `MyAppointmentsScreen` with cancel & review, `FavoritesScreen`, `OffersScreen`, `ProfileScreen` with avatar/location/my reviews/password/theme/business mode/logout, `NotificationsScreen`)
6. [x] Business & Staff panels (`BusinessShell`, `ManageScreen` for Owner + limited-access Staff view, `BusinessOnboardingScreen` with mandatory Province→City→Neighborhood, `AppointmentsManageScreen`, `AppointmentActionSheet`, `ManualBookingSheet` with overlap check, `ServicesManageScreen`, `ScheduleManageScreen`, `StaffManageScreen` with per-staff appointment permission toggle, `CustomersManageScreen`, `FinanceManageScreen`, `PackagesScreen`, `BusinessSettingsScreen`)
7. [x] Admin desktop panel (`AdminShell` sidebar desktop layout using same tokens, `AdminOverviewScreen`, `AdminLocationsScreen` Province←City←Neighborhood CRUD + toggles, `AdminBusinessesScreen` turnover + dynamic revenue model & commission %, `AdminFinanceScreen`, `AdminCampaignsScreen` with N-user cap & live counter, `AdminPackagesScreen` + assignment, `AdminNotificationsScreen` with event registry viewer)
8. [x] Quality gates & E2E route verification in light and dark themes

### Verified (headless Chromium 161, 390px mobile & 1280px desktop, light & dark)
- `npx tsc --noEmit`, `npx eslint .`, `npm run build` all pass with 0 errors and 0 warnings
- All 19 automated E2E checks passed: home discovery, city/neighborhood filtering, offers, notifications, search & empty state, business tabs & live review submission, end-to-end booking with campaign promo code, my appointments, password setup, OTP `1234` login, cross-role customer booking appearing in business panel, staff limited access, loading/error/retry list states, `localStorage` reload persistence, admin location creation, zero horizontal overflow, zero console/page errors
- Visual inspection of light & dark screenshots across Auth, Customer, Business, Staff, and Admin routes

## Stage 5 — UI refinements (Done)

1. **Neutral backgrounds** — `bg`, `surface`, `surface-2`, `border`, `text-muted`, `surface-top`,
   `glass`, `scrim`, `backdrop`, all three card/float/raised elevations and the page glows now use
   neutral greys in both themes (`#F4F4F6` / `#0E0E12` family). Violet and orange stay for actions,
   active states, icons and highlights (hero clouds, chart accents, promo and CTA gradients).
2. **Category images** — all five categories, including «همه», use soft 3D PNG objects with transparent
   backgrounds (one generated strip, cut on each object's alpha bounding box, 200px). `CategoryTile`
   falls back to the gradient icon for categories created later.
3. **Search filters** — one bottom sheet holds category, city, neighborhood, distance, minimum rating,
   price range, open now, availability on a chosen day, online booking, deposit policy, amenities and
   four sort orders. Active filters are removable chips with a live count on «اعمال (…)",
   plus «پاک کردن همه» and a no-results state. Free-text search kept working.
4. **Sectioned profile** — a header card plus «فعالیت», «حساب کاربری» and «برنامه» cards of icon rows
   (label, value/count, chevron); every row opens a sheet, an action or a tab. Business entry and
   logout sit in a separated block at the bottom.
5. **Sticky headers** — one shared `StickyHeader` (document-level trigger line, sticky bar,
   transparent → blurred glass, safe-area padding) used by `PageHeader` and by the Home, Manage and
   Auth headers and the admin top bar. The business detail header already behaved this way and is
   unchanged.

Verified in headless Chromium: 30 assertions across light and dark — neutral app and admin surfaces,
five loaded category icons, header transparency and glass on both app and admin, filter sheet count,
active chips, clear-all, profile sections/rows/dialog — with zero console errors. TypeScript, ESLint
and the production build pass.
