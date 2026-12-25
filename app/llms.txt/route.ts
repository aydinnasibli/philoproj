import { cacheLife, cacheTag } from "next/cache";
import { getEras, getLearningPaths, getLibrary, getQuestions, getSchoolsWithPhilosophers, getThinkerIndex } from "@/lib/content";
import { CONTENT_TAGS } from "@/lib/content-tags";
import { SITE_DESCRIPTION, SITE_NAME, absUrl } from "@/lib/seo";
import { introText } from "@/lib/long-text";

/* llms.txt (llmstxt.org): a plain map of the site for AI assistants and answer engines. */

const year = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
const span = (b: number, d: number) => (b && d ? ` (${year(b)}–${year(d)})` : b ? ` (born ${year(b)})` : "");
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

async function buildLlmsTxt(): Promise<string> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.schools, CONTENT_TAGS.paths, CONTENT_TAGS.eras, CONTENT_TAGS.questions);

  const [thinkers, eras, schools, paths, books, questions] = await Promise.all([
    getThinkerIndex(),
    getEras(),
    getSchoolsWithPhilosophers(),
    getLearningPaths(),
    getLibrary(),
    getQuestions(),
  ]);

  const out: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `${SITE_NAME} is a free, English-language guide to the history of philosophy across the world's traditions (Greek, Chinese, Indian, Islamic, Japanese, Korean, African, Latin American, European and more). ` +
      `It has ${thinkers.length} thinkers, ${schools.length} schools of thought and ${books.length} public-domain books to read. ` +
      "Each thinker page gives dates, a summary, key ideas, major works, and who taught and influenced whom.",
    "",
    "## Main pages",
    "",
    `- [Philosophers](${absUrl("/philosophers")}): every thinker, era by era`,
    `- [Schools of thought](${absUrl("/schools")}): the traditions, their core ideas and key thinkers`,
    `- [Questions](${absUrl("/questions")}): the big questions, each argued by thinkers who disagree`,
    `- [Lineage](${absUrl("/lineage")}): schools and thinkers on one timeline`,
    `- [Network](${absUrl("/network")}): who shaped whom`,
    `- [Library](${absUrl("/library")}): classic books, most of them complete, in public-domain translations`,
    `- [Learning paths](${absUrl("/paths")}): short guided routes through connected thinkers`,
  ];

  if (questions.length > 0) {
    out.push("", "## Questions", "");
    for (const q of questions) out.push(`- [${q.title}](${absUrl(`/questions/${q.slug}`)}): ${oneLine(q.summary)}`);
  }

  if (schools.length > 0) {
    out.push("", "## Schools of thought", "");
    for (const s of schools) {
      const about = s.tagline || introText(s.description);
      out.push(`- [${s.title}](${absUrl(`/schools/${s.slug}`)})${s.eraRange ? `, ${s.eraRange}` : ""}${about ? `: ${oneLine(about)}` : ""}`);
    }
  }

  for (const era of eras) {
    const inEra = thinkers.filter((t) => t.eraSlug === era.slug).sort((a, b) => a.birthYear - b.birthYear);
    if (inEra.length === 0) continue;
    out.push("", `## Thinkers: ${era.title}${era.tradition ? ` (${era.tradition})` : ""}`, "");
    for (const t of inEra) {
      out.push(`- [${t.name}](${absUrl(`/philosophers/${t.slug}`)})${span(t.birthYear, t.deathYear)}${t.shortSummary ? `: ${oneLine(t.shortSummary)}` : ""}`);
    }
  }

  if (books.length > 0) {
    out.push("", "## Library", "");
    for (const b of books) {
      out.push(`- [${b.title}](${absUrl(`/philosophers/${b.thinker.slug}/read/${b.slug}`)}) by ${b.author}${b.translator ? `, translated by ${b.translator}` : ""}`);
    }
  }

  if (paths.length > 0) {
    out.push("", "## Optional", "");
    for (const p of paths) {
      out.push(`- [${p.title}](${absUrl(`/paths/${p.slug}`)}): ${oneLine(p.description)}`);
    }
  }

  return `${out.join("\n")}\n`;
}

export async function GET() {
  return new Response(await buildLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
