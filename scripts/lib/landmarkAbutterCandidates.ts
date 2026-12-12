/**
 * Landmark models and their abutter candidates from the city tiles, shared by
 * scripts/landmarks/survey-landmark-abutters.ts (the survey) and
 * scripts/check-landmark-abutters.ts (the gate). Footprints are the same as
 * check-osm-under-models: the model outline (placedFootprints.footprintOf) plus
 * the tile polygons of the buildings it already suppresses.
 */
import fs from 'node:fs';
import {ROOT, readJson, allSpecs, footprintOf, kindOf, buildingTypesPlaced, indexAround, byIdIndex, buildingsIn, footprintSummary, modelIdentity, boundsOnly, touching, FOOTPRINT_CODE} from './placedFootprints';
import {Derived, codeKey, fileKey} from '../gate/derived';
import {ringsFootprint, unionFootprint, type Footprint, type LngLat, type Ring, type TileBuilding} from '../../src/canalRecall/landmarks/osmUnderModels';
import {abutterGeometry, footprintHull, MAX_PARTIAL_OVERLAP, scoreAbutter, WALL_PROBES_M, type AbutterGeometry, type AbutterIdentity, type ScoreTerm} from '../../src/canalRecall/landmarks/landmarkAbutters';
import {PAND_PREFIX} from '../../src/canalRecall/bagTiles';

/** Placed-model kinds the survey covers: landmarks (churches, museums, theatres, monuments), not ordinary blocks or street houses. */
export const LANDMARK_KINDS = new Set(['manual-landmark', 'surveyed-3dw', 'other']);
/** Candidates are looked for this far (m) outside the model's bounds. */
export const SEARCH_MARGIN_M = 4;

export const FACTS = `${ROOT}/scripts/landmarks/landmark-abutters-facts.json`;
export const ALLOWLIST = `${ROOT}/scripts/landmarks/landmark-abutters-allowlist.json`;

export interface LandmarkModel {
  id: string; name: string; kind: string; source: string; suppress: Set<string>;
  footprint: Footprint; hull: Ring; centre: LngLat;
}

export async function landmarkModels(only: readonly string[] = []): Promise<{models: LandmarkModel[]; skipped: string[]}> {
  const models: LandmarkModel[] = [], skipped: string[] = [];
  for (const spec of allSpecs()) {
    if (only.length ? !only.includes(spec.id) : !LANDMARK_KINDS.has(kindOf(spec))) continue;
    const {fp, source} = await footprintOf(spec);
    const centre = (spec.surveyed?.anchor ?? spec.footprint?.centre ?? [0, 0]) as LngLat;
    const suppress = new Set(spec.suppressOsmIds.map(String));
    indexAround(centre);
    const own = [...suppress].map(id => byIdIndex.get(id)).filter((b): b is TileBuilding => !!b).flatMap(b => b.rings);
    const parts = [...(fp ? [fp] : []), ...(own.length ? [ringsFootprint(own)] : [])];
    if (!parts.length) { skipped.push(spec.id); continue; }
    const footprint = unionFootprint(parts);
    models.push({id: spec.id, name: spec.name ?? spec.id, kind: kindOf(spec), source, suppress, footprint, hull: footprintHull(footprint), centre});
  }
  return {models, skipped};
}

/** Every id hidden by some placed model (or building-type instance), with its owner. */
export function claimedIds(): Map<string, string> {
  const claimed = new Map<string, string>();
  for (const spec of allSpecs()) for (const id of spec.suppressOsmIds) if (!claimed.has(String(id))) claimed.set(String(id), spec.id);
  for (const p of buildingTypesPlaced()) for (const id of p.suppress) if (!claimed.has(id)) claimed.set(id, p.id);
  return claimed;
}

const grow = (b: {w: number; s: number; e: number; n: number}, m: number) => {
  const dx = m / (111_320 * Math.cos((b.s * Math.PI) / 180)), dy = m / 111_320;
  return {w: b.w - dx, s: b.s - dy, e: b.e + dx, n: b.n + dy};
};

export interface Candidate { tile: TileBuilding; geometry: AbutterGeometry }

/** Unsuppressed city buildings around a model in at least one abutter category (overlap >= 50% is osm-under-models' job). */
export function candidatesFor(model: LandmarkModel, claimed: ReadonlyMap<string, string>): Candidate[] {
  const out: Candidate[] = [];
  for (const tile of buildingsIn(grow(model.footprint.bounds, SEARCH_MARGIN_M))) {
    if (model.suppress.has(tile.id)) continue;
    const owner = claimed.get(tile.id);
    if (owner && owner !== model.id) continue;
    const geometry = abutterGeometry(tile.rings, model.footprint, model.hull);
    if (geometry.overlap >= MAX_PARTIAL_OVERLAP || !geometry.categories.length) continue;
    out.push({tile, geometry});
  }
  return out;
}

