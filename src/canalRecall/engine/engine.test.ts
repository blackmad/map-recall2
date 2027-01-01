import assert from 'node:assert/strict';
import test from 'node:test';
import { EngineCamera, mercatorX, mercatorY, unitsPerMetre } from './cameraMap';
import { StepClock } from './frameHost';
import { frameMatrices } from '../rendererShared/frameMath';
import { basemapGroundColour, overviewGroundColours } from '../ownGround/basemapPalette';
import { LANDUSE_CLASSES } from '../ownMap/overviewFormat';

const vp = { width: 1440, height: 900 };

function clipProject(m: number[], lng: number, lat: number, altM = 0) {
  const x = mercatorX(lng), y = mercatorY(lat), z = altM * unitsPerMetre(lat);
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  return { x: (cx / cw + 1) / 2 * vp.width, y: (1 - cy / cw) / 2 * vp.height, z: cz / cw, w: cw };
}

test('clipFromMercator draws where camera.project says, at every view mode pitch', () => {
  for (const [zoom, pitch, bearing] of [[11.6, 0, 0], [14.5, 14, 30], [18.4, 48, -120], [18.2, 60, 170], [19.5, 84, 45]]) {
    const cam = new EngineCamera(() => vp, { center: [4.8839, 52.3752], zoom, pitch, bearing });
    const m = cam.clipFromMercator();
    for (const [dx, dy] of [[0, 0], [0.0004, 0.0002], [-0.0003, 0.0005], [0.0001, -0.0001]]) {
      const lng = 4.8839 + dx, lat = 52.3752 + dy + (pitch > 50 ? 0.0003 : 0);
      const a = cam.project([lng, lat]);
      if (a.depth <= 0) continue;
      const b = clipProject(m, lng, lat);
      assert.ok(Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3, `z${zoom} p${pitch}: ${a.x},${a.y} vs ${b.x},${b.y}`);
      assert.ok(b.z > -1 && b.z < 1, `depth inside the near/far range at z${zoom} p${pitch}: ${b.z}`);
    }
  }
});

test('the centre projects to the viewport centre and unprojects back', () => {
  const cam = new EngineCamera(() => vp, { center: [4.9, 52.37], zoom: 17.3, pitch: 55, bearing: 72 });
  const c = cam.project([4.9, 52.37]);
  assert.ok(Math.abs(c.x - 720) < 1e-6 && Math.abs(c.y - 450) < 1e-6);
  const back = cam.unproject(300, 700)!;
  const again = cam.project([back.lng, back.lat]);
  assert.ok(Math.abs(again.x - 300) < 1e-6 && Math.abs(again.y - 700) < 1e-6);
});

test('the shared frame recovers the engine eye from the clip matrix', () => {
  const cam = new EngineCamera(() => vp, { center: [4.9, 52.37], zoom: 18, pitch: 60, bearing: 10, elevation: 2 });
  const fm = frameMatrices(cam.clipFromMercator())!;
  const e = cam.eye();
  const u = unitsPerMetre(52.37);
  assert.ok(Math.abs(fm.eye[0] - mercatorX(e.lng)) < 1e-10);
  assert.ok(Math.abs(fm.eye[1] - mercatorY(e.lat)) < 1e-10);
  assert.ok(Math.abs(fm.eye[2] / u - e.altitudeM) < 0.01, `${fm.eye[2] / u} vs ${e.altitudeM}`);
});

test('MapLibre zoom: metres per pixel at the centre', () => {
  // MapLibre: 512·2^z px per world; world = 2π·6371008.8·cos(lat) metres along the parallel.
  const cam = new EngineCamera(() => vp, { center: [4.9, 52.37], zoom: 16, pitch: 0 });
  const east = cam.enuOf(4.9 + 0.001, 52.37);
  const a = cam.project([4.9, 52.37]), b = cam.project([4.9 + 0.001, 52.37]);
  const expectPx = 0.001 / 360 * 512 * 2 ** 16;
  // The drawn frame's longitude scale (rendererShared/worldFrame.ts: the buildings' 111,320 m per degree on the
  // 6,378,137 m sphere) is Mercator's to 4.6e-6, so the pixel spacing matches to that ratio, not to 1e-6 px.
  assert.ok(Math.abs((b.x - a.x) / expectPx - 1) < 1e-5, `${b.x - a.x} vs ${expectPx} (${east[0]} m)`);
});

test('StepClock: fixed steps, leftover alpha, stalls capped', () => {
  const clock = new StepClock(1 / 120, 8);
  assert.deepEqual(clock.advance(1 / 60).steps, 2);
  const r = clock.advance(0.004);
  assert.equal(r.steps, 0);
  assert.ok(r.alpha > 0.47 && r.alpha < 0.49);
  const stall = clock.advance(5);
  assert.equal(stall.steps, 8);
  assert.ok(clock.dropped > 0);
  assert.equal(clock.advance(0).steps, 0);
});

test('the own engine is the only world view: no MapLibre path, no ?engine=maplibre rollback (2026-11-27)', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const game = readFileSync('public/canal-drive/js/game.js', 'utf8');
  const page = readFileSync('public/canal-drive/index.html', 'utf8');
  assert.ok(!/VectorBasemap|engineFlag/.test(game), 'game.js builds OwnWorldView unconditionally');
  assert.match(game, /new engine\.OwnWorldView\(/);
  for (const gone of ['vector-map.js', 'maplibre-loader.bundle.js', 'map-guard.bundle.js', 'park-landscape.js']) {
    assert.ok(!page.includes(`js/${gone}`), `index.html no longer loads ${gone}`);
  }
  assert.ok(!existsSync('public/canal-drive/js/vector-map.js'), 'vector-map.js is deleted');
  const api = await import('./worldViewApi');
  for (const name of ['engineFlag', 'engineForCity', 'OWN_ENGINE_CITIES', 'ENGINE_ROLLBACK']) assert.ok(!(name in api), `${name} is gone`);
});

test('Amsterdam, the only city, has the own map and the roads binary the own engine needs', async () => {
  const { existsSync } = await import('node:fs');
  const { OWN_ENGINE_FILES } = await import('./worldViewApi');
  for (const f of OWN_ENGINE_FILES) assert.ok(existsSync(`public/data/extracts/amsterdam/${f}`), `amsterdam has ${f}`);
});

