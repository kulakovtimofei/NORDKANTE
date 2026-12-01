/* 40 seed products with EN/DE/RU copy. Prices: EUR cents, gross at home-country VAT. */
type Copy = [name: string, description: string, features: [string, string, string]];
type Variant = [colorKey: string | null, hex: string | null, size: string | null, stock: number, priceOverride?: number];

export type ProductSeed = {
  slug: string;
  brand: string;
  category: string;
  model: "none" | "rod" | "reel" | "tent" | "lantern" | "backpack" | "lure" | "sleepingbag" | "stove";
  price: number;
  compareAt?: number;
  weightG: number;
  specs: Record<string, string | number>;
  badges?: string[];
  featured?: boolean;
  daysAgo: number;
  variants: Variant[];
  copy: { en: Copy; de: Copy; ru: Copy };
};

const C = {
  slate: "#3B4A4F", sand: "#C9B79C", black: "#1A1D1E", aqua: "#6FD3C8", orange: "#FF6B4A",
  olive: "#6B6B3A", navy: "#1F2F4A", silver: "#C7CCCF", gold: "#C9A14A", red: "#B8322A",
  perch: "#7A9A3A", white: "#ECEFEF", grey: "#7D8689",
};

export const products: ProductSeed[] = [
  // ── Rods ────────────────────────────────────────────────────────────────────
  { slug: "silverfin-stillwater-spin-270", brand: "silverfin", category: "rods", model: "rod", price: 18900, weightG: 165, daysAgo: 12, featured: true, badges: ["bestseller"],
    specs: { length_m: 2.7, casting_weight_g: "10–35", casting_weight_max_g: 35, action: "fast", sections: 2, material: "30T carbon" },
    variants: [[null, null, "2.70 m", 14]],
    copy: {
      en: ["Stillwater Spin 2.70", "A crisp, fast-action spinning rod built on 30-ton carbon for lakes and slow rivers. Light in the hand, sensitive in the tip and powerful enough to turn a big perch or a mid-size pike.", ["30T carbon blank with fast action", "Fuji K-guides that shed line tangles", "Split cork and EVA grip"]],
      de: ["Stillwater Spin 2,70", "Eine knackige Spinnrute mit schneller Aktion aus 30-Tonnen-Kohlefaser für Seen und ruhige Flüsse. Leicht in der Hand, feinfühlig in der Spitze und kräftig genug für große Barsche oder mittlere Hechte.", ["30T-Kohlefaserblank mit schneller Aktion", "Fuji-K-Ringe gegen Schnurverwicklungen", "Geteilter Kork- und EVA-Griff"]],
      ru: ["Stillwater Spin 2,70", "Быстрый спиннинг из 30-тонного карбона для озёр и спокойных рек. Лёгкий в руке, чувствительный в вершинке и достаточно мощный, чтобы справиться с крупным окунем или средней щукой.", ["Бланк из карбона 30T, быстрый строй", "Кольца Fuji K против захлёстов", "Комбинированная рукоять: пробка и EVA"]] } },
  { slug: "silverfin-pike-hunter-240", brand: "silverfin", category: "rods", model: "rod", price: 22900, compareAt: 27900, weightG: 210, daysAgo: 40, badges: ["sale"],
    specs: { length_m: 2.4, casting_weight_g: "30–90", casting_weight_max_g: 90, action: "fast", sections: 2, material: "24T carbon" },
    variants: [[null, null, "2.40 m", 2]],
    copy: {
      en: ["Pike Hunter 2.40 Heavy", "A heavy, fast rod for big jerkbaits, swimbaits and spoons. The backbone stays calm under heavy lures while the tip keeps every strike readable.", ["Rated for lures up to 90 g", "Reinforced X-wrap blank", "Short butt for comfortable jerking"]],
      de: ["Pike Hunter 2,40 Heavy", "Eine kräftige, schnelle Rute für große Jerkbaits, Swimbaits und Blinker. Das Rückgrat bleibt bei schweren Ködern ruhig, die Spitze zeigt jeden Biss.", ["Für Köder bis 90 g", "Verstärkter X-Wrap-Blank", "Kurzes Griffende zum bequemen Jerken"]],
      ru: ["Pike Hunter 2,40 Heavy", "Мощный быстрый спиннинг для крупных джерков, свимбейтов и блёсен. Комель спокойно держит тяжёлые приманки, а вершинка передаёт каждую поклёвку.", ["Тест до 90 г", "Усиленный бланк X-Wrap", "Короткий комель для удобной джерковой проводки"]] } },
  { slug: "ridgeway-trail-telescopic-300", brand: "ridgeway", category: "rods", model: "rod", price: 7900, weightG: 240, daysAgo: 90,
    specs: { length_m: 3.0, casting_weight_g: "5–25", casting_weight_max_g: 25, action: "moderate", sections: 6, material: "carbon composite" },
    variants: [[null, null, "3.00 m", 22]],
    copy: {
      en: ["Trail Telescopic 3.00", "Collapses to 52 cm and lives in the side pocket of your pack. A forgiving, moderate action makes it the rod you actually bring along.", ["Packs down to 52 cm", "Moderate action for small lures and floats", "Includes a padded sleeve"]],
      de: ["Trail Teleskop 3,00", "Auf 52 cm zusammenschiebbar und passt in die Seitentasche deines Rucksacks. Die gutmütige, mittlere Aktion macht sie zur Rute, die du wirklich mitnimmst.", ["Packmaß 52 cm", "Mittlere Aktion für kleine Köder und Posen", "Inklusive gepolsterter Hülle"]],
      ru: ["Trail Telescopic 3,00", "В сложенном виде — 52 см, помещается в боковой карман рюкзака. Мягкий средний строй — это удочка, которую действительно берёшь с собой.", ["Транспортная длина 52 см", "Средний строй для лёгких приманок и поплавка", "Чехол с уплотнением в комплекте"]] } },
  { slug: "coldwater-carp-classic-360", brand: "coldwater-co", category: "rods", model: "rod", price: 15900, weightG: 330, daysAgo: 30,
    specs: { length_m: 3.6, casting_weight_g: "3.0 lb", casting_weight_max_g: 120, action: "moderate", sections: 2, material: "carbon" },
    variants: [[null, null, "3.60 m", 0]],
    copy: {
      en: ["Carp Classic 12 ft", "A 3 lb test-curve carp rod with a progressive through action — long casts to the far margin and a cushioned fight at your feet.", ["3.0 lb test curve", "50 mm butt guide for long casts", "Matte finish that doesn't flash"]],
      de: ["Carp Classic 12 ft", "Eine Karpfenrute mit 3 lb Testkurve und progressiver Aktion — weite Würfe zur gegenüberliegenden Kante und gepufferter Drill vor den Füßen.", ["3,0 lb Testkurve", "50-mm-Leitring für weite Würfe", "Matte Oberfläche ohne Reflexe"]],
      ru: ["Carp Classic 12 футов", "Карповое удилище с тестом 3 lb и прогрессивным строем — дальние забросы к противоположной бровке и мягкое вываживание у берега.", ["Тест 3,0 lb", "Первое кольцо 50 мм для дальних забросов", "Матовое покрытие без бликов"]] } },
  { slug: "silverfin-ul-trout-210", brand: "silverfin", category: "rods", model: "rod", price: 13900, weightG: 98, daysAgo: 3, badges: ["new"],
    specs: { length_m: 2.1, casting_weight_g: "1–7", casting_weight_max_g: 7, action: "extra_fast", sections: 2, material: "40T carbon" },
    variants: [[null, null, "2.10 m", 9]],
    copy: {
      en: ["UL Trout 2.10", "An ultralight stick for micro spoons, small spinners and trout ponds. At 98 g it disappears in the hand and lets you feel the bottom change.", ["Only 98 g", "Solid carbon tip for tiny lures", "Casts 1–7 g lures"]],
      de: ["UL Trout 2,10", "Eine Ultralight-Rute für Mikroblinker, kleine Spinner und Forellenseen. Mit 98 g verschwindet sie in der Hand und lässt dich jeden Grundwechsel spüren.", ["Nur 98 g", "Vollkohlefaser-Spitze für kleinste Köder", "Wurfgewicht 1–7 g"]],
      ru: ["UL Trout 2,10", "Ультралайт для микроколебалок, маленьких вертушек и форелевых прудов. 98 г — его почти не чувствуешь в руке, зато чувствуешь каждую смену дна.", ["Всего 98 г", "Цельная карбоновая вершинка для микроприманок", "Тест 1–7 г"]] } },

  // ── Reels ───────────────────────────────────────────────────────────────────
  { slug: "silverfin-tidewalker-3000", brand: "silverfin", category: "reels", model: "reel", price: 14900, weightG: 245, daysAgo: 20, featured: true, badges: ["bestseller"],
    specs: { size: 3000, gear_ratio: "5.2:1", bearings: 8, max_drag_kg: 9 },
    variants: [["slate", C.slate, "3000", 18], ["gold", C.gold, "3000", 3]],
    copy: {
      en: ["Tidewalker 3000", "A sealed spinning reel with a carbon drag that stays smooth in rain and spray. Pairs perfectly with 2.4–2.7 m spinning rods.", ["Sealed carbon drag up to 9 kg", "8 stainless bearings", "Aluminium spool with braid-ready lip"]],
      de: ["Tidewalker 3000", "Eine abgedichtete Stationärrolle mit Carbonbremse, die auch bei Regen und Gischt sauber läuft. Ideal zu Spinnruten von 2,4–2,7 m.", ["Abgedichtete Carbonbremse bis 9 kg", "8 Edelstahlkugellager", "Aluminiumspule, geflochtene Schnur ready"]],
      ru: ["Tidewalker 3000", "Герметичная безынерционная катушка с карбоновым фрикционом, который работает плавно в дождь и брызги. Идеальна для спиннингов 2,4–2,7 м.", ["Герметичный карбоновый фрикцион до 9 кг", "8 подшипников из нержавеющей стали", "Алюминиевая шпуля под плетёнку"]] } },
  { slug: "silverfin-tidewalker-2500", brand: "silverfin", category: "reels", model: "reel", price: 13900, weightG: 225, daysAgo: 20,
    specs: { size: 2500, gear_ratio: "5.2:1", bearings: 8, max_drag_kg: 7 },
    variants: [["slate", C.slate, "2500", 11]],
    copy: {
      en: ["Tidewalker 2500", "The lighter sibling of the Tidewalker 3000 — for perch, zander and lighter spinning setups.", ["Sealed carbon drag up to 7 kg", "Balanced rotor for smooth retrieves", "Spare aluminium spool"]],
      de: ["Tidewalker 2500", "Die leichtere Schwester der Tidewalker 3000 — für Barsch, Zander und leichtere Spinnruten.", ["Abgedichtete Carbonbremse bis 7 kg", "Ausbalancierter Rotor für ruhigen Lauf", "Aluminium-Ersatzspule"]],
      ru: ["Tidewalker 2500", "Младшая сестра Tidewalker 3000 — для окуня, судака и лёгких спиннинговых комплектов.", ["Герметичный фрикцион до 7 кг", "Сбалансированный ротор для плавной проводки", "Запасная алюминиевая шпуля"]] } },
  { slug: "coldwater-baitrunner-6000", brand: "coldwater-co", category: "reels", model: "reel", price: 11900, compareAt: 14900, weightG: 520, daysAgo: 60, badges: ["sale"],
    specs: { size: 6000, gear_ratio: "4.6:1", bearings: 5, max_drag_kg: 12 },
    variants: [["black", C.black, "6000", 7]],
    copy: {
      en: ["Baitrunner 6000", "A free-spool carp reel: let the fish run on a light secondary drag, then flip the lever and fight on the main drag.", ["Free-spool baitrunner system", "Line capacity 300 m / 0.35 mm", "Long-cast tapered spool"]],
      de: ["Freilauf 6000", "Eine Karpfenrolle mit Freilauf: Lass den Fisch an der leichten Zweitbremse abziehen, dann umlegen und mit der Hauptbremse drillen.", ["Freilaufsystem", "Schnurfassung 300 m / 0,35 mm", "Konische Weitwurfspule"]],
      ru: ["Baitrunner 6000", "Карповая катушка с байтраннером: рыба уходит на лёгком дополнительном фрикционе, затем переключаете рычаг и вываживаете на основном.", ["Система байтраннер", "Лесоёмкость 300 м / 0,35 мм", "Коническая шпуля для дальнего заброса"]] } },
  { slug: "ridgeway-compact-1000", brand: "ridgeway", category: "reels", model: "reel", price: 5900, weightG: 180, daysAgo: 100,
    specs: { size: 1000, gear_ratio: "5.0:1", bearings: 4, max_drag_kg: 4 },
    variants: [["silver", C.silver, "1000", 25]],
    copy: {
      en: ["Compact 1000", "A small, honest reel for ultralight and travel rods. Pre-spooled with 0.18 mm mono.", ["Pre-spooled with mono", "Folding handle for packing", "Weighs 180 g"]],
      de: ["Compact 1000", "Eine kleine, ehrliche Rolle für Ultralight- und Reiseruten. Mit 0,18 mm Monofil bespult.", ["Mit Monofil bespult", "Klappkurbel zum Verstauen", "Wiegt 180 g"]],
      ru: ["Compact 1000", "Небольшая надёжная катушка для ультралайта и походных удочек. С намотанной леской 0,18 мм.", ["Леска уже намотана", "Складная ручка", "Вес 180 г"]] } },

  // ── Lures ───────────────────────────────────────────────────────────────────
  { slug: "silverfin-glint-spinner-3", brand: "silverfin", category: "lures", model: "lure", price: 690, weightG: 7, daysAgo: 8, badges: ["bestseller"],
    specs: { length_cm: 5, weight_g: 7, target_species: "perch, trout" },
    variants: [["silver", C.silver, "#3", 120], ["gold", C.gold, "#3", 64], ["perch", C.perch, "#3", 2]],
    copy: {
      en: ["Glint Spinner #3", "An inline spinner with a deep-cupped blade that starts spinning the moment it touches water.", ["Starts on the slowest retrieve", "Sharp treble hook", "Hand-painted body"]],
      de: ["Glint Spinner Gr. 3", "Ein Spinner mit tief gewölbtem Blatt, das sofort beim Eintauchen zu rotieren beginnt.", ["Läuft schon bei langsamster Führung", "Scharfer Drilling", "Handbemalter Körper"]],
      ru: ["Вертушка Glint №3", "Вращающаяся блесна с глубоким лепестком, которая начинает работать сразу после касания воды.", ["Работает на самой медленной проводке", "Острый тройник", "Корпус окрашен вручную"]] } },
  { slug: "coldwater-pike-spoon-28", brand: "coldwater-co", category: "lures", model: "lure", price: 890, weightG: 28, daysAgo: 45,
    specs: { length_cm: 9, weight_g: 28, target_species: "pike" },
    variants: [["silver", C.silver, "28 g", 40], ["red", C.red, "28 g", 0]],
    copy: {
      en: ["Pike Spoon 28 g", "A classic wobbling spoon with a wide, lazy action pike can't ignore.", ["Wide wobbling action", "Casts far in wind", "Reinforced split ring"]],
      de: ["Hechtblinker 28 g", "Ein klassischer Löffelblinker mit weitem, trägem Lauf, den kein Hecht ignoriert.", ["Weiter, taumelnder Lauf", "Fliegt weit auch bei Wind", "Verstärkter Sprengring"]],
      ru: ["Щучья блесна 28 г", "Классическая колеблющаяся блесна с широкой ленивой игрой, мимо которой щука не пройдёт.", ["Широкая игра", "Далеко летит даже в ветер", "Усиленное заводное кольцо"]] } },
  { slug: "silverfin-ghost-minnow-90", brand: "silverfin", category: "lures", model: "lure", price: 1490, weightG: 10, daysAgo: 2, badges: ["new"],
    specs: { length_cm: 9, weight_g: 10, target_species: "pike, zander, trout" },
    variants: [["aqua", C.aqua, "9 cm", 35], ["perch", C.perch, "9 cm", 18], ["white", C.white, "9 cm", 6]],
    copy: {
      en: ["Ghost Minnow 9 cm", "A suspending minnow with 3D eyes and a tight, flashing roll. Stop the retrieve and it hangs right in the strike zone.", ["Suspending — hangs at 1–1.5 m", "Tungsten weight transfer for long casts", "Two premium trebles"]],
      de: ["Ghost Minnow 9 cm", "Ein schwebender Wobbler mit 3D-Augen und engem, blitzendem Lauf. Stopp die Führung und er steht genau in der Beißzone.", ["Schwebend — steht in 1–1,5 m", "Wolfram-Weitwurfsystem", "Zwei Premium-Drillinge"]],
      ru: ["Ghost Minnow 9 см", "Суспендер-минноу с 3D-глазами и частой блесткой игрой. Остановите проводку — и он зависнет прямо в зоне атаки.", ["Суспендер: зависает на 1–1,5 м", "Вольфрамовая система дальнего заброса", "Два тройника премиум-класса"]] } },
  { slug: "silverfin-soft-shad-pack", brand: "silverfin", category: "lures", model: "lure", price: 990, weightG: 40, daysAgo: 25,
    specs: { length_cm: 10, weight_g: 8, target_species: "zander, perch" },
    variants: [["aqua", C.aqua, "5 pcs", 50], ["olive", C.olive, "5 pcs", 31]],
    copy: {
      en: ["Soft Shad 10 cm (5 pcs)", "Salt-impregnated soft shads with a paddle tail that kicks on the drop.", ["Paddle tail with strong kick", "Salt and scent impregnated", "Five per pack"]],
      de: ["Gummifisch 10 cm (5 Stk.)", "Mit Salz imprägnierte Gummifische mit Schaufelschwanz, der schon in der Absinkphase arbeitet.", ["Schaufelschwanz mit starkem Kick", "Mit Salz und Lockstoff", "Fünf Stück pro Packung"]],
      ru: ["Виброхвост 10 см (5 шт.)", "Силиконовые виброхвосты с солью и активным хвостом, который играет уже на падении.", ["Хвост с активной игрой", "Пропитка солью и аттрактантом", "5 штук в упаковке"]] } },
  { slug: "coldwater-jerkbait-120", brand: "coldwater-co", category: "lures", model: "lure", price: 1890, weightG: 22, daysAgo: 70,
    specs: { length_cm: 12, weight_g: 22, target_species: "pike" },
    variants: [["perch", C.perch, "12 cm", 12], ["orange", C.orange, "12 cm", 1]],
    copy: {
      en: ["Jerkbait 12 cm", "A glide jerkbait that darts wide side to side on short twitches.", ["Wide walk-the-dog glide", "Slow sinking", "Through-wire construction"]],
      de: ["Jerkbait 12 cm", "Ein Gleit-Jerkbait, der bei kurzen Schlägen weit zur Seite ausbricht.", ["Weite Gleitbewegung", "Langsam sinkend", "Durchgehende Drahtachse"]],
      ru: ["Джеркбейт 12 см", "Глайдер, который широко уходит в стороны на коротких подёргиваниях.", ["Широкая глайдерная игра", "Медленно тонущий", "Сквозная проволочная ось"]] } },

  // ── Tackle ──────────────────────────────────────────────────────────────────
  { slug: "northpine-tackle-box-pro", brand: "northpine", category: "tackle", model: "none", price: 3990, weightG: 900, daysAgo: 50,
    specs: { compartments: 24, material: "polypropylene" },
    variants: [["slate", C.slate, null, 16]],
    copy: {
      en: ["Tackle Box Pro", "A double-sided box with 24 adjustable compartments and a waterproof seal.", ["24 adjustable compartments", "IP65 waterproof seal", "Stackable"]],
      de: ["Köderbox Pro", "Eine doppelseitige Box mit 24 verstellbaren Fächern und wasserdichter Dichtung.", ["24 verstellbare Fächer", "Wasserdichte IP65-Dichtung", "Stapelbar"]],
      ru: ["Коробка Tackle Box Pro", "Двусторонняя коробка с 24 регулируемыми отсеками и герметичным уплотнителем.", ["24 регулируемых отсека", "Герметичность IP65", "Можно ставить друг на друга"]] } },
  { slug: "coldwater-landing-net", brand: "coldwater-co", category: "tackle", model: "none", price: 4990, weightG: 650, daysAgo: 80,
    specs: { handle_length_m: 1.8, hoop_cm: 60 },
    variants: [["black", C.black, null, 5]],
    copy: {
      en: ["Telescopic Landing Net", "A rubber-mesh landing net that protects fish slime and never tangles hooks.", ["Fish-safe rubber mesh", "Telescopic handle to 1.8 m", "Folding 60 cm hoop"]],
      de: ["Teleskop-Kescher", "Ein Kescher mit gummiertem Netz, das die Schleimhaut schützt und keine Haken verfängt.", ["Fischschonendes Gumminetz", "Teleskopstiel bis 1,8 m", "Klappbarer 60-cm-Bügel"]],
      ru: ["Телескопический подсак", "Подсак с прорезиненной сеткой, которая бережёт слизь рыбы и не цепляет крючки.", ["Бережная прорезиненная сетка", "Телескопическая ручка до 1,8 м", "Складная голова 60 см"]] } },
  { slug: "silverfin-braid-x8-012", brand: "silverfin", category: "tackle", model: "none", price: 2490, weightG: 60, daysAgo: 15,
    specs: { diameter_mm: 0.12, length_m: 150, breaking_strain_kg: 9 },
    variants: [["aqua", C.aqua, "0.12 mm", 30], ["grey", C.grey, "0.12 mm", 0]],
    copy: {
      en: ["Braid X8 0.12 mm / 150 m", "An eight-strand round braid that casts quietly and holds its colour.", ["8 strands, round profile", "9 kg breaking strain", "Colour-fast coating"]],
      de: ["Geflochtene X8 0,12 mm / 150 m", "Eine achtfach geflochtene, runde Schnur, die leise wirft und ihre Farbe behält.", ["8 Fasern, rundes Profil", "9 kg Tragkraft", "Farbechte Beschichtung"]],
      ru: ["Плетёнка X8 0,12 мм / 150 м", "Восьмижильная круглая плетёнка, которая тихо идёт через кольца и не теряет цвет.", ["8 жил, круглое сечение", "Разрывная нагрузка 9 кг", "Стойкое к выцветанию покрытие"]] } },

  // ── Tents ───────────────────────────────────────────────────────────────────
  { slug: "northpine-summit-2", brand: "northpine", category: "tents", model: "tent", price: 34900, compareAt: 39900, weightG: 2100, daysAgo: 10, featured: true, badges: ["bestseller", "sale"],
    specs: { capacity: 2, season: "3", weight_kg: 2.1, hydrostatic_head_mm: 3000, packed_size_cm: "45 × 16" },
    variants: [["aqua", C.aqua, null, 8], ["sand", C.sand, null, 3]],
    copy: {
      en: ["Summit 2 Tent", "A freestanding two-person tent that pitches in four minutes and shrugs off wind on exposed lakeshores.", ["Pitches in 4 minutes, fly first", "3000 mm flysheet, taped seams", "Two doors, two vestibules"]],
      de: ["Zelt Summit 2", "Ein freistehendes Zweipersonenzelt, das in vier Minuten steht und Wind am offenen Seeufer locker wegsteckt.", ["Aufbau in 4 Minuten, Außenzelt zuerst", "3000-mm-Außenzelt, getapte Nähte", "Zwei Eingänge, zwei Apsiden"]],
      ru: ["Палатка Summit 2", "Самостоящая двухместная палатка: ставится за четыре минуты и спокойно держит ветер на открытом берегу.", ["Установка за 4 минуты, тент первым", "Тент 3000 мм, проклеенные швы", "Два входа, два тамбура"]] } },
  { slug: "northpine-basecamp-4", brand: "northpine", category: "tents", model: "tent", price: 52900, weightG: 6400, daysAgo: 35,
    specs: { capacity: 4, season: "3", weight_kg: 6.4, hydrostatic_head_mm: 4000, packed_size_cm: "65 × 25" },
    variants: [["sand", C.sand, null, 4]],
    copy: {
      en: ["Basecamp 4 Tent", "A family tunnel tent with standing height, a dark bedroom and a huge porch for wet boots.", ["Standing height 190 cm", "Blackout bedroom", "Large living porch"]],
      de: ["Zelt Basecamp 4", "Ein Familien-Tunnelzelt mit Stehhöhe, abgedunkelter Schlafkabine und großer Apsis für nasse Stiefel.", ["Stehhöhe 190 cm", "Abgedunkelte Schlafkabine", "Großer Wohnvorraum"]],
      ru: ["Палатка Basecamp 4", "Семейная палатка-тоннель в полный рост, с затемнённой спальней и большим тамбуром для мокрой обуви.", ["Высота 190 см", "Затемнённая спальня", "Просторный тамбур"]] } },
  { slug: "ridgeway-solo-ul-1", brand: "ridgeway", category: "tents", model: "tent", price: 39900, weightG: 980, daysAgo: 4, badges: ["new"],
    specs: { capacity: 1, season: "3", weight_kg: 0.98, hydrostatic_head_mm: 2000, packed_size_cm: "38 × 12" },
    variants: [["slate", C.slate, null, 1]],
    copy: {
      en: ["Solo UL 1 Tent", "Under a kilo. A single-wall trekking-pole shelter for fast, far and light.", ["Only 980 g", "Pitches with trekking poles", "Silnylon with silicone coating"]],
      de: ["Zelt Solo UL 1", "Unter einem Kilo. Ein einwandiges Trekkingstock-Zelt für schnell, weit und leicht.", ["Nur 980 g", "Aufbau mit Trekkingstöcken", "Silikonbeschichtetes Silnylon"]],
      ru: ["Палатка Solo UL 1", "Меньше килограмма. Однослойное укрытие на треккинговых палках — для быстрых и дальних походов.", ["Всего 980 г", "Ставится на треккинговые палки", "Силиконизированный нейлон"]] } },
  { slug: "northpine-polar-2", brand: "northpine", category: "tents", model: "tent", price: 64900, weightG: 3600, daysAgo: 55,
    specs: { capacity: 2, season: "4", weight_kg: 3.6, hydrostatic_head_mm: 5000, packed_size_cm: "50 × 20" },
    variants: [["orange", C.orange, null, 0]],
    copy: {
      en: ["Polar 2 Tent", "A four-season geodesic dome for snow loads and storms. Snow skirts, four poles and a bombproof stance.", ["Four-season geodesic design", "Snow skirts and 12 guy-out points", "5000 mm flysheet"]],
      de: ["Zelt Polar 2", "Eine geodätische Vier-Jahreszeiten-Kuppel für Schneelast und Sturm. Schneelappen, vier Stangen und bombenfester Stand.", ["Geodätisches 4-Jahreszeiten-Design", "Schneelappen und 12 Abspannpunkte", "5000-mm-Außenzelt"]],
      ru: ["Палатка Polar 2", "Четырёхсезонный геодезический купол для снега и шторма: юбка, четыре дуги и железная устойчивость.", ["Четырёхсезонная геодезическая конструкция", "Снежная юбка и 12 точек растяжки", "Тент 5000 мм"]] } },

  // ── Sleeping bags ───────────────────────────────────────────────────────────
  { slug: "northpine-ember-minus-5", brand: "northpine", category: "sleeping-bags", model: "sleepingbag", price: 18900, weightG: 1400, daysAgo: 28, badges: ["bestseller"],
    specs: { comfort_temp_c: -5, limit_temp_c: -11, fill: "synthetic", weight_kg: 1.4 },
    variants: [["aqua", C.aqua, "Regular", 12], ["aqua", C.aqua, "Long", 3]],
    copy: {
      en: ["Ember −5 Sleeping Bag", "A mummy bag with synthetic fill that keeps its warmth even when damp — ideal for shoulder seasons by the water.", ["Comfort −5 °C", "Warm even when damp", "Draft collar and hood"]],
      de: ["Schlafsack Ember −5", "Ein Mumienschlafsack mit Kunstfaserfüllung, der auch feucht warm hält — ideal für Übergangszeiten am Wasser.", ["Komfort −5 °C", "Wärmt auch in feuchtem Zustand", "Wärmekragen und Kapuze"]],
      ru: ["Спальник Ember −5", "Кокон с синтетическим утеплителем, который греет даже во влажном состоянии — идеален для межсезонья у воды.", ["Комфорт −5 °C", "Греет даже влажный", "Тёплый воротник и капюшон"]] } },
  { slug: "northpine-summer-plus-10", brand: "northpine", category: "sleeping-bags", model: "sleepingbag", price: 7900, weightG: 750, daysAgo: 65,
    specs: { comfort_temp_c: 10, limit_temp_c: 5, fill: "synthetic", weight_kg: 0.75 },
    variants: [["sand", C.sand, "Regular", 20]],
    copy: {
      en: ["Summer +10 Sleeping Bag", "A light rectangular bag that unzips into a quilt for warm nights.", ["Comfort +10 °C", "Opens into a quilt", "Packs to a 1-litre bottle"]],
      de: ["Schlafsack Summer +10", "Ein leichter Deckenschlafsack, der sich für warme Nächte zur Decke öffnen lässt.", ["Komfort +10 °C", "Zur Decke aufklappbar", "Packmaß wie eine 1-Liter-Flasche"]],
      ru: ["Спальник Summer +10", "Лёгкий спальник-одеяло, который полностью расстёгивается для тёплых ночей.", ["Комфорт +10 °C", "Раскрывается в одеяло", "В сжатом виде — как литровая бутылка"]] } },
  { slug: "northpine-arctic-minus-15-down", brand: "northpine", category: "sleeping-bags", model: "sleepingbag", price: 44900, compareAt: 49900, weightG: 1250, daysAgo: 18, badges: ["sale"],
    specs: { comfort_temp_c: -15, limit_temp_c: -22, fill: "down", weight_kg: 1.25 },
    variants: [["navy", C.navy, "Regular", 2], ["navy", C.navy, "Long", 0]],
    copy: {
      en: ["Arctic −15 Down Sleeping Bag", "800-fill responsibly sourced down for frozen lakes and winter summits.", ["800 fill-power RDS down", "Comfort −15 °C at 1.25 kg", "Water-resistant shell"]],
      de: ["Daunenschlafsack Arctic −15", "Verantwortungsvoll gewonnene 800-cuin-Daune für zugefrorene Seen und Wintergipfel.", ["800 cuin RDS-Daune", "Komfort −15 °C bei 1,25 kg", "Wasserabweisende Hülle"]],
      ru: ["Пуховый спальник Arctic −15", "Пух 800 cuin из ответственных источников — для замёрзших озёр и зимних вершин.", ["Пух 800 cuin с сертификатом RDS", "Комфорт −15 °C при весе 1,25 кг", "Водоотталкивающая ткань"]] } },

  // ── Camp kitchen ────────────────────────────────────────────────────────────
  { slug: "ember-and-ash-titan-stove", brand: "ember-and-ash", category: "camp-kitchen", model: "stove", price: 6900, weightG: 85, daysAgo: 22, featured: true,
    specs: { output_w: 2800, boil_time_min: 3.5, fuel: "gas cartridge" },
    variants: [["silver", C.silver, null, 26]],
    copy: {
      en: ["Titan Gas Stove", "An 85 g titanium burner with a wide flame and wind-shielded head. Boils a litre in three and a half minutes.", ["85 g titanium", "Boils 1 l in 3.5 min", "Piezo ignition"]],
      de: ["Titan Gaskocher", "Ein 85-g-Titanbrenner mit breiter Flamme und windgeschütztem Kopf. Kocht einen Liter in dreieinhalb Minuten.", ["85 g Titan", "1 l in 3,5 Min. kochend", "Piezozündung"]],
      ru: ["Газовая горелка Titan", "Титановая горелка 85 г с широким пламенем и защитой от ветра. Литр воды закипает за три с половиной минуты.", ["Титан, 85 г", "1 л кипит за 3,5 мин", "Пьезоподжиг"]] } },
  { slug: "ember-and-ash-pot-set", brand: "ember-and-ash", category: "camp-kitchen", model: "none", price: 5900, weightG: 520, daysAgo: 42,
    specs: { pieces: 4, material: "hard-anodised aluminium" },
    variants: [["black", C.black, null, 14]],
    copy: {
      en: ["Nesting Pot Set", "Two pots, a pan and lids that nest around a gas cartridge.", ["Nests around a 230 g cartridge", "Hard-anodised aluminium", "Folding handles"]],
      de: ["Topfset", "Zwei Töpfe, eine Pfanne und Deckel, die sich um eine Gaskartusche stapeln lassen.", ["Passt um eine 230-g-Kartusche", "Hartanodisiertes Aluminium", "Klappgriffe"]],
      ru: ["Набор котелков", "Два котелка, сковорода и крышки, которые складываются вокруг газового баллона.", ["Вмещает баллон 230 г", "Анодированный алюминий", "Складные ручки"]] } },
  { slug: "ember-and-ash-kettle-1l", brand: "ember-and-ash", category: "camp-kitchen", model: "none", price: 3490, weightG: 210, daysAgo: 95,
    specs: { volume_l: 1, material: "aluminium" },
    variants: [["aqua", C.aqua, null, 0], ["slate", C.slate, null, 9]],
    copy: {
      en: ["Camp Kettle 1 l", "A pour-straight spout and a cool-touch handle — coffee at dawn, done right.", ["Drip-free spout", "Cool-touch silicone handle", "Weighs 210 g"]],
      de: ["Campingkessel 1 l", "Ein sauber gießender Ausguss und ein kühler Griff — Kaffee im Morgengrauen, richtig gemacht.", ["Tropffreier Ausguss", "Silikongriff, der kühl bleibt", "Wiegt 210 g"]],
      ru: ["Походный чайник 1 л", "Носик без подтёков и ручка, которая не нагревается, — правильный кофе на рассвете.", ["Носик без подтёков", "Силиконовая ручка не греется", "Вес 210 г"]] } },
  { slug: "ember-and-ash-insulated-mug", brand: "ember-and-ash", category: "camp-kitchen", model: "none", price: 2490, weightG: 280, daysAgo: 6, badges: ["new"],
    specs: { volume_l: 0.45, material: "double-wall steel" },
    variants: [["aqua", C.aqua, null, 40], ["orange", C.orange, null, 22], ["black", C.black, null, 30]],
    copy: {
      en: ["Insulated Camp Mug", "Double-wall steel keeps tea hot through a long sunrise.", ["Keeps hot for 4 hours", "Splash-proof lid", "450 ml"]],
      de: ["Isolierbecher", "Doppelwandiger Stahl hält Tee über einen langen Sonnenaufgang heiß.", ["Hält 4 Stunden heiß", "Spritzgeschützter Deckel", "450 ml"]],
      ru: ["Термокружка", "Двойные стальные стенки держат чай горячим весь долгий рассвет.", ["Держит тепло 4 часа", "Крышка от расплёскивания", "450 мл"]] } },

  // ── Lighting ────────────────────────────────────────────────────────────────
  { slug: "ember-and-ash-lumen-lantern", brand: "ember-and-ash", category: "lighting", model: "lantern", price: 5490, weightG: 340, daysAgo: 14, featured: true, badges: ["bestseller"],
    specs: { lumens: 500, runtime_h: 60, battery: "USB-C 5200 mAh" },
    variants: [["aqua", C.aqua, null, 19], ["sand", C.sand, null, 4]],
    copy: {
      en: ["Lumen Lantern", "A warm, dimmable 500-lumen lantern with a power bank inside. Hang it, stand it, charge your phone from it.", ["500 lumens, warm dimmable light", "Up to 60 h runtime", "Doubles as a power bank"]],
      de: ["Lumen Laterne", "Eine warme, dimmbare 500-Lumen-Laterne mit eingebauter Powerbank. Aufhängen, hinstellen, Handy laden.", ["500 Lumen, warmes dimmbares Licht", "Bis zu 60 h Laufzeit", "Mit Powerbank-Funktion"]],
      ru: ["Фонарь Lumen", "Тёплый диммируемый кемпинговый фонарь на 500 люмен со встроенным пауэрбанком. Повесить, поставить, зарядить телефон.", ["500 люмен, тёплый свет с диммером", "До 60 ч работы", "Работает как пауэрбанк"]] } },
  { slug: "ridgeway-headlamp-400", brand: "ridgeway", category: "lighting", model: "lantern", price: 3990, weightG: 78, daysAgo: 33,
    specs: { lumens: 400, runtime_h: 40, battery: "USB-C" },
    variants: [["black", C.black, null, 33]],
    copy: {
      en: ["Headlamp 400", "A 78 g headlamp with a red mode that won't ruin your night vision on the water.", ["400 lumens", "Red night-vision mode", "IPX6 waterproof"]],
      de: ["Stirnlampe 400", "Eine 78-g-Stirnlampe mit Rotlichtmodus, der deine Nachtsicht am Wasser schont.", ["400 Lumen", "Rotlicht für Nachtsicht", "Wasserdicht nach IPX6"]],
      ru: ["Налобный фонарь 400", "Налобник 78 г с красным режимом, который не сбивает ночное зрение на воде.", ["400 люмен", "Красный режим для ночного зрения", "Водозащита IPX6"]] } },
  { slug: "ember-and-ash-candle-lantern", brand: "ember-and-ash", category: "lighting", model: "lantern", price: 2990, weightG: 190, daysAgo: 120,
    specs: { lumens: 15, runtime_h: 9 },
    variants: [["gold", C.gold, null, 3]],
    copy: {
      en: ["Candle Lantern", "A brass-and-glass candle lantern for the quiet hour after dinner.", ["Brass and glass", "9 h per candle", "Collapses for packing"]],
      de: ["Kerzenlaterne", "Eine Kerzenlaterne aus Messing und Glas für die stille Stunde nach dem Essen.", ["Messing und Glas", "9 h pro Kerze", "Zusammenschiebbar"]],
      ru: ["Свечной фонарь", "Фонарь из латуни и стекла для тихого часа после ужина.", ["Латунь и стекло", "9 ч на одной свече", "Складывается для транспортировки"]] } },

  // ── Backpacks ───────────────────────────────────────────────────────────────
  { slug: "ridgeway-ascent-45", brand: "ridgeway", category: "backpacks", model: "backpack", price: 18900, weightG: 1450, daysAgo: 16, featured: true, badges: ["bestseller"],
    specs: { volume_l: 45, weight_kg: 1.45 },
    variants: [["aqua", C.aqua, "S/M", 7], ["aqua", C.aqua, "L/XL", 5], ["slate", C.slate, "S/M", 9], ["slate", C.slate, "L/XL", 0]],
    copy: {
      en: ["Ascent 45 Backpack", "A multi-day pack with an adjustable back system, a stretch front pocket and a roll-top that grows when you need it.", ["Adjustable back length", "Roll-top extends to 52 l", "Hip-belt pockets fit a phone"]],
      de: ["Rucksack Ascent 45", "Ein Mehrtagesrucksack mit verstellbarem Rückensystem, Stretch-Fronttasche und Rolltop, der bei Bedarf mitwächst.", ["Verstellbare Rückenlänge", "Rolltop erweiterbar auf 52 l", "Hüftgurttaschen fürs Handy"]],
      ru: ["Рюкзак Ascent 45", "Рюкзак для многодневных походов с регулируемой спиной, эластичным фронтальным карманом и роллтопом, который растёт вместе с поклажей.", ["Регулировка длины спины", "Роллтоп увеличивает объём до 52 л", "В карманы на поясе помещается телефон"]] } },
  { slug: "ridgeway-daypack-22", brand: "ridgeway", category: "backpacks", model: "backpack", price: 7900, weightG: 620, daysAgo: 48,
    specs: { volume_l: 22, weight_kg: 0.62 },
    variants: [["orange", C.orange, null, 15], ["black", C.black, null, 21]],
    copy: {
      en: ["Daypack 22", "A light day pack with a ventilated mesh back and room for layers, lunch and a flask.", ["Ventilated mesh back", "Hydration sleeve", "Integrated rain cover"]],
      de: ["Tagesrucksack 22", "Ein leichter Tagesrucksack mit belüftetem Netzrücken und Platz für Jacke, Brotzeit und Thermosflasche.", ["Belüfteter Netzrücken", "Trinksystemfach", "Integrierte Regenhülle"]],
      ru: ["Рюкзак Daypack 22", "Лёгкий рюкзак на день с вентилируемой сетчатой спиной — для куртки, обеда и термоса.", ["Вентилируемая спина", "Отделение для питьевой системы", "Встроенный дождевой чехол"]] } },
  { slug: "ridgeway-expedition-65", brand: "ridgeway", category: "backpacks", model: "backpack", price: 26900, compareAt: 31900, weightG: 2200, daysAgo: 75, badges: ["sale"],
    specs: { volume_l: 65, weight_kg: 2.2 },
    variants: [["slate", C.slate, "M", 3], ["slate", C.slate, "L", 2]],
    copy: {
      en: ["Expedition 65 Backpack", "A load-hauler with an aluminium frame that carries 25 kg like 15.", ["Aluminium frame for heavy loads", "Front-panel access", "Removable lid becomes a day pack"]],
      de: ["Rucksack Expedition 65", "Ein Lastenträger mit Aluminiumrahmen, der 25 kg trägt wie 15.", ["Aluminiumrahmen für schwere Lasten", "Frontzugang", "Abnehmbarer Deckel wird zum Tagesrucksack"]],
      ru: ["Рюкзак Expedition 65", "Грузовой рюкзак с алюминиевой рамой: 25 кг ощущаются как 15.", ["Алюминиевая рама для тяжёлых грузов", "Фронтальный доступ", "Съёмный клапан превращается в мини-рюкзак"]] } },
  { slug: "ridgeway-hydro-12", brand: "ridgeway", category: "backpacks", model: "backpack", price: 6900, weightG: 380, daysAgo: 1, badges: ["new"],
    specs: { volume_l: 12, weight_kg: 0.38 },
    variants: [["aqua", C.aqua, null, 24]],
    copy: {
      en: ["Hydro 12 Vest Pack", "A running-vest style pack with a 2 l reservoir for fast days on the trail.", ["2 l reservoir included", "Vest fit, no bounce", "Soft-flask chest pockets"]],
      de: ["Trailweste Hydro 12", "Ein Rucksack im Laufwesten-Schnitt mit 2-l-Trinkblase für schnelle Tage auf dem Trail.", ["2-l-Trinkblase inklusive", "Westenschnitt, kein Wippen", "Brusttaschen für Soft-Flasks"]],
      ru: ["Рюкзак-жилет Hydro 12", "Рюкзак в форме беговой жилетки с питьевой системой на 2 л — для быстрых дней на тропе.", ["Питьевая система 2 л в комплекте", "Посадка как у жилета, не болтается", "Нагрудные карманы для мягких фляг"]] } },

  // ── Trail gear ──────────────────────────────────────────────────────────────
  { slug: "ridgeway-carbon-trekking-poles", brand: "ridgeway", category: "trail-gear", model: "none", price: 8900, weightG: 420, daysAgo: 38,
    specs: { length_cm: "105–135", material: "carbon" },
    variants: [["black", C.black, null, 13]],
    copy: {
      en: ["Carbon Trekking Poles (pair)", "Three-section carbon poles with cork grips and fast flick-locks.", ["210 g per pole", "Cork grips", "Adjustable 105–135 cm"]],
      de: ["Carbon-Trekkingstöcke (Paar)", "Dreiteilige Carbonstöcke mit Korkgriffen und schnellen Klemmverschlüssen.", ["210 g pro Stock", "Korkgriffe", "Verstellbar 105–135 cm"]],
      ru: ["Карбоновые треккинговые палки (пара)", "Трёхсекционные карбоновые палки с пробковыми рукоятками и быстрыми замками.", ["210 г одна палка", "Пробковые рукоятки", "Длина 105–135 см"]] } },
  { slug: "ridgeway-baseplate-compass", brand: "ridgeway", category: "trail-gear", model: "none", price: 3490, weightG: 45, daysAgo: 110,
    specs: { declination: "adjustable" },
    variants: [[null, null, null, 18]],
    copy: {
      en: ["Baseplate Compass", "A liquid-filled baseplate compass with adjustable declination — for when the map ends and the battery does too.", ["Adjustable declination", "Glow-in-the-dark markings", "Magnifier and map scales"]],
      de: ["Plattenkompass", "Ein flüssigkeitsgefüllter Plattenkompass mit einstellbarer Missweisung — für den Moment, in dem Karte und Akku enden.", ["Einstellbare Missweisung", "Nachleuchtende Markierungen", "Lupe und Kartenmaßstäbe"]],
      ru: ["Планшетный компас", "Жидкостный планшетный компас с регулировкой склонения — на случай, когда кончились и карта, и батарейка.", ["Регулировка магнитного склонения", "Светящиеся метки", "Лупа и масштабные линейки"]] } },

  // ── Clothing ────────────────────────────────────────────────────────────────
  { slug: "northpine-storm-shell-jacket", brand: "northpine", category: "jackets", model: "none", price: 24900, weightG: 390, daysAgo: 9, featured: true,
    specs: { waterproof_mm: 20000, breathability_g: 20000 },
    variants: [["aqua", C.aqua, "S", 4], ["aqua", C.aqua, "M", 6], ["aqua", C.aqua, "L", 2], ["navy", C.navy, "M", 5], ["navy", C.navy, "L", 0], ["navy", C.navy, "XL", 3]],
    copy: {
      en: ["Storm Shell Jacket", "A three-layer waterproof shell with a hood that turns with your head and pit zips for the climb.", ["20,000 mm waterproof", "Helmet-compatible hood", "Pit zips"]],
      de: ["Hardshelljacke Storm", "Eine wasserdichte Dreilagen-Jacke mit mitdrehender Kapuze und Achsel-Reißverschlüssen für den Aufstieg.", ["20.000 mm wasserdicht", "Helmtaugliche Kapuze", "Belüftungsreißverschlüsse"]],
      ru: ["Мембранная куртка Storm Shell", "Трёхслойная непромокаемая куртка с капюшоном, который поворачивается вместе с головой, и вентиляцией подмышками.", ["Водостойкость 20 000 мм", "Капюшон под шлем", "Вентиляционные молнии"]] } },
  { slug: "northpine-merino-base-layer", brand: "northpine", category: "base-layers", model: "none", price: 8900, weightG: 190, daysAgo: 27,
    specs: { material: "100% merino 200 g/m²" },
    variants: [["slate", C.slate, "S", 8], ["slate", C.slate, "M", 12], ["slate", C.slate, "L", 9], ["slate", C.slate, "XL", 1]],
    copy: {
      en: ["Merino Base Layer Top", "200 g/m² merino that stays warm when wet and doesn't smell after three days on the water.", ["100% merino wool", "Flat seams", "Naturally odour-resistant"]],
      de: ["Merino-Funktionsshirt", "200 g/m² Merino, das auch nass wärmt und nach drei Tagen am Wasser nicht riecht.", ["100 % Merinowolle", "Flachnähte", "Natürlich geruchshemmend"]],
      ru: ["Термофутболка из мериноса", "Меринос 200 г/м², который греет даже мокрым и не пахнет после трёх дней на воде.", ["100% шерсть мериноса", "Плоские швы", "Естественная защита от запаха"]] } },
  { slug: "coldwater-fishing-vest", brand: "coldwater-co", category: "jackets", model: "none", price: 6900, weightG: 410, daysAgo: 58,
    specs: { pockets: 14 },
    variants: [["olive", C.olive, "M", 6], ["olive", C.olive, "L", 7], ["olive", C.olive, "XL", 2]],
    copy: {
      en: ["Fishing Vest", "Fourteen pockets, a fly patch and a D-ring for your net — everything at hand, nothing in the way.", ["14 pockets", "Net D-ring", "Breathable mesh back"]],
      de: ["Anglerweste", "Vierzehn Taschen, ein Fliegenpatch und ein D-Ring für den Kescher — alles griffbereit, nichts im Weg.", ["14 Taschen", "D-Ring für den Kescher", "Atmungsaktiver Netzrücken"]],
      ru: ["Разгрузочный жилет рыболова", "Четырнадцать карманов, патч для мушек и D-кольцо для подсака — всё под рукой, ничего не мешает.", ["14 карманов", "D-кольцо для подсака", "Дышащая сетчатая спинка"]] } },
];
