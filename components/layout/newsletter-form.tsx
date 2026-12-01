"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/** UI shell — the DB-backed signup (newsletter_subscribers) lands in Phase 11. */
export function NewsletterForm() {
  const t = useTranslations("footer");
  const [note, setNote] = useState(false);
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        setNote(true);
      }}
    >
      <label className="sr-only" htmlFor="footer-email">{t("emailLabel")}</label>
      <input
        id="footer-email"
        type="email"
        required
        autoComplete="email"
        placeholder={t("emailLabel")}
        className="h-11 min-w-0 flex-1 rounded-full border border-input bg-transparent px-5 text-sm placeholder:text-pebble-400"
      />
      <Button type="submit">{t("subscribe")}</Button>
      {note && <p role="status" className="text-xs text-aqua-400 sm:basis-full">{t("newsletterSoon")}</p>}
    </form>
  );
}
