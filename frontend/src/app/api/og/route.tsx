import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPostBySlug } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";
import type { Category, Post } from "@/lib/types";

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

async function imageAsDataUrl(url: string) {
  try {
    const res = await fetch(url, {
      cache: "force-cache",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // avoid huge payloads
    if (buf.byteLength > 4_500_000) return null;
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Cover image first, then the first image inside the post content/gallery. */
function imageCandidates(post: Post | null | undefined): string[] {
  if (!post) return [];
  const fromBody = post.body.flatMap((paragraph) => {
    const urls = paragraph.match(/https?:\/\/[^\s"')<>]+/g) ?? [];
    return urls.filter((url) => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url));
  });
  return [post.coverImage, ...fromBody, ...post.gallery.map((item) => item.url)].filter(
    (url): url is string => /^https?:\/\//i.test(url || ""),
  );
}

async function firstUsableImage(post: Post | null | undefined): Promise<string | null> {
  for (const url of imageCandidates(post)) {
    const data = await imageAsDataUrl(url);
    if (data) return data;
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const [post, logoSrc] = await Promise.all([getPostBySlug(slug), logoDataUrl()]);
  const coverSrc = await firstUsableImage(post);

  const title = post?.title || "DE SENSATIONAL MEDIA";
  const category = post ? (CATEGORY_LABELS[post.category as Category] || "Hot Gist") : "Hot Gist. Fresh As E Drop.";
  const excerpt = post?.excerpt || "Hot campus gist, entertainment, news, sports, academics and finance.";

  return new ImageResponse(
    (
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
              ? "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.58) 35%, rgba(0,0,0,0.22) 68%, rgba(0,0,0,0.30) 100%)"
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
            ) : (
              <div style={{ width: 54, height: 54, borderRadius: 14, background: "#111", border: "2px solid #C99700", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: "#C99700", lineHeight: 1 }}>DE</span>
                <span style={{ fontSize: 20, fontWeight: 900, color: "#fff", lineHeight: 1, marginTop: 2 }}>SM</span>
              </div>
            )}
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
          <div style={{ fontSize: 24, lineHeight: 1.4, color: "#F3F4F6", maxWidth: 980, textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}>
            {(() => {
              const clean = (excerpt || "").replace(/\s+/g, " ").trim();
              const max = 110;
              if (clean.length <= max) return clean;
              const cut = clean.slice(0, max - 1);
              const space = cut.lastIndexOf(" ");
              return `${(space > 60 ? cut.slice(0, space) : cut).trim()}...`;
            })()}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
                <img
                  src={logoSrc}
                  alt=""
                  width={30}
                  height={30}
                  style={{ width: 30, height: 30, borderRadius: 8, objectFit: "cover", border: "1px solid rgba(201,151,0,0.7)" }}
                />
              ) : null}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 18, color: "#F3D58A", fontWeight: 800 }}>Hot Gist. Fresh As E Drop.</span>
                <span style={{ fontSize: 13, color: "#D4D4D4", marginTop: 2 }}>{siteLinks.site.domain}</span>
              </div>
            </div>
            <div style={{ display: "flex", padding: "8px 14px", borderRadius: 999, background: "rgba(0,0,0,0.45)", border: "1px solid rgba(255,255,255,0.18)", fontSize: 13, fontWeight: 700, color: "#F5F5F5" }}>
              {siteLinks.site.domain}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
