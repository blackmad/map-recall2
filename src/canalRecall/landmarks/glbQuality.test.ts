import assert from 'node:assert/strict';
import test from 'node:test';
import {Accessor, Document} from '@gltf-transform/core';
import {soupFromDocument} from '../../../scripts/audit-glb-quality';
import { findBlankWalls,analyseSoup, materialSlotCoverage, SLOT_COVERAGE_GATE} from './glbQuality';

type Quad = [number, number, number][];

/** Axis-aligned box as 6 quads (12 triangles), outward CCW; `omit` removes faces by name. */
function boxQuads(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, omit: string[] = []): Record<string, Quad> {
  const f: Record<string, Quad> = {
    top: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    bottom: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    south: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    north: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    east: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    west: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
  };
  for (const o of omit) delete f[o];
  return f;
}

/** Build a GLB document from quad lists via the same path the CLI uses. */
function soup(...quadSets: Record<string, Quad>[]) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const set of quadSets) for (const q of Object.values(set)) {
    const b = pos.length / 3;
    for (const p of q) pos.push(...p);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const doc = new Document();
  const buf = doc.createBuffer();
  const position = doc.createAccessor().setType(Accessor.Type.VEC3).setArray(new Float32Array(pos)).setBuffer(buf);
  const indices = doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint32Array(idx)).setBuffer(buf);
  const prim = doc.createPrimitive().setAttribute('POSITION', position).setIndices(indices);
  const node = doc.createNode('n').setMesh(doc.createMesh('m').addPrimitive(prim));
  doc.createScene().addChild(node);
  return soupFromDocument(doc);
}

// A 10 x 8 x 10 m house on the ground.
const house = (omit: string[] = []) => boxQuads(0, 0, 0, 10, 8, 10, omit);

test('closed box passes with no findings that fail', () => {
  const r = analyseSoup(soup(house()));
  assert.equal(r.pass, true, JSON.stringify(r.findings));
  assert.equal(r.holes.loops, 0);
  assert.equal(r.seeThrough.rays, 0);
  assert.equal(r.detached.count, 0);
  assert.ok(r.seeThrough.tested > 0, 'wall rays must actually be tested');
});

test('two grounded tall volumes of one pand are not far-outside geometry; a small far mast still is', () => {
  // A 20 x 30 x 40 m tower and a 20 x 30 x 23 m wing 25 m apart (Oostenburgermiddenstraat 228 shape). Each box has 20 x 30 x 2 + 2 x 50 x h > 400 m2.
  const tower = boxQuads(0, 0, 0, 20, 40, 30), wing = boxQuads(45, 0, 0, 65, 23, 30);
  const two = analyseSoup(soup(tower, wing));
  assert.equal(two.farOutside.vertices, 0, JSON.stringify(two.farOutside));
  assert.ok(!two.findings.some(f => f.kind === 'far-outside'), JSON.stringify(two.findings));
  // A small detached mast / junk box far from the body stays a far-outside failure.
  const junk = analyseSoup(soup(tower, boxQuads(60, 0, 0, 62, 6, 2)));
  assert.ok(junk.farOutside.vertices > 0, JSON.stringify(junk.farOutside));
});

test('box with a missing wall fails (hole loop and see-through rays)', () => {
  const r = analyseSoup(soup(house(['south'])));
  assert.equal(r.pass, false);
  assert.ok(r.holes.largestLoopPerimeter > 20, `loop ${r.holes.largestLoopPerimeter}`);
  assert.ok(r.seeThrough.rays > 3, `rays ${r.seeThrough.rays}`);
  assert.ok(r.findings.some(f => f.kind === 'holes'));
  assert.ok(r.findings.some(f => f.kind === 'see-through' && f.severity === 'fail'));
});

test('floating facade slab 15 cm in front of the wall fails as detached', () => {
  const slab = boxQuads(0, 2, 10.15, 10, 8, 10.35);
  const r = analyseSoup(soup(house(), slab));
  assert.equal(r.pass, false);
  const d = r.findings.find(f => f.kind === 'detached');
  assert.ok(d && d.severity === 'fail', JSON.stringify(r.findings));
  assert.ok(Math.abs(r.detached.parts[0].gap - 0.15) < 0.03, `gap ${r.detached.parts[0].gap}`);
});

