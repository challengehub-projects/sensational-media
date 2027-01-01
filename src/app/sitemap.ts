import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = siteLinks.site.url;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified: now, changeFrequency: "daily", priority: 0.5 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${siteUrl}/disclaimer`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const categories: MetadataRoute.Sitemap = Object.keys(CATEGORY_LABELS).map((c) => ({
    url: `${siteUrl}/category/${c}`,
    lastModified: now,
    changeFrequency: "hourly",
    priority: 0.8,
  }));

  const allPosts = await getAllPosts();
  const postRoutes: MetadataRoute.Sitemap = allPosts
    .filter((p) => p.status === "published")
    .map((p) => ({
      url: `${siteUrl}/post/${p.slug}`,
      lastModified: new Date(p.updatedAt || p.publishedAt),
      changeFrequency: "daily",
      priority: 0.9,
    }));

  return [...staticRoutes, ...categories, ...postRoutes];
}
