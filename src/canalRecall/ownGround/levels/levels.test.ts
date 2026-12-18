// levels.ts (levels step 1, lane levels-step1-20261218): OSM level, BGT cross-check, crossings, structure kind, exceptions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseStructure, exceptions, findCrossings, judgeCrossing, osmLevel, stationVerdict, SurfaceIndex, wayClass, wayLevels, type BgtSurface, type LevelWay, type Sign, type Vec2 } from './levels.ts';

const box = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const surf = (id: string, h: number, rings: Vec2[][], deck = false, kind?: string): BgtSurface => ({ id, h, deck, kind, rings });
const way = (id: number, tags: Record<string, string>, points: Vec2[]): LevelWay => ({ id, tags, points });

test('osm level: bridge ≥ 1, tunnel ≤ −1 whatever the layer; layer orders; covered kept and reported', () => {
  assert.equal(osmLevel({ bridge: 'yes' }).level, 1);
  assert.equal(osmLevel({ bridge: 'viaduct', layer: '2' }).level, 2);
  assert.equal(osmLevel({ bridge: 'yes', layer: '-1' }).level, 1);
  assert.equal(osmLevel({ tunnel: 'yes' }).level, -1);
  assert.equal(osmLevel({ tunnel: 'yes', layer: '-2' }).level, -2);
  assert.equal(osmLevel({ tunnel: 'yes', layer: '1' }).level, -1);
  assert.equal(osmLevel({ location: 'underground' }).level, -1);
  assert.equal(osmLevel({ layer: '1' }).level, 0);
  assert.equal(osmLevel({ layer: '1' }).rank, 1);
  assert.equal(osmLevel({ bridge: 'yes', layer: '2' }).rank, 2);
  assert.equal(osmLevel({ bridge: 'no', tunnel: 'no' }).level, 0);
  const c = osmLevel({ covered: 'yes' });
  assert.equal(c.level, 0); assert.equal(c.covered, true);
  assert.equal(osmLevel({ bridge: 'yes', 'bridge:structure': 'truss' }).structure, 'truss');
});

test('way class: highway, path, rail; platforms and areas are not ordered', () => {
  assert.equal(wayClass({ highway: 'secondary' }), 'highway');
  assert.equal(wayClass({ highway: 'cycleway' }), 'path');
  assert.equal(wayClass({ railway: 'subway' }), 'rail');
  assert.equal(wayClass({ highway: 'platform' }), null);
  assert.equal(wayClass({ highway: 'pedestrian', area: 'yes' }), null);
});

test('station verdict: a stack agrees with either member; one sign only disagrees; nothing is silent', () => {
  assert.equal(stationVerdict(1, new Set<Sign>([0, 1])), 'agree');
  assert.equal(stationVerdict(0, new Set<Sign>([0, 1])), 'agree');
  assert.equal(stationVerdict(1, new Set<Sign>([0])), 'disagree');
  assert.equal(stationVerdict(0, new Set<Sign>()), 'silent');
  // A closed tunnel under a street: BGT has only the street.
  assert.equal(stationVerdict(-1, new Set<Sign>([0])), 'silent');
  assert.equal(stationVerdict(-1, new Set<Sign>([1])), 'disagree');
  assert.equal(stationVerdict(-1, new Set<Sign>([0, -1])), 'agree');
});

test('surfaces: a deck (dek) is up at any h; piers and abutments say nothing; holes respected', () => {
  const idx = new SurfaceIndex([
    surf('street', 0, [box(0, 0, 100, 10)]),
    surf('deck', 1, [box(40, -20, 60, 30)], true, 'dek'),
    surf('pier', 0, [box(45, 2, 47, 4)], true, 'pijler'),
    surf('holed', 0, [box(200, 0, 220, 20), box(205, 5, 215, 15)]),
  ]);
  assert.deepEqual([...idx.signsAt([10, 5])], [0]);
  assert.deepEqual([...idx.signsAt([46, 3])].sort(), [0, 1]);
  assert.deepEqual([...idx.signsAt([210, 10])], []);
  assert.deepEqual([...idx.signsAt([202, 10])], [0]);
});

test('way levels: a bridge over a street stacks and agrees; a bridge on ground only disagrees, in sections', () => {
  const idx = new SurfaceIndex([surf('street', 0, [box(0, 0, 100, 10)]), surf('deck', 1, [box(40, -20, 60, 30)], true, 'dek'), surf('ground', 0, [box(-10, 100, 200, 110)])]);
  const signs = (p: Vec2) => idx.signsAt(p);
  const over = wayLevels(way(1, { highway: 'secondary', bridge: 'yes' }, [[50, -18], [50, 28]]), signs)!;
  assert.equal(over.verdict, 'agree');
  const flat = wayLevels(way(2, { highway: 'footway', bridge: 'yes' }, [[0, 105], [100, 105]]), signs)!;
  assert.equal(flat.verdict, 'disagree');
  assert.equal(flat.sections.length, 1);
  assert.equal(flat.sections[0].bgtSign, 0);
  const none = wayLevels(way(3, { highway: 'residential' }, [[0, 500], [100, 500]]), signs)!;
  assert.equal(none.verdict, 'silent');
  const ex = exceptions([over, flat, none]);
  assert.equal(ex.length, 1);
  assert.equal(ex[0].kind, 'osm-up-bgt-ground');
});

