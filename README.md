# HERBIE

A Next.js App Router store for an Indian indoor gardening brand, built directly in this repository. Uses React, TypeScript, custom responsive CSS, Framer Motion, Supabase and Razorpay. Supplied logo artwork and botanical video files are retained in `public/media`. Fonts are bundled locally.

## Run locally

Use Node.js 22 LTS or newer supported LTS and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open **http://localhost:3000**. Without credentials, the shop uses the clearly labelled development catalogue. Search, filters, product pages, local cart, guest wishlist, guides and checkout validation work locally. Authentication, newsletter saving, customer records, image uploads and payment operations require the services below. They return a setup error rather than fake success.

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run start
npm run test:e2e
```

Playwright uses an installed Google Chrome (`channel: 'chrome'`). Change the channel to your installed browser if needed. It starts a production server when one is not already running; build first. `tests/database.test.ts` executes the actual migrations in embedded PostgreSQL (PGlite), with minimal Supabase auth/storage schemas and real RLS roles. It does not emulate the Supabase Auth or Razorpay network services.

## Connect Supabase

1. Create a Supabase project. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the server-only `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
2. On a new database, apply **all five** SQL files in `supabase/migrations`, in numbered order, in the SQL editor. For an existing installation with 001–004 applied, apply only `005_refund_reconciliation.sql`; preserve the existing data. Alternatively use the linked Supabase CLI and `supabase db push` to apply pending migrations.
3. For development only, run `supabase/seed.sql`. It supplies eight products, five categories and four educational articles. It contains configurable demo prices and illustrative product imagery, with no invented reviews or discounts. Review and replace these records before trading. `HERBIE_CATALOG_MODE=demo` keeps preview labels visible even when the database is connected. Set it to `live` only for the reviewed live catalogue; live Razorpay keys are blocked in demo mode.
4. In Authentication URL Configuration, set the site URL and allow `http://localhost:3000/auth/callback` plus your production `/auth/callback` URL. Allow the same URL with `?next=/account/reset-password` for password recovery. Enable email confirmation, a minimum 12-character password and a production SMTP provider. Confirm the registration and recovery mail links in a real inbox.
5. Register and confirm an account through the application. A database trigger creates its profile and wishlist. Grant your chosen operator admin access from the privileged SQL editor:

```sql
insert into public.admin_roles(user_id)
values ('YOUR_CONFIRMED_AUTH_USER_UUID');
```

Visit `/admin`. Customers cannot edit this table or promote themselves. Pages and every management endpoint independently check the authenticated user and admin role. Never place the service role key in a `NEXT_PUBLIC_` variable.

The migration creates a public `product-images` bucket with a 5 MB size limit and admin-only writes. The upload endpoint checks the file type, decodes and resizes the image, strips its metadata, converts to WebP, and writes a random filename. The Next image allowlist permits only this project's public storage image paths. Restart/rebuild after changing the Supabase host.

### Data and access

- Public: visible products/categories, published articles, store copy, approved reviews and aggregated product popularity. No customer identifiers appear in the popularity view.
- Customer-owned: profile, addresses, wishlist, orders and order items. Profiles cannot self-assign roles. Customer order writes and price writes are denied.
- Server transactions: stock reservation, checkout creation, capture confirmation, order progression and cancellation. These RPCs are revoked from public/customer roles.
- Admin-only: product/category/content changes, customer records, protected payment records and inventory history. Product edits check `updated_at` to avoid replacing stock changed by another checkout.
- Prices are integer paise. Shipping is ₹79 below ₹1,499; otherwise zero. This rule is shared with the UI and independently enforced inside the checkout transaction. Product comparison prices are optional and must exceed the actual price; seed data contains none.
- Product galleries have normalized `product_images` records synchronized by a trigger. `activation_type` prepares kits for a future HERBIE Grow application using the same customer identity, without building that application into the storefront.

## Connect Razorpay

