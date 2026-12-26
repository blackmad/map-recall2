// Green beds level with the paving round them (greenBeds.ts; David on the Haarlemmer Houttuinen, 2026-12-19: "weird green gaps").
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { emptyMesh, offHeap, onHeap, vertex, type MeshArrays } from './drape.js';
import { BED_UNDER_M, raiseGreenBeds } from './greenBeds.js';
import { buildCell } from './groundCell.js';
import { GroundStore, toLocal } from './groundStore.js';
import { greenBeds } from '../../../scripts/own-ground/measure-green-beds.js';

type Z = (x: number, y: number) => number;
const quad = (m: MeshArrays, x0: number, y0: number, x1: number, y1: number, z: Z): MeshArrays => { const v = ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const).map(([x, y]) => vertex(m, x, y, z(x, y))); m.indices.push(v[0], v[1], v[2], v[0], v[2], v[3]); return m; };
/** Paving round a 4 x 4 m bed at (8..12, 8..12), in a 20 m square; `open`: the side y < 8 has none. */
const round = (z: Z, open = false): MeshArrays => { const m = emptyMesh(); if (!open) quad(m, 0, 0, 20, 8, z); quad(m, 0, 12, 20, 20, z); quad(m, 0, 8, 8, 12, z); return quad(m, 12, 8, 20, 12, z); };
const rect = [0, 0, 20, 20] as const;

test('a bed enclosed by a sidewalk comes up under its level as a whole, and keeps its slope', () => {
  const layers = { paving: round((x) => 0.14 + x * 0.05), park: quad(emptyMesh(), 8, 8, 12, 12, x => 0.02 + x * 0.05) };
  assert.equal(raiseGreenBeds(layers, rect).beds, 1);
  const p = layers.park.positions;
  for (const i of layers.park.indices) assert.ok(Math.abs(p[i * 3 + 2] - (0.14 - BED_UNDER_M + p[i * 3] * 0.05)) < 0.013, `${p[i * 3 + 2]}`);
});

test('a bed of bare soil or sand in the pavement comes up too', () => {
  for (const soil of ['bare', 'sand'] as const) {
    const layers = { paving: round(() => 0.14), [soil]: quad(emptyMesh(), 8, 8, 12, 12, () => 0.02) };
    assert.equal(raiseGreenBeds(layers, rect).beds, 1, soil);
    const { positions: p, indices } = layers[soil];
    for (const i of indices) assert.ok(Math.abs(p[i * 3 + 2] - (0.14 - BED_UNDER_M)) < 0.013, soil);
  }
});

test('a bed open on one side, level with its paving, or under a real step keeps its height', () => {
  for (const [z, open] of [[0.14, true], [0.04, false], [0.6, false]] as const) {
    const layers = { paving: round(() => z, open), park: quad(emptyMesh(), 8, 8, 12, 12, () => 0.02) };
    assert.equal(raiseGreenBeds(layers, rect).beds, 0, `${z} ${open}`);
    assert.ok(layers.park.positions.every((v, i) => i % 3 !== 2 || v === 0.02));
  }
});

test('a green slope keeps its height: its next step is green, not paving', () => {
  // 30 % across, so no two samples of the grid stand level; paving 12 cm over it on every side.
  const layers = { paving: round(x => 0.14 + x * 0.3), park: quad(emptyMesh(), 8, 8, 12, 12, x => 0.02 + x * 0.3) };
  assert.equal(raiseGreenBeds(layers, rect).beds, 0);
});

