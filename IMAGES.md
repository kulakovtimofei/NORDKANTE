# Image slots

| Slot | Current source | Notes |
|---|---|---|
| Product images (all 40 seed products) | `/public/images/placeholders/{fishing,camping,hiking,clothing}.svg` | Gradient + line-art placeholders. Replace via admin upload (Supabase Storage `product-images`). |
| Hero slides, editorial sections | — | Added in Phases 5 / 11; only curl-verified Unsplash URLs will be listed here. |
| Product photos (29 products with a 3D model type) | `/public/images/products/<model>.webp` | Cropped from the AI-generated gear sheet in `kulakovtimofei/screenshot-to-soul-2515` (`src/assets/gear-sheet.jpg`). |
| Home hero (all 4 slides) | `/public/images/hero/misty-lake.webp` | AI-generated, from the same repo (`src/assets/misty-lake.jpg`); per-slide crop + colour grade in `app/[locale]/(store)/page.tsx`. |
