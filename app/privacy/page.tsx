import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";
import { social } from "@/lib/seo";
import CookieSettingsButton from "@/components/consent/CookieSettingsButton";

const TITLE = "Privacy Policy";
const DESCRIPTION = "What Nousophia collects when you read, sign in, take notes or talk with a thinker, who handles it, and how to have it deleted.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  ...social(TITLE, DESCRIPTION, "/privacy"),
};

export default function PrivacyPage() {
  return (
    <LegalPage kicker="Privacy" title="Privacy policy" updated="2026-12-22">
      <p>
        Nousophia is a map of the world&rsquo;s philosophy that you can read without an account. This page says what
        we collect, why, who else handles it, and how to have it removed. If anything here is unclear, write to <Mail />.
      </p>

      <h2>Reading without an account</h2>
      <p>
        You can browse every thinker, school, path and book without signing in. While you do, this browser keeps a few
        things in its own storage, and they never reach our servers: where you left off in each book, your highlights
        and reading settings, the thinkers you opened recently, and whether you have seen the introduction. Clearing
        your browser&rsquo;s site data removes them. If you later sign in, the books, highlights, settings and thinkers
        kept in that browser are added to your account.
      </p>

      <h2 id="analytics">Analytics and cookies</h2>
      <p>
        We use <strong>PostHog</strong> to see which pages are read and where the site breaks. On your first visit a
        banner asks whether we may use analytics cookies. Nothing is recorded until you choose, and the site works the
        same whichever you pick.
      </p>
      <ul>
        <li>
          <strong>If you accept</strong>, PostHog stores an identifier in a cookie so it can tell repeat visits apart,
          and records the pages you view, the links you follow, how fast pages load and any errors the page hits. It
          also makes <strong>session recordings</strong>: a replay of how a visit moved through the site (scrolling,
          clicks, what was on screen) that we watch to find and fix problems. Anything you type is hidden in these
          recordings, and your notes, your dialogues, your profile and the sign-in window are left out entirely.
        </li>
        <li>
          <strong>If you decline</strong>, nothing is stored in your browser and nothing is recorded. PostHog may still
          count the visit, using a short-lived hash that cannot follow you from one day to the next.
        </li>
      </ul>
      <p>
        You can change your choice at any time: <CookieSettingsButton className="underline underline-offset-2" />{" "}
        brings the banner back.
      </p>
      <p>
        Analytics requests go through our own domain before reaching PostHog. We do not use advertising cookies, sell
        data, or share it with advertisers.
      </p>

      <h2>If you create an account</h2>
      <p>
        Accounts are run by <strong>Clerk</strong>. When you sign up, Clerk holds your email address and, if you give
        them or sign in with Google or another provider, your name, username and profile picture. It sets the cookies
        that keep you signed in; those are needed for the account to work and are not covered by the banner. We keep a
        copy of the same details in our database so the site can show who you are.
      </p>
      <p>With an account, we also store, linked to it:</p>
      <ul>
        <li>the notes you write and how you tag and file them, and your notes settings;</li>
        <li>
          where you are in each book, the chapters and books you have finished, the passages you highlight, the books you
          save for later and your reading settings, so they are the same on all your devices;
        </li>
        <li>which thinkers you have opened and how often, so the site can show your progress;</li>
        <li>the steps and paths you have completed;</li>
        <li>your conversations in the dialogue (see below).</li>
      </ul>

      <h2>Talking with a thinker</h2>
      <p>
        When you use the <Link href="/dialogue">dialogue</Link>, what you type is sent to <strong>OpenAI</strong>,
        with the conversation so far and instructions about the thinker, so its model can write the reply. Under
        OpenAI&rsquo;s terms for its API, this is not used to train its models, though OpenAI may keep it for a limited
        time to check for abuse. We save the conversation in our database so you can come back to it. Please don&rsquo;t
        type anything you would not want stored, such as health, financial or other sensitive details about yourself
        or others.
      </p>

      <h2>Who handles your data</h2>
      <p>We rely on these services. Each handles data only to provide its part of the site:</p>
      <ul>
        <li><strong>Vercel</strong> hosts the site; its servers see requests, including your IP address, and keep short logs.</li>
        <li><strong>Neon</strong> hosts our database: your account copy, notes, highlights, progress and conversations.</li>
        <li><strong>Clerk</strong> runs sign-in and accounts.</li>
        <li><strong>OpenAI</strong> writes the replies in the dialogue.</li>
        <li><strong>PostHog</strong> provides analytics and error reports.</li>
        <li><strong>Upstash</strong> counts requests per account to stop abuse, such as too many messages an hour.</li>
      </ul>
      <p>
        These companies may process data in the United States and other countries. We share data with anyone else only
        if the law requires it.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account data, notes, highlights, progress and conversations for as long as you have an account.
        Deleting a note or a highlight deletes its text. When your account is deleted, everything linked to it is deleted from our database as well.
        Analytics data is kept by PostHog under its own retention limits.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can change your cookie choice with <CookieSettingsButton className="underline underline-offset-2" />. On your <Link href="/profile">profile</Link> you can correct your name and photo, download everything
        we keep for your account, and delete your account, which also deletes everything tied to it. For anything
        else, write to <Mail /> from the address on your account. Depending on where you live, you may have further rights under
        laws such as the GDPR, including the right to object to processing and to complain to your data protection
        authority; we will honour them.
      </p>

      <h2>Children</h2>
      <p>
        Nousophia is for general readers and is not aimed at children. Please don&rsquo;t create an account if you are
        under 13 (or the minimum age to consent where you live). If you believe a child has given us data, write to us
        and we will delete it.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy, we will update the date at the top of this page. If a change matters for how your
        data is used, we will say so on the site before it takes effect.
      </p>
    </LegalPage>
  );
}