test('a fill running on under a lower cycle path does not come up through it', () => {
  const cycle = quad(emptyMesh(), 0, 0, 20, 4, () => 0.035), layers = { cycle, paving: quad(quad(quad(quad(emptyMesh(), 0, 4, 20, 8, () => 0.14), 0, 12, 20, 20, () => 0.14), 0, 8, 8, 12, () => 0.14), 12, 8, 20, 12, () => 0.14), park: quad(emptyMesh(), 8, 0, 12, 12, () => 0.02) };
  const { beds, from } = raiseGreenBeds(layers, rect);
  assert.equal(beds, 1);
  const { positions: p, indices: ix } = layers.park;
  assert.equal(from.get('park')!.length, ix.length / 3);
  let area = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    area += ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
    if ((p[a + 1] + p[b + 1] + p[c + 1]) / 3 < 3.5) assert.ok(Math.max(p[a + 2], p[b + 2], p[c + 2]) < 0.035);
  }
  assert.ok(Math.abs(area - 48) < 1e-6, `no hole: ${area}`);
});

test('a sunk bed joined to a large level lawn by a narrow neck lifts without lifting the lawn', () => {
  // 4 x 4 m sunk bed at (2..6, 8..12) joined by a 1 m neck (6..8, 9.5..10.5) to a 12 x 12 m (144 m2 > BED_MAX_M2) lawn at (8..20, 4..16).
  const paving = emptyMesh();
  // High paving (0.14) enclosing the small bed and neck; level paving (0.02) enclosing the large lawn.
  quad(paving, 0, 0, 8, 8, () => 0.14);
  quad(paving, 0, 12, 8, 20, () => 0.14);
  quad(paving, 0, 8, 2, 12, () => 0.14);
  quad(paving, 6, 8, 8, 9.5, () => 0.14);
  quad(paving, 6, 10.5, 8, 12, () => 0.14);
  quad(paving, 8, 0, 24, 4, () => 0.02);
  quad(paving, 8, 16, 24, 20, () => 0.02);
  quad(paving, 20, 4, 24, 16, () => 0.02);
  const park = emptyMesh();
  quad(park, 2, 8, 6, 12, () => 0.02);
  quad(park, 6, 9.5, 8, 10.5, () => 0.02);
  quad(park, 8, 4, 20, 16, () => 0.02);
  const layers = { paving, park };
  assert.equal(raiseGreenBeds(layers, [0, 0, 24, 20]).beds, 1);
  const { positions: p, indices: ix } = layers.park;
  let bedLifted = 0, lawnFlat = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    const cx = (p[a] + p[b] + p[c]) / 3, cz = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    if (cx < 5.5) { assert.ok(Math.abs(cz - (0.14 - BED_UNDER_M)) < 0.015, `bed should lift: ${cz}`); bedLifted++; }
    if (cx > 9) { assert.equal(cz, 0.02, `large lawn must stay flat: ${cz}`); lawnFlat++; }
  }
  assert.ok(bedLifted > 0 && lawnFlat > 0);
});

test('a sunk bed behind a narrow (<0.5 m) paving strip lifts without joining the lawn beyond it', () => {
  // 4 x 4 m sunk bed at (2..6, 8..12) separated from a 12 x 12 m lawn at (6.2..18.2, 4..16) by a 0.2 m paving strip (6.0..6.2),
  // which falls strictly between BED_RES_M = 0.5 m sample centers (5.75 and 6.25).
  const paving = emptyMesh();
  quad(paving, 0, 0, 6.2, 8, () => 0.14);
  quad(paving, 0, 12, 6.2, 20, () => 0.14);
  quad(paving, 0, 8, 2, 12, () => 0.14);
  quad(paving, 6.0, 8, 6.2, 12, () => 0.14);
  quad(paving, 6.2, 0, 22, 4, () => 0.02);
  quad(paving, 6.2, 16, 22, 20, () => 0.02);
  quad(paving, 18.2, 4, 22, 16, () => 0.02);
  const park = emptyMesh();
  quad(park, 2, 8, 6.0, 12, () => 0.02);
  quad(park, 6.2, 4, 18.2, 16, () => 0.02);
  const layers = { paving, park };
  assert.equal(raiseGreenBeds(layers, [0, 0, 22, 20]).beds, 1);
  const { positions: p, indices: ix } = layers.park;
  let bedLifted = 0, lawnFlat = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    const cx = (p[a] + p[b] + p[c]) / 3, cz = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    if (cx < 5.8) { assert.ok(Math.abs(cz - (0.14 - BED_UNDER_M)) < 0.015, `bed should lift: ${cz}`); bedLifted++; }
    if (cx > 6.5) { assert.equal(cz, 0.02, `lawn beyond strip must stay flat: ${cz}`); lawnFlat++; }
  }
  assert.ok(bedLifted > 0 && lawnFlat > 0);
});

