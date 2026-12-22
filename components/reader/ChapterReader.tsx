"use client";

import Link from "next/link";
import { flushSync } from "react-dom";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import SignInButton from "@/components/auth/SignInButton";
import { ALargeSmall, ArrowLeft, Copy, Highlighter, List, Maximize2, Minimize2, NotebookPen, PanelLeftClose, PanelLeftOpen, PanelRight, Trash2, X } from "lucide-react";
import type { ReaderChapterRef } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import type { Suggestion } from "@/lib/suggest";
import { createNote } from "@/app/my-notes/actions";
import BookContents from "./BookContents";
import NotesDivider from "./NotesDivider";
import ReadNext from "./ReadNext";
import NotesPanel from "./NotesPanel";
import { addToOpenNote, getNotes, getServerNotes, showSaved, subscribeNotes } from "./notes-store";
import {
  DEFAULT_PREFS,
  NOTES_SHARE,
  TEXT_SIZES,
  allHighlights,
  bookProgress,
  markDone,
  markRead,
  readHighlights,
  readNotesShare,
  readPlace,
  readPrefs,
  saveHighlights,
  saveNotesShare,
  savePlace,
  savePrefs,
  subscribePlace,
  type Highlight,
  type NotesShare,
  type ReaderPrefs,
  type ReadingPlace,
} from "./reading-place";
import Thumb from "@/components/layout/Thumb";

/*
 * A chapter in the reader, as one quiet column on plain paper. A slim bar (contents, reading settings,
 * focus) slides away while reading down and returns on the way up. Selecting words offers to highlight
 * them, save them to My Notes or copy them. My Notes opens beside the text (below it on a phone), with a
 * divider to share out the room. The reader's place is saved as they go, so "Continue reading"
 * brings them back here (#continue scrolls to where they stopped; #passage-12 to one of their highlights).
 */

type Props = {
  thinker: { slug: string; name: string; avatarUrl: string };
  book: { slug: string; title: string; translator: string; startPosition: number };
  chapters: ReaderChapterRef[];
  chapter: ReaderChapterRef;
  /** What to read after the book (its last chapter only). */
  after: Suggestion[];
  children: ReactNode;
};

/** The highlight that brings up signing in: the third, then never again. */
const NUDGE_AT = 3;

/** An on/off choice that lasts for the visit, from chapter to chapter. */
function visitFlag(key: string) {
  // Kept here too, so it still works where session storage is blocked.
  let on = false;
  return {
    read() {
      try {
        return sessionStorage.getItem(key) === "1";
      } catch {
        return on;
      }
    },
    write(v: boolean) {
      on = v;
      try {
        if (v) sessionStorage.setItem(key, "1");
        else sessionStorage.removeItem(key);
      } catch {}
      window.dispatchEvent(new Event(key));
    },
    subscribe(onChange: () => void) {
      window.addEventListener(key, onChange);
      return () => window.removeEventListener(key, onChange);
    },
  };
}
const focusFlag = visitFlag("reader-focus");
const notesFlag = visitFlag("reader-notes-open");
const LEADING = { snug: 1.55, normal: 1.72, open: 1.95 } as const;
const PAPERS = [
  { key: "page", label: "Page" },
  { key: "sepia", label: "Sepia" },
  { key: "night", label: "Night" },
] as const;

type Selected = { block: number; start: number; end: number; text: string; existing: Highlight | null; x: number; y: number; below: boolean };

/** The character offset of (node, offset) inside el's text. */
function offsetIn(el: Element, node: Node, offset: number) {
  const r = document.createRange();
  r.setStart(el, 0);
  r.setEnd(node, offset);
  return r.toString().length;
}

/** A DOM range over characters [start, end) of a block's text. */
function rangeIn(el: Element, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let pos = 0;
  let began = false;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = (n as Text).data.length;
    if (!began && start <= pos + len) {
      range.setStart(n, Math.max(0, start - pos));
      began = true;
    }
    if (began && end <= pos + len) {
      range.setEnd(n, Math.max(0, end - pos));
      return range;
    }
    pos += len;
  }
  return null;
}

