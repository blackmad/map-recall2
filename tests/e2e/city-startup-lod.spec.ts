import { test, expect } from '@playwright/test';
import { installHouseChunks, openRoute } from './helpers';
import { budget } from './helpers/budget';

test('mobile city shells remain until detailed buildings install', async ({ page }, testInfo) => {
  test.setTimeout(600_000); // a machine without a graphics card paints the wall textures for minutes
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error' && /shader|WebGLProgram/.test(msg.text())) errors.push(msg.text()); });
  await openRoute(page, { viewMode: 'chase' });
  await page.waitForFunction(() => (window as any).canalRecallGame.vectorMap._threeBuildings?.chunks, null, { timeout: 240_000 });
  await installHouseChunks(page);
  // The far shell of a house is a `coarse:` piece on a phone, a ready-made `baked:` cell on a computer.
  await expect.poll(() => page.evaluate(() => {
    const keys = (window as any).__houseChunks().map(([key]: [string]) => key);
    return keys.some((k: string) => k.startsWith('near:')) && keys.some((k: string) => /^(coarse|baked):/.test(k));
  }), { timeout: 240_000 }).toBe(true);
  // Then wait until a detailed building has installed over a built shell. Both chunks existing is not enough: the
  // near chunks can still be fading in (not installed yet), or a near chunk can install before its tile's shell is
  // built. Since the city world builds during the briefing (3f2dd8684) the ride starts sooner and the check above
  // often caught one of those moments (2026-11-01: 0 installed with 16 fading; 184 installed, 2 shells, none shared).
  await expect.poll(() => page.evaluate(() => {
    const t = (window as any).canalRecallGame.vectorMap._threeBuildings;
    for (const [key, chunk] of (window as any).__houseChunks()) {
      if (!/^(coarse|baked):/.test(key) || !chunk.mesh) continue;
      for (const id of chunk.ranges.keys()) if (t.installedDetailIds.has(id)) return true;
    }
    return false;
  }), { timeout: 240_000, message: 'a detailed building installs over a built shell' }).toBe(true);
  const status = await page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, t = vm._threeBuildings;
    let checked = 0;
    for (const [key, chunk] of (window as any).__houseChunks()) {
      if (!/^(coarse|baked):/.test(key) || !chunk.mesh) continue;
      const hidden = chunk.hidden;
      for (const [id, range] of chunk.ranges) if (t.installedDetailIds.has(id)) {
        if (hidden.getX(range.start) !== 1) throw new Error('Detailed building still draws its coarse shell');
        checked++;
      }
    }
    return { checked, detailZoom: t.detailZoom, pixelRatio: (vm.map ?? vm.cameraMap).getPixelRatio(), touch: matchMedia('(pointer: coarse)').matches, stats: t.stats() };
  });
  expect(status.checked).toBeGreaterThan(0);
  if (status.touch) {
    expect(status.detailZoom).toBe(17);
    expect(status.pixelRatio).toBeLessThanOrEqual(1.5);
    // Budget iphoneTextureMB (tests/perf/budgets.json, 22 MB): R8 mask, 21.67 MB measured 2026-11-01 (208 layers at 128 px, the accent in the colour alpha, look/maskPacking.ts).
    expect(status.stats.textureMB).toBeLessThanOrEqual(budget('iphoneTextureMB'));
  }
  await page.screenshot({ path: testInfo.outputPath('city-lod.png') });
  console.log('city LOD:', JSON.stringify(status));
  expect(errors).toEqual([]);
});
