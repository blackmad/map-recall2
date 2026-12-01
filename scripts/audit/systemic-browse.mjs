// Systemic browse (audit lane systemic-browse-20261201). David: "browse around the game looking for systemic issues in our
// rendering, measuring, etc". Visits varied places in Free Ride with the own engine at David's street-level chase pose
// (free-ride-hitches.mjs --real: chase camera, tilt +15, zoom multiplier 1.43, 1352 x 761), lets the world settle, and per
// place writes:
//   <name>.png             the frame;
//   <name>-jitter.png      the same frame with the clip depth remapped (systemicBrowse.ts flickerMap reads the pair:
//                          pixels that change are surfaces within depth precision of each other: z-fights);
//   <name>-still.png       the same frame again, untouched (the temporal-noise floor);
//   <name>.json            in-page measurements: footprint base vs the relief under each ring vertex (floating / buried
//                          walls), trees and lamps standing on water, hidden pands whose replacement is not drawn, the
//                          resident features (properties + rings) for the Node height check against bag-tiles.
//   PORT=4503 node scripts/audit/systemic-browse.mjs <outdir> [--places a,b] [--settle 45] [--qs 'x=1'] [--sweep]
// --sweep: also a forward run of 6 x 25 m steps per place, a frame per step (<name>-sweep-<k>.png), for LOD pops.
// Browser runs go through /tmp/canal-pw.sh.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const outDir = argv[0];
if (!outDir || outDir.startsWith('--')) { console.error('usage: systemic-browse.mjs <outdir> [--places a,b]'); process.exit(2); }
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const SETTLE = Number(opt('settle', '45')) * 1000, only = opt('places', ''), extra = opt('qs', ''), SWEEP = argv.includes('--sweep');

