import { siteLinks } from "@/lib/site-links";

/**
 * Shared details for the trust pages (/about, /contact, /privacy-policy, /disclaimer).
 * Update blogName/topic/domain in src/lib/site-links.ts (siteLinks.site),
 * and contactEmail via NEXT_PUBLIC_CONTACT_EMAIL in .env.local / Vercel env
 * (fallback in site-links.ts `contact.email`), or change the values here.
 */
export const trustInfo = {
  blogName: siteLinks.site.name,
  blogTopic: "entertainment, news, sports, academics, and finance gist",
  contactEmail: siteLinks.contact.email,
  domain: siteLinks.site.domain,
  siteUrl: siteLinks.site.url,
  lastUpdated: "December 28, 2026",
} as const;