test('FrameHost: fixed ticks, render on demand, context loss and restore, guarded', async () => {
  const { FrameHost } = await import('./frameHost');
  const { guardFrameHost } = await import('./frameGuards');
  const listeners: Record<string, (e: { preventDefault(): void }) => void> = {};
  const canvas: any = { style: {}, width: 0, height: 0, addEventListener: (t: string, f: any) => { listeners[t] = f; }, remove() {} };
  const container: any = { clientWidth: 400, clientHeight: 300, ownerDocument: { createElement: () => canvas }, appendChild() {} };
  let lost = false; const made: any[] = [];
  const createRenderer = () => { const r = { disposed: false, autoClear: true, getContext: () => ({ isContextLost: () => lost }), clear() {}, setViewport() {}, setRenderTarget() {}, dispose() { r.disposed = true; } }; made.push(r); return r; };
  let frames: Array<(t: number) => void> = [];
  const ticks: number[] = []; let renders = 0;
  const host = new FrameHost({}, container, { tick: dt => ticks.push(dt), render: () => { renders++; } }, { createRenderer, pixelRatio: 2, requestFrame: cb => { frames.push(cb); return frames.length; }, cancelFrame() {} });
  const reports: string[] = [];
  const { guarded } = guardFrameHost(host, { governor: false, report: f => reports.push(f.event) });
  assert.ok(guarded);
  assert.equal(canvas.width, 800); assert.equal(canvas.height, 600);
  host.start();
  const step = (t: number) => { const f = frames; frames = []; for (const cb of f) cb(t); };
  step(0); step(1000 / 60);
  assert.equal(ticks.length, 2);
  assert.equal(renders, 2); // first frame (dirty) and the ticked one
  step(1000 / 60 + 1); // no tick, nothing dirty
  assert.equal(renders, 2);
  host.triggerRepaint(); step(1000 / 60 + 2);
  assert.equal(renders, 3);
  let sawLoss = 0, sawRestore = 0;
  host.on('webglcontextlost', () => sawLoss++).on('webglcontextrestored', () => sawRestore++);
  lost = true; let prevented = false;
  listeners.webglcontextlost({ preventDefault: () => { prevented = true; } });
  assert.ok(prevented && sawLoss === 1 && host.renderer === null && made[0].disposed);
  host.triggerRepaint(); step(100);
  assert.equal(renders, 3, 'nothing draws while lost');
  lost = false; listeners.webglcontextrestored({ preventDefault() {} });
  assert.ok(sawRestore === 1 && host.renderer === made[1]);
  step(120);
  assert.equal(renders, 4);
  assert.deepEqual(reports, ['webgl-context-lost']);
  host.stop();
});

test('FrameHost: covered frames are throttled, and the first uncovered frame draws what is dirty', async () => {
  const { FrameHost } = await import('./frameHost');
  const canvas: any = { style: {}, width: 0, height: 0, addEventListener() {}, remove() {} };
  const container: any = { clientWidth: 400, clientHeight: 300, ownerDocument: { createElement: () => canvas }, appendChild() {} };
  const createRenderer = () => ({ getContext: () => ({ isContextLost: () => false }), clear() {}, setViewport() {}, setRenderTarget() {}, dispose() {} });
  let frames: Array<(t: number) => void> = [], renders = 0, covered: number | null = 500, now = 0;
  const host = new FrameHost({}, container, { render: () => { renders++; }, coveredFrameMs: () => covered }, { createRenderer, pixelRatio: 1, now: () => now, requestFrame: cb => { frames.push(cb); return frames.length; }, cancelFrame() {} });
  host.start();
  const step = (t: number) => { now = t; const f = frames; frames = []; for (const cb of f) cb(t); };
  step(1000); assert.equal(renders, 1, 'the first covered frame draws');
  for (const t of [1016, 1100, 1400]) { host.triggerRepaint(); step(t); }
  assert.equal(renders, 1, 'covered: no render within 500 ms of the last');
  assert.equal(host.stats.coveredSkips, 3);
  step(1500); assert.equal(renders, 2, 'the dirty frame draws once 500 ms have passed');
  host.triggerRepaint(); step(1510); assert.equal(renders, 2);
  covered = null; step(1520); assert.equal(renders, 3, 'uncovered: the kept dirty frame draws at once');
  step(1530); assert.equal(renders, 3, 'and only when dirty');
  host.stop();
});

test('isWater over the overview water: Singelgracht at the Da Costagracht mouth (named regression)', async () => {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { decodeOverview } = await import('../ownMap/overviewFormat');
  const { WaterIndex } = await import('./waterIndex');
  const file = JSON.parse(gunzipSync(readFileSync(new URL('../../../public/data/extracts/amsterdam/own-map-v1/overview.json.gz', import.meta.url))).toString());
  const water = new WaterIndex(decodeOverview(file).water);
  // The Da Costagracht's south end, where it opens into the Singelgracht (OSM waterway end node).
  assert.equal(water.isWater(4.874311, 52.366508), true, 'Da Costagracht mouth');
  assert.equal(water.isWater(4.87359, 52.367539), true, 'Da Costagracht');
  assert.equal(water.isWater(4.877533, 52.366766), true, 'Singelgracht east of the mouth');
  assert.equal(water.isWater(4.8749, 52.3668), false, 'Da Costakade block beside it');
});

test('camera clearance: lowers the pitch until the sightline clears, at most CLEARANCE_MAX_DROP', async () => {
  const { clearCamera, CLEARANCE_MAX_DROP } = await import('./cameraClearance');
  const square = (w: number, s: number, e: number, n: number, height: number) => ({ properties: { id: 'b', height }, geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] } });
  const rider: [number, number] = [4.9, 52.37];
  // A 12 m building 10–20 m south of the rider; the camera sits south, behind it.
  const mLat = 111320;
  const wall = square(4.8998, 52.37 - 20 / mLat, 4.9002, 52.37 - 10 / mLat, 12);
  const eyeAt = (pitch: number) => { const d = 60; const h = d * Math.cos(pitch * Math.PI / 180), back = d * Math.sin(pitch * Math.PI / 180); return { lngLat: [4.9, 52.37 - back / mLat] as [number, number], altitude: h }; };
  const r = clearCamera(70, rider, rider, eyeAt, () => [wall])!;
  assert.ok(r.constrained && r.safePitch < 70 && r.safePitch >= 70 - CLEARANCE_MAX_DROP, JSON.stringify(r));
  const open = clearCamera(70, rider, rider, eyeAt, () => [])!;
  assert.equal(open.constrained, false);
});

test('camera clearance sees every resident: a wall among the ~14,000 that sampleFeatures(20_000) dropped still lowers the camera', async () => {
  const { clearCamera, clearanceResidents } = await import('./cameraClearance');
  const square = (id: string, w: number, s: number, e: number, n: number, height: number) => ({ properties: { id, height }, geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] } });
  const mLat = 111320, rider: [number, number] = [4.9, 52.37];
  // 34,000 residents in cache order (like BuildingTileStreamer's list): far houses first, the wall behind the rider at 30,000.
  const list: any[] = [];
  for (let i = 0; i < 34_000; i++) list.push(square(`far${i}`, 5.0 + (i % 200) * 1e-4, 52.40 + Math.floor(i / 200) * 1e-4, 5.0 + (i % 200) * 1e-4 + 5e-5, 52.40 + Math.floor(i / 200) * 1e-4 + 5e-5, 10));
  list[30_000] = square('wall', 4.8998, 52.37 - 20 / mLat, 4.9002, 52.37 - 10 / mLat, 12);
  const city = { sampleFeatures: (limit: number) => list.slice(0, Math.min(list.length, limit)) };
  const eyeAt = (pitch: number) => { const d = 60; const h = d * Math.cos(pitch * Math.PI / 180), back = d * Math.sin(pitch * Math.PI / 180); return { lngLat: [4.9, 52.37 - back / mLat] as [number, number], altitude: h }; };
  assert.equal(clearCamera(70, rider, rider, eyeAt, () => city.sampleFeatures(20_000))!.constrained, false, 'the old 20,000 cap: blind to the wall');
  const r = clearCamera(70, rider, rider, eyeAt, () => clearanceResidents(city))!;
  assert.ok(r.constrained && r.safePitch < 70, `every resident: the camera is lowered clear of the wall ${JSON.stringify(r)}`);
});

test('rider cover: covered after the enter hold, cleared after the leave hold', async () => {
  const { RiderCoverTracker } = await import('./riderCover');
  const shed = { properties: { id: 'cs', min_height: 0 }, geometry: { type: 'Polygon', coordinates: [[[4.89, 52.37], [4.91, 52.37], [4.91, 52.38], [4.89, 52.38], [4.89, 52.37]]] } };
  const t = new RiderCoverTracker();
  let r = t.update([4.9, 52.375], true, 0, () => [shed]);
  assert.equal(r.covered, false);
  r = t.update([4.9, 52.375], true, 0.5, () => [shed]);
  assert.ok(r.covered && r.changed && r.id === 'cs');
  r = t.update([4.95, 52.375], true, 0.7, () => []);
  r = t.update([4.95, 52.375], true, 1.5, () => []);
  assert.equal(r.covered, false);
});

