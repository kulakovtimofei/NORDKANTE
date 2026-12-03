/**
 * Product photos (AI-generated with Gemini, cropped into public/images/products/*.webp).
 * Products with their own photo use /images/products/<slug>.webp; others fall back to one
 * photo per 3D model type, then to the category placeholder.
 */
export const PRODUCT_PHOTOS = new Set([
  "coldwater-baitrunner-6000",
  "coldwater-carp-classic-360",
  "coldwater-fishing-vest",
  "coldwater-jerkbait-120",
  "coldwater-landing-net",
  "coldwater-pike-spoon-28",
  "ember-and-ash-insulated-mug",
  "ember-and-ash-kettle-1l",
  "ember-and-ash-pot-set",
  "northpine-arctic-minus-15-down",
  "northpine-basecamp-4",
  "northpine-merino-base-layer",
  "northpine-polar-2",
  "northpine-storm-shell-jacket",
  "northpine-summer-plus-10",
  "northpine-tackle-box-pro",
  "ridgeway-baseplate-compass",
  "ridgeway-carbon-trekking-poles",
  "ridgeway-compact-1000",
  "ridgeway-headlamp-400",
  "ridgeway-solo-ul-1",
  "ridgeway-trail-telescopic-300",
  "silverfin-braid-x8-012",
  "silverfin-ghost-minnow-90",
  "silverfin-pike-hunter-240",
  "silverfin-soft-shad-pack",
  "silverfin-tidewalker-2500",
  "silverfin-ul-trout-210",
]);
const MODEL_PHOTOS = new Set(["rod", "reel", "lure", "tent", "sleepingbag", "stove", "lantern", "backpack"]);

export function seedProductImageUrl(slug: string, model: string, rootCategory: string): string {
  if (PRODUCT_PHOTOS.has(slug)) return `/images/products/${slug}.webp`;
  return MODEL_PHOTOS.has(model) ? `/images/products/${model}.webp` : `/images/placeholders/${rootCategory}.svg`;
}
