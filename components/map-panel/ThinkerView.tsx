import { useMemo } from "react";
import type { LinkNature } from "@/db/schema";
import type { LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import { lastName, shortName } from "@/lib/thinker-names";
import { Face, SectionTitle, Strip, chip, lifeLabel, yearLabel, type StripItem } from "./parts";
import type { PanelItem } from "./MapPanel";

type Rel = "teacher" | "influence" | "student" | "influenced";
type Tie = { node: LineageNode; rel: Rel; strong: boolean; nature?: LinkNature };

const STRENGTH = { strong: 0, medium: 1, weak: 2 } as const;

/** Who shaped them and whom they shaped, strongest first within each group. */
function buildTies(node: LineageNode, byId: Map<string, LineageNode>, all: LineageNode[]) {
  const pick = (links: LineageNode["mentors"], rel: Rel): Tie[] =>
    [...links]
      .sort((a, b) => STRENGTH[a.strength] - STRENGTH[b.strength])
      .flatMap((l) => {
        const n = byId.get(l.id);
        return n ? [{ node: n, rel, strong: l.strength === "strong", nature: l.nature }] : [];
      });
  const teachers = pick(node.mentors ?? [], "teacher");
  const students = pick(node.students ?? [], "student");
  const taken = new Set([...teachers, ...students].map((t) => t.node._id));
  const shapedAll = all
    .flatMap((o) => {
      const l = o._id !== node._id && !taken.has(o._id) ? (o.influences ?? []).find((x) => x.id === node._id) : undefined;
      return l ? [{ node: o, rel: "influenced" as const, strong: l.strength === "strong", nature: l.nature, s: STRENGTH[l.strength] }] : [];
    })
    .sort((a, b) => a.s - b.s)
    .map(({ node: n, rel, strong, nature }) => ({ node: n, rel, strong, nature }));
  // A mutual influence (Sartre ↔ de Beauvoir) is listed once, running from the older thinker to the younger.
  const mutual = new Set(shapedAll.map((t) => t.node._id));
  const drewOn = pick(node.influences ?? [], "influence").filter(
    (t) => !taken.has(t.node._id) && !(mutual.has(t.node._id) && t.node.birthYear > node.birthYear),
  );
  const shaped = shapedAll.filter((t) => !drewOn.some((d) => d.node._id === t.node._id));
  return { teachers, drewOn, students, shaped };
}

export default function ThinkerView({ node, nodes, byId, schools, go }: {
  node: LineageNode;
  nodes: LineageNode[];
  byId: Map<string, LineageNode>;
  schools: SchoolWithPhilosophers[];
  go: (item: PanelItem) => void;
}) {
  const ties = useMemo(() => buildTies(node, byId, nodes), [node, byId, nodes]);
  const before = [...ties.teachers, ...ties.drewOn];
  const after = [...ties.students, ...ties.shaped];
  const partOf = useMemo(() => schools.filter((s) => s.philosophers.some((p) => p._id === node._id)), [schools, node._id]);

  const toStrip = (t: Tie): StripItem => ({
    key: t.node._id,
    label: t.node.name,
    strong: t.rel === "teacher" || t.rel === "student",
    node: <Face name={t.node.name} avatarUrl={t.node.avatarUrl} size={26} />,
    onClick: () => go({ kind: "thinker", id: t.node._id }),
  });

  // Through time: everyone tied to them on one line by year of birth, earlier ones above it, later below.
  const years = [node.birthYear, ...before.map((t) => t.node.birthYear), ...after.map((t) => t.node.birthYear)];
  const lo = Math.min(...years), hi = Math.max(...years), span = Math.max(1, hi - lo);
  const at = (y: number) => `calc(8px + (100% - 16px) * ${(y - lo) / span})`;

  const group = (title: string, list: Tie[]) =>
    list.length > 0 && (
      <>
        <SectionTitle count={list.length}>{title}</SectionTitle>
        <ul className="list-none m-0 p-0 flex flex-wrap gap-2">
          {list.map(({ node: n }) => (
            <li key={n._id}>
              <button type="button" onClick={() => go({ kind: "thinker", id: n._id })} className={`${chip} pl-[5px] pr-3`}>
                <Face name={n.name} avatarUrl={n.avatarUrl} size={24} />
                {lastName(n)}
              </button>
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <>
      {before.length + after.length > 0 && (
        <Strip
          left={before.map(toStrip)}
          right={after.map(toStrip)}
          center={<Face name={node.name} avatarUrl={node.avatarUrl} size={68} ringed />}
          leftLabel={<>Shaped by <b className="font-sans font-semibold tracking-normal text-[11px] text-zinc-950 dark:text-stone-100">{before.length}</b></>}
          rightLabel={<>Shaped <b className="font-sans font-semibold tracking-normal text-[11px] text-zinc-950 dark:text-stone-100">{after.length}</b></>}
        />
      )}

      <div className="text-center mt-1.5">
        {node.eraTitle && <div className="mb-1 font-cinzel text-[10px] tracking-[0.18em] uppercase text-zinc-500 dark:text-stone-400">{node.eraTitle}</div>}
        <h2 className="m-0 font-serif italic font-medium text-[40px] leading-none tracking-[-0.02em] text-zinc-950 dark:text-stone-100">{shortName(node)}</h2>
        <div className="mt-1.5 font-sans text-[12.5px] tracking-[0.06em] text-zinc-600 dark:text-stone-400">
          {lifeLabel(node.birthYear, node.deathYear, node.circa)}{node.coreBranch ? ` · ${node.coreBranch}` : ""}
        </div>
      </div>

      {node.hookQuote && (
        <blockquote className="mt-5 mx-0 mb-0 px-1.5 text-center font-serif italic text-xl leading-[1.4] text-zinc-900 dark:text-stone-100">
          &ldquo;{node.hookQuote}&rdquo;
        </blockquote>
      )}
      {node.shortSummary && (
        <p className="mt-3.5 mb-0 font-serif text-[17.5px] leading-[1.6] text-zinc-700 dark:text-stone-300">{node.shortSummary}</p>
      )}

      {before.length + after.length > 0 && (
        <>
          <SectionTitle>Through time</SectionTitle>
          <div className="relative h-[74px]" aria-hidden="true">
            <div className="absolute left-2 right-2 top-[37px] h-0.5 rounded-full bg-zinc-950/75 dark:bg-stone-100/75" />
            {[...before.map((t) => [t, true] as const), ...after.map((t) => [t, false] as const)].map(([t, earlier]) => (
              <span
                key={t.node._id}
                title={`${t.node.name}, ${yearLabel(t.node.birthYear)}`}
                style={{ left: at(t.node.birthYear) }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 size-2.5 rounded-full border-2 border-stone-50 dark:border-stone-900 ${
                  earlier ? "top-[23px] bg-zinc-950 dark:bg-stone-100" : "top-[51px] bg-zinc-400 dark:bg-stone-500"
                }`}
              />
            ))}
            <span
              style={{ left: at(node.birthYear) }}
              className="absolute top-[37px] -translate-x-1/2 -translate-y-1/2 size-4 rounded-full bg-zinc-950 dark:bg-stone-100 shadow-[0_0_0_3px_var(--color-stone-50),0_0_0_4.5px_var(--color-zinc-950)] dark:shadow-[0_0_0_3px_var(--color-stone-900),0_0_0_4.5px_var(--color-stone-100)]"
            />
            <span className="absolute left-0 bottom-0 font-sans text-[11px] text-zinc-500 dark:text-stone-400">{yearLabel(lo)}</span>
            <span className="absolute right-0 bottom-0 font-sans text-[11px] text-zinc-500 dark:text-stone-400">{yearLabel(hi)}</span>
          </div>
        </>
      )}

      {group("Taught by", ties.teachers)}
      {group("Drew on", ties.drewOn.filter((t) => !t.nature))}
      {group("Argued against", ties.drewOn.filter((t) => t.nature === "critic"))}
      {group("Perhaps drew on", ties.drewOn.filter((t) => t.nature === "disputed"))}
      {group("Taught", ties.students)}
      {group("Influenced", ties.shaped.filter((t) => !t.nature))}
      {group("Answered by critics", ties.shaped.filter((t) => t.nature === "critic"))}
      {group("Perhaps influenced", ties.shaped.filter((t) => t.nature === "disputed"))}
      {before.length + after.length === 0 && (
        <p className="mt-3.5 mb-0 font-serif text-[17.5px] leading-[1.6] text-zinc-700 dark:text-stone-300">No connections on the map yet.</p>
      )}

      {partOf.length > 0 && (
        <>
          <SectionTitle>Part of</SectionTitle>
          <ul className="list-none m-0 p-0 flex flex-wrap gap-2">
            {partOf.map((s) => (
              <li key={s._id}>
                <button type="button" onClick={() => go({ kind: "school", id: s._id })} className={`${chip} px-3.5 italic`}>{s.title}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
