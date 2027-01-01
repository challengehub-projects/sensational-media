import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage } from "@/components/site/trust-page";
import { siteLinks } from "@/lib/site-links";
import { trustInfo } from "@/lib/trust-pages";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn what ${trustInfo.blogName} (${trustInfo.domain}) covers, who our readers are, and what stories you can expect on our entertainment, news, sports, academics, and finance blog.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <TrustPage
      eyebrow={trustInfo.domain}
      title="About Us"
      lead={`${trustInfo.blogName} is an online blog focused on ${trustInfo.blogTopic}, written for readers who want the gist explained clearly and without unnecessary noise.`}
      currentPath="/about"
    >
      <h2>What this blog is about</h2>
      <p>
        {trustInfo.blogName} ({trustInfo.domain}) is an independent online publication covering{" "}
        {trustInfo.blogTopic}. Our focus is simple: publish stories people are already talking about, explain
        what is happening in plain language, and give readers context they can understand on their phone or
        laptop without digging through long, confusing write-ups.
      </p>
      <p>
        Our tagline is &ldquo;{siteLinks.site.tagline}&rdquo; because we believe interesting stories should be
        easy to find, easy to read, and easy to share with friends and family.
      </p>

      <h2>Who we are writing for</h2>
      <p>
        This blog is for everyday readers, students, young professionals, sports fans, and anyone in Nigeria
        and the diaspora who wants to stay up to date with entertainment, trending news, sports reactions,
        academic updates, and practical money topics. Whether you have five minutes between classes, lectures,
        or work, you should be able to catch up on what matters and move on.
      </p>

      <h2>What readers will find here</h2>
      <ul>
        <li>
          <strong>Entertainment:</strong> celebrity gist, music conversations, internet trends, viral moments,
          and pop-culture stories people are discussing.
        </li>
        <li>
          <strong>News:</strong> important local and general news explained in straightforward English so
          readers understand what happened and why it matters.
        </li>
        <li>
          <strong>Sports:</strong> match highlights and reactions, football talking points, player and club
          discussions, and major sports headlines.
        </li>
        <li>
          <strong>Academics:</strong> school and campus updates, study and exam tips, admissions and student-life
          topics that help students plan and stay informed.
        </li>
        <li>
          <strong>Finance:</strong> everyday money topics, budgeting and savings ideas, fees and expenses, and
          practical conversations about making smart financial choices.
        </li>
      </ul>
      <p>
        You can browse each of these sections from the navigation menu on{" "}
        <Link href="/">our homepage</Link> or use <Link href="/search">Search</Link> to find specific stories.
      </p>

      <h2>How we approach our stories</h2>
      <p>
        We aim to write clearly and responsibly. News and trending stories move fast, and details can change
        after an initial report. Where a story involves school rules, official announcements, money decisions,
        or public records, readers should always confirm the final details with the relevant official source.
        Our <Link href="/disclaimer">Disclaimer</Link> explains this in more detail.
      </p>
      <p>
        If we publish something inaccurate or outdated, we want to fix it. Readers can flag errors at any time
        through our <Link href="/contact">Contact page</Link>, and we review correction requests seriously.
      </p>

      <h2>Join our community</h2>
      <p>
        {trustInfo.blogName} is also a community. Beyond reading on {trustInfo.domain}, you can follow our
        updates and join the conversation through our community channels:
      </p>
      <ul>
        <li>
          <a href={siteLinks.groups.whatsapp.href} target="_blank" rel="noreferrer">
            Join our WhatsApp channel
          </a>{" "}
          to get new stories delivered straight to your WhatsApp updates.
        </li>
        <li>
          <a href={siteLinks.groups.facebook.href} target="_blank" rel="noreferrer">
            Join our Facebook group
          </a>{" "}
          to discuss stories and react with other readers.
        </li>
      </ul>
      <p>
        Have a story tip, correction, or question for us? Visit our <Link href="/contact">Contact page</Link> to
        reach out by email.
      </p>
    </TrustPage>
  );
}
