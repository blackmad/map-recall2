import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, setHiddenSelect, settleWorld, useEngine } from './helpers';

// The first-person view, lane fps-view-20261128 (David's notes 2026-11-28/29 on `?cam=fps`):
//   BUNDLES_DIR=<dir with fresh engine + game-presentation bundles> PW_PORT=<port> /tmp/canal-pw.sh npx playwright test fps-view.spec --project=desktop --workers=1
// Named regressions (always):
//   - zoom inside FPS (plain wheel, ctrl+wheel = trackpad pinch, the -/+ keys) changes the lens, bounded, and keeps FPS;
//   - the rider's canvas puffs and skid marks are not drawn in FPS (they projected with the game camera, above him);
//   - at Valkenburgerstraat no street name is drawn past FPS_LABEL_CAPS.lineDepthM and at most poiMax POIs.
// FPS_FRAMES=1 also writes the eye x fov grid at three poses and before/after frames to $FPS_OUT (artifacts/fps-view).
const OUT = process.env.FPS_OUT || 'artifacts/fps-view';

/** A pose on a named street from the overview: `frac` along its longest piece, looking along it (or back). */
interface StreetPose { name: string; street: string; frac: number; reverse?: boolean; near?: [number, number] }
const POSES: StreetPose[] = [
  // David's shot: along Valkenburgerstraat, Nieuwe Foeliestraat floating at the far end.
  { name: 'valkenburgerstraat', street: 'Valkenburgerstraat', frac: 0.3 },
  { name: 'canal-prinsengracht', street: 'Prinsengracht', frac: 0.5, near: [4.88395, 52.37335] },
  { name: 'belt-hartenstraat', street: 'Hartenstraat', frac: 0.2 },
];
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;
const fromLocal = (x: number, y: number): [number, number] => [4.9 + x / KX, 52.37 + y / KY];

async function streetPose(page: Page, p: StreetPose): Promise<{ lng: number; lat: number; bearing: number; info: unknown }> {
  const r = await page.evaluate(({ street, near, KX, KY }) => {
    const d = (window as any).canalRecallGame.vectorMap._labels.data;
    const pieces = d.streets.filter((s: any) => s.name === street);
    const len = (pts: number[][]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
    const nl = near ? [(near[0] - 4.9) * KX, (near[1] - 52.37) * KY] : null;
    const dist = (pts: number[][]) => nl ? Math.min(...pts.map(q => Math.hypot(q[0] - nl[0], q[1] - nl[1]))) : 0;
    pieces.sort((a: any, b: any) => (nl ? dist(a.points) - dist(b.points) : len(b.points) - len(a.points)));
    const best = pieces[0];
    return best ? { points: best.points as number[][], count: pieces.length, length: len(best.points) } : null;
  }, { street: p.street, near: p.near ?? null, KX, KY });
  if (!r) throw new Error(`no overview street ${p.street}`);
  const pts = p.reverse ? [...r.points].reverse() : r.points;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = cum[cum.length - 1] * p.frac;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < at) i++;
  const a = pts[i - 1], b = pts[i], t = (at - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  const [lng, lat] = fromLocal(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  const bearing = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360;
  return { lng, lat, bearing, info: { pieces: r.count, length: Math.round(r.length), segment: i } };
}

async function teleport(page: Page, lng: number, lat: number, bearing: number): Promise<void> {
  await page.evaluate(({ lng, lat, bearing }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
    const b = bearing * Math.PI / 180;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = Math.atan2(-Math.cos(b), Math.sin(b));
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
  }, { lng, lat, bearing });
}

async function goTo(page: Page, p: StreetPose, where: string): Promise<unknown> {
  const pose = await streetPose(page, p);
  await teleport(page, pose.lng, pose.lat, pose.bearing);
  await page.waitForTimeout(2500);
  await teleport(page, pose.lng, pose.lat, pose.bearing);
  await page.waitForTimeout(1500);
  await settleWorld(page, where, 20_000);
  await page.waitForTimeout(600);
  return pose;
}

const fpsState = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame, v = g.vectorMap, c = v.cameraMap.camera;
  return { on: v.fpsCameraOn(), active: v.fpsActive(), detached: !!g.camera.detached, fov: c.fovDeg, eyeZ: c.frame().eye[2] - c.elevation, gameZoom: g.camera.zoom };
});

