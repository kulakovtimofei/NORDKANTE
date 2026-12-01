"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { useUI } from "@/store/ui";
import { useMoney } from "@/components/providers/store-provider";
import { cn } from "@/lib/utils";

type Hit = { slug: string; name: string; brand: string | null; category: string | null; price: number; image: string | null };
const POPULAR = ["Tidewalker", "Summit", "Lumen", "Merino"];

export function SearchDialog() {
  const t = useTranslations("search");
  const tc = useTranslations("common.actions");
  const locale = useLocale();
  const router = useRouter();
  const { searchOpen, setSearchOpen } = useUI();
  const { format } = useMoney();
  const [q, setQ] = useState("");
  const [rawHits, setHits] = useState<Hit[]>([]);
  const [rawTotal, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const short = q.trim().length < 2;
  const hits = short ? [] : rawHits;
  const total = short ? 0 : rawTotal;

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const id = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}&locale=${locale}`, { signal: ctrl.signal });
        const data = (await r.json()) as { total: number; items: Hit[] };
        setHits(data.items);
        setTotal(data.total);
        setActive(0);
      } catch {
        /* aborted */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => clearTimeout(id);
  }, [q, locale]);

  const goAll = () => {
    setSearchOpen(false);
    router.push({ pathname: "/catalog", query: { q: q.trim() } });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (hits[active]) {
        setSearchOpen(false);
        router.push(`/product/${hits[active].slug}`);
      } else if (q.trim().length >= 2) goAll();
    }
  };

  return (
    <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
      <DialogContent closeLabel={tc("close")} className="top-[12svh] max-w-2xl translate-y-0 p-0">
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("hint")}</DialogDescription>
        <div className="flex items-center gap-3 border-b border-border px-5 py-4 pr-14">
          {loading ? <Loader2 className="size-5 animate-spin text-aqua-400" /> : <Search className="size-5 text-pebble-400" />}
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t("placeholder")}
            aria-label={t("title")}
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? `hit-${hits[active].slug}` : undefined}
            className="w-full bg-transparent text-lg outline-none placeholder:text-pebble-400"
          />
        </div>
        <div className="max-h-[60svh] overflow-y-auto p-2">
          {q.trim().length < 2 ? (
            <div className="p-4">
              <p className="mb-3 font-mono text-xs tracking-[0.2em] text-pebble-400 uppercase">{t("popular")}</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((p) => (
                  <button key={p} type="button" onClick={() => setQ(p)} className="rounded-full border border-border px-4 py-1.5 text-sm hover:border-aqua-400 hover:text-aqua-400">
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : hits.length === 0 && !loading ? (
            <p className="p-6 text-center text-pebble-400">{t("empty", { query: q.trim() })}</p>
          ) : (
            <ul id="search-results" role="listbox" aria-label={t("title")}>
              {hits.map((h, i) => (
                <li key={h.slug} id={`hit-${h.slug}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/product/${h.slug}`}
                    onClick={() => setSearchOpen(false)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex items-center gap-4 rounded-xl p-3 transition-colors", i === active && "bg-foam-50/5")}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-deep-800">
                      {h.image && <Image src={h.image} alt="" fill sizes="56px" className="object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{h.name}</p>
                      <p className="truncate text-xs text-pebble-400">{[h.brand, h.category].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className="font-mono text-sm">{format(h.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {total > hits.length && (
          <button type="button" onClick={goAll} className="w-full border-t border-border p-4 text-sm font-semibold text-aqua-400 hover:bg-foam-50/5">
            {t("seeAll", { count: total })}
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
