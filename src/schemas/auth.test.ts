import { describe, expect, it } from "vitest";
import { VALIDATION_MESSAGES } from "@/messages";
import { changePasswordSchema, loginSchema, resetPasswordSchema } from "./index";

const firstMessage = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("auth schemas", () => {
  it("normalises the sign-in email", () => {
    const parsed = loginSchema.parse({ email: " Admin@Example.com ", password: "x" });
    expect(parsed.email).toBe("admin@example.com");
  });

  it("rejects a bad email", () => {
    const result = loginSchema.safeParse({ email: "admin@", password: "x" });
    expect(firstMessage(result)).toBe(VALIDATION_MESSAGES.email);
  });

  it("rejects passwords that differ", () => {
    const input = { password: "Abcdef1!", confirmPassword: "Abcdef1?", tokenHash: "t" };
    const result = resetPasswordSchema.safeParse(input);
    expect(firstMessage(result)).toBe(VALIDATION_MESSAGES.passwordMismatch);
  });

  it("rejects reusing the current password", () => {
    const same = "Abcdef1!";
    const input = { currentPassword: same, password: same, confirmPassword: same };
    const result = changePasswordSchema.safeParse(input);
    expect(firstMessage(result)).toBe(VALIDATION_MESSAGES.passwordUnchanged);
  });

  it.each([
    ["Ab1!", VALIDATION_MESSAGES.passwordShort],
    ["ABCDEF1!", VALIDATION_MESSAGES.passwordLowercase],
    ["abcdef1!", VALIDATION_MESSAGES.passwordUppercase],
    ["Abcdefg!", VALIDATION_MESSAGES.passwordDigit],
    ["Abcdefg1", VALIDATION_MESSAGES.passwordSpecial],
  ])("rejects the weak new password %s", (password, message) => {
    const input = { password, confirmPassword: password, tokenHash: "t" };
    expect(firstMessage(resetPasswordSchema.safeParse(input))).toBe(message);
  });

  it("still lets an older, simpler password sign in", () => {
    const input = { email: "admin@example.com", password: "abcdefgh" };
    expect(loginSchema.safeParse(input).success).toBe(true);
  });
});
