/**
 * Counts the trees a rider sees pop: the game's own tree layer (inventory-trees-source.js) and camera, the real trees,
 * and a fixed ride at 60 frames a second, with no graphics card. A pop is a tree on screen that appears, goes, or
 * changes between the far and the near model.
 *
 * The clock is the ride's own, so the count is the same on every machine: time passes with the frames, and each look at
 * the clock costs a set amount (work done between frames takes time, as it does in the game).
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { EngineCamera } from '../../src/canalRecall/engine/cameraMap.ts';
import { bandShare } from '../../src/canalRecall/trees/treeReach.ts';
import { FPS_FAR_CAP_M, FPS_NEAR_DIVISOR, fpsPose, stepFpsYaw } from '../../src/canalRecall/engine/fpsCamera.ts';

export interface Pop { kind: 'appear' | 'vanish' | 'swap'; /** Frame of the ride. */ frame: number; distM: number; /** Height on screen, as a share of the screen's. */ share: number; id: string }
export interface PopRide { name: string; view: 'fps' | 'chase'; /** [lat, lng] corners, ridden in straight lines. */ path: [number, number][]; speedMs: number; screen: [number, number]; touch?: boolean; query?: string; /** For the check's own test: spoil the layer before the ride. */ spoil?: (layer: any) => void }
export interface PopReport { frames: number; pops: Pop[]; /** Trees on screen and how many triangles they draw, over the ride. */ meanDrawn: number; meanTriangles: number; maxTriangles: number; hookMs: number }

const PLANTAGE: [number, number][] = [[52.36732, 4.90936], [52.36386, 4.91860], [52.36133, 4.91520]];
export const RIDES: PopRide[] = [
  { name: 'rider', view: 'fps', path: PLANTAGE, speedMs: 40, screen: [1440, 900] },
  { name: 'behind', view: 'chase', path: PLANTAGE, speedMs: 60, screen: [1440, 900] },
  { name: 'phone', view: 'fps', path: PLANTAGE, speedMs: 40, screen: [390, 844], touch: true },
];
/** What the check holds: the pops, and the triangles in whole tens of thousands (rounded up). */
export const measures = (name: string, p: PopReport): Record<string, number> => ({ [`${name}: pops`]: p.pops.length, [`${name}: 10,000 triangles a frame`]: Math.ceil(p.meanTriangles / 1e4), [`${name}: 10,000 triangles at most`]: Math.ceil(p.maxTriangles / 1e4) });

const HZ = 60, LAYER = '../../public/canal-drive/js/inventory-trees-source.js', DATA = 'public/data/extracts/amsterdam/municipal-trees';
/** Trees lower than this on screen (share of its height) are specks: nobody sees one come. */
export const SEEN_SHARE = 0.02;
/** A tree pops when a model's share of its pixels moves by more than this from one frame to the next. */
const POP_STEP = 0.25;
const M_LAT = 111_320;

