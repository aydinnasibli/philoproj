import type { Metadata } from "next";
import QuestionCard from "@/components/questions/QuestionCard";
import { getQuestions } from "@/lib/content";
import { safeJsonLd } from "@/lib/json-ld";
import { collectionPage, social } from "@/lib/seo";
import "@/components/questions/questions.css";

const TITLE = "The Big Questions of Philosophy";
const DESCRIPTION =
  "Is there free will? Does God exist? What makes a life go well? Each question argued by thinkers who disagree, in their own words.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/questions" },
  ...social(TITLE, DESCRIPTION, "/questions"),
};

export default async function QuestionsPage() {
  const [first, ...rest] = await getQuestions();
  const all = first ? [first, ...rest] : [];
  const jsonLd = collectionPage("/questions", TITLE, DESCRIPTION, all.map((q) => [q.title, `/questions/${q.slug}`]), "Questions");

  return (
    <div className="qp min-h-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <div className="page-container q-list">
        <h1>Questions</h1>
        {first && <QuestionCard question={first} wide />}
        <ul className="q-grid">
          {rest.map((q) => (
            <li key={q.slug}>
              <QuestionCard question={q} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