/** Street and water names drawn now with the depth of their glyph anchors, and the POIs with theirs. */
const drawnLabels = (page: Page) => page.evaluate(() => {
  const v = (window as any).canalRecallGame.vectorMap, cam = v.cameraMap.camera;
  const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;
  const depth = (q: number[]) => cam.project([4.9 + q[0] / KX, 52.37 + q[1] / KY]).depth;
  return (v._labels.drawn as any[]).map(l => ({
    text: l.text, kind: l.kind, alpha: l.alpha ?? 1, game: /^[af]\d/.test(l.id),
    depth: l.anchors ? Math.max(...l.anchors.map(depth)) : null,
  }));
});

/** A seasoned rider: every street and canal name earned and the labels toggle (T) on, so names are drawn. */
const learnNames = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame, v = g.vectorMap, d = v._labels.data;
  for (const s of d.streets) if (s.name) g._mapLabelNames.add(s.name);
  for (const w of d.waterLines) if (w.name) g._mapLabelNames.add(w.name);
  if (!v._labelsVisible) v.toggleLabels();
  return { names: g._mapLabelNames.size, on: v._labelsVisible };
});

/** The own ground is drawn at the rider (a frame without it shows the flat basemap). */
async function groundReady(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => {
    const v = (window as any).canalRecallGame.vectorMap, g = v._ownGround;
    return !!g?.ready && !!v._lastFps;
  }), { timeout: 60_000, intervals: [500] }).toBe(true);
  await settleWorld(page, 'ground', 30_000);
}

async function openFps(page: Page, query = ''): Promise<void> {
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', abortHeavyTiles: true, query: `?engine=own${query}` });
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setFpsCamera(true));
}

// Named regression (David 2026-11-28: "zooming out in FPS mode bounces you to third-person view").
test('zoom inside the first-person view changes the lens and keeps first person', async ({ page }) => {
  test.setTimeout(150_000);
  await openFps(page);
  await goTo(page, POSES[0], 'fps zoom');
  const before = await fpsState(page);
  expect(before.active, JSON.stringify(before)).toBe(true);
  const box = (await page.locator('canvas#gameCanvas, canvas').first().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // A mouse wheel / two-finger scroll down: used to pan the camera off the rider (detached: an aerial chase).
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
  const wheel = await fpsState(page);
  expect(wheel.active && !wheel.detached, `plain wheel keeps FPS ${JSON.stringify(wheel)}`).toBe(true);
  expect(wheel.fov, 'zoom out widens the lens').toBeGreaterThan(before.fov + 1);
  // Trackpad pinch out (ctrl+wheel) and the minus key: bounded, still first person.
  await page.keyboard.down('Control');
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, 200);
  await page.keyboard.up('Control');
  await page.keyboard.down('Minus'); await page.waitForTimeout(1200); await page.keyboard.up('Minus');
  await page.waitForTimeout(400);
  const out = await fpsState(page);
  expect(out.active && !out.detached, `pinch-out and minus keep FPS ${JSON.stringify(out)}`).toBe(true);
  expect(out.fov).toBeLessThanOrEqual(80.001);
  expect(out.gameZoom, 'the game zoom is held').toBeCloseTo(before.gameZoom, 5);
  // Zoom back in narrows the lens.
  await page.keyboard.down('Equal'); await page.waitForTimeout(800); await page.keyboard.up('Equal');
  await page.waitForTimeout(400);
  const back = await fpsState(page);
  expect(back.active).toBe(true);
  expect(back.fov).toBeLessThan(out.fov);
  // A mouse drag looks around (bounded) and stays first person; on release the head eases back to the heading.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width / 2 - i * 30, box.y + box.height / 2);
  const held = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookNow());
  const dragging = await fpsState(page);
  await page.mouse.up();
  expect(dragging.active && !dragging.detached, `drag keeps FPS ${JSON.stringify(dragging)}`).toBe(true);
  expect(held.yawDeg, 'dragging left turns the head right').toBeGreaterThan(30);
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.vectorMap.fpsLookNow().yawDeg), { timeout: 5_000 }).toBe(0);
  expect((await fpsState(page)).active).toBe(true);
  console.log('fps zoom', JSON.stringify({ before, wheel, out, back, held }));
});

