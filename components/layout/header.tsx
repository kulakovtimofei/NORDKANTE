import { getLocale } from "next-intl/server";
import { getCatalog } from "@/lib/data/catalog";
import { buildNavigation } from "@/lib/data/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { HeaderClient } from "./header-client";

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const snap = await getCatalog(locale);
  const nav = buildNavigation(snap);
  const brands = snap.brands;
  return <HeaderClient nav={nav} brands={brands} />;
}
