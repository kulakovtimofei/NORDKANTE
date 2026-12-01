"use client";

import Script from "next/script";
import { ConsentGate } from "./consent-gate";

/** Placeholder third-party integrations. Loaded ONLY after consent. */
export function ConsentScripts() {
  const plausible = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const pixel = process.env.NEXT_PUBLIC_MARKETING_PIXEL_URL;
  return (
    <>
      {plausible && (
        <ConsentGate category="analytics">
          <Script id="nk-analytics" data-domain={plausible} src="https://plausible.io/js/script.js" strategy="afterInteractive" />
        </ConsentGate>
      )}
      {pixel && (
        <ConsentGate category="marketing">
          <Script id="nk-marketing-pixel" src={pixel} strategy="lazyOnload" />
        </ConsentGate>
      )}
    </>
  );
}
