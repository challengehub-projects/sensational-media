type Listener = (count: number) => void;

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com"
).replace(/\/$/, "");

const counts = new Map<string, number>();
const listeners = new Map<string, Set<Listener>>();
let pendingRefresh: Promise<void> | null = null;

export function getCommentCount(slug: string): number | undefined {
  return counts.get(slug);
}

export function setCommentCount(slug: string, count: number) {
  counts.set(slug, count);
  for (const listener of listeners.get(slug) ?? []) listener(count);
}

export function subscribeCommentCount(slug: string, listener: Listener): () => void {
  const set = listeners.get(slug) ?? new Set<Listener>();
  set.add(listener);
  listeners.set(slug, set);
  return () => {
    set.delete(listener);
    if (!set.size) listeners.delete(slug);
  };
}

function countTree(items: unknown[]): number {
  let total = 0;
  for (const item of items) {
    const row = item as Record<string, unknown>;
    total += 1;
    if (Array.isArray(row.replies)) total += countTree(row.replies);
  }
  return total;
}

function readCount(row: Record<string, unknown>): number {
  if (typeof row.commentCount === "number") return row.commentCount;
  if (Array.isArray(row.comments)) return countTree(row.comments);
  return 0;
}

/** One shared request keeps every card in sync without hammering the backend. */
export function refreshCommentCounts(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = (async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${API_URL}/api/posts?status=published&limit=100`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { items?: Record<string, unknown>[] };
      };
      for (const row of json.data?.items ?? []) {
        const slug = typeof row.slug === "string" ? row.slug : "";
        if (slug) setCommentCount(slug, readCount(row));
      }
    } catch {
      // Keep the server-rendered number if the backend is still waking up.
    } finally {
      window.clearTimeout(timeout);
      pendingRefresh = null;
    }
  })();

  return pendingRefresh;
}
