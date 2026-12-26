import { describe, expect, it } from "vitest";
import { toSafePath } from "./safe-path";

describe("toSafePath", () => {
  it("keeps a path on this site, with its query", () => {
    expect(toSafePath("/leads?page=2")).toBe("/leads?page=2");
  });

  it.each([
    undefined,
    "",
    "dashboard",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/..//evil.example",
    "/.//evil.example",
    "/api/v1/auth/logout",
  ])("falls back to the dashboard for %j", (next) => {
    expect(toSafePath(next)).toBe("/dashboard");
  });
});
