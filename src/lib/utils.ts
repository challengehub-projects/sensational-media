import type { Category } from "./types";

export const CATEGORY_LABELS: Record<Category, string> = {
  "futo-gist": "FUTO Gist",
  entertainment: "Entertainment",
  news: "News",
  sports: "Sports",
  academics: "Academics",
  finance: "Finance",
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function categoryHref(category: Category): string {
  return `/category/${category}`;
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