// ---- facts snapshot -------------------------------------------------------------------------------------------

/** pand16 -> [year (0 unknown), roof code 0..3, eaves dm, ridge dm, roof slot or '']. */
export type PandRow = [number, number, number, number, string];
export interface FactsSnapshot {
  version: 1; generatedAt: string; sources: Record<string, string>;
  pands: Record<string, PandRow>;
  /** Candidate tile id -> the pands it draws (mutual footprint share >= 0.5). */
  tilePands: Record<string, string[]>;
  /** Model id -> its own pands (suppressed pand ids plus pands >= 50% inside the footprint). */
  landmarkPands: Record<string, string[]>;
  /** pand16 -> monument keys (`gm:<n>` municipal, `rce:<n>` national). */
  monuments: Record<string, string[]>;
  /** Monument key -> "name, address (years)". */
  monumentNames: Record<string, string>;
  /** pand16 -> verblijfsobject ids (RCE register). */
  vbos: Record<string, string[]>;
  /** OSM way id -> [building value, building:part 0/1, name]. */
  osm: Record<string, [string, number, string]>;
}

export const readFacts = (): FactsSnapshot | null => (fs.existsSync(FACTS) ? readJson(FACTS) : null);

const ROOF_NAMES = ['', 'horizontal', 'multiple horizontal', 'slanted'];
const earliest = (years: number[]) => { const ok = years.filter(y => y >= 1100 && y <= 2100); return ok.length ? Math.min(...ok) : null; };

/** Identity evidence for one candidate, from the snapshot. A tile id the snapshot never saw gets geometry-only evidence. */
export function identityOf(model: LandmarkModel, c: Candidate, facts: FactsSnapshot | null): AbutterIdentity & {pands: string[]; monumentNames: string[]} {
  const tileId = c.tile.id;
  const base: AbutterIdentity & {pands: string[]; monumentNames: string[]} = {tileHeightM: c.tile.height ?? null, tileRoofShape: c.tile.roofShape ?? null, tileIsOsm: !tileId.startsWith(PAND_PREFIX), pands: [], monumentNames: []};
  if (!facts) return base;
  const pands = facts.tilePands[tileId] ?? (tileId.startsWith(PAND_PREFIX) ? [tileId.slice(PAND_PREFIX.length)] : []);
  const own = facts.landmarkPands[model.id] ?? [];
  const ownMon = new Set(own.flatMap(p => facts.monuments[p] ?? [])), ownVbo = new Set(own.flatMap(p => facts.vbos[p] ?? []));
  const shared = [...new Set(pands.flatMap(p => facts.monuments[p] ?? []).filter(m => ownMon.has(m)))].sort();
  const vbos = [...new Set(pands.flatMap(p => facts.vbos[p] ?? []).filter(v => ownVbo.has(v)))].sort();
  const rows = pands.map(p => facts.pands[p]).filter(Boolean);
  const main = rows[0];
  const osm = facts.osm[tileId];
  return {
    ...base, pands,
    monumentNames: [...new Set(pands.flatMap(p => facts.monuments[p] ?? []))].map(m => `${m} ${facts.monumentNames[m] ?? ''}`.trim()),
    year: earliest(rows.map(r => r[0])),
    landmarkYear: earliest(own.map(p => facts.pands[p]?.[0] ?? 0)),
    sharedMonuments: shared, sharedVbos: vbos,
    bagRoof: main ? ROOF_NAMES[main[1]] || null : null,
    bagRidgeM: main ? (main[3] || main[2]) / 10 || null : null,
    osmBuildingPart: osm ? osm[1] === 1 : false,
    osmBuilding: osm?.[0] || null,
  };
}

export interface ScoredCandidate extends Candidate { identity: ReturnType<typeof identityOf>; score: number; terms: ScoreTerm[] }

export function scoreCandidates(model: LandmarkModel, cands: readonly Candidate[], facts: FactsSnapshot | null): ScoredCandidate[] {
  return cands.map(c => { const identity = identityOf(model, c, facts); return {...c, identity, ...scoreAbutter(c.geometry, identity)}; })
    .sort((a, b) => b.score - a.score || a.tile.id.localeCompare(b.tile.id));
}

// ---- the gate's pass, remembered per landmark (scripts/gate/derived.ts) -----------------------------------------

/** One candidate as the gate reports it. */
export interface AbutterHit { model: string; id: string; score: number; categories: string[]; terms: string }

