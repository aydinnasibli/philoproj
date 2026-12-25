import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Mail } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Not available in your country", robots: { index: false } };

/** Shown by proxy.ts in place of a book that is still in copyright where the reader is (lib/book-rights.ts). */
export default function BookUnavailablePage() {
  return (
    <LegalPage kicker="Library" title="This book can’t be opened in your country" updated="2026-12-24">
      <p>
        It is in the public domain in the United States, but where you are it may still be in copyright. In many countries
        a book is protected until 70 years or more after the death of its author, its translator or the writer of its introduction.
      </p>
      <p>
        Most of the <Link href="/library">library</Link> is open to you, and the pages about the{" "}
        <Link href="/philosophers">thinkers</Link> and their ideas are open everywhere. If you think this is a mistake,
        write to <Mail />.
      </p>
    </LegalPage>
  );
}
