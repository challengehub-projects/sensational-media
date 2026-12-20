const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");
const TOKEN_KEY = "dsm_admin_token";

export type AdminPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: string;
  status: "draft" | "published";
  commentMode: "open" | "locked" | "off";
  pinnedHero: boolean;
  coverImage: string;
  gallery: { url: string; alt: string }[];
  tags: string[];
  readTimeMin: number;
  author: string;
  publishedAt: string | null;
  views: number;
  likes: number;
  createdAt: string;
  updatedAt: string;
};

export type PostPayload = {
  title: string;
  excerpt: string;
  body: string[];
  category: string;
  status: AdminPost["status"];
  commentMode: AdminPost["commentMode"];
  pinnedHero: boolean;
  coverImage: string;
  gallery: { url: string; alt: string }[];
  tags: string[];
  readTimeMin: number;
  author: string;
  publishedAt?: string | null;
};

export type PendingComment = {
  id: string;
  postId: string;
  parentId: string | null;
  authorName: string;
  body: string;
  status: string;
  createdAt: string;
};

export type Subscriber = {
  id: string;
  email: string;
  status: string;
  createdAt: string;
};

export type AdminCategory = {
  id: string;
  slug: string;
  label: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function getAdminToken(): string | null {
  return getToken();
}

export function setAdminToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
  else window.sessionStorage.removeItem(TOKEN_KEY);
}

function friendlyNetworkError(err: unknown): Error {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (err.name === "AbortError" || msg.includes("aborted")) {
      return new Error("Server is waking up. Please try again in a moment.");
    }
    if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("load failed")) {
      return new Error("Can't connect to the server right now. Please try again in a moment.");
    }
    return err;
  }
  return new Error("Something went wrong. Please try again.");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const controller = new AbortController();
  const timeoutMs = 25_000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: T;
      error?: { message?: string };
    };

    if (!res.ok || json.ok === false) {
      const msg = json.error?.message;
      throw new Error(msg && msg !== "Failed to fetch" ? msg : "Something went wrong. Please try again.");
    }
    return json.data as T;
  } catch (err) {
    throw friendlyNetworkError(err);
  } finally {
    clearTimeout(timeout);
  }
}

export const adminApi = {
  login(email: string, password: string) {
    return request<{ token: string; role: string; email: string }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  listPosts() {
    return request<{ items: AdminPost[]; limit: number; offset: number }>("/api/admin/posts?limit=100");
  },

  createPost(payload: PostPayload) {
    return request<AdminPost>("/api/admin/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updatePost(id: string, payload: Partial<PostPayload>) {
    return request<AdminPost>(`/api/admin/posts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deletePost(id: string) {
    return request<{ id: string; deleted: boolean }>(`/api/admin/posts/${id}`, { method: "DELETE" });
  },

  listPendingComments() {
    return request<{ items: PendingComment[] }>("/api/admin/comments/pending?limit=100");
  },

  moderateComment(id: string, status: "approved" | "rejected") {
    return request<PendingComment>(`/api/admin/comments/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  deleteComment(id: string) {
    return request<{ id: string }>(`/api/admin/comments/${id}`, { method: "DELETE" });
  },

  listSubscribers() {
    return request<{ items: Subscriber[] }>("/api/admin/subscribers?limit=200");
  },

  listCategories() {
    return request<{ items: AdminCategory[] }>("/api/admin/categories");
  },

  createCategory(payload: { label: string; slug?: string }) {
    return request<AdminCategory>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateCategory(id: string, payload: { label?: string; sortOrder?: number }) {
    return request<AdminCategory>(`/api/admin/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  sendPush(title: string, body: string, url?: string) {
    return request<{ successCount: number; failureCount: number }>("/api/admin/notifications/send", {
      method: "POST",
      body: JSON.stringify({ title, body, ...(url ? { url } : {}) }),
    });
  },

  cacheStats() {
    return request<Record<string, number>>("/api/admin/cache/stats");
  },

  clearCache() {
    return request<{ cleared: boolean }>("/api/admin/cache/clear", { method: "POST" });
  },

  deleteImage(url: string) {
    return request<{ deleted: boolean; publicId: string }>("/api/uploads/image", {
      method: "DELETE",
      body: JSON.stringify({ url }),
    });
  },

  uploadImages(files: File[]): Promise<string[]> {
    return Promise.all(files.map((file) => uploadOneImage(file)));
  },

  uploadImage(file: File): Promise<string> {
    return uploadOneImage(file);
  },
};

async function uploadOneImage(file: File): Promise<string> {
  const sig = await request<{
    provider: "cloudinary";
    cloudName: string;
    apiKey: string;
    timestamp: string;
    folder: string;
    signature: string;
    uploadUrl: string;
  }>("/api/uploads/presign", {
    method: "POST",
    body: JSON.stringify({ filename: file.name, contentType: file.type }),
  });

  const form = new FormData();
  form.append("api_key", sig.apiKey);
  form.append("timestamp", sig.timestamp);
  form.append("folder", sig.folder);
  form.append("signature", sig.signature);
  form.append("file", file);

  const res = await fetch(sig.uploadUrl, { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.secure_url) {
    if (res.status === 401) {
      throw new Error(
        "Cloudinary rejected the signature. The CLOUDINARY_API_SECRET on the server does not match the API key — update it in Render and redeploy.",
      );
    }
    throw new Error(data.error?.message || "Image upload failed");
  }
  return data.secure_url;
}
