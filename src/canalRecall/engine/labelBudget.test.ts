// Budgeted full label placements from the air (lane R3-F #241, `?labelBudget=0` off): the placement walk is resumable
// (ownMap/labels.ts LabelPlacement), a full placement over its per-frame budget finishes on later frames with the
// same winners, and while panning from the air full placements come at most every `movingCadenceMs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LabelPlacement, placeLabels, type LabelCandidate, type PlaceOptions } from '../ownMap/labels';
import { AERIAL_POI_PER_M, AERIAL_POI_STICKY, LabelLayer, rankAerialPois, STICKY_PRIORITY, type LabelPose } from './overlays/labelLayer';
import type { LabelContext } from '../ownMap/labelPolicy';
import type { OverviewData } from '../ownMap/overviewFormat';
import type { CameraFrame } from '../ownMap/mapCamera';

const project = (p: readonly number[]) => ({ x: 400 + p[0], y: 300 - p[1], depth: 100 });
const options: PlaceOptions = { project, width: 800, height: 600, zoom: 16, advance: () => 6, fontSize: () => 12, repeatDistance: 260 };

function candidates(): LabelCandidate[] {
  const out: LabelCandidate[] = [];
  for (let i = 0; i < 40; i++) {
    const y = -290 + i * 15;
    out.push({ id: `s${i}`, text: `Street ${i % 7}`, kind: 'street', priority: 1000 + (i * 37) % 101, path: [[-380, y], [-100, y + 4], [200, y], [380, y - 3]] });
    out.push({ id: `p${i}`, text: `Place ${i}`, kind: 'poi', priority: 500 + (i * 53) % 97, at: [-350 + (i * 83) % 700, -280 + (i * 47) % 560] });
  }
  return out;
}

test('LabelPlacement run to the end is placeLabels, byte for byte', () => {
  const p = new LabelPlacement(candidates(), options);
  assert.equal(p.step(), true);
  assert.deepEqual(p.out, placeLabels(candidates(), options));
  assert.ok(p.out.length > 10, `placed ${p.out.length}`);
});

test('LabelPlacement in slices: resumes where it stopped and ends with the same labels', () => {
  let t = 0;
  const clock = () => t;
  const sliced = new LabelPlacement(candidates(), { ...options, project: q => { t += 1; return project(q); } });
  let steps = 0;
  while (!sliced.step(t + 6, clock)) { steps++; assert.ok(sliced.walked > 0 && sliced.walked < sliced.total); }
  assert.ok(steps >= 3, `steps ${steps}`);
  assert.deepEqual(sliced.out, placeLabels(candidates(), options));
});

function fakeContainer(): HTMLElement {
  const ctx = new Proxy({ measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => undefined), set: () => true,
  });
  const el = () => ({ style: {} as Record<string, string>, className: '', width: 0, height: 0, appendChild() {}, getContext: () => ctx });
  return { ownerDocument: { createElement: el }, appendChild() {} } as unknown as HTMLElement;
}
function overview(): OverviewData {
  const streets = [];
  for (let i = 0; i < 30; i++) {
    const y = -1500 + i * 100;
    for (let x = -1500; x < 1500; x += 250) streets.push({ name: `Street ${i}`, cls: 'tertiary', points: [[x, y], [x + 120, y], [x + 240, y]] });
  }
  return { bounds: [-1500, -1500, 1500, 1500], water: [], parks: [], streets, waterLines: [], hoods: [{ name: 'Centrum', at: [0, 0] }], landuse: [], rail: [], piers: [], pierLines: [], hoodRings: [] } as unknown as OverviewData;
}
const frame = { viewport: { width: 800, height: 600 }, distance: 500 } as unknown as CameraFrame;
const view: [number, number, number, number] = [-400, -300, 400, 300];
const policy = { isLabelled: () => true, hiddenName: '', spoilerIndex: null, quizQuiet: false, revision: 'r' } as unknown as LabelContext;
const layer = (budget: number | null, cadence: number | null = null) => {
  const l = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, schedule: step => step() });
  l.setOverview(overview());
  l.placeBudgetMs = budget; l.movingCadenceMs = cadence;
  return l;
};
const ids = (l: LabelLayer) => l.placed.map(p => `${p.id}:${p.text}`).sort();

