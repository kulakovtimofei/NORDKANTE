"use client";

import { useState, useTransition } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/format/money";
import {
  deleteBrand, deleteCategory, deletePromo, moderateReview, reorderCategories, saveBrand, saveCategory, savePromo, saveSettings, setCustomerRole,
} from "@/actions/admin/ops";
import type { BrandRow, CategoryRow, CustomerRow, PromoRow, ReviewRow, SettingsData } from "@/lib/admin/ops";
import { cn } from "@/lib/utils";

const input = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm";
const labelCls = "mb-1 block text-sm font-medium";
const LOCALES = ["en", "de", "ru"] as const;

function useAction() {
  const t = useTranslations("admin");
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void, errNs?: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(t("common.saved"));
        after?.();
        router.refresh();
      } else {
        const key = errNs ? `${errNs}.errors.${r.error}` : "";
        toast.error(errNs && t.has(key) ? t(key as "common.save") : t("common.error", { reason: r.error ?? "" }));
      }
    });
  return { pending, run };
}

const Head = ({ title, onNew, newLabel }: { title: string; onNew?: () => void; newLabel?: string }) => (
  <div className="flex flex-wrap items-center gap-3">
    <h1 className="mr-auto font-display text-3xl uppercase">{title}</h1>
    {onNew && <Button onClick={onNew}><Plus />{newLabel}</Button>}
  </div>
);

