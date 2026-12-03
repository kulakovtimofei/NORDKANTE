import { describe, expect, it } from "vitest";
import { matchIntent } from "@/lib/assistant/intents";

describe("matchIntent", () => {
  it.each([
    ["Хочу пойти на щуку", "pike"],
    ["хочу поймать кита", "bigfish"],
    ["заночевать в горах", "mountains"],
    ["поездка за город на выходные", "weekend"],
    ["going for a hike", "hike"],
    ["a walk in the park", "hike"],
    ["Ich will Forellen angeln", "trout"],
    ["нужен фонарь", "light"],
    ["просто порыбачить", "fishing"],
  ])("%s → %s", (text, key) => expect(matchIntent(text)?.key).toBe(key));

  it("returns null for unrelated text", () => expect(matchIntent("какая погода")).toBeNull());
});
