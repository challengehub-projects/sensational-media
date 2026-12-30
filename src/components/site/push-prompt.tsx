"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ARTICLE_SCROLL_THRESHOLD,
  PROMPT_DELAY_MS,
  PUSH_SUBSCRIBED_EVENT,
  PUSH_UNSUBSCRIBED_EVENT,
  ensureServerSynced,
  isPushSupported,
  isSubscribedNow,
  recordDeniedPermission,
  recordLaterDismissal,
  storageAllowsPrompt,
  subscribeToWebPush,
} from "@/lib/web-push";

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path
        d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 21h4" strokeLinecap="round" />
    </svg>
  );
}

export function PushPrompt() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const closedThisSession = useRef(false);
  const revealing = useRef(false);
  const cleanupTriggers = useRef<() => void>(() => {});

  const stopTriggers = useCallback(() => {
    cleanupTriggers.current();
    cleanupTriggers.current = () => {};
  }, []);

  useEffect(() => {
    const onSubscribed = () => {
      closedThisSession.current = true;
      stopTriggers();
      setVisible(false);
    };
    const onUnsubscribed = () => {
      // Never nag immediately after a user turns alerts off.
      closedThisSession.current = true;
      stopTriggers();
      setVisible(false);
    };
    window.addEventListener(PUSH_SUBSCRIBED_EVENT, onSubscribed);
    window.addEventListener(PUSH_UNSUBSCRIBED_EVENT, onUnsubscribed);
    return () => {
      window.removeEventListener(PUSH_SUBSCRIBED_EVENT, onSubscribed);
      window.removeEventListener(PUSH_UNSUBSCRIBED_EVENT, onUnsubscribed);
      stopTriggers();
    };
  }, [stopTriggers]);

  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      stopTriggers();
      setVisible(false);
      return;
    }
    if (!isPushSupported()) return;

    let cancelled = false;

    async function tryReveal() {
      if (cancelled || closedThisSession.current || revealing.current) return;
      revealing.current = true;
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "denied") {
          recordDeniedPermission();
          return;
        }
        if (!storageAllowsPrompt()) return;
        if (await isSubscribedNow()) return;
        if (cancelled || closedThisSession.current) return;
        stopTriggers();
        setVisible(true);
      } catch {
        // Push prompt must never affect reading, ads or SEO.
      } finally {
        revealing.current = false;
      }
    }

    async function setup() {
      try {
        // Already subscribed -> never show prompt again; silently repair server sync if needed.
        if (await isSubscribedNow()) {
          void ensureServerSynced();
          return;
        }
        void ensureServerSynced();

        if (typeof Notification !== "undefined" && Notification.permission === "denied") {
          recordDeniedPermission();
          return;
        }
        if (!storageAllowsPrompt()) return;
        if (cancelled) return;

        const timerId = window.setTimeout(() => {
          void tryReveal();
        }, PROMPT_DELAY_MS);

        let onScroll: (() => void) | null = null;
        const isArticle = pathname.startsWith("/post/");
        if (isArticle) {
          let ticking = false;
          onScroll = () => {
            if (ticking || cancelled || closedThisSession.current) return;
            ticking = true;
            window.requestAnimationFrame(() => {
              ticking = false;
              try {
                const article = (document.querySelector("main article") ||
                  document.querySelector("article")) as HTMLElement | null;
                let progress = 0;
                if (article) {
                  const rect = article.getBoundingClientRect();
                  const height = Math.max(article.offsetHeight, 1);
                  const scrollable = Math.max(height - window.innerHeight * 0.5, 1);
                  progress = Math.max(0, -rect.top) / scrollable;
                } else {
                  const docHeight = Math.max(
                    document.documentElement.scrollHeight - window.innerHeight,
                    1,
                  );
                  progress = window.scrollY / docHeight;
                }
                if (progress >= ARTICLE_SCROLL_THRESHOLD) {
                  void tryReveal();
                }
              } catch {
                // ignore scroll measurement errors
              }
            });
          };
          window.addEventListener("scroll", onScroll, { passive: true });
        }

        cleanupTriggers.current = () => {
          window.clearTimeout(timerId);
          if (onScroll) window.removeEventListener("scroll", onScroll);
        };
      } catch {
        // fail silently
      }
    }

    void setup();
    return () => {
      cancelled = true;
      stopTriggers();
    };
  }, [pathname, stopTriggers]);

  function onLater() {
    closedThisSession.current = true;
    recordLaterDismissal();
    stopTriggers();
    setVisible(false);
  }

  async function onSubscribe() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await subscribeToWebPush();
      closedThisSession.current = true;
      stopTriggers();
      setVisible(false);
    } catch (err) {
      if (typeof Notification !== "undefined" && Notification.permission === "denied") {
        recordDeniedPermission();
        closedThisSession.current = true;
        stopTriggers();
        setVisible(false);
      } else {
        setMessage(
          err instanceof Error
            ? err.message
            : "Could not turn on alerts right now. Please try again in a moment.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  if (!visible) return null;

  return (
    <>
      <style>{`@keyframes dsmPushSheetUp{from{transform:translateY(110%);opacity:.4}to{transform:translateY(0);opacity:1}}.dsm-push-sheet{animation:dsmPushSheetUp .32s cubic-bezier(.2,.8,.2,1) both}`}</style>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-5">
        <section
          role="dialog"
          aria-live="polite"
          aria-label="Subscribe to push notifications"
          className="dsm-push-sheet pointer-events-auto relative mx-auto w-full max-w-xl overflow-hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_18px_50px_rgba(11,11,11,0.2)] sm:p-5"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#C99700]" />
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E11D2A] text-white shadow-sm">
              <BellIcon />
            </span>
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0B0B0B]">
                Breaking news alerts <span className="text-[#C99700]">•</span> Sensational Media
              </p>
              <p className="mt-0.5 text-sm leading-6 text-zinc-800 sm:text-[15px] sm:leading-6">
                Subscribe to Sensational Media notifications for breaking news and latest gist. You can disable
                anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onLater}
              aria-label="Close notification prompt"
              className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            >
              ×
            </button>
          </div>

          {message && (
            <p role="alert" className="mt-2 text-xs font-medium leading-5 text-[#B8121D]">
              {message}
            </p>
          )}

          <div className="mt-4 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onLater}
              disabled={busy}
              className="flex-1 rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 sm:flex-none"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => void onSubscribe()}
              disabled={busy}
              className="flex-1 rounded-full bg-[#E11D2A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B8121D] disabled:opacity-60 sm:flex-none"
            >
              {busy ? "Turning on…" : "Subscribe"}
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
