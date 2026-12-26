// roads-v1 runtime (roadSurfaces.ts + the roads option of streets.ts) on a synthetic cross:
//   node --import tsx --test src/canalRecall/ownGround/roadSurfaces.test.ts
//
// Two carriageway strips meeting at a junction (the N–S one whole, the E–W one in two pieces), four pavement
// corners and one fietspad along the north arm's east side: a proper partition (shared edges share vertices).
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeLine } from './parks';
import { densifyOnRelief, emptyMesh, type MeshArrays } from './drape';
import { buildRoadSurfaces, coveredShare, drapeAdaptive, DRAPE_CALM_WALK_EDGE_M, kerbEdges, kerbShadowEnds, kerbShadowTint, KERB_LINE_M, KERB_SHADOW_M, ASPHALT_SQUARE_MIN_M2, RoadIndex, ringAreaM2, ROAD_LIFT, SIDEWALK_TOP, simplifyLine, simplifyRing, deckStretches } from './roadSurfaces';
import { buildStreets, carriageGrid, crossCuts, discOnSurvey, junctionGeometry, prepareWays, LIFT, PAINT_ON_SURVEY, ROAD_MARK_LIFT, type LocalWay } from './streets';
import { stations } from './drape';
import { cycleThrough } from './cycleThrough';
import { calmZones } from './wayDecks';
import { gardenTone, GROUND_LOOK_DEFAULT, groundPalette, luma709, ROAD_LOOK_OPTIONS, roadLookTones, type RoadLookId } from './groundLook';
import type { RoadCell, RoadClass, RoadMesh } from './roadCells';
import type { Vec2 } from './surface';

