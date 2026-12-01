import { setRequestLocale } from "next-intl/server";
import { ComingSoon } from "@/components/legal/coming-soon";

export const metadata = { robots: { index: false } };

export default async function Page({ params }: PageProps<"/[locale]/checkout">) {
  setRequestLocale((await params).locale);
  return <ComingSoon page="checkout" />;
}