1. Start with a **test-mode** key ID and secret. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` on the server. Test keys display a clear checkout notice. Never use live payment details in test mode.
2. Configure automatic capture in the Razorpay dashboard. The application confirms captured payments only. Authorised/pending payments remain unconfirmed until capture is verified.
3. Set the webhook URL to `https://YOUR_DOMAIN/api/payments/webhook` with `payment.captured`, `order.paid`, `payment.failed`, `refund.created`, `refund.processed` and `refund.failed` events. Use the same webhook secret in the environment. Use a tunnel to test against a local server; do not disable signature checks.
4. Place a test order through a confirmed account. Test success, failure, dismissal, delayed capture, repeated callback, repeated webhook and a mismatched signature. Verify that one capture creates one payment record and one confirmed order. Test using the provider's documented test methods.

### Payment lifecycle

`POST /api/checkout` accepts product IDs and quantities, a validated Indian address and a UUID idempotency key. It ignores client prices. A database transaction locks products in a consistent order, validates availability, calculates totals, reserves stock and snapshots order items. Reusing the key returns the existing order. The browser preserves a key for the same cart and address in session storage.

A compare-and-set state change allows only one request to create the Razorpay order. An ambiguous provider/network failure is marked `reconcile`; it is not blindly retried. The server stores the provider order reference. The browser opens Razorpay Checkout with that exact order, amount and stored address.

The verification endpoint signs the **stored** provider order ID plus payment ID, checks the HMAC in constant time, fetches the payment directly from Razorpay, and matches the order, currency, amount and captured status. The webhook checks the raw request body signature and also fetches the provider payment. An atomic confirmation RPC handles duplicate callbacks/webhooks without adding duplicate payments or reserving stock twice. Failed attempts are recorded without closing an order that may later receive a successful payment.

### Reconciliation and refunds

Provider-linked pending orders deliberately retain their reservation: a late payment could still capture. For ambiguous `creating`/`reconcile` orders, inspect Razorpay using the HERBIE order UUID as `receipt` / `notes.herbie_order_id`. Open the order in the admin dashboard, enter the actual provider order ID if it is not yet linked, and use **Verify provider payment**. The server checks the provider receipt, amount and currency, safely links the order and verifies a real captured payment before confirming. This does not create a charge. Do not create a second provider order for the same reservation without reconciliation.

`release_unstarted_reservations()` releases only orders older than 30 minutes whose provider setup **never began**. Schedule it through Supabase Cron, for example every 15 minutes:

```sql
select cron.schedule(
  'herbie-unstarted-reservations', '*/15 * * * *',
  'select public.release_unstarted_reservations();'
);
```

Enable `pg_cron` in Supabase before scheduling. Provider-linked abandoned orders require an operational reconciliation process; automatic provider-linked expiry is not implemented. This conservative choice prevents stock from being resold while a late capture is still possible.

Admin order changes follow confirmed → processing → shipped → out for delivery → delivered. Cancellation restores reserved stock exactly once. Paid cancellation becomes `refund_required`; **it does not issue or pretend to complete a refund**. An authorised operator issues the approved refund in the Razorpay merchant dashboard. Signed refund webhooks or **Reconcile refund history** in the admin order editor then fetch the actual provider refund and payment. The private refund ledger matches the order, payment ID, currency and amount, handles replays and partial/pending/failed refunds, and changes the order to `refunded` only when processed refunds equal its captured total. No refund initiation API, coupon system or cash-on-delivery flow is advertised.

If prices change while a bag is open, checkout shows the actual reserved order items and totals and asks the customer to review them before continuing. Expired/cancelled checkout keys can be replaced on an explicit retry; ambiguous provider requests keep their reference for reconciliation. A completed purchase clears its browser checkout reference.

## Store management

