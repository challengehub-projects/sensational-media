import Link from "next/link";
import type { Post } from "@/lib/types";
import { formatCount } from "@/lib/utils";

export function TrendingList({ posts }: { posts: Post[] }) {
  return (
    <div className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E11D2A]/10 text-[#E11D2A]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M13.5 2 4 14h6l-1 8 11-14h-6.5z" />
          </svg>
        </span>
        <h2 className="text-lg font-black tracking-tight text-zinc-950">Most Read This Week</h2>
      </div>
      <ol className="mt-5 space-y-4">
        {posts.map((post, index) => (
          <li key={post.id} className="flex gap-3">
            <span className="w-6 shrink-0 text-2xl font-black leading-none text-[#E11D2A]/20">
              {index + 1}
            </span>
            <div className="min-w-0">
              <Link href={`/post/${post.slug}`} className="line-clamp-2 text-sm font-semibold leading-5 text-zinc-900 hover:text-[#E11D2A]">
                {post.title}
              </Link>
              <p className="mt-1 text-xs text-zinc-500">{formatCount(post.views)} reads</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
