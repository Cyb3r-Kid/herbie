# Production handoff

This project is prepared for a Next.js deployment on Vercel. **Live trading is not cleared**: no `.env.local` file, Supabase/Razorpay credentials, production domain or business policy details were supplied. No production deployment or live-payment switch was performed. The local directory has no `.git` metadata, so there is no existing commit history against which to produce a Git diff.

## Current environment audit

Inspection of the workspace confirmed:

- `.env.local` is not present and none of the environment variables in `.env.example` are set in the process environment.
- Neither the `supabase` CLI nor `docker` is installed on this host, and `supabase/config.toml` has not been initialized.
- `.gitignore` excludes `.env*` (while keeping `.env.example`), `.next/`, `node_modules/`, and `artifacts/*.json`.

## Environment configuration

Configure these in `.env.local` for local integration testing (never commit `.env.local`), and in the appropriate Vercel environment for hosted preview/production deployments:

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Actual HTTPS Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public project key; protected data still depends on RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for inventory/payment transactions, rate limits, Storage uploads and authorised admin operations |
| `RAZORPAY_KEY_ID` | Use a `rzp_test_...` key during integration verification |
| `RAZORPAY_KEY_SECRET` | Matching server-only Razorpay test secret |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only webhook secret matching the Razorpay dashboard webhook (separate from `RAZORPAY_KEY_SECRET`) |
| `NEXT_PUBLIC_SITE_URL` | Exact storefront origin (`http://localhost:3000` locally, or real HTTPS origin in Vercel); used for CSRF same-origin checks, Auth redirects, canonical URLs, sitemap and JSON-LD |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Real monitored customer support email (optional during local setup; `/contact` shows a setup message when empty) |
| `HERBIE_CATALOG_MODE` | Keep `demo` during setup; `rzp_live_*` keys are blocked unless this is explicitly `live` |

Important implementation constraints observed in code:

- **HTTPS Storage URLs**: `next.config.ts` (`images.remotePatterns`), `src/lib/validation.ts` (`productSchema`), and `src/app/api/admin/[resource]/route.ts` (`supportedImage`) enforce `https:` for Supabase Storage URLs under `/storage/v1/object/public/product-images/**`. Use a dedicated cloud Supabase test/dev project (`https://...supabase.co`) rather than an unproxied `http://127.0.0.1:54321` local CLI URL when testing admin image uploads + product saves.
- **Restart/rebuild after env changes**: `next.config.ts` reads `NEXT_PUBLIC_SUPABASE_URL` at build/server-start time to allowlist the image hostname, and public `NEXT_PUBLIC_*` values are inlined during `next build`.
- **Exact same-origin matching**: `src/lib/http.ts` (`sameOrigin`) rejects any `POST` request whose `Origin` header differs from `new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin`. When `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, access the app at `http://localhost:3000` (not `http://127.0.0.1:3000`).
- **Webhook secret readiness**: `canTakePayments()` checks `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `SUPABASE_SERVICE_ROLE_KEY`, while `/api/payments/webhook` separately requires `RAZORPAY_WEBHOOK_SECRET` (returning `503` if missing). Configure all four before testing payments end-to-end.

Use separate Supabase projects and Razorpay test keys for previews. Do not copy a production service key into a public variable. The application reports setup errors instead of generating fake subscriptions, authenticated users or successful payments.

## Local test-credential setup (Supabase & Razorpay)

1. **Create `.env.local`**: copy `.env.example` to `.env.local` and populate a dedicated Supabase test project's URL/keys and Razorpay **Test Mode** keys (`rzp_test_...`), keeping `HERBIE_CATALOG_MODE=demo` and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
2. **Apply Supabase SQL before opening the app**: run `supabase/migrations/001_store.sql` through `005_refund_reconciliation.sql` in numbered order in the Supabase SQL Editor (or `supabase db push` if using a linked CLI), then run `supabase/seed.sql` for test data. Because `RootLayout` queries `products`, `categories`, `product_popularity`, `reviews`, and `site_content` as soon as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set, unmigrated databases will error on load.
3. **Configure Supabase Auth**:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?next=/account/reset-password`
   - Email provider: enable **Confirm email**, set minimum password length to **12**, and configure SMTP for reliable registration and password-recovery delivery.
4. **Bootstrap an admin account**: register and confirm an account via `/login`, copy its UUID from Authentication -> Users, and run:
   ```sql
   insert into public.admin_roles (user_id) values ('YOUR_CONFIRMED_AUTH_USER_UUID');
   ```
5. **Schedule reservation cleanup** (Supabase SQL Editor after enabling `pg_cron`):
   ```sql
   select cron.schedule(
     'herbie-unstarted-reservations',
     '*/15 * * * *',
     'select public.release_unstarted_reservations();'
   );
   ```
