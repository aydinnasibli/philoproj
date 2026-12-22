"use client";

import { useAuth } from "@clerk/nextjs";
import { Bookmark } from "lucide-react";
import { useAuthModal } from "@/components/auth/AuthModal";
import { readOwner, readShelf, setShelved } from "./reading-place";
import { useReadingSnapshot } from "./use-reading";

/** Puts a book on the reader's "Want to read" shelf in the Library. */
export default function SaveBook({ thinker, text }: { thinker: string; text: string }) {
  const { isSignedIn } = useAuth();
  const openAuth = useAuthModal();
  const snap = useReadingSnapshot();
  const saved = !!isSignedIn && snap !== "" && readShelf(thinker, text).saved;
  const invite = () => {
    // Kept in this browser, so the book is on the shelf once they have an account.
    setShelved(thinker, text, true);
    openAuth(readOwner() ? "sign-in" : "sign-up");
  };
  return (
    <button
      type="button"
      className="btn ghost"
      aria-pressed={saved}
      onClick={() => (isSignedIn ? setShelved(thinker, text, !saved) : invite())}
    >
      <Bookmark size={16} strokeWidth={1.6} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      Want to read
    </button>
  );
}
