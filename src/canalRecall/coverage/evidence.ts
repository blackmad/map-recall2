/**
 * Building coverage: how many buildings the game draws from evidence about that real building, instead of a guess from its
 * plan, height and year. Pure; `scripts/coverage/evidence.ts` reads the extracts and calls this.
 *
 * Covered: a modelled building (landmark, block face, large recipe), a repeated design surveyed on that estate, or a front
 * whose storeys and window bays were both read from a photo. Not covered: a kit part on a plain box, a front with only some
 * photo-read fields, and register text ("bell gable"), because the windows the rider sees are still a guess.
 */
import { describedFields, fromPhoto, type ViewLike } from './described';

export const EVIDENCE = ['model', 'design', 'front', 'kit', 'part', 'register', 'generic'] as const;
export type Evidence = typeof EVIDENCE[number];
export const COVERED: ReadonlySet<Evidence> = new Set(['model', 'design', 'front']);

/** What a published house spec counts for; null when it states nothing the generic route draws. */
export function specEvidence(view: ViewLike | null | undefined): Evidence | null {
  const fields = describedFields(view);
  if (!fields.length) return null;
  if (!fromPhoto(view)) return 'register';
  return fields.includes('storeys') && fields.includes('bays') ? 'front' : 'part';
}

/** Sheds, garage boxes and annexes stay out of the count, as in the coverage map (coverage.ts isMinor). */
export const countsAsBuilding = (heightM: number, areaM2: number): boolean => heightM >= 3.5 && areaM2 >= 20;

export interface Scored { area: string; evidence: Evidence; /** Ride visibility score; 0 when no planned route sees it. */ ride: number }
export interface AreaTally { buildings: number; covered: number; ride: number; rideCovered: number }

export function tally(rows: readonly Scored[]): { total: AreaTally; areas: Record<string, AreaTally> } {
  const empty = (): AreaTally => ({ buildings: 0, covered: 0, ride: 0, rideCovered: 0 });
  const total = empty(), areas: Record<string, AreaTally> = {};
  for (const r of rows) for (const t of [total, areas[r.area] ??= empty()]) {
    t.buildings++; t.ride += r.ride;
    if (COVERED.has(r.evidence)) { t.covered++; t.rideCovered += r.ride; }
  }
  return { total, areas };
}

/**
 * Covered buildings per area may only rise. A fall fails; so does a gain until `--update` records it, so it cannot be lost
 * again unseen. `next` never falls below what was recorded.
 */
export function onlyRises(known: Readonly<Record<string, number>> | null, now: Readonly<Record<string, number>>): { fails: string[]; next: Record<string, number> } {
  if (!known) return { fails: [], next: { ...now } };
  const fails: string[] = [], next: Record<string, number> = {};
  for (const area of new Set([...Object.keys(known), ...Object.keys(now)])) {
    const was = known[area] ?? 0, is = now[area] ?? 0;
    if (is < was) fails.push(`${area}: ${is} covered buildings, was ${was}`);
    if (is > was) fails.push(`${area}: up to ${is} from ${was}, run with --update`);
    next[area] = Math.max(was, is);
  }
  return { fails, next };
}
