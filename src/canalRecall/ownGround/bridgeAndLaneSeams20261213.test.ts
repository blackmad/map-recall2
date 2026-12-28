// Lane fb-ownground-bridges-20261213: systemic regressions for bridge-to-road abutment seams (1591baae Abdellah
// Zakibrug, 4106fd5b Grote Brouwerssluis, ab2f0285 Wismarbrug), flat-deck apron mask coverage (39bfc01a / 5294531d
// Vondelpark footbridges), and bike-lane strip diagonal mouth-sweep / endpoint-smoothing bounds (cb5129dd / 31e521ff).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundField } from './heightField.js';
import { GroundSurface, type DeckSurface, type Vec2 } from './surface.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { buildRoadSurfaces, deckLevelHeight, RoadIndex } from './roadSurfaces.js';
import { encodeLine } from './parks.js';
import { flatDeckAprons } from './decks.js';
import { planLaneStrips, STRIP_STEP_M } from './laneStrips.js';
import { prepareWays } from './streets.js';
import { GroundStore, toLocal } from './groundStore.js';
import { parapetTrace } from './bridgeKit.js';
import { buildCell } from './groundCell.js';
import { HitIndex, topClass } from './bridgeGaps.js';
import type { MeshArrays } from './drape.js';
import { PAVED, pavedTop } from './quayCap.js';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (path: string) => {
  const b = readFileSync(join(ROOT, path));
  return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
};

/** Synthetic straight deck along +x from s = 0..40, deck span = [10, 30], halfWidth = 4, deck h = 1.0 over flat relief 0. */
function makeStraightSurface(): { surf: GroundSurface; deck: DeckSurface } {
  const n = 41;
  const s = Float64Array.from({ length: n }, (_, i) => i);
  const x = Float64Array.from(s);
  const y = new Float64Array(n);
  const h = new Float64Array(n).fill(1.0);
  const hw = new Float64Array(n).fill(4.0);
  const profile: DeckProfile = {
    id: 'TEST_DECK',
    name: 'test',
    family: 'arch',
    s, x, y, h,
    halfWidth: hw,
    water: [10, 30],
    deck: [10, 30],
    bbox: [-5, -10, 45, 10],
  };
  const field = new GroundField(2, 100);
  for (const [tx, ty] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) field.addTile(tx, ty, new Float32Array(50 * 50).fill(0));
  const surf = new GroundSurface(field, { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] }, 0);
  const deck = surf.addDeck(profile);
  return { surf, deck };
}

test('deckLevelHeight applies longitudinal end-ease so h>=1 abutments meet h=0 approaches seamlessly while holding deck height over the span', () => {
  const { surf, deck } = makeStraightSurface();
  const dh = deckLevelHeight(surf, [-10, -20, 50, 20]);

  // Inside the longitudinal end-ease (halfway through deck.span[0] .. deck.span[0] + deck.ease[0]):
  const sEase = deck.span[0] + deck.ease[0] * 0.5;
  const hEase = surf.height(sEase, 0);
  const dEase = dh(sEase, 0);
  assert.ok(hEase > 0.1 && hEase < 0.9, `expected eased height, got ${hEase}`);
  assert.ok(Math.abs(dEase - hEase) < 1e-6, `abutment step: deckLevelHeight=${dEase} vs surface.height=${hEase}`);

  // At the start of the ease (deck.span[0]): both meet relief (0.0), no cliff!
  assert.ok(Math.abs(dh(deck.span[0], 0) - 0) < 1e-6, `span start height ${dh(deck.span[0], 0)}`);

  // Over the full span (s = 20, ease = 1), even 2 m outside halfWidth (y = 6, sidewalk at parapet): holds deck height 1.0.
  assert.ok(Math.abs(dh(20, 6) - 1.0) < 1e-6, `parapet sidewalk height ${dh(20, 6)}`);
});

