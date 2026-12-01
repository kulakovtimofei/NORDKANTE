"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, ArrowDown, ArrowUp, Copy, ExternalLink, Loader2, Plus, Save, Trash2, Upload, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { checkSlug, duplicateProduct, saveProduct, uploadMedia } from "@/actions/admin/products";
import { BADGES, LOCALES, MODEL_TYPES, type VariantInput } from "@/lib/admin/types";
import type { AdminOptions } from "@/lib/admin/repo";
import { slugify, type Draft } from "@/lib/admin/defaults";
import { cn } from "@/lib/utils";

const Viewer3D = dynamic(() => import("@/components/product/viewer-3d"), { ssr: false });

const TABS = ["basic", "translations", "pricing", "media", "model", "specs", "variants"] as const;
type Tab = (typeof TABS)[number];
const euro = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(2));
const toCents = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.replace(",", ".")) * 100));

/** Which tab owns an error path (to badge tabs and jump to the first error). */
const tabOf = (path: string): Tab =>
  path.startsWith("translations") ? "translations" : path.startsWith("images") ? "media" : path.startsWith("variants") ? "variants"
  : path.startsWith("specs") ? "specs" : path === "basePrice" || path === "compareAt" ? "pricing" : path === "modelUrl" ? "model" : "basic";

