"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors.generic");
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grain flex min-h-svh flex-col items-center justify-center gap-5 px-4 text-center">
      <h1 className="text-display relative z-10 text-[clamp(2.25rem,7vw,4.5rem)]">{t("title")}</h1>
      <p className="relative z-10 max-w-md text-pebble-400">{t("body")}</p>
      <Button className="relative z-10" onClick={reset}>{t("retry")}</Button>
    </main>
  );
}
