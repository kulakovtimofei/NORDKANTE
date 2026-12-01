# CLAUDE.md — NORDKANTE store rules

Full plan: PLAN.md. Work phase by phase; after each phase run build, lint, `tsc --noEmit`, tests, screenshots (375/768/1440 × en/de/ru), commit, summarize, stop.

## Stack
Next.js 16 (App Router) + TypeScript strict + Tailwind v4 + shadcn/ui · Supabase (Postgres, Auth, Storage, Realtime) via @supabase/ssr · next-intl (/en default, /de, /ru) · Server Actions + zod · POD / bank transfer (Stripe deferred — do not add until owner asks) · three/R3F/drei (client-only) · motion · embla · zustand (UI state only) · react-hook-form · tanstack table · recharts · Vitest + Playwright.

## Design tokens
forest-950 #0E1A14 · forest-800 #1C3328 · moss-500 #5C7A4A · bone-50 #F4F1EA · stone-400 #A8A396 · ember-500 #E2632B (CTAs/badges/sale) · lake-400 #6FA3B5 (secondary, muted water tones) · aqua-400 #6FD3C8 = Pantone 14-4812 Aqua Splash (links, focus rings, highlights; approx. sRGB).
Radius: cards 16px, pills 999px. Alternate dark/bone sections. Film grain on dark sections.
Fonts (next/font, subsets latin, latin-ext, cyrillic): Oswald 600–700 display (uppercase, tight); Inter 400/500/600 body; JetBrains Mono for specs/SKUs/prices in tables.
Admin: neutral shadcn dashboard, same fonts + ember accent.

## i18n rules
- NEVER hardcode visible strings (incl. aria-labels, alt, toasts, zod errors). Use messages/{en,de,ru}.json namespaces: common, nav, home, catalog, product, cart, checkout, account, cookies, errors, meta, admin (admin: en+ru).
- DB content via *_translations tables; fall back to EN.
- Format prices/numbers/dates only via next-intl/Intl. ICU plurals (RU one/few/many).
- DE/RU are 30–40% longer: no fixed widths on text, allow wrapping, `hyphens: auto`.
- `npm run i18n:check` must pass.

## Security rules
- NEVER trust prices, totals, discounts or stock from the client. Totals come from `lib/pricing` (server) / `place_order` (DB).
- Stock changes only through DB functions that write stock_movements.
- RLS on every table; `is_admin()` helper. Admin checked in middleware AND in every admin server action (`requireAdmin()`).
- zod-validate every server action / route input. Rate-limit auth, promo, add-to-cart.
- Service role key: only in `lib/supabase/admin.ts` (`import 'server-only'`). Never in client code.
- No secrets in git; .env.example lists names; .env*.local ignored.
- VAT: EU per-destination rates from vat_rates; display at home-country rate until shipping country known.
- Brand assets: public/brand/logo.svg, logo-mark.svg (currentColor).

## Conventions
- Server Components by default; "use client" only when needed. 3D via next/dynamic ssr:false.
- Money = integer EUR cents everywhere. USD display-only.
- Cached reads in lib/data with tags; revalidateTag after admin changes/orders.
- Admin code never imported from storefront.
- Respect prefers-reduced-motion for all animation.
- Unsplash: only curl-verified URLs, listed in IMAGES.md.
- Folders: see PLAN.md §3.

## Next.js 16 specifics (read node_modules/next/dist/docs before using unfamiliar APIs)
- `middleware.ts` is now `proxy.ts` (export `proxy`, Node runtime). Ours: next-intl → Supabase session refresh → /admin guard (404 via rewrite).
- `params`/`cookies()` are async; use generated `PageProps<"/[locale]">` / `LayoutProps` (run `next typegen`; `npm run typecheck` does it).
- `cacheComponents` is OFF (next-intl + cookie-based auth friction). Cached reads use `unstable_cache` + tags; `revalidateTag(tag, "max")`.
- Tailwind v4 runs through the `@tailwindcss/turbopack` loader in next.config.ts (no postcss config).
- shadcn registry (ui.shadcn.com) is blocked in the cloud sandbox: add components by hand into components/ui using `radix-ui`.
- i18n config lives in lib/i18n/{routing,request,navigation}.ts.

## Commands
`npm run dev | build | lint | typecheck | test | test:e2e | i18n:check | check`
