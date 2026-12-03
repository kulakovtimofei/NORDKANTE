"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { checkoutPreview } from "@/actions/cart";
import { placeOrderAction } from "@/actions/checkout";
import { addressSchema, contactSchema, paymentSchema, postalOk, reviewSchema } from "@/lib/checkout/schema";
import type { CartView } from "@/lib/cart/types";
import type { PlaceOrderError } from "@/lib/orders/types";
import { cn } from "@/lib/utils";

type Method = "cash_on_delivery" | "bank_transfer" | "stripe";
type Form = {
  email: string; name: string; street: string; postalCode: string; city: string; country: string; phone: string;
  shippingMethod: "standard" | "express"; paymentMethod: Method | ""; terms: boolean; customerNote: string;
};
type Saved = { id: string; name: string; street: string; city: string; postalCode: string; country: string; phone: string | null };

const STEPS = ["contact", "shipping", "payment", "review"] as const;

export function CheckoutForm({
  userEmail,
  countries,
  homeCountry,
  paymentMethods,
  rates,
  saved,
}: {
  userEmail: string | null;
  countries: string[];
  homeCountry: string;
  paymentMethods: Method[];
  rates: { standard: number; express: number };
  saved: Saved[];
}) {
  const t = useTranslations("checkout");
  const ts = useTranslations("cart.summary");
  const locale = useLocale();
  const router = useRouter();
  const { format } = useMoney();
  const { cart: liveCart, ready } = useCart();
  const def = saved[0];
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({
    email: userEmail ?? "", name: def?.name ?? "", street: def?.street ?? "", postalCode: def?.postalCode ?? "", city: def?.city ?? "",
    country: def?.country ?? homeCountry, phone: def?.phone ?? "", shippingMethod: "standard",
    paymentMethod: paymentMethods.length === 1 ? paymentMethods[0] : "", terms: false, customerNote: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placeError, setPlaceError] = useState<PlaceOrderError | null>(null);
  const [preview, setPreview] = useState<CartView | null>(null);
  const [placing, startPlacing] = useTransition();
  const [summaryOpen, setSummaryOpen] = useState(false);

  const regionName = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const sortedCountries = useMemo(() => [...countries].sort((a, b) => (regionName.of(a) ?? a).localeCompare(regionName.of(b) ?? b, locale)), [countries, regionName, locale]);

  // Server-computed totals for the chosen country + shipping method.
  useEffect(() => {
    let alive = true;
    checkoutPreview({ locale, country: form.country, shippingMethod: form.shippingMethod }).then((r) => alive && setPreview(r.cart));
    return () => {
      alive = false;
    };
  }, [locale, form.country, form.shippingMethod, liveCart.count, liveCart.promoCode]);

  const cart = preview ?? liveCart;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validate = (i: number) => {
    const res =
      i === 0 ? contactSchema.safeParse(form)
      : i === 1 ? addressSchema.safeParse(form)
      : i === 2 ? paymentSchema.safeParse({ paymentMethod: form.paymentMethod || undefined })
      : reviewSchema.safeParse({ terms: form.terms || undefined, customerNote: form.customerNote || undefined });
    const errs: Record<string, string> = {};
    if (!res.success) for (const issue of res.error.issues) errs[String(issue.path[0])] = issue.message;
    if (i === 1 && !errs.postalCode && !postalOk(form.country, form.postalCode)) errs.postalCode = "postalCode";
    setErrors(errs);
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return false;
    }
    return true;
  };

  const next = () => validate(step) && setStep((s) => s + 1);

  const submit = () => {
    if (!validate(3)) return;
    setPlaceError(null);
    startPlacing(async () => {
      const r = await placeOrderAction({ ...form, locale, phone: form.phone || undefined, customerNote: form.customerNote || undefined });
      if (r.ok) {
        window.location.assign(r.redirectTo);
        return;
      }
      setPlaceError(r.error);
      if (r.fieldErrors) {
        setErrors(r.fieldErrors);
        const f = Object.keys(r.fieldErrors)[0];
        setStep(["email"].includes(f) ? 0 : ["paymentMethod"].includes(f) ? 2 : ["terms", "customerNote"].includes(f) ? 3 : 1);
      }
      if (r.error.code === "INSUFFICIENT_STOCK" || r.error.code === "PROMO") router.refresh();
    });
  };

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <label htmlFor={`co-${k}`} className="text-sm font-semibold">{label}</label>
      <input
        id={`co-${k}`}
        value={form[k] as string}
        onChange={(e) => set(k, e.target.value as never)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `co-${k}-err` : undefined}
        className={cn("h-12 w-full rounded-xl border bg-transparent px-4", errors[k] ? "border-buoy-500" : "border-input")}
        {...props}
      />
      {errors[k] && <p id={`co-${k}-err`} className="text-sm text-buoy-500">{t(`errors.${errors[k]}` as "errors.email")}</p>}
    </div>
  );

  if (!ready) {
    return (
      <div className="grid min-h-[40vh] place-items-center" aria-busy="true">
        <Loader2 className="size-6 animate-spin text-aqua-400" aria-hidden="true" />
      </div>
    );
  }
  if (!liveCart.items.length) {
    return (
      <div className="grid place-items-center gap-4 rounded-[16px] border border-dashed border-border p-12 text-center">
        <p className="text-pebble-400">{t("empty")}</p>
        <Button asChild><Link href="/catalog">{t("next")}</Link></Button>
      </div>
    );
  }

  const country = regionName.of(form.country) ?? form.country;
  const summary = (
    <div className="space-y-4">
      <ul className="space-y-3">
        {cart.items.map((i) => (
          <li key={i.variantId} className="flex items-center gap-3 text-sm">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-deep-800">
              {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
              <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-aqua-400 font-mono text-[10px] text-abyss-950">{i.quantity}</span>
            </div>
            <span className="min-w-0 flex-1 truncate">{i.name}</span>
            <span className="font-mono">{format(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-pebble-400">{ts("shipping")}</dt><dd className="font-mono">{cart.totals.shipping ? format(cart.totals.shipping) : ts("free")}</dd></div>
        {cart.totals.discount > 0 && <div className="flex justify-between text-aqua-400"><dt>{cart.promoCode}</dt><dd className="font-mono">−{format(cart.totals.discount)}</dd></div>}
        <div className="flex justify-between border-t border-border pt-3 text-base font-semibold"><dt>{ts("total")}</dt><dd className="font-mono text-xl">{format(cart.totals.total)}</dd></div>
        <div className="flex justify-between text-xs text-pebble-400"><dt>{t("summary.vat", { rate: cart.totals.vatRate, country })}</dt><dd className="font-mono">{format(cart.totals.vatIncluded)}</dd></div>
      </dl>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      {/* Mobile collapsible summary */}
      <div className="rounded-[16px] border border-border lg:hidden">
        <button type="button" onClick={() => setSummaryOpen((o) => !o)} aria-expanded={summaryOpen} className="flex w-full items-center justify-between p-4 text-sm font-semibold">
          {t("summary.toggle", { total: format(cart.totals.total) })}
          <ChevronDown className={cn("size-4 transition-transform", summaryOpen && "rotate-180")} />
        </button>
        {summaryOpen && <div className="border-t border-border p-4">{summary}</div>}
      </div>

      <div className="min-w-0 space-y-4">
        <ol className="flex flex-wrap gap-2" aria-label={t("stepOf", { n: step + 1, total: 4 })}>
          {STEPS.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                disabled={i > step}
                onClick={() => i < step && setStep(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm", i === step ? "border-aqua-400 text-aqua-400" : i < step ? "border-border hover:border-aqua-400" : "border-border text-pebble-400 opacity-60")}
              >
                <span className={cn("grid size-5 place-items-center rounded-full font-mono text-[11px]", i < step ? "bg-aqua-400 text-abyss-950" : "bg-foam-50/10")}>{i < step ? <Check className="size-3" /> : i + 1}</span>
                {t(`steps.${s}`)}
              </button>
            </li>
          ))}
        </ol>

        {placeError && (
          <div role="alert" className="space-y-2 rounded-[16px] border border-buoy-500/50 bg-buoy-500/10 p-4 text-sm">
            <p className="font-semibold">{t(`placeErrors.${placeError.code}`)}</p>
            {placeError.code === "INSUFFICIENT_STOCK" && (
              <ul className="list-inside list-disc">
                {placeError.items.map((it, i) => <li key={i}>{t("placeErrors.stockItem", it)}</li>)}
              </ul>
            )}
            {(placeError.code === "INSUFFICIENT_STOCK" || placeError.code === "PROMO") && (
              <Link href="/cart" className="inline-block text-aqua-400 underline underline-offset-4">→ {t("back")}</Link>
            )}
          </div>
        )}

        <section aria-labelledby="co-step" className="rounded-[16px] border border-border bg-card p-5 md:p-8">
          <h2 id="co-step" className="mb-6 font-display text-2xl uppercase">{t(`steps.${STEPS[step]}`)}</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (step < 3) next(); else submit(); }} noValidate className="space-y-5">
            {step === 0 && (
              <>
                {field("email", t("contact.email"), { type: "email", autoComplete: "email", readOnly: !!userEmail })}
                {userEmail ? (
                  <p className="text-sm text-pebble-400">{t("contact.loggedIn", { email: userEmail })}</p>
                ) : (
                  <div className="space-y-1 text-sm text-pebble-400">
                    <p>{t("contact.guest")} <Link href={{ pathname: "/login", query: { next: "/checkout" } }} className="text-aqua-400 underline underline-offset-4">{t("contact.haveAccount")}</Link></p>
                    <p>{t("contact.createAccount")}</p>
                  </div>
                )}
              </>
            )}

            {step === 1 && (
              <>
                {saved.length > 1 && (
                  <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-semibold">{t("address.saved")}</legend>
                    {saved.map((a) => (
                      <button key={a.id} type="button" onClick={() => setForm((f) => ({ ...f, name: a.name, street: a.street, postalCode: a.postalCode, city: a.city, country: a.country, phone: a.phone ?? "" }))} className="block w-full rounded-xl border border-border p-3 text-left text-sm hover:border-aqua-400">
                        {a.name}, {a.street}, {a.postalCode} {a.city}, {regionName.of(a.country)}
                      </button>
                    ))}
                  </fieldset>
                )}
                {field("name", t("address.name"), { autoComplete: "name" })}
                {field("street", t("address.street"), { autoComplete: "street-address" })}
                <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                  {field("postalCode", t("address.postalCode"), { autoComplete: "postal-code", inputMode: "text" })}
                  {field("city", t("address.city"), { autoComplete: "address-level2" })}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="co-country" className="text-sm font-semibold">{t("address.country")}</label>
                  <select id="co-country" value={form.country} onChange={(e) => set("country", e.target.value)} autoComplete="country" className="h-12 w-full rounded-xl border border-input bg-card px-4">
                    {sortedCountries.map((c) => <option key={c} value={c}>{regionName.of(c)}</option>)}
                  </select>
                </div>
                {field("phone", t("address.phone"), { type: "tel", autoComplete: "tel" })}
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-semibold">{t("shippingMethod.label")}</legend>
                  {(["standard", "express"] as const).map((m) => (
                    <label key={m} className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4", form.shippingMethod === m ? "border-aqua-400 bg-aqua-400/5" : "border-border")}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="shippingMethod" checked={form.shippingMethod === m} onChange={() => set("shippingMethod", m)} className="accent-[var(--aqua-400)]" />
                        {t(`shippingMethod.${m}`)}
                      </span>
                      <span className="font-mono text-sm">{m === "standard" && cart.totals.freeShipping ? ts("free") : format(rates[m])}</span>
                    </label>
                  ))}
                </fieldset>
              </>
            )}

            {step === 2 && (
              <fieldset className="space-y-2" aria-describedby={errors.paymentMethod ? "co-pay-err" : undefined}>
                <legend className="sr-only">{t("payment.label")}</legend>
                {(["bank_transfer", "cash_on_delivery", "stripe"] as const).map((m) => {
                  const enabled = paymentMethods.includes(m);
                  return (
                    <label key={m} className={cn("flex items-start gap-3 rounded-xl border p-4", !enabled && "cursor-not-allowed opacity-50", form.paymentMethod === m ? "border-aqua-400 bg-aqua-400/5" : "border-border", enabled && "cursor-pointer")}>
                      <input type="radio" name="paymentMethod" disabled={!enabled} checked={form.paymentMethod === m} onChange={() => set("paymentMethod", m)} className="mt-1 accent-[var(--aqua-400)]" />
                      <span>
                        <span className="block font-semibold">{t(`payment.${m}`)}</span>
                        <span className="block text-sm text-pebble-400">{t(`payment.${m}Hint`)}</span>
                      </span>
                    </label>
                  );
                })}
                {errors.paymentMethod && <p id="co-pay-err" className="text-sm text-buoy-500">{t("errors.payment")}</p>}
              </fieldset>
            )}

            {step === 3 && (
              <>
                <dl className="grid gap-4 text-sm sm:grid-cols-3">
                  <div><dt className="mb-1 text-pebble-400">{t("review.contact")}</dt><dd>{form.email}</dd></div>
                  <div><dt className="mb-1 text-pebble-400">{t("review.shipTo")}</dt><dd>{form.name}<br />{form.street}<br />{form.postalCode} {form.city}<br />{country}</dd></div>
                  <div><dt className="mb-1 text-pebble-400">{t("review.method")}</dt><dd>{t(`shippingMethod.${form.shippingMethod}`)}<br />{form.paymentMethod && t(`payment.${form.paymentMethod}`)}</dd></div>
                </dl>
                <div className="space-y-1.5">
                  <label htmlFor="co-note" className="text-sm font-semibold">{t("review.note")}</label>
                  <textarea id="co-note" value={form.customerNote} onChange={(e) => set("customerNote", e.target.value)} maxLength={500} rows={3} className="w-full rounded-xl border border-input bg-transparent p-3" />
                </div>
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <Checkbox checked={form.terms} onCheckedChange={(v) => set("terms", v === true)} aria-invalid={!!errors.terms} className="mt-0.5" />
                  <span>
                    {t.rich("review.terms", {
                      terms: () => <Link href="/terms" className="text-aqua-400 underline underline-offset-4">{t("review.termsLink")}</Link>,
                      withdrawal: () => <Link href="/withdrawal" className="text-aqua-400 underline underline-offset-4">{t("review.withdrawalLink")}</Link>,
                    })}
                  </span>
                </label>
                {errors.terms && <p className="text-sm text-buoy-500">{t("errors.terms")}</p>}
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {step > 0 ? <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>{t("back")}</Button> : <span />}
              {step < 3 ? (
                <Button type="submit">{t("next")}</Button>
              ) : (
                <Button type="submit" size="lg" disabled={placing} className="min-w-0 whitespace-normal">
                  {placing ? <Loader2 className="animate-spin" /> : <Lock />}
                  {placing ? t("review.placing") : t("review.place")}
                </Button>
              )}
            </div>
          </form>
        </section>
      </div>

      <aside className="hidden h-fit rounded-[16px] border border-border bg-card p-6 lg:sticky lg:top-24 lg:block">{summary}</aside>
    </div>
  );
}
