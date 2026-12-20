"use client";

import { useEffect, useState } from "react";
import type { Comment, CommentMode } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { avatarTone, saveGuestName } from "@/lib/guest-identity";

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
  const [identityReady, setIdentityReady] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const nameTone = avatarTone(name || "Guest");

  useEffect(() => {
    setName(saveGuestName());
    setIdentityReady(true);
  }, []);

  function commitName() {
    const finalName = saveGuestName(name);
    setName(finalName);
    setEditingName(false);
  }

  function cancelNameChange() {
    setName(saveGuestName());
    setEditingName(false);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (trimmed.length < 3) {
      setNotice("Write a real comment first.");
      return;
    }
    const finalName = saveGuestName(name);
    setName(finalName);
    setEditingName(false);
    const next: Comment = {
      id: `local-${Date.now()}`,
      authorName: finalName,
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
          {!identityReady ? (
            <div className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2" aria-hidden="true">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-zinc-200" />
                <div className="h-3 w-32 rounded-full bg-zinc-200" />
              </div>
              <div className="h-3 w-10 rounded-full bg-zinc-200" />
            </div>
          ) : editingName ? (
            <div className="rounded-xl border border-black/10 bg-zinc-50 px-3 py-2.5">
              <label htmlFor="comment-name" className="mb-1.5 block text-xs font-bold text-zinc-700">
                Name (optional)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="comment-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitName();
                    } else if (e.key === "Escape") {
                      cancelNameChange();
                    }
                  }}
                  placeholder="Name (optional)"
                  maxLength={80}
                  className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#E11D2A]"
                />
                <button
                  type="button"
                  onClick={commitName}
                  className="rounded-full bg-[#E11D2A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#C51622]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={cancelNameChange}
                  className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-zinc-600 transition hover:bg-zinc-50"
                >
                  Cancel
                </button>
              </div>
              <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">
                Leave it empty and we&apos;ll use a Guest_#### name for this device.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-black ring-1 ${nameTone.bg} ${nameTone.text} ${nameTone.ring}`}>
                  {(name || "G").slice(0, 1).toUpperCase()}
                </div>
                <p className="truncate text-xs text-zinc-600">
                  Commenting as <span className="font-bold text-zinc-900">{name || "Guest"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="shrink-0 text-xs font-bold text-[#A86F00] hover:underline"
              >
                Change
              </button>
            </div>
          )}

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
            <p className="text-xs text-zinc-500">Be respectful. Links are clickable.</p>
          </div>
          {notice && <p className="text-sm text-zinc-600">{notice}</p>}
        </form>
      )}

      <div className="mt-6 space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-zinc-500">No comments yet. Be the first to talk.</p>
        ) : (
          comments.map((comment) => {
            const tone = avatarTone(comment.authorName || "Guest");
            return (
              <article key={comment.id} className="flex gap-3 rounded-xl bg-zinc-50 px-4 py-4 ring-1 ring-black/5">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                  {(comment.authorName || "G").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-zinc-900">{comment.authorName}</p>
                    <p className="text-xs text-zinc-500">{formatDate(comment.createdAt)}</p>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-700">{comment.body}</p>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
