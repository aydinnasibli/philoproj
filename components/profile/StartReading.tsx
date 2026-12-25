import Link from "next/link";
import BookCover from "@/components/library/BookCover";
import type { FullPhilosopher, StartHereBook } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";

const when = (i: number, count: number) => (i === 0 ? "Start here" : i === count - 1 ? "Save for later" : "Then");

function length({ words, chapterWords }: StartHereBook) {
  const whole = readingTime(words);
  if (!chapterWords) return `Whole book ${whole}`;
  return chapterWords < words * 0.8 ? `${readingTime(chapterWords)} · whole book ${whole}` : whole;
}

/** Which of the thinker's books to read first, in order. */
export default function StartReading({ start }: { start: NonNullable<FullPhilosopher["startHere"]> }) {
  return (
    <div className="tp-start">
      <p className="ts-intro">{start.intro}</p>
      <ol>
        {start.books.map((b, i) => (
          <li key={b.href}>
            <BookCover title={b.title} author={b.author} thinker={b.thinker} sizes="(min-width: 768px) 220px, 30vw" lift={false} className="ts-cover" />
            <div>
              <p className="ts-when">{when(i, start.books.length)}</p>
              <h3>{b.title}</h3>
              <p className="ts-why">{b.why}</p>
              <div className="ts-go">
                <Link className={`btn ${i === 0 ? "ts-first" : "ghost"}`} href={b.href}>
                  Open {b.open}
                </Link>
                <span>{length(b)}</span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {start.quick && (
        <p className="ts-quick">
          <b>Only have a few minutes?</b> {start.quick.what} <Link href={start.quick.href}>Open {start.quick.title}</Link>
        </p>
      )}
    </div>
  );
}
