"use client";

export function HighlightText({ text, query }: { text: string; query: string }) {
  const terms = Array.from(
    new Set(
      query
        .trim()
        .split(/\s+/)
        .map((term) => term.trim().toLowerCase())
        .filter((term) => term.length >= 2),
    ),
  );
  if (!terms.length) return <>{text}</>;

  const lower = text.toLowerCase();
  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    while (from < lower.length) {
      const idx = lower.indexOf(term, from);
      if (idx === -1) break;
      ranges.push([idx, idx + term.length]);
      from = idx + term.length;
    }
  }
  if (!ranges.length) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r[0] > last[1]) merged.push([r[0], r[1]]);
    else last[1] = Math.max(last[1], r[1]);
  }

  const out: Array<{ t: string; hit: boolean; key: string }> = [];
  let cursor = 0;
  merged.forEach((r, i) => {
    if (r[0] > cursor) out.push({ t: text.slice(cursor, r[0]), hit: false, key: "g" + i + "-" + cursor });
    out.push({ t: text.slice(r[0], r[1]), hit: true, key: "h" + i + "-" + r[0] });
    cursor = r[1];
  });
  if (cursor < text.length) out.push({ t: text.slice(cursor), hit: false, key: "e" + cursor });

  return (
    <>
      {out.map((part, index) =>
        part.hit ? (
          <mark
            key={part.key}
            className={"rounded px-0.5 py-0 text-inherit ring-1 " + (index % 2 === 0 ? "bg-[#FDE68A] ring-[#F59E0B]/30" : "bg-[#FBCFE8] ring-[#EC4899]/25")}
          >
            {part.t}
          </mark>
        ) : (
          <span key={part.key}>{part.t}</span>
        ),
      )}
    </>
  );
}
