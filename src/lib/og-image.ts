import { siteLinks } from "@/lib/site-links";
import type { Post } from "@/lib/types";

/**
 * Round engagement numbers so the OG image URL does not change on every single view.
 * 0..999 stay exact; 1200 -> "1.2k"; 1_250_000 -> "1.3M".
 */
export function compactCount(value: number): string {
  const n = Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const k = Math.round(n / 100) / 10;
    return `${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  const m = Math.round(n / 100_000) / 10;
  return `${Number.isInteger(m) ? m.toFixed(0) : m.toFixed(1)}M`;
}

export function engagementCounts(post: Pick<Post, "views" | "likes" | "commentCount" | "comments">) {
  return {
    views: compactCount(post.views ?? 0),
    likes: compactCount(post.likes ?? 0),
    comments: compactCount(post.commentCount ?? post.comments?.length ?? 0),
  };
}

export function isCloudinaryUrl(url: string | undefined | null): boolean {
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url || "");
}

export function isR2Url(url: string | undefined | null): boolean {
  const r2Base = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim();
  if (r2Base && (url || "").startsWith(r2Base.replace(/\/$/, ""))) return true;
  return /\.r2\.dev\/|\.r2\.cloudflarestorage\.com\//i.test(url || "");
}

/** Pick the first usable absolute picture from a post. */
export function postImageUrls(post: Pick<Post, "coverImage" | "gallery" | "body">): string[] {
  const fromBody = (post.body || []).flatMap((paragraph) => {
    const urls = paragraph.match(/https?:\/\/[^\s"')<>]+/g) ?? [];
    return urls.filter((url) => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url));
  });
  return [post.coverImage, ...(post.gallery || []).map((g) => g.url), ...fromBody].filter((url): url is string =>
    /^https?:\/\//i.test(url || ""),
  );
}

/**
 * Build a WhatsApp-safe, public Cloudinary JPG (1200x630) with the Sensational Media
 * watermark bar + rounded engagement counts baked into the image pixels.
 * Uses Cloudinary delivery transformations only - no secrets or extra upload step needed.
 */
export function cloudinaryOgImageUrl(coverUrl: string, post: Pick<Post, "views" | "likes" | "commentCount" | "comments">): string | null {
  if (!isCloudinaryUrl(coverUrl)) return null;
  const [prefix, rest] = coverUrl.split("/image/upload/");
  if (!prefix || !rest) return null;

  // Strip any previous transformation segments so we always control format/size.
  const parts = rest.split("/");
  const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
  const publicPath = versionIndex >= 0 ? parts.slice(versionIndex).join("/") : parts.join("/");
  if (!publicPath) return null;
  // Cloudinary resolves the asset by public ID, so end the URL in .jpg for crawlers
  // that sniff the extension, even when the stored source is a .webp watermarked JPG.
  const jpgPublicPath = publicPath.replace(/\.(webp|avif|png|gif)$/i, ".jpg");

  const counts = engagementCounts(post);
  const brand = encodeURIComponent("DE SENSATIONAL MEDIA");
  const domain = encodeURIComponent(siteLinks.site.domain);
  const stats = encodeURIComponent(`${counts.views} views  •  ${counts.likes} likes  •  ${counts.comments} comments`);

  // Full-width dark bottom bar + gold accent line, baked after the 1200x630 crop so
  // it can never be cropped away (unlike the original tall-image corner watermark).
  const layers = [
    "l_text:Arial_1:x,co_rgb:0B0B0B,b_rgb:0B0B0B,w_1200,h_96,c_fill,g_south",
    "l_text:Arial_1:x,co_rgb:C99700,b_rgb:C99700,w_1200,h_4,c_fill,g_south,y_96",
    `l_text:Arial_28_bold:${brand},co_rgb:C99700,g_south_west,x_32,y_40`,
    `l_text:Arial_17:${domain},co_rgb:F3D58A,g_south_west,x_32,y_10`,
    `l_text:Arial_24_bold:${stats},co_white,g_south_east,x_32,y_34`,
  ].join("/");

  return `${prefix}/image/upload/w_1200,h_630,c_fill,f_jpg,q_80/${layers}/${jpgPublicPath}`;
}

/**
 * Provider switch for share preview images.
 * - cloudinary (default while Cloudinary is active): public Cloudinary JPG with baked watermark bar.
 * - r2 (or any non-Cloudinary/R2 image): /api/og renders a 1200x630 JPEG with the same bar.
 *
 * Flip NEXT_PUBLIC_OG_IMAGE_PROVIDER=r2 when moving storage to R2; backend uploads
 * follow UPLOAD_PROVIDER=r2 on Render.
 */
export function buildOgImage(post: Pick<Post, "slug" | "coverImage" | "gallery" | "body" | "views" | "likes" | "commentCount" | "comments">) {
  const siteUrl = siteLinks.site.url.replace(/\/$/, "");
  const logoUrl = `${siteUrl}/icon.jpg`;
  const fallbackUrl = `${siteUrl}/api/og?slug=${encodeURIComponent(post.slug)}`;
  const provider = (process.env.NEXT_PUBLIC_OG_IMAGE_PROVIDER || "cloudinary").toLowerCase();
  const images = postImageUrls(post);

  if (!images.length) {
    // No picture at all: serve the site logo so the preview is never blank.
    return { url: logoUrl, type: "image/jpeg" as const, width: 1010, height: 720 };
  }

  if (provider !== "r2") {
    for (const url of images) {
      const cloudinary = cloudinaryOgImageUrl(url, post);
      if (cloudinary) {
        return { url: cloudinary, type: "image/jpeg" as const, width: 1200, height: 630 };
      }
    }
  }

  // Picture exists but cannot use Cloudinary transformations (e.g. R2 provider):
  // /api/og renders a branded 1200x630 JPEG with the site logo and falls back to the
  // raw logo file if rendering or the source picture fails.
  return { url: fallbackUrl, type: "image/jpeg" as const, width: 1200, height: 630 };
}
