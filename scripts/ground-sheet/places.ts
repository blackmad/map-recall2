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

export interface PinnedPlace { id: string; at: LngLat; source: string; /** A crossing record whose decks and street level shape the poses. */ record?: string; /** Stand this many metres from `at` instead of the usual 32 (a close look at a seam). */ closeM?: number }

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

/** The level model's set (`--set=levels`, levels step 2, lane levels-step1-20261218): the brief's places, each posed on its record. */
export const LEVEL_PLACES: readonly PinnedPlace[] = [
  { id: 'l08-ringweg-west-fly-over', at: [4.841074, 52.340707], source: 'levels 08', record: 'ringweg-west-fly-over' },
  { id: 'l14-henk-sneevlietweg-a10', at: [4.840626, 52.345735], source: 'levels 14', record: 'henk-sneevlietweg-a10-junction' },
  { id: 'l15-vlaardingenlaan-a10-slip', at: [4.840503, 52.346939], source: 'levels 15', record: 'vlaardingenlaan-a10-west-slip' },
  { id: 'l18-a10-changiweg-over-rail', at: [4.844276, 52.389266], source: 'levels 18', record: 'a10-changiweg-over-rail' },
  { id: 'l20-solitudolaan-rail', at: [4.919957, 52.341661], source: 'levels 20', record: 'solitudolaan-rail' },
  { id: 'l22-bickers-passage', at: [4.8884, 52.3832], source: 'levels 22', record: 'bickers-passage-under-rail-viaduct' },
  { id: 'l23-tussen-de-bogen', at: [4.8855, 52.38495], source: 'levels 23', record: 'tussen-de-bogen-under-rail-viaduct' },
  { id: 'l24-planciusstraat', at: [4.88418, 52.38556], source: 'levels 24', record: 'planciusstraat-under-rail-viaduct' },
  { id: 'l25-houtmankade', at: [4.88265, 52.38605], source: 'levels 25', record: 'houtmankade-under-rail' },
  { id: 'l26-centraal-truss', at: [4.903501, 52.377558], source: 'levels 26', record: 'auto-rail-238-835' },
  { id: 'l39-muiderpoort', at: [4.932529, 52.36126], source: 'levels 39', record: 'auto-rail-2177-979' },
  { id: 'l43-jan-van-galenstraat-a10', at: [4.841748, 52.372041], source: 'levels 43', record: 'auto-jan-van-galenstraat-3959-226' },
  { id: 'l-overschiestraat-a10', at: [4.84109, 52.34334], source: 'levels Overschiestraat', record: 'overschiestraat-underpass' },
  { id: 'l-haarlemmer-houttuinen', at: [4.89045, 52.38235], source: 'levels Haarlemmer Houttuinen', record: 'westerdokskade-under-haarlemmer-houttuinen' },
];

/**
 * David's ride of 2026-12-18 on d83c549 (default flags), the IJ rail viaduct strip (`--set=ij`, lane ij-viaduct-notes-20261218):
 * each note's own pose, the rider where the note's rider stood (context.player through the note's camera centre, 3 game px a
 * metre) at its heading, shot first-person as scripts/feedback/note-pose-shots.mjs does (world pitch 85 > the chase cap).
 */
export const IJ_NOTE_PLACES: readonly (PinnedPlace & { note: string; heading: number })[] = [
  { id: 'ij-74f82954', note: '74f82954', at: [4.891164, 52.382693], heading: -113.2, source: "Westerdokskade under the IJ rail deck (\"what's this hanging in air?\")" },
  { id: 'ij-8c1537f3', note: '8c1537f3', at: [4.891163, 52.382692], heading: -113.2, source: "Westerdokskade, the same pose (\"this looks like shit\")" },
  { id: 'ij-fabf8259', note: 'fabf8259', at: [4.890450, 52.382381], heading: -138.9, source: "Westerdokskade under the deck (\"wall where it shouldn't be, can see through ceiling\")" },
  { id: 'ij-15de4de9', note: '15de4de9', at: [4.899261, 52.380503], heading: -18.2, source: "De Ruijterkade by the IJ canopy ribs (\"are these floating in air?\")" },
  { id: 'ij-40f97d57', note: '40f97d57', at: [4.888267, 52.383002], heading: 37.8, source: "Haarlemmer Houttuinen at the Buiten Oranjestraat passage (\"gap\")" },
  { id: 'ij-37069307', note: '37069307', at: [4.888260, 52.383089], heading: -1.0, source: "Haarlemmer Houttuinen arches (\"why these empty block walls?\")" },
];

