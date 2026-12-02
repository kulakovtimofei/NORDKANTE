"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Stars } from "@/components/product/stars";
import { formatNumber } from "@/lib/format/money";
import type { CatalogFilters, Facets } from "@/lib/catalog/query";
import type { SpecField } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export type CategoryNode = { slug: string; name: string; parentSlug: string | null };

type Props = {
  filters: CatalogFilters;
  facets: Facets;
  categories: CategoryNode[];
  specFields: SpecField[];
  brands: { slug: string; name: string }[];
  currencySymbol: string;
  apply: (patch: Partial<CatalogFilters>) => void;
  navigateCategory: (slug: string | null) => void;
  idPrefix: string;
};

function RangeFilter({
  bounds,
  value,
  step,
  onCommit,
  labels,
  format,
}: {
  bounds: [number, number];
  value: [number | undefined, number | undefined];
  step: number;
  onCommit: (v: [number | undefined, number | undefined]) => void;
  labels: [string, string];
  format: (n: number) => string;
}) {
  const [lo, hi] = bounds;
  const [v, setV] = useState<[number, number]>([value[0] ?? lo, value[1] ?? hi]);
  const commit = (next: [number, number]) =>
    onCommit([next[0] <= lo ? undefined : next[0], next[1] >= hi ? undefined : next[1]]);
  if (lo === hi) return <p className="font-mono text-sm text-muted-foreground">{format(lo)}</p>;
  return (
    <div className="space-y-4 pt-2">
      <Slider min={lo} max={hi} step={step} value={v} onValueChange={(x) => setV([x[0], x[1]])} onValueCommit={(x) => commit([x[0], x[1]])} thumbLabels={labels} />
      <div className="flex items-center gap-2">
        {[0, 1].map((i) => (
          <input
            key={i}
            type="number"
            inputMode="decimal"
            aria-label={labels[i]}
            min={lo}
            max={hi}
            step={step}
            value={v[i]}
            onChange={(e) => {
              const n = Number(e.target.value);
              setV((cur) => (i === 0 ? [n, cur[1]] : [cur[0], n]));
            }}
            onBlur={() => commit([Math.max(lo, Math.min(v[0], v[1])), Math.min(hi, Math.max(v[0], v[1]))])}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="h-10 w-full min-w-0 rounded-xl border border-input bg-transparent px-3 font-mono text-sm"
          />
        ))}
      </div>
    </div>
  );
}