test('drapeSeal seals h>=1 deck polygons against adjacent h=0 approach polygons (no T-junction crack)', () => {
  // Two adjacent 10x10 polygons meeting along x = 10: h=0 on x in [0, 10], h=1 on x in [10, 20].
  // Curved height along y = 0..10 forces the h=0 polygon to split the shared edge x = 10 at (10, 5).
  const ring0: Vec2[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const ring1: Vec2[] = [[10, 0], [20, 0], [20, 10], [10, 10]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [
      { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(ring0)] },
      { k: 'asphalt', c: 'carriage', h: 1, r: [encodeLine(ring1)] },
    ],
    kerbs: [],
    coverWays: [],
  } as never;
  // A bump at (10, 5) forces fine splitting on h=0 (sagTol ~ 0.02 m) while h=1 has coarser tol (0.04 m) unless sealed.
  const h = (x: number, y: number) => 0.035 * Math.sin((y / 10) * Math.PI) * (x >= 0 && x <= 20 ? 1 : 0);
  const idx = new RoadIndex([cell]);
  const built = buildRoadSurfaces(cell, idx, {
    height: h,
    deckHeight: h,
    deckWeight: (x) => (x >= 10 ? 1 : 0),
    overWater: () => false,
    lod: 0,
    drapeSeal: true,
  });
  const m = built.layers.asphalt!;
  assert.ok(m && m.indices.length > 0);
  // Count how many triangles on the h=1 side (centroid x > 10) reference a vertex at (10, 5).
  let h1AtMid = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3;
    const cx = (m.positions[a] + m.positions[b] + m.positions[c]) / 3;
    if (cx <= 10) continue;
    const hasMid = [a, b, c].some(i => Math.abs(m.positions[i] - 10) < 1e-4 && Math.abs(m.positions[i + 1] - 5) < 1e-4);
    if (hasMid) h1AtMid++;
  }
  assert.ok(h1AtMid >= 2, `h>=1 polygon should be sealed at shared midpoint (10, 5), found ${h1AtMid} triangles`);
});

test('flatDeckAprons extends flat-deck ends over water to the bank so the water mask covers bridge approaches', () => {
  // A 4 m wide, 6 m long deck over water x in [-10, 10]: both ends at x = -3 and x = 3 are over water.
  const ring: Vec2[] = [[-3, -2], [3, -2], [3, 2], [-3, 2]];
  const overWater = (x: number) => x > -6 && x < 6;
  const aprons = flatDeckAprons(ring, overWater, [1, 0]);
  assert.equal(aprons.length, 2, 'both ends over water produce an apron ring');
  // West apron reaches past x = -6 (bank), east apron reaches past x = 6.
  const xs = aprons.flatMap(r => r.map(p => p[0]));
  assert.ok(Math.min(...xs) < -6.5, `west apron reaches bank: ${Math.min(...xs)}`);
  assert.ok(Math.max(...xs) > 6.5, `east apron reaches bank: ${Math.max(...xs)}`);
  // Dry deck: no aprons.
  assert.equal(flatDeckAprons(ring, () => false, [1, 0]).length, 0);
});

test('laneStrips rejects diagonal mouth sweeps between laterally offset parallel fietspads and keeps symmetric endpoint steps', () => {
  // Two parallel east-west fietspads: west at y in [-1, 1] (x in [0, 10]), east shifted to y in [5, 7] (x in [18, 28]).
  // Carriageway between them x in [10, 18], y in [-5, 10].
  const westF: Vec2[] = [[0, -1], [10, -1], [10, 1], [0, 1]];
  const eastF: Vec2[] = [[18, 5], [28, 5], [28, 7], [18, 7]];
  const road: Vec2[] = [[10, -5], [18, -5], [18, 10], [10, 10]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(westF)] },
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(eastF)] },
      { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(road)] },
    ],
    kerbs: [],
    coverWays: [],
  } as never;
  const idx = new RoadIndex([cell]);
  // Cycleway runs straight along west, jogs across mouth, runs straight along east (da · db = 1, chord angle ~37° > 30°).
  const [way] = prepareWays(
    [{ id: 1, tags: { highway: 'cycleway' }, g: [[0, 0], [10, 0], [18, 6], [28, 6]] } as never],
    p => p as Vec2,
  );
  const { strips, stats } = planLaneStrips([way], idx);
  assert.equal(stats.mouths, 0, 'offset mouth must not be bridged diagonally');
  assert.equal(stats.ends.bent, 1, 'counted as bent mouth');
  assert.equal(strips.length, 2, 'split into two clean strips on either side');

  // Symmetric endpoint smoothing: on each straight strip, no endpoint step exceeds 1.15 * STRIP_STEP_M.
  for (const s of strips) {
    assert.ok(s.pts.length >= 4);
    const firstStep = Math.hypot(s.pts[1][0] - s.pts[0][0], s.pts[1][1] - s.pts[0][1]);
    const lastStep = Math.hypot(s.pts[s.pts.length - 1][0] - s.pts[s.pts.length - 2][0], s.pts[s.pts.length - 1][1] - s.pts[s.pts.length - 2][1]);
    assert.ok(firstStep <= STRIP_STEP_M * 1.15, `first step ${firstStep.toFixed(2)} m`);
    assert.ok(lastStep <= STRIP_STEP_M * 1.15, `last step ${lastStep.toFixed(2)} m`);
  }
});

