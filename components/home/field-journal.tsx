import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { SectionHeading } from "./section-heading";

/** Three editorial teasers (static, translated). Articles themselves are out of scope for now. */
export async function FieldJournal({ images }: { images: (string | null)[] }) {
  const t = await getTranslations("home.journal");
  const items = ["a0", "a1", "a2"] as const;
  return (
    <section aria-labelledby="home-journal" className="theme-foam bg-foam-50 text-abyss-950">
      <div className="mx-auto max-w-[1440px] px-4 py-14 md:px-10 md:py-20">
        <SectionHeading id="home-journal" eyebrow={t("eyebrow")} title={t("title")} />
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((k, i) => (
            <li key={k} className="min-w-0 overflow-hidden rounded-[16px] border border-abyss-950/10 bg-white/60">
              <div className="relative aspect-[16/10] bg-deep-800">
                {images[i] && <Image src={images[i]!} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" />}
              </div>
              <div className="p-5">
                <p className="font-mono text-xs uppercase text-tide-600">{t(`${k}.tag`)} · {t("readTime", { min: 4 + i * 2 })}</p>
                <h3 className="mt-2 font-display text-2xl uppercase hyphens-auto">{t(`${k}.title`)}</h3>
                <p className="mt-2 text-sm text-abyss-950/70">{t(`${k}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
