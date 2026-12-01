type Json = { [key: string]: Json | string };
export type Problem = { locale: string; key: string; kind: "missing" | "extra" };

export function flattenKeys(obj: Json, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return typeof v === "string" ? [key] : flattenKeys(v, key);
  });
}

/**
 * Compares every locale against the union of all keys.
 * scope: ["*"] = all namespaces; ["!admin"] = all except the listed namespaces.
 */
export function findMissingKeys(
  messages: Record<string, Json>,
  scope: Record<string, string[]>,
): Problem[] {
  const inScope = (locale: string, key: string) => {
    const ns = key.split(".")[0];
    const rules = scope[locale] ?? ["*"];
    return !rules.includes(`!${ns}`);
  };
  const all = new Set(Object.values(messages).flatMap((m) => flattenKeys(m)));
  const problems: Problem[] = [];
  for (const [locale, m] of Object.entries(messages)) {
    const own = new Set(flattenKeys(m));
    for (const key of all) {
      if (inScope(locale, key) && !own.has(key)) problems.push({ locale, key, kind: "missing" });
    }
    for (const key of own) {
      if (!inScope(locale, key)) problems.push({ locale, key, kind: "extra" });
    }
  }
  return problems;
}
