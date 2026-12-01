/**
 * Fails if any message key is missing/extra across locales.
 * The `admin` namespace is only required in en + ru.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { findMissingKeys } from "../lib/i18n/check";

const locales = ["en", "de", "ru"] as const;
const load = (l: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "messages", `${l}.json`), "utf8"));

const messages = Object.fromEntries(locales.map((l) => [l, load(l)]));
const problems = findMissingKeys(messages, { en: ["*"], de: ["!admin"], ru: ["*"] });

if (problems.length) {
  console.error(`i18n:check failed (${problems.length} issue(s)):`);
  for (const p of problems) console.error(`  - [${p.locale}] ${p.kind}: ${p.key}`);
  process.exit(1);
}
console.log(`i18n:check OK — ${locales.join(", ")} in sync`);
