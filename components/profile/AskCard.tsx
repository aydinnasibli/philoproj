"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MessageSquare } from "lucide-react";

/* The "Ask … a question" card in the thinker page's rail (design-mockups/r6-hero-1.html). Sending opens a
 * dialogue with the thinker, the question waiting in its input (/dialogue?with=<slug>&q=<question>). */

const Sparkle = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z" />
  </svg>
);

function askHref(slug: string, q?: string) {
  return `/dialogue?with=${encodeURIComponent(slug)}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
}

export default function AskCard({ slug, call, placeholder, suggestions }: { slug: string; call: string; placeholder: string; suggestions: string[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");

  return (
    <section className="card ask" id="ask" aria-labelledby="h-ask">
      <div className="card-h">
        <MessageSquare size={15} strokeWidth={1.6} aria-hidden="true" />
        <span>Dialogue</span>
      </div>
      <h2 id="h-ask">Ask {call} a question</h2>
      <p className="sub">Put a question to {call} and get an answer in {call}&rsquo;s own voice.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!q.trim()) { inputRef.current?.focus(); return; }
          router.push(askHref(slug, q.trim()));
        }}
      >
        <label>
          <span className="sr-only">Your question for {call}</span>
          <input ref={inputRef} id="ask-in" type="text" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
        </label>
        <button className="send" type="submit" aria-label={`Ask ${call}`}>
          <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </form>
      <p className="try" id="try-l">Try asking</p>
      <div className="sugg" role="group" aria-labelledby="try-l">
        {suggestions.map((s) => (
          <button key={s} type="button" onClick={() => { setQ(s); inputRef.current?.focus(); }}>
            <Sparkle />
            {s}
          </button>
        ))}
      </div>
      <p className="fine">Answers are written by AI in {call}&rsquo;s voice and can be wrong. Check them against the sources.</p>
    </section>
  );
}

/** The hero's "Ask … a question" button: brings the ask card into view and puts the cursor in it. */
export function AskJump({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a
      href="#ask"
      className={className}
      onClick={(e) => {
        const card = document.getElementById("ask");
        if (!card) return;
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        document.getElementById("ask-in")?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
