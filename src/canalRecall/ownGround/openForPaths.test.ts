import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { buildCell } from './groundCell.ts';
import { GroundStore, toLocal } from './groundStore.ts';
import { openForPaths } from './parks.ts';
import type { Vec2 } from './surface.ts';
import { quayWallMesh, type WaterGeometry } from './water.ts';
import { fitLightDeck, LIGHT_DIP_M, LIGHT_SIDE_M, toBankTops, wayDeckProfile } from './wayDecks.ts';

const line: Vec2[] = [[0, 0], [20, 0]], flat = () => 0, span = (r: Vec2[]) => [r[0][0], r[r.length - 1][0]].map(v => +v.toFixed(2));

test('a wall opens the path width where a path crosses it', () => {
  const runs = openForPaths(line, [{ points: [[10, -5], [10, 5]], half: 1 }], flat);
  assert.deepEqual(runs.map(span), [[0, 8.7], [11.3, 20]]);
});

test('a path beside the wall leaves it whole', () => {
  assert.deepEqual(openForPaths(line, [{ points: [[0, 2], [20, 2]], half: 1 }], flat), [line]);
});

test('a bridge well over the wall passes over it; one at its foot opens it', () => {
  const over = { points: [[10, -5], [10, 5]] as Vec2[], half: 1 };
  assert.deepEqual(openForPaths(line, [{ ...over, deck: () => 4 }], flat), [line]);
  assert.equal(openForPaths(line, [{ ...over, deck: () => 0.2 }], flat).length, 2);
});

// Feedback 9f353ddb, "this bridge has issues still (brown wall)": a 0.8 m park wall stood across both ends of the deck.
test('Geert Geertsenbrug: no wall or fence stands on the bridge', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const a = toLocal(4.849515, 52.374051), b = toLocal(4.84994, 52.374141), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  const { positions: p, indices } = buildCell(await store.cellInput(store.cellAt(a[0], a[1]), 0)).layers.furniture!;
  const on = new Set<string>();
  for (const i of indices) {
    const x = p[i * 3] - a[0], y = p[i * 3 + 1] - a[1], s = x * ux + y * uy, o = y * ux - x * uy;
    if (s > 0 && s < l && Math.abs(o) < 2.5) on.add(`${s.toFixed(1)} m along, ${o.toFixed(1)} m across`);
  }
  assert.deepEqual([...on], []);
});

test('light footbridge on a flat footprint: toBankTops, LIGHT_DIP_M and fitLightDeck lift a sagging deck level between banks', () => {
  // Canal hollow from x = 9..21 (water 10..20): banks at z = 0, hollow sagging to z = -0.8 m.
  const wet = (x: number) => x >= 10 && x <= 20;
  const flat = (x: number, y: number) => x >= 9 && x <= 21 && Math.abs(y) <= 1.5;
  const ground = (x: number) => (x < 9 || x > 21 ? 0 : x < 10 ? -0.8 * (x - 9) : x > 20 ? -0.8 * (21 - x) : -0.8);
  const pts: Vec2[] = [[10, 0], [20, 0]];
  const extended = toBankTops(pts, wet, ground);
  assert.ok(extended && extended[0][0] <= 7.5 && extended[extended.length - 1][0] >= 22.5, 'toBankTops climbs to both bank tops');
  const p = wayDeckProfile('light-1', 'Test Footbridge', pts, 1, wet, flat, ground, false, { hole: true, bank: true, ends: true, hard: () => false, dip: LIGHT_DIP_M });
  assert.ok(p && p.overFlat && p.light && p.banks?.length === 2, 'lifted as a light overFlat deck with bank ranges');
  fitLightDeck(p, flat);
  assert.ok(Math.abs(p.halfWidth[0] - (1.5 + LIGHT_SIDE_M)) < 0.3, 'fitLightDeck widens to footprint + LIGHT_SIDE_M');
  // A level bridge with no sag gets no lifting deck.
  assert.equal(wayDeckProfile('light-flat', 'Flat', pts, 1, wet, flat, () => 0, false, { hole: true, bank: true, ends: true, hard: () => false, dip: LIGHT_DIP_M }), null);
});