// [lat, lng] of the rider, [lat, lng] looked at (bearing only). Picked for variety: belt, Jordaan, Pijp, Zuid, Oost, bridges,
// squares, the IJ, and the ring edge where the far tiers meet the near ones.
export const PLACES = [
  { name: 'herengracht-huidenstraat', at: [52.36905, 4.88722], to: [52.36720, 4.88870], kind: 'canal belt' },
  { name: 'keizersgracht-leliegracht', at: [52.37555, 4.88500], to: [52.37760, 4.88720], kind: 'canal belt' },
  { name: 'westerstraat', at: [52.378233, 4.882771], to: [52.37750, 4.87900], kind: 'Jordaan' },
  { name: 'bloemgracht', at: [52.37450, 4.88130], to: [52.37500, 4.87700], kind: 'Jordaan canal' },
  { name: 'albert-cuypstraat', at: [52.355502, 4.893226], to: [52.35720, 4.89900], kind: 'De Pijp' },
  { name: 'ferdinand-bolstraat', at: [52.35050, 4.89150], to: [52.35450, 4.89100], kind: 'De Pijp (David)' },
  { name: 'cornelis-schuytstraat', at: [52.35310, 4.87470], to: [52.35470, 4.87020], kind: 'Oud-Zuid' },
  { name: 'museumplein', at: [52.357974, 4.878892], to: [52.35800, 4.88300], kind: 'square / Oud-Zuid' },
  { name: 'linnaeusstraat', at: [52.362748, 4.923485], to: [52.35900, 4.92550], kind: 'Oost' },
  { name: 'wibautstraat', at: [52.356486, 4.910936], to: [52.36000, 4.90900], kind: 'Oost (wide street)' },
  { name: 'javaplein', at: [52.36360, 4.93900], to: [52.36420, 4.94350], kind: 'Oost (Indische buurt)' },
  { name: 'magere-brug', at: [52.36330, 4.90230], to: [52.36340, 4.90450], kind: 'bridge (Amstel)' },
  { name: 'berlagebrug', at: [52.34660, 4.91600], to: [52.34500, 4.91900], kind: 'large bridge' },
  { name: 'dam', at: [52.37310, 4.89250], to: [52.37310, 4.89100], kind: 'square' },
  { name: 'rembrandtplein', at: [52.36600, 4.89650], to: [52.36670, 4.89750], kind: 'square' },
  { name: 'ruijterkade-ij', at: [52.382824, 4.893639], to: [52.38280, 4.89950], kind: 'IJ waterfront' },
  { name: 'piet-heinkade', at: [52.373088, 4.933017], to: [52.37500, 4.92700], kind: 'IJ waterfront (Eastern Docks)' },
  { name: 'java-eiland', at: [52.37745, 4.92700], to: [52.37800, 4.93300], kind: 'IJ island' },
  { name: 'kattenburgerstraat', at: [52.372436, 4.918203], to: [52.37350, 4.92000], kind: 'Oostelijke eilanden' },
  { name: 'nassaukade', at: [52.365648, 4.87845], to: [52.36900, 4.87650], kind: 'Singelgracht ring' },
  { name: 'bos-en-lommerweg', at: [52.379108, 4.851538], to: [52.37880, 4.84600], kind: 'ring edge (west, A10)' },
  { name: 'amstelveenseweg', at: [52.356689, 4.854623], to: [52.34900, 4.85480], kind: 'ring edge (south-west)' },
];
// Verification poses (--places): points scripts/audit/wet-points.ts finds on water, where the tree / furniture layer draws them.
export const VERIFY = [
  { name: 'zo-knotbomen', at: [52.31360, 4.93160], to: [52.31305, 4.93050], kind: 'Zuidoost: pollard row drawn 4 m north (wet-points)' },
  { name: 'zo-lamps', at: [52.32220, 4.94380], to: [52.32134, 4.94209], kind: 'Zuidoost: lamps drawn 3 m north (wet-points)' },
  { name: 'zuid-trees', at: [52.34340, 4.85100], to: [52.34300, 4.85037], kind: 'Zuid: trees drawn 0.9 m north (wet-points)' },
  { name: 'centre-wet-trees', at: [52.37610, 4.86500], to: [52.37583, 4.86461], kind: 'Oud-West: tree row on water in the data' },
  { name: 'abri-wet', at: [52.38345, 4.87760], to: [52.38320, 4.87702], kind: 'Westerdok: bus shelter on water in the data' },
  // Lane point-frame-20261201: a GLB landmark against its own footprint where the drift was largest (Zuidoost, ~4 m).
  { name: 'ziggo-dome', at: [52.31250, 4.93640], to: [52.31356, 4.93749], kind: 'Zuidoost: Ziggo Dome GLB vs its footprint (point frame)' },
];
const places = only ? [...PLACES, ...VERIFY].filter(p => only.split(',').includes(p.name)) : PLACES;

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1352, height: 761 }, deviceScaleFactor: 1 });
await context.route(/ingest\.(us\.)?sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
await context.addInitScript(() => {
  let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  try { const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...p, travelMode: 'car' })); } catch { /* storage off */ }
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
await page.goto(`http://127.0.0.1:${process.env.PORT || 4503}/canal-drive/?engine=own&ride=free${extra ? `&${extra}` : ''}`);
await page.waitForFunction(() => window.canalRecallGame?.state === 4 && window.canalRecallGame.camera?.introOverview === 0 && window.canalRecallGame.freeRide, null, { timeout: 240_000 });
fs.mkdirSync(outDir, { recursive: true });
await page.evaluate(() => {
  const r = canalRecallGame.vectorMap._sharedFrame.renderer, render = r.render.bind(r);
  r.render = (scene, camera) => {
    if (!window.__sbWarp || !camera?.projectionMatrix) return render(scene, camera);
    const e = camera.projectionMatrix.elements, keep = [e[2], e[6], e[10], e[14]];
    for (const k of [0, 1, 2, 3]) e[4 * k + 2] = 0.9 * e[4 * k + 2] + 0.05 * e[4 * k + 3];
    try { return render(scene, camera); } finally { [e[2], e[6], e[10], e[14]] = keep; }
  };
});

// Hold the rider at a lat/lng with a heading; David's chase pose re-applied every 250 ms (the ride's start animation
// otherwise takes zoom and tilt back). `side` shifts the rider sideways in metres (the jitter frame).
const hold = (p, side = 0, ahead = 0) => page.evaluate(([p, side, ahead]) => {
  const g = canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER'), pl = g.player;
  // Re-projected every frame: a road reload re-centres the loader's world frame under the rider.
  const pose = () => {
    const a0 = l.latLngToWorld(p.at[0], p.at[1]), b = l.latLngToWorld(p.to[0], p.to[1]);
    const angle = Math.atan2(b.y - a0.y, b.x - a0.x);
    let a = { x: a0.x + Math.cos(angle) * ahead * ppm, y: a0.y + Math.sin(angle) * ahead * ppm };
    // On the street: the nearest road point within 25 m (a point inside a block puts the rider on a roof).
    try {
      const ll = { lat: p.at[0] + (Math.sin(angle) * ahead) / -111320, lng: p.at[1] + (Math.cos(angle) * ahead) / (111320 * Math.cos(p.at[0] * Math.PI / 180)) };
      const s = l._roadSnapSegments && l.latLngToGamePoint(ll.lat, ll.lng, l._lastCenterLat, l._lastCenterLng, l._roadSnapSegments, 25 * ppm);
      if (s && Number.isFinite(s.x)) a = { x: s.x, y: s.y };
    } catch { /* raw point */ }
    return { x: a.x - Math.sin(angle) * side * ppm, y: a.y + Math.cos(angle) * side * ppm, angle };
  };
  g._quizFreezesRide = () => false; pl.handleInput = () => {};
  const vm = g.vectorMap, keep = () => { g.camera.detached = false; g.camera.viewMode = 'chase'; g.camera.zoom = 1.43; vm.setCameraTilt?.(15); };
  clearInterval(window.__sbHold); keep(); window.__sbHold = setInterval(keep, 250);
  let memo = null, key = '';
  pl.update = function () {
    const k = `${l._lastCenterLat},${l._lastCenterLng},${l._lastOffsetX},${l._lastOffsetY}`;
    if (k !== key) { key = k; memo = pose(); }
    this.x = memo.x; this.y = memo.y; this.angle = memo.angle; this.speed = 0; this.vx = 0; this.vy = 0;
  };
  const q = pose(); pl.x = q.x; pl.y = q.y; pl.angle = q.angle;
}, [p, side, ahead]);

