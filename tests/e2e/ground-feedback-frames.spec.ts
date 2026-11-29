import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { openRoute, settleWorld, teleportRider, useBundlesDir } from './helpers';

// Lane ground-feedback-20261129: the five player notes on riding and ground (build eb7e2b0 / bc4ad8a), framed at the
// rider poses decoded from each note (context.player minus the camera look-ahead, applied to mapCenter), own engine,
// desktop. GF_QS appends flags (an off-switch for the before frame). Opt-in:
//   GF_FRAMES=1 [GF_QS='&x=0'] GF_OUT=dir PW_PORT=4778 \
//     bash /tmp/canal-pw.sh npx playwright test tests/e2e/ground-feedback-frames.spec.ts --project=desktop --workers=1
// GF_PICK=1 also names the scene objects under each note's anchor pixel (a ray through the shared frame's camera).
test.skip(!process.env.GF_FRAMES, 'set GF_FRAMES=1');

const OUT = process.env.GF_OUT || 'artifacts/ground-feedback-frames';
const QS = process.env.GF_QS || '';

/** bearing in compass degrees (0 north, 90 east); anchor is the note's pixel, as fractions of the viewport. */
/** `camera` is the note's own camera: mapCenter, and the world view's zoom and pitch (85°, street level). */
export const NOTE_POSES: readonly { name: string; lng: number; lat: number; bearing: number; anchor: [number, number]; camera: { center: [number, number]; zoom: number; pitch: number } }[] = [
  // bdbf1bf2 "got stuck, couldn't drive past here": west end of the Jan Wilsbrug approach, facing the Kleine Jan Wilsbrug.
  { name: 'bdbf1bf2-jan-wilsbrug', lng: 4.851012, lat: 52.344424, bearing: 255, anchor: [0.476, 0.543], camera: { center: [4.850696495536471, 52.34438832921838], zoom: 20.378, pitch: 85 } },
  // 4fa81157 "why can't I bike in here": Museumplein north, by Paulus Potterstraat, facing south over the gravel.
  { name: '4fa81157-museumplein', lng: 4.882367, lat: 52.359064, bearing: 173, anchor: [0.483, 0.361], camera: { center: [4.882384729041733, 52.35886987240559], zoom: 20.377, pitch: 85 } },
  // 10db9c4e "should this gap be there?": Concertgebouwplein, the glass annex against the brick.
  { name: '10db9c4e-concertgebouw-gap', lng: 4.879903, lat: 52.356070, bearing: 287, anchor: [0.527, 0.325], camera: { center: [4.879602502402405, 52.3561368844374], zoom: 20.378, pitch: 85 } },
  // b18e9fc8 "what is this floating red line?": Concertgebouwplein facing east to Gabriël Metsustraat.
  { name: 'b18e9fc8-red-line', lng: 4.880012, lat: 52.356277, bearing: 85, anchor: [0.478, 0.543], camera: { center: [4.8803296614438, 52.35629564324106], zoom: 20.378, pitch: 85 } },
  // c361c847 "this building is on a bridge": Kinkerstraat over the Kostverlorenvaart (build bc4ad8a).
  { name: 'c361c847-bridge-house', lng: 4.860270, lat: 52.364579, bearing: 25, anchor: [0.433, 0.493], camera: { center: [4.860411379004498, 52.36475408936249], zoom: 18.6, pitch: 55 } },
];

async function pick(page: Page, anchor: [number, number]): Promise<unknown> {
  return page.evaluate(([fx, fy]) => {
    const vm = (window as any).canalRecallGame.vectorMap, frame = vm._sharedFrame, THREE = frame.THREE;
    const cam = frame.camera;
    const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const inv = clip.clone().invert();
    const x = fx * 2 - 1, y = 1 - fy * 2;
    const near = new THREE.Vector3(x, y, -1).applyMatrix4(inv), far = new THREE.Vector3(x, y, 1).applyMatrix4(inv);
    const ray = new THREE.Raycaster(near, far.clone().sub(near).normalize());
    const all: any[] = [];
    frame.scene.traverseVisible((o: any) => { if (!o.geometry) return; try { o.raycast(ray, all); } catch { /* lines without positions */ } });
    const hits = all.sort((a, b) => a.distance - b.distance).slice(0, 8);
    const label = (o: any) => { const path: string[] = []; for (let p = o; p; p = p.parent) path.push(p.name || p.type); return path.reverse().join('/'); };
    return hits.map((h: any) => ({ distance: +(h.distance / near.distanceTo(far)).toFixed(6), object: label(h.object),
      material: h.object.material?.name || h.object.material?.type, color: h.object.material?.color?.getHexString?.(), userData: Object.keys(h.object.userData || {}) }));
  }, anchor);
}

test('ground feedback 2026-11-29: rider frames at the five note poses', async ({ page }, info) => {
  test.setTimeout(1_200_000);
  mkdirSync(OUT, { recursive: true });
  await useBundlesDir(page);
  // The notes were quiz rides by bike in the chase view (travelMode car, viewMode chase).
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', query: `?engine=own${QS}`, abortHeavyTiles: false });
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.state === 4 && g.vectorMap?._ownGround?.ready; }, null, { timeout: 180_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; if (g.camera) g.camera.introOverview = 0; g._intro = null; });
  // The ride's opening world zoom, for CYCLE_LINES_MAX_ZOOM.
  const aerialZoom = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.camera?.zoom?.() ?? null);
  console.log(`opening pose world zoom ${aerialZoom}`);
  const only = process.env.GF_ONLY?.split(',');
  const picks: Record<string, unknown> = {};
  for (const pose of NOTE_POSES) {
    if (only && !only.some(o => pose.name.startsWith(o))) continue;
    await teleportRider(page, pose);
    await settleWorld(page, pose.name);
    // The note's own camera: hold the world view (no sync from the game camera) at its centre, zoom and pitch.
    const jump = () => page.evaluate(({ c, bearing }) => {
      const vm = (window as any).canalRecallGame.vectorMap, g = vm._ownGround;
      vm.__held ??= { sync: vm.sync, aimAtWorld: vm.aimAtWorld };
      vm.sync = () => {}; vm.aimAtWorld = () => {};
      vm.jumpToLngLat({ center: c.center, zoom: c.zoom, pitch: c.pitch, bearing, elevation: g?.ready ? g.heightAt(c.center) : 0 });
    }, { c: pose.camera, bearing: pose.bearing });
    await jump();
    await settleWorld(page, `${pose.name} held`);
    await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.ready) { g.residencyAt = null; g.updateResidency(); } });
    await jump();
    await page.waitForTimeout(2500);
    await settleWorld(page, `${pose.name} again`);
    await page.screenshot({ path: `${OUT}/${info.project.name}-${pose.name}.png` });
    if (process.env.GF_PICK) picks[pose.name] = await pick(page, pose.anchor).catch(e => String(e));
    await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (vm.__held) { vm.sync = vm.__held.sync; vm.aimAtWorld = vm.__held.aimAtWorld; vm.__held = null; } });
  }
  if (process.env.GF_PICK) writeFileSync(`${OUT}/${info.project.name}-picks.json`, JSON.stringify(picks, null, 1));
});
