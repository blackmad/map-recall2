/**
 * Auto-placed chunk audit (faces-and-smoothness plan, Phase 0): which installed chunks a lane authored and which
 * scripts/block-face/auto-place.ts installed, and whether an auto-placed chunk covers a whole ring design-units segment
 * (public/data/extracts/amsterdam/design-units-v1/segments.json) or only part of one. A partial one goes straight to
 * re-authoring its parent face; a whole one gets one judge call later. No judging here. Pure; the IO is
 * scripts/block-face/lean/audit-auto-placed.ts.
 */

export type ChunkOrigin = 'lane' | 'auto';
export interface OriginEvidence {
  /** intent.json authoring.author of the chunk's face. */
  author: string;
  /** The parent face whose auto-place.json lists this face as a run, if any. */
  runOf?: string;
}
/** Auto when the intent says auto-place wrote it, or a parent's auto-place.json ran it (a later review keeps it auto). */
export function chunkOrigin(e: OriginEvidence): { origin: ChunkOrigin; evidence: string[] } {
  const evidence: string[] = [];
  if (/^auto-place\b/.test(e.author)) evidence.push(`authoring.author "${e.author.slice(0, 60)}"`);
  else if (/auto-placed/i.test(e.author)) evidence.push(`authoring.author mentions auto-placement: "${e.author.slice(0, 80)}"`);
  if (e.runOf) evidence.push(`run of ${e.runOf} in faces/${e.runOf}/auto-place.json`);
  if (evidence.length) return { origin: 'auto', evidence };
  return { origin: 'lane', evidence: [`authoring.author "${e.author.slice(0, 80) || '(none)'}"`] };
}

export interface Segment { id: string; members: readonly string[] }
export type SegmentCover = 'whole' | 'partial' | 'no-segment';
/**
 * The segments a chunk's pands fall in. `partial` when any of them has a member the chunk does not draw; `whole` when
 * every touched segment lies inside the chunk; `no-segment` when none of its pands is in a ring segment.
 */
export function segmentCover(pands: readonly string[], segments: readonly Segment[], segmentsOf: ReadonlyMap<string, readonly number[]>):
  { cover: SegmentCover; segments: { id: string; members: number; inChunk: number }[]; outsideSegments: string[] } {
  const mine = new Set(pands), touched = new Set<number>(), outside: string[] = [];
  for (const p of pands) { const s = segmentsOf.get(p); if (!s?.length) outside.push(p); else s.forEach(i => touched.add(i)); }
  const segs = [...touched].sort((a, b) => a - b).map(i => ({ id: segments[i].id, members: segments[i].members.length, inChunk: segments[i].members.filter(m => mine.has(m)).length }));
  const cover: SegmentCover = !segs.length ? 'no-segment' : segs.some(s => s.inChunk < s.members) ? 'partial' : 'whole';
  return { cover, segments: segs, outsideSegments: outside };
}

/** pand -> indices of the segments holding it. */
export function segmentIndex(segments: readonly Segment[]): Map<string, number[]> {
  const m = new Map<string, number[]>();
  segments.forEach((s, i) => { for (const p of s.members) (m.get(p) ?? m.set(p, []).get(p)!).push(i); });
  return m;
}
