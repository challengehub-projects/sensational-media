"use client";

import { useEffect, useState } from "react";
import { shareLinks } from "@/lib/share-links";

function IconWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.38 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8c-1.86 0-3.68-.5-5.27-1.45l-.38-.22-3.65.95.98-3.56-.25-.37A9.77 9.77 0 0 1 2.22 12c0-5.4 4.4-9.8 9.81-9.8 2.62 0 5.08 1.02 6.93 2.88a9.74 9.74 0 0 1 2.87 6.93c0 5.4-4.4 9.8-9.81 9.8Zm5.38-7.34c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.94 1.16-.17.2-.34.22-.64.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.91-2.2-.24-.57-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

function IconFacebook() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.41 18.63.04 11.97.04 5.31.04-.06 5.41-.06 12.07c0 6 4.4 10.97 10.14 11.86v-8.39H7.03v-3.47h3.05V9.41c0-3.02 1.8-4.69 4.55-4.69 1.32 0 2.7.24 2.7.24v2.97h-1.52c-1.5 0-1.97.93-1.97 1.89v2.25h3.35l-.54 3.47h-2.81v8.39C19.6 23.04 24 18.07 24 12.07Z" />
    </svg>
  );
}

function IconX() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.23l-4.88-6.38L6.48 22H3.38l7.25-8.29L1.8 2h6.39l4.41 5.83L18.9 2Zm-1.17 18h1.72L7.36 3.89H5.51L17.73 20Z" />
    </svg>
  );
}

function IconTelegram() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
      <path d="M21.94 3.4a1.2 1.2 0 0 0-1.27-.18L2.64 10.43c-.86.35-.82 1.61.06 1.9l4.62 1.52 1.79 5.42c.24.72 1.16.91 1.68.34l2.48-2.7 4.55 3.35c.68.5 1.64.15 1.8-.66l2.64-13.27a1.2 1.2 0 0 0-.32-1.03ZM9.4 14.2l9.16-6.15-7.5 7.12-.3 3.18-1.36-4.15Z" />
    </svg>
  );
}

function IconCopy({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

export function ShareSheet({
  open,
  onClose,
  title,
  url,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);
  const links = shareLinks(title, url);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    if (previousOverflow !== "hidden") document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previousOverflow !== "hidden" && document.body.style.overflow === "hidden") {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [open, onClose]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(links.text);
    } catch {
      const input = document.createElement("textarea");
      input.value = links.text;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand("copy");
      } catch {
        // ignore
      }
      input.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!open) return null;

  const options = [
    { label: "WhatsApp", href: links.whatsapp, icon: <IconWhatsApp />, bg: "bg-[#16A34A] hover:bg-[#12813B]" },
    { label: "Facebook", href: links.facebook, icon: <IconFacebook />, bg: "bg-[#1877F2] hover:bg-[#1468D1]" },
    { label: "X / Twitter", href: links.x, icon: <IconX />, bg: "bg-[#0B0B0B] hover:bg-zinc-700" },
    { label: "Telegram", href: links.telegram, icon: <IconTelegram />, bg: "bg-[#229ED9] hover:bg-[#1A86BA]" },
  ];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share this gist"
    >
      <button
        type="button"
        aria-label="Close share options"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div className="relative w-full max-w-md overflow-hidden rounded-t-[28px] bg-white pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-16px_50px_rgba(0,0,0,0.22)] sm:rounded-[24px] sm:pb-5">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />

        <div className="flex items-center justify-between gap-3 border-b border-black/8 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C99700]">Share this gist</p>
            <h3 className="truncate text-base font-black tracking-tight text-zinc-950">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:rotate-90 hover:bg-zinc-200"
          >
            <IconClose />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 px-5 pt-5 sm:grid-cols-5">
          {options.map((option) => (
            <a
              key={option.label}
              href={option.href}
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
              className="flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99700]"
            >
              <span className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-sm transition ${option.bg}`}>
                {option.icon}
              </span>
              <span className="text-xs font-bold text-zinc-700">{option.label}</span>
            </a>
          ))}

          <button
            type="button"
            onClick={copyLink}
            className={`flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99700] ${copied ? "bg-[#FFF7E0]" : ""}`}
          >
            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-sm transition ${copied ? "bg-[#C99700]" : "border border-black/10 bg-white text-zinc-800"}`}>
              <IconCopy copied={copied} />
            </span>
            <span className={`text-xs font-bold ${copied ? "text-[#8A6508]" : "text-zinc-700"}`}>
              {copied ? "Copied" : "Copy Link"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
