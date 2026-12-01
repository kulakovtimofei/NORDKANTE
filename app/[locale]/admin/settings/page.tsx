import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { SettingsView } from "@/components/admin/sections";

export default async function Psettings({ params }: PageProps<"/[locale]/admin/settings">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <SettingsView initial={await ops().settings()} />;
}
