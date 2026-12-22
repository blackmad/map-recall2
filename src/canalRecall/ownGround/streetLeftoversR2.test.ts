// Lane street-leftovers-20261211 round 2: the named regressions of the cycle lane drawn as strips (696a0b23, cb5129dd,
// 31e521ff, 1c053e46), the tram-stop islands (cb5129dd, Kinkerstraat at Ten Katestraat) and the street dips filled over
// culverts (6aefafbb, Cornelis Lelylaan by BRU0386).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GROUND_TRIALS, TRIAL_DEFAULTS_ON, groundTrialFlags, trialOn } from './groundFixes.js';
import { GroundStore, toLocal } from './groundStore.js';
import { buildCell, type PackedMesh } from './groundCell.js';
import { RoadIndex } from './roadSurfaces.js';
import { prepareWays, resolvePriorSidewalks, type LocalWay } from './streets.js';
import { laneStrips, planLaneStrips } from './laneStrips.js';
import { emptyMesh } from './drape.js';
import { findStopIslands, isStop, TRAM_PLATFORMS_FILE } from './stopIslands.js';
import { DIP_BLEND_M, descends, fillAt, loadFill, planStreetDips, storeFill, STREET_DIPS_EXTRACT, type DipCellFile, type DipWay } from './streetDips.js';
import type { Vec2 } from './surface.js';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (path: string) => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

test('laneStrips, stopIslands and streetDips are on by default (=0 turns each off; laneStrips and stopIslands integrator round 47, streetDips round 5)', () => {
  for (const t of ['laneStrips', 'stopIslands', 'streetDips'] as const) {
    assert.ok((GROUND_TRIALS as readonly string[]).includes(t));
    assert.equal(TRIAL_DEFAULTS_ON.has(t), true);
    assert.equal(trialOn(undefined, t), true);
    assert.equal(trialOn({}, t), true);
    assert.deepEqual(groundTrialFlags(`?${t}=0`), { [t]: false });
    assert.equal(trialOn(groundTrialFlags(`?${t}=0`), t), false);
  }
});

/** A cell's input, its ways and road index as buildCell prepares them. */
async function cellAt(lng: number, lat: number, trials: Record<string, boolean> = {}) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, trials });
  await store.init();
  const p = toLocal(lng, lat), key = store.cellAt(p[0], p[1]);
  const input = await store.cellInput(key, 0);
  const seen = new Set<number>(), all: LocalWay[] = [];
  for (const ex of [input.osm, ...input.osmAround]) if (ex) for (const w of prepareWays(ex.ways, input.project)) if (!seen.has(w.id)) { seen.add(w.id); all.push(w); }
  const index = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  return { store, input, p, ways: resolvePriorSidewalks(all), index };
}

/** Is (x, y) under a triangle of the packed mesh (in plan)? */
function covered(m: PackedMesh | undefined, x: number, y: number): boolean {
  if (!m) return false;
  const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    if (Math.max(P[a], P[b], P[c]) < x || Math.min(P[a], P[b], P[c]) > x || Math.max(P[a + 1], P[b + 1], P[c + 1]) < y || Math.min(P[a + 1], P[b + 1], P[c + 1]) > y) continue;
    const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return true;
  }
  return false;
}

test('696a0b23 Eerste Constantijn Huygensstraat: one red strip runs on across the side-street mouth, with no klinker gap (laneStrips; off: the gap)', async () => {
  const lng = 4.874379, lat = 52.363695;
  const got = await cellAt(lng, lat), p = got.p, ways = got.ways;
  // The lane itself is grey asphalt since 2026-12-22 (the city's paving register, and the aerial photo). The pin is
  // about the red strip across the mouth, so it is built with this street's lanes red, as they were.
  const red = <T extends typeof got.input.roads>(r: T): T => (r ? { ...r, surfaces: r.surfaces.map(s => s.c === 'cycle' ? { ...s, k: 'cycle' as const } : s) } : r);
  const input = { ...got.input, roads: red(got.input.roads), roadsAround: got.input.roadsAround?.map(red) };
  const index = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  const { strips, stats } = planLaneStrips(ways, index);
  assert.ok(stats.mouths > 0);
  // The strip past the rider: its centre stations within 14 m of the pose.
  const near = strips.map(s => s.pts.filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14)).sort((a, b) => b.length - a.length)[0];
  assert.ok(near && near.length >= 20, `a strip through the mouth (${near?.length ?? 0} stations near)`);
  for (let i = 1; i < near.length; i++) assert.ok(Math.hypot(near[i][0] - near[i - 1][0], near[i][1] - near[i - 1][1]) < 1.6, 'continuous');
  // On by default: the default build is the strips' build; `?laneStrips=0` is the build before.
  const on = buildCell(input).layers.cycle, off = buildCell({ ...input, trials: { laneStrips: false } }).layers.cycle;
  assert.deepEqual([...(buildCell({ ...input, trials: { laneStrips: true } }).layers.cycle?.positions ?? [])], [...(on?.positions ?? [])], 'the default is laneStrips on');
  // Every 10 cm along the centre and 0.5 m either side of it.
  const probes: Vec2[] = [];
  for (let i = 1; i < near.length; i++) {
    const a = near[i - 1], b = near[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let t = 0; t < 1; t += 0.1) for (const o of [-0.5, 0, 0.5]) probes.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o]);
  }
  const gapsOn = probes.filter(q => !covered(on, q[0], q[1])).length, gapsOff = probes.filter(q => !covered(off, q[0], q[1])).length;
  assert.equal(gapsOn, 0, 'red under the whole lane');
  assert.ok(gapsOff > 0, `the pin is live: without strips ${gapsOff} of ${probes.length} probes off the red`);
});