test('slab touching the wall, boxes without undersides on the ground, and flat decals pass', () => {
  const attached = boxQuads(0, 2, 10, 10, 8, 10.2);
  const porch = boxQuads(2, 0, 10.2, 4, 3, 12, ['bottom']);
  const decal = {sign: [[3, 2, 12.05], [4, 2, 12.05], [4, 3, 12.05], [3, 3, 12.05]] as Quad};
  const r = analyseSoup(soup(house(), attached, porch, decal));
  assert.equal(r.pass, true, JSON.stringify(r.findings));
  assert.equal(r.holes.loops, 0);
});

test('inverted roof, below-ground and far-outside parts are reported', () => {
  const flipped = house();
  flipped.top = [...flipped.top].reverse();
  const roofOnly = {r: [[0, 8, 0], [10, 8, 0], [10, 8, 10], [0, 8, 10]] as Quad}; // faces down
  const r1 = analyseSoup(soup(house(['top']), roofOnly));
  assert.ok(r1.invertedRoof.area > 50, `inverted ${r1.invertedRoof.area}`);
  assert.ok(r1.findings.some(f => f.kind === 'inverted-roof' && f.severity === 'fail'));
  const r2 = analyseSoup(soup(house(), boxQuads(2, -1.5, 2, 4, 0, 4), boxQuads(20, 0, 20, 21, 1, 21)));
  assert.ok(r2.belowGround.vertices > 0 && r2.belowGround.minY < -1);
  assert.ok(r2.farOutside.vertices > 0 || r2.findings.some(f => f.kind === 'detached'));
});

test('triangle cap is enforced', () => {
  const r = analyseSoup(soup(house()), {triangleCap: 10});
  assert.ok(r.findings.some(f => f.kind === 'triangle-cap'));
});

// --- blank walls ---
/** Three 1.2 x 1.5 m window boxes protruding 0.1 m from the south (+z) face of the 10 x 8 x 10 house. */
const southWindows = () => [1.5, 4.4, 7.3].map(x => boxQuads(x, 3, 10, x + 1.2, 4.5, 10.1, ['bottom']));

test('box with windows on the south face only flags the other three faces as blank', () => {
  const r = analyseSoup(soup(house(), ...southWindows()));
  const blank = r.blankWalls.map(w => Math.round(w.bearingDeg)).sort((a, b) => a - b);
  assert.deepEqual(blank, [0, 90, 270], JSON.stringify(r.blankWalls));
  assert.ok(r.findings.filter(f => f.kind === 'blank-wall').every(f => f.severity === 'warn'), '80 m2 blank walls warn, they do not fail');
  assert.equal(r.pass, true);
  assert.ok(r.blankWalls.every(w => Math.abs(w.area - 80) < 1), JSON.stringify(r.blankWalls));
});

test('windows on every face leave no blank walls (protruding and recessed glazing both count)', () => {
  const all: Record<string, Quad>[] = [];
  for (const x of [1.5, 4.4, 7.3]) all.push(boxQuads(x, 3, 10, x + 1.2, 4.5, 10.1, ['bottom']), boxQuads(x, 3, -0.1, x + 1.2, 4.5, 0.1, ['bottom']));
  for (const z of [1.5, 4.4, 7.3]) all.push(boxQuads(10, 3, z, 10.1, 4.5, z + 1.2, ['bottom']), boxQuads(-0.1, 3, z, 0.1, 4.5, z + 1.2, ['bottom']));
  const r = analyseSoup(soup(house(), ...all));
  assert.equal(r.blankWalls.length, 0, JSON.stringify(r.blankWalls));
});

