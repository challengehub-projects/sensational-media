import Image from "next/image";
import Link from "next/link";
import { PostCard } from "@/components/site/post-card";
import { TrendingList } from "@/components/site/trending-list";
import { PushNotificationBox } from "@/components/site/push-notification-box";
import { getHeroPost, getLatestPosts, getTrendingPosts } from "@/lib/blog-data";
import { CATEGORY_LABELS, formatDate } from "@/lib/utils";
import { siteLinks } from "@/lib/site-links";

export const revalidate = 30;

export default async function Home() {
  const [hero, latestAll, trending] = await Promise.all([
    getHeroPost(),
    getLatestPosts(6),
    getTrendingPosts(5),
  ]);
  const latest = latestAll.filter((p) => p.id !== hero.id);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <Link
          href={`/post/${hero.slug}`}
          className="group relative min-h-[420px] overflow-hidden rounded-3xl border border-black/10 bg-zinc-900 shadow-sm sm:min-h-[520px]"
        >
          <Image
            src={hero.coverImage}
            alt={hero.title}
            fill
            priority
            className="object-cover transition duration-500 group-hover:scale-[1.02]"
            sizes="(max-width: 1024px) 100vw, 66vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#E11D2A]/35 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <span className="inline-flex rounded-full bg-[#E11D2A] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
              {CATEGORY_LABELS[hero.category]}
            </span>
            <h1 className="mt-4 max-w-3xl text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
              {hero.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-200 sm:text-base">
              {hero.excerpt}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-zinc-200">
              <span>{formatDate(hero.publishedAt)}</span>
              <span aria-hidden="true">•</span>
              <span>{hero.readTimeMin} min read</span>
              <span className="ml-auto inline-flex items-center rounded-full bg-white px-4 py-2 font-semibold text-zinc-950">
                Read gist →
              </span>
            </div>
          </div>
        </Link>

        <div className="flex flex-col gap-6">
          <TrendingList posts={trending} />
          <PushNotificationBox />
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Fresh off the timeline</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-zinc-950">Latest Gist</h2>
          </div>
          <Link href="/search" className="text-sm font-semibold text-[#E11D2A] hover:text-[#B8121D]">
            Explore stories →
          </Link>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {latest.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-3xl bg-[#0B0B0B] px-6 py-10 text-white sm:px-10">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F87171]">Don&apos;t miss the next hot one</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight">Hot gist moves fast. Catch it first.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300">
              Join the DE SENSATIONAL MEDIA WhatsApp channel for instant updates when a story drops.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={siteLinks.groups.whatsappChannel.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#12813B]"
            >
              Join WhatsApp Channel
            </a>
            <a
              href={siteLinks.groups.facebook.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-[#1877F2] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1468D1]"
            >
              Join Facebook Group
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
