import test from 'node:test';
import assert from 'node:assert/strict';
import { frameArrivals, causeTable, bandOf, eyeAt, placeDistanceM, placeOfMark, poseIsReal, reachSummary, aerialShare, crossings, durationStats, evidenceFromCapture, kindOfCall, markStats, residentSummary, summariseHitches, treeMarksByWindow, treeResident, treeVanishes, type HitchCapture, type TreeFrame } from './freeRideHitches.ts';
import { clipEvidence } from './hitchUnion.ts';
import * as coarse from '../../src/canalRecall/coarseSplit.ts';
import { coarseBoxOf as coarseBoxHere, tileBoxOf as tileBoxHere } from './freeRideHitches.ts';

const steady = (n: number, from = 0, ms = 8.3): [number, number][] => Array.from({ length: n }, (_, i) => [from + (i + 1) * ms, ms] as [number, number]);

test('a steady ride has no hitches', () => {
  const s = summariseHitches({ t0: 0, frames: steady(720) });
  assert.equal(s.hitches, 0);
  assert.equal(s.hitchesPerMin, 0);
  assert.deepEqual(s.causes, []);
  assert.equal(s.cadenceBreaks, 0);
});

test('each slow frame gets the evidence that overlapped it and one class (through the shared classifier)', () => {
  const frames = steady(100);
  const end = 1000;
  frames.push([end, 40], [end + 50, 50], [end + 120, 70], [end + 200, 30]);
  const c: HitchCapture = {
    t0: 0, frames,
    pr: [{ t: end - 10, ms: 3, from: 2, to: 1.5 }],
    phases: [{ t: end + 50, ms: 45, phases: { 'game frame': 40, 'sync: far shells': 30 } }, { t: end + 200, ms: 22, phases: { 'three render main': 20 } }],
    calls: [{ t: end + 60, ms: 55, name: 'buildings.setFeatures' }],
    gl: [{ kind: 'compile', fn: 'compileShader', bytes: 0, at: end + 190, owner: 'landmark' }],
  };
  const s = summariseHitches(c);
  assert.equal(s.hitches, 4);
  assert.deepEqual(s.hitchList.map(h => h.class), ['step', 'frame', 'arrival', 'compile']);
  assert.deepEqual(s.hitchList.map(h => h.cause), ['step pixel-ratio-step 2->1.5 3 ms', 'frame game frame · sync: far shells', 'arrival features-set buildings.setFeatures', 'compile 1 program']);
  assert.deepEqual(s.hitchList[2].parts.arrival, { 'features-set': 55 });
  // Snapped holds (P 8.3): 30 ms is four periods (33.2), so it counts at 33.3 − P/2; 50 ms is six (49.8), so at 50 − P/2.
  // r25-f's raw `> 33.4` / `> 50` read 3 and 1 for this capture.
  assert.equal(s.over33, 4);
  assert.equal(s.over50, 2);
  assert.equal(s.longestMs, 70);
});

test('the harness hooks map onto the recorder kinds; nested calls are charged once', () => {
  assert.equal(kindOfCall('baked.refreshShellBases'), 'bases-baked');
  assert.equal(kindOfCall('extras.refreshGroundBases'), 'bases-extras');
  assert.equal(kindOfCall('buildings.refreshGroundBases'), 'bases-buildings');
  assert.equal(kindOfCall('buildings.setDetailCentre'), 'detail-regroup');
  assert.equal(kindOfCall('landmarks._add'), 'landmark-add');
  const ev = evidenceFromCapture({ t0: 0, frames: steady(10), calls: [{ t: 10, ms: 30, name: 'buildings.setDetailCentre' }, { t: 12, ms: 25, name: 'buildings.setFeatures' }] });
  assert.deepEqual(ev.marks.map(m => m.kind), ['detail-regroup']);
  assert.ok(Math.abs(ev.period! - 1000 / 120) < 1e-9, String(ev.period)); // 8.3 ms steps snap to 120 Hz
});

