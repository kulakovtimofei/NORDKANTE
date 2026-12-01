"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Link } from "@/lib/i18n/navigation";
import { useConsentStore } from "@/lib/consent/client";
import { CONSENT_SERVICES, OPTIONAL_CATEGORIES, type Consent, type ConsentCategory } from "@/lib/consent";

/**
 * Consent banner + settings, designed for German requirements (§ 25 TDDDG, GDPR, DSK guidance):
 * – "Reject all" on the first layer, visually equal to "Accept all" (no nudging);
 * – nothing pre-selected, no tracking before a choice, no cookie wall (store stays usable);
 * – imprint & privacy reachable from the banner; per-service disclosure in the settings;
 * – withdrawal as easy as consent (footer link → settings → "withdraw all").
 */
export function ConsentManager() {
  const t = useTranslations("cookies");
  const tc = useTranslations("common.actions");
  const { consent, ready, dialogOpen, init, save, openDialog, closeDialog } = useConsentStore();

  useEffect(() => init(), [init]);

  const all = (v: boolean) => ({ preferences: v, analytics: v, marketing: v });
  const showBanner = ready && !consent && !dialogOpen;
  // Equal-weight buttons: same size, same visual prominence.
  const equal = "min-w-40 flex-1 sm:flex-none";

  return (
    <>
      {showBanner && (
        <section
          role="region"
          aria-label={t("bannerTitle")}
          data-testid="cookie-banner"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-h-[85svh] max-w-3xl overflow-y-auto rounded-[16px] border border-border bg-deep-800/95 p-5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-500 md:inset-x-6 md:bottom-6 md:p-6"
        >
          <h2 className="font-display text-xl uppercase">{t("bannerTitle")}</h2>
          <p className="mt-2 text-sm text-pebble-400">{t("bannerText")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className={equal} onClick={() => save(all(true))}>{t("acceptAll")}</Button>
            <Button className={equal} onClick={() => save(all(false))}>{t("rejectAll")}</Button>
            <Button variant="ghost" className={equal} onClick={openDialog}>{t("customize")}</Button>
          </div>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href="/imprint" className="text-aqua-400 underline-offset-4 hover:underline">{t("imprint")}</Link>
            <Link href="/privacy" className="text-aqua-400 underline-offset-4 hover:underline">{t("privacy")}</Link>
            <Link href="/cookies" className="text-aqua-400 underline-offset-4 hover:underline">{t("policyLink")}</Link>
          </p>
        </section>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => (o ? openDialog() : closeDialog())}>
        <DialogContent closeLabel={tc("close")} className="max-w-2xl">
          <DialogTitle className="pr-8 font-display text-2xl uppercase">{t("dialogTitle")}</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-pebble-400">{t("dialogText")}</DialogDescription>
          <ConsentForm key={consent?.d ?? "none"} initial={consent?.c} hasConsent={!!consent} onSave={save} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function ServiceDetails({ category }: { category: ConsentCategory }) {
  const t = useTranslations("cookies");
  const services = CONSENT_SERVICES.filter((s) => s.category === category);
  if (!services.length) return null;
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-aqua-400 underline-offset-4 hover:underline">{t("showDetails")}</summary>
      <div className="mt-2 space-y-3">
        {services.map((s) => (
          <dl key={s.providerKey + s.cookies.join()} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-foam-50/5 p-3">
            <dt className="text-pebble-400">{t("details.provider")}</dt>
            <dd>{t(`details.${s.providerKey}`)}</dd>
            <dt className="text-pebble-400">Cookies</dt>
            <dd className="font-mono break-all">{s.cookies.join(", ")}</dd>
            <dt className="text-pebble-400">{t("details.duration")}</dt>
            <dd>{t(`durations.${s.durationKey}` as "durations.30days")}</dd>
            <dt className="text-pebble-400">{t("details.transfer")}</dt>
            <dd>{s.transferKey === "none" ? t("details.none") : t(`details.${s.transferKey}`)}</dd>
            <dt className="text-pebble-400">{t("details.legal")}</dt>
            <dd>{category === "necessary" ? t("details.basisNecessary") : t("details.basisConsent")}</dd>
          </dl>
        ))}
      </div>
    </details>
  );
}

function ConsentForm({ initial, hasConsent, onSave }: { initial?: Consent["c"]; hasConsent: boolean; onSave: (c: Consent["c"]) => void }) {
  const t = useTranslations("cookies");
  const [draft, setDraft] = useState<Consent["c"]>(initial ?? { preferences: false, analytics: false, marketing: false });
  const all = (v: boolean) => ({ preferences: v, analytics: v, marketing: v });
  const equal = "min-w-36 flex-1 sm:flex-none";
  return (
    <>
      <ul className="mt-6 divide-y divide-border">
        <li className="py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold">{t("categories.necessary.name")}</p>
              <p className="text-sm text-pebble-400">{t("categories.necessary.description")}</p>
            </div>
            <span className="shrink-0 rounded-full bg-foam-50/10 px-3 py-1 text-xs">{t("alwaysOn")}</span>
          </div>
          <ServiceDetails category="necessary" />
        </li>
        {OPTIONAL_CATEGORIES.map((c) => (
          <li key={c} className="py-4">
            <div className="flex items-start justify-between gap-4">
              <label htmlFor={`consent-${c}`} className="cursor-pointer">
                <span className="block font-semibold">{t(`categories.${c}.name`)}</span>
                <span className="block text-sm text-pebble-400">{t(`categories.${c}.description`)}</span>
              </label>
              <Switch id={`consent-${c}`} checked={draft[c]} onCheckedChange={(v) => setDraft((d) => ({ ...d, [c]: v }))} />
            </div>
            <ServiceDetails category={c} />
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button className={equal} onClick={() => onSave(all(false))}>{t("rejectAll")}</Button>
        <Button className={equal} onClick={() => onSave(all(true))}>{t("acceptAll")}</Button>
        <Button variant="ghost" className={equal} onClick={() => onSave(draft)}>{t("save")}</Button>
      </div>
      {hasConsent && (
        <button type="button" onClick={() => onSave(all(false))} className="mt-4 text-xs text-pebble-400 underline underline-offset-4 hover:text-buoy-500">
          {t("withdraw")}
        </button>
      )}
    </>
  );
}
