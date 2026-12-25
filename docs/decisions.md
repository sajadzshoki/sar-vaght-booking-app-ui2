# سر وقت — Technical & Product Decisions

## Admin operations (stage 4, supersedes earlier billing assumptions)

- Fresh demo data opens the admin workspace. Existing signed-in sessions are retained; the developer control can switch personas. Admin sections use hash URLs so search, filters, sort order, pages and details also work on static hosting.
- The reference clock is the mock server's Tehran clock. Reports use Jalali months and inclusive calendar dates; trend comparisons use the preceding equally long period. Money is integer Toman.
- Only a separately specified deposit is commissionable. Full online payment, venue payments, manual collection, and finishing a booking do not generate additional commission. Refunds reduce the deposit base first; a negative ledger entry reverses the difference in rounded commission. Past entries and their policy snapshots are never repriced.
- The cancellation threshold is inclusive. The earlier and later refund percentages apply to money actually received. A manual adjustment needs a reason. Only finished or cancelled bookings can be settled. Later refund adjustments carry forward to the next payout. Package receipts are platform income, never booking commission or business payouts.
- Changes to geographic availability cascade to discovery without changing the children's own switches. A referenced location cannot be deleted. Blocking a user prevents new access and bookings, without erasing history. A campaign is redeemable once per customer, including after cancellation.
- Permissions are enforced in the demo UI and the mock write service. This local demonstration is not a production authorization boundary. Administrative writes, exports, account changes and sensitive operations are audited; transient UI interactions such as typing and paging are not mutations.
- The operations view uses the existing role switch in the top bar. Only existing active admins can sign in by phone. Admin role simulation in this developer tool is intentionally separate from regular authorization. The current administrator and their role cannot be disabled or demoted by their own session.
- A fresh seed uses a fixed Tehran business day, 19 Azar 1404. Coherent relative dates give repeatable early/late cancellation examples. The dashboard trends by creation date and net booking receipts. Active-user and business totals count currently enabled records created by the end of the selected period. The bookings filter can switch between creation and appointment dates. The workspace uses inclusive ISO day keys in the URL but displays and accepts Jalali dates.
- The ledger separates money collected on site from online receipts. A booking can have several payments, but only the original deposit earns commission. A manual refund adjusts the remaining paid balance of the whole booking, not just one installment. Cancelling refunds a percentage of that remaining balance. Payouts release only the closed booking's online balance less refunds, commission and previous transfers. Negative balances carry forward.
- Paid package assignments create their own purchase record. Complimentary assignments do not. Assigning the same plan renews from its expiry; a different plan replaces the entitlement. Changes to a catalog plan do not rewrite existing entitlements. Limits apply to new active staff and services without removing existing records. Featured placement and an extended calendar are real benefits, separate from the fee engine.
- Reviews wait for publication. Hidden reviews retain the reason and are removed from the public list and aggregate. Notification rules are per event and recipient role with a single active template per pair. In-app delivery and retries are local simulations; no SMS, payment provider or device push is involved.
- On narrow screens secondary table columns move to the detail view by default; the column button can reveal them in the scrollable table. Filtering, sorting and export still use all fields. Row selection can span result pages and bulk actions operate on eligible selected rows only. CSV files are UTF-8 with a BOM, Persian display values and escaped cells.

This file records sensible choices made while completing the full Sar Vaght frontend so no questions block delivery.

## 1. Preserving the three approved screens
- `HomeScreen`, `BusinessScreen`, and `ManageScreen` keep their exact layout, typography, spacing, depth, and motion tokens.
- On `HomeScreen`, the «بهترین‌های {شهر}» section is placed below «کسب‌وکارهای نزدیک» so the approved above-the-fold composition remains unchanged while fulfilling the discovery requirement.
- Existing interactions (`سالن زیبایی آریا` -> `BusinessScreen` with shared cover View Transition, `Back` restoring scroll, heart state sync) now generalize to every business in the store.

## 2. Persistence & cross-role synchronization
- A single normalized state tree (`SarVaghtDb`) lives in `src/services/store.ts` and persists in `localStorage` under `sarvaght_db_v1`.
- The typed mock services expose immutable snapshots with React `useSyncExternalStore`. A separate mobile projection filters disabled geography, catalog records, moderated reviews, unavailable offers and blocked staff. The `storage` event reloads changes in other open tabs.
- The Dev Panel includes a one-click reset (`بازنشانی داده‌ها`) that restores the initial seed state.

