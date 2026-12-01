import { setRequestLocale } from "next-intl/server";
import { ComingSoon } from "@/components/legal/coming-soon";

export const metadata = { robots: { index: false } };

export default async function Page({ params }: PageProps<"/[locale]/wishlist">) {
  setRequestLocale((await params).locale);
  return <ComingSoon page="wishlist" />;
}