type Poly = { c: RoadClass; k: RoadMesh; h?: number; ring: Vec2[] };
const CROSS: Poly[] = [
  { c: 'carriage', k: 'asphalt', ring: [[-4, -50], [4, -50], [4, -4], [4, 4], [4, 50], [-4, 50], [-4, 4], [-4, -4]] },
  { c: 'carriage', k: 'asphalt', ring: [[-50, -4], [-4, -4], [-4, 4], [-50, 4]] },
  { c: 'carriage', k: 'klinker', ring: [[4, -4], [50, -4], [50, 4], [6, 4], [4, 4]] },
  { c: 'cycle', k: 'cycle', ring: [[4, 4], [6, 4], [6, 50], [4, 50]] },
  { c: 'foot', k: 'paving', ring: [[6, 4], [50, 4], [50, 50], [6, 50]] },
  { c: 'foot', k: 'paving', ring: [[-50, 4], [-4, 4], [-4, 50], [-50, 50]] },
  { c: 'foot', k: 'paving', ring: [[-50, -50], [-4, -50], [-4, -4], [-50, -4]] },
  { c: 'foot', k: 'paving', ring: [[4, -50], [50, -50], [50, -4], [4, -4]] },
];
function cellOf(polys: readonly Poly[], key = '0_0', coverWays: number[] = []): RoadCell {
  const kerbs = kerbEdges(polys.map(p => ({ c: p.c, h: p.h ?? 0, rings: [p.ring] })));
  return { version: 1, key, surfaces: polys.map(p => ({ k: p.k, c: p.c, h: p.h ?? 0, r: [encodeLine(p.ring)] })), kerbs: kerbs.map(encodeLine), coverWays };
}
const flat = () => 0;
const ll = (p: Vec2): [number, number] => p;
function centroids(m: MeshArrays): [number, number, number][] {
  const p = m.positions, out: [number, number, number][] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [m.indices[i], m.indices[i + 1], m.indices[i + 2]];
    out.push([(p[a * 3] + p[b * 3] + p[c * 3]) / 3, (p[a * 3 + 1] + p[b * 3 + 1] + p[c * 3 + 1]) / 3, (p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3]);
  }
  return out;
}
/** Centroids of `a` lying inside a triangle of `b` within 2 cm of its plane (what probe-junction-overlap --pairs counts). */
function overlaps(a: MeshArrays, b: MeshArrays): number {
  const p = b.positions, idx = b.indices;
  let n = 0;
  for (const [x, y, z] of centroids(a)) {
    for (let t = 0; t < idx.length; t += 3) {
      const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
      const d = (p[B + 1] - p[C + 1]) * (p[A] - p[C]) + (p[C] - p[B]) * (p[A + 1] - p[C + 1]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((p[B + 1] - p[C + 1]) * (x - p[C]) + (p[C] - p[B]) * (y - p[C + 1])) / d, v = ((p[C + 1] - p[A + 1]) * (x - p[C]) + (p[A] - p[C]) * (y - p[C + 1])) / d;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const zb = u * p[A + 2] + v * p[B + 2] + (1 - u - v) * p[C + 2];
      if (Math.abs(zb - z) < 0.02) { n++; break; }
    }
  }
  return n;
}
const input = { height: flat, deckHeight: flat, deckWeight: () => 0, overWater: () => false, lod: 0 as const };

test('road surfaces: the partition drapes without coplanar overlaps, at the class lifts, and the kerbs face the carriageway', () => {
  const cell = cellOf(CROSS), index = new RoadIndex([cell]);
  const { layers, stats, skipped } = buildRoadSurfaces(cell, index, input);
  assert.equal(skipped.size, 0);
  assert.deepEqual(stats.drawn, { carriage: 3, foot: 4, cycle: 1, pedestrian: 0, parking: 0, driveway: 0, island: 0, berm: 0, verge: 0, square: 0 });
  const road = ['asphalt', 'klinker', 'cycle', 'paving'] as const;
  for (const a of road) for (const b of road) if (a !== b) assert.equal(overlaps(layers[a] ?? emptyMesh(), layers[b] ?? emptyMesh()), 0, `${a} centroids inside ${b} triangles`);
  for (const c of centroids(layers.asphalt!)) assert.ok(Math.abs(c[2] - ROAD_LIFT.carriage) < 1e-6);
  for (const c of centroids(layers.cycle!)) assert.ok(Math.abs(c[2] - ROAD_LIFT.cycle) < 1e-6);
  for (const c of centroids(layers.paving!)) assert.ok(Math.abs(c[2] - SIDEWALK_TOP) < 1e-6);
  // Kerbs only on carriage|foot and cycle|foot edges: 8 edges, 366 m; none along the carriage|cycle or carriage|carriage joins.
  const kerbs = kerbEdges(CROSS.map(p => ({ c: p.c, h: 0, rings: [p.ring] })));
  const total = kerbs.reduce((s, run) => s + stations(run)[run.length - 1], 0);
  assert.ok(Math.abs(total - 366) < 0.01, `kerb length ${total}`);
  for (const run of kerbs) for (const [x, y] of run) assert.ok(Math.abs(x) >= 4 || Math.abs(y) >= 4, `kerb vertex inside the junction ${x},${y}`);
  assert.ok(!kerbs.some(run => run.every(([x]) => Math.abs(x - 4) < 1e-9) && run.every(([, y]) => y >= 4)), 'no kerb between the carriageway and the fietspad');
  assert.equal(stats.kerbUnsided, 0);
  assert.ok(stats.kerbs >= 4 && (layers.kerb?.indices.length ?? 0) > 0);
  // The kerb faces stand on the kerb lines: every kerb vertex is within the granite line (pavement side) or the shadow
  // ramp (low side) of a kerb line, whichever is wider (lane road-look-continuity 2026-10-29: 0.25 m and 0.45 m).
  const kp = layers.kerb!.positions, reach = Math.max(KERB_LINE_M, KERB_SHADOW_M) + 0.01;
  for (let i = 0; i < kp.length; i += 3) assert.ok(Math.abs(Math.abs(kp[i]) - 4) < reach || Math.abs(Math.abs(kp[i + 1]) - 4) < reach || Math.abs(kp[i] - 6) < reach, `kerb vertex off the kerb lines ${kp[i]},${kp[i + 1]}`);
  // The kerb's shadow line (issue #52): kerb vertices tinted to the dark groove, on the low side of every kerb within
  // KERB_SHADOW_M, at the rails' lift, never on the pavement; the rest of the kerb is untinted (the kerb tone).
  // Since lane road-look-continuity 2026-10-29 the shadow is a KERB_SHADOW_M ramp: the groove tint at the face to the
  // low side's own surface tone (over the kerb tone) at its outer edge, never the light kerb tone on the road.
  const kc = layers.kerb!.colors!, tint = kerbShadowTint(), ends = Object.values(kerbShadowEnds());
  assert.ok(tint.every(v => v < 0.6), `tint ${tint}`);
  // The weathered kerb (2026-12-22) has less red than the red path and the gravel: that channel stops at the kerb's own.
  assert.ok(ends.every(e => e.some(v => v < 1) && e.every(v => v <= 1) && e.some((v, c) => v > tint[c])), `ramp ends ${JSON.stringify(ends)}`);
  let tinted = 0, faces = 0, outer = 0;
  for (let i = 0; i < kp.length; i += 3) {
    const t = [kc[i], kc[i + 1], kc[i + 2]];
    if (t.every(v => v === 1)) continue;
    const isFace = t.every((v, c) => Math.abs(v - tint[c]) < 1e-6), isEnd = ends.some(e => t.every((v, c) => Math.abs(v - e[c]) < 1e-6));
    assert.ok(isFace || isEnd, `shadow vertex tint ${t}`);
    if (isFace) faces++; else outer++;
    tinted++;
    const [x, y, z] = [kp[i], kp[i + 1], kp[i + 2]];
    assert.ok(Math.abs(z - ROAD_MARK_LIFT.rail) < 1e-6, `shadow line at z=${z}`);
    const cls = index.classAt(x + Math.sign(x) * -0.01, y + Math.sign(y) * -0.01);
    assert.ok(cls !== 'foot', `shadow line vertex on the pavement at ${x.toFixed(2)},${y.toFixed(2)}`);
  }
  assert.ok(tinted >= 8 && faces === outer, `tinted vertices ${tinted} (face ${faces}, outer ${outer})`);
  // The index answers class, mesh, height and the road test.
  assert.equal(index.classAt(0, 20), 'carriage'); assert.equal(index.classAt(5, 20), 'cycle'); assert.equal(index.classAt(-20, 20), 'foot'); assert.equal(index.classAt(80, 80), null);
  assert.equal(index.meshAt(20, 0), 'klinker'); assert.equal(index.heightAt(0, 0), 0);
  assert.ok(index.onRoad(0, 0) && index.onRoad(80, 80) && !index.onRoad(5, 20) && !index.onRoad(-20, 20));
  assert.ok(index.coversBand(5, 20, 'cycle') && !index.coversBand(0, 20, 'cycle') && index.coversBand(-20, 20, 'paving') && index.coversBand(0, 20, 'paving') && index.coversBand(0, 20, 'asphalt') && index.coversBand(5, 20, 'asphalt') && !index.coversBand(80, 80, 'asphalt'));
});

test('road surfaces: beside a measured deck a parking bay follows the ramp as the road does (Wielingenstraat 52.344544, 4.885958)', () => {
  // The ramp: 1.2 m at the deck (y 0), down 10 % to 0.8 m at y 4, level after it. A bay of 30 m beside it.
  const ramp = (_x: number, y: number) => Math.max(0.8, 1.2 - 0.1 * y);
  const over = (decksNear: boolean, c: Poly['c'] = 'parking'): number => {
    const index = new RoadIndex([cellOf([{ c, k: 'klinker', ring: [[0, 0], [2.6, 0], [2.6, 23], [0, 23]] }])]);
    const m = buildRoadSurfaces(cellOf([{ c, k: 'klinker', ring: [[0, 0], [2.6, 0], [2.6, 23], [0, 23]] }]), index, { ...input, height: ramp, deckHeight: ramp, ...(decksNear ? { decksNear: () => true } : {}) }).layers.klinker!;
    // Along the edges too: a triangle's middle can lie right while its long side floats.
    const p = m.positions; let worst = 0;
    for (let t = 0; t < m.indices.length; t += 3) for (let e = 0; e < 3; e++) { const a = m.indices[t + e] * 3, b = m.indices[t + (e + 1) % 3] * 3; for (const f of [0.25, 0.5, 0.75]) { const y = p[a + 1] + (p[b + 1] - p[a + 1]) * f; worst = Math.max(worst, p[a + 2] + (p[b + 2] - p[a + 2]) * f - ROAD_LIFT.parking - ramp(0, y)); } }
    return worst;
  };
  assert.ok(over(true) < 0.06, `${over(true)} m over the ramp`);
  // Nor anywhere else: an 80 m bay on an embankment tore by 37 cm between two of its own triangles (Erasmusgracht 52.375707, 4.843696).
  assert.ok(over(false) < 0.06, `${over(false)} m over the slope`);
});

test('road surfaces: a deck polygon over no deck and no water is skipped and counted; over water it is drawn on the deck surface', () => {
  const high: Poly = { c: 'carriage', k: 'asphalt', h: 1, ring: [[100, 100], [110, 100], [110, 110], [100, 110]] };
  const cell = cellOf([high]), index = new RoadIndex([cell]);
  const dry = buildRoadSurfaces(cell, index, input);
  assert.equal(dry.stats.skippedHigh, 1); assert.deepEqual([...dry.skipped], [0]); assert.equal(dry.layers.asphalt, undefined);
  const wet = buildRoadSurfaces(cell, index, { ...input, overWater: () => true, deckHeight: () => 2 });
  assert.equal(wet.stats.onDeck, 1); assert.equal(wet.stats.skippedHigh, 0);
  for (const c of centroids(wet.layers.asphalt!)) assert.ok(Math.abs(c[2] - (2 + ROAD_LIFT.carriage)) < 1e-6, 'drawn on the deck surface');
  const deckIndex = new RoadIndex([cellOf([high, { c: 'foot', k: 'paving', ring: [[100, 100], [110, 100], [110, 110], [100, 110]] }])]);
  assert.equal(deckIndex.classAt(105, 105, true), 'carriage'); assert.equal(deckIndex.classAt(105, 105, false), 'foot'); assert.ok(deckIndex.onDeck(105, 105) && deckIndex.hasDecks);
});

test('streets with roads: covered ways emit no bands but keep their junction marks; the zebra, the rails and the lane ribbon stop at the carriageway polygons', () => {
  const ways = prepareWays([
    // The N–S tertiary with painted lanes and tram rails (covered), the E–W residential pieces (covered), a zebra across the north arm.
    { id: 1, tags: { highway: 'tertiary', 'cycleway:both': 'lane', sidewalk: 'both', embedded_rails: 'tram', lanes: '2' }, g: [[0, -50], [0, 0], [0, 50]] },
    { id: 2, tags: { highway: 'residential', sidewalk: 'both' }, g: [[-50, 0], [0, 0]] },
    { id: 3, tags: { highway: 'residential', sidewalk: 'both' }, g: [[0, 0], [50, 0]] },
    { id: 4, tags: { highway: 'footway', footway: 'crossing', crossing: 'zebra' }, g: [[-12, 20], [12, 20]] },
    // A footway along y = 30 over the pavements, crossing the north arm: its band is kept only off the foot polygons.
    { id: 5, tags: { highway: 'footway' }, g: [[-40, 30], [40, 30]] },
  ], p => ll(p as Vec2));
  const cell = cellOf(CROSS, '0_0', [1, 2, 3]), index = new RoadIndex([cell]);
  // `plain` is the band model with its priors (guessedPaint: the teeth it is compared on; off in the game since issue #63).
  const plain = buildStreets(ways, flat, { guessedPaint: true }), s = buildStreets(ways, flat, { roads: { index, covered: new Set(cell.coverWays) } });
  const c = s.stats.markings.clipped!;
  assert.equal(c.coveredWays, 3);
  // No bands from the covered ways: the asphalt is empty (the plain build fills the junction and the arms with it); the side streets give way with teeth.
  assert.equal(s.asphalt.indices.length, 0, 'no asphalt bands or junction fill');
  assert.equal(s.klinker.indices.length, 0, 'no klinker bands');
  assert.ok(plain.asphalt.indices.length > 0 && plain.stats.markings.teeth > 0);
  // Since 2026-10-16 surveyed ground draws no procedural paint (PAINT_ON_SURVEY; user: "maybe we just stop showing
  // dashes for now"): no paint at all on the survey; with it back on, the teeth and the zebra stay on the carriageway.
  if (!PAINT_ON_SURVEY) assert.equal(s.paint.indices.length, 0, 'no procedural paint on surveyed ground');
  else assert.ok(s.stats.markings.teeth > 0 && s.stats.markings.giveWays === 2, `teeth ${s.stats.markings.teeth} on ${s.stats.markings.giveWays} arms`);
  assert.equal(c.fills, 1, 'the junction fill is skipped: the node lies in a polygon');
  assert.equal(s.stats.corners, 0, 'no corner patches inside the polygons');
  // The zebra (way 4, dashes at y = 20): every dash on the carriageway polygon, none on the pavements.
  const zebra = centroids(s.paint).filter(q => Math.abs(q[1] - 20) < 1.6);
  if (PAINT_ON_SURVEY) assert.ok(zebra.length >= 6, `zebra dashes ${zebra.length}`);
  for (const q of zebra) assert.ok(Math.abs(q[0]) <= 4.3, `zebra dash on the pavement at x=${q[0].toFixed(2)}`);
  assert.ok(centroids(plain.paint).some(q => Math.abs(q[1] - 20) < 1.6 && Math.abs(q[0]) > 5), 'the band model ran the zebra onto the pavement');
  // Rails: on the N–S carriageway only (the polygon runs the whole way), none dropped there.
  assert.ok(s.tram.indices.length > 0 && c.rails === 0);
  // The painted lane ribbon: west lane drawn (pavement beyond), east lane dropped north of the junction where the fietspad polygon lies a metre outward.
  const red = centroids(s.cycle);
  assert.ok(red.some(q => q[0] < -3 && q[1] > 6), 'west lane ribbon drawn');
  assert.equal(red.filter(q => q[0] > 3 && q[1] > 6).length, 0, 'east lane ribbon dropped beside the fietspad');
  assert.ok(red.some(q => q[0] > 3 && q[1] < -6), 'east lane ribbon drawn south of the junction (pavement beyond)');
  for (const q of red) assert.ok(Math.abs(q[2] - ROAD_MARK_LIFT.lane) < 1e-6, 'lane ribbons at the roads-mode lift');
  assert.ok(ROAD_MARK_LIFT.lane > LIFT.cycleLane);
  // The footway along y = 30 lies on surveyed polygons for its whole length (pavements, carriageway, fietspad): no band at all.
  const foot = centroids(s.paving).filter(q => Math.abs(q[1] - 30) < 1.2);
  assert.equal(foot.length, 0, `footway band pieces left on the survey: ${JSON.stringify(foot.slice(0, 3))}`);
  assert.ok(centroids(plain.paving).some(q => Math.abs(q[1] - 30) < 1.2), 'the band model drew it');
  assert.ok(c.bandStations >= 80, `${c.bandStations} band stations dropped`);
});

test('streets with roads: crossCuts cut carriageway paint where another carriageway crosses without a shared node', () => {
  const ways = prepareWays([
    { id: 1, tags: { highway: 'tertiary', lanes: '2' }, g: [[0, -50], [0, 50]] },
    // Crosses the first at y = 20 without a node; both carry centre dashes.
    { id: 2, tags: { highway: 'tertiary', lanes: '2' }, g: [[-50, 20], [50, 20]] },
    // A parallel neighbour 4 m off never cuts.
    { id: 3, tags: { highway: 'residential' }, g: [[4.5, -50], [4.5, 50]] },
  ], p => ll(p as Vec2)) as LocalWay[];
  const nodes = junctionGeometry(ways), grid = carriageGrid(ways);
  const cuts1 = crossCuts(ways[0], nodes, stations(ways[0].points), grid);
  assert.ok(cuts1.length >= 5 && cuts1.length <= 10, `${cuts1.length} cut stations on way 1`);
  assert.ok(cuts1.every(([a, b]: [number, number]) => a >= 70 - 5 && b <= 70 + 5), 'the cuts lie around station 70 (y = 20)');
  assert.equal(crossCuts(ways[2], nodes, stations(ways[2].points), grid).filter(([a]: [number, number]) => a < 60 || a > 80).length, 0, 'the parallel way is not cut by way 1');
  const cell = cellOf([{ c: 'carriage', k: 'asphalt', ring: [[-60, -60], [60, -60], [60, 60], [-60, 60]] }]), index = new RoadIndex([cell]);
  // guessedPaint: the centre dashes are class priors (off in the game since issue #63); this tests how crossCuts cut them.
  const s = buildStreets(ways, flat, { roads: { index, covered: new Set() }, guessedPaint: true });
  // Way 1's centre dashes (x = 0); way 2's own run along y = 20 and are left out by the y test.
  const dashes = centroids(s.paint).filter(q => Math.abs(q[0]) < 0.3 && Math.abs(q[1] - 20) > 0.3);
  assert.ok((!PAINT_ON_SURVEY || dashes.length > 0) && dashes.every(q => Math.abs(q[1] - 20) > 4.4), 'no centre dash of way 1 within the crossing');
  assert.ok(s.stats.markings.clipped!.crossCuts > 0);
});

test('road surfaces: cover share, ring simplification and the line simplifier', () => {
  const inside = (x: number, y: number) => Math.abs(x) <= 4 && Math.abs(y) <= 50;
  assert.equal(coveredShare([[0, -40], [0, 40]], inside), 1);
  assert.ok(Math.abs(coveredShare([[0, 0], [0, 100]], inside) - 0.51) < 0.02);
  const ring = simplifyRing([[0, 0], [5, 0.02], [10, 0], [10, 5], [10.03, 10], [10, 10], [0, 10], [0, 0]], 0.1);
  assert.deepEqual(ring, [[0, 0], [10, 0], [10.03, 10], [0, 10]], 'the collinear-within-tolerance vertices go, the corners stay');
  assert.deepEqual(simplifyLine([[0, 0], [1, 0.01], [2, 0], [3, 1]], 0.05), [[0, 0], [2, 0], [3, 1]]);
});

// User 2026-10-16, Prinsengracht by the Pulitzer: "I don't think we need to draw parking spots". The small footway
// islands between parking bays draw as part of the street (the bays' mesh, road height, no kerbs).
test('parkingIslands: a small footway between two parking bays draws as street; a long pavement does not', () => {
  const sq = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const enc = (r: [number, number][]) => encodeLine([...r, r[0]]);
  const cell = { version: 1, key: '0_0', surfaces: [
    { k: 'klinker', c: 'parking', h: 0, r: [enc(sq(0, 0, 5, 2))] },
    { k: 'paving', c: 'foot', h: 0, r: [enc(sq(5, 0, 6.5, 2))] },
    { k: 'klinker', c: 'parking', h: 0, r: [enc(sq(6.5, 0, 11.5, 2))] },
    { k: 'paving', c: 'foot', h: 0, r: [enc(sq(0, 2, 60, 5))] },
  ], kerbs: [], coverWays: [] } as any;
  const index = new RoadIndex([cell]);
  assert.equal(index.parkingIslands(), 1);
  assert.equal(index.classAt(5.75, 1), 'parking');
  assert.equal(index.meshAt(5.75, 1), 'klinker');
  assert.equal(index.classAt(30, 3.5), 'foot');
});

test('roads R1 triangles: kerb stations follow the relief, coarse relief caps the drape, posts stay off the planted berms', () => {
  // A graded street's 46 m kerb is its own two corners split at DRAPE_MAX_EDGE_M; a 0.3 m hump gets stations no closer than minStep.
  const run: Vec2[] = [[4, 4], [50, 4]];
  assert.equal(densifyOnRelief(run, flat, 0.02, 2, 24).length, 3);
  const hump = (x: number) => 0.3 * Math.max(0, 1 - Math.abs(x - 27) / 6);
  const humped = densifyOnRelief(run, (x) => hump(x), 0.02, 2, 24);
  assert.ok(humped.length > 4, `hump stations ${humped.length}`);
  for (let i = 1; i < humped.length; i++) assert.ok(humped[i][0] - humped[i - 1][0] >= 2 - 1e-9 || humped[i][0] === 50, 'no station closer than minStep');
  // A 40 × 0.5 m sliver on a 4 m-period ripple: the area floor stops the splits a data step cannot resolve.
  const coords = [0, 0, 40, 0, 40, 0.5, 0, 0.5], tris = [0, 1, 2, 0, 2, 3];
  const ripple = (x: number, y: number) => 0.2 * Math.sin(x * Math.PI / 2) + 0 * y;
  const fine = emptyMesh(), capped = emptyMesh();
  drapeAdaptive(fine, coords, tris, ripple, 0, 24, 0.05, 4);
  drapeAdaptive(capped, coords, tris, ripple, 0, 24, 0.05, 4, 0.05, 8);
  assert.ok(capped.indices.length < fine.indices.length, `capped ${capped.indices.length / 3} < ${fine.indices.length / 3}`);
  const byLength = emptyMesh(); drapeAdaptive(byLength, coords, tris, flat, 0, 24, 0.05, 4);
  assert.equal(capped.indices.length, byLength.indices.length, 'split by maxEdge alone');
  // A long triangle over a steep bend on coarse relief: the area floor kept it whole, up to 0.2 m under the strip beside it
  // (sky over the kerb at the Erasmusgracht, 52.37512, 4.84325). With a miss edge it is halved until it lies on the bend.
  const bend = (x: number) => Math.max(0, x - 17) * 0.1, gated = emptyMesh(), lying = emptyMesh();
  drapeAdaptive(gated, coords, tris, bend, 0, 24, 0.05, 4, 0.05, 8);
  drapeAdaptive(lying, coords, tris, bend, 0, 24, 0.05, 4, 0.05, 8, Infinity, undefined, undefined, 0.75);
  const worst = (m: MeshArrays) => Math.max(...centroids(m).map(([x, , z]) => Math.abs(z - bend(x))));
  assert.ok(worst(gated) > 0.1, `gated ${worst(gated)}`);
  assert.ok(worst(lying) <= 0.05, `lying ${worst(lying)}`);
  // Posts along the pavement's kerb, not along the berm's: a street between a footway (y > 4) and a berm (y < -4).
  const polys: Poly[] = [
    { c: 'carriage', k: 'asphalt', ring: [[0, -4], [40, -4], [40, 4], [0, 4]] },
    { c: 'foot', k: 'paving', ring: [[0, 4], [40, 4], [40, 8], [0, 8]] },
    { c: 'berm', k: 'grass', ring: [[0, -8], [40, -8], [40, -4], [0, -4]] },
  ];
  const cell = cellOf(polys), built = buildRoadSurfaces(cell, new RoadIndex([cell]), { ...input, canalSide: () => true });
  assert.ok(built.stats.kerbs === 2 && built.stats.bollards > 0, `kerbs ${built.stats.kerbs}, bollards ${built.stats.bollards}`);
  const bp = built.layers.bollard!.positions;
  for (let i = 1; i < bp.length; i += 3) assert.ok(bp[i] > 0, `post at y ${bp[i]} by the berm`);
});

test('wetGround: a ground polygon over water at street height is a deck for the water mask; a canal-level one and a quay sliver are not', async () => {
  const { wetGroundRings } = await import('./wetGround');
  const surf = (c: RoadClass, ring: Vec2[]) => ({ k: 'klinker' as RoadMesh, c, h: 0, r: [encodeLine(ring)] });
  const sq = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // Water: the canal x ∈ [0, 30]. A plein over it (x 5..25), its fietspad beside it (x 25..27, too narrow for the inset),
  // a quay road whose edge overlaps the water by a metre (x -10..1), and a slab over open canal at canal level.
  const wet = (x: number) => x >= 0 && x <= 30;
  const plein = surf('carriage', sq(5, 0, 25, 20)), path = surf('cycle', sq(25, 0, 27, 20)), quay = surf('carriage', sq(-10, 0, 1, 20)), low = surf('carriage', sq(5, 40, 25, 60));
  const ground = (_x: number, y: number) => (y >= 40 ? -1.0 : 0.9);
  const rings = wetGroundRings([plein, path, quay, low], { wet: x => wet(x), ground, waterZ: () => -1.77 });
  const has = (x: number, y: number) => rings.some(r => r.some(p => p[0] === x && p[1] === y));
  assert.ok(has(5, 0) && has(25, 20), 'the plein over the canal');
  assert.ok(has(27, 0), 'its narrow fietspad beside it');
  assert.ok(!has(-10, 0), 'the quay sliver stays cut');
  assert.ok(!has(5, 40), 'canal-level ground stays cut');
  assert.equal(wetGroundRings([plein], { wet: () => false, ground, waterZ: () => -1.77 }).length, 0, 'no water, nothing');
});

test('cycle through: the fietspad red crosses a junction mouth the survey calls rijbaan, straight and short only', () => {
  // A main road (x -4..4), the fietspad east of it (x 4..6) broken by a side street's mouth (y -h..h, the rijbaan).
  const mouth = (h: number): Poly[] => [
    { c: 'carriage', k: 'asphalt', ring: [[-4, -60], [4, -60], [4, 60], [-4, 60]] },
    { c: 'cycle', k: 'cycle', ring: [[4, -60], [6, -60], [6, -h], [4, -h]] },
    { c: 'cycle', k: 'cycle', ring: [[4, h], [6, h], [6, 60], [4, 60]] },
    { c: 'carriage', k: 'asphalt', ring: [[4, -h], [50, -h], [50, h], [4, h]] },
  ];
  const run = (polys: Poly[], g: Vec2[]) => {
    const index = new RoadIndex([cellOf(polys)]);
    const ways = prepareWays([{ id: 1, tags: { highway: 'cycleway', oneway: 'yes' }, g }], ll);
    const m = emptyMesh();
    return { m, index, stats: cycleThrough(m, ways, () => true, index, flat) };
  };
  const straight = run(mouth(5), [[5, -50], [5, 50]]);
  assert.equal(straight.stats.drawn, 1, JSON.stringify(straight.stats));
  assert.ok(Math.abs(straight.stats.metres - 10) < 1.1, `run ${straight.stats.metres} m`);
  const cs = centroids(straight.m);
  assert.ok(cs.length > 0 && cs.every(([x, y, z]) => straight.index.classAt(x, y) === 'carriage' && x > 3 && x < 7 && Math.abs(y) <= 5.6 && Math.abs(z - ROAD_MARK_LIFT.lane) < 1e-9), 'the band lies on the mouth, at the lane lift');
  // Too long a run is a street of its own, not a mouth.
  assert.deepEqual(run(mouth(15), [[5, -50], [5, 50]]).stats.skipped.long, 1);
  // A cycleway turning into the side street is not a crossing of it.
  assert.equal(run(mouth(5), [[5, -50], [5, 0], [40, 0]]).stats.drawn, 0);
  // No fietspad beyond the mouth (the way runs out onto the road): nothing drawn.
  const open = run(mouth(5).slice(0, 2).concat([{ c: 'carriage', k: 'asphalt', ring: [[4, -5], [50, -5], [50, 60], [4, 60]] }]), [[5, -50], [5, 20]]);
  assert.equal(open.stats.drawn, 0);
  // Round 2, Witte de Withstraat × Van Kinsbergenstraat: 3 m of raised berm either side of the mouth's rijbaan. The band
  // runs over them at the sidewalk top; a longer berm (a planted strip, not a mouth) still stops it.
  const bermMouth = (b: number): Poly[] => [
    { c: 'carriage', k: 'asphalt', ring: [[-4, -60], [4, -60], [4, 60], [-4, 60]] },
    { c: 'cycle', k: 'cycle', ring: [[4, -60], [6, -60], [6, -5 - b], [4, -5 - b]] },
    { c: 'berm', k: 'paving', ring: [[4, -5 - b], [6, -5 - b], [6, -5], [4, -5]] },
    { c: 'carriage', k: 'asphalt', ring: [[4, -5], [50, -5], [50, 5], [4, 5]] },
    { c: 'berm', k: 'paving', ring: [[4, 5], [6, 5], [6, 5 + b], [4, 5 + b]] },
    { c: 'cycle', k: 'cycle', ring: [[4, 5 + b], [6, 5 + b], [6, 60], [4, 60]] },
  ];
  const overBerm = run(bermMouth(3), [[5, -50], [5, 50]]);
  assert.equal(overBerm.stats.drawn, 1, JSON.stringify(overBerm.stats));
  const raised = centroids(overBerm.m).filter(([x, y]) => overBerm.index.classAt(x, y) === 'berm');
  assert.ok(raised.length > 0 && raised.every(([, , z]) => Math.abs(z - (ROAD_MARK_LIFT.lane + SIDEWALK_TOP - LIFT.carriageway)) < 1e-9), 'the band lies on the berms at the sidewalk top');
  assert.equal(run(bermMouth(8), [[5, -50], [5, 50]]).stats.drawn, 0, 'an 8 m planted strip is not a mouth');
});

test('road look: the options keep the asphalt hue, open a wide level gap, and courtyard green is muted', () => {
  const street = groundPalette(GROUND_LOOK_DEFAULT).street, asphalt = street.asphalt.base;
  const gaps: number[] = [];
  for (const id of Object.keys(ROAD_LOOK_OPTIONS) as RoadLookId[]) {
    const t = roadLookTones(street, id), L = ROAD_LOOK_OPTIONS[id].asphaltLuma;
    assert.ok(Math.abs(luma709(t.asphalt) - L) < 1, `${id} asphalt ${t.asphalt} at luma ${L}`);
    assert.ok(Math.abs(t.asphalt[0] / t.asphalt[2] - asphalt[0] / asphalt[2]) < 0.03, 'hue kept');
    // The klinker carriageway sits on the road level, nearer the asphalt than the pavement.
    assert.ok(luma709(t.klinker) - L < (luma709(t.pavement) - L) / 3, `${id} klinker ${t.klinker}`);
    // Rails and the kerb's shadow read as dark lines on the dark carriageway (not light: issue #52).
    assert.ok(L - luma709(t.rail) >= 30 && L - luma709(t.kerbShadow) >= 30, `${id} rail ${t.rail} shadow ${t.kerbShadow}`);
    const tint = kerbShadowTint(groundPalette(GROUND_LOOK_DEFAULT), id), kerb = [1, 3, 5].map(i => parseInt(street.kerb.slice(i, i + 2), 16));
    assert.ok(Math.abs(luma709(tint.map((v, c) => v * kerb[c])) - luma709(t.kerbShadow)) < 3, `${id} tint ${tint}`);
    gaps.push(luma709(t.pavement) - L);
  }
  // Palette gaps at least 60 (rendered pavement sits ~20 under its palette luma; the target is a rendered 40) and apart.
  assert.ok(gaps.every(g => g >= 60), `gaps ${gaps}`);
  assert.ok(gaps[1] - gaps[0] >= 20 && gaps[2] - gaps[1] >= 15, `gaps ${gaps}`);
  assert.deepEqual(roadLookTones(street, null).asphalt, [...asphalt], 'no option: the palette');
  const lawn = [110, 154, 74], g = gardenTone(lawn);
  assert.ok(Math.abs(luma709(g) - (luma709(lawn) - 15)) < 1, `garden ${g}`);
  const chroma = (c: readonly number[]) => Math.max(...c) - Math.min(...c);
  assert.ok(chroma(g) < 0.7 * chroma(lawn), `garden chroma ${chroma(g)} against ${chroma(lawn)}`);
});

test('path join discs: none where the disc, not only its node, reaches over a survey polygon (Arcam steps, 2026-10-30)', () => {
  const index = new RoadIndex([cellOf([{ c: 'foot', k: 'paving', ring: [[2, -10], [10, -10], [10, 10], [2, 10]] }])]);
  assert.equal(discOnSurvey([0, 0], 1.6, index, false), false, 'a disc 0.4 m short of the voetpad');
  assert.equal(discOnSurvey([1, 0], 1.6, index, false), true, 'its rim over the voetpad, the node off it');
});

// #129 hand-back 17: the way-deck planning builds its RoadIndex a step per task (RoadIndex.paced); same index.
test('RoadIndex.paced: the same polygons in the same order as the one-task build (a real 3x3, within box)', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const dir = 'public/data/extracts/amsterdam/roads-v1/cells';
  const cellAt = (k: string): RoadCell | null => existsSync(`${dir}/${k}.json.gz`) ? JSON.parse(gunzipSync(readFileSync(`${dir}/${k}.json.gz`)).toString()) as RoadCell : null;
  const around = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => cellAt(`${dx}_${dy}`)));
  if (!around.some(c => c?.surfaces.length)) return;
  for (const within of [undefined, [-300, -300, 300, 300] as [number, number, number, number]]) {
    const one = new RoadIndex([null, ...around], within);
    assert.ok(one.size > 0, 'the 3x3 has road polygons');
    let yields = 0;
    const paced = await RoadIndex.paced([null, ...around], within, async () => { yields++; });
    assert.ok(yields > 0, 'built in more than one step');
    assert.equal(paced.size, one.size);
    assert.equal(paced.own, one.own);
    for (let k = 0; k < one.size; k++) assert.equal(paced.records[k], one.records[k], `record ${k}`);
    const b = one.bounds();
    if (!b) continue;
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
      const x: number = b[0] + (b[2] - b[0]) * i / 40, y: number = b[1] + (b[3] - b[1]) * j / 40;
      assert.equal(paced.find(x, y), one.find(x, y));
      assert.deepEqual(paced.findAll(x, y), one.findAll(x, y));
    }
  }
});

