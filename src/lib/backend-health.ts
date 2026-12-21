const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");

let healthy = true;
let checkedAt = 0;
let pending: Promise<boolean> | null = null;

/** Cached reachability check. Avoids spamming a sleeping backend with requests. */
export function isBackendKnownDown() {
  return !healthy && Date.now() - checkedAt < 30_000;
}

export function markBackendDown() {
  healthy = false;
  checkedAt = Date.now();
}

export function backendReachable(): Promise<boolean> {
  if (healthy) return Promise.resolve(true);
  if (Date.now() - checkedAt < 30_000) return Promise.resolve(false);
  if (pending) return pending;

  pending = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      healthy = res.ok;
    } catch {
      healthy = false;
    } finally {
      checkedAt = Date.now();
      pending = null;
    }
    return healthy;
  })();

  return pending;
}