test('residentSummary: min, median, max, final and the most tiles held', () => {
  assert.equal(residentSummary([]), null);
  const s = residentSummary([{ t: 0, buildings: 3000, tiles: 1 }, { t: 1, buildings: 21000, tiles: 6 }, { t: 2, buildings: 18000, tiles: 5 }])!;
  assert.deepEqual(s, { samples: 3, min: 3000, p50: 18000, max: 21000, final: 18000, tilesMax: 6 });
});

test('markStats: per kind from the start, tiles-publish split by its step', () => {
  const marks = [
    { t: -5, ms: 50, kind: 'features-set' },
    { t: 1, ms: 2, kind: 'features-set' }, { t: 2, ms: 4, kind: 'features-set' }, { t: 3, ms: 10, kind: 'features-set' },
    { t: 4, ms: 5, kind: 'tiles-publish', id: 'deliver' }, { t: 5, ms: 1, kind: 'tiles-publish', id: 'style' },
  ];
  const s = markStats(marks, 0, 0.5);
  assert.deepEqual(s['features-set'], { n: 3, perMin: 6, p50: 4, p90: 10, max: 10, sum: 16 });
  assert.equal(s['tiles-publish:deliver'].n, 1);
  assert.equal(s['tiles-publish:style'].max, 1);
  assert.equal(s['tiles-publish'], undefined);
});

test('ground arrival: rider gaps, block gaps and install latency over the ride only', async () => {
  const { groundArrivalSummary } = await import('./freeRideHitches.ts');
  const s = groundArrivalSummary([
    { t: 5, riderIn: false, blockMissing: 3, pending: 9, queued: 0 },
    { t: 10, riderIn: false, blockMissing: 2, pending: 4, queued: 1, aerial: true },
    { t: 11, riderIn: true, blockMissing: 1, pending: 2, queued: 0, aerial: true },
    { t: 12, riderIn: true, blockMissing: 0, pending: 0, queued: 0 },
    { t: 13, riderIn: null, blockMissing: 0, pending: 0, queued: 0 },
  ], [
    { key: 'a', installedAt: 4, latencyMs: 9000 },
    { key: 'b', installedAt: 10.5, latencyMs: 1200, buildMs: 300, queuedMs: 8 },
    { key: 'c', installedAt: 11.5, latencyMs: 2400, buildMs: 500, queuedMs: 20 },
  ], 10);
  assert.equal(s.samples, 3);
  assert.equal(s.aerialSamples, 2);
  assert.equal(s.riderMissingShare, 0.333);
  assert.equal(s.blockMissingShare, 0.667);
  assert.equal(s.installs, 2);
  assert.deepEqual(s.latency, { p50: 2400, p90: 2400, max: 2400 });
  assert.equal(s.split.buildMs, 500);
  assert.equal(s.split.waitMs, null);
});

test('aerial share counts rows with the aerial flag among rows with flags', async () => {
  const { aerialShareRows } = await import('./freeRideHitches.ts');
  assert.equal(aerialShareRows([{ flags: 64 | 1 }, { flags: 1 }, { flags: 65 }, {}]), 0.667);
  assert.equal(aerialShareRows([]), 0);
});

test('ground start: time to the rider cell and its 3x3 after the reveal and each teleport', async () => {
  const { groundStartSummary } = await import('./freeRideHitches.ts');
  const s = groundStartSummary({
    rows: [[100, -1, -1, -1], [200, 0, 4, 9], [900, 1, 2, 5], [1500, 1, 0, 0], [3100, 1, 0, 0], [3200, 0, 3, 6], [4000, 1, 0, 1]],
    teleports: [3000],
  });
  assert.deepEqual(s?.starts, [
    { at: 0, riderInMs: 900, blockInMs: 1500, pendingAtStart: 9 },
    { at: 3000, riderInMs: 1000, blockInMs: 1000, pendingAtStart: 6 },
  ]);
  assert.equal(groundStartSummary(null), null);
});