// Regression (Nieuwmarkt, 4.90009, 52.37255): asking "Nieuwmarkt" while the extract square is labelled
// "New Market" (wikipedia nl:Nieuwmarkt (Amsterdam)) drew the answer in English.
test('a place label is screened by its Dutch name too', async () => {
  const { placeAliases } = await import('./placeNames');
  const { poiLabelVisible } = await import('../ownMap/labelPolicy');
  const square = { name: 'New Market', wikipedia: 'nl:Nieuwmarkt (Amsterdam)' };
  assert.deepEqual(placeAliases(square), ['Nieuwmarkt']);
  assert.deepEqual(placeAliases({ name: 'Dam', wikipedia: 'nl:Dam' }), []);
  assert.deepEqual(placeAliases({ name: 'Westerkerk' }), []);
  const ctx = { isLabelled: () => true, hiddenName: 'Nieuwmarkt', spoilerIndex: null, quizQuiet: false };
  assert.equal(poiLabelVisible(ctx, square.name), true, 'the English name alone does not match');
  assert.equal(placeAliases(square).every(a => poiLabelVisible(ctx, a)), false, 'the alias does');
});

test('landmark ground re-bases are throttled with a trailing pass; trees re-base at once', async () => {
  const { CityExtras, LANDMARK_REBASE_MS } = await import('./cityExtras');
  let landmark = 0, trees = 0;
  const extras = new CityExtras({ cameraMap: {}, sharedFrame: {}, mercator: {}, extractPath: () => '', threeBuildings: () => null, completeCity: () => null,
    measuredColoursOnly: () => false, trees3d: false, repaint: () => {}, relight: () => {}, fail: () => {} });
  extras.signature = { refreshGroundBases: () => { landmark++; } };
  extras.trees = { refreshGroundBases: () => { trees++; } };
  for (let t = 0; t < 1000; t += 100) extras.refreshGroundBases(t);
  assert.equal(trees, 10);
  assert.equal(landmark, 1, 'one re-base inside the window');
  extras.tick(LANDMARK_REBASE_MS - 1); assert.equal(landmark, 1);
  extras.tick(LANDMARK_REBASE_MS); assert.equal(landmark, 2, 'the trailing pass');
  extras.tick(LANDMARK_REBASE_MS * 3); assert.equal(landmark, 2, 'nothing due');
});

test('street furniture (#170): built with the extras, suspended with the flight, re-based on the relief; absent without its bundle', async () => {
  const { CityExtras } = await import('./cityExtras');
  const host = { cameraMap: { api: {} }, sharedFrame: {}, mercator: {}, extractPath: () => '/data/extracts/amsterdam', threeBuildings: () => null, completeCity: () => null,
    measuredColoursOnly: () => false, trees3d: false, repaint: () => {}, relight: () => {}, fail: (what: string, e: unknown) => { throw new Error(`${what}: ${String(e)}`); } };
  const g = globalThis as any, log: string[] = [];
  class StreetFurniture {
    constructor(_m: unknown, _mc: unknown, o: { sharedFrame: unknown }) { log.push(`new:${o.sharedFrame === host.sharedFrame}`); }
    load(root: string) { log.push(`load:${root}`); }
    setSuspended(v: boolean) { log.push(`suspended:${v}`); }
    setGroundBase(fn: unknown) { log.push(`ground:${typeof fn}`); }
    refreshGroundBases() { log.push('rebase'); }
  }
  try {
    new CityExtras(host).start();
    assert.equal(g.__canalStreetFurniture, undefined, 'no bundle, no layer');
    assert.equal(g.__canalTerraces, undefined, 'terraces (default-on since 2026-12-11) need the three bundle: absent, not thrown');
    g.CanalRecallStreetFurniture = { StreetFurniture };
    assert.equal(new CityExtras(host).furniture, null);
    const extras = new CityExtras(host); extras.start();
    extras.setSuspended(true);
    const ground = { ready: true, pointBase: () => 0 };
    // Staged (lane E2): trees on the first frame, furniture on the second, landmarks on the third.
    extras.hookGround(ground);
    assert.deepEqual(log.slice(3), [], 'the first frame hooks the trees only');
    extras.hookGround(ground);
    assert.deepEqual(log.slice(3), ['ground:function'], 'the second hooks the furniture');
    extras.hookGround(ground); extras.hookGround(ground);
    extras.refreshGroundBases(0);
    assert.deepEqual(log, ['new:true', 'load:/data/extracts/amsterdam', 'suspended:true', 'ground:function', 'rebase']);
    // ?stagedGroundHook=0: every consumer in one call.
    log.length = 0;
    const once = new CityExtras(host); once.start();
    once.hookGround(ground, false);
    assert.ok(log.includes('ground:function'), 'unstaged hooks the furniture at once');
  } finally { delete g.CanalRecallStreetFurniture; delete g.__canalStreetFurniture; }
});

test('labels: full placement only after real camera movement', async () => {
  const { movedEnough, samePose } = await import('./overlays/labelLayer');
  const a = [0, 0, 18, 30, 60] as const;
  assert.equal(samePose(a, [0, 0, 18, 30, 60]), true);
  assert.equal(movedEnough(a, [2, 0, 18, 30, 60]), false, '2 m at z18 is ~6 px');
  assert.equal(movedEnough(a, [12, 0, 18, 30, 60]), true);
  assert.equal(movedEnough(a, [0, 0, 18, 31, 60]), false);
  assert.equal(movedEnough(a, [0, 0, 18, 33, 60]), true);
  assert.equal(movedEnough([0, 0, 18, 359, 60], [0, 0, 18, 1, 60]), false, 'bearing wraps');
});

test('overview: the covered disc is the largest radius the ground covers', async () => {
  const { coveredRadius } = await import('./overviewLayer');
  const ground = (r: number) => ({ coversRect: (x0: number, _y0: number, x1: number) => (x1 - x0) / 2 <= r });
  assert.equal(coveredRadius(ground(1000), 0, 0), 900);
  assert.equal(coveredRadius(ground(100), 0, 0), 0);
  assert.equal(coveredRadius(ground(5000), 0, 0), 1200);
});

test('FrameHost.setSimulation: the same fixed steps at every display rate, one frame call per animation frame', async () => {
  const { FrameHost } = await import('./frameHost');
  for (const hz of [30, 60, 120, 144]) {
    const canvas: any = { style: {}, width: 0, height: 0, addEventListener() {}, remove() {} };
    const container: any = { clientWidth: 400, clientHeight: 300, ownerDocument: { createElement: () => canvas }, appendChild() {} };
    const createRenderer = () => ({ autoClear: true, getContext: () => ({ isContextLost: () => false }), clear() {}, setViewport() {}, setRenderTarget() {}, dispose() {} });
    let frames: Array<(t: number) => void> = [];
    let renders = 0;
    const host = new FrameHost({}, container, { render: () => { renders++; } }, { createRenderer, requestFrame: cb => { frames.push(cb); return 1; }, cancelFrame() {} });
    let ticks = 0, simulated = 0, frameCalls = 0, frameSeconds = 0;
    host.setSimulation({ tick: dt => { ticks++; simulated += dt; }, frame: dt => { frameCalls++; frameSeconds += dt; } });
    host.start();
    const n = hz * 2; // two seconds
    for (let i = 0; i <= n; i++) { const f = frames; frames = []; for (const cb of f) cb(i * 1000 / hz); }
    assert.ok(Math.abs(simulated - 2) <= 1 / 120 + 1e-9, `${hz} Hz simulated ${simulated}`);
    assert.equal(frameCalls, n + 1, `${hz} Hz frame calls`);
    assert.ok(Math.abs(frameSeconds - 2) < 1e-6);
    // Render on change: the steps alone draw nothing once the first (dirty) frame is drawn; the frame body's
    // triggerRepaint does (a parked rider redrew every animation frame after StepClock, 2026-12-06).
    assert.equal(renders, 1, `${hz} Hz: ticks with a frame body draw only what asked for a repaint`);
    host.setSimulation(null);
    const before = ticks; { const f = frames; frames = []; for (const cb of f) cb((n + 1) * 1000 / hz); }
    assert.equal(ticks, before, 'handed back: no more ticks');
    host.stop();
  }
});

