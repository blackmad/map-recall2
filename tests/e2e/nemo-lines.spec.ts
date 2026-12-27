import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { openRoute, settleWorld, teleportRider, useBundlesDir } from './helpers';

// Player note ffe14c15 (2026-11-29), NEMO's "extra lines": under ?engine=own, dark copper-green strips stood at 21-31 m
// over NEMO's sloping deck, with the GLB shown. Cause: the landmark kit chunk (`__kit`, buildSpecialKits) gave an id
// one vertex range per kit that drew on it; the NEMO kit's coping trim and the NEMO deck kit's forms both draw on
// w1390692765/68/71/72, the browser keys ranges by id, so the coping's range was shadowed and never hid (and never
// took the ground lift). Fix (lane nemo-lines-20261129): one range per id (threeBuildingMesh.ts buildKitChunk), and no
// body trim on a part some kit replaces (landmarkKits.ts kitGeometry). `?kitMerge=0` restores the old chunk.
//   PW_PORT=4505 bash /tmp/canal-pw.sh npx playwright test tests/e2e/nemo-lines.spec.ts --project=desktop --workers=1
// NL_OUT=dir also writes the frame at the regression pose; NL_QS appends flags (NL_QS='&kitMerge=0' fails the spec).
const QS = process.env.NL_QS || '';
const NEMO_PARTS = ['w57856769', ...Array.from({ length: 10 }, (_, i) => `w${1390692763 + i}`)];
const POSE = { lng: 4.9110, lat: 52.3735, bearing: 30, camera: { center: [4.9123, 52.3742] as [number, number], zoom: 18.0, pitch: 50 } };

test('NEMO (ffe14c15): every kit vertex is in a range, and the shown model hides all of NEMO\'s parts', async ({ page }, info) => {
  test.setTimeout(600_000);
  await useBundlesDir(page);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', query: `?engine=own${QS}`, abortHeavyTiles: false });
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.state === 4 && g.vectorMap?._ownGround?.ready; }, null, { timeout: 180_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; if (g.camera) g.camera.introOverview = 0; g._intro = null; });
  await teleportRider(page, POSE);
  await settleWorld(page, 'nemo');
  const jump = () => page.evaluate(({ c, bearing }) => {
    const vm = (window as any).canalRecallGame.vectorMap, g = vm._ownGround;
    vm.sync = () => {}; vm.aimAtWorld = () => {};
    vm.jumpToLngLat({ center: c.center, zoom: c.zoom, pitch: c.pitch, bearing, elevation: g?.ready ? g.heightAt(c.center) : 0 });
  }, { c: POSE.camera, bearing: POSE.bearing });
  await jump();
  // The kit parts are drawn per building tile since (`kit:<tile>`), or in the one `__kit` chunk; NEMO stands on one of them.
  await page.waitForFunction(parts => {
    const vm = (window as any).canalRecallGame.vectorMap;
    return vm._signatureLandmarks?.shown?.has?.('nemo') && [...(vm._threeBuildings?.chunks ?? [])].some(([key, e]: [string, any]) => /^(__kit$|kit:)/.test(key) && e.mesh && parts.some(id => e.ranges.has(id)));
  }, NEMO_PARTS, { timeout: 240_000 });
  await settleWorld(page, 'nemo held');
  await jump();
  await page.waitForTimeout(1500);
  await settleWorld(page, 'nemo again');
  if (process.env.NL_OUT) { mkdirSync(process.env.NL_OUT, { recursive: true }); await page.screenshot({ path: `${process.env.NL_OUT}/${info.project.name}-nemo-above.png` }); }

  const state = await page.evaluate((parts) => {
    const tb = (window as any).canalRecallGame.vectorMap._threeBuildings;
    const kits = ([...tb.chunks] as Array<[string, any]>).filter(([key, e]) => /^(__kit$|kit:)/.test(key) && e.mesh && parts.some(id => e.ranges.has(id))).map(([, e]) => e);
    let covered = 0, vertices = 0;
    for (const kit of kits) { vertices += kit.info.vertexCount; for (const r of kit.ranges.values()) covered += r.count; }
    // Every resident chunk range of a NEMO part, and whether its vertices are flagged hidden (HIDDEN.hide = 1).
    const unhidden: string[] = [];
    for (const [key, e] of [...tb.chunks, ...tb.bakedEntries] as Array<[string, any]>) {
      const hid = e.mesh?.geometry?.getAttribute('hidden');
      for (const id of parts) {
        const r = e.ranges?.get(id);
        if (!r || !hid?.array) continue;
        for (let i = r.start; i < r.start + r.count; i++) if (hid.array[i] !== 1) { unhidden.push(`${key}:${id}`); break; }
      }
    }
    return { vertices, covered, kitIds: parts.filter(id => kits.some(kit => kit.ranges.has(id))), unhidden };
  }, NEMO_PARTS);
  console.log(JSON.stringify(state));
  // The deck parts draw in the kit chunk, so the check is about NEMO.
  expect(state.kitIds).toEqual(expect.arrayContaining(['w1390692765', 'w1390692768', 'w1390692771', 'w1390692772']));
  // Before the fix 858 kit vertices (NEMO's coping) sat in no range: drawn whatever was hidden.
  expect(state.covered).toBe(state.vertices);
  expect(state.unhidden).toEqual([]);
});
