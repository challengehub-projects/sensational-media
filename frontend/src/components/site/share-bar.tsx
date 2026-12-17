"use client";

import { useEffect, useState } from "react";

export function ShareBar({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState(`/post/${slug}`);

  useEffect(() => {
    setUrl(`${window.location.origin}/post/${slug}`);
  }, [slug]);

  const text = `Check this FUTO gist 🔥 ${title} ${url}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-semibold text-zinc-700">Share:</span>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center rounded-full bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#12813B]"
      >
        WhatsApp
      </a>
      <a
        href={fbHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center rounded-full bg-[#1877F2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1468D1]"
      >
        Facebook
      </a>
      <a
        href={xHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
      >
        X
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