test('overview v2 layers: landuse, piers and rail add meshes on the shared flat programs; a v1 file adds none', async () => {
  const { decodeOverview, encodeLine, LANDUSE_CLASSES, RAIL_KINDS, RAIL_TUNNEL } = await import('../ownMap/overviewFormat');
  const { OverviewLayer } = await import('./overviewLayer');
  const sq = (x: number, y: number, s: number) => encodeLine([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], 0.5);
  const line = (x: number) => encodeLine([[x, 0], [x, 500]], 0.5);
  const base = { frame: { origin: [4.9, 52.37] as [number, number], kx: 1, ky: 1 }, unit: 0.5, bounds: [-1000, -1000, 1000, 1000] as [number, number, number, number], names: [], water: [], parks: [], streets: [], waterLines: [], hoods: [], sources: [] };
  const v2 = decodeOverview({ ...base, version: 2,
    landuse: [[[LANDUSE_CLASSES.indexOf('cemetery')], sq(0, 0, 200)], [[LANDUSE_CLASSES.indexOf('industrial')], sq(300, 0, 200)]],
    rail: [[RAIL_KINDS.indexOf('rail'), 0, ...line(0)], [RAIL_KINDS.indexOf('rail'), RAIL_TUNNEL, ...line(50)], [RAIL_KINDS.indexOf('tram'), 0, ...line(100)]],
    piers: [sq(600, 0, 20)], pierLines: [line(700)] });
  const view = { center: () => ({ lng: 4.9, lat: 52.37 }), zoom: () => 15 };
  const count = (l: InstanceType<typeof OverviewLayer>) => l.root.children.length;
  const withV2 = new OverviewLayer(v2, view), withV1 = new OverviewLayer(decodeOverview({ ...base, version: 1 }), view);
  // 2 landuse classes + pier fill + pier lines + 3 rail groups: surface rail is a ballast halo under a dark core
  // (#232, two meshes), the tunnel one faint line, tram one core.
  assert.equal(count(withV2) - count(withV1), 8);
  withV2.beforeRender({} as never);
  const programs = new Set<string>();
  withV2.root.traverse(o => { const m = (o as any).material; if (m) programs.add(m.vertexShader + m.fragmentShader); });
  assert.equal(programs.size, 3, 'fills, lines and the one rail-line program (railLineMaterial, #232): three shader sources, whatever the layer count');
  const tunnel = withV2.root.children.find(o => o.renderOrder === 9) as any;
  assert.ok(tunnel && tunnel.material.uniforms.uOpacity.value < 0.5, 'tunnels faint');
});

test('settled: whenIdle waits for every named loader check, polling while work finishes off-frame', async () => {
  const { CameraMap } = await import('./cameraMap');
  const { settlePending, SETTLE_FACADE_RING_M } = await import('./settle');
  const listeners: Record<string, Array<() => void>> = {};
  let repaints = 0;
  const host: any = {
    viewport: () => ({ width: 800, height: 600 }),
    on: (t: string, l: () => void) => { (listeners[t] ??= []).push(l); },
    off() {}, once() {}, fire() {},
    triggerRepaint: () => { repaints++; queueMicrotask(() => listeners.render?.forEach(l => l())); },
  };
  const cm = new CameraMap(host, {});
  let tiles = 2;
  cm.addIdleCheck('facades', () => tiles > 0);
  let settled = false;
  const done = cm.whenIdle().then(() => { settled = true; });
  await new Promise(r => setTimeout(r, 250));
  assert.equal(settled, false, 'held while the facades load');
  assert.deepEqual(cm.pendingWork(), ['facades']);
  assert.ok(repaints < 10, `polls, not a render loop (${repaints} repaints)`);
  tiles = 0;
  await done;
  assert.equal(settled, true);
  assert.deepEqual(cm.pendingWork(), []);
  // The own view's checks: a loader that failed or never started is not waited on.
  let covered = false;
  const view: any = { camera: { center: () => ({ lng: 4.9, lat: 52.37 }) }, _overview: null, status: { failed: ['overview: 404'] }, _ownGround: { ready: true, loadingCells: 3, coversRect: () => covered }, _threeBuildings: null, _completeCity: { status: () => ({ inFlight: 0, queued: 1 }) }, _signatureLandmarks: { _pending: { size: 0 } } };
  assert.deepEqual(settlePending(view), ['ownGround', 'buildingTiles']);
  covered = true;
  assert.deepEqual(settlePending(view), ['buildingTiles'], 'the cells round the view are in: the ring edge does not hold the view');
  // The facades hold until the atlas is bound (loadingCount counts it), and asking hurries its painting.
  let hurried = 0;
  view._threeBuildings = { loadingCount: 1, hurryAtlas: () => { hurried++; } };
  assert.deepEqual(settlePending(view), ['buildingTiles', 'facades']);
  assert.equal(hurried, 1, 'the hold asked the facades to finish the atlas in longer slices');
  // Fetched tiles still being styled and handed to the facades hold the view too, and asking hurries them.
  let styling = true, hurriedStyling = 0;
  view._threeBuildings = null;
  view._completeCity = { status: () => ({ inFlight: 0, queued: 0, styling }), hurryStyling: () => { hurriedStyling++; } };
  assert.deepEqual(settlePending(view), ['buildingTiles']);
  assert.equal(hurriedStyling, 1);
  styling = false;
  assert.deepEqual(settlePending(view), []);
  // The facades hold on the ring the first racing frame shows, not on every shell of the resident tiles.
  let asked: number | undefined;
  view._threeBuildings = { loadingCount: 9, loadingWithin: (r: number) => { asked = r; return 0; }, hurryAtlas: () => {} };
  assert.deepEqual(settlePending(view), [], 'far shells still queued do not hold the view');
  assert.equal(asked, SETTLE_FACADE_RING_M);
});

test('chunkKeyDistanceM: detail block and kits are always wanted; coarse shells by their z14 tile', async () => {
  const { chunkKeyDistanceM } = await import('../chunkKeyDistance');
  const at: [number, number] = [4.8840, 52.3700]; // z14 tile 8414/5384 (Westerkerk)
  assert.equal(chunkKeyDistanceM('near:33656/21537', at), 0);
  assert.equal(chunkKeyDistanceM('extras:33656/21537', at), 0);
  assert.equal(chunkKeyDistanceM('__kit', at), 0);
  assert.equal(chunkKeyDistanceM('coarse:8414/5384', at), 0, 'the rider\'s own shell');
  const east = chunkKeyDistanceM('coarse:8415/5384', at), far = chunkKeyDistanceM('coarse:8416/5384', at);
  assert.ok(east > 0 && east < 1500, `the next tile east starts within a tile width (${east})`);
  assert.ok(far > east + 1400, `two tiles east is a tile width further (${far})`);
  assert.equal(chunkKeyDistanceM('coarse:8415/5384', null), 0, 'no rider yet: everything counts');
});