const settle = async ms => {
  const t = Date.now();
  await page.waitForTimeout(2500);
  await page.waitForFunction(() => { const s = window.canalRecallGame.vectorMap.worldSettled?.(); return !s || s.settled; }, null, { timeout: ms, polling: 500 }).catch(() => {});
  return (Date.now() - t) / 1000;
};

// In-page measurements around the rider (radius r metres).
const measure = p => page.evaluate(at => {
  const g = canalRecallGame, vm = g.vectorMap, tb = vm._threeBuildings, og = vm._ownGround, l = g.osmLoader;
  const rider = [at[1], at[0]];
  const R = 220, kx = 111320 * Math.cos(52.37 * Math.PI / 180), ky = 110540;
  const near = ([lng, lat]) => rider && Math.hypot((lng - rider[0]) * kx, (lat - rider[1]) * ky) < R;
  const out = { rider, settled: vm.worldSettled?.() ?? null, tb: null, og: null, bases: [], hidden: null, trees: null, furniture: null, features: [] };
  try { out.tb = { stats: tb.stats?.(), lift: tb.groundLiftStats?.(), hidden: tb.hidden?.size, hiddenBy: [...(tb.hiddenBy?.entries() ?? [])].map(([k, v]) => [k, v?.size ?? v]) }; } catch (e) { out.tb = String(e); }
  try { out.og = og.status?.(); } catch (e) { out.og = String(e); }
  // Footprint base vs the relief under each ring vertex, and 1 m outside it (the street the facade stands on).
  const feats = tb.lastFeatures ?? [];
  for (const f of feats) {
    const gm = f.geometry, ring = gm?.type === 'Polygon' ? gm.coordinates[0] : gm?.type === 'MultiPolygon' ? gm.coordinates[0]?.[0] : null;
    if (!ring || ring.length < 3 || !near(ring[0])) continue;
    out.features.push({ properties: f.properties, geometry: gm });
    let base; try { base = og.footprintBase(ring); } catch { base = undefined; }
    if (base == null) { out.bases.push({ id: f.properties.id, base: base === null ? 'null' : 'undef' }); continue; }
    const gs = []; for (const v of ring) { const z = og.groundAt(v); if (z != null) gs.push(z); }
    if (!gs.length) continue;
    out.bases.push({ id: f.properties.id, base: +base.toFixed(2), gmin: +Math.min(...gs).toFixed(2), gmax: +Math.max(...gs).toFixed(2), hidden: tb.hidden?.has(f.properties.id) || undefined, polys: gm.type === 'MultiPolygon' ? gm.coordinates.length : 1, h: f.properties.height, minH: f.properties.minHeight, c: ring[0] });
  }
  // Trees and lamps: whatever the extras expose, tested against the ground's water layer.
  const toLocal = ([lng, lat]) => [(lng - 4.9) * kx, (lat - 52.37) * ky];
  const wet = lngLat => { try { const [x, y] = toLocal(lngLat); return og.store.wetAt(x, y) ? 'water' : 'land'; } catch (e) { return 'err:' + String(e).slice(0, 40); } };
  // Each layer's resident tile records (lng/lat in whatever field they use), the first record kept for the report.
  const pointsOf = (layer, max = 4000) => {
    const pts = []; let sample = null;
    for (const recs of layer?.tiles?.values?.() ?? []) for (const r of Array.isArray(recs) ? recs : recs?.items ?? recs?.trees ?? []) {
      sample ??= r;
      const lng = r.lng ?? r.lon ?? r.x ?? r[0], lat = r.lat ?? r.y ?? r[1];
      if (Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lng - 4.9) < 0.3 && near([lng, lat])) { pts.push([lng, lat, r]); if (pts.length >= max) break; }
    }
    return { pts, sample };
  };
  const wetTest = (layer, label) => {
    const { pts, sample } = pointsOf(layer);
    const hits = [];
    for (const [lng, lat, r] of pts) { const top = wet([lng, lat]); if (top === 'water') hits.push({ lng, lat, id: r.id ?? r.ref ?? r.kind ?? null, kind: r.kind ?? r.type ?? r.species ?? null }); }
    return { label, n: pts.length, water: hits.length, hits: hits.slice(0, 40), sample: sample ? JSON.stringify(sample).slice(0, 400) : null };
  };
  try { out.trees = wetTest(vm.extras?.trees, 'trees'); } catch (e) { out.trees = String(e); }
  try { out.furniture = wetTest(vm.extras?.streetFurniture ?? vm.extras?.furniture, 'furniture'); } catch (e) { out.furniture = String(e); }
  out.extrasKeys = Object.keys(vm.extras ?? {});
  // Where the building / ground frame (linear local, tb.transform) and the tree / furniture / landmark layers (exact
  // MercatorCoordinate.fromLngLat) put the rider's lng/lat: the offset between them, metres (east, north).
  try {
    const ml = vm.extras?.trees?.maplibregl ?? window.maplibregl, e = tb.transform.elements, [x, y] = toLocal(rider);
    const lin = [e[0] * x + e[12], e[5] * y + e[13]], m = ml.MercatorCoordinate.fromLngLat(rider, 0), u = m.meterInMercatorCoordinateUnits();
    out.frameDriftM = { east: +((lin[0] - m.x) / u).toFixed(2), north: +(-(lin[1] - m.y) / u).toFixed(2) };
  } catch (err) { out.frameDriftM = String(err).slice(0, 80); }
  // Each resident GLB landmark's drawn anchor (its holder's translation) against the building frame at its anchor, metres.
  try {
    const e = tb.transform.elements;
    out.landmarkDriftM = (vm.extras?.signature?._entries ?? []).filter(en => en.placement?.anchor && near(en.placement.anchor)).map(en => {
      const [x, y] = toLocal(en.placement.anchor), m = en.holder.matrix.elements, u = e[0];
      return { id: en.spec?.id, east: +((m[12] - (e[0] * x + e[12])) / u).toFixed(2), north: +(-(m[13] - (e[5] * y + e[13])) / u).toFixed(2) };
    });
  } catch (err) { out.landmarkDriftM = String(err).slice(0, 80); }
  out.wetAtRider = rider ? wet(rider) : null;
  return out;
}, p.at);

