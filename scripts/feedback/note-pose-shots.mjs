// Copied into lane feedback-late-20261211 from retail-ground (shop-tenant-data-20261211 <- bare-walls <- street-fixes-20261211 scripts/feedback/note-pose-shots.mjs). In-game frames at a feedback note's own pose, the rider where the note's rider stood
// (context.player, converted to lng/lat through the note's camera centre) at its heading, with the note's camera
// (`cam=fps` when the note's world pitch is past the chase cap of 75, the first-person eye). One frame per variant.
//   PW_PORT=4496 node scripts/feedback/note-pose-shots.mjs <outdir> --notes 92c11038,82a2c4e9 [--variants 'before=;after=x=1']
//     [--queue .cache/canal-feedback/queue-open.json] [--settle 6] [--extra name:lng,lat,bearing[,fps]] [--phone] [--size 1280x800] [--quality 82]
// --phone: an iPhone viewport (390×844 at dpr 3, touch) instead of the desktop 1326×761. --dpr N: the desktop's device
// pixel ratio (default 1; lane crisp-letters-20261212 judged board lettering at 2).
// BUNDLES_DIR=<dir> serves that directory's *.bundle.js (an after frame of a source change before the integrator
// rebuilds the bundles); a variant `tag=@dir|qs` serves bundles from dir for that variant only.
// A variant `tag=hide:<id>` hides that landmark model, its suppression kept (what draws on its footprint without it, as
// ingame-capture --underlay). FRESH_SIGNATURES=1 (run with `node --import tsx`) serves the signature bundle rebuilt from this
// checkout, so a landmark id not yet in the installed bundle draws (lane mon-nieuwe-spiegelstraat-20261211).
// `--free name:lng,lat,bearing[,eyeM]` (repeatable) is a first-person pose that stays exactly where it is put: the car road
// guard that pulls an off-road rider back onto the nearest rideable way (and turns it along that way) is held off for it,
// so a facade can be framed from any distance (a quay path, a pavement, mid-canal); `eyeM` sets the eye height (?fpsEye=).
// `--extra` poses keep the game's behaviour (lane mon-nieuwe-spiegelstraat-20261211).
// Every frame: world settled (vectorMap.worldSettled) before the shot, the same seeded Math.random on every variant.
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
  poses.push({ name: id, cam: c.camera, player: c.player, centre: [c.mapCenter.lng, c.mapCenter.lat], fps: (c.world?.pitch ?? 0) > 75, zoom: c.camera.zoom, anchor: n.target?.anchor ? [n.target.anchor.x, n.target.anchor.y] : null });
}
for (const e of process.argv.flatMap((a, i) => (a === '--extra' ? [process.argv[i + 1]] : []))) {
  const [name, rest] = e.split(':'); const [lng, lat, bearing, fps = 1] = rest.split(',').map(Number);
  poses.push({ name, at: [lng, lat], angle: (bearing - 90) * Math.PI / 180, fps: !!fps, zoom: 1.1665 });
}
for (const e of process.argv.flatMap((a, i) => (a === '--free' ? [process.argv[i + 1]] : []))) {
  const [name, rest] = e.split(':'); const [lng, lat, bearing, eye] = rest.split(',').map(Number);
  poses.push({ name, at: [lng, lat], angle: (bearing - 90) * Math.PI / 180, fps: true, free: true, eye: Number.isFinite(eye) ? eye : null, zoom: 1.1665 });
}
const variants = opt('variants', 'base=').split(';').filter(Boolean).map(v => {
  const [tag, rest = ''] = v.split(/=(.*)/s);
  const g = /^!([^|]*)\|?(.*)$/.exec(rest);
  if (g) return { tag, bundles: process.env.BUNDLES_DIR || null, qs: g[2], models: g[1].split(',').filter(Boolean) };
  const m = /^@([^|]*)\|?(.*)$/.exec(rest);
  return m ? { tag, bundles: m[1], qs: m[2] } : { tag, bundles: process.env.BUNDLES_DIR || null, qs: rest };
});
fs.mkdirSync(outDir, { recursive: true });
// Off a Mac (a Linux lane box) the bundled Chromium on SwiftShader.
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch(fs.existsSync(MAC_CHROME) ? { executablePath: MAC_CHROME, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : { ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// one page per camera kind and eye height (the eye is a page parameter)
const groups = [...new Set(poses.map(p => `${p.fps ? 1 : 0}|${p.eye ?? ''}`))];
for (const v of variants) for (const key of groups) {
  const [fpsKey, eyeKey] = key.split('|'), fpsGroup = fpsKey === '1';
  const group = poses.filter(p => `${p.fps ? 1 : 0}|${p.eye ?? ''}` === key);
  if (!group.length) continue;
  const context = await browser.newContext(process.argv.includes('--phone') ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: (([w, h]) => ({ width: w, height: h }))(opt('size', '1326x761').split('x').map(Number)), deviceScaleFactor: Number(opt('dpr', '1')) });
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
  await context.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
  const page = await context.newPage();
  // lane mon-nieuwe-spiegelstraat: the game's signature bundle rebuilt from this checkout (the new landmark is listed), as ingame-capture
  if (process.env.FRESH_SIGNATURES) await (await import('../landmarks/fresh-signature-bundle.ts')).routeFreshSignatureBundle(page);
  page.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  const qs = [fpsGroup ? 'cam=fps' : 'cam=chase', eyeKey ? `fpsEye=${eyeKey}` : '', /^hide:/.test(v.qs || '') ? '' : v.qs].filter(Boolean).join('&');
  await page.goto(`http://127.0.0.1:${process.env.PW_PORT || 4496}/canal-drive/?engine=own&ride=free&${qs}`);
  await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 240_000 });
  await page.evaluate(() => { const g = canalRecallGame; g.camera.viewMode = 'chase'; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
  // --free poses: hold off the car road guard (it pulls an off-road rider onto the nearest way and turns it along it)
  await page.evaluate(() => {
    const car = window.CanalRecallCar, g = canalRecallGame;
    if (!car || car.__freeWrapped) return;
    // the bundle's exports are getters only: swap the global for a copy with the two guards wrapped
    const guard = car.constrainCarToRoad, deadEnd = car.trackDeadEnd;
    window.CanalRecallCar = {...car, __freeWrapped: true,
      constrainCarToRoad: (...a) => (g.__freePose ? 'on-road' : guard(...a)),
      ...(deadEnd ? {trackDeadEnd: (...a) => (g.__freePose ? false : deadEnd(...a))} : {})};
  });
  // lane mon-nieuwe-spiegelstraat: a variant `tag=hide:<id>` hides that landmark model (suppression kept), as ingame-capture --underlay
  const hideId = /^hide:(.+)$/.exec(v.qs || '')?.[1];
  if (hideId) await page.evaluate(i => {
    const s = canalRecallGame.vectorMap._signatureLandmarks;
    s.__canShowBeforeUnderlay = s.canShowModel;
    s.canShowModel = spec => spec.id !== i && s.__canShowBeforeUnderlay(spec);
    for (const e of s._entries) if (e.spec.id === i) { e.holder.visible = false; for (const b of e.batchIds ?? []) s._batch?.setVisible(b, false); }
  }, hideId);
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
      g.__freePose = !!p.free;
      g.player.angle = angle; g.player.x = px; g.player.y = py;
      g.__posePlaced = [px, py, angle];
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
    if (p.free) {
      const drift = await page.evaluate(() => { const g = canalRecallGame, [x, y, a] = g.__posePlaced; return [Math.hypot(g.player.x - x, g.player.y - y) / (0, eval)('PIXELS_PER_METER'), Math.abs(g.player.angle - a) * 180 / Math.PI]; });
      if (drift[0] > 0.05 || drift[1] > 0.5) console.log(`free pose ${p.name} moved ${drift[0].toFixed(2)} m / ${drift[1].toFixed(1)} deg`);
    }
    const file = path.join(outDir, `${p.name}-${v.tag}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: Number(opt('quality', '88')) });
    const view = await page.evaluate(() => { const c = canalRecallGame.vectorMap.camera; const m = c?.center?.(); return { zoom: c?.zoom?.(), pitch: c?.pitch?.(), bearing: c?.bearing?.(), centre: m && [m.lng, m.lat] }; });
    // The building under the note's anchor, picked as a tap picks it (vectorMap.inspectBuilding, pose-pick-shots.mjs).
    const pick = p.anchor ? await page.evaluate(([ax, ay]) => { const v = canalRecallGame.vectorMap, r = document.querySelector('canvas').getBoundingClientRect(); const h = v.inspectBuilding?.(ax * r.width, ay * r.height, r); return h ? { id: h.id, name: h.name, height: h.height, source: h.source, landmarkId: h.landmarkId, model: h.modelId ?? h.model } : null; }, p.anchor).catch(() => null) : null;
    // Lane flag-flips-20261211: the frame's cost (shared frame main + overlay pass), for flag A/Bs; programs, and resident
    // GPU MB when the page has `glCounters=1` (lane crisp-letters-20261212).
    const cost = await page.evaluate(() => { const f = canalRecallGame.vectorMap._sharedFrame?.stats; const vm = canalRecallGame.vectorMap, gl = window.__canalPerf?.gl; return f ? { calls: f.main.calls + f.overlay.calls, triangles: f.main.triangles + f.overlay.triangles, programs: vm.host?.renderer?.info?.programs?.length ?? null, gpuMB: gl?.report?.().resident?.totalMB ?? null, crispMB: window.__canalRecallCrispLetterMB ?? null } : null; }).catch(() => null);
    console.log(file, JSON.stringify(view), JSON.stringify(pick), 'cost', JSON.stringify(cost));
  }
  await context.close();
}
await browser.close();
