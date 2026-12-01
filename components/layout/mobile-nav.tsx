"use client";

import { useTranslations } from "next-intl";
import { Dialog, DialogDescription, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Link } from "@/lib/i18n/navigation";
import { useUI } from "@/store/ui";
import type { NavItem } from "@/lib/data/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { CurrencySwitcher } from "./currency-switcher";
import { Logo } from "./logo";
import { useSession } from "@/components/providers/session-provider";

export function MobileNav({ nav }: { nav: NavItem[] }) {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const { mobileNavOpen, setMobileNavOpen } = useUI();
  const close = () => setMobileNavOpen(false);
  const session = useSession();

  return (
    <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <SheetContent side="left" closeLabel={t("closeMenu")} className="max-w-full sm:max-w-md">
        <div className="flex h-16 items-center border-b border-border px-4">
          <DialogTitle asChild>
            <span>
              <Logo />
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">{t("main")}</DialogDescription>
        </div>
        <nav aria-label={t("main")} className="flex-1 overflow-y-auto px-4 py-2">
          <Accordion type="single" collapsible>
            {nav.map((item) => (
              <AccordionItem key={item.slug} value={item.slug}>
                <AccordionTrigger className="font-display text-2xl uppercase">{item.name}</AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-1">
                    <li>
                      <Link href={`/catalog/${item.slug}`} onClick={close} className="block py-2 font-semibold text-aqua-400">
                        {t("allIn", { category: item.name })}
                      </Link>
                    </li>
                    {item.children.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/catalog/${c.slug}`} onClick={close} className="flex justify-between py-2 text-base">
                          <span>{c.name}</span>
                          <span className="font-mono text-xs text-pebble-400">{c.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <ul className="mt-4 space-y-1">
            <li>
              <Link href="/catalog" onClick={close} className="block py-3 font-display text-2xl uppercase">
                {t("catalog")}
              </Link>
            </li>
            <li>
              <Link href={{ pathname: "/catalog", query: { sale: "1" } }} onClick={close} className="block py-3 font-display text-2xl text-buoy-500 uppercase">
                {t("sale")}
              </Link>
            </li>
            <li>
              <Link href="/wishlist" onClick={close} className="block py-3 text-base">
                {t("wishlist")}
              </Link>
            </li>
            <li>
              <Link href={session ? "/account" : "/login"} onClick={close} className="block py-3 text-base">
                {session ? t("account") : t("login")}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="space-y-3 border-t border-border p-4">
          <p className="text-xs text-pebble-400">{tc("locale.label")} · {tc("currency.label")}</p>
          <div className="flex flex-wrap gap-2">
            <LocaleSwitcher />
            <CurrencySwitcher />
          </div>
        </div>
      </SheetContent>
    </Dialog>
  );
}
