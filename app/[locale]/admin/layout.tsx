import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = { robots: { index: false, follow: false }, title: "Admin" };

export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  setRequestLocale((await params).locale);
  const admin = await requireAdmin();
  return (
    <AdminShell user={{ name: admin.name, email: admin.email }} preview={admin.preview}>
      {children}
    </AdminShell>
  );
}
