"use client";

import { useTranslations } from "next-intl";
import type { CatalogVariant } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/** Color swatches + size pills. Out-of-stock options are crossed out but still selectable (for "notify me"). */
export function VariantPicker({
  variants,
  selected,
  onSelect,
}: {
  variants: CatalogVariant[];
  selected: CatalogVariant;
  onSelect: (v: CatalogVariant) => void;
}) {
  const t = useTranslations("product");
  const tc = useTranslations("common.colors");
  const colors = [...new Map(variants.filter((v) => v.colorKey).map((v) => [v.colorKey!, v.colorHex])).entries()];
  const sizes = [...new Set(variants.filter((v) => v.size).map((v) => v.size!))];
  const pick = (color: string | null, size: string | null) =>
    variants.find((v) => v.colorKey === color && v.size === size) ??
    variants.find((v) => (color ? v.colorKey === color : true) && v.stock > 0) ??
    variants.find((v) => (color ? v.colorKey === color : true));

  return (
    <div className="space-y-4">
      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm">
            {t("color")}: <span className="font-semibold">{tc(selected.colorKey as "aqua")}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map(([key, hex]) => {
              const inStock = variants.some((v) => v.colorKey === key && v.stock > 0);
              const active = selected.colorKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  aria-label={tc(key as "aqua")}
                  onClick={() => {
                    const v = pick(key, selected.size);
                    if (v) onSelect(v);
                  }}
                  className={cn(
                    "relative size-9 rounded-full border-2 transition-transform hover:scale-110",
                    active ? "border-aqua-400" : "border-transparent ring-1 ring-foam-50/30",
                  )}
                >
                  <span className="absolute inset-1 rounded-full" style={{ background: hex ?? undefined }} />
                  {!inStock && <span className="absolute inset-0 m-auto h-0.5 w-full rotate-45 bg-foam-50/80" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm">{t("size")}</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const v = variants.find((x) => x.size === size && (!selected.colorKey || x.colorKey === selected.colorKey));
              const disabled = !v;
              const out = !v || v.stock <= 0;
              const active = selected.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => v && onSelect(v)}
                  className={cn(
                    "min-w-12 rounded-full border px-4 py-2 font-mono text-sm transition-colors disabled:opacity-30",
                    active ? "border-aqua-400 bg-aqua-400 text-abyss-950" : "border-input hover:border-aqua-400",
                    out && !active && "text-muted-foreground line-through",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}