test('1c053e46 Jacob van Lennepstraat by the Odebrug: no sliver of red along the kerb, strips or not', async () => {
  const { input, p } = await cellAt(4.87199, 52.36605);
  for (const trials of [{ laneStrips: false }, { laneStrips: true }]) {
    const cyc = buildCell({ ...input, trials }).layers.cycle;
    let hits = 0;
    for (let dx = -8; dx <= 8; dx += 1) for (let dy = -8; dy <= 8; dy += 1) if (covered(cyc, p[0] + dx, p[1] + dy)) hits++;
    assert.equal(hits, 0, JSON.stringify(trials));
  }
});

test('cb5129dd / 31e521ff Kinkerstraat at Ten Katestraat: the crossing refuges beside the tram are found and raised (stopIslands)', async () => {
  const { input, p, ways, index } = await cellAt(4.867583, 52.365901);
  const trams = ways.filter(w => (w.tags.embedded_rails ?? '').split(';').includes('tram')).map(w => w.points);
  const isl = findStopIslands(index, trams).filter(k => index.ringsOf(k)[0].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30));
  assert.ok(isl.length >= 2, `two refuges at the crossing (${isl.length})`);
  const on = buildCell(input), off = buildCell({ ...input, trials: { stopIslands: false } });
  assert.ok((on.stats.roads?.stopIslands?.islands ?? 0) >= 2);
  assert.equal(off.stats.roads?.stopIslands, undefined);
});

// tram-platforms-v1 (scripts/own-ground/stage-tram-platforms.ts): published, or the lane's staging until it is.
const PLATFORMS = [join(ROOT, TRAM_PLATFORMS_FILE), join(ROOT, 'staging/tram-platforms', TRAM_PLATFORMS_FILE)].find(f => existsSync(f));
const readStaged = async (path: string) => read(path === TRAM_PLATFORMS_FILE && PLATFORMS ? relative(ROOT, PLATFORMS) : path);

test('stopIslands round 3: the Ten Katestraat islands are refuges (no white line), the Nicolaas Beetsstraat platforms are stops', { skip: PLATFORMS ? false : 'tram-platforms-v1 not staged or published' }, async () => {
  const store = new GroundStore(readStaged, { parks: true, roads: true, rails: true, trials: { stopIslands: true } });
  await store.init();
  const at = toLocal(4.866194, 52.365675), key = store.cellAt(at[0], at[1]);
  const input = await store.cellInput(key, 0);
  assert.ok((input.platforms?.length ?? 0) > 0, 'platforms reach the cell input');
  const ways = [input.osm, ...input.osmAround].filter(e => !!e).flatMap(e => prepareWays(e!.ways, input.project));
  const trams = ways.filter(w => (w.tags.embedded_rails ?? '').split(';').includes('tram')).map(w => w.points);
  const index = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  const near = (lng: number, lat: number) => { const q = toLocal(lng, lat); return findStopIslands(index, trams).filter(k => index.ringsOf(k)[0].some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 30)); };
  const tenKate = near(4.867583, 52.365901), beets = [...near(4.866194, 52.365675), ...near(4.864959, 52.365294)];
  assert.ok(tenKate.length >= 2 && tenKate.every(k => !isStop(index.ringsOf(k)[0], input.platforms!)), 'Ten Katestraat: refuges');
  assert.ok(beets.length >= 2 && beets.every(k => isStop(index.ringsOf(k)[0], input.platforms!)), 'Nicolaas Beetsstraat: stops');
  const built = buildCell(input).stats.roads?.stopIslands;
  assert.ok(built && built.stops >= 2 && built.refuges >= 2, JSON.stringify(built));
  // Without the extract every island is a refuge: no white line.
  const bare = buildCell({ ...input, platforms: undefined }).stats.roads?.stopIslands;
  assert.equal(bare?.stops, 0);
});