- `/admin/products`: create/edit/archive, price and genuine comparison-price offers, stock, image upload/gallery, kit contents, care instructions, featured selection and visibility.
- `/admin/categories`: create/edit, imagery, display order and visibility.
- `/admin/orders`: snapshots, payment status, valid status progression and actual carrier tracking details.
- `/admin/customers`: profile edits and customer order history. Auth credentials are never displayed.
- `/admin/articles`: create/edit/publish educational articles, using plain text paragraphs; short standalone paragraphs render as headings.
- `/admin/content`: announcement, hero title/description/eyebrow and FAQs. FAQ input is validated JSON: `[{"question":"...","answer":"..."}]`.
- `/admin/inventory`: available stock, low-stock indicators and adjustment/reservation history.

Admin and customer order listings are paginated. Product discovery supports category, budget, stock, search, featured/price/newest/actual-order-count sorting and a load-more grid. The initial catalogue is intentionally small. For a large catalogue, move discovery and aggregate rating queries to a paginated server search endpoint and indexed summary view; the current storefront retrieves the visible catalogue into the browser.

The site reads real approved reviews when they exist. No review submission/moderation UI is included; a privileged operator must validate purchase ownership and obtain consent before adding/approving a review. Newsletter subscription stores the normalized email and consent version; email campaigns and automated unsubscribe delivery require a separate email service. No social accounts or support addresses are invented.

## Assets and design

- Original logo: `public/media/herbie-original.png`. Header/footer use a cropped, proportionally resized WebP; artwork and colors are unchanged.
- Supplied videos: `botanical.mp4`, `kit.mp4`, `microgreens.mp4`, `leaves.mp4`, `seed.mp4`, `monstera.mp4`.
- `scripts/prepare-media.mjs` extracts optimized posters and makes clearly illustrative seed-pack/tray placeholders. Run `node scripts/prepare-media.mjs` when source videos change. `ffmpeg-static` is needed only for this preparation step. If installation scripts were disabled, run its install script first.
- Replace central paths and development content in `src/lib/catalog.ts`. Regenerate development seed SQL with `npx tsx scripts/seed.ts`; this never overwrites an existing database.
- `src/app/globals.css` contains brand tokens, layout styles and breakpoints. Animations respect reduced motion. Offscreen botanical videos pause and do not start until visible. Mobile uses responsive optimized posters with an explicit play control. Framer Motion downloads only for desktop reveals when needed; quick-view contents mount on demand. Browser-storage initialization has a separate readiness context so it does not rerender product cards. INR formatting avoids repeated browser locale initialization. Storefront links load destinations on demand instead of speculatively downloading unvisited routes. Dialogs use native modal focus handling.

## Deploy to Vercel

Import this repository as a Next.js project, install dependencies from `package-lock.json`, use `npm run build`, and set the environment variables in Vercel. Set `NEXT_PUBLIC_SITE_URL` to the real HTTPS domain; rebuild after changing public environment values. Add production Supabase callback URLs and the production Razorpay webhook URL. Keep private and public environment values correctly separated. Use a separate Supabase project and Razorpay test keys for preview deployments.

The site includes page metadata, canonical URLs, Open Graph/Twitter metadata, sitemap, robots rules, organization/breadcrumb JSON-LD and product offer JSON-LD only for a configured catalogue. Confirm your actual domain, legal business identity, product information, tax treatment, serviceability, dispatch expectations, support contact and final policy content before live sales. The policy pages visibly identify the current setup state.

## Verification and remaining setup

See `docs/VERIFICATION.md` for the checks performed and their limits. No Supabase or Razorpay credentials were supplied, so external authentication emails, live database connectivity, storage uploads, actual provider checkout/capture/webhooks and real order fulfilment cannot be verified in this environment. The code, migrations and local tests are supplied; the store should not be described as live or ready for trading before those integration tests and operational setup are complete.

See `docs/PRODUCTION.md` for the Vercel handoff and the exact launch blockers. No production deployment or live payment mode has been enabled.

References: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Razorpay standard checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/).
#   h e r b i e  
 