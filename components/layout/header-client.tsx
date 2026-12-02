"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { SearchDialog } from "./search-dialog";
import { useUI } from "@/store/ui";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { useSession } from "@/components/providers/session-provider";
import type { NavItem } from "@/lib/data/navigation";
import { cn } from "@/lib/utils";

export function HeaderClient({ nav, brands }: { nav: NavItem[]; brands: { slug: string; name: string }[] }) {
  const t = useTranslations("nav");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const { setSearchOpen, setMobileNavOpen } = useUI();
  const { format } = useMoney();
  const { cart, setDrawerOpen, bump } = useCart();
  const cartCount = cart.count;
  const { ids: wishIds } = useWishlist();
  const session = useSession();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  const hover = (slug: string | null) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (slug) setOpen(slug);
    else closeTimer.current = setTimeout(() => setOpen(null), 150);
  };

  const solid = scrolled || open !== null;
  const iconBtn = "relative grid size-10 place-items-center rounded-full transition-colors hover:bg-foam-50/10";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-300",
          solid ? "border-b border-border bg-abyss-950/85 backdrop-blur-xl" : "border-b border-transparent bg-transparent",
        )}
        onMouseLeave={() => hover(null)}
      >
        <div className="mx-auto flex h-16 max-w-[1920px] items-center gap-4 px-4 md:h-20 md:px-8">
          <button type="button" className={cn(iconBtn, "xl:hidden")} aria-label={t("openMenu")} onClick={() => setMobileNavOpen(true)}>
            <Menu className="size-5" />
          </button>
          <Link href="/" className="shrink-0" aria-label={`NORDKANTE – ${t("home")}`}>
            <Logo className="[&>span]:hidden sm:[&>span]:inline" />
          </Link>

          <nav aria-label={t("main")} className="hidden flex-1 justify-center xl:flex">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.slug} onMouseEnter={() => hover(item.slug)}>
                  <Link
                    href={`/catalog/${item.slug}`}
                    aria-expanded={open === item.slug}
                    aria-haspopup="true"
                    onFocus={() => hover(item.slug)}
                    className={cn(
                      "block rounded-full px-4 py-2 text-sm font-semibold tracking-wide whitespace-nowrap uppercase transition-colors",
                      open === item.slug ? "bg-foam-50/10 text-aqua-400" : "hover:text-aqua-400",
                    )}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
              <li onMouseEnter={() => hover("brands")}>
                <Link
                  href="/catalog"
                  aria-expanded={open === "brands"}
                  aria-haspopup="true"
                  onFocus={() => hover("brands")}
                  className="block rounded-full px-4 py-2 text-sm font-semibold tracking-wide whitespace-nowrap uppercase transition-colors hover:text-aqua-400"
                >
                  {t("brands")}
                </Link>
              </li>
              <li onMouseEnter={() => hover(null)}>
                <Link
                  href={{ pathname: "/catalog", query: { sale: "1" } }}
                  className="block rounded-full px-4 py-2 text-sm font-semibold tracking-wide whitespace-nowrap text-buoy-500 uppercase transition-colors hover:text-foam-50"
                >
                  {t("sale")}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1 xl:ml-0">
            <button type="button" className={iconBtn} aria-label={t("search")} onClick={() => setSearchOpen(true)}>
              <Search className="size-5" />
            </button>
            <div className="hidden min-[1400px]:block">
              <LocaleSwitcher />
            </div>
            <Link href="/wishlist" className={cn(iconBtn, "hidden sm:grid")} aria-label={`${t("wishlist")} (${wishIds.size})`}>
              <Heart className="size-5" />
              {wishIds.size > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-buoy-500 px-1 font-mono text-[10px] font-bold text-abyss-950">{wishIds.size}</span>
              )}
            </Link>
            <Link href={session ? "/account" : "/login"} className={cn(iconBtn, "hidden sm:grid")} aria-label={session ? t("account") : t("login")}>
              <User className={cn("size-5", session && "text-aqua-400")} />
            </Link>
            <button type="button" onClick={() => setDrawerOpen(true)} className={iconBtn} aria-label={t("cartCount", { count: cartCount })} data-testid="cart-button">
              <ShoppingBag className="size-5" />
              {cartCount > 0 && (
                <span
                  key={bump}
                  className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-aqua-400 px-1 font-mono text-[10px] font-bold text-abyss-950 motion-safe:animate-[badgebump_0.5s_ease-out]"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mega menu */}
        {open && (
          <div
            className="absolute inset-x-0 top-full hidden border-b border-border bg-abyss-950 shadow-2xl shadow-black/50 xl:block animate-in fade-in slide-in-from-top-2 duration-200"
            onMouseEnter={() => hover(open)}
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_minmax(260px,320px)] gap-10 px-8 py-10">
              {open === "brands" ? (
                <ul className="grid grid-cols-3 content-start gap-x-8 gap-y-3">
                  {brands.map((b) => (
                    <li key={b.slug}>
                      <Link href={{ pathname: "/catalog", query: { brand: b.slug } }} className="font-display text-2xl uppercase transition-colors hover:text-aqua-400">
                        {b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                (() => {
                  const item = nav.find((n) => n.slug === open);
                  if (!item) return null;
                  return (
                    <>
                      <div className="grid grid-cols-2 content-start gap-x-10 gap-y-2 xl:grid-cols-3">
                        <Link href={`/catalog/${item.slug}`} className="col-span-full mb-3 font-display text-3xl uppercase hover:text-aqua-400">
                          {t("allIn", { category: item.name })}
                        </Link>
                        {item.children.map((c) => (
                          <Link
                            key={c.slug}
                            href={`/catalog/${c.slug}`}
                            className="group flex items-baseline justify-between gap-3 border-b border-border py-3 text-lg transition-colors hover:text-aqua-400"
                          >
                            <span>{c.name}</span>
                            <span className="font-mono text-xs text-pebble-400 group-hover:text-aqua-400">{c.count}</span>
                          </Link>
                        ))}
                      </div>
                      {item.featured && (
                        <Link
                          href={`/product/${item.featured.slug}`}
                          className="group overflow-hidden rounded-[16px] border border-border bg-deep-800 transition-colors hover:border-aqua-400/50"
                        >
                          <div className="relative aspect-[4/3] overflow-hidden">
                            {item.featured.image && (
                              <Image src={item.featured.image} alt="" fill sizes="320px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                            )}
                          </div>
                          <div className="space-y-1 p-4">
                            <p className="font-mono text-[11px] tracking-[0.2em] text-aqua-400 uppercase">{t("featured")}</p>
                            <p className="text-xs text-pebble-400">{item.featured.brand}</p>
                            <p className="font-semibold">{item.featured.name}</p>
                            <p className="font-mono text-sm">{format(item.featured.price)}</p>
                          </div>
                        </Link>
                      )}
                    </>
                  );
                })()
              )}
            </div>
          </div>
        )}
      </header>
      <MobileNav nav={nav} />
      <SearchDialog />
    </>
  );
}
