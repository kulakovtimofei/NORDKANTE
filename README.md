# NORDKANTE — Outdoor & Fishing Supply

Trilingual (EN/DE/RU) outdoor & fishing store on Next.js 16 + Supabase. See `PLAN.md` for architecture and phases, `CLAUDE.md` for project rules.

## Quick start
```bash
npm install
cp .env.example .env.local   # fill in Supabase keys (from Phase 2 on)
npm run dev
```

## Scripts
| Script | What it does |
|---|---|
| `npm run build` | production build |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright e2e (builds must exist: `npm run build` first) |
| `npm run i18n:check` | fails if any message key is missing in a locale |

## Running without Supabase

If `.env.local` has no Supabase keys (or the schema isn't applied yet), the store runs on built-in seed data (read-only). Everything browsable works; cart/checkout need the database.

## Database (Supabase)

1. Create a project at supabase.com (free tier is fine). In **Project Settings → API** copy the URL, `anon` key and `service_role` key into `.env.local` (see `.env.example`). Also set `SUPABASE_PROJECT_ID`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
2. Apply migrations and seed — easiest: open **SQL Editor** in Supabase, paste the whole `supabase/setup-all.sql` and click **Run** (fresh project only). Alternatives:
   - **CLI:** `npx supabase login`, `npx supabase link --project-ref <id>`, `npx supabase db push`, then run `supabase/seed.sql` in the SQL editor (or `npx supabase db reset --linked` on a fresh project — this wipes data);
   - **Dashboard:** paste each file from `supabase/migrations/` in order into **SQL Editor**, then `supabase/seed.sql`.
3. Create the admin: `npm run db:admin`.
4. Optional: regenerate types with `npm run db:types`.

What the schema contains: catalog with translations, variants with stock, carts, orders with snapshots, stock movement audit log, promo codes, reviews, bundles, EU VAT rates per country, RLS on every table, and transactional functions (`place_order`, `cancel_order`, `restock_variant`, `set_order_status`, `merge_carts`, `expire_pending_orders`, `validate_promo`, `check_rate_limit`). Expired pending orders are cancelled every 5 min by `pg_cron` (if enabled) and by the Vercel cron route.

### Seed data
Edit `supabase/seed-data/*.ts`, then `npm run db:seed:generate` → `supabase/seed.sql`. Includes 40 products (EN/DE/RU), 5 brands, 16 categories, promo codes `TRAIL10` (−10 %), `CAMP20` (−€20 over €150), `SHIPFREE`, reviews and 3 bundles.

### Database tests (no Docker needed)
```bash
TEST_DATABASE_URL=postgres://postgres@localhost:5432/postgres npm run test:db
```
Builds a throwaway database from a Supabase shim + migrations + seed and tests orders, stock races, VAT, promos, cancellation and RLS.

### Auth & checkout setup
- Supabase → **Authentication → URL Configuration**: set *Site URL* to your domain and add `http://localhost:3000/*/auth/callback` and `https://<your-domain>/*/auth/callback` as redirect URLs.
- `.env.local`: `SUPABASE_SERVICE_ROLE_KEY` (cart, orders, wishlist writes), `CRON_SECRET` (expired-order cleanup), optional `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `EMAIL_FROM`.
- Payment methods enabled by default: bank transfer (prepayment) and cash on delivery. Bank details come from `store_settings.bank_details` (seeded placeholder — replace before launch).

Further docs (deploy, Stripe later, adding products/3D models) follow in later phases.

## Deploy (Vercel + Supabase)

1. **Supabase**: SQL editor → paste and run `supabase/setup-all.sql` (all migrations + seed). Auth → URL configuration: Site URL `https://<domain>`, redirect URL `https://<domain>/*/auth/callback`.
2. **Vercel**: import the repo (framework: Next.js). Environment variables (Production + Preview):
   | Name | Notes |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public |
   | `SUPABASE_SERVICE_ROLE_KEY` | **secret**, server only (newsletter, notify-me, customer emails) |
   | `NEXT_PUBLIC_SITE_URL` | `https://<domain>` — used for sitemap, emails, OG |
   | `CRON_SECRET` | protects `/api/cron/expire-orders` |
   | `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` | otherwise emails are only logged |
   Never set `CART_DEV_MEMORY` or `ADMIN_PREVIEW` in production.
3. First admin: locally with the production env in `.env.local` run `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run db:admin`.
4. After deploy: check `/sitemap.xml`, `/robots.txt`, place a test order (bank transfer), mark it paid in `/en/admin/orders`.
5. Before going live: have imprint / privacy / terms / withdrawal texts reviewed by a lawyer; enter real bank details in `/en/admin/settings`.
