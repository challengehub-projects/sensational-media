import { backendReachable, isBackendKnownDown, markBackendDown, markBackendUp } from "@/lib/backend-health";
import { getDeviceId } from "@/lib/engagement-api";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");

async function post(path: string, body: Record<string, unknown>, timeoutMs = 6_000) {
  if (isBackendKnownDown()) {
    throw new Error("Server is waking up. Please try again in a moment.");
  }
  if (!(await backendReachable(2_500))) {
    throw new Error("Server is waking up. Please try again in a moment.");
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_URL}${path}`, {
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
    if (err instanceof Error) {
      const msg = err.message.toLowerCase();
      if (err.name === "AbortError" || msg.includes("timed out") || msg.includes("aborted")) {
        markBackendDown();
        throw new Error("Server is waking up. Please try again in a moment.");
      }
      if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("load failed")) {
        markBackendDown();
        throw new Error("Can't connect to the server right now. Please try again in a moment.");
      }
    }
    throw err;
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
