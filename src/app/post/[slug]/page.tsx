import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/site/gallery";
import { ShareBar } from "@/components/site/share-bar";
import { LiveViews } from "@/components/site/live-views";
import { PostEngagement } from "@/components/site/post-engagement";
import { PostCard } from "@/components/site/post-card";
import { getPostBySlug, getRelatedPosts } from "@/lib/blog-data";
import { CATEGORY_LABELS, categoryHref, formatDate } from "@/lib/utils";
import { buildOgImage } from "@/lib/og-image";
import { siteLinks } from "@/lib/site-links";

type Props = { params: Promise<{ slug: string }> };

// Fresh metadata + counts the moment a new post is published (no ISR/metadata staleness).
export const dynamic = "force-dynamic";

function teaser(text: string, max = 160) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

/** Per-article structured data so Google targets each story for its own topic. */
function articleJsonLd(post: NonNullable<Awaited<ReturnType<typeof getPostBySlug>>>) {
  const siteUrl = siteLinks.site.url.replace(/\/$/, "");
  const url = `${siteUrl}/post/${post.slug}`;
  const og = buildOgImage(post);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        headline: post.title,
        description: teaser(post.excerpt || post.title, 160),
        image: [og.url],
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        inLanguage: "en-NG",
        author: { "@type": "Organization", name: post.author || "DE SENSATIONAL MEDIA", url: siteUrl },
        publisher: {
          "@type": "Organization",
          name: "DE SENSATIONAL MEDIA",
          url: siteUrl,
          logo: { "@type": "ImageObject", url: `${siteUrl}/icon.jpg` },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        articleSection: CATEGORY_LABELS[post.category],
        keywords: [CATEGORY_LABELS[post.category], ...(post.tags || [])].filter(Boolean).join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: CATEGORY_LABELS[post.category], item: `${siteUrl}${categoryHref(post.category)}` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post not found" };
  const siteUrl = siteLinks.site.url.replace(/\/$/, "");
  const url = `${siteUrl}/post/${post.slug}`;
  // WhatsApp-safe absolute 1200x630 JPG with the watermark/bottom bar baked into the pixels.
  const og = buildOgImage(post);
  // Short teaser only (never the full writeup) so forwards make people curious to tap.
  const description = teaser(post.excerpt || post.title, 160);
  const socialTitle = post.title;
  const keywords = [
    post.title,
    CATEGORY_LABELS[post.category],
    "DE SENSATIONAL MEDIA",
    ...(post.tags || []),
  ].filter(Boolean);
  return {
    title: post.title,
    description,
    keywords,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      title: socialTitle,
      description,
      url,
      type: "article",
      siteName: "DE SENSATIONAL MEDIA",
      locale: "en_NG",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: [post.author],
      section: CATEGORY_LABELS[post.category],
      tags: keywords,
      images: [
        {
          url: og.url,
          secureUrl: og.url,
          type: og.type,
          width: og.width,
          height: og.height,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@desensationalmedia",
      title: socialTitle,
      description,
      images: [{ url: og.url, alt: post.title }],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const related = await getRelatedPosts(post, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleJsonLd(post) }}
      />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-zinc-500">
          <Link href="/" className="hover:text-[#E11D2A]">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href={categoryHref(post.category)} className="hover:text-[#E11D2A]">
            {CATEGORY_LABELS[post.category]}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-zinc-700">{post.title}</span>
        </nav>

        <header className="mt-5">
          <Link
            href={categoryHref(post.category)}
            className="inline-flex rounded-full bg-[#E11D2A] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white"
          >
            {CATEGORY_LABELS[post.category]}
          </Link>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-zinc-950 sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-zinc-600">{post.excerpt}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-black/8 py-4 text-sm text-zinc-600">
            <span className="font-medium text-zinc-900">By {post.author}</span>
            <span aria-hidden="true">•</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            <span aria-hidden="true">•</span>
            <span title="Estimated from the story word count (about 200 words per minute)">
              About {Math.max(1, post.readTimeMin)} min read
            </span>
            <span aria-hidden="true">•</span>
            <LiveViews slug={post.slug} initialViews={post.views} />
          </div>
        </header>

        <div className="mt-6">
          <Gallery images={post.gallery.length ? post.gallery : [{ url: post.coverImage, alt: post.title }]} title={post.title} />
        </div>

        <PostEngagement
          slug={post.slug}
          title={post.title}
          initialViews={post.views}
          initialLikes={post.likes}
          initialComments={post.comments}
          commentMode={post.commentMode ?? "open"}
        />

        {/* Ad slot placeholder (disabled for now) */}

        <article className="mt-8 space-y-5 text-[17px] leading-8 text-zinc-800">
          {post.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </article>

        {/* Ad slot placeholder (disabled for now) */}

        <div className="mt-8 rounded-2xl bg-[#FFF8F8] p-5">
          <p className="text-sm font-semibold text-zinc-900">Enjoying this gist?</p>
          <p className="mt-1 text-sm text-zinc-600">Share it with your people on WhatsApp — it helps DE SENSATIONAL MEDIA grow.</p>
          <div className="mt-4">
            <ShareBar title={post.title} slug={post.slug} />
          </div>
        </div>

        {/* Ad slot placeholder (disabled for now) */}
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">More like this</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Related Gist</h2>
            </div>
            <Link href={categoryHref(post.category)} className="text-sm font-semibold text-[#E11D2A] hover:text-[#B8121D]">
              More {CATEGORY_LABELS[post.category]} →
            </Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {related.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </main>
    </>
  );
}
