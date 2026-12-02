"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Link } from "@/lib/i18n/navigation";
import { activeFilterCount, filtersToQuery, SORTS, type CatalogFilters, type Facets } from "@/lib/catalog/query";
import type { SpecField } from "@/lib/catalog/types";
import { formatNumber } from "@/lib/format/money";
import { hasConsent } from "@/lib/consent/client";
import { cn } from "@/lib/utils";
import { setClientCookie } from "@/lib/utils/cookies";
import { FilterPanel, type CategoryNode } from "./filter-panel";
import { ProductCard, type CardProduct } from "./product-card";
import { useFilterNav } from "./use-filter-nav";

type Props = {
  items: CardProduct[];
  total: number;
  hasMore: boolean;
  facets: Facets;
  filters: CatalogFilters;
  categories: CategoryNode[];
  specFields: SpecField[];
  brands: { slug: string; name: string }[];
  basePath: string;
  currencySymbol: string;
  initialView: "grid" | "list";
};

export function CatalogView(props: Props) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { filters: f } = props;
  const { apply, navigateCategory, pending } = useFilterNav(f, props.basePath);
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<"grid" | "list">(props.initialView);
  const [cols, setCols] = useState<3 | 4>(4);

  useEffect(() => {
    if (hasConsent("preferences")) {
      setClientCookie("tl_view", view, 31536000);
    }
  }, [view]);

  const brandName = (slug: string) => props.brands.find((b) => b.slug === slug)?.name ?? slug;
  const specLabel = (key: string) => (t.has(`specs.${key}`) ? t(`specs.${key}` as "specs.action") : key);
  const specVal = (key: string, v: string) =>
    t.has(`specValues.${key}.${v}`) ? t(`specValues.${key}.${v}` as "specValues.action.fast") : formatNumber(Number(v), locale) || v;

  const chips: { label: string; remove: () => void }[] = [
    ...f.brands.map((b) => ({ label: brandName(b), remove: () => apply({ brands: f.brands.filter((x) => x !== b) }) })),
    ...f.colors.map((c) => ({ label: tc(`colors.${c}` as "colors.aqua"), remove: () => apply({ colors: f.colors.filter((x) => x !== c) }) })),
    ...(f.priceMin !== undefined || f.priceMax !== undefined
      ? [{
          label: `${t("facets.price")}: ${t("facets.range", { min: f.priceMin ?? "…", max: f.priceMax ?? "…" })} ${props.currencySymbol}`,
          remove: () => apply({ priceMin: undefined, priceMax: undefined }),
        }]
      : []),
    ...(f.inStock ? [{ label: t("facets.inStock"), remove: () => apply({ inStock: false }) }] : []),
    ...(f.onSale ? [{ label: t("facets.onSale"), remove: () => apply({ onSale: false }) }] : []),
    ...(f.minRating ? [{ label: t("facets.ratingAtLeast", { rating: f.minRating }), remove: () => apply({ minRating: undefined }) }] : []),
    ...Object.entries(f.specOptions).flatMap(([k, vals]) =>
      vals.map((v) => ({
        label: `${specLabel(k)}: ${specVal(k, v)}`,
        remove: () => {
          const next = { ...f.specOptions, [k]: vals.filter((x) => x !== v) };
          if (!next[k].length) delete next[k];
          apply({ specOptions: next });
        },
      })),
    ),
    ...Object.entries(f.specRanges).map(([k, [a, b]]) => ({
      label: `${specLabel(k)}: ${t("facets.range", { min: a !== undefined ? formatNumber(a, locale) : "…", max: b !== undefined ? formatNumber(b, locale) : "…" })}`,
      remove: () => {
        const next = { ...f.specRanges };
        delete next[k];
        apply({ specRanges: next });
      },
    })),
    ...(f.q ? [{ label: `“${f.q}”`, remove: () => apply({ q: undefined }) }] : []),
  ];
  const clearAll = () =>
    apply({ brands: [], colors: [], priceMin: undefined, priceMax: undefined, inStock: false, onSale: false, minRating: undefined, specOptions: {}, specRanges: {}, q: undefined });

  const panel = (idPrefix: string) => (
    <FilterPanel
      filters={f}
      facets={props.facets}
      categories={props.categories}
      specFields={props.specFields}
      brands={props.brands}
      currencySymbol={props.currencySymbol}
      apply={apply}
      navigateCategory={navigateCategory}
      idPrefix={idPrefix}
    />
  );
  const nActive = activeFilterCount(f);

  return (
    <div className="mx-auto grid max-w-[1920px] gap-8 px-4 md:px-8 lg:grid-cols-[280px_1fr] xl:grid-cols-[300px_1fr]">
      <aside className="hidden lg:block" aria-label={t("filters")}>
        <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pr-2">{panel("d")}</div>
      </aside>

      <section aria-labelledby="catalog-results" className={cn("min-w-0 transition-opacity", pending && "opacity-60")}>
        {/* Toolbar */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p id="catalog-results" className="mr-auto text-sm text-muted-foreground" aria-live="polite">
            {t("results", { count: props.total })}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden sm:inline">{t("sort.label")}</span>
            <select
              value={f.sort}
              onChange={(e) => apply({ sort: e.target.value as CatalogFilters["sort"] })}
              aria-label={t("sort.label")}
              className="h-10 rounded-full border border-input bg-card px-4 text-sm"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`sort.${s}`)}
                </option>
              ))}
            </select>
          </label>
          <div role="group" aria-label={t("view.label")} className="hidden items-center rounded-full border border-border p-1 sm:flex">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                aria-label={t(`view.${v}`)}
                onClick={() => setView(v)}
                className={cn("grid size-8 place-items-center rounded-full", view === v ? "bg-aqua-400 text-abyss-950" : "hover:bg-foam-50/10")}
              >
                {v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
              </button>
            ))}
          </div>
          {view === "grid" && (
            <div role="group" aria-label={t("view.label")} className="hidden items-center rounded-full border border-border p-1 xl:flex">
              {([3, 4] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={cols === c}
                  aria-label={t("columns", { count: c })}
                  onClick={() => setCols(c)}
                  className={cn("h-8 rounded-full px-3 font-mono text-xs", cols === c ? "bg-aqua-400 text-abyss-950" : "hover:bg-foam-50/10")}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active filter chips */}
        {chips.length > 0 && (
          <ul className="mb-5 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <li key={c.label}>
                <button
                  type="button"
                  onClick={c.remove}
                  aria-label={t("removeFilter", { label: c.label })}
                  className="flex items-center gap-1.5 rounded-full border border-aqua-400/40 bg-aqua-400/10 py-1 pr-2 pl-3 text-xs transition-colors hover:border-aqua-400"
                >
                  {c.label}
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={clearAll} className="px-2 text-xs text-aqua-400 underline-offset-4 hover:underline">
                {t("clearAll")}
              </button>
            </li>
          </ul>
        )}

        {props.items.length === 0 ? (
          <div className="grid place-items-center rounded-[16px] border border-dashed border-border px-6 py-20 text-center">
            <h2 className="font-display text-3xl uppercase">{t("empty.title")}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{t("empty.body")}</p>
            <Button className="mt-6" onClick={clearAll}>{t("empty.reset")}</Button>
          </div>
        ) : (
          <ul
            className={cn(
              "grid gap-3 sm:gap-5",
              // Phones: always 2 columns. From sm up the grid is fluid: as many columns as fit at
              // ≥12rem per card, capped at the chosen 3/4 (+1 on very wide screens) — so cards never shrink when the filter
              // sidebar appears and never balloon on wide screens.
              view === "grid"
                ? "grid-cols-2 [--c:var(--cols)] min-[1680px]:[--c:calc(var(--cols)+1)] sm:grid-cols-[repeat(auto-fill,minmax(max(12rem,calc((100%-(var(--c)-1)*1.25rem)/var(--c))),1fr))]"
                : "grid-cols-1",
            )}
            style={{ "--cols": cols } as React.CSSProperties}
          >
            {props.items.map((p, i) => (
              <li key={p.slug} className="flex">
                <div className="w-full">
                  <ProductCard product={p} layout={view} priority={i < 4} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {props.items.length > 0 && (
          <div className="mx-auto mt-10 flex max-w-xs flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">{t("showing", { shown: props.items.length, total: props.total })}</p>
            <div className="h-1 w-full overflow-hidden rounded-full bg-foam-50/10" aria-hidden="true">
              <div className="h-full rounded-full bg-aqua-400" style={{ width: `${(props.items.length / props.total) * 100}%` }} />
            </div>
            {props.hasMore && (
              <Button variant="ghost" asChild>
                <Link href={{ pathname: props.basePath, query: filtersToQuery({ ...f, page: f.page + 1 }) } as never} scroll={false}>
                  {t("loadMore")}
                </Link>
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Mobile sticky filter bar + bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-abyss-950/90 p-3 backdrop-blur-xl lg:hidden">
        <Button className="w-full" onClick={() => setSheet(true)}>
          <SlidersHorizontal />
          {t("filterSort")}
          {nActive > 0 && <span className="rounded-full bg-abyss-950 px-2 py-0.5 font-mono text-xs text-aqua-400">{nActive}</span>}
        </Button>
      </div>
      <Dialog open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" closeLabel={tc("actions.close")} className="lg:hidden">
          <div className="border-b border-border px-5 pt-5 pb-3">
            <DialogTitle className="font-display text-2xl uppercase">{t("filterSort")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">{t("results", { count: props.total })}</DialogDescription>
            <select
              value={f.sort}
              onChange={(e) => apply({ sort: e.target.value as CatalogFilters["sort"] })}
              aria-label={t("sort.label")}
              className="mt-3 h-10 w-full rounded-full border border-input bg-card px-4 text-sm"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`sort.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto px-5">{panel("m")}</div>
          <div className="flex gap-2 border-t border-border p-4">
            {nActive > 0 && (
              <Button variant="ghost" onClick={clearAll}>
                {t("clearAll")}
              </Button>
            )}
            <Button className={cn("flex-1", pending && "opacity-70")} onClick={() => setSheet(false)}>
              {t("applyResults", { count: props.total })}
            </Button>
          </div>
        </SheetContent>
      </Dialog>
    </div>
  );
}
