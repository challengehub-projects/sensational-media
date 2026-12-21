import { NextResponse } from "next/server";
import { firebaseWebConfig } from "@/lib/firebase-config";

const config = JSON.stringify(firebaseWebConfig);

const script = `
/* eslint-disable no-undef */
const FIREBASE_CONFIG = ${config};
const HAS_CONFIG = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.messagingSenderId &&
    FIREBASE_CONFIG.appId
);

if (HAS_CONFIG) {
  importScripts("https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js");

  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  const messaging = firebase.messaging();

  messaging.setBackgroundMessageHandler(function (payload) {
    const notification = payload.notification || {};
    const data = payload.data || {};
    const title = notification.title || data.title || "Sensational Media";
    const body = notification.body || data.body || "Fresh gist just dropped.";
    const rawUrl = data.url || data.postUrl || "/";
    let target = rawUrl;
    try {
      target = new URL(rawUrl, self.location.origin).href;
    } catch (error) {
      target = self.location.origin + "/";
    }

    return self.registration.showNotification(title, {
      body: body,
      icon: "/logo.jpg",
      badge: "/logo.jpg",
      tag: "sensational-media",
      data: { url: target },
    });
  });
}

self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  const data = event.notification.data || {};
  const rawUrl = data.url || "/";
  let target = rawUrl;
  try {
    target = new URL(rawUrl, self.location.origin).href;
  } catch (error) {
    target = self.location.origin + "/";
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (let i = 0; i < list.length; i += 1) {
        const client = list[i];
        if (client.url === target && "focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return null;
    }),
  );
});
`.trim();

export function GET() {
  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/",
      "Cache-Control": "no-cache, no-store, max-age=0",
    },
  });
}
