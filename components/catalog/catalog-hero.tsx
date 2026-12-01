import { getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";

export async function CatalogHero({
  title,
  description,
  crumbs,
  image,
}: {
  title: string;
  description?: string | null;
  crumbs: { href: string; label: string }[];
  image?: string | null;
}) {
  const t = await getTranslations("nav");
  const tc = await getTranslations("catalog");
  return (
    <section className="grain relative mb-8 overflow-hidden border-b border-border">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" aria-hidden="true" className="absolute inset-0 size-full object-cover opacity-30" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-abyss-950 via-abyss-950/70 to-abyss-950/30" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1920px] px-4 pt-8 pb-10 md:px-8 md:pt-12 md:pb-14">
        <nav aria-label={tc("breadcrumb")}>
          <ol className="flex flex-wrap items-center gap-1 text-xs text-pebble-400">
            <li>
              <Link href="/" className="hover:text-aqua-400">{t("home")}</Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-1">
                <ChevronRight className="size-3" aria-hidden="true" />
                <Link href={c.href} className="hover:text-aqua-400">{c.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="text-display mt-4 text-[clamp(2.5rem,7vw,6rem)]">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-pebble-400 md:text-lg">{description}</p>}
      </div>
    </section>
  );
}
