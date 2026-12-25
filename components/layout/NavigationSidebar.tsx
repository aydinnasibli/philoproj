"use client";

import CookieSettingsButton from "@/components/consent/CookieSettingsButton";
import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useState, useCallback, useRef, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAuth, useUser } from "@clerk/nextjs";
import SignInButton from "@/components/auth/SignInButton";
import { useTheme } from "next-themes";
import { LogoTile } from "@/components/brand/Marks";

const noop = () => () => {};
const yes = () => true;
const no = () => false;

// Each glyph draws its own page: a house with an open door, the spiral, a line of descent, a portico, a portrait medallion,
// books on a shelf, a dotted route, a quill, two voices.
function Glyph({ children, size = 22 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const HomeGlyph = () => (
  <Glyph>
    <path d="M3.5 10.5 12 3.8l8.5 6.7" /><path d="M5.5 9v11h13V9" /><path d="M10 20v-5.5h4V20" />
  </Glyph>
);
const NetworkGlyph = () => (
  <Glyph>
    <path d="M12.8 12.4 12.8 12.8 12.7 13.2 12.5 13.6 12.0 13.9 11.5 14.1 10.8 14.1 10.1 13.9 9.5 13.4 8.9 12.7 8.6 11.9 8.5 10.9 8.7 9.9 9.2 8.9 10.1 8.0 11.1 7.4 12.4 7.1 13.8 7.2 15.2 7.6 16.4 8.5 17.5 9.7 18.1 11.2 18.4 12.9 18.1 14.7 17.4 16.4 16.2 17.9 14.5 19.0 12.6 19.7 10.5 19.8 8.3 19.3 6.3 18.3 4.7 16.7 3.4 14.6 2.8 12.2 2.8 9.7 3.6 7.2 5.0 5.0" />
    <circle cx="5" cy="5" r="1.6" fill="currentColor" stroke="none" />
  </Glyph>
);
const LineageGlyph = () => (
  <Glyph>
    <path d="M12 4.5v4.5M12 9c0 4-6.5 3.5-6.5 9M12 9c0 4 6.5 3.5 6.5 9M12 9v9" />
    <circle cx="12" cy="3.4" r="1.6" /><circle cx="5.5" cy="19.6" r="1.6" /><circle cx="12" cy="19.6" r="1.6" /><circle cx="18.5" cy="19.6" r="1.6" />
  </Glyph>
);
const SchoolsGlyph = () => (
  <Glyph>
    <path d="M3 8.5 12 4l9 4.5z" />
    <path d="M5.5 11v7M9.8 11v7M14.2 11v7M18.5 11v7M3 20.5h18M4 11h16" />
  </Glyph>
);
const ThinkersGlyph = () => (
  <Glyph>
    <ellipse cx="12" cy="12" rx="8" ry="9.5" /><circle cx="12" cy="9.6" r="2.6" />
    <path d="M7.4 17.6c.9-2.5 2.6-3.7 4.6-3.7s3.7 1.2 4.6 3.7" />
  </Glyph>
);
const QuestionsGlyph = () => (
  <Glyph>
    <path d="M8.2 8.6c0-2.6 1.7-4.4 4.1-4.4 2.3 0 4 1.5 4 3.7 0 3.4-4.2 3.6-4.2 7.4" />
    <circle cx="12.1" cy="19.4" r="1.1" fill="currentColor" stroke="none" />
  </Glyph>
);
const LibraryGlyph = () => (
  <Glyph>
    <path d="M4.5 20V6.5h3.2V20M8.9 20V4h3.2v16M13.3 20.2l2.9-13.6 3.1.7-2.9 13.4" /><path d="M3 20.5h18M4.5 9h3.2M8.9 7h3.2" />
  </Glyph>
);
const PathsGlyph = () => (
  <Glyph>
    <path d="M5 19.5c2.5-.5 3.5-3 5.2-5.3S14 12 15.5 9.5 17 5.5 19 4.5" strokeDasharray=".01 3" />
    <circle cx="5" cy="19.5" r="1.8" /><path d="M17.3 2.8 20.7 6.2M20.7 2.8 17.3 6.2" />
  </Glyph>
);
const NotesGlyph = () => (
  <Glyph>
    <path d="M20 3.5c-7 .5-11.5 6-13 14" /><path d="M20 3.5c-.5 6.5-5 10.5-11.6 11.6" />
    <path d="M13.5 8.5 9.6 12.4" /><path d="M7 17.5 5 21" />
  </Glyph>
);
const DialogueGlyph = () => (
  <Glyph>
    <path d="M3 5.5h10.5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H8l-3.2 2.8V14H3a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 3 5.5z" />
    <path d="M17.5 9.5H21a1.5 1.5 0 0 1 1.5 1.5v5.5A1.5 1.5 0 0 1 21 18h-1.5v2.8L16.3 18h-4.8a1.5 1.5 0 0 1-1.5-1.5v-.5" />
  </Glyph>
);
const MoreGlyph = () => <Glyph><path d="M5 7h14M5 12h14M5 17h9" /></Glyph>;

const SunIcon = () => (
  <Glyph size={16}><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></Glyph>
);
const MoonIcon = () => <Glyph size={16}><path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z" /></Glyph>;
const UserIcon = () => <Glyph size={17}><path d="M19 21v-1.5a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4V21" /><circle cx="12" cy="8" r="3.8" /></Glyph>;

const NAV_ITEMS = [
  { href: "/", label: "Home", hint: "Where the manuscript opens", Icon: HomeGlyph },
  { href: "/network", label: "Network", hint: "Every thinker on one spiral", Icon: NetworkGlyph },
  { href: "/lineage", label: "Lineage", hint: "How schools grew from each other", Icon: LineageGlyph },
  { href: "/schools", label: "Schools", hint: "The great traditions", Icon: SchoolsGlyph },
  { href: "/philosophers", label: "Thinkers", hint: "Every portrait, by era", Icon: ThinkersGlyph },
  { href: "/questions", label: "Questions", hint: "Thinkers who disagree, face to face", Icon: QuestionsGlyph },
  { href: "/library", label: "Library", hint: "Classic books to read here", Icon: LibraryGlyph },
  { href: "/paths", label: "Paths", hint: "Guided reading routes", Icon: PathsGlyph },
  { href: "/my-notes", label: "My Notes", hint: "What you have written", Icon: NotesGlyph },
  { href: "/dialogue", label: "Dialogue", hint: "Talk with a philosopher", Icon: DialogueGlyph },
] as const;
// The reader's own pages sit apart from the ones that explore the canon.
const OWN_FROM = 8;

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400";
const circle = `touch-target size-[38px] rounded-full grid place-items-center border border-zinc-950/14 dark:border-stone-100/14 text-zinc-600 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:text-zinc-950 hover:border-zinc-950/30 dark:hover:text-stone-100 dark:hover:border-stone-100/30 ${focusRing}`;

function Seal({ small = false }: { small?: boolean }) {
  return <LogoTile className={`block ${small ? "size-[34px]" : "size-11"}`} size="100%" />;
}

function ThemeButton({ isDark, onToggle, className = "" }: { isDark: boolean; onToggle: () => void; className?: string }) {
  return (
    <button type="button" aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"} title={isDark ? "Switch to light mode" : "Switch to dark mode"} onClick={onToggle} className={`${circle} ${className}`}>
      {isDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

// Our own /profile page instead of Clerk's account popup.
function ProfileLink({ size }: { size: number }) {
  const { user } = useUser();
  const active = usePathname() === "/profile";
  return (
    <Link
      href="/profile"
      aria-label="Your profile"
      title="Your profile"
      aria-current={active ? "page" : undefined}
      style={{ width: size, height: size }}
      className={`touch-target no-underline block shrink-0 overflow-hidden rounded-full border ${active ? "border-zinc-950 dark:border-stone-100" : "border-zinc-950/14 dark:border-stone-100/14"} ${focusRing}`}
    >
      {user?.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- Clerk's image host is in the CSP, not in next/image's remotePatterns.
        <img src={user.imageUrl} alt="" width={size} height={size} className="size-full object-cover" />
      )}
    </Link>
  );
}

function AuthButton({ isSignedIn, size = 38 }: { isSignedIn: boolean | undefined; size?: number }) {
  const box = { width: size, height: size };
  if (isSignedIn === undefined) {
    return <div style={box} className="rounded-full border border-zinc-950/14 dark:border-stone-100/14" />;
  }
  return !isSignedIn ? (
    <SignInButton aria-label="Sign in" title="Sign in" style={box} className={circle}>
      <UserIcon />
    </SignInButton>
  ) : (
    <ProfileLink size={size} />
  );
}

// Active item comes from the top-level route segment (null on the home page), so the first paint already
// marks the right page. A book being read lives under /philosophers but belongs to the Library.
const READER_PATH = /^\/philosophers\/[^/]+\/read\//;
function isActiveHref(href: string, segment: string | null, pathname: string) {
  if (READER_PATH.test(pathname)) return href === "/library";
  return href === "/" ? segment === null : segment === href.slice(1);
}

// Positions a marker on the active item, and slides it from then on (not on first paint).
function useMarker<T extends HTMLElement>(activeIndex: number) {
  const containerRef = useRef<T>(null);
  const targetRefs = useRef<(HTMLElement | null)[]>([]);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (activeIndex < 0 || !container) {
      setPos(null);
      return;
    }
    const measure = () => {
      const t = targetRefs.current[activeIndex];
      if (!t) return;
      const c = container.getBoundingClientRect();
      const r = t.getBoundingClientRect();
      setPos({ top: r.top - c.top, left: r.left - c.left, width: r.width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeIndex]);

  useEffect(() => {
    if (pos == null || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [pos, animate]);

  const transition = animate ? "top 0.35s cubic-bezier(0.22, 1, 0.36, 1), left 0.35s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
  const targetRef = (i: number) => (el: HTMLElement | null) => { targetRefs.current[i] = el; };
  return { containerRef, targetRef, pos, transition };
}

export default function NavigationSidebar() {
  const segment = useSelectedLayoutSegment();
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, yes, no);
  const isDark = mounted && resolvedTheme === "dark";
  const toggleTheme = useCallback(() => setTheme(isDark ? "light" : "dark"), [isDark, setTheme]);

  const activeIndex = NAV_ITEMS.findIndex(({ href }) => isActiveHref(href, segment, pathname));
  const { containerRef, targetRef, pos, transition } = useMarker<HTMLDivElement>(activeIndex);

  return (
    <>
      {/* ── Desktop rail ─────────────────────────────────────── */}
      <nav
        aria-label="Main"
        data-site-chrome=""
        style={{ viewTransitionName: "site-sidebar" }}
        className="animate-fade-in hidden md:flex fixed left-0 top-0 bottom-0 w-20 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-stone-50 dark:bg-stone-900 border-r border-zinc-950/7 dark:border-stone-100/8 flex-col items-center py-[22px] z-40"
      >
        <Link href="/" aria-label="Nousophia, home" title="Nousophia" className={`no-underline shrink-0 rounded-full ${focusRing}`}>
          <Seal />
        </Link>

        {/* The pages spread down the rail's height (no further apart than on a ~1150px-tall screen). */}
        <div ref={containerRef} className="relative mt-5 flex-1 max-h-[880px] flex flex-col items-center justify-evenly w-full">
          {pos && (
            <>
              <div
                aria-hidden="true"
                className="absolute w-[38px] h-[34px] rounded-[9px] bg-zinc-900/[.075] dark:bg-stone-100/9 pointer-events-none"
                style={{ top: pos.top, left: pos.left, transition }}
              />
              <div
                aria-hidden="true"
                className="absolute left-0 w-0.5 h-[26px] rounded-r-sm bg-zinc-900 dark:bg-stone-100 pointer-events-none"
                style={{ top: pos.top + 4, transition }}
              />
            </>
          )}

          {NAV_ITEMS.map(({ href, label, Icon }, i) => {
            const isActive = i === activeIndex;
            return (
              <div key={href} className="contents">
                {i === OWN_FROM && <span aria-hidden="true" className="w-[26px] h-px my-1.5 shrink-0 bg-zinc-950/15 dark:bg-stone-100/15" />}
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`no-underline relative shrink-0 w-[72px] h-[clamp(52px,6.9vh,62px)] flex flex-col items-center justify-center gap-[3px] rounded-[10px] transition-colors duration-200 ${focusRing} ${
                    isActive ? "text-zinc-950 dark:text-stone-100" : "text-zinc-600 dark:text-stone-400 hover:text-zinc-950 dark:hover:text-stone-100"
                  }`}
                >
                  <span ref={targetRef(i)} className="w-[38px] h-[34px] grid place-items-center">
                    <Icon />
                  </span>
                  <span className={`font-sans text-[11.5px] leading-[1.2] tracking-[0.01em] ${isActive ? "font-semibold" : "font-medium"}`}>{label}</span>
                </Link>
              </div>
            );
          })}
        </div>

        <div className="mt-auto pt-6 flex flex-col items-center gap-2 shrink-0">
          <ThemeButton isDark={isDark} onToggle={toggleTheme} />
          <AuthButton isSignedIn={isSignedIn} />
        </div>
      </nav>

      {/* ── Phone top bar ────────────────────────────────────── */}
      <header
        data-site-chrome=""
        style={{ viewTransitionName: "site-header" }}
        className="fixed top-0 inset-x-0 md:hidden z-50 flex items-center justify-between pl-3.5 pr-3 pb-1.5 pt-[max(6px,env(safe-area-inset-top))] bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-sm border-b border-zinc-950/7 dark:border-stone-100/8"
      >
        <Link href="/" aria-label="Nousophia, home" className={`no-underline flex items-center gap-2.5 h-11 rounded-full ${focusRing}`}>
          <Seal small />
          <span className="font-cinzel text-[10px] tracking-[0.14em] uppercase text-zinc-700 dark:text-stone-300">Nousophia</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <ThemeButton isDark={isDark} onToggle={toggleTheme} className="size-10" />
          <AuthButton isSignedIn={isSignedIn} size={40} />
        </div>
      </header>

      {/* ── Phone bottom bar ─────────────────────────────────── */}
      <MobileBottomNav segment={segment} />
    </>
  );
}

// On a phone the pages to read from come first; the wide family tree and the schools wait under More.
const MOBILE_FIRST: readonly string[] = ["/", "/network", "/philosophers", "/library", "/paths"];
const MOBILE_PRIMARY = NAV_ITEMS.filter(({ href }) => MOBILE_FIRST.includes(href));
const MOBILE_OVERFLOW = NAV_ITEMS.filter(({ href }) => !MOBILE_FIRST.includes(href));

function MobileBottomNav({ segment }: { segment: string | null }) {
  const pathname = usePathname();
  const isActive = (href: string) => isActiveHref(href, segment, pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  // Close the sheet whenever the route changes (back button, links inside the page, …).
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    if (moreOpen) setMoreOpen(false);
  }
  const overflowActive = MOBILE_OVERFLOW.some(({ href }) => isActive(href));
  const primaryIndex = MOBILE_PRIMARY.findIndex(({ href }) => isActive(href));
  // The More button carries the marker while one of its pages is open.
  const { containerRef, targetRef, pos, transition } = useMarker<HTMLElement>(overflowActive ? MOBILE_PRIMARY.length : primaryIndex);

  const moreRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    sheetRef.current?.querySelector<HTMLElement>("a")?.focus();
    const more = moreRef.current;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      more?.focus({ preventScroll: true });
    };
  }, [moreOpen]);

  const item = (active: boolean) =>
    `no-underline relative w-[58px] h-14 flex flex-col items-center justify-center gap-0.5 rounded-[10px] cursor-pointer bg-transparent border-none ${focusRing} ${
      active ? "text-zinc-950 dark:text-stone-100" : "text-zinc-600 dark:text-stone-400"
    }`;
  const label = (active: boolean) => `font-sans text-[11.5px] leading-[1.2] ${active ? "font-semibold" : "font-medium"}`;

  return (
    <nav
      ref={containerRef}
      aria-label="Main"
      data-site-chrome=""
      style={{ viewTransitionName: "site-bottom-nav" }}
      className="fixed bottom-0 inset-x-0 md:hidden z-50 flex justify-around items-start pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] bg-stone-50/97 dark:bg-stone-900/97 backdrop-blur-sm border-t border-zinc-950/7 dark:border-stone-100/8"
    >
      {pos && (
        <div
          aria-hidden="true"
          className="absolute w-11 h-[30px] rounded-[15px] bg-zinc-900/[.075] dark:bg-stone-100/9 pointer-events-none"
          style={{ top: pos.top, left: pos.left, transition }}
        />
      )}

      {MOBILE_PRIMARY.map(({ href, label: text, Icon }, i) => {
        const isActive = i === primaryIndex;
        return (
          <Link key={href} href={href} aria-current={isActive ? "page" : undefined} className={item(isActive)}>
            <span ref={targetRef(i)} className="w-11 h-[30px] grid place-items-center"><Icon /></span>
            <span className={label(isActive)}>{text}</span>
          </Link>
        );
      })}

      <button
        ref={moreRef}
        type="button"
        onClick={() => setMoreOpen((v) => !v)}
        aria-expanded={moreOpen}
        aria-haspopup="dialog"
        aria-controls="mobile-more-sheet"
        className={item(overflowActive || moreOpen)}
      >
        <span ref={targetRef(MOBILE_PRIMARY.length)} className="w-11 h-[30px] grid place-items-center"><MoreGlyph /></span>
        <span className={label(overflowActive || moreOpen)}>More</span>
      </button>

      {/* Portalled to <body>: inside the nav, backdrop-blur makes the nav the containing block for fixed children. */}
      {moreOpen &&
        createPortal(
          <>
            <div aria-hidden="true" className="animate-fade-in fixed inset-0 z-60 bg-zinc-950/22 md:hidden" onClick={() => setMoreOpen(false)} />
            <div
              ref={sheetRef}
              id="mobile-more-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="More pages"
              className="animate-fade-up fixed inset-x-0 bottom-0 z-61 md:hidden rounded-t-[22px] bg-stone-50 dark:bg-stone-900 shadow-[0_-20px_50px_-20px_rgba(9,9,11,.35)] px-[18px] pt-2.5 pb-[calc(18px+env(safe-area-inset-bottom))]"
            >
              <div aria-hidden="true" className="w-9 h-1 rounded-full bg-zinc-950/15 dark:bg-stone-100/15 mx-auto mb-3" />
              {MOBILE_OVERFLOW.map(({ href, label: text, hint, Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMoreOpen(false)}
                    className={`no-underline flex items-center gap-3.5 min-h-[60px] rounded-[10px] border-b last:border-b-0 border-zinc-950/7 dark:border-stone-100/8 ${focusRing}`}
                  >
                    <span className={`size-10 rounded-[10px] grid place-items-center ${active ? "bg-zinc-900/[.075] dark:bg-stone-100/9 text-zinc-950 dark:text-stone-100" : "text-zinc-600 dark:text-stone-400"}`}>
                      <Icon />
                    </span>
                    <span>
                      <span className="block font-sans text-[15px] font-semibold text-zinc-950 dark:text-stone-100">{text}</span>
                      <span className="block font-sans text-[13px] text-zinc-500 dark:text-stone-400">{hint}</span>
                    </span>
                  </Link>
                );
              })}
              <p className="mt-2 mb-0 flex flex-wrap gap-x-5 font-sans text-[13px] text-zinc-500 dark:text-stone-400">
                <Link href="/about" onClick={() => setMoreOpen(false)} className={`no-underline inline-flex min-h-11 items-center rounded-[6px] ${focusRing}`}>About</Link>
                <Link href="/contact" onClick={() => setMoreOpen(false)} className={`no-underline inline-flex min-h-11 items-center rounded-[6px] ${focusRing}`}>Contact</Link>
                <Link href="/privacy" onClick={() => setMoreOpen(false)} className={`no-underline inline-flex min-h-11 items-center rounded-[6px] ${focusRing}`}>Privacy</Link>
                <Link href="/terms" onClick={() => setMoreOpen(false)} className={`no-underline inline-flex min-h-11 items-center rounded-[6px] ${focusRing}`}>Terms</Link>
                <CookieSettingsButton onClick={() => setMoreOpen(false)} className={`inline-flex min-h-11 items-center rounded-[6px] font-sans text-[13px] text-zinc-500 dark:text-stone-400 ${focusRing}`} />
              </p>
            </div>
          </>,
          document.body,
        )}
    </nav>
  );
}
