"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ADMIN_CREDENTIALS,
  adminApi,
  getAdminToken,
  setAdminToken,
  type AdminCategory,
  type AdminPost,
  type PendingComment,
  type PostPayload,
  type PushBroadcast,
  type PushStats,
  type PushSubscriber,
  type Subscriber,
} from "@/lib/admin-api";
import { friendlyApiError } from "@/lib/api-errors";
import { CATEGORY_LABELS, categoryLabel, formatDate } from "@/lib/utils";
import type { Category } from "@/lib/types";

type Tab = "compose" | "posts" | "drafts" | "categories" | "comments" | "subscribers" | "push";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];
const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80";

type PendingImage = { file: File; preview: string };

type FormState = {
  slug: string;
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
  sendPush: boolean;
  pushTitle: string;
  pushBody: string;
};

const EMPTY_FORM: FormState = {
  slug: "",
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
  // Default on: when a post is published, subscribers get a web push alert.
  sendPush: true,
  pushTitle: "",
  pushBody: "",
};

const inputClass =
  "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition focus:border-[#C99700] focus:ring-2 focus:ring-[#C99700]/15";
const btnPrimary =
  "inline-flex items-center justify-center rounded-full bg-[#C99700] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A67F00] disabled:opacity-50";
const btnGhost =
  "inline-flex items-center justify-center rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-[#C99700] hover:text-[#A67F00] disabled:opacity-50";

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
    sendPush: form.sendPush,
    pushTitle: form.pushTitle.trim() || form.title.trim(),
    pushBody:
      form.pushBody.trim() || (first.length > 200 ? `${first.slice(0, 197).trimEnd()}...` : first),
  };
}

function excerptFromStory(story: string, title: string) {
  const first = story.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)[0] || title.trim();
  return first.length > 200 ? `${first.slice(0, 197).trimEnd()}...` : first;
}

function slugify(text: string) {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 160)
    .replace(/-$/, "");
}

function deviceLabel(ua: string | null) {
  if (!ua) return "Mobile browser";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iPhone / iPad";
  if (/Android/i.test(ua)) return "Android device";
  if (/Windows/i.test(ua)) return "Windows browser";
  if (/Mac OS X/i.test(ua)) return "Mac browser";
  return "Web browser";
}

