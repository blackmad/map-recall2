/**
 * The share of what riders see that looks right: a random sample of buildings, drawn in proportion to how much riders see of
 * each (ride-visibility), so every sampled building counts the same and the share needs no weights afterwards.
 */
export interface SeenBuilding { id: string; ride: number; evidence: string }
/** `right`: a neighbour would not complain. `off`: the right building with a visible mistake. `wrong`: another building, or broken. `unseen`: the photo shows too little. */
export const LOOKS = ['right', 'off', 'wrong', 'unseen'] as const;
export type Look = (typeof LOOKS)[number];
export interface Judged { id: string; look: Look; evidence: string; faults: string[]; note: string }

/** mulberry32: the same seed gives the same draw. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** `count` buildings, one in every equal slice of the view, in a random order that does not depend on the list's own. */
export function drawSample<B extends SeenBuilding>(buildings: readonly B[], count: number, seed: number): B[] {
  const next = seeded(seed), list = buildings.filter(b => b.ride > 0).sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const step = list.reduce((t, b) => t + b.ride, 0) / count, out: B[] = [];
  let mark = next() * step, passed = 0;
  for (const b of list) { passed += b.ride; if (passed > mark) { out.push(b); while (mark < passed) mark += step; } }
  return out;
}

export interface Share { share: number; /** Half the width of the 95 % interval (Wilson). */ margin: number; n: number }
export function shareOf(hits: number, n: number): Share {
  if (!n) return { share: 0, margin: 1, n };
  const z = 1.96, p = hits / n;
  return { share: p, margin: (z / (1 + z * z / n)) * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)), n };
}

/** Right, and not wrong, over the sheets that could be judged; the same per kind of evidence, and how often each fault was named. */
export function tallyLooks(judged: readonly Judged[]) {
  const seen = judged.filter(j => j.look !== 'unseen'), count = (list: readonly Judged[], ...looks: Look[]) => list.filter(j => looks.includes(j.look)).length;
  const kinds = [...new Set(seen.map(j => j.evidence))].sort(), faults = new Map<string, number>();
  for (const j of seen) if (j.look !== 'right') for (const f of new Set(j.faults)) faults.set(f, (faults.get(f) ?? 0) + 1);
  const row = (list: readonly Judged[]) => ({ right: shareOf(count(list, 'right'), list.length), wrong: shareOf(count(list, 'wrong'), list.length) });
  return { ...row(seen), unseen: judged.length - seen.length, byEvidence: Object.fromEntries(kinds.map(k => [k, row(seen.filter(j => j.evidence === k))])), faults: [...faults].sort((a, b) => b[1] - a[1]) };
}
