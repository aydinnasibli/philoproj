"use client";

import { usePathname } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import SignInForm from "./SignInForm";
import SignUpForm from "./SignUpForm";
import ContinueSignUp from "./ContinueSignUp";
import { focusRing } from "./ui";

type View = "sign-in" | "sign-up" | "finish-sign-up";
const VIEWS: readonly View[] = ["sign-in", "sign-up", "finish-sign-up"];

const AuthModalContext = createContext<(view?: View) => void>(() => {});

/** Opens the sign-in pop-up. Clerk's own redirects reach it through a #sign-in / #sign-up / #finish-sign-up hash. */
export function useAuthModal() {
  return useContext(AuthModalContext);
}

/** A link inside the pop-up (terms, privacy) leaves the page, so the pop-up goes too. */
function CloseOnNavigate({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      onNavigate();
    }
  }, [pathname, onNavigate]);
  return null;
}

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View | null>(null);
  // Changes on each open, so the forms start fresh instead of where they were left.
  const [openCount, setOpenCount] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { isSignedIn } = useAuth();

  const open = useCallback((next: View = "sign-in") => {
    setView(next);
    setOpenCount((n) => n + 1);
  }, []);
  const close = useCallback(() => setView(null), []);

  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.slice(1) as View;
      if (!VIEWS.includes(hash)) return;
      history.replaceState(null, "", window.location.pathname + window.location.search);
      open(hash);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [open]);


  // Someone already signed in has nothing to do here (Clerk's redirects can still land on #sign-in).
  const shown = isSignedIn && view !== "finish-sign-up" ? null : view;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shown && !dialog.open) dialog.showModal();
    if (!shown && dialog.open) dialog.close();
  }, [shown]);

  return (
    <AuthModalContext.Provider value={open}>
      {children}
      {/* The pathname is only known at request time; reading it here, not in the provider, keeps every page prerenderable. */}
      <Suspense fallback={null}>
        <CloseOnNavigate onNavigate={close} />
      </Suspense>
      <dialog
        ref={dialogRef}
        aria-labelledby="auth-title"
        onClose={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="ph-no-capture m-auto w-[min(28rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-[4px] border border-zinc-950/10 bg-stone-50 p-0 text-zinc-950 shadow-[0_24px_80px_rgba(9,9,11,0.25),0_4px_16px_rgba(9,9,11,0.12)] backdrop:bg-zinc-950/35 backdrop:backdrop-blur-[2px] dark:border-stone-100/12 dark:bg-stone-900 dark:text-stone-100 open:animate-fade-in"
      >
        {shown && (
          <div className="relative px-[clamp(1.25rem,5vw,2.25rem)] pt-8 pb-7">
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className={`absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-zinc-500 transition-colors hover:text-zinc-950 dark:text-stone-400 dark:hover:text-stone-100 ${focusRing}`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
            {shown === "sign-in" && <SignInForm key={`in-${openCount}`} onDone={close} onSwitch={() => setView("sign-up")} />}
            {shown === "sign-up" && <SignUpForm key={`up-${openCount}`} onDone={close} onSwitch={() => setView("sign-in")} />}
            {shown === "finish-sign-up" && <ContinueSignUp key={`fin-${openCount}`} onDone={close} onRestart={() => setView("sign-up")} />}
          </div>
        )}
      </dialog>
    </AuthModalContext.Provider>
  );
}
