// A flat footprint's hidden top lies under the paving the survey draws on it (2026-12-19, the Westerdok drawbridge).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatDeckBody } from './decks.js';
import type { Vec2 } from './surface.js';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const RING: Vec2[] = [[-3, -12], [3, -12], [3, 12], [-3, 12]], water = (_x: number, y: number) => Math.abs(y) < 8, street = () => 0;
/** The highest corner of the top on the bank past y = `from`. */
const highest = (top: { positions: ArrayLike<number> }, at: (y: number) => boolean): number => { let z = -Infinity; for (let v = 0; v < top.positions.length; v += 3) if (at(top.positions[v + 1])) z = Math.max(z, top.positions[v + 2]); return z; };

test('a road over the whole footprint hides its grey top, on the bank and over the water', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => true });
  assert.ok(highest(top, () => true) < -0.05, 'every corner is under the street and under the land (-0.03)');
});
test('no surveyed surface on it: the top stays the deck the rider sees', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => false });
  assert.ok(Math.abs(highest(top, () => true) - 0.02) < 1e-6);
  assert.deepEqual(top.positions, flatDeckBody(RING, street, water).top.positions, 'the same top as without the rule');
});
test('paving on the south bank only: no triangle that reaches it keeps a raised corner over it', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: (_x, y) => y < -8 });
  assert.ok(highest(top, y => y < -8) < -0.05); assert.ok(highest(top, y => y > 0) > 0.01);
  for (let t = 0; t < top.indices.length; t += 3) { const p = [0, 1, 2].map(k => top.indices[t + k] * 3); if (p.some(v => top.positions[v + 1] < -8)) assert.ok(p.every(v => top.positions[v + 2] < 0.0201 && (top.positions[v + 1] >= -8 || top.positions[v + 2] < -0.05))); }
});

const EXTRACT = 'public/data/extracts/amsterdam/', haveCells = existsSync(`${EXTRACT}relief.bin`) || existsSync(EXTRACT);
test('a dry way deck keeps its top at the road: it shows where the surveyed road has a gap (Ringweg-West, 2026-12-20)', { skip: !haveCells, timeout: 120_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore'), { buildCell } = await import('./groundCell');
  const read = async (p: string) => { const b = readFileSync(EXTRACT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, dryWayDecks: 'registered' }); await store.init();
  // The end of auto-ringweg-west-3917-460, where check:viaducts read a step of 0.20 m between the road and the sunk top.
  const [x, y] = toLocal(4.842151, 52.36595), cell = buildCell(await store.cellInput(store.cellAt(x, y), 0)), m = cell.layers.deckTop!;
  let top = -Infinity; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (y - P[a + 1])) / d, v = ((P[b] - P[a]) * (y - P[a + 1]) - (x - P[a]) * (P[b + 1] - P[a + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v);
  }
  assert.ok(Number.isFinite(top), 'the deck has a top here');
  const under = store.surface.height(x, y) - top;
  assert.ok(under < 0.05, `the top lies ${under.toFixed(2)} m under the road`);
});

test('buildWaterMask does not clip bridge deck corners where deck ends meet land or approach rings', async () => {
  const { buildWaterMask, maskDistance } = await import('./water');
  // Canal runs east-west for y in [0, 12]; bridge deck crosses y in [0, 12], x in [-2.3, 2.3],
  // meeting an approach ring on land y in [-6, 0].
  const geo: { polygons: Vec2[][][]; shores: Vec2[][] } = {
    polygons: [[[[ -20, 0 ], [ 20, 0 ], [ 20, 12 ], [ -20, 12 ]]]],
    shores: [[[ -20, 0 ], [ 20, 0 ]], [[ 20, 12 ], [ -20, 12 ]]],
  };
  const deck: Vec2[] = [[-2.3, 0], [2.3, 0], [2.3, 12], [-2.3, 12]];
  const approach: Vec2[] = [[-2.3, -6], [2.3, -6], [2.3, 0], [-2.3, 0]];
  const mask = buildWaterMask(geo, -10, -8, 10, 16, 1, 4, [deck, approach]);
  const streetSdf = (x: number, y: number) => maskDistance({ ...mask, sdf: mask.sdfStreets }, x, y);
  for (const [label, x, y] of [
    ['SW corner', -2.15, 0.15],
    ['SE corner', 2.15, 0.15],
    ['NW corner', -2.15, 11.85],
    ['NE corner', 2.15, 11.85],
  ] as const) {
    const d = streetSdf(x, y);
    assert.ok(d > 0, `${label} (${x},${y}) should stay unclipped in sdfStreets (got ${d.toFixed(3)})`);
  }
});

