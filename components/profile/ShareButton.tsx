"use client";

import { useState, useCallback } from "react";
import { Check, Share } from "lucide-react";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";

export default function ShareButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = useCallback(async () => {
    const url = `${BASE}/philosophers/${slug}`;
    const title = `${name} — The Living Manuscript`;

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        // The user closed the share sheet: don't copy the link behind their back.
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Sharing failed for another reason — fall through to the clipboard.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API not available
    }
  }, [slug, name]);

  return (
    <button type="button" onClick={handleShare} aria-label={copied ? "Link copied" : `Share ${name}`} className={className}>
      {copied ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : <Share size={16} strokeWidth={1.6} aria-hidden="true" />}
      {copied ? "Copied" : "Share"}
    </button>
  );
}
