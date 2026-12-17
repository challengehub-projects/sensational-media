"use client";

import { useEffect, useMemo, useState } from "react";
import type { Comment, CommentMode } from "@/lib/types";
import { formatCount, formatDate } from "@/lib/utils";

type Props = {
  slug: string;
  title: string;
  initialViews: number;
  initialLikes: number;
  initialComments: Comment[];
  commentMode: CommentMode;
};

function IconHeart({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 21s-6.7-4.35-9.33-7.95C.95 10.7 1.2 7.8 3.05 5.76A5.4 5.4 0 0 1 7.13 4c1.86-.05 3.57.72 4.87 2.05C13.3 4.72 15.01 3.95 16.87 4a5.4 5.4 0 0 1 4.08 1.76c1.85 2.04 2.1 4.94.38 7.29C18.7 16.65 12 21 12 21Z" />
    </svg>
  );
}
function IconComment() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1.2-4.8A8 8 0 1 1 21 12Z" strokeLinejoin="round" />
    </svg>
  );
}
function IconShare() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" strokeLinecap="round" />
      <path d="M12 16V4m0 0 4 4m-4-4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconEye() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}
function IconClose() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

export function PostEngagement({ slug, title, initialViews, initialLikes, initialComments, commentMode }: Props) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>(() => initialComments.filter((c) => c.status === "approved"));
  const [open, setOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const url = useMemo(() => {
    if (typeof window === "undefined") return `/post/${slug}`;
    return `${window.location.origin}/post/${slug}`;
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function toggleLike() {
    setLiked((v) => {
      const next = !v;
      setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
      return next;
    });
  }

  async function handleShare() {
    const shareData = { title, text: `Check this gist on Sensational Media: ${title}`, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // fall through to copy
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  function openComments() {
    setVisibleCount(20);
    setOpen(true);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (trimmed.length < 3) {
      setNotice("Write a real comment first.");
      return;
    }
    const next: Comment = {
      id: `local-${Date.now()}`,
      authorName: name.trim() || "FUTO Reader",
      body: trimmed,
      createdAt: new Date().toISOString(),
      status: "approved",
    };
    setComments((prev) => [next, ...prev]);
    setBody("");
    setNotice("Comment posted (demo mode). Connect backend moderation before production.");
  }

  const visibleComments = comments.slice(0, visibleCount);
  const hasMore = comments.length > visibleCount;
  const preview = comments.slice(0, 3);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2 border-y border-black/8 py-3">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={liked}
          aria-label={liked ? "Unlike post" : "Like post"}
          className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${liked ? "bg-[#FDEBEC] text-[#E11D2A]" : "bg-zinc-50 text-zinc-800 hover:bg-zinc-100"}`}
        >
          <IconHeart filled={liked} />
          <span>{formatCount(likes)}</span>
        </button>

        <button
          type="button"
          onClick={openComments}
          aria-label="Open comments"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-100"
        >
          <IconComment />
          <span>{comments.length}</span>
          <span className="hidden sm:inline">Comments</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-100"
        >
          <IconShare />
          <span>{copied ? "Copied!" : "Share"}</span>
        </button>

        <div className="ml-auto inline-flex items-center gap-1.5 text-sm text-zinc-500">
          <IconEye />
          <span>{formatCount(initialViews)} views</span>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-black/8 bg-white p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C99700]">Comments</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-zinc-950">
              {comments.length === 0 ? "Join the conversation" : `${comments.length} comment${comments.length === 1 ? "" : "s"}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={openComments}
            className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-[#C99700] hover:text-[#B8860B]"
          >
            <IconComment />
            {comments.length > 0 ? "View all" : "Add comment"}
          </button>
        </div>

        {preview.length === 0 ? (
          <p className="mt-4 text-sm leading-6 text-zinc-600">No comments yet. Be the first to share your take.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {preview.map((c) => (
              <article key={c.id} className="rounded-xl bg-zinc-50 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-zinc-900">{c.authorName}</p>
                  <p className="text-xs text-zinc-500">{formatDate(c.createdAt)}</p>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-zinc-700">{c.body}</p>
              </article>
            ))}
            {comments.length > preview.length && (
              <button type="button" onClick={openComments} className="text-sm font-semibold text-[#B8860B] hover:text-[#8A6508]">
                View all {comments.length} comments →
              </button>
            )}
          </div>
        )}
      </section>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Comments">
          <button type="button" className="absolute inset-0 bg-black/45" aria-label="Close comments" onClick={() => setOpen(false)} />
          <div className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[85vh] sm:max-w-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-black/8 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C99700]">Comments</p>
                <h3 className="text-lg font-black tracking-tight text-zinc-950">{comments.length} {comments.length === 1 ? "comment" : "comments"}</h3>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200">
                <IconClose />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {commentMode === "off" ? (
                <p className="text-sm text-zinc-500">Comments are turned off for this post.</p>
              ) : commentMode === "locked" ? (
                <div className="mb-4 rounded-xl bg-zinc-50 px-4 py-4 text-sm text-zinc-700">
                  <span className="font-semibold">Comments Locked</span>
                  <p className="mt-1 text-zinc-500">New comments are closed, but you can still read the gist.</p>
                </div>
              ) : null}

              {comments.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No comments yet. Start the conversation.</p>
              ) : (
                <div className="space-y-3">
                  {visibleComments.map((c) => (
                    <article key={c.id} className="rounded-xl bg-zinc-50 px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-zinc-900">{c.authorName}</p>
                        <p className="text-xs text-zinc-500">{formatDate(c.createdAt)}</p>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-zinc-700">{c.body}</p>
                    </article>
                  ))}
                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((n) => n + 20)}
                      className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
                    >
                      Load more comments ({comments.length - visibleCount} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>

            {commentMode === "open" && (
              <div className="border-t border-black/8 bg-white px-5 py-4">
                <form onSubmit={onSubmit} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                    <div>
                      <label htmlFor="modal-comment-name" className="sr-only">Name (optional)</label>
                      <input
                        id="modal-comment-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Name (optional)"
                        className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#C99700]"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-comment-body" className="sr-only">Comment</label>
                      <textarea
                        id="modal-comment-body"
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Drop your gist..."
                        rows={2}
                        className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#C99700]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-zinc-500">Be respectful. No spam/links.</p>
                    <button type="submit" className="rounded-full bg-[#C99700] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B38600]">
                      Post
                    </button>
                  </div>
                  {notice && <p className="text-sm text-zinc-600">{notice}</p>}
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
