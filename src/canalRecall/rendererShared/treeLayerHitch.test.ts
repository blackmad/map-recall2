// Lane hitch-street-trees (2026-11-30): the trees layer's per-frame hook, headless (as treeLayerHandoff.test.ts). David's
// ride 5 named the hook as the ride's biggest frames. The crown detail step (z18, crossed by the chase camera's speed
// pull-back) re-made every batch's meshes at capacity; with the swap it keeps the meshes and their instance buffers and
// changes only the crown batches' geometry. The same trees are drawn either way.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { SHADOW_ONLY_LAYER } from './shadowStandIns.js';
import { HookRing, treeLever } from './treeHook';

const g = globalThis as any;
g.window ??= g; g.window.CanalRecallThree = { THREE };
g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
g.document ??= {};
// The detail step is the faceted crowns' (`?treeStyle=0`); the leafy models have near and far meshes instead.
g.__canalRecallTreeStyle = '0';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const tileKey = (lng: number, lat: number) => `15/${Math.floor((lng + 180) / 360 * 32768)}/${Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 32768)}`;
const SPECIES = ['Platanus x hispanica', 'Tilia europaea', 'Ulmus hollandica', 'Fraxinus excelsior'];

async function layerAt(levers: Record<string, boolean>) {
  for (const [k, v] of Object.entries(levers)) g[`__canalRecall${k[0].toUpperCase()}${k.slice(1)}`] = v;
  const layerModule = '../../../public/canal-drive/js/inventory-trees-source.js';
  const { InventoryTrees } = await import(layerModule);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const trees = Array.from({ length: 3000 }, (_, i) => ({ id: i, lng: 4.9 + (rnd() - 0.5) * 0.008, lat: 52.37 + (rnd() - 0.5) * 0.005, height: 12, heightClass: '12 m', species: SPECIES[i % 4], type: 'Boom' }));
  const key = tileKey(4.9, 52.37);
  g.fetch = async (url: URL | string) => {
    if (String(url).endsWith('index.json')) return { ok: true, json: async () => ({ version: 1, zoom: 15, sourceUrl: 'https://maps.amsterdam.nl/bomen/', tiles: [{ key, url: 'tiles/t.json' }] }) };
    return { ok: true, arrayBuffer: async () => new TextEncoder().encode(`${key}\t${JSON.stringify({ version: 1, key, trees })}\n`).buffer };
  };
  const view = { zoom: 17.8 };
  const camera = {
    zoom: () => view.zoom, pitch: () => 50, center: () => ({ lng: 4.9, lat: 52.37 }),
    bounds: () => ({ getWest: () => 4.896, getEast: () => 4.904, getSouth: () => 52.3675, getNorth: () => 52.3725 }),
  };
  const map = { on() {}, off() {}, triggerRepaint() {} };
  const maplibregl = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  let frame: ((ctx: any) => boolean) | null = null;
  const sharedFrame = { register: (_n: string, spec: any) => { frame = spec.beforeRender; return () => {}; } };
  const layer = new InventoryTrees(map, maplibregl, () => {}, { camera, sharedFrame });
  layer.setEnabled(true);
  await layer.load('/data/extracts/amsterdam');
  const ctx = { zoom: 17.8, clipFromWorld: new THREE.Matrix4().makeOrthographic(-1e5, 1e5, 1e5, -1e5, -1e5, 1e5), worldFromMercator: new THREE.Matrix4().makeTranslation(-4.9 * 68000, 52.37 * 111320, 0) };
  /** One frame; the drawn instances per mesh (visible and shadow), with their geometry's position count. */
  const draw = () => {
    frame!(ctx);
    const drawn: { key: string; shadow: boolean; count: number; verts: number; mesh: any }[] = [];
    layer.scene.traverse((o: any) => { if (o.isInstancedMesh) drawn.push({ key: o.userData?.groupKey ?? o.name, shadow: o.layers.isEnabled(SHADOW_ONLY_LAYER), count: o.count, verts: o.geometry.attributes.position.count, mesh: o }); });
    return drawn;
  };
  // Street level: wait for the tile, its compile and every cell placed.
  for (let i = 0; i < 600; i++) { await sleep(5); draw(); if (layer.cellSet?.instances > 0 && !layer.cellJob && !layer.cellQueue.length && !layer.handoff) { const a = draw(), b = draw(); if (a.reduce((n, x) => n + x.count, 0) === b.reduce((n, x) => n + x.count, 0)) break; } }
  return { layer, view, ctx, draw };
}

