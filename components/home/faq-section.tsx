import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SectionHeading } from "./section-heading";

export async function FaqSection() {
  const t = await getTranslations("home.faq");
  const keys = Object.keys(t.raw("items") as Record<string, unknown>);
  const email = "hello@nordkante.example";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: keys.map((k) => ({
      "@type": "Question",
      name: t(`items.${k}.q` as "items.q0.q"),
      acceptedAnswer: { "@type": "Answer", text: t(`items.${k}.a` as "items.q0.a") },
    })),
  };
  return (
    <section aria-labelledby="home-faq" className="grain relative overflow-hidden py-16 md:py-24">
      <div aria-hidden="true" className="absolute inset-0">
        <Image src="/images/home/aurora.webp" alt="" fill sizes="100vw" className="object-cover object-[50%_40%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss-950 via-abyss-950/80 to-abyss-950/40" />
        <div className="absolute inset-0 bg-gradient-to-b from-abyss-950 via-transparent to-abyss-950" />
      </div>
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-10 px-4 md:px-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading id="home-faq" eyebrow={t("eyebrow")} title={t("title")} />
          <p className="text-muted-foreground">
            {t("contact")}{" "}
            <a href={`mailto:${email}`} className="font-semibold text-aqua-400 underline underline-offset-4">{email}</a>
          </p>
        </div>
        <Accordion type="single" collapsible className="border-t border-border">
          {keys.map((k) => (
            <AccordionItem key={k} value={k}>
              <AccordionTrigger className="text-base md:text-lg">{t(`items.${k}.q` as "items.q0.q")}</AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">{t(`items.${k}.a` as "items.q0.a")}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </section>
  );
}
