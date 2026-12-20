import Link from "next/link";
import { PostCard } from "@/components/site/post-card";
import { searchPosts } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { Category } from "@/lib/types";

export const revalidate = 30;

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const results = await searchPosts(q);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Search</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-zinc-950">
          {q ? `Results for “${q}”` : "Search DE SENSATIONAL MEDIA"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          {q
            ? `${results.length} ${results.length === 1 ? "story" : "stories"} found${results.length ? " — best matches shown first." : "."}`
            : "Type a keyword to find gist, entertainment, news, sports, and more."}
        </p>
      </div>

      {q && results.length === 0 ? (
        <div className="mt-10 overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
          <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
            <div className="p-8 sm:p-10">
              <span className="inline-flex rounded-full bg-[#FFF8E7] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#A86F00] ring-1 ring-[#F3D58A]">
                No close match
              </span>
              <h2 className="mt-4 text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl">
                We couldn&apos;t find gist for “{q}”.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-600">
                Try a shorter keyword, a person&apos;s name, or browse a category. New stories drop often, so your next search might hit.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {(Object.entries(CATEGORY_LABELS) as [Category, string][]).map(([slug, label]) => (
                  <Link
                    key={slug}
                    href={`/category/${slug}`}
                    className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-zinc-700 hover:border-[#C99700] hover:text-[#A86F00]"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="relative min-h-[220px] bg-gradient-to-br from-[#111111] via-[#1C1C1C] to-[#3A0A0E] p-8 text-white">
              <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />
              <div className="relative flex h-full flex-col justify-end">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F3D58A]">DE SENSATIONAL MEDIA</p>
                <p className="mt-3 max-w-xs text-2xl font-black leading-tight">
                  Search the gist. <span className="text-[#FCA5A5]">Catch it fresh.</span>
                </p>
                <p className="mt-3 text-sm text-zinc-300">Try: hostel, music, Super Eagles, exam, money...</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((post) => (
            <PostCard key={post.id} post={post} highlightQuery={q} />
          ))}
        </div>
      )}
    </main>
  );
}
