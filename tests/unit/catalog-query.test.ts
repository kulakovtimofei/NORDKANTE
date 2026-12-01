import { describe, expect, it } from "vitest";
import { filtersToQuery, parseFilters, runCatalogQuery, activeFilterCount, descendantSlugs } from "@/lib/catalog/query";
import type { CatalogCategory, CatalogProduct } from "@/lib/catalog/types";
import { productStock, variantStockState, discountPercent } from "@/lib/catalog/types";

const cat = (slug: string, parentSlug: string | null, specSchema: CatalogCategory["specSchema"] = []): CatalogCategory => ({
  id: slug, slug, parentSlug, sortOrder: 0, name: slug, description: null, imageUrl: null, specSchema,
});
const categories = [
  cat("fishing", null),
  cat("rods", "fishing", [
    { key: "length_m", type: "number", filter: "range" },
    { key: "action", type: "enum", filter: "options" },
  ]),
  cat("camping", null),
  cat("tents", "camping", [{ key: "capacity", type: "number", filter: "options" }]),
];
let n = 0;
const prod = (o: Partial<CatalogProduct> & { stock?: number; color?: string }): CatalogProduct => ({
  id: String(++n), slug: `p${n}`, name: `Product ${n}`, description: "", features: [],
  brand: { slug: "silverfin", name: "Silverfin" }, categorySlug: "rods", rootCategorySlug: "fishing",
  price: 10000, compareAt: null, images: [], rating: 0, ratingCount: 0, badges: [], specs: {},
  model3d: "none", weightG: 500, featured: false, soldCount: 0, createdAt: "2026-01-01T00:00:00Z",
  variants: [{ id: `v${n}`, sku: `SKU-${n}`, colorKey: o.color ?? null, colorHex: null, size: null, price: o.price ?? 10000, stock: o.stock ?? 5, lowStockThreshold: 3 }],
  ...o,
});
const products = [
  prod({ name: "Stillwater Spin", price: 18900, specs: { length_m: 2.7, action: "fast" }, color: "slate", rating: 4.7, featured: true }),
  prod({ name: "Pike Hunter", price: 22900, compareAt: 27900, specs: { length_m: 2.4, action: "fast" }, stock: 0, color: "gold" }),
  prod({ name: "Trail Telescopic", price: 7900, specs: { length_m: 3.0, action: "moderate" }, brand: { slug: "ridgeway", name: "Ridgeway" }, weightG: 240 }),
  prod({ name: "Summit 2", price: 34900, categorySlug: "tents", rootCategorySlug: "camping", specs: { capacity: 2 }, brand: { slug: "northpine", name: "Northpine" }, createdAt: "2026-06-01T00:00:00Z", weightG: 2100 }),
  prod({ name: "Ёлка Fönster", price: 1000, categorySlug: "tents", rootCategorySlug: "camping", specs: { capacity: 4 } }),
];
const ctx = { categories, toDisplay: (c: number) => c / 100 };

describe("parseFilters / filtersToQuery", () => {
  it("round-trips all filter kinds", () => {
    const f = parseFilters({ brand: "silverfin,ridgeway", color: "slate", min: "50", max: "250", stock: "1", sale: "1", rating: "4", "s.action": "fast", "r.length_m": "2.5-3", sort: "price_asc", page: "2", q: "spin" }, "rods");
    expect(f).toMatchObject({ category: "rods", brands: ["silverfin", "ridgeway"], priceMin: 50, priceMax: 250, inStock: true, onSale: true, minRating: 4, specOptions: { action: ["fast"] }, specRanges: { length_m: [2.5, 3] }, sort: "price_asc", page: 2 });
    expect(parseFilters(filtersToQuery(f), "rods")).toEqual(f);
    expect(activeFilterCount(f)).toBe(9);
  });

  it("ignores junk values", () => {
    const f = parseFilters({ sort: "evil", page: "-3", rating: "9", min: "abc" });
    expect(f.sort).toBe("featured");
    expect(f.page).toBe(1);
    expect(f.minRating).toBeUndefined();
    expect(f.priceMin).toBeUndefined();
  });

  it("accepts comma decimals (DE/RU input)", () => {
    expect(parseFilters({ "r.length_m": "2,5-3" }).specRanges.length_m).toEqual([2.5, 3]);
  });
});