// Named regression (David 2026-11-29: the put-put puff trail "ends up above him in the sky" in FPS).
test('the rider puffs and skid marks are not drawn in first person', async ({ page }) => {
  test.setTimeout(150_000);
  await openFps(page);
  await goTo(page, POSES[0], 'fps puffs');
  const drawnPuffs = () => page.evaluate(async () => {
    const g = (window as any).canalRecallGame, r = g.renderer, p = g.player;
    let calls = 0, above = 0;
    const orig = r.drawParticles.bind(r);
    r.drawParticles = (ps: any, cam: any) => {
      calls++;
      for (const q of ps.particles) if (cam.worldToScreen(q.x, q.y).y < g.canvas.height / 2) above++;
      return orig(ps, cam);
    };
    const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
    for (let k = 0; k < 10; k++) g.particles.emit(p.x - cos * 20, p.y - sin * 20, -cos * 15, -sin * 15, 'exhaust');
    for (let k = 0; k < 10; k++) await new Promise(res => requestAnimationFrame(res));
    r.drawParticles = orig;
    return { calls, above, hidden: (window as any).__canalRecallFpsRiderFxHidden };
  });
  const fps = await drawnPuffs();
  expect(fps.hidden, JSON.stringify(fps)).toBe(true);
  expect(fps.calls, `no puffs drawn in FPS ${JSON.stringify(fps)}`).toBe(0);
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.setFpsCamera(false));
  await page.waitForTimeout(1500);
  const chase = await drawnPuffs();
  expect(chase.calls, `chase still draws them ${JSON.stringify(chase)}`).toBeGreaterThan(0);
  console.log('puffs', JSON.stringify({ fps, chase }));
});

/** Every street name painted now: the engine label layer's (with anchor depth) and the canvas pass's (metres from the rider). */
const paintedNames = (page: Page) => page.evaluate(() => {
  const g = (window as any).canalRecallGame, ppm = (0, eval)('PIXELS_PER_METER') as number;
  return ((g.track.lastPaintedLabels || []) as any[]).filter(l => l.alpha > 0)
    .map(l => ({ text: l.text, alpha: l.alpha, metres: Math.hypot(l.wx - g.player.x, l.wy - g.player.y) / ppm }));
});

// Named regression (David 2026-11-28 at Valkenburgerstraat: "the street names in the distance are super distracting":
// "Nieuwe Foeliestraat" floating at the far end, drawn by the canvas street-name pass, road-network.js drawLabels).
// Measured 2026-11-29: that name's anchor is 164 m ahead, past the FPS far plane, so the off-view rule (offView.ts)
// already drops it; the reported state needs both switches off (`fpsLabels=0&offViewPins=0`).
for (const [tag, q] of [['off', '&fpsLabels=0&offViewPins=0'], ['on', '']] as const) {
  test(`at eye level on Valkenburgerstraat street names stay near and POIs few (fpsLabels ${tag})`, async ({ page }) => {
    test.setTimeout(150_000);
    await openFps(page, q);
    await expect.poll(() => page.evaluate(() => !!(window as any).canalRecallGame.vectorMap._labels.data), { timeout: 30_000 }).toBe(true);
    expect((await learnNames(page)).on).toBe(true);
    await goTo(page, POSES[0], `fps labels ${tag}`);
    await page.waitForTimeout(1500);
    const engine = await drawnLabels(page), canvas = await paintedNames(page);
    console.log(`fps labels ${tag}`, JSON.stringify({ engine, canvas }));
    const far = canvas.filter(l => l.metres > 46).concat(engine.filter(l => !l.game && (l.kind === 'street' || l.kind === 'water') && (l.depth ?? 0) > 46) as any);
    if (tag === 'off') { expect(far.length, 'the flag off shows the far names (the reported state)').toBeGreaterThan(0); return; }
    expect(far, 'no street name past the eye-level reach').toEqual([]);
    expect(engine.filter(l => l.kind === 'poi' && !l.game && l.alpha > 0.99).length).toBeLessThanOrEqual(3);
  });
}

