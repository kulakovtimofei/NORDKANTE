/**
 * Catalog filter/sort/facet engine. Pure and framework-free so it is unit-testable and
 * identical for every data source. State lives in URL searchParams.
 */
import type { CatalogCategory, CatalogProduct, SpecField } from "./types";
import { discountPercent, productStock } from "./types";

export const SORTS = ["featured", "newest", "price_asc", "price_desc", "rating", "lightest"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

export type CatalogFilters = {
  category?: string;
  brands: string[];
  colors: string[];
  /** display-currency units (e.g. 120 = €120 or $120) */
  priceMin?: number;
  priceMax?: number;
  inStock: boolean;
  onSale: boolean;
  minRating?: number;
  /** spec option filters: key -> allowed values */
  specOptions: Record<string, string[]>;
  /** spec range filters: key -> [min, max] */
  specRanges: Record<string, [number | undefined, number | undefined]>;
  q?: string;
  sort: Sort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : (v ?? ""))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const num = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === undefined || s === "") return undefined;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

/** spec params are namespaced: `s.action=fast,moderate`, `r.length_m=2-3` */
export function parseFilters(params: Params, categorySlug?: string): CatalogFilters {
  const specOptions: Record<string, string[]> = {};
  const specRanges: Record<string, [number | undefined, number | undefined]> = {};
  for (const [k, v] of Object.entries(params)) {
    if (k.startsWith("s.")) {
      const vals = list(v);
      if (vals.length) specOptions[k.slice(2)] = vals;
    } else if (k.startsWith("r.")) {
      const [a, b] = (one(v) ?? "").split("-");
      const range: [number | undefined, number | undefined] = [num(a), num(b)];
      if (range[0] !== undefined || range[1] !== undefined) specRanges[k.slice(2)] = range;
    }
  }
  const sort = one(params.sort);
  const page = Math.max(1, Math.min(50, Math.floor(num(params.page) ?? 1)));
  const minRating = num(params.rating);
  return {
    category: categorySlug ?? one(params.category),
    brands: list(params.brand),
    colors: list(params.color),
    priceMin: num(params.min),
    priceMax: num(params.max),
    inStock: one(params.stock) === "1",
    onSale: one(params.sale) === "1",
    minRating: minRating && minRating >= 1 && minRating <= 5 ? minRating : undefined,
    specOptions,
    specRanges,
    q: one(params.q)?.slice(0, 80),
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as Sort) : "featured",
    page,
  };
}

/** Serializes filters back to a query object (category excluded — it lives in the path). */
export function filtersToQuery(f: CatalogFilters, opts: { includeCategory?: boolean } = {}) {
  const q: Record<string, string> = {};
  if (opts.includeCategory && f.category) q.category = f.category;
  if (f.brands.length) q.brand = f.brands.join(",");
  if (f.colors.length) q.color = f.colors.join(",");
  if (f.priceMin !== undefined) q.min = String(f.priceMin);
  if (f.priceMax !== undefined) q.max = String(f.priceMax);
  if (f.inStock) q.stock = "1";
  if (f.onSale) q.sale = "1";
  if (f.minRating) q.rating = String(f.minRating);
  for (const [k, v] of Object.entries(f.specOptions)) if (v.length) q[`s.${k}`] = v.join(",");
  for (const [k, [a, b]] of Object.entries(f.specRanges)) q[`r.${k}`] = `${a ?? ""}-${b ?? ""}`;
  if (f.q) q.q = f.q;
  if (f.sort !== "featured") q.sort = f.sort;
  if (f.page > 1) q.page = String(f.page);
  return q;
}

export function descendantSlugs(categories: CatalogCategory[], slug: string): Set<string> {
  const out = new Set([slug]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of categories) {
      if (c.parentSlug && out.has(c.parentSlug) && !out.has(c.slug)) {
        out.add(c.slug);
        grew = true;
      }
    }
  }
  return out;
}

/** Spec fields relevant for a category (its own + descendants'), de-duplicated by key. */
export function specFieldsFor(categories: CatalogCategory[], slug?: string): SpecField[] {
  if (!slug) return [];
  const slugs = descendantSlugs(categories, slug);
  const map = new Map<string, SpecField>();
  for (const c of categories) if (slugs.has(c.slug)) for (const f of c.specSchema) if (f.filter) map.set(f.key, f);
  return [...map.values()];
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ё/g, "е");

export type Ctx = { categories: CatalogCategory[]; toDisplay: (cents: number) => number };

type Predicate = (p: CatalogProduct) => boolean;

function predicates(f: CatalogFilters, ctx: Ctx): Record<string, Predicate> {
  const preds: Record<string, Predicate> = {};
  if (f.category) {
    const slugs = descendantSlugs(ctx.categories, f.category);
    preds.category = (p) => !!p.categorySlug && slugs.has(p.categorySlug);
  }
  if (f.brands.length) preds.brand = (p) => !!p.brand && f.brands.includes(p.brand.slug);
  if (f.colors.length) preds.color = (p) => p.variants.some((v) => v.colorKey && f.colors.includes(v.colorKey));
  if (f.priceMin !== undefined || f.priceMax !== undefined) {
    preds.price = (p) => {
      const d = ctx.toDisplay(p.price);
      return (f.priceMin === undefined || d >= f.priceMin) && (f.priceMax === undefined || d <= f.priceMax);
    };
  }
  if (f.inStock) preds.stock = (p) => productStock(p).total > 0;
  if (f.onSale) preds.sale = (p) => discountPercent(p.price, p.compareAt) > 0;
  if (f.minRating) preds.rating = (p) => p.rating >= f.minRating!;
  for (const [key, vals] of Object.entries(f.specOptions)) {
    preds[`s.${key}`] = (p) => p.specs[key] !== undefined && vals.includes(String(p.specs[key]));
  }
  for (const [key, [a, b]] of Object.entries(f.specRanges)) {
    preds[`r.${key}`] = (p) => {
      const v = Number(p.specs[key]);
      if (!Number.isFinite(v)) return false;
      return (a === undefined || v >= a) && (b === undefined || v <= b);
    };
  }
  if (f.q) {
    const terms = normalize(f.q).split(/\s+/).filter(Boolean);
    preds.q = (p) => {
      const hay = normalize(
        [p.name, p.brand?.name ?? "", p.description, ...p.variants.map((v) => v.sku)].join(" "),
      );
      return terms.every((t) => hay.includes(t));
    };
  }
  return preds;
}