test('exempt bearings (party walls) are skipped, and a very large blank face fails', () => {
  const r = analyseSoup(soup(house(), ...southWindows()), {blankWallExemptBearings: [0, 90]});
  assert.deepEqual(r.blankWalls.map(w => Math.round(w.bearingDeg)), [270]);
  const big = analyseSoup(soup(boxQuads(0, 0, 0, 30, 25, 10)));
  assert.ok(big.findings.some(f => f.kind === 'blank-wall' && f.severity === 'fail'), JSON.stringify(big.findings));
  assert.equal(big.pass, false);
});

test('the lining of an open retail bay is no blank wall', () => {
  const s = soup(boxQuads(0, 0, 0, 30, 25, 10)), n = s.indices.length / 3;
  assert.ok(findBlankWalls({...s, retailBay: new Uint8Array(n)}).length > 0);
  assert.equal(findBlankWalls({...s, retailBay: new Uint8Array(n).fill(1)}).length, 0);
});

test('small walls are not examined', () => {
  const r = analyseSoup(soup(boxQuads(0, 0, 0, 4, 3, 4)));
  assert.equal(r.blankWalls.length, 0);
});

test('openings cut through the wall count as openings', () => {
  // South face built from four quads around a 2 x 2 m hole.
  const wall = {
    a: [[0, 0, 10], [10, 0, 10], [10, 3, 10], [0, 3, 10]] as Quad,
    b: [[0, 5, 10], [10, 5, 10], [10, 8, 10], [0, 8, 10]] as Quad,
    c: [[0, 3, 10], [4, 3, 10], [4, 5, 10], [0, 5, 10]] as Quad,
    d: [[6, 3, 10], [10, 3, 10], [10, 5, 10], [6, 5, 10]] as Quad,
  };
  const r = analyseSoup(soup(house(['south']), wall));
  assert.ok(!r.blankWalls.some(w => Math.round(w.bearingDeg) === 180), JSON.stringify(r.blankWalls));
});

test('internal partitions inside the shell are not blank walls; real outer blank walls still are', () => {
  const partition: Record<string, Quad> = {
    south: [[0, 0, 5], [20, 0, 5], [20, 8, 5], [0, 8, 5]],
    north: [[20, 0, 5], [0, 0, 5], [0, 8, 5], [20, 8, 5]],
  };
  const windows = [2, 6, 10, 14].map(x => boxQuads(x, 3, 10, x + 1.2, 4.5, 10.1, ['bottom']));
  const withPartition = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 10), partition, ...windows));
  assert.ok(withPartition.blankWalls.every(w => Math.abs(w.centre[2] - 5) > 1.5 || Math.abs(w.bearingDeg - 90) < 1 || Math.abs(w.bearingDeg - 270) < 1), `partition reported: ${JSON.stringify(withPartition.blankWalls)}`);
  const bearings = withPartition.blankWalls.map(w => Math.round(w.bearingDeg)).sort((a, b) => a - b);
  assert.deepEqual(bearings, [0, 90, 270], 'north, east and west outer walls are still flagged, south has windows');
  const noPartition = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 10), ...windows));
  assert.deepEqual(noPartition.blankWalls.map(w => Math.round(w.bearingDeg)).sort((a, b) => a - b), [0, 90, 270]);
});

test('a wall recessed behind a roofed canopy is closed; the same recess without a roof is see-through', () => {
  // 10 x 8 x 10 house whose south wall is at z=10; a 1 m-thick canopy slab sits 3 m up and 3.5 m in front of the wall.
  const base = [house()];
  const canopy = boxQuads(0, 3, 10, 10, 3.2, 13.5, []);
  const sides = [boxQuads(0, 0, 10, 0.2, 3, 13.5, []), boxQuads(9.8, 0, 10, 10, 3, 13.5, [])];
  const roofed = analyseSoup(soup(...base, canopy, ...sides));
  assert.equal(roofed.seeThrough.rays, 0, JSON.stringify(roofed.seeThrough));
  // A canopy so deep that the wall is more than ~8 m behind its front edge is still a gap.
  const open = analyseSoup(soup(...base, boxQuads(0, 3, 10, 10, 3.2, 20, [])));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
});

