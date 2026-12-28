// The bridge's edge going on along the quay, and what may stand in the canal under it (David 2026-12-26: "parts are still not
// continuous" at the Leidsegracht, "Is this too small the opening?" at the Muntsluis).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKit, type KitRow } from './bridgeKit';
import { easeJumps, JUMP_M } from './deckLine';
import { quayWallMesh, waterBesideZ, type WaterGeometry } from './water';
import { wetGroundRings } from './wetGround';
import { railHeights, WING_LIFT_M, WING_SLOPE, wingLength, wingLift, wingFree, wingLine, wingRails, type CopingPiece, type WingEnd } from './bridgeWings';

/** A bridge's corner at the origin, its stone at 1 m; the quay runs on along +x, water on its left (+y), its coping at 0.6 m. */
const end: WingEnd = { at: [0, 0], z: 1, away: [1, 0], rail: { p: [0, -0.15, 1], inset: 0.15, post: 0.04, half: 0.02, levels: [0.9, 0.5], colour: [0, 0, 0] } };
const lift = wingLift([end]);
const quay: CopingPiece[] = Array.from({ length: 20 }, (_, k) => ({ a: [k, 0, lift(k, 0, 0.6)], b: [k + 1, 0, lift(k + 1, 0, 0.6)], in: [0, -1] }));

test('the stone comes down from the bridge in one slope, and never under the pavement', () => {
  assert.equal(lift(0, 0, 0.6), 1);
  assert.ok(Math.abs(lift(2, 0, 0.6) - (1 - 2 * WING_SLOPE)) < 1e-9);
  assert.equal(lift(8, 0, 0.6), 0.6);
  assert.equal(lift(1, 0, 1.4), 1.4);
});

test('the stone stays low where a path goes over it', () => {
  const over = wingLift([end], [{ points: [[2, -5], [2, 5]], half: 1 }]);
  assert.equal(over(2, 0, 0.6), 0.6);
  assert.equal(over(0, 0, 0.6), lift(0, 0, 0.6));
});

test('beside a bridge that stands far over its quay the coping keeps its own line', () => {
  assert.equal(lift(0, 0, 1 - 2 * WING_LIFT_M), 1 - 2 * WING_LIFT_M);
});

test('the railing goes on from the bridge to past where the stone is down', () => {
  const line = wingLine(end, quay)!, long = wingLength(line, end, [end]);
  assert.deepEqual(line[0].p, [0, 0, 1]);
  assert.ok(long > 3 && long < 6, String(long));
  const { mesh, posts, metres } = wingRails([end], quay, () => true), x = mesh.positions.filter((_, i) => i % 3 === 0);
  assert.ok(posts >= 2 && Math.abs(metres - long) < 0.3, `${posts} posts, ${metres} m`);
  assert.ok(Math.min(...x) < 0.05 && Math.max(...x) > long - 0.1, 'from the bridge to the end, with no gap');
});

test('it stops where a path crosses it, and runs on beside one that goes along', () => {
  const line = wingLine(end, quay)!, over = [{ points: [[3, -5], [3, 5]] as [number, number][], half: 1.5 }], along = [{ points: [[-5, -1], [20, -1]] as [number, number][], half: 1.5 }];
  assert.ok(Math.abs(wingFree(line, over) - 1.5) < 1e-6, String(wingFree(line, over)));
  assert.equal(wingFree(line, along), Infinity);
  assert.ok(wingRails([end], quay, () => true, over).metres <= 1.51);
});

test('it stops at the next bridge, and starts nowhere without a coping', () => {
  const next: WingEnd = { ...end, at: [2, 0], away: [-1, 0] };
  assert.ok(Math.abs(wingLength(wingLine(end, quay)!, end, [end, next]) - 2) < 1e-9);
  assert.equal(wingLine({ ...end, at: [0, 5] }, quay), null);
  assert.equal(wingRails([{ ...end, at: [0, 5] }], quay, () => true).posts, 0);
});

/** A flat 8 m wide beam bridge along +x, its canal from x = 2 to 26. */
const rows: KitRow[] = Array.from({ length: 29 }, (_, s) => {
  const water = s >= 2 && s <= 26;
  return { s, c: [s, 0], n: [0, 1], L: [s, 4], R: [s, -4], z: 1, zL: 1, zR: 1, water, wL: water, wR: water, gL: 0.9, gR: 0.9 };
});
const kit = (more: object) => buildKit({ id: 'X', kind: 'girder', material: 'steel', rows, parapet: [0, 28], spans: [[2, 26]], waterZ: -1.77, lod: 0, facts: null, ...more });
/** Corners at the foot of a wall standing across the canal at `x`. */
const feetAt = (m: ReturnType<typeof kit>, x: number) => { let n = 0; for (let i = 0; i < m.mesh.positions.length; i += 3) if (Math.abs(m.mesh.positions[i] - x) < 0.3 && m.mesh.positions[i + 2] < -1.8) n++; return n; };

test('a beam bridge gets no guessed pier where the survey is asked', () => {
  assert.ok(kit({}).info.piers > 0);
  assert.equal(kit({ oneSpan: true }).info.piers, 0);
});

test('no end wall stands across a canal that goes on behind it', () => {
  assert.ok(feetAt(kit({ oneSpan: true, openWater: (x: number) => x > 2 && x < 26 }), 27) > 0, 'a bank keeps its wall');
  assert.equal(feetAt(kit({ oneSpan: true, openWater: () => true }), 27), 0);
});

