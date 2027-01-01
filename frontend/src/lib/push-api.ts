import { apiUrl } from "@/lib/api-url";
import { friendlyApiError, serverTimeoutError } from "@/lib/api-errors";
import { backendReachable, isBackendKnownDown, markBackendDown, markBackendUp } from "@/lib/backend-health";
import { getDeviceId } from "@/lib/engagement-api";

async function post(path: string, body: Record<string, unknown>, timeoutMs = 6_000) {
  if (isBackendKnownDown()) {
    throw serverTimeoutError();
  }
  if (!(await backendReachable(2_500))) {
    throw serverTimeoutError();
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${apiUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: unknown;
      error?: { message?: string };
    };
    if (!res.ok || json.ok === false) {
      const msg = json.error?.message;
      throw new Error(msg && msg !== "Failed to fetch" ? msg : "Could not save the notification settings.");
    }
    markBackendUp();
    return json.data;
  } catch (err) {
    const friendly = friendlyApiError(err);
    if (friendly !== err) markBackendDown();
    throw friendly;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function registerPushToken(token: string) {
  return post("/api/notifications/register", {
    token,
    platform: "web",
    deviceId: getDeviceId(),
    userAgent: window.navigator.userAgent.slice(0, 500),
  });
}

export function unregisterPushToken(token: string) {
  return post("/api/notifications/unregister", { token });
}
