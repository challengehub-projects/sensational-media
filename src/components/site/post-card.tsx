import Image from "next/image";
import Link from "next/link";
import { LiveCommentCount } from "@/components/site/live-comment-count";
import { HighlightText } from "@/components/site/highlight-text";
import type { Post } from "@/lib/types";
import { CATEGORY_LABELS, formatDate } from "@/lib/utils";


export function PostCard({ post, highlightQuery = "" }: { post: Post; highlightQuery?: string }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/post/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-zinc-100">
        <Image
          src={post.coverImage}
          alt={post.title}
          fill
          className="object-cover transition duration-300 group-hover:scale-[1.02]"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <span className="absolute left-3 top-3 rounded-full bg-[#E11D2A] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
          {CATEGORY_LABELS[post.category]}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>{formatDate(post.publishedAt)}</span>
          <span aria-hidden="true">•</span>
          <span title={`Estimated from story word count (about ${Math.max(1, post.readTimeMin)} minute${post.readTimeMin === 1 ? "" : "s"})`}>
            About {Math.max(1, post.readTimeMin)} min read
          </span>
        </div>
        <h3 className="mt-2 text-lg font-bold leading-6 tracking-tight text-zinc-950">
          <Link href={`/post/${post.slug}`} className="hover:text-[#E11D2A]">
            <HighlightText text={post.title} query={highlightQuery} />
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-600">
          <HighlightText text={post.excerpt} query={highlightQuery} />
        </p>
        <Link
          href={`/post/${post.slug}`}
          className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#FFF8E7] px-3.5 py-2 text-sm font-semibold text-[#A86F00] ring-1 ring-[#F3D58A]/70 transition hover:bg-[#FFF1C9] hover:text-[#8A5A00]"
        >
          <span>Read full gist</span>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
          <span>By {post.author}</span>
          <LiveCommentCount
            slug={post.slug}
            initialCount={post.commentCount ?? post.comments.filter((c) => c.status === "approved").length}
          />
        </div>
      </div>
    </article>
  );
}
