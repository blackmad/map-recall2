// Lane hitch-labels 2026-11-30: POI occlusion tested inside the full placement's walk (labelLayer occlusionInline,
// ownMap/labels.ts PlaceOptions.admit) instead of re-placing every candidate after dropping the hidden winners.
// The inline walk must draw what the rounds converged on, with no re-placements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeLabels, type LabelCandidate, type PlaceOptions } from '../ownMap/labels';
import { LabelLayer } from './overlays/labelLayer';
import { createLedger } from '../game/labelDrawLedger';
import type { LabelContext } from '../ownMap/labelPolicy';
import type { CameraFrame } from '../ownMap/mapCamera';
import type { Vec2 } from '../ownMap/frame';

const opts = (extra: Partial<PlaceOptions> = {}): PlaceOptions => ({
  project: p => ({ x: 400 + p[0], y: 300 - p[1], depth: 100 }), width: 800, height: 600, zoom: 17,
  advance: () => 6, fontSize: () => 12, ...extra,
});
const poi = (id: string, x: number, y: number, priority: number, text = id): LabelCandidate => ({ id, text, kind: 'poi', priority, at: [x, y] });

test('admit: absent places exactly as before; false frees the room for the next candidate; a point moves the label', () => {
  const list = [poi('a', 0, 0, 30, 'Alpha'), poi('b', 4, 2, 20, 'Bravo'), poi('c', 100, 50, 10, 'Charlie')];
  const plain = placeLabels(list, opts());
  assert.deepEqual(plain.map(l => l.id), ['a', 'c'], 'b collides with a');
  assert.deepEqual(placeLabels(list, opts({ admit: () => true })), plain, 'true everywhere is the plain walk');
  const asked: string[] = [];
  const out = placeLabels(list, opts({ admit: c => { asked.push(c.id); return c.id === 'a' ? false : c.id === 'c' ? [120, 60] as Vec2 : true; } }));
  assert.deepEqual(out.map(l => l.id), ['b', 'c'], 'a hidden: b takes its room in the same walk');
  assert.deepEqual(asked, ['a', 'b', 'c'], 'asked only for candidates with room, once each');
  assert.deepEqual([out[1].x, out[1].y], [520, 240], 'c drawn at the point admit gave');
  // A move onto a taken spot loses, as the re-placement would have.
  const blocked = placeLabels(list, opts({ admit: c => (c.id === 'c' ? [2, 1] as Vec2 : true) }));
  assert.deepEqual(blocked.map(l => l.id), ['a']);
});

function fakeContainer(): HTMLElement {
  const ctx = new Proxy({ measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => undefined), set: () => true,
  });
  const el = () => ({ style: {} as Record<string, string>, className: '', width: 0, height: 0, appendChild() {}, getContext: () => ctx });
  return { ownerDocument: { createElement: el }, appendChild() {} } as unknown as HTMLElement;
}
const frame = { viewport: { width: 800, height: 600 }, distance: 500 } as unknown as CameraFrame;
const policy = { isLabelled: () => true, hiddenName: '', hiddenNames: [], spoilerIndex: null, quizQuiet: false, revision: 'r1' } as unknown as LabelContext;

/** One full placement of a crowded square of POIs, some hidden, some seen through a frontage a few metres off. */
function place(inline: boolean, seed: number) {
  const perf = globalThis.performance as { now: () => number };
  const real = perf.now;
  let t = 10_000;
  perf.now = () => (t += 0.001);
  const g = globalThis as { __canalRecallLabelLedger?: unknown };
  const prior = g.__canalRecallLabelLedger;
  g.__canalRecallLabelLedger = createLedger();
  try {
    const layer = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, fade: false });
    layer.occlusionInline = inline;
    let s = seed;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
    const pois = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, text: `Place ${i}${'x'.repeat(i % 7)}`, kind: 'poi' as const, lngLat: [4.9 + rnd() * 0.002, 52.37 + rnd() * 0.0012] as [number, number], priority: Math.round(rnd() * 1000), minZoom: 0 }));
    layer.setPois(pois);
    const entries = [...(layer as unknown as { poiBuckets: Map<string, { c: LabelCandidate }[]> }).poiBuckets.values()].flat().map(e => e.c);
    const cx = entries.reduce((a, c) => a + c.at![0], 0) / entries.length, cy = entries.reduce((a, c) => a + c.at![1], 0) / entries.length;
    const project = (p: readonly number[]) => ({ x: 400 + (p[0] - cx) * 3, y: 300 - (p[1] - cy) * 3, depth: 100 });
    const hidden = new Set(pois.filter(() => rnd() < 0.3).map(p => p.id));
    const shift = new Map(pois.filter(() => rnd() < 0.3).map(p => [p.id, [rnd() * 8 - 4, rnd() * 8 - 4] as const]));
    const atOf = new Map(entries.map(c => [c.id, c.at!] as const));
    let tests = 0;
    layer.setOcclusion(c => { tests++; return hidden.has(c.id); }, id => { const d = shift.get(id), a = atOf.get(id)!; return d ? [a[0] + d[0], a[1] + d[1]] : null; });
    layer.draw(frame, [cx - 400, cy - 300, cx + 400, cy + 300], 17, 1, project, [cx, cy, 17, 0, 0]);
    return { placed: layer.placed.map(l => `${l.id}@${l.x!.toFixed(2)},${l.y!.toFixed(2)}`), rounds: layer.stats.replaceRounds, tests, occluded: layer.stats.occluded };
  } finally { perf.now = real; g.__canalRecallLabelLedger = prior; }
}

test('a full placement with occlusion inline draws what the re-placement rounds converged on, with no re-placement', () => {
  let compared = 0, replaced = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const rounds = place(false, seed), inline = place(true, seed);
    assert.equal(inline.rounds, 0, `seed ${seed}: no re-placement`);
    // The rounds stop after OCCLUSION_ROUNDS (3) and drop the late newcomers without filling their room; compare where they converged.
    if (rounds.rounds >= 3) continue;
    replaced += rounds.rounds;
    compared++;
    assert.deepEqual(inline.placed, rounds.placed, `seed ${seed}`);
    // The rounds also test winners a later round displaces, so they count as many hidden places or more.
    assert.ok(inline.occluded <= rounds.occluded, `seed ${seed}: hidden count`);
    assert.ok(inline.tests <= rounds.tests, `seed ${seed}: no more sightlines (${inline.tests} vs ${rounds.tests})`);
  }
  assert.ok(compared >= 20, `converged cases compared: ${compared}`);
  assert.ok(replaced >= compared, `the rounds re-placed in the compared cases (${replaced})`);
});
