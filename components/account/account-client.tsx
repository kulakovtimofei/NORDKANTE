"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/actions/auth";
import { deleteAddress, requestAccountDeletion, updateProfile } from "@/actions/account";
import { routing } from "@/lib/i18n/routing";

export function LogoutButton() {
  const t = useTranslations("account");
  const locale = useLocale();
  const [pending, start] = useTransition();
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(async () => { const r = await signOut(locale); if (r.ok && r.redirectTo) window.location.assign(r.redirectTo); })}>
      <LogOut />{t("logout")}
    </Button>
  );
}

export function ProfileForm({ initial }: { initial: { fullName: string; phone: string; preferredLocale: string } }) {
  const t = useTranslations("account.profile");
  const ta = useTranslations("auth");
  const tl = useTranslations("common.locale");
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const input = "h-12 w-full rounded-xl border border-input bg-transparent px-4";
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => setStatus((await updateProfile(f)).ok ? "saved" : "error")); }}>
      <div className="space-y-1.5"><label htmlFor="pf-name" className="text-sm font-semibold">{ta("register.name")}</label><input id="pf-name" className={input} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoComplete="name" /></div>
      <div className="space-y-1.5"><label htmlFor="pf-phone" className="text-sm font-semibold">{t("phone")}</label><input id="pf-phone" type="tel" className={input} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></div>
      <div className="space-y-1.5">
        <label htmlFor="pf-lang" className="text-sm font-semibold">{t("language")}</label>
        <select id="pf-lang" className={`${input} bg-card`} value={f.preferredLocale} onChange={(e) => setF({ ...f, preferredLocale: e.target.value })}>
          {routing.locales.map((l) => <option key={l} value={l}>{tl(l)}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{t("save")}</Button>
        {status === "saved" && <p role="status" className="text-sm text-aqua-400">{t("saved")}</p>}
        {status === "error" && <p role="alert" className="text-sm text-buoy-500">{ta("errors.GENERIC")}</p>}
      </div>
    </form>
  );
}

export function DeleteAccount() {
  const t = useTranslations("account.profile.delete");
  const [done, setDone] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <p role="status" className="text-sm text-aqua-400">{t("done")}</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-pebble-400">{t("body")}</p>
      {!confirm ? (
        <Button variant="outline" onClick={() => setConfirm(true)}>{t("title")}</Button>
      ) : (
        <Button variant="destructive" disabled={pending} onClick={() => start(async () => setDone((await requestAccountDeletion()).ok))}>{t("submit")}</Button>
      )}
    </div>
  );
}

export function DeleteAddressButton({ id }: { id: string }) {
  const t = useTranslations("account.addresses");
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} aria-label={t("delete")} onClick={() => start(async () => { await deleteAddress({ id }); })} className="rounded-full p-2 text-pebble-400 hover:text-buoy-500">
      <Trash2 className="size-4" />
    </button>
  );
}
