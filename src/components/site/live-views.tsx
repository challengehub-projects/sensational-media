"use client";

import { useEffect, useState } from "react";
import { getViewCount, subscribeViews } from "@/lib/engagement-store";

/** Keeps the header view count in sync with the engagement bar. */
export function LiveViews({ slug, initialViews }: { slug: string; initialViews: number }) {
  const [views, setViews] = useState(() => getViewCount(slug) ?? initialViews);

  useEffect(() => subscribeViews(slug, setViews), [slug]);

  return (
    <span>
      {views.toLocaleString()} view{views === 1 ? "" : "s"}
    </span>
  );
}
