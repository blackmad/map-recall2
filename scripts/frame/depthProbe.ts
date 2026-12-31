/**
 * Finds flickering pixels in a view that stands still (flicker.ts, scripts/rider-eye/fight.ts). Between shots only one
 * thing changes:
 *  - depth: the near plane moves by a few tenths of a percent. No point moves on screen, so a pixel that changes is two
 *    surfaces whose order the depth buffer cannot settle (z-fighting);
 *  - fine: the view turns by a fraction of a pixel. What changes beyond the depth pixels is detail smaller than a pixel.
 */
import type { Page } from 'playwright';
import sharp from 'sharp';

const NEAR_STEPS = [1.0013, 1.0031, 0.9977, 1.0057, 0.9949, 1.0083], TURN_PX = [0.25, -0.25, 0.5], TOLERANCE = 24;

export interface Probed { width: number; height: number; base: Buffer; /** Shots in which each pixel changed: with nothing changed, with the near plane moved, with the view turned. */ still: Uint8Array; depth: Uint8Array; fine: Uint8Array }

export const installProbe = (page: Page): Promise<void> => page.evaluate(() => {
  const w = window as any, cam = w.canalRecallGame.vectorMap.cameraMap.camera, range = cam.depthRange.bind(cam), clip = cam.clipFromMercator.bind(cam);
  w.__probe = { near: 1, turn: 0 };
  cam.depthRange = () => { const r = range(); return { near: r.near * w.__probe.near, far: r.far }; };
  // A sideways shift of the picture by a fraction of a pixel: clip x += turn * w.
  cam.clipFromMercator = () => { const m = clip(), k = 2 * w.__probe.turn / (cam.frame().viewport.width); for (let c = 0; c < 4; c++) m[c * 4] += k * m[c * 4 + 3]; return m; };
});
export const restProbe = (page: Page): Promise<void> => page.evaluate(() => { (window as any).__probe = { near: 1, turn: 0 }; });

export async function probe(page: Page, turns: readonly number[] = TURN_PX): Promise<Probed> {
  let width = 0, height = 0;
  const take = async (near: number, turn: number): Promise<Buffer> => {
    await page.evaluate((s: object) => { (window as any).__probe = s; (window as any).canalRecallGame.vectorMap.host.triggerRepaint(); }, { near, turn });
    await page.waitForTimeout(350);
    const { data, info } = await sharp(await page.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    ({ width, height } = info);
    return data;
  };
  const base = await take(1, 0), n = width * height, still = new Uint8Array(n), depth = new Uint8Array(n), fine = new Uint8Array(n);
  const mark = (a: Buffer, into: Uint8Array) => { for (let i = 0; i < n; i++) if (Math.max(Math.abs(a[i * 3] - base[i * 3]), Math.abs(a[i * 3 + 1] - base[i * 3 + 1]), Math.abs(a[i * 3 + 2] - base[i * 3 + 2])) > TOLERANCE) into[i]++; };
  for (let k = 0; k < 2; k++) mark(await take(1, 0), still);
  for (const s of NEAR_STEPS) mark(await take(s, 0), depth);
  for (const t of turns) mark(await take(1, t), fine);
  await restProbe(page);
  return { width, height, base, still, depth, fine };
}
