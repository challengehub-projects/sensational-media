"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORY_LABELS } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";
import type { Category } from "@/lib/types";

const navItems = Object.entries(CATEGORY_LABELS) as [Category, string][];

const GROUP_LINKS = [
  {
    name: "WhatsApp",
    href: siteLinks.groups.whatsapp.href,
    label: siteLinks.groups.whatsapp.label,
    className: "bg-[#16A34A] text-white hover:bg-[#12813B] border-[#16A34A]",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.38 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8c-1.86 0-3.68-.5-5.27-1.45l-.38-.22-3.65.95.98-3.56-.25-.37A9.77 9.77 0 0 1 2.22 12c0-5.4 4.4-9.8 9.81-9.8 2.62 0 5.08 1.02 6.93 2.88a9.74 9.74 0 0 1 2.87 6.93c0 5.4-4.4 9.8-9.81 9.8Zm5.38-7.34c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.94 1.16-.17.2-.34.22-.64.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.91-2.2-.24-.57-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: siteLinks.groups.facebook.href,
    label: siteLinks.groups.facebook.label,
    className: "bg-[#1877F2] text-white hover:bg-[#1468D1] border-[#1877F2]",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M24 12.07C24 5.41 18.63.04 11.97.04 5.31.04-.06 5.41-.06 12.07c0 6 4.4 10.97 10.14 11.86v-8.39H7.03v-3.47h3.05V9.41c0-3.02 1.8-4.69 4.55-4.69 1.32 0 2.7.24 2.7.24v2.97h-1.52c-1.5 0-1.97.93-1.97 1.89v2.25h3.35l-.54 3.47h-2.81v8.39C19.6 23.04 24 18.07 24 12.07Z" />
      </svg>
    ),
  },
];

export function Header() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = q.trim();
    if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="DE SENSATIONAL MEDIA home">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-[#C99700]/35 bg-[#0B0B0B] shadow-sm sm:h-11 sm:w-11">
              <Image src="/logo.png" alt="DE SENSATIONAL MEDIA logo" fill sizes="44px" className="object-contain p-1" priority />
            </div>
            <div className="leading-none">
              <span className="block text-[1.05rem] font-black tracking-tight text-[#C99700] sm:text-[1.45rem]">
                SENSATIONAL
              </span>
              <span className="-mt-0.5 block text-[1.05rem] font-black tracking-tight text-[#0B0B0B] sm:text-[1.45rem]">
                MEDIA
              </span>
            </div>
          </div>
        </Link>

        <form onSubmit={onSubmit} className="ml-auto hidden w-full max-w-xs md:block lg:max-w-sm">
          <label className="sr-only" htmlFor="site-search">Search gist</label>
          <div className="flex items-center rounded-full border border-black/10 bg-zinc-50 px-3 focus-within:border-[#C99700] focus-within:bg-white">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="site-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search gist..."
              className="w-full bg-transparent px-2 py-2 text-sm outline-none placeholder:text-zinc-400"
            />
          </div>
        </form>

        <div className="hidden items-center gap-2 sm:flex">
          {GROUP_LINKS.map((s) => (
            <a
              key={s.name}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              aria-label={s.label}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${s.className}`}
            >
              {s.icon}
              <span>{s.name}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="border-t border-black/5">
        <nav className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm sm:px-6" aria-label="Categories">
          <Link href="/" className="shrink-0 rounded-full px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100 hover:text-[#C99700]">
            Home
          </Link>
          {navItems.map(([slug, label]) => (
            <Link
              key={slug}
              href={`/category/${slug}`}
              className="shrink-0 rounded-full px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100 hover:text-[#C99700]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 border-t border-black/5 px-4 py-2 md:hidden">
        <form onSubmit={onSubmit} className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="site-search-mobile">Search gist</label>
          <input
            id="site-search-mobile"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search gist..."
            className="w-full rounded-full border border-black/10 bg-zinc-50 px-4 py-2 text-sm outline-none focus:border-[#C99700]"
          />
        </form>
        {GROUP_LINKS.map((s) => (
          <a
            key={s.name}
            href={s.href}
            target="_blank"
            rel="noreferrer"
            aria-label={s.label}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${s.className}`}
          >
            {s.icon}
          </a>
        ))}
      </div>
    </header>
  );
}
