import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, settleForShot } from './helpers';

// Roof depth (look/roofDepth.ts, depth-shadow plan lane C): the game's close and chase cameras at pinned rider poses,
// flag off and on, for the owner's pairs. One page load per variant and camera; HUD hidden. Opt-in:
//   RD_FRAMES=1 RD_CAM=close RD_QS=roofDepth=0 RD_OUT=dir/off PW_PORT=4393 \
//     npx playwright test tests/e2e/roof-depth-frames.spec.ts --project=desktop --workers=1 --trace off
// then RD_QS=roofDepth=1 RD_OUT=dir/on, and RD_CAM=chase. RD_MOVE=1 adds a few frames as the rider advances (shimmer
// check: the lines must hold still on the roofs). RD_AB=1 (with roofDepth=1) also shoots each pose with the effect's
// A/B knob at 0, pixel-aligned with the "on" frame. RD_WORLD=live meshes the tiles at run time (`&world=live`).
test.skip(!process.env.RD_FRAMES, 'set RD_FRAMES=1');

const OUT = process.env.RD_OUT || 'artifacts/roof-depth-frames';
const CAM = process.env.RD_CAM || 'close';
const QS = `${process.env.RD_QS ? `&${process.env.RD_QS}` : ''}${process.env.RD_WORLD ? `&world=${process.env.RD_WORLD}` : ''}`;

// Rider poses: [lat, lng, heading deg].
const POSES = (process.env.RD_POSES ? JSON.parse(process.env.RD_POSES) : [
  { id: 'helmers', at: [52.36105, 4.86618, 250] },
  { id: 'anthonisz', at: [52.3538397, 4.8857247, 215] },
]) as { id: string; at: [number, number, number] }[];

async function setPose(page: Page, lat: number, lng: number, headingDeg: number): Promise<void> {
  await page.evaluate(({ lat, lng, headingDeg }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
    g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
  }, { lat, lng, headingDeg });
}

/** Until the camera holds still (the chase camera eases its pitch and clearance for seconds after a pose). */
async function camStill(page: Page, timeoutMs = 30_000): Promise<void> {
  const read = () => page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap, c = vm.camera; vm.settleTick?.(); const ce = c?.center?.(); return JSON.stringify([c?.zoom?.(), c?.pitch?.(), c?.bearing?.(), ce?.lng, ce?.lat].map(v => (typeof v === 'number' ? +v.toFixed(7) : v))); });
  let last = await read(), still = 0;
  for (const t0 = Date.now(); Date.now() - t0 < timeoutMs && still < 3;) {
    await page.waitForTimeout(500);
    const now = await read();
    still = now === last ? still + 1 : 0; last = now;
  }
}

async function shot(page: Page, path: string): Promise<void> {
  await camStill(page);
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; for (let k = 0; k < 3; k++) (vm.settleTick ? vm.settleTick() : vm.host?.triggerRepaint?.()); });
  await page.waitForTimeout(1000);
  await page.screenshot({ path, type: 'png' });
}

test('roof depth: close and chase frames', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport');
  test.setTimeout(1_500_000);
  const out = `${OUT}/${CAM}`;
  mkdirSync(out, { recursive: true });
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.length < 20) errors.push(m.text().slice(0, 2000)); });
  page.on('pageerror', e => { if (errors.length < 20) errors.push(String(e).slice(0, 2000)); });
  await openRoute(page, { travelMode: 'car', query: `?engine=own&cam=${CAM}&governor=0${QS}`, abortHeavyTiles: true });
  await page.addStyleTag({ content: `body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }` });
  for (const p of POSES) {
    const [lat, lng, h] = p.at;
    await setPose(page, lat, lng, h);
    await page.waitForTimeout(3000);
    await setPose(page, lat, lng, h);
    const settle = await settleForShot(page, p.id, 240_000);
    await setPose(page, lat, lng, h);
    await page.waitForTimeout(2500);
    // A/B pairs: hold the clearance pitch where it is (engine/gameCamera.ts applyClearance eases it for many seconds
    // under tall fronts, so two shots a second apart differ by a degree of pitch).
    if (process.env.RD_AB) await page.evaluate(() => { const s = (window as any).canalRecallGame.vectorMap.solver; if (!s || s.__held) return; const held = s.clearancePitch; s.__held = true; s.applyClearance = (view: { pitch: number }) => Math.min(view.pitch, held ?? view.pitch); });
    await shot(page, `${out}/${p.id}.png`);
    const cam = await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; const mats: Record<string, number> = {};
      vm._sharedFrame?.scene?.traverse?.((o: any) => { const m = o.isMesh ? o.material : null; if (!m || !String(m.name ?? '').startsWith('city-look/')) return; const k = `${m.name}${m.defines && 'CITY_ROOF_DEPTH' in m.defines ? ' +roofDepth' : ''}`; mats[k] = (mats[k] ?? 0) + 1; });
      return { mats, zoom: vm.camera?.zoom?.(), pitch: vm.camera?.pitch?.(), bearing: vm.camera?.bearing?.(), center: vm.camera?.center?.(), search: location.search }; });
    writeFileSync(`${out}/${p.id}.json`, JSON.stringify({ pose: p, settle, cam, errors }, null, 1));
    if (process.env.RD_AB) {
      // The same frame with the roof depth's A/B knob at 0 (look/roofDepth.ts roofDepthMix): an aligned "before".
      // Straight after the "on" shot (the camera drifts over seconds), then "on" again: the drift between the two "on"
      // shots is the pair's noise floor.
      const quick = async (mix: number, path: string) => {
        await page.evaluate((mix) => { const m = (globalThis as any).__canalRecallRoofDepthMix; if (m) m.value = mix; const vm = (window as any).canalRecallGame.vectorMap; for (let k = 0; k < 2; k++) (vm.settleTick ? vm.settleTick() : vm.host?.triggerRepaint?.()); }, mix);
        await page.waitForTimeout(150);
        await page.screenshot({ path, type: 'png' });
      };
      await quick(0, `${out}/${p.id}-mix0.png`);
      await quick(1, `${out}/${p.id}-mix1.png`);
    }
    if (process.env.RD_MOVE) {
      // The rider advances 1.5 m a frame along the heading: the camera follows, the roofs slide through the frame.
      for (let k = 1; k <= 4; k++) {
        const d = 1.5 * k, r = h * Math.PI / 180;
        await setPose(page, lat + Math.cos(r) * d / 111320, lng + Math.sin(r) * d / (111320 * Math.cos(lat * Math.PI / 180)), h);
        await page.waitForTimeout(1500);
        await shot(page, `${out}/${p.id}-move${k}.png`);
      }
    }
  }
});
