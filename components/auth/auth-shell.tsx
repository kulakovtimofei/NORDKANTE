import { getTranslations } from "next-intl/server";
import { authAvailable } from "@/lib/auth/session";

export async function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <main className="grain relative flex min-h-[70svh] items-center justify-center px-4 py-16">
      <div className="relative z-10 w-full max-w-md space-y-6 rounded-[16px] border border-border bg-card p-6 md:p-8">
        <div>
          <h1 className="text-display text-[clamp(2rem,6vw,3rem)]">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-pebble-400">{subtitle}</p>}
        </div>
        {authAvailable() ? children : <p role="status" className="rounded-xl border border-border p-4 text-sm text-pebble-400">{t("unavailable")}</p>}
      </div>
    </main>
  );
}
