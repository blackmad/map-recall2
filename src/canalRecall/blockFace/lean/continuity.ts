/**
 * Lean face pipeline: the continuity block of a lean face (pure). One street level and party clip; per run of one design,
 * the strip's skyline cornice line measures the plots whose 3DBAG eaves sit more than 0.3 m off it, and the rest of the
 * run is one cornice group (a pand is never in both lists; the block-face validator refuses that).
 */
import type {BlockFaceIntent} from '../intent.ts';
import type {FaceFacts} from './facts.ts';
import type {Partition} from './partition.ts';

/** Continuity of a lean face: one street level, party clip, the strip's cornice line per run of one design. */
/**
 * A cornice line from several plots' eaves: the lower middle value. A strip skyline over-reads a cornice (a dormer
 * gable, a balustrade or a spire standing on it) far more often than it under-reads it, so of two plots the lower wins
 * (bilder-236022-167243 plots 4-5: 16.15 and 17.85 m, the second the top of a dormer gable).
 */
export const lineOf = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] : NaN; };
/** The face's row line (`eaves: row` plots): lineOf every plot's eaves. */
export const rowLineOf = (plots: {eaves: {useM: number}}[]) => lineOf(plots.map(p => p.eaves.useM));

/** A house this far under its run's cornice line on both the strip and 3DBAG keeps its own eaves (m). */
export const ROW_SPLIT_M = 0.8;
export const isLowerHouse = (line: number, e: {useM: number; bagM: number}) => line - e.useM > ROW_SPLIT_M && line - e.bagM > ROW_SPLIT_M;

export function leanContinuity(ff: FaceFacts, partition: Partition, rowEaves: Set<string> = new Set()): BlockFaceIntent['continuity'] {
  // Plots the author marked `eaves: row` (a broad gable whose shoulders the skyline and 3DBAG read as eaves,
  // nassau-145-152 plot 4): measured at the face's row line, the median eaves of every plot.
  const rowLine = rowLineOf(ff.plots);
  const designOf = new Map(partition.designs.flatMap(d => d.plots.map(p => [p, d.id] as const)));
  const runs: string[][] = [];
  for (const p of ff.plots) {
    const last = runs.at(-1);
    if (last && designOf.get(last[0]) === designOf.get(p.pandId)) last.push(p.pandId); else runs.push([p.pandId]);
  }
  const H = ff.strip.height, ppm = ff.pixelsPerMetre;
  const measuredEaves: NonNullable<BlockFaceIntent['continuity']['measuredEaves']> = [];
  const corniceGroups: BlockFaceIntent['continuity']['corniceGroups'] = [];
  for (const run of runs) {
    // Plots whose eaves were read off the strip: the round-3 front read (the cornice by eye), else the skyline. A refused
    // front read leaves the skyline in use, still a strip read (round 15, hofmeyr-2-14 077463: the read took the tower's
    // 15 m top, refused against the 13 m skyline; the plot then measured nothing and the whole block stood at 3DBAG's
    // 14.5 m tower top, its tower one more storey over that).
    const ps = run.map(id => ff.plots.find(p => p.pandId === id)!), sky = ps.filter(p => (p.eaves.readM !== undefined && p.eaves.useM === p.eaves.readM) || (p.eaves.skylineM !== null && p.eaves.useM === p.eaves.skylineM));
    // Plots of the run whose 3DBAG eaves sit more than 0.3 m off the run's skyline cornice line are measured at that
    // line; the rest of the run is one cornice group. Never both: the validator refuses a pand in both lists.
    const line = sky.length >= Math.ceil(run.length / 2) ? lineOf(sky.map(p => p.eaves.useM)) : null;
    const atRow = ps.filter(p => rowEaves.has(p.pandId));
    for (const p of atRow) measuredEaves.push({pand: p.pandId, stripRow: Math.round(H - rowLine * ppm), evidence: `lean pipeline: the author reads this front's body ending at the row's cornice line ${rowLine} m (median of the face; skyline ${p.eaves.skylineM} m and 3DBAG ${p.eaves.bagM} m read the gable's shoulders)`});
    const off = new Set(line === null ? [] : ps.filter(p => !rowEaves.has(p.pandId) && Math.abs(line - p.eaves.bagM) > 0.3).map(p => p.pandId));
    for (const p of atRow) off.add(p.pandId);
    // A plot the strip AND 3DBAG both put more than ROW_SPLIT_M under the run's line is a lower house in the run, not
    // a misread: it keeps its own strip eaves (hals-69-79 77A/79, 164121/166205: strip 13.8/13.1 m, 3DBAG 12.7/11.9 m,
    // lifted to the black block's 14.8 m line because the partition put them in its design).
    const lower = new Set(line === null ? [] : ps.filter(p => !rowEaves.has(p.pandId) && isLowerHouse(line, p.eaves)).map(p => p.pandId));
    for (const p of ps) if (lower.has(p.pandId)) measuredEaves.push({pand: p.pandId, stripRow: Math.round(H - p.eaves.useM * ppm), evidence: `lean pipeline: its own strip cornice line ${p.eaves.useM} m; the run's line ${line} m is not lifted to (strip and 3DBAG ${p.eaves.bagM} m both sit more than ${ROW_SPLIT_M} m under it)`});
    for (const p of ps) if (off.has(p.pandId) && !rowEaves.has(p.pandId) && !lower.has(p.pandId)) measuredEaves.push({pand: p.pandId, stripRow: Math.round(H - line! * ppm), evidence: `lean pipeline: strip ${sky.some(x => x.eaves.readM !== undefined) ? 'cornice line read on a height ruler' : 'skyline cornice line'} ${line} m (median of ${sky.length} plots of this run; 3DBAG ${p.eaves.bagM} m)`});
    const rest = run.filter(id => !off.has(id));
    if (rest.length > 1) corniceGroups.push({pands: rest, evidence: `lean pipeline: one design, one cornice line on strip.jpg ${ff.stripDate}`});
  }
  // Round 4: one attic line per design (its plots need not be adjacent): a design is one row, whose roof behind the
  // cornice reads as one line; 3DBAG's set-back roof storeys otherwise lift single members (Ruyschstraat 331/355).
  const atticLines = partition.designs.filter(d => d.plots.length >= 2).map(d => ({pands: ff.plots.map(p => p.pandId).filter(id => d.plots.includes(id)),
    evidence: `lean pipeline: design ${d.id}, one row; its roof behind the cornice is one line on strip.jpg ${ff.stripDate}`}));
  return {streetLevel: 'shared', corniceGroups, identical: [], partyClip: true, ...(measuredEaves.length ? {measuredEaves} : {}), ...(atticLines.length ? {atticLines} : {})};
}