test('stepped street front closes via the footprint (walls are at the footprint edge); an open-sided box still is not closed', () => {
  const left = boxQuads(0, 0, 0, 5, 8, 10), right = boxQuads(15, 0, 0, 20, 8, 10);
  const middle = boxQuads(5, 0, 0, 15, 8, 8.2);
  const stepped = analyseSoup(soup(left, right, middle));
  assert.equal(stepped.seeThrough.rays, 0, JSON.stringify(stepped.seeThrough));
  const openSided = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 10, ['east'])));
  assert.ok(openSided.seeThrough.rays > 0, JSON.stringify(openSided.seeThrough));
});

test('a deep gap under a tall main roof stays see-through (only low soffits count as porches)', () => {
  // Front wall 3 m behind the footprint edge; the only cover is an 8 m-high roof slab, not a porch soffit.
  const body = boxQuads(0, 0, 0, 10, 8, 7);
  const tallRoof = boxQuads(0, 8, 0, 10, 8.3, 10);
  const r = analyseSoup(soup(body, tallRoof));
  assert.ok(r.seeThrough.rays > 0, JSON.stringify(r.seeThrough));
});

test('a low open stair or stoop in front of a closed wall is not a see-through gap, a missing wall behind it still is', () => {
  // House with a 0.5 m eaves cornice on the south wall and a 1.2 m deep, 0.8 m high stoop in front of it. Eye-height rays
  // aimed at the stoop edge pass over it and stop short of the wall: that is not a gap in the wall.
  const cornice = boxQuads(0, 7.4, 10, 10, 7.8, 10.5);
  const stoop = boxQuads(2, 0, 10, 8, 0.8, 11.2);
  const withStoop = analyseSoup(soup(house(), cornice, stoop));
  assert.equal(withStoop.seeThrough.rays, 0, JSON.stringify(withStoop.seeThrough));
  // The same stoop does not hide a real opening: with the south wall missing the footprint is still see-through.
  const open = analyseSoup(soup(house(['south']), cornice, stoop));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
});

test('a shallow high balcony slab over a closed wall is not a see-through gap; a deep one or a missing wall still is', () => {
  // 1.4 m deep balcony floor 20 m up (above the 16 m porch-cover cap): eye-height rays aimed at its edge stop short of the wall.
  const balcony = boxQuads(2, 20, 10, 8, 20.2, 11.4);
  const tall = boxQuads(0, 0, 0, 10, 24, 10);
  const shallow = analyseSoup(soup(tall, balcony));
  assert.equal(shallow.seeThrough.rays, 0, JSON.stringify(shallow.seeThrough));
  // 4 m deep slab at the same height is a real canopy over a gap, not a balcony.
  const deep = analyseSoup(soup(tall, boxQuads(2, 20, 10, 8, 20.2, 14)));
  assert.ok(deep.seeThrough.rays > 0, JSON.stringify(deep.seeThrough));
  // The balcony does not hide a missing wall behind it.
  const open = analyseSoup(soup(boxQuads(0, 0, 0, 10, 24, 10, ['south']), balcony));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
});

test('a narrow high balcony in the middle of a facade: its lateral ends are not see-through; a missing wall behind it still is', () => {
  const tall = boxQuads(0, 0, 0, 20, 24, 10);
  const balcony = boxQuads(7, 8, 10, 13, 8.3, 11.3);   // 6 m wide, 1.3 m deep, 8 m up
  const ok = analyseSoup(soup(tall, balcony));
  assert.equal(ok.seeThrough.rays, 0, JSON.stringify(ok.seeThrough));
  const open = analyseSoup(soup(boxQuads(0, 0, 0, 20, 24, 10, ['south']), balcony));
  assert.ok(open.seeThrough.rays > 3, JSON.stringify(open.seeThrough));
  // A 3 m deep slab is a canopy over a gap, not a balcony: still flagged.
  const deep = analyseSoup(soup(tall, boxQuads(7, 8, 10, 13, 8.3, 13)));
  assert.ok(deep.seeThrough.rays > 0, JSON.stringify(deep.seeThrough));
});

