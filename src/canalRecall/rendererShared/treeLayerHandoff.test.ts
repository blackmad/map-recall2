// David, ride 3 (2026-11-30): "all the trees sometimes disappear at once". The inventory-tree layer swapped paths at the
// aerial threshold (cells at street level, the whole rebuild from the air) and dropped the old set a frame or more before
// the new one drew. Here the layer (public/canal-drive/js/inventory-trees-source.js) runs headless with a stub frame and
// camera; the eye crosses the threshold back and forth, and every frame must draw crowns. Both with the cells serving
// the air (default) and with `?treesAerialCells=0` (the swap, now with the old set handed off until the new one is built).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { SHADOW_ONLY_LAYER } from './shadowStandIns.js';

const g = globalThis as any;
g.window ??= g; g.window.CanalRecallThree = { THREE };
g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
// A document: the rebuild coalescer defers its rebuilds as in the browser (without one it runs them at once).
g.document ??= {};

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const tileKey = (lng: number, lat: number) => `15/${Math.floor((lng + 180) / 360 * 32768)}/${Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 32768)}`;
const SPECIES = ['Platanus x hispanica', 'Tilia europaea', 'Ulmus hollandica', 'Fraxinus excelsior'];

async function layerAt(aerialCells: boolean) {
  g.__canalRecallTreesAerialCells = aerialCells;
  // The untyped legacy layer (a computed specifier: no declaration file to find).
  const layerModule = '../../../public/canal-drive/js/inventory-trees-source.js';
  const { InventoryTrees } = await import(layerModule);
  // 400 trees round the view centre (one z15 tile), metres as the local frame.
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const trees = Array.from({ length: 400 }, (_, i) => ({ id: i, lng: 4.9 + (rnd() - 0.5) * 0.008, lat: 52.37 + (rnd() - 0.5) * 0.005, height: 12, heightClass: '12 m', species: SPECIES[i % 4], type: 'Boom' }));
  const key = tileKey(4.9, 52.37);
  g.fetch = async (url: URL | string) => {
    if (String(url).endsWith('index.json')) return { ok: true, json: async () => ({ version: 1, zoom: 15, sourceUrl: 'https://maps.amsterdam.nl/bomen/', tiles: [{ key, url: 'tiles/t.json' }] }) };
    return { ok: true, arrayBuffer: async () => new TextEncoder().encode(`${key}\t${JSON.stringify({ version: 1, key, trees })}\n`).buffer };
  };
  const view = { pitch: 50 };
  const camera = {
    zoom: () => 17.8, pitch: () => view.pitch, center: () => ({ lng: 4.9, lat: 52.37 }),
    bounds: () => ({ getWest: () => 4.896, getEast: () => 4.904, getSouth: () => 52.3675, getNorth: () => 52.3725 }),
  };
  const map = { on() {}, off() {}, triggerRepaint() {} };
  const maplibregl = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  let frame: ((ctx: any) => boolean) | null = null;
  const sharedFrame = { register: (_n: string, spec: any) => { frame = spec.beforeRender; return () => {}; } };
  const layer = new InventoryTrees(map, maplibregl, () => {}, { camera, sharedFrame });
  layer.setEnabled(true);
  await layer.load('/data/extracts/amsterdam');
  // Everything within 100 km is on screen: the frustum test is not what this checks.
  const ctx = { zoom: 17.8, clipFromWorld: new THREE.Matrix4().makeOrthographic(-1e5, 1e5, 1e5, -1e5, -1e5, 1e5), worldFromMercator: new THREE.Matrix4().makeTranslation(-4.9 * 68000, 52.37 * 111320, 0) };
  /** One frame: the layer's beforeRender, then the crown instances the scene would draw (shadow twins apart). */
  const draw = () => {
    frame!(ctx);
    let n = 0;
    layer.scene.traverse((o: any) => { if (o.isInstancedMesh && !o.userData?.wood && o.layers.isEnabled(0) && !o.layers.isEnabled(SHADOW_ONLY_LAYER)) n += o.count; });
    return n;
  };
  return { layer, view, draw };
}

async function crossings(aerialCells: boolean) {
  const { layer, view, draw } = await layerAt(aerialCells);
  // Street level: wait for the tile, its compile and the placement.
  let n = 0;
  for (let i = 0; i < 300 && n === 0; i++) { await sleep(5); n = draw(); }
  assert.ok(n > 0, `street trees drawn: ${JSON.stringify({ tiles: layer.tiles.size, cells: layer.cellsActive, set: !!layer.cellSet, src: layer.cellSet?.sources.size, inst: layer.cellSet?.instances, q: layer.cellQueue.length, job: !!layer.cellJob, dbg: layer.debugCells, meshes: layer.meshes.length, tilesOn: layer.tilesOn, ready: layer.ready })}`);
  const counts: number[] = [];
  for (let k = 0; k < 4; k++) {
    view.pitch = k % 2 === 0 ? 72 : 50;
    layer.update();
    assert.equal(layer.aerial(), k % 2 === 0);
    for (let f = 0; f < 40; f++) { counts.push(draw()); await sleep(8); }
    // A busy machine can need more than those 40 frames for the whole rebuild from the air: ride on until it is in and the
    // old set is released. The extra frames must draw crowns too, and a rebuild that never comes fails below.
    const rebuilds = aerialCells ? 0 : (k >> 1) + 1;
    for (const until = Date.now() + 20_000; (layer.rebuilds.stats.runs < rebuilds || layer.handoff) && Date.now() < until;) { counts.push(draw()); await sleep(8); }
  }
  return { layer, counts };
}

test('cells serve the air: crossing the aerial threshold swaps nothing and every frame draws crowns', async () => {
  const { layer, counts } = await crossings(true);
  assert.ok(counts.every(n => n > 0), `a frame drew no crowns: ${counts.join(',')}`);
  assert.equal(layer.cellsActive, true);
  assert.equal(layer.rebuilds.stats.runs, 0, 'no whole rebuild from the air');
});

test('?treesAerialCells=0: the swap hands the old set off until the new one is built', async () => {
  const { layer, counts } = await crossings(false);
  assert.ok(counts.every(n => n > 0), `a frame drew no crowns: ${counts.join(',')}`);
  assert.ok(layer.debugHandoffs >= 4);
  assert.ok(layer.rebuilds.stats.runs >= 2, 'the air rebuilt');
  assert.equal(layer.handoff, null, 'every hand-off released');
});