test('map shim getBounds is MapLibre LngLatBounds-shaped: contains (artis-animals.js), getWest… (park-landscape.js)', async () => {
  const { boundsObject } = await import('./cameraMap');
  const b = boundsObject({ west: 4.910, south: 52.362, east: 4.920, north: 52.369 });
  // ARTIS, the anchor artis-animals.js tests every frame on the iPhone ride (Plantage Kerklaan).
  assert.equal(b.contains([4.9155, 52.3660]), true);
  assert.equal(b.contains({ lng: 4.9155, lat: 52.3660 }), true);
  assert.equal(b.contains({ lon: 4.9155, lat: 52.3660 }), true);
  assert.equal(b.contains([4.905, 52.366]), false, 'west of the box');
  assert.equal(b.contains([4.915, 52.370]), false, 'north of the box');
  assert.equal(b.contains([4.910, 52.362]), true, 'edges inclusive, as LngLatBounds');
  assert.deepEqual([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], [4.910, 52.362, 4.920, 52.369]);
  assert.deepEqual(b.getCenter().toArray(), [4.915, 52.3655]);
  assert.deepEqual([b.getNorthEast().lng, b.getSouthWest().lat], [4.920, 52.362]);
  assert.equal(b.isEmpty(), false);
  const wrap = boundsObject({ west: 179, south: -1, east: -179, north: 1 });
  assert.equal(wrap.contains([179.5, 0]), true, 'antimeridian-wrapped box');
  assert.equal(wrap.contains([0, 0]), false);
});

test('FrameHost render on change: a still simulation frame draws nothing; a camera move or an install draws once', async () => {
  const { FrameHost } = await import('./frameHost');
  const canvas: any = { style: {}, width: 0, height: 0, addEventListener() {}, remove() {} };
  const container: any = { clientWidth: 400, clientHeight: 300, ownerDocument: { createElement: () => canvas }, appendChild() {} };
  const createRenderer = () => ({ autoClear: true, getContext: () => ({ isContextLost: () => false }), clear() {}, setViewport() {}, setRenderTarget() {}, dispose() {} });
  let frames: Array<(t: number) => void> = [];
  let renders = 0, moved = false;
  const host = new FrameHost({}, container, { render: () => { renders++; } }, { createRenderer, requestFrame: cb => { frames.push(cb); return 1; }, cancelFrame() {} });
  host.setSimulation({ frame: () => { if (moved) { moved = false; host.triggerRepaint(); } } });
  host.start();
  let t = 0;
  const step = (n = 1) => { for (let i = 0; i < n; i++) { const f = frames; frames = []; for (const cb of f) cb(t += 1000 / 120); } };
  step(); assert.equal(renders, 1, 'the first frame (dirty from setSimulation)');
  step(600); assert.equal(renders, 1, 'five seconds standing still: no redraw');
  assert.equal(host.stats.idleFrames, 600);
  moved = true; step(); assert.equal(renders, 2, 'input moves the camera: drawn that same frame');
  host.renderOnChange = false; step(10); assert.equal(renders, 12, 'renderOnChange off: every simulation frame draws');
  host.stop();
});

test('CameraMap.jumpTo: a sub-millimetre creep is not a move, real motion and accumulated drift are (render on change, #129)', async () => {
  const { CameraMap } = await import('./cameraMap');
  let repaints = 0, moves = 0;
  const host: any = { viewport: () => ({ width: 800, height: 600 }), on() {}, off() {}, once() {}, fire: (t: string) => { if (t === 'move') moves++; }, triggerRepaint: () => { repaints++; } };
  const cm = new CameraMap(host, {});
  const at = { center: [4.890243805168056, 52.35848155860159] as [number, number], zoom: 17.808254834882085, bearing: 113.9, pitch: 60, elevation: -1.77 };
  cm.jumpTo(at);
  const r0 = repaints;
  // The measured creep of a rider at rest: 1.1e-10 degrees and 1e-12 zoom a frame.
  for (let i = 1; i <= 60; i++) cm.jumpTo({ ...at, center: [at.center[0] + i * 1.1e-10, at.center[1] - i * 3e-11], zoom: at.zoom + i * 1e-12 });
  assert.equal(repaints, r0, 'a second of creep draws nothing');
  assert.equal(cm.getCenter().lng, at.center[0], 'and is not applied');
  cm.jumpTo({ ...at, center: [at.center[0] + 2e-8, at.center[1]] });
  assert.equal(repaints, r0 + 1, 'drift past the tolerance moves the camera');
  assert.equal(cm.getCenter().lng, at.center[0] + 2e-8);
  cm.jumpTo({ ...at, center: [at.center[0] + 2e-8, at.center[1]], bearing: 114 });
  assert.equal(repaints, r0 + 2, 'turning moves it');
  assert.ok(moves >= 3);
  cm.jumpTo({ ...at, bearing: 180 });
  const r1 = repaints;
  cm.jumpTo({ ...at, bearing: -179.9999995 });
  assert.equal(repaints, r1, 'the wrap at ±180 compares as one angle');
});

test('sightlineBlocker through the resident grid finds the blocker the linear walk finds (#129)', async () => {
  const { sightlineBlocker } = await import('./cameraClearance');
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const list: any[] = [];
  // 5,000 overlapping houses of 4-40 m around the Dam, some straddling the 0.002-degree grid lines.
  for (let i = 0; i < 5000; i++) {
    const w = 4.88 + rnd() * 0.03, s = 52.365 + rnd() * 0.02, dx = (4 + rnd() * 36) / 68000, dy = (4 + rnd() * 36) / 111320;
    list.push({ properties: { id: `h${i}`, height: 3 + rnd() * 25 }, geometry: { type: 'Polygon', coordinates: [[[w, s], [w + dx, s], [w + dx, s + dy], [w, s + dy], [w, s]]] } });
  }
  let blocked = 0;
  for (let q = 0; q < 300; q++) {
    const center: [number, number] = [4.88 + rnd() * 0.03, 52.365 + rnd() * 0.02];
    const a = rnd() * Math.PI * 2, d = 20 + rnd() * 120;
    const from: [number, number] = [center[0] + Math.cos(a) * d / 68000, center[1] + Math.sin(a) * d / 111320];
    const alt = 5 + rnd() * 60;
    const grid = sightlineBlocker(from, center, alt, list), linear = sightlineBlocker(from, center, alt, list, Infinity);
    assert.equal(grid?.properties?.id ?? null, linear?.properties?.id ?? null, `query ${q}`);
    if (linear) blocked++;
  }
  assert.ok(blocked > 30, `the queries exercise blocking (${blocked})`);
});

test('residentIndex prewarmed in idle (lane E6 #219) is the grid the first clearance walk then uses', async () => {
  const { residentIndex, sightlineBlocker } = await import('./cameraClearance');
  const list: any[] = [];
  for (let i = 0; i < 2500; i++) { const w = 4.88 + (i % 50) * 0.0004, s = 52.365 + Math.floor(i / 50) * 0.0003; list.push({ properties: { id: `p${i}`, height: 12 }, geometry: { type: 'Polygon', coordinates: [[[w, s], [w + 0.0002, s], [w + 0.0002, s + 0.0002], [w, s + 0.0002], [w, s]]] } }); }
  const warm = residentIndex(list);
  assert.equal(residentIndex(list), warm, 'memoised per list: the walk does not rebuild it');
  const hit = sightlineBlocker([4.8805, 52.3655], [4.8901, 52.3712], 6, list);
  assert.equal(hit?.properties?.id ?? null, sightlineBlocker([4.8805, 52.3655], [4.8901, 52.3712], 6, list, Infinity)?.properties?.id ?? null);
});

