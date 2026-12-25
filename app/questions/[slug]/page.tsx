import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Face, lifeYears } from "@/components/home/parts";
import IntentLink from "@/components/layout/IntentLink";
import Portrait from "@/components/questions/Portrait";
import { getQuestionBySlug, getQuestionSlugs } from "@/lib/content";
import { safeJsonLd } from "@/lib/json-ld";
import { absUrl, breadcrumbs, fitTitle, graph, metaDescription, ORG_ID, social, webPage } from "@/lib/seo";
import type { FullQuestion } from "@/lib/types";
import "@/components/questions/questions.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getQuestionSlugs();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const q = await getQuestionBySlug(slug);
  if (!q) return { title: "Not Found" };
  const description = metaDescription(q.summary);
  return {
    title: fitTitle([`${q.topic}: ${q.title}`, q.title]),
    description,
    alternates: { canonical: `/questions/${q.slug}` },
    ...social(q.title, description, `/questions/${q.slug}`, { type: "article", ownImage: true }),
  };
}

function jsonLdFor(q: FullQuestion) {
  const path = `/questions/${q.slug}`;
  const people = new Map([...q.sides, ...q.rounds.flatMap((r) => r.voices)].map((v) => [v.person.slug, v.person.name]));
  return graph(
    webPage("WebPage", path, q.title, q.summary, {
      breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
      mainEntity: { "@id": `${absUrl(path)}#article` },
    }),
    {
      "@type": "Article",
      "@id": `${absUrl(path)}#article`,
      headline: q.title,
      description: q.summary,
      url: absUrl(path),
      inLanguage: "en",
      dateModified: q.updatedAt,
      author: { "@id": ORG_ID },
      publisher: { "@id": ORG_ID },
      image: `${absUrl(path)}/opengraph-image`,
      about: { "@type": "Thing", name: q.topic },
      mentions: [...people].map(([slug, name]) => ({ "@type": "Person", name, url: absUrl(`/philosophers/${slug}`) })),
      citation: q.sources.map((s) => s.citation),
    },
    { ...breadcrumbs([["Questions", "/questions"], [q.topic, path]]), "@id": `${absUrl(path)}#breadcrumb` },
  );
}

/** One question as a debate: two thinkers face each other at the top, then a round of two for each part of the argument. */
export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const q = await getQuestionBySlug(slug);
  if (!q) notFound();
  const [left, right] = q.sides;

  return (
    <article className="qp min-h-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLdFor(q)) }} />

      <header className="q-vs">
        {left && <Portrait person={left.person} sizes="(min-width: 701px) 31vw, 50vw" preload />}
        <div className="q-mid">
          <nav className="q-crumb" aria-label="Breadcrumb">
            <Link href="/questions">Questions</Link> <span aria-hidden="true">/</span> <span aria-current="page">{q.topic}</span>
          </nav>
          <h1>{q.title}</h1>
          <div className="q-ans">
            {q.sides.map((s) => (
              <p key={s.person.slug}>
                <Link href={`/philosophers/${s.person.slug}`}>{s.person.name}</Link>
                {s.answer}
              </p>
            ))}
          </div>
        </div>
        {right && <Portrait person={right.person} sizes="(min-width: 701px) 31vw, 50vw" preload />}
      </header>

      <div className="page-container q-open">
        <div className="q-opening">
          {q.opening.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <section aria-label="Who answers what">
          <ul className="q-stands">
            {q.stands.map((s) => (
              <li key={s.answer}>
                <h2>{s.answer}</h2>
                <div className="q-faces" aria-hidden="true">
                  {s.people.map((p) => (
                    <Face key={p.slug} name={p.name} avatarUrl={p.avatarUrl} px={52} />
                  ))}
                </div>
                <p>
                  {s.people.map((p, i) => (
                    <span key={p.slug}>
                      <IntentLink href={`/philosophers/${p.slug}`}>{p.name}</IntentLink>
                      {i < s.people.length - 1 && ", "}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {q.rounds.map((r, i) => (
        <section key={r.question} className={`q-round ${i === 2 ? "q-ink" : ""}`}>
          <h2>{r.question}</h2>
          <div className="q-pair">
            {r.voices.map((v) => (
              <div key={v.person.slug} className="q-side">
                <Portrait person={v.person} sizes="(min-width: 1001px) 20vw, (min-width: 701px) 34vw, 100vw" />
                <div className="q-words">
                  <p className="q-name">
                    <IntentLink href={`/philosophers/${v.person.slug}`}>{v.person.name}</IntentLink>{" "}
                    <span>{lifeYears(v.person.birthYear, v.person.deathYear, v.person.circa)}</span>
                  </p>
                  <h3>{v.answer}</h3>
                  <p className="q-text">{v.text}</p>
                  {v.quote && <blockquote>“{v.quote}”</blockquote>}
                  <p className="q-src">{v.href ? <IntentLink href={v.href}>{v.source}</IntentLink> : v.source}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      <footer className="page-container q-foot">
        {q.related.length > 0 && (
          <section>
            <h2>Questions close to this one</h2>
            <ul>
              {q.related.map((r) => (
                <li key={r.slug}>
                  <IntentLink href={`/questions/${r.slug}`}>{r.title}</IntentLink> {r.why}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2>Sources</h2>
          <ul>
            {q.sources.map((s) => (
              <li key={s.citation}>
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noopener">
                    {s.citation}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  s.citation
                )}
              </li>
            ))}
            <li>The books quoted above, in the library</li>
          </ul>
        </section>
      </footer>
    </article>
  );
}
