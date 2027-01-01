"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { Comment, CommentMode } from "@/lib/types";
import { engagementApi, getDeviceId } from "@/lib/engagement-api";
import { friendlyApiError } from "@/lib/api-errors";
import { refreshCommentCounts } from "@/lib/comment-count-store";
import { setViewCount } from "@/lib/engagement-store";
import { formatCount, formatDate } from "@/lib/utils";
import { avatarTone, saveGuestName, useGuestName } from "@/lib/guest-identity";
import { useRealtime } from "@/lib/realtime";
import { postUrl, shareText } from "@/lib/share-links";
import { ShareSheet } from "@/components/site/share-sheet";

type Props = {
  slug: string;
  title: string;
  initialViews: number;
  initialLikes: number;
  initialComments: Comment[];
  commentMode: CommentMode;
};

type Feedback = {
  kind: "error" | "success" | "info";
  title: string;
  message: string;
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
function IconChevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 7h16M10 4h4M6 7l1 13h10l1-13" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </svg>
  );
}
function IconAlert() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 3 2.5 20h19L12 3Z" strokeLinejoin="round" />
      <path d="M12 9v5" strokeLinecap="round" />
      <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
function IconSmile() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.2a4.2 4.2 0 0 0 7 0" strokeLinecap="round" />
      <circle cx="9" cy="9.7" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

const EMOJI_GROUPS = [
  {
    label: "Smileys",
    icon: "😀",
    emojis: [
      "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂",
      "🙂", "😊", "😍", "🥰", "😘", "😋", "😜", "🤪",
      "🤔", "🫡", "😎", "🥳", "😏", "😒", "😭", "😤",
      "😱", "🤯", "😳", "🫠", "😴", "🤤", "😬", "🙄",
    ],
  },
  {
    label: "Hands",
    icon: "👏",
    emojis: [
      "👍", "👎", "👏", "🙌", "🤝", "🙏", "💪", "👊",
      "✌️", "🤞", "🤟", "🤘", "👌", "🤌", "🫶", "👋",
      "🫰", "🫵", "☝️", "✍️", "👐", "🤲", "💅", "🦾",
    ],
  },
  {
    label: "Love",
    icon: "❤️",
    emojis: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍",
      "💖", "💘", "💕", "💞", "💯", "💥", "💫", "✨",
      "🌟", "⭐", "🎉", "🎊", "🎁", "🎈", "🥂", "🍾",
    ],
  },
  {
    label: "Vibes",
    icon: "🔥",
    emojis: [
      "🔥", "🚀", "⚡", "💥", "👀", "🤫", "🤐", "🗣️",
      "📢", "📣", "💬", "🫧", "🌚", "🌝", "😈", "👑",
      "💎", "🏆", "🥇", "🎯", "🧠", "🫒", "☕", "🍿",
    ],
  },
  {
    label: "More",
    icon: "🇳🇬",
    emojis: [
      "🇳🇬", "🦅", "💃", "🕺", "🎶", "🎤", "🎧", "🥁",
      "🍽️", "🍲", "🍛", "🌶️", "🏠", "🚗", "✈️", "🌍",
      "☀️", "🌧️", "🌈", "🐍", "🐪", "🦁", "🐐", "🙏🏾",
    ],
  },
] as const;

const STICKERS = [
  { id: "fire", label: "Fire", emoji: "🔥" },
  { id: "laugh", label: "Laughing", emoji: "😂" },
  { id: "love", label: "Love", emoji: "😍" },
  { id: "shock", label: "Shocked", emoji: "😱" },
  { id: "mind", label: "Mind blown", emoji: "🤯" },
  { id: "clap", label: "Applause", emoji: "👏" },
  { id: "thumbs", label: "Thumbs up", emoji: "👍" },
  { id: "eyes", label: "Eyes on it", emoji: "👀" },
  { id: "cry", label: "Crying", emoji: "😭" },
  { id: "cool", label: "Cool", emoji: "😎" },
  { id: "party", label: "Party", emoji: "🥳" },
  { id: "facepalm", label: "Facepalm", emoji: "🤦" },
  { id: "sleep", label: "Sleepy", emoji: "😴" },
  { id: "hype", label: "Hype", emoji: "🚀" },
  { id: "pray", label: "Please", emoji: "🙏" },
  { id: "naija", label: "Naija", emoji: "🇳🇬" },
] as const;