test('markStats: a split set of kinds names each id', () => {
  const s = markStats([{ t: 1, ms: 3, kind: 'tree-rebuild', id: 'cells' }, { t: 2, ms: 5, kind: 'tree-rebuild', id: 'tile' }], 0, 1, new Set(['tree-rebuild']));
  assert.deepEqual(Object.keys(s).sort(), ['tree-rebuild:cells', 'tree-rebuild:tile']);
});

test('treeVanishes: a drop to nothing is one episode, with its length and whether the aerial flag flipped', () => {
  const f: TreeFrame[] = [[0, 900, 0, 0], [16, 900, 0, 0], [32, 0, 0, 1], [48, 0, 0, 1], [64, 5000, 0, 1], [80, 5000, 0, 1], [96, 600, 0, 0]];
  const v = treeVanishes(f);
  assert.equal(v.length, 1);
  assert.deepEqual(v[0], { t: 32, before: 900, min: 0, frames: 2, ms: 32, aerialSwap: true });
  // A smaller set (street after air) is not a vanish; leaving meshes still on screen are not either.
  assert.equal(treeVanishes([[0, 5000, 0, 1], [16, 600, 0, 0]]).length, 0);
  assert.equal(treeVanishes([[0, 5000, 0, 1], [16, 0, 4000, 1]]).length, 0);
  assert.equal(aerialShare(f), 0.571);
});

test('treeMarksByWindow: tree-rebuild marks per window from load, by id, short last window rated by its length', () => {
  const marks = [
    { t: 1000, ms: 0.8, kind: 'tree-rebuild', id: 'cells' }, { t: 2000, ms: 0.6, kind: 'tree-rebuild', id: 'cells-idle' },
    { t: 3000, ms: 5, kind: 'label-place', id: null }, { t: 61_000, ms: 1.2, kind: 'tree-rebuild', id: 'cells' },
    { t: 70_000, ms: 70, kind: 'tree-rebuild', id: 'cells' }, { t: 95_000, ms: 1, kind: 'tree-rebuild', id: 'late' },
  ];
  const w = treeMarksByWindow(marks, { from: 0, to: 90_000 });
  assert.equal(w.length, 2);
  assert.deepEqual(w[0].byId, { cells: { n: 1, ms: 0.8 }, 'cells-idle': { n: 1, ms: 0.6 } });
  assert.equal(w[0].perMin, 2);
  assert.equal(w[1].seconds, 30);
  assert.equal(w[1].n, 2);
  assert.equal(w[1].perMin, 4);
  assert.equal(w[1].msPerMin, 142);
});

test('crossings counts each pass over the threshold both ways', () => {
  assert.equal(crossings([17.9, 18.1, 18.2, 17.5, 18], 18), 3);
  assert.equal(crossings([], 18), 0);
});

test('treeResident: medians and maxima of the per-second trees samples', () => {
  const r = treeResident([{ placed: 10, instances: 60, zoom: 17.5, pitch: 60 }, { placed: 30, instances: 200, zoom: 18.2, pitch: 62 }, { placed: 20, instances: 100, zoom: 18, pitch: 61 }]);
  assert.deepEqual(r, { samples: 3, placedP50: 20, placedMax: 30, instancesP50: 100, instancesMax: 200, zoomP50: 18, pitchP50: 61 });
  assert.equal(treeResident([]), null);
});

test('durationStats: rates per minute and the share the recorder would store', () => {
  const d = durationStats([0.2, 0.3, 0.6, 1.0], 2)!;
  assert.deepEqual(d, { n: 4, perMin: 2, p50: 0.6, p90: 1, max: 1, msPerMin: 1, stored: 2, storedPerMin: 1 });
  assert.equal(durationStats([], 1), null);
});

test('poseIsReal: David\'s pose is the default; --legacy-pose keeps the old one; both is an error', () => {
  assert.equal(poseIsReal(['out.json']), true);
  assert.equal(poseIsReal(['out.json', '--real']), true);
  assert.equal(poseIsReal(['out.json', '--trees-like-david']), true);
  assert.equal(poseIsReal(['out.json', '--legacy-pose']), false);
  assert.throws(() => poseIsReal(['out.json', '--legacy-pose', '--real']));
});

