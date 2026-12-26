import Image from "next/image";
const initial = (name: string) => name.trim().charAt(0).toUpperCase();

/** A portrait (a thinker's, or the one a path goes by) in one of the notes' frames ("win" arch, "pic" mat, "face" circle); loose leaves get a ¶. */
export function Portrait({ thinker, frame, sizes, alt = "", className = "" }: {
  thinker: { name: string; avatarUrl: string } | undefined;
  frame: "win" | "pic" | "face";
  sizes: string;
  alt?: string;
  className?: string;
}) {
  if (!thinker?.avatarUrl) {
    return (
      <span className={`${frame} ini ${className}`} aria-hidden="true">
        {thinker ? initial(thinker.name) : "¶"}
      </span>
    );
  }
  return (
    <span className={`${frame} ${className}`}>
      <Image src={thinker.avatarUrl} alt={alt} fill sizes={sizes} />
    </span>
  );
}
