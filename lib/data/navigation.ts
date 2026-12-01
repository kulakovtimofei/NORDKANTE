import "server-only";
import type { CatalogSnapshot } from "@/lib/catalog/types";

export type NavItem = {
  slug: string;
  name: string;
  children: { slug: string; name: string; count: number }[];
  count: number;
  featured: { slug: string; name: string; price: number; image: string | null; brand: string | null } | null;
};

/** Builds the mega-menu tree from DB categories (top-level → subcategories). */
export function buildNavigation(snap: CatalogSnapshot): NavItem[] {
  const countIn = (slug: string, includeChildren: boolean) =>
    snap.products.filter((p) =>
      includeChildren ? p.rootCategorySlug === slug || p.categorySlug === slug : p.categorySlug === slug,
    ).length;
  return snap.categories
    .filter((c) => !c.parentSlug)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((root) => {
      const inRoot = snap.products.filter((p) => p.rootCategorySlug === root.slug);
      const feat = inRoot.find((p) => p.featured) ?? inRoot[0];
      return {
        slug: root.slug,
        name: root.name,
        count: countIn(root.slug, true),
        children: snap.categories
          .filter((c) => c.parentSlug === root.slug)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((c) => ({ slug: c.slug, name: c.name, count: countIn(c.slug, false) })),
        featured: feat
          ? { slug: feat.slug, name: feat.name, price: feat.price, image: feat.images[0]?.url ?? null, brand: feat.brand?.name ?? null }
          : null,
      };
    });
}