test('distance bands and places', () => {
  assert.equal(bandOf(0), '0-500');
  assert.equal(bandOf(499), '0-500');
  assert.equal(bandOf(500), '500-1000');
  assert.equal(bandOf(1499), '1000-1500');
  assert.equal(bandOf(4000), '>=1500');
  // ~1 km north of the eye: a point, and a box whose nearest edge is that point.
  const eye = [4.9, 52.37] as const, north = [4.9, 52.37 + 1000 / 111_320] as const;
  assert.ok(Math.abs(placeDistanceM(eye, { at: north }) - 1000) < 1);
  assert.ok(Math.abs(placeDistanceM(eye, { box: [4.89, north[1], 4.91, 52.4] }) - 1000) < 1);
  assert.equal(placeDistanceM(eye, { box: [4.89, 52.36, 4.91, 52.38] }), 0);
});

test('eyeAt picks the nearest sample in time', () => {
  const s = [{ t: 0, lng: 0, lat: 0 }, { t: 1000, lng: 1, lat: 1 }, { t: 2000, lng: 2, lat: 2 }];
  assert.equal(eyeAt(s, 400)?.t, 0);
  assert.equal(eyeAt(s, 600)?.t, 1000);
  assert.equal(eyeAt(s, 5000)?.t, 2000);
  assert.equal(eyeAt([], 5), null);
});

test('placeOfMark reads landmark anchors, building-tile keys and cell keys', () => {
  const anchors = new Map([['westerkerk', [4.884, 52.374] as const]]);
  assert.deepEqual(placeOfMark('landmark-add', 'westerkerk', anchors), { at: [4.884, 52.374] });
  assert.equal(placeOfMark('landmark-add', 'unknown', anchors), null);
  const z14 = placeOfMark('chunk-stage', '8415/5385', anchors) as { box: number[] };
  assert.ok(z14.box[0] < 4.9 && z14.box[2] > 4.9);
  const near = placeOfMark('chunk-install', 'near:33660/21541', anchors) as { box: number[] };
  assert.ok(near.box[2] - near.box[0] < z14.box[2] - z14.box[0]);
  assert.ok('box' in (placeOfMark('baked-install', '0_0', anchors) ?? {}));
  assert.equal(placeOfMark('baked-install', 'bad', anchors), null);
  assert.equal(placeOfMark('tiles-publish', 'style', anchors), null);
});

test('reachSummary bins arrival work by distance from the eye at the time', () => {
  const eyes = [{ t: 0, lng: 4.9, lat: 52.37 }, { t: 60_000, lng: 4.9, lat: 52.37 }];
  const anchors = new Map<string, readonly [number, number]>([['near', [4.9, 52.371]], ['far', [4.9, 52.39]]]);
  const marks = [
    { t: 1000, ms: 2, kind: 'landmark-add', id: 'near' }, { t: 2000, ms: 10, kind: 'landmark-add', id: 'far' },
    { t: 3000, ms: 4, kind: 'landmark-parse', id: 'far' }, { t: 4000, ms: 1, kind: 'tree-rebuild', id: 'cells' },
    { t: 5000, ms: 3, kind: 'landmark-add', id: null }, { t: 90_000, ms: 50, kind: 'landmark-add', id: 'far' },
  ];
  const r = reachSummary(marks, eyes, (k, id) => placeOfMark(k, id, anchors), {
    from: 0, to: 60_000, kinds: new Set(['landmark-add', 'landmark-parse']),
    resources: [{ t: 2500, name: '/models/far.glb', kb: 900 }, { t: 2600, name: '/x.json', kb: 5 }],
    requests: [{ t: 100, id: 'far' }, { t: 200, id: 'near' }],
    resourceId: n => (n.includes('far') ? 'far' : null),
  });
  assert.equal(r.minutes, 1);
  assert.equal(r.marks['landmark-add']['0-500'].n, 1);
  assert.equal(r.marks['landmark-add']['>=1500'].msPerMin, 10);
  assert.equal(r.marks['landmark-add'].unplaced.n, 1);
  assert.equal(r.total['>=1500'].ms, 14);
  assert.equal(r.total['>=1500'].maxMs, 10);
  assert.equal(r.bytes['>=1500'].kb, 900);
  assert.equal(r.requests['>=1500'].n, 1);
  assert.equal(r.requests['0-500'].n, 1);
});

