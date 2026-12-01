import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/components/legal/legal-page";
import { CookieSettingsLink } from "@/components/cookies/cookie-settings-link";
import { COOKIE_TABLE } from "@/lib/consent";

export async function generateMetadata({ params }: PageProps<"/[locale]/cookies">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("cookies.title") };
}

export default async function Page({ params }: PageProps<"/[locale]/cookies">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("cookies");
  return (
    <LegalPage page="cookies">
      <div className="mt-8 overflow-x-auto rounded-[16px] border border-border bg-card">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-border bg-secondary/50">
            <tr>
              {(["name", "purpose", "duration", "category"] as const).map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-semibold">{t(`table.${h}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {COOKIE_TABLE.map((c) => (
              <tr key={c.name}>
                <td className="px-4 py-3 font-mono text-xs">{c.name}</td>
                <td className="px-4 py-3">{t(`purposes.${c.purposeKey}` as "purposes.cart")}</td>
                <td className="px-4 py-3">{t(`durations.${c.durationKey}` as "durations.30days")}</td>
                <td className="px-4 py-3">{t(`categories.${c.category}.name`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CookieSettingsLink className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground" />
    </LegalPage>
  );
}
