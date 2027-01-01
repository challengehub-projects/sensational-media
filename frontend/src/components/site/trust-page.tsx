import Link from "next/link";
import type { ReactNode } from "react";

const OTHER_LINKS = [
  { href: "/about", label: "About", note: "Who we are" },
  { href: "/contact", label: "Contact", note: "Reach the team" },
  { href: "/privacy-policy", label: "Privacy Policy", note: "How data is handled" },
  { href: "/disclaimer", label: "Disclaimer", note: "Important notice" },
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
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition hover:border-[#C99700]/40 hover:text-[#A11A22]"
      >
        <span aria-hidden="true">&larr;</span> Back to home
      </Link>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div>
          <header className="relative overflow-hidden rounded-3xl border border-[#C99700]/25 bg-[#0B0B0B] p-6 text-white shadow-[0_18px_50px_rgba(0,0,0,0.16)] sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#E11D2A]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-[#C99700]/20 blur-3xl" />
            <p className="relative text-[11px] font-bold uppercase tracking-[0.24em] text-[#F3D58A] sm:text-xs">
              {eyebrow}
            </p>
            <h1 className="relative mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="relative mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">{lead}</p>
            {lastUpdated ? (
              <p className="relative mt-5 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300">
                Last updated: {lastUpdated}
              </p>
            ) : null}
          </header>

          <article className="mt-6 rounded-3xl border border-black/10 bg-white p-5 shadow-sm sm:p-8 lg:p-10">
            <div className="space-y-8 text-[15px] leading-7 text-zinc-700 sm:text-base">{children}</div>
          </article>
        </div>

        <aside className="rounded-3xl border border-black/10 bg-[#FBF7EF] p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8A6508]">On this site</p>
          <nav aria-label="Trust pages" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {OTHER_LINKS.map((link) => {
              const active = link.href === currentPath;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-2xl border px-4 py-3 transition ${
                    active
                      ? "border-[#C99700]/40 bg-white shadow-sm"
                      : "border-black/8 bg-white/70 hover:border-[#C99700]/30 hover:bg-white"
                  }`}
                >
                  <span className={`block text-sm font-semibold ${active ? "text-[#A11A22]" : "text-zinc-900"}`}>
                    {link.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{link.note}</span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-5 rounded-2xl border border-[#C99700]/15 bg-white px-4 py-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">DE SENSATIONAL MEDIA</p>
            <p className="mt-2 text-sm leading-6 text-zinc-700">
              Hot Gist. Fresh As E Drop. For FUTO and beyond.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}

export function TrustSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-black/8 pb-7 last:border-b-0 last:pb-0">
      <h2 className="text-lg font-black tracking-tight text-zinc-950 sm:text-xl">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
