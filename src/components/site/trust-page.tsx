import Link from "next/link";
import type { ReactNode } from "react";

const OTHER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/disclaimer", label: "Disclaimer" },
];

type TrustPageProps = {
  eyebrow: string;
  title: string;
  lead: string;
  currentPath: string;
  lastUpdated?: string;
  children: ReactNode;
};

export function TrustPage({ eyebrow, title, lead, currentPath, lastUpdated, children }: TrustPageProps) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-700 transition hover:text-[#E11D2A]"
      >
        <span aria-hidden="true">&larr;</span> Back to home
      </Link>

      <header className="mt-5 rounded-3xl border border-black/10 bg-[#0B0B0B] p-6 text-white sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F3D58A]">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-300">{lead}</p>
        {lastUpdated ? (
          <p className="mt-5 inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-300">
            Last updated: {lastUpdated}
          </p>
        ) : null}
      </header>

      <article className="mt-6 rounded-3xl border border-black/10 bg-white p-6 text-[15px] leading-7 text-zinc-700 shadow-sm sm:p-10 sm:text-base sm:leading-8 [&_a]:font-medium [&_a]:text-[#B8121D] [&_a]:underline [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-black [&_h2]:tracking-tight [&_h2]:text-zinc-950 [&_h2:first-child]:mt-0 sm:[&_h2]:text-2xl [&_li]:leading-7 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
        {children}
      </article>

      <div className="mt-8 flex flex-col gap-5 rounded-3xl border border-black/10 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
          {OTHER_LINKS.map((item) =>
            item.href === currentPath ? (
              <span key={item.href} className="rounded-full bg-zinc-100 px-3 py-1 font-semibold text-zinc-900">
                {item.label}
              </span>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-black/10 px-3 py-1 font-medium text-zinc-700 transition hover:border-[#C99700] hover:text-[#A86F00]"
              >
                {item.label}
              </Link>
            ),
          )}
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full bg-[#C99700] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B38600]"
        >
          &larr; Back to home
        </Link>
      </div>
    </main>
  );
}
