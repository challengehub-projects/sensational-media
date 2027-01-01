"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { siteLinks } from "@/lib/site-links";
import { HighlightText } from "@/components/site/highlight-text";
import type { Category } from "@/lib/types";
import { categoryLabel } from "@/lib/utils";

type Suggestion = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  category: Category;
  readTimeMin: number;
};

const DEFAULT_NAV: [Category, string][] = [
  ["entertainment", "Entertainment"],
  ["news", "News"],
  ["sports", "Sports"],
  ["academics", "Academics"],
  ["finance", "Finance"],
];

const TRUST_NAV = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/disclaimer", label: "Disclaimer" },
];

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

const suggestCache = new Map<string, Suggestion[]>();

export function Header() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [navItems, setNavItems] = useState<[Category, string][]>(DEFAULT_NAV);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const mobileBoxRef = useRef<HTMLDivElement | null>(null);

  const trimmed = q.trim();

  function goSearch(value: string) {
    const next = value.trim();
    if (!next) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(next)}`);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    goSearch(q);
  }

  useEffect(() => {
    function onDocDown(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/categories", { cache: "force-cache" });
        if (!res.ok) return;
        const json = (await res.json()) as { items?: Array<{ slug: string; label: string }> };
        const items = Array.isArray(json.items) ? json.items : [];
        if (!alive || !items.length) return;
        setNavItems(items.map((c) => [c.slug as Category, c.label || c.slug]));
      } catch {
        // keep defaults
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const query = trimmed.toLowerCase();
    if (query.length < 2) {
      queueMicrotask(() => {
        setSuggestions([]);
        setLoading(false);
        setActiveIndex(-1);
      });
      return;
    }

    // Instant client cache: avoids refetching for the same typed query.
    const cached = suggestCache.get(query);
    if (cached) {
      queueMicrotask(() => {
        setSuggestions(cached);
        setLoading(false);
        setOpen(true);
      });
      return;
    }

    const controller = new AbortController();
    const handle = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          // Browser may reuse this response; server also sets cache headers.
          cache: "force-cache",
        });
        if (!res.ok) throw new Error("search failed");
        const json = (await res.json()) as { items?: Suggestion[] };
        const items = Array.isArray(json.items) ? json.items : [];
        suggestCache.set(query, items);
        // keep cache bounded
        if (suggestCache.size > 40) {
          const first = suggestCache.keys().next().value;
          if (first) suggestCache.delete(first);
        }
        setSuggestions(items);
        setOpen(true);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setLoading(false);
      }
    }, 250); // debounce: waits for typing pause, saves server requests

    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [trimmed]);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || (!suggestions.length && !loading)) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      const s = suggestions[activeIndex];
      setQ(s.title);
      setOpen(false);
      router.push(`/post/${s.slug}`);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="DE SENSATIONAL MEDIA home">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-[#C99700]/35 bg-[#0B0B0B] shadow-sm sm:h-11 sm:w-11">
              <Image src="/logo.jpg" alt="DE SENSATIONAL MEDIA logo" fill sizes="44px" className="object-contain p-1" priority />
            </div>
            <div className="leading-none">
              <span className="block text-[0.62rem] font-extrabold tracking-[0.28em] text-[#B07A00] sm:text-[0.72rem]">DE</span>
              <span className="block text-[1.05rem] font-black tracking-tight text-[#C99700] sm:text-[1.45rem]">
                SENSATIONAL
              </span>
              <span className="-mt-0.5 block text-[1.05rem] font-black tracking-tight text-[#0B0B0B] sm:text-[1.45rem]">
                MEDIA
              </span>
            </div>
          </div>
        </Link>

        <div ref={boxRef} className="relative ml-auto hidden w-full max-w-xs md:block lg:max-w-sm">
          <form onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="site-search">Search gist</label>
            <div className="flex items-center rounded-full border border-black/10 bg-zinc-50 px-3 focus-within:border-[#C99700] focus-within:bg-white">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="site-search"
                value={q}
                onChange={(e) => { setQ(e.target.value); setOpen(true); }}
                onFocus={() => { if (trimmed.length >= 2) setOpen(true); }}
                onKeyDown={onKeyDown}
                placeholder="Search gist..."
                autoComplete="off"
                className="w-full bg-transparent px-2 py-2 text-sm outline-none placeholder:text-zinc-400"
              />
              {loading ? <span className="ml-1 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-300 border-t-[#C99700]" aria-label="Loading" /> : null}
            </div>
          </form>

          {open && trimmed.length >= 2 ? (
            <div className="absolute right-0 top-full z-50 mt-2 w-[min(28rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-black/5 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                  {loading ? "Finding related gist..." : suggestions.length ? "Related gist" : "No close match yet"}
                </p>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => goSearch(q)} className="text-xs font-semibold text-[#C99700] hover:text-[#A86F00]">
                  See all →
                </button>
              </div>
              {suggestions.length ? (
                <ul className="max-h-[24rem] overflow-y-auto py-1">
                  {suggestions.map((s, idx) => (
                    <li key={s.id}>
                      <Link
                        href={`/post/${s.slug}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex items-start gap-3 px-3 py-2.5 transition ${idx === activeIndex ? "bg-[#FFF8E7]" : "hover:bg-zinc-50"}`}
                      >
                        <div className="relative mt-0.5 h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                          <Image src={s.coverImage} alt="" fill sizes="56px" className="object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[#E11D2A]">{categoryLabel(s.category)}</p>
                          <p className="line-clamp-1 text-sm font-semibold text-zinc-900">
                            <HighlightText text={s.title} query={trimmed} />
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                            <HighlightText text={s.excerpt} query={trimmed} />
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : !loading ? (
                <div className="px-3 py-4 text-sm text-zinc-600">
                  No matching gist yet. Try another keyword or press Enter to search.
                </div>
              ) : (
                <div className="px-3 py-4 text-sm text-zinc-500">Checking stories…</div>
              )}
            </div>
          ) : null}
        </div>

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
          <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-black/10" />
          {TRUST_NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-[#C99700]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 border-t border-black/5 px-4 py-2 md:hidden">
        <div ref={mobileBoxRef} className="min-w-0 flex-1">
        <form onSubmit={onSubmit} className="min-w-0">
          <label className="sr-only" htmlFor="site-search-mobile">Search gist</label>
          <div className="relative min-w-0 flex-1">
            <input
              id="site-search-mobile"
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              onFocus={() => { if (trimmed.length >= 2) setOpen(true); }}
              onKeyDown={onKeyDown}
              placeholder="Search gist..."
              autoComplete="off"
              className="w-full rounded-full border border-black/10 bg-zinc-50 px-4 py-2 text-sm outline-none focus:border-[#C99700]"
            />
            {open && trimmed.length >= 2 ? (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-black/5 px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                    {loading ? "Finding related gist..." : suggestions.length ? "Related gist" : "No close match yet"}
                  </p>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => goSearch(q)} className="text-xs font-semibold text-[#C99700] hover:text-[#A86F00]">See all</button>
                </div>
                {suggestions.length ? (
                  <ul className="max-h-72 overflow-y-auto py-1">
                    {suggestions.map((s, idx) => (
                      <li key={`m-${s.id}`}>
                        <Link
                          href={`/post/${s.slug}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setOpen(false)}
                          className={`block px-3 py-2.5 ${idx === activeIndex ? "bg-[#FFF8E7]" : "hover:bg-zinc-50"}`}
                        >
                          <p className="line-clamp-1 text-sm font-semibold text-zinc-900"><HighlightText text={s.title} query={trimmed} /></p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500"><HighlightText text={s.excerpt} query={trimmed} /></p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : !loading ? (
                  <div className="px-3 py-3 text-sm text-zinc-600">No matching gist yet.</div>
                ) : (
                  <div className="px-3 py-3 text-sm text-zinc-500">Checking stories…</div>
                )}
              </div>
            ) : null}
          </div>
        </form>
        </div>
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
