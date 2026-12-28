import { expect, test } from '@playwright/test';
import { openRoute } from './helpers';
import { drawLimitWeights } from '../../src/canalRecall/engine/drawLimit';

// The "Distance haze" switch (preferences `distanceHaze`, Comfort & detail; lane E1 2026-11-05, plan #213 item E: "gentle
// far haze for now, but make it turn-off-able"). Off takes the fade away on the next frame, with no reload and no
// recompile (look/depthFade.ts distanceHazeOn); on brings it back. The city is drawn to a limit (#325), so with the
// haze off the last stretch before that limit still melts into the sky (`drawLimitClearRange`).
test('the Distance haze switch turns the far fade off and on mid-ride', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one camera is enough');
  test.setTimeout(180_000);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase' });
  // `fogFar` packs the limit and the gentle fade's far/near ratio (engine/drawLimit.ts): read the weights as the shader does.
  const hazeAt = async (metres: number) => {
    const f = await page.evaluate(() => { const q = (window as any).canalRecallGame.vectorMap._sharedFrame?.scene?.fog; return q ? { near: q.near as number, far: q.far as number } : null; });
    return f ? drawLimitWeights(metres, f.near, f.far) : null;
  };
  const setHaze = (on: boolean) => page.evaluate(distanceHaze => {
    const g = (window as any).canalRecallGame;
    // What the in-ride settings panel does (OverlayApp `set` with live: patch, then onLiveChange).
    g._overlay.store.patchPrefs({ distanceHaze }, g._overlayZoom());
    g._overlay.callbacks.onLiveChange();
  }, on);
  await expect.poll(async () => (await hazeAt(1400))?.gentle ?? 0, { timeout: 30_000 }).toBeGreaterThan(0.2);
  await setHaze(false);
  await expect.poll(async () => (await hazeAt(1400))?.gentle, { timeout: 10_000 }).toBe(0);
  expect((await hazeAt(2000))!.gentle, 'clear air right up to the edge').toBe(0);
  expect((await hazeAt(2800))!.opaque, 'the edge of the drawn city stays hidden').toBe(1);
  expect(await page.evaluate(() => (window as any).__canalRecallDistanceHaze)).toBe(false);
  await setHaze(true);
  await expect.poll(async () => (await hazeAt(1400))?.gentle ?? 0, { timeout: 10_000 }).toBeGreaterThan(0.2);
});