/** The largest step between two points, looked at every tenth of the way: a cliff keeps its height, a slope is a tenth of it. */
const largestStep = (z: (t: number) => number | undefined): number => {
  let most = 0, last = z(0);
  for (let k = 1; k <= 10; k++) { const next = z(k / 10); if (next === undefined) continue; if (last !== undefined) most = Math.max(most, Math.abs(next - last)); last = next; }
  return most;
};

test('a cliff of 0.21 m is still a step of that height however closely it is looked at; a slope is not', () => {
  assert.ok(largestStep(t => (t < 0.43 ? 0.21 : 0)) >= 0.20);
  assert.ok(largestStep(t => (t < 0.43 ? 0.21 : t < 0.6 ? undefined : 0)) >= 0.20, 'a gap between the two hides nothing');
  assert.ok(largestStep(t => 0.25 * t) < 0.03);
});

test('ab2f0285 Wismarbrug (BRU2423) pinned on published extract: no paving-to-paving abutment cliff > 0.20 m', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.87841, 52.39327);
  const input = await store.cellInput(store.cellAt(x, y), 0);
  const built = buildCell(input);
  const hitIdx = new HitIndex([built], 2, undefined, [x - 22, y - 22, x + 22, y + 22]);
  const zAt = (dx: number, dy: number) => {
    const vis = hitIdx.at(x + dx, y + dy).filter(h => !h.cut);
    const top = vis[0];
    return top && topClass(top.layer) === 'road' ? { z: top.z, layer: top.layer } : null;
  };
  let maxSameLayerJump = 0;
  const stepIn = (p: Vec2, q: Vec2) => largestStep(t => zAt(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)?.z);
  for (let dx = -18; dx < 18; dx += 0.5) {
    for (let dy = -18; dy < 18; dy += 0.5) {
      const a = zAt(dx, dy);
      if (!a || a.layer !== 'paving') continue;
      for (const [nx, ny] of [[dx + 0.5, dy], [dx, dy + 0.5]]) {
        const b = zAt(nx, ny);
        if (!b || b.layer !== 'paving') continue;
        const jump = Math.abs(a.z - b.z);
        // A step stands within a hand; the pavement that slopes down to the quay's stone beside the bridge (cornerPaving.ts) does not.
        maxSameLayerJump = Math.max(maxSameLayerJump, jump < 0.20 ? jump : stepIn([dx, dy], [nx, ny]));
      }
    }
  }
  assert.ok(maxSameLayerJump < 0.20, `paving-to-paving jump at Wismarbrug abutment: ${maxSameLayerJump.toFixed(3)} m`);
});

