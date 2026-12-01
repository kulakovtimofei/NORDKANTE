import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
  const messages = (await import(`../../messages/${locale}.json`)).default;
  // The admin UI exists in EN and RU only; German admins see English.
  if (!messages.admin || !Object.keys(messages.admin).length) {
    messages.admin = (await import("../../messages/en.json")).default.admin;
  }
  return { locale, messages };
});
