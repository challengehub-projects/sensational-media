import { apiUrl } from "@/lib/api-url";

export const PUSH_SW_URL = "/push-sw.js";
export const PUSH_SW_SCOPE = "/";

export const PROMPT_DELAY_MS = 18_000; // 18 seconds (within the 15-20s window)
export const ARTICLE_SCROLL_THRESHOLD = 0.4; // 40% of article
export const SNOOZE_DAYS = 7;
export const MAX_DISMISSALS = 3;
export const DENIED_SUPPRESS_DAYS = 30;

export const PUSH_SUBSCRIBED_EVENT = "dsm:push-subscribed";
export const PUSH_UNSUBSCRIBED_EVENT = "dsm:push-unsubscribed";

const PROMPT_KEY = "dsm_push_prompt_v1";
const ENDPOINT_KEY = "dsm_webpush_endpoint";

export type PromptStorage = {
  snoozedUntil: number;
  dismissals: number;
  deniedUntil: number;
};

const EMPTY_PROMPT: PromptStorage = { snoozedUntil: 0, dismissals: 0, deniedUntil: 0 };

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    typeof Notification !== "undefined"
  );
}

export function isIosDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function isStandaloneApp(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function readPromptStorage(): PromptStorage {
  if (typeof window === "undefined") return { ...EMPTY_PROMPT };
  try {
    const raw = window.localStorage.getItem(PROMPT_KEY);
    if (!raw) return { ...EMPTY_PROMPT };
    const parsed = JSON.parse(raw) as Partial<PromptStorage>;
    return {
      snoozedUntil: Number(parsed.snoozedUntil) || 0,
      dismissals: Math.max(0, Number(parsed.dismissals) || 0),
      deniedUntil: Number(parsed.deniedUntil) || 0,
    };
  } catch {
    return { ...EMPTY_PROMPT };
  }
}

function writePromptStorage(next: PromptStorage) {
  try {
    window.localStorage.setItem(PROMPT_KEY, JSON.stringify(next));
  } catch {
    // Private browsing / storage disabled: in-memory state still hides for this session.
  }
}

/** "Later": hides for 7 days, at most 3 dismissals total (after 3rd dismissal never auto-shows again). */
export function recordLaterDismissal() {
  const cur = readPromptStorage();
  const dismissals = Math.min(cur.dismissals + 1, MAX_DISMISSALS);
  writePromptStorage({
    ...cur,
    dismissals,
    snoozedUntil: Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000,
  });
}

/** Browser denied permission: suppress prompt for 30 days. */
export function recordDeniedPermission() {
  writePromptStorage({
    ...readPromptStorage(),
    deniedUntil: Date.now() + DENIED_SUPPRESS_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function storageAllowsPrompt(): boolean {
  const s = readPromptStorage();
  const now = Date.now();
  if (s.dismissals >= MAX_DISMISSALS) return false;
  if (s.snoozedUntil > now) return false;
  if (s.deniedUntil > now) return false;
  return true;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

function bufferToBase64Url(buffer: ArrayBuffer | null | undefined): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return window.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function timeoutSignal(ms: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cancel: () => window.clearTimeout(id) };
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    error?: { message?: string };
  };
  if (!res.ok || json.ok === false) {
    throw new Error(json.error?.message || "The server could not save your subscription right now. Please try again.");
  }
  return json.data as T;
}

export async function getVapidPublicKey(): Promise<string> {
  const fromEnv = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
  if (fromEnv) return fromEnv;

  const { signal, cancel } = timeoutSignal(20_000);
  try {
    const res = await fetch(`${apiUrl()}/api/notifications/push/config`, {
      signal,
      cache: "no-store",
    });
    const data = await parseApiResponse<{ enabled: boolean; publicKey: string | null }>(res);
    if (!data?.enabled || !data.publicKey) {
      throw new Error("Notifications are still being set up. Please try again shortly.");
    }
    return data.publicKey;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Notifications are taking too long to respond. Please try again in a moment.");
    }
    throw err;
  } finally {
    cancel();
  }
}

export async function syncSubscriptionToServer(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!p256dh || !auth) {
    throw new Error("Your browser returned an incomplete push subscription.");
  }

  const { signal, cancel } = timeoutSignal(30_000);
  try {
    const res = await fetch(`${apiUrl()}/api/notifications/push/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: sub.endpoint,
        keys: { p256dh, auth },
        userAgent: navigator.userAgent.slice(0, 500),
      }),
      signal,
      cache: "no-store",
    });
    await parseApiResponse<{ id: string }>(res);
    try {
      window.localStorage.setItem(ENDPOINT_KEY, sub.endpoint);
    } catch {
      // ignore storage failure
    }
  } finally {
    cancel();
  }
}

/** Gets existing subscription without registering a new service worker. */
export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE);
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

/** True if browser has an active subscription AND permission is still granted. */
export async function isSubscribedNow(): Promise<boolean> {
  if (!isPushSupported()) return false;
  if (Notification.permission !== "granted") return false;
  const sub = await getCurrentSubscription();
  return Boolean(sub);
}

/**
 * Quiet background repair: if browser already has a push subscription but our DB
 * missed it (e.g. backend was cold when subscribing), re-sync it silently.
 */
export async function ensureServerSynced(): Promise<boolean> {
  try {
    if (!(await isSubscribedNow())) return false;
    const sub = await getCurrentSubscription();
    if (!sub) return false;
    try {
      const saved = window.localStorage.getItem(ENDPOINT_KEY);
      if (saved === sub.endpoint) return true;
    } catch {
      // ignore
    }
    await syncSubscriptionToServer(sub);
    return true;
  } catch {
    return false;
  }
}

export async function subscribeToWebPush(): Promise<PushSubscription> {
  if (!isPushSupported()) {
    throw new Error("This browser doesn't support push notifications yet.");
  }

  // Request permission inside the user click gesture (required by Safari & Chrome).
  let permission = Notification.permission;
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch {
      throw new Error("Could not request notification permission. Try your browser site settings.");
    }
  }

  if (permission === "denied") {
    recordDeniedPermission();
    window.dispatchEvent(new Event(PUSH_UNSUBSCRIBED_EVENT));
    throw new Error("Notifications are blocked in your browser settings.");
  }
  if (permission !== "granted") {
    throw new Error("Permission not granted. You can turn on alerts whenever you're ready.");
  }

  const vapidKey = await getVapidPublicKey();
  const appServerKey = urlBase64ToUint8Array(vapidKey);

  let registration = await navigator.serviceWorker.register(PUSH_SW_URL, {
    scope: PUSH_SW_SCOPE,
    updateViaCache: "none",
  });
  if (!registration.active) {
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error("Notification service timed out. Please try again.")), 25_000),
      ),
    ]);
    registration = await navigator.serviceWorker.getRegistration(PUSH_SW_SCOPE) ?? registration;
  }

  let sub = await registration.pushManager.getSubscription();
  // Resubscribe cleanly if the VAPID key changed since last subscription.
  if (sub) {
    const existingKey = bufferToBase64Url(sub.options?.applicationServerKey);
    if (existingKey && existingKey !== vapidKey) {
      await sub.unsubscribe().catch(() => {});
      sub = null;
    }
  }

  if (!sub) {
    sub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey,
    });
  }

  await syncSubscriptionToServer(sub);
  window.dispatchEvent(new Event(PUSH_SUBSCRIBED_EVENT));
  return sub;
}

export async function unsubscribeFromWebPush(): Promise<void> {
  const sub = await getCurrentSubscription();
  let endpoint: string | null = sub?.endpoint ?? null;
  if (!endpoint) {
    try {
      endpoint = window.localStorage.getItem(ENDPOINT_KEY);
    } catch {
      endpoint = null;
    }
  }

  if (endpoint) {
    const { signal, cancel } = timeoutSignal(12_000);
    try {
      await fetch(`${apiUrl()}/api/notifications/push/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
        signal,
        cache: "no-store",
      }).catch(() => {});
    } finally {
      cancel();
    }
  }

  if (sub) await sub.unsubscribe().catch(() => {});
  try {
    window.localStorage.removeItem(ENDPOINT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(PUSH_UNSUBSCRIBED_EVENT));
}
