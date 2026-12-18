import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/blog-data";
import { CATEGORY_LABELS } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const post = await getPostBySlug(slug);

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
            {/* Logo mark */}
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
          {/* watermark with small logo on left */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#D4D4D4" }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: "#111",
                border: "1px solid #C99700",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 900,
                color: "#C99700",
              }}
            >
              SM
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#F3D58A", letterSpacing: 1 }}>DE SENSATIONAL MEDIA</span>
              <span style={{ fontSize: 14, color: "#A3A3A3" }}>{siteLinks.site.domain}</span>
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