test('streetDips: a short dry hollow is filled, a long dry one is not, a culvert is, an underpass never', () => {
  const way = (id: number, pts: Vec2[], tags: Record<string, string> = { highway: 'residential' }): DipWay => ({ id, points: pts, half: 4, tags });
  const road = way(1, [[0, 0], [200, 0]]);
  const hollow = (x0: number, len: number, depth: number) => (x: number) => (x > x0 && x < x0 + len ? -depth * Math.sin(Math.PI * (x - x0) / len) : 0);
  const short = hollow(50, 16, 0.6), long = hollow(50, 44, 2.5);
  assert.equal(planStreetDips([road], x => short(x)).fills.length, 1);
  const dry = planStreetDips([road], x => long(x));
  assert.equal(dry.fills.length, 0); assert.equal(dry.stats.skipped.dry, 1);
  // Water 10 m off the deepest station, none off the rims: a culvert.
  const wet = (x: number, y: number) => Math.abs(x - 72) < 4 && y > 8 && y < 20;
  const culvert = planStreetDips([road], x => long(x), wet);
  assert.equal(culvert.fills.length, 1); assert.equal(culvert.fills[0].culvert, true);
  // A bridge way over the hollow: an underpass.
  assert.equal(planStreetDips([road, way(2, [[72.5, -20], [72.5, 20]], { highway: 'primary', bridge: 'yes' })], x => long(x), wet).stats.skipped.underpass, 1);
  // The fill holds the rims' line over the road and blends back to the relief beside it.
  const f = culvert.fills[0], r = long(72);
  assert.ok(Math.abs(fillAt(f, 72, 0, r) - 0) < 0.05);
  assert.ok(Number.isNaN(fillAt(f, 72, f.half + DIP_BLEND_M + 0.5, r)));
});

test('streetDips round 5: a footway beside a culvert fill comes up with it to its own rims, unless it descends', () => {
  const way = (id: number, pts: Vec2[], tags: Record<string, string>, half = 4): DipWay => ({ id, points: pts, half, tags });
  const road = way(1, [[0, 0], [200, 0]], { highway: 'cycleway' }, 1.5);
  // The hollow runs across the road and the footway 8 m beside it (AHN's culvert hollow), deeper off the road (past
  // DIP_DEPTH_MAX_M under the footway, so it is no street dip of its own); the footway's rims 0.4 m higher.
  const hollow = (x: number) => (x > 50 && x < 94 ? -2.5 * Math.sin(Math.PI * (x - 50) / 44) : 0);
  const relief = (x: number, y: number) => hollow(x) * (y < -4 ? 1.7 : 1) + (y < -4 ? 0.4 : 0);
  const wet = (x: number, y: number) => Math.abs(x - 72) < 4 && y > 8 && y < 20;
  const walk = (tags: Record<string, string> = {}) => way(2, [[0, -8], [200, -8]], { highway: 'footway', ...tags }, 1);
  const on = planStreetDips([road, walk()], relief, wet);
  const foot = on.fills.filter(f => f.ways.includes(2));
  assert.equal(foot.length, 1); assert.equal(foot[0].of, on.fills.find(f => f.ways.includes(1))!.id); assert.equal(on.stats.footways, 1);
  assert.ok(foot[0].z.every(z => Math.abs(z - 0.4) < 0.05), 'at its own rims (0.4), not the path\'s (0)');
  // The verge between: from the path's level to the footway's, no step.
  const verge = on.fills.find(f => f.id === `${foot[0].id}:verge`)!;
  assert.ok(verge);
  const g = (y: number) => { let z = relief(72, y); for (const f of on.fills) { const v = fillAt(f, 72, y, relief(72, y)); if (v === v && v > z) z = v; } return z; };
  for (let y = 0; y > -9; y -= 0.5) assert.ok(Math.abs(g(y - 0.5) - g(y)) < 0.2, `y ${y}: ${g(y).toFixed(2)} -> ${g(y - 0.5).toFixed(2)}`);
  assert.ok(Math.abs(g(-8) - 0.4) < 0.05 && Math.abs(g(0) - 0) < 0.05);
  // A footway that descends (a ramp, an underpass, a tunnel), or with no culvert fill beside it, stays down.
  for (const t of [{ incline: 'down' }, { tunnel: 'yes' }, { layer: '-1' }, { footway: 'underpass' }] as Record<string, string>[]) {
    assert.ok(descends({ highway: 'footway', ...t }));
    const r = planStreetDips([road, walk(t)], relief, wet);
    assert.ok(!r.fills.some(f => f.ways.includes(2)), JSON.stringify(t)); assert.equal(r.stats.footSkipped.descends, t.tunnel || t.layer ? 0 : 1, JSON.stringify(t)); // a tunnel or a way below ground is no chain at all
  }
  assert.ok(!descends({ highway: 'footway' }) && descends({ highway: 'steps' }));
  assert.ok(!planStreetDips([road, walk()], relief).fills.length, 'dry: no culvert fill, no footway fill');
  // Off the fill's reach the footway is not beside it.
  assert.ok(!planStreetDips([road, way(2, [[0, -30], [200, -30]], { highway: 'footway' }, 1)], relief, wet).fills.some(f => f.ways.includes(2)));
});

