import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";

const PHASE_10 = { categories: "categories", brands: "brands", inventory: "inventory", orders: "orders", customers: "customers", "promo-codes": "promo", reviews: "reviews", settings: "settings" } as const;

/** Sections delivered in the next phase. */
export default async function Section({ params }: PageProps<"/[locale]/admin/[section]">) {
  const { locale, section } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  const key = PHASE_10[section as keyof typeof PHASE_10];
  if (!key) notFound();
  const t = await getTranslations("admin");
  return (
    <div className="space-y-2">
      <h1 className="font-display text-3xl uppercase">{t(`nav.${key}`)}</h1>
      <p className="text-muted-foreground">{t("soon")}</p>
    </div>
  );
}
