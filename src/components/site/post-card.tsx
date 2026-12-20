import Image from "next/image";
import Link from "next/link";
import { LiveCommentCount } from "@/components/site/live-comment-count";
import type { Post } from "@/lib/types";
import { CATEGORY_LABELS, formatDate } from "@/lib/utils";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = Array.from(
    new Set(
      query
        .trim()
        .split(/\s+/)
        .map((term) => term.trim())
        .filter((term) => term.length >= 2),
    ),
  );
  if (!terms.length) return <>{text}</>;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "ig");
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) => {
        const match = terms.some((term) => term.toLowerCase() === part.toLowerCase());
        const tone = index % 2 === 0 ? "bg-[#FDE68A] ring-[#F59E0B]/30" : "bg-[#FBCFE8] ring-[#EC4899]/25";
        return match ? (
          <mark key={`${part}-${index}`} className={`rounded px-1 py-0.5 text-inherit ring-1 ${tone}`}>
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        );
      })}
    </>
  );
}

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
            <Highlight text={post.title} query={highlightQuery} />
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-600">
          <Highlight text={post.excerpt} query={highlightQuery} />
        </p>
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