export async function ridePops(o: PopRide): Promise<PopReport> {
  const g = globalThis as any, real = performance.now.bind(performance);
  let clock = 1000;
  const tasks: ((d: { didTimeout: boolean; timeRemaining(): number }) => void)[] = [], arriving: { at: number; go: () => void }[] = [];
  const saved = { now: performance.now, location: g.location, fetch: g.fetch, matchMedia: g.matchMedia, ric: g.requestIdleCallback, bitmap: g.createImageBitmap, three: g.CanalRecallThree, window: g.window, document: g.document };
  g.window = g; g.window.CanalRecallThree = { THREE }; g.document ??= {};
  g.location = { href: 'http://localhost/canal-drive/', search: `?${o.query ?? ''}` };
  g.matchMedia = () => ({ matches: !!o.touch });
  performance.now = () => (clock += 0.004);
  g.requestIdleCallback = (f: (d: any) => void) => tasks.push(f);
  // The leaves' picture: nothing draws it here.
  g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  // A tile takes 120 ms to come.
  g.fetch = (url: URL | string) => new Promise(done => {
    if (String(url).endsWith('.webp')) return void done({ ok: true, blob: async () => ({}) });
    const name = String(url).split('/municipal-trees/')[1];
    const answer = () => { try { const b = readFileSync(`${DATA}/${name}`); done({ ok: true, json: async () => JSON.parse(b.toString()), arrayBuffer: async () => { const t = b[0] === 0x1f ? gunzipSync(b) : b; return t.buffer.slice(t.byteOffset, t.byteOffset + t.length); } }); } catch { done({ ok: false }); } };
    if (name?.endsWith('index.json') || !name?.startsWith('bundles')) answer(); else arriving.push({ at: clock + 120, go: answer });
  });
  try {
    const { InventoryTrees } = await import(LAYER);
    const cam = new EngineCamera(() => ({ width: o.screen[0], height: o.screen[1] }), { maxPitch: 85 });
    const mercator = await mercatorCoordinate();
    let beforeRender: ((ctx: any) => boolean) | null = null, move: (() => void) | null = null;
    const map = { on(_: string, f: () => void) { move = f; }, off() {}, triggerRepaint() {} };
    const camera = { zoom: () => cam.zoom, pitch: () => cam.pitch, bearing: () => cam.bearing, center: () => ({ lng: cam.lng, lat: cam.lat }), bounds: () => { const b = cam.bounds(); return { ...b, getWest: () => b.west, getEast: () => b.east, getSouth: () => b.south, getNorth: () => b.north }; }, eye: () => cam.eye(), viewport: () => ({ width: o.screen[0], height: o.screen[1] }), onFrame() { return () => {}; } };
    const layer = new InventoryTrees(map, { MercatorCoordinate: mercator }, () => {}, { camera, sharedFrame: { register: (_: string, spec: any) => { beforeRender = spec.beforeRender; return () => {}; } } });
    const legs = o.path.slice(1).map((b, i) => { const a = o.path[i], kx = M_LAT * Math.cos(a[0] * Math.PI / 180), dx = (b[1] - a[1]) * kx, dy = (b[0] - a[0]) * M_LAT; return { a, b, m: Math.hypot(dx, dy), bearing: Math.atan2(dx, dy) * 180 / Math.PI }; });
    let yaw = legs[0].bearing;
    const pose = (m: number) => {
      let i = 0; while (i < legs.length - 1 && m > legs[i].m) m -= legs[i++].m;
      const l = legs[i], t = Math.min(1, m / l.m), at: [number, number] = [l.a[1] + (l.b[1] - l.a[1]) * t, l.a[0] + (l.b[0] - l.a[0]) * t];
      yaw = stepFpsYaw(yaw, l.bearing, 1 / HZ, 0.35);
      if (o.view === 'fps') { const p = fpsPose({ rider: at, bearingDeg: yaw, viewportHeightPx: o.screen[1] }); cam.set({ center: p.center, zoom: p.zoom, bearing: p.bearing, pitch: p.pitch, fovDeg: p.fovDeg, nearDivisor: FPS_NEAR_DIVISOR, farCapM: FPS_FAR_CAP_M }); }
      else cam.set({ center: at, zoom: 18.4, bearing: yaw, pitch: 60 });
      return at;
    };
    const ctx = { zoom: 18, clipFromWorld: new THREE.Matrix4(), worldFromMercator: new THREE.Matrix4() };
    let hook = 0, ticks = 0;
    const step = async () => {
      clock += 1000 / HZ;
      for (let i = arriving.length - 1; i >= 0; i--) if (arriving[i].at <= clock) arriving.splice(i, 1)[0].go();
      // Loads finish between frames.
      for (let i = 0; i < 12; i++) await Promise.resolve();
      await new Promise(r => setImmediate(r));
      ctx.zoom = cam.zoom; ctx.clipFromWorld.fromArray(cam.clipFromMercator());
      const t0 = real(); move!(); beforeRender!(ctx); hook += real() - t0; ticks++;
      const end = clock + 5; for (const f of tasks.splice(0)) f({ didTimeout: false, timeRemaining: () => Math.max(0, end - performance.now()) });
    };
    o.spoil?.(layer);
    pose(0); layer.setEnabled(true);
    await layer.load('/data/extracts/amsterdam');
    // Stand still until everything in view stands.
    for (let i = 0; i < 6000; i++) { await step(); if (i > 60 && !layer.busy() && !arriving.length) break; }
    for (let i = 0; i < 60; i++) await step();
    const seen = () => drawnTrees(layer, cam);
    hook = 0; ticks = 0;
    let last = seen(), frame = 0, trees = 0, tris = 0, maxTris = 0; const pops: Pop[] = [], total = legs.reduce((s, l) => s + l.m, 0);
    for (let m = 0; m < total; m += o.speedMs / HZ, frame++) {
      pose(m); await step();
      const now = seen();
      const jump = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
      for (const [id, t] of now.trees) {
        // On screen before this frame too, or it only came in at the edge.
        if (t.share < SEEN_SHARE || !t.on || !last.onScreen(t.x, t.y, t.z)) continue;
        const was = last.trees.get(id)?.w ?? [0, 0, 0], drawn = (w: number[]) => w[0] + w[1] + w[2] > 0.02;
        if (jump(t.w, was) > POP_STEP) pops.push({ kind: !drawn(was) ? 'appear' : drawn(t.w) ? 'swap' : 'vanish', frame, distM: t.d, share: t.share, id });
      }
      for (const [id, t] of last.trees) if (!now.trees.has(id) && t.on && t.share >= SEEN_SHARE && Math.max(...t.w) > POP_STEP && now.onScreen(t.x, t.y, t.z)) pops.push({ kind: 'vanish', frame, distM: t.d, share: t.share, id });
      trees += now.count; tris += now.triangles; maxTris = Math.max(maxTris, now.triangles); last = now;
    }
    layer.remove();
    return { frames: frame, pops, meanDrawn: Math.round(trees / frame), meanTriangles: Math.round(tris / frame), maxTriangles: maxTris, hookMs: +(hook / ticks).toFixed(3) };
  } finally {
    performance.now = saved.now; g.location = saved.location; g.fetch = saved.fetch; g.matchMedia = saved.matchMedia; g.requestIdleCallback = saved.ric; g.createImageBitmap = saved.bitmap; g.CanalRecallThree = saved.three;
  }
}

