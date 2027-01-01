import { siteLinks } from "@/lib/site-links";

/** Canonical public post URL used by both native share and the custom share sheet. */
export function postUrl(slug: string) {
  return `${siteLinks.site.url.replace(/\/$/, "")}/post/${slug}`;
}

/** Exact share text required for native share, WhatsApp, Facebook, X and Telegram. */
export function shareText(title: string, url: string) {
  return `Check this gist on DE SENSATIONAL MEDIA: ${title} ${url}`;
}

export function shareLinks(title: string, url: string) {
  const text = shareText(title, url);
  return {
    text,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  };
}
