# NORDKANTE — design system

One source of truth for how the storefront looks. Tokens live in `app/globals.css`,
fonts in `app/[locale]/layout.tsx`, buttons in `components/ui/button.tsx`.

## Fonts
| Role | Font | Where |
|---|---|---|
| Big headings | **Roboto Slab 900**, sentence case, tight tracking | `heading-xl/lg/md`, `.text-display` (hero) |
| Small headings, UI, body | **Manrope** 400–800 | `heading-sm`, body text, buttons |
| Labels, prices, SKUs | **JetBrains Mono** | `eyebrow`, prices, order numbers |

All three ship latin, latin-ext and cyrillic (EN/DE/RU).

## Type scale (use the class, never an ad-hoc size)
| Class | Use | Look |
|---|---|---|
| `.text-display` + own size | Hero H1 only | Slab 900 |
| `.heading-xl` | Landing statements, big numbers | Slab 900, clamp 2.5–5.5rem |
| `.heading-lg` | Section titles (`SectionHeading`), category hero | Slab 900, clamp 2–3.75rem |
| `.heading-md` | Page titles (cart, account, legal, product name) | Slab 900, clamp 1.75–2.5rem |
| `.heading-sm` | Card / block / step titles, nav items | Manrope 800 CAPS, 1.125rem, +0.04em |
| `.eyebrow` | Small label above a heading | Mono 0.75rem CAPS, +0.25em |
| `.chip` | Tags, filter pills, quick replies | Pill, 1px current-colour border |

Rule of thumb: slab only from ~28px up; anything smaller is Manrope caps — slab gets muddy small.

## Colour
Palette is unchanged except the accent, which is brighter for contrast on dark sections:
- `aqua-400` **#2EE6C5** — primary CTA, links, focus, prices on dark
- `aqua-200` #B9ECE6 — hover / secondary accent
- `buoy-500` #FF6B4A — sale, low stock, alerts only
- Surfaces: `abyss-950` #061619, `deep-800` #0C2A30, `foam-50` #EEF6F4 (light sections)

## Buttons (`<Button>`)
| Variant | Use |
|---|---|
| `default` | One primary action per block (add to cart, checkout, hero CTA) |
| `ghost` | Secondary action next to a primary one |
| `outline` | Tertiary / on light sections |
| `link` | Inline text action |
Sizes: `sm` (h-9), `default` (h-11), `lg` (h-13, hero/product), `icon` (size-10).
Round icon buttons (wishlist, quick view, send) are `rounded-full size-9/10` — keep that shape.

## Layout
Cards radius 16px, pills 999px. Alternate dark (`abyss`) and light (`.theme-foam`) sections.
Section padding `py-16 md:py-24`, container `max-w-[1440px] px-4 md:px-10`.
