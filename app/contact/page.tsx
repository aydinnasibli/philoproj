import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { safeJsonLd } from "@/lib/json-ld";
import { breadcrumbs, graph, ORG_ID, social, webPage } from "@/lib/seo";

const TITLE = "Contact";
const DESCRIPTION = "How to reach Nousophia: corrections, suggestions for thinkers and books, account and privacy requests.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  ...social(TITLE, DESCRIPTION, "/contact"),
};

const jsonLd = graph(
  webPage("ContactPage", "/contact", TITLE, DESCRIPTION, { about: { "@id": ORG_ID } }),
  breadcrumbs([["Contact", "/contact"]]),
);

export default function ContactPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <LegalPage kicker="Contact" title="Contact" updated="2026-12-21">
        <p>
          The best way to reach us is by email, at <Mail />. We read everything and usually answer within a few days.
        </p>

        <h2>What to write about</h2>
        <ul>
          <li>
            <strong>Corrections.</strong> A wrong date, a misread idea, an influence that should not be there. Please
            name the page and, if you can, a source.
          </li>
          <li>
            <strong>Suggestions.</strong> A thinker, school or book you would like to see on the map.
          </li>
          <li>
            <strong>Your account and data.</strong> Deleting your account or notes, or a question about the{" "}
            <Link href="/privacy">privacy policy</Link>.
          </li>
          <li>
            <strong>Everything else.</strong> Teaching with Nousophia, press, or partnerships.
          </li>
        </ul>

        <p>
          How the entries are made and checked is set out on the <Link href="/about">about page</Link>.
        </p>
      </LegalPage>
    </>
  );
}