const summary = [];
for (const p of places) {
  const t0 = Date.now();
  await hold(p);
  const settleS = await settle(SETTLE);
  await page.waitForTimeout(1500);
  const png = path.join(outDir, `${p.name}.png`);
  await page.screenshot({ path: png });
  // Depth fights: the same frame with the clip depth remapped (d' = 0.9 d + 0.05: screen positions, shading, fog and
  // shadows unchanged, only the depth quantization moves). Surfaces whose depths sit within precision of each other swap
  // winners; everything else is pixel-identical. A still frame (no remap) gives the temporal-noise floor.
  await page.screenshot({ path: path.join(outDir, `${p.name}-still.png`) });
  await page.evaluate(() => { window.__sbWarp = true; canalRecallGame.vectorMap._sharedFrame.map.triggerRepaint?.(); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, `${p.name}-jitter.png`) });
  await page.evaluate(() => { window.__sbWarp = false; canalRecallGame.vectorMap._sharedFrame.map.triggerRepaint?.(); });
  const m = await measure(p);
  if (SWEEP) for (let k = 1; k <= 6; k++) { await hold(p, 0, 25 * k); await page.waitForTimeout(1800); await page.screenshot({ path: path.join(outDir, `${p.name}-sweep-${k}.png`) }); }
  fs.writeFileSync(path.join(outDir, `${p.name}.json`), JSON.stringify({ ...p, settleS, ...m }));
  summary.push({ name: p.name, settleS, s: Math.round((Date.now() - t0) / 1000), features: m.features.length, bases: m.bases.length, settled: m.settled?.settled });
  console.log(JSON.stringify(summary[summary.length - 1]));
}
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify({ summary, errors }, null, 1));
if (errors.length) console.log('page errors', errors.slice(0, 8));
await browser.close();
