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
    <section aria-labelledby="home-faq" className="grain relative py-16 md:py-24">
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