const STICKER_BY_ID = new Map<string, (typeof STICKERS)[number]>(
  STICKERS.map((s) => [s.id, s]),
);
const STICKER_TOKEN = /\[\[sticker:([a-z0-9-]+)\]\]/g;

function stickerToken(id: string) {
  return `[[sticker:${id}]]`;
}

function hasStickerToken(text: string) {
  return /\[\[sticker:[a-z0-9-]+\]\]/.test(text);
}

function commentPreview(text: string) {
  return text.replace(STICKER_TOKEN, (_, id: string) => STICKER_BY_ID.get(id)?.emoji ?? "");
}

const COMMENT_MAX_LENGTH = 2000;

function EmojiPickerButton({
  value,
  onChange,
  textareaRef,
  variant = "inline",
  onStickerTap,
}: {
  value: string;
  onChange: (next: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  variant?: "bar" | "inline";
  onStickerTap?: (token: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"emoji" | "sticker">("emoji");
  const [tab, setTab] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  function insertSnippet(snippet: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    if (next.length > COMMENT_MAX_LENGTH) return;
    // Facebook-style: keep the pack open so readers can tap several emojis/stickers.
    onChange(next);
    requestAnimationFrame(() => {
      // On desktop return focus for quick typing; on mobile keep the pack visible.
      if (window.matchMedia("(pointer: fine)").matches) el?.focus();
      const caret = start + snippet.length;
      el?.setSelectionRange(caret, caret);
    });
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Add emoji or sticker"
        aria-expanded={open}
        title="Emoji & stickers"
        className={
          variant === "bar"
            ? `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                open ? "bg-[#FFF2CC] text-[#8A6508]" : "bg-zinc-100 text-zinc-600 hover:bg-[#FFF7E0] hover:text-[#8A6508]"
              }`
            : `inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                open ? "bg-[#FFF2CC] text-[#8A6508]" : "text-zinc-500 hover:bg-[#FFF7E0] hover:text-[#8A6508]"
              }`
        }
      >
        <IconSmile />
      </button>

      {open && (
        <div
          className={`absolute bottom-full z-30 mb-2 w-[min(312px,calc(100vw-2.5rem))] rounded-2xl border border-black/10 bg-white p-3 shadow-[0_16px_45px_rgba(0,0,0,0.18)] ${
            variant === "bar" ? "left-0" : "right-0"
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-full bg-zinc-100 p-0.5">
              <button
                type="button"
                onClick={() => setMode("emoji")}
                aria-pressed={mode === "emoji"}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  mode === "emoji" ? "bg-white text-[#8A6508] shadow-sm" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Emoji
              </button>
              <button
                type="button"
                onClick={() => setMode("sticker")}
                aria-pressed={mode === "sticker"}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  mode === "sticker" ? "bg-white text-[#8A6508] shadow-sm" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Stickers
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close emoji and sticker pack"
              title="Close pack"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 transition hover:bg-zinc-200 hover:text-zinc-900"
            >
              <IconClose />
            </button>
          </div>

          {mode === "emoji" ? (
            <>
              <div className="mb-2 flex items-center gap-1 border-b border-black/8 pb-2">
                {EMOJI_GROUPS.map((group, i) => (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() => setTab(i)}
                    aria-label={group.label}
                    aria-pressed={tab === i}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition ${
                      tab === i ? "bg-[#FFF2CC] ring-1 ring-[#C99700]/40" : "hover:bg-zinc-100"
                    }`}
                  >
                    {group.icon}
                  </button>
                ))}
              </div>
              <div className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
                {EMOJI_GROUPS[tab].emojis.map((emoji, i) => (
                  <button
                    key={`${emoji}-${i}`}
                    type="button"
                    onClick={() => insertSnippet(emoji)}
                    aria-label={`Insert ${emoji}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-xl leading-none transition hover:bg-[#FFF7E0] active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto">
              {STICKERS.map((sticker) => (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => {
                    if (onStickerTap) {
                      onStickerTap(stickerToken(sticker.id));
                      setOpen(false);
                    } else {
                      insertSnippet(stickerToken(sticker.id));
                    }
                  }}
                  aria-label={`${onStickerTap ? "Post" : "Insert"} ${sticker.label} sticker`}
                  className="flex flex-col items-center gap-0.5 rounded-xl p-1.5 transition hover:bg-[#FFF7E0] active:scale-95"
                >
                  <Image
                    src={`/stickers/${sticker.id}.svg`}
                    alt=""
                    width={52}
                    height={52}
                    unoptimized
                    className="h-[52px] w-[52px]"
                  />
                  <span className="truncate text-[10px] font-medium text-zinc-500">{sticker.label}</span>
                </button>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-zinc-400">
            {onStickerTap ? "Tap a sticker to post it right away." : "Text, emojis & stickers only for now."}
          </p>
        </div>
      )}
    </div>
  );
}

function CommentBody({ text }: { text: string }) {
  // Render sticker tokens as images and URLs as clickable links.
  const parts = text.split(/(\[\[sticker:[a-z0-9-]+\]\]|https?:\/\/[^\s<]+)/g);
  return (
    <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-7 text-zinc-700">
      {parts.map((part, i) => {
        const stickerMatch = /^\[\[sticker:([a-z0-9-]+)\]\]$/.exec(part);
        if (stickerMatch) {
          const sticker = STICKER_BY_ID.get(stickerMatch[1]);
          if (sticker) {
            return (
              <Image
                key={i}
                src={`/stickers/${sticker.id}.svg`}
                alt={sticker.label}
                width={36}
                height={36}
                unoptimized
                className="mx-0.5 inline-block h-9 w-9 align-[-0.4em]"
              />
            );
          }
        }
        if (/^https?:\/\/[^\s<]+$/.test(part)) {
          const clean = part.replace(/[),.;!?]+$/g, "");
          const trailing = part.slice(clean.length);
          return (
            <span key={i}>
              <a href={clean} target="_blank" rel="noreferrer noopener nofollow" className="font-medium text-[#B8121D] underline decoration-[#F3B4B8] underline-offset-2 hover:text-[#8F0E17]">
                {clean}
              </a>
              {trailing}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

function countComments(items: Comment[]): number {
  let total = 0;
  for (const c of items) {
    total += 1;
    if (c.replies?.length) total += countComments(c.replies);
  }
  return total;
}

function byNewest(a: Comment, b: Comment) {
  return +new Date(b.createdAt) - +new Date(a.createdAt);
}

function byOldest(a: Comment, b: Comment) {
  return +new Date(a.createdAt) - +new Date(b.createdAt);
}

function normalizeComments(items: Comment[], depth = 0): Comment[] {
  const sorted = items.slice().sort(depth === 0 ? byNewest : byOldest);
  return sorted.map((c) => ({
    ...c,
    replies: c.replies ? normalizeComments(c.replies, depth + 1) : [],
  }));
}

function addReply(items: Comment[], parentId: string, reply: Comment): Comment[] {
  return items.map((c) => {
    if (c.id === parentId) return { ...c, replies: [...(c.replies || []), reply] };
    if (c.replies?.length) return { ...c, replies: addReply(c.replies, parentId, reply) };
    return c;
  });
}

function updateCommentTree(items: Comment[], id: string, patch: Partial<Comment>): Comment[] {
  return items.map((c) => {
    if (c.id === id) return { ...c, ...patch };
    if (c.replies?.length) return { ...c, replies: updateCommentTree(c.replies, id, patch) };
    return c;
  });
}

function removeCommentTree(items: Comment[], id: string): Comment[] {
  return items
    .filter((c) => c.id !== id)
    .map((c) => (c.replies?.length ? { ...c, replies: removeCommentTree(c.replies, id) } : c));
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
  const [liked, setLiked] = useState(false);
  const likedRef = useRef(false);
  const [likesCount, setLikesCount] = useState(initialLikes);
  const [likeBusy, setLikeBusy] = useState(false);
  const [viewsCount, setViewsCount] = useState(initialViews);
  const [comments, setComments] = useState<Comment[]>(() => normalizeComments(initialComments));
  const [deviceId, setDeviceId] = useState("");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const { name, ready: identityReady } = useGuestName();
  const [nameDraft, setNameDraft] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyPath, setReplyPath] = useState<Comment[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [commentBusyId, setCommentBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; authorName: string } | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Keep the composer at a normal single-line height, growing only if needed.
  useEffect(() => {
    if (!open || !identityReady || editingName || commentMode !== "open") return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [body, open, identityReady, editingName, commentMode]);

  // per-comment local likes (demo)
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const likedCommentsRef = useRef<Record<string, boolean>>({});

  const showFeedback = useCallback((kind: Feedback["kind"], title: string, message: string) => {
    setFeedback({ kind, title, message: friendlyApiError(new Error(message)).message });
  }, []);

  const totalComments = useMemo(() => countComments(comments), [comments]);
  const replyingToName = useMemo(() => (replyTo ? findAuthor(comments, replyTo) : null), [replyTo, comments]);
  const activeReplyParent = replyPath[replyPath.length - 1] ?? null;
  const nameTone = avatarTone(name || "Guest");

  const url = useMemo(() => postUrl(slug), [slug]);
  const text = useMemo(() => shareText(title, url), [title, url]);

  const loadComments = useCallback(async (silent = true, withSkeleton = false) => {
    if (!deviceId) return;
    if (withSkeleton) setCommentsLoading(true);
    try {
      const items = await engagementApi.listComments(slug, deviceId);
      setComments(normalizeComments(items));
    } catch (err) {
      if (!silent) {
        showFeedback(
          "error",
          "Could not load comments",
          err instanceof Error ? err.message : "Could not load comments right now. Please try again.",
        );
      }
      // otherwise keep existing/server-rendered comments
    } finally {
      if (withSkeleton) setCommentsLoading(false);
    }
  }, [deviceId, slug, showFeedback]);

  useRealtime((message) => {
    if (message.type === "comments" && message.slug === slug) {
      void loadComments(true);
      return;
    }
    if (message.type === "post" && message.slug === slug) {
      if (message.action === "likes") setLikesCount(message.value);
      if (message.action === "views") {
        setViewsCount(message.value);
        setViewCount(slug, message.value);
      }
    }
  }, slug);

  useEffect(() => {
    queueMicrotask(() => {
      setDeviceId(getDeviceId());
      if (!slug) return;
      const savedLike = window.localStorage.getItem(`dsm_like_${slug}`) === "1";
      likedRef.current = savedLike;
      setLiked(savedLike);
    });
  }, [slug]);

  useEffect(() => {
    if (!slug || !deviceId) return;
    // The backend dedupes by browser, so this returns the current count even
    // on repeat visits without inflating it.
    queueMicrotask(() => {
      void engagementApi
        .trackView(slug, deviceId)
        .then((result) => {
          setViewsCount(result.views);
          setViewCount(slug, result.views);
        })
        .catch(() => undefined);
    });
  }, [slug, deviceId]);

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
    };
  }, []);

  async function toggleLike() {
    if (likeBusy) return;
    if (!deviceId) {
      showFeedback("error", "Hold on", "Your browser is still getting ready. Try again in a second.");
      return;
    }
    const next = !likedRef.current;
    setLikeBusy(true);
    try {
      const result = await engagementApi.likePost(slug, next ? "like" : "unlike", deviceId);
      likedRef.current = result.liked;
      setLiked(result.liked);
      setLikesCount(result.likes);
      window.localStorage.setItem(`dsm_like_${slug}`, result.liked ? "1" : "0");
    } catch (err) {
      showFeedback("error", "Like not saved", err instanceof Error ? err.message : "Could not save your like.");
    } finally {
      setLikeBusy(false);
    }
  }

  function toggleCommentLike(id: string) {
    const next = !likedCommentsRef.current[id];
    likedCommentsRef.current[id] = next;
    setLikedComments((prev) => ({ ...prev, [id]: next }));
  }

  async function handleShare() {
    // Native share sheet first when available; its text already carries the exact post URL.
    if (canNativeShare) {
      try {
        await navigator.share({ title, text });
        return;
      } catch (err) {
        // User cancelled the native sheet - do not force the custom modal on them.
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Unsupported/blocked native share - fall back to the custom modal.
      }
    }
    setShareOpen(true);
  }

  function openComments() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setClosing(false);
    setVisibleCount(20);
    setReplyPath([]);
    const withSkeleton = comments.length === 0;
    setCommentsLoading(withSkeleton);
    void loadComments(true, withSkeleton);
    setOpen(true);
  }

  function closeComments() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setCommentsLoading(false);
    setEditingId(null);
    setReplyPath([]);
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeTimer.current = null;
    }, 220);
  }

  function startReply(commentId: string) {
    setReplyTo(commentId);
    setEditingId(null);
    setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function openReplies(comment: Comment) {
    setReplyPath((path) => [...path, comment]);
    setReplyTo(null);
  }

  function backOneReplyLevel() {
    setReplyPath((path) => path.slice(0, -1));
  }

  function startEdit(comment: Comment) {
    // Sticker comments are delete-only.
    if (hasStickerToken(comment.body)) return;
    setEditingId(comment.id);
    setEditBody(comment.body);
    setReplyTo(null);
  }

  function commitName() {
    saveGuestName(nameDraft);
    setEditingName(false);
  }

  function cancelNameChange() {
    setNameDraft(name);
    setEditingName(false);
  }

  async function submitComment(overrideBody?: string) {
    const trimmed = (overrideBody ?? body).trim();
    if (trimmed.length < 3) {
      showFeedback("error", "Empty comment", "Write a real comment first.");
      return;
    }
    if (!deviceId) {
      showFeedback("error", "Hold on", "Your browser is still getting ready. Try again in a second.");
      return;
    }
    const finalName = name || saveGuestName();
    setEditingName(false);
    setCommentBusyId("new");
    try {
      const created = await engagementApi.createComment(slug, {
        body: trimmed,
        authorName: finalName,
        parentId: replyTo,
        deviceId,
      });
      const next: Comment = { ...created, mine: true, replies: [] };
      if (replyTo) {
        setComments((prev) => addReply(prev, replyTo, next));
      } else {
        setComments((prev) => [next, ...prev]);
      }
      setBody("");
      setReplyTo(null);
      void refreshCommentCounts();
    } catch (err) {
      showFeedback("error", "Comment not posted", err instanceof Error ? err.message : "Could not post your comment.");
    } finally {
      setCommentBusyId(null);
    }
  }

  function postStickerNow(token: string) {
    const merged = `${body.trim()} ${token}`.trim();
    setBody(merged);
    void submitComment(merged);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitComment();
  }

  async function saveEdit(id: string) {
    const trimmed = editBody.trim();
    if (trimmed.length < 3) {
      showFeedback("error", "Empty comment", "Write a real comment first.");
      return;
    }
    setCommentBusyId(id);
    try {
      const updated = await engagementApi.updateComment(id, { body: trimmed, deviceId });
      setComments((prev) =>
        updateCommentTree(prev, id, { ...updated, mine: true, status: "approved" }),
      );
      setEditingId(null);
      setEditBody("");
      showFeedback("success", "Edit saved", "Your comment was updated and is still live.");
    } catch (err) {
      showFeedback("error", "Edit not saved", err instanceof Error ? err.message : "Could not edit your comment.");
    } finally {
      setCommentBusyId(null);
    }
  }

  function requestDelete(comment: Comment) {
    setDeleteTarget({ id: comment.id, authorName: comment.authorName });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setCommentBusyId(id);
    try {
      await engagementApi.deleteComment(id, deviceId);
      setComments((prev) => removeCommentTree(prev, id));
      setDeleteTarget(null);
      void refreshCommentCounts();
      showFeedback("success", "Comment deleted", "Your comment has been removed.");
    } catch (err) {
      showFeedback("error", "Delete failed", err instanceof Error ? err.message : "Could not delete your comment.");
    } finally {
      setCommentBusyId(null);
    }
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
          <span>{formatCount(likesCount)}</span>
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
          <span>Share</span>
        </button>

        {canNativeShare ? (
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="More share options"
            title="More share options"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-50 text-zinc-700 transition hover:bg-[#0B0B0B] hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
        ) : null}

        <div className="ml-auto inline-flex items-center gap-1.5 text-sm text-zinc-500">
          <IconEye />
          <span>{formatCount(viewsCount)} views</span>
        </div>
      </div>
      <section className="mt-6 rounded-2xl border border-black/8 bg-white p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C99700]">Comments</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-zinc-950">
              {totalComments === 0 ? "Join the conversation" : `${totalComments} comment${totalComments === 1 ? "" : "s"}`}
            </h2>
            {commentsLoading && <p className="mt-1 text-xs font-semibold text-[#8A6508]">Refreshing comments…</p>}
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

        {commentsLoading ? (
          <div className="mt-4 space-y-2">
            <div className="h-16 animate-pulse rounded-xl bg-zinc-100" />
            <div className="h-16 animate-pulse rounded-xl bg-zinc-100" />
          </div>
        ) : preview.length === 0 ? (
          <p className="mt-4 text-sm leading-6 text-zinc-600">No comments yet. Be the first to share your take.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {preview.map((c) => (
              <article key={c.id} className="rounded-xl bg-zinc-50 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-zinc-900">{c.authorName}</p>
                  <p className="text-xs text-zinc-500">{formatDate(c.createdAt)}</p>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-zinc-700">{commentPreview(c.body)}</p>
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

            <div className="relative min-h-0 flex-1">
              <div className="h-full overscroll-contain overflow-y-auto px-4 py-4 sm:px-5">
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
                <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-6 py-10 text-center">
                  <p className="text-base font-bold text-zinc-900">No comments yet</p>
                  <p className="mt-1 text-sm text-zinc-500">Be the first to share your take on this gist.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleRoots.map((c) => (
                    <CommentItem
                      key={c.id}
                      comment={c}
                      onReply={startReply}
                      onViewReplies={openReplies}
                      liked={!!likedComments[c.id]}
                      likeCount={likedComments[c.id] ? 1 : 0}
                      onToggleLike={toggleCommentLike}
                      mine={!!c.mine}
                      onEdit={startEdit}
                      onDelete={requestDelete}
                      editingId={editingId}
                      editValue={editBody}
                      onEditChange={setEditBody}
                      onSaveEdit={(id) => void saveEdit(id)}
                      onCancelEdit={() => setEditingId(null)}
                      busyId={commentBusyId}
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

              {activeReplyParent && (
                <div className="absolute inset-0 z-10 flex flex-col bg-white">
                  <div className="flex shrink-0 items-center gap-3 border-b border-black/8 px-4 py-3">
                    <button
                      type="button"
                      onClick={backOneReplyLevel}
                      aria-label="Back"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200"
                    >
                      <span className="-rotate-90 inline-flex">
                        <IconChevron open={false} />
                      </span>
                    </button>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C99700]">
                        Replies {replyPath.length > 1 ? `· level ${replyPath.length}` : ""}
                      </p>
                      <p className="truncate text-sm font-bold text-zinc-900">
                        to {activeReplyParent.authorName}&apos;s comment
                      </p>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                    <p className="mb-3 max-h-24 overflow-hidden rounded-xl bg-[#FFF7E0] p-3 text-sm leading-6 text-[#6B4E05]">
                      {commentPreview(activeReplyParent.body)}
                    </p>
                    <div className="space-y-2.5">
                      {(activeReplyParent.replies || []).map((r) => (
                        <CommentItem
                          key={r.id}
                          comment={r}
                          onReply={startReply}
                          onViewReplies={openReplies}
                          liked={!!likedComments[r.id]}
                          likeCount={likedComments[r.id] ? 1 : 0}
                          onToggleLike={toggleCommentLike}
                          mine={!!r.mine}
                          onEdit={startEdit}
                          onDelete={requestDelete}
                          editingId={editingId}
                          editValue={editBody}
                          onEditChange={setEditBody}
                          onSaveEdit={(id) => void saveEdit(id)}
                          onCancelEdit={() => setEditingId(null)}
                          busyId={commentBusyId}
                        />
                      ))}
                    </div>
                  </div>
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
                      <label htmlFor="modal-comment-name" className="mb-1.5 block text-xs font-bold text-zinc-700">
                        Name (optional)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          id="modal-comment-name"
                          value={nameDraft}
                          onChange={(e) => setNameDraft(e.target.value)}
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
                          className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#C99700]"
                        />
                        <button
                          type="button"
                          onClick={commitName}
                          className="rounded-full bg-[#C99700] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#B38600]"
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
                        onClick={() => {
                          setNameDraft(name);
                          setEditingName(true);
                        }}
                        className="shrink-0 text-xs font-bold text-[#A86F00] hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <EmojiPickerButton
                      value={body}
                      onChange={setBody}
                      textareaRef={textareaRef}
                      variant="bar"
                      onStickerTap={postStickerNow}
                    />
                    <label htmlFor="modal-comment-body" className="sr-only">Comment</label>
                    <textarea
                      ref={textareaRef}
                      id="modal-comment-body"
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (body.trim() && commentBusyId !== "new") {
                            void submitComment();
                          }
                        }
                      }}
                      placeholder={replyTo ? `Reply to ${replyingToName || "this comment"}...` : "Drop your gist..."}
                      rows={1}
                      maxLength={COMMENT_MAX_LENGTH}
                      className="h-10 min-h-10 max-h-24 flex-1 resize-none rounded-[20px] border border-black/10 bg-zinc-50 px-4 py-2 text-sm leading-5 outline-none transition focus:border-[#C99700] focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={commentBusyId === "new" || !body.trim()}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#C99700] px-4 text-sm font-semibold text-white transition hover:bg-[#B38600] disabled:opacity-50"
                    >
                      {commentBusyId === "new" ? "…" : replyTo ? "Reply" : "Post"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={title}
        url={url}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center px-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-comment-title"
          aria-describedby="delete-comment-copy"
        >
          <button
            type="button"
            aria-label="Cancel delete"
            onClick={() => setDeleteTarget(null)}
            className="absolute inset-0 bg-black/55"
          />
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <IconTrash />
            </div>
            <h3 id="delete-comment-title" className="mt-4 text-center text-lg font-black tracking-tight text-zinc-950">
              Delete this comment?
            </h3>
            <p id="delete-comment-copy" className="mt-2 text-center text-sm leading-6 text-zinc-500">
              Your comment from <span className="font-semibold text-zinc-700">{deleteTarget.authorName}</span> will be
              removed. This cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Keep it
              </button>
              <button
                type="button"
                disabled={commentBusyId === deleteTarget.id}
                onClick={() => void confirmDelete()}
                className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {commentBusyId === deleteTarget.id ? "Deleting…" : "Delete comment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center px-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="feedback-title"
          aria-describedby="feedback-message"
        >
          <button
            type="button"
            aria-label="Close message"
            onClick={() => setFeedback(null)}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                feedback.kind === "error"
                  ? "bg-red-50 text-red-600"
                  : "bg-[#FFF4D6] text-[#8A6508]"
              }`}
            >
              <IconAlert />
            </div>
            <h3 id="feedback-title" className="mt-4 text-center text-lg font-black tracking-tight text-zinc-950">
              {feedback.title}
            </h3>
            <p id="feedback-message" className="mt-2 text-center text-sm leading-6 text-zinc-500">
              {feedback.message}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => setFeedback(null)}
              className={`mt-6 w-full rounded-full px-4 py-3 text-sm font-bold text-white transition ${
                feedback.kind === "error" ? "bg-red-600 hover:bg-red-700" : "bg-[#C99700] hover:bg-[#B38600]"
              }`}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  onReply,
  onViewReplies,
  liked,
  likeCount,
  onToggleLike,
  mine,
  onEdit,
  onDelete,
  editingId,
  editValue,
  onEditChange,
  onSaveEdit,
  onCancelEdit,
  busyId,
}: {
  comment: Comment;
  onReply: (id: string) => void;
  onViewReplies: (comment: Comment) => void;
  liked: boolean;
  likeCount: number;
  onToggleLike: (id: string) => void;
  mine: boolean;
  onEdit: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  editingId: string | null;
  editValue: string;
  onEditChange: (value: string) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  busyId: string | null;
}) {
  const replies = comment.replies || [];
  const replyCount = countComments(replies);
  const editing = editingId === comment.id;
  const busy = busyId === comment.id;
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const tone = avatarTone(comment.authorName || "Reader");
  return (
    <div>
      <article className="flex gap-3 rounded-2xl bg-white px-3 py-3 ring-1 ring-black/5 sm:px-4">
        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
          {comment.authorName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-zinc-950">{comment.authorName}</p>
              {mine && (
                <span className="rounded-full bg-[#C99700]/12 px-2 py-0.5 text-[9px] font-black uppercase text-[#8A6508]">
                  You
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">{formatDate(comment.createdAt)}</p>
          </div>

          {editing ? (
            <div className="mt-2">
              <div className="relative">
                <textarea
                  ref={editTextareaRef}
                  value={editValue}
                  onChange={(e) => onEditChange(e.target.value)}
                  rows={3}
                  maxLength={COMMENT_MAX_LENGTH}
                  className="w-full resize-none rounded-xl border border-black/10 bg-white px-3 py-2 pr-11 text-sm outline-none focus:border-[#C99700]"
                />
                <div className="absolute bottom-2 right-2">
                  <EmojiPickerButton value={editValue} onChange={onEditChange} textareaRef={editTextareaRef} />
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSaveEdit(comment.id)}
                  className="rounded-full bg-[#C99700] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  {busy ? "Saving…" : "Save edit"}
                </button>
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-bold text-zinc-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <CommentBody text={comment.body} />
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-zinc-500">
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
            {mine && !editing && (
              <>
                {!hasStickerToken(comment.body) && (
                  <button
                    type="button"
                    onClick={() => onEdit(comment)}
                    className="text-[#8A6508] hover:underline"
                  >
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDelete(comment)}
                  className="text-red-600 hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </article>

      {replyCount > 0 && (
        <button
          type="button"
          onClick={() => onViewReplies(comment)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFF7E0] px-3 py-1.5 text-[11px] font-bold text-[#7A5905] transition hover:bg-[#FFEFCC]"
        >
          <IconChevron open={false} />
          View {replyCount} {replyCount === 1 ? "reply" : "replies"}
        </button>
      )}
    </div>
  );
}
