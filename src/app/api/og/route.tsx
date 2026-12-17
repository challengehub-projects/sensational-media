import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/data/posts";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const post = getPostBySlug(slug);

  const title = post?.title || "Sensational Media";
  const category = post ? CATEGORY_LABELS[post.category as Category] : "FUTO Gist, As E Hot";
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
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(201,151,0,0.22), rgba(225,29,42,0.18) 45%, rgba(0,0,0,0) 75%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
              <span style={{ fontSize: 34, fontWeight: 900, color: "#C99700", letterSpacing: -0.5 }}>SENSATIONAL</span>
              <span style={{ fontSize: 34, fontWeight: 900, color: "#FFFFFF", marginTop: 2, letterSpacing: -0.5 }}>MEDIA</span>
            </div>
          </div>
          <div style={{ display: "flex", padding: "10px 18px", borderRadius: 999, background: "#E11D2A", color: "white", fontSize: 20, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1 }}>
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 20, marginBottom: 20 }}>
          <div style={{ fontSize: title.length > 70 ? 58 : 68, fontWeight: 900, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1040 }}>
            {title}
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: "#E5E5E5", maxWidth: 980 }}>
            {excerpt.length > 140 ? excerpt.slice(0, 137) + "..." : excerpt}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,0.15)", paddingTop: 22 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#F3D58A", fontWeight: 700 }}>FUTO Gist, As E Hot.</div>
          <div style={{ display: "flex", fontSize: 22, color: "#D4D4D4" }}>sensationalmedia.ng</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