test('a budgeted full placement over its budget finishes on later frames with the unbudgeted winners', () => {
  const plain = layer(null), budgeted = layer(1e-6);
  const pose = (k: number): LabelPose => [k * 0.02, 0, 16, 0, 0]; // a creeping camera: drawn every frame, never "moved enough"
  plain.draw(frame, view, 16, 1, project, pose(0));
  let frames = 0;
  for (; frames < 200; frames++) { budgeted.draw(frame, view, 16, 1, project, pose(frames)); if (budgeted.stats.full) break; }
  assert.ok(budgeted.stats.slicedFrames >= 2, `sliced over ${budgeted.stats.slicedFrames} frames`);
  assert.equal(budgeted.stats.full, 1);
  assert.deepEqual(ids(budgeted), ids(plain));
  assert.ok(plain.placed.length > 5);
  // The next frame re-places those winners (between full placements).
  budgeted.draw(frame, view, 16, 1, project, pose(frames + 1));
  assert.deepEqual(ids(budgeted), ids(plain));
});

test('off (null budget) and within budget: the placement is the unbudgeted one', () => {
  const plain = layer(null), roomy = layer(1e9);
  plain.draw(frame, view, 16, 1, project, [0, 0, 16, 0, 0]);
  roomy.draw(frame, view, 16, 1, project, [0, 0, 16, 0, 0]);
  assert.deepEqual(roomy.placed, plain.placed);
  assert.equal(roomy.stats.slicedFrames, 0);
});

test('panning from the air: full placements wait for the cadence, not ~24 px of travel', () => {
  const ride = layer(null), aerial = layer(1e9, 60_000);
  for (let k = 0; k < 5; k++) for (const l of [ride, aerial]) l.draw(frame, view, 16, 1, project, [k * 200, 0, 16, 0, 0]);
  assert.equal(ride.stats.full, 5);
  assert.equal(aerial.stats.full, 1);
  assert.equal(aerial.stats.winnersOnly, 4);
});

test('clipped tries (default) place exactly what every try along the run places, also when a run projects far off screen', () => {
  let seed = 7;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  // Points past y = 1000 m run toward the eye's foot: they project up to ~10^6 px below the screen (the aerial case).
  const far = (p: readonly number[]) => ({ x: 400 + p[0], y: p[1] < 1000 ? 300 - p[1] / 4 : 300 + 1e6 / Math.max(1, 2000 - p[1]), depth: 10 });
  let placed = 0;
  for (let trial = 0; trial < 20; trial++) {
    const list: LabelCandidate[] = Array.from({ length: 50 }, (_, i) => {
      const x0 = -500 + rand() * 1000, y0 = -800 + rand() * 1600, dx = (rand() - 0.5) * 200, dy = 40 + rand() * 120;
      return { id: `r${i}`, text: `Street ${i % 9}${'x'.repeat(i % 5)}`, kind: 'street', priority: Math.floor(rand() * 100), path: Array.from({ length: 6 + (i % 30) }, (_, k) => [x0 + dx * k * 0.1 + Math.sin(k) * 20, y0 + dy * k] as [number, number]) };
    });
    const o = { ...options, project: far };
    const clipped = placeLabels(list, o), every = placeLabels(list, { ...o, clipTries: false });
    assert.deepEqual(clipped, every, `trial ${trial}`);
    placed += clipped.length;
  }
  assert.ok(placed > 40, `placed ${placed}`);
  assert.deepEqual(placeLabels(candidates(), options), placeLabels(candidates(), { ...options, clipTries: false }));
});