export function FilterPanel(p: Props) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [brandQuery, setBrandQuery] = useState("");
  const { filters: f, facets } = p;

  const count = (list: { value: string; count: number }[], v: string) => list.find((o) => o.value === v)?.count ?? 0;
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const roots = p.categories.filter((c) => !c.parentSlug);
  const activeRoot = useMemo(() => {
    const cur = p.categories.find((c) => c.slug === f.category);
    return cur?.parentSlug ?? cur?.slug ?? null;
  }, [p.categories, f.category]);

  const specLabel = (key: string) => (t.has(`specs.${key}`) ? t(`specs.${key}` as "specs.action") : key);
  const specValue = (key: string, value: string, unit?: string) =>
    t.has(`specValues.${key}.${value}`)
      ? t(`specValues.${key}.${value}` as "specValues.action.fast")
      : `${Number.isFinite(Number(value)) ? formatNumber(Number(value), locale) : value}${unit ? ` ${unit}` : ""}`;

  const brands = p.brands.filter((b) => b.name.toLowerCase().includes(brandQuery.toLowerCase()));
  const defaults = ["category", "price", "availability", "brand", ...p.specFields.map((s) => s.key)];

  const row = "flex cursor-pointer items-center gap-3 rounded-lg py-1.5 text-sm";
  const countCls = "ml-auto font-mono text-xs text-muted-foreground";

  return (
    <Accordion type="multiple" defaultValue={defaults} className="w-full">
      <AccordionItem value="category">
        <AccordionTrigger>{t("facets.category")}</AccordionTrigger>
        <AccordionContent>
          <ul className="space-y-0.5">
            <li>
              <button type="button" onClick={() => p.navigateCategory(null)} className={cn(row, "w-full text-left", !f.category && "font-semibold text-aqua-400")}>
                {t("title")}
              </button>
            </li>
            {roots.map((r) => (
              <li key={r.slug}>
                <button type="button" onClick={() => p.navigateCategory(r.slug)} className={cn(row, "w-full text-left", f.category === r.slug && "font-semibold text-aqua-400")}>
                  {r.name}
                  <span className={countCls}>{count(facets.categories, r.slug)}</span>
                </button>
                {activeRoot === r.slug && (
                  <ul className="ml-3 border-l border-border pl-3">
                    {p.categories
                      .filter((c) => c.parentSlug === r.slug)
                      .map((c) => (
                        <li key={c.slug}>
                          <button type="button" onClick={() => p.navigateCategory(c.slug)} className={cn(row, "w-full text-left", f.category === c.slug && "font-semibold text-aqua-400")}>
                            {c.name}
                            <span className={countCls}>{count(facets.categories, c.slug)}</span>
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="price">
        <AccordionTrigger>{t("facets.price")} ({p.currencySymbol})</AccordionTrigger>
        <AccordionContent>
          <RangeFilter
            key={`price:${f.priceMin}:${f.priceMax}:${facets.price.join("-")}`}
            bounds={facets.price}
            value={[f.priceMin, f.priceMax]}
            step={1}
            labels={[t("facets.priceMin"), t("facets.priceMax")]}
            format={(n) => formatNumber(n, locale, 0)}
            onCommit={([a, b]) => p.apply({ priceMin: a, priceMax: b })}
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="availability">
        <AccordionTrigger>{t("facets.availability")}</AccordionTrigger>
        <AccordionContent className="space-y-1">
          <label className={row}>
            <Checkbox checked={f.inStock} onCheckedChange={(v) => p.apply({ inStock: v === true })} />
            {t("facets.inStock")}
            <span className={countCls}>{facets.inStock}</span>
          </label>
          <label className={row}>
            <Checkbox checked={f.onSale} onCheckedChange={(v) => p.apply({ onSale: v === true })} />
            {t("facets.onSale")}
            <span className={countCls}>{facets.onSale}</span>
          </label>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="brand">
        <AccordionTrigger>{t("facets.brand")}</AccordionTrigger>
        <AccordionContent className="space-y-2">
          {p.brands.length > 6 && (
            <input
              type="search"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              placeholder={t("facets.brandSearch")}
              aria-label={t("facets.brandSearch")}
              className="h-9 w-full rounded-full border border-input bg-transparent px-4 text-sm"
            />
          )}
          <div className="space-y-1">
            {brands.map((b) => {
              const n = count(facets.brands, b.slug);
              const on = f.brands.includes(b.slug);
              return (
                <label key={b.slug} className={cn(row, n === 0 && !on && "text-pebble-400")}>
                  <Checkbox checked={on} disabled={n === 0 && !on} onCheckedChange={() => p.apply({ brands: toggle(f.brands, b.slug) })} />
                  {b.name}
                  <span className={countCls}>{n}</span>
                </label>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>

      {p.specFields.map((field) =>
        field.filter === "range" ? (
          facets.specBounds[field.key] && (
            <AccordionItem key={field.key} value={field.key}>
              <AccordionTrigger>
                {specLabel(field.key)}
                {field.unit ? ` (${field.unit})` : ""}
              </AccordionTrigger>
              <AccordionContent>
                <RangeFilter
                  key={`${field.key}:${(f.specRanges[field.key] ?? []).join("-")}:${facets.specBounds[field.key].join("-")}`}
                  bounds={facets.specBounds[field.key]}
                  value={f.specRanges[field.key] ?? [undefined, undefined]}
                  step={field.key.endsWith("_kg") || field.key.endsWith("_m") ? 0.1 : 1}
                  labels={[`${specLabel(field.key)} ${t("facets.from")}`, `${specLabel(field.key)} ${t("facets.to")}`]}
                  format={(n) => formatNumber(n, locale)}
                  onCommit={(v) => {
                    const next = { ...f.specRanges };
                    if (v[0] === undefined && v[1] === undefined) delete next[field.key];
                    else next[field.key] = v;
                    p.apply({ specRanges: next });
                  }}
                />
              </AccordionContent>
            </AccordionItem>
          )
        ) : (
          (facets.specs[field.key]?.length ?? 0) > 0 && (
            <AccordionItem key={field.key} value={field.key}>
              <AccordionTrigger>{specLabel(field.key)}</AccordionTrigger>
              <AccordionContent className="space-y-1">
                {facets.specs[field.key].map((o) => {
                  const cur = f.specOptions[field.key] ?? [];
                  const on = cur.includes(o.value);
                  return (
                    <label key={o.value} className={row}>
                      <Checkbox
                        checked={on}
                        onCheckedChange={() => {
                          const vals = toggle(cur, o.value);
                          const next = { ...f.specOptions, [field.key]: vals };
                          if (!vals.length) delete next[field.key];
                          p.apply({ specOptions: next });
                        }}
                      />
                      {specValue(field.key, o.value, field.unit)}
                      <span className={countCls}>{o.count}</span>
                    </label>
                  );
                })}
              </AccordionContent>
            </AccordionItem>
          )
        ),
      )}

      {facets.colors.length > 0 && (
        <AccordionItem value="color">
          <AccordionTrigger>{t("facets.color")}</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-wrap gap-2">
              {facets.colors.map((c) => {
                const on = f.colors.includes(c.value);
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => p.apply({ colors: toggle(f.colors, c.value) })}
                    className={cn(
                      "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs transition-colors",
                      on ? "border-aqua-400 bg-aqua-400/10" : "border-border hover:border-aqua-400/50",
                    )}
                  >
                    <span className="size-5 rounded-full ring-1 ring-border" style={{ background: c.hex ?? undefined }} aria-hidden="true" />
                    {tc(`colors.${c.value}` as "colors.aqua")}
                    <span className="font-mono text-muted-foreground">{c.count}</span>
                  </button>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      <AccordionItem value="rating">
        <AccordionTrigger>{t("facets.rating")}</AccordionTrigger>
        <AccordionContent className="space-y-1">
          {facets.rating.map((r) => {
            const val = Number(r.value);
            const on = f.minRating === val;
            return (
              <label key={r.value} className={row}>
                <Checkbox checked={on} onCheckedChange={() => p.apply({ minRating: on ? undefined : val })} />
                <Stars rating={val} label="" />
                {t("facets.ratingAtLeast", { rating: val })}
                <span className={countCls}>{r.count}</span>
              </label>
            );
          })}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
