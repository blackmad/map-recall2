import { test, expect } from '@playwright/test';
import { openRoute, useEngine } from './helpers';

// GPU loss and regain (2026-10-24, lane-perf-phones item 2). MapLibre answers a restored WebGL context by rebuilding
// its style from a serialised copy, which drops custom layers: until this the shared three.js frame (ground, trees,
// facades, landmarks, the rider) stayed blank until a reload. The frame now re-adds its layers once the restored
// style loads and lets each participant rebuild what it freed after upload (sharedFrame.ts onContextRestored).
// Runs on both projects: on the iphone project ground cells free their arrays, so they are rebuilt by the worker.

test('the 3D layer draws again after the WebGL context is lost and restored', async ({ page }) => {
  test.setTimeout(900_000);
  // While the context is lost MapLibre has no style (map.style null): frame work that touched
  // getLayer/getSource threw (Sentry CANAL-RECALL-A/-8/-4/-B, Android 10).
  const styleless: string[] = [];
  const styleError = /reading '(getLayer|getSource|layers)'|this\.style\.getLayer/;
  // A mesh whose arrays were freed after upload and that nobody dropped threw in the first frame after the restore, and the
  // whole city stayed empty (phones, 2026-12-26: the far shells).
  const freed: string[] = [];
  page.on('pageerror', error => { if (styleError.test(error.message)) styleless.push(error.message); if (/byteLength|ArrayBufferView/.test(error.message)) freed.push(error.message); });
  page.on('console', message => { if (styleError.test(message.text())) styleless.push(message.text()); });
  const openedAt = Date.now();
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', playerTimeoutMs: 120_000 });
  await page.waitForFunction(() => (window as any).canalRecallGame?.state === 4, null, { timeout: 120_000 });
  await page.evaluate(() => { (window as any).canalRecallGame.maxAsksPerMinute = 0; });
  const state = () => page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, frame = vm._sharedFrame;
    (vm.host ?? vm.map).triggerRepaint(); // the engine's frame host, or MapLibre
    const visible = (id: string) => !!frame?.registry.all().find((e: any) => e.id === id)?.participant.wrapper.visible;
    const ground = vm._ownGround?.status?.();
    return {
      renderer: !!frame?.renderer,
      context: frame?.contextEvents,
      mainFrames: frame?.stats.main.frames ?? 0,
      overlayCalls: frame?.stats.overlay.calls ?? 0,
      bike: visible('player-bike-3d'),
      groundCells: ground ? Object.keys(ground.cells).length : 0,
      // Resident cells cover the rider, so the basemap's ground under them is hidden (gameGround coversRider).
      groundDrawn: !!ground?.visible && !!ground?.basemapHidden,
      // Placed landmark models; those whose vertex arrays were freed after upload are dropped and loaded again.
      landmarks: vm._signatureLandmarks?._entries?.length ?? 0,
      // Placed models whose vertex arrays were already freed when the context was lost: they cannot be uploaded again.
      staleReleased: (vm._signatureLandmarks?._entries || []).filter((e: any) => (window as any).__releasedAtLoss?.has(e.group)).length,
    };
  });
  // The ground must be there before it is lost, or the wait after the restore times the first load of it instead.
  await expect.poll(async () => { const s = await state(); return s.groundCells > 0 && s.groundDrawn; }, { timeout: 240_000 }).toBe(true);
  const firstMs = Date.now() - openedAt;
  const before = await state();
  expect(before.renderer).toBe(true);

  // Models drawn from freed vertex arrays (landmarks/releaseVertexData.ts; an empty array behind a non-empty count).
  const releasedBefore = await page.evaluate(() => {
    const released = new Set((((window as any).canalRecallGame.vectorMap._signatureLandmarks?._entries || []) as any[]).filter(e => {
      let freed = false;
      e.group.traverse((o: any) => { for (const a of Object.values(o.geometry?.attributes || {}) as any[]) if (a.count > 0 && a.array?.length === 0) freed = true; });
      return freed;
    }).map(e => e.group));
    (window as any).__releasedAtLoss = released;
    return released.size;
  });
  await page.evaluate(() => {
    const gl = ((vm: any) => { const c = vm.frameCanvas?.() ?? vm.frameCanvas(); return c.getContext('webgl2') || c.getContext('webgl'); })((window as any).canalRecallGame.vectorMap);
    (window as any).__loseContext = gl.getExtension('WEBGL_lose_context');
    (window as any).__loseContext.loseContext();
  });
  await expect.poll(async () => (await state()).renderer, { timeout: 5_000 }).toBe(false);
  // Keep riding without a context for a moment, as a phone whose GPU process was killed does.
  await page.waitForTimeout(1_500);
  await page.evaluate(() => (window as any).__loseContext.restoreContext());

  // The brief's bar: the 3D layer draws again within 5 s of the restore.
  const restoredAt = Date.now();
  await expect.poll(async () => {
    const s = await state();
    return s.renderer && s.bike && s.mainFrames > before.mainFrames && s.overlayCalls > 0;
  }, { timeout: 5_000, intervals: [250] }).toBe(true);
  const drawnMs = Date.now() - restoredAt;
  // Ground cells come back from the worker on phones (their arrays were freed), immediately on desktop.
  // Without ready-made ground the worker builds each one again, about 12 s a cell in software; a start in view of four cells
  // took 45-48 s before and after 2026-12-28's memory cuts, so 30 s failed by where the ride happened to start.
  // A computer wants nine cells where a phone wants four, so on a machine that needed longer than that for the first load,
  // the second may take as long as the first did and no longer.
  await expect.poll(async () => { const s = await state(); return s.groundCells > 0 && s.groundDrawn; }, { timeout: Math.max(90_000, firstMs) }).toBe(true);
  // Landmarks whose vertex arrays were freed after upload (landmarks/releaseVertexData.ts) come back from a reload.
  await expect.poll(async () => (await state()).landmarks, { timeout: 30_000 }).toBeGreaterThanOrEqual(before.landmarks);
  expect((await state()).staleReleased, 'no model drawn from freed vertex arrays after the restore').toBe(0);
  const after = await state();
  expect(after.context).toEqual({ lost: 1, restored: 1 });
  expect(styleless).toEqual([]);
  // Map-side work deferred while the style was gone ran once the restored style loaded.
  await expect.poll(() => page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap;
    return [vm._suppressionStale, vm._detailedLayersStale, vm._modelShownStale].some(Boolean);
  }), { timeout: 10_000 }).toBe(false);
  expect(freed).toEqual([]);
  console.log(JSON.stringify({ project: test.info().project.name, drawnMs, firstMs, groundCells: after.groundCells, landmarks: [before.landmarks, after.landmarks], releasedBefore }));
});

