import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { social } from "@/lib/seo";

const TITLE = "Terms of Use";
const DESCRIPTION = "The terms for using Nousophia: accounts, your notes, the AI dialogue, the texts in the library, and our limits of responsibility.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/terms" },
  ...social(TITLE, DESCRIPTION, "/terms"),
};

export default function TermsPage() {
  return (
    <LegalPage kicker="Terms" title="Terms of use" updated="2026-12-24">
      <p>
        These terms apply when you use Nousophia (nousophia.com), which is run by Aydin Nasibli. By using the site you agree to them. If you don&rsquo;t,
        please don&rsquo;t use it. How we handle your data is set out in the <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>What Nousophia is</h2>
      <p>
        Nousophia is a free map of the world&rsquo;s philosophy for curious readers: thinkers, schools, how they
        influenced each other, guided paths and books to read. It is meant for learning and general interest. It is not
        academic, professional or any other kind of advice, and it is no substitute for the primary sources and the
        scholarship on them.
      </p>

      <h2>Accuracy</h2>
      <p>
        We work to make the content accurate, but philosophy is full of disputed readings, uncertain dates and
        contested lines of influence, and we make mistakes. Content is provided as it is, without any promise that it
        is complete or correct. If you find an error, please tell us at <Mail />.
      </p>

      <h2>Your account</h2>
      <p>
        You can read everything without an account. An account lets you keep notes, track your progress and use the
        dialogue. Keep your sign-in details to yourself; you are responsible for what happens under your account. You
        can stop using the site at any time and delete your account from your <Link href="/profile">profile</Link>.
      </p>

      <h2>Your notes</h2>
      <p>
        What you write in your notes is yours. You let us store it and show it back to you, which is all we use it for.
        Notes are private to your account.
      </p>

      <h2>The dialogue</h2>
      <p>
        The <Link href="/dialogue">dialogue</Link> lets you put questions to a historical thinker. The replies are
        written by an AI model (OpenAI&rsquo;s), not by the thinker and not by us. They imitate how the thinker might
        answer and can be wrong, anachronistic or simply invented, including quotations and references. Check anything
        that matters against the sources. Don&rsquo;t rely on the dialogue for medical, legal, financial or
        psychological advice.
      </p>
      <p>
        We limit how many messages each account can send, and we may limit or stop access for anyone who abuses the
        dialogue, for example by trying to make it produce harmful or illegal material.
      </p>

      <h2>Acceptable use</h2>
      <p>Please don&rsquo;t:</p>
      <ul>
        <li>break the law, or use the site to harass or harm anyone;</li>
        <li>try to get around rate limits, break into accounts or systems, or disrupt the site;</li>
        <li>scrape or copy the site in bulk in a way that burdens it, or resell its content as your own.</li>
      </ul>
      <p>We may suspend or close accounts that do these things.</p>

      <h2>The content and the texts</h2>
      <p>
        The books in the library come from Project Gutenberg and Wikisource and are in the public domain in the United
        States. Neither project endorses Nousophia. In many other countries a book is protected for longer, often until
        70 years after the death of its author or translator, so some books cannot be opened there. Check the copyright
        law where you live before reusing any of them. The rest of the site (the entries, summaries, maps,
        paths, design and code) belongs to Nousophia. You are welcome to quote short passages with a link back; please
        ask before reproducing more. Portraits and other images belong to their owners and are used under their own
        terms. If you believe something on the site infringes your rights, write to <Mail /> and we will look at it
        promptly.
      </p>

      <h2>Limits of responsibility</h2>
      <p>
        Nousophia is provided free, as it is and as available. We don&rsquo;t promise that it will always be online,
        error-free or kept unchanged, and we may change or remove features. To the extent the law allows, we are not
        liable for any loss arising from your use of the site or reliance on its content, including the dialogue.
        Nothing in these terms limits rights you have under consumer law that cannot be excluded.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. When we do, we will change the date at the top of this page; if the change is
        significant, we will say so on the site. Using Nousophia after that means you accept the new terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <Mail />.
      </p>
    </LegalPage>
  );
}