test('crossings: by tags; by a BGT raised polygon over a ground one with no bridge tag; at grade untagged; shared node none', () => {
  // A street east–west on h 0; a road north–south on a deck over it (no bridge tag), ground beyond the deck's ends.
  const idx = new SurfaceIndex([
    surf('street', 0, [box(-100, -8, 100, 8)]),
    surf('deck', 1, [box(-6, -30, 6, 30)]),
    surf('north', 0, [box(-6, 30, 6, 80)]), surf('south', 0, [box(-6, -80, 6, -30)]),
  ]);
  const signs = (p: Vec2) => idx.signsAt(p);
  const street = way(1, { highway: 'motorway' }, [[-100, 0], [100, 0]]);
  const over = way(2, { highway: 'secondary' }, [[0, -80], [0, 80]]);
  const tagged = way(3, { highway: 'cycleway', bridge: 'yes' }, [[-50, -20], [-50, 20]]);
  const grade = way(4, { highway: 'footway' }, [[80, -60], [80, 60]]);
  const joined = way(5, { highway: 'service' }, [[-100, 0], [-100, 40]]);
  const layered = way(6, { railway: 'rail', layer: '1' }, [[60, -60], [60, 60]]);
  const cs = findCrossings([street, over, tagged, grade, joined, layered], signs);
  const byPair = new Map(cs.map(c => [`${c.a}-${c.b}`, c]));
  assert.equal(byPair.get('1-2')?.source, 'bgt');
  assert.equal(byPair.get('1-2')?.upper, 2);
  assert.equal(byPair.get('1-3')?.source, 'osm');
  assert.equal(byPair.get('1-3')?.upper, 3);
  // At grade with no shared node (plan section 13): kept as an untagged pair, never silently flat; with no ground probe unexplained.
  assert.equal(byPair.get('1-4')?.source, 'untagged');
  assert.equal(byPair.get('1-4')?.upper, null);
  assert.equal(findCrossings([street, grade], signs, { groundAt: () => 1 })[0]?.rule, 'same-level');
  // At grade on a slope: the approaches 1.5 m apart, but the DSM lies on the ground at the crossing; a thing standing 2 m over it stays unexplained.
  const slope = (p: Vec2) => Math.abs(p[0] - 80) >= 2 ? 0 : Math.abs(p[1]) > 2 ? 1.5 : 0.75;
  assert.equal(findCrossings([street, grade], signs, { groundAt: slope, dsmAt: p => slope(p) })[0]?.rule, 'same-level');
  assert.notEqual(findCrossings([street, grade], signs, { groundAt: slope, dsmAt: () => 3 })[0]?.rule, 'same-level');
  assert.equal(byPair.has('1-5'), false);
  // layer=1 with no bridge tag: ranked over the street (OSM's stacking order), though its level is the ground.
  assert.equal(byPair.get('1-6')?.upper, 6);
  assert.equal(byPair.get('1-2')?.angleDeg, 90);
});

test('structure kind (plan section 11): record, portal, motorway deck, roofed rail over a street, viaduct, slab', () => {
  const base = { upperStructures: [], tracks: 1, upperClass: 'rail' as const, lowerClass: 'highway' as const, lowerHighway: 'residential', widthAcrossM: 12, spanM: 20, embankmentM: null };
  assert.equal(chooseStructure(base).kind, 'slab-abutments');
  assert.equal(chooseStructure({ ...base, override: 'masonry-arches' }).kind, 'masonry-arches');
  assert.equal(chooseStructure({ ...base, override: 'steel-truss' }).kind, 'steel-truss');
  // A truss tag alone does not make a truss: only a record does.
  assert.equal(chooseStructure({ ...base, upperStructures: ['truss'] }).kind, 'slab-abutments');
  assert.equal(chooseStructure({ ...base, tracks: 4 }).kind, 'roofed-passage');
  assert.equal(chooseStructure({ ...base, widthAcrossM: 25 }).kind, 'roofed-passage');
  assert.equal(chooseStructure({ ...base, tracks: 4, lowerClass: 'rail' }).kind, 'slab-abutments');
  // A road deck is never a roofed passage, however wide.
  assert.equal(chooseStructure({ ...base, upperClass: 'highway', widthAcrossM: 40 }).kind, 'slab-abutments');
  assert.equal(chooseStructure({ ...base, spanM: 12, embankmentM: 3 }).kind, 'embankment-portal');
  assert.equal(chooseStructure({ ...base, tracks: 6, spanM: 10, embankmentM: 4.5 }).kind, 'embankment-portal');
  assert.equal(chooseStructure({ ...base, spanM: 90 }).kind, 'viaduct-piers');
});

