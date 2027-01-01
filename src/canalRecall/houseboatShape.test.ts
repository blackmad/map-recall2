import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { boardingGreen } from './look/boards.js';
import { withLooks } from './houseboatLook.js';
import { packShape, readShape, settleVolumes, unpackShape, volumesIn, type BoatShape, type BoatVolume } from './houseboatShape.js';
import { houseboatFrame, houseboatGeometry, houseboatReceipt, type Houseboat } from './houseboats.js';
import { planGlazing, storeysOf } from './houseboatVolumes.js';

/** A 5 x 15 m boat in half-metre cells, 0.5 m of deck round it. */
const grid = (h: (a: number, b: number) => number) => Array.from({ length: 10 }, (_, j) => Array.from({ length: 30 }, (_, i) => h((i + 0.5) / 2 - 7.5, (j + 0.5) / 2 - 2.5)));

test('a flat cabin, a pitched roof, a sloping one and an upper floor are told apart', () => {
  const flat = readShape(grid(a => a < -5 ? 0.5 : 3.2), 15, 5)!;
  assert.deepEqual(flat.map(v => [v.roof, v.a0, v.a1, v.ridge]), [['flat', -5, 7.5, 3.2]]);
  const [gable] = readShape(grid((_, b) => 4.4 - 0.6 * Math.abs(b)), 15, 5)!;
  assert.equal(gable.roof, 'gable');
  assert.ok(Math.abs(gable.ridge - 4.4) < 0.1 && Math.abs(gable.eaves - 2.9) < 0.1, `${gable.eaves} to ${gable.ridge}`);
  assert.equal(readShape(grid((_, b) => 3 + 0.25 * b), 15, 5)![0].roof, 'lean');
  const upper = readShape(grid(a => a < 1 ? 2.9 : 5.4), 15, 5)!;
  assert.deepEqual(upper.map(v => v.ridge), [2.9, 5.4]);
  assert.equal(readShape(grid(() => 0.4), 15, 5), null, 'a bare deck has no shape');
  assert.equal(readShape(grid((a, b) => a * b > 0 ? 14 : 3), 15, 5), null, 'nor has a boat under a tree');
});

test('a shape survives packing, and turns with a frame that comes out the other way round', () => {
  const shape: BoatShape = { heading: 90, from: 'height', volumes: [{ a0: -6, a1: 0, b0: -2, b1: 1.5, eaves: 2.9, ridge: 3.6, roof: 'lean' }, { a0: 0, a1: 6, b0: -2, b1: 2, eaves: 5, ridge: 5, roof: 'flat' }] };
  assert.deepEqual(unpackShape(packShape(shape)), shape);
  assert.deepEqual(volumesIn(shape, 1, 0), shape.volumes);
  const turned = volumesIn(shape, -1, 0);
  assert.deepEqual(turned.map(v => [v.a0, v.a1, v.roof]), [[-6, -0, 'flat'], [-0, 6, 'lean']]);
  assert.deepEqual([turned[1].b0, turned[1].b1, turned[1].eaves, turned[1].ridge], [-1.5, 2, 3.6, 2.9]);
});

test('floors follow the wall, and openings stay on it without touching', () => {
  assert.deepEqual(storeysOf(2.6), { floors: [0], low: false });
  assert.equal(storeysOf(3.8).low, true);
  assert.equal(storeysOf(5.2).floors.length, 2);
  for (const style of ['sets', 'bars', 'modern', 'slits', 'square'] as const) for (const side of ['water', 'quay', 'end'] as const) for (let s = 0; s < 40; s++) {
    let k = s * 7919; const rnd = () => (k = (k * 16807 + 11) % 2147483647) / 2147483647, len = 2 + s * 0.4;
    const g = planGlazing(len, 0.5, 3.1, style, side, rnd).sort((p, q) => p.t - q.t);
    g.forEach((o, i) => { assert.ok(o.t - o.w / 2 > 0.2 && o.t + o.w / 2 < len, `${style} ${side} ${len}`); assert.ok(o.z1 > o.z0 + 0.3 && o.z1 < 3.1); if (i) assert.ok(o.t - o.w / 2 >= g[i - 1].t + g[i - 1].w / 2 + 0.1); });
  }
});

const flat = (a0: number, a1: number, h: number): BoatVolume => ({ a0, a1, b0: -1.8, b1: 1.8, eaves: h, ridge: h, roof: 'flat' });
const said = (v: readonly BoatVolume[]) => v.map(x => [x.role, x.ridge]);

test('David 2026-12-25, "are there that many two-story houseboats?": a raised part stands only where the photo shows one', () => {
  // w266604419 on the Prinsengracht: a low boat with branches over it, drawn 5.5 m high.
  const tree = [flat(-7.8, -5.5, 2.4), flat(-5.5, -0.3, 5.5), flat(-0.3, 4.3, 4.3), flat(4.3, 7.8, 2.3)];
  const one = settleVolumes(tree, 15.5, 3.7, { hull: 'ship', top: 'none', end: null });
  assert.equal(one.length, 1); assert.equal(one[0].role, 'cabin'); assert.ok(one[0].ridge < 2.6 && one[0].a1 - one[0].a0 > 15);
  // No photo: a hump too high for a steering house stays off as well.
  assert.ok(settleVolumes(tree, 15.5, 3.7, { hull: 'ship', top: null, end: null }).every(v => v.role === 'cabin' && v.ridge < 2.6));
  // A steering house stands about a metre over the roof, at the end the photo shows, also where the heights missed it.
  for (const end of [-1, 1] as const) {
    const [cabin, helm] = settleVolumes([flat(-9, 9, 2.1)], 20, 4, { hull: 'ship', top: 'wheelhouse', end });
    assert.equal(cabin.role, 'cabin'); assert.equal(helm.role, 'wheelhouse');
    assert.ok(helm.ridge - cabin.ridge >= 0.9 && helm.ridge - cabin.ridge <= 1.35 && helm.a1 - helm.a0 <= 4.4 && (helm.a0 + helm.a1) * end > 0);
  }
  // Two floors where the photo shows them, and only there; a tall ark with a cellar keeps its height and its one floor.
  assert.deepEqual(said(settleVolumes([flat(-7, 0, 2.8), flat(0, 7, 5.4)], 15, 5, { hull: 'flat', top: 'upper', end: 1 })), [['cabin', 2.8], ['upper', 5.4]]);
  assert.deepEqual(said(settleVolumes([flat(-7, 0, 2.8), flat(0, 7, 5.4)], 15, 5, { hull: 'flat', top: 'none', end: null })), [['cabin', 2.8]]);
  assert.deepEqual(said(settleVolumes([flat(-7, 7, 4.5)], 15, 5, { hull: 'flat', top: 'none', end: null })), [['cabin', 4.5]]);
});

