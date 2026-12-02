# NORDKANTE — Implementation Plan

Brand: **NORDKANTE — Outdoor & Fishing Supply** (replaces NORDKANTE placeholder). Tagline: "Gear for the quiet hours." Logo: minimalist line-art pike, `public/brand/logo.svg` + `logo-mark.svg` (currentColor, works on dark/bone).

Status: **awaiting approval** (Phase 0). No application code is written until this plan is approved.

---

## 1. Architecture overview

```
Browser ──► Vercel (Next.js App Router, Node runtime)
              │  middleware.ts: next-intl locale routing → Supabase session refresh → /admin guard
              │  Server Components: read via cached data layer (lib/data, unstable_cache + tags)
              │  Server Actions (actions/*): zod-validated mutations → Supabase (user client or service role)
              │  Route Handlers: /api/stripe/webhook, /api/cron/expire-orders, /api/search
              ▼
          Supabase
              ├─ Postgres: schema + RLS + SECURITY DEFINER RPCs (place_order, restock_variant, cancel_order, …)
              ├─ Auth: email/password + magic link (cookie sessions via @supabase/ssr)
              ├─ Storage: product-images (public), product-models (public), category-images (public)
              └─ Realtime: product_variants (stock), orders (admin new-order toasts)
          Stripe: deferred (not connected yet)
          Resend (optional, env-flagged) / console logger fallback
```

Key principles
- **Server is the source of truth** for prices, totals, discounts, stock. The client only renders numbers it received from the server.
- **One pricing module** (`lib/pricing`) — pure TypeScript, unit-tested; `place_order` in SQL mirrors the same rules, and a Vitest suite asserts parity against fixture carts.
- **All stock writes** go through Postgres functions that also write `stock_movements`. No direct `UPDATE product_variants SET stock_quantity` anywhere in app code.
- **Storefront vs admin bundles** are separated by route groups and dynamic imports; admin components live in `components/admin` and are only imported under `app/[locale]/admin`.
- **3D is client-only** (`next/dynamic({ ssr: false })`) and only in chunks of home + product page + admin product editor.

---

## 2. Packages

Runtime
- `next` (latest stable, App Router), `react`, `react-dom`, `typescript` (strict)
- `tailwindcss` v4 + `@tailwindcss/postcss`, `tailwind-merge`, `clsx`, `class-variance-authority`, `tw-animate-css`
- shadcn/ui (Radix primitives installed via CLI as needed), `lucide-react`, `sonner` (toasts), `cmdk` (search palette), `vaul` (mobile sheets/drawers)
- `@supabase/supabase-js`, `@supabase/ssr`
- `next-intl`
- `zod`, `react-hook-form`, `@hookform/resolvers`
- `zustand` (UI state only)
- `motion` (framer-motion)
- `embla-carousel-react`, `embla-carousel-autoplay`
- `three`, `@react-three/fiber`, `@react-three/drei`
- `@tanstack/react-table`, `recharts`
- `resend` (optional) — Stripe NOT installed for now (owner decision)
- `@dnd-kit/core`, `@dnd-kit/sortable` (image/category reorder in admin)
- `browser-image-compression` (client-side resize before upload)
- `papaparse` (CSV import/export)
- `canvas-confetti` (success page)
- `react-markdown` + `rehype-sanitize` (product description markdown; chosen over rich text — see Defaults)
- `server-only`

Dev
- `eslint`, `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss`
- `vitest`, `@vitest/coverage-v8`, `@testing-library/react`, `jsdom`
- `@playwright/test` (pinned to the pre-installed version in this environment)
- `supabase` CLI (devDependency, for migrations / `gen types` / local stack)
- `tsx` (seed + scripts)

---

## 3. Folder structure