export function AdminDashboard() {
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("compose");
  const [email, setEmail] = useState(ADMIN_CREDENTIALS.email);
  const [password, setPassword] = useState(ADMIN_CREDENTIALS.password);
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
  const [pushSubscribers, setPushSubscribers] = useState<PushSubscriber[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState("");
  const [cache, setCache] = useState<Record<string, number> | null>(null);
  const [push, setPush] = useState({ title: "", body: "", url: "", image: "" });
  const [pushStats, setPushStats] = useState<PushStats | null>(null);
  const [pushHistory, setPushHistory] = useState<PushBroadcast[]>([]);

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
      const text = friendlyApiError(err).message;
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

  const refreshPushData = useCallback(async () => {
    const [stats, broadcasts] = await Promise.all([
      adminApi.getPushStats().catch(() => null),
      adminApi.listPushBroadcasts().catch(() => null),
    ]);
    if (stats) setPushStats(stats);
    if (broadcasts) setPushHistory(broadcasts.items);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [postData, commentData, subData, pushSubData, cacheData, catData] = await Promise.all([
        adminApi.listPosts(),
        adminApi.listPendingComments(),
        adminApi.listSubscribers(),
        adminApi.listPushSubscribers().catch(() => ({ items: [] as PushSubscriber[] })),
        adminApi.cacheStats(),
        adminApi.listCategories().catch(() => ({ items: [] as AdminCategory[] })),
      ]);
      setPosts(postData.items);
      setComments(commentData.items);
      setSubscribers(subData.items);
      setPushSubscribers(pushSubData.items);
      setCache(cacheData);
      if (catData.items.length) setCategories(catData.items);
    } catch (err) {
      flag(err);
    } finally {
      setLoading(false);
    }
    void refreshPushData();
  }, [flag, refreshPushData]);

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

  // Refresh push stats/history when opening the Push tab and poll while a broadcast is sending.
  useEffect(() => {
    if (!session || tab !== "push") return;
    const t = window.setTimeout(() => {
      void refreshPushData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [session, tab, refreshPushData]);

  useEffect(() => {
    if (!session) return;
    const hasSending = pushHistory.some((b) => b.status === "sending");
    if (!hasSending) return;
    const id = window.setInterval(() => {
      void refreshPushData();
    }, 3_000);
    return () => window.clearInterval(id);
  }, [session, pushHistory, refreshPushData]);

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
      const desiredSlug = slugify(form.slug) || slugify(form.title);
      if (editingId && desiredSlug && desiredSlug !== editingSlug) {
        payload.slug = desiredSlug;
      }
      const saved = editingId
        ? await adminApi.updatePost(editingId, payload)
        : await adminApi.createPost(payload);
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
      const pushNote =
        payload.sendPush && status === "published"
          ? saved?.pushError
            ? ` Push was not sent: ${saved.pushError}`
            : saved?.pushBroadcastId
              ? " Push notification is going out to subscribers — open the Push tab for delivery counts."
              : " Push was not sent because the story is not published."
          : "";
      resetForm();
      await load();
      notify(
        base + cleanupNote + pushNote,
        cleanup.failed || (payload.sendPush && (saved?.pushError || status !== "published")) ? "info" : "success",
      );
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
      slug: post.slug,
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
      // Leave off when editing an existing post to avoid accidental duplicate blasts.
      sendPush: false,
      pushTitle: "",
      pushBody: "",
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

  function sendPush(e: React.FormEvent) {
    e.preventDefault();
    if (!push.title.trim() || !push.body.trim()) {
      flag("Add a notification title and a short message first.");
      return;
    }
    const count = pushStats?.activeSubscribers;
    askConfirm({
      title: "Broadcast push notification?",
      message:
        count !== undefined
          ? `This will send “${push.title.trim()}” to ${count} active push subscriber${count === 1 ? "" : "s"} on their phones/browsers. Notifications cannot be recalled once sent.`
          : `This will send “${push.title.trim()}” to all active push subscribers. Notifications cannot be recalled once sent.`,
      confirmLabel: "Send to everyone",
      onConfirm: async () => {
        setBusy(true);
        setError("");
        try {
          await adminApi.sendPush({
            title: push.title.trim(),
            body: push.body.trim(),
            url: push.url.trim() || "/",
            ...(push.image.trim() ? { image: push.image.trim() } : {}),
          });
          notify("Push broadcast started. Watch live delivery counts in the history below.");
          setPush({ title: "", body: "", url: "", image: "" });
          await refreshPushData();
        } catch (err) {
          flag(err);
          await refreshPushData();
        } finally {
          setBusy(false);
        }
      },
    });
  }

  const editingSlug = editingId ? posts.find((p) => p.id === editingId)?.slug : undefined;
  const effectiveSlug = slugify(form.slug) || slugify(form.title) || "…";
  const effectivePushTitle = form.pushTitle.trim() || form.title.trim() || "Post headline";
  const effectivePushBody =
    form.pushBody.trim() || excerptFromStory(form.story, form.title) || "Fresh gist just dropped.";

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
            Default credentials are prefilled. If login is slow, the Render backend is likely waking
            from sleep — retry in a few seconds.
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
    {
      id: "subscribers",
      label: "Subscribers",
      badge: subscribers.length + pushSubscribers.filter((s) => s.isActive).length,
    },
    { id: "push", label: "Push", badge: pushStats ? pushStats.activeSubscribers : undefined },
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

              <div className="rounded-2xl border border-black/10 bg-zinc-50/80 p-4">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-800">Post link / slug</span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-[#E11D2A] hover:underline"
                    onClick={() => setForm((f) => ({ ...f, slug: slugify(f.title) }))}
                  >
                    Reset from headline
                  </button>
                </div>
                <div className="flex items-center overflow-hidden rounded-xl border border-black/10 bg-white focus-within:border-[#C99700]">
                  <span className="shrink-0 border-r border-black/10 bg-zinc-50 px-3 py-3 text-xs font-semibold text-zinc-500">
                    /post/
                  </span>
                  <input
                    className="w-full px-3 py-3 text-sm text-zinc-900 outline-none"
                    placeholder={slugify(form.title) || "auto-generated-from-headline"}
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    maxLength={160}
                  />
                </div>
                <p className="mt-1.5 text-xs leading-5 text-zinc-500">
                  {editingId
                    ? "Changing this changes the live post URL — old shared links and WhatsApp previews will no longer point here."
                    : "Leave blank to generate automatically from the headline."}
                </p>
              </div>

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

              <div className="rounded-2xl border border-black/10 bg-zinc-50/80 p-4 sm:p-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#E11D2A]"
                    checked={form.sendPush}
                    onChange={(e) => setForm((f) => ({ ...f, sendPush: e.target.checked }))}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-zinc-900">
                      Notify subscribers when this goes live
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-zinc-500">
                      Sends a web push alert to everyone subscribed on the website.
                    </span>
                  </span>
                </label>
                {form.sendPush && (
                  <div className="mt-3 space-y-3 border-t border-black/8 pt-3">
                    <input
                      className={inputClass}
                      placeholder="Push title (defaults to post headline)"
                      value={form.pushTitle}
                      onChange={(e) => setForm((f) => ({ ...f, pushTitle: e.target.value }))}
                      maxLength={200}
                    />
                    <textarea
                      className={`${inputClass} min-h-20`}
                      placeholder="Push message (defaults to post excerpt / first paragraph)"
                      value={form.pushBody}
                      onChange={(e) => setForm((f) => ({ ...f, pushBody: e.target.value }))}
                      maxLength={1000}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                      <span>
                        Link: /post/{effectiveSlug} · uses cover image. Sends only when published.
                      </span>
                      <button
                        type="button"
                        className="font-semibold text-[#E11D2A] hover:underline"
                        onClick={() => {
                          setForm((f) => ({ ...f, pushTitle: "", pushBody: "" }));
                          notify("Push message reset to headline & excerpt.", "info");
                        }}
                      >
                        Reset to headline &amp; excerpt
                      </button>
                    </div>
                    <div className="rounded-xl border border-black/8 bg-white px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A67F00]">
                        {form.pushTitle.trim() || form.pushBody.trim()
                          ? "Custom push message"
                          : "Preview — using headline & excerpt"}
                      </p>
                      <p className="mt-1 text-xs font-bold text-zinc-900">{effectivePushTitle}</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-600">{effectivePushBody}</p>
                    </div>
                    {form.status !== "published" && (
                      <p className="text-xs font-medium text-[#A67F00]">
                        Tip: this post is saved as a draft. Push only goes out when you click Publish / Update &amp;
                        publish.
                      </p>
                    )}
                  </div>
                )}
              </div>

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
        <div className="mt-7 space-y-6">
          <section className="rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
            <h2 className="text-xl font-black tracking-tight text-zinc-950">Push notification subscribers</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {pushSubscribers.filter((s) => s.isActive).length} active · {pushSubscribers.length} total devices
              subscribed to alerts.
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pushSubscribers.map((s) => (
                <div key={s.id} className="rounded-2xl border border-black/8 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-zinc-800">{deviceLabel(s.userAgent)}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        s.isActive ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    Joined {formatDate(s.createdAt)} · Last seen {formatDate(s.lastSeenAt)}
                  </p>
                </div>
              ))}
              {pushSubscribers.length === 0 && (
                <p className="text-sm text-zinc-500">No push subscribers yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-black/10 bg-white p-5 sm:p-7">
            <h2 className="text-xl font-black tracking-tight text-zinc-950">Newsletter subscribers</h2>
            <p className="mt-1 text-sm text-zinc-500">{subscribers.length} email addresses on the list.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {subscribers.map((s) => (
                <div key={s.id} className="rounded-2xl border border-black/8 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-zinc-800">{s.email}</p>
                  <p className="mt-1 text-xs text-zinc-400">{formatDate(s.createdAt)}</p>
                </div>
              ))}
              {subscribers.length === 0 && (
                <p className="text-sm text-zinc-500">No email newsletter signups yet.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "push" && (
        <div className="mt-7 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">Total subscribers</p>
              <p className="mt-2 text-3xl font-black text-zinc-950">{pushStats ? pushStats.totalSubscribers : "—"}</p>
              <p className="mt-1 text-xs text-zinc-500">All browsers saved in Neon</p>
            </div>
            <div className="rounded-3xl border border-[#E11D2A]/20 bg-[#FFF8F8] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E11D2A]">Active subscribers</p>
              <p className="mt-2 text-3xl font-black text-zinc-950">{pushStats ? pushStats.activeSubscribers : "—"}</p>
              <p className="mt-1 text-xs text-zinc-500">Reachable for the next broadcast</p>
            </div>
            <div className="rounded-3xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">Push service</p>
              <p
                className={`mt-2 text-lg font-black ${pushStats?.vapidConfigured ? "text-emerald-700" : "text-[#B8121D]"}`}
              >
                {pushStats ? (pushStats.vapidConfigured ? "Configured (VAPID)" : "Missing VAPID keys") : "Checking…"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Native Web Push (no Firebase needed)</p>
            </div>
          </div>

          {pushStats && !pushStats.vapidConfigured && (
            <div className="rounded-2xl border border-[#E11D2A]/25 bg-red-50 px-5 py-4 text-sm leading-6 text-red-800">
              <strong>Server VAPID keys are not set yet.</strong> Add <code>VAPID_PUBLIC_KEY</code>,{" "}
              <code>VAPID_PRIVATE_KEY</code> and <code>VAPID_SUBJECT</code> in Render → Environment, then redeploy before
              sending broadcasts.
            </div>
          )}

          <section className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={sendPush} className="rounded-3xl border border-black/10 bg-white p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Native Web Push</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Broadcast a notification</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Sends straight to subscribed browsers on Android, Chrome, Edge, Firefox and desktop.
              </p>
              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Title</label>
                  <input
                    className={inputClass}
                    placeholder="e.g. Breaking: Super Eagles name starting XI"
                    value={push.title}
                    onChange={(e) => setPush((p) => ({ ...p, title: e.target.value }))}
                    maxLength={200}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Message</label>
                  <textarea
                    className={`${inputClass} min-h-28`}
                    placeholder="Short gist that makes people want to tap…"
                    value={push.body}
                    onChange={(e) => setPush((p) => ({ ...p, body: e.target.value }))}
                    maxLength={1000}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Article / destination link</label>
                  <input
                    className={inputClass}
                    placeholder="/post/slug or https://… (optional, defaults to homepage)"
                    value={push.url}
                    onChange={(e) => setPush((p) => ({ ...p, url: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Image URL (optional)</label>
                  <input
                    className={inputClass}
                    placeholder="https://… (big picture inside the notification)"
                    value={push.image}
                    onChange={(e) => setPush((p) => ({ ...p, image: e.target.value }))}
                  />
                </div>

                {(push.title || push.body) && (
                  <div className="rounded-2xl border border-black/8 bg-zinc-50 px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Preview</p>
                    <p className="mt-1 text-sm font-bold text-zinc-900">{push.title || "Notification title"}</p>
                    <p className="mt-0.5 text-xs leading-5 text-zinc-600">{push.body || "Notification message"}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button className={btnPrimary} disabled={busy || pushStats?.vapidConfigured === false}>
                    {busy ? "Starting…" : "Send to everyone"}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={busy}
                    onClick={() => void refreshPushData()}
                  >
                    Refresh stats
                  </button>
                </div>
              </div>
            </form>

            <div className="rounded-3xl bg-[#0B0B0B] p-6 text-white sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F3D58A]">How delivery works</p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-zinc-300">
                <li>• Subscribers tap Subscribe on the bottom prompt (or homepage card) — no login needed.</li>
                <li>• Unsubscribed or expired browsers (404/410 from Google/Mozilla/Apple) are removed automatically.</li>
                <li>• Delivery runs in the background and updates live below — large broadcasts never time out.</li>
                <li>
                  • On iPhone/iPad, readers must first tap Share → <strong>Add to Home Screen</strong> and open the icon.
                </li>
              </ul>
              <div className="mt-6 rounded-2xl bg-white/5 p-4 text-xs leading-5 text-zinc-400">
                <p className="font-semibold text-zinc-200">Recent totals</p>
                <p className="mt-1">
                  {pushHistory.filter((b) => b.status === "sending").length} sending ·{" "}
                  {pushHistory.filter((b) => b.status === "sent").length} completed cleanly ·{" "}
                  {pushHistory.reduce((sum, b) => sum + b.sentCount, 0).toLocaleString()} notifications delivered across
                  listed broadcasts
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-black/10 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-black tracking-tight text-zinc-950">Broadcast history</h3>
                <p className="mt-1 text-sm text-zinc-500">Latest {pushHistory.length} broadcasts, newest first.</p>
              </div>
              <button
                type="button"
                className={btnGhost}
                onClick={() => void refreshPushData()}
              >
                Refresh history
              </button>
            </div>

            {pushHistory.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-zinc-50 px-5 py-8 text-center text-sm text-zinc-500">
                No push broadcasts yet. Send your first one above (or tick “Send push notification for this post” when
                publishing).
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {pushHistory.map((b) => {
                  const tone =
                    b.status === "sent"
                      ? "bg-emerald-50 text-emerald-700"
                      : b.status === "sending"
                        ? "bg-amber-50 text-amber-700"
                        : b.status === "partial"
                          ? "bg-orange-50 text-orange-700"
                          : "bg-red-50 text-red-700";
                  return (
                    <div key={b.id} className="rounded-2xl border border-black/8 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-zinc-950">{b.title}</p>
                          <p className="mt-1 text-sm leading-6 text-zinc-600">{b.body}</p>
                          {b.url && (
                            <p className="mt-1 truncate text-xs text-[#E11D2A]">{b.url}</p>
                          )}
                        </div>
                        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold capitalize ${tone}`}>
                          {b.status === "sending" ? "Sending…" : b.status}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500">
                        <span className="font-semibold text-emerald-700">Sent: {b.sentCount}</span>
                        <span className="font-semibold text-red-600">Failed: {b.failedCount}</span>
                        <span>Cleaned expired: {b.removedCount}</span>
                        <span>Targeted: {b.totalCount}</span>
                        <span>By: {b.sentBy}</span>
                        <span>{b.sentAt ? formatDate(b.sentAt) : ""}</span>
                      </div>
                      {b.error && <p className="mt-2 text-xs text-zinc-500">Note: {b.error}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