/* ═════════ Categories ═════════ */
type CatDraft = Omit<CategoryRow, "products" | "id"> & { id?: string };
export function CategoriesView({ rows: serverRows }: { rows: CategoryRow[] }) {
  const t = useTranslations("admin");
  // Server data is the source of truth; only an optimistic sort order is kept locally.
  const [order, setOrder] = useState<Record<string, number>>({});
  const rows = serverRows.map((r) => (order[r.id] ? { ...r, sortOrder: order[r.id] } : r)).sort((a, b) => a.sortOrder - b.sortOrder);
  const [edit, setEdit] = useState<CatDraft | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const { pending, run } = useAction();
  const roots = rows.filter((r) => !r.parentSlug);
  const ordered = roots.flatMap((r) => [r, ...rows.filter((c) => c.parentSlug === r.slug)]);
  const move = (id: string, dir: -1 | 1) => {
    const c = rows.find((x) => x.id === id)!;
    const siblings = rows.filter((x) => x.parentSlug === c.parentSlug).sort((a, b) => a.sortOrder - b.sortOrder);
    const i = siblings.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= siblings.length) return;
    [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
    persist(siblings.map((s) => s.id));
  };
  const persist = (ids: string[]) => {
    setOrder((o) => ({ ...o, ...Object.fromEntries(ids.map((id, i) => [id, i + 1])) }));
    run(() => reorderCategories({ ids }));
  };
  const empty: CatDraft = { slug: "", parentSlug: null, sortOrder: rows.length + 1, name: { en: "", de: "", ru: "" }, description: { en: "", de: "", ru: "" }, imageUrl: null, isActive: true };
  return (
    <div className="space-y-4">
      <Head title={t("nav.categories")} onNew={() => setEdit(empty)} newLabel={t("common.new")} />
      <p className="text-sm text-muted-foreground">{t("cat.dragHint")}</p>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {ordered.map((c) => (
          <li
            key={c.id}
            draggable
            onDragStart={() => setDrag(c.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              const from = rows.find((x) => x.id === drag);
              if (!from || from.parentSlug !== c.parentSlug || from.id === c.id) return;
              const sib = rows.filter((x) => x.parentSlug === c.parentSlug).sort((a, b) => a.sortOrder - b.sortOrder).map((x) => x.id).filter((x) => x !== from.id);
              sib.splice(sib.indexOf(c.id), 0, from.id);
              persist(sib);
            }}
            className={cn("flex items-center gap-3 px-3 py-2 text-sm", c.parentSlug && "pl-10", !c.isActive && "opacity-50")}
          >
            <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-9 rounded object-cover" /> : <span className="size-9 rounded bg-secondary" />}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{c.name.en} <span className="font-mono text-xs text-muted-foreground">/{c.slug}</span></p>
              <p className="text-xs text-muted-foreground">{c.name.de || "—"} · {c.name.ru || "—"}</p>
            </div>
            <span className="text-xs text-muted-foreground">{t("cat.products")}: {c.products}</span>
            <button type="button" aria-label={t("cat.moveUp", { name: c.name.en })} onClick={() => move(c.id, -1)} className="rounded p-1 hover:bg-secondary"><ArrowUp className="size-4" /></button>
            <button type="button" aria-label={t("cat.moveDown", { name: c.name.en })} onClick={() => move(c.id, 1)} className="rounded p-1 hover:bg-secondary"><ArrowDown className="size-4" /></button>
            <button type="button" aria-label={`${t("common.edit")} ${c.name.en}`} onClick={() => setEdit({ ...c })} className="rounded p-1 hover:bg-secondary"><Pencil className="size-4" /></button>
            <button type="button" aria-label={`${t("common.delete")} ${c.name.en}`} disabled={pending} onClick={() => window.confirm(t("common.confirmDelete")) && run(() => deleteCategory({ id: c.id }), undefined, "cat")} className="rounded p-1 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent closeLabel={t("common.close")} className="max-w-2xl">
          {edit && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveCategory(edit), () => setEdit(null), "cat"); }}>
              <DialogTitle className="text-lg font-semibold">{edit.id ? t("common.edit") : t("common.new")} · {t("nav.categories")}</DialogTitle>
              <DialogDescription className="sr-only">{t("nav.categories")}</DialogDescription>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="c-slug" className={labelCls}>{t("cat.slug")}</label><input id="c-slug" required className={cn(input, "font-mono")} value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value.toLowerCase() })} /></div>
                <div>
                  <label htmlFor="c-parent" className={labelCls}>{t("cat.parent")}</label>
                  <select id="c-parent" className={input} value={edit.parentSlug ?? ""} onChange={(e) => setEdit({ ...edit, parentSlug: e.target.value || null })}>
                    <option value="">{t("cat.root")}</option>
                    {roots.filter((r) => r.slug !== edit.slug).map((r) => <option key={r.slug} value={r.slug}>{r.name.en}</option>)}
                  </select>
                </div>
              </div>
              {LOCALES.map((l) => (
                <div key={l} className="grid gap-3 sm:grid-cols-2">
                  <div><label htmlFor={`c-n-${l}`} className={labelCls}>{t("cat.name", { locale: l.toUpperCase() })}</label><input id={`c-n-${l}`} required={l === "en"} className={input} value={edit.name[l]} onChange={(e) => setEdit({ ...edit, name: { ...edit.name, [l]: e.target.value } })} /></div>
                  <div><label htmlFor={`c-d-${l}`} className={labelCls}>{t("cat.description", { locale: l.toUpperCase() })}</label><input id={`c-d-${l}`} className={input} value={edit.description[l]} onChange={(e) => setEdit({ ...edit, description: { ...edit.description, [l]: e.target.value } })} /></div>
                </div>
              ))}
              <div><label htmlFor="c-img" className={labelCls}>{t("cat.image")}</label><input id="c-img" className={cn(input, "font-mono")} value={edit.imageUrl ?? ""} onChange={(e) => setEdit({ ...edit, imageUrl: e.target.value || null })} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />{t("common.active")}</label>
              <Button type="submit" disabled={pending}>{t("common.save")}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ═════════ Brands ═════════ */
