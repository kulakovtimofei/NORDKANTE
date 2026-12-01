import { getLocale, getTranslations } from "next-intl/server";
import { Fish, Headset, ShieldCheck, Truck } from "lucide-react";
import { formatMoney, type Currency } from "@/lib/format/money";

export async function UspStrip({ freeShippingThreshold, currency, usdRate }: { freeShippingThreshold: number; currency: Currency; usdRate: number }) {
  const t = await getTranslations("home.usp");
  const locale = await getLocale();
  const amount = formatMoney(freeShippingThreshold, { locale, currency, usdRate, fractionDigits: 0 });
  const items = [
    { key: "shipping", Icon: Truck },
    { key: "service", Icon: Headset },
    { key: "payment", Icon: ShieldCheck },
    { key: "anglers", Icon: Fish },
  ] as const;
  return (
    <section id="home-usp" aria-label={t("label")} className="border-y border-border bg-deep-800">
      <ul className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x md:px-4">
        {items.map(({ key, Icon }) => (
          <li key={key} className="flex items-start gap-3 px-4 py-5 md:px-6 lg:py-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-aqua-400/10 text-aqua-400">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-lg leading-tight uppercase">{t(`${key}.title`)}</h3>
              <p className="mt-1 text-sm text-pebble-400">{t(`${key}.body`, { amount })}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
