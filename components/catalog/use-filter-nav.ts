"use client";

import { useCallback, useTransition } from "react";
import { useRouter } from "@/lib/i18n/navigation";
import { filtersToQuery, type CatalogFilters } from "@/lib/catalog/query";

/** Writes filter state into the URL (shareable, survives language switch). */
export function useFilterNav(filters: CatalogFilters, basePath: string) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const apply = useCallback(
    (patch: Partial<CatalogFilters>, opts: { keepPage?: boolean } = {}) => {
      const next = { ...filters, ...patch, page: opts.keepPage ? (patch.page ?? filters.page) : 1 };
      start(() => router.replace({ pathname: basePath, query: filtersToQuery(next) } as never, { scroll: false }));
    },
    [filters, basePath, router],
  );
  const navigateCategory = useCallback(
    (slug: string | null) => {
      const next = { ...filters, specOptions: {}, specRanges: {}, page: 1 };
      start(() =>
        router.push({ pathname: slug ? `/catalog/${slug}` : "/catalog", query: filtersToQuery(next) } as never, { scroll: false }),
      );
    },
    [filters, router],
  );
  return { apply, navigateCategory, pending };
}
