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

/** The groups of the What's New page. `designs` and `fronts` have no model file per building. */
export type ModelKind = 'landmarks' | 'ordinary' | 'rows';
export interface BuildingCount { city: number; covered: number; kinds: Record<ModelKind, { models: number; buildings: number }> & Record<'designs' | 'fronts', { buildings: number }> }

/** One area of the count: `templates` are buildings no evidence covers that a district's approved row template draws. */
export interface AreaCount { city: number; covered: number; templates: number }
export const areaCount = (list: readonly { id: string; evidence: Evidence }[], count: Pick<BuildingCount, 'city' | 'covered'>, templated: ReadonlySet<string>): AreaCount =>
  ({ city: count.city, covered: count.covered, templates: list.filter(b => !COVERED.has(b.evidence) && templated.has(b.id)).length });

/**
 * Real buildings per group, each counted once: a building two models claim goes to the first, so the groups add up to
 * `covered`. `outlineOnly` are models of a building the register tiles do not hold; each adds one building to both the
 * group and the city. A model whose kind is null (a houseboat) is no building on land and is left out.
 */
export function buildingCount(
  list: readonly { evidence: Evidence; source: string }[], outlineOnly: readonly { source: string }[], kindOf: (id: string) => ModelKind | null,
): BuildingCount {
  const sources: Record<ModelKind, Set<string>> = { landmarks: new Set(), ordinary: new Set(), rows: new Set() };
  const buildings = { landmarks: 0, ordinary: 0, rows: 0, designs: 0, fronts: 0 };
  let city = list.length;
  const model = (id: string): boolean => {
    const kind = kindOf(id);
    if (!kind) return false;
    sources[kind].add(id); buildings[kind]++;
    return true;
  };
  for (const b of list) {
    if (b.evidence === 'model') model(b.source);
    else if (b.evidence === 'design') buildings.designs++;
    else if (b.evidence === 'front') buildings.fronts++;
  }
  for (const o of outlineOnly) if (model(o.source)) city++;
  const group = (k: ModelKind) => ({ models: sources[k].size, buildings: buildings[k] });
  return {
    city, covered: Object.values(buildings).reduce((a, b) => a + b, 0),
    kinds: { landmarks: group('landmarks'), ordinary: group('ordinary'), rows: group('rows'), designs: { buildings: buildings.designs }, fronts: { buildings: buildings.fronts } },
  };
}