test('a jump in the survey outline becomes a slant, a corner stays a corner', () => {
  const s = Array.from({ length: 41 }, (_, i) => i * 0.5), at = s.map((_, i) => i), jump = (by: number) => Float64Array.from(s, v => (v < 10 ? 4 : 4 + by));
  const w = jump(0.6);
  easeJumps(s, w, at);
  for (let i = 1; i < w.length; i++) assert.ok(Math.abs(w[i] - w[i - 1]) <= 0.061, `station ${i}`);
  assert.ok(w.every((v, i) => v >= jump(0.6)[i]), 'never narrower');
  assert.equal(w[0], 4);
  const far = jump(JUMP_M + 0.5);
  easeJumps(s, far, at);
  assert.deepEqual(far, jump(JUMP_M + 0.5));
  // A street that crosses at a slant keeps its edge.
  const slant = Float64Array.from(s, v => 4 + v * 0.5), was = slant.slice();
  easeJumps(s, slant, at);
  assert.deepEqual(slant, was);
});

const box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A survey polygon as roads-v1 stores it: decimetres, each point from the one before. */
const surface = (h: number, ring: [number, number][]) => ({ k: 'paving', c: 'foot', h, r: [ring.flatMap(([x, y], i) => [(x - (i ? ring[i - 1][0] : 0)) * 10, (y - (i ? ring[i - 1][1] : 0)) * 10])] });

test('the quay heads a bridge rests on are land where the mapped water runs over them (Hennetjesbrug)', () => {
  // Water 21 m across; the bridge itself spans 11 m of it, between two heads the survey has as ground.
  const deck = box(5, 0, 16, 15), heads = [box(-4, 0, 5, 15), box(16, 0, 25, 15)], loose = box(5, 40, 16, 55);
  const surfaces = [surface(1, deck), ...heads.map(r => surface(0, r)), surface(0, loose)] as never;
  const ask = (more: object, rise = 1.7) => wetGroundRings(surfaces, { wet: x => x > 0 && x < 21, ground: () => -1.77 + rise, waterZ: () => -1.77, decks: [deck], ...more });
  assert.equal(ask({}).length, 0, 'before: too low over the water for a deck');
  assert.deepEqual(ask({ heads: true }).sort((a, b) => a[0][0] - b[0][0]), heads, 'both heads, and not the ground no bridge rests on');
  assert.equal(ask({ heads: true }, 0.1).length, 0, 'open water by the relief stays water');
});

test('a wall a little inland asks its own polder water for the level, not the canals', () => {
  const polder: WaterGeometry = { polygons: [[box(0, 0, 10, 10)]], shores: [], levels: [-4.2] }, at = waterBesideZ([polder], -1.77);
  assert.equal(at(5, 5), -4.2);
  assert.equal(at(-1.2, 5), -4.2);
  assert.equal(at(-20, 5), -1.77);
});

test('a stone edge that stands over its pavement has a back one can see from the street', () => {
  // Water on the left of a shore along +x, so the street lies at -y; the pavement there 30 cm under the stone.
  const m = quayWallMesh({ polygons: [], shores: [[[0, 0], [4, 0]]], shoreLevels: [-1.77] }, (_x, y) => (y > -0.2 ? 1 : 0.7), -1.77, 4, 0.5), p = m.positions;
  let back = 0;
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => p.slice(m.indices[i + k] * 3, m.indices[i + k] * 3 + 3));
    if ([a, b, c].some(q => q[1] > -0.2)) continue;
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    assert.ok(ny < 0, 'faces the street');
    back++;
  }
  assert.ok(back >= 2, `${back} triangles`);
});

test('it runs on to where the next bridge\'s own railing ends along the quay, whose end lifts no stone (BRU0039 to BRU0038)', () => {
  const stop: WingEnd = { at: [7, 0], z: 2, away: [-1, 0], stop: true };
  assert.ok(Math.abs(wingLength(wingLine(end, quay)!, end, [end, stop]) - 7) < 1e-9);
  assert.equal(wingLift([end, stop])(7, 0, 0.6), lift(7, 0, 0.6));
  assert.equal(wingRails([stop], quay, () => true).posts, 0, 'no railing starts there');
});

test('a step or a dip in the stone is no kink in the rails over it', () => {
  // The stone of BRU0039 falls 80 cm within a metre where the bridge stands high over its quay.
  const s = [0, 0.46, 0.87, 1.29, 1.7, 2.1, 2.6, 3.1, 3.6, 4.1, 5, 6], step = s.map((x, i): [number, number, number] => [x, 0, i < 4 ? 1.9 : i === 4 ? 1.54 : 1.05]), rails = railHeights(step);
  const steep = (z: number[]) => Math.max(...z.slice(1).map((v, i) => Math.abs(v - z[i]) / (s[i + 1] - s[i])));
  assert.ok(steep(step.map(p => p[2])) > 1.1 && steep(rails) < 0.7, `${steep(rails)} m a metre`);
  assert.deepEqual([rails[0], rails[rails.length - 1]], [1.9, 1.05], 'the ends keep their height: another railing begins there');
  assert.ok(rails.every((z, i) => z - step[i][2] <= 0.3001 && step[i][2] - z <= 0.1501), 'never far from the stone');
  const even = s.map((x): [number, number, number] => [x, 0, 2 - x * 0.1]);
  railHeights(even).forEach((z, i) => assert.ok(Math.abs(z - even[i][2]) < 1e-9, 'an even slope stays as it is'));
});