test('road surfaces: a big asphalt square is a carriageway filed as terrain and draws asphalt; a small one stays pavement grey (feedback a5806a8e)', () => {
  const rect = (x: number, y: number, w: number, h: number): Vec2[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  assert.ok(Math.abs(ringAreaM2(rect(0, 0, 40, 30)) - 1200) < 1e-9);
  const polys: Poly[] = [
    { c: 'square', k: 'asphalt', ring: rect(0, 0, 40, 30) },           // 1,200 m2: the A10 slip road kind
    { c: 'square', k: 'asphalt', ring: rect(100, 0, 10, 10) },         // 100 m2: a pavement-level asphalt patch
    { c: 'square', k: 'paving', ring: rect(200, 0, 40, 30) },          // big, but paving: unchanged
    { c: 'island', k: 'asphalt', ring: rect(300, 0, 40, 30) },         // big island: unchanged (raised paving, issue #52)
  ];
  assert.ok(ringAreaM2(polys[0].ring) >= ASPHALT_SQUARE_MIN_M2 && ringAreaM2(polys[1].ring) < ASPHALT_SQUARE_MIN_M2);
  const cell = cellOf(polys), { layers } = buildRoadSurfaces(cell, new RoadIndex([cell]), input);
  const inside = (m: MeshArrays | undefined, x0: number, x1: number) => centroids(m ?? emptyMesh()).filter(c => c[0] >= x0 && c[0] <= x1).length;
  assert.ok(inside(layers.asphalt, 0, 40) > 0 && inside(layers.paving, 0, 40) === 0, 'the 1,200 m2 square draws asphalt');
  assert.ok(inside(layers.paving, 100, 110) > 0 && inside(layers.asphalt, 100, 110) === 0, 'the 100 m2 square stays paving');
  assert.ok(inside(layers.paving, 200, 240) > 0, 'a big paving square stays paving');
  assert.ok(inside(layers.paving, 300, 340) > 0 && inside(layers.asphalt, 300, 340) === 0, 'a big island stays paving');
  for (const c of centroids(layers.asphalt!).filter(c => c[0] <= 40)) assert.ok(Math.abs(c[2] - SIDEWALK_TOP) < 1e-6, 'the square keeps its own lift');
});

test('at a deck over dry land the ground is cut less fine: roads at its end, pavements all along it, squares close to its end', () => {
  // A deck from x = 0 to 80, 8 m wide.
  const at = [-10, 0, 20, 40, 60, 80, 90], line = (v: (x: number) => number) => Float64Array.from(at, v);
  const zones = calmZones([{ profile: { x: line(x => x), y: line(() => 0), s: line(x => x), halfWidth: line(() => 4), deck: [0, 80] } }])!;
  const calm = (x: number, y: number) => [zones.road(x, y), zones.walk(x, y), zones.square(x, y)];
  assert.deepEqual(calm(5, 0.2), [true, true, true]);
  assert.deepEqual(calm(12, 0.2), [true, true, false]);
  assert.deepEqual(calm(40, 0.2), [false, true, false]);
  assert.deepEqual(calm(40, 6.2), [false, true, false], 'the pavement beside the deck');
  assert.deepEqual(calm(5, 6.2), [false, true, false], 'the slope beside its end stays fine for roads and squares');
  assert.deepEqual(calm(40, 9.2), [false, false, false]);
  assert.equal(calmZones([]), null);
  // A 6 m piece over a bend: a road there is cut (edges over 4 m), a pavement is not (under 8 m).
  const coords = [0, 0, 6, 0, 0, 2], bend = (x: number) => Math.max(0, x - 3) * 0.3, road = emptyMesh(), walk = emptyMesh();
  drapeAdaptive(road, coords, [0, 1, 2], bend, 0, 24, 0.05, 24, 0.05, 0, Infinity, undefined, undefined, 0.75, zones.road);
  drapeAdaptive(walk, coords, [0, 1, 2], bend, 0, 24, 0.05, 24, 0.05, 0, Infinity, undefined, undefined, 0.75, zones.walk, DRAPE_CALM_WALK_EDGE_M);
  assert.ok(road.indices.length > 3, 'the road is cut');
  assert.equal(walk.indices.length, 3, 'the pavement is not');
});

// Ride note 365ab938, Prinseneiland (52.38516, 4.88652): the open map's street line ran 2.8 m beside the surveyed street, on
// its pavement, and the line's own pavement came out past the survey as a second path into a workshop's wall.
test('a street line that runs on the survey draws no guessed pavement beside it; a mapped one, or one off the survey, stays', () => {
  const survey: Poly[] = [{ c: 'carriage', k: 'klinker', ring: [[1, -45], [5, -45], [5, 45], [1, 45]] }, { c: 'foot', k: 'paving', ring: [[-2, -45], [1, -45], [1, 45], [-2, 45]] }];
  const paving = (polys: Poly[], tags = {}) => centroids(buildStreets(prepareWays([{ id: 1, tags: { highway: 'residential', ...tags }, g: [[0, -40], [0, 40]] }], p => ll(p as Vec2)) as LocalWay[], flat, { roads: { index: new RoadIndex([cellOf(polys)]), covered: new Set() } }).paving).length;
  assert.equal(paving(survey), 0);
  assert.ok(paving(survey, { sidewalk: 'both' }) > 0);
  assert.ok(paving(survey.map(p => ({ ...p, ring: p.ring.map(([x, y]) => [x + 60, y] as Vec2) }))) > 0);
});

// Ride notes 76b10d46 and 8dcca1ef, the cycle bridge at the Eenhoornsluis (52.382463, 4.889924): the survey cuts it into
// pieces, and the one wholly under the Haarlemmer Houttuinen was drawn on that road's deck, 3.6 m up.
test('a piece of a low bridge wholly under a high one takes the level of the path it is part of', () => {
  const path: Poly[] = [{ c: 'cycle', k: 'cycle', h: 1, ring: [[0, 0], [3, 0], [3, 30], [0, 30]] }, { c: 'cycle', k: 'cycle', h: 1, ring: [[0, 30], [3, 30], [3, 36], [0, 36]] }];
  const heights = (polys: Poly[]) => {
    const cell = cellOf(polys);
    // The high deck lies over everything past y = 29: only a polygon that also runs out from under it tells it is not on it.
    const deckHeightFor = (at: readonly number[]) => (Math.min(...at.filter((_, i) => i % 2)) < 20 ? flat : null);
    const { layers } = buildRoadSurfaces(cell, new RoadIndex([cell]), { ...input, deckWeight: () => 1, deckHeight: (_x: number, y: number) => (y > 29 ? 4 : 0), deckHeightFor });
    return centroids(layers.cycle!).filter(c => c[1] > 31).map(c => c[2]);
  };
  assert.ok(heights(path).length > 0 && heights(path).every(z => z < 0.5));
  assert.ok(heights([path[1]]).every(z => z > 3.5), 'alone it lies on the deck above');
  assert.ok(heights([path[0], { ...path[1], c: 'foot', k: 'paving' }, { ...path[1], ring: path[1].ring.map(([x, y]) => [x + 10, y] as Vec2) }]).every(z => z > 3.5), 'another path beside it says nothing');
});

test('a kerb that goes on to a viaduct and off it again is cut there, not for a station or two', () => {
  assert.deepEqual(deckStretches(10, [4, 5, 6]), [[0, 3], [3, 6], [6, 10]]);
  assert.deepEqual(deckStretches(5, [1, 2, 3]), [[0, 3], [3, 5]]);
  assert.deepEqual(deckStretches(10, [4, 5]), [[0, 10]]);
  assert.deepEqual(deckStretches(4, []), [[0, 4]]);
});
