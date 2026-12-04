/* Seed reference data: categories, brands, promo codes, settings. */
export type L3 = { en: string; de: string; ru: string };

export type SpecField = {
  key: string;
  type: "number" | "enum" | "text";
  unit?: string;
  filter?: "range" | "options";
  options?: string[];
};

export type CategorySeed = {
  slug: string;
  parent?: string;
  sort: number;
  name: L3;
  description?: L3;
  specSchema?: SpecField[];
};

export const categories: CategorySeed[] = [
  { slug: "fishing", sort: 1, name: { en: "Fishing", de: "Angeln", ru: "Рыбалка" },
    description: { en: "Rods, reels, lures and everything for the still hours on the water.", de: "Ruten, Rollen, Köder und alles für die stillen Stunden am Wasser.", ru: "Удилища, катушки, приманки и всё для тихих часов на воде." } },
  { slug: "rods", parent: "fishing", sort: 1, name: { en: "Rods", de: "Ruten", ru: "Удилища" },
    specSchema: [
      { key: "length_m", type: "number", unit: "m", filter: "range" },
      { key: "casting_weight_g", type: "text", unit: "g" },
      { key: "casting_weight_max_g", type: "number", unit: "g", filter: "range" },
      { key: "action", type: "enum", filter: "options", options: ["fast", "moderate", "slow", "extra_fast"] },
      { key: "sections", type: "number", filter: "options" },
    ] },
  { slug: "reels", parent: "fishing", sort: 2, name: { en: "Reels", de: "Rollen", ru: "Катушки" },
    specSchema: [
      { key: "size", type: "number", filter: "options" },
      { key: "gear_ratio", type: "text", filter: "options" },
      { key: "bearings", type: "number" },
      { key: "max_drag_kg", type: "number", unit: "kg" },
    ] },
  { slug: "lures", parent: "fishing", sort: 3, name: { en: "Lures", de: "Köder", ru: "Приманки" },
    specSchema: [
      { key: "length_cm", type: "number", unit: "cm" },
      { key: "weight_g", type: "number", unit: "g", filter: "range" },
      { key: "target_species", type: "text" },
    ] },
  { slug: "tackle", parent: "fishing", sort: 4, name: { en: "Tackle & Accessories", de: "Zubehör", ru: "Снасти и аксессуары" } },

  { slug: "camping", sort: 2, name: { en: "Camping", de: "Camping", ru: "Кемпинг" },
    description: { en: "Shelter, sleep and fire for nights where the map ends.", de: "Unterkunft, Schlaf und Feuer für Nächte, wo die Karte endet.", ru: "Укрытие, сон и огонь для ночей там, где кончается карта." } },
  { slug: "tents", parent: "camping", sort: 1, name: { en: "Tents", de: "Zelte", ru: "Палатки" },
    specSchema: [
      { key: "capacity", type: "number", filter: "options" },
      { key: "season", type: "enum", filter: "options", options: ["3", "4"] },
      { key: "weight_kg", type: "number", unit: "kg", filter: "range" },
      { key: "hydrostatic_head_mm", type: "number", unit: "mm" },
    ] },
  { slug: "sleeping-bags", parent: "camping", sort: 2, name: { en: "Sleeping Bags", de: "Schlafsäcke", ru: "Спальные мешки" },
    specSchema: [
      { key: "comfort_temp_c", type: "number", unit: "°C", filter: "range" },
      { key: "limit_temp_c", type: "number", unit: "°C" },
      { key: "fill", type: "enum", filter: "options", options: ["down", "synthetic"] },
      { key: "weight_kg", type: "number", unit: "kg" },
    ] },
  { slug: "camp-kitchen", parent: "camping", sort: 3, name: { en: "Camp Kitchen", de: "Campingküche", ru: "Походная кухня" } },
  { slug: "lighting", parent: "camping", sort: 4, name: { en: "Lighting", de: "Beleuchtung", ru: "Освещение" },
    specSchema: [
      { key: "lumens", type: "number", unit: "lm", filter: "range" },
      { key: "runtime_h", type: "number", unit: "h" },
    ] },

  { slug: "hiking", sort: 3, name: { en: "Hiking", de: "Wandern", ru: "Хайкинг" },
    description: { en: "Light, fast and higher — packs, poles and trail essentials.", de: "Leicht, schnell, höher — Rucksäcke, Stöcke und Trail-Essentials.", ru: "Легче, быстрее, выше — рюкзаки, палки и всё для тропы." } },
  { slug: "backpacks", parent: "hiking", sort: 1, name: { en: "Backpacks", de: "Rucksäcke", ru: "Рюкзаки" },
    specSchema: [
      { key: "volume_l", type: "number", unit: "l", filter: "range" },
      { key: "weight_kg", type: "number", unit: "kg" },
    ] },
  { slug: "trail-gear", parent: "hiking", sort: 2, name: { en: "Trail Gear", de: "Trail-Ausrüstung", ru: "Снаряжение для тропы" } },

  { slug: "clothing", sort: 4, name: { en: "Clothing", de: "Bekleidung", ru: "Одежда" },
    description: { en: "Layers that keep you dry and warm from first light to last cast.", de: "Schichten, die dich vom ersten Licht bis zum letzten Wurf trocken und warm halten.", ru: "Слои, которые держат в тепле и сухости от рассвета до последнего заброса." } },
  { slug: "jackets", parent: "clothing", sort: 1, name: { en: "Jackets", de: "Jacken", ru: "Куртки" } },
  { slug: "base-layers", parent: "clothing", sort: 2, name: { en: "Base Layers", de: "Funktionswäsche", ru: "Термобельё" } },
];

export const brands = [
  { slug: "ridgeway", name: "Ridgeway" },
  { slug: "northpine", name: "Northpine" },
  { slug: "silverfin", name: "Silverfin" },
  { slug: "coldwater-co", name: "Coldwater Co." },
  { slug: "ember-and-ash", name: "Ember & Ash" },
];

export const promoCodes = [
  { code: "TRAIL10", type: "percent", value: 10, min: 0 },
  { code: "CAMP20", type: "fixed", value: 2000, min: 15000 },
  { code: "SHIPFREE", type: "free_shipping", value: 0, min: 0 },
  { code: "KIT10", type: "percent", value: 10, min: 0 }, // auto-applied when a kit is added (home "Ready-to-go kits")
] as const;

/** EU-27 standard VAT rates (%). Review before going live — rates change. */
export const vatRates: Record<string, number> = {
  AT: 20, BE: 21, BG: 20, HR: 25, CY: 19, CZ: 21, DK: 25, EE: 24, FI: 25.5, FR: 20,
  DE: 19, GR: 24, HU: 27, IE: 23, IT: 22, LV: 21, LT: 21, LU: 17, MT: 18, NL: 21,
  PL: 23, PT: 23, RO: 21, SK: 23, SI: 22, ES: 21, SE: 25,
};