## 3. List states (loading, empty, error)
- Every list renders through a shared `ListState` component supporting `loading` (calm static skeleton cards matching the card/row radii), `empty` (icon, Persian message, clear/reset CTA), and `error` (error banner + «تلاش مجدد» retry button).
- Local reads are synchronous. The developer panel provides normal, loading and error overrides. Retry clears an injected error. Admin lists use a flat `DataState` instead of the mobile card treatment.

## 4. Auth & OTP test flow
- The demo originally opened with `سارا احمدی`. The admin build starts new profiles as `امیر محمدی`, while the customer persona remains available through the role control.
- Logging out from Profile or opening «ورود / تغییر حساب (OTP)» in the Dev Panel enters the full Auth flow:
  - Fixed test OTP code: **`1234`** (accepts both `1234` and `۱۲۳۴`).
  - Users can enter any `۰۹...` mobile number or pick one of the quick test personas (`مشتری`, `مدیر کسب‌وکار`, `همکار`, `ادمین`, or `کسب‌وکار جدید` to trigger onboarding immediately).
  - If an account has set an optional password in Profile Settings, the login screen offers switching between OTP login and Password login.

## 5. Booking, conflict prevention & payment policies
- Booking is automatically confirmed (`confirmed`) as required — no business approval step is needed.
- Businesses configure `paymentPolicy`: `none` (پرداخت در محل), `deposit` (بیعانه با درصد قابل تنظیم), or `full` (پرداخت کامل). Checkout reflects this policy accurately and records the corresponding `paidAmount` and `Transaction`.
- Both online customer booking and business/staff manual booking share one conflict-checking utility (`isSlotAvailable`) that prevents double-booking the same staff member (or overlapping business slots when no staff is assigned) across active (`confirmed`, `in_progress`) appointments.
- Active campaigns with remaining quota (`usedCount < maxRedemptions`) can be applied at checkout, incrementing `usedCount` and deducting discount before calculating deposit/full payment.

## 6. Financial & revenue model architecture
- `terms` on the booking holds the cancellation and fee snapshot. Transactions store signed deposit base, venue collection, fee and business share. `billingModel` remains a legacy display field in the mobile panel, not a commission switch. See the stage 4 rules above.

## 7. Modular event-driven notification system
- `src/services/notificationRegistry.ts` defines `NOTIFICATION_EVENTS`, pairing events with supported roles and template variables. Message text and recipients are editable records. Only enabled templates with eligible recipients are delivered.
- Adding a future notification requires only adding an entry to `NOTIFICATION_EVENTS` and invoking `emitNotificationEvent(event, context)` — no rewrites to screens or dispatchers.
- Dispatched events append persistent notifications for every target role/user and surface a live in-app push toast for the active session.

## 8. Staff limited access
- Staff members log into the same Business shell (`BusinessShell`) with role `staff`.
- Financial cards, payment settings, staff management, package upgrades, and business settings are hidden from Staff.
- Staff view only their own appointments; creating manual appointments or adjusting their schedule is permitted only when `staff.canManageAppointments` is enabled by the business owner.

## 9. Admin desktop layout
- Admin uses a flat desktop variant of the existing tokens. A collapsible RTL rail is separate from the flexible workspace with `max-w-work`. Below 1024px the sidebar becomes a drawer.

## 10. RTL, styling & quality enforcement
- UI strings reside in the Persian JSON dictionaries under `src/i18n`. Presentation uses Persian digits, `٬` separators, and Jalali dates (`Asia/Tehran`).
- ESLint enforces zero Persian literals, zero physical left/right utilities, zero raw hex/rgb colors, zero arbitrary Tailwind `[...]` values, and transform/opacity-only transitions across `src/App.tsx`, `src/components/**`, and `src/screens/**`.

## UI refinements (stage 5)

- The neutral surface palette replaces every purple tint in backgrounds, cards and shadows. The hero
  clouds, chart gradient, promo and CTA gradients are deliberate violet/orange highlights and stay.
- Category objects were generated as one consistent 3D strip on a chroma-key background, cut on each
  object's alpha bounding box and exported as 200px PNGs; categories created later keep the gradient
  icon fallback rather than being blocked on an asset.
- Search filters are scoped to the search screen: the city and neighborhood there constrain results
  only, while the profile owns the global location that Home uses. "Available on a chosen date" is
  judged with a business's shortest active service so the check is fair to every business, and
  "most reviewed" sorts on the platform review count.
- The shared sticky header measures its trigger line at 56px (app bars) and 68px (the desktop admin
  bar), so glass appears exactly when content starts sliding underneath. Only opacity animates; the
  blur is static, so nothing heavy is animated on scroll.
- Profile rows open a sheet, an action or a tab rather than scrolling to an anchor, so every row has
  an observable result; the theme row toggles in place and keeps its current value as the row's value.
