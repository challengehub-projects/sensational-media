const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");

const DOWN_TTL = 30_000;

// null = not checked yet. Once checked we remember the result so a sleeping
// backend is not hammered with requests from every widget on the page.
let healthy: boolean | null = null;
let checkedAt = 0;
let pending: Promise<boolean> | null = null;

/** Cached reachability check. Avoids spamming a sleeping backend with requests. */
export function isBackendKnownDown() {
  return healthy === false && Date.now() - checkedAt < DOWN_TTL;
}

export function isBackendKnownUp() {
  return healthy === true;
}

export function markBackendDown() {
  healthy = false;
  checkedAt = Date.now();
}

export function markBackendUp() {
  healthy = true;
  checkedAt = Date.now();
}

export function backendReachable(timeoutMs = 2_500): Promise<boolean> {
  if (healthy === true) return Promise.resolve(true);
  if (healthy === false && Date.now() - checkedAt < DOWN_TTL) return Promise.resolve(false);
  if (pending) return pending;

  pending = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      healthy = res.ok;
    } catch {
      healthy = false;
    } finally {
      checkedAt = Date.now();
      pending = null;
    }
    return healthy === true;
  })();

  return pending;
}
