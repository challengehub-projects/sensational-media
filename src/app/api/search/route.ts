import { NextResponse } from "next/server";
import { searchPosts } from "@/lib/blog-data";

function normalize(q: string) {
  return q.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = normalize(searchParams.get("q") || "");
  if (q.length < 2) {
    return NextResponse.json(
      { ok: true, q, items: [] },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  }

  const results = await searchPosts(q);
  const items = results.slice(0, 6).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    category: p.category,
    publishedAt: p.publishedAt,
    readTimeMin: p.readTimeMin,
  }));

  return NextResponse.json(
    { ok: true, q, items },
    {
      headers: {
        // Cache by full URL (including q) at CDN/browser edge; stale-while-revalidate avoids hammering origin.
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
      },
    },
  );
}
