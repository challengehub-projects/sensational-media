import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPostBySlug } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import { engagementCounts, isCloudinaryUrl, postImageUrls } from "@/lib/og-image";
import { siteLinks } from "@/lib/site-links";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

async function logoDataUrl() {
  for (const name of ["logo.jpg", "logo.png"]) {
    try {
      const file = await readFile(path.join(process.cwd(), "public", name));
      const mime = name.endsWith(".jpg") ? "image/jpeg" : "image/png";
      return `data:${mime};base64,${file.toString("base64")}`;
    } catch {
      // try next
    }
  }
  return null;
}

/** Force Cloudinary to deliver a plain JPG so Satori/sharp always decode cleanly. */
function asJpg(url: string) {
  if (isCloudinaryUrl(url)) {
    const [prefix, rest] = url.split("/image/upload/");
    const parts = rest.split("/");
    const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
    const publicPath = versionIndex >= 0 ? parts.slice(versionIndex).join("/") : parts.join("/");
    return `${prefix}/image/upload/f_jpg,q_80/${publicPath}`;
  }
  return url;
}

async function imageAsDataUrl(url: string) {
  try {
    const res = await fetch(asJpg(url), {
      cache: "no-store",
      headers: { Accept: "image/jpeg,image/png;q=0.8,*/*;q=0.5" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    if (!/^image\/(jpeg|png|webp)$/i.test(contentType)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength > 4_500_000) return null;
    // Normalize to JPEG bytes for the Satori renderer.
    const jpg = await sharp(buf).rotate().flatten({ background: "#0B0B0B" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

async function firstUsableImage(post: NonNullable<Awaited<ReturnType<typeof getPostBySlug>>> | undefined) {
  if (!post) return null;
  for (const url of postImageUrls(post)) {
    const data = await imageAsDataUrl(url);
    if (data) return data;
  }
  return null;
}

function cardJsx(opts: {
  coverSrc: string | null;
  logoSrc: string | null;
  title: string;
  category: string;
  excerpt: string;
  counts: { views: string; likes: string; comments: string };
  showCounts?: boolean;
  siteMode?: boolean;
}) {
  const { coverSrc, logoSrc, title, category, excerpt, counts, showCounts = true, siteMode = false } = opts;
  const cleanExcerpt = (excerpt || "").replace(/\s+/g, " ").trim();
  const shortExcerpt =
    cleanExcerpt.length > 110
      ? `${cleanExcerpt.slice(0, 109).replace(/\s+\S*$/, "")}...`
      : cleanExcerpt;

  // Site/homepage card: clean brand card featuring the platform icon only.
  // No story photo, no watermark bar, no duplicate logo background.
  if (siteMode) {
    return (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0B0B0B 0%, #24090C 55%, #2A1E00 100%)",
          color: "white",
          fontFamily: "Arial, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, rgba(225,29,42,0.25), rgba(201,151,0,0.16) 60%, rgba(0,0,0,0) 100%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
            <img
              src={logoSrc}
              alt="DE SENSATIONAL MEDIA"
              width={230}
              height={230}
              style={{
                width: 230,
                height: 230,
                borderRadius: 36,
                objectFit: "cover",
                border: "4px solid #C99700",
                background: "#111",
              }}
            />
          ) : null}
          <div style={{ fontSize: 52, fontWeight: 900, letterSpacing: -1, color: "#FFFFFF" }}>
            DE SENSATIONAL MEDIA
          </div>
          <div style={{ fontSize: 24, fontWeight: 600, color: "#F3D58A" }}>{siteLinks.site.tagline}</div>
          <div style={{ fontSize: 18, color: "#D4D4D4" }}>{siteLinks.site.domain}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: coverSrc
          ? "#0B0B0B"
          : "linear-gradient(135deg, #E11D2A 0%, #7F0A12 42%, #1F2937 100%)",
        color: "white",
        fontFamily: "Arial, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {coverSrc ? (
        // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
        <img
          src={coverSrc}
          alt=""
          width={1200}
          height={630}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : null}

      {/* Dark overlay so text/watermark stays readable over any post photo */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: coverSrc
            ? "linear-gradient(to top, rgba(0,0,0,0.94) 0%, rgba(0,0,0,0.60) 38%, rgba(0,0,0,0.20) 70%, rgba(0,0,0,0.30) 100%)"
            : "linear-gradient(135deg, rgba(201,151,0,0.22), rgba(225,29,42,0.18) 45%, rgba(0,0,0,0) 75%)",
        }}
      />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(225,29,42,0.20) 0%, rgba(0,0,0,0) 40%)" }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "40px 48px 0 48px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
            <img
              src={logoSrc}
              alt="DE SENSATIONAL MEDIA"
              width={58}
              height={58}
              style={{ width: 58, height: 58, borderRadius: 14, objectFit: "cover", border: "2px solid #C99700", background: "#111" }}
            />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#F3D58A", letterSpacing: 3, marginBottom: 4 }}>DE</span>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#C99700", letterSpacing: -0.3 }}>SENSATIONAL</span>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#FFFFFF", marginTop: 2, letterSpacing: -0.3 }}>MEDIA</span>
          </div>
        </div>

        <div style={{ display: "flex", padding: "10px 18px", borderRadius: 999, background: "#E11D2A", color: "white", fontSize: 18, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1 }}>
          {category}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: "0 48px 44px 48px", position: "relative" }}>
        <div style={{ fontSize: title.length > 70 ? 52 : 62, fontWeight: 900, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1040, textShadow: "0 4px 24px rgba(0,0,0,0.45)" }}>
          {title}
        </div>
        {shortExcerpt ? (
          <div style={{ fontSize: 24, lineHeight: 1.4, color: "#F3F4F6", maxWidth: 980, textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}>
            {shortExcerpt}
          </div>
        ) : null}

        {/* Watermark / bottom bar: brand + rounded views, likes and comments */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
            padding: "12px 18px",
            borderRadius: 16,
            background: "rgba(11,11,11,0.88)",
            border: "1px solid rgba(201,151,0,0.45)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
              <img
                src={logoSrc}
                alt=""
                width={34}
                height={34}
                style={{ width: 34, height: 34, borderRadius: 8, objectFit: "cover", border: "1px solid rgba(201,151,0,0.7)" }}
              />
            ) : null}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, color: "#F3D58A", fontWeight: 900, letterSpacing: 0.4 }}>DE SENSATIONAL MEDIA</span>
              <span style={{ fontSize: 12, color: "#D4D4D4", marginTop: 2 }}>{siteLinks.site.domain}</span>
            </div>
          </div>
          {showCounts ? (
            <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 15, fontWeight: 800, color: "#FFFFFF" }}>
              <span>{counts.views} views</span>
              <span style={{ color: "#C99700" }}>•</span>
              <span>{counts.likes} likes</span>
              <span style={{ color: "#C99700" }}>•</span>
              <span>{counts.comments} comments</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  // Empty slug must NOT hit /api/posts/ (that returns the post list, which used to
  // make the site card render a random story image with a watermark bar).
  const [post, logoSrc] = await Promise.all([slug ? getPostBySlug(slug) : Promise.resolve(undefined), logoDataUrl()]);
  const coverSrc = await firstUsableImage(post);

  const title = post?.title || "DE SENSATIONAL MEDIA";
  const category = post ? (CATEGORY_LABELS[post.category as Category] || "News") : "Latest Stories";
  const excerpt = post?.excerpt || "Independent reporting on news, entertainment, sports, academics, and finance.";
  const counts = post
    ? engagementCounts(post)
    : { views: "0", likes: "0", comments: "0" };

  try {
    const png = new ImageResponse(
      cardJsx({ coverSrc, logoSrc, title, category, excerpt, counts, showCounts: Boolean(post), siteMode: !post }),
      { width: 1200, height: 630 },
    );
    const jpg = await sharp(Buffer.from(await png.arrayBuffer()))
      .flatten({ background: "#0B0B0B" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    return new Response(new Uint8Array(jpg), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("OG image render failed, using branded logo fallback:", err);
    try {
      const png = new ImageResponse(
        cardJsx({ coverSrc: null, logoSrc, title: "DE SENSATIONAL MEDIA", category: "Latest Stories", excerpt: siteLinks.site.tagline, counts, showCounts: false, siteMode: !post }),
        { width: 1200, height: 630 },
      );
      const jpg = await sharp(Buffer.from(await png.arrayBuffer()))
        .flatten({ background: "#0B0B0B" })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();
      return new Response(new Uint8Array(jpg), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
        },
      });
    } catch {
      // Final fallback: serve the site logo directly so the preview is never blank.
      const logo = logoSrc
        ? Buffer.from(logoSrc.split(",")[1] || "", "base64")
        : Buffer.alloc(0);
      if (logo.length) {
        return new Response(new Uint8Array(logo), {
          headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" },
        });
      }
      return new Response("Preview unavailable", { status: 500 });
    }
  }
}
