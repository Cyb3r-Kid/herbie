# HERBIE verification

Checked on 6 December 2026 on Windows with Node.js 26.5.0, a production Next.js 16.5.0 (Turbopack) build and installed headless Google Chrome.

| Check | Result |
| --- | --- |
| TypeScript validation | Passed (`tsc --noEmit` and production build type check) |
| ESLint | Passed (`eslint .`) with no warnings or errors |
| Production build | Passed (`npm run build`) |
| Unit and embedded PostgreSQL checks | **26 passed** (all 21 original checks preserved + 5 added cancellation/expiry/failed-refund checks) |
| Playwright browser journeys | **5 passed** (`npm run test:e2e`) |
| Responsive layouts | No horizontal overflow in 50 checks: five representative routes at ten widths |
| Automated accessibility | No violations on the homepage and product page for the selected WCAG A/AA tags |
| Dependency audit | 0 vulnerabilities against `https://registry.npmjs.org` (default `registry.npmmirror.com` returns `404 Not Implemented` for the bulk advisories endpoint) |

## Browser coverage

The tested journeys cover header category navigation while already in the shop, category radios, search and no-results states, price sorting, quick look, add to bag, quantity changes, item removal, cart persistence after refresh, wishlist persistence, product navigation, Indian checkout fields, configuration notices, customer-route redirection, unauthorized admin API access, and truthful unconfigured responses from checkout/newsletter/webhook APIs.

Responsive checks cover `/`, `/shop`, a product page, `/cart`, and `/login` at 320, 360, 375, 390, 414, 430, 768, 1024, 1280 and 1440 px. A 390 px journey additionally opens the mobile navigation and filter drawer, selects a category and applies its result. This is representative coverage, not a claim that every possible content combination and authenticated screen has been visually tested.

Accessibility uses axe through Playwright with `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` tags. Dialogs rely on native modal focus handling. Manual screen-reader and assistive-device testing remains outstanding.

## Database, cancellation and payment logic

The actual five migration files (`001_store.sql`–`005_refund_reconciliation.sql`) and development seed (`supabase/seed.sql`) execute in PGlite, an embedded PostgreSQL environment. Minimal `auth` and `storage` schemas stand in for Supabase's platform-owned schemas. Tests first check restrictive API privileges, then deliberately grant broad table permissions to test the RLS policies independently.

Validated behavior includes:

- Customers cannot read another customer's profile, addresses, wishlist, orders or order items, or assign an admin role.
- Customer roles cannot invoke the checkout transaction directly or read protected payment or refund records.
- Checkout computes stored prices and shipping, locks and reserves stock, rejects insufficient stock and duplicate IDs, and reuses one order for an idempotency key.
- Payment signatures reject tampered input and wrong secrets. Amount/provider-order mismatches are rejected by the transaction.
- Replayed capture confirmation creates one payment, including replay after a paid cancellation.
- Invalid order transitions and unauthorized admin actors are rejected. Dispatched orders (`shipped`) cannot be cancelled through `admin_order_update`.
- Unstarted unpaid reservations (`payment_setup_status = 'idle'`, `razorpay_order_id is null`) can be cancelled, restore stock once, and reject late `confirm_payment` calls.
- Provider-linked unpaid orders (`razorpay_order_id` set or `payment_setup_status <> 'idle'`) are blocked from direct cancellation until reconciled (`Reconcile the pending provider order before cancellation`).
- Paid cancellation restores stock once and marks the order `refund_required` without simulating a refund.
- `release_unstarted_reservations()` expires only `idle` orders older than 30 minutes, restores their stock, leaves recent or provider-linked (`reconcile`) reservations intact, and prunes `rate_limits` older than 2 days.
- Admin stock edits reject stale data and synchronize normalized gallery records. Dashboard statistics require admin access.
- INR formatting retains paise, the free-shipping threshold is exact, and address/cart input validation rejects malformed values.
- Demo catalogue mode permits `rzp_test_*` payment keys and blocks `rzp_live_*` keys.
- Refund records are private, match captured payment references and amounts, support partial/pending/failed/retry states, reject excess totals, never downgrade a `processed` refund back to `pending`, handle duplicate notifications safely, and transition the order to `refunded` only when processed refunds equal the captured total.
- Storage policies allow public product-image reads and admin-only uploads. Admin catalogue/content fixtures validate creation, editing, visibility, archiving and inventory history.
- Checkout summary validation rejects inconsistent item/shipping totals. Cancelled checkout references stay closed, and fresh checkouts ignore submitted prices and use actual stored prices.

