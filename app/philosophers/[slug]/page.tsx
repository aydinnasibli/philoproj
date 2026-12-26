import { getPhilosopherBySlug, getPhilosopherSlugs, getPhilosophersAlpha } from "@/lib/content";
import { safeJsonLd } from "@/lib/json-ld";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { absUrl, breadcrumbs, fitTitle, graph, isoYear, metaDescription, ORG_ID, sameAs, social, webPage } from "@/lib/seo";
import { ArrowRight, BookOpen, ExternalLink, Globe, MessageSquare } from "lucide-react";
import type { FullPhilosopher, PersonRef } from "@/lib/types";
import { isLiving, lastName, shortName } from "@/lib/thinker-names";
import { readingTime } from "@/lib/reading-time";
import ViewTracker from "@/components/profile/ViewTracker";
import AddNote from "@/components/profile/AddNote";
import ShareButton from "@/components/profile/ShareButton";
import SourceExcerpt from "@/components/profile/SourceExcerpt";
import LineageTree from "@/components/profile/LineageTree";
import LifeTimeline, { type LifeSpan } from "@/components/profile/LifeTimeline";
import ThinkerContents from "@/components/profile/ThinkerContents";
import StartReading from "@/components/profile/StartReading";
import WorksPages from "@/components/profile/WorksPages";
import AskCard, { AskJump } from "@/components/profile/AskCard";
import IdeasStepper from "@/components/profile/IdeasStepper";
import type { Circa, PortraitCredit } from "@/db/schema";
import { lifeYears } from "@/components/home/parts";
import "@/components/profile/thinker-page.css";
import Thumb from "@/components/layout/Thumb";

/* The thinker page ("Polished tree"): the thinker in the middle of a
 * family tree (who came before, who came after), then who was alive at the same time, then the entry as one long read (Life, Ideas, Works) between a contents list and a rail with the dialogue box and schools. */
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getPhilosopherSlugs();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPhilosopherBySlug(slug);
  if (!p) return { title: "Not Found" };

  const description = metaDescription(p.shortSummary || `Explore the philosophy of ${p.name}.`);

  return {
    // The search title names what the page answers; the share card keeps just the name.
    title: fitTitle([`${p.name}: Key Ideas, Works and Influences`, `${p.name}: Key Ideas and Works`, `${p.name}: Life and Ideas`, p.name]),
    description,
    alternates: { canonical: `/philosophers/${p.slug}` },
    ...social(p.name, description, `/philosophers/${p.slug}`, { type: "profile", ownImage: true }),
  };
}

/* ── Formatting ── */


const lifespan = (t: { birthYear?: number; deathYear?: number; circa?: Circa }) => lifeYears(t.birthYear ?? 0, t.deathYear ?? 0, t.circa);
/** "570–399 BC", "384 BC – 430 AD", "1596–1804": the span a row of thinkers covers. */
function fmtSpan(a: number, b: number): string {
  if (a < 0 && b < 0) return `${-a}–${-b} BC`;
  if (a < 0) return `${-a} BC – ${b} AD`;
  return b < 1000 ? `${a}–${b} AD` : `${a}–${b}`;
}

/** Where a free copy can be read, from its link ("Project Gutenberg", or the site's name). */
function sourceHost(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.endsWith("gutenberg.org") ? "Project Gutenberg" : host;
  } catch {
    return "";
  }
}

/* ── The family tree ── */

type Kind = "m-in" | "in" | "m-out" | "out";
type Branch = { person: PersonRef; kind: Kind };
const REL: Record<Kind, string> = { "m-in": "Teacher", in: "Drew on", "m-out": "Student", out: "Shaped" };
/** What the tile says when the link is more than influence, for someone before the thinker and after. */
const NATURE = { critic: { in: "Argued against", out: "Critic" }, disputed: { in: "Perhaps drew on", out: "Perhaps shaped" } } as const;
const relation = ({ person, kind }: Branch) => (person.nature && (kind === "in" || kind === "out") ? NATURE[person.nature][kind] : REL[kind]);
const born = (x: PersonRef) => x.birthYear ?? 0;

