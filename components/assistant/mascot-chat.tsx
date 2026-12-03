"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Send, X } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { Price } from "@/components/product/price";
import { INTENTS, QUICK_INTENTS, matchIntent, type Intent, type IntentKey } from "@/lib/assistant/intents";
import { useUI } from "@/store/ui";
import { GuideCharacter } from "./guide-character";

export type AssistantProduct = { slug: string; name: string; price: number; compareAt: number | null; image: string | null };
type Msg = { id: number; from: "bot" | "me"; text: string; intent?: Intent };

/** Floating shop assistant ("Nord"): follows the visitor across the store and turns a trip wish into categories + picks. */
export function MascotChat({ categories, products }: { categories: Record<string, string>; products: Record<string, AssistantProduct> }) {
  const t = useTranslations("assistant");
  const reduced = useReducedMotion();
  const open = useUI((s) => s.guideOpen);
  const setOpen = useUI((s) => s.setGuideOpen);
  const heroGuide = useUI((s) => s.heroGuide);
  const guideAsk = useUI((s) => s.guideAsk);
  const askGuide = useUI((s) => s.askGuide);
  const [teaser, setTeaser] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ id: 0, from: "bot", text: t("hello") }]);
  const [happy, setHappy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  // One-time teaser bubble per session, a few seconds after landing.
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("nk_guide_seen") === "1"; } catch {}
    if (seen) return;
    const id = setTimeout(() => setTeaser(true), 4000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!open) return;
    try { sessionStorage.setItem("nk_guide_seen", "1"); } catch {}
    field.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [msgs, reduced]);

  const ask = (text: string, preset?: Intent) => {
    const clean = text.trim().slice(0, 200);
    if (!clean) return;
    const intent = preset ?? matchIntent(clean);
    const me: Msg = { id: nextId.current++, from: "me", text: clean };
    const bot: Msg = intent
      ? { id: nextId.current++, from: "bot", text: t(`answers.${intent.key}`), intent }
      : { id: nextId.current++, from: "bot", text: t("unknown") };
    setMsgs((m) => [...m, me, bot]);
    setHappy(!!intent);
    setInput("");
  };
  const quick = (key: IntentKey) => ask(t(`quick.${key}`), INTENTS.find((i) => i.key === key));
  // A quick trip picked in the hero: answer it here (the store already opened the chat).
  useEffect(() => {
    if (!guideAsk) return;
    const intent = INTENTS.find((i) => i.key === guideAsk);
    if (intent) ask(t(`quick.${intent.key}`), intent);
    askGuide(null);
  }, [guideAsk]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 md:right-6 md:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t("title")}
            initial={reduced ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="flex h-[min(560px,calc(100svh-7rem))] w-[min(380px,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-[16px] border border-foam-50/15 bg-abyss-950 text-foam-50 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-foam-50/10 bg-deep-800 px-4 py-3">
              <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-tide-600">
                <GuideCharacter bust happy={happy} className="size-11" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-none uppercase">{t("name")}</p>
                <p className="mt-1 text-xs text-pebble-400">{t("role")}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="grid size-9 place-items-center rounded-full transition-colors hover:bg-foam-50/10">
                <X className="size-4" />
              </button>
            </div>

            <div ref={list} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {msgs.map((m) => (
                <div key={m.id} className={m.from === "me" ? "flex justify-end" : "flex flex-col items-start gap-2"}>
                  <p className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.from === "me" ? "rounded-br-sm bg-aqua-400 text-abyss-950" : "rounded-bl-sm bg-deep-800"}`}>{m.text}</p>
                  {m.intent && (
                    <>
                      <ul className="flex flex-wrap gap-1.5">
                        {m.intent.categories.filter((c) => categories[c]).map((c) => (
                          <li key={c}>
                            <Link href={`/catalog/${c}`} onClick={() => setOpen(false)} className="inline-flex items-center gap-1 rounded-full border border-aqua-400/40 px-3 py-1 text-xs text-aqua-200 transition-colors hover:bg-aqua-400 hover:text-abyss-950">
                              {categories[c]}
                              <ArrowRight className="size-3" aria-hidden="true" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <ul className="grid w-full grid-cols-2 gap-2">
                        {m.intent.products.map((s) => products[s]).filter(Boolean).map((p) => (
                          <li key={p.slug} className="flex">
                            <Link href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="group flex w-full flex-col overflow-hidden rounded-xl border border-foam-50/10 bg-deep-800 transition-colors hover:border-aqua-400/50">
                              <span className="relative block aspect-[4/3] shrink-0 overflow-hidden bg-abyss-950">
                                {p.image && <Image src={p.image} alt="" fill sizes="170px" className="object-cover transition-transform duration-300 group-hover:scale-105" />}
                              </span>
                              <span className="flex flex-1 flex-col p-2">
                                {/* Always two lines tall, so every card in the grid has the same height. */}
                                <span className="line-clamp-2 min-h-[2lh] text-xs leading-snug font-medium">{p.name}</span>
                                <span className="mt-auto block pt-1 text-xs"><Price price={p.price} compareAt={p.compareAt} /></span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ))}
              {msgs.length === 1 && (
                <ul className="flex flex-wrap gap-1.5 pt-1" aria-label={t("suggestions")}>
                  {QUICK_INTENTS.map((k) => (
                    <li key={k}>
                      <button type="button" onClick={() => quick(k)} className="rounded-full border border-foam-50/20 px-3 py-1.5 text-xs transition-colors hover:border-aqua-400 hover:text-aqua-400">
                        {t(`quick.${k}`)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-center gap-2 border-t border-foam-50/10 p-3">
              <label htmlFor="nk-guide-input" className="sr-only">{t("inputLabel")}</label>
              <input
                id="nk-guide-input"
                ref={field}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={200}
                autoComplete="off"
                placeholder={t("placeholder")}
                className="min-w-0 flex-1 rounded-full border border-foam-50/15 bg-deep-800 px-4 py-2.5 text-sm placeholder:text-pebble-400 focus:border-aqua-400 focus:outline-none"
              />
              <button type="submit" aria-label={t("send")} disabled={!input.trim()} className="grid size-10 shrink-0 place-items-center rounded-full bg-aqua-400 text-abyss-950 transition-colors hover:bg-aqua-200 disabled:opacity-40">
                <Send className="size-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-end gap-2">
        <AnimatePresence>
          {teaser && !open && !heroGuide && (
            <motion.button
              type="button"
              onClick={() => setOpen(true)}
              initial={reduced ? false : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="mb-3 max-w-[220px] rounded-2xl rounded-br-sm border border-foam-50/15 bg-deep-800 px-3.5 py-2 text-left text-sm text-foam-50 shadow-lg"
            >
              {t("teaser")}
            </motion.button>
          )}
        </AnimatePresence>
        {!heroGuide && (
        <motion.button
          layoutId="nord-guide"
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 22 }}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? t("close") : t("open")}
          className="guide-bob grid size-16 place-items-center overflow-hidden rounded-full border-2 border-aqua-400 bg-tide-600 shadow-[0_12px_32px_-8px_rgba(111,211,200,0.5)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aqua-400"
        >
          <GuideCharacter bust happy={happy || open} className="size-16" />
        </motion.button>
        )}
      </div>
    </div>
  );
}