test('a 2 m terrace cantilever high on a tower is architecture; a 4 m slab or a missing wall behind it is not', () => {
  const tall = boxQuads(0, 0, 0, 10, 40, 10);
  const terrace = analyseSoup(soup(tall, boxQuads(2, 24, 10, 8, 24.5, 12)));
  assert.equal(terrace.seeThrough.rays, 0, JSON.stringify(terrace.seeThrough));
  const deep = analyseSoup(soup(tall, boxQuads(2, 24, 10, 8, 24.5, 14)));
  assert.ok(deep.seeThrough.rays > 0, JSON.stringify(deep.seeThrough));
  const open = analyseSoup(soup(boxQuads(0, 0, 0, 10, 40, 10, ['south']), boxQuads(2, 24, 10, 8, 24.5, 12)));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
});

test('a glazed lobby recessed up to ~6 m under the cantilevered floor plates of a tall body is architecture; a missing wall, a deeper recess or a lone canopy is not', () => {
  // 20 x 40 m tower body over a 10 m high ground floor whose glazing is set back under a 10 m high cantilever (no columns).
  const lobby = (recess: number, gh = 10) => soup(boxQuads(0, 0, 0, 20, gh, 15 - recess), boxQuads(0, gh, 0, 20, 40, 15),
    boxQuads(0, 0, 15 - recess, 0.3, gh, 15), boxQuads(19.7, 0, 15 - recess, 20, gh, 15));   // closed lateral ends, as against neighbouring wings
  const ok = analyseSoup(lobby(5));
  assert.equal(ok.seeThrough.rays, 0, JSON.stringify(ok.seeThrough));
  assert.equal(analyseSoup(lobby(2)).seeThrough.rays, 0);
  // 8 m of recess is a real gap in front of the wall.
  const deep = analyseSoup(lobby(8));
  assert.ok(deep.seeThrough.rays > 0, JSON.stringify(deep.seeThrough));
  // No ground-floor wall at all: the slab covers an open passage under the body.
  const open = analyseSoup(soup(boxQuads(0, 10, 0, 20, 40, 15), boxQuads(0, 0, 10, 0.3, 10, 15), boxQuads(19.7, 0, 10, 20, 10, 15)));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
  // A low porch-height cover (4 m) with the same recess stays flagged: the lobby rule needs a 6 m+ underside.
  const porch = analyseSoup(lobby(5, 4));
  assert.ok(porch.seeThrough.rays > 0, JSON.stringify(porch.seeThrough));
  // A lone canopy slab with no body above it is not a lobby under a building.
  const canopy = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 10), boxQuads(0, 8, 0, 20, 8.3, 15)));
  assert.ok(canopy.seeThrough.rays > 0, JSON.stringify(canopy.seeThrough));
});

/** Tetrastyle portico: 4 columns on the z=10..10.6 line, entablature slab at 9 m on top, optional back wall 4 m behind. */
function portico(backWall: boolean) {
  const parts: Record<string, Quad>[] = [];
  if (backWall) parts.push(boxQuads(0, 0, 14, 10, 12, 15));
  parts.push(boxQuads(-3, 0, 10, 0, 12, 15), boxQuads(10, 0, 10, 13, 12, 15));   // flanking wings close the sides
  for (const x of [0.5, 3.5, 6.5, 9.5]) parts.push(boxQuads(x - 0.4, 0, 10, x + 0.4, 9, 10.8));
  parts.push(boxQuads(0, 9, 10, 10, 10.5, 15));
  return parts;
}

test('an open tetrastyle portico in front of a back wall is closed; without a wall within 6 m it is see-through', () => {
  const ok = analyseSoup(soup(...portico(true)));
  assert.equal(ok.seeThrough.rays, 0, JSON.stringify(ok.seeThrough));
  const hole = analyseSoup(soup(...portico(false)));
  assert.ok(hole.seeThrough.rays > 0, JSON.stringify(hole.seeThrough));
});

test('a tall roof over a gap 5 m deep with no columns still fails', () => {
  const r = analyseSoup(soup(boxQuads(0, 0, 0, 10, 8, 5), boxQuads(0, 8, 0, 10, 8.3, 10)));
  assert.ok(r.seeThrough.rays > 0, JSON.stringify(r.seeThrough));
});

