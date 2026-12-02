/**
 * Product photos (AI-generated gear sheet, cropped into public/images/products/*.webp).
 * One photo per 3D model type; products without a matching photo keep the category placeholder.
 */
const PHOTO_MODELS = new Set(["rod", "reel", "lure", "tent", "sleepingbag", "stove", "lantern", "backpack"]);

export function seedProductImageUrl(model: string, rootCategory: string): string {
  return PHOTO_MODELS.has(model) ? `/images/products/${model}.webp` : `/images/placeholders/${rootCategory}.svg`;
}
