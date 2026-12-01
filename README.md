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

Full setup docs (Supabase, seed, admin user, deploy) are added in later phases.
