import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage } from "@/components/site/trust-page";
import { trustInfo } from "@/lib/trust-pages";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${trustInfo.blogName} (${trustInfo.domain}): cookies, analytics, log data, Google AdSense advertising cookies and opt-out choices, email handling, and children's privacy.`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <TrustPage
      eyebrow={trustInfo.domain}
      title="Privacy Policy"
      lead={`This Privacy Policy explains what information ${trustInfo.blogName} collects when you visit ${trustInfo.domain}, how it is used, and the choices you have.`}
      currentPath="/privacy-policy"
      lastUpdated={trustInfo.lastUpdated}
    >
      <p>
        Welcome to {trustInfo.blogName} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), accessible at{" "}
        {trustInfo.domain}. Your privacy matters to us, and this page explains in simple, clear English what
        data is collected on this website, why it is collected, and how you can control it. By using this
        website, you agree to the practices described in this Privacy Policy.
      </p>

      <h2>1. Information we collect</h2>
      <p>We collect a small amount of information to run the blog, keep it secure, and improve our stories.</p>
      <ul>
        <li>
          <strong>Log data:</strong> Like most websites, our servers and hosting providers automatically record
          standard technical details when you visit. This can include your IP address, browser type and version,
          device type, operating system, referring page, pages you visit on our site, and the date and time of
          your visit. This information is used for security, troubleshooting, and understanding general site
          traffic, not to personally identify you for advertising by us directly.
        </li>
        <li>
          <strong>Cookies and local browser storage:</strong> We may store small pieces of data on your browser
          so the site works smoothly and remembers basic preferences — for example, remembering a guest
          nickname or guest identifier when you comment or react to posts, or remembering that you chose to
          receive notifications.
        </li>
        <li>
          <strong>Information you choose to give us:</strong> If you leave a comment, react to a post, subscribe
          to updates, register for push notifications, or email us, we receive the details you submit — such as
          a display name, comment text, email address (where applicable), or a browser push subscription token.
        </li>
      </ul>

      <h2>2. Cookies and analytics</h2>
      <p>
        Cookies are small text files placed on your device by a website. We may use cookies or similar browser
        storage for essential site functions and to understand how readers use the site.
      </p>
      <p>
        We may use analytics tools (such as Google Analytics or similar services) to see aggregated information
        like which articles are popular, how visitors find us, and which devices or browsers people use. This
        helps us write better stories and improve page speed. Analytics providers may set their own cookies and
        process data under their own privacy policies.
      </p>
      <p>
        You can disable or delete cookies at any time in your browser settings. Please note that if you block
        all cookies, some features (such as remembering comment details) may not work as expected.
      </p>

      <h2>3. Google AdSense and third-party advertising</h2>
      <p>
        We may display advertisements served by Google AdSense and other third-party advertising vendors on{" "}
        {trustInfo.domain} to help support the cost of running this blog.
      </p>
      <ul>
        <li>
          Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to
          this website or other websites.
        </li>
        <li>
          Google&apos;s use of advertising cookies (such as its AdSense or DoubleClick cookies) enables it and
          its partners to serve ads to our users based on their visits to this site and/or other sites on the
          internet.
        </li>
        <li>
          Third-party ad servers or ad networks may also use technologies like cookies, JavaScript, or web
          beacons in their advertisements and links that appear on our site. These are sent directly to your
          browser and automatically receive your IP address. They may be used to measure ad effectiveness and
          personalise ad content. {trustInfo.blogName} has no access to or control over cookies used by
          third-party advertisers.
        </li>
      </ul>
      <p>
        <strong>Opting out of personalised ads:</strong> You may opt out of personalised advertising at any time
        by visiting{" "}
        <a href="https://adssettings.google.com/" target="_blank" rel="noreferrer">
          Google Ads Settings
        </a>{" "}
        (<span className="break-all">https://adssettings.google.com/</span>). You can also manage cookies used by
        other third-party vendors by visiting{" "}
        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noreferrer">
          www.aboutads.info
        </a>
        . To learn more about how Google uses information from sites that use its services, visit{" "}
        <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">
          How Google uses information from sites or apps that use our services
        </a>
        .
      </p>

      <h2>4. Push notifications and subscriptions</h2>
      <p>
        If you choose to turn on browser push notifications, our site requests permission through your browser
        and stores a notification token provided by our push service (Google Firebase Cloud Messaging) so we
        can send you alerts about new stories. No personal name is required to enable notifications. You can
        switch notifications off at any time in your browser&apos;s site settings or by using the notification
        button on our website. If you subscribe to updates with your email address, we use it only to send the
        updates you asked for, and you can ask us to remove your subscription at any time.
      </p>

      <h2>5. Comments and guest interactions</h2>
      <p>
        When you comment on a story or react to a post, the display name and text you submit are visible to other
        readers on the public page. Please do not post sensitive personal information (such as phone numbers,
        home addresses, passwords, or bank details) in public comments. You are responsible for the content you
        choose to make public.
      </p>

      <h2>6. How we use contact emails</h2>
      <p>
        If you email us at <a href={`mailto:${trustInfo.contactEmail}`}>{trustInfo.contactEmail}</a> — for
        example to report a correction, send a copyright notice, or make a business enquiry — we use your email
        address and message only to read, review, and respond to your request and to keep a record of the
        correspondence where necessary. We do not sell your email address or share it with third parties for
        their own marketing.
      </p>

      <h2>7. External links and third-party services</h2>
      <p>
        Our website contains links to external platforms such as WhatsApp, Facebook, Instagram, and other
        third-party websites. When you click those links and leave {trustInfo.domain}, you are governed by the
        privacy policies of those external sites, not this policy. We encourage you to read their privacy
        policies before sharing personal information with them.
      </p>

      <h2>8. Children&apos;s privacy</h2>
      <p>
        {trustInfo.blogName} does not knowingly collect personally identifiable information from children under
        the age of 13 (or the minimum age required by applicable local law). Our website and general-audience
        articles are intended for a broad audience and are not directed specifically at young children. If you
        are a parent or guardian and believe your child has provided us with personal information — for example
        through a comment — please contact us at{" "}
        <a href={`mailto:${trustInfo.contactEmail}`}>{trustInfo.contactEmail}</a> so we can review and remove it
        promptly.
      </p>

      <h2>9. Data retention and security</h2>
      <p>
        We keep information only for as long as needed for the purposes described in this policy — such as
        maintaining comments on a post, providing subscribed updates, answering enquiries, or meeting security
        and legal obligations. We take reasonable measures to protect information under our control, but no
        method of transmission or storage over the internet is completely secure.
      </p>

      <h2>10. Updates to this Privacy Policy</h2>
      <p>
        We may update this Privacy Policy from time to time to reflect changes to our website, advertising
        partners, or legal requirements. When we make changes, we will update the &ldquo;Last updated&rdquo; date
        shown at the top of this page. We encourage you to review this page periodically so you stay informed.
      </p>

      <h2>11. Contact us about privacy</h2>
      <p>
        If you have any questions about this Privacy Policy, want to request removal of personal information you
        shared with us, or want to exercise your data protection rights, please contact us by email at{" "}
        <a href={`mailto:${trustInfo.contactEmail}`}>{trustInfo.contactEmail}</a>. You can also visit our{" "}
        <Link href="/contact">Contact page</Link> for other ways to reach us.
      </p>
    </TrustPage>
  );
}
