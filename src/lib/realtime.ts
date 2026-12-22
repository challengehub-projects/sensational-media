"use client";

import { useEffect, useRef } from "react";
import { backendReachable, isBackendKnownDown, markBackendDown } from "@/lib/backend-health";

export type RealtimeMessage =
  | { type: "comments"; slug: string; action: "created" | "updated" | "deleted"; id?: string }
  | { type: "post"; slug: string; action: "likes" | "views"; value: number }
  | { type: "content" };

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");
const WS_URL = `${API_URL.replace(/^http/, "ws")}/api/realtime`;

type Handler = (message: RealtimeMessage) => void;

const globalHandlers = new Set<Handler>();
const roomHandlers = new Map<string, Set<Handler>>();
let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
let attempts = 0;

function sendSubscribe(slug: string) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "subscribe", slug }));
  }
}

function connect() {
  if (typeof window === "undefined" || isBackendKnownDown()) return;
  // Do not open a second socket while one is connecting or already open.
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  try {
    socket = new WebSocket(WS_URL);
  } catch {
    scheduleReconnect();
    return;
  }

  let opened = false;
  socket.onopen = () => {
    opened = true;
    attempts = 0;
    for (const slug of roomHandlers.keys()) sendSubscribe(slug);
  };

  socket.onmessage = (event) => {
    let message: RealtimeMessage;
    try {
      message = JSON.parse(String(event.data)) as RealtimeMessage;
    } catch {
      return;
    }
    for (const handler of globalHandlers) handler(message);
    if ("slug" in message) {
      for (const handler of roomHandlers.get(message.slug) ?? []) handler(message);
    }
  };

  socket.onclose = () => {
    socket = null;
    if (!opened) {
      // One failed handshake is usually enough to tell Render is asleep.
      // Mark it down so we stop opening sockets and spamming the console.
      markBackendDown();
    }
    // A failed/normal close always schedules a retry with backoff.
    scheduleReconnect();
  };

  socket.onerror = () => {
    // Do NOT call close() here. While CONNECTING that logs
    // "WebSocket is closed before the connection is established".
    // The browser fires "close" right after this event.
  };
}

function scheduleReconnect() {
  if (typeof window === "undefined" || reconnectTimer) return;
  attempts += 1;
  const delay = Math.min(1000 * 2 ** Math.min(attempts - 1, 4), 15_000);
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    void backendReachable(2_500).then((ok) => {
      if (ok) connect();
      else scheduleReconnect();
    });
  }, delay);
}

/** Subscribe to all realtime events, or only events for one post slug. */
export function onRealtime(handler: Handler, slug?: string): () => void {
  if (slug) {
    if (!roomHandlers.has(slug)) roomHandlers.set(slug, new Set());
    roomHandlers.get(slug)!.add(handler);
    sendSubscribe(slug);
  } else {
    globalHandlers.add(handler);
  }
  // Gate the socket on a quick health check. If the backend is asleep, skip
  // the WebSocket entirely and retry quietly with backoff.
  void backendReachable(2_500).then((ok) => {
    if (ok) connect();
    else scheduleReconnect();
  });

  return () => {
    if (slug) {
      roomHandlers.get(slug)?.delete(handler);
      if (!roomHandlers.get(slug)?.size) roomHandlers.delete(slug);
    } else {
      globalHandlers.delete(handler);
    }
    // Keep the shared socket alive for the page lifetime. Closing here causes
    // the "closed before established" error on route changes / StrictMode.
  };
}

/** React helper: keeps the latest handler without re-opening the socket. */
export function useRealtime(handler: Handler, slug?: string) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  }, [handler]);
  useEffect(() => onRealtime((message) => ref.current(message), slug), [slug]);
}