Note: In `tests/database.test.ts`, the two `PGlite` test blocks execute sequentially in one test file so only one WebAssembly PostgreSQL instance runs in memory at a time under constrained Windows virtual memory.

These local tests do **not** establish that a real Razorpay payment was captured, a real refund was reconciled over the Razorpay API, or a Supabase Auth email or Storage upload was delivered.

## Performance reports

Measurements recorded on 6 December 2026 in `artifacts/lighthouse-*-summary.json` and `artifacts/lighthouse-*-*.json` from the unmodified production build (three fresh Chrome runs per device profile):

| Profile | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| Mobile, median valid run | **91** | **100** | **100** | **100** |
| Desktop, median valid run | **100** | **100** | **100** | **100** |

Mobile performance runs were **87, 91, 95**. The median run measured LCP **1.5 s**, TBT **370 ms**, CLS **0** and FCP **1.0 s**. Desktop performance runs were **100, 100, 100**, with median LCP **0.4 s**, TBT **20 ms**, CLS **0**, FCP **0.4 s**. All six runs were valid (`runtimeError: false`, no run warnings). The median mobile result meets the 90+ target; one run was below it, so this is not a guarantee that every device/run will score 90+.

The Lighthouse script measures the homepage against the local production server, using the standard mobile and desktop configurations (`npm run audit:performance -- --runs=3`). HTML reports are saved in `artifacts/lighthouse-mobile.html` and `artifacts/lighthouse-desktop.html`. Note: Lighthouse and `audit:interactions` were verified from the existing `artifacts/` outputs rather than re-executed in the continuation verification pass because free space on drive `C:` was ~0.16 GB (`~1.27 GB` free RAM).

`artifacts/interaction-lab.json` (`npm run audit:interactions`) records a small local Event Timing sample with 4× CPU throttling containing 12 interactions with a maximum observed duration of 288 ms. This is not field INP.

## External setup and verification still required

No `.env.local` file or Supabase/Razorpay credentials exist in this environment, and `supabase` CLI / `docker` are not installed locally. The following remain **blocked** until credentials are supplied:

- Apply migrations `001`–`005` (and optional `supabase/seed.sql` for test mode) to a Supabase project and verify real API/RLS behavior, Auth email confirmation/recovery/logout, `sameOrigin` behavior, and cross-device account/wishlist sync.
- Verify signed-in customer and admin screens against real project records, insert an admin UUID into `public.admin_roles`, and test `POST /api/admin/upload` (`sharp` WebP conversion + `product-images` bucket upload + product save).
- Configure `RAZORPAY_KEY_ID` (`rzp_test_*`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, automatic capture, and an HTTPS tunnel for `/api/payments/webhook`; test Razorpay checkout success, failure, dismissal, delayed capture, repeated callback/webhook, signature/amount mismatch rejection, and order creation.
- Test `POST /api/admin/payment-reconcile`, `POST /api/admin/refund-reconcile`, paid cancellation, and signed refund webhooks (`refund.created`, `refund.processed`, `refund.failed`) against real test-mode Razorpay records. Establish provider-linked abandoned reservation handling, operational refund issuance, shipping serviceability and fulfilment workflows.
- Schedule `public.release_unstarted_reservations()` in Supabase `pg_cron`.
- Replace demo product information/prices and illustrative packaging with the reviewed live catalogue. Supply support/business details and final policies. Add real social links only when supplied.
- Connect a newsletter sending/unsubscribe service if sending campaigns; subscription persistence alone does not send email.

The store remains in demo mode. It is not represented as a live or fully verified production business.