test('39bfc01a Vondelpark footbridge (BRU2557) pinned on published extract: apron mask keeps surveyed paving over the bridge', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.86453, 52.35602);
  const input = await store.cellInput(store.cellAt(x, y), 0);
  const built = buildCell(input);
  const hitIdx = new HitIndex([built], 2, undefined, [x - 20, y - 20, x + 20, y + 20]);
  const roadIdx = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  let bareDeckOnSurvey = 0;
  for (let dx = -18; dx <= 18; dx += 0.5) {
    for (let dy = -18; dy <= 18; dy += 0.5) {
      if (!roadIdx.findAll(x + dx, y + dy).length) continue;
      const top = hitIdx.at(x + dx, y + dy).find(h => !h.cut);
      if (top?.layer === 'deckTop') bareDeckOnSurvey++;
    }
  }
  // Was 186 bareDeck samples before flatDeckAprons covered the extended approach!
  assert.ok(bareDeckOnSurvey < 25, `bareDeckOnSurvey=${bareDeckOnSurvey} (expected < 25)`);
});

test('01e0bffd Prinsengracht bridge (BRU0069) pinned on published extract: the deck\'s side stays under the pavement that slopes away beside it', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.88803, 52.3626), at: Vec2 = [x - 1.8, y - 2.6], { layers } = buildCell(await store.cellInput(store.cellAt(x, y), 0));
  const top = pavedTop(PAVED.flatMap(l => layers[l] ?? []) as unknown as MeshArrays[], [[at, [at[0] + 0.1, at[1]]]]), P = layers.deckBody!.positions;
  let seen = 0;
  for (let i = 0; i < P.length; i += 3) {
    if (Math.hypot(P[i] - at[0], P[i + 1] - at[1]) > 0.8) continue;
    seen++;
    assert.ok(P[i + 2] <= top(P[i], P[i + 1]) + 0.02, `the deck's side stands ${(P[i + 2] - top(P[i], P[i + 1])).toFixed(2)} m out of the pavement`);
  }
  assert.ok(seen > 0, 'the deck still ends there');
});

test('8aaf01b7 and 2b3657f8 Reguliersgracht at the Keizersgracht (BRU0039, BRU0038) pinned on published extract: open water before the arch, a railing over the whole opening, paving along the whole quay', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.89601, 52.363532), input = await store.cellInput(store.cellAt(x, y), 0), lines: { id: string; side: number; m: number }[] = [];
  parapetTrace.fn = (id, side, line, { level }) => { if (level === 0) lines.push({ id, side, m: line[line.length - 1].s - line[0].s }); };
  let layers: ReturnType<typeof buildCell>['layers'];
  try { ({ layers } = buildCell(input)); } finally { parapetTrace.fn = null; }
  // The head of land with its loose stones lay up to 1.5 m before the bridge's face, from 0 to 1.5 m into the opening.
  const Q = layers.quay!, loose: string[] = [];
  for (let t = 0; t < Q.indices.length; t += 3) {
    const [cx, cy] = [0, 1].map(k => (Q.positions[Q.indices[t] * 3 + k] + Q.positions[Q.indices[t + 1] * 3 + k] + Q.positions[Q.indices[t + 2] * 3 + k]) / 3);
    if (cx > x - 2 && cx < x - 0.3 && cy > y - 1.6 && cy < y - 0.4) loose.push(`${(cx - x).toFixed(1)},${(cy - y).toFixed(1)}`);
  }
  assert.deepEqual(loose, [], 'pieces of quay before the arch');
  const east = lines.filter(l => l.id === 'BRU0038' && l.side === -1).reduce((s, l) => s + l.m, 0);
  assert.ok(east > 17, `the railing on the east side is ${east.toFixed(1)} m long; it stopped at 12.7`);
  // The strip beside the parking bays, 20 m from the bridge.
  const [bx, by] = toLocal(4.89645, 52.363585), paved = pavedTop(PAVED.flatMap(l => layers[l] ?? []) as unknown as MeshArrays[], [[[bx - 6, by - 4], [bx + 6, by + 4]]]);
  let bare = 0;
  for (let i = 0; i + 2 < Q.positions.length; i += 3) {
    const [qx, qy] = [Q.positions[i], Q.positions[i + 1]];
    if (Math.hypot(qx - bx, qy - by) > 6 || Q.positions[i + 2] < 0) continue;
    if ([[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].every(([dx, dy]) => paved(qx + dx, qy + dy) === -Infinity)) bare++;
  }
  assert.equal(bare, 0, 'stones with bare land beside them');
});
