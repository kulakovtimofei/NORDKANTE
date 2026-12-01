"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/lib/i18n/navigation";
import { requestPasswordReset, signIn, signInWithMagicLink, signUp, updatePassword, type AuthResult } from "@/actions/auth";

function Field({ id, label, error, ...props }: { id: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <input id={id} aria-invalid={!!error} className="h-12 w-full rounded-xl border border-input bg-transparent px-4 aria-invalid:border-buoy-500" {...props} />
    </div>
  );
}

function useAuthAction() {
  const t = useTranslations("auth.errors");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<AuthResult>, onOk?: (r: AuthResult & { ok: true }) => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(t(r.error as "GENERIC"));
      if (r.redirectTo) window.location.assign(r.redirectTo);
      else onOk?.(r);
    });
  return { pending, error, run };
}

const Err = ({ msg }: { msg: string | null }) => (msg ? <p role="alert" className="rounded-xl border border-buoy-500/40 bg-buoy-500/10 p-3 text-sm">{msg}</p> : null);

export function LoginForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { pending, error, run } = useAuthAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [magicSent, setMagicSent] = useState(false);
  return (
    <div className="space-y-5">
      {linkError && <Err msg={t("linkError")} />}
      <Err msg={error} />
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => signIn({ email, password, locale, next })); }}>
        <Field id="email" label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field id="password" label={t("login.password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex justify-end"><Link href="/forgot-password" className="text-sm text-aqua-400 underline-offset-4 hover:underline">{t("login.forgot")}</Link></div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending && <Loader2 className="animate-spin" />}{t("login.submit")}</Button>
      </form>
      <p className="flex items-center gap-3 text-xs text-pebble-400 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{t("login.or")}</p>
      {magicSent ? (
        <p role="status" className="rounded-xl border border-aqua-400/40 bg-aqua-400/10 p-3 text-sm">{t("login.magicSent")}</p>
      ) : (
        <Button variant="ghost" className="w-full" disabled={pending || !email} onClick={() => run(() => signInWithMagicLink({ email, locale, next }), () => setMagicSent(true))}>
          <Mail />{t("login.magic")}
        </Button>
      )}
      <p className="text-center text-sm"><Link href="/register" className="text-aqua-400 underline-offset-4 hover:underline">{t("login.noAccount")}</Link></p>
    </div>
  );
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { pending, error, run } = useAuthAction();
  const [f, setF] = useState({ fullName: "", email: "", password: "", terms: false });
  const [done, setDone] = useState(false);
  if (done) return <p role="status" className="rounded-xl border border-aqua-400/40 bg-aqua-400/10 p-4">{t("register.check")}</p>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => signUp({ ...f, locale }), () => setDone(true)); }}>
      <Err msg={error} />
      <Field id="name" label={t("register.name")} autoComplete="name" required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
      <Field id="email" label={t("email")} type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <div className="space-y-1">
        <Field id="password" label={t("login.password")} type="password" autoComplete="new-password" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <p className="text-xs text-pebble-400">{t("register.passwordHint")}</p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <Checkbox checked={f.terms} onCheckedChange={(v) => setF({ ...f, terms: v === true })} className="mt-0.5" />
        <span>
          {t.rich("register.terms", {
            terms: () => <Link href="/terms" className="text-aqua-400 underline underline-offset-4">{t("register.termsLink")}</Link>,
            privacy: () => <Link href="/privacy" className="text-aqua-400 underline underline-offset-4">{t("register.privacyLink")}</Link>,
          })}
        </span>
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending && <Loader2 className="animate-spin" />}{t("register.submit")}</Button>
      <p className="text-center text-sm"><Link href="/login" className="text-aqua-400 underline-offset-4 hover:underline">{t("register.haveAccount")}</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { pending, error, run } = useAuthAction();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status" className="rounded-xl border border-aqua-400/40 bg-aqua-400/10 p-4">{t("forgot.sent")}</p>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => requestPasswordReset({ email, locale }), () => setSent(true)); }}>
      <Err msg={error} />
      <Field id="email" label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("forgot.submit")}</Button>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { pending, error, run } = useAuthAction();
  const [password, setPassword] = useState("");
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => updatePassword({ password, locale })); }}>
      <Err msg={error} />
      <Field id="password" label={t("login.password")} type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("reset.submit")}</Button>
    </form>
  );
}
