// Gate for lane point-frame-20261201 (docs/handoffs/systemic-browse-20261201.md items 1 and 3): every point layer
// (trees, street furniture, GLB landmarks, the rider, labels, the highlight ring, the overview and route lines) and the
// camera place a lng/lat where the buildings and the own ground do. `frameDriftM` is the drawn point minus the building
// frame (toLocal, then buildingMercatorFromLocal(ORIGIN)), in metres; it must stay under 0.1 m at the named pins.
// Exact Web Mercator put them up to 4 m north in Zuidoost (the pollard row in a ditch, a crown on a roof).
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { MercatorCoordinate } from './ownWorldView';
import { EngineCamera } from './cameraMap';
import { mercatorFromOwnLocal } from './overviewLayer';
import { mercatorOf as highlightMercatorOf } from '../look/highlightMarker';
import { buildingFrameMercatorOf, exactMercatorOf, metresBetween, frameMercatorOf, lngOfFrameMercatorX, latOfFrameMercatorY } from '../rendererShared/worldFrame';
import { ORIGIN as BUILDING_ORIGIN } from '../threeBuildingFeatures';
import { ORIGIN, toLocal } from '../ownMap/frame';
import { dropWetTrees, wetTreeIndex, wetTreesKept } from '../trees/wetTrees';

/** Named pins: [name, lng, lat, exact-Mercator drift before the fix (m north), from the audit's in-game frameDriftM]. */
export const POINT_FRAME_PINS: ReadonlyArray<readonly [string, number, number, number]> = [
  ['zo-knotbomen', 4.93160, 52.31360, 4.00], // Zuidoost pollard row (ams-963006…963011) drawn in the ditch
  ['zo-lamps', 4.94380, 52.32220, 2.88], // Zuidoost lamps (bgt-G0363.38f7cc69…)
  ['zuid-trees', 4.85100, 52.34340, 0.89], // Zuid, Schinkeleilanden (ams-949590…)
  ['ferdinand-bolstraat', 4.89150, 52.35050, 0.48], // De Pijp, David's pose
  ['westerdok', 4.87760, 52.38345, 0.23], // central: the Westerdok shelter pin
];

const TOL_M = 0.1;
const drift = (lng: number, lat: number, drawn: readonly [number, number]) => metresBetween(buildingFrameMercatorOf(lng, lat), drawn, lat);
const ok = (name: string, layer: string, d: { east: number; north: number }) =>
  assert.ok(Math.abs(d.east) < TOL_M && Math.abs(d.north) < TOL_M, `${name} ${layer}: frameDriftM ${d.east.toFixed(3)} E, ${d.north.toFixed(3)} N`);

test('the fault is real: exact Mercator drifts north of the building frame at the pins', () => {
  for (const [name, lng, lat, before] of POINT_FRAME_PINS) {
    const d = drift(lng, lat, exactMercatorOf(lng, lat));
    assert.ok(Math.abs(d.north - before) < 0.05, `${name}: exact drift ${d.north.toFixed(3)} m, audit ${before} m`);
  }
});

test('one origin: the buildings and the own map share ORIGIN', () => {
  assert.deepEqual({ ...BUILDING_ORIGIN }, { ...ORIGIN });
});

test('MercatorCoordinate shim (landmarks, rider, labels): frameDriftM < 0.1 m at the pins', () => {
  for (const [name, lng, lat] of POINT_FRAME_PINS) {
    const p = MercatorCoordinate.fromLngLat([lng, lat], 0);
    ok(name, 'fromLngLat', drift(lng, lat, [p.x, p.y]));
    const back = p.toLngLat();
    assert.ok(Math.abs(back.lng - lng) < 1e-10 && Math.abs(back.lat - lat) < 1e-10, `${name}: toLngLat round trip`);
    assert.ok(Math.abs(p.meterInMercatorCoordinateUnits() - MercatorCoordinate.fromLngLat([lng, lat]).meterInMercatorCoordinateUnits()) < 1e-18);
  }
});

test('tree and furniture layers (origin + scale local metres, then their transform): frameDriftM < 0.1 m', () => {
  // inventory-trees-source.js shapeOf / street-furniture-source.js rebuild: x = (p.x - origin.x) / scale, drawn through
  // makeTranslation(origin) · scale(scale, -scale, scale).
  const origin = MercatorCoordinate.fromLngLat([4.9, 52.37], 0), scale = origin.meterInMercatorCoordinateUnits();
  for (const [name, lng, lat] of POINT_FRAME_PINS) {
    const p = MercatorCoordinate.fromLngLat([lng, lat], 0);
    const x = (p.x - origin.x) / scale, north = -(p.y - origin.y) / scale;
    ok(name, 'trees/furniture', drift(lng, lat, [origin.x + x * scale, origin.y - north * scale]));
  }
});