test('causeTable: mark kinds by ms a minute, frame steps by name, late starts', () => {
  const h = (ms: number, cls: string, detail: string, idle = 0) => ({ atS: 0, ms, holdMs: ms, class: cls, detail, cause: `${cls} ${detail}`, parts: { arrival: {}, submit: 0, frame: 0, unnamed: 0, idle }, basis: 'proxy' }) as any;
  const t = causeTable({ minutes: 2, longMs: 1000, byKindLong: { 'tree-rebuild': 100 }, hitchList: [h(300, 'frame', 'game frame'), h(200, 'unknown', '', 150), h(100, 'arrival', 'tree-rebuild'), h(50, 'busy', '')] },
    [{ t: 0, ms: 2, kind: 'tree-rebuild', id: 'cells' }, { t: 1, ms: 4, kind: 'tree-rebuild', id: 'cells-idle' }, { t: 2, ms: 1, kind: 'label-place' }]);
  assert.equal(t.longMsPerMin, 500);
  assert.deepEqual(t.marks[0], { kind: 'tree-rebuild', perMin: 1, msPerMin: 3, p50: 4, p90: 4, max: 4, longMsPerMin: 50, longShare: 0.1 });
  assert.equal(t.frames[0].what, 'frame: game frame');
  assert.equal(t.frames[0].share, 0.3);
  assert.equal(t.frames.find(f => f.what.startsWith('late'))?.n, 1);
  assert.equal(t.frames.find(f => f.what === 'class busy')?.msPerMin, 25);
  assert.equal(t.frames.some(f => f.what.includes('arrival')), false);
});

test('frameArrivals anchors each long frame on its rAF interval and lists the marks inside it', () => {
  const rafs = [{ t: 1000 }, { t: 1008 }, { t: 1108 }, { t: 1116 }];
  const h = { atS: 0.1, ms: 100, holdMs: 100, class: 'arrival', detail: 'chunk-install', cause: 'arrival chunk-install', parts: { arrival: {}, submit: 0, frame: 0, unnamed: 0, idle: 2 }, basis: 'proxy' } as any;
  const marks = [{ t: 1020, ms: 60, kind: 'chunk-install', bytes: 22e6, id: 'near:1/2' }, { t: 1090, ms: 12, kind: 'features-set' }, { t: 1110, ms: 5, kind: 'tiles-publish', id: 'flush' }];
  const [f] = frameArrivals([h], marks, rafs);
  assert.equal(f.atLoadS, 1.1);
  assert.deepEqual(f.marks.map(m => m.kind), ['chunk-install', 'features-set']);
  assert.equal(f.marks[0].bytes, 22e6);
  assert.equal(f.marksMs, 72);
});

test('clipEvidence keeps the range and the pressure state in force at its start', () => {
  const e = { t0: 0, rafs: [{ t: 5 }, { t: 15 }, { t: 25 }], marks: [{ t: 14, ms: 1, kind: 'x' }], pressure: [{ t: 1, state: 'fair' }, { t: 12, state: 'critical' }, { t: 30, state: 'nominal' }], steal: [{ t: 9, med: 1, max: 2, n: 4 }, { t: 19, med: 3, max: 9, n: 4 }] } as any;
  const c = clipEvidence(e, 10, 20);
  assert.deepEqual(c.rafs.map((r: any) => r.t), [15]);
  assert.equal(c.marks.length, 1);
  assert.deepEqual(c.pressure, [{ t: 10, state: 'fair' }, { t: 12, state: 'critical' }]);
  assert.deepEqual(c.steal?.map(x => x.t), [19]);
});