test('what is drawn agrees with the photos from the water, boat by boat', () => {
  const water: Record<string, { hull?: string; top?: string }> = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/water-read.json', 'utf8')).boats;
  const n = { hull: 0, hullSame: 0, top: 0, topSame: 0 };
  for (const b of boats) {
    const w = water[b.id], draw = houseboatReceipt(b).draw, s = unpackShape(b.shape);
    if (!w || !s || draw === 'hidden' || draw === 'pontoon') continue;
    if (w.hull) { n.hull++; if ((w.hull === 'ship') === (draw !== 'ark')) n.hullSame++; }
    if (w.top) { n.top++; const has = (r: string) => s.volumes.some(v => v.role === r); if ((has('upper') ? 'upper' : has('wheelhouse') ? 'wheelhouse' : 'none') === (w.top === 'open' ? 'none' : w.top)) n.topSame++; }
  }
  assert.ok(n.hull > 1850 && n.hullSame / n.hull > 0.98 && n.topSame / n.top > 0.98, JSON.stringify(n));
});

const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/extracts/amsterdam/${f}`, 'utf8'));
const boats: Houseboat[] = withLooks(read('houseboats.json').boats, read('houseboat-looks.json')), byId = new Map(boats.map(b => [b.id, b]));
const draw = (b: Houseboat, forms = true) => houseboatGeometry(b, { lng: b.ring[0][0], lat: b.ring[0][1] }, { parts: true, look: true, forms })!;

test('David 2026-12-24, "more realistic / varied": every drawn boat has a shape, and rows differ', () => {
  const drawn = boats.filter(b => !['hidden', 'pontoon'].includes(houseboatReceipt(b).draw)), shapes = drawn.map(b => unpackShape(b.shape));
  assert.ok(shapes.every(Boolean), 'a shape for each');
  assert.ok(shapes.filter(s => s!.from === 'height').length > 2500, 'nearly all measured');
  assert.ok(shapes.filter(s => s!.volumes.length > 1).length > 700 && shapes.filter(s => s!.volumes.some(v => v.roof === 'gable')).length > 270);
  assert.ok(shapes.every(s => s!.volumes.every(v => v.role)), 'each settled against the photos');
  // The ten boats on the water round note 57ac4371 stand at different heights: they were 3.3 m each.
  const near = drawn.filter(b => Math.abs(b.ring[0][0] - 4.8932) < 0.002 && Math.abs(b.ring[0][1] - 52.3583) < 0.001);
  const tops = new Set(near.map(b => Math.round(Math.max(...draw(b).tris.filter(t => t.n[2] > 0.5 && t.p.some((p, k) => Math.hypot(p[0] - t.p[(k + 1) % 3][0], p[1] - t.p[(k + 1) % 3][1]) > 3)).flatMap(t => t.p.map(p => p[2]))) * 5)));
  assert.ok(near.length >= 6 && tops.size >= 6, `${tops.size} roof heights on ${near.length} boats`);
});

test('a drawn roof stands where it was measured; the walls use all their makes', () => {
  const makes = new Set<number>(); let off = 0, n = 0;
  for (const b of boats) {
    if (b.stale || houseboatReceipt(b).draw !== 'ark' || b.roof === 'round') continue;
    const s = unpackShape(b.shape), f = houseboatFrame(b, { lng: b.ring[0][0], lat: b.ring[0][1] });
    if (!s || !f) continue;
    const g = draw(b), high = Math.max(...s.volumes.map(v => v.ridge)), top = Math.max(...g.tris.filter(t => t.n[2] > 0.3 && t.p.some((p, k) => Math.hypot(p[0] - t.p[(k + 1) % 3][0], p[1] - t.p[(k + 1) % 3][1]) > 2.4)).flatMap(t => t.p.map(p => p[2])));
    n++; if (Math.abs(top - high) > 0.45) off++;
    for (const t of g.tris) if (t.boards) makes.add(t.boards);
  }
  assert.ok(off < n * 0.03, `${off} of ${n} roofs off their measured height`);
  assert.deepEqual([...makes].sort(), [1, 2, 3, 4, 5, 6]);
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map(m => boardingGreen(m as 1))).size, 6);
});

test('without its shape, or with the forms off, a boat is the one box of before', () => {
  const b = byId.get('w266659815')!, { shape: _, ...bare } = b;
  assert.equal(JSON.stringify(draw(b, false)), JSON.stringify(draw(bare)));
  assert.notEqual(JSON.stringify(draw(b)), JSON.stringify(draw(bare)));
});