/** David's grey/green mixing and broken-ground notes at their own recorded poses: the rider 21.7 m behind the note's map centre along
 * its heading, as feedback-pose.ts places it (lane ground-tonight-20261218, T1 and T2). */
export const MIX_NOTE_PLACES: readonly (PinnedPlace & { note: string; heading: number })[] = [
  { id: 'mix-ab50459f', note: 'ab50459f', at: [4.847643, 52.361477], heading: -172.0, source: "Rembrandtpark: \"what's up with these shimmery triangles?\"" },
  { id: 'mix-53b04137', note: '53b04137', at: [4.896596, 52.366222], heading: -91.3, source: "Rembrandtplein: \"what's with the wiggly green patches?\"" },
  { id: 'mix-0949a52a', note: '0949a52a', at: [4.923870, 52.375131], heading: 27.8, source: "Kadijken: \"what's with the broken ground here?\"" },
  { id: 'mix-9b6ab131', note: '9b6ab131', at: [4.879440, 52.358439], heading: -35.9, source: "Museumkwartier: \"broken ground\"" },
  { id: 'mix-worst-noord-garden', note: 'worst1', at: [4.918690, 52.373800], heading: 0, source: 'ground-mix.ts worst tile: garden through park (227 m2 a tile)' },
  { id: 'mix-worst-lelylaan-land', note: 'worst2', at: [4.843650, 52.356430], heading: 0, source: 'ground-mix.ts worst tile west: land through asphalt (151 m2)' },
];

/**
 * The seam-tears set (`--set=tears`, lane ground-tears-20261218): one rider pose each (`--rider-only`), before = `seamSkirts=0`.
 * Vossiusstraat is the note's place, framed close on the lawn/pavement seams. Three are the worst tear spots of
 * scripts/own-ground/measure-seam-tears.ts (seamTears.ts, 30 m buckets of the skirts-off slit area over the A10 ring cells,
 * strictly inside the ring, 300 m apart: 28.8, 25.1 and 24.9 m2). Two are pavement/lawn boundary edges (a pavement-layer
 * mesh edge whose two ends sit on lawn/park/garden vertices) picked inside the ring with mulberry32 seed 20261218.
 */
export const TEARS_PLACES: readonly PinnedPlace[] = [
  { id: 't1-vossiusstraat-vondelpark', at: [4.87576, 52.35952], source: 'tears: note place (0497d907), lawn/pavement seams close', closeM: 7 },
  { id: 't2-worst-noord-amsterdam', at: [4.89117, 52.40338], source: 'tears: worst #1 (28.8 m2, cell -1_3)' },
  { id: 't3-worst-centrum-oost', at: [4.90439, 52.3659], source: 'tears: worst #2 (25.1 m2, cell 0_-1)' },
  { id: 't4-worst-oostelijk-havengebied', at: [4.94856, 52.38926], source: 'tears: worst #3 (24.9 m2, cell 3_2)' },
  { id: 't5-random-edge-a', at: [4.91834, 52.38685], source: 'tears: seeded pavement/lawn edge (seed 20261218, cell 1_1)' },
  { id: 't6-random-edge-b', at: [4.89896, 52.4038], source: 'tears: seeded pavement/lawn edge (seed 20261218, cell -1_3)' },
];

/** The night's blind sheet (`--set=tonight`): the levels set, two class j banks, two ordinary car roads where the smoothing shows, and David's T1 and T2 notes at their poses. */
export const TONIGHT_PLACES: readonly PinnedPlace[] = [
  { id: 'j-a10-zuid-bank', at: [4.88986, 52.33844], source: 'undeclared steps class j (paving up an embankment)' },
  { id: 's-marnixkade', at: [4.880827, 52.382123], source: 'ordinary car road where the smoothing measures (levels-ripple.ts)' },
  { id: 's-de-ruijterkade', at: [4.903971, 52.378555], source: 'ordinary car road where the smoothing measures (levels-ripple.ts)' },
  { id: 'j-noord-bank', at: [4.86706, 52.41691], source: 'undeclared steps class j (paving up an embankment)' },
];

/** The Westerdokskade under the rail deck, default flags both sides (`--set=westerdok --before-bundles=<main's js>`): the wall over the path, the shade under the viaduct. */
export const WESTERDOK_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  { id: 'w-path', at: [4.8905, 52.38238], heading: -138, source: 'Westerdokskade cycle path under the rail deck (David, 2026-12-18: an opaque wall he rides through)' },
  { id: 'w-service', at: [4.89065, 52.38244], heading: -146, source: 'Westerdokskade service road under the rail deck' },
];