type Seen = { x: number; y: number; z: number; d: number; share: number; /** Each model's share of its pixels. */ w: number[]; on: boolean };
/** Every tree in the draw buffers this frame, by where it stands. */
function drawnTrees(layer: any, cam: EngineCamera): { trees: Map<string, Seen>; count: number; triangles: number; onScreen(x: number, y: number, z: number): boolean } {
  const clip = layer.clipFromLocal.clone() as THREE.Matrix4, eye = layer.lodEyeAt(), ex = eye.x, ey = eye.y, ez = eye.z, trees = new Map<string, Seen>(), v = new THREE.Vector4();
  const focal = 0.5 / Math.tan(cam.fovDeg * Math.PI / 360), bands = layer.reach.bands;
  const onScreen = (x: number, y: number, z: number) => { v.set(x, y, z, 1).applyMatrix4(clip); return v.w > 0 && Math.abs(v.x) < v.w && Math.abs(v.y) < v.w && v.z < v.w; };
  let triangles = 0;
  for (const c of layer.culls) {
    if (!/^tree-/.test(c.mesh.userData.groupKey)) continue;
    (c.levels as any[]).forEach((mesh, level) => {
      const m = mesh.instanceMatrix.array as Float32Array; triangles += mesh.count * mesh.geometry.attributes.position.count / 3;
      for (let i = 0; i < mesh.count; i++) {
        const o = 16 * i, x = m[o + 12], y = m[o + 13], up = m[o + 10], z = m[o + 14] + up / 2, d = Math.hypot(x - ex, y - ey, m[o + 14] - ez), id = `${Math.round(x * 10)},${Math.round(y * 10)}`;
        const t = trees.get(id) ?? { x, y, z, d, share: focal * up / Math.max(1, d), w: [0, 0, 0], on: onScreen(x, y, z) };
        t.w[level] = bandShare(bands[level], d); trees.set(id, t);
      }
    });
  }
  return { trees, count: trees.size, triangles, onScreen };
}

async function mercatorCoordinate() {
  const { mercatorX, mercatorY, unitsPerMetre } = await import('../../src/canalRecall/engine/cameraMap.ts');
  return { fromLngLat: (p: any, z = 0) => { const [lng, lat] = Array.isArray(p) ? p : [p.lng, p.lat], u = unitsPerMetre(lat); return { x: mercatorX(lng), y: mercatorY(lat), z: z * u, meterInMercatorCoordinateUnits: () => u }; } };
}
