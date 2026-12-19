// Lane faces-20261217: which mesh draws a pixel at a feedback note's pose. Places the rider as note-pose-shots.mjs does
// (the note's own camera, world settled), takes a frame, then casts a ray through each named pixel against the shared
// frame's scene (sharedFrame.ts: one scene graph, camera.projectionMatrix = clip ← world) and prints every hit, nearest
// first: the object's path of names, its material, its userData keys and the hit's world point and normal.
//   PW_PORT=4403 node scripts/feedback/pose-raycast.mjs <outdir> --queue q.json --at '35876a31:385,192;560,283'
//     [--free 'name:lng,lat,bearing[,eyeM]@x,y;x,y'] [--qs 'x=1'] [--settle 4]   (--at / --free repeat; one page,
//     camera kind and eye height of the first pose)
// Pixels are viewport CSS px of the 1326×761 frame (the frame is saved as <outdir>/<note>-probe.jpg to read them off).
// A pixel given as fractions (0.4,0.3) is scaled to the viewport. PW_CHROMIUM names the browser binary when the
// installed Playwright's own is missing (the shared lane machine).
// Limits: a vertex shader that moves geometry (wind, dissolve) is not followed; instanced/batched meshes are hit by
// three's own raycast (instanceId / batchId printed).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const outDir = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const all = k => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const port = process.env.PW_PORT || 4403;
const settle = Number(opt('settle', '4')) * 1000;
const poses = [];
const queue = () => JSON.parse(fs.readFileSync(opt('queue', '.cache/canal-feedback/queue-open.json'), 'utf8'));
for (const spec of all('at')) {
  // --at <note>:x,y;x,y  (pixels optional)
  const [noteId, pxs = ''] = spec.split(':');
  const q = queue(), n = (q.notes ?? q).find(x => x.id.startsWith(noteId));
  if (!n) { console.log(`no note ${noteId}`); continue; }
  const c = n.context;
  poses.push({ name: noteId, cam: c.camera, player: c.player, centre: [c.mapCenter.lng, c.mapCenter.lat], fps: (c.world?.pitch ?? 0) > 75, zoom: c.camera.zoom,
    pixels: pxs.split(';').filter(Boolean).map(s => s.split(',').map(Number)) });
}
for (const spec of all('free')) {
  // --free name:lng,lat,bearing[,eyeM][@x,y;x,y]
  const [head, pxs = ''] = spec.split('@');
  const [name, rest] = head.split(':');
  const [lng, lat, bearing, eye] = rest.split(',').map(Number);
  poses.push({ name, at: [lng, lat], angle: (bearing - 90) * Math.PI / 180, fps: true, free: true, eye: Number.isFinite(eye) ? eye : null, zoom: 1.1665,
    pixels: pxs.split(';').filter(Boolean).map(s => s.split(',').map(Number)) });
}
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=6144'],
});
const context = await browser.newContext({ viewport: { width: 1326, height: 761 }, deviceScaleFactor: 1 });
await context.route(/ingest\.(us\.)?sentry\.io/, r => r.fulfill({ status: 200, body: '{}' }));
await context.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car', cameraTilt: 15 })); } catch { /* */ } });
await context.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
const page = await context.newPage();
page.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
const qs = [poses[0].fps ? 'cam=fps' : 'cam=chase', poses[0].eye ? `fpsEye=${poses[0].eye}` : '', opt('qs', '')].filter(Boolean).join('&');
await page.goto(`http://127.0.0.1:${port}/canal-drive/?engine=own&ride=free&${qs}`);
await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 600_000 });
await page.evaluate(() => { const g = canalRecallGame; g.camera.viewMode = 'chase'; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
await page.evaluate(() => {
  const car = window.CanalRecallCar, g = canalRecallGame;
  if (!car || car.__freeWrapped) return;
  const guard = car.constrainCarToRoad, deadEnd = car.trackDeadEnd;
  window.CanalRecallCar = { ...car, __freeWrapped: true,
    constrainCarToRoad: (...a) => (g.__freePose ? 'on-road' : guard(...a)),
    ...(deadEnd ? { trackDeadEnd: (...a) => (g.__freePose ? false : deadEnd(...a)) } : {}) };
});
// --earn 'Name' (repeatable): treat a street/water name as earned, so its label draws (label before/after frames).
const earn = all('earn');
if (earn.length) await page.evaluate(names => { const g = canalRecallGame; if (!(g._mapLabelNames instanceof Set)) g._mapLabelNames = new Set(); for (const n of names) g._mapLabelNames.add(n); }, earn);
for (const pose of poses) {
  const place = () => page.evaluate(p => {
  const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), cam = g.camera;
  const kx = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, ky = 111320 * ppm;
  const toWorld = (lng, lat) => { const w = l.latLngToWorld?.(lat, lng); return w ? [w.x, w.y] : [l._lastOffsetX + (lng - l._lastCenterLng) * kx, l._lastOffsetY - (lat - l._lastCenterLat) * ky]; };
  let px, py, angle;
  if (p.at) { [px, py] = toWorld(p.at[0], p.at[1]); angle = p.angle; } else {
    const [cx, cy] = toWorld(p.centre[0], p.centre[1]);
    px = cx + (p.player.x - p.cam.x); py = cy + (p.player.y - p.cam.y); angle = p.player.angle;
  }
  g.__freePose = !!p.free;
  g.player.angle = angle; g.player.x = px; g.player.y = py;
  cam.zoom = p.zoom; cam.resetForRide(g.player);
  return [l._lastCenterLng, l._lastCenterLat, l._lastOffsetX, l._lastOffsetY];
}, pose);
  let frame = await place();
for (let r = 0; r < 4; r++) {
  await page.waitForTimeout(3000);
  const now = await page.evaluate(() => { const l = canalRecallGame.osmLoader; return [l._lastCenterLng, l._lastCenterLat, l._lastOffsetX, l._lastOffsetY]; });
  if (now.every((x, i) => x === frame[i])) break;
  frame = await place();
}
await page.waitForFunction(() => { const s = canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled !== false; }, null, { timeout: 90_000, polling: 250 }).catch(() => console.log('not settled'));
await page.waitForTimeout(settle);
await page.screenshot({ path: path.join(outDir, `${pose.name}-probe.jpg`), type: 'jpeg', quality: 85 });
  const hits = await page.evaluate(async pxs => {
  const THREE = await import('/node_modules/three/build/three.module.js');
  const f = canalRecallGame.vectorMap._sharedFrame, scene = f.scene;
  const P = new THREE.Matrix4().fromArray(f.camera.projectionMatrix.elements), Pi = P.clone().invert();
  const W = innerWidth, H = innerHeight;
  const drawn = new Set(f.lastDrawn?.main ?? []);
  // --qs 'probeAll=1': walk every shared-frame participant, drawn this frame or not (the city chunks can miss `lastDrawn`).
  const probeAll = /[?&]probeAll=1/.test(location.search);
  // Facade chunks (threeBuildingsBrowser.ts) carry no names: their building is found from the chunk's ranges.
  const tb = canalRecallGame.vectorMap._threeBuildings;
  const chunkOf = new Map();
  for (const [key, e] of tb?.chunks ?? []) if (e.mesh) chunkOf.set(e.mesh, { key, e });
  for (const e of tb?.bakedEntries?.values() ?? []) if (e.mesh) chunkOf.set(e.mesh, { key: `baked:${e.key}`, e });
  const facadeInfo = h => {
    const c = chunkOf.get(h.object) ?? chunkOf.get(h.object.parent);
    if (!c) return null;
    const g = c.e.mesh.geometry, vi = g.index ? g.index.getX(h.faceIndex * 3) : h.faceIndex * 3;
    let id = null;
    for (const [rid, r] of c.e.ranges ?? []) if (vi >= r.start && vi < r.start + r.count) { id = rid; break; }
    // `hidden` (per vertex, 1 = not drawn: a landmark's suppression, a swap) and `swapSlot`: whether the hit really draws.
    const hidden = g.getAttribute('hidden')?.array ? g.getAttribute('hidden').getX(vi) : null, slot = g.getAttribute('swapSlot')?.array ? g.getAttribute('swapSlot').getX(vi) : null;
    const layer = g.getAttribute('layer')?.getX(vi), tint = g.getAttribute('tint'), accent = g.getAttribute('accent');
    return { chunk: c.key, id, vi, hidden, slot, layer, tint: tint && [0, 1, 2, 3].map(k => tint.getComponent(vi, k)), accent: accent && [0, 1, 2, 3].map(k => accent.getComponent(vi, k)), uv: g.getAttribute('uv')?.array ? [g.getAttribute('uv').getX(vi), g.getAttribute('uv').getY(vi)] : null };
  };
  const out = [];
  for (let [x, y] of pxs) {
    if (x <= 1 && y <= 1) { x *= W; y *= H; }
    const nx = x / W * 2 - 1, ny = 1 - y / H * 2;
    const a = new THREE.Vector4(nx, ny, -1, 1).applyMatrix4(Pi), b = new THREE.Vector4(nx, ny, 1, 1).applyMatrix4(Pi);
    const o = new THREE.Vector3(a.x / a.w, a.y / a.w, a.z / a.w), e = new THREE.Vector3(b.x / b.w, b.y / b.w, b.z / b.w);
    const rc = new THREE.Raycaster(o, e.clone().sub(o).normalize(), 0, o.distanceTo(e));
    const list = [];
    const visit = obj => {
      // sharedFrame.ts wrappers are visible only while their participant draws; their children carry the real flag
      if (/^shared-frame\//.test(obj.name)) { if (/^shared-frame\/player-/.test(obj.name)) return; if (!probeAll && !drawn.has(obj.name.slice(13))) return; } else if (!obj.visible) return;
      if (obj.isMesh || obj.isInstancedMesh || obj.isBatchedMesh || obj.isLine) {
        try { const r = []; obj.raycast(rc, r); list.push(...r); } catch (err) { /* custom raycast */ }
      }
      for (const c of obj.children) visit(c);
    };
    visit(scene);
    list.sort((p, q) => p.distance - q.distance);
    const label = obj => { const names = []; for (let n = obj; n; n = n.parent) names.unshift(n.name || n.type); return names.join(' / '); };
    out.push({ px: [Math.round(x), Math.round(y)], hits: list.slice(0, 6).map(h => ({
      d: +h.distance.toFixed(2), path: label(h.object),
      mat: [].concat(h.object.material).map(m => `${m?.name || m?.type}${m?.color ? ' #' + m.color.getHexString() : ''}${m?.polygonOffset ? ` po(${m.polygonOffsetFactor},${m.polygonOffsetUnits})` : ''}`).join(','),
      ud: Object.keys(h.object.userData || {}).slice(0, 8).join(','),
      ud2: JSON.stringify(h.object.userData)?.slice(0, 200),
      instanceId: h.instanceId, batchId: h.batchId, face: h.faceIndex,
      p: h.point.toArray().map(v => +v.toFixed(2)), n: h.face?.normal?.toArray().map(v => +v.toFixed(2)),
      facade: (() => { try { return facadeInfo(h); } catch (e) { return `facadeInfo failed: ${String(e).slice(0, 60)}`; } })(),
      tris: h.object.geometry?.index ? h.object.geometry.index.count / 3 : h.object.geometry?.attributes?.position?.count / 3,
    })) });
  }
  return out;
}, pose.pixels);
  const brief = x => `d ${x.d} ${x.facade ? `${x.facade.chunk} ${x.facade.id} layer ${x.facade.layer}${x.facade.hidden ? ' HIDDEN' : ''}${x.facade.slot ? ` slot ${x.facade.slot}` : ''}` : x.path.split(' / ').slice(-3).join('/')}`;
  for (const h of hits) {
    // Two surfaces within 5 cm along the ray, from different meshes or buildings: a coplanar pair (z-fight candidate).
    const [a, b] = h.hits, pair = a && b && Math.abs(b.d - a.d) < 0.05 && (a.path !== b.path || a.facade?.id !== b.facade?.id || a.facade?.chunk !== b.facade?.chunk);
    if (process.argv.includes('--brief')) { console.log(`${pose.name} px ${h.px.join(',')}${pair ? ' COPLANAR' : ''}: ${h.hits.slice(0, 3).map(brief).join(' | ')}`); continue; }
    console.log('px', h.px.join(','), pair ? 'COPLANAR' : ''); for (const x of h.hits) console.log('  ', JSON.stringify(x));
  }
}
await browser.close();