/** Everyone before the thinker (teachers, influences) and after (students, those they shaped), oldest first.
 *  Each person appears once; a mutual influence runs from the older thinker to the younger. */
function tree(p: FullPhilosopher): { before: Branch[]; after: Branch[] } {
  const seen = new Set<string>([p._id]);
  const take = (list: PersonRef[], kind: Kind, keep: (x: PersonRef) => boolean = () => true) =>
    list.filter((x) => !seen.has(x._id) && keep(x)).map((x) => { seen.add(x._id); return { person: x, kind }; });
  const teachers = take(p.mentors, "m-in");
  const students = take(p.students, "m-out");
  const drewOn = take(p.influencedBy, "in", (x) => born(x) <= p.birthYear || !p.influenced.some((y) => y._id === x._id));
  const shaped = take(p.influenced, "out");
  const byBirth = (a: Branch, b: Branch) => born(a.person) - born(b.person);
  return { before: [...drewOn, ...teachers].sort(byBirth), after: [...students, ...shaped].sort(byBirth) };
}

/** A line sample: solid for teaching, dashed for influence (as on the map). */
function Glyph({ dashed }: { dashed: boolean }) {
  return (
    <svg width="20" height="6" aria-hidden="true">
      <line x1="0" y1="3" x2="20" y2="3" strokeWidth="1.6" strokeDasharray={dashed ? "3 3" : undefined} />
    </svg>
  );
}

const CHANGED = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const sourceName = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return host === "commons.wikimedia.org" || host === "upload.wikimedia.org" ? "Wikimedia Commons" : host;
};

/** The picture's author and license, as image licenses such as CC BY-SA require. */
function PortraitCreditLine({ credit }: { credit: PortraitCredit }) {
  return (
    <p className="tp-credit">
      {credit.shows ? `${credit.shows}. Image: ` : "Portrait: "}{credit.author},{" "}
      {credit.licenseUrl ? <a href={credit.licenseUrl} rel="license noopener" target="_blank">{credit.license}</a> : credit.license}, via{" "}
      <a href={credit.source} rel="noopener" target="_blank">{sourceName(credit.source)}</a>
    </p>
  );
}

/** Who edits the entry, what it was checked against, and when it last changed. */
function EntryRecord({ p }: { p: FullPhilosopher }) {
  const records = [
    ["Wikipedia", p.wikipediaUrl],
    ["Wikidata", p.wikidataId && `https://www.wikidata.org/wiki/${p.wikidataId}`],
  ].filter(([, url]) => url);
  return (
    <p className="tp-record">
      <Link href="/about#editorial-policy">Edited by Nousophia</Link>
      {records.length > 0 && (
        <>
          Checked against:
          {records.map(([name, url]) => (
            <a key={name} href={url} target="_blank" rel="noopener">
              {name}
              <span className="sr-only"> on {p.name} (opens in a new tab)</span>
            </a>
          ))}
        </>
      )}
      <span>
        Last changed <time dateTime={p.updatedAt}>{CHANGED.format(new Date(p.updatedAt))}</time>
      </span>
    </p>
  );
}