// David's spot: the grass beds beside the kerb on the housing side (the spot worked out from his HUD, not a recorded pose),
// plus the two narrow-strip / narrow-neck leftovers on the Haarlemmer Houttuinen (local -799.1,1378.6 = 4.888243,52.382472)
// and nearby (4.889526,52.380163).
test('Haarlemmer Houttuinen and narrow-strip beds: no enclosed bed lies more than 5 cm under its paving', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const at = toLocal(4.888879, 52.382558), input = await store.cellInput(store.cellAt(at[0], at[1]), 0);
  const bedsOff = greenBeds(buildCell({ ...input, greenBeds: false }));
  const bedsOn = greenBeds(buildCell({ ...input, greenBeds: true }));
  const near = (beds: typeof bedsOff) => beds.filter(b => Math.hypot(b.x - at[0], b.y - at[1]) < 45);
  assert.ok(near(bedsOff).some(b => b.drop > 0.12 && b.m2 < 15), 'the bed was a pit');
  assert.deepEqual(near(bedsOn).filter(b => b.drop > 0.05), []);

  // Named regression 1: 4 m2 bed on Haarlemmer Houttuinen (local -799.1, 1378.6 / 4.888243,52.382472) that joined a 408 m2 lawn.
  const hh = toLocal(4.888243, 52.382472);
  const hhOff = bedsOff.find(b => Math.hypot(b.x - hh[0], b.y - hh[1]) < 1.5);
  const hhOn = bedsOn.find(b => Math.hypot(b.x - hh[0], b.y - hh[1]) < 1.5);
  assert.ok(hhOff && hhOff.drop > 0.1, `expected pit before at (-799.1,1378.6): ${hhOff?.drop}`);
  assert.ok(hhOn && hhOn.drop <= 0.05, `expected lifted bed at (-799.1,1378.6): ${hhOn?.drop}`);

  // Named regression 2: small bed behind a <0.5 m strip at 4.889526,52.380163.
  const s2 = toLocal(4.889526, 52.380163);
  const s2Off = bedsOff.find(b => Math.hypot(b.x - s2[0], b.y - s2[1]) < 1.5);
  const s2On = bedsOn.find(b => Math.hypot(b.x - s2[0], b.y - s2[1]) < 1.5);
  assert.ok(s2Off && s2Off.drop > 0.1, `expected pit before at 4.889526,52.380163: ${s2Off?.drop}`);
  assert.ok(s2On && s2On.drop <= 0.05, `expected lifted bed at 4.889526,52.380163: ${s2On?.drop}`);
});

test('a bed handed over in typed buffers comes up the same, to the bit', () => {
  const bed = emptyMesh();
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) quad(bed, 8 + i * 0.4, 8 + j * 0.4, 8.4 + i * 0.4, 8.4 + j * 0.4, x => 0.02 + x / 30);
  const typed = offHeap(bed);
  assert.ok((typed.positions as unknown) instanceof Float64Array && (typed.indices as unknown) instanceof Uint32Array);
  assert.deepEqual(onHeap(typed), { ...bed });
  const paving = round(x => 0.14 + x / 30), lists = { paving, park: onHeap(typed) }, buffers = { paving, park: typed };
  assert.equal(raiseGreenBeds(lists, rect).beds, 1);
  assert.equal(raiseGreenBeds(buffers, rect).beds, 1);
  assert.deepEqual(buffers.park, lists.park);
});
