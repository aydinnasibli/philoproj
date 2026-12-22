"use client";

import { useState } from "react";
import { solidButton } from "@/components/home/parts";

/** Shares the year as a picture, or saves it where the browser cannot share files. */
export default function ShareYear({ year }: { year: number }) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "failed">("idle");

  async function share() {
    setState("busy");
    try {
      const res = await fetch(`/profile/year/image?year=${year}`);
      if (!res.ok) throw new Error();
      const file = new File([await res.blob()], `nousophia-${year}.png`, { type: "image/png" });
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return setState("idle");
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("saved");
    } catch (err) {
      setState(err instanceof DOMException && err.name === "AbortError" ? "idle" : "failed");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <button type="button" onClick={share} disabled={state === "busy"} className={`${solidButton} cursor-pointer border-0 disabled:opacity-60`}>
        {state === "busy" ? "Making it…" : "Share as a picture"}
      </button>
      <p role="status" className="m-0 font-sans text-sm text-zinc-600 dark:text-stone-400">
        {state === "saved" ? "Saved to your downloads." : state === "failed" ? "The picture couldn’t be made. Please try again." : "Only the numbers and the thinker’s name are on it."}
      </p>
    </div>
  );
}