```
app/
  [locale]/
    (store)/
      layout.tsx                 # announcement bar, header, footer, cookie banner, cart drawer
      page.tsx                   # home
      catalog/page.tsx
      catalog/[category]/page.tsx
      product/[slug]/page.tsx
      cart/page.tsx
      checkout/page.tsx
      order/[orderNumber]/success/page.tsx
      wishlist/page.tsx
      account/(…)/               # profile, addresses, orders, orders/[orderNumber], wishlist, settings
      (auth)/login, register, forgot-password, reset-password, auth/callback
      privacy, cookies, terms, shipping-returns
      not-found.tsx
    admin/
      layout.tsx                 # sidebar shell (own namespace "admin", EN/RU)
      page.tsx                   # dashboard
      products/, products/new, products/[id]
      categories/, brands/, inventory/, orders/, orders/[id], orders/[id]/packing-slip
      customers/, customers/[id], promo-codes/, reviews/, settings/
    layout.tsx                   # <html lang>, fonts, NextIntlClientProvider
  api/
    stripe/webhook/route.ts
    cron/expire-orders/route.ts  # Vercel cron, protected by CRON_SECRET
    search/route.ts              # live search (rate-limited)
  sitemap.ts, robots.ts
middleware.ts
actions/                         # server actions: cart.ts, checkout.ts, wishlist.ts, auth.ts, reviews.ts,
                                 #   newsletter.ts, notify.ts, admin/{products,inventory,orders,…}.ts
components/{layout,home,catalog,product,cart,checkout,account,cookies,three,admin,ui}
  three/models/{rod,reel,tent,lantern,backpack,lure,sleepingbag,stove,compass,pricetag}.tsx
lib/
  supabase/{server.ts,client.ts,admin.ts(service role, server-only),middleware.ts}
  data/        # cached read functions (products, categories, settings, reviews…) with tags
  catalog/     # filter parsing ↔ searchParams, query builder (tested)
  pricing/     # computeTotals(), applyPromo(), shipping, VAT (tested)
  cart/        # cookie token, merge logic (tested)
  orders/, stock/, format/, i18n/{routing.ts,request.ts,navigation.ts}
  consent/     # cookie schema, hasConsent(), ConsentGate helpers
  email/       # EmailService interface: ResendProvider | ConsoleProvider
  rate-limit/  # DB-backed limiter (rate_limits table) with in-memory fallback
  auth/        # requireUser(), requireAdmin()
store/         # zustand: ui-store (cart drawer, quick view, search, mobile nav, consent dialog)
types/database.ts               # generated by `supabase gen types`
messages/{en,de,ru}.json
supabase/
  config.toml
  migrations/0001_…sql …
  seed.sql (static reference data)  +  scripts/seed.ts (products, images, admin user)
scripts/i18n-check.ts
tests/{unit,e2e}
public/  (grain.svg, placeholders, icons)
IMAGES.md, README.md, CLAUDE.md, PLAN.md, .env.example
```

---

## 4. Database schema

All money: `integer` cents EUR. All tables: `created_at timestamptz default now()`; mutable tables also `updated_at` via trigger. Locales enum: `create type locale as enum ('en','de','ru')`.

### Enums
- `user_role`: customer, admin
- `order_status`: pending_payment, paid, processing, shipped, delivered, cancelled, refunded
- `payment_status`: unpaid, pending, paid, failed, refunded
- `payment_method`: stripe, pay_on_delivery (pay on delivery / bank transfer)
- `stock_reason`: restock, order, order_cancelled, manual_adjustment, return
- `promo_type`: percent, fixed, free_shipping
- `model_3d_type`: rod, reel, tent, lantern, backpack, lure, sleepingbag, stove, none

### Tables
| Table | Columns (beyond brief) / notes |
|---|---|
| profiles | id PK→auth.users ON DELETE CASCADE, full_name, phone, role user_role default 'customer', preferred_locale, deletion_requested_at. Auto-created by trigger on auth.users insert. |
| addresses | id, user_id→profiles, name, street, city, postal_code, country (ISO-2), phone, is_default; partial unique index on (user_id) where is_default. |
| categories | id, slug unique, parent_id→categories, sort_order, image_url, is_active, spec_schema jsonb (defines contextual spec fields + filter facets for the category, e.g. rods). |
| category_translations | PK (category_id, locale), name, description. |
| brands | id, slug unique, name, logo_url, is_active. |
| products | per brief + `search_vector tsvector` (generated from EN/DE/RU names via trigger, `simple` config), `rating_avg numeric`, `rating_count int`, `sold_count int` (denormalized, maintained by triggers for sorting/bestsellers), `weight_g int` (for "Lightest" sort). |
| product_translations | PK (product_id, locale), per brief. |
| product_images | id, product_id, url, storage_path, alt jsonb {en,de,ru}, sort_order. |
| product_variants | per brief; `stock_quantity int check (>=0)`, `low_stock_threshold int default 3`; `color_key` is a key into translated color names in messages. |
| stock_movements | per brief, `id bigint identity`. |
| carts | per brief; `session_token text unique` (random 32 bytes, base64url), check (user_id is not null or session_token is not null); unique partial index on user_id. |
| cart_items | per brief + `unit_price_seen int` (price at add time → enables "price changed" warnings). |
| wishlists | id, user_id nullable, session_token nullable, product_id, unique(user_id,product_id), unique(session_token,product_id). |
| promo_codes | per brief; unique index on `lower(code)`. |
| orders | per brief + `shipping_method` (standard/express), `access_token` (random, used for guest success/track link, compared in constant time), `stripe_payment_intent`, `expires_at` (for pending_payment). `order_number` from sequence: `TL-YYYY-000123`. |
| order_items | per brief + `product_id` (nullable, for review eligibility/links). |
| order_status_history | per brief. |
| reviews | per brief; unique(product_id, user_id). |
| store_settings | single row enforced by `id boolean primary key default true check (id)`; plus `express_shipping_rate`, `shipping_rates` simplified to flat + express. |
| newsletter_subscribers | email unique (lower), locale, consent_at, source. |
| stock_notifications | variant_id, email, locale, notified_at; unique(variant_id, lower(email)). |
| questions | product_id, user_id, body, answer, is_published (Q&A). |
| bundles / bundle_items | slug, translations jsonb (name/desc per locale), bundle_price, is_active; items: bundle_id, product_id, default variant_id, quantity. |
| stripe_events | id text PK (Stripe event id) — webhook idempotency. |
| rate_limits | key text, window_start timestamptz, count int; PK(key, window_start). |
| deletion_requests | user_id, requested_at, processed_at (GDPR). |

