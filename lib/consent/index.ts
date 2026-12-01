/** GDPR consent model shared by server and client. Cookie: tl_consent (12 months). */
export const CONSENT_COOKIE = "tl_consent";
/** Bump to re-ask everybody (e.g. after adding a new tracker). */
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

export const OPTIONAL_CATEGORIES = ["preferences", "analytics", "marketing"] as const;
export type ConsentCategory = "necessary" | (typeof OPTIONAL_CATEGORIES)[number];

export type Consent = {
  v: number;
  d: string;
  c: Record<(typeof OPTIONAL_CATEGORIES)[number], boolean>;
};

export function parseConsent(raw: string | undefined | null): Consent | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<Consent>;
    if (parsed?.v !== CONSENT_VERSION || typeof parsed.c !== "object" || !parsed.c) return null;
    return {
      v: parsed.v,
      d: String(parsed.d ?? ""),
      c: {
        preferences: parsed.c.preferences === true,
        analytics: parsed.c.analytics === true,
        marketing: parsed.c.marketing === true,
      },
    };
  } catch {
    return null;
  }
}

export function makeConsent(c: Consent["c"], now = new Date()): Consent {
  return { v: CONSENT_VERSION, d: now.toISOString(), c };
}

export function serializeConsent(consent: Consent) {
  return encodeURIComponent(JSON.stringify(consent));
}

export function hasConsentIn(consent: Consent | null, category: ConsentCategory) {
  if (category === "necessary") return true;
  return consent?.c[category] === true;
}

/** Cookie inventory shown on the cookie policy page and in the dialog. */
export const COOKIE_TABLE: { name: string; category: ConsentCategory; durationKey: string; purposeKey: string }[] = [
  { name: "tl_consent", category: "necessary", durationKey: "12months", purposeKey: "consent" },
  { name: "tl_cart", category: "necessary", durationKey: "30days", purposeKey: "cart" },
  { name: "NEXT_LOCALE", category: "necessary", durationKey: "12months", purposeKey: "locale" },
  { name: "tl_currency", category: "necessary", durationKey: "12months", purposeKey: "currency" },
  { name: "sb-*-auth-token", category: "necessary", durationKey: "session", purposeKey: "auth" },
  { name: "tl_recent", category: "preferences", durationKey: "30days", purposeKey: "recent" },
  { name: "tl_view", category: "preferences", durationKey: "12months", purposeKey: "view" },
  { name: "plausible", category: "analytics", durationKey: "none", purposeKey: "analytics" },
  { name: "_nk_px", category: "marketing", durationKey: "90days", purposeKey: "marketing" },
];

/** Per-service disclosure shown in the settings dialog (provider, purpose, storage, transfer, legal basis). */
export const CONSENT_SERVICES: {
  category: ConsentCategory;
  providerKey: "self" | "supabase" | "plausible" | "marketing";
  cookies: string[];
  durationKey: string;
  transferKey: "none" | "transferSupabase" | "transferTbd";
}[] = [
  { category: "necessary", providerKey: "self", cookies: ["tl_consent", "tl_cart", "NEXT_LOCALE", "tl_currency"], durationKey: "12months", transferKey: "none" },
  { category: "necessary", providerKey: "supabase", cookies: ["sb-*-auth-token"], durationKey: "session", transferKey: "transferSupabase" },
  { category: "preferences", providerKey: "self", cookies: ["tl_recent", "tl_view"], durationKey: "12months", transferKey: "none" },
  { category: "analytics", providerKey: "plausible", cookies: ["—"], durationKey: "none", transferKey: "none" },
  { category: "marketing", providerKey: "marketing", cookies: ["_nk_px"], durationKey: "90days", transferKey: "transferTbd" },
];