const focusable = (el: HTMLElement | null) => el?.querySelector<HTMLElement>("a[aria-current], button, a");

export default function ChapterReader({ thinker, book, chapters, chapter, after, children }: Props) {
  const { isSignedIn } = useAuth();
  const position = chapter.position;
  const source = `${book.title}, ${chapter.title}`.slice(0, 200);
  const base = `/philosophers/${thinker.slug}/read/${book.slug}`;
  const prev = chapters.find((c) => c.position === position - 1);
  const next = chapters.find((c) => c.position === position + 1);

  const prefsRaw = useSyncExternalStore(subscribePlace, () => JSON.stringify(readPrefs()), () => JSON.stringify(DEFAULT_PREFS));
  const prefs = JSON.parse(prefsRaw) as ReaderPrefs;
  const setPref = (patch: Partial<ReaderPrefs>) => savePrefs({ ...prefs, ...patch });

  const hlRaw = useSyncExternalStore(subscribePlace, () => JSON.stringify(readHighlights(thinker.slug, book.slug)), () => "[]");
  const highlights = JSON.parse(hlRaw) as Highlight[];

  const [drawer, setDrawer] = useState<null | "contents" | "highlights">(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const focus = useSyncExternalStore(focusFlag.subscribe, focusFlag.read, () => false);
  const notesOpen = useSyncExternalStore(notesFlag.subscribe, notesFlag.read, () => false);
  const shareRaw = useSyncExternalStore(subscribePlace, () => JSON.stringify(readNotesShare()), () => JSON.stringify(NOTES_SHARE.initial));
  const share = JSON.parse(shareRaw) as NotesShare;
  const writing = useSyncExternalStore(subscribeNotes, getNotes, getServerNotes).openId !== null && notesOpen;
  const [barHidden, setBarHidden] = useState(false);
  const [fraction, setFraction] = useState(0);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [toast, setToast] = useState<{ text: string; kind?: "notes" | "signin" } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const notesBtn = useRef<HTMLButtonElement>(null);
  const notesTitle = useRef<HTMLHeadingElement>(null);
  const lastY = useRef(0);
  /** Their real place in the book while they revisit an old passage, so the visit does not move it back. */
  const revisit = useRef<ReadingPlace | null>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const tocBtn = useRef<HTMLButtonElement>(null);
  const setBtn = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const hairRef = useRef<HTMLSpanElement>(null);

  const say = useCallback((text: string, kind?: "notes" | "signin") => setToast({ text, kind }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.kind ? 6000 : 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const isLast = !next;
  const finishChapter = useCallback(() => {
    markRead(thinker.slug, book.slug, position);
    if (isLast) markDone(thinker.slug, book.slug, chapters.length, book.startPosition);
  }, [thinker.slug, book.slug, book.startPosition, position, isLast, chapters.length]);

  // Progress through the chapter: the hairline, the margin figure, the bar sliding away, and the saved place.
  useEffect(() => {
    const doc = document.documentElement;
    const frac = () => {
      const max = doc.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
    };
    if (window.location.hash === "#continue") {
      const saved = readPlace(thinker.slug, book.slug);
      if (saved?.position === position && saved.progress > 0.02) {
        window.scrollTo({ top: saved.progress * (doc.scrollHeight - window.innerHeight), behavior: "instant" });
      }
      history.replaceState(history.state, "", window.location.pathname);
    }
    const passage = window.location.hash.match(/^#passage-(\d+)$/);
    if (passage) {
      revisit.current = readPlace(thinker.slug, book.slug);
      textRef.current?.querySelector(`[data-b="${passage[1]}"]`)?.scrollIntoView({ block: "center", behavior: "instant" });
      history.replaceState(history.state, "", window.location.pathname);
    }
    let frame = 0;
    let lastSave = 0;
    lastY.current = window.scrollY;
    const save = (f: number) => {
      if (f > 0.97) finishChapter();
      const kept = revisit.current;
      if (kept && (position < kept.position || (position === kept.position && f <= kept.progress))) return;
      revisit.current = null;
      savePlace(thinker.slug, book.slug, { position, title: chapter.title, progress: f, at: Date.now() });
    };
    const update = () => {
      frame = 0;
      const f = frac();
      if (hairRef.current) hairRef.current.style.transform = `scaleX(${f})`;
      setFraction(f);
      const dy = window.scrollY - lastY.current;
      if (Math.abs(dy) > 6) {
        setBarHidden(dy > 0 && window.scrollY > 160);
        lastY.current = window.scrollY;
      }
      const now = Date.now();
      if (now - lastSave > 800) {
        lastSave = now;
        save(f);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const onHide = () => save(frac());
    window.addEventListener("pagehide", onHide);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, [thinker.slug, book.slug, position, chapter.title, finishChapter]);

  // A narrower column re-wraps the text above, so the line being read is put back where it was.
  const holdPlace = useCallback((change: () => void) => {
    const TOP = 72;
    const line = window.scrollY > 0 ? [...(textRef.current?.querySelectorAll("[data-b]") ?? [])].find((el) => el.getBoundingClientRect().bottom > TOP) : undefined;
    const was = line?.getBoundingClientRect();
    const into = was ? Math.max(0, (TOP - was.top) / was.height) : 0;
    flushSync(change);
    if (!line || !was) return;
    const is = line.getBoundingClientRect();
    const by = into > 0 ? is.top + into * is.height - TOP : is.top - was.top;
    window.scrollBy({ top: by, behavior: "instant" });
    lastY.current = window.scrollY;
  }, []);

  const toggleFocus = useCallback(() => holdPlace(() => focusFlag.write(!focusFlag.read())), [holdPlace]);

  const toggleNotes = useCallback(() => {
    const open = !notesFlag.read();
    holdPlace(() => {
      setSelected(null);
      notesFlag.write(open);
    });
    (open ? notesTitle : notesBtn).current?.focus({ preventScroll: true });
  }, [holdPlace]);

  // On a phone the notes cover half the page: the next chapter opens without them.
  useEffect(() => () => {
    if (window.matchMedia("(max-width: 767px)").matches) notesFlag.write(false);
  }, []);

  // On a phone the notes sit at the bottom, where the keyboard would cover them: lift them above it.
  useEffect(() => {
    const vv = window.visualViewport;
    const root = rootRef.current;
    if (!notesOpen || !vv || !root) return;
    const fit = () => {
      const hidden = window.innerHeight - vv.height - vv.offsetTop;
      // Pinch zoom also shrinks the visual viewport; only a keyboard does so at scale 1.
      if (vv.scale === 1 && hidden > 120) {
        root.style.setProperty("--kb", `${hidden}px`);
        root.style.setProperty("--kb-room", `${vv.height}px`);
        root.dataset.kb = "";
      } else delete root.dataset.kb;
    };
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      delete root.dataset.kb;
    };
  }, [notesOpen]);

  // Focus mode hides the site's own navigation (see reader.css), and stays on from chapter to chapter.
  useEffect(() => {
    const root = document.documentElement;
    if (focus) root.dataset.readerFocus = "";
    else delete root.dataset.readerFocus;
    return () => {
      delete root.dataset.readerFocus;
    };
  }, [focus]);

  // Highlights are painted with the CSS Custom Highlight API, so the server-rendered text is never rewritten.
  useEffect(() => {
    const root = textRef.current;
    if (!root || typeof CSS === "undefined" || !("highlights" in CSS)) return;
    const plain = new Highlight();
    const noted = new Highlight();
    for (const h of highlights) {
      if (h.position !== position) continue;
      const el = root.querySelector(`[data-b="${h.block}"]`);
      const r = el && rangeIn(el, h.start, h.end);
      if (r) (h.note ? noted : plain).add(r);
    }
    CSS.highlights.set("reader-hl", plain);
    CSS.highlights.set("reader-note", noted);
    return () => {
      CSS.highlights.delete("reader-hl");
      CSS.highlights.delete("reader-note");
    };
  }, [hlRaw, position]); // eslint-disable-line react-hooks/exhaustive-deps -- hlRaw is highlights' identity

  // Selecting words (or tapping a highlight) shows the toolbar.
  const readSelection = useCallback(() => {
    const root = textRef.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.rangeCount === 0) return setSelected(null);
    const range = sel.getRangeAt(0);
    const startEl = (range.startContainer.nodeType === Node.TEXT_NODE ? range.startContainer.parentElement : (range.startContainer as Element))?.closest("[data-b]");
    if (!startEl || !root.contains(startEl)) return setSelected(null);
    const block = Number(startEl.getAttribute("data-b"));
    const start = offsetIn(startEl, range.startContainer, range.startOffset);
    const endEl = (range.endContainer.nodeType === Node.TEXT_NODE ? range.endContainer.parentElement : (range.endContainer as Element))?.closest("[data-b]");
    const end = endEl === startEl ? offsetIn(startEl, range.endContainer, range.endOffset) : (startEl.textContent ?? "").length;
    const mine = readHighlights(thinker.slug, book.slug).filter((h) => h.position === position && h.block === block);
    const existing = sel.isCollapsed ? mine.find((h) => h.start <= start && h.end >= start) ?? null : mine.find((h) => h.start < end && h.end > start) ?? null;
    const raw = (startEl.textContent ?? "").slice(start, end);
    const text = raw.trim();
    if (!existing && (sel.isCollapsed || text.length < 2)) return setSelected(null);
    const rect = (existing && sel.isCollapsed ? rangeIn(startEl, existing.start, existing.end) ?? range : range).getBoundingClientRect();
    const below = window.matchMedia("(pointer: coarse)").matches;
    const lead = raw.length - raw.trimStart().length;
    setSelected({
      block,
      start: start + lead,
      end: start + lead + text.length,
      text,
      existing,
      x: Math.max(160, Math.min(window.innerWidth - 160, rect.left + rect.width / 2)),
      // On touch screens, kept between the header and the phone's bottom navigation.
      y: below ? Math.max(72, Math.min(window.innerHeight - 130, rect.bottom + 12)) : Math.max(64, rect.top - 10),
      below,
    });
  }, [thinker.slug, book.slug, position]);

  useEffect(() => {
    const root = textRef.current;
    if (!root) return;
    const onUp = () => setTimeout(readSelection, 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey || e.key === "Shift") setTimeout(readSelection, 0);
    };
    const onScroll = () => setSelected(null);
    // On a phone the selection is stretched with the system's own handles, which send the page no touch events:
    // without this the toolbar would keep only the word first pressed. A collapsed selection is left alone,
    // since tapping the toolbar can collapse it before the click arrives.
    let touch = false;
    let settle = 0;
    const onPointer = (e: PointerEvent) => {
      touch = e.pointerType !== "mouse";
    };
    const onChange = () => {
      if (!touch) return;
      clearTimeout(settle);
      settle = window.setTimeout(() => {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && root.contains(sel.anchorNode)) readSelection();
      }, 80);
    };
    root.addEventListener("pointerdown", onPointer);
    document.addEventListener("selectionchange", onChange);
    root.addEventListener("mouseup", onUp);
    root.addEventListener("touchend", onUp);
    root.addEventListener("keyup", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(settle);
      root.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("selectionchange", onChange);
      root.removeEventListener("mouseup", onUp);
      root.removeEventListener("touchend", onUp);
      root.removeEventListener("keyup", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [readSelection]);

  const keep = async (asNote: boolean) => {
    if (!selected) return;
    if (asNote && !isSignedIn) {
      say("Sign in to save passages to My Notes.", "signin");
      return;
    }
    const list = readHighlights(thinker.slug, book.slug).filter((h) => !(h.position === position && h.block === selected.block && h.start < selected.end && h.end > selected.start));
    const h: Highlight = { position, block: selected.block, start: selected.start, end: selected.end, text: selected.text.slice(0, 600), note: asNote, at: Date.now() };
    saveHighlights(thinker.slug, book.slug, [...list, h]);
    window.getSelection()?.removeAllRanges();
    setSelected(null);
    if (!asNote) {
      // Once there is something to lose, and only then.
      if (!isSignedIn && allHighlights().length === NUDGE_AT) {
        say("Highlighted. Sign in to keep these on all your devices.", "signin");
        return;
      }
      say("Highlighted. Your highlights are listed in the contents.");
      return;
    }
    const passage = `> ${h.text}\n\n${thinker.name}, ${book.title}, ${chapter.title}`;
    if (writing && addToOpenNote(passage)) {
      requestAnimationFrame(() => {
        const field = rootRef.current?.querySelector(".rdr-notes textarea");
        if (field) field.scrollTop = field.scrollHeight;
      });
      say("Added to your open note.");
      return;
    }
    const res = await createNote({
      title: source,
      body: passage,
      thinker: thinker.slug,
    }).catch(() => null);
    if (res?.ok) {
      if (notesFlag.read()) {
        showSaved(res.data);
        say("Saved to My Notes. Write under it here.");
        return;
      }
      say("Saved to My Notes, with the book as its source.", "notes");
      return;
    }
    saveHighlights(thinker.slug, book.slug, [...list, { ...h, note: false }]);
    say(`${res ? res.error : "Couldn’t save to My Notes just now."} The passage is still highlighted.`);
  };
  const remove = () => {
    if (!selected?.existing) return;
    const ex = selected.existing;
    saveHighlights(
      thinker.slug,
      book.slug,
      readHighlights(thinker.slug, book.slug).filter((h) => !(h.position === ex.position && h.block === ex.block && h.start === ex.start && h.at === ex.at)),
    );
    setSelected(null);
    say(ex.note ? "Highlight removed. The note stays in My Notes." : "Highlight removed.");
  };
  const copy = async () => {
    if (!selected) return;
    const text = selected.existing && !selected.text ? selected.existing.text : selected.text || selected.existing?.text || "";
    try {
      await navigator.clipboard.writeText(`“${text}” (${thinker.name}, ${book.title}, ${chapter.title})`);
      say("Copied, with its source.");
    } catch {
      say("Couldn’t copy. Your browser blocked it.");
    }
    setSelected(null);
  };

  // Keys: F toggles focus mode, N the notes; Escape closes what is open, then leaves focus mode.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape") {
        if (selected) setSelected(null);
        else if (settingsOpen) {
          setSettingsOpen(false);
          setBtn.current?.focus();
        } else if (drawer) {
          setDrawer(null);
          tocBtn.current?.focus();
        } else if (focus) toggleFocus();
      } else if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        toggleFocus();
      } else if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        // Otherwise the letter lands in a field that opening moves to.
        e.preventDefault();
        toggleNotes();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, settingsOpen, drawer, focus, toggleFocus, toggleNotes]);

  // The settings close on a press outside them.
  useEffect(() => {
    if (!settingsOpen) return;
    const off = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !setBtn.current?.contains(t)) setSettingsOpen(false);
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [settingsOpen]);

  useEffect(() => {
    if (drawer) requestAnimationFrame(() => focusable(drawerRef.current?.querySelector(".rdr-db") ?? null)?.focus({ preventScroll: true }));
  }, [drawer]);
  useEffect(() => {
    if (drawer === "contents") drawerRef.current?.querySelector(".cur")?.scrollIntoView({ block: "center" });
  }, [drawer]);

  const closeDrawer = () => {
    setDrawer(null);
    tocBtn.current?.focus();
  };
  const goToHighlight = (h: Highlight) => {
    if (h.position !== position) return false;
    setDrawer(null);
    textRef.current?.querySelector(`[data-b="${h.block}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  };

  const style = { "--rd-size": `${TEXT_SIZES[prefs.size]}px`, "--rd-leading": LEADING[prefs.leading], "--notes-w": share.w, "--notes-h": share.h } as CSSProperties;
  const whole = bookProgress({ position, title: chapter.title, progress: fraction, at: 0 }, chapters.map((c) => c.wordCount), book.startPosition);
  const sorted = [...highlights].sort((a, b) => a.position - b.position || a.block - b.block || a.start - b.start);
  const chapterTitle = (pos: number) => chapters.find((c) => c.position === pos)?.title ?? "";

  return (
    <div ref={rootRef} className="tp rdr" data-notes={notesOpen ? "" : undefined} data-paper={prefs.paper} data-face={prefs.face} data-width={prefs.width} style={style}>
      <div className="rdr-bar" data-hidden={barHidden && !drawer && !settingsOpen ? "" : undefined}>
        <div className="l">
          {/* Focus mode under a plainer name: with notes open, the sidebar is what stands in the way. */}
          {notesOpen && (
            <button type="button" className="rdr-ctl sb" aria-label={focus ? "Show sidebar" : "Hide sidebar"} title={`${focus ? "Show" : "Hide"} sidebar (F)`} onClick={toggleFocus}>
              {focus ? <PanelLeftOpen size={18} strokeWidth={1.4} aria-hidden="true" /> : <PanelLeftClose size={18} strokeWidth={1.4} aria-hidden="true" />}
              <span className="lb">{focus ? "Show sidebar" : "Hide sidebar"}</span>
            </button>
          )}
          <button ref={tocBtn} type="button" className="rdr-ctl" aria-expanded={drawer !== null} aria-controls="rdr-drawer" onClick={() => setDrawer(drawer ? null : "contents")}>
            <List size={19} strokeWidth={1.4} aria-hidden="true" />
            <span className="lb">Contents</span>
          </button>
        </div>
        <p className="c">
          <Link href={base}>{book.title}</Link>
          <span className="sep">
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, </span>
          </span>
          <span className="ch">{chapter.title}</span>
        </p>
        <div className="r">
          <button ref={setBtn} type="button" className="rdr-ctl" aria-expanded={settingsOpen} aria-controls="rdr-settings" aria-label="Reading settings" onClick={() => setSettingsOpen((v) => !v)}>
            <ALargeSmall size={20} strokeWidth={1.4} aria-hidden="true" />
          </button>
          <button ref={notesBtn} type="button" className="rdr-ctl" aria-expanded={notesOpen} aria-controls="rdr-notes" aria-label="Notes" title="Notes beside the book (N)" onClick={toggleNotes}>
            <PanelRight size={18} strokeWidth={1.4} aria-hidden="true" />
            <span className="lb">Notes</span>
          </button>
          <button type="button" className="rdr-ctl foc" aria-pressed={focus} title="Focus mode (F)" onClick={toggleFocus}>
            {focus ? <Minimize2 size={18} strokeWidth={1.4} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={1.4} aria-hidden="true" />}
            <span className="lb">{focus ? "Leave focus" : "Focus"}</span>
          </button>
          {settingsOpen && (
            <div ref={popRef} id="rdr-settings" className="rdr-pop" role="dialog" aria-label="Reading settings">
              <div className="grp">
                <h4 id="rs-size">Text size</h4>
                <div className="size" role="group" aria-labelledby="rs-size">
                  <button type="button" aria-label="Smaller text" disabled={prefs.size === 0} onClick={() => setPref({ size: prefs.size - 1 })} style={{ fontSize: 15 }}>
                    A
                  </button>
                  <span className="dots" aria-label={`Size ${prefs.size + 1} of ${TEXT_SIZES.length}`}>
                    {TEXT_SIZES.map((_, i) => (
                      <i key={i} className={i <= prefs.size ? "on" : undefined} />
                    ))}
                  </span>
                  <button type="button" aria-label="Larger text" disabled={prefs.size === TEXT_SIZES.length - 1} onClick={() => setPref({ size: prefs.size + 1 })} style={{ fontSize: 22 }}>
                    A
                  </button>
                </div>
              </div>
              {(
                [
                  ["Line spacing", "leading", [["snug", "Snug"], ["normal", "Normal"], ["open", "Open"]]],
                  ["Typeface", "face", [["serif", "Garamond"], ["sans", "Sans"]]],
                  ["Column", "width", [["narrow", "Narrow"], ["wide", "Wide"]]],
                ] as const
              ).map(([label, k, opts]) => (
                <div key={k} className="grp">
                  <h4 id={`rs-${k}`}>{label}</h4>
                  <div className="seg" role="group" aria-labelledby={`rs-${k}`}>
                    {opts.map(([v, l]) => (
                      <button key={v} type="button" aria-pressed={prefs[k] === v} onClick={() => setPref({ [k]: v } as Partial<ReaderPrefs>)}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="grp">
                <h4 id="rs-paper">Paper</h4>
                <div className="papers" role="group" aria-labelledby="rs-paper">
                  {PAPERS.map((p) => (
                    <button key={p.key} type="button" aria-pressed={prefs.paper === p.key} onClick={() => setPref({ paper: p.key })}>
                      <span className={`sw ${p.key}`} aria-hidden="true">
                        Aa
                      </span>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        <span className="rdr-hair" aria-hidden="true">
          <span ref={hairRef} />
        </span>
      </div>

      <article className="rdr-col" aria-labelledby="h-chapter">
        <header className="rdr-head">
          <span className="eyebrow rdr-eb">
            {chapter.part && <span>{chapter.part}</span>}
            <span>
              {position} of {chapters.length}
            </span>
          </span>
          <h1 id="h-chapter">{chapter.title}</h1>
          <p className="rd-meta">
            <span>{book.title}</span>
            {book.translator && <span className="tr">Translated by {book.translator}</span>}
            <span>{readingTime(chapter.wordCount)}</span>
          </p>
        </header>
        <div ref={textRef}>{children}</div>
      </article>

      <nav className="rdr-end" aria-label="Chapters">
        <p className="fin">End of {chapter.title}</p>
        {next ? (
          <Link className="nx" href={`${base}/${next.position}`} onClick={finishChapter}>
            <small>Next chapter</small>
            <b>{next.title}</b>
            <span>
              {readingTime(next.wordCount)}
              {next.part && next.part !== chapter.part ? ` · ${next.part}` : ""}
            </span>
          </Link>
        ) : (
          <Link className="nx" href="/library" onClick={finishChapter}>
            <small>The end of the book</small>
            <b>Back to the Library</b>
            <span>You have reached the end of {book.title}.</span>
          </Link>
        )}
        <div className="row">
          {prev ? (
            <Link href={`${base}/${prev.position}`}>
              <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" /> {prev.title}
            </Link>
          ) : (
            <span />
          )}
          <Link href={base}>Contents of {book.title}</Link>
        </div>
        {after.length > 0 && <ReadNext title={book.title} suggestions={after} />}
      </nav>

      <div className="rdr-margin" aria-hidden="true">
        <span className="pc">{Math.round(fraction * 100)}%</span>
        <span className="ticks">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} className={i === Math.min(11, Math.floor(fraction * 12)) ? "on" : undefined} />
          ))}
        </span>
        <span>
          {position} / {chapters.length}
        </span>
      </div>

      {notesOpen && (
        <div className="rdr-side">
          <aside id="rdr-notes" className="rdr-notes ph-no-capture" aria-label="My Notes">
            <NotesDivider rootRef={rootRef} share={share} onShare={saveNotesShare} onMove={holdPlace} />
            <NotesPanel thinker={thinker} source={source} titleRef={notesTitle} onClose={toggleNotes} />
          </aside>
        </div>
      )}

      <div className="rdr-scrim" data-open={drawer ? "" : undefined} onClick={() => setDrawer(null)} aria-hidden="true" />
      <aside ref={drawerRef} id="rdr-drawer" className="rdr-drawer" data-open={drawer ? "" : undefined} aria-label={`${book.title}: contents and highlights`} inert={!drawer}>
        <div className="dh">
          <span className="cv">{thinker.avatarUrl && <Thumb src={thinker.avatarUrl} alt="" px={44} />}</span>
          <span className="tt">
            <b>{book.title}</b>
            <small>
              {thinker.name} · {Math.round(whole * 100)}% read
            </small>
          </span>
          <button type="button" className="rdr-ctl" aria-label="Close" onClick={closeDrawer}>
            <X size={19} strokeWidth={1.4} aria-hidden="true" />
          </button>
        </div>
        <div className="dtabs" role="group" aria-label="Show">
          <button type="button" aria-pressed={drawer === "contents"} onClick={() => setDrawer("contents")}>
            Contents
          </button>
          <button type="button" aria-pressed={drawer === "highlights"} onClick={() => setDrawer("highlights")}>
            Highlights{highlights.length > 0 ? ` · ${highlights.length}` : ""}
          </button>
        </div>
        <div className="rdr-db">
          {drawer === "highlights" ? (
            sorted.length ? (
              <ul className="rdr-hls">
                {sorted.map((h) => (
                  <li key={`${h.position}-${h.block}-${h.start}-${h.at}`}>
                    <Link
                      href={`${base}/${h.position}`}
                      onClick={(e) => {
                        if (goToHighlight(h)) e.preventDefault();
                      }}
                    >
                      <small>
                        <span>{chapterTitle(h.position)}</span>
                        <span>{h.note ? "In My Notes" : "Highlight"}</span>
                      </small>
                      <q>{h.text}</q>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="none">Nothing marked yet. Select a few words in the text to highlight them, or to save them to My Notes.</p>
            )
          ) : (
            <BookContents thinker={thinker.slug} text={book.slug} chapters={chapters} startPosition={book.startPosition} current={position} />
          )}
        </div>
      </aside>

      {selected && (
        <div
          className="rdr-sel"
          role="toolbar"
          aria-label="Selected text"
          data-below={selected.below ? "" : undefined}
          style={{ left: selected.x, top: selected.y }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {selected.existing ? (
            <button type="button" onClick={remove}>
              <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
              Remove highlight
            </button>
          ) : (
            <>
              <button type="button" onClick={() => keep(false)}>
                <Highlighter size={16} strokeWidth={1.5} aria-hidden="true" />
                Highlight
              </button>
              <button type="button" onClick={() => keep(true)}>
                <NotebookPen size={16} strokeWidth={1.5} aria-hidden="true" />
                {writing ? "Add to open note" : "Save to My Notes"}
              </button>
            </>
          )}
          <button type="button" onClick={copy}>
            <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
            Copy
          </button>
        </div>
      )}

      <div className="rdr-toast" role="status" aria-live="polite" data-on={toast ? "" : undefined}>
        {toast && (
          <>
            <span>{toast.text}</span>
            {toast.kind === "notes" && <Link href="/my-notes">Open My Notes</Link>}
            {toast.kind === "signin" && (
              <SignInButton>Sign in</SignInButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}