// #109 (#106 follow-up 3): MapLibre's restore resizes the map, and `resize()` fires `moveend`. The building streamer
// followed every moveend, so on the untouched briefing, where nothing had aimed it yet, a restore planned the style's
// Damrak default and 67-183 k facade triangles drew that had not drawn before the loss. A restore now leaves the
// briefing's resident set as it was (buildingTilesBrowser.ts, `aimed`).
test('a context restore on the briefing streams no buildings the briefing had not', async ({ page }) => {
  test.setTimeout(120_000);
  await useEngine(page);
  await page.goto('/canal-drive/');
  await page.waitForFunction(() => (window as any).canalRecallGame?.vectorMap?._sharedFrame?.renderer && (window as any).canalRecallGame?.vectorMap?._completeCity, null, { timeout: 90_000 });
  await page.waitForTimeout(3000);
  const resident = () => page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap;
    return { state: (window as any).canalRecallGame.state, tiles: vm._completeCity.cache.size, features: vm._tileFeatures.length, facadeChunks: vm._threeBuildings?.chunks?.size ?? 0 };
  });
  const before = await resident();
  expect(before.state).toBe(0);
  await page.evaluate(() => new Promise<void>(resolve => {
    const gl = ((vm: any) => { const c = vm.frameCanvas?.() ?? vm.frameCanvas(); return c.getContext('webgl2') || c.getContext('webgl'); })((window as any).canalRecallGame.vectorMap), ext = gl.getExtension('WEBGL_lose_context');
    ext.loseContext();
    setTimeout(() => { ext.restoreContext(); resolve(); }, 173);
  }));
  await expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.vectorMap._sharedFrame.contextEvents.restored), { timeout: 5_000 }).toBe(1);
  await page.waitForTimeout(3000);
  expect(await resident()).toEqual(before);
});