describe("runCatalogQuery", () => {
  it("filters by category subtree", () => {
    expect(runCatalogQuery(products, parseFilters({}, "fishing"), ctx).total).toBe(3);
    expect(runCatalogQuery(products, parseFilters({}, "tents"), ctx).total).toBe(2);
    expect(descendantSlugs(categories, "camping")).toEqual(new Set(["camping", "tents"]));
  });

  it("combines filters with AND logic and real stock", () => {
    const r = runCatalogQuery(products, parseFilters({ "s.action": "fast", stock: "1" }, "rods"), ctx);
    expect(r.items.map((p) => p.name)).toEqual(["Stillwater Spin"]);
  });

  it("filters price in display currency and spec ranges", () => {
    expect(runCatalogQuery(products, parseFilters({ min: "100", max: "200" }), ctx).items.map((p) => p.name)).toEqual(["Stillwater Spin"]);
    expect(runCatalogQuery(products, parseFilters({ "r.length_m": "2.5-" }, "rods"), ctx).total).toBe(2);
  });

  it("computes facet counts excluding the facet's own filter", () => {
    const r = runCatalogQuery(products, parseFilters({ brand: "ridgeway" }, "rods"), ctx);
    expect(r.total).toBe(1);
    expect(r.facets.brands).toEqual(expect.arrayContaining([{ value: "silverfin", count: 2 }, { value: "ridgeway", count: 1 }]));
    expect(r.facets.specs.action).toEqual([{ value: "fast", count: 0 }, { value: "moderate", count: 1 }].filter((o) => o.count > 0));
    expect(r.facets.specBounds.length_m).toEqual([3, 3]);
    expect(r.facets.onSale).toBe(0);
  });

  it("sorts", () => {
    const names = (sort: string) => runCatalogQuery(products, parseFilters({ sort }), ctx).items.map((p) => p.name);
    expect(names("price_asc")[0]).toBe("Ёлка Fönster");
    expect(names("price_desc")[0]).toBe("Summit 2");
    expect(names("newest")[0]).toBe("Summit 2");
    expect(names("featured")[0]).toBe("Stillwater Spin");
    expect(names("lightest")[0]).toBe("Trail Telescopic");
  });

  it("searches accent- and ё-insensitively", () => {
    expect(runCatalogQuery(products, parseFilters({ q: "елка fonster" }), ctx).total).toBe(1);
    expect(runCatalogQuery(products, parseFilters({ q: "SKU-1" }), ctx).total).toBeGreaterThan(0);
  });

  it("paginates with load-more semantics", () => {
    const many = Array.from({ length: 30 }, () => prod({}));
    const r1 = runCatalogQuery(many, parseFilters({}), ctx);
    expect([r1.items.length, r1.total, r1.hasMore]).toEqual([12, 30, true]);
    const r3 = runCatalogQuery(many, parseFilters({ page: "3" }), ctx);
    expect([r3.items.length, r3.hasMore]).toEqual([30, false]);
  });
});

describe("stock & discount helpers", () => {
  it("classifies stock", () => {
    expect(variantStockState({ stock: 0, lowStockThreshold: 3 })).toBe("out_of_stock");
    expect(variantStockState({ stock: 3, lowStockThreshold: 3 })).toBe("low_stock");
    expect(variantStockState({ stock: 4, lowStockThreshold: 3 })).toBe("in_stock");
    expect(productStock(products[1]).state).toBe("out_of_stock");
  });
  it("computes discount percent", () => {
    expect(discountPercent(22900, 27900)).toBe(18);
    expect(discountPercent(100, null)).toBe(0);
  });
});