6. **Configure Razorpay Test Mode**:
   - Enable **Automatic Capture** in Razorpay payment settings (`payments/verify` and the webhook only confirm `captured` payments).
   - Start an HTTPS tunnel to port `3000` (e.g. `ngrok http 3000` or `cloudflared tunnel --url http://localhost:3000`), register `https://<tunnel-host>/api/payments/webhook` in Razorpay Test Mode Webhooks with events `payment.captured`, `order.paid`, `payment.failed`, `refund.created`, `refund.processed` and `refund.failed`, and store the webhook secret in `RAZORPAY_WEBHOOK_SECRET`.
   - Rebuild and restart (`npm run build; npm run start` or `npm run dev`) so `next.config.ts` picks up the new environment values.

## Database and authentication

For a new project, apply migrations 001–005 in order. Existing installations with the original four migrations need only 005. Do not reset an existing store database. Development seed SQL uses conflict-safe inserts, but should not be used as a substitute for a reviewed live catalogue.

Configure Supabase Auth site/redirect URLs for the actual domain and `/auth/callback`, including the password recovery query described in the README. Enable email confirmation, the 12-character password requirement and a production SMTP sender. Confirm registration, login, logout, email recovery and password replacement using real inboxes. Verify customer A cannot read customer B's data through the actual Supabase APIs.

Create the admin user through Auth, then add its UUID to `admin_roles` using a privileged operator. Verify a normal customer cannot access admin pages or management endpoints. Check the actual Storage bucket's allowed file sizes/types and policies; test uploads through the admin interface (`/admin/products` -> image upload -> save product).

## Payment verification before live mode

With test keys, test a real provider checkout success, failure, dismissal and delayed capture. Check the stored order amount, stock reservation, item snapshots, capture reference and customer order history. Re-send callbacks and signed webhooks and confirm there is one captured payment and one inventory reservation.

Note that `POST /api/payments/webhook` validates the `x-razorpay-signature` header against the raw body and then fetches live/test-mode payment or refund state directly from `https://api.razorpay.com/v1/` using `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Webhook integration tests therefore require real Razorpay Test Mode payment/refund IDs from the configured merchant account.

Verify bad signatures, wrong amounts/currencies and mismatched provider orders are rejected. Test recovery of a payment-setup interruption using the admin **Verify provider payment** action (`POST /api/admin/payment-reconcile`). Automatic expiry of provider-linked unpaid orders remains deliberately disabled until an operational reconciliation procedure has been established; a late capture must not lead to oversold stock.

Test paid cancellation and an actual merchant-dashboard refund. Check partial, pending, failed and full processed refunds. The admin **Reconcile refund history** action (`POST /api/admin/refund-reconcile`) reads provider records; it does not send money. The server-private refund ledger (`public.refunds`) and signed refund webhooks must mark `refunded` only after the complete captured total has been confirmed processed.

The local PGlite fixtures validate transaction rules, cancellation guards, unstarted reservation expiry and provider-data matching. They do **not** establish that the actual merchant account, webhook delivery, Auth service, SMTP or storage project has been tested.

## Vercel deployment preparation

1. Review source and `.gitignore`, then create/connect the intended private source repository if desired. The current task has not pushed source anywhere.
2. Import the project using Vercel's Next.js preset. Use `npm ci` and `npm run build`; keep the framework's default output configuration so App Router server routes and image optimization are retained.
3. Set Preview environment variables to the isolated test services and `HERBIE_CATALOG_MODE=demo`. Create a preview only with the user's authorization, then perform the integration checks above against it.
4. Configure the production domain, its DNS and HTTPS in the user's Vercel project. Update Supabase callback allowlists, the webhook URL and `NEXT_PUBLIC_SITE_URL` to that origin. Verify canonical, sitemap, robots and Open Graph values from the built deployment.
5. Replace demo product details/prices and illustrative packaging, supply the legal business/support information, and publish final shipping, serviceability, dispatch, returns/refund and privacy terms. The current policy pages explicitly identify setup content.
6. After explicit authorization and verified integration results, configure live payment keys and set the reviewed catalogue to `live`. Run the same checkout/reconciliation checks in the approved launch process. This task has not performed that switch.

Basic response headers (`nosniff`, frame denial and referrer policy) are tested locally. An enforced Content Security Policy needs testing with the actual Razorpay-hosted checkout and merchant configuration before enabling it; no untested policy has been added that could block payment flows.

## Readiness assessment

The source, local browser journeys, embedded PostgreSQL checks and deployment instructions are available for review. Remaining launch blockers are actual service credentials/configuration and integration testing, real business/catalogue/policy content, domain/hosting configuration, and an operational process for unresolved provider payments, inventory reservations, support and fulfilment. Manual assistive-technology testing and real-user Core Web Vitals monitoring remain to be performed on the deployed service. Lighthouse is lab evidence, not field INP data.