// A 10 x 8 x 10 m block with a 4 m wide, 3 m high roadway tunnel along Z (north-south), x in 3..7.
function tunnelBlock() {
  return [boxQuads(0, 0, 0, 3, 8, 10), boxQuads(7, 0, 0, 10, 8, 10), boxQuads(3, 3, 0, 7, 8, 10, ['south', 'north'])];
}
const corridor: [number, number][] = [[3, -1], [7, -1], [7, 11], [3, 11]];

test('a declared through-passage corridor exempts the roadway rays; the same box undeclared fails', () => {
  const declared = analyseSoup(soup(...tunnelBlock()), {throughPassages: [{axisBearing: 0, corridor}]});
  assert.equal(declared.seeThrough.rays, 0, JSON.stringify(declared.seeThrough));
  const undeclared = analyseSoup(soup(...tunnelBlock()));
  assert.ok(undeclared.seeThrough.rays > 0, JSON.stringify(undeclared.seeThrough));
});

test('a declared corridor does not exempt a missing wall elsewhere on the model, nor rays on another axis', () => {
  const [a, , c] = tunnelBlock();
  const r = analyseSoup(soup(a, c, boxQuads(7, 0, 0, 20, 8, 10, ['east'])), {throughPassages: [{axisBearing: 0, corridor}]});
  assert.ok(r.seeThrough.rays > 0, JSON.stringify(r.seeThrough));
  const wrongAxis = analyseSoup(soup(...tunnelBlock()), {throughPassages: [{axisBearing: 90, corridor}]});
  assert.ok(wrongAxis.seeThrough.rays > 0, JSON.stringify(wrongAxis.seeThrough));
});

test('a single 140 m slab is not a site: an open side is see-through checked; a closed slab has no see-through', () => {
  const closed = analyseSoup(soup(boxQuads(0, 0, 0, 140, 12, 24)));
  assert.ok(!closed.findings.some(f => f.kind === 'site-model'), JSON.stringify(closed.findings));
  assert.ok(closed.seeThrough.tested > 0, 'long slab must get see-through rays');
  assert.ok(!closed.findings.some(f => f.kind === 'see-through'), JSON.stringify(closed.findings));
  const open = analyseSoup(soup(boxQuads(0, 0, 0, 140, 12, 24, ['south'])));
  assert.ok(!open.findings.some(f => f.kind === 'site-model'));
  assert.ok(open.findings.some(f => f.kind === 'see-through' && f.severity === 'fail'), JSON.stringify(open.findings));
});

test('a genuine multi-volume site (several grounded buildings, diagonal > 150 m) still skips see-through and far-outside', () => {
  const site = soup(boxQuads(0, 0, 0, 40, 15, 30), boxQuads(60, 0, 0, 100, 15, 30), boxQuads(120, 0, 0, 160, 15, 30, ['south']));
  const r = analyseSoup(site);
  assert.ok(r.findings.some(f => f.kind === 'site-model' && f.severity === 'warn'), JSON.stringify(r.findings));
  assert.equal(r.seeThrough.rays, 0);
  assert.ok(!r.findings.some(f => f.kind === 'far-outside'));
  // An explicit declaration overrides in both directions.
  assert.ok(analyseSoup(soup(boxQuads(0, 0, 0, 140, 12, 24)), {siteModel: true}).findings.some(f => f.kind === 'site-model'));
  assert.ok(analyseSoup(site, {siteModel: false}).seeThrough.tested > 0);
});

