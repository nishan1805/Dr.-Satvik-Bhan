type Rule = { limit: number; windowMs: number };

// Per server instance. With several instances, move this to a shared store.
const windows = new Map<string, { count: number; resetAt: number }>();

/** Counts one attempt for `key` and says whether it is still within the rule. */
export function consumeRateLimit(key: string, rule: Rule, now = Date.now()): boolean {
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    removeExpired(now);
    windows.set(key, { count: 1, resetAt: now + rule.windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= rule.limit;
}

/** Forgets the attempts for `key`, for example after a successful sign-in. */
export function clearRateLimit(key: string): void {
  windows.delete(key);
}

function removeExpired(now: number): void {
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key);
  }
}
