import { useState } from "react";
import type { SchoolWithPhilosophers } from "@/lib/types";
import { lastName } from "@/lib/thinker-names";
import { Face, ROMAN, SectionTitle, Seal, Strip, chip, ideaItem, ideaList, type StripItem } from "./parts";
import type { PanelItem } from "./MapPanel";
import { introParagraphs } from "@/lib/long-text";

/** The school's dates as its era range gives them ("c. 300 BC – AD 200"): the start, and the end or "today". */
function ends(eraRange: string): [string, string] {
  const [a = "", b = ""] = eraRange.split(/\s*[–-]\s*/).map((p) => p.replace(/^c\.\s*/i, ""));
  // "530 – 350 BC": the start shares the end's BC.
  const start = /BC$/.test(b) && !/\b(BC|AD)\b/.test(a) ? `${a} BC` : a;
  return [start, b || "today"];
}

export default function SchoolView({ school, go }: { school: SchoolWithPhilosophers; go: (item: PanelItem) => void }) {
  const [storyOpen, setStoryOpen] = useState(false);
  const keyIds = new Set(school.keyThinkers.map((k) => k._id));
  const paragraphs = introParagraphs(school.description);
  const [from, to] = ends(school.eraRange);
  const stillAlive = /today/i.test(to);
  // In order along the lifeline, spaced evenly: many overlap in time, and the ends carry the dates.
  const members = [...school.philosophers].sort((a, b) => (a.birthYear ?? 0) - (b.birthYear ?? 0));
  // Up to eight names fit along the line; a larger school lists them under it instead.
  const named = members.length <= 8;

  const pill = (s: { _id: string; title: string }): StripItem => {
    const label = s.title.replace(/^The\s+/i, "");
    return {
      key: s._id,
      label: s.title,
      strong: true,
      width: Math.min(118, Math.round(label.length * 6.6 + 22)),
      node: (
        <span className="block max-w-[118px] truncate px-2.5 py-[5px] rounded-full border border-zinc-950/16 dark:border-stone-100/20 bg-white dark:bg-stone-800 font-serif italic text-sm text-zinc-900 dark:text-stone-100">
          {label}
        </span>
      ),
      onClick: () => go({ kind: "school", id: s._id }),
    };
  };

  return (
    <>
      {school.influencedBy.length + school.influencedTo.length > 0 ? (
        <Strip
          left={school.influencedBy.map(pill)}
          right={school.influencedTo.map(pill)}
          center={<Seal title={school.title} />}
          leftLabel={school.influencedBy.length ? "Grew out of" : ""}
          rightLabel={school.influencedTo.length ? "Led to" : ""}
        />
      ) : (
        <div className="flex justify-center pt-6 pb-2"><Seal title={school.title} /></div>
      )}

      <div className="text-center mt-1.5">
        <div className="mb-1 font-cinzel text-[10px] tracking-[0.18em] uppercase text-zinc-500 dark:text-stone-400">{school.eraRange}</div>
        <h2 className="m-0 font-serif italic font-medium text-[40px] leading-none tracking-[-0.02em] text-zinc-950 dark:text-stone-100">{school.title}</h2>
        {school.tagline && <div className="mt-1.5 font-sans text-[12.5px] tracking-[0.06em] text-zinc-600 dark:text-stone-400">{school.tagline}</div>}
      </div>

      {members.length > 0 && (
        <>
          <SectionTitle>Its thinkers</SectionTitle>
          <div className={`relative ${named ? "h-[108px]" : "h-[62px]"}`}>
            <div
              aria-hidden="true"
              className={`absolute left-1.5 right-1.5 top-[30px] h-[3px] rounded-full ${
                stillAlive
                  ? "bg-linear-to-r from-zinc-900/80 from-55% to-transparent dark:from-stone-200/80"
                  : "bg-zinc-900/80 dark:bg-stone-200/80"
              }`}
            />
            <span aria-hidden="true" className="absolute left-1.5 top-[31.5px] size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-950 dark:bg-stone-200" />
            <ul className="list-none m-0 p-0">
              {members.map((p, i) => {
                const left = members.length > 1 ? `calc(30px + (100% - 60px) * ${i / (members.length - 1)})` : "50%";
                return (
                  <li key={p._id} className="absolute top-[31.5px] -translate-x-1/2 -translate-y-[13px]" style={{ left }}>
                    <button
                      type="button"
                      onClick={() => go({ kind: "thinker", id: p._id })}
                      aria-label={`${p.name}${keyIds.has(p._id) ? ", key thinker" : ""}`}
                      title={named ? undefined : p.name}
                      className="group flex flex-col items-center gap-1 border-0 bg-transparent p-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
                    >
                      <span className="rounded-full shadow-[0_0_0_2px_var(--color-stone-50)] dark:shadow-[0_0_0_2px_var(--color-stone-900)] transition-transform duration-200 group-hover:scale-115">
                        <Face name={p.name} avatarUrl={p.avatarUrl} size={26} />
                      </span>
                      {named && (
                        <span className={`whitespace-nowrap font-serif italic text-[13.5px] text-zinc-700 dark:text-stone-300 group-hover:text-zinc-950 dark:group-hover:text-stone-100 ${i % 2 ? "mt-[18px]" : ""}`}>
                          {lastName(p)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <span className="absolute left-0 bottom-0 font-sans text-[11px] text-zinc-500 dark:text-stone-400">{from}</span>
            <span className="absolute right-0 bottom-0 font-sans text-[11px] text-zinc-500 dark:text-stone-400">{to}</span>
          </div>
          {!named && (
            <ul className="list-none mt-3 mb-0 p-0 flex flex-wrap gap-2">
              {members.map((p) => (
                <li key={p._id}>
                  <button type="button" onClick={() => go({ kind: "thinker", id: p._id })} className={`${chip} pl-[5px] pr-3`}>
                    <Face name={p.name} avatarUrl={p.avatarUrl} size={24} />
                    {lastName(p)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {school.coreIdeas.length > 0 && (
        <>
          <SectionTitle>Core ideas</SectionTitle>
          <ol className={ideaList}>
            {school.coreIdeas.map((idea, i) => (
              <li key={i} className={ideaItem}>
                <span className="w-[22px] shrink-0 pt-[3px] font-cinzel text-[11px] text-zinc-400 dark:text-stone-500">{ROMAN[i] ?? i + 1}</span>
                {idea}
              </li>
            ))}
          </ol>
        </>
      )}

      {paragraphs.length > 0 && (
        <>
          <SectionTitle>The story</SectionTitle>
          {(storyOpen ? paragraphs : paragraphs.slice(0, 1)).map((p, i) => (
            <p key={i} className="mt-0 mb-3 font-serif text-[17px] leading-[1.65] text-zinc-700 dark:text-stone-300">{p}</p>
          ))}
          {paragraphs.length > 1 && (
            <button
              type="button"
              aria-expanded={storyOpen}
              onClick={() => setStoryOpen((o) => !o)}
              className="min-h-11 border-0 bg-transparent p-0 font-sans text-[13.5px] text-zinc-700 dark:text-stone-300 underline underline-offset-4 decoration-zinc-950/30 dark:decoration-stone-100/30 cursor-pointer hover:text-zinc-950 dark:hover:text-stone-100"
            >
              {storyOpen ? "Show less" : "Read more"}
            </button>
          )}
        </>
      )}
    </>
  );
}
