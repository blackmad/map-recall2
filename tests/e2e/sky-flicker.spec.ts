import { test, expect, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { openRoute, waitForCity } from './helpers';
import { budget } from './helpers/budget';

// The sky must not flicker (#216, lane E3). Under ?engine=own the frame host clears the canvas with three's
// `renderer.clear()`, which uses whatever gl.clearColor the context holds; between frames a precompile
// (SharedFrame.compile/compileAsync) ends in `renderer.resetState()`, which leaves gl.clearColor(0, 0, 0, 0). The next
// frame then cleared the sky to transparent and the page's cream background (#f4efe5) showed through: measured on this
// Mac in headed Chrome, 212 of 612 composited frames over a 20 s ride had a cream sky (240 blue/cream toggles).
// FrameHost re-asserts the sky clear colour (alpha 1) and the colour mask before each clear; `?skyClear=0` restores the
// old behaviour for A/B.
//
// Named pose: chase camera at its lowest (chasePitch=75, the most sky the chase shows), riding along the
// Uitdammerdijk for 20 s, desktop.
//
//   PW_PORT=4622 npx playwright test sky-flicker --project=desktop          (add --headed to see the compositor)

const sharp = createRequire(import.meta.url)('sharp');
/** The ride: 20 s, and longer where a frame takes seconds, until this many frames were seen. */
const RIDE_MS = 20_000, RIDE_FRAMES = 60;
/** The sky band: the top rows of the frame, sky in every frame of the named pose. */
const BAND_ROWS = 8;

/** Composited frames (CDP screencast: what the compositor presents, not the drawing buffer): `ms` of them, and on until there are `least`. */
async function screencast(page: Page, ms: number, least = 0): Promise<Buffer[]> {
  const cdp = await page.context().newCDPSession(page);
  const frames: Buffer[] = [];
  cdp.on('Page.screencastFrame', (f: any) => {
    frames.push(Buffer.from(f.data, 'base64'));
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await page.waitForTimeout(ms);
  for (const end = Date.now() + 300_000; frames.length < least && Date.now() < end;) await page.waitForTimeout(500);
  await cdp.send('Page.stopScreencast');
  await cdp.detach();
  return frames;
}

/** Per frame, the sky band's pixels that are not sky blue (the page background showing through a transparent sky). */
async function nonSkyBandPixels(frames: Buffer[]): Promise<number[]> {
  const out: number[] = [];
  for (const png of frames) {
    const meta = await sharp(png).metadata();
    const { data } = await sharp(png).extract({ left: 0, top: 0, width: meta.width, height: BAND_ROWS }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let n = 0;
    for (let i = 0; i < data.length; i += 3) if (!(data[i + 2] > 180 && data[i + 2] - data[i] > 25)) n++;
    out.push(n);
  }
  return out;
}

/** Counts colour clears of the canvas made with a clear alpha below 1 or a colour channel masked off. */
async function watchClears(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any, renderer = w.canalRecallGame.vectorMap.host.renderer, gl = renderer.getContext();
    const out = w.__skyClears = { clears: 0, transparent: 0, masked: 0 };
    const clear = gl.clear.bind(gl);
    gl.clear = (bits: number) => {
      if ((bits & gl.COLOR_BUFFER_BIT) && gl.getParameter(gl.FRAMEBUFFER_BINDING) === null) {
        out.clears++;
        if ((gl.getParameter(gl.COLOR_CLEAR_VALUE) as Float32Array)[3] < 1) out.transparent++;
        if ((gl.getParameter(gl.COLOR_WRITEMASK) as boolean[]).some(m => !m)) out.masked++;
      }
      return clear(bits);
    };
  });
}

async function hideHud(page: Page): Promise<void> {
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas.engine-canvas, .maplibregl-canvas-container, .maplibregl-canvas-container * { visibility: visible !important; }' });
}

test('sky: no flicker riding 20 s at the lowest chase pitch', async ({ page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 960, height: 600 });
  // highlight=c: no light beam over the destination, which rightly stands in the sky band.
  await openRoute(page, { query: '?engine=own&chasePitch=75&highlight=c', viewMode: 'chase' });
  // The start of the default route is not the same every time, and between houses the camera rises over the roofs behind
  // it and looks down past the sky: the Uitdammerdijk, north-eastward, a dike road with open water and meadows.
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = 3, [lng, lat] = [5.029208, 52.398968];
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0, angle: -55 * Math.PI / 180 });
  });
  await waitForCity(page);
  await hideHud(page);
  await watchClears(page);

  // Standing still: the sky band is pixel-identical frame to frame.
  const stillFrames = await screencast(page, 3000);
  const still = await nonSkyBandPixels(stillFrames);
  if (Math.max(0, ...still) > 0) writeFileSync(test.info().outputPath('worst-still-frame.png'), stillFrames[still.indexOf(Math.max(...still))]);
  expect(Math.max(...still), 'standing still: the sky band is all sky').toBe(0);

  await page.keyboard.down('ArrowUp');
  const frames = await screencast(page, RIDE_MS, RIDE_FRAMES + 1);
  await page.keyboard.up('ArrowUp');
  const bad = await nonSkyBandPixels(frames);
  const badFrames = bad.filter(n => n > 0).length;
  if (badFrames) writeFileSync(test.info().outputPath('worst-ride-frame.png'), frames[bad.indexOf(Math.max(...bad))]);
  const clears = await page.evaluate(() => (window as any).__skyClears);
  console.log(`[sky-flicker] ${frames.length} frames, ${badFrames} with a non-sky band (max ${Math.max(0, ...bad)} px)`, JSON.stringify(clears));
  expect(frames.length, 'the screencast saw the ride').toBeGreaterThan(RIDE_FRAMES);
  expect(clears.clears, 'the host cleared the canvas').toBeGreaterThan(RIDE_FRAMES);
  expect(clears.transparent, 'canvas clears with alpha < 1 (budget skyTransparentClears)').toBeLessThanOrEqual(budget('skyTransparentClears'));
  expect(clears.masked, 'canvas clears with a masked colour channel (budget skyTransparentClears)').toBeLessThanOrEqual(budget('skyTransparentClears'));
  expect(badFrames, 'riding: the sky band is sky in every composited frame').toBe(0);
});
