import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPostBySlug } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

async function logoDataUrl() {
  try {
    const file = await readFile(path.join(process.cwd(), "public", "logo.png"));
    return `data:image/png;base64,${file.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const [post, logoSrc] = await Promise.all([getPostBySlug(slug), logoDataUrl()]);

  const title = post?.title || "DE SENSATIONAL MEDIA";
  const category = post ? CATEGORY_LABELS[post.category as Category] : "Hot Gist. Fresh As E Drop.";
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
          background: "#0B0B0B",
          color: "white",
          padding: "56px 64px",
          fontFamily: "Arial, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(201,151,0,0.22), rgba(225,29,42,0.18) 45%, rgba(0,0,0,0) 75%)" }} />
        <div style={{ position: "absolute", right: -40, top: -30, width: 260, height: 260, borderRadius: 9999, border: "1px solid rgba(201,151,0,0.25)" }} />
        <div style={{ position: "absolute", right: -10, top: 0, width: 200, height: 200, borderRadius: 9999, border: "1px solid rgba(201,151,0,0.18)" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
              <img
                src={logoSrc}
                alt="DE SENSATIONAL MEDIA"
                width={76}
                height={76}
                style={{ width: 76, height: 76, borderRadius: 18, objectFit: "cover", border: "2px solid #C99700" }}
              />
            ) : (
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 18,
                  background: "linear-gradient(180deg, #1A1A1A 0%, #0B0B0B 100%)",
                  border: "2px solid #C99700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 900, color: "#C99700", letterSpacing: 2, lineHeight: 1 }}>DE</span>
                <span style={{ fontSize: 28, fontWeight: 900, color: "#FFFFFF", lineHeight: 1, marginTop: 4 }}>SM</span>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#D4D4D4", letterSpacing: 4, marginBottom: 6 }}>DE</span>
              <span style={{ fontSize: 38, fontWeight: 900, color: "#C99700", letterSpacing: -0.5 }}>SENSATIONAL</span>
              <span style={{ fontSize: 38, fontWeight: 900, color: "#FFFFFF", marginTop: 2, letterSpacing: -0.5 }}>MEDIA</span>
            </div>
          </div>

          <div style={{ display: "flex", padding: "10px 18px", borderRadius: 999, background: "#E11D2A", color: "white", fontSize: 20, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1 }}>
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 20, marginBottom: 20 }}>
          <div style={{ fontSize: title.length > 70 ? 56 : 66, fontWeight: 900, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1040 }}>
            {title}
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: "#E5E5E5", maxWidth: 980 }}>
            {excerpt.length > 140 ? excerpt.slice(0, 137) + "..." : excerpt}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "1px solid rgba(255,255,255,0.15)", paddingTop: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", fontSize: 24, color: "#F3D58A", fontWeight: 700 }}>Hot Gist. Fresh As E Drop.</div>
            <div style={{ display: "flex", fontSize: 18, color: "#A3A3A3" }}>Hot gist • Entertainment • News • Sports</div>
          </div>
          <div style={{ display: "flex", fontSize: 16, color: "#A3A3A3" }}>{siteLinks.site.domain}</div>
        </div>

        {/* Small watermark icon at left-bottom */}
        <div
          style={{
            position: "absolute",
            left: 22,
            bottom: 18,
            display: "flex",
            alignItems: "center",
            gap: 8,
            opacity: 0.92,
          }}
        >
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/og ImageResponse requires a plain img element.
            <img
              src={logoSrc}
              alt=""
              width={28}
              height={28}
              style={{ width: 28, height: 28, borderRadius: 7, objectFit: "cover", border: "1px solid rgba(201,151,0,0.55)" }}
            />
          ) : (
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: "#111",
                border: "1px solid rgba(201,151,0,0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 8,
                fontWeight: 900,
                color: "#C99700",
              }}
            >
              SM
            </div>
          )}
          <span style={{ fontSize: 11, fontWeight: 800, color: "#F3D58A", letterSpacing: 0.8 }}>DE SENSATIONAL MEDIA</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
