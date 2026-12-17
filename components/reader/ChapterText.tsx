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

/** Each block carries its index (data-b), so a highlight can be kept as a block and a character range. */
function Block({ block, index }: { block: string; index: number }) {
  if (block.startsWith("## ")) return <h2 data-b={index}>{inline(block.slice(3))}</h2>;

  if (block.startsWith("^ ")) {
    const text = block.slice(2);
    const mark = text.match(/^\[(\d+[a-z]?)\]\s*/);
    return (
      <p className="note" data-b={index}>
        {mark && <span className="note-n">{mark[1]}</span>}
        {inline(mark ? text.slice(mark[0].length) : text)}
      </p>
    );
  }

  const lines = block.split("\n");
  if (lines.every((l) => l.startsWith("| "))) {
    return (
      <div className="table" tabIndex={0} role="group" aria-label="Table" data-b={index}>
        {/* Italic marks would break the columns here, so they are dropped. */}
        <pre>{lines.map((l) => l.slice(2).replace(/_/g, "")).join("\n")}</pre>
      </div>
    );
  }
  if (lines.every((l) => l.startsWith(">"))) {
    const text = lines.map((l) => l.replace(/^> ?/, ""));
    // One line: a quotation set in. Several: verse, line by line.
    return text.length === 1 ? (
      <blockquote data-b={index}>
        <p>{inline(text[0])}</p>
      </blockquote>
    ) : (
      <p className="verse" data-b={index}>
        {text.map((l, i) => (
          <Fragment key={i}>
            {i > 0 && <br />}
            {inline(l)}
          </Fragment>
        ))}
      </p>
    );
  }
  return <p data-b={index}>{inline(block)}</p>;
}

export default function ChapterText({ body }: { body: string }) {
  const blocks = body.split(/\n\n+/).filter(Boolean);
  return (
    <div className="rd-text">
      {blocks.map((b, i) => (
        <Block key={i} block={b} index={i} />
      ))}
    </div>
  );
}
