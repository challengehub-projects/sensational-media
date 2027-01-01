import Link from "next/link";
import { siteLinks } from "@/lib/site-links";

const socials = [
  {
    name: "WhatsApp channel",
    href: siteLinks.socials.whatsapp.href,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.38 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8c-1.86 0-3.68-.5-5.27-1.45l-.38-.22-3.65.95.98-3.56-.25-.37A9.77 9.77 0 0 1 2.22 12c0-5.4 4.4-9.8 9.81-9.8 2.62 0 5.08 1.02 6.93 2.88a9.74 9.74 0 0 1 2.87 6.93c0 5.4-4.4 9.8-9.81 9.8Zm5.38-7.34c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.94 1.16-.17.2-.34.22-.64.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.34.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.91-2.2-.24-.57-.48-.5-.66-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
      </svg>
    ),
  },
  {
    name: "Facebook group",
    href: siteLinks.socials.facebook.href,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M24 12.07C24 5.41 18.63.04 11.97.04 5.31.04-.06 5.41-.06 12.07c0 6 4.4 10.97 10.14 11.86v-8.39H7.03v-3.47h3.05V9.41c0-3.02 1.8-4.69 4.55-4.69 1.32 0 2.7.24 2.7.24v2.97h-1.52c-1.5 0-1.97.93-1.97 1.89v2.25h3.35l-.54 3.47h-2.81v8.39C19.6 23.04 24 18.07 24 12.07Z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: siteLinks.socials.instagram.href,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5Zm4.25 4a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5Zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Zm5.2-2.2a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" />
      </svg>
    ),
  },
  {
    name: "X",
    href: siteLinks.socials.x.href,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    href: siteLinks.socials.tiktok.href,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    ),
  },
];

export function Footer() {
  return (
    <footer className="border-t border-black/10 bg-[#0B0B0B] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="leading-none">
            <span className="block text-[0.65rem] font-bold uppercase tracking-[0.24em] text-zinc-400">DE</span>
            <span className="block text-2xl font-black tracking-tight text-[#C99700]">SENSATIONAL</span>
            <span className="-mt-0.5 block text-2xl font-black tracking-tight text-white">MEDIA</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-300">
            Fresh gist, real stories, no dull moment. Entertainment, news, sports, and the stories everyone is talking about.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
                title={s.name}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-zinc-200 hover:border-[#C99700] hover:text-[#C99700]"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-zinc-200">
            <li><Link className="hover:text-[#C99700]" href="/">Home</Link></li>
            <li><Link className="hover:text-[#C99700]" href="/category/entertainment">Entertainment</Link></li>
            <li><Link className="hover:text-[#C99700]" href="/category/news">News</Link></li>
            <li><Link className="hover:text-[#C99700]" href="/category/sports">Sports</Link></li>
            <li><Link className="hover:text-[#C99700]" href="/search">Search</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Join the community</h3>
          <p className="mt-4 text-sm leading-6 text-zinc-300">
            Follow our channels for breaking updates and thoughtful reporting from across the campus and beyond.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={siteLinks.groups.whatsapp.href} target="_blank" rel="noreferrer" className="inline-flex rounded-full bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12813B]">WhatsApp Channel</a>
            <a href={siteLinks.groups.facebook.href} target="_blank" rel="noreferrer" className="inline-flex rounded-full bg-[#1877F2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1468D1]">Facebook Group</a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-6 text-center">
        <nav aria-label="Trust and legal pages" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm font-medium text-zinc-200">
          <Link href="/about" className="hover:text-[#C99700]">About</Link>
          <span aria-hidden="true" className="text-zinc-600">|</span>
          <Link href="/contact" className="hover:text-[#C99700]">Contact</Link>
          <span aria-hidden="true" className="text-zinc-600">|</span>
          <Link href="/privacy-policy" className="hover:text-[#C99700]">Privacy Policy</Link>
          <span aria-hidden="true" className="text-zinc-600">|</span>
          <Link href="/disclaimer" className="hover:text-[#C99700]">Disclaimer</Link>
        </nav>
        <p className="mt-3 text-xs text-zinc-400">
          © {new Date().getFullYear()} DE SENSATIONAL MEDIA. All rights reserved. Built by DE SENSATIONAL MEDIA Tech Team.
        </p>
        <p className="mt-1 text-[10px] tracking-wide text-zinc-600">
          Platform developer: Great Ajoku ·{" "}
          <a href="tel:+2347078910740" className="hover:text-[#C99700]">
            0707 891 0740
          </a>
        </p>
      </div>
    </footer>
  );
}
