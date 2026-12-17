import type { MetadataRoute } from "next";
import { posts } from "@/data/posts";
import { CATEGORY_LABELS } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified: now, changeFrequency: "daily", priority: 0.5 },
  ];

  const categories: MetadataRoute.Sitemap = Object.keys(CATEGORY_LABELS).map((c) => ({
    url: `${siteUrl}/category/${c}`,
    lastModified: now,
    changeFrequency: "hourly",
    priority: 0.8,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts
    .filter((p) => p.status === "published")
    .map((p) => ({
      url: `${siteUrl}/post/${p.slug}`,
      lastModified: new Date(p.publishedAt),
      changeFrequency: "daily",
      priority: 0.9,
    }));

  return [...staticRoutes, ...categories, ...postRoutes];
}
