import type { MetadataRoute } from "next";
import { siteLinks } from "@/lib/site-links";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = siteLinks.site.url;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
