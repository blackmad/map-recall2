// Tier split (audit lane systemic-browse-20261201): which pixels each building tier draws at David's street pose, and
// whether the tiers agree in colour where they meet. Per place it writes <name>-all.png, then one frame per shared-frame
// participant hidden (<name>-no-<id>.png); systemicBrowse.ts-style diffs name each participant's pixels.
//   PORT=4503 node scripts/audit/tier-split.mjs <outdir> [--places a,b|all] [--groups near,baked,far,landmarks,ground,trees]
// Reuses systemic-browse.mjs's places and pose (chase, tilt +15, zoom 1.43, 1352 x 761).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2), outDir = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const src = fs.readFileSync(new URL('./systemic-browse.mjs', import.meta.url), 'utf8');
const PLACES = eval(src.slice(src.indexOf('export const PLACES = [') + 'export const PLACES = '.length, src.indexOf('];', src.indexOf('export const PLACES = [')) + 1));
const only = opt('places', 'bos-en-lommerweg,amstelveenseweg,ferdinand-bolstraat,herengracht-huidenstraat,linnaeusstraat');
// --groups near,baked,far,landmarks,ground,trees: which layers to hide one at a time.
const places = only === 'all' ? PLACES : PLACES.filter(p => only.split(',').includes(p.name));

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1352, height: 761 }, deviceScaleFactor: 1 });
await context.addInitScript(() => { try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* */ } });
const page = await context.newPage();
await page.goto(`http://127.0.0.1:${process.env.PORT || 4503}/canal-drive/?engine=own&ride=free`);
await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 240_000 });
fs.mkdirSync(outDir, { recursive: true });
const ids = await page.evaluate(() => [...canalRecallGame.vectorMap._sharedFrame.registry.ordered?.() ?? canalRecallGame.vectorMap._sharedFrame.registry.entries.values()].map(e => e.id));
console.log('participants', ids.join(','));
const TIERS = ids.filter(id => /build|baked|far|shell|coarse|city|facade|landmark|roof|detail/i.test(id));
for (const p of places) {
  await page.evaluate(p => {
    const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), pl = g.player;
    const pose = () => { const a = l.latLngToWorld(p.at[0], p.at[1]), b = l.latLngToWorld(p.to[0], p.to[1]); let q = a; try { const s = l._roadSnapSegments && l.latLngToGamePoint(p.at[0], p.at[1], l._lastCenterLat, l._lastCenterLng, l._roadSnapSegments, 25 * ppm); if (s && Number.isFinite(s.x)) q = s; } catch { /* */ } return { x: q.x, y: q.y, angle: Math.atan2(b.y - a.y, b.x - a.x) }; };
    g._quizFreezesRide = () => false; pl.handleInput = () => {};
    const vm = g.vectorMap, keep = () => { g.camera.detached = false; g.camera.viewMode = 'chase'; g.camera.zoom = 1.43; vm.setCameraTilt?.(15); };
    clearInterval(window.__sbHold); keep(); window.__sbHold = setInterval(keep, 250);
    let memo = null, key = '';
    pl.update = function () { const k = `${l._lastCenterLat},${l._lastCenterLng},${l._lastOffsetX},${l._lastOffsetY}`; if (k !== key) { key = k; memo = pose(); } this.x = memo.x; this.y = memo.y; this.angle = memo.angle; this.speed = 0; this.vx = 0; this.vy = 0; };
  }, p);
  await page.waitForTimeout(2500);
  await page.waitForFunction(() => { const s = canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled; }, null, { timeout: 45000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, `${p.name}-all.png`) });
  // The building tiers: near chunks (unnamed meshes in the facades scene), baked cells ('baked-coarse/<cell>'), far shells
  // (whatever the far-shell residents hold, plus anything named far), and the GLB landmarks.
  const groups = (opt('groups', 'near,baked,far,landmarks,ground')).split(',');
  for (const id of groups) {
    const n = await page.evaluate(id => {
      const vm = canalRecallGame.vectorMap, tb = vm._threeBuildings, sf = vm._sharedFrame, hit = [];
      if (id === 'near') for (const c of tb.scene.children) { if (c.isMesh && !c.name) hit.push(c); }
      if (id === 'baked') for (const c of tb.scene.children) { if (/^baked-coarse\//.test(c.name)) hit.push(c); }
      if (id === 'far') {
        for (const r of vm._farShells?.residents?.values?.() ?? []) for (const k of ['mesh', 'group', 'object', 'root']) if (r?.[k]?.isObject3D) hit.push(r[k]);
        sf.scene.traverse(o => { if (/far/i.test(o.name) && o !== sf.scene && !/own-ground/.test(o.name)) hit.push(o); });
        tb.scene.traverse(o => { if (/far|shell/i.test(o.name)) hit.push(o); });
      }
      if (id === 'landmarks') sf.scene.traverse(o => { if (o.name === 'signature-landmarks') hit.push(o); });
      if (id === 'ground') { const r = vm._ownGround?.root; if (r) hit.push(r); }
      if (id === 'trees') sf.scene.traverse(o => { if (o.name === 'shared-frame/trees') hit.push(o.children[0] ?? o); });
      window.__sbHidden = [...new Set(hit)];
      for (const o of window.__sbHidden) { o.userData.__sbVis = o.visible; o.visible = false; }
      sf.map.triggerRepaint?.();
      return window.__sbHidden.length;
    }, id);
    if (!n) { console.log(p.name, id, 'nothing to hide'); continue; }
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(outDir, `${p.name}-no-${id}.png`) });
    await page.evaluate(() => { for (const o of window.__sbHidden ?? []) o.visible = o.userData.__sbVis ?? true; canalRecallGame.vectorMap._sharedFrame.map.triggerRepaint?.(); });
    await page.waitForTimeout(400);
    console.log(p.name, id, n);
  }
  console.log(p.name, 'done');
}
fs.writeFileSync(path.join(outDir, 'participants.json'), JSON.stringify({ ids, tiers: TIERS }));
await browser.close();