test('6aefafbb Cornelis Lelylaan by BRU0386: the culvert under the street and the cycle paths is filled, and the footways beside come up with them (streetDips)', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }); // streetDips on by default (round 5)
  await store.init();
  const p = toLocal(4.848452, 52.358243), key = store.cellAt(p[0], p[1]);
  await store.cellInput(key, 0);
  const fills = store.surface.fills.filter(f => Math.hypot(f.pts[0][0] - p[0], f.pts[0][1] - p[1]) < 150);
  assert.ok(fills.some(f => f.culvert && f.ways.includes(122528707)), 'the south cycle path over the culvert');
  assert.ok(fills.some(f => f.culvert && f.ways.includes(7382952)), 'the carriageway over the culvert');
  // Round 5: the footways beside the cycle paths (on the embankment; the steps 1143374067 and 1472330322 go down from
  // them) sat 2–4 m down in AHN's hollow, a step off the lifted path. Each is lifted with its cycle path's fill, to the
  // chord of its own measured rims (1.5–2 m), never planned as a street dip of its own (4.1 m deep).
  for (const [id, path] of [[1472332072, 31464521], [1143061883, 122528709]] as const) {
    const own = fills.filter(f => f.ways.includes(id));
    assert.equal(own.length, 1, `footway ${id} lifted once`);
    const of = fills.find(f => f.id === own[0].of);
    assert.ok(of?.culvert && of.ways.includes(path), `footway ${id} lifted with cycle path ${path}'s culvert fill`);
    assert.ok(own[0].z.every(z => z > 1 && z < 2.2), `footway ${id} at its rims' level`);
    assert.ok(fills.some(f => f.id === `${own[0].id}:verge`), `the verge between footway ${id} and the path`);
  }
  // The footway at the culvert: on its rims' line (1.5 m), not 2.5 m down; the verge falls from it to the path.
  const walk = toLocal(4.848109, 52.357877 - 10.5 / 111200), path = toLocal(4.848109, 52.357877);
  assert.ok(store.surface.ground(walk[0], walk[1]) > 1.2, `footway at ${store.surface.ground(walk[0], walk[1]).toFixed(2)}`);
  for (let t = 0; t <= 10; t++) {
    const q0 = store.surface.ground(path[0], path[1] - t), q1 = store.surface.ground(path[0], path[1] - t - 1);
    assert.ok(Math.abs(q1 - q0) < 0.4, `no step across the verge (${t} m: ${q0.toFixed(2)} -> ${q1.toFixed(2)})`);
  }
  // At the cycle path's culvert bottom the ground stands on the rims' line, metres over the relief.
  const bottom = toLocal(4.848020, 52.357876);
  assert.ok(store.surface.ground(bottom[0], bottom[1]) - store.surface.relief(bottom[0], bottom[1]) > 1.5);
  // `?streetDips=0`: the relief.
  const plain = new GroundStore(read, { parks: true, roads: true, rails: true, trials: { streetDips: false } });
  await plain.init(); await plain.cellInput(key, 0);
  assert.equal(plain.surface.fills.length, 0);
  assert.ok(Math.abs(plain.surface.ground(bottom[0], bottom[1]) - plain.surface.relief(bottom[0], bottom[1])) < 1e-9);
});

