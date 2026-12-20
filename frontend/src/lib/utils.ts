import type { Category } from "./types";

export const CATEGORY_LABELS: Record<string, string> = {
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

export function categoryLabel(category: Category): string {
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  return category
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Category";
}

export function categoryHref(category: Category): string {
  return `/category/${category}`;
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
