/* Seed reviews and bundles. */
export const reviews: {
  product: string; author: string; rating: number; locale: "en" | "de" | "ru"; title: string; body: string; daysAgo: number; approved?: boolean;
}[] = [
  { product: "silverfin-stillwater-spin-270", author: "Jonas K.", rating: 5, locale: "de", title: "Perfekte Barschrute", body: "Sehr leicht, super Rückmeldung. Hab am ersten Abend drei schöne Barsche gefangen.", daysAgo: 6 },
  { product: "silverfin-stillwater-spin-270", author: "Emily R.", rating: 5, locale: "en", title: "Crisp and light", body: "Feels like a much more expensive rod. Casts small spinners a mile.", daysAgo: 9 },
  { product: "silverfin-stillwater-spin-270", author: "Андрей М.", rating: 4, locale: "ru", title: "Отличный спиннинг", body: "Строй быстрый, вершинка информативная. Минус один — хотелось бы тубус в комплекте.", daysAgo: 11 },
  { product: "silverfin-tidewalker-3000", author: "Lukas B.", rating: 5, locale: "de", title: "Läuft wie Butter", body: "Bremse ruckelfrei, auch nach einem Tag im Regen. Klare Empfehlung.", daysAgo: 4 },
  { product: "silverfin-tidewalker-3000", author: "Ольга С.", rating: 5, locale: "ru", title: "Тихая и плавная", body: "Пользуюсь сезон, никаких люфтов. Плетёнку укладывает идеально.", daysAgo: 14 },
  { product: "northpine-summit-2", author: "Sarah L.", rating: 5, locale: "en", title: "Held up in a storm", body: "Pitched it on an exposed lakeshore in gusts — not a single problem. Two doors are a game changer.", daysAgo: 3 },
  { product: "northpine-summit-2", author: "Marco F.", rating: 4, locale: "de", title: "Schnell aufgebaut", body: "Wirklich in vier Minuten aufgebaut. Etwas eng für zwei große Personen mit Gepäck.", daysAgo: 21 },
  { product: "northpine-summit-2", author: "Дмитрий В.", rating: 5, locale: "ru", title: "Лучшая палатка за эти деньги", body: "Брал на сплав, ночь ливня — внутри сухо. Ставится одним человеком.", daysAgo: 30 },
  { product: "ember-and-ash-lumen-lantern", author: "Hannah P.", rating: 5, locale: "en", title: "Cosy light", body: "The warm dim setting is lovely. Charged my phone twice on a weekend trip.", daysAgo: 5 },
  { product: "ember-and-ash-lumen-lantern", author: "Igor T.", rating: 4, locale: "ru", title: "Хороший фонарь", body: "Светит приятно, держит долго. Крючок для подвеса мог бы быть крепче.", daysAgo: 17 },
  { product: "ridgeway-ascent-45", author: "Tom W.", rating: 5, locale: "en", title: "Carries beautifully", body: "Did four days in the Highlands with it. The roll-top extension saved me on the food carry.", daysAgo: 8 },
  { product: "ridgeway-ascent-45", author: "Felix D.", rating: 5, locale: "de", title: "Super Tragesystem", body: "Rückenlänge in Sekunden eingestellt, sitzt perfekt. Hüftgurttaschen sind groß genug fürs Handy.", daysAgo: 19 },
  { product: "northpine-ember-minus-5", author: "Наталья К.", rating: 5, locale: "ru", title: "Тепло даже в мороз", body: "Спала при −3, было комфортно. Воротник реально спасает.", daysAgo: 12 },
  { product: "northpine-ember-minus-5", author: "Chris M.", rating: 4, locale: "en", title: "Warm but bulky", body: "Very warm for the price. Packs a bit bigger than I hoped.", daysAgo: 26 },
  { product: "ember-and-ash-titan-stove", author: "Paul G.", rating: 5, locale: "de", title: "Winzig und stark", body: "Wiegt fast nichts und kocht schnell. Piezo zündet zuverlässig.", daysAgo: 10 },
  { product: "silverfin-glint-spinner-3", author: "Мария Л.", rating: 5, locale: "ru", title: "Окунь сходит с ума", body: "Работает даже на самой медленной проводке. Взяла ещё три штуки.", daysAgo: 7 },
  { product: "silverfin-glint-spinner-3", author: "Ben A.", rating: 4, locale: "en", title: "Reliable spinner", body: "Spins instantly. Paint chips a bit after rocky bottoms.", daysAgo: 24 },
  { product: "northpine-storm-shell-jacket", author: "Laura N.", rating: 5, locale: "en", title: "Bone dry", body: "Six hours of rain on the river bank and I was dry underneath. Hood fit is excellent.", daysAgo: 2 },
  { product: "silverfin-ghost-minnow-90", author: "Stefan R.", rating: 5, locale: "de", title: "Hecht-Magnet", body: "Steht wirklich in der Beißzone. Zwei Hechte beim ersten Einsatz.", daysAgo: 1 },
  { product: "coldwater-carp-classic-360", author: "Peter H.", rating: 3, locale: "en", title: "Solid, nothing special", body: "Does the job for the money but the reel seat feels basic.", daysAgo: 40 },
  { product: "northpine-summit-2", author: "Spam Bot", rating: 1, locale: "en", title: "cheap gear here", body: "visit my site for cheap stuff", daysAgo: 0, approved: false },
];

export const bundles = [
  { slug: "weekend-carp-session", price: 33900, items: ["coldwater-carp-classic-360:", "coldwater-baitrunner-6000:black", "coldwater-landing-net:black", "ember-and-ash-titan-stove:silver"],
    t: { en: ["Weekend Carp Session", "Rod, reel, net and a brew for two days on the bank."],
         de: ["Karpfen-Wochenende", "Rute, Rolle, Kescher und Kaffee für zwei Tage am Wasser."],
         ru: ["Карповые выходные", "Удилище, катушка, подсак и горячий чай для двух дней на берегу."] } },
  { slug: "solo-overnighter", price: 59900, items: ["ridgeway-solo-ul-1:slate", "northpine-ember-minus-5:aqua|Regular", "ember-and-ash-titan-stove:silver", "ridgeway-headlamp-400:black"],
    t: { en: ["Solo Overnighter", "Under-a-kilo shelter, a warm bag, a stove and light — go tonight."],
         de: ["Solo-Übernachtung", "Zelt unter einem Kilo, warmer Schlafsack, Kocher und Licht — heute Nacht los."],
         ru: ["Ночёвка в одиночку", "Укрытие легче килограмма, тёплый спальник, горелка и свет — можно идти уже сегодня."] } },
  { slug: "family-lake-camp", price: 74900, items: ["northpine-basecamp-4:sand", "ember-and-ash-pot-set:black", "ember-and-ash-lumen-lantern:aqua", "ridgeway-trail-telescopic-300:"],
    t: { en: ["Family Lake Camp", "Space for everyone, a kitchen, warm light and a rod for the kids."],
         de: ["Familiencamp am See", "Platz für alle, eine Küche, warmes Licht und eine Rute für die Kinder."],
         ru: ["Семейный лагерь у озера", "Место для всех, кухня, тёплый свет и удочка для детей."] } },
];
