import type { SchoolWithPhilosophers } from "@/lib/types";

export type Edge = { fromId: string; toId: string };

export function buildEdges(schools: SchoolWithPhilosophers[]): Edge[] {
  const seen = new Set<string>();
  const edges: Edge[] = [];
  for (const s of schools) {
    for (const target of s.influencedTo) {
      const key = `${s._id}--${target._id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ fromId: s._id, toId: target._id });
    }
  }
  return edges;
}

/** What to read before a school: everything it grew out of, up to three generations back, oldest first,
 *  ending with the school itself. */
const READ_DEPTH = 3;
export function readingOrder(target: string, edges: Edge[], schoolMap: Map<string, SchoolWithPhilosophers>): SchoolWithPhilosophers[] {
  const parents = new Map<string, string[]>();
  for (const { fromId, toId } of edges) (parents.get(toId) ?? parents.set(toId, []).get(toId)!).push(fromId);
  const seen = new Set([target]);
  let frontier = [target];
  for (let d = 0; d < READ_DEPTH && frontier.length; d++) {
    const next: string[] = [];
    for (const id of frontier) for (const p of parents.get(id) ?? []) if (!seen.has(p)) { seen.add(p); next.push(p); }
    frontier = next;
  }
  seen.delete(target);
  const year = (s: SchoolWithPhilosophers) => s.startYear ?? 0;
  const before = [...seen].map((id) => schoolMap.get(id)).filter((s): s is SchoolWithPhilosophers => s != null).sort((a, b) => year(a) - year(b));
  const self = schoolMap.get(target);
  return self ? [...before, self] : before;
}