test('a declared detached structure is exempt from far-outside; undeclared, partly outside the box, or another part still fails', () => {
  const kiosk = boxQuads(30, 0, 0, 34, 3, 4);
  const boxes = (...b: [number, number, number, number][]) => ({detachedStructures: b.map(box => ({box}))});
  const base = () => soup(boxQuads(0, 0, 0, 10, 8, 10), kiosk);
  assert.ok(analyseSoup(base()).findings.some(f => f.kind === 'far-outside'), 'undeclared kiosk must fail');
  assert.ok(!analyseSoup(base(), boxes([29, -1, 35, 5])).findings.some(f => f.kind === 'far-outside'), 'declared kiosk is exempt');
  assert.ok(analyseSoup(base(), boxes([29, -1, 33, 5])).findings.some(f => f.kind === 'far-outside'), 'box that does not contain the whole part does not exempt it');
  const other = soup(boxQuads(0, 0, 0, 10, 8, 10), kiosk, boxQuads(60, 0, 0, 64, 3, 4));
  assert.ok(analyseSoup(other, boxes([29, -1, 35, 5])).findings.some(f => f.kind === 'far-outside'), 'a second undeclared part still fails');
});

test('concave (L-shaped) footprints: closed walls raise no see-through, a missing inner-notch wall does', () => {
  // L = a 20 x 6 bar plus a 6 x 14 leg. The notch faces (inner walls of the L) lie well inside the convex hull of the body, so a
  // hull-limited test would never look at them.
  const closed = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 6), boxQuads(0, 0, 6, 6, 8, 20)));
  assert.equal(closed.seeThrough.rays, 0, JSON.stringify(closed.seeThrough));
  assert.ok(closed.seeThrough.tested > 0);
  const open = analyseSoup(soup(boxQuads(0, 0, 0, 20, 8, 6), boxQuads(0, 0, 6, 6, 8, 20, ['east'])));
  assert.ok(open.seeThrough.rays > 0, JSON.stringify(open.seeThrough));
});

test('a long diagonal slab (wall triangles far past the grid cap) is still solid to the see-through rays', () => {
  // 135 x 20 x 10 m slab turned 45 degrees: each long wall is two triangles whose boxes span ~95 x 20 x 95 m (> 120k cells). The old
  // grid dropped them, so a tall diagonal wall read as absent and every ray into the slab looked like it passed through.
  const a = Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
  const rot = (set: Record<string, Quad>): Record<string, Quad> => Object.fromEntries(Object.entries(set).map(([k, q]) => [k, q.map(([x, y, z]) => [x * c - z * s, y, x * s + z * c] as [number, number, number])]));
  const r = analyseSoup(soup(rot(boxQuads(0, 0, 0, 135, 20, 10))));
  assert.equal(r.seeThrough.rays, 0, JSON.stringify(r.seeThrough));
  assert.equal(r.holes.loops, 0);
  assert.ok(r.seeThrough.tested > 0);
});

test('material slot coverage is area-weighted; unlit decals are exempt; an empty model is complete', () => {
  // A 2 m² brick wall (slotted, inferred), a 1 m² glass pane (untagged), a 1 m² unlit decal.
  const square = (x: number, w: number) => [[x, 0, 0], [x + w, 0, 0], [x + w, 1, 0], [x, 1, 0]];
  const quads = [square(0, 2), square(3, 1), square(5, 1)];
  const positions = quads.flat(2), indices: number[] = [], triMaterial: number[] = [];
  quads.forEach((_, q) => { const b = q * 4; indices.push(b, b + 1, b + 2, b, b + 2, b + 3); triMaterial.push(q, q); });
  const materials = [
    {name: 'brick', rgb: [154, 82, 64] as [number, number, number], materialSlot: 'brick', tint: '#9a5240', materialSlotSource: 'inferred'},
    {name: 'glass', rgb: [82, 119, 135] as [number, number, number]},
    {name: 'decal', rgb: [255, 255, 255] as [number, number, number], unlit: true},
  ];
  const c = materialSlotCoverage({positions, indices, triMaterial, materials});
  assert.equal(c.area, 4);
  assert.equal(c.exemptArea, 1);
  assert.ok(Math.abs(c.coverage - 2 / 3) < 1e-9);
  assert.equal(c.inferredArea, 2);
  assert.deepEqual(c.materials.map(m => m.name), ['brick', 'glass', 'decal']);
  const full = materialSlotCoverage({positions, indices, triMaterial, materials: materials.map(m => ({...m, materialSlot: m.materialSlot ?? 'glass', tint: m.tint ?? '#527787'}))});
  assert.ok(full.coverage >= SLOT_COVERAGE_GATE);
  assert.equal(materialSlotCoverage({positions: [], indices: [], triMaterial: [], materials: []}).coverage, 1);
});

