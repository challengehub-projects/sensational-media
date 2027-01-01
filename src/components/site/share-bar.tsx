"use client";

import { useState } from "react";
import { postUrl, shareLinks } from "@/lib/share-links";

function IconWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.38 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8c-1.86 0-3.68-.5-5.27-1.45l-.38-.22-3.65.95.98-3.56-.25-.37A9.77 9.77 0 0 1 2.22 12c0-5.4 4.4-9.8 9.81-9.8 2.62 0 5.08 1.02 6.93 2.88a9.74 9.74 0 0 1 2.87 6.93c0 5.4-4.4 9.8-9.81 9.8Zm5.38-7.34c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.94 1.16-.17.2-.34.22-.64.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.91-2.2-.24-.57-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

function IconFacebook() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.41 18.63.04 11.97.04 5.31.04-.06 5.41-.06 12.07c0 6 4.4 10.97 10.14 11.86v-8.39H7.03v-3.47h3.05V9.41c0-3.02 1.8-4.69 4.55-4.69 1.32 0 2.7.24 2.7.24v2.97h-1.52c-1.5 0-1.97.93-1.97 1.89v2.25h3.35l-.54 3.47h-2.81v8.39C19.6 23.04 24 18.07 24 12.07Z" />
    </svg>
  );
}

function IconX() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
      <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.23l-4.88-6.38L6.48 22H3.38l7.25-8.29L1.8 2h6.39l4.41 5.83L18.9 2Zm-1.17 18h1.72L7.36 3.89H5.51L17.73 20Z" />
    </svg>
  );
}

function IconTelegram() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M21.94 3.4a1.2 1.2 0 0 0-1.27-.18L2.64 10.43c-.86.35-.82 1.61.06 1.9l4.62 1.52 1.79 5.42c.24.72 1.16.91 1.68.34l2.48-2.7 4.55 3.35c.68.5 1.64.15 1.8-.66l2.64-13.27a1.2 1.2 0 0 0-.32-1.03ZM9.4 14.2l9.16-6.15-7.5 7.12-.3 3.18-1.36-4.15Z" />
    </svg>
  );
}

function IconLink({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" strokeLinecap="round" />
    </svg>
  );
}

export function ShareBar({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = postUrl(slug);
  const links = shareLinks(title, url);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(links.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const base =
    "inline-flex h-10 w-10 items-center justify-center rounded-full text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-semibold text-zinc-700">Share this gist:</span>
      <a
        href={links.whatsapp}
        target="_blank"
        rel="noreferrer"
        title="Share on WhatsApp"
        aria-label="Share on WhatsApp"
        className={`${base} bg-[#16A34A] ring-[#16A34A] hover:bg-[#12813B]`}
      >
        <IconWhatsApp />
      </a>
      <a
        href={links.facebook}
        target="_blank"
        rel="noreferrer"
        title="Share on Facebook"
        aria-label="Share on Facebook"
        className={`${base} bg-[#1877F2] ring-[#1877F2] hover:bg-[#1468D1]`}
      >
        <IconFacebook />
      </a>
      <a
        href={links.x}
        target="_blank"
        rel="noreferrer"
        title="Share on X"
        aria-label="Share on X"
        className={`${base} bg-[#0B0B0B] ring-[#0B0B0B] hover:bg-zinc-700`}
      >
        <IconX />
      </a>
      <a
        href={links.telegram}
        target="_blank"
        rel="noreferrer"
        title="Share on Telegram"
        aria-label="Share on Telegram"
        className={`${base} bg-[#229ED9] ring-[#229ED9] hover:bg-[#1A86BA]`}
      >
        <IconTelegram />
      </a>
      <button
        type="button"
        onClick={copyLink}
        title={copied ? "Copied!" : "Copy link"}
        aria-label={copied ? "Link copied" : "Copy link"}
        className={`${base} border border-black/10 bg-white text-zinc-800 ring-zinc-400 hover:bg-zinc-50 ${copied ? "!bg-[#C99700] !text-white" : ""}`}
      >
        <IconLink copied={copied} />
      </button>
    </div>
  );
}