### RLS policies (enabled on every table; default deny)
Helper: `is_admin()` — `SECURITY DEFINER`, `stable`, `set search_path = ''`, checks `profiles.role = 'admin'` for `auth.uid()`.

- **Catalog (categories, category_translations, brands, products, product_translations, product_images, product_variants, bundles, bundle_items)**: `select` to anon/authenticated where the row (or its parent product/category) `is_active`; admins: all operations via `is_admin()`.
- **reviews**: select where `is_approved`; authenticated insert of own row only if `has_purchased(product_id)` (forced `is_approved=false`); own rows readable; admin all.
- **questions**: select published; authenticated insert own; admin all.
- **profiles**: select/update own (update cannot change `role` — enforced by trigger that rejects role change unless `is_admin()` and not self-demotion); admin all.
- **addresses, orders, order_items, order_status_history**: select own (`user_id = auth.uid()`, items via parent order); addresses insert/update/delete own; orders never written by clients; admin all.
- **carts, cart_items, wishlists**: authenticated users may select own rows (for Realtime/reading). Guest rows (session_token) are **only** accessed by the server via service role after reading the httpOnly cookie — no anon policies. All writes via server actions.
- **promo_codes**: no anon/authenticated select. Validation via `validate_promo(code, subtotal)` RPC (SECURITY DEFINER, returns only type/value/validity error code). Admin all.
- **store_settings**: public select of non-sensitive columns through a view `public_store_settings`; admin update.
- **stock_movements, stripe_events, rate_limits, newsletter_subscribers, stock_notifications, deletion_requests**: no public access (service role / admin only; inserts through server actions using service role).
- **Storage**: buckets public-read; insert/update/delete only `is_admin()`; MIME/size limits set on bucket (images ≤ 5 MB jpeg/png/webp/avif; models ≤ 20 MB `model/gltf-binary`).

### RPC functions (all `SECURITY DEFINER`, `set search_path = ''`, transactional)
- `place_order(p_cart_id uuid, p_checkout jsonb) returns jsonb` — locks variants `FOR UPDATE` in id order (deadlock-safe), validates active + stock per item, collects per-item errors and raises `insufficient_stock` with JSON detail if any; recomputes subtotal from DB prices (price_override ?? base_price); validates/applies promo (locks promo row, checks dates/limit/min, increments `used_count`); shipping (free threshold / free_shipping promo / flat / express); VAT included = `round(total * rate / (100 + rate))`; inserts order + items snapshots + status history; decrements stock + stock_movements('order'); for stripe sets `pending_payment` + `expires_at = now()+30min`, for POD sets `processing`/`payment_status=pending`; deletes cart items. Callable only by service role (revoked from anon/authenticated).
- `restock_variant(p_variant_id, p_delta, p_reason, p_note)` — requires `is_admin()` (or service role with explicit admin_id param); rejects resulting negative stock.
- `cancel_order(p_order_id, p_reason)` — idempotent; returns stock for non-cancelled orders, `order_cancelled` movements, status history; decrements promo `used_count`.
- `mark_order_paid(p_stripe_session_id, p_payment_intent)` — idempotent.
- `expire_pending_orders()` — cancels `pending_payment` older than 30 min; scheduled via **pg_cron** every 5 min *and* exposed through `/api/cron/expire-orders` (Vercel cron) as belt-and-braces.
- `validate_promo(p_code, p_subtotal)` — read-only result for UI.
- `admin_set_stock(variant_id, new_qty, reason, note)` — "Set to" wrapper computing delta.
- `merge_carts(guest_token, user_id)` — sums quantities capped by stock, deletes guest cart.
- `catalog_facets(filters jsonb)` — returns option counts for filters (one round trip).
- `has_purchased(product_id)`, `is_admin()`.
- `check_rate_limit(key, max, window_seconds) returns boolean`.

Realtime publication: `product_variants` (columns id, product_id, stock_quantity, is_active) and `orders` (admin only via RLS).

---

## 5. Phase breakdown (from brief §17)

