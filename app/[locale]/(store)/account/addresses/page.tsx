import { getTranslations, setRequestLocale } from "next-intl/server";
import { getMyAddresses } from "@/lib/account/addresses";
import { requireUser } from "@/lib/auth/require";
import { DeleteAddressButton } from "@/components/account/account-client";

export default async function AddressesPage({ params }: PageProps<"/[locale]/account/addresses">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations("account");
  const addresses = await getMyAddresses();
  const region = new Intl.DisplayNames([locale], { type: "region" });
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl uppercase">{t("nav.addresses")}</h2>
      {addresses.length === 0 ? (
        <p className="rounded-[16px] border border-dashed border-border p-8 text-center text-pebble-400">{t("addresses.empty")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 rounded-[16px] border border-border p-5 text-sm">
              <p>
                {a.isDefault && <span className="mb-2 inline-block rounded-full bg-aqua-400/10 px-2 py-0.5 text-xs text-aqua-400">{t("addresses.default")}</span>}
                <br />{a.name}<br />{a.street}<br />{a.postalCode} {a.city}<br />{region.of(a.country)}{a.phone && <><br />{a.phone}</>}
              </p>
              <DeleteAddressButton id={a.id} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
