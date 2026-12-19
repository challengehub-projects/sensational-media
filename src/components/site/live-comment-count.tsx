"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  getCommentCount,
  refreshCommentCounts,
  subscribeCommentCount,
} from "@/lib/comment-count-store";

/** Corrects stale build-time counts with the current backend number. */
export function LiveCommentCount({ slug, initialCount }: { slug: string; initialCount: number }) {
  const subscribe = useCallback(
    (listener: () => void) => subscribeCommentCount(slug, () => listener()),
    [slug],
  );
  const getSnapshot = useCallback(
    () => getCommentCount(slug) ?? initialCount,
    [slug, initialCount],
  );
  const getServerSnapshot = useCallback(() => initialCount, [initialCount]);
  const count = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    void refreshCommentCounts();
  }, []);

  return (
    <span>
      {count} comment{count === 1 ? "" : "s"}
    </span>
  );
}
