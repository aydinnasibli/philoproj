import Image from "next/image";
import type { QuestionPerson } from "@/lib/types";

/** A thinker's portrait filling its box, or their initial when there is no portrait. Decorative: the name is always next to it. */
export default function Portrait({ person, sizes, preload = false }: { person: QuestionPerson; sizes: string; preload?: boolean }) {
  return (
    <span className="q-ph" aria-hidden="true">
      {person.avatarUrl ? <Image src={person.avatarUrl} alt="" fill sizes={sizes} preload={preload} /> : <i>{person.name.replace(/^The\s+/, "").charAt(0)}</i>}
    </span>
  );
}
