import { firebaseVapidKey, firebaseWebConfig, isFirebasePushConfigured } from "@/lib/firebase-config";
import { registerPushToken, unregisterPushToken } from "@/lib/push-api";

const TOKEN_KEY = "dsm_fcm_token";

export type PushUiState = "checking" | "unconfigured" | "unsupported" | "denied" | "on" | "idle";

export type ForegroundNotification = {
  title: string;
  body: string;
  url: string;
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeToPushState(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyPushState() {
  for (const listener of listeners) listener();
}

export function canUsePush() {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
}

export function getSavedPushToken() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(TOKEN_KEY) || "";
}

function clearSavedPushToken() {
  if (typeof window !== "undefined") window.localStorage.removeItem(TOKEN_KEY);
}

export function getPushStateSnapshot(): PushUiState {
  if (!isFirebasePushConfigured()) return "unconfigured";
  if (!canUsePush()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "granted" && getSavedPushToken()) return "on";
  return "idle";
}

async function getMessagingInstance() {
  const [{ getApp, getApps, initializeApp }, { getMessaging }] = await Promise.all([
    import("@firebase/app"),
    import("@firebase/messaging"),
  ]);
  const app = getApps().length ? getApp() : initializeApp(firebaseWebConfig);
  return getMessaging(app);
}

export async function subscribeToPush() {
  if (!isFirebasePushConfigured()) {
    throw new Error("Push notifications are not set up yet. Please try again later.");
  }
  if (!canUsePush()) {
    throw new Error("This browser does not support web push notifications.");
  }

  let permission = Notification.permission;
  if (permission === "denied") {
    notifyPushState();
    throw new Error("Notifications are blocked. Allow them in your browser settings, then try again.");
  }
  if (permission === "default") {
    permission = await Notification.requestPermission();
    notifyPushState();
  }
  if (permission !== "granted") {
    throw new Error("Notification permission was not allowed. You can try again anytime.");
  }

  const registration = await navigator.serviceWorker.register("/api/firebase-sw", { scope: "/" });
  await navigator.serviceWorker.ready;

  const [{ getToken }, messaging] = await Promise.all([import("@firebase/messaging"), getMessagingInstance()]);
  const token = await getToken(messaging, {
    vapidKey: firebaseVapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) {
    throw new Error("We couldn't create a notification token. Please try again.");
  }

  await registerPushToken(token);
  window.localStorage.setItem(TOKEN_KEY, token);
  notifyPushState();
  return token;
}

export async function unsubscribeFromPush() {
  const token = getSavedPushToken();
  if (token) {
    try {
      await unregisterPushToken(token);
    } catch {
      // Turn notifications off locally even when the server is unreachable.
    }
  }

  try {
    const messaging = await getMessagingInstance();
    const { deleteToken } = await import("@firebase/messaging");
    await deleteToken(messaging);
  } catch {
    // The local token is removed below regardless.
  }

  clearSavedPushToken();
  notifyPushState();
}

export async function listenForForegroundMessages(
  onMessageReceived: (notification: ForegroundNotification) => void,
) {
  if (!isFirebasePushConfigured() || !canUsePush()) return () => {};

  try {
    const { onMessage } = await import("@firebase/messaging");
    const messaging = await getMessagingInstance();
    return onMessage(messaging, (payload) => {
      const title = payload.notification?.title || "Sensational Media";
      const body = payload.notification?.body || "Fresh gist just dropped. Tap to read.";
      const url = typeof payload.data?.url === "string" ? payload.data.url : "/";

      // Friendly in-app alert while the user is on the site.
      onMessageReceived({ title, body, url });

      // Also show a real browser notification when permission is granted.
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        void navigator.serviceWorker.getRegistration("/").then(async (reg) => {
          await reg?.showNotification(title, {
            body,
            icon: "/logo.jpg",
            badge: "/logo.jpg",
            tag: "sensational-media-post",
            data: { url },
          });
        }).catch(() => {
          // ignore
        });
      }
    });
  } catch {
    return () => {};
  }
}
