"use client";

import { useState } from "react";
import type { Comment, CommentMode } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function CommentSection({
  initialComments,
  mode,
}: {
  initialComments: Comment[];
  mode: CommentMode;
}) {
  const [comments, setComments] = useState<Comment[]>(
    initialComments.filter((c) => c.status === "approved"),
  );
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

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

  return (
    <section id="comments" className="rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Talk your mind</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Comments ({comments.length})</h2>
        </div>
      </div>

      {mode === "off" ? (
        <p className="mt-5 text-sm text-zinc-500">Comments are turned off for this post.</p>
      ) : mode === "locked" ? (
        <div className="mt-5 rounded-xl bg-zinc-50 px-4 py-4 text-sm text-zinc-700">
          <span className="font-semibold">Comments Locked 🔒</span>
          <p className="mt-1 text-zinc-500">New comments are closed, but you can still read the gist above.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          <div>
            <label htmlFor="comment-name" className="mb-1 block text-sm font-medium text-zinc-700">Name (optional)</label>
            <input
              id="comment-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#E11D2A]"
            />
          </div>
          <div>
            <label htmlFor="comment-body" className="mb-1 block text-sm font-medium text-zinc-700">Comment</label>
            <textarea
              id="comment-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Drop your gist..."
              rows={4}
              className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#E11D2A]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="rounded-full bg-[#E11D2A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C51622]">
              Post comment
            </button>
            <p className="text-xs text-zinc-500">No links/spam. Be respectful.</p>
          </div>
          {notice && <p className="text-sm text-zinc-600">{notice}</p>}
        </form>
      )}

      <div className="mt-6 space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-zinc-500">No comments yet. Be the first to talk.</p>
        ) : (
          comments.map((comment) => (
            <article key={comment.id} className="rounded-xl bg-zinc-50 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-zinc-900">{comment.authorName}</p>
                <p className="text-xs text-zinc-500">{formatDate(comment.createdAt)}</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-700">{comment.body}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
