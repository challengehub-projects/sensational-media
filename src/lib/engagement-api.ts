import type { Comment } from "@/lib/types";
import { backendReachable, isBackendKnownDown, markBackendDown, markBackendUp } from "@/lib/backend-health";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");
const DEVICE_KEY = "dsm_comment_device_id";

export type PublicComment = Comment & { mine?: boolean };

type ApiRow = Record<string, unknown>;

/**
 * A private browser identity. It is sent to the server so a reader can edit
 * only their own comments, without needing an account/password.
 */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id =
      globalThis.crypto?.randomUUID?.() ??
      `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

function friendlyNetworkError(err: unknown): Error {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (err.name === "AbortError" || msg.includes("aborted") || msg.includes("timed out")) {
      markBackendDown();
      return new Error("Server is waking up. Please try again in a moment.");
    }
    if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("load failed")) {
      markBackendDown();
      return new Error("Can't connect to the server right now. Please check your connection and try again.");
    }
    return err;
  }
  return new Error("Something went wrong. Please try again.");
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = 6_000): Promise<T> {
  if (isBackendKnownDown()) {
    throw new Error("Server is waking up. Please try again in a moment.");
  }
  // Check once before the first request. If Render is asleep this fails fast
  // instead of leaving the reader waiting through a long connection timeout.
  if (!(await backendReachable(2_500))) {
    throw new Error("Server is waking up. Please try again in a moment.");
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers || {}) },
      signal: controller.signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: T;
      error?: {
        message?: string;
        details?: { path?: string; message?: string }[];
      };
    };
    if (!res.ok || json.ok === false) {
      const base = json.error?.message;
      const details = json.error?.details
        ?.map((d) => `${d.path ? `${d.path}: ` : ""}${d.message ?? ""}`)
        .filter(Boolean)
        .join("; ");
      const msg = details ? `${base || "Something went wrong"} — ${details}` : base;
      throw new Error(msg && msg !== "Failed to fetch" ? msg : "Something went wrong. Please try again.");
    }
    markBackendUp();
    return json.data as T;
  } catch (err) {
    throw friendlyNetworkError(err);
  } finally {
    window.clearTimeout(timeout);
  }
}

function toComment(row: ApiRow): PublicComment {
  return {
    id: String(row.id ?? ""),
    parentId: typeof row.parentId === "string" ? row.parentId : null,
    authorName: typeof row.authorName === "string" ? row.authorName : "Reader",
    body: typeof row.body === "string" ? row.body : "",
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : typeof row.createdAt === "string"
          ? row.createdAt
          : new Date().toISOString(),
    status: row.status === "pending" ? "pending" : "approved",
    mine: Boolean(row.mine),
    replies: Array.isArray(row.replies)
      ? row.replies.map((r) => toComment(r as ApiRow))
      : [],
  };
}

function toCommentList(rows: ApiRow[]): PublicComment[] {
  return rows.map(toComment);
}

export const engagementApi = {
  listComments(slug: string, deviceId: string) {
    return request<{ items: ApiRow[] }>(
      `/api/comments/post/${encodeURIComponent(slug)}?deviceId=${encodeURIComponent(deviceId)}&includeMine=1`,
    ).then((data) => toCommentList(data.items));
  },

  createComment(
    slug: string,
    input: { body: string; authorName?: string; parentId?: string | null; deviceId: string },
  ) {
    return request<ApiRow>(`/api/comments/post/${encodeURIComponent(slug)}`, {
      method: "POST",
      body: JSON.stringify({
        body: input.body,
        authorName: input.authorName,
        deviceId: input.deviceId,
        ...(input.parentId ? { parentId: input.parentId } : {}),
      }),
    }).then(toComment);
  },

  updateComment(id: string, input: { body: string; deviceId: string; authorName?: string }) {
    return request<ApiRow>(`/api/comments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }).then(toComment);
  },

  deleteComment(id: string, deviceId: string) {
    return request<{ id: string }>(`/api/comments/${encodeURIComponent(id)}`, {
      method: "DELETE",
      body: JSON.stringify({ deviceId }),
    });
  },

  likePost(slug: string, action: "like" | "unlike", deviceId: string) {
    return request<{ id: string; likes: number; liked: boolean }>(
      `/api/posts/${encodeURIComponent(slug)}/like`,
      {
        method: "POST",
        body: JSON.stringify({ action, deviceId }),
      },
    );
  },

  trackView(slug: string, deviceId: string) {
    return request<{ id: string; views: number }>(
      `/api/posts/${encodeURIComponent(slug)}/view`,
      {
        method: "POST",
        body: JSON.stringify({ deviceId }),
      },
      5_000,
    );
  },
};
