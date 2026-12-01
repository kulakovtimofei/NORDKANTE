import { getLocale, getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/data/catalog";
import { buildNavigation } from "@/lib/data/navigation";
import { Link } from "@/lib/i18n/navigation";
import type { Locale } from "@/lib/i18n/routing";
import { LocaleSwitcher } from "./locale-switcher";
import { CurrencySwitcher } from "./currency-switcher";
import { CookieSettingsLink } from "@/components/cookies/cookie-settings-link";
import { LogoMark } from "./logo";
import { NewsletterForm } from "./newsletter-form";

export async function Footer() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("footer");
  const tc = await getTranslations("common");
  const nav = buildNavigation(await getCatalog(locale));
  const year = new Date().getFullYear();

  const col = "space-y-3";
  const head = "font-mono text-xs tracking-[0.2em] text-pebble-400 uppercase";
  const link = "text-sm transition-colors hover:text-aqua-400";

  return (
    <footer className="grain relative overflow-hidden border-t border-border bg-abyss-950">
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-16 pb-8 md:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.4fr]">
          <div className={col}>
            <h2 className={head}>{t("shop")}</h2>
            <ul className="space-y-2">
              {nav.map((n) => (
                <li key={n.slug}>
                  <Link href={`/catalog/${n.slug}`} className={link}>
                    {n.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={{ pathname: "/catalog", query: { sale: "1" } }} className={link}>
                  {tc("badges.sale")}
                </Link>
              </li>
            </ul>
          </div>
          <div className={col}>
            <h2 className={head}>{t("help")}</h2>
            <ul className="space-y-2">
              <li><Link href="/shipping-returns" className={link}>{t("shipping")}</Link></li>
              <li><Link href="/shipping-returns" className={link}>{t("sizeGuide")}</Link></li>
              <li><Link href="/terms" className={link}>{t("warranty")}</Link></li>
              <li><a href="mailto:hello@nordkante.example" className={link}>{t("contact")}</a></li>
            </ul>
          </div>
          <div className={col}>
            <h2 className={head}>{t("company")}</h2>
            <ul className="space-y-2">
              <li><Link href="/" className={link}>{t("about")}</Link></li>
              <li><Link href="/" className={link}>{t("journal")}</Link></li>
              <li><Link href="/privacy" className={link}>{t("privacy")}</Link></li>
              <li><Link href="/cookies" className={link}>{t("cookies")}</Link></li>
              <li><Link href="/terms" className={link}>{t("terms")}</Link></li>
              <li><CookieSettingsLink className={link} /></li>
            </ul>
          </div>
          <div className={col}>
            <h2 className="font-display text-2xl uppercase">{t("newsletterTitle")}</h2>
            <p className="text-sm text-pebble-400">{t("newsletterText")}</p>
            <NewsletterForm />
            <div className="flex flex-wrap gap-2 pt-4">
              <LocaleSwitcher />
              <CurrencySwitcher />
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-border pt-6 text-xs text-pebble-400 md:flex-row md:items-center md:justify-between">
          <p>{t("rights", { year })}</p>
          <p>
            <span className="sr-only">{t("payments")}: </span>
            {t("paymentMethods")}
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none relative z-0 -mb-[2vw] flex items-end justify-center gap-[2vw] px-4 select-none">
        <LogoMark className="h-[9vw] text-foam-50/[0.04]" />
        <span className="font-display text-[17vw] leading-[0.8] font-bold tracking-tight text-foam-50/[0.04] uppercase">NORDKANTE</span>
      </div>
    </footer>
  );
}
