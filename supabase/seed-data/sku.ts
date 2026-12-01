/** Deterministic SKU for seed variants — shared by the SQL seed generator and the seed data source. */
export function seedSku(slug: string, color: string | null, size: string | null, index: number) {
  return [
    "NK",
    slug.split("-").map((s) => s[0]).join("").toUpperCase(),
    color?.slice(0, 3).toUpperCase(),
    size?.replace(/[^A-Za-z0-9]/g, "").toUpperCase(),
    String(index + 1).padStart(2, "0"),
  ]
    .filter(Boolean)
    .join("-");
}
