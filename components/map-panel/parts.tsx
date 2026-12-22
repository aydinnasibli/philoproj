import type { Circa } from "@/db/schema";
import type { ReactNode } from "react";
import Thumb from "@/components/layout/Thumb";

/** A thinker's portrait in a circle, or their initial when there is none. */
export function Face({ name, avatarUrl, size, ringed = false }: { name: string; avatarUrl?: string; size: number; ringed?: boolean }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      className={`relative shrink-0 rounded-full overflow-hidden grid place-items-center bg-zinc-900 text-stone-50 font-serif italic ${
        ringed
          ? "shadow-[0_0_0_3px_var(--color-stone-50),0_0_0_4.5px_var(--color-zinc-950)] dark:shadow-[0_0_0_3px_var(--color-stone-900),0_0_0_4.5px_var(--color-stone-100)]"
          : "shadow-[0_0_0_1px_rgba(9,9,11,0.1)]"
      }`}
    >
      {avatarUrl
        ? <Thumb src={avatarUrl} alt="" px={size} className="object-cover saturate-[.55] contrast-[1.02]" />
        : name.charAt(0)}
    </span>
  );
}

/** A school's mark: its initial in an ink circle. */
export function Seal({ title }: { title: string }) {
  return (
    <span
      aria-hidden="true"
      className="w-[68px] h-[68px] rounded-full grid place-items-center bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-serif italic text-[34px] shadow-[0_0_0_3px_var(--color-stone-50),0_0_0_4.5px_var(--color-zinc-950)] dark:shadow-[0_0_0_3px_var(--color-stone-900),0_0_0_4.5px_var(--color-stone-100)]"
    >
      {title.replace(/^The\s+/i, "").charAt(0)}
    </span>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h3 className="mt-[26px] mb-2.5 font-cinzel font-normal text-[10.5px] leading-[1.1] tracking-[0.22em] uppercase text-zinc-600 dark:text-stone-400">
      {children}
      {count != null && <span className="ml-1.5 font-sans tracking-normal text-[11px] text-zinc-500 dark:text-stone-500">{count}</span>}
    </h3>
  );
}

export const chip =
  "touch-target inline-flex items-center gap-[7px] min-h-9 rounded-full border border-zinc-950/10 dark:border-stone-100/12 bg-white dark:bg-stone-800 font-serif text-base leading-none text-zinc-900 dark:text-stone-100 cursor-pointer transition-colors duration-200 hover:border-zinc-950/35 dark:hover:border-stone-100/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400";

export const ideaList = "list-none m-0 p-0";
export const ideaItem =
  "flex gap-3.5 py-2.5 border-t border-zinc-950/8 dark:border-stone-100/10 font-serif text-[16.5px] leading-[1.45] text-zinc-950 dark:text-stone-100";

export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

export function lifeLabel(b?: number, d?: number, circa: Circa = ""): string {
  if (b == null) return "";
  if (circa && d != null) return `c. ${lifeLabel(b, d).replace(" – ", circa === "both" ? " – c. " : " – ")}`;
  if (d == null) return `born ${yearLabel(b)}`;
  if (b < 0 && d < 0) return `${-b} – ${-d} BC`;
  if (b < 0) return `${-b} BC – AD ${d}`;
  return `${b} – ${d}`;
}

export type StripItem = { key: string; label: string; node: ReactNode; strong: boolean; onClick: () => void; /** A pill's width, for a node that is not a face. */ width?: number };

/* The strip: who or what came before on the left, what came after on the right, joined to the centre by
 * the same ink lines as the map. Drawn on a fixed 352 × 186 grid that scales with the panel. */
const SW = 352, SH = 186, CX = SW / 2, CY = 102, R = 34;

export function Strip({ left, right, center, leftLabel, rightLabel }: { left: StripItem[]; right: StripItem[]; center: ReactNode; leftLabel: ReactNode; rightLabel: ReactNode }) {
  const column = (items: StripItem[], dir: 1 | -1) => {
    const shown = items.slice(0, 5), more = items.length - shown.length;
    const n = shown.length + (more > 0 ? 1 : 0);
    const gap = Math.min(32, 124 / Math.max(1, n - 1));
    const y0 = CY - (gap * (n - 1)) / 2;
    return {
      more: more > 0 ? { y: y0 + shown.length * gap, n: more } : null,
      rows: shown.map((it, i) => {
        const y = y0 + i * gap, w = it.width ?? 26, inset = it.width ? 0 : 13;
        // Nodes sit against the edge; the line leaves from their inner side and meets the centre's rim.
        const sx = dir > 0 ? inset + w + 2 : SW - inset - w - 2, ex = CX - dir * (R + 2);
        const d = `M${sx} ${y} C ${sx + dir * 50} ${y}, ${ex - dir * 46} ${CY + (y - CY) * 0.25}, ${ex} ${CY + (y - CY) * 0.18}`;
        return { it, y, inset, d };
      }),
    };
  };
  const L = column(left, 1), Rt = column(right, -1);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div className="relative w-full" style={{ aspectRatio: `${SW} / ${SH}` }}>
      <svg viewBox={`0 0 ${SW} ${SH}`} className="absolute inset-0 size-full text-zinc-900 dark:text-stone-200" aria-hidden="true">
        {[...L.rows, ...Rt.rows].map(({ it, d }) => (
          <path key={it.key} d={d} fill="none" stroke="currentColor" strokeOpacity={it.strong ? 0.55 : 0.28} strokeWidth={it.strong ? 1.6 : 1} strokeLinecap="round" />
        ))}
      </svg>
      <span className="absolute left-0 top-[12px] font-cinzel text-[9.5px] tracking-[0.18em] uppercase text-zinc-500 dark:text-stone-400">{leftLabel}</span>
      <span className="absolute right-0 top-[12px] font-cinzel text-[9.5px] tracking-[0.18em] uppercase text-zinc-500 dark:text-stone-400 text-right">{rightLabel}</span>
      {([[L, "left"], [Rt, "right"]] as const).map(([col, side]) => (
        <ul key={side} className="list-none m-0 p-0">
          {col.rows.map(({ it, y, inset }) => (
            <li key={it.key} className="absolute -translate-y-1/2" style={{ [side]: inset, top: pct(y, SH) }}>
              <button
                type="button"
                onClick={it.onClick}
                title={it.label}
                aria-label={it.label}
                className="block rounded-full border-0 p-0 bg-transparent cursor-pointer transition-transform duration-200 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
              >
                {it.node}
              </button>
            </li>
          ))}
          {col.more && (
            <li aria-hidden="true" className="absolute -translate-y-1/2 font-sans text-[11.5px] text-zinc-500 dark:text-stone-400" style={{ [side]: 16, top: pct(col.more.y, SH) }}>
              +{col.more.n}
            </li>
          )}
        </ul>
      ))}
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: pct(CY, SH) }}>{center}</div>
    </div>
  );
}