type BrandDraft = Omit<BrandRow, "products" | "id"> & { id?: string };
export function BrandsView({ rows }: { rows: BrandRow[] }) {
  const t = useTranslations("admin");
  const [edit, setEdit] = useState<BrandDraft | null>(null);
  const { pending, run } = useAction();
  return (
    <div className="space-y-4">
      <Head title={t("nav.brands")} onNew={() => setEdit({ slug: "", name: "", logoUrl: null, isActive: true })} newLabel={t("common.new")} />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((b) => (
          <li key={b.id} className={cn("flex items-center gap-3 rounded-xl border border-border bg-card p-4", !b.isActive && "opacity-50")}>
            <div className="min-w-0 flex-1"><p className="font-display text-xl uppercase">{b.name}</p><p className="font-mono text-xs text-muted-foreground">/{b.slug} · {t("cat.products")}: {b.products}</p></div>
            <button type="button" aria-label={`${t("common.edit")} ${b.name}`} onClick={() => setEdit({ ...b })} className="rounded p-1.5 hover:bg-secondary"><Pencil className="size-4" /></button>
            <button type="button" aria-label={`${t("common.delete")} ${b.name}`} disabled={pending} onClick={() => window.confirm(t("common.confirmDelete")) && run(() => deleteBrand({ id: b.id }))} className="rounded p-1.5 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent closeLabel={t("common.close")} className="max-w-md">
          {edit && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveBrand(edit), () => setEdit(null)); }}>
              <DialogTitle className="text-lg font-semibold">{edit.id ? t("common.edit") : t("common.new")} · {t("nav.brands")}</DialogTitle>
              <DialogDescription className="sr-only">{t("nav.brands")}</DialogDescription>
              <div><label htmlFor="b-name" className={labelCls}>{t("brand.name")}</label><input id="b-name" required className={input} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} /></div>
              <div><label htmlFor="b-slug" className={labelCls}>{t("cat.slug")}</label><input id="b-slug" required className={cn(input, "font-mono")} value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value.toLowerCase() })} /></div>
              <div><label htmlFor="b-logo" className={labelCls}>{t("brand.logo")}</label><input id="b-logo" className={cn(input, "font-mono")} value={edit.logoUrl ?? ""} onChange={(e) => setEdit({ ...edit, logoUrl: e.target.value || null })} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />{t("common.active")}</label>
              <Button type="submit" disabled={pending}>{t("common.save")}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ═════════ Customers ═════════ */
