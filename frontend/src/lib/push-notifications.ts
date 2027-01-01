// Native Web Push (VAPID) helpers. Kept as a small compatibility surface so nothing
// in the app subscribes via Firebase anymore — native browser push handles delivery
// through the OS notification tray (including when the tab is closed).
import {
  isPushSupported,
  isSubscribedNow,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  PUSH_SUBSCRIBED_EVENT,
  PUSH_UNSUBSCRIBED_EVENT,
} from "@/lib/web-push";

export {
  isPushSupported,
  isSubscribedNow,
  subscribeToWebPush,
  unsubscribeFromWebPush,
};

export async function subscribeToPush() {
  return subscribeToWebPush();
}

export async function unsubscribeFromPush() {
  return unsubscribeFromWebPush();
}

export function onPushSubscriptionChange(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PUSH_SUBSCRIBED_EVENT, listener);
  window.addEventListener(PUSH_UNSUBSCRIBED_EVENT, listener);
  return () => {
    window.removeEventListener(PUSH_SUBSCRIBED_EVENT, listener);
    window.removeEventListener(PUSH_UNSUBSCRIBED_EVENT, listener);
  };
}
