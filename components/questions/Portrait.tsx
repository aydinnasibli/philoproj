import Image from "next/image";
import type { QuestionPerson } from "@/lib/types";

/** Portraits whose face sits away from the usual spot, which the default crop would cut. */
const FOCUS: Record<string, string> = {
  "adam-smith": "100% 22%",
  cicero: "50% 48%",
  mencius: "45% 78%",
  plotinus: "60% 75%",
  "thomas-reid": "12% 22%",
  xunzi: "0% 75%",
};

/** A thinker's portrait filling its box, or their initial when there is no portrait. Decorative: the name is always next to it. */
export default function Portrait({ person, sizes, preload = false }: { person: QuestionPerson; sizes: string; preload?: boolean }) {
  return (
    <span className="q-ph" aria-hidden="true">
      {person.avatarUrl ? <Image src={person.avatarUrl} alt="" fill sizes={sizes} preload={preload} style={{ objectPosition: FOCUS[person.slug] }} /> : <i>{person.name.replace(/^The\s+/, "").charAt(0)}</i>}
    </span>
  );
}
