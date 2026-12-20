import Link from "next/link";
import { PostCard } from "@/components/site/post-card";
import { getLatestPosts } from "@/lib/blog-data";

export default async function NotFound() {
  const latest = await getLatestPosts(3);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative overflow-hidden rounded-3xl border border-black/10 bg-[#0B0B0B] px-6 py-12 text-white sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#C99700]/30" />
        <div className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rounded-full border border-[#C99700]/20" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-40 w-40 rounded-full bg-[#E11D2A]/10 blur-2xl" />

        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#F3D58A]">404 • Page not found</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">
          This gist don comot.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-300 sm:text-lg">
          The page you’re looking for doesn’t exist, was moved, or the link is broken.
          No wahala — go back home or catch the latest gist everyone is talking about.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#C99700] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#B38600]"
          >
            Go back home
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:border-[#C99700] hover:text-[#F3D58A]"
          >
            Search stories
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#16A34A]" />
            Live stories
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#E11D2A]" />
            Hot gist
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#C99700]" />
            Trending now
          </span>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">While you’re here</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl">Catch the latest gist</h2>
            <p className="mt-2 text-sm text-zinc-600">Fresh stories, real reactions, easy to share.</p>
          </div>
          <Link href="/" className="hidden text-sm font-semibold text-[#B8860B] hover:text-[#8A6508] sm:inline-flex">
            See all stories →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {latest.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>

        <Link href="/" className="mt-6 inline-flex text-sm font-semibold text-[#B8860B] hover:text-[#8A6508] sm:hidden">
          See all stories →
        </Link>
      </section>
    </main>
  );
}