/** The code a landmark's candidates and scores are made of, on top of its footprint's. */
export const ABUTTER_CODE = {
  files: [...FOOTPRINT_CODE.files, 'scripts/lib/landmarkAbutterCandidates.ts'],
  closures: [...FOOTPRINT_CODE.closures, 'src/canalRecall/landmarks/landmarkAbutters.ts'],
};

/** This file's imports that are not that code: `PAND_PREFIX` goes into each key as its value. */
export const ABUTTER_DATA = ['src/canalRecall/bagTiles'];

/**
 * Every landmark's scored abutter candidates, as `landmarkModels` + `candidatesFor` + `scoreCandidates` give them,
 * but each landmark's result is remembered by what it was computed from: its spec, footprints file and GLB, the
 * tile polygons of the buildings it suppresses, the buildings within the search margin, who else claims each of
 * them, and the facts snapshot. A landmark none of that changed for is neither decoded nor scored again.
 *
 * "Within the search margin" is the key's, not the computation's: `candidatesFor` is still handed every building
 * of the tiles, but one whose box is clear of the grown bounds has no overlap, no share of the hull and no wall
 * within the probes' reach, so no category, and is no candidate whatever its shape.
 *
 * The two passes and their order are `landmarkModels`' and the gate loop's: tiles are loaded and indexed as a side
 * effect (a suppressed building is found through whatever was indexed so far, and a building split over tiles
 * gathers its rings as tiles are visited), so the values that go into a key are the ones the computation would see.
 */
export async function abutterHits(only: readonly string[], claimed: ReadonlyMap<string, string>, facts: FactsSnapshot | null): Promise<{models: number; skipped: string[]; hits: AbutterHit[]; memory: string}> {
  // The furthest any test reaches outside a footprint's bounds is the longest wall probe.
  if (Math.max(...WALL_PROBES_M) > SEARCH_MARGIN_M) throw new Error('abutterHits: a wall probe reaches past the search margin; the remembered key would miss buildings');
  const verdicts = new Derived<AbutterHit[]>('landmark-abutters', codeKey(ABUTTER_CODE).key);
  const factsKey = fileKey(FACTS);
  const skipped: string[] = [], hits: AbutterHit[] = [];
  const staged: {spec: ReturnType<typeof allSpecs>[number]; identity: unknown[]; source: string; bounds: Footprint['bounds'] | null; real?: Footprint | null; centre: LngLat; suppress: Set<string>; own: Ring[]}[] = [];
  for (const spec of allSpecs()) {
    if (only.length ? !only.includes(spec.id) : !LANDMARK_KINDS.has(kindOf(spec))) continue;
    const identity = modelIdentity(spec);
    const {summary, real} = await footprintSummary(spec, identity);
    const centre = (spec.surveyed?.anchor ?? spec.footprint?.centre ?? [0, 0]) as LngLat;
    const suppress = new Set(spec.suppressOsmIds.map(String));
    indexAround(centre);
    const own = [...suppress].map(id => byIdIndex.get(id)).filter((b): b is TileBuilding => !!b).flatMap(b => b.rings);
    if (!summary.bounds && !own.length) { skipped.push(spec.id); continue; }
    staged.push({spec, identity, source: summary.source, bounds: summary.bounds, ...(real === undefined ? {} : {real}), centre, suppress, own});
  }
  for (const m of staged) {
    const ownPart = m.own.length ? [ringsFootprint(m.own)] : [];
    const bounds = unionFootprint([...(m.bounds ? [boundsOnly(m.bounds)] : []), ...ownPart]).bounds;
    const grown = grow(bounds, SEARCH_MARGIN_M);
    const nearby = buildingsIn(grown);
    const inputs = () => [m.identity, m.own, touching(nearby, grown).map(tile => [tile.id, tile.height ?? null, tile.roofShape ?? null, tile.rings, claimed.get(tile.id) ?? null]), factsKey, PAND_PREFIX];
    hits.push(...await verdicts.through(inputs, async () => {
      const fp = m.real !== undefined ? m.real : (await footprintOf(m.spec)).fp;
      const footprint = unionFootprint([...(fp ? [fp] : []), ...ownPart]);
      const model: LandmarkModel = {id: m.spec.id, name: m.spec.name ?? m.spec.id, kind: kindOf(m.spec), source: m.source, suppress: m.suppress, footprint, hull: footprintHull(footprint), centre: m.centre};
      return scoreCandidates(model, candidatesFor(model, claimed), facts)
        .map(c => ({model: model.id, id: c.tile.id, score: c.score, categories: c.geometry.categories, terms: c.terms.map(t => t.signal).join(',')}));
    }, m.spec.id));
  }
  return {models: staged.length, skipped, hits, memory: verdicts.summary()};
}