// A closed 20 x 12 x 10 m block with a raised walkway on its south side: deck 3-5.5 m off the wall at 3 m, on posts (one at each
// end), joined to the wall by a solid stair block in the middle, open to the sky between deck and wall.
function standoffDeck(wall = true) {
  return [boxQuads(0, 0, 0, 20, 12, 10, wall ? [] : ['south']), boxQuads(0, 3, 13, 20, 3.3, 15.5), boxQuads(9, 0, 10, 11, 3.3, 13),
    ...[0.15, 5, 15, 19.85].map(x => boxQuads(x - 0.15, 0, 13, x + 0.15, 3, 15.5))];
}
const deck = {bearing: 0, span: [[0, 10], [20, 10]] as [[number, number], [number, number]], reach: 6};

test('a declared standoff deck exempts the rays under it that meet the wall behind; undeclared they fail', () => {
  const undeclared = analyseSoup(soup(...standoffDeck()));
  assert.ok(undeclared.seeThrough.rays > 0, JSON.stringify(undeclared.seeThrough));
  const declared = analyseSoup(soup(...standoffDeck()), {standoffDecks: [deck]});
  assert.equal(declared.seeThrough.rays, 0, JSON.stringify(declared.seeThrough));
});

test('a standoff deck does not exempt a missing wall behind it, rays on another bearing, or a strip elsewhere', () => {
  const noWall = analyseSoup(soup(...standoffDeck(false)), {standoffDecks: [deck]});
  assert.ok(noWall.seeThrough.rays > 0, JSON.stringify(noWall.seeThrough));
  const wrongBearing = analyseSoup(soup(...standoffDeck()), {standoffDecks: [{...deck, bearing: 90}]});
  assert.ok(wrongBearing.seeThrough.rays > 0, JSON.stringify(wrongBearing.seeThrough));
  const elsewhere = analyseSoup(soup(...standoffDeck()), {standoffDecks: [{...deck, span: [[0, 0], [20, 0]], bearing: 180}]});
  assert.ok(elsewhere.seeThrough.rays > 0, JSON.stringify(elsewhere.seeThrough));
});

// A closed 20 x 12 x 10 m block with a deep cantilevered balcony on its south side: deck 6 m out at 8 m, open beneath, no posts
// (Westerdok 4's staggered balconies, lane landmark-gates-20261122). Rays in under the deck's ends run along the wall.
function cantileverDeck(wall = true) {
  return [boxQuads(0, 0, 0, 20, 12, 10, wall ? [] : ['south']), boxQuads(4, 8, 10, 16, 8.35, 16)];
}
const cantilever = {bearing: 0, span: [[4, 10], [16, 10]] as [[number, number], [number, number]], reach: 6.5};

test('a lateral standoff deck also exempts the rays in under its ends; without `lateral` they still fail', () => {
  const undeclared = analyseSoup(soup(...cantileverDeck()));
  assert.ok(undeclared.seeThrough.rays > 0, JSON.stringify(undeclared.seeThrough));
  const frontal = analyseSoup(soup(...cantileverDeck()), {standoffDecks: [cantilever]});
  assert.ok(frontal.seeThrough.rays > 0 && frontal.seeThrough.rays < undeclared.seeThrough.rays, JSON.stringify({frontal: frontal.seeThrough, undeclared: undeclared.seeThrough.rays}));
  const lateral = analyseSoup(soup(...cantileverDeck()), {standoffDecks: [{...cantilever, lateral: true}]});
  assert.equal(lateral.seeThrough.rays, 0, JSON.stringify(lateral.seeThrough));
});

test('a lateral standoff deck does not exempt a missing wall behind it', () => {
  const noWall = analyseSoup(soup(...cantileverDeck(false)), {standoffDecks: [{...cantilever, lateral: true}]});
  assert.ok(noWall.seeThrough.rays > 0, JSON.stringify(noWall.seeThrough));
});
