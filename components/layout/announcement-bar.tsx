"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { useMoney, useStore } from "@/components/providers/store-provider";

const KEY = "nk_announce_dismissed";

export function AnnouncementBar() {
  const t = useTranslations("announcement");
  const tc = useTranslations("common");
  const { freeShippingThreshold } = useStore();
  const { format } = useMoney();
  const [dismissedNow, setDismissedNow] = useState(false);
  const stored = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return sessionStorage.getItem(KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const hidden = dismissedNow || stored;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  const messages = [
    tc("slogan"),
    t("freeShipping", { amount: format(freeShippingThreshold, 0) }),
    t("returns"),
    t("advice"),
  ];

  useEffect(() => {
    if (paused || hidden) return;
    const id = setInterval(() => setI((n) => (n + 1) % messages.length), 5000);
    return () => clearInterval(id);
  }, [paused, hidden, messages.length]);

  if (hidden) return null;
  return (
    <div
      role="region"
      aria-label={t("label")}
      className="relative z-50 bg-aqua-400 text-abyss-950"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto flex min-h-9 max-w-[1920px] items-center justify-center px-10 py-1.5 text-center text-xs font-semibold tracking-wide sm:text-sm">
        <p key={i} aria-live="polite" className="animate-in fade-in slide-in-from-bottom-1 duration-500">
          {messages[i]}
        </p>
        <button
          type="button"
          onClick={() => {
            setDismissedNow(true);
            try {
              sessionStorage.setItem(KEY, "1");
            } catch {}
          }}
          aria-label={t("dismiss")}
          className="absolute right-2 rounded-full p-1.5 transition-colors hover:bg-abyss-950/10"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
