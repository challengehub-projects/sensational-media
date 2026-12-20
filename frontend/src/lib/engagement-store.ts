type Listener = (views: number) => void;

const latestViews = new Map<string, number>();
const listeners = new Map<string, Set<Listener>>();

/** Shared live view count for the page header and the engagement bar. */
export function setViewCount(slug: string, views: number) {
  latestViews.set(slug, views);
  for (const listener of listeners.get(slug) ?? []) listener(views);
}

export function getViewCount(slug: string): number | undefined {
  return latestViews.get(slug);
}

export function subscribeViews(slug: string, listener: Listener): () => void {
  const set = listeners.get(slug) ?? new Set<Listener>();
  set.add(listener);
  listeners.set(slug, set);
  return () => {
    set.delete(listener);
    if (!set.size) listeners.delete(slug);
  };
}