test('EngineCamera.bounds: the per-frame cache returns what a fresh camera computes, after every kind of change', () => {
  let vp = { width: 800, height: 600 };
  const cam = new EngineCamera(() => vp, { center: [4.9, 52.37], zoom: 17, pitch: 50, bearing: 20 });
  const fresh = () => new EngineCamera(() => vp, { center: [cam.lng, cam.lat], zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing, elevation: cam.elevation }).bounds();
  const a = cam.bounds();
  assert.deepEqual(a, fresh());
  a.west = 0;
  assert.deepEqual(cam.bounds(), fresh(), 'a caller mutating its copy does not touch the cache');
  for (const step of [{ center: [4.91, 52.371] as [number, number] }, { zoom: 18.2 }, { pitch: 10 }, { bearing: -90 }, { elevation: 3 }]) {
    cam.set(step);
    assert.deepEqual(cam.bounds(), fresh(), JSON.stringify(step));
  }
  vp = { width: 400, height: 900 };
  assert.deepEqual(cam.bounds(), fresh(), 'viewport change');
});

test('FramePhases: totals per phase, and the slowest frames keep their own phases', async () => {
  const { FramePhases } = await import('./framePhases');
  const p = new FramePhases(2);
  for (const [ms, a, b] of [[10, 4, 6], [30, 25, 5], [20, 1, 19]] as const) { p.add('a', a); p.add('b', b); p.end(ms); }
  const r = p.report();
  assert.equal(r.frames, 3);
  assert.deepEqual(r.totals, { b: 30, a: 30 });
  assert.deepEqual(r.worst.map(w => w.ms), [30, 20]);
  assert.deepEqual(r.worst[0].phases, { a: 25, b: 5 });
});

test('overview cover radius: a change inside the 500 ms throttle asks for the frame that applies it; unchanged inputs ask nothing', async () => {
  const { decodeOverview } = await import('../ownMap/overviewFormat');
  const { OverviewLayer } = await import('./overviewLayer');
  const data = decodeOverview({ version: 1, frame: { origin: [4.9, 52.37], kx: 1, ky: 1 }, unit: 0.5, bounds: [-1000, -1000, 1000, 1000], names: [], water: [], parks: [], streets: [], waterLines: [], hoods: [], sources: [] } as never);
  let covered = 0, revision = 0, repaints = 0;
  const ground = { coversRect: (x0: number, _y0: number, x1: number) => (x1 - x0) / 2 <= covered, get coverRevision() { return revision; } };
  const layer: any = new OverviewLayer(data, { center: () => ({ lng: 4.9, lat: 52.37 }), zoom: () => 17, rider: () => [4.9, 52.37], ground: () => ground, repaint: () => { repaints++; } });
  const realNow = performance.now.bind(performance);
  let now = 10_000;
  (performance as any).now = () => now;
  try {
    const radius = () => { layer.beforeRender({} as never); return layer.near.uNearR.value as number; };
    const first = radius();
    assert.equal(repaints, 0, 'the first check runs at once');
    // At rest with nothing changed: no check is due and nothing asks for frames.
    now += 100; radius(); now += 100; radius();
    assert.equal(repaints, 0, 'unchanged inputs: no repaint');
    // A cell finishes dissolving 200 ms after the last check: the frame keeps the old radius but asks for another.
    covered = 1e9; revision++;
    now += 10; assert.equal(radius(), first, 'throttled: not yet');
    assert.equal(repaints, 1, 'a skipped check asks for the frame that runs it');
    now += 600;
    const after = radius();
    assert.ok(after > first, `the new radius applies (${first} -> ${after})`);
    now += 100; radius(); now += 600; radius();
    assert.equal(repaints, 1, 'settled: no more repaints');
  } finally { (performance as any).now = realNow; }
});

test('the own overview takes the colours MapLibre\'s patched basemap draws under the own ground', () => {
  const g = overviewGroundColours();
  const base = (id: string, type: string, src?: string) => basemapGroundColour({ id, type, ...(src ? { 'source-layer': src } : {}) });
  assert.equal(g.land, base('background', 'background'));
  assert.equal(g.water, base('water', 'fill', 'water'));
  assert.equal(g.park, base('park', 'fill', 'park'));
  assert.equal(g.streetFill, base('road_minor', 'line', 'transportation'));
  assert.equal(g.streetCasing, g.streetFill, 'one asphalt band, no white casing');
  assert.equal(g.pathFill, base('road_path_pedestrian', 'line', 'transportation'));
  assert.equal(g.rail, base('road_major_rail', 'line', 'transportation'));
  assert.equal(g.landuse.wood, base('landcover_wood', 'fill', 'landcover'));
  assert.equal(g.landuse.cemetery, base('landuse_cemetery', 'fill', 'landuse'));
  for (const cls of LANDUSE_CLASSES) assert.ok(g.landuse[cls], `landuse ${cls} has a ground colour`);
});

test('overview footprints: MapLibre\'s zoom range and fade, one tile built per frame, only when they can show', async () => {
  const { footprintOpacity, footprintTile, OverviewFootprints, FOOTPRINT_MAX_ZOOM } = await import('./overviewFootprints');
  const { BLEND_END_ZOOM } = await import('../overviewTransition/blend');
  assert.equal(footprintOpacity(12.9), 0);
  assert.equal(footprintOpacity(14.2), 1);
  assert.equal(footprintOpacity(BLEND_END_ZOOM), 1);
  assert.ok(Math.abs(footprintOpacity(BLEND_END_ZOOM + 0.3) - 0.5) < 1e-9);
  assert.equal(footprintOpacity(FOOTPRINT_MAX_ZOOM), 0);
  assert.equal(footprintOpacity(17.98), 0, 'the play zoom builds and draws nothing');
  const square = (lng: number, lat: number, id: string) => ({ properties: { id }, geometry: { type: 'Polygon', coordinates: [[[lng, lat], [lng + 1e-4, lat], [lng + 1e-4, lat + 1e-4], [lng, lat + 1e-4], [lng, lat]]] } });
  const a = square(4.8840, 52.3746, 'a'), b = square(4.8842, 52.3747, 'b'), far = square(4.95, 52.36, 'c');
  assert.equal(footprintTile(a), footprintTile(b));
  assert.notEqual(footprintTile(a), footprintTile(far));
  const fp = new OverviewFootprints(-3, {}, 5);
  fp.setFeatures([a, b, far]);
  assert.equal(fp.update(17.98), false);
  assert.equal(fp.stats().built, 0, 'nothing built at the play zoom');
  assert.equal(fp.update(14.5), true, 'one tile built, one waiting');
  assert.equal(fp.stats().built, 1);
  assert.equal(fp.update(14.5), false);
  assert.deepEqual([fp.stats().built, fp.stats().triangles], [2, 6]);
  fp.setFeatures([a, b]);
  assert.equal(fp.update(17.98), false);
  assert.equal(fp.stats().tiles, 1, 'a tile that left the resident set is dropped');
  assert.equal(fp.stats().triangles, 4);
});

