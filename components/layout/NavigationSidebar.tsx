"use client";

import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useState, useCallback, useRef, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useTheme } from "next-themes";

const noop = () => () => {};
const yes = () => true;
const no = () => false;

function GlobeIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function TimelineIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <line x1="17" y1="7" x2="7" y2="7" /><line x1="17" y1="12" x2="7" y2="12" /><line x1="17" y1="17" x2="7" y2="17" />
      <circle cx="4" cy="7" r="1.5" /><circle cx="4" cy="12" r="1.5" /><circle cx="4" cy="17" r="1.5" />
    </svg>
  );
}
function ArchiveIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="21 8 21 21 3 21 3 8" /><rect x="1" y="3" width="22" height="5" /><line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  );
}
function SchoolsIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}
function PathsIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49" /><circle cx="12" cy="12" r="2" />
    </svg>
  );
}
function NotebookIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}
function DialogueIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MoreIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? "1.5" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="1.5" /><circle cx="5" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/network", label: "Network", Icon: GlobeIcon },
  { href: "/lineage", label: "Lineage", Icon: TimelineIcon },
  { href: "/schools", label: "Schools", Icon: SchoolsIcon },
  { href: "/philosophers", label: "Thinkers", Icon: ArchiveIcon },
  { href: "/paths", label: "Paths", Icon: PathsIcon },
  { href: "/my-notes", label: "My Notes", Icon: NotebookIcon },
  { href: "/dialogue", label: "Dialogue", Icon: DialogueIcon },
] as const;

