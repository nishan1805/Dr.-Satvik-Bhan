import { DASHBOARD_PATH } from "@/constants";

const BASE_URL = "http://internal.invalid";

/** Keeps a `next` parameter on this site, so sign-in cannot redirect elsewhere. */
export function toSafePath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/")) return DASHBOARD_PATH;
  const url = new URL(next, BASE_URL);
  // "/..//evil.com" resolves to the path "//evil.com", which a browser reads as another host.
  const leavesSite = url.origin !== BASE_URL || url.pathname.startsWith("//");
  if (leavesSite || url.pathname.startsWith("/api/")) return DASHBOARD_PATH;
  return `${url.pathname}${url.search}`;
}