/** David's ride of 2026-12-19 on build 32fb98d (`--set=westerdok-ride`), matched to his frames by eye (first person, from the bike or car). */
export const WESTERDOK_RIDE_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  { id: 'ride-000', at: [4.8905, 52.38238], heading: -138, source: 'Westerdokskade, 0.00 km: "still seeing through to the sky"' },
  { id: 'ride-003', at: [4.89025, 52.38215], heading: -138, source: 'Westerdokskade, 0.03 km, toward the Eenhoornsluis: "path still looks broken"' },
  { id: 'ride-007', at: [4.89014, 52.38203], heading: 40, source: 'Westerdokskade, 0.07 km, looking back: "even worse here"' },
  { id: 'ride-030', at: [4.8892, 52.38243], heading: -60, source: 'Haarlemmer Houttuinen, 0.30 km: "bad underneath"' },
  { id: 'ride-074', at: [4.8889, 52.3829], heading: -60, source: 'Tussen de Bogen, 0.74 km: "this part is weird"' },
];

/**
 * Floored streets under rail bridges (`--set=underrail`, V1 on the default): the Westerdokskade poses and eight more (way id),
 * looking along the floor from its side; ranked and posed without the relief loaded (underrail2 has the true largest changes). Seeded ones: sha1('under-rail-20261219' + floor id).
 */
export const UNDER_RAIL_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  ...WESTERDOK_PLACES,
  { id: 'u-186638338', at: [4.93202, 52.401936], heading: 127, source: 'under rail, way 186638338: meant as one of the largest height changes, but ranked without the relief loaded: one of the lowest streets' },
  { id: 'u-408640599', at: [4.936884, 52.405444], heading: -53, source: 'under rail, way 408640599: meant as one of the largest height changes, but ranked without the relief loaded: one of the lowest streets' },
  { id: 'u-7378671', at: [4.864523, 52.392705], heading: -108, source: 'under rail, way 7378671: meant as one of the largest height changes, but ranked without the relief loaded: one of the lowest streets' },
  { id: 'u-66188104', at: [4.891472, 52.336611], heading: 40, source: 'under rail, way 66188104: check:under-rail wrong mesh' },
  { id: 'u-51202955', at: [4.836489, 52.376649], heading: -77, source: 'under rail, way 51202955: check:under-rail wrong mesh' },
  { id: 'u-118925030', at: [4.840822, 52.357967], heading: -2, source: 'under rail, way 118925030: seeded' },
  { id: 'u-117931100', at: [4.937069, 52.323347], heading: 60, source: 'under rail, way 117931100: seeded' },
  { id: 'u-69074312', at: [4.952695, 52.329371], heading: -29, source: 'under rail, way 69074312: seeded' },
];

/**
 * After the generated walls went (`--set=underrail2`): the three streets the first review named, at the same poses, five that had a
 * wall (sha1('under-rail-2-20261219' + floor id)) and the three largest height changes 100 m apart, 14 m before the highest point.
 */
export const UNDER_RAIL_2_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  ...UNDER_RAIL_PLACES.filter(p => ['u-408640599', 'u-69074312', 'u-51202955'].includes(p.id)),
  { id: 'u-38751333', at: [4.930365, 52.329092], heading: 60, source: 'under rail, way 38751333: had a generated wall, seeded' },
  { id: 'u-119160865', at: [4.868395, 52.338453], heading: -4, source: 'under rail, way 119160865: had a generated wall, seeded' },
  { id: 'u-7045975', at: [4.93169, 52.366004], heading: -93, source: 'under rail, way 7045975: had a generated wall, seeded' },
  { id: 'u-1163673622', at: [4.850808, 52.389127], heading: -150, source: 'under rail, way 1163673622: had a generated wall, seeded' },
  { id: 'u-739563858', at: [4.850193, 52.388892], heading: 30, source: 'under rail, way 739563858: had a generated wall, seeded' },
  { id: 'u-1061085960', at: [4.922205, 52.338391], heading: 63, source: 'under rail, way 1061085960: largest height change, 5.72 m' },
  { id: 'u-161975536', at: [4.930305, 52.360511], heading: 108, source: 'under rail, way 161975536: largest height change, 5.72 m' },
  { id: 'u-24341437', at: [4.925997, 52.333816], heading: 61, source: 'under rail, way 24341437: largest height change, 5.66 m' },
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
  return { ...base, id: p.id, at: p.at, source: p.source, ...(p.closeM ? { closeM: p.closeM } : {}), geometry: { ...base.geometry, at: p.at } };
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

