"use client";

import { create } from "zustand";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  hasConsentIn,
  makeConsent,
  parseConsent,
  serializeConsent,
  type Consent,
  type ConsentCategory,
} from "./index";

function readCookie(name: string) {
  if (typeof document === "undefined") return null;
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : null;
}

type ConsentState = {
  consent: Consent | null;
  ready: boolean;
  dialogOpen: boolean;
  init: () => void;
  save: (c: Consent["c"]) => void;
  openDialog: () => void;
  closeDialog: () => void;
};

export const useConsentStore = create<ConsentState>((set) => ({
  consent: null,
  ready: false,
  dialogOpen: false,
  init: () => set({ consent: parseConsent(readCookie(CONSENT_COOKIE)), ready: true }),
  save: (c) => {
    const consent = makeConsent(c);
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${CONSENT_COOKIE}=${serializeConsent(consent)}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;
    // Withdrawn preference consent → drop preference cookies immediately.
    if (!c.preferences) {
      for (const n of ["tl_recent", "tl_view"]) document.cookie = `${n}=; Path=/; Max-Age=0`;
    }
    set({ consent, dialogOpen: false });
  },
  openDialog: () => set({ dialogOpen: true }),
  closeDialog: () => set({ dialogOpen: false }),
}));

/** `hasConsent('analytics')` — reactive. Always false until the cookie was read on the client. */
export function useHasConsent(category: ConsentCategory) {
  return useConsentStore((s) => s.ready && hasConsentIn(s.consent, category));
}

/** Non-reactive check for event handlers. */
export function hasConsent(category: ConsentCategory) {
  const s = useConsentStore.getState();
  return s.ready && hasConsentIn(s.consent, category);
}
