// Lane street-leftovers-20261211 round 3: first-person A/B frames with their cost, from scripts/retail-ground/note-pose-shots.mjs
// (which see for poses, variants and BUNDLES_DIR). Added: --fps puts every pose in the first-person camera; after each
// frame the GL draw calls and triangles per frame (median of 30 frames, WebGL draw calls hooked) and the own ground's
// resident triangles and median cell build ms are printed as a JSON line `COST {...}`.
//   PW_PORT=4510 BUNDLES_DIR=<dir> node scripts/own-ground/street-leftovers-ab.mjs <outdir> --fps --notes 696a0b23 \
//     --extra bolstraat:4.890525,52.355805,5.9 --variants 'base=;ls=laneStrips=1'
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const outDir = process.argv[2];
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const queueFile = opt('queue', '/Users/blackmad/Code/map-recall2/.cache/canal-feedback/queue-open.json');
const settle = Number(opt('settle', '6')) * 1000;
const PPM_GUESS = null;
const notes = JSON.parse(fs.readFileSync(queueFile, 'utf8')).notes;
const poses = [];
for (const id of (opt('notes', '') || '').split(',').filter(Boolean)) {
  const n = notes.find(x => x.id.startsWith(id));
  if (!n) { console.log('no note', id); continue; }
  const c = n.context;
  poses.push({ name: id, cam: c.camera, player: c.player, centre: [c.mapCenter.lng, c.mapCenter.lat], fps: process.argv.includes('--fps') || (c.world?.pitch ?? 0) > 75, zoom: c.camera.zoom, anchor: n.target?.anchor ? [n.target.anchor.x, n.target.anchor.y] : null });
}
for (const e of process.argv.flatMap((a, i) => (a === '--extra' ? [process.argv[i + 1]] : []))) {
  const [name, rest] = e.split(':'); const [lng, lat, bearing, fps = 1] = rest.split(',').map(Number);
  poses.push({ name, at: [lng, lat], angle: (bearing - 90) * Math.PI / 180, fps: !!fps, zoom: 1.1665 });
}
const variants = opt('variants', 'base=').split(';').filter(Boolean).map(v => {
  const [tag, rest = ''] = v.split(/=(.*)/s);
  const g = /^!([^|]*)\|?(.*)$/.exec(rest);
  if (g) return { tag, bundles: process.env.BUNDLES_DIR || null, qs: g[2], models: g[1].split(',').filter(Boolean) };
  const m = /^@([^|]*)\|?(.*)$/.exec(rest);
  return m ? { tag, bundles: m[1], qs: m[2] } : { tag, bundles: process.env.BUNDLES_DIR || null, qs: rest };
});
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
for (const v of variants) for (const fpsGroup of [true, false]) {
  const group = poses.filter(p => p.fps === fpsGroup);
  if (!group.length) continue;
  const context = await browser.newContext({ viewport: { width: 1326, height: 761 }, deviceScaleFactor: 1 });
  await context.route(/ingest\.(us\.)?sentry\.io/, r => r.fulfill({ status: 200, body: '{}' }));
  // Lane bare-walls: a variant `tag=!name=file,...|qs` serves staged GLBs in place of the installed ones (an after frame of a
  // chunk recompile before the integrator installs it), as pose-pick-shots.mjs --model does.
  for (const spec of v.models ?? []) {
    const [name, file] = spec.split('=');
    await context.route(new RegExp(`/models/(?:.*/)?${name.replace(/[.]/g, '\\.')}(\\?|$)`), r => r.fulfill({ path: file, contentType: 'model/gltf-binary' }));
  }
  if (v.bundles) await context.route(/\/canal-drive\/.*\.bundle\.js/, route => {
    const file = path.join(v.bundles, /\/([\w-]+\.bundle\.js)/.exec(route.request().url())[1]);
    return fs.existsSync(file) ? route.fulfill({ path: file, contentType: 'text/javascript' }) : route.continue();
  });
  await context.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car', cameraTilt: 15 })); } catch { /* */ } });
  // Draw calls and triangles per animation frame (WebGL 1/2 draw entry points).
  await context.addInitScript(() => {
    const cur = { draws: 0, tris: 0 }, frames = []; window.__glFrames = frames;
    const tri = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0);
    for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) {
      const P = C.prototype, wrap = (name, count) => { const f = P[name]; if (!f) return; P[name] = function (...a) { cur.draws++; cur.tris += count(a); return f.apply(this, a); }; };
      wrap('drawArrays', a => tri(a[0], a[2])); wrap('drawElements', a => tri(a[0], a[1]));
      wrap('drawArraysInstanced', a => tri(a[0], a[2]) * a[3]); wrap('drawElementsInstanced', a => tri(a[0], a[1]) * a[4]);
      wrap('drawRangeElements', a => tri(a[0], a[3]));
    }
    const tick = () => { frames.push({ draws: cur.draws, tris: cur.tris }); if (frames.length > 120) frames.shift(); cur.draws = 0; cur.tris = 0; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await context.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
  const page = await context.newPage();
  page.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  const qs = [fpsGroup ? 'cam=fps' : 'cam=chase', v.qs].filter(Boolean).join('&');
  await page.goto(`http://127.0.0.1:${process.env.PW_PORT || 4496}/canal-drive/?engine=own&ride=free&${qs}`);
  await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 240_000 });
  await page.evaluate(() => { const g = canalRecallGame; g.camera.viewMode = 'chase'; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
  for (const p of group) {
    const place = () => page.evaluate(p => {
      const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), cam = g.camera;
      const kx = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, ky = 111320 * ppm;
      const toWorld = (lng, lat) => { const w = l.latLngToWorld?.(lat, lng); return w ? [w.x, w.y] : [l._lastOffsetX + (lng - l._lastCenterLng) * kx, l._lastOffsetY - (lat - l._lastCenterLat) * ky]; };
      let px, py, angle;
      if (p.at) { [px, py] = toWorld(p.at[0], p.at[1]); angle = p.angle; }
      else {
        // The note's camera centre is mapCenter; the rider stood (player - camera) game px from it.
        const [cx, cy] = toWorld(p.centre[0], p.centre[1]);
        px = cx + (p.player.x - p.cam.x); py = cy + (p.player.y - p.cam.y); angle = p.player.angle;
      }
      g.player.angle = angle; g.player.x = px; g.player.y = py;
      cam.zoom = p.zoom; cam.resetForRide(g.player);
      return [l._lastCenterLng, l._lastCenterLat, l._lastOffsetX, l._lastOffsetY];
    }, p);
    let frame = await place();
    for (let r = 0; r < 4; r++) {
      await page.waitForTimeout(3000);
      const now = await page.evaluate(() => { const l = canalRecallGame.osmLoader; return [l._lastCenterLng, l._lastCenterLat, l._lastOffsetX, l._lastOffsetY]; });
      if (now.every((x, i) => x === frame[i])) break;
      frame = await place();
    }
    await page.waitForFunction(() => { const s = canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled !== false; }, null, { timeout: 90_000, polling: 250 }).catch(() => console.log('not settled', p.name));
    await page.waitForTimeout(settle);
    await page.addStyleTag({ content: '#canal-overlay-root .landmark-card,#canal-overlay-root [class*=card]{visibility:hidden!important}' }).catch(() => {});
    const file = path.join(outDir, `${p.name}-${v.tag}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
    const view = await page.evaluate(() => { const c = canalRecallGame.vectorMap.camera; const m = c?.center?.(); return { zoom: c?.zoom?.(), pitch: c?.pitch?.(), bearing: c?.bearing?.(), centre: m && [m.lng, m.lat] }; });
    // The building under the note's anchor, picked as a tap picks it (vectorMap.inspectBuilding, pose-pick-shots.mjs).
    const pick = p.anchor ? await page.evaluate(([ax, ay]) => { const v = canalRecallGame.vectorMap, r = document.querySelector('canvas').getBoundingClientRect(); const h = v.inspectBuilding?.(ax * r.width, ay * r.height, r); return h ? { id: h.id, name: h.name, height: h.height, source: h.source, landmarkId: h.landmarkId, model: h.modelId ?? h.model } : null; }, p.anchor).catch(() => null) : null;
    console.log(file, JSON.stringify(view), JSON.stringify(pick));
    await page.evaluate(() => { window.__glFrames.length = 0; });
    await page.waitForFunction(() => window.__glFrames.length >= 30, null, { timeout: 60_000 }).catch(() => {});
    const cost = await page.evaluate(() => {
      const f = window.__glFrames.slice(-30).filter(x => x.draws > 0), med = k => { const a = f.map(x => x[k]).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
      const og = canalRecallGame.vectorMap._ownGround?.status?.();
      return { draws: med('draws'), tris: Math.round(med('tris') ?? 0), frames: f.length, groundTris: og?.triangles ?? null, groundCells: og ? Object.keys(og.cells).length : null, buildMsMedian: og?.buildMsMedian ?? null, built: og?.built ?? null };
    });
    console.log('COST', JSON.stringify({ pose: p.name, variant: v.tag, ...cost }));
  }
  await context.close();
}
await browser.close();
