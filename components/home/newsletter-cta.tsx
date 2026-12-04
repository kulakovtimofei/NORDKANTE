"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { subscribeNewsletter } from "@/actions/newsletter";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/lib/i18n/navigation";

/** Newsletter CTA with explicit, unticked consent (GDPR / UWG) and double opt-in notice. Stores the address only after the emailed link is confirmed. */
export function NewsletterCta() {
  const t = useTranslations("home.newsletter");
  const tf = useTranslations("footer");
  const [agreed, setAgreed] = useState(false);
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "sent" | "INVALID" | "CONSENT" | "RATE_LIMITED" | "UNAVAILABLE">("idle");
  const [pending, start] = useTransition();
  return (
    <section aria-labelledby="home-newsletter" className="relative overflow-hidden bg-aqua-400 text-abyss-950">
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-aqua-200/60 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-14 md:px-10 md:py-20 lg:grid-cols-2">
        <div>
          <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-abyss-950 text-aqua-400 shadow-lg" aria-hidden="true"><Send className="size-6 -translate-x-px translate-y-px -rotate-12" /></span>
          <h2 id="home-newsletter" className="heading-lg">{t("title")}</h2>
          <p className="mt-3 max-w-xl text-abyss-950/80">{t("body")}</p>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email") ?? "");
            start(async () => {
              const r = await subscribeNewsletter({ email, locale, consent: agreed, source: "home" });
              setStatus(r.ok ? "sent" : (r.error ?? "INVALID"));
            });
          }}
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="nl-email" className="sr-only">{tf("emailLabel")}</label>
            <input
              id="nl-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={tf("emailLabel")}
              className="h-13 min-w-0 flex-1 rounded-full border border-abyss-950/20 bg-foam-50 px-6 text-base placeholder:text-abyss-950/50"
            />
            <Button type="submit" size="lg" disabled={!agreed || pending} className="bg-abyss-950 text-aqua-400 hover:bg-tide-600 hover:shadow-none">
              {tf("subscribe")}
            </Button>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5 border-abyss-950/40 data-[state=checked]:border-abyss-950 data-[state=checked]:bg-abyss-950 data-[state=checked]:text-aqua-400" required />
            <span>
              {t("consent")}{" "}
              <Link href="/privacy" className="underline underline-offset-4">{t("privacy")}</Link>
            </span>
          </label>
          <p className="text-xs text-abyss-950/70">{t("doubleOptIn")}</p>
          <p role="status" aria-live="polite" className="text-sm font-semibold empty:hidden">
            {status === "sent" ? t("sent") : status !== "idle" ? t(`error.${status}`) : ""}
          </p>
        </form>
      </div>
    </section>
  );
}
