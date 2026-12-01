import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import de from "@/messages/de.json";
import ru from "@/messages/ru.json";
import { findMissingKeys } from "@/lib/i18n/check";

describe("messages", () => {
  it("are in sync across locales", () => {
    expect(findMissingKeys({ en, de, ru }, { en: ["*"], de: ["!admin"], ru: ["*"] })).toEqual([]);
  });
});