<<<<<<< HEAD
/** Shops in De Bogen's arches (archUnits.ts, 2026-12-19): David's "buildings not fitting in arches" at 0.41 km into his ride up the Houttuinen (the spot worked out from the HUD's distance, not a recorded pose), and two other bays. */
export const ARCH_UNIT_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  { id: 'arch-houttuinen-041', at: [4.885653, 52.384545], heading: -42, source: 'Haarlemmer Houttuinen, 0.41 km into the ride ("buildings not fitting in arches")' },
  { id: 'arch-houttuinen-mid', at: [4.886861, 52.383897], heading: -20, source: 'Haarlemmer Houttuinen, the middle bays' },
  { id: 'arch-houttuinen-east', at: [4.88866, 52.382896], heading: 0, source: 'Haarlemmer Houttuinen, the eastern bays' },
=======
/** Green beds in the sidewalk (greenBeds.ts, 2026-12-19): David's "weird green gaps" on the Haarlemmer Houttuinen (the spot worked out, not a recorded pose) and two other beds from measure-green-beds.ts. */
export const GREEN_BED_PLACES: readonly (PinnedPlace & { heading: number })[] = [
  { id: 'beds-houttuinen', at: [4.888801, 52.382614], heading: 135, source: 'Haarlemmer Houttuinen, beds beside the kerb on the housing side ("weird green gaps")' },
  { id: 'beds-overtoom', at: [4.876843, 52.363131], heading: 87, source: 'Overtoom, a bed in the sidewalk, seeded' },
  { id: 'beds-elandsgracht', at: [4.880524, 52.369635], heading: -154, source: 'Elandsgracht, a bed in the sidewalk, seeded' },
>>>>>>> lane/green-beds-20261219
];

export async function pinnedPlaces(set: string): Promise<Place[]> {
  const recs = records();
  if (set === 'places') return PLACES.map(p => asPlace(p, recs));
  if (set === 'tears') return TEARS_PLACES.map(p => asPlace(p, recs));
  if (set === 'levels') return LEVEL_PLACES.map(p => asPlace(p, recs));
  if (set === 'tonight') return [...[...LEVEL_PLACES, ...TONIGHT_PLACES].map(p => asPlace(p, recs)), ...MIX_NOTE_PLACES.filter(p => ['ab50459f', '0949a52a'].includes(p.note)).map(p => ({ id: p.id, at: p.at, source: `${p.source} (note ${p.note})`, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: `note ${p.note}` } }))];
  if (set === 'westerdok' || set === 'westerdok-ride') return (set === 'westerdok' ? WESTERDOK_PLACES : WESTERDOK_RIDE_PLACES).map(p => ({ id: p.id, at: p.at, source: p.source, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: 'David\'s pose' } }));
  if (set === 'underrail' || set === 'underrail2') return (set === 'underrail' ? UNDER_RAIL_PLACES : UNDER_RAIL_2_PLACES).map(p => ({ id: p.id, at: p.at, source: p.source, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: 'under the rail deck' } }));
  if (set === 'ij') return IJ_NOTE_PLACES.map(p => ({ id: p.id, at: p.at, source: `${p.source} (note ${p.note})`, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: `note ${p.note}` } }));
<<<<<<< HEAD
  if (set === 'arch') return ARCH_UNIT_PLACES.map(p => ({ id: p.id, at: p.at, source: p.source, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: 'riding up the Houttuinen' } }));
  if (set === 'v2') return v2Places(process.env.GROUND_V2_STAGING ?? 'artifacts/ground-v2/staging').map(p => asPlace(p, recs));
<<<<<<< HEAD
  throw new Error(`unknown set ${set} (decks, places, levels, tears, v2, ij, tonight, westerdok, westerdok-ride, underrail, underrail2)`);
=======
  throw new Error(`unknown set ${set} (decks, places, levels, tears, v2, ij, tonight, westerdok, underrail, underrail2, arch)`);
>>>>>>> lane/arch-units-20261219
=======
  if (set === 'greenbeds') return GREEN_BED_PLACES.map(p => ({ id: p.id, at: p.at, source: p.source, geometry: { at: p.at }, rider: { at: p.at, heading: p.heading, via: 'riding past the beds' } }));
  if (set === 'v2') return v2Places(process.env.GROUND_V2_STAGING ?? 'artifacts/ground-v2/staging').map(p => asPlace(p, recs));
  throw new Error(`unknown set ${set} (decks, places, levels, tears, v2, ij, tonight, westerdok, underrail, underrail2, greenbeds)`);
>>>>>>> lane/green-beds-20261219
}
