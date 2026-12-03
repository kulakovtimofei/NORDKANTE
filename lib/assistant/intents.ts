/**
 * Shop assistant (demo): maps a free-text wish in EN/DE/RU to a trip intent → categories + picks.
 * Pure keyword matching on word stems — no LLM, no network, no user text leaves the browser.
 * Order matters: specific intents first, generic "fishing" last.
 */
export type IntentKey = "pike" | "trout" | "bigfish" | "mountains" | "weekend" | "hike" | "rain" | "cook" | "light" | "fishing";

export type Intent = { key: IntentKey; stems: string[]; categories: string[]; products: string[] };

export const INTENTS: Intent[] = [
  {
    key: "pike",
    stems: ["щук", "окун", "судак", "хищн", "pike", "perch", "zander", "predator", "hecht", "barsch", "raubfisch"],
    categories: ["rods", "reels", "lures"],
    products: ["silverfin-pike-hunter-240", "silverfin-tidewalker-3000", "coldwater-pike-spoon-28", "coldwater-jerkbait-120"],
  },
  {
    key: "trout",
    stems: ["форел", "хариус", "trout", "grayling", "forelle", "äsche"],
    categories: ["rods", "reels", "lures"],
    products: ["silverfin-ul-trout-210", "ridgeway-compact-1000", "silverfin-glint-spinner-3", "silverfin-ghost-minnow-90"],
  },
  {
    key: "bigfish",
    stems: ["кит", "сом", "карп", "трофе", "больш", "крупн", "whale", "carp", "catfish", "trophy", "big fish", "karpfen", "wels", " wal ", "wale", "groß"],
    categories: ["rods", "reels", "tackle"],
    products: ["coldwater-carp-classic-360", "coldwater-baitrunner-6000", "coldwater-landing-net", "silverfin-braid-x8-012"],
  },
  {
    key: "weekend",
    stems: ["палат", "кемп", "выходн", "костр", "семь", "за город", "дач", "camp", "tent", "weekend", "family", "zelt", "wochenende", "familie"],
    categories: ["tents", "sleeping-bags", "camp-kitchen", "lighting"],
    products: ["northpine-basecamp-4", "northpine-summer-plus-10", "ember-and-ash-titan-stove", "ember-and-ash-lumen-lantern"],
  },
  {
    key: "mountains",
    stems: ["гор", "холод", "зим", "мороз", "снег", "ночев", "ночёв", "mountain", "alpine", "cold", "winter", "snow", "berg", "gebirge", "kalt", "schnee"],
    categories: ["tents", "sleeping-bags", "jackets", "backpacks"],
    products: ["northpine-polar-2", "northpine-arctic-minus-15-down", "northpine-storm-shell-jacket", "ridgeway-expedition-65"],
  },
  {
    key: "hike",
    stems: ["поход", "пеш", "трек", "троп", "прогул", "hike", "hiking", "trek", "trail", "walk", "wander", "tour"],
    categories: ["backpacks", "trail-gear", "base-layers"],
    products: ["ridgeway-daypack-22", "ridgeway-carbon-trekking-poles", "ridgeway-headlamp-400", "northpine-merino-base-layer"],
  },
  {
    key: "rain",
    stems: ["дожд", "куртк", "одеж", "ветр", "промок", "rain", "jacket", "wind", "clothing", "wet", "regen", "jacke", "kleidung"],
    categories: ["jackets", "base-layers"],
    products: ["northpine-storm-shell-jacket", "coldwater-fishing-vest", "northpine-merino-base-layer"],
  },
  {
    key: "cook",
    stems: ["готов", "еда", "еду", "плит", "кофе", "чай", "cook", "stove", "coffee", "food", "kochen", "kocher", "kaffee", "essen"],
    categories: ["camp-kitchen"],
    products: ["ember-and-ash-titan-stove", "ember-and-ash-pot-set", "ember-and-ash-kettle-1l", "ember-and-ash-insulated-mug"],
  },
  {
    key: "light",
    stems: ["свет", "фонар", "темн", "ночью", "light", "lamp", "lantern", "dark", "licht", "lampe", "dunkel"],
    categories: ["lighting"],
    products: ["ember-and-ash-lumen-lantern", "ridgeway-headlamp-400", "ember-and-ash-candle-lantern"],
  },
  {
    key: "fishing",
    stems: ["рыб", "рыбач", "рыбал", "лов", "пойма", "удоч", "удил", "спиннинг", "fish", "rod", "reel", "angel", "fisch", "rute"],
    categories: ["rods", "reels", "lures", "tackle"],
    products: ["silverfin-stillwater-spin-270", "silverfin-tidewalker-3000", "silverfin-glint-spinner-3", "northpine-tackle-box-pro"],
  },
];

/** Quick replies shown before the first message. */
export const QUICK_INTENTS: IntentKey[] = ["pike", "weekend", "mountains", "hike"];

export function matchIntent(text: string): Intent | null {
  const q = ` ${text.toLowerCase().replace(/ё/g, "е")} `;
  for (const intent of INTENTS) {
    if (intent.stems.some((s) => {
      const stem = s.replace(/ё/g, "е");
      // Short stems (≤3 chars) must start a word, so "кит" doesn't match "китайский"-like noise mid-word.
      return stem.length <= 3 ? new RegExp(`[\\s.,!?"'(]${stem}`, "u").test(q) : q.includes(stem);
    })) return intent;
  }
  return null;
}
