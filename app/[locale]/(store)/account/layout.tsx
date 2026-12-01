import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/lib/auth/session";
import { Link } from "@/lib/i18n/navigation";
import { LogoutButton } from "@/components/account/account-client";

export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/account">) {
  const { locale } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/account`);
  const t = await getTranslations("account");
  const nav = [
    ["/account", t("nav.overview")],
    ["/account/orders", t("nav.orders")],
    ["/account/addresses", t("nav.addresses")],
    ["/account/profile", t("nav.profile")],
    ["/wishlist", t("nav.wishlist")],
  ] as const;
  return (
    <main className="mx-auto max-w-[1280px] px-4 pt-8 pb-24 md:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-pebble-400 uppercase">{t("title")}</p>
          <h1 className="text-display text-[clamp(2.25rem,6vw,4rem)]">{t("hello", { name: user.fullName ?? user.email })}</h1>
        </div>
        <LogoutButton />
      </div>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label={t("title")}>
          <ul className="flex gap-2 overflow-x-auto md:flex-col">
            {nav.map(([href, label]) => (
              <li key={href}><Link href={href} className="block rounded-full px-4 py-2 text-sm whitespace-nowrap hover:bg-foam-50/5 hover:text-aqua-400">{label}</Link></li>
            ))}
            {user.role === "admin" && <li><Link href="/admin" className="block rounded-full px-4 py-2 text-sm text-aqua-400 hover:bg-foam-50/5">{t("nav.admin")}</Link></li>}
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </main>
  );
}
