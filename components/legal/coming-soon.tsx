import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";

export async function ComingSoon({ page }: { page: "checkout" | "wishlist" | "login" }) {
  const t = await getTranslations("soon");
  return (
    <main className="grain mx-auto flex min-h-[60svh] max-w-xl flex-col items-center justify-center gap-5 px-4 py-20 text-center">
      <h1 className="text-display relative z-10 text-[clamp(2.5rem,7vw,4.5rem)]">{t(`${page}.title`)}</h1>
      <p className="relative z-10 text-pebble-400">{t(`${page}.body`)}</p>
      <Button asChild className="relative z-10">
        <Link href="/catalog">{t("cta")}</Link>
      </Button>
    </main>
  );
}