function ThemeButton({ isDark, onToggle }: { isDark: boolean; onToggle: () => void }) {
  return (
    <button
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={onToggle}
      className="touch-target size-8 rounded-full flex items-center justify-center border border-zinc-700/20 dark:border-zinc-500/20 bg-zinc-700/6 dark:bg-zinc-500/6 text-zinc-700 dark:text-zinc-400 cursor-pointer transition-opacity duration-200 opacity-70 hover:opacity-100"
    >
      {isDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

function AuthButton({ isSignedIn, cls = "size-10 rounded-lg", clerkSize = 40, clerkRadius = 10 }: { isSignedIn: boolean | undefined; cls?: string; clerkSize?: number; clerkRadius?: number }) {
  if (isSignedIn === undefined) {
    return <div className={`flex items-center justify-center border border-zinc-700/18 dark:border-zinc-500/18 bg-zinc-700/4 dark:bg-zinc-500/4 ${cls}`} />;
  }
  return !isSignedIn ? (
    <SignInButton mode="modal">
      <button
        title="Sign in"
        className="touch-target flex items-center justify-center text-slate-500 dark:text-stone-400 opacity-50 hover:opacity-100 transition-opacity duration-200 cursor-pointer bg-transparent border-none"
      >
        <div className={`flex items-center justify-center border border-zinc-700/18 dark:border-zinc-500/18 bg-zinc-700/4 dark:bg-zinc-500/4 ${cls}`}>
          <UserIcon />
        </div>
      </button>
    </SignInButton>
  ) : (
    <UserButton
      appearance={{
        elements: {
          userButtonAvatarBox: { width: clerkSize, height: clerkSize, borderRadius: clerkRadius, border: "1px solid rgba(82,82,82,0.22)" },
          userButtonTrigger: { boxShadow: "none", "&:focus": { boxShadow: "none" } },
        },
      }}
    />
  );
}

// Active item comes from the top-level route segment (null on the home page). Unlike usePathname,
// this resolves on the server too, so the home page renders with "Network" highlighted.
function isActiveHref(href: string, segment: string | null) {
  return href === "/" ? segment === null : segment === href.slice(1);
}

function getActiveIndex(segment: string | null) {
  return NAV_ITEMS.findIndex(({ href }) => isActiveHref(href, segment));
}

export default function NavigationSidebar() {
  const segment = useSelectedLayoutSegment();
  const { isSignedIn } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, yes, no);
  const isDark = mounted && resolvedTheme === "dark";
  const toggleTheme = useCallback(() => setTheme(isDark ? "light" : "dark"), [isDark, setTheme]);

  const activeIndex = getActiveIndex(segment);
  const containerRef = useRef<HTMLDivElement>(null);
  const iconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [indicatorTop, setIndicatorTop] = useState<number | null>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (activeIndex < 0 || !container) {
      setIndicatorTop(null);
      return;
    }
    const measure = () => {
      const icon = iconRefs.current[activeIndex];
      if (!icon) return;
      setIndicatorTop(icon.getBoundingClientRect().top - container.getBoundingClientRect().top);
    };
    measure();
    // Items are spread over the window height, so re-measure when the window is resized.
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeIndex]);

  // Enable the slide transition only after the indicator has been positioned
  // once, so it doesn't animate in from the top on first mount.
  useEffect(() => {
    if (indicatorTop == null || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [indicatorTop, animate]);

  return (
    <>
      {/* ── Desktop sidebar ─────────────────────────────────── */}
      <nav
        style={{ viewTransitionName: "site-sidebar" }}
        className="animate-fade-in hidden md:flex fixed left-0 top-0 bottom-0 w-20 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-stone-50 dark:bg-stone-900 border-r border-zinc-100 dark:border-zinc-800 flex-col items-center pt-10 pb-8 z-40"
      >
        <Link href="/" className="no-underline mb-9">
          <div className="font-serif italic text-xs text-zinc-950/45 dark:text-stone-100/45 [writing-mode:vertical-lr] rotate-180 tracking-widest whitespace-nowrap">
            The Living Manuscript
          </div>
        </Link>

          <div ref={containerRef} className="relative flex flex-col items-center justify-between flex-1 py-3">
            {/* Sliding background indicator */}
            {indicatorTop != null && (
              <div
                className="absolute left-1/2 -translate-x-1/2 size-10 rounded-lg bg-zinc-900/9 dark:bg-zinc-300/9 pointer-events-none"
                style={{
                  top: indicatorTop,
                  transition: animate ? "top 0.35s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
                }}
              />
            )}
            {/* Sliding left bar indicator */}
            {indicatorTop != null && (
              <div
                className="absolute left-[-16px] w-0.5 rounded-r-sm bg-zinc-900 dark:bg-zinc-300 pointer-events-none"
                style={{
                  top: indicatorTop + 10,
                  height: 20,
                  transition: animate ? "top 0.35s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
                }}
              />
            )}

            {NAV_ITEMS.map(({ href, label, Icon }, i) => {
              const isActive = i === activeIndex;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className="no-underline"
                >
                  <div
                    title={label}
                    className={`flex flex-col items-center gap-1.5 transition-opacity duration-300 ease-out relative ${isActive ? "text-zinc-900 dark:text-zinc-300 opacity-100" : "text-slate-500 dark:text-stone-400 opacity-55"}`}
                  >
                    <div
                      ref={(el) => { iconRefs.current[i] = el; }}
                      className="size-10 rounded-lg flex items-center justify-center"
                    >
                      <Icon active={isActive} />
                    </div>
                    <span className="font-sans text-xs md:text-[10px] font-medium tracking-widest">
                      {label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

        <div className="flex flex-col items-center gap-2.5">
          <ThemeButton isDark={isDark} onToggle={toggleTheme} />
          <AuthButton isSignedIn={isSignedIn} />
        </div>
      </nav>

      {/* ── Mobile top bar ──────────────────────────────────── */}
      <header style={{ viewTransitionName: "site-header" }} className="fixed top-0 left-0 right-0 min-h-13 bg-stone-50/95 dark:bg-stone-900/95 backdrop-blur-sm border-b border-zinc-100 dark:border-zinc-800 flex items-end justify-between px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:hidden z-50">
        <Link href="/" className="no-underline">
          <span className="font-serif italic text-xs text-zinc-950/40 dark:text-stone-100/40 tracking-widest">
            The Living Manuscript
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeButton isDark={isDark} onToggle={toggleTheme} />
          <AuthButton isSignedIn={isSignedIn} cls="size-10 rounded-lg" clerkSize={40} clerkRadius={10} />
        </div>
      </header>

      {/* ── Mobile bottom nav ───────────────────────────────── */}
      <MobileBottomNav segment={segment} />
    </>
  );
}

const MOBILE_PRIMARY = NAV_ITEMS.slice(0, 4);
const MOBILE_OVERFLOW = NAV_ITEMS.slice(4);

function MobileBottomNav({ segment }: { segment: string | null }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  // Close the More menu whenever the route changes (back button, links inside the page, …).
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    if (moreOpen) setMoreOpen(false);
  }
  const overflowActive = MOBILE_OVERFLOW.some(({ href }) => isActiveHref(href, segment));

  const containerRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [barLeft, setBarLeft] = useState<number | null>(null);
  const [animate, setAnimate] = useState(false);

  const mobileActiveIndex = MOBILE_PRIMARY.findIndex(({ href }) => isActiveHref(href, segment));
  const showOverflowBar = overflowActive && mobileActiveIndex < 0;

  useEffect(() => {
    const container = containerRef.current;
    if (mobileActiveIndex < 0 || !container) {
      setBarLeft(null);
      return;
    }
    const measure = () => {
      const item = itemRefs.current[mobileActiveIndex];
      if (!item) return;
      const containerRect = container.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      setBarLeft(itemRect.left - containerRect.left + itemRect.width / 2 - 8);
    };
    measure();
    // Items are spread across the width, so re-measure on resize / rotation.
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [mobileActiveIndex]);

  // ESC closes the More menu.
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  // Enable the slide transition only after the bar has been positioned once.
  useEffect(() => {
    if (barLeft == null || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [barLeft, animate]);

  return (
      <nav
        ref={containerRef}
        style={{ viewTransitionName: "site-bottom-nav" }}
        className="fixed bottom-0 left-0 right-0 bg-stone-50/95 dark:bg-stone-900/95 backdrop-blur-sm border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-around md:hidden z-50 pt-2 pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        {/* Sliding top bar */}
        {barLeft !== null && (
          <div
            className="absolute -top-px w-4 h-0.5 bg-zinc-900 dark:bg-zinc-300 rounded-b-sm pointer-events-none"
            style={{
              left: barLeft,
              transition: animate ? "left 0.3s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
            }}
          />
        )}
        {showOverflowBar && (
          <div className="absolute -top-px right-[10%] w-4 h-0.5 bg-zinc-900 dark:bg-zinc-300 rounded-b-sm pointer-events-none" />
        )}

        {MOBILE_PRIMARY.map(({ href, label, Icon }, i) => {
          const isActive = isActiveHref(href, segment);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className="no-underline flex flex-col items-center gap-1 relative px-2"
              ref={(el) => { itemRefs.current[i] = el; }}
            >
              <div
                className={`size-9 rounded-lg flex items-center justify-center transition-[background,color] duration-200 ${isActive ? "bg-zinc-900/9 dark:bg-zinc-300/9 text-zinc-900 dark:text-zinc-300" : "bg-transparent text-slate-500 dark:text-stone-400 opacity-50"}`}
              >
                <Icon active={isActive} />
              </div>
              <span className={`font-sans text-xs font-medium tracking-widest ${isActive ? "text-zinc-900 dark:text-zinc-300" : "text-slate-500 dark:text-stone-400 opacity-50"}`}>
                {label}
              </span>
            </Link>
          );
        })}

        {/* More button */}
        <div className="relative">
          <button
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
            className="flex flex-col items-center gap-1 relative px-2 cursor-pointer bg-transparent border-none"
          >
            <div
              className={`size-9 rounded-lg flex items-center justify-center transition-[background,color] duration-200 ${overflowActive || moreOpen ? "bg-zinc-900/9 dark:bg-zinc-300/9 text-zinc-900 dark:text-zinc-300" : "bg-transparent text-slate-500 dark:text-stone-400 opacity-50"}`}
            >
              <MoreIcon active={overflowActive || moreOpen} />
            </div>
            <span className={`font-sans text-xs font-medium tracking-widest ${overflowActive || moreOpen ? "text-zinc-900 dark:text-zinc-300" : "text-slate-500 dark:text-stone-400 opacity-50"}`}>
              More
            </span>
          </button>

          {/* Overflow popover */}
          {moreOpen && (
              <>
                {/* Tap-outside catcher. Portalled to <body>: inside the nav, backdrop-blur makes the nav the
                    containing block for fixed children, so it only covered the nav bar and taps fell through. */}
                {createPortal(
                  <div
                    aria-hidden="true"
                    className="animate-fade-in fixed inset-0 z-40"
                    onClick={() => setMoreOpen(false)}
                  />,
                  document.body,
                )}
                <div
                  id="mobile-more-menu"
                  className="animate-fade-in-scale absolute bottom-full right-0 mb-3 w-44 bg-stone-50 dark:bg-stone-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-[0_8px_32px_rgba(0,0,0,0.18)] z-50 overflow-hidden"
                >
                  {MOBILE_OVERFLOW.map(({ href, label, Icon }) => {
                    const isActive = isActiveHref(href, segment);
                    return (
                      <Link
                        key={href}
                        href={href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMoreOpen(false)}
                        className={`no-underline flex items-center gap-3 px-4 py-3 transition-colors ${isActive ? "bg-zinc-900/6 dark:bg-zinc-300/6 text-zinc-900 dark:text-zinc-300" : "text-slate-500 dark:text-stone-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
                      >
                        <Icon active={isActive} />
                        <span className="font-sans text-sm font-medium">{label}</span>
                      </Link>
                    );
                  })}
                </div>
              </>
            )}
        </div>
      </nav>
  );
}
