import { getTranslations, setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home.placeholder");

  return (
    <main className="grain flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-5 md:px-10">
        <Logo />
        <LocaleSwitcher />
      </header>
      <section className="relative z-10 flex flex-1 flex-col justify-center gap-8 px-4 py-16 md:px-10">
        <p className="font-mono text-xs tracking-[0.3em] text-pebble-400 uppercase">
          {t("eyebrow")}
        </p>
        <h1 className="text-display bg-gradient-to-br from-foam-50 via-aqua-200 to-aqua-400 bg-clip-text text-transparent max-w-5xl text-[clamp(2.5rem,9vw,7.5rem)]">
          {t("title")}
        </h1>
        <p className="max-w-xl text-lg text-pebble-400">{t("subtitle")}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg">{t("primaryCta")}</Button>
          <Button size="lg" variant="ghost">
            {t("secondaryCta")}
          </Button>
        </div>
      </section>
      <section className="theme-foam bg-background px-4 py-12 text-foreground md:px-10">
        <h2 className="text-display mb-6 text-3xl">{t("tokensTitle")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {(
            [
              ["abyss-950", "bg-abyss-950"],
              ["deep-800", "bg-deep-800"],
              ["tide-600", "bg-tide-600"],
              ["aqua-400", "bg-aqua-400"],
              ["aqua-200", "bg-aqua-200"],
              ["foam-50", "bg-foam-50 ring-1 ring-black/10"],
              ["pebble-400", "bg-pebble-400"],
              ["buoy-500", "bg-buoy-500"],
            ] as const
          ).map(([name, cls]) => (
            <li key={name} className="rounded-[16px] bg-card p-3">
              <div className={`mb-2 h-14 rounded-xl ${cls}`} />
              <span className="font-mono text-xs">{name}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
