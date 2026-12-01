"use client";

import { useHasConsent } from "@/lib/consent/client";
import type { ConsentCategory } from "@/lib/consent";

/** Renders children only after the visitor consented to `category`. */
export function ConsentGate({ category, children }: { category: ConsentCategory; children: React.ReactNode }) {
  const ok = useHasConsent(category);
  return ok ? <>{children}</> : null;
}