test('quayWallMesh subdivides sharply curving banks and closes the inland coping edge', () => {
  const geo: WaterGeometry = { polygons: [], shores: [[[0, 0], [0, 8]]], shoreLevels: [-2] };
  // Raised bank hump around y = 4, sloping down inland (x > 0).
  const ground = (x: number, y: number) => -1.5 + 0.9 * Math.exp(-((y - 4) ** 2) / 2 - Math.max(0, x) * 0.8);
  const m = quayWallMesh(geo, ground, -2, 4, 0.45);
  // Adaptive subdivision produces far more vertices than two 4 m segments.
  assert.ok(m.positions.length / 3 > 40, 'shore subdivided along curved bank');
  // Every upward-facing coping triangle centroid stays close to the ground surface (no 4 m chord flying over the lawn).
  let maxGap = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3;
    const nz = (m.positions[b] - m.positions[a]) * (m.positions[c + 1] - m.positions[a + 1]) - (m.positions[b + 1] - m.positions[a + 1]) * (m.positions[c] - m.positions[a]);
    if (nz <= 1e-4) continue;
    const cx = (m.positions[a] + m.positions[b] + m.positions[c]) / 3;
    const cy = (m.positions[a + 1] + m.positions[b + 1] + m.positions[c + 1]) / 3;
    const cz = (m.positions[a + 2] + m.positions[b + 2] + m.positions[c + 2]) / 3;
    maxGap = Math.max(maxGap, Math.abs(cz - ground(cx, cy)));
  }
  assert.ok(maxGap < 0.25, `coping hugs curved bank (maxGap=${maxGap.toFixed(3)})`);
});

test('Geert Geertsenbrug (30487702): level deck with no sag and sealed quay corners', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const a = toLocal(4.849515, 52.374051), b = toLocal(4.84994, 52.374141), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const input = await store.cellInput(store.cellAt(a[0], a[1]), 0);
  const deck = input.decks.find(d => d.profile.id === 'OSM30487702');
  assert.ok(deck && deck.profile.overFlat && deck.profile.light, 'Geert Geertsenbrug has a light overFlat lifting deck');
  // Measure sag under the chord between its approaches (was ~0.9 m before).
  const zs: number[] = [];
  for (let d = -4; d <= l + 4; d += 0.5) zs.push(store.surface.height(a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l));
  let sag = 0;
  for (let i = 0; i < zs.length; i++) sag = Math.max(sag, zs[0] + (zs[zs.length - 1] - zs[0]) * i / (zs.length - 1) - zs[i]);
  assert.ok(sag < 0.35, `Geert Geertsenbrug sag ${sag.toFixed(2)} m < 0.35 m`);
  // Quay coping at the east-south corner (-3408.5, 453) is subdivided so no coping triangle drifts > 0.15 m from the surface.
  const qm = buildCell(input).layers.quay!;
  const P = qm.positions, I = qm.indices;
  let cornerTris = 0;
  for (let t = 0; t < I.length; t += 3) {
    const i0 = I[t] * 3, i1 = I[t + 1] * 3, i2 = I[t + 2] * 3;
    const nz = (P[i1] - P[i0]) * (P[i2 + 1] - P[i0 + 1]) - (P[i1 + 1] - P[i0 + 1]) * (P[i2] - P[i0]);
    if (nz <= 1e-4) continue;
    const cx = (P[i0] + P[i1] + P[i2]) / 3, cy = (P[i0 + 1] + P[i1 + 1] + P[i2 + 1]) / 3, cz = (P[i0 + 2] + P[i1 + 2] + P[i2 + 2]) / 3;
    if (cx < -3411 || cx > -3406 || cy < 449 || cy > 457) continue;
    cornerTris++;
    assert.ok(Math.abs(cz - store.surface.height(cx, cy)) < 0.15, `corner coping at (${cx.toFixed(1)},${cy.toFixed(1)}) hugs surface`);
  }
  assert.ok(cornerTris >= 8, `east-south corner coping subdivided (${cornerTris} tris)`);
});
