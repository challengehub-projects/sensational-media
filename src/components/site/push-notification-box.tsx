"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PUSH_SUBSCRIBED_EVENT,
  PUSH_UNSUBSCRIBED_EVENT,
  isIosDevice,
  isPushSupported,
  isStandaloneApp,
  isSubscribedNow,
  recordDeniedPermission,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from "@/lib/web-push";

type CardStatus = "checking" | "unsupported" | "denied" | "on" | "idle";

function IconBell({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 21h4" strokeLinecap="round" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="m5 12 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PushNotificationBox() {
  const [status, setStatus] = useState<CardStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const iosNeedsInstall = isIosDevice() && !isStandaloneApp();

  const refresh = useCallback(async () => {
    try {
      if (!isPushSupported()) {
        setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        recordDeniedPermission();
        setStatus("denied");
        return;
      }
      setStatus((await isSubscribedNow()) ? "on" : "idle");
    } catch {
      setStatus("idle");
    }
  }, []);

  useEffect(() => {
    const onChange = () => void refresh();
    queueMicrotask(() => void refresh());
    window.addEventListener(PUSH_SUBSCRIBED_EVENT, onChange);
    window.addEventListener(PUSH_UNSUBSCRIBED_EVENT, onChange);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      window.removeEventListener(PUSH_SUBSCRIBED_EVENT, onChange);
      window.removeEventListener(PUSH_UNSUBSCRIBED_EVENT, onChange);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, [refresh]);

  async function enable() {
    if (!isPushSupported()) {
      setMessage(
        iosNeedsInstall
          ? "On iPhone or iPad: tap Share in Safari, choose “Add to Home Screen”, then open the new icon to turn on alerts."
          : "This browser doesn't support push notifications yet.",
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await subscribeToWebPush();
      setMessage("You're all set. Fresh gist will land right on this device.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not turn on notifications. Please try again.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage("");
    try {
      await unsubscribeFromWebPush();
      setMessage("Notifications are off on this device.");
    } catch {
      setMessage("Notifications are off on this device.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  const isOn = status === "on";
  const disabled = busy || status === "checking" || (status === "unsupported" && !iosNeedsInstall) || status === "denied";

  const helperText =
    status === "on"
      ? "You're set. When a fresh story drops, you'll get a tap-to-read alert. You can turn it off here anytime."
      : status === "denied"
        ? "Open this site's settings in your browser, allow notifications, then reload."
        : status === "unsupported"
          ? iosNeedsInstall
            ? "On iPhone or iPad: tap Share in Safari, choose “Add to Home Screen”, then open the new icon to turn on alerts."
            : "This browser doesn't support push notifications. The WhatsApp channel still has every update."
          : "Tap the button and your browser will ask to allow notifications. No email or signup needed.";

  return (
    <section className="rounded-2xl border border-[#E11D2A]/15 bg-[#FFF8F8] p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Instant gist alerts</p>
      <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Get stories the moment they drop</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        No email needed. Allow browser notifications and we&apos;ll send fresh stories straight to this device.
      </p>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => void enable()}
          disabled={disabled}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#E11D2A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#C51622] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isOn ? <IconCheck /> : <IconBell />}
          {busy
            ? "Please wait…"
            : status === "checking"
              ? "Checking…"
              : status === "unsupported"
                ? iosNeedsInstall
                  ? "Add to Home Screen first"
                  : "Not supported here"
                : status === "denied"
                  ? "Blocked in browser"
                  : isOn
                    ? "Notifications are on"
                    : "Turn on notifications"}
        </button>

        {isOn && (
          <button
            type="button"
            onClick={() => void disable()}
            disabled={busy}
            className="min-h-[48px] rounded-full border border-black/10 bg-white px-5 py-3 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            Turn off
          </button>
        )}
      </div>

      <p className="mt-3 text-xs leading-5 text-zinc-500">{helperText}</p>

      {message && (
        <p aria-live="polite" className="mt-3 text-sm font-medium leading-6 text-[#C51622]">
          {message}
        </p>
      )}
    </section>
  );
}
