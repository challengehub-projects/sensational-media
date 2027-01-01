import webpush from "web-push";
import { envUnsafe } from "../config/env.js";

export type VapidConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

export function getVapidConfig(): VapidConfig | null {
  const e = envUnsafe();
  const publicKey = (e.VAPID_PUBLIC_KEY || "").trim();
  const privateKey = (e.VAPID_PRIVATE_KEY || "").trim();
  let subject = (e.VAPID_SUBJECT || "").trim();
  if (!subject || (!subject.startsWith("mailto:") && !subject.startsWith("https://"))) {
    subject = "mailto:admin@sensationalmedia.ng";
  }
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

let _verifiedKeys: string | null = null;
let _verifiedOk = false;

/** Checks that VAPID keys are present and valid (does not send anything). */
export function isWebPushConfigured(): boolean {
  const cfg = getVapidConfig();
  if (!cfg) return false;
  const fingerprint = `${cfg.subject}|${cfg.publicKey}|${cfg.privateKey}`;
  if (_verifiedKeys === fingerprint) return _verifiedOk;
  try {
    webpush.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
    _verifiedOk = true;
  } catch {
    _verifiedOk = false;
  }
  _verifiedKeys = fingerprint;
  return _verifiedOk;
}

export function getVapidPublicKey(): string | null {
  return isWebPushConfigured() ? getVapidConfig()!.publicKey : null;
}

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  icon?: string;
  badge?: string;
  image?: string | null;
  tag?: string;
};

export async function sendWebPushToEndpoint(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: PushPayload,
) {
  const cfg = getVapidConfig();
  if (!cfg || !isWebPushConfigured()) {
    throw new Error("VAPID keys are not configured on the server");
  }

  await webpush.sendNotification(
    {
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth },
    },
    JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || "/logo.png",
      badge: payload.badge || "/logo.png",
      url: payload.url,
      ...(payload.image ? { image: payload.image } : {}),
      ...(payload.tag ? { tag: payload.tag } : {}),
      data: { url: payload.url, ...(payload.tag ? { tag: payload.tag } : {}) },
    }),
    {
      vapidDetails: cfg,
      TTL: 60 * 60 * 24, // keep for 24h on push service for offline phones
      urgency: "high",
      timeout: 10_000,
      contentEncoding: "aes128gcm",
    },
  );
}
