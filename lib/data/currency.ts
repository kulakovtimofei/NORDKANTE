import "server-only";
import { cookies } from "next/headers";
import { CURRENCY_COOKIE, isCurrency, type Currency } from "@/lib/format/money";

export async function getCurrency(): Promise<Currency> {
  const v = (await cookies()).get(CURRENCY_COOKIE)?.value;
  return isCurrency(v) ? v : "EUR";
}
