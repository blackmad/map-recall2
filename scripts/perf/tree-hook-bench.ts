// The trees layer's hook spikes, headless (lane hitch-street-trees 2026-11-30): the layer
// (public/canal-drive/js/inventory-trees-source.js) with a stub frame and camera, N trees in view, every cell placed, then
// the crown detail step (z18) crossed back and forth. Prints the hook's ms for the crossing frames and the instance
// bytes the next render would upload (arrays the crossing gave new buffers), for each lever state; and the first fill's
// slowest hooks (the landing: every cell placed while a hand-off is pending).
//
//   npx tsx scripts/perf/tree-hook-bench.ts [--trees 40000] [--crossings 6] [--qs 'treesRedetailSwap=0']
import * as THREE from 'three';

const argv = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const N = Number(opt('trees', '40000')), CROSS = Number(opt('crossings', '6'));
const g = globalThis as any;
g.window ??= g; g.window.CanalRecallThree = { THREE };
g.location = { href: 'http://localhost/canal-drive/', search: `?${opt('qs', '')}` };
g.document ??= {};
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const tileKey = (lng: number, lat: number) => `15/${Math.floor((lng + 180) / 360 * 32768)}/${Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 32768)}`;
const SPECIES = ['Platanus x hispanica', 'Tilia europaea', 'Ulmus hollandica', 'Fraxinus excelsior', 'Quercus robur', 'Acer platanoides'];
const layerModule = '../../public/canal-drive/js/inventory-trees-source.js';
const { InventoryTrees } = await import(layerModule);
let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
// One z15 tile's span round the centre (the stub serves every tree from one tile).
const trees = Array.from({ length: N }, (_, i) => ({ id: i, lng: 4.9 + (rnd() - 0.5) * 0.010, lat: 52.37 + (rnd() - 0.5) * 0.006, height: 8 + (i % 4) * 4, heightClass: '12 m', species: SPECIES[i % SPECIES.length], type: 'Boom' }));
const key = tileKey(4.9, 52.37);
g.fetch = async (url: URL | string) => {
  if (String(url).endsWith('index.json')) return { ok: true, json: async () => ({ version: 1, zoom: 15, sourceUrl: 'https://maps.amsterdam.nl/bomen/', tiles: [{ key, url: 'tiles/t.json' }] }) };
  return { ok: true, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify({ version: 1, key, trees })).buffer };
};
const view = { zoom: 17.9 };
const camera = { zoom: () => view.zoom, pitch: () => 50, center: () => ({ lng: 4.9, lat: 52.37 }), bounds: () => ({ getWest: () => 4.895, getEast: () => 4.905, getSouth: () => 52.367, getNorth: () => 52.373 }) };
const map = { on() {}, off() {}, triggerRepaint() {} };
const maplibregl = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
let frame: ((ctx: any) => boolean) | null = null;
const sharedFrame = { register: (_n: string, spec: any) => { frame = spec.beforeRender; return () => {}; } };
const layer = new InventoryTrees(map, maplibregl, () => {}, { camera, sharedFrame });
layer.setEnabled(true);
await layer.load('/data/extracts/amsterdam');
const ctx = { zoom: 17.9, clipFromWorld: new THREE.Matrix4().makeOrthographic(-1e5, 1e5, 1e5, -1e5, -1e5, 1e5), worldFromMercator: new THREE.Matrix4().makeTranslation(-4.9 * 68000, 52.37 * 111320, 0) };
// Bytes a render would upload: every instanced attribute whose array is new since the last call (three uploads a new
// buffer whole), plus the update ranges of the ones that are not.
const seen = new WeakSet<object>();
const uploadBytes = () => {
  let bytes = 0;
  layer.scene.traverse((o: any) => {
    if (!o.isInstancedMesh) return;
    const attrs = [o.instanceMatrix, o.instanceColor, o.geometry.attributes.treeFade].filter(Boolean);
    for (const a of attrs) {
      if (!seen.has(a)) { seen.add(a); bytes += a.array.byteLength; continue; }
      for (const r of a.updateRanges ?? []) bytes += r.count * 4;
      a.clearUpdateRanges?.();
    }
  });
  return bytes;
};
const timed = () => { const t0 = performance.now(); frame!(ctx); return performance.now() - t0; };
const fill: number[] = [];
for (let i = 0; i < 2000; i++) { await sleep(2); fill.push(timed()); if (layer.cellSet?.instances > 0 && !layer.cellJob && !layer.cellQueue.length && !layer.handoff && !layer.cellSet.leaving) break; }
for (let i = 0; i < 5; i++) timed();
uploadBytes();
const steady: number[] = [];
for (let i = 0; i < 30; i++) steady.push(timed());
uploadBytes();
const caps = [...layer.cellSet.batches.values()].map((b: any) => b.cap).reduce((a: number, b: number) => a + b, 0);
const out: { ms: number; uploadMB: number }[] = [];
for (let k = 0; k < CROSS; k++) {
  view.zoom = k % 2 === 0 ? 18.1 : 17.9; ctx.zoom = view.zoom;
  layer.update();
  const ms = timed(), mb = uploadBytes() / 1e6;
  out.push({ ms: +ms.toFixed(2), uploadMB: +mb.toFixed(2) });
  for (let i = 0; i < 3; i++) { timed(); uploadBytes(); }
}
steady.sort((a, b) => a - b);
fill.sort((a, b) => b - a);
console.log(JSON.stringify({ qs: g.location.search, trees: N, firstFillFrames: fill.length, firstFillMaxMs: fill.slice(0, 3).map(x => +x.toFixed(1)), instances: layer.cellSet.instances, batchCapacity: caps, batches: layer.cellSet.batches.size, redetails: layer.debugCells.redetails, steadyHookP50: +steady[15].toFixed(2), crossings: out }));
