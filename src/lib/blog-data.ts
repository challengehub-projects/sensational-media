import {
  getHeroPost as getLocalHero,
  getPostBySlug as getLocalPost,
  getPostsByCategory as getLocalCategory,
  getRelatedPosts as getLocalRelated,
  getTrendingPosts as getLocalTrending,
  posts as localPosts,
  searchPosts as searchLocal,
} from "@/data/posts";
import { fetchServerApi } from "@/lib/server-api";
import type { Category, Comment, Post } from "@/lib/types";
const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80";

type ApiRow = Record<string, unknown>;

async function api<T>(path: string): Promise<T | null> {
  try {
    const res = await fetchServerApi(path, { next: { revalidate: 30, tags: ["posts"] } }, 1_500);
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; data?: T };
    return json.ok ? (json.data ?? null) : null;
  } catch {
    // The local demo content keeps the site alive if the API is still booting.
    return null;
  }
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function toComment(row: ApiRow): Comment {
  return {
    id: text(row.id),
    parentId: typeof row.parentId === "string" ? row.parentId : null,
    authorName: text(row.authorName, "Reader"),
    body: text(row.body),
    createdAt: text(row.createdAt, new Date().toISOString()),
    status: row.status === "pending" ? "pending" : "approved",
    replies: Array.isArray(row.replies) ? row.replies.map((r) => toComment(r as ApiRow)) : [],
  };
}

function toPost(row: ApiRow): Post {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title, "Untitled gist"),
    excerpt: text(row.excerpt),
    body: stringArray(row.body),
    category: text(row.category, "news") as Category,
    status: row.status === "draft" ? "draft" : "published",
    commentMode:
      row.commentMode === "locked" || row.commentMode === "off" ? row.commentMode : "open",
    pinnedHero: Boolean(row.pinnedHero),
    coverImage: text(row.coverImage, DEFAULT_COVER),
    gallery: Array.isArray(row.gallery)
      ? row.gallery.map((g) => {
          const item = g as ApiRow;
          return { url: text(item.url, DEFAULT_COVER), alt: text(item.alt, "Story image") };
        })
      : [],
    tags: stringArray(row.tags),
    readTimeMin: typeof row.readTimeMin === "number" ? row.readTimeMin : 2,
    author: text(row.author, "DE SENSATIONAL MEDIA"),
    publishedAt: text(row.publishedAt, new Date().toISOString()),
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : undefined,
    views: typeof row.views === "number" ? row.views : 0,
    likes: typeof row.likes === "number" ? row.likes : 0,
    commentCount:
      typeof row.commentCount === "number"
        ? row.commentCount
        : Array.isArray(row.comments)
          ? row.comments.length
          : 0,
    comments: Array.isArray(row.comments) ? row.comments.map((c) => toComment(c as ApiRow)) : [],
  };
}

function sortNewest(items: Post[]) {
  return items
    .slice()
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
}

export async function getAllPosts(): Promise<Post[]> {
  const data = await api<{ items: ApiRow[] }>("/api/posts?status=published&limit=100");
  if (!data?.items?.length) return localPosts.filter((p) => p.status === "published");
  return sortNewest(data.items.map(toPost));
}

export async function getHeroPost(): Promise<Post> {
  const all = await getAllPosts();
  return all.find((p) => p.pinnedHero) ?? all[0] ?? getLocalHero();
}

export async function getLatestPosts(limit = 6): Promise<Post[]> {
  const all = await getAllPosts();
  return sortNewest(all).slice(0, limit);
}

export async function getTrendingPosts(limit = 5): Promise<Post[]> {
  const data = await api<{ items: ApiRow[] }>(`/api/posts/trending?limit=${limit}`);
  if (!data?.items?.length) return getLocalTrending(limit);
  return data.items.map(toPost);
}

export async function getPostsByCategory(category: string): Promise<Post[]> {
  const data = await api<{ items: ApiRow[] }>(`/api/posts?category=${category}&status=published&limit=100`);
  if (!data?.items) return getLocalCategory(category);
  return sortNewest(data.items.map(toPost));
}

export async function getPostBySlug(slug: string): Promise<Post | undefined> {
  // No fetch cache: a newly published post gets fresh metadata/counts immediately.
  try {
    const res = await fetchServerApi(`/api/posts/${encodeURIComponent(slug)}`, { cache: "no-store" }, 1_500);
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; data?: ApiRow };
      if (json.ok && json.data) return toPost(json.data);
    }
  } catch {
    // Local demo content keeps the site alive if the API is still booting.
  }
  return getLocalPost(slug);
}

export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const data = await api<{ items: ApiRow[] }>(
    `/api/posts/${encodeURIComponent(post.slug)}/related?limit=${limit}`,
  );
  if (!data?.items?.length) return getLocalRelated(post, limit);
  return data.items.map(toPost);
}

export async function searchPosts(query: string): Promise<Post[]> {
  const q = query.trim();
  if (!q) return getAllPosts();
  const data = await api<{ items: ApiRow[] }>(`/api/search?q=${encodeURIComponent(q)}&limit=50`);
  if (!data?.items?.length) return searchLocal(q);
  return data.items.map(toPost);
}
