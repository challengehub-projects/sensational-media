"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  getAdminToken,
  setAdminToken,
  type AdminCategory,
  type AdminPost,
  type PendingComment,
  type PostPayload,
  type Subscriber,
} from "@/lib/admin-api";
import { CATEGORY_LABELS, categoryLabel, formatDate } from "@/lib/utils";
import type { Category } from "@/lib/types";

type Tab = "compose" | "posts" | "drafts" | "categories" | "comments" | "subscribers" | "push";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];
const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80";

type PendingImage = { file: File; preview: string };

type FormState = {
  title: string;
  category: string;
  story: string;
  coverImage: string;
  gallery: { url: string; alt: string }[];
  tags: string;
  author: string;
  status: "draft" | "published";
  commentMode: "open" | "locked" | "off";
  pinnedHero: boolean;
};

const EMPTY_FORM: FormState = {
  title: "",
  category: "entertainment",
  story: "",
  coverImage: DEFAULT_COVER,
  gallery: [],
  tags: "",
  author: "DE SENSATIONAL MEDIA",
  status: "published",
  commentMode: "open",
  pinnedHero: false,
};

const inputClass =
  "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition focus:border-[#C99700] focus:ring-2 focus:ring-[#C99700]/15";
const btnPrimary =
  "inline-flex items-center justify-center rounded-full bg-[#C99700] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A67F00] disabled:opacity-50";
const btnGhost =
  "inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-[#C99700] hover:text-[#A67F00] disabled:opacity-50";

function message(err: unknown) {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Something went wrong";
}

type Toast = { id: number; kind: "success" | "error" | "info"; message: string };

