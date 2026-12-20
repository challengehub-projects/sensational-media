import { NextResponse } from "next/server";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "https://dsm-server-gu92.onrender.com").replace(/\/$/, "");

const FALLBACK = [
  { slug: "entertainment", label: "Entertainment" },
  { slug: "news", label: "News" },
  { slug: "sports", label: "Sports" },
  { slug: "academics", label: "Academics" },
  { slug: "finance", label: "Finance" },
];

export async function GET() {
  try {
    const res = await fetch(`${API_URL}/api/categories`, { next: { revalidate: 300, tags: ["categories"] } });
    if (!res.ok) throw new Error("bad");
    const json = (await res.json()) as { ok?: boolean; data?: { items?: Array<{ slug: string; label: string; sortOrder?: number }> } };
    const items = (json.data?.items ?? [])
      .map((c) => ({ slug: String(c.slug || ""), label: String(c.label || c.slug || ""), sortOrder: Number(c.sortOrder ?? 999) }))
      .filter((c) => c.slug && c.label)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    return NextResponse.json(
      { items: items.length ? items : FALLBACK },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } },
    );
  } catch {
    return NextResponse.json(
      { items: FALLBACK },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  }
}
