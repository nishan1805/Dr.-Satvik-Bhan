import { beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMITS } from "@/constants";
import { ERROR_CODES } from "@/constants/enum";
import type { SessionCookies } from "@/lib/session-cookies";
import * as repository from "./auth.repository";
import {
  changePassword,
  findSessionAdmin,
  requestPasswordReset,
  requireAdmin,
  resetPassword,
  signIn,
} from "./auth.service";

vi.mock("./auth.repository");

const cookies: SessionCookies = { getAll: () => [], setAll: () => undefined };
const user = { id: "u1", email: "admin@example.com" };
const profile = { full_name: "Test Admin", role: "ADMIN" as const, is_active: true };
const credentials = { email: user.email, password: "correct-password" };
const admin = { id: "u1", email: user.email, fullName: "Test Admin", role: "ADMIN" as const };

let ip = 0;
const nextIp = () => `10.0.0.${(ip += 1)}`;
const accepted = { user, isThrottled: false };
const refused = { user: null, isThrottled: false };
const session = {} as repository.AuthSession;
const change = { currentPassword: "old-pass-1", password: "new-pass-1", confirmPassword: "" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repository.signInWithPassword).mockResolvedValue(accepted);
  vi.mocked(repository.checkPassword).mockResolvedValue(accepted);
  vi.mocked(repository.openSession).mockReturnValue(session);
  vi.mocked(repository.openRecoverySession).mockResolvedValue(session);
  vi.mocked(repository.updatePassword).mockResolvedValue("updated");
  vi.mocked(repository.signOutEverywhere).mockResolvedValue(null);
  vi.mocked(repository.findSessionUser).mockResolvedValue(user);
  vi.mocked(repository.findAdminProfile).mockResolvedValue(profile);
});

describe("signIn", () => {
  it("returns the admin for good credentials", async () => {
    await expect(signIn(cookies, credentials, nextIp())).resolves.toEqual(admin);
  });

  it.each([null, { ...profile, is_active: false }])(
    "refuses a user with profile %j and ends the new session",
    async (found) => {
      vi.mocked(repository.findAdminProfile).mockResolvedValue(found);
      await expect(signIn(cookies, credentials, nextIp())).rejects.toMatchObject({
        code: ERROR_CODES.invalidCredentials,
      });
      expect(repository.signOut).toHaveBeenCalledOnce();
    },
  );

  it("reports the provider's throttling as too many attempts", async () => {
    vi.mocked(repository.signInWithPassword).mockResolvedValue({ user: null, isThrottled: true });
    await expect(signIn(cookies, credentials, nextIp())).rejects.toMatchObject({ status: 429 });
  });

  it("locks one address and email after too many attempts", async () => {
    vi.mocked(repository.signInWithPassword).mockResolvedValue(refused);
    const caller = nextIp();
    for (let attempt = 0; attempt < RATE_LIMITS.login.limit; attempt += 1) {
      await expect(signIn(cookies, credentials, caller)).rejects.toMatchObject({
        code: ERROR_CODES.invalidCredentials,
      });
    }
    await expect(signIn(cookies, credentials, caller)).rejects.toMatchObject({
      code: ERROR_CODES.rateLimited,
      status: 429,
    });
  });
});

describe("requireAdmin", () => {
  it("answers 401 without a session", async () => {
    vi.mocked(repository.findSessionUser).mockResolvedValue(null);
    await expect(requireAdmin(cookies)).rejects.toMatchObject({ status: 401 });
  });

  it("answers 401 for a deactivated admin", async () => {
    vi.mocked(repository.findAdminProfile).mockResolvedValue({ ...profile, is_active: false });
    await expect(requireAdmin(cookies)).rejects.toMatchObject({ status: 401 });
    await expect(findSessionAdmin(cookies)).resolves.toBeNull();
  });

  it("answers 403 for a role that is not allowed", async () => {
    await expect(requireAdmin(cookies, ["SUPER_ADMIN"])).rejects.toMatchObject({ status: 403 });
  });
});

describe("password changes", () => {
  const reset = { tokenHash: "t", password: "new-password", confirmPassword: "new-password" };

  it("reports a used or expired reset link", async () => {
    vi.mocked(repository.openRecoverySession).mockResolvedValue(null);
    await expect(resetPassword(reset, nextIp())).rejects.toMatchObject({
      code: ERROR_CODES.linkExpired,
    });
    expect(repository.updatePassword).not.toHaveBeenCalled();
  });

  it("accepts a reset to the password the account already has", async () => {
    vi.mocked(repository.updatePassword).mockResolvedValue("unchanged");
    await expect(resetPassword(reset, nextIp())).resolves.toBeUndefined();
    expect(repository.signOutEverywhere).toHaveBeenCalledWith(session);
  });

  it("does not change anything when the current password is wrong", async () => {
    vi.mocked(repository.checkPassword).mockResolvedValue(refused);
    await expect(changePassword(cookies, admin, change)).rejects.toMatchObject({
      code: ERROR_CODES.wrongPassword,
    });
    expect(repository.updatePassword).not.toHaveBeenCalled();
  });

  it("ends every session after changing the password", async () => {
    await changePassword(cookies, admin, change);
    expect(repository.signOutEverywhere).toHaveBeenCalledWith(session);
    expect(repository.clearSessionCookies).not.toHaveBeenCalled();
  });

  it("keeps the session when the new password is refused as weak", async () => {
    vi.mocked(repository.updatePassword).mockResolvedValue("weak");
    await expect(changePassword(cookies, admin, change)).rejects.toMatchObject({
      code: ERROR_CODES.validation,
    });
    expect(repository.signOutEverywhere).not.toHaveBeenCalled();
  });

  it("still signs this browser out when the sign-out call fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(repository.signOutEverywhere).mockResolvedValue("AuthRetryableFetchError");
    await expect(changePassword(cookies, admin, change)).resolves.toBeUndefined();
    expect(repository.clearSessionCookies).toHaveBeenCalledWith(cookies);
  });

  it("does not count successful changes towards the limit", async () => {
    for (let attempt = 0; attempt <= RATE_LIMITS.changePassword.limit; attempt += 1) {
      await expect(changePassword(cookies, admin, change)).resolves.toBeUndefined();
    }
  });

  it("answers the same when the reset mail cannot be sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(repository.sendResetEmail).mockResolvedValue("over_email_send_rate_limit");
    await expect(requestPasswordReset(user.email, nextIp())).resolves.toBeUndefined();
  });
});