/** A Free Ride by bike, in first person (stored choice), on a fresh page. */
async function startFreeRideFps(page: Page, query = ''): Promise<void> {
  await page.addInitScript(() => { try { localStorage.setItem('canalRecallCam', 'fps'); } catch { /* */ } });
  await page.addInitScript(() => {
    let seed = 0x5eed1234;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  });
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await useEngine(page);
  await page.goto(`/canal-drive/?engine=own${query}`);
  await expect.poll(() => page.evaluate(() => Boolean((window as any).canalRecallGame))).toBe(true);
  await expect(page.locator('#route-card')).toBeVisible();
  await setHiddenSelect(page, 'travel-mode', 'car');
  await page.locator('[data-choice="route:free"]').click();
  await page.locator('#route-card').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.state), { timeout: 90_000 }).toBe(4);
}

// Named regression (feedback 6297869b, David on Van Baerlestraat: "in fps mode, it's showing pins for things behind
// me"): Free Ride place pins projected through the eye mirror into the view from behind; none may be placed.
test('free ride pins behind the rider are not drawn in first person', async ({ page }) => {
  test.setTimeout(240_000);
  await startFreeRideFps(page);
  // Van Baerlestraat by the Concertgebouw, the Stedelijk and the Van Gogh Museum around (David's shot).
  const behindSeen: string[] = [];
  for (const bearing of [0, 90, 180, 270]) {
    await teleport(page, 4.8790, 52.3570, bearing);
    await page.waitForTimeout(2500);
    await teleport(page, 4.8790, 52.3570, bearing);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      const nearby = (g._freeRideNearby || []) as any[];
      const byKey = new Map(nearby.map(p => [p.key, p]));
      const off = (p: any) => !!g.camera.worldToScreen(p.x, p.y).offView;
      const placed = ((g._freeRideMarkers || []) as any[]).map(m => byKey.get(m.key ?? m.id)).filter(Boolean);
      return { fps: g.vectorMap.fpsActive(), nearby: nearby.length, behind: nearby.filter(off).map(p => p.name), placedBehind: placed.filter(off).map(p => p.name), placed: placed.length };
    });
    console.log('pins', bearing, JSON.stringify(r));
    expect(r.fps).toBe(true);
    expect(r.placedBehind, `pins behind the rider at bearing ${bearing}`).toEqual([]);
    behindSeen.push(...r.behind);
  }
  expect(behindSeen.length, 'some nearby place was behind the rider (the test means something)').toBeGreaterThan(0);
});

