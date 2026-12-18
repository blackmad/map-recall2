// Pinned places for the blind ground sheets (Lane L, the looks gate, 2026-12-18), inside the A10 ring and on it
// (David's scope cut: ~20–25 places). Stable ids; poses come from scripts/ground-sheet/poses.ts (a record's decks
// where the place has one, else the OSM ways through a 12 m disc round `at`).
//
// Sources, deduped: the census top rows (docs/reports/ground-viaduct-baseline-20261217.md), the ground places in the
// queue (groundRegressions.ts FEEDBACK_GROUND_SPOTS), covered passages (data/crossings/covered.json, four of the
// thirteen inside the ring, one per kind of site), the Overschiestraat A10. The ground v2 set (`v2`) is the ten G0 places
// and two extras (groundV2Places.ts) plus the queue places inside the baked cells.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { CrossingFile, CrossingRuntimeFile } from '../../src/canalRecall/ownGround/crossings.ts';
import { runtimeOf } from '../../src/canalRecall/ownGround/crossings.ts';
import { FEEDBACK_GROUND_SPOTS } from '../../src/canalRecall/ownGround/groundRegressions.ts';
import { GROUND_V2_EXTRA_PLACES, GROUND_V2_PLACES } from '../../src/canalRecall/ownGround/groundV2Places.ts';
import { toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { insideA10, type LngLat } from './poses.ts';
import { recordPlace, type Place } from './sets.ts';

export interface PinnedPlace { id: string; at: LngLat; source: string; /** A crossing record whose decks and street level shape the poses. */ record?: string }

const spot = (id: string, source = 'FEEDBACK_GROUND_SPOTS'): PinnedPlace => {
  const s = FEEDBACK_GROUND_SPOTS.find(q => q.id === id);
  if (!s) throw new Error(`no FEEDBACK_GROUND_SPOTS ${id}`);
  return { id, at: [s.lng, s.lat], source };
};

/** The ground and viaduct set (`--set=places`). */
export const PLACES: readonly PinnedPlace[] = [
  // Viaducts and crossings.
  { ...spot('haarlemmer-houttuinen-rail-viaduct', 'census #1/#11 + queue'), record: undefined },
  spot('tussen-de-bogen-viaduct'),
  { ...spot('a10-west-jan-van-galenstraat', 'census #14/#20/#22 + queue') },
  { ...spot('jan-van-galenstraat-ring-rail-edges', 'queue (David ride 2026-12-17)'), record: 'jan-van-galenstraat-ring-rail' },
  spot('jan-tooropstraat-a10'),
  { id: 'radarweg-sloterdijk-yard', at: [4.83634, 52.38874], source: 'census #2/#3 + queue sloterdijk-radarweg-rails', record: 'sloterdijk-radarweg-orlyplein-over-rail' },
  { id: 'westerpark-rail-uncovering', at: [4.84144, 52.3862], source: 'queue' },
  { id: 'sloterdijk-rail-deck-5_0', at: [4.83772, 52.379], source: 'census #5' },
  spot('spaarndammerbuurt-rail-bridge'),
  { id: 'ringweg-west-coenplein', at: [4.84442, 52.3862], source: 'census #9' },
  { id: 'ringweg-west-lelylaan-slips', at: [4.84264, 52.35627], source: 'census #19/#24/#26' },
  { id: 'de-ruijterkade-footbridge', at: [4.89577, 52.38095], source: 'census #6 + queue de-ruijterkade-west' },
  { id: 'piet-heinkade-footways', at: [4.9122, 52.37729], source: 'census #8' },
  { id: 'rail-2_-1-muiderpoort', at: [4.93145, 52.36615], source: 'census #15' },
  { id: 'rail-2_0-oostelijke-eilanden', at: [4.93243, 52.37179], source: 'census #31' },
  { id: 'overschiestraat-a10', at: [4.84109, 52.34334], source: 'David (the Overschiestraat A10)', record: 'overschiestraat-underpass' },
  // Covered passages (one under a rail, one under a ring road deck, one under an arterial, one cycle underpass).
  { id: 'ringdijk-cycle-underpass-under-rail', at: [4.9155764, 52.3493353], source: 'covered.json', record: 'ringdijk-cycle-underpass-under-rail' },
  { id: 'de-groene-zoom-under-europaboulevard', at: [4.8918797, 52.3377861], source: 'covered.json', record: 'de-groene-zoom-under-europaboulevard' },
  { id: 'kruislaan-under-gooiseweg', at: [4.9326253, 52.343091], source: 'covered.json', record: 'kruislaan-under-gooiseweg' },
  { id: 'parnassusweg-cycle-underpass', at: [4.8684135, 52.340869], source: 'covered.json', record: 'parnassusweg-cycle-underpass' },
  // Ground and pavement.
  spot('herengracht-bridge-pavement'),
  spot('koningsplein-pavement'),
  spot('rozengracht-road'),
  spot('ten-katestraat-sunken-slab'),
  spot('houthavens-wiborgeiland'),
];

function records(): Map<string, ReturnType<typeof runtimeOf>['records'][number]> {
  const rt = (JSON.parse(readFileSync('data/crossings/runtime.json', 'utf8')) as CrossingRuntimeFile).records;
  const covered = runtimeOf((JSON.parse(readFileSync('data/crossings/covered.json', 'utf8')) as CrossingFile).records).records;
  return new Map([...covered, ...rt].map(r => [r.id, r]));
}

const asPlace = (p: PinnedPlace, recs: ReturnType<typeof records>): Place => {
  const r = p.record ? recs.get(p.record) : undefined;
  if (p.record && !r) console.log(`  ${p.id}: record ${p.record} not found, posed from the ways`);
  const base = r ? recordPlace(r, p.source) : { id: p.id, at: p.at, source: p.source, geometry: { at: p.at } };
  return { ...base, id: p.id, at: p.at, source: p.source, geometry: { ...base.geometry, at: p.at } };
};

const V2_MAX = 24;
/** The ground v2 set: the G0 places and extras, and the queue places (not owned by another check) whose ground cell has a staged LOD 0 bake, inside the A10, in queue order up to V2_MAX. */
export function v2Places(staging: string): PinnedPlace[] {
  const baked = existsSync(staging) ? new Set(readdirSync(staging).filter(f => f.endsWith('.lod0.bin.gz')).map(f => f.replace('.lod0.bin.gz', ''))) : new Set<string>();
  const out: PinnedPlace[] = [...GROUND_V2_PLACES, ...GROUND_V2_EXTRA_PLACES].filter(p => insideA10(p.at)).map(p => ({ id: p.id, at: p.at, source: `groundV2Places (${p.cell})` }));
  const cellOf = (at: LngLat) => { const [x, y] = toLocal(at[0], at[1]); return `${Math.floor(x / 1000)}_${Math.floor(y / 1000)}`; };
  for (const s of FEEDBACK_GROUND_SPOTS) {
    const at: LngLat = [s.lng, s.lat];
    // Owned spots (bridges, render) are other checks' pins; the ring only; at most V2_MAX places.
    if (out.length >= V2_MAX || s.owner || !insideA10(at) || !baked.has(cellOf(at)) || out.some(q => Math.hypot((q.at[0] - at[0]) * 68000, (q.at[1] - at[1]) * 111000) < 80)) continue;
    out.push({ id: s.id, at, source: `FEEDBACK_GROUND_SPOTS (${cellOf(at)})` });
  }
  return out;
}

export async function pinnedPlaces(set: string): Promise<Place[]> {
  const recs = records();
  if (set === 'places') return PLACES.map(p => asPlace(p, recs));
  if (set === 'v2') return v2Places(process.env.GROUND_V2_STAGING ?? 'artifacts/ground-v2/staging').map(p => asPlace(p, recs));
  throw new Error(`unknown set ${set} (decks, places, v2)`);
}
