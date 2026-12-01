"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronsLeft, ChevronsRight, ExternalLink, FolderTree, LayoutDashboard, LogOut, Menu, Moon, Package, Search,
  Settings, ShoppingCart, Star, Sun, Tag, Tags, Users, Warehouse,
} from "lucide-react";
import { Toaster } from "sonner";
import { Link, usePathname, useRouter } from "@/lib/i18n/navigation";
import { signOut } from "@/actions/auth";
import { LogoMark } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { NewOrderListener } from "./new-order-listener";

const NAV = [
  ["dashboard", "/admin", LayoutDashboard],
  ["products", "/admin/products", Package],
  ["categories", "/admin/categories", FolderTree],
  ["brands", "/admin/brands", Tags],
  ["inventory", "/admin/inventory", Warehouse],
  ["orders", "/admin/orders", ShoppingCart],
  ["customers", "/admin/customers", Users],
  ["promo", "/admin/promo-codes", Tag],
  ["reviews", "/admin/reviews", Star],
  ["settings", "/admin/settings", Settings],
] as const;

const THEME_KEY = "nk_admin_theme";
const readTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

export function AdminShell({ user, preview, children }: { user: { name: string; email: string }; preview: boolean; children: React.ReactNode }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState("");
  const [themeOverride, setThemeOverride] = useState<"light" | "dark" | null>(null);
  const stored = useSyncExternalStore(() => () => {}, readTheme, () => "light" as const);
  const theme = themeOverride ?? stored;

  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMobileOpen(false);
  }
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const nav = (
    <nav aria-label={t("nav.menu")} className="flex-1 space-y-1 overflow-y-auto p-3">
      {NAV.map(([key, href, Icon]) => (
        <Link
          key={key}
          href={href}
          title={collapsed ? t(`nav.${key}`) : undefined}
          aria-current={active(href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            active(href) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          <span className={cn(collapsed && "lg:sr-only")}>{t(`nav.${key}`)}</span>
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="theme-admin min-h-svh bg-background text-foreground" data-admin-theme={theme}>
      {preview && (
        <p role="status" className="bg-accent px-4 print:hidden py-1.5 text-center text-xs font-semibold text-accent-foreground">{t("preview")}</p>
      )}
      <div className="flex">
        {/* Sidebar */}
        <aside className={cn("sticky top-0 hidden h-svh print:!hidden shrink-0 flex-col border-r border-border bg-card transition-[width] lg:flex", collapsed ? "w-[68px]" : "w-60")}>
          <div className="flex h-14 items-center gap-2 border-b border-border px-4">
            <LogoMark className="h-5 text-primary" />
            <span className={cn("font-display text-sm font-bold tracking-[0.15em] uppercase", collapsed && "sr-only")}>{t("title")}</span>
          </div>
          {nav}
          <button type="button" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? t("nav.expand") : t("nav.collapse")} className="m-3 flex items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-secondary">
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </aside>

        {/* Mobile/tablet drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button type="button" aria-label={t("nav.collapse")} className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative flex h-full w-64 flex-col bg-card shadow-xl">
              <div className="flex h-14 items-center gap-2 border-b border-border px-4"><LogoMark className="h-5 text-primary" /><span className="font-display text-sm font-bold tracking-[0.15em] uppercase">{t("title")}</span></div>
              {nav}
            </aside>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-14 print:hidden items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur">
            <button type="button" className="rounded-lg p-2 hover:bg-secondary lg:hidden" aria-label={t("nav.menu")} onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" />
            </button>
            <form
              role="search"
              className="relative max-w-md flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                router.push({ pathname: "/admin/products", query: q ? { q } : {} });
              }}
            >
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("top.search")} aria-label={t("top.search")} className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm" />
            </form>
            <div className="ml-auto flex items-center gap-1">
              <div role="group" aria-label={t("top.language")} className="hidden rounded-lg border border-border p-0.5 sm:flex">
                {(["en", "ru"] as const).map((l) => (
                  <Link key={l} href={pathname} locale={l} aria-current={locale === l || (l === "en" && locale === "de") ? "true" : undefined} className={cn("rounded-md px-2 py-1 font-mono text-xs uppercase", (locale === l || (l === "en" && locale === "de")) ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                    {l}
                  </Link>
                ))}
              </div>
              <button type="button" onClick={() => setThemeOverride(theme === "dark" ? "light" : "dark")} className="rounded-lg p-2 hover:bg-secondary" aria-label={theme === "dark" ? t("theme.light") : t("theme.dark")}>
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <Link href="/" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary md:flex">
                <ExternalLink className="size-4" aria-hidden="true" />{t("top.viewStore")}
              </Link>
              <div className="hidden items-center gap-2 border-l border-border pl-3 text-sm md:flex">
                <span className="grid size-8 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="max-w-32 truncate">{user.name}</span>
              </div>
              {!preview && (
                <button type="button" onClick={async () => { const r = await signOut(locale); if (r.ok && r.redirectTo) window.location.assign(r.redirectTo); }} className="rounded-lg p-2 hover:bg-secondary" aria-label={t("top.logout")}>
                  <LogOut className="size-4" />
                </button>
              )}
            </div>
          </header>
          <main className="p-4 md:p-6 lg:p-8 print:p-0">{children}</main>
        </div>
      </div>
      <Toaster position="top-right" richColors />
      {!preview && <NewOrderListener />}
    </div>
  );
}