test('frames: eye x fov grid and label / puff before-after', async ({ page, browser }, info) => {
  test.skip(!process.env.FPS_FRAMES, 'set FPS_FRAMES=1');
  test.setTimeout(1_500_000);
  mkdirSync(OUT, { recursive: true });
  const meta: Record<string, unknown> = {};
  const eyes = (process.env.FPS_EYES || '1.6,1.75,1.8').split(',');
  const fovs = (process.env.FPS_FOVS || '72,65,60').split(',');
  const poses = POSES.filter(p => !process.env.FPS_POSES || process.env.FPS_POSES.split(',').includes(p.name));
  if (!process.env.FPS_SKIP_GRID) for (const eye of eyes) for (const fov of fovs) {
    await openFps(page, `&fpsEye=${eye}&fpsFov=${fov}`);
    for (const p of poses) {
      meta[`${p.name}/${eye}/${fov}`] = await goTo(page, p, `${p.name} ${eye} ${fov}`);
      await page.screenshot({ path: `${OUT}/grid-${p.name}-eye${eye}-fov${fov}-${info.project.name}.png` });
    }
  }
  // Labels before (?fpsLabels=0) / after at David's pose, labels on (T).
  // Each before/after frame on a fresh context (same seed, no route history or stored state carried over), the own
  // ground settled before the shot.
  for (const [tag, q] of [['before', '&fpsLabels=0&offViewPins=0'], ['after', '']] as const) {
    const ctx = await browser.newContext({ viewport: page.viewportSize() ?? undefined }); const fresh = await ctx.newPage();
    await openFps(fresh, q);
    await expect.poll(() => fresh.evaluate(() => !!(window as any).canalRecallGame.vectorMap._labels.data), { timeout: 30_000 }).toBe(true);
    await learnNames(fresh);
    meta[`labels-${tag}`] = await goTo(fresh, POSES[0], `labels ${tag}`);
    await groundReady(fresh);
    await fresh.waitForTimeout(1200);
    meta[`labels-${tag}-drawn`] = { engine: await drawnLabels(fresh), canvas: await paintedNames(fresh) };
    await fresh.screenshot({ path: `${OUT}/labels-${tag}-valkenburgerstraat-${info.project.name}.png` });
    await ctx.close();
  }
  // Puffs before (?fpsRiderFx=0) / after: riding forward so the game emits its own exhaust.
  for (const [tag, q] of [['before', '&fpsRiderFx=0'], ['after', '']] as const) {
    const ctx = await browser.newContext({ viewport: page.viewportSize() ?? undefined }); const fresh = await ctx.newPage();
    await openFps(fresh, q);
    meta[`puffs-${tag}`] = await goTo(fresh, POSES[1], `puffs ${tag}`);
    await groundReady(fresh);
    await fresh.evaluate(() => {
      const g = (window as any).canalRecallGame, p = g.player;
      const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
      (window as any).__puffTimer = setInterval(() => { for (let k = 0; k < 3; k++) g.particles.emit(p.x - cos * 15, p.y - sin * 15, -cos * 15 + (Math.random() - .5) * 5, -sin * 15, 'exhaust'); }, 30);
    });
    await fresh.waitForTimeout(500);
    await fresh.screenshot({ path: `${OUT}/puffs-${tag}-prinsengracht-${info.project.name}.png` });
    await fresh.evaluate(() => clearInterval((window as any).__puffTimer));
    await ctx.close();
  }
  // Pins before (?offViewPins=0) / after at Van Baerlestraat, facing away from the Museumplein (David's 6297869b).
  for (const [tag, q] of [['before', '&offViewPins=0'], ['after', '']] as const) {
    const ctx = await browser.newContext({ viewport: page.viewportSize() ?? undefined }); const fresh = await ctx.newPage();
    await startFreeRideFps(fresh, q);
    for (const bearing of [90, 270]) {
      await teleport(fresh, 4.8790, 52.3570, bearing);
      await fresh.waitForTimeout(2500);
      await teleport(fresh, 4.8790, 52.3570, bearing);
      await fresh.waitForTimeout(1500);
      await settleWorld(fresh, `pins ${tag} ${bearing}`, 20_000);
      await groundReady(fresh);
      await fresh.screenshot({ path: `${OUT}/pins-${tag}-vanbaerlestraat-b${bearing}-${info.project.name}.png` });
    }
    await ctx.close();
  }
  writeFileSync(`${OUT}/meta-${info.project.name}.json`, JSON.stringify(meta, null, 2));
});