const sorters: Record<Sort, (a: CatalogProduct, b: CatalogProduct) => number> = {
  featured: (a, b) =>
    Number(b.featured) - Number(a.featured) || b.soldCount - a.soldCount || a.name.localeCompare(b.name),
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  lightest: (a, b) => (a.weightG ?? Infinity) - (b.weightG ?? Infinity),
};

export type FacetOption = { value: string; count: number };
export type Facets = {
  brands: FacetOption[];
  colors: (FacetOption & { hex: string | null })[];
  categories: FacetOption[];
  specs: Record<string, FacetOption[]>;
  specBounds: Record<string, [number, number]>;
  price: [number, number];
  inStock: number;
  onSale: number;
  rating: FacetOption[];
};

/** Counts for an option = products matching all OTHER active filters + that option (AND logic). */
export function runCatalogQuery(products: CatalogProduct[], f: CatalogFilters, ctx: Ctx) {
  const preds = predicates(f, ctx);
  const matchExcept = (skip: string) => {
    const ps = Object.entries(preds).filter(([k]) => k !== skip).map(([, p]) => p);
    return products.filter((p) => ps.every((fn) => fn(p)));
  };
  const all = Object.values(preds);
  const results = products.filter((p) => all.every((fn) => fn(p))).sort(sorters[f.sort]);

  const countBy = (items: CatalogProduct[], keyOf: (p: CatalogProduct) => string[]) => {
    const m = new Map<string, number>();
    for (const p of items) for (const k of new Set(keyOf(p))) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({ value, count }));
  };

  const baseForBrand = matchExcept("brand");
  const baseForColor = matchExcept("color");
  const hexOf = new Map<string, string | null>();
  for (const p of products) for (const v of p.variants) if (v.colorKey) hexOf.set(v.colorKey, v.colorHex);

  const specs: Record<string, FacetOption[]> = {};
  const specBounds: Record<string, [number, number]> = {};
  for (const field of specFieldsFor(ctx.categories, f.category)) {
    if (field.filter === "options") {
      const base = matchExcept(`s.${field.key}`);
      specs[field.key] = countBy(base, (p) => (p.specs[field.key] !== undefined ? [String(p.specs[field.key])] : []))
        .sort((a, b) => (Number(a.value) - Number(b.value)) || a.value.localeCompare(b.value));
    } else if (field.filter === "range") {
      const vals = matchExcept(`r.${field.key}`)
        .map((p) => Number(p.specs[field.key]))
        .filter(Number.isFinite);
      if (vals.length) specBounds[field.key] = [Math.min(...vals), Math.max(...vals)];
    }
  }

  const priceBase = matchExcept("price").map((p) => ctx.toDisplay(p.price));
  const catBase = matchExcept("category");

  const facets: Facets = {
    brands: countBy(baseForBrand, (p) => (p.brand ? [p.brand.slug] : [])).sort((a, b) => a.value.localeCompare(b.value)),
    colors: countBy(baseForColor, (p) => p.variants.flatMap((v) => (v.colorKey ? [v.colorKey] : []))).map((o) => ({
      ...o,
      hex: hexOf.get(o.value) ?? null,
    })),
    categories: countBy(catBase, (p) => {
      const out: string[] = [];
      let cur = ctx.categories.find((c) => c.slug === p.categorySlug);
      while (cur) {
        out.push(cur.slug);
        cur = ctx.categories.find((c) => c.slug === cur!.parentSlug);
      }
      return out;
    }),
    specs,
    specBounds,
    price: priceBase.length ? [Math.floor(Math.min(...priceBase)), Math.ceil(Math.max(...priceBase))] : [0, 0],
    inStock: matchExcept("stock").filter((p) => productStock(p).total > 0).length,
    onSale: matchExcept("sale").filter((p) => discountPercent(p.price, p.compareAt) > 0).length,
    rating: [4, 3].map((r) => ({ value: String(r), count: matchExcept("rating").filter((p) => p.rating >= r).length })),
  };

  const visible = results.slice(0, f.page * PAGE_SIZE);
  return { total: results.length, items: visible, facets, hasMore: visible.length < results.length };
}

export function activeFilterCount(f: CatalogFilters) {
  return (
    f.brands.length +
    f.colors.length +
    (f.priceMin !== undefined || f.priceMax !== undefined ? 1 : 0) +
    (f.inStock ? 1 : 0) +
    (f.onSale ? 1 : 0) +
    (f.minRating ? 1 : 0) +
    Object.values(f.specOptions).reduce((s, v) => s + v.length, 0) +
    Object.keys(f.specRanges).length
  );
}
