import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage } from "@/components/site/trust-page";
import { trustInfo } from "@/lib/trust-pages";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: `Disclaimer for ${trustInfo.blogName} (${trustInfo.domain}): general information only, no guarantee of accuracy, verify from official sources, external links, and limitation of liability.`,
  alternates: { canonical: "/disclaimer" },
};

export default function DisclaimerPage() {
  return (
    <TrustPage
      eyebrow={trustInfo.domain}
      title="Disclaimer"
      lead={`Please read this Disclaimer carefully before relying on any article, gist, or information published on ${trustInfo.domain}.`}
      currentPath="/disclaimer"
      lastUpdated={trustInfo.lastUpdated}
    >
      <p>
        The information provided on {trustInfo.blogName} ({trustInfo.domain}) is published in good faith and for
        general informational and entertainment purposes only. By accessing and using this website, you accept
        this Disclaimer in full.
      </p>

      <h2>1. General information only</h2>
      <p>
        All articles, news reports, gist, reviews, tips, and opinions on {trustInfo.domain} are intended for
        general information and discussion. Nothing on this blog should be taken as personalised professional
        advice of any kind — including financial, investment, tax, legal, medical, career, or academic advising.
        Always seek advice from a qualified professional or the relevant institution regarding your specific
        situation.
      </p>

      <h2>2. Accuracy and completeness are not guaranteed</h2>
      <p>
        While we work to make our stories accurate and up to date, {trustInfo.blogName} makes no warranties or
        representations of any kind — express or implied — about the completeness, accuracy, reliability,
        suitability, or timeliness of any information on this website.
      </p>
      <p>
        News, entertainment gist, sports updates, school announcements, and online trends can develop or change
        quickly. Details available at the time a story is published may later turn out to be incomplete, revised,
        or different from early reports. If you notice something that needs correcting, please tell us via our{" "}
        <Link href="/contact">Contact page</Link> so we can review it.
      </p>

      <h2>3. Verify from official sources before acting</h2>
      <p>
        Readers should always verify important facts with official sources before making decisions or taking
        action based on anything they read here. This is especially important for topics such as:
      </p>
      <ul>
        <li>
          <strong>Academics:</strong> admissions, fees, school resumption dates, examination timetables,
          scholarships, and institutional rules — always confirm with your school or the official examination
          body.
        </li>
        <li>
          <strong>Finance and money:</strong> budgets, savings, loans, fees, or market-related topics — never
          make financial commitments based solely on blog content without independent research and professional
          guidance where needed.
        </li>
        <li>
          <strong>News and public events:</strong> government policies, regulations, safety information, and
          official statements — confirm with the relevant government agency or official announcement.
        </li>
      </ul>

      <h2>4. External links are not controlled by us</h2>
      <p>
        {trustInfo.domain} may contain links to external websites, social media pages, documents, or services
        that are not owned or controlled by us. Following those links takes you away from our site. We have no
        control over the content, accuracy, availability, or privacy practices of those external websites, and
        the inclusion of any link does not necessarily imply a recommendation or endorsement of the views
        expressed within them. Visiting third-party links is at your own discretion and risk.
      </p>

      <h2>5. Comments and opinions from readers</h2>
      <p>
        Views and opinions expressed in user comments on {trustInfo.domain} belong to the individual authors
        posting them, not to {trustInfo.blogName}. We are not responsible for the accuracy, reliability, or
        lawfulness of reader-submitted comments. We reserve the right to moderate or remove comments that violate
        our standards or applicable laws.
      </p>

      <h2>6. Limitation of liability</h2>
      <p>
        Under no circumstances shall {trustInfo.blogName}, its publishers, writers, or contributors be held
        liable for any loss, damage, injury, missed deadline, financial loss, or other consequence arising out of
        or in connection with your use of this website, reliance on any content published here, or any action or
        decision you take based on blog content or external links on this website. Your use of any information
        on {trustInfo.domain} is strictly at your own risk.
      </p>

      <h2>7. Changes to this Disclaimer</h2>
      <p>
        We may update or amend this Disclaimer from time to time as our blog evolves. Any changes will be posted
        on this page with an updated &ldquo;Last updated&rdquo; date. For questions about this Disclaimer, please
        contact us at <a href={`mailto:${trustInfo.contactEmail}`}>{trustInfo.contactEmail}</a> or through our{" "}
        <Link href="/contact">Contact page</Link>.
      </p>
    </TrustPage>
  );
}
