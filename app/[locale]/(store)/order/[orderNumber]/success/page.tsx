import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { getOrderForViewer } from "@/lib/orders/service";
import { getSessionUser } from "@/lib/auth/session";
import { getCatalog } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/format/money";
import { Confetti } from "@/components/order/confetti";
import { OrderDetails } from "@/components/order/order-details";
import type { Locale } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/order/[orderNumber]/success">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("order"), robots: { index: false, follow: false } };
}

export default async function SuccessPage({ params, searchParams }: PageProps<"/[locale]/order/[orderNumber]/success">) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);
  const tk = (await searchParams).t;
  const user = await getSessionUser();
  const order = await getOrderForViewer(orderNumber, { token: typeof tk === "string" ? tk : null, userId: user?.id });
  const t = await getTranslations("order");
  if (!order) {
    return (
      <main className="mx-auto grid min-h-[50svh] max-w-xl place-items-center px-4 py-20 text-center">
        <p className="text-pebble-400">{t("notFound")}</p>
      </main>
    );
  }
  const snap = await getCatalog((await getLocale()) as Locale);
  const bank = snap.settings.bankDetails;
  const total = formatMoney(order.total, { locale, currency: "EUR", usdRate: 1 });
  return (
    <main className="mx-auto max-w-[1280px] space-y-10 px-4 pt-10 pb-24 md:px-10">
      <Confetti />
      <header className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-14 text-aqua-400" aria-hidden="true" />
        <h1 className="text-display text-[clamp(2.5rem,7vw,5rem)]">{t("success.title")}</h1>
        <p className="mx-auto max-w-2xl text-pebble-400">{t("success.subtitle", { number: order.orderNumber, email: order.email })}</p>
        <p className="inline-flex rounded-full border border-aqua-400/40 bg-aqua-400/10 px-4 py-1 font-mono text-sm text-aqua-400">{order.orderNumber} · {t(`status.${order.status}` as "status.processing")}</p>
      </header>

      {order.paymentMethod === "bank_transfer" ? (
        <section aria-labelledby="bank" className="mx-auto max-w-2xl rounded-[16px] border border-aqua-400/40 bg-card p-6">
          <h2 id="bank" className="font-display text-2xl uppercase">{t("success.bankTitle")}</h2>
          <p className="mt-2 text-sm text-pebble-400">{t("success.bankBody")}</p>
          <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
            <dt className="text-pebble-400">{t("success.holder")}</dt><dd>{bank.account_holder}</dd>
            <dt className="text-pebble-400">IBAN</dt><dd className="font-mono break-all">{bank.iban}</dd>
            <dt className="text-pebble-400">BIC</dt><dd className="font-mono">{bank.bic}</dd>
            <dt className="text-pebble-400">{t("success.reference")}</dt><dd className="font-mono">{order.orderNumber}</dd>
            <dt className="text-pebble-400">{t("success.amount")}</dt><dd className="font-mono">{total}</dd>
          </dl>
        </section>
      ) : order.paymentMethod === "cash_on_delivery" ? (
        <p className="mx-auto max-w-2xl rounded-[16px] border border-border bg-card p-6 text-center">{t("success.codBody", { amount: total })}</p>
      ) : null}

      <OrderDetails order={order} />

      <div className="flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-pebble-400">{user ? null : t("success.bookmark")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {user ? (
            <Button asChild><Link href={`/account/orders/${order.orderNumber}`}>{t("success.track")}</Link></Button>
          ) : (
            <Button variant="ghost" asChild className="h-auto min-h-11 max-w-full py-2.5 text-center whitespace-normal"><Link href="/register">{t("success.createAccount")}</Link></Button>
          )}
          <Button variant={user ? "ghost" : "default"} asChild><Link href="/catalog">{t("success.continue")}</Link></Button>
        </div>
      </div>
    </main>
  );
}
