import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, settleWorld, teleportRider, useBundlesDir } from './helpers';

// Lane r24-c-20261129 (houses on bridges, note c361c847): held-camera frames of bridge houses, own engine, desktop,
// the rider hidden. BH_QS appends flags (`&bridgeHouses=0` for the before frame). Opt-in:
//   BH_FRAMES=1 [BH_QS='&bridgeHouses=0'] BH_OUT=dir [BH_ONLY=kinker] PW_PORT=4835 \
//     bash /tmp/canal-pw.sh npx playwright test tests/e2e/bridge-houses-frames.spec.ts --project=desktop --workers=1
// Each pose also records the bridge houses the own ground has seated so far (OwnGround.bridgeHouseList) in <out>/seats.json.
test.skip(!process.env.BH_FRAMES, 'set BH_FRAMES=1');

const OUT = process.env.BH_OUT || 'artifacts/bridge-houses-frames';
const QS = process.env.BH_QS || '';

/** `camera`: centre, zoom, pitch, bearing of the held world view; the rider stands at (lng, lat). */
const POSES: readonly { name: string; lng: number; lat: number; bearing: number; pand?: string; camera: { center: [number, number]; zoom: number; pitch: number; bearing: number } }[] = [
  // The note's view: south of the Kinkerbrug, looking north down the Kostverlorenvaart over the bridgekeeper's house.
  { name: 'kinker-note', lng: 4.860270, lat: 52.364579, bearing: 25, pand: '0363100012197936', camera: { center: [4.86020, 52.36458], zoom: 19.6, pitch: 62, bearing: 15 } },
  // Street level beside panorama recording_2025-07-31_12-19-21_00206 (52.365150, 4.860180), looking south at the house.
  { name: 'kinker-street', lng: 4.860180, lat: 52.365150, bearing: 175, pand: '0363100012197936', camera: { center: [4.860225, 52.364800], zoom: 21.0, pitch: 80, bearing: 185 } },
  // From over the canal north-west of the house, looking south-east at its water sides.
  { name: 'kinker-water', lng: 4.86015, lat: 52.36490, bearing: 150, pand: '0363100012197936', camera: { center: [4.86018, 52.36471], zoom: 20.6, pitch: 70, bearing: 150 } },
  // Across the water from the west quay, the pier side-on.
  { name: 'kinker-west', lng: 4.85975, lat: 52.36490, bearing: 120, pand: '0363100012197936', camera: { center: [4.86005, 52.36475], zoom: 20.2, pitch: 75, bearing: 120 } },
];

async function hideRider(page: Page): Promise<void> {
  await page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap;
    for (const k of ['setPlayerBike', 'setPlayerBoat', 'setPlayerFerry', 'setPlayerTransit']) {
      const orig = vm[k]?.bind(vm);
      if (orig) vm[k] = (player: unknown, loader: unknown, _visible: boolean, ...rest: unknown[]) => orig(player, loader, false, ...rest);
    }
  });
  await page.addStyleTag({ content: '#hud, .hud, .minimap, [class*="card"], [class*="Card"] { visibility: hidden !important; }' });
}

test('bridge houses: held frames', async ({ page }, info) => {
  test.setTimeout(1_200_000);
  mkdirSync(OUT, { recursive: true });
  await useBundlesDir(page);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', query: `?engine=own${QS}`, abortHeavyTiles: false });
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.state === 4 && g.vectorMap?._ownGround?.ready; }, null, { timeout: 180_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; if (g.camera) g.camera.introOverview = 0; g._intro = null; });
  await hideRider(page);
  const only = process.env.BH_ONLY?.split(',');
  const seats: Record<string, unknown> = {};
  for (const pose of POSES) {
    if (only && !only.some(o => pose.name.startsWith(o))) continue;
    await teleportRider(page, pose);
    await settleWorld(page, pose.name);
    const jump = () => page.evaluate(({ c }) => {
      const vm = (window as any).canalRecallGame.vectorMap, g = vm._ownGround;
      vm.__held ??= { sync: vm.sync, aimAtWorld: vm.aimAtWorld };
      vm.sync = () => {}; vm.aimAtWorld = () => {};
      vm.jumpToLngLat({ center: c.center, zoom: c.zoom, pitch: c.pitch, bearing: c.bearing, elevation: g?.ready ? g.heightAt(c.center) : 0 });
    }, { c: pose.camera });
    await jump();
    await settleWorld(page, `${pose.name} held`);
    await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.ready) { g.residencyAt = null; g.updateResidency(); } });
    await jump();
    await page.waitForTimeout(2500);
    await settleWorld(page, `${pose.name} again`);
    await page.screenshot({ path: `${OUT}/${info.project.name}-${pose.name}.png` });
    if (pose.pand) seats[pose.name] = await page.evaluate(pand => (window as any).canalRecallGame.vectorMap._ownGround?.bridgeHouseList?.() ?? null, pose.pand);
    await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (vm.__held) { vm.sync = vm.__held.sync; vm.aimAtWorld = vm.__held.aimAtWorld; vm.__held = null; } });
  }
  writeFileSync(`${OUT}/seats.json`, JSON.stringify(seats, null, 1));
});
