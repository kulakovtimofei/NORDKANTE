"use client";

import { useMemo, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Download, History, Minus, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { adjustStock, getMovements, importStock, type ImportLine } from "@/actions/admin/ops";
import type { InvRow, Movement } from "@/lib/admin/ops";
import { useRouter } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export function InventoryView({ rows: serverRows }: { rows: InvRow[] }) {
  const t = useTranslations("admin.inv");
  const tn = useTranslations("admin.nav");
  const tc = useTranslations("admin.common");
  const fmt = useFormatter();
  const router = useRouter();
  // Server rows are the source of truth; only optimistic stock values are kept locally.
  const [stockOverride, setStockOverride] = useState<Record<string, number>>({});
  const rows = useMemo(() => serverRows.map((r) => (r.variantId in stockOverride ? { ...r, stock: stockOverride[r.variantId] } : r)), [serverRows, stockOverride]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const [adjusting, setAdjusting] = useState<InvRow | null>(null);
  const [history, setHistory] = useState<{ row: InvRow; items: Movement[] } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [pending, start] = useTransition();

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (!s || r.sku.toLowerCase().includes(s) || r.product.toLowerCase().includes(s)) && (filter === "all" || (filter === "out" ? r.stock === 0 : r.stock > 0 && r.stock <= r.threshold)));
  }, [rows, q, filter]);

  const apply = (row: InvRow, mode: "delta" | "set", value: number, reason: "restock" | "manual_adjustment" | "return", note: string) =>
    start(async () => {
      const r = await adjustStock({ variantId: row.variantId, mode, value, reason, note });
      if (r.ok) {
        setStockOverride((o) => ({ ...o, [row.variantId]: r.stock ?? row.stock }));
        toast.success(`${row.sku}: ${r.stock}`);
        setAdjusting(null);
      } else toast.error(tc("error", { reason: r.error }));
    });

  const exportCsv = () => {
    const lines = [["sku", "product", "variant", "stock", "low_stock_threshold", "active"], ...rows.map((r) => [r.sku, r.product, r.label, String(r.stock), String(r.threshold), String(r.active)])];
    const csv = lines.map((l) => l.map((c) => (/[",;\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const state = (r: InvRow) => (r.stock === 0 ? "out" : r.stock <= r.threshold ? "low" : "ok");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase">{tn("inventory")}</h1>
        <Button variant="outline" onClick={exportCsv}><Download />{t("export")}</Button>
        <Button variant="outline" onClick={() => setImportOpen(true)}><Upload />{t("import")}</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tc("search")} aria-label={tc("search")} className="h-9 min-w-56 flex-1 rounded-lg border border-input bg-card px-3 text-sm" />
        <div role="group" aria-label={t("status")} className="flex rounded-lg border border-border bg-card p-0.5 text-sm">
          {(["all", "low", "out"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn("rounded-md px-3 py-1", filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{t(`filter.${f}`)}</button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border bg-secondary/50 text-muted-foreground">
            <tr>{[t("product"), t("variant"), t("sku"), t("stock"), t("threshold"), t("status"), ""].map((h, i) => <th key={i} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((r) => (
              <tr key={r.variantId} className={cn(!r.active && "opacity-50")}>
                <td className="px-3 py-2">{r.product}</td>
                <td className="px-3 py-2 text-muted-foreground">{r.label || "—"}</td>
                <td className="px-3 py-2 font-mono text-xs">{r.sku}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    <button type="button" disabled={pending || r.stock === 0} aria-label={t("dec", { sku: r.sku })} onClick={() => apply(r, "delta", -1, "manual_adjustment", t("quickNote"))} className="rounded border border-border p-1 hover:bg-secondary disabled:opacity-30"><Minus className="size-3" /></button>
                    <span className="w-10 text-center font-mono">{r.stock}</span>
                    <button type="button" disabled={pending} aria-label={t("inc", { sku: r.sku })} onClick={() => apply(r, "delta", 1, "restock", t("quickNote"))} className="rounded border border-border p-1 hover:bg-secondary disabled:opacity-30"><Plus className="size-3" /></button>
                  </div>
                </td>
                <td className="px-3 py-2 font-mono">{r.threshold}</td>
                <td className="px-3 py-2">
                  <span className={cn("rounded-full px-2 py-0.5 text-xs", { ok: "bg-primary/15 text-primary", low: "bg-amber-500/15 text-amber-700 dark:text-amber-400", out: "bg-destructive/15 text-destructive" }[state(r)])}>{t(state(r))}</span>
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <Button size="sm" variant="outline" onClick={() => setAdjusting(r)}>{t("adjust")}</Button>{" "}
                  <Button size="sm" variant="ghost" aria-label={`${t("history")} ${r.sku}`} onClick={async () => setHistory({ row: r, items: await getMovements({ variantId: r.variantId }) })}><History /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!adjusting} onOpenChange={(o) => !o && setAdjusting(null)}>
        <DialogContent closeLabel={tc("close")} className="max-w-md">
          {adjusting && <AdjustForm row={adjusting} pending={pending} onApply={apply} />}
        </DialogContent>
      </Dialog>

      <Dialog open={!!history} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent closeLabel={tc("close")} className="max-w-2xl">
          <DialogTitle className="text-lg font-semibold">{history && t("movements", { sku: history.row.sku })}</DialogTitle>
          <DialogDescription className="sr-only">{t("history")}</DialogDescription>
          {history && (history.items.length === 0 ? <p className="text-sm text-muted-foreground">{tc("none")}</p> : (
            <div className="mt-3 max-h-[60svh] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted-foreground"><tr>{[t("date"), t("delta"), t("reason"), t("order"), t("note")].map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-border">
                  {history.items.map((m, i) => (
                    <tr key={i}>
                      <td className="py-1.5 pr-3 text-xs whitespace-nowrap">{fmt.dateTime(new Date(m.at), { dateStyle: "short", timeStyle: "short" })}</td>
                      <td className={cn("py-1.5 pr-3 font-mono", m.delta > 0 ? "text-primary" : "text-destructive")}>{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                      <td className="py-1.5 pr-3">{t(`reasons.${m.reason}` as "reasons.restock")}</td>
                      <td className="py-1.5 pr-3 font-mono text-xs">{m.order ?? "—"}</td>
                      <td className="py-1.5 pr-3 text-xs text-muted-foreground">{[m.note, m.admin].filter(Boolean).join(" · ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent closeLabel={tc("close")} className="max-w-2xl">
          <ImportForm onDone={() => { setImportOpen(false); setStockOverride({}); router.refresh(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdjustForm({ row, pending, onApply }: { row: InvRow; pending: boolean; onApply: (r: InvRow, m: "delta" | "set", v: number, reason: "restock" | "manual_adjustment" | "return", note: string) => void }) {
  const t = useTranslations("admin.inv");
  const [mode, setMode] = useState<"delta" | "set">("delta");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState<"restock" | "manual_adjustment" | "return">("restock");
  const [note, setNote] = useState("");
  const input = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm";
  const n = Number(value);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onApply(row, mode, n, reason, note); }}>
      <DialogTitle className="text-lg font-semibold">{t("adjust")} · <span className="font-mono">{row.sku}</span></DialogTitle>
      <DialogDescription className="text-sm text-muted-foreground">{row.product} · {t("stock")}: {row.stock}</DialogDescription>
      <div role="radiogroup" className="flex gap-2 text-sm">
        {(["delta", "set"] as const).map((m) => (
          <label key={m} className="flex items-center gap-1.5"><input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />{t(`mode.${m}`)}</label>
        ))}
      </div>
      <div><label htmlFor="adj-v" className="mb-1 block text-sm font-medium">{t("value")}</label><input id="adj-v" type="number" required className={input} value={value} onChange={(e) => setValue(e.target.value)} /></div>
      <div>
        <label htmlFor="adj-r" className="mb-1 block text-sm font-medium">{t("reason")}</label>
        <select id="adj-r" className={input} value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
          {(["restock", "manual_adjustment", "return"] as const).map((r) => <option key={r} value={r}>{t(`reasons.${r}`)}</option>)}
        </select>
      </div>
      <div><label htmlFor="adj-n" className="mb-1 block text-sm font-medium">{t("note")}</label><input id="adj-n" required minLength={2} className={input} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <Button type="submit" disabled={pending || value === "" || !Number.isInteger(n) || note.trim().length < 2}>{t("apply")}</Button>
    </form>
  );
}

function ImportForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations("admin.inv");
  const [csv, setCsv] = useState("");
  const [lines, setLines] = useState<ImportLine[] | null>(null);
  const [valid, setValid] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <DialogTitle className="text-lg font-semibold">{t("import")}</DialogTitle>
      <DialogDescription className="text-sm text-muted-foreground">{t("importHint")}</DialogDescription>
      <input type="file" accept=".csv,text/csv" aria-label={t("import")} className="text-sm" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setCsv(await f.text()); setLines(null); } }} />
      <textarea aria-label={t("import")} rows={6} value={csv} onChange={(e) => { setCsv(e.target.value); setLines(null); }} className="w-full rounded-lg border border-input bg-card p-3 font-mono text-xs" placeholder={"sku,delta\nNK-SSS2-270M-01,10"} />
      <div className="flex gap-2">
        <Button variant="outline" disabled={pending || !csv.trim()} onClick={() => start(async () => { const r = await importStock({ csv, apply: false }); setLines(r.lines); setValid(r.ok); })}>{t("preview")}</Button>
        {lines && valid && (
          <Button disabled={pending} onClick={() => start(async () => { const r = await importStock({ csv, apply: true }); if (r.ok) { toast.success(t("imported", { count: r.applied })); onDone(); } })}>{t("applyImport", { count: lines.length })}</Button>
        )}
      </div>
      {lines && (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground"><tr>{[t("line"), t("sku"), t("delta"), t("current"), t("next"), ""].map((h, i) => <th key={i} scope="col" className="py-1 pr-2 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {lines.map((l) => (
                <tr key={l.line} className={cn(l.error && "text-destructive")}>
                  <td className="py-1 pr-2">{l.line}</td><td className="py-1 pr-2 font-mono">{l.sku}</td><td className="py-1 pr-2 font-mono">{l.delta}</td>
                  <td className="py-1 pr-2 font-mono">{l.current ?? "—"}</td><td className="py-1 pr-2 font-mono">{l.next ?? "—"}</td>
                  <td className="py-1 pr-2">{l.error ? t(`errors.${l.error}` as "errors.UNKNOWN_SKU") : "✓"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
