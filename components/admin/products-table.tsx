"use client";

import { useMemo, useState, useTransition } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { ArrowUpDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { bulkProducts } from "@/actions/admin/products";
import { formatMoney } from "@/lib/format/money";
import type { AdminProductRow } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type Opt = { slug: string; name: string };

export function ProductsTable({ rows, categories, brands, initialQuery }: { rows: AdminProductRow[]; categories: Opt[]; brands: Opt[]; initialQuery: string }) {
  const t = useTranslations("admin.p");
  const locale = useLocale();
  const fmt = useFormatter();
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState("");
  const [stock, setStock] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "updatedAt", desc: true }]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [pending, start] = useTransition();

  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!term || r.name.toLowerCase().includes(term) || r.slug.includes(term) || r.skus.some((s) => s.toLowerCase().includes(term))) &&
        (!cat || r.category === cat) &&
        (!brand || r.brand === brand) &&
        (!status || r.status === status) &&
        (!stock || (stock === "out" ? r.stock === 0 : stock === "low" ? r.lowStock && r.stock > 0 : r.stock > 0)),
    );
  }, [rows, q, cat, brand, status, stock]);

  const columns = useMemo<ColumnDef<AdminProductRow>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <input type="checkbox" aria-label={t("selectAll")} checked={table.getIsAllPageRowsSelected()} onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)} />
        ),
        cell: ({ row }) => <input type="checkbox" aria-label={t("selectRow", { name: row.original.name })} checked={row.getIsSelected()} onChange={(e) => row.toggleSelected(e.target.checked)} />,
        enableSorting: false,
      },
      {
        id: "image",
        header: t("cols.image"),
        // eslint-disable-next-line @next/next/no-img-element
        cell: ({ row }) => (row.original.image ? <img src={row.original.image} alt="" className="size-10 rounded-md object-cover" /> : <div className="size-10 rounded-md bg-secondary" />),
        enableSorting: false,
      },
      {
        accessorKey: "name",
        header: t("cols.name"),
        cell: ({ row }) => (
          <div className="min-w-48">
            <Link href={`/admin/products/${row.original.id}`} className="font-medium hover:underline">{row.original.name}</Link>
            {row.original.missingTranslations.length > 0 && (
              <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-700 uppercase dark:text-amber-400">{t("missing", { locales: row.original.missingTranslations.join(", ") })}</span>
            )}
          </div>
        ),
      },
      { id: "sku", header: t("cols.sku"), accessorFn: (r) => r.skus.join(", "), cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
      { accessorKey: "category", header: t("cols.category") },
      { accessorKey: "brand", header: t("cols.brand") },
      { accessorKey: "price", header: t("cols.price"), cell: ({ getValue }) => <span className="font-mono">{formatMoney(Number(getValue()), { locale, currency: "EUR", usdRate: 1 })}</span> },
      {
        accessorKey: "stock",
        header: t("cols.stock"),
        cell: ({ row }) => (
          <span className={cn("rounded-full px-2 py-0.5 font-mono text-xs", row.original.stock === 0 ? "bg-destructive/15 text-destructive" : row.original.lowStock ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "bg-secondary")}>
            {row.original.stock}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: t("cols.status"),
        cell: ({ row }) => <span className={cn("rounded-full px-2 py-0.5 text-xs", row.original.status === "active" ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground")}>{t(`status.${row.original.status}`)}</span>,
      },
      { accessorKey: "updatedAt", header: t("cols.updated"), cell: ({ getValue }) => <span className="text-xs whitespace-nowrap text-muted-foreground">{fmt.dateTime(new Date(String(getValue())), { dateStyle: "short" })}</span> },
    ],
    [t, locale, fmt],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table returns non-memoizable functions by design
  const table = useReactTable({
    data,
    columns,
    state: { sorting, rowSelection: selected },
    getRowId: (r) => r.id,
    onSortingChange: setSorting,
    onRowSelectionChange: setSelected,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  const ids = Object.keys(selected).filter((k) => selected[k]);
  const bulk = (action: "activate" | "deactivate" | "delete" | "category", category?: string) => {
    if (action === "delete" && !window.confirm(t("bulk.confirm", { count: ids.length }))) return;
    start(async () => {
      const r = await bulkProducts({ ids, action, category });
      if (r.ok) {
        toast.success(t("bulk.done"));
        setSelected({});
        router.refresh();
      }
    });
  };

  const select = "h-9 rounded-lg border border-input bg-card px-2 text-sm";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl uppercase">{t("title")}</h1>
        <Button asChild><Link href="/admin/products/new"><Plus />{t("new")}</Link></Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-9 min-w-56 flex-1 rounded-lg border border-input bg-card px-3 text-sm" />
        <select className={select} value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("filters.category")}>
          <option value="">{t("filters.category")}: {t("filters.all")}</option>
          {categories.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
        </select>
        <select className={select} value={brand} onChange={(e) => setBrand(e.target.value)} aria-label={t("filters.brand")}>
          <option value="">{t("filters.brand")}: {t("filters.all")}</option>
          {brands.map((b) => <option key={b.slug} value={b.name}>{b.name}</option>)}
        </select>
        <select className={select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t("filters.status")}>
          <option value="">{t("filters.status")}: {t("filters.all")}</option>
          <option value="active">{t("status.active")}</option>
          <option value="draft">{t("status.draft")}</option>
        </select>
        <select className={select} value={stock} onChange={(e) => setStock(e.target.value)} aria-label={t("filters.stock")}>
          <option value="">{t("filters.stock")}: {t("filters.all")}</option>
          <option value="in">{t("filters.in")}</option>
          <option value="low">{t("filters.low")}</option>
          <option value="out">{t("filters.out")}</option>
        </select>
      </div>

      {ids.length > 0 && (
        <div role="toolbar" className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2 text-sm">
          <span className="px-2 font-medium">{t("selected", { count: ids.length })}</span>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("activate")}>{t("bulk.activate")}</Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("deactivate")}>{t("bulk.deactivate")}</Button>
          <select className={select} defaultValue="" disabled={pending} onChange={(e) => e.target.value && bulk("category", e.target.value)} aria-label={t("bulk.category")}>
            <option value="">{t("bulk.category")}</option>
            {categories.filter((c) => c.slug).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => bulk("delete")}>{t("bulk.delete")}</Button>
        </div>
      )}

      <p className="text-sm text-muted-foreground">{t("count", { count: data.length })}</p>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/50">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={h.column.getCanSort() ? (h.column.getIsSorted() === "asc" ? "ascending" : h.column.getIsSorted() === "desc" ? "descending" : "none") : undefined}
                    className="px-3 py-2.5 font-medium whitespace-nowrap text-muted-foreground"
                  >
                    {h.column.getCanSort() ? (
                      <button type="button" onClick={h.column.getToggleSortingHandler()} className="inline-flex items-center gap-1 hover:text-foreground">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <ArrowUpDown className="size-3" aria-hidden="true" />
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className={cn("hover:bg-secondary/40", row.getIsSelected() && "bg-primary/5")}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-2 align-middle">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-end gap-2 text-sm">
        <span className="text-muted-foreground">{t("page", { page: table.getState().pagination.pageIndex + 1, pages: Math.max(1, table.getPageCount()) })}</span>
        <Button size="sm" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>{t("prev")}</Button>
        <Button size="sm" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>{t("next")}</Button>
      </div>
    </div>
  );
}