function Face({ person, size, medal = false }: { person: Pick<PersonRef, "name" | "avatarUrl">; size: number; medal?: boolean }) {
  return (
    <span className={`face${medal && !person.avatarUrl ? " ini" : ""}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      {person.avatarUrl ? <Thumb src={person.avatarUrl} alt="" px={size} /> : person.name.charAt(0)}
    </span>
  );
}

function Tile({ person, kind }: Branch) {
  const taught = kind.startsWith("m");
  return (
    <Link className={`r6-tile${taught ? " m" : ""}`} href={`/philosophers/${person.slug}`} data-go={person.slug} data-kind={kind}>
      <Face person={person} size={taught ? 68 : 52} medal />
      <span className="tx">
        <b>{shortName(person)}</b>
        <small>{lifespan(person)}</small>
        <span className="rel"><Glyph dashed={!taught} />{relation({ person, kind })}</span>
      </span>
    </Link>
  );
}

function Row({ list }: { list: Branch[] }) {
  return (
    <ul className={`tp-row${list.length > 4 ? " many" : ""}`}>
      {list.map((b) => <li key={b.person._id}><Tile {...b} /></li>)}
    </ul>
  );
}

function RowLabel({ word, call, list }: { word: string; call: string; list: Branch[] }) {
  const births = list.map((b) => born(b.person));
  const deaths = list.map((b) => b.person.deathYear ?? born(b.person));
  return (
    <p className="row-l">
      <span>{word} {call}</span>
      {list.length > 0 && <em>in order of birth · {fmtSpan(Math.min(...births), Math.max(...deaths))}</em>}
    </p>
  );
}

export default async function PhilosopherPage({ params }: Props) {
  const { slug } = await params;
  const [philosopher, everyone] = await Promise.all([getPhilosopherBySlug(slug), getPhilosophersAlpha()]);
  if (!philosopher) notFound();
  const p = philosopher;

  const call = lastName(p);
  const { before, after } = tree(p);

  // Life and times: everyone alive at the same time, oldest first, and the events of this life.
  const known = p.birthYear !== 0 && p.deathYear !== 0;
  const span = (x: { slug: string; name: string; avatarUrl: string; birthYear: number; deathYear: number; circa: Circa }): LifeSpan =>
    ({ slug: x.slug, name: x.name, label: shortName(x), avatarUrl: x.avatarUrl, birth: x.birthYear, death: x.deathYear, circa: x.circa });
  const peers = known
    ? everyone
        .filter((o) => o.slug !== p.slug && o.birthYear && o.deathYear && o.birthYear <= p.deathYear && o.deathYear >= p.birthYear)
        .sort((a, b) => a.birthYear - b.birthYear)
        .map(span)
    : [];
  const works = [...p.importantWorks].sort((a, b) => (a.year || 0) - (b.year || 0));
  const events = known
    ? [
        { year: p.birthYear, label: "Born" },
        ...works.filter((w) => w.year && w.year > p.birthYear && w.year <= p.deathYear).map((w) => ({ year: w.year, label: w.title })),
        { year: p.deathYear, label: "Dies" },
      ].sort((a, b) => a.year - b.year)
    : [];
  const allBC = known && Math.ceil((p.deathYear + 25) / 10) * 10 <= 0;

  // The entry, read top to bottom.
  const paragraphs = p.fullBiography ? p.fullBiography.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean) : [];
  const sections: { id: string; label: string; count?: number; content: ReactNode }[] = [];
  if (p.shortSummary || paragraphs.length) {
    sections.push({
      id: "life",
      label: "Life",
      content: (
        <>
          {p.shortSummary && <p className="lead">{p.shortSummary}</p>}
          {paragraphs.length > 0 && (
            <div className="prose">
              {paragraphs.map((para, i) => <p key={i} className={i === 0 ? "dropcap" : undefined}>{para}</p>)}
            </div>
          )}
        </>
      ),
    });
  }
  if (p.keyTakeaways.length) {
    sections.push({
      id: "ideas",
      label: "Ideas",
      count: p.keyTakeaways.length,
      content: (
        <IdeasStepper ideas={p.keyTakeaways} call={call} />
      ),
    });
  }
  if (p.startHere) {
    sections.push({ id: "start", label: "Where to start", content: <StartReading start={p.startHere} /> });
  }
  if (works.length) {
    const readable = works.some((w) => w.read);
    sections.push({
      id: "works",
      label: "Works",
      count: works.length,
      content: (
        <>
          <WorksPages
            author={p.name}
            works={works.map((w) => ({
              title: w.title,
              year: w.year ? (w.year < 0 ? `${-w.year} BC` : `${w.year}`) : "",
              detail: (
                <>
                  {w.synopsis && <p>{w.synopsis}</p>}
                  {w.excerpt && <div className="w-excerpt"><SourceExcerpt excerpt={w.excerpt} author={p.name} /></div>}
                  {w.read ? (
                    <div className="w-read">
                      <Link className="btn ghost" href={w.read.href}>
                        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
                        Read it here
                      </Link>
                      <span className="via">
                        {w.read.translator ? `Translated by ${w.read.translator} · about ` : "About "} {readingTime(w.read.words)}
                      </span>
                    </div>
                  ) : (
                    w.url && sourceHost(w.url) && (
                      <div className="w-read">
                        <a className="btn ghost" href={w.url} target="_blank" rel="noopener noreferrer">
                          Read on {sourceHost(w.url)}
                          <ExternalLink size={15} strokeWidth={1.6} aria-hidden="true" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </div>
                    )
                  )}
                </>
              ),
            }))}
          />
          {readable && <p className="panel-note">The texts to read here come from Project Gutenberg and Wikisource and are in the public domain in the United States.</p>}
        </>
      ),
    });
  }

  const explained = [...before, ...after].filter((b) => b.person.note);
  if (explained.length) {
    sections.push({
      id: "influences",
      label: "Influences",
      count: explained.length,
      content: (
        <ul className="tp-links">
          {explained.map((b) => (
            <li key={b.person._id}>
              <Link href={`/philosophers/${b.person.slug}`}>{b.person.name}</Link>
              <span className="rel">{relation(b)}</span>
              <p>{b.person.note}</p>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (p.sources.length) {
    sections.push({
      id: "sources",
      label: "Sources",
      count: p.sources.length,
      content: (
        <ul className="tp-sources">
          {p.sources.map((s) => (
            <li key={`${s.supports} ${s.citation}`}>
              <span>{s.supports}</span>
              {s.href ? (
                <Link href={s.href}>{s.citation}</Link>
              ) : s.url ? (
                <a href={s.url} target="_blank" rel="noopener">
                  {s.citation}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <cite>{s.citation}</cite>
              )}
            </li>
          ))}
        </ul>
      ),
    });
  }

  // "Try asking": a question about where their thought came from, then two general ones.
  const firstTeacher = before.find((b) => b.kind === "m-in")?.person;
  const firstInfluence = before.find((b) => b.kind === "in")?.person;
  const suggestions = [
    firstTeacher ? `What did you learn from ${lastName(firstTeacher)}?` : firstInfluence ? `What did you take from ${lastName(firstInfluence)}?` : "Who were you answering?",
    "What is your most important idea?",
    "Where should a beginner start with you?",
  ];

  const path = `/philosophers/${p.slug}`;
  const personRef = (r: PersonRef) => ({ "@type": "Person", name: r.name, url: absUrl(`/philosophers/${r.slug}`) });
  const jsonLd = graph(
    webPage("ProfilePage", path, p.name, p.shortSummary, {
      dateModified: p.updatedAt,
      author: { "@id": ORG_ID },
      mainEntity: { "@id": `${absUrl(path)}#person` },
      breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
      ...(p.sources.length > 0 && {
        citation: p.sources.map((s) => {
          const url = s.href ? absUrl(s.href) : s.url;
          return { "@type": "CreativeWork", name: s.citation, ...(url && { url }) };
        }),
      }),
    }),
    {
      "@type": "Person",
      "@id": `${absUrl(path)}#person`,
      name: p.name,
      description: p.shortSummary || undefined,
      url: absUrl(path),
      jobTitle: "Philosopher",
      ...sameAs(p),
      ...(p.avatarUrl && { image: absUrl(p.avatarUrl) }),
      birthDate: isoYear(p.birthYear),
      deathDate: isoYear(p.deathYear),
      knowsAbout: [p.coreBranch, ...p.schools.map((s) => s.title)].filter(Boolean),
      // Teachers and students knew each other; looser influences stay in the page text.
      ...(p.mentors.length + p.students.length > 0 && { knows: [...p.mentors, ...p.students].map(personRef) }),
    },
    ...p.importantWorks.map((w) => ({
      "@type": "CreativeWork",
      name: w.title,
      author: { "@id": `${absUrl(path)}#person` },
      ...(w.synopsis && { abstract: w.synopsis }),
      dateCreated: isoYear(w.year),
      ...(w.read ? { url: absUrl(w.read.href), isAccessibleForFree: true } : w.url ? { url: w.url } : {}),
    })),
    { ...breadcrumbs([["Philosophers", "/philosophers"], [p.name, path]]), "@id": `${absUrl(path)}#breadcrumb` },
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <ViewTracker philosopherId={p._id} slug={p.slug} name={p.name} />

      <div className="tp page-container">
        <div className="tp-top">
          <nav className="tp-crumbs" aria-label="Breadcrumb">
            <ol>
              <li><Link href="/philosophers">Thinkers</Link></li>
              {p.eraTitle && <li><Link href={`/philosophers#era-${p.eraSlug}`}>{p.eraTitle}</Link></li>}
              <li aria-current="page">{p.name}</li>
            </ol>
          </nav>
        </div>

        <LineageTree labelledBy="pname">
          <div className="tp-before">
            <RowLabel word="Before" call={call} list={before} />
            {before.length ? <Row list={before} /> : <p className="r6-none">No earlier thinker in the archive.</p>}
          </div>

          <header className="tp-mid">
            <figure className="tp-portrait">
              {p.avatarUrl ? (
                <Image src={p.avatarUrl} alt={p.portraitCredit?.shows ?? `Portrait of ${p.name}`} fill preload sizes="(min-width: 1101px) 230px, 140px" />
              ) : (
                <span className="ini-big" aria-hidden="true">{p.name.charAt(0)}</span>
              )}
            </figure>
            {p.avatarUrl && p.portraitCredit && <PortraitCreditLine credit={p.portraitCredit} />}
            <h1 id="pname" className={p.name.length > 14 ? "long" : undefined}>{p.name}</h1>
            <p className="tp-quiet">
              {lifespan(p) && <span>{lifespan(p)}</span>}
              {lifespan(p) && p.coreBranch && <i className="sep" aria-hidden="true" />}
              {p.coreBranch && <Link href={`/philosophers?branch=${encodeURIComponent(p.coreBranch)}`}>{p.coreBranch}</Link>}
            </p>
            {p.hookQuote && <blockquote className="tp-q"><p>&ldquo;{p.hookQuote}&rdquo;</p></blockquote>}
            {p.shortSummary && <p className="tp-who">{p.shortSummary}</p>}
            <div className="tp-acts">
              {!isLiving(p) && (
                <AskJump className="btn primary">
                  <MessageSquare size={16} strokeWidth={1.6} aria-hidden="true" />
                  Ask {call} a question
                </AskJump>
              )}
              <AddNote slug={p.slug} name={shortName(p)} />
              <ShareButton slug={p.slug} name={p.name} className="btn ghost" />
              <Link className="btn ghost" href={`/network?thinker=${encodeURIComponent(p.slug)}`}>
                <Globe size={16} strokeWidth={1.6} aria-hidden="true" />
                See on the map
              </Link>
            </div>
          </header>

          <div className="tp-after">
            {after.length ? <Row list={after} /> : <p className="r6-none">No later thinker in the archive yet.</p>}
            <RowLabel word="After" call={call} list={after} />
          </div>
        </LineageTree>

        {known && (
          <section className="panel life" aria-labelledby="h-life">
            <LifeTimeline self={span(p)} call={call} peers={peers} events={events} allBC={allBC} />
          </section>
        )}

        <div className="lower">
          {sections.length > 1 && <ThinkerContents links={sections.map(({ id, label, count }) => ({ id, label, count }))} label={`About ${call}`} />}
          <div className="entry">
            {sections.map((t) => (
              <section key={t.id} id={t.id} className="entry-sec" aria-labelledby={`h-entry-${t.id}`}>
                <h2 id={`h-entry-${t.id}`}>{t.label}</h2>
                {t.content}
              </section>
            ))}
            <EntryRecord p={p} />
          </div>
          <aside className="rail" aria-label="Ask and explore">
            {!isLiving(p) && (
              <AskCard
                slug={p.slug}
                call={call}
                placeholder={p.coreBranch ? `Ask about ${p.coreBranch.toLowerCase()}…` : `Ask ${call} anything…`}
                suggestions={suggestions}
              />
            )}
            {p.schools.length > 0 && (
              <section className="card" aria-labelledby="h-sch">
                <h2 className="card-h" id="h-sch" style={{ margin: 0 }}>Schools</h2>
                <div className="schools">
                  {p.schools.map((s) => (
                    <Link key={s._id} href={`/schools/${s.slug}`}>
                      <span>
                        <b>{s.title}</b>
                        <small>{[s.eraRange, s.tagline].filter(Boolean).join(" · ")}</small>
                      </span>
                      <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