test('Westerdok drawbridge (BRU0317, 4.8901,52.3883): abutment meets brick flush and deck corners stay unclipped', { skip: !haveCells, timeout: 120_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const { buildCell, MASK_RANGE_M } = await import('./groundCell');
  const { seamTears } = await import('./seamTears');
  const read = async (p: string) => { const b = readFileSync(EXTRACT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [tx, ty] = toLocal(4.890116, 52.388302);
  const input = await store.cellInput(store.cellAt(tx, ty), 0);
  // 1) Deck-to-brick abutment seam: closed as drawn, and even without the skirts no more than a kerb's half height stands
  // open. (Since 2026-12-22 seamTears also measures half-way along an edge: 7 cm there, on an edge level at both ends.)
  const noSkirt = buildCell({ ...input, seamSkirts: false });
  const at0317 = (layers: typeof noSkirt.layers) => seamTears(layers).list.filter(e => e.x >= -675 && e.x <= -668 && e.y >= 2024 && e.y <= 2028);
  const told = (l: ReturnType<typeof at0317>) => JSON.stringify(l.map(t => [t.layer, t.x.toFixed(2), t.y.toFixed(2), t.depth.toFixed(3)]));
  const drawn = at0317(buildCell(input).layers), steps = at0317(noSkirt.layers).filter(t => t.depth > 0.08);
  assert.equal(drawn.length, 0, `expected 0 abutment seam tears at BRU0317, got ${told(drawn)}`);
  assert.equal(steps.length, 0, `expected no step over 8 cm at BRU0317 without skirts, got ${told(steps)}`);
  // 2) Water mask G channel (sdfStreets) must not discard any of the four deck corners inside BRU0317.
  const m = noSkirt.mask!;
  const streetSdf = (x: number, y: number) => {
    const gx = (x - m.x0) / m.res - 0.5, gy = (y - m.y0) / m.res - 0.5;
    const i = Math.max(0, Math.min(m.width - 2, Math.floor(gx))), j = Math.max(0, Math.min(m.height - 2, Math.floor(gy)));
    const u = Math.max(0, Math.min(1, gx - i)), v = Math.max(0, Math.min(1, gy - j));
    const at = (ii: number, jj: number) => (m.texels[(jj * m.width + ii) * 2 + 1] / 255 * 2 - 1) * MASK_RANGE_M;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  for (const [label, x, y] of [
    ['SW corner', -673.9, 2026.55],
    ['SE corner', -669.4, 2026.20],
    ['NW corner', -672.8, 2037.80],
    ['NE corner', -668.4, 2037.65],
  ] as const) {
    const d = streetSdf(x, y);
    assert.ok(d > 0, `BRU0317 ${label} (${x},${y}) clipped by water mask (sdfStreets=${d.toFixed(3)})`);
  }
});

test('drawn street not in survey and street drawn 12 cm below riding surface still sink deckTop', () => {
  // No survey coverage (`covered: () => false`), but a drawn OSM path sits 12 cm below the riding surface.
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => false, drawn: () => -0.12 });
  assert.ok(highest(top, () => true) < -0.17, `expected top sunk below drawn street (-0.12), got ${highest(top, () => true).toFixed(3)}`);
});

test('wide flatDeckBody apron subdivides across its width so interior paving stays above it', () => {
  // 20 m wide flat deck whose south end sits over water and reaches onto a bank with a 15 cm concave dip in the middle.
  const wideRing: Vec2[] = [[-10, 0], [10, 0], [10, 12], [-10, 12]];
  const canal = (_x: number, y: number) => y > -2 && y < 10;
  const concave = (x: number, y: number) => (y < 0 ? (Math.abs(x) < 4 ? -0.15 : 0) : 0);
  const { top } = flatDeckBody(wideRing, concave, canal, 0.02, 0.45, { axis: [0, 1], covered: (_x, y) => y < 0 });
  // Sample the apron at (0, -2.5): without cross-subdivision, a 20 m chord between (-10,-2.5) and (10,-2.5) sits at -0.06, above -0.15.
  const P = top.positions, I = top.indices;
  let z = -Infinity;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((0 - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (-2.5 - P[a + 1])) / d, v = ((P[b] - P[a]) * (-2.5 - P[a + 1]) - (0 - P[a]) * (P[b + 1] - P[a + 1])) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) z = Math.max(z, P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v);
  }
  assert.ok(Number.isFinite(z) && z < -0.20, `expected subdivided apron under concave paving (-0.15), got ${z.toFixed(3)}`);
});

test('named deck-top leftovers stay under paving (BRU2373 path, OSM7039534 low road, BRU0147 rail bridge)', { skip: !haveCells, timeout: 120_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const { buildCell } = await import('./groundCell');
  const read = async (p: string) => { const b = readFileSync(EXTRACT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const STREET = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking'] as const;
  const sampleAt = (m: { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined, x: number, y: number): number => {
    if (!m?.indices?.length) return -Infinity;
    const P = m.positions, I = m.indices;
    let best = -Infinity;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1];
      if (x < Math.min(ax, bx, cx) - 1e-6 || x > Math.max(ax, bx, cx) + 1e-6 || y < Math.min(ay, by, cy) - 1e-6 || y > Math.max(ay, by, cy) + 1e-6) continue;
      const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v);
    }
    return best;
  };
  const SPOTS: [string, number, number][] = [
    ['BRU2373 path not in survey', 4.870317, 52.387425],
    ['OSM7039534 road under riding surface', 4.999131, 52.351181],
    ['BRU0147 rail bridge over road', 4.896798, 52.381356],
  ];
  for (const [label, lon, lat] of SPOTS) {
    const [cx, cy] = toLocal(lon, lat);
    const input = await store.cellInput(store.cellAt(cx, cy), 0);
    input.piers = [];
    const cell = buildCell(input);
    let coveredM2 = 0;
    for (let dy = -8; dy <= 8; dy += 0.5) for (let dx = -8; dx <= 8; dx += 0.5) {
      if (dx * dx + dy * dy > 64) continue;
      const x = cx + dx, y = cy + dy, tz = sampleAt(cell.layers.deckTop, x, y);
      if (tz === -Infinity) continue;
      let best = -Infinity;
      for (const l of STREET) best = Math.max(best, sampleAt(cell.layers[l], x, y));
      if (tz > best && tz - best < 0.1) coveredM2 += 0.25;
    }
    assert.ok(coveredM2 < 2.0, `${label}: expected < 2.0 m² of paving under deckTop within 8 m, got ${coveredM2.toFixed(2)} m²`);
  }
});