test('the restated tile and coarse-key readers match coarseSplit.ts', () => {
  for (const t of ['8415/5385', '8416/5384']) assert.deepEqual(tileBoxHere(t), coarse.tileBoxOf(t));
  assert.deepEqual(tileBoxHere('33660/21541', 16), coarse.tileBoxOf('33660/21541', 16));
  for (const k of ['coarse:8415/5385', 'coarse:8415/5385~0_0', 'coarse:8415/5385~-3_2', 'near:1/2']) assert.deepEqual(coarseBoxHere(k), coarse.coarseBoxOf(k));
});

test('roads summary: time to roads per start, roads ahead while riding, and the install split', async () => {
  const { roadsSummary } = await import('./freeRideHitches.ts');
  // [t, rider, block no full, block no roads, ahead full, ahead any, round, view full, view any, view far, aerial, speed, pending]
  const rows = [
    [900, -1],
    [1100, 0, 9, 9, -1, -1, 0, 0, 0, 0.2, 0, 0, 9],
    [1600, 2, 9, 4, -1, -1, 0, 0, 0.4, 0.2, 0, 0, 9],
    [2400, 3, 3, 0, -1, -1, 0, 0.5, 0.92, 0, 0, 0, 4],
    [3400, 3, 0, 0, -1, -1, 400, 0.95, 0.97, 0, 0, 0, 0],
    // a teleport at 4000 (stamped before the move: the first 150 ms are ignored)
    [4100, 3, 0, 0, -1, -1, 400, 0.95, 0.97, 0, 0, 0, 0],
    [4300, 0, 9, 9, -1, -1, 0, 0, 0, 0, 0, 0, 9],
    [5000, 2, 9, 0, -1, -1, 0, 0, 0.95, 0, 0, 0, 9],
    [6500, 3, 0, 0, -1, -1, 300, 0.91, 0.95, 0, 0, 0, 0],
    // riding from 7000
    [7100, 3, 0, 0, 80, 300, 80, 0.9, 0.95, 0, 0, 8, 1],
    [7200, 2, 1, 0, 0, 260, 0, 0.8, 0.95, 0, 1, 8, 2],
    [7300, 3, 0, 0, 600, 600, 300, 0.95, 0.95, 0, 1, 8, 0],
  ];
  const s = roadsSummary({ rows, reveal: 1000, teleports: [4000], rideAt: 7000, cells: [
    { key: 'a', installedAt: 2000, latencyMs: 1000, waitMs: 0, inputMs: 500, buildMs: 200, tileMs: 10, queuedMs: 20, installMs: 5 },
    { key: 'b', installedAt: 7250, latencyMs: 3000, waitMs: 100, inputMs: 1500, buildMs: 900, tileMs: 10, queuedMs: 30, installMs: 6 },
  ] });
  assert.deepEqual(s.starts[0], { kind: 'reveal', at: 1000, riderRoadsMs: 600, riderFullMs: 1400, blockRoadsMs: 1400, blockFullMs: 2400, view90RoadsMs: 1400, view90FullMs: 2400 });
  assert.deepEqual(s.starts[1], { kind: 'teleport', at: 4000, riderRoadsMs: 1000, riderFullMs: 2500, blockRoadsMs: 1000, blockFullMs: 2500, view90RoadsMs: 1000, view90FullMs: 2500 });
  assert.equal(s.ride?.rows, 3);
  assert.equal(s.ride?.riderNoFull, 0.333);
  assert.equal(s.ride?.riderNoRoads, 0);
  assert.deepEqual(s.ride?.aheadFull, { p10: 0, p50: 80, under100: 0.667, under200: 0.667 });
  assert.equal(s.ride?.aerialShare, 0.667);
  assert.equal(s.cells.start.n, 1);
  assert.equal(s.cells.start.dispatchMs, 265);
  assert.equal(s.cells.ride.inputMs, 1500);
});
