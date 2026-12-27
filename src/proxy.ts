import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, SESSION_EXPIRED_REASON } from "@/constants";
import { LOGIN_PATH, PUBLIC_ROUTES, API_PREFIX } from "@/constants/paths";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { fail } from "@/lib/response";
import { toSafePath } from "@/lib/utils";
import type { SessionCookies } from "@/lib/session-cookies";
import { GENERIC_MESSAGES } from "@/messages";
import { findSessionAdmin } from "@/modules/auth/auth.service";

type CookieUpdate = Parameters<SessionCookies["setAll"]>[0];

const sessionCookieNames = (request: NextRequest) =>
  request.cookies
    .getAll()
    .map((cookie) => cookie.name)
    .filter((name) => name.startsWith(SESSION_COOKIE_NAME));

/** Verifies the session and collects any refreshed cookies for the response. */
async function verifySession(request: NextRequest) {
  const updates: CookieUpdate = [];
  const headers: Record<string, string> = {};
  const admin = await findSessionAdmin({
    getAll: () => request.cookies.getAll(),
    setAll: (list, cacheHeaders) => {
      // Server Components rendering after this must see the refreshed tokens too.
      list.forEach(({ name, value }) => request.cookies.set(name, value));
      updates.push(...list);
      Object.assign(headers, cacheHeaders);
    },
  });
  return { admin, updates, headers };
}

function deny(request: NextRequest, hadSession: boolean): NextResponse {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith(API_PREFIX)) {
    const failure = { code: ERROR_CODES.unauthorized, message: GENERIC_MESSAGES.unauthorized };
    return fail(failure, HTTP_STATUS.unauthorized);
  }
  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  if (hadSession) loginUrl.searchParams.set("reason", SESSION_EXPIRED_REASON);
  return NextResponse.redirect(loginUrl);
}

function unavailable(pathname: string): NextResponse {
  if (!pathname.startsWith(API_PREFIX)) {
    return new NextResponse(GENERIC_MESSAGES.unavailable, { status: HTTP_STATUS.unavailable });
  }
  const failure = { code: ERROR_CODES.unavailable, message: GENERIC_MESSAGES.unavailable };
  return fail(failure, HTTP_STATUS.unavailable);
}

/** Deny by default: only PUBLIC_ROUTES are reachable without an active admin session. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const oldCookies = sessionCookieNames(request);
  const hadSession = oldCookies.length > 0;
  const isLogin = pathname === LOGIN_PATH;
  if (PUBLIC_ROUTES.has(pathname) && !(isLogin && hadSession)) return NextResponse.next();
  if (!hadSession) return deny(request, false);

  const session = await verifySession(request).catch((error: unknown) => {
    console.error(error instanceof Error ? `Session check failed: ${error.name}` : "Unknown error");
    return null;
  });
  // Auth server unreachable: keep the cookies, so an outage does not sign everyone out.
  if (!session) return unavailable(pathname);

  if (!session.admin) {
    const response = isLogin ? NextResponse.next() : deny(request, true);
    oldCookies.forEach((name) => response.cookies.delete(name));
    return response;
  }
  const response = isLogin
    ? NextResponse.redirect(
        new URL(toSafePath(request.nextUrl.searchParams.get("next")), request.url),
      )
    : NextResponse.next({ request });
  Object.entries(session.headers).forEach(([key, value]) => response.headers.set(key, value));
  session.updates.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

export const config = {
  // Everything except Next's own files and static assets.
  matcher: ["/((?!_next/|__nextjs|assets/|favicon.ico|icon.svg|apple-icon.png).*)"],
};