export function CustomersView({ rows, preview, selfId }: { rows: CustomerRow[]; preview: boolean; selfId: string | null }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const fmt = useFormatter();
  const [q, setQ] = useState("");
  const { pending, run } = useAction();
  const shown = rows.filter((r) => !q || r.email.toLowerCase().includes(q.toLowerCase()) || (r.name ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <Head title={t("nav.customers")} />
      {preview && <p className="text-sm text-muted-foreground">{t("cust.previewNote")}</p>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("common.search")} aria-label={t("common.search")} className="h-9 w-full max-w-sm rounded-lg border border-input bg-card px-3 text-sm" />
      {shown.length === 0 ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">{t("common.none")}</p> : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground"><tr>{[t("cust.email"), t("cust.name"), t("cust.orders"), t("cust.spent"), t("cust.since"), t("cust.role")].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {shown.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2"><Link href={`/admin/customers/${encodeURIComponent(c.id)}`} className="text-primary hover:underline">{c.email}</Link></td>
                  <td className="px-3 py-2">{c.name ?? "—"}</td>
                  <td className="px-3 py-2 font-mono">{c.orders}</td>
                  <td className="px-3 py-2 font-mono">{formatMoney(c.spent, { locale, currency: "EUR", usdRate: 1 })}</td>
                  <td className="px-3 py-2 text-xs">{fmt.dateTime(new Date(c.createdAt), { dateStyle: "medium" })}</td>
                  <td className="px-3 py-2">
                    <span className={cn("mr-2 rounded-full px-2 py-0.5 text-xs", c.role === "admin" ? "bg-primary/15 text-primary" : "bg-secondary")}>{t(`cust.roles.${c.role}`)}</span>
                    {!preview && c.id !== selfId && (
                      <Button size="sm" variant="outline" disabled={pending} onClick={() => window.confirm(t("cust.confirmRole", { email: c.email })) && run(() => setCustomerRole({ userId: c.id, role: c.role === "admin" ? "customer" : "admin" }), undefined, "cust")}>
                        {c.role === "admin" ? t("cust.demote") : t("cust.promote")}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ═════════ Promo codes ═════════ */
type PromoDraft = Omit<PromoRow, "id" | "usedCount"> & { id?: string };
const toLocalInput = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
export function PromosView({ rows }: { rows: PromoRow[] }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const fmt = useFormatter();
  const [edit, setEdit] = useState<PromoDraft | null>(null);
  const { pending, run } = useAction();
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const val = (p: PromoRow) => (p.type === "percent" ? `${p.value}%` : p.type === "fixed" ? m(p.value) : "—");
  return (
    <div className="space-y-4">
      <Head title={t("nav.promo")} onNew={() => setEdit({ code: "", type: "percent", value: 10, minOrderAmount: 0, startsAt: null, endsAt: null, usageLimit: null, isActive: true })} newLabel={t("common.new")} />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border bg-secondary/50 text-muted-foreground"><tr>{[t("promo.code"), t("promo.type"), t("promo.value"), t("promo.min"), t("promo.ends"), t("promo.used"), t("inv.status"), ""].map((h, i) => <th key={i} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2 font-mono font-semibold">{p.code}</td>
                <td className="px-3 py-2">{t(`promo.types.${p.type}`)}</td>
                <td className="px-3 py-2 font-mono">{val(p)}</td>
                <td className="px-3 py-2 font-mono">{p.minOrderAmount ? m(p.minOrderAmount) : "—"}</td>
                <td className="px-3 py-2 text-xs">{p.endsAt ? fmt.dateTime(new Date(p.endsAt), { dateStyle: "short" }) : "—"}</td>
                <td className="px-3 py-2 font-mono">{p.usedCount}{p.usageLimit ? ` / ${p.usageLimit}` : ""}</td>
                <td className="px-3 py-2"><span className={cn("rounded-full px-2 py-0.5 text-xs", p.isActive ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground")}>{p.isActive ? t("common.active") : t("common.inactive")}</span></td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button type="button" aria-label={`${t("common.edit")} ${p.code}`} onClick={() => setEdit({ ...p })} className="rounded p-1.5 hover:bg-secondary"><Pencil className="size-4" /></button>
                  <button type="button" aria-label={`${t("common.delete")} ${p.code}`} disabled={pending} onClick={() => window.confirm(t("common.confirmDelete")) && run(() => deletePromo({ id: p.id }))} className="rounded p-1.5 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent closeLabel={t("common.close")} className="max-w-lg">
          {edit && (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => savePromo(edit), () => setEdit(null), "promo"); }}>
              <DialogTitle className="text-lg font-semibold sm:col-span-2">{edit.id ? t("common.edit") : t("common.new")} · {t("nav.promo")}</DialogTitle>
              <DialogDescription className="sr-only">{t("nav.promo")}</DialogDescription>
              <div><label htmlFor="p-code" className={labelCls}>{t("promo.code")}</label><input id="p-code" required className={cn(input, "font-mono uppercase")} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} /></div>
              <div>
                <label htmlFor="p-type" className={labelCls}>{t("promo.type")}</label>
                <select id="p-type" className={input} value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as PromoDraft["type"] })}>
                  {(["percent", "fixed", "free_shipping"] as const).map((x) => <option key={x} value={x}>{t(`promo.types.${x}`)}</option>)}
                </select>
              </div>
              {edit.type !== "free_shipping" && (
                <div>
                  <label htmlFor="p-val" className={labelCls}>{t("promo.value")}</label>
                  <input id="p-val" type="number" min={0} step={edit.type === "percent" ? 1 : 0.01} className={input} defaultValue={edit.type === "percent" ? edit.value : edit.value / 100} onChange={(e) => setEdit({ ...edit, value: edit.type === "percent" ? Math.round(Number(e.target.value)) : Math.round(Number(e.target.value) * 100) })} />
                  <p className="mt-1 text-xs text-muted-foreground">{t("promo.valueHint")}</p>
                </div>
              )}
              <div><label htmlFor="p-min" className={labelCls}>{t("promo.min")}</label><input id="p-min" type="number" min={0} step={0.01} className={input} defaultValue={edit.minOrderAmount / 100} onChange={(e) => setEdit({ ...edit, minOrderAmount: Math.round(Number(e.target.value) * 100) })} /></div>
              <div><label htmlFor="p-start" className={labelCls}>{t("promo.starts")}</label><input id="p-start" type="datetime-local" className={input} defaultValue={toLocalInput(edit.startsAt)} onChange={(e) => setEdit({ ...edit, startsAt: fromLocalInput(e.target.value) })} /></div>
              <div><label htmlFor="p-end" className={labelCls}>{t("promo.ends")}</label><input id="p-end" type="datetime-local" className={input} defaultValue={toLocalInput(edit.endsAt)} onChange={(e) => setEdit({ ...edit, endsAt: fromLocalInput(e.target.value) })} /></div>
              <div><label htmlFor="p-lim" className={labelCls}>{t("promo.limit")}</label><input id="p-lim" type="number" min={1} className={input} value={edit.usageLimit ?? ""} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value ? Math.round(Number(e.target.value)) : null })} /></div>
              <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />{t("common.active")}</label>
              <Button type="submit" disabled={pending} className="sm:col-span-2 sm:justify-self-start">{t("common.save")}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ═════════ Reviews ═════════ */
export function ReviewsView({ rows }: { rows: ReviewRow[] }) {
  const t = useTranslations("admin");
  const fmt = useFormatter();
  const [tab, setTab] = useState<"pending" | "approved" | "all">("pending");
  const { pending, run } = useAction();
  const shown = rows.filter((r) => tab === "all" || (tab === "pending" ? !r.isApproved : r.isApproved));
  return (
    <div className="space-y-4">
      <Head title={t("nav.reviews")} />
      <div role="tablist" className="inline-flex rounded-lg border border-border bg-card p-0.5 text-sm">
        {(["pending", "approved", "all"] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-md px-3 py-1", tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
            {t(`rev.${k}`)} <span className="font-mono text-xs">({rows.filter((r) => k === "all" || (k === "pending" ? !r.isApproved : r.isApproved)).length})</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">{t("common.none")}</p> : (
        <ul className="space-y-3">
          {shown.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="flex" aria-label={`${t("rev.rating")}: ${r.rating}/5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= r.rating ? "fill-amber-400 text-amber-400" : "text-border")} aria-hidden="true" />)}</span>
                <span className="font-medium">{r.author}</span>
                <span className="text-muted-foreground">· {r.product} · {r.locale.toUpperCase()} · {fmt.dateTime(new Date(r.createdAt), { dateStyle: "medium" })}</span>
                <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs", r.isApproved ? "bg-primary/15 text-primary" : "bg-amber-500/15 text-amber-700 dark:text-amber-400")}>{r.isApproved ? t("rev.approved") : t("rev.pending")}</span>
              </div>
              {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
              <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
              <div className="mt-3 flex gap-2">
                {!r.isApproved && <Button size="sm" disabled={pending} onClick={() => run(() => moderateReview({ id: r.id, action: "approve" }))}>{t("rev.approve")}</Button>}
                {r.isApproved && <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => moderateReview({ id: r.id, action: "reject" }))}>{t("rev.reject")}</Button>}
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => window.confirm(t("common.confirmDelete")) && run(() => moderateReview({ id: r.id, action: "delete" }))}><Trash2 />{t("common.delete")}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ═════════ Settings ═════════ */
export function SettingsView({ initial }: { initial: SettingsData }) {
  const t = useTranslations("admin");
  const tk = useTranslations("checkout.payment");
  const locale = useLocale();
  const [s, setS] = useState(initial);
  const { pending, run } = useAction();
  const region = new Intl.DisplayNames([locale], { type: "region" });
  const euro = (k: "freeShippingThreshold" | "flatShippingRate" | "expressShippingRate", id: string, label: string) => (
    <div><label htmlFor={id} className={labelCls}>{label}</label><input id={id} type="number" min={0} step={0.01} className={cn(input, "font-mono")} defaultValue={s[k] / 100} onChange={(e) => setS({ ...s, [k]: Math.round(Number(e.target.value) * 100) })} /></div>
  );
  const card = "space-y-4 rounded-xl border border-border bg-card p-5";
  return (
    <form className="max-w-4xl space-y-6" onSubmit={(e) => { e.preventDefault(); run(() => saveSettings(s), undefined, "set"); }}>
      <div className="flex items-center justify-between gap-3"><h1 className="font-display text-3xl uppercase">{t("nav.settings")}</h1><Button type="submit" disabled={pending}>{t("common.save")}</Button></div>
      <section className={card}><h2 className="font-semibold">{t("set.shipping")}</h2><div className="grid gap-4 sm:grid-cols-3">{euro("freeShippingThreshold", "s-free", t("set.free"))}{euro("flatShippingRate", "s-flat", t("set.flat"))}{euro("expressShippingRate", "s-exp", t("set.express"))}</div></section>
      <section className={card}>
        <h2 className="font-semibold">{t("set.payments")}</h2>
        <div className="flex flex-wrap gap-4 text-sm">
          {(["bank_transfer", "cash_on_delivery", "stripe"] as const).map((m) => (
            <label key={m} className="flex items-center gap-2"><input type="checkbox" checked={s.paymentMethods.includes(m)} onChange={(e) => setS({ ...s, paymentMethods: e.target.checked ? [...s.paymentMethods, m] : s.paymentMethods.filter((x) => x !== m) })} />{tk(m)}</label>
          ))}
        </div>
      </section>
      <section className={card}>
        <h2 className="font-semibold">{t("set.tax")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="s-home" className={labelCls}>{t("set.home")}</label><select id="s-home" className={input} value={s.homeCountry} onChange={(e) => setS({ ...s, homeCountry: e.target.value })}>{Object.keys(s.vatRates).sort().map((c) => <option key={c} value={c}>{region.of(c)}</option>)}</select></div>
          <div><label htmlFor="s-usd" className={labelCls}>{t("set.usd")}</label><input id="s-usd" type="number" step={0.0001} min={0.01} className={cn(input, "font-mono")} value={s.usdRate} onChange={(e) => setS({ ...s, usdRate: Number(e.target.value) })} /></div>
        </div>
        <fieldset>
          <legend className={labelCls}>{t("set.vat")}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {Object.entries(s.vatRates).sort(([a], [b]) => a.localeCompare(b)).map(([c, r]) => (
              <label key={c} className="flex items-center gap-2 text-xs"><span className="w-7 font-mono">{c}</span><input type="number" step={0.1} min={0} max={50} aria-label={`${region.of(c)} %`} className="h-8 w-full rounded border border-input bg-card px-2 font-mono" value={r} onChange={(e) => setS({ ...s, vatRates: { ...s.vatRates, [c]: Number(e.target.value) } })} /></label>
            ))}
          </div>
        </fieldset>
      </section>
      <section className={card}>
        <h2 className="font-semibold">{t("set.store")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="s-mail" className={labelCls}>{t("set.email")}</label><input id="s-mail" type="email" className={input} value={s.storeEmail} onChange={(e) => setS({ ...s, storeEmail: e.target.value })} /></div>
          <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={s.lowStockAlerts} onChange={(e) => setS({ ...s, lowStockAlerts: e.target.checked })} />{t("set.lowStock")}</label>
        </div>
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className={labelCls}>{t("set.bank")}</legend>
          <div><label htmlFor="s-holder" className={labelCls}>{t("set.holder")}</label><input id="s-holder" className={input} value={s.bankDetails.account_holder} onChange={(e) => setS({ ...s, bankDetails: { ...s.bankDetails, account_holder: e.target.value } })} /></div>
          <div><label htmlFor="s-iban" className={labelCls}>IBAN</label><input id="s-iban" className={cn(input, "font-mono")} value={s.bankDetails.iban} onChange={(e) => setS({ ...s, bankDetails: { ...s.bankDetails, iban: e.target.value } })} /></div>
          <div><label htmlFor="s-bic" className={labelCls}>BIC</label><input id="s-bic" className={cn(input, "font-mono")} value={s.bankDetails.bic} onChange={(e) => setS({ ...s, bankDetails: { ...s.bankDetails, bic: e.target.value } })} /></div>
        </fieldset>
      </section>
    </form>
  );
}
