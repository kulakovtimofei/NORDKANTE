import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("errors.notFound");
  return (
    <main className="grain flex min-h-svh flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-display text-[clamp(2.5rem,8vw,5rem)]">{t("title")}</h1>
      <p className="max-w-md text-pebble-400">{t("body")}</p>
      <Link href="/" className="text-primary underline-offset-4 hover:underline">
        {t("back")}
      </Link>
    </main>
  );
}
