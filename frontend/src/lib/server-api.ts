import { apiUrl } from "@/lib/api-url";

const DOWN_TTL = 15_000;
let downUntil = 0;

/** Avoid hammering a sleeping/cold-starting backend from every server render. */
export function serverApiDown(): boolean {
  return Date.now() < downUntil;
}

function markServerApiDown() {
  downUntil = Date.now() + DOWN_TTL;
}

function markServerApiUp() {
  downUntil = 0;
}

/**
 * Short-timeout fetch for Server Components and Route Handlers.
 * Callers fall back to local/demo data when this throws.
 */
export async function fetchServerApi(
  path: string,
  init: RequestInit = {},
  timeoutMs = 1_800,
): Promise<Response> {
  if (serverApiDown()) throw new Error("API temporarily unavailable");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${apiUrl()}${path}`, {
      ...init,
      signal: controller.signal,
    });
    if (res.ok) markServerApiUp();
    else markServerApiDown();
    return res;
  } catch (err) {
    markServerApiDown();
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