test('from the air only signature-landmark POIs keep their names; streets, hoods and game points stay (aerialPoisOnly)', () => {
  const pois = Array.from({ length: 12 }, (_, i) => ({ id: `poi${i}`, text: `Cafe ${i}`, kind: 'poi' as const, priority: i < 2 ? 5200 : 300, lngLat: [0, 0] as [number, number], aerial: i < 2 }));
  // Spread the POIs over the view (local metres = px under `project`): lngLat is unused once `at` is set by setPois.
  const make = (only: boolean) => {
    const l = layer(null);
    l.setPois(pois.map((p, i) => ({ ...p, lngLat: [4.9 + (i % 4) * 0.002 - 0.003, 52.37 + Math.floor(i / 4) * 0.0015 - 0.0015] as [number, number] })));
    l.setPoints('game', [{ id: 'dest', text: 'Destination', kind: 'poi', priority: 1, lngLat: [4.9, 52.37] }]);
    l.aerialPoisOnly = only;
    l.draw(frame, view, 17, 1, project, [0, 0, 17, 0, 0]);
    return l.placed.reduce((o: Record<string, string[]>, p) => { (o[p.kind] ??= []).push(p.id); return o; }, {});
  };
  const all = make(false), air = make(true);
  assert.ok((all.poi ?? []).filter(id => id.startsWith('poi')).length > 4, JSON.stringify(all));
  assert.deepEqual((air.poi ?? []).filter(id => id.startsWith('poi')).sort(), (all.poi ?? []).filter(id => id === 'poi0' || id === 'poi1').sort());
  assert.ok(air.poi?.includes('dest'), 'the game point stays');
  assert.deepEqual(air.street?.length, all.street?.length);
  assert.deepEqual(air.hood, all.hood);
});

test('sticky winners from the air: a placed name keeps its place unless a challenger outranks it by the margin; churn counted', () => {
  const run = (sticky: boolean, challenger: number) => {
    const l = layer(null);
    l.sticky = sticky;
    const at = (dx: number) => [4.902 + dx, 52.3705] as [number, number];
    // Two names a few px apart: only one fits.
    l.setPois([{ id: 'a', text: 'Alpha Hall', kind: 'poi', priority: 300, lngLat: at(0) }, { id: 'b', text: 'Beta Hall', kind: 'poi', priority: 200, lngLat: at(0.00005) }]);
    l.draw(frame, view, 17, 1, project, [0, 0, 17, 0, 0]);
    const first = l.placed.filter(p => p.kind === 'poi').map(p => p.id);
    l.setPois([{ id: 'a', text: 'Alpha Hall', kind: 'poi', priority: 300, lngLat: at(0) }, { id: 'b', text: 'Beta Hall', kind: 'poi', priority: challenger, lngLat: at(0.00005) }]);
    l.draw(frame, view, 17, 1, project, [0, 0.02, 17, 0, 0]);
    return { first, second: l.placed.filter(p => p.kind === 'poi').map(p => p.id), churn: l.stats.lastChurn };
  };
  assert.deepEqual(run(false, 1000).first, ['a']);
  assert.deepEqual(run(false, 1000).second, ['b'], 'without stickiness the new top name takes the place');
  const kept = run(true, 1000);
  assert.deepEqual(kept.second, ['a'], 'sticky: a challenger within the margin does not');
  assert.equal(kept.churn, 0);
  assert.deepEqual(run(true, 300 + STICKY_PRIORITY + 1).second, ['b'], 'a challenger past the margin does');
  assert.equal(run(false, 1000).churn, 2);
});

test('from the air a neighbourhood with two anchors (Chassébuurt, a split polygon) is named once', () => {
  const run = (once: boolean) => {
    const l = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true });
    l.setOverview({ ...overview(), streets: [], hoods: [{ name: 'Chassébuurt', at: [-300, 100] }, { name: 'Chassébuurt', at: [250, -100] }] } as unknown as OverviewData);
    l.hoodsOnce = once;
    l.draw(frame, view, 16, 1, project, [200, -50, 16, 0, 0]);
    return l.placed.filter(p => p.kind === 'hood').map(p => p.id);
  };
  assert.deepEqual(run(false).sort(), ['h0', 'h1']);
  assert.deepEqual(run(true), ['h1'], 'the anchor nearest the view centre');
});

