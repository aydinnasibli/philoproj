# Content

All of the site's data lives here: eras, thinkers, schools, learning paths and questions as one JSON file per item, named by its slug, and the books read in the app as one folder per book. It is written here and copied into the database, which the site reads. Two commands keep the two in step:

| Command | Direction | What it does |
| --- | --- | --- |
| `npm run content:pull` | database → files | Writes every era, thinker, school, path and question in the database to its file, and removes files of items no longer there. Run it after editing in /admin, then review with `git diff`. Books are never pulled. |
| `npm run content:push` | files → database | Checks every file, then shows what differs from the database. Nothing is written until you add `--yes`. |

`content:push -- --yes` writes all changes matched by slug, so ids stay the same and readers' views and path progress are kept: eras, thinkers, schools, paths and questions in one transaction, then each changed book in its own. Items that are in the database but have no file are reported and left alone; add `--prune` to delete them (a deleted thinker takes their books with them).

The site caches content for weeks. An /admin save clears that cache; a push cannot, so pushed changes show on a deployed site after its next deploy.

## Files

- `eras/<slug>.json` — `tradition` names the timeline the era belongs to (`Western`, `Chinese`, `Indian`…). Eras of one tradition follow each other; eras of different traditions overlap. The Lineage ruler shows only the `Western` eras.
- `thinkers/<slug>.json` — `era` is an era slug. `taught` lists thinkers this one taught directly; `influenced` lists thinkers they influenced without teaching them. Write each link once, on the earlier thinker. An influence can also have a `nature`: `"critic"` (the later thinker argued against the earlier one) or `"disputed"` (scholars doubt the link). A link's `note` says in a sentence what passed between the two; it shows on both thinkers' pages. `sources` lists what the page's claims rest on: `supports` (the claim), `citation`, and either `text` + `chapter` (one of the thinker's books here) or `url`. List a source only when the claim was checked against it. `startHere` says which books to read first: a one-line `intro`, two to four `books` in order (`text`, the `chapter` to open, what that place is called in `open`, and `why`), and an optional `quick` passage; it can name a book kept under another thinker. `circa` marks approximate dates, shown with "c.": `"birth"` or `"both"`. `otherNames` lists other spellings and names people search by. `biography` is a list of paragraphs.
- `schools/<slug>.json` — `members` in display order (`key` marks a key thinker); `ledTo` lists schools this one influenced or gave rise to. `description` is a list of paragraphs; one starting `## ` is a subheading on the school's page. The paragraphs before the first subheading are the summary shown in the map panel, search results and share cards, so keep them short and self-contained. `sources` (up to 20) lists what the guide rests on, shown at the foot of the page: `supports` (the claim), `citation` and an optional `url`.
- `paths/<slug>.json` — `steps` in order: a thinker, a school, or a reading with `content` as a list of paragraphs. A step keeps its saved progress while it stays at the same position. `sources` works as it does for schools.
- `questions/<slug>.json` — a question shown as a debate at /questions/<slug>. `position` is its place in the list (1 is the wide one; the first three also show on the homepage). `sides` are the two thinkers at the top, `stands` groups thinkers by answer, and each of the `rounds` sets two `voices` against each other. `answer` and `text` are our own words. A `quote` is the thinker's, and its `source` must name the book here (`text`) and the `chapter`: the push refuses a quote that is not in that chapter word for word (`…` marks words left out). `related` links other questions.
- `books/<slug>/book.json` — a book read in the app at /philosophers/<thinker>/read/<slug>. `chapters` lists each chapter's `title` and `part` (a group in the contents, `""` for none) in reading order; `author` names who wrote it when that is not the thinker it is kept under (Plato's Apology, under Socrates). `startChapter` is where the author's own text begins, after a translator's introduction. The text of chapter 1 is in `001.txt`, chapter 2 in `002.txt`, and so on, one file per entry of `chapters`.

Books must be in the public domain in the United States. If the author, the translator or the writer of an included introduction died in 1926 or later (or their death year is unknown), add the book to `lib/book-rights.ts`, which holds it back in countries where it is still in copyright.

Chapter text is split into blocks by a blank line. A block starting `## ` is a heading inside the chapter, lines starting `> ` are verse or a quotation (line breaks kept), `| ` lines are a table kept in its columns, `^ ` is a translator's note, and anything else is a paragraph, with `_italics_`. Word counts are worked out on push.

Years are whole numbers, negative for BC. A work's `year` is `0` when unknown. A work's `url` is a free copy elsewhere; `text` is the slug of one of the thinker's books in `books/`, read in the app. `avatarUrl` points at a portrait uploaded through /admin. When no portrait can be used, it may point at something else (a page of the thinker's book, a plaque): then `portraitCredit.shows` must say what it is, and the home page's faces leave it out. Thinkers and schools may have `wikidataId` (e.g. `"Q9312"`) and `wikipediaUrl` (an `https://en.wikipedia.org/wiki/…` link): they tell search engines and AI answers exactly who or what the page is about. Leave them out rather than guess. `status` is `draft` or `published`; drafts never show on the site.

The shapes and limits are in `db/content/format.ts`; they match the admin forms.

## Sources

Biographies, summaries and takeaways are written for this site. Quotations are attributed in the thinker's works or ancient reports; excerpts are copied word for word from the public-domain translations in the reader. The books' text comes from Project Gutenberg, without its header and licence; each book's `sourceUrl` names the ebook it came from. Links point to Project Gutenberg, Wikisource and other free copies, each checked to open the right work.