function ToastStack({ items, onDismiss }: { items: Toast[]; onDismiss: (id: number) => void }) {
  if (!items.length) return null;
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(92vw,24rem)] flex-col gap-2">
      {items.map((t) => {
        const tone =
          t.kind === "success"
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : t.kind === "error"
              ? "border-red-300 bg-red-50 text-red-900"
              : "border-amber-300 bg-amber-50 text-amber-900";
        const icon = t.kind === "success" ? "✓" : t.kind === "error" ? "!" : "i";
        const iconTone =
          t.kind === "success"
            ? "bg-emerald-600 text-white"
            : t.kind === "error"
              ? "bg-red-600 text-white"
              : "bg-amber-600 text-white";
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg ${tone}`}
          >
            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${iconTone}`}>
              {icon}
            </span>
            <p className="flex-1 text-sm font-semibold leading-6">{t.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="shrink-0 rounded-full px-2 text-lg leading-none text-current opacity-50 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

function ConfirmDialog({
  request,
  busy,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!request) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-copy">
      <button type="button" aria-label="Cancel" onClick={onCancel} className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl font-black text-red-600">!</div>
        <h3 id="admin-confirm-title" className="mt-4 text-center text-xl font-black tracking-tight text-zinc-950">{request.title}</h3>
        <p id="admin-confirm-copy" className="mt-2 text-center text-sm leading-6 text-zinc-500">{request.message}</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 rounded-full border border-black/10 bg-white px-4 py-3 text-sm font-bold text-zinc-700 transition hover:bg-zinc-50">Cancel</button>
          <button type="button" disabled={busy} onClick={onConfirm} className="flex-1 rounded-full bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50">
            {busy ? "Working…" : request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function isCloudinaryUrl(url: string) {
  return url.includes("res.cloudinary.com/") && url.includes("/image/upload/");
}

let nextToastId = 1;

function buildPayload(form: FormState, status: FormState["status"]): PostPayload {
  const paragraphs = form.story
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const first = paragraphs[0] || form.title;
  const words = form.story.trim().split(/\s+/).filter(Boolean).length;

  return {
    title: form.title.trim(),
    excerpt: first.length > 180 ? `${first.slice(0, 177)}...` : first,
    body: paragraphs.length ? paragraphs : [form.title.trim()],
    category: form.category as PostPayload["category"],
    status,
    commentMode: form.commentMode,
    pinnedHero: form.pinnedHero,
    coverImage: form.coverImage.trim() || DEFAULT_COVER,
    gallery: form.gallery,
    tags: form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    readTimeMin: Math.max(1, Math.ceil(words / 200)),
    author: form.author.trim() || "DE SENSATIONAL MEDIA",
  };
}

export function AdminDashboard() {
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("compose");
  const [email, setEmail] = useState("admin@sensationalmedia.ng");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [comments, setComments] = useState<PendingComment[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState("");
  const [cache, setCache] = useState<Record<string, number> | null>(null);
  const [push, setPush] = useState({ title: "", body: "", url: "" });

  const categoryOptions = (categories.length
    ? categories.map((c) => ({ slug: c.slug, label: c.label }))
    : CATEGORIES.map((slug) => ({ slug, label: CATEGORY_LABELS[slug] }))
  );
  const [seconds, setSeconds] = useState(30);
  const [timerStarted, setTimerStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [postFilter, setPostFilter] = useState<"all" | "published" | "draft">("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const pushToast = useCallback((kind: Toast["kind"], text: string) => {
    const id = nextToastId++;
    setToasts((list) => [...list, { id, kind, message: text }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 5500);
  }, []);

  const notify = useCallback(
    (text: string, kind: Toast["kind"] = "success") => {
      setNotice(text);
      setError("");
      pushToast(kind, text);
    },
    [pushToast],
  );

  const flag = useCallback(
    (err: unknown) => {
      const raw = message(err);
      const lower = raw.toLowerCase();
      const text =
        lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("load failed")
          ? "Can't connect to the server right now. Please try again in a moment."
          : lower.includes("taking too long") || lower.includes("waking up")
            ? "The server is waking up. Please try again in a moment."
            : raw;
      setError(text);
      setNotice("");
      pushToast("error", text);
    },
    [pushToast],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const queueDelete = useCallback((url: string) => {
    if (!isCloudinaryUrl(url)) return;
    setPendingDeletes((list) => (list.includes(url) ? list : [...list, url]));
  }, []);

  const flushDeletes = useCallback(async () => {
    if (!pendingDeletes.length) return { deleted: 0, failed: 0 };
    const results = await Promise.allSettled(pendingDeletes.map((url) => adminApi.deleteImage(url)));
    const failedUrls = pendingDeletes.filter((_, i) => results[i]?.status === "rejected");
    setPendingDeletes(failedUrls);
    return { deleted: results.length - failedUrls.length, failed: failedUrls.length };
  }, [pendingDeletes]);

  const removeImages = useCallback(async (urls: string[]) => {
    const clean = Array.from(new Set(urls.filter(isCloudinaryUrl)));
    if (!clean.length) return 0;
    const results = await Promise.allSettled(clean.map((url) => adminApi.deleteImage(url)));
    return results.filter((r) => r.status === "fulfilled").length;
  }, []);

  function askConfirm(request: ConfirmRequest) {
    setConfirmRequest(request);
  }

  async function runConfirm() {
    if (!confirmRequest || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirmRequest.onConfirm();
    } finally {
      setConfirmRequest(null);
      setConfirmBusy(false);
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [postData, commentData, subData, cacheData, catData] = await Promise.all([
        adminApi.listPosts(),
        adminApi.listPendingComments(),
        adminApi.listSubscribers(),
        adminApi.cacheStats(),
        adminApi.listCategories().catch(() => ({ items: [] as AdminCategory[] })),
      ]);
      setPosts(postData.items);
      setComments(commentData.items);
      setSubscribers(subData.items);
      setCache(cacheData);
      if (catData.items.length) setCategories(catData.items);
    } catch (err) {
      flag(err);
    } finally {
      setLoading(false);
    }
  }, [flag]);

  useEffect(() => {
    queueMicrotask(() => {
      setSession(getAdminToken());
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    queueMicrotask(() => {
      void load();
    });
  }, [session, load]);

  useEffect(() => {
    if (!timerStarted) return;
    const id = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerStarted]);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminApi.login(email, password);
      setAdminToken(result.token);
      setSession(result.token);
      notify("Welcome back. You’re in the admin studio.");
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    setAdminToken(null);
    setSession(null);
    notify("Logged out.", "info");
  }

  function clearPendingImages() {
    pendingImages.forEach((p) => URL.revokeObjectURL(p.preview));
    setPendingImages([]);
  }

  function resetForm() {
    clearPendingImages();
    setPendingDeletes([]);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setSeconds(30);
    setTimerStarted(false);
  }

  function selectImages(files: FileList | null) {
    if (!files?.length) return;
    clearPendingImages();
    setPendingImages(
      Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) })),
    );
    notify("Preview the images first, then choose Upload as cover or Add to gallery.", "info");
  }

  function removePending(index: number) {
    setPendingImages((list) => {
      const item = list[index];
      if (item) URL.revokeObjectURL(item.preview);
      return list.filter((_, i) => i !== index);
    });
  }

  async function uploadPending(mode: "cover" | "gallery") {
    if (!pendingImages.length) return;
    setBusy(true);
    setError("");
    try {
      const urls = await adminApi.uploadImages(pendingImages.map((p) => p.file));
      if (mode === "cover") {
        if (isCloudinaryUrl(form.coverImage) && !form.gallery.some((g) => g.url === form.coverImage)) {
          queueDelete(form.coverImage);
        }
        setForm((f) => ({ ...f, coverImage: urls[0] }));
        notify("Cover image updated. The old cover will be removed when you save.", "info");
      } else {
        setForm((f) => ({
          ...f,
          gallery: [
            ...f.gallery,
            ...urls.map((url, i) => ({
              url,
              alt: pendingImages[i]?.file.name.replace(/\.[^.]+$/, "") || "Gallery image",
            })),
          ],
        }));
        notify(`${urls.length} image${urls.length === 1 ? "" : "s"} added to the gallery.`);
      }
      clearPendingImages();
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  function setGalleryCover(url: string) {
    if (form.coverImage === url) return;
    if (isCloudinaryUrl(form.coverImage) && !form.gallery.some((g) => g.url === form.coverImage)) {
      queueDelete(form.coverImage);
    }
    setForm((f) => ({ ...f, coverImage: url }));
    notify("Gallery image is now the cover. The old cover will be removed when you save.", "info");
  }

  function removeGallery(item: { url: string; alt: string }) {
    askConfirm({
      title: "Remove this image?",
      message: `“${item.alt || "This image"}” will leave the gallery. If it is on Cloudinary, it will be deleted when you save.`,
      confirmLabel: "Remove image",
      onConfirm: () => {
        queueDelete(item.url);
        setForm((f) => {
          const gallery = f.gallery.filter((g) => g.url !== item.url);
          return {
            ...f,
            gallery,
            coverImage: f.coverImage === item.url ? gallery[0]?.url || DEFAULT_COVER : f.coverImage,
          };
        });
        notify("Image removed. It will be deleted from Cloudinary when you save.", "info");
      },
    });
  }

  async function save(status: FormState["status"]) {
    if (!form.title.trim() || !form.story.trim()) {
      flag("Add a title and a short story — that’s all you need.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = buildPayload(form, status);
      if (editingId) {
        await adminApi.updatePost(editingId, payload);
      } else {
        await adminApi.createPost(payload);
      }
      const cleanup = await flushDeletes();
      const base = editingId
        ? "Post updated."
        : status === "published"
          ? "Published. Your gist is live!"
          : "Draft saved. Find it in the Drafts tab.";
      const cleanupNote = cleanup.failed
        ? ` ${cleanup.failed} old image(s) could not be removed — check the Cloudinary secret.`
        : cleanup.deleted
          ? ` Removed ${cleanup.deleted} old image${cleanup.deleted === 1 ? "" : "s"} from Cloudinary.`
          : "";
      resetForm();
      await load();
      notify(base + cleanupNote, cleanup.failed ? "info" : "success");
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  function editPost(post: AdminPost) {
    clearPendingImages();
    setPendingDeletes([]);
    setForm({
      title: post.title,
      category: post.category,
      story: post.body.join("\n\n"),
      coverImage: post.coverImage,
      gallery: post.gallery ?? [],
      tags: post.tags.join(", "),
      author: post.author,
      status: post.status,
      commentMode: post.commentMode,
      pinnedHero: post.pinnedHero,
    });
    setEditingId(post.id);
    setTab("compose");
    setSeconds(30);
    setTimerStarted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(post: AdminPost) {
    try {
      const next = post.status === "published" ? "draft" : "published";
      await adminApi.updatePost(post.id, { status: next });
      await load();
      notify(next === "published" ? "Post published. It’s live on the site." : "Moved back to Drafts.", "info");
    } catch (err) {
      flag(err);
    }
  }

  async function publishDraft(post: AdminPost) {
    try {
      await adminApi.updatePost(post.id, { status: "published" });
      await load();
      notify("Draft published. It’s live on the site!");
    } catch (err) {
      flag(err);
    }
  }

  async function togglePin(post: AdminPost) {
    try {
      await adminApi.updatePost(post.id, { pinnedHero: !post.pinnedHero });
      await load();
      notify(post.pinnedHero ? "Hero pin removed." : "Pinned as hero.", "info");
    } catch (err) {
      flag(err);
    }
  }

  function removePost(post: AdminPost) {
    askConfirm({
      title: "Delete this post?",
      message: `“${post.title}” and its images will be removed. This cannot be undone.`,
      confirmLabel: "Delete post",
      onConfirm: async () => {
        try {
          await adminApi.deletePost(post.id);
          const removed = await removeImages([post.coverImage, ...(post.gallery ?? []).map((g) => g.url)]);
          if (editingId === post.id) resetForm();
          await load();
          notify(
            `Post deleted.${removed ? ` ${removed} Cloudinary image${removed === 1 ? "" : "s"} removed.` : ""}`,
            "info",
          );
        } catch (err) {
          flag(err);
        }
      },
    });
  }



  function removeComment(id: string) {
    askConfirm({
      title: "Delete this comment?",
      message: "The comment will be removed permanently.",
      confirmLabel: "Delete comment",
      onConfirm: async () => {
        try {
          await adminApi.deleteComment(id);
          await load();
          notify("Comment deleted.", "info");
        } catch (err) {
          flag(err);
        }
      },
    });
  }

  async function sendPush(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminApi.sendPush(push.title, push.body, push.url || undefined);
      notify(`Push sent: ${result.successCount} delivered, ${result.failureCount} failed.`);
      setPush({ title: "", body: "", url: "" });
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  async function clearCache() {
    try {
      await adminApi.clearCache();
      await load();
      notify("Cache cleared. Fresh data loaded.");
    } catch (err) {
      flag(err);
    }
  }

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    const label = newCategory.trim();
    if (!label) return flag("Type a category name first.");
    setBusy(true);
    setError("");
    try {
      await adminApi.createCategory({ label });
      setNewCategory("");
      await load();
      notify("Category added.");
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  async function saveCategoryEdit(cat: AdminCategory) {
    const label = editingCategoryLabel.trim();
    if (!label) return flag("Category name cannot be empty.");
    setBusy(true);
    setError("");
    try {
      await adminApi.updateCategory(cat.id, { label });
      setEditingCategoryId(null);
      setEditingCategoryLabel("");
      await load();
      notify("Category updated.");
    } catch (err) {
      flag(err);
    } finally {
      setBusy(false);
    }
  }

  const visiblePosts = postFilter === "all" ? posts : posts.filter((p) => p.status === postFilter);
  const draftPosts = posts.filter((p) => p.status === "draft");
  const lastPublished = posts
    .filter((p) => p.status === "published")
    .sort((a, b) => +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0))[0];

  if (!ready) {
    return <main className="mx-auto max-w-6xl px-4 py-16 text-center text-zinc-500">Loading admin studio…</main>;
  }

  if (!session) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-8 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E11D2A]">DE SENSATIONAL MEDIA</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-zinc-950">Admin studio</h1>
          <p className="mt-2 text-sm text-zinc-600">Sign in to publish gist, moderate comments and run broadcasts.</p>

          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <form onSubmit={onLogin} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Email</span>
              <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Password</span>
              <input
                className={inputClass}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
              />
            </label>
            <button className={`${btnPrimary} w-full`} disabled={busy}>
              {busy ? "Signing in…" : "Enter studio"}
            </button>
          </form>
          <p className="mt-5 text-xs leading-5 text-zinc-400">
            Credentials are set in the backend <code>ADMIN_EMAIL</code> / <code>ADMIN_PASSWORD</code> env vars.
            If login is slow, the Render backend is likely waking from sleep — retry in a few seconds.
          </p>
        </div>
        <ToastStack items={toasts} onDismiss={dismissToast} />
      </main>
    );
  }

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "compose", label: "Quick Post" },
    { id: "posts", label: "Posts", badge: posts.length },
    { id: "drafts", label: "Drafts", badge: draftPosts.length },
    { id: "categories", label: "Categories", badge: categories.length || undefined },
    { id: "comments", label: "Comments", badge: comments.length },
    { id: "subscribers", label: "Subscribers", badge: subscribers.length },
    { id: "push", label: "Push" },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <ToastStack items={toasts} onDismiss={dismissToast} />
      <ConfirmDialog
        request={confirmRequest}
        busy={confirmBusy}
        onCancel={() => setConfirmRequest(null)}
        onConfirm={() => void runConfirm()}
      />
      <section className="overflow-hidden rounded-3xl bg-[#0B0B0B] px-5 py-6 text-white sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#F3D58A]">DE SENSATIONAL MEDIA</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Admin studio</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-300">
              Fill the gist, tap publish. Everything here writes straight to the Neon database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cache && (
              <button
                onClick={clearCache}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#C99700]"
                title="Clear server cache"
              >
                Cache: {cache.keys ?? 0} keys · clear
              </button>
            )}
            <button
              onClick={() => {
                void load();
              }}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#C99700]"
            >
              Refresh
            </button>
            <button
              onClick={logout}
              className="rounded-full bg-[#E11D2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8121D]"
            >
              Log out
            </button>
          </div>
        </div>

        <nav className="mt-7 flex flex-wrap gap-2" aria-label="Admin sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.id ? "bg-[#C99700] text-white" : "bg-white/8 text-zinc-300 hover:bg-white/15"
              }`}
            >
              {t.label}
              {typeof t.badge === "number" && (
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] ${tab === t.id ? "bg-black/20" : "bg-white/10"}`}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </section>

      {(error || notice) && (
        <div className="mt-5 space-y-2">
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
        </div>
      )}

      {tab === "compose" && (
        <section className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="min-w-0 rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">30-second quick post</p>
                <h2 className="mt-1.5 text-2xl font-black tracking-tight text-zinc-950">
                  {editingId ? "Edit gist" : "Drop a new gist"}
                </h2>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-zinc-50 px-3 py-1.5">
                <span className="text-xs font-bold text-zinc-700">⚡ {seconds}s</span>
                <span className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-200">
                  <span
                    className="block h-full rounded-full bg-[#C99700] transition-all"
                    style={{ width: `${(seconds / 30) * 100}%` }}
                  />
                </span>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#B8860B] hover:underline"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Headline</span>
                <input
                  className={inputClass}
                  placeholder="What happened?"
                  value={form.title}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, title: e.target.value }));
                    if (!timerStarted) setTimerStarted(true);
                  }}
                />
              </label>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="block text-sm font-semibold text-zinc-800">Category</span>
                  <button
                    type="button"
                    onClick={() => setTab("categories")}
                    className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-[#C99700] hover:text-[#A86F00]"
                  >
                    + Add / Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {categoryOptions.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, category: c.slug }))}
                      className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                        form.category === c.slug
                          ? "bg-[#0B0B0B] text-white"
                          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-zinc-800">
                  Story <span className="font-normal text-zinc-400">(blank line = new paragraph)</span>
                </span>
                <textarea
                  className={`${inputClass} min-h-40 resize-y`}
                  placeholder="Write the gist in plain words..."
                  value={form.story}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, story: e.target.value }));
                    if (!timerStarted) setTimerStarted(true);
                  }}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Tags</span>
                  <input
                    className={inputClass}
                    placeholder="gist, campus, trending"
                    value={form.tags}
                    onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Author</span>
                  <input
                    className={inputClass}
                    value={form.author}
                    onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                  />
                </label>
              </div>

              <details open className="rounded-2xl border border-black/8 bg-zinc-50 p-4">
                <summary className="cursor-pointer text-sm font-semibold text-zinc-800">
                  Cover image, gallery & options
                </summary>
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-zinc-600">
                      Choose image(s) — preview first, nothing uploads until you confirm.
                    </p>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => selectImages(e.target.files)}
                      className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#C99700] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                    />
                  </div>

                  {pendingImages.length > 0 && (
                    <div className="rounded-2xl border border-[#C99700]/30 bg-white p-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#A67F00]">
                        {pendingImages.length} image{pendingImages.length === 1 ? "" : "s"} ready — check before uploading
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {pendingImages.map((item, index) => (
                          <div key={item.preview} className="group relative">
                            <div
                              className="aspect-square rounded-xl bg-cover bg-center"
                              style={{ backgroundImage: `url(${item.preview})` }}
                              title={item.file.name}
                            />
                            <button
                              type="button"
                              onClick={() => removePending(index)}
                              className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-0.5 text-xs font-bold text-white"
                              aria-label={`Remove ${item.file.name}`}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={btnPrimary}
                          disabled={busy}
                          onClick={() => void uploadPending("cover")}
                        >
                          Upload as cover
                        </button>
                        <button
                          type="button"
                          className={btnGhost}
                          disabled={busy}
                          onClick={() => void uploadPending("gallery")}
                        >
                          Add to gallery
                        </button>
                        <button type="button" className={btnGhost} onClick={clearPendingImages} disabled={busy}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-zinc-600">Or paste a cover image URL</span>
                    <input
                      className={inputClass}
                      placeholder="https://..."
                      value={form.coverImage}
                      onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                    />
                  </label>

                  <div>
                    <p className="mb-1 text-xs font-semibold text-zinc-600">
                      Saved gallery ({form.gallery.length})
                    </p>
                    <p className="mb-2 text-[11px] text-zinc-400">
                      Tap <strong>Cover</strong> to make it the main image. Tap × to remove it.
                    </p>
                    {form.gallery.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-black/15 px-4 py-5 text-center">
                        <p className="text-sm font-semibold text-zinc-500">No gallery images yet</p>
                        <p className="mt-1 text-xs text-zinc-400">Select images above, then tap “Add to gallery”.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {form.gallery.map((item) => {
                          const isCover = form.coverImage === item.url;
                          return (
                            <div
                              key={item.url}
                              className={`relative rounded-xl border-2 p-1 ${
                                isCover ? "border-[#C99700] bg-[#FFF9E8]" : "border-transparent"
                              }`}
                            >
                              <div
                                className="aspect-square rounded-lg bg-cover bg-center"
                                style={{ backgroundImage: `url(${item.url})` }}
                                title={item.alt}
                              />
                              {isCover && (
                                <span className="absolute left-2 top-2 rounded-full bg-[#C99700] px-2 py-0.5 text-[9px] font-black uppercase text-white">
                                  Cover
                                </span>
                              )}
                              <div className="mt-1 flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => setGalleryCover(item.url)}
                                  disabled={isCover}
                                  className="flex-1 rounded-lg bg-[#0B0B0B] px-1 py-1 text-[10px] font-bold text-white disabled:opacity-40"
                                >
                                  {isCover ? "Current" : "Make cover"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeGallery(item)}
                                  className="rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 hover:bg-red-100"
                                  aria-label={`Remove ${item.alt || "image"}`}
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {pendingDeletes.length > 0 && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                        {pendingDeletes.length} old image{pendingDeletes.length === 1 ? "" : "s"} will be deleted from
                        Cloudinary when you save.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-sm text-zinc-700">
                      <input
                        type="checkbox"
                        checked={form.pinnedHero}
                        onChange={(e) => setForm((f) => ({ ...f, pinnedHero: e.target.checked }))}
                      />
                      Pin as hero
                    </label>
                    <label className="flex items-center gap-2 text-sm text-zinc-700">
                      Comments
                      <select
                        className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm"
                        value={form.commentMode}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, commentMode: e.target.value as FormState["commentMode"] }))
                        }
                      >
                        <option value="open">Open</option>
                        <option value="locked">Locked</option>
                        <option value="off">Off</option>
                      </select>
                    </label>
                  </div>
                </div>
              </details>

              <div className="flex flex-wrap gap-3 border-t border-black/8 pt-5">
                <button className={btnPrimary} disabled={busy} onClick={() => void save("published")}>
                  {busy ? "Working…" : editingId ? "Update & publish" : "Publish now"}
                </button>
                <button className={btnGhost} disabled={busy} onClick={() => void save("draft")}>
                  Save draft
                </button>
                {editingId && (
                  <button className={btnGhost} onClick={resetForm}>
                    Cancel edit
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="min-w-0 space-y-5">
            <div className="overflow-hidden rounded-3xl border border-black/10 bg-white">
              <div
                className="aspect-[16/10] bg-zinc-100 bg-cover bg-center"
                style={{ backgroundImage: `url(${form.coverImage || DEFAULT_COVER})` }}
              />
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E11D2A]">
                  {categoryLabel(form.category as Category)}
                </p>
                <h3 className="mt-2 text-lg font-bold leading-6 text-zinc-950">{form.title || "Your headline appears here"}</h3>
                <p className="mt-2 line-clamp-4 text-sm leading-6 text-zinc-600">
                  {form.story || "Write the gist and the preview will show up here."}
                </p>
                <p className="mt-4 text-xs text-zinc-400">
                  {form.author} · {Math.max(1, Math.ceil(form.story.trim().split(/\s+/).filter(Boolean).length / 200))} min read
                </p>
              </div>
            </div>
            <div className="rounded-3xl border border-[#C99700]/30 bg-[#FFF9E8] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A67F00]">Last published post</p>
              {lastPublished ? (
                <div className="mt-3 flex items-center gap-3">
                  <div
                    className="h-14 w-14 shrink-0 rounded-xl bg-cover bg-center"
                    style={{ backgroundImage: `url(${lastPublished.coverImage})` }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-zinc-900">{lastPublished.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {lastPublished.publishedAt ? formatDate(lastPublished.publishedAt) : "Live"}
                    </p>
                  </div>
                  <button className={btnGhost} onClick={() => editPost(lastPublished)}>
                    Edit
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Nothing live yet. Your first published post will appear here for quick editing.
                </p>
              )}
            </div>
            <div className="rounded-3xl bg-[#0B0B0B] p-6 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F3D58A]">Fast fill</p>
              <ul className="mt-3 space-y-2 text-sm text-zinc-300">
                <li>1. Type the headline</li>
                <li>2. Pick a category</li>
                <li>3. Write 2–3 lines</li>
                <li>4. Tap publish</li>
              </ul>
              <p className="mt-4 text-xs leading-5 text-zinc-500">
                Slug, excerpt, read time and paragraphs are generated automatically.
              </p>
            </div>
          </aside>
        </section>
      )}

      {tab === "posts" && (
        <section className="mt-7 rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black tracking-tight text-zinc-950">Posts</h2>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["all", "All", posts.length],
                  ["published", "Published", posts.filter((p) => p.status === "published").length],
                  ["draft", "Drafts", posts.filter((p) => p.status === "draft").length],
                ] as const
              ).map(([id, label, count]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPostFilter(id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    postFilter === id ? "bg-[#C99700] text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
              {loading && <span className="text-xs text-zinc-400">Loading…</span>}
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {visiblePosts.length === 0 && (
              <p className="text-sm text-zinc-500">
                {postFilter === "draft"
                  ? "No drafts. Use “Save draft” in Quick Post to keep one here."
                  : "No posts here yet. Drop your first gist."}
              </p>
            )}
            {visiblePosts.map((p) => (
              <article key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-black/8 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                        p.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.pinnedHero && (
                      <span className="rounded-full bg-[#C99700]/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[#A67F00]">
                        Hero
                      </span>
                    )}
                    <span className="text-[11px] font-semibold uppercase text-zinc-400">{categoryLabel(p.category as Category)}</span>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-bold text-zinc-900">{p.title}</h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    {p.publishedAt ? formatDate(p.publishedAt) : "Not published"} · {p.views.toLocaleString()} views
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.status === "published" ? (
                    <Link href={`/post/${p.slug}`} className={btnGhost} target="_blank">
                      View
                    </Link>
                  ) : (
                    <span className="inline-flex cursor-not-allowed items-center rounded-full border border-black/10 bg-zinc-50 px-4 py-2 text-sm font-semibold text-zinc-400">
                      Not live
                    </span>
                  )}
                  <button className={btnGhost} onClick={() => editPost(p)}>
                    Edit
                  </button>
                  <button className={btnGhost} onClick={() => void toggleStatus(p)}>
                    {p.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button className={btnGhost} onClick={() => void togglePin(p)}>
                    {p.pinnedHero ? "Unpin" : "Pin"}
                  </button>
                  <button
                    className="inline-flex items-center justify-center rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                    onClick={() => void removePost(p)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "categories" && (
        <section className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Categories</p>
            <h2 className="mt-2 text-xl font-black tracking-tight text-zinc-950">Add a category</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600">
              Add new categories for your posts. You can edit names anytime. Categories can&apos;t be deleted because posts are tied to them.
            </p>
            <form onSubmit={createCategory} className="mt-5 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Category name</span>
                <input
                  className={inputClass}
                  placeholder="e.g. Campus Politics"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
              </label>
              <button className={btnPrimary} disabled={busy} type="submit">
                {busy ? "Saving..." : "Add category"}
              </button>
            </form>
          </div>

          <div className="rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-black tracking-tight text-zinc-950">Existing categories</h2>
              {loading && <span className="text-xs text-zinc-400">Loading…</span>}
            </div>
            <div className="mt-5 space-y-3">
              {categories.length === 0 && (
                <p className="text-sm text-zinc-500">No categories loaded yet.</p>
              )}
              {categories.map((cat) => (
                <article key={cat.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-black/8 p-4">
                  <div className="min-w-0 flex-1">
                    {editingCategoryId === cat.id ? (
                      <input
                        className={inputClass}
                        value={editingCategoryLabel}
                        onChange={(e) => setEditingCategoryLabel(e.target.value)}
                      />
                    ) : (
                      <>
                        <p className="text-sm font-bold text-zinc-900">{cat.label}</p>
                        <p className="mt-1 text-xs text-zinc-500">Slug: {cat.slug}</p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editingCategoryId === cat.id ? (
                      <>
                        <button
                          className="inline-flex items-center justify-center rounded-full bg-[#0B0B0B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
                          type="button"
                          disabled={busy}
                          onClick={() => void saveCategoryEdit(cat)}
                        >
                          Save
                        </button>
                        <button
                          className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
                          type="button"
                          onClick={() => { setEditingCategoryId(null); setEditingCategoryLabel(""); }}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-[#C99700] hover:text-[#A86F00]"
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setEditingCategoryLabel(cat.label);
                        }}
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-zinc-500">
              Tip: renaming only changes the display name. The slug stays the same so existing post links stay stable.
            </p>
          </div>
        </section>
      )}

      {tab === "drafts" && (
        <section className="mt-7 rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-zinc-950">Saved drafts</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Finish them here, then post again with one tap.
              </p>
            </div>
            <button className={btnPrimary} onClick={() => setTab("compose")}>
              + New gist
            </button>
          </div>
          <div className="mt-5 space-y-3">
            {draftPosts.length === 0 && (
              <div className="rounded-2xl border border-dashed border-black/15 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-zinc-500">No drafts waiting</p>
                <p className="mt-1 text-xs text-zinc-400">Use “Save draft” in Quick Post to keep one here.</p>
              </div>
            )}
            {draftPosts.map((p) => (
              <article key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-black/8 p-4">
                <div
                  className="h-16 w-16 shrink-0 rounded-xl bg-cover bg-center"
                  style={{ backgroundImage: `url(${p.coverImage})` }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-700">
                      Draft
                    </span>
                    <span className="text-[11px] font-semibold uppercase text-zinc-400">
                      {CATEGORY_LABELS[p.category]}
                    </span>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-bold text-zinc-900">{p.title}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-zinc-500">{p.excerpt}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className={btnPrimary} onClick={() => void publishDraft(p)}>
                    Publish now
                  </button>
                  <button className={btnGhost} onClick={() => editPost(p)}>
                    Edit
                  </button>
                  <button
                    className="inline-flex items-center rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                    onClick={() => void removePost(p)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "comments" && (
        <section className="mt-7 rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-black tracking-tight text-zinc-950">Comments</h2>
          <p className="mt-1 text-sm text-zinc-500">Comments go live automatically. Delete anything foul or spammy here.</p>
          <div className="mt-5 space-y-3">
            {comments.length === 0 && <p className="text-sm text-zinc-500">No comments to review.</p>}
            {comments.map((c) => (
              <article key={c.id} className="rounded-2xl border border-black/8 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-zinc-900">{c.authorName}</p>
                  <p className="text-xs text-zinc-400">{formatDate(c.createdAt)}</p>
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-700">{c.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={btnGhost} onClick={() => void removeComment(c.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "subscribers" && (
        <section className="mt-7 rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-black tracking-tight text-zinc-950">Newsletter subscribers</h2>
          <p className="mt-1 text-sm text-zinc-500">{subscribers.length} people on the list.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {subscribers.map((s) => (
              <div key={s.id} className="rounded-2xl border border-black/8 px-4 py-3">
                <p className="truncate text-sm font-semibold text-zinc-800">{s.email}</p>
                <p className="mt-1 text-xs text-zinc-400">{formatDate(s.createdAt)}</p>
              </div>
            ))}
            {subscribers.length === 0 && <p className="text-sm text-zinc-500">No subscribers yet.</p>}
          </div>
        </section>
      )}

      {tab === "push" && (
        <section className="mt-7 grid gap-6 lg:grid-cols-2">
          <form onSubmit={sendPush} className="rounded-3xl border border-black/10 bg-white p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Firebase push</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Broadcast a notification</h2>
            <div className="mt-6 space-y-4">
              <input
                className={inputClass}
                placeholder="Notification title"
                value={push.title}
                onChange={(e) => setPush((p) => ({ ...p, title: e.target.value }))}
                required
              />
              <textarea
                className={`${inputClass} min-h-28`}
                placeholder="Short message"
                value={push.body}
                onChange={(e) => setPush((p) => ({ ...p, body: e.target.value }))}
                required
              />
              <input
                className={inputClass}
                placeholder="Link (optional)"
                value={push.url}
                onChange={(e) => setPush((p) => ({ ...p, url: e.target.value }))}
              />
              <button className={btnPrimary} disabled={busy}>
                {busy ? "Sending…" : "Send to everyone"}
              </button>
            </div>
          </form>
          <div className="rounded-3xl bg-[#0B0B0B] p-6 text-white sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F3D58A]">Cache health</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {cache &&
                Object.entries(cache).map(([key, value]) => (
                  <div key={key} className="rounded-2xl bg-white/5 p-4">
                    <p className="text-xs text-zinc-400">{key}</p>
                    <p className="mt-1 text-xl font-black text-white">{value}</p>
                  </div>
                ))}
            </div>
            <p className="mt-5 text-xs leading-5 text-zinc-500">
              Reads are cached in memory. Publishing, editing, deleting, likes, views and comments clear the affected keys.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
