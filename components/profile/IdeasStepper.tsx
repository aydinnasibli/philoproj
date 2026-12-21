"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/* The Ideas tab on the thinker page: one idea at a time, set large, with arrows and numerals to move between
 * them. The first sentence of each idea is its headline. */

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const numeral = (i: number) => ROMAN[i] ?? String(i + 1);

function split(idea: string) {
  const m = idea.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  return m ? { head: m[1], body: m[2] } : { head: idea, body: "" };
}

export default function IdeasStepper({ ideas, call }: { ideas: string[]; call: string }) {
  const [i, setI] = useState(0);
  const n = ideas.length;
  const { head, body } = split(ideas[i]);
  const go = (j: number) => setI((j + n) % n);

  return (
    <section className="idea-step" aria-roledescription="carousel" aria-label={`${call}’s key ideas`}>
      <div aria-live="polite">
      <div key={i} className="idea-slide">
        <p className="idea-count">
          {numeral(i)} <span>of</span> {numeral(n - 1)}
        </p>
        <h3>{head}</h3>
        {body && <p className="idea-body">{body}</p>}
      </div>
      </div>
      {n > 1 && (
        <div className="idea-nav">
          <button type="button" className="idea-arrow" onClick={() => go(i - 1)} aria-label="Previous idea">
            <ChevronLeft size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <div className="idea-nums">
            {ideas.map((_, j) => (
              <button key={j} type="button" onClick={() => go(j)} aria-label={`Idea ${j + 1}`} aria-current={j === i ? "true" : undefined}>
                {numeral(j)}
              </button>
            ))}
          </div>
          <button type="button" className="idea-arrow" onClick={() => go(i + 1)} aria-label="Next idea">
            <ChevronRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
