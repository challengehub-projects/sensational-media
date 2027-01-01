"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { refreshCommentCounts } from "@/lib/comment-count-store";
import { setViewCount } from "@/lib/engagement-store";
import { onRealtime } from "@/lib/realtime";

/** Keeps lists and counters fresh when another device changes something. */
export function RealtimeSync() {
  const router = useRouter();

  useEffect(
    () =>
      onRealtime((message) => {
        if (message.type === "content") {
          void refreshCommentCounts();
          router.refresh();
          return;
        }
        if (message.type === "comments") {
          void refreshCommentCounts();
          return;
        }
        if (message.type === "post" && message.slug) {
          if (message.action === "views") setViewCount(message.slug, message.value);
        }
      }),
    [router],
  );

  return null;
}
