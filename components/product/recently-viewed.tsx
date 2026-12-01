"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ProductCard, type CardProduct } from "@/components/catalog/product-card";
import { useHasConsent } from "@/lib/consent/client";
import { setClientCookie } from "@/lib/utils/cookies";

const COOKIE = "tl_recent";

function readRecent(): string[] {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return raw ? decodeURIComponent(raw).split(",").filter((s) => /^[a-z0-9-]+$/.test(s)) : [];
}

/** Records the current product and shows recently viewed ones — only with "preferences" consent. */
export function RecentlyViewed({ current }: { current: string }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const allowed = useHasConsent("preferences");
  const [items, setItems] = useState<CardProduct[]>([]);

  useEffect(() => {
    if (!allowed) return;
    const prev = readRecent().filter((s) => s !== current);
    setClientCookie(COOKIE, encodeURIComponent([current, ...prev].slice(0, 8).join(",")), 60 * 60 * 24 * 30);
    if (!prev.length) return;
    const ctrl = new AbortController();
    fetch(`/api/products?locale=${locale}&slugs=${prev.slice(0, 4).join(",")}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then(setItems)
      .catch(() => {});
    return () => ctrl.abort();
  }, [allowed, current, locale]);

  if (!allowed || !items.length) return null;
  return (
    <section aria-labelledby="recent-title">
      <h2 id="recent-title" className="font-display text-3xl uppercase">{t("recent")}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {items.map((p) => (
          <li key={p.slug}><ProductCard product={p} /></li>
        ))}
      </ul>
    </section>
  );
}