| # | Phase | Deliverables / exit criteria |
|---|---|---|
| 1 | Scaffold | Next.js + TS strict + Tailwind v4 + shadcn/ui, ESLint/Prettier, next-intl routing (en/de/ru), Supabase clients, middleware (intl + session + admin guard stub), tokens, fonts, grain overlay, .env.example, CLAUDE.md, Vitest + Playwright config, CI scripts. |
| 2 | Database | Migrations (schema, RLS, RPCs, storage buckets, pg_cron), seed (36+ products, 5 brands, categories, translations, variants incl. low/zero stock, 3 promo codes, reviews, bundles), admin user script, `gen types`, SQL tests (pgTAP via `supabase test db` where practical + Vitest integration tests against local Supabase). |
| 3 | Storefront layout | Announcement bar, sticky header + DB mega menu, search palette, language/currency switchers, mobile drawer, footer, cookie banner/dialog/ConsentGate, privacy/cookies/terms/shipping pages, 404. |
| 4 | Catalog | Product card, filters (all incl. contextual), sorting, URL sync, mobile sheet, quick view, live stock badges, load more. |
| 5 | Hero & 3D | Hero slider with animations, procedural hero scene, procedural product models library. |
| 6 | Product page | Gallery + lightbox, 3D viewer + hotspots, buy box, Realtime stock, reviews, Q&A, related, recently viewed, metadata, JSON-LD. |
| 7 | Cart | Guest/user DB cart, merge, drawer, cart page, server totals, promo, change warnings, unit tests. |
| 8 | Accounts & checkout | Auth pages, account area, multi-step checkout, place_order, POD / bank transfer (Stripe deferred), success page, expiry cleanup, email service. |
| 9 | Admin I | Layout, guard, dashboard, products list, full product editor. |
| 10 | Admin II | Inventory + CSV, orders, categories, brands, customers, promo codes, reviews, settings, Realtime toasts. |
| 11 | Home sections | Bento, 3D featured product, bundles, tabs, story, journal, reviews, newsletter. |
| 12 | Polish & QA | i18n:check, visual review 3 locales × breakpoints, a11y, Lighthouse, e2e green, sitemap/robots, README, deployment checklist. |

After each phase: `npm run build`, `npm run lint`, `npx tsc --noEmit`, tests; Playwright screenshots at 375/768/1440 in EN/DE/RU; commit; summary; stop.

---

## 5b. Visual direction update (owner, 2026-12-01)
Palette rebuilt around Pantone 14-4812 Aqua Splash to stand out from typical camo-green fishing stores: deep-water abyss/teal darks, aqua primary, cool foam lights, buoy orange only for sale/alerts. Mood shifts from "pine forest" to "clear cold water at dawn". Tokens in CLAUDE.md.

## 6. Defaults I chose (please review)

1. **Tailwind v4** (CSS-first `@theme` tokens) — current shadcn default. Tokens defined once in `app/globals.css`.
2. **Supabase local dev** via Supabase CLI + Docker for migrations/tests. ⚠️ This cloud container may not have Docker; if not, I will write and lint migrations here and validate them against your hosted project once `.env.local` is filled (or you run `supabase db reset` locally). Phase 2 summary will say exactly what was verified.
3. **Description format: Markdown** with live preview (sanitized), not a WYSIWYG editor — smaller bundle, safe rendering, translatable.
4. **Shipping:** standard flat (€5.90) + express (€12.90), free standard over €100. Shipping countries: EU-27 (config list).
   **VAT (EU, per destination country, OSS model):** table `vat_rates(country, rate)` seeded with standard rates of all 27 EU countries. Catalog prices are shown incl. VAT at the store's home-country rate (`store_settings.home_country`, default DE 19%); at checkout, once the shipping country is known, the net price is recomputed with the destination country's rate ("incl. 21% VAT" etc.). Same logic in `lib/pricing` and `place_order`, unit-tested. Admin can edit rates in Settings.