test('overview footprints: the per-feature tile memo follows a replaced geometry (lane E5, ?featureGroupCache)', async () => {
  const { OverviewFootprints } = await import('./overviewFootprints');
  const square = (lng: number, lat: number, id: string) => ({ properties: { id }, geometry: { type: 'Polygon', coordinates: [[[lng, lat], [lng + 1e-4, lat], [lng + 1e-4, lat + 1e-4], [lng, lat + 1e-4], [lng, lat]]] } });
  const a = square(4.8840, 52.3746, 'a'), b = square(4.8842, 52.3747, 'b');
  const fp = new OverviewFootprints(-3, {}, 5);
  fp.setFeatures([a, b]);
  fp.update(17.98);
  assert.equal(fp.stats().tiles, 0, 'nothing is sorted at the play zoom, where no footprint shows');
  fp.update(14.5);
  assert.equal(fp.stats().tiles, 1);
  a.geometry = square(4.95, 52.36, 'a').geometry; // the same object, moved to another tile
  fp.setFeatures([a, b]);
  fp.update(14.5);
  assert.equal(fp.stats().tiles, 2, 'the moved footprint is filed under its new tile');
});

test('worldCameraOf (MapLibre): whenIdle asks for a frame, so an already idle map still resolves', async () => {
  const { worldCameraOf } = await import('./worldCameraOf');
  const handlers: Record<string, Array<() => void>> = {};
  let repaints = 0;
  // A render-on-demand map: idle fires only after a frame it was asked for.
  const map: any = {
    once: (t: string, f: () => void) => { (handlers[t] ??= []).push(f); },
    on() {}, off() {},
    triggerRepaint: () => { repaints++; queueMicrotask(() => { const idle = handlers.idle ?? []; handlers.idle = []; idle.forEach(f => f()); }); },
  };
  let resolved = false;
  await Promise.race([worldCameraOf(map).whenIdle().then(() => { resolved = true; }), new Promise(r => setTimeout(r, 50))]);
  assert.equal(resolved, true, 'resolves without an outside frame');
  assert.equal(repaints, 1);
});

test('FrameHost clear guard (#216): every frame clears with the sky at alpha 1 and a full colour mask, whatever GL was left with', async () => {
  const { FrameHost } = await import('./frameHost');
  const make = (clearGuard?: boolean) => {
    const canvas: any = { style: {}, width: 0, height: 0, addEventListener() {}, remove() {} };
    const container: any = { clientWidth: 400, clientHeight: 300, ownerDocument: { createElement: () => canvas }, appendChild() {} };
    // A fake GL clear state: what three's resetState() leaves (clearColor 0,0,0,0) until the next renderer.render().
    const gl = { clear: [0, 0, 0, 0] as number[], mask: true, isContextLost: () => false };
    const clears: Array<{ colour: number[]; mask: boolean }> = [];
    const renderer: any = {
      getContext: () => gl, setViewport() {}, setRenderTarget() {}, dispose() {},
      setClearColor(hex: number, alpha: number) { gl.clear = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, alpha]; },
      state: { buffers: { color: { setMask(m: boolean) { gl.mask = m; } } } },
      clear() { clears.push({ colour: gl.clear.slice(), mask: gl.mask }); },
      // Between frames: a precompile ends in resetState, and a colorWrite:false draw left the mask off.
      resetState() { gl.clear = [0, 0, 0, 0]; },
    };
    const host = new FrameHost({}, container, { render: () => {} }, { createRenderer: () => renderer, clearColor: 0x9ec3ed, clearGuard, requestFrame: () => 1, cancelFrame() {} });
    return { host, renderer, gl, clears };
  };
  const on = make();
  on.renderer.resetState(); on.gl.mask = false;
  on.host.redraw();
  assert.deepEqual(on.clears.at(-1), { colour: [0x9e, 0xc3, 0xed, 1], mask: true }, 'the guard: sky colour, alpha 1, full mask');
  const off = make(false);
  off.renderer.resetState();
  off.host.redraw();
  assert.deepEqual(off.clears.at(-1)!.colour, [0, 0, 0, 0], '?skyClear=0: the old behaviour clears to transparent after a reset');
});

test('setStreetHighlights: showDestination=false clears and hides the ground destination disc (Free Ride)', async () => {
  const { OwnWorldView } = await import('./ownWorldView');
  const calls: Array<[number, number] | null> = [];
  const fake: any = {
    ready: true,
    activeStreetKey: '',
    activeStreetRoute: null,
    destinationKey: '',
    ownGroundState: { highlight: null, destination: null },
    _ownGround: {
      setHighlight() {},
      setDestination(d: [number, number] | null) { calls.push(d); },
    },
  };
  const track = { isOpenTrack: true, finishPoint: { x: 10, y: 20 }, segments: [] };
  const loader: any = { worldToLngLat: (x: number, y: number) => [4.89 + x * 1e-5, 52.37 + y * 1e-5] };

  OwnWorldView.prototype.setStreetHighlights.call(fake, track, loader, new Set(), '', -1, null);
  assert.ok(fake.ownGroundState.destination !== null, 'normal ride sets the destination disc');
  assert.equal(calls.length, 1);

  OwnWorldView.prototype.setStreetHighlights.call(fake, track, loader, new Set(), '', -1, null, false);
  assert.equal(fake.ownGroundState.destination, null, 'Free Ride clears the destination disc');
  assert.equal(fake.destinationKey, '');
  assert.equal(calls.at(-1), null);
});

test('touch MSAA and shadow-caster defaults preserve notch-0 visual parity while honoring query overrides', async () => {
  const { defaultAntialias, resolveShadowCasterM } = await import('./ownWorldView');
  const { SHADOW_CASTER_M } = await import('./frameBudget');
  assert.equal(defaultAntialias({ deviceMemory: undefined, coarse: true }), true, 'keeps MSAA on by default at DPR 1.0');
  assert.equal(defaultAntialias({ deviceMemory: 8, coarse: true }), true);
  assert.equal(defaultAntialias({ deviceMemory: 2, coarse: true }), false);
  assert.equal(defaultAntialias({ deviceMemory: undefined, coarse: false }), true, 'desktop Safari keeps MSAA');
  assert.equal(defaultAntialias({ deviceMemory: 8, coarse: false }), true);
  assert.equal(defaultAntialias({ deviceMemory: 2, coarse: false }), false);

  assert.equal(resolveShadowCasterM(null, '', true), SHADOW_CASTER_M, 'touch caps horizontal shadow casters to 150 m at notch 0');
  assert.equal(resolveShadowCasterM(110, '', true), 110, 'stricter notch cap still wins');
  assert.equal(resolveShadowCasterM(null, '', false), null, 'desktop keeps full shadow box at notch 0');
  assert.equal(resolveShadowCasterM(null, '?shadowCasterM=0', true), null, '?shadowCasterM=0 disables cap');
  assert.equal(resolveShadowCasterM(SHADOW_CASTER_M, '?shadowCasterM=off', true), null);
  assert.equal(resolveShadowCasterM(null, '?shadowCasterM=120', true), 120);
});

