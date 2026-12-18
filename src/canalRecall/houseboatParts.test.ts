import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TriSink, drawOpening, loftedHull, planOpenings, strut, type BoatXY } from './houseboatParts.ts';

const frame: BoatXY = { at: (a, b, z) => [a, b, z], dir: (a, b, z) => [a, b, z] };
// The generator's hash (FNV-1a over `seed:salt`), 0-1.
const rnd = (seed: number) => (salt: string) => { let h = 2166136261; for (const c of `${seed}:${salt}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

test('planOpenings: openings stay on the wall and never overlap', () => {
  for (const vocab of ['ark-water', 'ark-quay', 'hullbox-water', 'hullbox-quay', 'hold'] as const) for (const seed of [1, 7, 42]) for (const [s, e] of [[-6, 6], [6, -6], [-2, 3]]) {
    const plan = planOpenings(s, e, vocab, rnd(seed)), lo = Math.min(s, e), hi = Math.max(s, e);
    const spans = plan.map(o => [o.a - o.w / 2, o.a + o.w / 2]).sort((x, y) => x[0] - y[0]);
    for (const [a0, a1] of spans) assert.ok(a0 >= lo - 1e-9 && a1 <= hi + 1e-9, `${vocab}: opening inside the wall`);
    for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] >= spans[i - 1][1] - 1e-9, `${vocab}: no overlap`);
  }
});

test('planOpenings: each wall speaks its vocabulary', () => {
  const water = planOpenings(-8, 8, 'ark-water', rnd(3)), quay = planOpenings(-8, 8, 'ark-quay', rnd(3)), hold = planOpenings(-10, 10, 'hold', rnd(3));
  assert.equal(water[0].kind, 'slider', 'a sliding door by the deck end');
  assert.ok(water[0].a < 0, 'planned from the deck end (start)');
  assert.ok(!quay.some(o => o.kind === 'slider' || o.kind === 'picture'), 'the quay side has no slider or picture window');
  const blank = quay.find(o => o.kind === 'blank')!;
  assert.ok(blank && blank.a > 4, 'a blank utility stretch at the far end');
  assert.ok(hold.filter(o => o.kind === 'porthole').length >= 8 && hold.some(o => o.kind === 'blank'), 'a hold side: portholes and one blank stretch');
  const widths = new Set(planOpenings(-8, 8, 'hullbox-water', rnd(5)).map(o => o.w.toFixed(2)));
  assert.ok(widths.size > 1, 'mixed widths');
});

test('drawOpening: far is cheap, near adds the sill, mullion and porthole rim', () => {
  const far = new TriSink(), near = new TriSink();
  for (const kind of ['window', 'picture', 'slider', 'small', 'porthole'] as const) {
    drawOpening(far, frame, { a: 0, w: kind === 'porthole' ? 0.32 : 1.4, kind }, 2, 0.5, 'far');
    drawOpening(near, frame, { a: 0, w: kind === 'porthole' ? 0.32 : 1.4, kind }, 2, 0.5, 'near');
  }
  assert.ok(far.tris.length <= 20, `far openings ${far.tris.length}`);
  assert.ok(near.tris.length > far.tris.length * 2, `near openings ${near.tris.length}`);
  assert.ok(far.tris.every(t => t.p.every(p => p[1] > 2)), 'drawn proud of the wall face');
});

test('strut: four outward faces with unit normals', () => {
  const s = new TriSink();
  strut(s, [0, 0, 0], [0, 0, 5], 0.2, '#000000');
  assert.equal(s.tris.length, 8);
  for (const t of s.tris) assert.ok(Math.abs(Math.hypot(...t.n) - 1) < 1e-9 && Math.abs(t.n[2]) < 1e-9);
});

test('loftedHull: closed sides from the waterline to the sheer, deck above the waterline, either stern', () => {
  const plan: [number, number][] = [[-10, 0], [-7, -2.4], [8, -2.4], [10, -1.5], [10, 1.5], [8, 2.4], [-7, 2.4]];
  for (const stern of [1, -1] as const) {
    const s = new TriSink();
    const hull = loftedHull(s, frame, plan, stern, 20, 4.8, -0.1, 0.9, { hull: '#2c3a4a', gunwale: '#f1ece0', deck: '#b08a5c' }, 24);
    assert.equal(hull.stations, 24);
    assert.ok(s.tris.length < 400, `hull triangles ${s.tris.length}`);
    const zs = s.tris.flatMap(t => t.p.map(p => p[2]));
    assert.ok(Math.min(...zs) >= -0.1 - 1e-9 && Math.max(...zs) < 2.1);
    assert.ok(Math.abs(hull.deckAt(0, 0) - 0.9) < 0.02, `deck amidships at the hull top (${hull.deckAt(0, 0)})`);
    const bowA = stern > 0 ? -9.5 : 9.5;
    assert.ok(hull.deckAt(bowA, 0) > hull.deckAt(-bowA, 0), 'sheer rises more at the bow');
  }
});