test('pin: place 08, the Ringweg-West fly-over (motorway_link deck 29 m wide over the A10) is a motorway deck, not a roofed passage', () => {
  const fly = { upperStructures: [], tracks: 0, upperClass: 'highway' as const, lowerClass: 'highway' as const, upperHighway: 'motorway_link', lowerHighway: 'motorway', widthAcrossM: 29, spanM: 126.5, embankmentM: null };
  assert.deepEqual(chooseStructure(fly), { kind: 'viaduct-piers', rule: 'motorway deck, span 127 m' });
  // The Overschiestraat: the A10 over a street, 71 m across it.
  assert.equal(chooseStructure({ ...fly, upperHighway: 'motorway', lowerHighway: 'residential', widthAcrossM: 71, spanM: 30 }).kind, 'slab-abutments');
  // Rail over a motorway is not a roofed passage either.
  assert.equal(chooseStructure({ ...fly, upperClass: 'rail', upperHighway: undefined, tracks: 6, spanM: 30 }).kind, 'slab-abutments');
});

test('stack order: raised over ground, tunnel below then layer, approaches, DSM, else unordered', () => {
  const stack = new SurfaceIndex([surf('ground', 0, [box(-100, -100, 100, 100)]), surf('raised', 1, [box(-100, -100, 100, 100)])]);
  const signs = (p: Vec2) => stack.signsAt(p);
  const A = way(1, { highway: 'secondary' }, [[-60, 0], [60, 0]]), B = way(2, { highway: 'secondary' }, [[0, -60], [0, 60]]);
  // Both ways read the stack everywhere: test 1 cannot decide.
  assert.equal(judgeCrossing(A, B, 0, 0, [0, 0], signs)?.rule, null);
  assert.equal(judgeCrossing(way(1, { highway: 'footway', tunnel: 'yes', layer: '1' }, A.points as Vec2[]), B, 0, 0, [0, 0], signs)?.lower, 1);
  assert.equal(judgeCrossing(way(1, { highway: 'footway', layer: '1' }, A.points as Vec2[]), B, 0, 0, [0, 0], signs)?.rule, 'tunnel-layer');
  const groundAt = (p: Vec2) => (Math.abs(p[1]) > Math.abs(p[0]) ? 5 : 1);
  const byApproach = judgeCrossing(A, B, 0, 0, [0, 0], signs, { groundAt });
  assert.equal(byApproach?.rule, 'approach'); assert.equal(byApproach?.upper, 2);
  const flat = (p: Vec2) => (Math.abs(p[1]) > Math.abs(p[0]) ? 2 : 1);
  const byDsm = judgeCrossing(A, B, 0, 0, [0, 0], signs, { groundAt: flat, dsmAt: () => 1.2 });
  assert.equal(byDsm?.rule, 'dsm'); assert.equal(byDsm?.upper, 1);
  assert.equal(judgeCrossing(A, B, 0, 0, [0, 0], signs, { groundAt: flat, dsmAt: () => 9 })?.upper, null);
});

test('same level before the order rule: two bridge members on one raised surface, or alongside at the same approach height, are one deck', () => {
  const stack = new SurfaceIndex([surf('ground', 0, [box(-100, -100, 100, 100)]), surf('raised', 1, [box(-100, -100, 100, 100)])]);
  const signs = (p: Vec2) => stack.signsAt(p);
  const raisedAt = (p: Vec2) => stack.at(p).filter(s => s.h > 0).map(s => s.id);
  const A = way(1, { highway: 'motorway', bridge: 'yes' }, [[-60, 0], [60, 0]]), B = way(2, { highway: 'motorway_link', bridge: 'yes' }, [[0, -60], [0, 60]]);
  assert.equal(judgeCrossing(A, B, 0, 0, [0, 0], signs, { raisedAt })?.rule, 'same-level');
  // Without the surface probe: a slip 20° off its carriageway at the same approach height.
  const slip = way(2, { highway: 'motorway_link', bridge: 'yes' }, [[-60, -21.8], [60, 21.8]]);
  assert.equal(judgeCrossing(A, slip, 0, 0, [0, 0], signs, { groundAt: () => 3 })?.rule, 'same-level');
  // Square across at the same height is not alongside; one member not a bridge is not tested.
  assert.notEqual(judgeCrossing(A, B, 0, 0, [0, 0], signs, { groundAt: () => 3 })?.rule, 'same-level');
  assert.notEqual(judgeCrossing(way(1, { highway: 'motorway' }, A.points as Vec2[]), B, 0, 0, [0, 0], signs, { raisedAt })?.rule, 'same-level');
});
