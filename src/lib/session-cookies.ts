import { cookies } from "next/headers";

/** The only cookie access the auth layers need, so services never see a Request. */
export type SessionCookies = {
  getAll: () => { name: string; value: string }[];
  setAll: (
    list: { name: string; value: string; options: Record<string, unknown> }[],
    cacheHeaders?: Record<string, string>,
  ) => void;
};

/** Cookies of the current route handler; writes reach the response. */
export async function routeCookies(): Promise<SessionCookies> {
  const store = await cookies();
  return {
    getAll: () => store.getAll(),
    setAll: (list) => list.forEach(({ name, value, options }) => store.set(name, value, options)),
  };
}

/** Cookies for Server Components, which cannot write; the proxy has already refreshed them. */
export async function readOnlyCookies(): Promise<SessionCookies> {
  const store = await cookies();
  return { getAll: () => store.getAll(), setAll: () => undefined };
}
