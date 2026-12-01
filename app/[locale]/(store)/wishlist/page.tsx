import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { getCatalog } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/wishlist/service";
import { ProductCard } from "@/components/catalog/product-card";
import type { Locale } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/wishlist">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "nav" });
  return { title: t("wishlist"), robots: { index: false } };
}

export default async function WishlistPage({ params }: PageProps<"/[locale]/wishlist">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, ta, snap, ids] = await Promise.all([getTranslations("nav"), getTranslations("account.wishlist"), getCatalog(locale as Locale), getWishlistIds()]);
  const items = snap.products.filter((p) => ids.includes(p.id));
  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-8 pb-24 md:px-10">
      <h1 className="text-display mb-8 text-[clamp(2.5rem,6vw,4.5rem)]">{t("wishlist")}</h1>
      {items.length === 0 ? (
        <div className="grid place-items-center gap-4 rounded-[16px] border border-dashed border-border px-6 py-16 text-center">
          <p className="text-pebble-400">{ta("empty")}</p>
          <Button asChild><Link href="/catalog">{t("catalog")}</Link></Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => <li key={p.slug}><ProductCard product={p} /></li>)}
        </ul>
      )}
    </main>
  );
}
