import "server-only";
import { getTranslations } from "next-intl/server";
import { formatMoney } from "@/lib/format/money";
import type { OrderView } from "@/lib/orders/types";

type Mail = { to: string; subject: string; text: string };

/** Pluggable email: Resend when EMAIL_PROVIDER=resend + RESEND_API_KEY, otherwise logs to the console. */
export async function sendMail(mail: Mail) {
  if (process.env.EMAIL_PROVIDER === "resend" && process.env.RESEND_API_KEY) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "NORDKANTE <orders@example.com>", to: [mail.to], subject: mail.subject, text: mail.text }),
    });
    if (!r.ok) console.error("[email] resend failed", r.status);
    return;
  }
  console.info(`[email] to=${mail.to.replace(/(.).+(@.+)/, "$1***$2")} subject="${mail.subject}"`);
}

export async function sendOrderConfirmation(order: OrderView, link: string) {
  const locale = order.locale as "en" | "de" | "ru";
  const t = await getTranslations({ locale, namespace: "email.order" });
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const lines = order.items.map((i) => `${i.quantity} × ${i.name}${i.label ? ` (${i.label})` : ""} — ${m(i.lineTotal)}`).join("\n");
  await sendMail({
    to: order.email,
    subject: t("subject", { number: order.orderNumber }),
    text: [
      t("greeting", { name: order.shippingAddress.name }),
      t("intro", { number: order.orderNumber }),
      "",
      lines,
      "",
      `${t("total")}: ${m(order.total)} (${t("vat", { rate: order.vatRate, amount: m(order.vatIncluded) })})`,
      order.paymentMethod === "bank_transfer" ? t("bankTransfer") : t("cod"),
      "",
      t("track", { link }),
    ].join("\n"),
  });
}
