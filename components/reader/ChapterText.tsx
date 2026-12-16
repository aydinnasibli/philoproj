import { Fragment, type ReactNode } from "react";

/*
 * A chapter's text, from the plain markup the import writes (see text_chapters in db/schema.ts):
 * blocks split by a blank line; "## " a heading, "> " verse or a quotation, "| " a table kept in its
 * columns, "^ " a note; anything else a paragraph. Inline: _italics_ and note marks like [12].
 */

/** _italics_ and [12] note marks inside a line. */
function inline(text: string): ReactNode[] {
  return text.split(/(_[^_\n]+_|\[\d+[a-z]?\])/g).map((part, i) => {
    if (/^_[^_]+_$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    if (/^\[\d+[a-z]?\]$/.test(part)) return <sup key={i} className="mark">{part.slice(1, -1)}</sup>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function Block({ block }: { block: string }) {
  if (block.startsWith("## ")) return <h2>{inline(block.slice(3))}</h2>;

  if (block.startsWith("^ ")) {
    const text = block.slice(2);
    const mark = text.match(/^\[(\d+[a-z]?)\]\s*/);
    return (
      <p className="note">
        {mark && <span className="note-n">{mark[1]}</span>}
        {inline(mark ? text.slice(mark[0].length) : text)}
      </p>
    );
  }

  const lines = block.split("\n");
  if (lines.every((l) => l.startsWith("| "))) {
    return (
      <div className="table" tabIndex={0} role="group" aria-label="Table">
        {/* Italic marks would break the columns here, so they are dropped. */}
        <pre>{lines.map((l) => l.slice(2).replace(/_/g, "")).join("\n")}</pre>
      </div>
    );
  }
  if (lines.every((l) => l.startsWith(">"))) {
    const text = lines.map((l) => l.replace(/^> ?/, ""));
    // One line: a quotation set in. Several: verse, line by line.
    return text.length === 1 ? (
      <blockquote>
        <p>{inline(text[0])}</p>
      </blockquote>
    ) : (
      <p className="verse">
        {text.map((l, i) => (
          <Fragment key={i}>
            {i > 0 && <br />}
            {inline(l)}
          </Fragment>
        ))}
      </p>
    );
  }
  return <p>{inline(block)}</p>;
}

export default function ChapterText({ body }: { body: string }) {
  const blocks = body.split(/\n\n+/).filter(Boolean);
  return (
    <div className="rd-text">
      {blocks.map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </div>
  );
}
