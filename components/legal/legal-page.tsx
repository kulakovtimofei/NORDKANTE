import { getFormatter, getTranslations } from "next-intl/server";

export async function LegalPage({
  page,
  values,
  children,
}: {
  page: "privacy" | "terms" | "shipping" | "cookies" | "imprint" | "withdrawal";
  values?: Record<string, string>;
  children?: React.ReactNode;
}) {
  const t = await getTranslations("legal");
  const fmt = await getFormatter();
  const sections = Object.keys((t.raw(`${page}.sections`) as Record<string, unknown>) ?? {});
  return (
    <main className="theme-foam bg-background text-foreground">
      <article className="mx-auto max-w-3xl px-4 py-16 md:py-24">
        <h1 className="text-display text-[clamp(2.25rem,6vw,4.5rem)]">{t(`${page}.title`)}</h1>
        <p className="mt-4 text-sm text-muted-foreground">{t("updated", { date: fmt.dateTime(new Date("2026-12-01"), { dateStyle: "long" }) })}</p>
        <p role="note" className="mt-6 rounded-[16px] border border-buoy-500/40 bg-buoy-500/10 p-4 text-sm">
          {t("reviewNote")}
        </p>
        <div className="mt-10 space-y-8">
          {sections.map((s) => (
            <section key={s}>
              <h2 className="font-display text-2xl uppercase">{t(`${page}.sections.${s}.heading` as "privacy.sections.s0.heading")}</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {t(`${page}.sections.${s}.body` as "privacy.sections.s0.body", values ?? {})}
              </p>
            </section>
          ))}
        </div>
        {children}
      </article>
    </main>
  );
}
