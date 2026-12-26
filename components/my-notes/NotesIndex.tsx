import Link from "next/link";
import { useCallback, useMemo, useRef } from "react";
import type { Note, NotePath, NoteThinker } from "./types";
import { Portrait } from "./Portrait";
import { byPinThenNewest, fullDate, plain, plural } from "./utils";

/** Notes on a thinker the archive no longer has are shown as loose leaves. */
const LOOSE = "";

/** What the notes are filed by. */
export type Shelving = "thinker" | "path";

const byPinThenOldest = (a: Note, b: Note) => Number(b.pinned) - Number(a.pinned) || a.createdAt - b.createdAt;

/**
 * Every note, filed under the thinker it is about: a row of their portraits on top, then one section
 * per thinker (most recently written about first) and the loose leaves last. Filed by path instead, it shows
 * only the notes written on one, each path's in the order they were written.
 */
export function NotesIndex({ notes: every, thinkers, paths, by, setBy, search, setSearch, who, setWho, onOpen, onNew }: {
  notes: Note[];
  thinkers: Map<string, NoteThinker>;
  paths: Map<string, NotePath>;
  by: Shelving;
  setBy: (b: Shelving) => void;
  search: string;
  setSearch: (s: string) => void;
  /** null shows everyone; LOOSE ("") the loose leaves; otherwise the slug of a thinker, or of a path when filed by path. */
  who: string | null;
  setWho: (w: string | null) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const byPath = by === "path";
  const notes = useMemo(() => (byPath ? every.filter((n) => n.path && paths.has(n.path)) : every), [every, byPath, paths]);
  const shelfOf = useCallback(
    (n: Note) => (byPath ? n.path! : n.thinker && thinkers.has(n.thinker) ? n.thinker : LOOSE),
    [thinkers, byPath],
  );

  const ordered = useMemo(() => [...notes].sort(byPath ? byPinThenOldest : byPinThenNewest), [notes, byPath]);
  const shelves = useMemo(() => {
    const keys = [...new Set([...notes].sort((a, b) => b.createdAt - a.createdAt).map(shelfOf))];
    return [...keys.filter((k) => k !== LOOSE), ...keys.filter((k) => k === LOOSE)];
  }, [notes, shelfOf]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ordered.filter((n) => {
      if (who !== null && shelfOf(n) !== who) return false;
      if (!q) return true;
      const t = n.thinker ? thinkers.get(n.thinker)?.name ?? "" : "";
      const p = n.path ? paths.get(n.path)?.title ?? "" : "";
      return `${n.title} ${n.body} ${t} ${p} ${n.tags.join(" ")}`.toLowerCase().includes(q);
    });
  }, [ordered, search, who, thinkers, paths, shelfOf]);

  const backlinks = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of every) for (const l of n.links) m.set(l, (m.get(l) ?? 0) + 1);
    return m;
  }, [every]);

  function pick(k: string) {
    setWho(who === k ? null : k);
    setSearch("");
    if (who !== k) requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="mn-crumbs">
        <Link href="/">Nousophia</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">My Notes</span>
      </nav>
      <header className="mn-head">
        <h1>My Notes</h1>
        <div className="sub">Filed under {byPath ? "paths" : "thinkers"}</div>
        <p>
          {byPath
            ? "What you wrote while following each path, kept together in the order you wrote it."
            : "Each note sits with the thinker it is about. Notes started from a thinker’s page land here on their own; the rest wait among the loose leaves."}
        </p>
      </header>

      {every.length > 0 && (
        <div className="mn-by" role="group" aria-label="File notes by">
          <button type="button" className="link" aria-pressed={!byPath} onClick={() => setBy("thinker")}>By thinker</button>
          <button type="button" className="link" aria-pressed={byPath} onClick={() => setBy("path")}>By path</button>
        </div>
      )}

      {notes.length > 0 && (
        <ul className={byPath ? "mn-frieze paths" : "mn-frieze"} aria-label={byPath ? "Paths you have written on" : "Thinkers you have written about"}>
          {shelves.map((k) => {
            const t = byPath ? undefined : thinkers.get(k);
            const p = byPath ? paths.get(k) : undefined;
            const count = notes.filter((n) => shelfOf(n) === k).length;
            return (
              <li key={k || "loose"}>
                <button type="button" className="arch" aria-pressed={who === k} onClick={() => pick(k)}>
                  <Portrait thinker={p ? { name: p.title, avatarUrl: p.avatarUrl } : t} frame="win" sizes="106px" />
                  <b>{p?.title ?? t?.call ?? "Loose leaves"}</b>
                  <span className="n">{plural(count, "note", "notes")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mn-bar">
        <label className="mn-srch">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your notes" aria-label="Search your notes" autoComplete="off" />
        </label>
        <span className="count" aria-live="polite">{plural(shown.length, "note", "notes")}</span>
        {(who !== null || search) && (
          <button type="button" className="link" onClick={() => { setWho(null); setSearch(""); }}>Show {byPath ? "every path" : "everyone"}</button>
        )}
        <span className="sp" />
        <button type="button" className="ink" onClick={onNew}>New note</button>
      </div>

      <div ref={listRef} style={{ scrollMarginTop: 16 }}>
        {notes.length === 0 && every.length > 0 ? (
          <p className="mn-empty">
            No note belongs to a path yet.
            <br />
            Open a <Link href="/paths">learning path</Link> and choose Add a note at any station.
          </p>
        ) : notes.length === 0 ? (
          <p className="mn-empty">
            “The unexamined life is not worth living.”
            <br />
            Write your first note, or open a thinker’s page and choose Add a note.
          </p>
        ) : shown.length === 0 ? (
          <p className="mn-empty">No note matches.</p>
        ) : (
          shelves
            .filter((k) => shown.some((n) => shelfOf(n) === k))
            .map((k) => {
              const t = byPath ? undefined : thinkers.get(k);
              const p = byPath ? paths.get(k) : undefined;
              return (
                <section key={k || "loose"} className="mn-shelf" aria-labelledby={`shelf-${k || "loose"}`}>
                  <div className="mn-who">
                    <Portrait thinker={p ? { name: p.title, avatarUrl: p.avatarUrl } : t} frame="win" sizes="76px" alt={t ? t.name : ""} />
                    <h2 id={`shelf-${k || "loose"}`}>{p?.title ?? t?.name ?? "Loose leaves"}</h2>
                    <span className="yrs">{p ? plural(p.stations, "station", "stations") : t ? t.years : "Notes not filed under anyone yet"}</span>
                    {t?.quote ? <q>{t.quote}</q> : <span />}
                    {t && <Link className="link" href={`/philosophers/${t.slug}`}>Open {t.call}’s page</Link>}
                    {p && <Link className="link" href={`/paths/${p.slug}`}>Open the path</Link>}
                  </div>
                  <ul className="mn-slips">
                    {shown.filter((n) => shelfOf(n) === k).map((n) => {
                      const also = byPath ? n.thinker && thinkers.get(n.thinker)?.name : n.path && paths.get(n.path)?.title;
                      const links = n.links.length + (backlinks.get(n.id) ?? 0);
                      return (
                        <li key={n.id}>
                          <a
                            className="mn-slip"
                            href={`/my-notes?note=${n.id}`}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                              e.preventDefault();
                              onOpen(n.id);
                            }}
                          >
                            <span className="top">
                              <span className="cz">{fullDate(n.createdAt)}</span>
                              {n.pinned && <span className="cz pin">Pinned</span>}
                            </span>
                            <h3>{n.title || "Untitled"}</h3>
                            <p>{plain(n.body)}</p>
                            <span className="ft">
                              {also && `${also} · `}
                              {n.tags.join(", ") || "No kind yet"}
                              {n.marginalia.length > 0 && ` · ${n.marginalia.length} in pencil`}
                              {links > 0 && ` · ${plural(links, "link", "links")}`}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
        )}
      </div>
    </>
  );
}
