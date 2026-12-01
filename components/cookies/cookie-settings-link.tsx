"use client";

import { useTranslations } from "next-intl";
import { useConsentStore } from "@/lib/consent/client";

export function CookieSettingsLink({ className }: { className?: string }) {
  const t = useTranslations("footer");
  const open = useConsentStore((s) => s.openDialog);
  return (
    <button type="button" onClick={open} className={className}>
      {t("cookieSettings")}
    </button>
  );
}