test('6aefafbb Cornelis Lelylaan: the covered cycle underpass (1361458551) draws no strip, so no red band lies across the road over it (laneStrips)', async () => {
  const { ways, index } = await cellAt(4.848452, 52.358243);
  assert.ok(ways.some(w => w.id === 1361458551 && w.tags.covered === 'yes'), 'the underpass is in the extract');
  const { strips } = planLaneStrips(ways, index);
  assert.ok(!strips.some(s => s.ways.includes(1361458551)));
  // The cycleways either side still draw.
  assert.ok(strips.some(s => s.ways.includes(1435107982)) && strips.some(s => s.ways.includes(1435107981)));
});

test('laneStrips round 3: a cell plans only a window round its square, and draws the same strips', async () => {
  const { input, ways, index, store } = await cellAt(4.874379, 52.363695);
  const [x0, y0, x1, y1] = input.rect, emits = (q: Vec2) => q[0] >= x0 && q[0] < x1 && q[1] >= y0 && q[1] < y1;
  const h = (x: number, y: number) => store.surface.ground(x, y);
  const a = emptyMesh(), b = emptyMesh();
  const sa = laneStrips(a, ways, index, h, { emits }), sb = laneStrips(b, ways, index, h, { emits, window: [x0, y0, x1, y1] });
  assert.ok(sa.strips > 0);
  assert.equal(sb.strips, sa.strips);
  assert.deepEqual([...b.positions], [...a.positions]);
  assert.deepEqual([...b.indices], [...a.indices]);
  assert.ok(sb.chains < sa.chains, `the window plans fewer chain runs (${sb.chains} < ${sa.chains})`);
});

test('streetDips round 5: no fill under a railway viaduct (crossing:rail:subway:39416,-43309, the footway 1390556472 under the metro at the Gooiseweg; the rail extract holds the viaduct, the street extract does not)', async () => {
  const at = toLocal(4.95799, 52.33082);
  const store = new GroundStore(read, { parks: false, roads: false, rails: true }); // streetDips on by default
  await store.init();
  const key = store.cellAt(at[0], at[1]);
  const { fills, stats } = await store.planDipsCell(key);
  assert.ok(!fills.some(f => f.ways.includes(1390556472)), 'the footway under the viaduct is an underpass');
  assert.ok(stats.skipped.underpass >= 1);
  // The published extract and a store reading it agree: the ground under the viaduct is the relief.
  await store.prepareCell(key);
  assert.ok(!store.surface.fills.some(f => f.ways.includes(1390556472)));
  assert.ok(Math.abs(store.surface.ground(at[0], at[1]) - store.surface.relief(at[0], at[1])) < 0.05, `ground ${store.surface.ground(at[0], at[1]).toFixed(2)} relief ${store.surface.relief(at[0], at[1]).toFixed(2)}`);
});

test('streetDips round 4: street-dips-v1 holds the planned fills (1 cm), and a store reads them without planning', async () => {
  const at = toLocal(4.848452, 52.358243);
  const planner = new GroundStore(read, { parks: false, roads: false, rails: true }); // rails: the stager's railway bridges
  await planner.init();
  const key = planner.cellAt(at[0], at[1]), { fills } = await planner.planDipsCell(key);
  assert.ok(fills.some(f => f.culvert && f.ways.includes(122528707)), 'the Lelylaan culvert is planned');
  // Stored and loaded: the same fill to 1 cm, the water mask exactly.
  for (const f of fills) {
    const g = loadFill(storeFill(f));
    assert.equal(g.id, f.id); assert.equal(g.pts.length, f.pts.length); assert.equal(g.culvert, f.culvert);
    assert.ok(g.pts.every((p, i) => Math.hypot(p[0] - f.pts[i][0], p[1] - f.pts[i][1]) < 0.01));
    assert.ok(g.z.every((z, i) => Math.abs(z - f.z[i]) < 0.001));
    assert.deepEqual(g.wet ? [...g.wet] : null, f.wet ? [...f.wet] : null);
  }
  // The published extract: the cell's file holds the same fills, and a store with the trial places them.
  const published = existsSync(join(ROOT, STREET_DIPS_EXTRACT, 'cells.json'));
  if (!published) return;
  const file = JSON.parse(gunzipSync(readFileSync(join(ROOT, STREET_DIPS_EXTRACT, 'cells', `${key}.json.gz`))).toString()) as DipCellFile;
  assert.deepEqual(file.fills.map(f => f.id).sort(), fills.map(f => f.id).sort(), 'the published cell matches the planner (re-stage: npx tsx scripts/own-ground/stage-street-dips.ts --publish)');
  const store = new GroundStore(read, { parks: false, roads: false, rails: false, trials: { streetDips: true } });
  await store.init(); await store.prepareCell(key);
  assert.ok(store.surface.fills.some(f => f.culvert && f.ways.includes(122528707)));
});
