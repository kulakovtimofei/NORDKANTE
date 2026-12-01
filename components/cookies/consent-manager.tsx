"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Link } from "@/lib/i18n/navigation";
import { useConsentStore } from "@/lib/consent/client";
import { OPTIONAL_CATEGORIES, type Consent } from "@/lib/consent";

/** Banner on first visit + "Customize" dialog. Mounted once in the store layout. */
export function ConsentManager() {
  const t = useTranslations("cookies");
  const tc = useTranslations("common.actions");
  const { consent, ready, dialogOpen, init, save, openDialog, closeDialog } = useConsentStore();

  useEffect(() => init(), [init]);

  const all = (v: boolean) => ({ preferences: v, analytics: v, marketing: v });
  const showBanner = ready && !consent && !dialogOpen;

  return (
    <>
      {showBanner && (
        <section
          role="region"
          aria-label={t("bannerTitle")}
          data-testid="cookie-banner"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-[16px] border border-border bg-deep-800/95 p-5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-500 md:inset-x-6 md:bottom-6 md:p-6"
        >
          <div className="flex gap-4">
            <Cookie className="mt-0.5 hidden size-6 shrink-0 text-aqua-400 sm:block" aria-hidden="true" />
            <div className="min-w-0 space-y-3">
              <h2 className="font-display text-xl uppercase">{t("bannerTitle")}</h2>
              <p className="text-sm text-pebble-400">
                {t("bannerText")}{" "}
                <Link href="/cookies" className="text-aqua-400 underline-offset-4 hover:underline">
                  {t("policyLink")}
                </Link>
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button onClick={() => save(all(true))}>{t("acceptAll")}</Button>
                <Button variant="ghost" onClick={() => save(all(false))}>{t("rejectAll")}</Button>
                <Button variant="link" onClick={openDialog}>{t("customize")}</Button>
              </div>
            </div>
          </div>
        </section>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => (o ? openDialog() : closeDialog())}>
        <DialogContent closeLabel={tc("close")} className="max-w-xl">
          <DialogTitle className="pr-8 font-display text-2xl uppercase">{t("dialogTitle")}</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-pebble-400">{t("dialogText")}</DialogDescription>
          <ConsentForm initial={consent?.c} onSave={save} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function ConsentForm({ initial, onSave }: { initial?: Consent["c"]; onSave: (c: Consent["c"]) => void }) {
  const t = useTranslations("cookies");
  const [draft, setDraft] = useState<Consent["c"]>(initial ?? { preferences: false, analytics: false, marketing: false });
  const all = (v: boolean) => ({ preferences: v, analytics: v, marketing: v });
  const save = onSave;
  return (
    <>
          <ul className="mt-6 divide-y divide-border">
            <li className="flex items-start justify-between gap-4 py-4">
              <div>
                <p className="font-semibold">{t("categories.necessary.name")}</p>
                <p className="text-sm text-pebble-400">{t("categories.necessary.description")}</p>
              </div>
              <span className="shrink-0 rounded-full bg-foam-50/10 px-3 py-1 text-xs">{t("alwaysOn")}</span>
            </li>
            {OPTIONAL_CATEGORIES.map((c) => (
              <li key={c} className="flex items-start justify-between gap-4 py-4">
                <label htmlFor={`consent-${c}`} className="cursor-pointer">
                  <span className="block font-semibold">{t(`categories.${c}.name`)}</span>
                  <span className="block text-sm text-pebble-400">{t(`categories.${c}.description`)}</span>
                </label>
                <Switch id={`consent-${c}`} checked={draft[c]} onCheckedChange={(v) => setDraft((d) => ({ ...d, [c]: v }))} />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => save(all(false))}>{t("rejectAll")}</Button>
            <Button variant="outline" onClick={() => save(draft)}>{t("save")}</Button>
            <Button onClick={() => save(all(true))}>{t("acceptAll")}</Button>
          </div>
    </>
  );
}
