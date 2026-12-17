import type { ReactNode } from "react";
import type { Note } from "./types";

/** A note's text, read: blank lines part paragraphs, "> " lines are quotations, and *italic*, **bold** and [[Another note]] work inside them. */
export function Prose({ text, notes, onOpen }: { text: string; notes: Note[]; onOpen: (id: string) => void }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return <div className="mn-prose"><p className="quiet">Nothing written yet. Choose Write.</p></div>;
  return (
    <div className="mn-prose">
      {blocks.map((b, i) =>
        b.startsWith(">") ? (
          <blockquote key={i}><p>{inline(b.replace(/^>\s?/gm, ""), notes, onOpen)}</p></blockquote>
        ) : (
          <p key={i}>{inline(b, notes, onOpen)}</p>
        ),
      )}
    </div>
  );
}

function inline(text: string, notes: Note[], onOpen: (id: string) => void): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[\[([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*|\n/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = out.length;
    if (m[1] !== undefined) {
      const title = m[1];
      const target = notes.find((n) => n.title.toLowerCase() === title.toLowerCase());
      out.push(
        target ? (
          <button key={k} type="button" className="xref" onClick={() => onOpen(target.id)}>{title}</button>
        ) : (
          <span key={k} className="xref missing" title="No note has this title yet">{title}</span>
        ),
      );
    } else if (m[2] !== undefined) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3] !== undefined) out.push(<em key={k}>{m[3]}</em>);
    else out.push(<br key={k} />);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