test('street-level ground base refresh slices across frames and preserves unbudgeted aerial fallback', async () => {
  const { OwnWorldView } = await import('./ownWorldView');
  const budgets: Array<{ ms: number; restart: boolean } | 'unbudgeted'> = [];
  let extrasRebases = 0, remainingSlices = 2;
  const fake: any = {
    _ownGround: { ready: true, surfaceRevision: 1, reliefTiles: 0 },
    _threeBuildings: {
      refreshGroundBases(budget?: { ms: number; restart: boolean; done?: boolean }) {
        if (!budget) { budgets.push('unbudgeted'); return 1; }
        budgets.push({ ms: budget.ms, restart: budget.restart });
        budget.done = --remainingSlices <= 0;
        return 1;
      },
    },
    groundHooked: new WeakSet(),
    extras: { hookGround() {}, refreshGroundBases() { extrasRebases++; } },
    extrasRebaseDue: false,
    stagedGroundHook: false,
    groundBasesAerialOn: true,
    groundBasesStreetOn: true,
    streetBasesSlicing: false,
    groundRevision: 0,
    groundRefreshAt: 0,
    baseSliceMs: () => 2,
    syncGroundBasesAerial: () => false,
    liftArrivedRelief() {},
  };
  fake.groundHooked.add(fake._threeBuildings);

  (OwnWorldView.prototype as any).syncGroundConsumers.call(fake, undefined, false, [4.89, 52.37]);
  assert.deepEqual(budgets, [{ ms: 2, restart: true }]);
  assert.equal(fake.streetBasesSlicing, true);
  assert.equal(extrasRebases, 0, 'waits until building slices finish');

  (OwnWorldView.prototype as any).syncGroundConsumers.call(fake, undefined, false, [4.89, 52.37]);
  assert.deepEqual(budgets, [{ ms: 2, restart: true }, { ms: 2, restart: false }]);
  assert.equal(fake.streetBasesSlicing, false);
  assert.equal(extrasRebases, 1);

  // Aerial with groundBasesAerial=0 keeps the unbudgeted fallback expected by aerial-ground-bases.spec.ts.
  fake.groundBasesAerialOn = false;
  fake._ownGround.surfaceRevision = 2;
  fake.groundRefreshAt = 0;
  (OwnWorldView.prototype as any).syncGroundConsumers.call(fake, undefined, true, [4.89, 52.37]);
  assert.equal(budgets.at(-1), 'unbudgeted');
});

test('marketSignScaleFromSearch defaults to 0.5 (512x1328 under 2K) and accepts ?marketSignScale override', async () => {
  const { marketSignScaleFromSearch } = await import('./marketLayer');
  assert.equal(marketSignScaleFromSearch(''), 0.5);
  assert.equal(marketSignScaleFromSearch('?marketSignScale=1'), 1);
  assert.equal(marketSignScaleFromSearch('?marketSignScale=0.75'), 0.75);
  assert.equal(marketSignScaleFromSearch('?marketSignScale=bad'), 0.5);
});

test('shadowFilterFromSearch defaults to PCFShadowMap and accepts ?shadowFilter=basic|pcfsoft', async () => {
  const { shadowFilterFromSearch } = await import('./frameHost');
  const fakeThree = { BasicShadowMap: 0, PCFShadowMap: 1, PCFSoftShadowMap: 2 };
  assert.equal(shadowFilterFromSearch(fakeThree, ''), 1);
  assert.equal(shadowFilterFromSearch(fakeThree, '?shadowFilter=basic'), 0);
  assert.equal(shadowFilterFromSearch(fakeThree, '?shadowFilter=BASIC'), 0);
  assert.equal(shadowFilterFromSearch(fakeThree, '?shadowFilter=pcfsoft'), 2);
  assert.equal(shadowFilterFromSearch(fakeThree, '?shadowFilter=unknown'), 1);
});

test('OwnWorldView.sync() empties riderLevelCache so a road first queried 25 m away is answered afresh within 20 m', async () => {
  const { OwnWorldView } = await import('./ownWorldView');
  const { RiderLevel, sameLevel } = await import('../ownGround/riderLevel');
  const { toLocal } = await import('../ownGround/groundStore');
  const { worldToLngLat } = await import('./gameCamera');

  // Loader frame where 3 world px = 1 m around central Amsterdam (4.89, 52.37).
  const loader = { _lastCenterLng: 4.89, _lastCenterLat: 52.37, _lastOffsetX: 0, _lastOffsetY: 0 };
  const [roadLocalX, roadLocalY] = toLocal(...worldToLngLat(0, 0, loader));
  const riderLevel = new RiderLevel();
  const bridgeDeckZ = 4.5;
  let groundCalls = 0;

  // Rider starts on the lower street (z = 0) 25 m south of the elevated bridge road (> LEVEL_NEAR_M = 20 m).
  riderLevel.settle(roadLocalX, roadLocalY - 25, 0);

  const fake: any = {
    ready: true,
    fastRiderLevel: true,
    riderLevelCache: new Map<string, boolean>(),
    riderLevelSurfaceRev: undefined,
    riderSurface: () => fake._ownGround,
    _ownGround: {
      ready: true,
      surfaceRevision: 1,
      update() {},
      setHeading() {},
      setEyeAtRider() {},
      wayOnRiderLevel(lngLat: [number, number], _bridge: boolean): boolean {
        groundCalls++;
        const [wx, wy] = toLocal(lngLat[0], lngLat[1]);
        return sameLevel(bridgeDeckZ, riderLevel.zNear(wx, wy));
      },
    },
    solver: {
      request: () => ({ lngLat: [4.89, 52.37] as [number, number], subject: [4.89, 52.37] as [number, number], zoom: 17, bearing: 0, pitch: 45, introFlat: 0, detached: false, needsClearance: false }),
      applyClearance: (v: { pitch: number }) => v.pitch,
    },
    pitchForViewMode: () => 45,
    zoomOffsetForViewMode: () => 0,
    above: false,
    revealSurface: { shouldPrime: () => false },
    riderSurfaceM: 0,
    fps: false,
    follow: false,
    fpsDrawn: false,
    clearEyeFor: (v: { zoom: number }, pitch: number) => ({ pitch, zoom: v.zoom }),
    groundView: true,
    groundBasesAerialOn: false,
    syncGroundConsumers() {},
    updateFarShells() {},
    cameraMap: { camera: { maxPitch: 75, maxZoom: 22 }, jumpTo() {} },
    fpsLensSet: false,
    updateViewPriority() {},
    host: { maxFps: 60 },
    fpsCapQuery: '',
    extras: { tick() {}, setSuspended() {} },
    prewarmLabelOcclusion() {},
    prewarmClearance() {},
    updateRiderCover() {},
    recordMotion() {},
    projectWorld: () => [0, 0],
  };

  // Frame 1: at 25 m away (> 20 m), zNear is null so unknown height passes (true), and sub-steps hit the per-frame cache.
  assert.equal((OwnWorldView.prototype as any).wayOnRiderLevel.call(fake, 0, 0, true, loader), true);
  assert.equal((OwnWorldView.prototype as any).wayOnRiderLevel.call(fake, 0, 0, true, loader), true);
  assert.equal(groundCalls, 1, 'cached across sub-steps within the same frame');
  assert.equal(fake.riderLevelCache.size, 1);

  // Frame 2: sync() runs and the rider advances to 15 m away (within LEVEL_NEAR_M = 20 m), still at z = 0.
  const g = globalThis as { CANVAS_W?: number };
  const prevCanvasW = g.CANVAS_W;
  g.CANVAS_W = 1200;
  try {
    const cam: any = { viewMode: 'chase' };
    const canvas: any = { getBoundingClientRect: () => ({ width: 1200, height: 800 }) };
    (OwnWorldView.prototype as any).sync.call(fake, cam, loader, canvas);
  } finally {
    if (prevCanvasW === undefined) delete g.CANVAS_W; else g.CANVAS_W = prevCanvasW;
  }
  assert.equal(fake.riderLevelCache.size, 0, 'OwnWorldView.sync() emptied riderLevelCache');

  riderLevel.settle(roadLocalX, roadLocalY - 15, 0);
  assert.equal((OwnWorldView.prototype as any).wayOnRiderLevel.call(fake, 0, 0, true, loader), false, 're-queried afresh within 20 m: elevated bridge road is rejected');
  assert.equal(groundCalls, 2);
});
