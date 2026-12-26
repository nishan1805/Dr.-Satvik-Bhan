import { describe, expect, it } from "vitest";
import { clearRateLimit, consumeRateLimit } from "./rate-limit";

const rule = { limit: 2, windowMs: 1000 };

describe("consumeRateLimit", () => {
  it("blocks after the limit and opens again when the window ends", () => {
    expect(consumeRateLimit("a", rule, 0)).toBe(true);
    expect(consumeRateLimit("a", rule, 10)).toBe(true);
    expect(consumeRateLimit("a", rule, 20)).toBe(false);
    expect(consumeRateLimit("a", rule, 1000)).toBe(true);
  });

  it("forgets a cleared key", () => {
    consumeRateLimit("b", rule, 0);
    consumeRateLimit("b", rule, 0);
    clearRateLimit("b");
    expect(consumeRateLimit("b", rule, 0)).toBe(true);
  });
});
