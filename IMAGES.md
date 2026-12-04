# Image slots

| Slot | Current source | Notes |
|---|---|---|
| Product images (all 40 seed products) | `/public/images/placeholders/{fishing,camping,hiking,clothing}.svg` | Gradient + line-art placeholders. Replace via admin upload (Supabase Storage `product-images`). |
| Hero slides, editorial sections | — | Added in Phases 5 / 11; only curl-verified Unsplash URLs will be listed here. |
| Product photos (29 products with a 3D model type) | `/public/images/products/<model>.webp` | Cropped from the AI-generated gear sheet in `kulakovtimofei/screenshot-to-soul-2515` (`src/assets/gear-sheet.jpg`). |
| Per-product photos (28 products) | `/public/images/products/<slug>.webp` | Generated with Google Gemini (owner account, 2026-12-03) as 2×2 studio grids, cropped to 800×1000 by extending the background. Rucksacks (daypack, expedition, hydro) and candle lantern still use the shared model photo. |
| Home hero (all 4 slides) | `/public/images/hero/fjord.webp` | AI-generated (Google Gemini, Dec 2026, prompt: Nordic fjord at blue hour); per-slide crop + colour grade in `app/[locale]/(store)/page.tsx`. Old `misty-lake.webp` kept for reference. |
| Home top sellers background | `/public/images/home/dock.webp` | AI-generated (Google Gemini, Dec 2026, prompt: night dock with fishing tackle). |
| Home new arrivals background | `/public/images/home/camp.webp` | AI-generated (Google Gemini, Dec 2026, prompt: night lakeside camp with tent and fire). |
| Home FAQ background | `/public/images/home/aurora.webp` | AI-generated (Google Gemini, Dec 2026, prompt: northern lights over a snowy lake). |
