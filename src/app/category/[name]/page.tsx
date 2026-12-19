import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/site/post-card";
import { getPostsByCategory } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { Category } from "@/lib/types";

const valid = new Set(Object.keys(CATEGORY_LABELS));

type Props = { params: Promise<{ name: string }> };

export const revalidate = 30;

export function generateStaticParams() {
  return Object.keys(CATEGORY_LABELS).map((name) => ({ name }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  if (!valid.has(name)) return { title: "Category not found" };
  const label = CATEGORY_LABELS[name as Category];
  return {
    title: label,
    description: `Latest ${label} stories on DE SENSATIONAL MEDIA — Hot Gist. Fresh As E Drop.`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { name } = await params;
  if (!valid.has(name)) notFound();
  const category = name as Category;
  const label = CATEGORY_LABELS[category];
  const items = await getPostsByCategory(category);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-[#0B0B0B] px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F87171]">Category</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">{label}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300">
          The latest {label.toLowerCase()} stories on DE SENSATIONAL MEDIA. Fresh, fast, and easy to share.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mt-10 text-zinc-600">No stories here yet. Check back soon.</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </main>
  );
}