/** Instance matrices of every visible crown mesh, keyed by group, sorted (the drawn trees, whatever their order). */
const crowns = (drawn: { key: string; shadow: boolean; count: number; mesh: any }[]) => {
  const out: Record<string, string[]> = {};
  for (const d of drawn) {
    if (d.shadow || d.mesh.userData?.wood) continue;
    const a = d.mesh.instanceMatrix.array as Float32Array, rows: string[] = [];
    for (let i = 0; i < d.count; i++) rows.push(Array.from(a.subarray(16 * i, 16 * i + 16), v => v.toFixed(3)).join(','));
    (out[d.key] ??= []).push(...rows.sort());
  }
  return out;
};

for (const swap of [true, false]) {
  test(`crown detail step (treesRedetailSwap=${swap ? 1 : 0}): the same trees drawn on the detail geometry`, async () => {
    const { layer, view, ctx, draw } = await layerAt({ treesRedetailSwap: swap });
    assert.equal(layer.redetailSwap, swap);
    const before = draw();
    assert.ok(before.some(d => d.count > 0), 'street trees drawn');
    const meshesBefore = new Set(before.map(d => d.mesh));
    const crownVerts = before.find(d => /^faceted/.test(d.key) && !d.shadow)?.verts;
    view.zoom = 18.4; ctx.zoom = 18.4;
    layer.update();
    const after = draw();
    assert.equal(layer.debugCells.redetails, 1);
    assert.deepEqual(crowns(after), crowns(before), 'the same crowns stand where they stood');
    const detailVerts = after.find(d => /^faceted/.test(d.key) && !d.shadow)?.verts;
    assert.ok(crownVerts && detailVerts && detailVerts > crownVerts, `detail crowns (${crownVerts} -> ${detailVerts} vertices)`);
    // The shadow twins follow the crowns with the swap. Re-made (the lever off, as before) they keep the geometry their
    // batch was first made with: the old path's shadows stay on the first crown detail (kept as it was).
    const twins = after.filter(x => x.shadow && /faceted/.test(x.key));
    assert.ok(twins.length > 0, 'crown shadow twins');
    for (const d of twins) assert.equal(d.verts, swap ? detailVerts : crownVerts, `${d.key} geometry`);
    if (swap) assert.ok(after.every(d => meshesBefore.has(d.mesh)), 'no mesh re-made');
    // And back below z18.
    view.zoom = 17.6; ctx.zoom = 17.6;
    layer.update();
    const back = draw();
    assert.deepEqual(crowns(back), crowns(before));
    assert.equal(back.find(d => /^faceted/.test(d.key) && !d.shadow)?.verts, crownVerts);
    assert.ok(layer.debugHook.count > 0);
  });
}

test('leafy models: every tree drawn once, by its own kind, near or far; the detail step leaves them alone', async () => {
  g.__canalRecallTreeStyle = 'lush';
  try {
    const { layer, view, ctx, draw } = await layerAt({ treesRedetailSwap: true });
    const seen = (ds: { key: string; count: number; shadow?: boolean }[]) => ds.filter(d => !d.shadow && d.count > 0);
    const before = seen(draw());
    assert.ok(before.length > 0);
    assert.deepEqual([...new Set(before.map(d => d.key.split('-')[1]))].sort(), ['airy', 'dome', 'elm', 'plane']);
    assert.ok(before.every(d => d.key.startsWith('tree-')), 'no faceted crowns or bare trunks beside the models');
    const total = before.reduce((n, d) => n + d.count, 0);
    view.zoom = 18.4; ctx.zoom = 18.4; layer.update();
    assert.equal(seen(draw()).reduce((n, d) => n + d.count, 0), total);
    layer.remove();
    assert.equal(layer.geometries.size, 0); assert.equal(layer.materials.size, 0);
  } finally { g.__canalRecallTreeStyle = '0'; }
});

test('HookRing: per-frame hook stats over a window', () => {
  const r = new HookRing(8);
  for (let i = 0; i < 12; i++) r.push(i * 10, i === 11 ? 40 : 1);
  const s = r.stats(30, 1);
  assert.equal(s.n, 8);
  assert.equal(s.max, 40);
  assert.equal(s.over16, 1);
  assert.deepEqual(s.top, [{ t: 110, ms: 40 }]);
});

test('treeLever: default on, ?name=0 or a false global turns it off', () => {
  assert.equal(treeLever('treesX', ''), true);
  assert.equal(treeLever('treesX', '?a=1&treesX=0'), false);
  assert.equal(treeLever('treesX', '?treesX=1'), true);
  assert.equal(treeLever('treesX', '', { __canalRecallTreesX: false }), false);
});