test('camera: the rider at the centre is drawn at the screen centre, on the building frame', () => {
  const vp = { width: 1352, height: 761 };
  for (const [name, lng, lat] of POINT_FRAME_PINS) {
    const cam = new EngineCamera(() => vp, { center: [lng, lat], zoom: 18.4, pitch: 70, bearing: 35 });
    const m = cam.clipFromMercator(), [bx, by] = buildingFrameMercatorOf(lng, lat);
    const cx = m[0] * bx + m[4] * by + m[12], cy = m[1] * bx + m[5] * by + m[13], cw = m[3] * bx + m[7] * by + m[15];
    const px = (cx / cw + 1) / 2 * vp.width, py = (1 - cy / cw) / 2 * vp.height;
    assert.ok(Math.abs(px - vp.width / 2) < 0.05 && Math.abs(py - vp.height / 2) < 0.05, `${name}: building-frame centre at ${px},${py}`);
    // A ground pick (unproject) of a pixel returns the lng/lat whose building-frame position is drawn there.
    const hit = cam.unproject(400, 600)!, again = cam.project([hit.lng, hit.lat]);
    assert.ok(Math.abs(again.x - 400) < 1e-6 && Math.abs(again.y - 600) < 1e-6, `${name}: pick round trip`);
  }
});

test('overview / route lines and the highlight ring: frameDriftM < 0.1 m', () => {
  for (const [name, lng, lat] of POINT_FRAME_PINS) {
    const m = mercatorFromOwnLocal(lat + 0.01), [x, y] = toLocal(lng, lat);
    ok(name, 'overview', drift(lng, lat, [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13]]));
    ok(name, 'highlight', drift(lng, lat, highlightMercatorOf(lng, lat)));
  }
});

test('worldFrame inverse and the building transform agree across the city', () => {
  for (let lng = 4.75; lng <= 5.05; lng += 0.05) for (let lat = 52.28; lat <= 52.43; lat += 0.03) {
    const [x, y] = frameMercatorOf(lng, lat), b = buildingFrameMercatorOf(lng, lat), d = metresBetween(b, [x, y], lat);
    assert.ok(Math.abs(d.east) < 1e-6 && Math.abs(d.north) < 1e-6, `${lng},${lat}: ${d.east},${d.north}`);
    assert.ok(Math.abs(lngOfFrameMercatorX(x) - lng) < 1e-11 && Math.abs(latOfFrameMercatorY(y) - lat) < 1e-11);
  }
});

// Item 3: trees on the water in the data (trees/wetTrees.ts, scripts/trees/build-wet-trees.ts).
test('wet trees: the published list drops the Kostverlorenvaart row, not the Zuidoost pollards the frame fix put back on land', () => {
  const file = JSON.parse(readFileSync(new URL('../../../public/data/extracts/amsterdam/municipal-trees/wet-trees.json', import.meta.url), 'utf8'));
  const index = wetTreeIndex(file)!;
  assert.ok(index, 'wet-trees.json parses');
  const all = new Set([...index.values()].flatMap(s => [...s]));
  assert.ok(all.size > 1500 && all.size < 2500, `wet trees listed: ${all.size} (1,996 at build)`);
  for (let n = 4778436; n <= 4778441; n++) assert.ok(all.has(`ams-${n}`), `ams-${n} (Kostverlorenvaart, on the water in the data) is dropped`);
  for (const id of ['ams-963006', 'ams-963011', 'ams-949590']) assert.ok(!all.has(id), `${id} stands on land once drawn in the frame`);
  const tile = [{ id: 'ams-4778436' }, { id: 'ams-1' }];
  assert.deepEqual(dropWetTrees(tile, index, '15/16826/10767'), [{ id: 'ams-1' }]);
  assert.equal(dropWetTrees(tile, index, '15/0/0'), tile);
  assert.equal(dropWetTrees(tile, null, '15/16826/10767'), tile);
  assert.equal(wetTreesKept('?wetTrees=1'), true);
  assert.equal(wetTreesKept('?engine=own'), false);
  assert.equal(wetTreeIndex({ version: 2, tiles: {} }), null);
});