5. **Stripe — deferred by owner.** Only Pay on delivery / bank transfer for now. Schema keeps `payment_method` enum, `stripe_session_id`, `stripe_events`, pending_payment expiry so Stripe can be added later without migrations; webhook/Checkout code is NOT written. Original note: reserved at order creation; 30-min expiry, Stripe Session `expires_at` set to 30 min to match.
6. **Pay on delivery / bank transfer:** order goes to `processing` with `payment_status=pending`; admin marks paid manually.
7. **"Or 4 payments of €X"** is display-only text (no BNPL integration).
8. **Rate limiting:** Postgres table `rate_limits` via RPC (works across Vercel instances); in-memory fallback in dev.
9. **Guest order access:** success/track pages use `?t=<access_token>` (random 32-byte token stored on the order, constant-time compare) rather than HMAC-signed URLs — simpler and revocable.
10. **Search:** Postgres full-text (`simple` config, multilingual) + `ILIKE` on SKU; no external search service.
11. **Video tab:** placeholder poster with a play button (no real video files).
12. **Q&A:** simple table; logged-in users ask, admin answers in Reviews section (tab "Questions").
13. **Bundles:** stored in DB (`bundles` tables), seeded with 3 kits; admin CRUD for bundles is **not** in the brief's admin list — I'll seed them and offer a minimal admin page in Phase 10 only if time permits (flagged).
14. **Analytics/marketing placeholders:** Plausible script and a dummy pixel URL from env (`NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, `NEXT_PUBLIC_MARKETING_PIXEL_URL`), only injected inside `ConsentGate`.
15. **Admin locales:** admin lives under `/[locale]/admin`; if the locale is `de`, admin UI falls back to EN (admin namespace exists only in en/ru; i18n:check treats `admin` as en+ru only).
16. **Non-admin access to /admin** → `notFound()` (404) in middleware and layout.
17. **Images:** Unsplash URLs only after curl verification (listed in IMAGES.md); otherwise gradient placeholders. Seed product images uploaded to Supabase Storage by the seed script (or generated SVG placeholders if no verified image).
18. **Currency cookie `tl_currency`** treated as necessary (display preference that affects prices), per brief.
19. **Emails:** `EMAIL_PROVIDER=resend|console` (default console).
20. **Package manager:** npm.

## 7. Risks / things I'll flag rather than skip
- Screenshots and e2e flows need a running Supabase with seed data; without credentials/Docker here, e2e runs will be limited to what can run against mocks, and I'll report it.
- Lighthouse ≥ 90 mobile on a page with a hero 3D canvas is tight; mitigated by no 3D on mobile, priority hero image, deferred canvas mount after idle.
- Scope is very large (12 phases); each phase ends with a stop for your review as requested.

## 8. Owner decisions (2026-12-01)
- Stripe: not connected for now; POD/bank transfer only.
- VAT: European rates per destination country (see Defaults §4).
- Brand: NORDKANTE with minimalist pike logo.

## 9. Implementation notes / deviations (Phase 2)
- `payment_method` enum: `stripe | cash_on_delivery | bank_transfer` (POD and bank transfer split so the admin can enable them separately). Default enabled: COD + bank transfer.
- Order numbers: `NK-YYYY-000123` (brand NORDKANTE).
- VAT: `vat_rates` (EU-27) + `store_settings.home_country` (DE). `place_order` re-grosses unit prices for the destination: `round(base * (100+dest)/(100+home))`, VAT included = `grand - round(grand*100/(100+dest))`. Shipping amounts are fixed gross.
- `catalog_facets()` (filter option counts) moved to Phase 4 together with the catalog query builder.
- Seed is generated from TypeScript data (`supabase/seed-data`) for maintainability; product images are SVG placeholders until real photos are uploaded.
- SQL tested against plain Postgres 16 with `supabase/tests/supabase-shim.sql` (auth.uid(), roles). Storage buckets, Realtime publication and pg_cron are created only when present (i.e. on real Supabase) — verify these on the hosted project.

## 10. Implementation notes (Phases 3–4)
- **Data source fallback:** `lib/data/catalog.ts` reads Supabase when `NEXT_PUBLIC_SUPABASE_*` are set; otherwise (or while the schema isn't applied, PostgREST `PGRST205`) it serves the same seed data read-only from `supabase/seed-data`. Lets the storefront run before Supabase is set up.
- **Catalog engine** (`lib/catalog/query.ts`): filters/sort/facets run in TypeScript over the cached catalog snapshot (tag `catalog`, 5 min revalidate). Fine up to a few thousand products; beyond that, move to a SQL `catalog_facets()` RPC with the same interface.
- Filter state lives in the URL (`brand`, `color`, `min`/`max` in display currency, `stock`, `sale`, `rating`, `s.<spec>` options, `r.<spec>` ranges, `sort`, `page`, `q`).
- Interim pages until their phases: product page (simple buy box), cart/wishlist/login placeholders; add-to-cart buttons disabled with a note.
- Store pages are dynamic because the currency cookie is read on the server; revisit in Phase 12 for performance (e.g. client-side currency or PPR).
- Admin guard rewrites to `/<locale>/__404` (localized not-found); a `[...rest]` catch-all renders 404 for unknown paths.
- SQL setup in one paste: `npm run db:bundle` → `supabase/setup-all.sql`.

## 11. Hero 3D diorama (owner request, part of Phase 5)
- `components/three/pond-scene.tsx`: procedural low-poly floating island — Aqua Splash pond with ripple rings around a bobbing float, jetty with flickering lantern light, angler in modern gear (orange puffer, aqua beanie, teal pack, aqua-soled boots) holding a rod with a live sagging line, pines, rocks, reeds, fireflies, stars, fog; dawn key light + cool rim light, ACES tone mapping, shadows.
- `components/three/hero-scene.tsx`: loaded via `next/dynamic` (ssr:false) only at ≥768px after idle; rendering paused off-screen (IntersectionObserver → frameloop "never"); `prefers-reduced-motion` freezes all motion; canvas is decorative (aria-hidden). dpr [1, 1.5]. No external assets/HDRs.
- Header: full desktop nav from 1280px (DE/RU fit), language switcher in the header from 1400px; below that both live in the drawer.
- Remaining for Phase 5: 4-slide hero slider (Ken Burns, word-by-word headlines, glass product card) with per-slide 3D objects; procedural product models for the product page.

## 12. Home structure (owner, inspired by hechtundbarsch.de) + German cookie compliance
Order: hero (3D) → compact trust strip (moved up from the reference's bottom position: trust signals belong above the fold) → category cards with illustrations → top sellers → "Top brands in our shop / Proud to present" → new arrivals → reviews → FAQ (FAQPage JSON-LD) → newsletter CTA (explicit unticked consent + double opt-in notice) → detailed footer (contact & hours instead of a duplicate newsletter form; legal column).
Cookie consent (§ 25 TDDDG, GDPR, DSK guidance): "Alle ablehnen" on the first layer with the same weight as "Alle akzeptieren"; nothing pre-ticked; no cookie wall; imprint/privacy links in the banner; per-service disclosure (provider, cookies, storage period, third-country transfer, legal basis); "withdraw all" in settings; footer link reopens settings. New pages: /imprint (§ 5 DDG), /withdrawal (Widerrufsbelehrung + model form) — placeholders to be reviewed by a lawyer.

## 13. Phase 5 — done
- Hero slider (`components/home/hero-slider.tsx`): 4 slides (fishing dawn / camping night / hiking ridge / winter sale) with brief headlines in EN/DE/RU, word-by-word clip-mask reveal, Ken Burns gradient backgrounds (no photos: Unsplash is not reachable from the build sandbox; swap in photos later via IMAGES.md), 7 s autoplay with progress bars, pause on hover over content/controls (not the whole full-screen hero, which would block autoplay), pause on focus, user pause/play button, prev/next, clickable progress bars, swipe, arrow keys, scroll-down cue, glass featured-product card with live price (on mobile it replaces the 3D canvas). prefers-reduced-motion disables Ken Burns, word animation and 3D motion.
- One shared R3F canvas (`components/three/hero-canvas.tsx`) crossfades the slide scenes: pond diorama with angler, tent at night with campfire light, snowy ridge with floating backpack, sale price tag ("%" built from primitives — no font download) with a spinner lure.
- Procedural product models (`components/three/models`): rod, reel, tent, lantern, backpack, lure, sleeping bag, stove (+ price tag) with a `color` prop for live variant recolouring — reused by the Phase 6 product viewer.
- three.js ships only in the lazily loaded hero chunk (~950 kB, ≥768px, after idle).

## 14. Phase 6 — done
- Product page (`app/[locale]/(store)/product/[slug]`): server-rendered from the cached catalog; metadata with OG + hreflang; Product JSON-LD (AggregateOffer with real price range & availability, AggregateRating, up to 5 reviews).
- Media tabs Photos | 3D view | Video. Photos: hover zoom (transform-origin follows cursor), thumbnail rail, fullscreen lightbox with arrows/keys/swipe. 3D (`components/product/viewer-3d.tsx`, loaded on tab open): OrbitControls (no pan, limited zoom/polar), idle auto-rotate (resumes 4 s after interaction), ContactShadows, local Lightformer environment (no HDR download), translated hotspots, fading drag hint, smooth reset, fullscreen, useProgress loading ring; `.glb` via useGLTF when a model URL exists, else the procedural model; variant colour recolours the model live. Video: placeholder.
- Buy box: brand, name, rating → #reviews, SKU of selected variant, price/sale, "or 4 payments of", swatches + size pills (out-of-stock crossed), quantity stepper capped by live stock, add-to-cart (disabled until Phase 7) + wishlist, live stock indicator via Supabase Realtime (`lib/data/use-live-stock.ts`), "Notify me" (server action, zod, rate-limited, service role → stock_notifications), delivery estimate with localized weekdays (Mon–Fri working days), accordion (description, specs in mono, what's in the box, shipping & returns, warranty), sticky mini add-to-cart bar.
- Below: key features grid, "Complete the setup" (2 bestsellers from sibling sub-categories, checkboxes, combined price), reviews with breakdown + star filters (write-a-review needs auth → Phase 8), Q&A (published questions; asking needs auth), related products carousel, recently viewed (only with preferences consent, `tl_recent` cookie, `/api/products?slugs=`).
- Known: the "Live stock" badge shows whenever the Realtime channel connects, even before the schema is applied.

## 15. Phase 7 — done
- `lib/pricing`: single pure pricing module (re-grossing for destination VAT, promo validation/discount, free/flat/express shipping, VAT included) mirroring `place_order()`; unit tests use the same expected values as the SQL integration tests (parity).
- Cart storage (`lib/cart/store.ts`): Supabase backend via service role (guest cart = httpOnly `tl_cart` cookie, sameSite=lax, 30 days; fresh variant price/stock reads, not the cached catalog); in-memory backend only when Supabase isn't configured at all (local preview) or `CART_DEV_MEMORY=1` (e2e). If Supabase URL is set without a service key, the cart reports "unavailable" instead of silently using memory.
- `lib/cart/service.ts`: every cart read re-validates lines against current stock/price, auto-reduces quantities, removes unavailable items, records price changes (warnings shown once), computes totals; upsells.
- Server actions (`actions/cart.ts`): add / add many (bundles) / set quantity / remove / apply & remove promo — zod-validated, rate-limited (cart 60/min, promo 10/5 min per IP), translated error codes (OUT_OF_STOCK with count, UNAVAILABLE, PROMO_*…).
- UI: CartProvider (single source for badge, drawer, pages), slide-in drawer (lines with steppers capped by stock, free-shipping progress, upsells, summary, View cart / Checkout), /cart page (warnings, lines, promo field, order summary with VAT-included line), header badge with bump animation, sonner toasts, add-to-cart wired on product page, sticky bar, quick view and "complete the setup". Drawer closes on navigation.
- Not yet: merge guest cart into user cart on login (RPC `merge_carts` exists → Phase 8 with auth); "move to wishlist" (wishlist arrives with accounts); /checkout is a placeholder until Phase 8; fly-to-cart animation deferred to Phase 12 polish.

## 16. Phase 8 — done
- Auth (Supabase Auth via @supabase/ssr): password login, magic link (no account enumeration), sign-up with terms consent + email confirmation, forgot/reset password, logout; `/[locale]/auth/callback` exchanges the code, then merges the guest cart & wishlist into the user's (`merge_carts`) and repoints `tl_cart`. Safe `next` redirects (same-site paths only). Rate-limited (login 10/10 min, signup/magic/reset 5/10 min per IP). Without Supabase the auth pages say accounts are unavailable (no fake login).
- Account (`/account`, every page calls `requireUser()` — layouts and pages render in parallel): overview, orders list + detail (owner check), addresses (RLS; saved automatically from checkout, first becomes default), profile (name/phone/language; role not updatable), GDPR deletion request (`deletion_requests`), admin link for admins. Header shows account state + wishlist count.
- Wishlist for guests (session cookie, merged on login) and users; hearts on cards and product page; `/wishlist` page.
- Checkout (`/checkout`): 4 steps (contact → shipping address + method → payment → review), zod per step (shared client/server schema, per-country postal formats), saved addresses, server-computed summary with destination-country VAT, collapsible summary on mobile, German "Zahlungspflichtig bestellen" button + terms/withdrawal confirmation. Server action → `place_order` RPC (Supabase) or in-memory mirror (preview/e2e, stock really decreases); per-item stock errors, nothing charged/created on failure; revalidates the catalog tag.
- Success page `/order/[number]/success?t=<access token>` (constant-time compare; owner may view without token): confetti (reduced-motion aware), bank details for prepayment / COD note, items, totals, address.
- Email: pluggable (`EMAIL_PROVIDER=resend` + `RESEND_API_KEY`, else console log with masked address), order confirmation in the order's locale.
- Expired pending orders: `/api/cron/expire-orders` (Bearer `CRON_SECRET`) + `vercel.json` cron every 15 min (Vercel Hobby only allows daily — pg_cron in the DB covers the rest).
- Supabase dashboard setup needed: Auth → URL configuration → Site URL + redirect URL `https://<domain>/*/auth/callback`.

## 17. Phase 9 — done
- Access: `requireAdmin()` in the admin layout, every admin page and every admin server action (notFound for non-admins) + optimistic check in proxy.ts. Admin writes use the admin's own session (RLS "admin all", `is_admin()` inside RPCs) — no service key needed; stock changes go through `admin_set_stock` / `restock_variant` (logged in stock_movements with admin_id).
- Admin preview (local/e2e only): `ADMIN_PREVIEW=1` + in-memory store (no Supabase or `CART_DEV_MEMORY=1`). Products live in mutable in-memory records (`lib/admin/memory-db.ts`) that the storefront seed source reads — edits show up on the store immediately. Never active against Supabase.
- Admin UI (EN/RU; DE admins get EN via request config): collapsible sidebar, tablet drawer, top bar (product search, EN/RU, light/dark, view store, user, logout).
- Dashboard: revenue today/7d/30d, orders 30d, AOV, new customers, 30-day revenue chart (recharts), orders by status, top 5 products, low-stock list with +5/+10 quick restock, latest 10 orders, missing-translation warning.
- Products: TanStack Table v8 (pinned — v9 changed the API): image, name (+missing-translation badge), SKUs, category, brand, price, stock (low/out colouring), status, updated; search (name/slug/SKU), filters (category, brand, status, stock in/low/out), sorting, pagination, bulk activate / draft / move category / delete (confirm).
- Editor (tabs, error dots per tab, jump to first error, unsaved-changes guard): slug auto-generated from the EN name (umlauts transliterated) + live uniqueness check; brand/category (grouped)/status/featured/badges/weight; EN/DE/RU translations with missing badges, Markdown description + preview, highlights, SEO fields with counters; EN name required to publish; pricing with discount %; media drag & drop upload (client-side compression, type/size validated on the server, Supabase Storage `product-images`), URL add, reorder (drag or buttons), alt per locale; 3D: procedural type or .glb upload (≤20 MB, magic-byte check, `product-models`) with live preview in the storefront viewer; specs with category-suggested fields (enum selects, numeric parsing); variants table (color picker + key, size, SKU, price override, stock, threshold, active) + colours × sizes generator; duplicate (as draft, new SKUs, stock 0); preview on store.
- Cache: admin actions and checkout use `updateTag` (read-your-writes) instead of stale-while-revalidate. In-memory mode bypasses the on-disk data cache (it is shared between server processes and would leak one process's in-memory state into another).
- Remaining sections (inventory, orders, categories, brands, customers, promo codes, reviews, settings) → Phase 10; the sidebar links show a "next update" note.

## 18. Phase 10 — done
- Inventory: all variants with stock/threshold/status (ok/low/out), filters, quick ±1, adjust dialog (add/remove or set-to, required reason + note) via `restock_variant` (logged), per-variant movement history (date, delta, reason, order, admin, note), CSV export (UTF-8 BOM for Excel) and CSV import (`sku,delta`, validation preview → apply; unknown SKUs / negative results block the import).
- Orders: table with search (number/email) and filters (status, payment method, date range); detail with snapshot items, totals, customer/address, payment info + Stripe link (when a session exists), status timeline, status change limited to allowed transitions (`set_order_status`), cancel (`cancel_order` → stock returned), mark bank-transfer/COD payment received, internal note, customer note, printable packing slip (no prices; admin chrome hidden when printing). New orders arrive via Supabase Realtime with a toast + refresh (not in preview).
- Categories: tree list, create/edit (slug, parent, EN/DE/RU name + description, image URL, active), drag-to-reorder (+ arrow buttons), delete blocked while sub-categories exist. Brands: CRUD.
- Customers: list with orders count / total spent / role; promote/demote with confirmation (self-demotion blocked in the action and by the DB trigger). Emails come from auth.users → needs the service-role key. Customer detail page not built yet (orders are reachable via the orders search by email).
- Promo codes: CRUD (code uppercase/unique, percent 1–100 / fixed € / free shipping, min order, start/end, usage limit, active) with usage stats.
- Reviews: moderation queue (pending / approved / all) — approve, reject, delete; updates product ratings.
- Settings: shipping rates, payment methods, home country, USD rate, EU VAT table, store email, low-stock alerts, bank details.
- In-memory preview now holds categories, brands, promo codes, reviews and settings in mutable stores (`lib/admin/memory-store.ts`) that the storefront reads; memory orders keep a status history and mirror the SQL transition table.
- Bugs caught by e2e: admin lists kept a stale copy of server data in local state (new category / CSV import not shown until reload) — lists now render server data with optimistic overrides only.

### Phase 11 — done (2026-12-02)
- Home order: … top sellers → **Gear in focus** (3D viewer, count-up specs, live price/stock, add to cart) → brands → new arrivals → **Bundles** (sum of current item prices, no bundle discount; sold-out items flagged, "add N available") → reviews → **Brand story** (parallax, reduced-motion aware) → **Field journal** (3 static teasers) → FAQ → newsletter.
- Newsletter: `actions/newsletter.ts` double opt-in (zod, mandatory consent, rate limit, no enumeration), migration `20261201000005`, confirm page `/[locale]/newsletter/confirm?token=…`. Memory mode uses an in-process store.
- "Catalog on home" intentionally skipped (duplicates category cards).

### Phase 12 — done (2026-12-02)
- SEO: `app/sitemap.ts` (all public pages × en/de/ru with hreflang alternates, rendered on request) and `app/robots.ts` (admin/account/checkout/cart/auth/order/api disallowed).
- Accessibility: axe-core e2e (`tests/e2e/a11y.spec.ts`, WCAG 2.1 AA, 8 key pages × desktop/mobile, serious+critical must be zero). Fixed: label/visible-text mismatches (logo, language switcher, review filters), sale red contrast on light sections (#b3361f), empty facet contrast, nested interactive in the 3D viewer (role group).
- Fly-to-cart: dot arcs from the clicked button to the header cart (`lib/cart/fly.ts`), skipped with reduced motion.
- Admin: customer detail page `/admin/customers/[id]` (KPIs + orders), linked from the list.
- README: deploy guide (Vercel + Supabase, env vars, first admin, go-live checklist).
- Not done: Lighthouse score run (no Lighthouse in the sandbox); store pages stay dynamic because of the currency cookie.

### Performance — static store pages (2026-12-02)
- Store layout reads no cookies: cart / wishlist / session load on the client via `getViewerState` (server action) after hydration and on each navigation (`components/providers/viewer-providers.tsx`).
- Display currency is read from the `tl_currency` cookie on the client (`useSyncExternalStore`, server HTML = EUR); switching no longer needs a server round-trip (catalog pages still refresh because price filters run on the server).
- Home, product pages (`generateStaticParams`), legal/info pages are prerendered (SSG) and revalidated via the `catalog`/`reviews` tags (`updateTag` in admin actions/checkout) or every 5 min. Catalog listings stay dynamic (search params).
- In-memory mode calls `connection()` so pages stay dynamic there; `npm run test:e2e` builds with `CART_DEV_MEMORY=1` first.
- 3D viewer hotspots + loader are DOM overlays projected in `useFrame` (drei `<Html>` created extra React roots → "synchronously unmount a root" warning).
