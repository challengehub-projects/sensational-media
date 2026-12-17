"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

function IconHeart({ filled, className = "h-5 w-5" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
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
      <path d="m22 2-11 11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 2 15 22l-4-9-9-4 20-7Z" strokeLinecap="round" strokeLinejoin="round" />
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
function IconReply() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M9 17 4 12l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function countComments(items: Comment[]): number {
  let total = 0;
  for (const c of items) {
    if (c.status !== "approved") continue;
    total += 1;
    if (c.replies?.length) total += countComments(c.replies);
  }
  return total;
}

function normalizeComments(items: Comment[]): Comment[] {
  return items
    .filter((c) => c.status === "approved")
    .map((c) => ({ ...c, replies: c.replies ? normalizeComments(c.replies) : [] }));
}

function addReply(items: Comment[], parentId: string, reply: Comment): Comment[] {
  return items.map((c) => {
    if (c.id === parentId) return { ...c, replies: [...(c.replies || []), reply] };
    if (c.replies?.length) return { ...c, replies: addReply(c.replies, parentId, reply) };
    return c;
  });
}

function findAuthor(items: Comment[], id: string): string | null {
  for (const c of items) {
    if (c.id === id) return c.authorName;
    if (c.replies?.length) {
      const found = findAuthor(c.replies, id);
      if (found) return found;
    }
  }
  return null;
}

export function PostEngagement({ slug, title, initialViews, initialLikes, initialComments, commentMode }: Props) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>(() => normalizeComments(initialComments));
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  // per-comment local likes (demo)
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [commentLikeCounts, setCommentLikeCounts] = useState<Record<string, number>>({});

  const totalComments = useMemo(() => countComments(comments), [comments]);
  const replyingToName = useMemo(() => (replyTo ? findAuthor(comments, replyTo) : null), [replyTo, comments]);

  const url = useMemo(() => {
    if (typeof window === "undefined") return `/post/${slug}`;
    return `${window.location.origin}/post/${slug}`;
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeComments();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (loadTimer.current) clearTimeout(loadTimer.current);
    };
  }, []);

  function toggleLike() {
    setLiked((prev) => {
      const next = !prev;
      setLikes((n) => (next ? n + 1 : Math.max(0, n - 1)));
      return next;
    });
  }

  function toggleCommentLike(id: string) {
    setLikedComments((prev) => {
      const nextLiked = !prev[id];
      setCommentLikeCounts((counts) => ({
        ...counts,
        [id]: Math.max(0, (counts[id] || 0) + (nextLiked ? 1 : -1)),
      }));
      return { ...prev, [id]: nextLiked };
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
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (loadTimer.current) clearTimeout(loadTimer.current);
    closeTimer.current = null;
    setClosing(false);
    setVisibleCount(20);
    setCommentsLoading(true);
    loadTimer.current = setTimeout(() => {
      setCommentsLoading(false);
      loadTimer.current = null;
    }, 450);
    setOpen(true);
  }

  function closeComments() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (loadTimer.current) clearTimeout(loadTimer.current);
    loadTimer.current = null;
    setCommentsLoading(false);
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeTimer.current = null;
    }, 220);
  }

  function startReply(commentId: string) {
    setReplyTo(commentId);
    setNotice(null);
    setTimeout(() => textareaRef.current?.focus(), 0);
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
      parentId: replyTo,
      authorName: name.trim() || "Reader",
      body: trimmed,
      createdAt: new Date().toISOString(),
      status: "approved",
      replies: [],
    };

    if (replyTo) {
      setComments((prev) => addReply(prev, replyTo, next));
      setNotice(`Reply posted${replyingToName ? ` to ${replyingToName}` : ""} (demo mode).`);
    } else {
      setComments((prev) => [next, ...prev]);
      setNotice("Comment posted (demo mode). Connect backend moderation before production.");
    }

    setBody("");
    setReplyTo(null);
  }

  const visibleRoots = comments.slice(0, visibleCount);
  const hasMore = comments.length > visibleCount;
  const preview = comments.slice(0, 2);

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
          className="inline-flex items-center gap-2 rounded-full border border-[#C99700]/25 bg-[#FFF7E0] px-3 py-2 text-sm font-semibold text-[#8A6508] transition hover:border-[#C99700] hover:bg-[#FFEDB8]"
        >
          <IconComment />
          <span>{totalComments}</span>
          <span className="hidden sm:inline">Comments</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-[#0B0B0B] hover:text-white"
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
              {totalComments === 0 ? "Join the conversation" : `${totalComments} comment${totalComments === 1 ? "" : "s"}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={openComments}
            className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-[#C99700] hover:text-[#B8860B]"
          >
            <IconComment />
            {totalComments > 0 ? "View all" : "Add comment"}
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
                {c.replies && c.replies.length > 0 && (
                  <p className="mt-2 text-xs font-medium text-[#8A6508]">{c.replies.length} repl{c.replies.length === 1 ? "y" : "ies"}</p>
                )}
              </article>
            ))}
            {comments.length > preview.length && (
              <button type="button" onClick={openComments} className="text-sm font-semibold text-[#B8860B] hover:text-[#8A6508]">
                View all {totalComments} comments →
              </button>
            )}
          </div>
        )}
      </section>

      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Comments">
          <button
            type="button"
            aria-label="Close comments"
            onClick={closeComments}
            className={`absolute inset-0 bg-black/45 ${closing ? "comment-backdrop-out" : "comment-backdrop-in"}`}
          />

          <div
            className={`absolute inset-x-0 bottom-0 flex h-[88dvh] max-h-[88vh] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_-16px_50px_rgba(0,0,0,0.18)] lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:max-h-none lg:w-[460px] lg:rounded-l-[28px] lg:rounded-tr-none lg:shadow-[-16px_0_50px_rgba(0,0,0,0.18)] xl:w-[520px] ${closing ? "comment-sheet-out" : "comment-sheet-in"}`}
          >
            <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-zinc-300 lg:hidden" />

            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/8 px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C99700]">Comments</p>
                <h3 className="text-base font-black tracking-tight text-zinc-950 sm:text-lg">
                  {totalComments} {totalComments === 1 ? "comment" : "comments"}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeComments}
                aria-label="Close"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:rotate-90 hover:bg-zinc-200"
              >
                <IconClose />
              </button>
            </div>

            <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto px-4 py-4 sm:px-5">
              {commentMode === "off" ? (
                <p className="text-sm text-zinc-500">Comments are turned off for this post.</p>
              ) : commentMode === "locked" ? (
                <div className="mb-4 rounded-xl bg-zinc-50 px-4 py-4 text-sm text-zinc-700">
                  <span className="font-semibold">Comments Locked</span>
                  <p className="mt-1 text-zinc-500">New comments are closed, but you can still read the gist.</p>
                </div>
              ) : null}

              {commentsLoading ? (
                <div className="space-y-2.5" aria-label="Loading comments" role="status">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex gap-3 rounded-2xl bg-zinc-50 px-3 py-3 sm:px-4">
                      <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-zinc-200" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-4">
                          <div className="h-3 w-24 animate-pulse rounded-full bg-zinc-200" />
                          <div className="h-2.5 w-14 animate-pulse rounded-full bg-zinc-200" />
                        </div>
                        <div className="h-3 w-full animate-pulse rounded-full bg-zinc-200" />
                        <div className="h-3 w-3/5 animate-pulse rounded-full bg-zinc-200" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : comments.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500">No comments yet. Start the conversation.</p>
              ) : (
                <div className="space-y-2.5">
                  {visibleRoots.map((c) => (
                    <CommentItem
                      key={c.id}
                      comment={c}
                      depth={0}
                      onReply={startReply}
                      liked={!!likedComments[c.id]}
                      likeCount={commentLikeCounts[c.id] || 0}
                      onToggleLike={toggleCommentLike}
                      likedComments={likedComments}
                      commentLikeCounts={commentLikeCounts}
                    />
                  ))}
                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((n) => n + 20)}
                      className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 transition hover:border-[#C99700] hover:text-[#8A6508]"
                    >
                      Load more comments ({comments.length - visibleCount} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>

            {commentMode === "open" && (
              <div
                className="shrink-0 border-t border-black/8 bg-white px-4 pt-3 sm:px-5"
                style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
              >
                <form onSubmit={onSubmit} className="space-y-2.5">
                  {replyTo && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FFF7E0] px-3 py-2 text-xs text-[#7A5905]">
                      <span className="min-w-0 truncate">
                        Replying to <span className="font-semibold">{replyingToName || "comment"}</span>
                      </span>
                      <button type="button" onClick={() => setReplyTo(null)} className="shrink-0 font-semibold hover:underline">
                        Cancel
                      </button>
                    </div>
                  )}
                  <div className="grid gap-2.5 sm:grid-cols-[140px_1fr] lg:grid-cols-1 xl:grid-cols-[130px_1fr]">
                    <div>
                      <label htmlFor="modal-comment-name" className="sr-only">Name (optional)</label>
                      <input
                        id="modal-comment-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Name (optional)"
                        className="w-full rounded-xl border border-black/10 bg-zinc-50 px-3 py-2.5 text-sm outline-none transition focus:border-[#C99700] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-comment-body" className="sr-only">Comment</label>
                      <textarea
                        ref={textareaRef}
                        id="modal-comment-body"
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={replyTo ? `Reply to ${replyingToName || "this comment"}...` : "Drop your gist..."}
                        rows={2}
                        className="w-full resize-none rounded-xl border border-black/10 bg-zinc-50 px-3 py-2.5 text-sm outline-none transition focus:border-[#C99700] focus:bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] text-zinc-500">Be respectful. No spam/links.</p>
                    <button type="submit" className="rounded-full bg-[#C99700] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B38600]">
                      {replyTo ? "Reply" : "Post"}
                    </button>
                  </div>
                  {notice && <p className="text-xs text-zinc-600">{notice}</p>}
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  depth,
  onReply,
  liked,
  likeCount,
  onToggleLike,
  likedComments,
  commentLikeCounts,
}: {
  comment: Comment;
  depth: number;
  onReply: (id: string) => void;
  liked: boolean;
  likeCount: number;
  onToggleLike: (id: string) => void;
  likedComments: Record<string, boolean>;
  commentLikeCounts: Record<string, number>;
}) {
  const replies = comment.replies || [];
  const canNest = depth < 3;
  return (
    <div className={depth > 0 ? "ml-4 border-l border-[#EEDFAF] pl-3 sm:ml-6" : ""}>
      <article className="flex gap-3 rounded-2xl bg-zinc-50 px-3 py-3 sm:px-4">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF4D6] text-xs font-black text-[#8A6508]">
          {comment.authorName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="text-sm font-semibold text-zinc-900">{comment.authorName}</p>
            <p className="text-[11px] text-zinc-500">{formatDate(comment.createdAt)}</p>
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-700">{comment.body}</p>

          <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-zinc-500">
            <button
              type="button"
              onClick={() => onToggleLike(comment.id)}
              aria-pressed={liked}
              aria-label={liked ? "Unlike comment" : "Like comment"}
              className={`inline-flex items-center gap-1 transition hover:text-[#E11D2A] ${liked ? "text-[#E11D2A]" : ""}`}
            >
              <IconHeart filled={liked} className="h-3.5 w-3.5" />
              <span>{likeCount > 0 ? likeCount : "Like"}</span>
            </button>
            <button
              type="button"
              onClick={() => onReply(comment.id)}
              className="inline-flex items-center gap-1 transition hover:text-[#8A6508]"
            >
              <IconReply />
              <span>Reply</span>
            </button>
          </div>
        </div>
      </article>

      {replies.length > 0 && (
        <div className="mt-2 space-y-2">
          {replies.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              depth={canNest ? depth + 1 : depth}
              onReply={onReply}
              liked={!!likedComments[r.id]}
              likeCount={commentLikeCounts[r.id] || 0}
              onToggleLike={onToggleLike}
              likedComments={likedComments}
              commentLikeCounts={commentLikeCounts}
            />
          ))}
        </div>
      )}
    </div>
  );
}
