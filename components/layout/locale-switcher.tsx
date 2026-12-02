"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { routing } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";

function Switcher() {
  const t = useTranslations("common.locale");
  const current = useLocale();
  const pathname = usePathname();
  const search = useSearchParams();
  const query = Object.fromEntries(search.entries());

  return (
    <nav aria-label={t("label")} className="flex items-center gap-1 rounded-full border border-border p-1">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={{ pathname, query }}
          locale={locale}
          aria-current={locale === current ? "true" : undefined}
          title={t(locale)}
          className={cn(
            "rounded-full px-3 py-1 font-mono text-xs uppercase transition-colors",
            locale === current ? "bg-aqua-400 text-abyss-950" : "text-pebble-400 hover:text-foam-50",
          )}
        >
          {locale}
          <span className="sr-only"> {t(locale)}</span>
        </Link>
      ))}
    </nav>
  );
}

export function LocaleSwitcher() {
  return (
    <Suspense fallback={null}>
      <Switcher />
    </Suspense>
  );
}
