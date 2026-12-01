import { describe, expect, it } from "vitest";
import { findMissingKeys, flattenKeys } from "@/lib/i18n/check";

describe("flattenKeys", () => {
  it("flattens nested objects", () => {
    expect(flattenKeys({ a: { b: "x", c: { d: "y" } } })).toEqual(["a.b", "a.c.d"]);
  });
});

describe("findMissingKeys", () => {
  it("reports keys missing in one locale", () => {
    const res = findMissingKeys(
      { en: { a: { b: "1", c: "2" } }, de: { a: { b: "1" } } },
      { en: ["*"], de: ["*"] },
    );
    expect(res).toEqual([{ locale: "de", key: "a.c", kind: "missing" }]);
  });

  it("respects excluded namespaces", () => {
    const res = findMissingKeys(
      { en: { admin: { x: "1" } }, de: {} },
      { en: ["*"], de: ["!admin"] },
    );
    expect(res).toEqual([]);
  });
});
