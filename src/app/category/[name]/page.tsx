import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/site/post-card";
import { getPostsByCategory } from "@/lib/blog-data";
import { categoryLabel } from "@/lib/utils";
import type { Category } from "@/lib/types";

const CATEGORY_COPY: Record<string, string> = {
  entertainment: "Music, celebs, trends, and gist wey dey burst brain.",
  news: "The news that matters, explained sharp-sharp.",
  sports: "Matches, reactions, and sports talk for real fans.",
  academics: "School updates, exam tips, and what students need to know.",
  finance: "Money moves, fees, savings, and smart student finance gist.",
};

type Props = { params: Promise<{ name: string }> };

export const revalidate = 30;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const label = categoryLabel(name as Category);
  return { title: `${label} | DE SENSATIONAL MEDIA` };
}

export default async function CategoryPage({ params }: Props) {
  const { name } = await params;
  const category = name as Category;
  const label = categoryLabel(category);
  const items = await getPostsByCategory(category);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-[#F3D58A]/60 bg-gradient-to-br from-[#FFFDF5] via-white to-[#FFF1F2] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E11D2A]/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 left-10 h-32 w-32 rounded-full bg-[#C99700]/10 blur-2xl" />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Category</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-zinc-950 sm:text-5xl">{label}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-600 sm:text-base">
          {CATEGORY_COPY[category] ?? `Fresh ${label.toLowerCase()} stories, updates, and hot gist from DE SENSATIONAL MEDIA.`}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 ring-1 ring-black/5">
            Fresh updates
          </span>
          <span className="inline-flex items-center rounded-full bg-[#FFF8E7] px-3 py-1.5 text-xs font-semibold text-[#A86F00] ring-1 ring-[#F3D58A]/60">
            Hot picks
          </span>
          <Link href="/" className="text-sm font-semibold text-[#C99700] hover:text-[#A86F00]">
            Back to home →
          </Link>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
          <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
            <div className="p-8 sm:p-10">
              <span className="inline-flex rounded-full bg-[#FFF8E7] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#A86F00] ring-1 ring-[#F3D58A]">
                Fresh gist loading soon
              </span>
              <h2 className="mt-4 text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl">
                No stories in {label} yet — but we&apos;re cooking.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-600">
                New updates land here as soon as they drop. In the meantime, explore other categories or check the latest gist on the homepage.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/" className="inline-flex items-center justify-center rounded-full bg-[#E11D2A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C91824]">
                  Go to homepage
                </Link>
                <Link href="/search" className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:border-[#C99700] hover:text-[#A86F00]">
                  Search stories
                </Link>
              </div>
            </div>
            <div className="relative min-h-[220px] bg-gradient-to-br from-[#111111] via-[#1C1C1C] to-[#3A0A0E] p-8 text-white">
              <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />
              <div className="relative flex h-full flex-col justify-end">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F3D58A]">DE SENSATIONAL MEDIA</p>
                <p className="mt-3 max-w-xs text-2xl font-black leading-tight">
                  Hot Gist. <span className="text-[#FCA5A5]">Fresh As E Drop.</span>
                </p>
                <p className="mt-3 text-sm text-zinc-300">Your next {label.toLowerCase()} update could be the next big story.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
