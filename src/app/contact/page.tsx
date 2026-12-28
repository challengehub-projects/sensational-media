import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage } from "@/components/site/trust-page";
import { trustInfo } from "@/lib/trust-pages";

const subjectLink = (subject: string) => `mailto:${trustInfo.contactEmail}?subject=${encodeURIComponent(subject)}`;

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${trustInfo.blogName} for story corrections, copyright or content removal requests, and business enquiries via ${trustInfo.domain}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <TrustPage
      eyebrow={trustInfo.domain}
      title="Contact Us"
      lead={`Have a correction, a copyright concern, or a business proposal for ${trustInfo.blogName}? Email us and we will review your message.`}
      currentPath="/contact"
    >
      <h2>Email us directly</h2>
      <p>
        The best and fastest way to reach {trustInfo.blogName} is by email. We do not publish a phone number or
        a walk-in office address, so please use email for all enquiries.
      </p>
      <p>
        Email address:{" "}
        <a
          href={`mailto:${trustInfo.contactEmail}`}
          className="inline-block rounded-xl bg-red-50 px-4 py-2 font-bold text-[#B8121D]! no-underline! hover:bg-red-100"
        >
          {trustInfo.contactEmail}
        </a>
      </p>

      <h2>Corrections and feedback</h2>
      <p>
        Accuracy matters to us. If you spot a factual error, an outdated detail, a broken link, or a typo in any
        story on {trustInfo.domain}, please let us know. When reporting a correction, include the link (URL) to
        the article, the specific sentence or detail you believe is wrong, and any reliable source we can check.
      </p>
      <p>
        <a href={subjectLink("Correction request - article on " + trustInfo.domain)}>Send a correction request &rarr;</a>
      </p>

      <h2>Copyright and content removal requests</h2>
      <p>
        {trustInfo.blogName} respects the intellectual property rights of writers, photographers, publishers,
        and content owners. If you believe any text, image, video, or other material published on{" "}
        {trustInfo.domain} infringes your copyright or was used without proper permission, contact us so we can
        review it promptly.
      </p>
      <p>To help us handle your request without delay, please include:</p>
      <ul>
        <li>Your full name and the organisation or brand you represent (if any).</li>
        <li>The exact URL(s) of the page(s) on {trustInfo.domain} containing the material.</li>
        <li>A clear description of the copyrighted work and where it was originally published.</li>
        <li>Evidence that you own the rights to the content, or are authorised to act on the owner&apos;s behalf.</li>
        <li>Whether you would like the content removed, credited properly, or updated with permission details.</li>
      </ul>
      <p>
        Once verified, we will review the material and take appropriate action such as adding proper credit,
        updating the content, or removing it.
      </p>
      <p>
        <a href={subjectLink("Copyright / removal request - " + trustInfo.domain)}>
          Send a copyright request &rarr;
        </a>
      </p>

      <h2>Business and advertising enquiries</h2>
      <p>
        For partnerships, sponsored content proposals, brand collaborations, media enquiries, or general
        business questions related to {trustInfo.blogName}, send an email with a short summary of your proposal,
        your organisation name, and a way to reach you. Please note that paid partnerships, where we agree to
        them, will be handled transparently.
      </p>
      <p>
        <a href={subjectLink("Business enquiry for " + trustInfo.blogName)}>Send a business enquiry &rarr;</a>
      </p>

      <h2>General questions</h2>
      <p>
        You can also read our <Link href="/about">About page</Link> to learn more about what we publish, our{" "}
        <Link href="/privacy-policy">Privacy Policy</Link> to see how personal information is handled, and our{" "}
        <Link href="/disclaimer">Disclaimer</Link> for information about the nature of our content.
      </p>
    </TrustPage>
  );
}