export function ProductEditor({ initial, options }: { initial: Draft; options: AdminOptions }) {
  const t = useTranslations("admin.e");
  const tp = useTranslations("admin.p");
  const tb = useTranslations("common.badges");
  const tc = useTranslations("catalog");
  const router = useRouter();
  const isNew = !initial.id;
  const [p, setP] = useState<Draft>(initial);
  const [tab, setTab] = useState<Tab>("basic");
  const [loc, setLoc] = useState<(typeof LOCALES)[number]>("en");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [saving, startSave] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const dirty = JSON.stringify(p) !== baseline;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setP((d) => ({ ...d, [k]: v }));
  const setTr = (l: (typeof LOCALES)[number], k: keyof Draft["translations"]["en"], v: string | string[]) =>
    setP((d) => {
      const next = { ...d, translations: { ...d.translations, [l]: { ...d.translations[l], [k]: v } } };
      if (l === "en" && k === "name" && !slugTouched) next.slug = slugify(String(v));
      return next;
    });
  const setVariant = (i: number, patch: Partial<VariantInput>) => setP((d) => ({ ...d, variants: d.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  const category = options.categories.find((c) => c.slug === p.categorySlug);
  const errorTabs = new Set(Object.keys(errors).map(tabOf));
  const missing = (l: "de" | "ru") => !p.translations[l].name.trim();
  const discount = p.compareAt && p.compareAt > p.basePrice ? Math.round(((p.compareAt - p.basePrice) / p.compareAt) * 100) : 0;

  const onSave = () =>
    startSave(async () => {
      const r = await saveProduct(p);
      if (r.ok) {
        setBaseline(JSON.stringify(p));
        setErrors({});
        toast.success(t("saved"));
        if (isNew) router.replace(`/admin/products/${r.id}`);
        else router.refresh();
        return;
      }
      setErrors(r.fieldErrors ?? {});
      if (r.fieldErrors) setTab(tabOf(Object.keys(r.fieldErrors)[0]));
      toast.error(r.fieldErrors ? t("errorsTitle") : t("err.generic", { reason: r.error }));
    });

  const upload = async (files: FileList | File[], kind: "image" | "model") => {
    setUploading(true);
    try {
      for (const original of Array.from(files)) {
        let file: File = original;
        if (kind === "image" && file.size > 600_000 && file.type !== "image/avif") {
          const { default: compress } = await import("browser-image-compression");
          file = await compress(file, { maxWidthOrHeight: 2000, maxSizeMB: 1.5, useWebWorker: true });
        }
        const fd = new FormData();
        fd.set("file", file, original.name);
        fd.set("kind", kind);
        const r = await uploadMedia(fd);
        if (!r.ok) {
          toast.error(r.error === "PREVIEW" ? t("err.previewUpload") : t("f.uploadError", { reason: r.error }));
          continue;
        }
        if (kind === "model") set("modelUrl", r.url);
        else {
          const name = p.translations;
          setP((d) => ({ ...d, images: [...d.images, { url: r.url, alt: { en: name.en.name, de: name.de.name, ru: name.ru.name } }] }));
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const [gen, setGen] = useState({ colors: "", sizes: "" });
  const generate = () => {
    const colors = gen.colors.split(",").map((c) => c.trim()).filter(Boolean).map((c) => {
      const [key, hex] = c.split(":").map((x) => x.trim());
      return { key: key || null, hex: /^#[0-9a-f]{6}$/i.test(hex ?? "") ? hex : null };
    });
    const sizes = gen.sizes.split(",").map((s) => s.trim()).filter(Boolean);
    const cs = colors.length ? colors : [{ key: null, hex: null }];
    const ss = sizes.length ? sizes : [null];
    const prefix = (p.slug || "NK").split("-").map((x) => x[0]).join("").toUpperCase();
    const created: VariantInput[] = [];
    for (const c of cs) for (const s of ss) {
      if (p.variants.some((v) => v.colorKey === c.key && v.size === s)) continue;
      created.push({ sku: ["NK", prefix, c.key?.slice(0, 3).toUpperCase(), s?.replace(/[^A-Za-z0-9]/g, "").toUpperCase()].filter(Boolean).join("-") + `-${String(p.variants.length + created.length + 1).padStart(2, "0")}`, colorKey: c.key, colorHex: c.hex, size: s, priceOverride: null, stock: 0, lowStockThreshold: 3, active: true });
    }
    setP((d) => ({ ...d, variants: [...d.variants.filter((v) => v.sku || v.colorKey || v.size), ...created] }));
  };

  const input = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm aria-invalid:border-destructive";
  const label = "mb-1 block text-sm font-medium";
  const errText = (path: string, key: string) => errors[path] && <p className="mt-1 text-xs text-destructive">{t(key as "f.enRequired")}</p>;

  const specKeys = useMemo(() => {
    const suggested = category?.specSchema.map((s) => s.key) ?? [];
    return [...new Set([...suggested, ...Object.keys(p.specs)])];
  }, [category, p.specs]);
  const [newSpec, setNewSpec] = useState("");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase">{isNew ? t("titleNew") : t("titleEdit")}</h1>
        {dirty && <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs text-amber-700 dark:text-amber-400" role="status">{t("unsaved")}</span>}
        {!isNew && (
          <>
            <Button variant="outline" size="sm" asChild><Link href={`/product/${p.slug}`} target="_blank"><ExternalLink />{t("preview")}</Link></Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const r = await duplicateProduct({ id: p.id });
                if (r.ok) {
                  toast.success(t("duplicated"));
                  router.push(`/admin/products/${r.id}`);
                }
              }}
            >
              <Copy />{t("duplicate")}
            </Button>
          </>
        )}
        <Button onClick={onSave} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />}{saving ? t("saving") : t("save")}</Button>
      </div>

      {Object.keys(errors).length > 0 && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"><AlertCircle className="size-4 text-destructive" />{t("errorsTitle")}</p>
      )}

      <div role="tablist" aria-label={t("titleEdit")} className="flex flex-wrap gap-1 border-b border-border">
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={cn("relative -mb-px border-b-2 px-3 py-2 text-sm font-medium", tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t(`tabs.${k}`)}
            {errorTabs.has(k) && <span className="ml-1.5 inline-block size-2 rounded-full bg-destructive" aria-hidden="true" />}
            {k === "translations" && (missing("de") || missing("ru")) && <span className="ml-1.5 inline-block size-2 rounded-full bg-amber-500" aria-hidden="true" />}
          </button>
        ))}
      </div>

      <section id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="rounded-xl border border-border bg-card p-5">
        {tab === "basic" && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="slug" className={label}>{t("f.slug")}</label>
              <input
                id="slug"
                className={cn(input, "font-mono")}
                value={p.slug}
                aria-invalid={!!errors.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
                onBlur={async () => {
                  if (!p.slug) return;
                  const r = await checkSlug({ slug: p.slug, id: p.id });
                  setErrors((er) => ({ ...er, slug: r.taken ? "slugTaken" : "" }));
                }}
              />
              <p className="mt-1 text-xs text-muted-foreground">{t("f.slugHint")}</p>
              {errors.slug === "slugTaken" ? errText("slug", "f.slugTaken") : errText("slug", "err.slug")}
            </div>
            <div>
              <label htmlFor="brand" className={label}>{t("f.brand")}</label>
              <select id="brand" className={input} value={p.brandSlug ?? ""} onChange={(e) => set("brandSlug", e.target.value || null)}>
                <option value="">{t("f.none")}</option>
                {options.brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="category" className={label}>{t("f.category")}</label>
              <select id="category" className={input} value={p.categorySlug ?? ""} onChange={(e) => set("categorySlug", e.target.value || null)}>
                <option value="">{t("f.none")}</option>
                {options.categories.filter((c) => !c.parentSlug).map((root) => (
                  <optgroup key={root.slug} label={root.name}>
                    {options.categories.filter((c) => c.parentSlug === root.slug).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status" className={label}>{t("f.status")}</label>
              <select id="status" className={input} value={p.status} onChange={(e) => set("status", e.target.value as Draft["status"])}>
                <option value="draft">{tp("status.draft")}</option>
                <option value="active">{tp("status.active")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="weight" className={label}>{t("f.weight")}</label>
              <input id="weight" type="number" min={0} className={input} value={p.weightG ?? ""} onChange={(e) => set("weightG", e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value))))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} />{t("f.featured")}
            </label>
            <fieldset className="flex flex-wrap items-center gap-3 text-sm">
              <legend className={label}>{t("f.badges")}</legend>
              {BADGES.map((b) => (
                <label key={b} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={p.badges.includes(b)} onChange={(e) => set("badges", e.target.checked ? [...p.badges, b] : p.badges.filter((x) => x !== b))} />
                  {tb(b)}
                </label>
              ))}
            </fieldset>
          </div>
        )}

        {tab === "translations" && (
          <div className="space-y-4">
            <div role="tablist" aria-label={t("tabs.translations")} className="inline-flex rounded-lg border border-border p-0.5">
              {LOCALES.map((l) => (
                <button key={l} role="tab" type="button" aria-selected={loc === l} onClick={() => setLoc(l)} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs uppercase", loc === l ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                  {l}
                  {l !== "en" && missing(l) && <span className="rounded bg-amber-500/20 px-1 text-[10px] normal-case text-amber-700 dark:text-amber-400">{t("f.missingBadge")}</span>}
                </button>
              ))}
            </div>
            <div className="grid gap-4">
              <div>
                <label htmlFor={`name-${loc}`} className={label}>{t("f.name")} ({loc.toUpperCase()})</label>
                <input id={`name-${loc}`} className={input} value={p.translations[loc].name} aria-invalid={!!errors[`translations.${loc}.name`]} onChange={(e) => setTr(loc, "name", e.target.value)} />
                {errText(`translations.${loc}.name`, "f.enRequired")}
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <label htmlFor={`desc-${loc}`} className={label}>{t("f.description")}</label>
                  <textarea id={`desc-${loc}`} rows={8} className={cn(input, "h-auto py-2")} value={p.translations[loc].description} onChange={(e) => setTr(loc, "description", e.target.value)} />
                </div>
                <div>
                  <p className={label}>{t("f.preview")}</p>
                  <div className="h-[calc(100%-1.75rem)] min-h-40 overflow-auto rounded-lg border border-dashed border-border p-3 text-sm whitespace-pre-wrap">{p.translations[loc].description}</div>
                </div>
              </div>
              <div>
                <label htmlFor={`feat-${loc}`} className={label}>{t("f.features")}</label>
                <textarea id={`feat-${loc}`} rows={4} className={cn(input, "h-auto py-2")} value={p.translations[loc].features.join("\n")} onChange={(e) => setTr(loc, "features", e.target.value.split("\n").map((x) => x.trimStart()).filter((x, i, a) => x || i === a.length - 1))} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor={`seot-${loc}`} className={label}>{t("f.seoTitle")} <span className="font-mono text-xs text-muted-foreground">{p.translations[loc].seoTitle.length}/70</span></label>
                  <input id={`seot-${loc}`} maxLength={70} className={input} value={p.translations[loc].seoTitle} onChange={(e) => setTr(loc, "seoTitle", e.target.value)} />
                </div>
                <div>
                  <label htmlFor={`seod-${loc}`} className={label}>{t("f.seoDescription")} <span className="font-mono text-xs text-muted-foreground">{p.translations[loc].seoDescription.length}/170</span></label>
                  <input id={`seod-${loc}`} maxLength={170} className={input} value={p.translations[loc].seoDescription} onChange={(e) => setTr(loc, "seoDescription", e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "pricing" && (
          <div className="grid max-w-2xl gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="price" className={label}>{t("f.basePrice")}</label>
              <input id="price" inputMode="decimal" className={cn(input, "font-mono")} defaultValue={euro(p.basePrice)} onChange={(e) => set("basePrice", toCents(e.target.value) ?? 0)} />
            </div>
            <div>
              <label htmlFor="compare" className={label}>{t("f.compareAt")}</label>
              <input id="compare" inputMode="decimal" aria-invalid={!!errors.compareAt} className={cn(input, "font-mono")} defaultValue={euro(p.compareAt)} onChange={(e) => set("compareAt", toCents(e.target.value))} />
              {errText("compareAt", "f.compareAtError")}
              {discount > 0 && <p className="mt-1 text-xs text-primary">{t("f.discount", { percent: discount })}</p>}
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-4">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files.length) upload(e.dataTransfer.files, "image");
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-8 text-center text-sm text-muted-foreground hover:border-primary"
            >
              {uploading ? <Loader2 className="size-6 animate-spin" /> : <Upload className="size-6" />}
              {uploading ? t("f.uploading") : t("f.dropImages")}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => e.target.files && upload(e.target.files, "image")} />
            </label>
            <UrlAdder label={t("f.imageUrl")} button={t("f.addUrl")} onAdd={(url) => setP((d) => ({ ...d, images: [...d.images, { url, alt: { en: d.translations.en.name, de: d.translations.de.name, ru: d.translations.ru.name } }] }))} />
            <ul className="space-y-3">
              {p.images.map((im, i) => (
                <li
                  key={im.url.slice(0, 80) + i}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const from = Number(e.dataTransfer.getData("text/plain"));
                    if (Number.isNaN(from) || from === i) return;
                    setP((d) => {
                      const imgs = [...d.images];
                      const [m] = imgs.splice(from, 1);
                      imgs.splice(i, 0, m);
                      return { ...d, images: imgs };
                    });
                  }}
                  className={cn("flex flex-wrap items-start gap-3 rounded-lg border p-3", errors[`images.${i}.url`] ? "border-destructive" : "border-border")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.url} alt="" className="size-20 rounded-md object-cover" />
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3">
                    {LOCALES.map((l) => (
                      <div key={l}>
                        <label htmlFor={`alt-${i}-${l}`} className="text-xs text-muted-foreground">{t("f.alt", { locale: l.toUpperCase() })}</label>
                        <input id={`alt-${i}-${l}`} className={cn(input, "h-8")} value={im.alt[l]} onChange={(e) => setP((d) => ({ ...d, images: d.images.map((x, j) => (j === i ? { ...x, alt: { ...x.alt, [l]: e.target.value } } : x)) }))} />
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <button type="button" disabled={i === 0} aria-label={t("f.moveUp")} className="rounded p-1.5 hover:bg-secondary disabled:opacity-30" onClick={() => setP((d) => { const a = [...d.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { ...d, images: a }; })}><ArrowUp className="size-4" /></button>
                    <button type="button" disabled={i === p.images.length - 1} aria-label={t("f.moveDown")} className="rounded p-1.5 hover:bg-secondary disabled:opacity-30" onClick={() => setP((d) => { const a = [...d.images]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { ...d, images: a }; })}><ArrowDown className="size-4" /></button>
                    <button type="button" aria-label={t("f.remove")} className="rounded p-1.5 text-destructive hover:bg-destructive/10" onClick={() => setP((d) => ({ ...d, images: d.images.filter((_, j) => j !== i) }))}><Trash2 className="size-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "model" && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="space-y-4">
              <div>
                <label htmlFor="model" className={label}>{t("f.model3d")}</label>
                <select id="model" className={input} value={p.model3d} onChange={(e) => set("model3d", e.target.value as Draft["model3d"])}>
                  {MODEL_TYPES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <p className={label}>{t("f.modelUpload")}</p>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-input px-4 py-2 text-sm hover:bg-secondary focus-within:ring-2 focus-within:ring-ring">
                  {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                  {uploading ? t("f.uploading") : ".glb"}
                  <input type="file" accept=".glb,model/gltf-binary" className="sr-only" onChange={(e) => e.target.files && upload(e.target.files, "model")} />
                </label>
              </div>
              <div>
                <label htmlFor="modelUrl" className={label}>{t("f.modelUrl")}</label>
                <input id="modelUrl" className={cn(input, "font-mono")} value={p.modelUrl ?? ""} aria-invalid={!!errors.modelUrl} onChange={(e) => set("modelUrl", e.target.value || null)} />
              </div>
              <Button variant="outline" onClick={() => setShowPreview((s) => !s)}>{t("f.modelPreview")}</Button>
            </div>
            <div className="aspect-square overflow-hidden rounded-xl bg-[#061619]">
              {showPreview && (p.model3d !== "none" || p.modelUrl) && (
                <Viewer3D type={p.model3d} modelUrl={p.modelUrl} color={p.variants.find((v) => v.colorHex)?.colorHex ?? null} name={p.translations.en.name || p.slug} />
              )}
            </div>
          </div>
        )}

        {tab === "specs" && (
          <div className="max-w-2xl space-y-3">
            {category && category.specSchema.length > 0 && <p className="text-xs text-muted-foreground">{t("f.categorySpecs")}: {category.specSchema.map((s) => s.key).join(", ")}</p>}
            {specKeys.map((k) => {
              const field = category?.specSchema.find((s) => s.key === k);
              const val = p.specs[k];
              return (
                <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] items-center gap-2">
                  <label htmlFor={`spec-${k}`} className="truncate text-sm">
                    {tc.has(`specs.${k}`) ? tc(`specs.${k}` as "specs.action") : k} <span className="font-mono text-xs text-muted-foreground">{k}{field?.unit ? ` · ${field.unit}` : ""}</span>
                  </label>
                  {field?.type === "enum" && field.options ? (
                    <select id={`spec-${k}`} className={input} value={String(val ?? "")} onChange={(e) => set("specs", { ...p.specs, [k]: e.target.value })}>
                      <option value="">—</option>
                      {field.options.map((o) => <option key={o} value={o}>{tc.has(`specValues.${k}.${o}`) ? tc(`specValues.${k}.${o}` as "specValues.action.fast") : o}</option>)}
                    </select>
                  ) : (
                    <input
                      id={`spec-${k}`}
                      className={cn(input, "font-mono")}
                      inputMode={field?.type === "number" ? "decimal" : undefined}
                      value={val === undefined ? "" : String(val)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = Number(raw.replace(",", "."));
                        set("specs", { ...p.specs, [k]: field?.type === "number" && raw !== "" && Number.isFinite(num) ? num : raw });
                      }}
                    />
                  )}
                  <button type="button" aria-label={t("f.remove")} className="rounded p-1.5 text-muted-foreground hover:text-destructive" onClick={() => { const s = { ...p.specs }; delete s[k]; set("specs", s); }}><Trash2 className="size-4" /></button>
                </div>
              );
            })}
            <div className="flex gap-2">
              <input aria-label={t("f.specKey")} placeholder={t("f.specKey")} className={cn(input, "max-w-60 font-mono")} value={newSpec} onChange={(e) => setNewSpec(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))} />
              <Button variant="outline" onClick={() => { if (newSpec) { set("specs", { ...p.specs, [newSpec]: "" }); setNewSpec(""); } }}><Plus />{t("f.addSpec")}</Button>
            </div>
          </div>
        )}

        {tab === "variants" && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">{t("f.variants.stockNote")}</p>
            {errors.variants && <p className="text-sm text-destructive">{errors.variants === "duplicateSku" ? t("f.variants.duplicateSku") : t("f.variants.min")}</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    {["color", "colorKey", "size", "sku", "price", "stock", "threshold", "active"].map((h) => <th key={h} scope="col" className="px-1.5 py-2 font-medium">{t(`f.variants.${h}` as "f.variants.color")}</th>)}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {p.variants.map((v, i) => (
                    <tr key={v.id ?? `new-${i}`} className="border-t border-border">
                      <td className="px-1.5 py-1.5"><input type="color" aria-label={`${t("f.variants.color")} ${i + 1}`} value={v.colorHex ?? "#6fd3c8"} onChange={(e) => setVariant(i, { colorHex: e.target.value.toUpperCase() })} className="h-9 w-10 rounded border border-input" /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.colorKey")} ${i + 1}`} className={cn(input, "w-24")} value={v.colorKey ?? ""} onChange={(e) => setVariant(i, { colorKey: e.target.value.trim() || null })} /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.size")} ${i + 1}`} className={cn(input, "w-24")} value={v.size ?? ""} onChange={(e) => setVariant(i, { size: e.target.value.trim() || null })} /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.sku")} ${i + 1}`} aria-invalid={!!errors[`variants.${i}.sku`]} className={cn(input, "w-44 font-mono")} value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value.toUpperCase() })} /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.price")} ${i + 1}`} inputMode="decimal" className={cn(input, "w-24 font-mono")} defaultValue={euro(v.priceOverride)} onChange={(e) => setVariant(i, { priceOverride: toCents(e.target.value) })} /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.stock")} ${i + 1}`} type="number" min={0} className={cn(input, "w-20 font-mono")} value={v.stock} onChange={(e) => setVariant(i, { stock: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></td>
                      <td className="px-1.5"><input aria-label={`${t("f.variants.threshold")} ${i + 1}`} type="number" min={0} className={cn(input, "w-16 font-mono")} value={v.lowStockThreshold} onChange={(e) => setVariant(i, { lowStockThreshold: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></td>
                      <td className="px-1.5 text-center"><input type="checkbox" aria-label={`${t("f.variants.active")} ${i + 1}`} checked={v.active} onChange={(e) => setVariant(i, { active: e.target.checked })} /></td>
                      <td className="px-1.5"><button type="button" aria-label={t("f.remove")} disabled={p.variants.length === 1} className="rounded p-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-30" onClick={() => setP((d) => ({ ...d, variants: d.variants.filter((_, j) => j !== i) }))}><Trash2 className="size-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button variant="outline" onClick={() => setP((d) => ({ ...d, variants: [...d.variants, { sku: "", colorKey: null, colorHex: null, size: null, priceOverride: null, stock: 0, lowStockThreshold: 3, active: true }] }))}><Plus />{t("f.variants.add")}</Button>
            <div className="grid gap-3 rounded-lg border border-dashed border-border p-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <div><label htmlFor="gen-colors" className={label}>{t("f.variants.colors")}</label><input id="gen-colors" className={cn(input, "font-mono")} placeholder="aqua:#6FD3C8, slate:#3B4A4F" value={gen.colors} onChange={(e) => setGen({ ...gen, colors: e.target.value })} /></div>
              <div><label htmlFor="gen-sizes" className={label}>{t("f.variants.sizes")}</label><input id="gen-sizes" className={cn(input, "font-mono")} placeholder="S, M, L" value={gen.sizes} onChange={(e) => setGen({ ...gen, sizes: e.target.value })} /></div>
              <Button variant="outline" onClick={generate}><Wand2 />{t("f.variants.generate")}</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function UrlAdder({ label, button, onAdd }: { label: string; button: string; onAdd: (url: string) => void }) {
  const [url, setUrl] = useState("");
  return (
    <div className="flex gap-2">
      <input aria-label={label} placeholder={label} value={url} onChange={(e) => setUrl(e.target.value)} className="h-10 flex-1 rounded-lg border border-input bg-card px-3 font-mono text-sm" />
      <Button variant="outline" disabled={!/^(https:\/\/|\/)\S+$/.test(url)} onClick={() => { onAdd(url); setUrl(""); }}>{button}</Button>
    </div>
  );
}
