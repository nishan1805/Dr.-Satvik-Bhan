/** Returns the current server time as an ISO string. */
export function readProbeTime(): string {
  return new Date().toISOString();
}
