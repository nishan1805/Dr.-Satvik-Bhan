import { routeCookies } from "@/lib/session-cookies";
import { requireAdmin } from "@/modules/auth/auth.service";
import type { SessionAdmin } from "@/constants/schema";

/** The permission check of an admin route handler. Throws 401 or 403. */
export async function requireRouteAdmin(): Promise<SessionAdmin> {
  return requireAdmin(await routeCookies());
}
