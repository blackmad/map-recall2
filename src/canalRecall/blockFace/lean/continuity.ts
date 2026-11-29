/**
 * Lean face pipeline: the continuity block of a lean face (pure). One street level and party clip; per run of one design,
 * the strip's skyline cornice line measures the plots whose 3DBAG eaves sit more than 0.3 m off it, and the rest of the
 * run is one cornice group (a pand is never in both lists; the block-face validator refuses that).
 */
import type {BlockFaceIntent} from '../intent.ts';
import type {FaceFacts} from './facts.ts';
import type {Partition} from './partition.ts';

/** Continuity of a lean face: one street level, party clip, the strip's cornice line per run of one design. */
export function leanContinuity(ff: FaceFacts, partition: Partition): BlockFaceIntent['continuity'] {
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
    const ps = run.map(id => ff.plots.find(p => p.pandId === id)!), sky = ps.filter(p => p.eaves.skylineM !== null && p.eaves.useM === p.eaves.skylineM);
    // Plots of the run whose 3DBAG eaves sit more than 0.3 m off the run's skyline cornice line are measured at that
    // line; the rest of the run is one cornice group. Never both: the validator refuses a pand in both lists.
    const line = sky.length >= Math.ceil(run.length / 2) ? [...sky.map(p => p.eaves.useM)].sort((a, b) => a - b)[sky.length >> 1] : null;
    const off = new Set(line === null ? [] : ps.filter(p => Math.abs(line - p.eaves.bagM) > 0.3).map(p => p.pandId));
    for (const p of ps) if (off.has(p.pandId)) measuredEaves.push({pand: p.pandId, stripRow: Math.round(H - line! * ppm), evidence: `lean pipeline: strip skyline cornice line ${line} m (median of ${sky.length} plots of this run; 3DBAG ${p.eaves.bagM} m)`});
    const rest = run.filter(id => !off.has(id));
    if (rest.length > 1) corniceGroups.push({pands: rest, evidence: `lean pipeline: one design, one cornice line on strip.jpg ${ff.stripDate}`});
  }
  return {streetLevel: 'shared', corniceGroups, identical: [], partyClip: true, ...(measuredEaves.length ? {measuredEaves} : {})};
}
