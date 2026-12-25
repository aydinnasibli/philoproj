import Link from "@/components/layout/IntentLink";
import Portrait from "./Portrait";
import type { QuestionListItem } from "@/lib/types";

/** A question in a list: the two who disagree, the question, and what each says. */
export default function QuestionCard({ question, wide = false, as: Title = "h2" }: { question: QuestionListItem; wide?: boolean; as?: "h2" | "h3" }) {
  return (
    <Link href={`/questions/${question.slug}`} className={`q-card ${wide ? "q-wide" : ""}`}>
      <div className="q-duo">
        {question.sides.map((s) => (
          <Portrait
            key={s.person.slug}
            person={s.person}
            preload={wide}
            sizes={wide ? "(min-width: 1600px) 480px, (min-width: 701px) 30vw, 50vw" : "(min-width: 1600px) 250px, (min-width: 1001px) 16vw, (min-width: 701px) 24vw, 50vw"}
          />
        ))}
      </div>
      <div className="q-said">
        <Title>{question.title}</Title>
        <div className="q-says">
          {question.sides.map((s) => (
            <span key={s.person.slug}>
              <b>{s.person.name}</b>
              {s.answer}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
