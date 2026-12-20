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
        <div className="mt-10 rounded-2xl border border-black/8 bg-white p-8">
          <p className="text-lg font-semibold text-zinc-900">No gist found for that search.</p>
          <p className="mt-2 text-sm text-zinc-600">Try another keyword or browse a category:</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(Object.entries(CATEGORY_LABELS) as [Category, string][]).map(([slug, label]) => (
              <Link
                key={slug}
                href={`/category/${slug}`}
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-zinc-700 hover:border-[#E11D2A] hover:text-[#E11D2A]"
              >
                {label}
              </Link>
            ))}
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