test('a budgeted full placement cut at its budget finishes while the camera holds still', () => {
  const l = layer(1e-6);
  const pose: LabelPose = [0, 0, 16, 0, 0];
  for (let k = 0; k < 200 && !l.stats.full; k++) l.draw(frame, view, 16, 1, project, pose);
  assert.equal(l.stats.full, 1, 'the same pose every frame does not strand the placement');
  const plain = layer(null);
  plain.draw(frame, view, 16, 1, project, pose);
  assert.deepEqual(ids(l), ids(plain));
  // The labels' fade-in (#288) redraws a still camera until it settles (~300 ms of frames).
  const perf = performance as { now: () => number }, real = perf.now;
  let t = real.call(performance);
  perf.now = () => (t += 20);
  try { for (let k = 0; k < 50 && l.fade?.active; k++) l.draw(frame, view, 16, 1, project, pose); } finally { perf.now = real; }
  assert.equal(l.fade?.active, false, 'the fade settles');
  const skipped = l.stats.skipped;
  l.draw(frame, view, 16, 1, project, pose);
  assert.equal(l.stats.skipped, skipped + 1, 'done: a still camera skips again');
});

test('from the air at most aerialPoiMax map POIs compete, nearest and most prominent first; hoods, streets and game points uncapped', () => {
  // 24 signature landmarks on a 6 x 4 grid over the view, every one far enough from the others to fit.
  const pois = Array.from({ length: 24 }, (_, i) => ({ id: `lm${i}`, text: `Hall ${i}`, kind: 'poi' as const, priority: 5200 + (i * 7) % 23, aerial: true,
    lngLat: [4.9 + ((i % 6) - 2.5) * 0.0016, 52.37 + (Math.floor(i / 6) - 1.5) * 0.0012] as [number, number] }));
  const make = (max: number | null) => {
    const l = layer(null);
    l.setPois(pois);
    l.setPoints('game', [{ id: 'dest', text: 'Destination', kind: 'poi', priority: 1, lngLat: [4.9, 52.37] }]);
    l.aerialPoisOnly = true;
    l.aerialPoiMax = max;
    l.draw(frame, view, 17, 1, project, [0, 0, 17, 0, 0]);
    return l.placed.reduce((o: Record<string, string[]>, p) => { (o[p.kind] ??= []).push(p.id); return o; }, {});
  };
  const all = make(null), capped = make(5), none = make(0);
  const map = (o: Record<string, string[]>) => (o.poi ?? []).filter(id => id.startsWith('lm'));
  assert.ok(map(all).length > 10, `uncapped ${map(all).length}`);
  assert.ok(map(capped).length <= 5 && map(capped).length >= 3, JSON.stringify(capped));
  assert.deepEqual(map(none), []);
  for (const o of [capped, none]) {
    assert.ok(o.poi?.includes('dest'), 'the game point stays');
    assert.ok((o.street?.length ?? 0) >= (all.street?.length ?? 0), 'streets keep their places (more fit once POIs make room)');
    assert.deepEqual(o.hood, all.hood);
  }
});

test('the aerial cap ranks priority less distance, so a near landmark beats a far one that scores higher; winners hold', () => {
  const near = { id: 'near', text: 'Sarphatimonument', kind: 'poi' as const, priority: 5231, at: [150, 0] as [number, number] };
  const far = { id: 'far', text: 'Boom Chicago', kind: 'poi' as const, priority: 5344, at: [2500, 0] as [number, number] };
  const mid = { id: 'mid', text: 'Rijksmuseum', kind: 'poi' as const, priority: 5309, at: [1200, 0] as [number, number] };
  assert.deepEqual(rankAerialPois([far, mid, near], [0, 0], null).map(c => c.id), ['near', 'mid', 'far']);
  // Equal prominence: the nearer first; a winner AERIAL_POI_STICKY / AERIAL_POI_PER_M metres further still ranks ahead.
  const a = { ...near, id: 'a', priority: 5000, at: [100, 0] as [number, number] };
  const b = { ...near, id: 'b', priority: 5000, at: [100 + AERIAL_POI_STICKY / AERIAL_POI_PER_M - 10, 0] as [number, number] };
  assert.deepEqual(rankAerialPois([b, a], [0, 0], null).map(c => c.id), ['a', 'b']);
  assert.deepEqual(rankAerialPois([a, b], [0, 0], new Set(['b'])).map(c => c.id), ['b', 'a']);
});
