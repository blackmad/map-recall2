import { test, expect } from '@playwright/test';
import { openRoute } from './helpers';
import { renderSpecs } from '../../scripts/look/measured-swatches';
import { sunlitMeasuredWall } from '../../src/canalRecall/look/sunny';
import { PILOTS, loadWallPage, measurePilot } from '../../scripts/look/measured-walls';

// Photo look only (David 2026-11-29, #405 question 1a: "The photo look only, and the B key goes"). Named regression:
// a returning player whose browser saved another Building look (David's own had storybook) lands on Photo, a URL
// look is ignored, Settings offers no look, and B no longer changes anything. The parse side of every retired look
// (storybook, procedural = Painted, untextured, default, cartoon) is pinned in scripts/check-canal-preferences.ts.
//   PW_PORT=4756 npx playwright test building-look -g "photo look only" --project=desktop
test('photo look only: a saved storybook look and a URL look load as photo, Settings has no look row, B does nothing', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    try {
      const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}');
      if (!sessionStorage.getItem('look-seeded')) { localStorage.setItem(k, JSON.stringify({ ...p, buildingLook: 'storybook' })); sessionStorage.setItem('look-seeded', '1'); }
    } catch { /* private window */ }
    (window as any).__canalRecallBuildings3d = 'untextured';
  });
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', abortHeavyTiles: true, enterRacing: true, query: '?buildings3d=procedural' });
  await page.waitForFunction(() => (window as any).canalRecallGame.vectorMap._facadesActive?.() === true, null, { timeout: 90_000 });
  // The city is up; from here the test reads settings and the page. Drawing on in software beside the gate's other steps
  // held every read behind a whole frame until the 240 s ran out (main, 19-22 Dec), so frames are drawn on request.
  await page.evaluate(() => (window as any).canalRecallGame.vectorMap.host.stop());
  const frames = (n: number) => page.evaluate((count) => { for (let i = 0; i < count; i++) (window as any).canalRecallGame._frame(1 / 60); }, n);
  const look = () => page.evaluate(() => (window as any).canalRecallGame.vectorMap.buildingLook());
  const savedLook = () => page.evaluate(() => JSON.parse(localStorage.getItem('canalRecall.preferences.v1') || '{}').buildingLook);
  expect(await look()).toBe('photo');
  expect(await page.evaluate(() => (window as any).canalRecallGame.vectorMap._threeBuildings?.getLook?.() ?? 'photo')).toBe('photo');
  expect(await page.evaluate(() => 'buildingLook' in (window as any).canalRecallGame._prefs())).toBe(false);
  // The next save drops the stale key, so it never comes back.
  await page.evaluate(() => (window as any).canalRecallGame._savePreferences());
  expect(await savedLook()).toBeUndefined();
  // No look switches remain on the world view.
  expect(await page.evaluate(() => { const v = (window as any).canalRecallGame.vectorMap; return [typeof v.setBuildingLook, typeof v.setBuildingLookPreference, typeof v.setBuildingsLook]; })).toEqual(['undefined', 'undefined', 'undefined']);
  // B is no longer bound: the look, the saved settings and the HUD stay as they were.
  // Dispatched in the page, not page.keyboard.press: on the loaded CI runner the trusted key event waited on the
  // renderer's input ack past the 240 s budget (main 6a2f715a57, 17735f3abc's successor 8357b2fa2f twice). The
  // game's handler is a plain window keydown listener (input.js), so a synthetic event exercises the same binding.
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++) {
      for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { key: 'b', code: 'KeyB', bubbles: true }));
    }
  });
  await frames(3);
  expect(await look()).toBe('photo');
  expect(await savedLook()).toBeUndefined();
  await expect(page.locator('#canal-look-label')).toHaveCount(0);
  // The help overlay lists no B row.
  expect(await page.evaluate(() => [...document.querySelectorAll('#help-panel td, [data-i18n="help.buildingLook"]')].some(td => td.textContent?.trim() === 'B' || td.getAttribute('data-i18n') === 'help.buildingLook'))).toBe(false);
});

// City look (`?cityLook=1`, src/canalRecall/look/cityLook.ts): a landmark GLB (untagged `brick` material, no UVs: its
// slot is inferred and its UVs box-projected), a recipe house (`materialSlot: brick`) and a generic streamed extrusion
// (the plain bay cell) all go through the one city-look shader and one texture array. Under the shared rig their mean
// wall luma must agree within CITY_LOOK_TOLERANCE on every orientation (docs/LOOK.md "Parity"). Bundles
// src/canalRecall/look/lookParity.ts on the fly (no committed bundle), like look-parity.spec.ts.
//   PW_PORT=4433 npx playwright test building-look -g "city look" --project=desktop
const CITY_LOOK_TOLERANCE = 0.06;
test('city look: landmark, recipe house and generic extrusion share one brick under the shared rig', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one renderer is enough');
  test.setTimeout(180_000);
  const { build } = await import('esbuild');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const { PARITY_FACES, lumaSpread } = await import('../../src/canalRecall/look/lookParityMath');
  const bundle = await build({ entryPoints: ['src/canalRecall/look/lookParity.ts'], bundle: true, format: 'iife', globalName: 'LookParity', write: false, logLevel: 'error' });
  await page.route('**/canal-drive/__city-look.js', route => route.fulfill({ body: bundle.outputFiles[0].text, contentType: 'application/javascript' }));
  await page.route('**/canal-drive/__city-look.html', route => route.fulfill({ body: '<!doctype html><meta charset="utf-8"><script src="__city-look.js"></script>', contentType: 'text/html' }));
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/canal-drive/__city-look.html');
  const pipelines = ['generic', 'recipe', 'landmark', 'city-generic', 'city-recipe', 'city-landmark', 'city-generic-unlit', 'city-recipe-unlit', 'city-landmark-unlit'];
  const result = await page.evaluate((pipelines) => (window as any).LookParity.runLookParity({ pipelines, brickUrl: new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href }), pipelines);
  expect(errors).toEqual([]);
  const out = process.env.CITY_LOOK_OUT || 'artifacts/city-look';
  mkdirSync(out, { recursive: true });
  const spreads = Object.fromEntries(PARITY_FACES.map(face => [face, {
    city: lumaSpread(result, ['city-generic', 'city-recipe', 'city-landmark'], face),
    cityUnlit: lumaSpread(result, ['city-generic-unlit', 'city-recipe-unlit', 'city-landmark-unlit'], face),
    legacyShared: lumaSpread(result, ['generic', 'recipe', 'landmark'], face),
  }]));
  writeFileSync(`${out}/parity.json`, JSON.stringify({ ...result, spreads }, null, 1));
  console.log(JSON.stringify({ walls: result.walls, spreads }, null, 1));
  for (const face of PARITY_FACES) {
    const { spread, min, max } = spreads[face].city;
    expect(spread, `${face}: ${min[0]} ${min[1]} vs ${max[0]} ${max[1]}`).toBeLessThanOrEqual(CITY_LOOK_TOLERANCE);
  }
  // The grey reference differs by design since the gallery review (look/cityLook.ts GREY_BRICK_BELOW_S: a grey slot
  // stays grey, a chunk's panorama tint keeps the saturation floor), ~4 %. A brick-coloured slot is the same rule in
  // every pipeline: it must agree to within 1 %.
  const red = await page.evaluate((pipelines) => (window as any).LookParity.runLookParity({ hex: '#9a5240', pipelines, brickUrl: new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href }), ['city-generic', 'city-recipe', 'city-landmark']);
  const redSpreads = Object.fromEntries(PARITY_FACES.map(face => [face, lumaSpread(red, ['city-generic', 'city-recipe', 'city-landmark'], face)]));
  writeFileSync(`${out}/parity-brick.json`, JSON.stringify({ ...red, spreads: redSpreads }, null, 1));
  for (const face of PARITY_FACES) expect(redSpreads[face].spread, `#9a5240 ${face}`).toBeLessThanOrEqual(0.01);
});

// City look highlight (review 2026-10-13): the active landmark's yellow keeps the light. The first city-look variant
// drew a flat yellow (lit: albedo plus a 0.45 glow, so the sun side clipped and the shade side was mostly glow); the
// default highlight keeps the model's own shading under a yellow glow. Sun side over shade side, mean sRGB luma:
// the city-look highlight must separate the faces at least as well as the default one does, and never clip.
//   PW_PORT=4446 npx playwright test building-look -g "highlight" --project=desktop
test('city look: the highlight keeps the shading (sun side brighter than shade side, no clipping)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one renderer is enough');
  test.setTimeout(180_000);
  const { build } = await import('esbuild');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const bundle = await build({ entryPoints: ['src/canalRecall/look/lookParity.ts'], bundle: true, format: 'iife', globalName: 'LookParity', write: false, logLevel: 'error' });
  await page.route('**/canal-drive/__city-look.js', route => route.fulfill({ body: bundle.outputFiles[0].text, contentType: 'application/javascript' }));
  await page.route('**/canal-drive/__city-look.html', route => route.fulfill({ body: '<!doctype html><meta charset="utf-8"><script src="__city-look.js"></script>', contentType: 'text/html' }));
  // The yellow under review (the default highlight is the outline since 2026-10-13; `?highlight=yellow` keeps this one).
  await page.addInitScript(() => { (window as any).__canalRecallHighlight = 'yellow'; });
  // The yellow highlight is opt-in since 2026-10-13 and was tuned against the legacy rig: under the sunny rig
  // (look/sunny.ts, 2026-10-16) its sun side draws 206.6, over the full yellow's ~201. Pinned to `?look=legacy`
  // until the yellow is re-tuned (the default outline highlight has no fill to clip).
  await page.addInitScript(() => { (window as any).__canalRecallLook = 'legacy'; });
  await page.goto('/canal-drive/__city-look.html');
  const pipelines = ['landmark-highlight', 'city-landmark-highlight', 'city-landmark-highlight-unlit'];
  const result = await page.evaluate((pipelines) => (window as any).LookParity.runLookParity({ pipelines, brickUrl: new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href }), pipelines);
  const ratio = (p: string) => result.walls[`${p}/south`] / result.walls[`${p}/north`];
  const summary = Object.fromEntries(pipelines.map(p => [p, { south: result.walls[`${p}/south`], west: result.walls[`${p}/west`], north: result.walls[`${p}/north`], ratio: +ratio(p).toFixed(3) }]));
  const out = process.env.CITY_LOOK_OUT || 'artifacts/city-look';
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/highlight.json`, JSON.stringify(summary, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  expect(ratio('city-landmark-highlight')).toBeGreaterThanOrEqual(ratio('landmark-highlight'));
  expect(ratio('city-landmark-highlight')).toBeGreaterThan(1.25);
  // Unlit: the city's baked light (the rig's sun azimuth, lightRig.ts) still separates the faces.
  const unlit = ['south', 'west', 'north'].map(f => result.walls[`city-landmark-highlight-unlit/${f}`]);
  expect(Math.max(...unlit) / Math.min(...unlit)).toBeGreaterThan(1.15);
  // Not clipped: the sun side stays under the full highlight yellow's luma (~201).
  expect(result.walls['city-landmark-highlight/south']).toBeLessThan(200);
});

// Shadow fill (docs/LOOK.md §Light "Shadow fill", rendererShared/lightRig.ts SHADOW_FILL): under the shared rig a
// brick wall in another surface's cast shadow keeps part of the sun, so shadowed dark brick does not drop to
// near-black (the Nassaukade block and the Royal Palace, 2026-10-14), while a lit wall reads exactly as it did
// without shadows (no acne, sun side unchanged). Same harness as the city-look test: real materials, real rig,
// an invisible slab between the wall and the sun. Chunk walls carry no normal attribute, as in the game.
//   PW_PORT=4475 npx playwright test building-look -g "shadow fill" --project=desktop
const SHADOW_PIPELINES = ['generic', 'recipe', 'landmark', 'city-generic', 'city-recipe', 'city-landmark'];
test('shadow fill: brick in cast shadow stays readable, lit walls do not move', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one renderer is enough');
  // 24 software-GL renders of 6 pipelines: 204 s alone on a dev container (2026-12-18), so the old 240 s timed out
  // on CI whenever check:ground-spots and check:viaducts held the runner's cores (3 of 6 rest runs, 12-17/18).
  test.setTimeout(600_000);
  const { build } = await import('esbuild');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const bundle = await build({ entryPoints: ['src/canalRecall/look/lookParity.ts'], bundle: true, format: 'iife', globalName: 'LookParity', write: false, logLevel: 'error' });
  await page.route('**/canal-drive/__city-look.js', route => route.fulfill({ body: bundle.outputFiles[0].text, contentType: 'application/javascript' }));
  await page.route('**/canal-drive/__city-look.html', route => route.fulfill({ body: '<!doctype html><meta charset="utf-8"><script src="__city-look.js"></script>', contentType: 'text/html' }));
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/canal-drive/__city-look.html');
  const run = (hex: string, shadow?: { caster: boolean; shadowIntensity?: number }) => page.evaluate(({ hex, shadow, pipelines }) =>
    (window as any).LookParity.runLookParity({ hex, pipelines, shadow, brickUrl: new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href }), { hex, shadow, pipelines: SHADOW_PIPELINES });
  const rows: Record<string, Record<string, number>> = {};
  for (const hex of ['#808080', '#9a5240', '#6f4335']) {
    const plain = await run(hex), lit = await run(hex, { caster: false }), shaded = await run(hex, { caster: true });
    const sweep: Record<string, any> = {};
    for (const intensity of [1, 0.65, 0.55, 0.5, 0.45]) sweep[intensity] = await run(hex, { caster: true, shadowIntensity: intensity });
    for (const pipeline of SHADOW_PIPELINES) for (const face of ['south', 'west']) {
      const key = `${pipeline}/${face}`;
      rows[`${hex} ${key}`] = { noShadows: plain.walls[key], lit: lit.walls[key], shaded: shaded.walls[key], ...Object.fromEntries(Object.entries(sweep).map(([i, r]) => [`intensity${i}`, r.walls[key]])) };
    }
  }
  const out = process.env.CITY_LOOK_OUT || 'artifacts/city-look';
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/shadow-fill.json`, JSON.stringify(rows, null, 1));
  console.log(Object.entries(rows).map(([k, v]) => `${k.padEnd(30)} ${Object.entries(v).map(([a, b]) => `${a}=${b}`).join(' ')}`).join('\n'));
  expect(errors).toEqual([]);
  for (const pipeline of SHADOW_PIPELINES) {
    // The sun side does not move: a lit wall reads as it did with shadows off (and as docs/LOOK.md §Parity says).
    for (const face of ['south', 'west']) for (const hex of ['#808080', '#9a5240']) {
      const r = rows[`${hex} ${pipeline}/${face}`];
      expect(Math.abs(r.lit - r.noShadows), `${hex} ${pipeline}/${face} lit vs no shadows`).toBeLessThanOrEqual(1);
    }
    expect(Math.abs(rows[`#808080 ${pipeline}/south`].lit - SUN_SIDE_GREY[pipeline]), `${pipeline} sun side vs LOOK table`).toBeLessThanOrEqual(5);
    // At the 2026-10-14 fill (0.5) the city's reference brick in cast shadow stays readable on a sun-facing wall…
    const brick = rows[`#9a5240 ${pipeline}/south`];
    expect(brick['intensity0.5'], `#9a5240 ${pipeline}/south in shadow at fill 0.5`).toBeGreaterThanOrEqual(70);
    expect(brick['intensity0.5'], `#9a5240 ${pipeline}/south fill 0.5`).toBeGreaterThan(brick['intensity1'] + 8);
    // …and the rig's shadow depth 0.85 (2026-12-17, docs/LOOK.md §Light) reads as a deeper shadow: darker than the
    // same wall in sun and than the 0.5 fill, never darker than sky-only fill.
    expect(brick.shaded, `#9a5240 ${pipeline}/south shadow vs sun`).toBeLessThanOrEqual(brick.lit - 8);
    expect(brick.shaded, `#9a5240 ${pipeline}/south deeper than fill 0.5`).toBeLessThan(brick['intensity0.5']);
    expect(brick.shaded, `#9a5240 ${pipeline}/south above sky-only`).toBeGreaterThanOrEqual(brick['intensity1']);
  }
});
/**
 * Mid-grey brick, south wall, under the rig with no shadows. Legacy rig: docs/LOOK.md §Parity and §City look
 * (2026-10-13): generic 108.3, recipe 102.4, landmark 106.0, city-generic 105.1, city-recipe 109.2, city-landmark 109.2.
 * Sunny rig (look/sunny.ts, the default since 2026-10-16), measured with this harness: +12 to +20 on every pipeline.
 * One material (2026-10-16, shade ratio 0.55, lit facades diffuse-only with the measured walls' fallback exposure):
 * generic 124.5 -> 129.7 (the exposure: a grey with no white takes 1.106 linear like a measured wall), the others
 * +1.2 to +1.6 (the stronger sky fill lights a sun-side wall's sky half a little more at the same sun-wall exposure).
 * Unmeasured GLB brick takes the generic walls' sunlit gain (c2852927e, HISTORY "Brighter large-tier walls and pitched
 * roofs", #73): recipe 119.2 -> 124.7, toward generic 129.7. The city look's slots do not take it, as its chunks do not
 * (look/cityLook.ts slotTintBytes, #76), so the city rows were unchanged.
 * City look re-levelled against the sunny frame (2026-10-30, lane citylook-relevel): level 1 instead of the legacy
 * rig's 0.9, and the chunks and unrecorded brick take the sunny wall exposure like the default look's, so the city's
 * chunks draw exactly what the default look's do: city-generic 122.7 -> 143.0, city-recipe/landmark 127.3 -> 148.5
 * (this harness feeds the plain-look `generic` row the raw hex and the city rows the lifted city tint, as the game's
 * chunk data already carries it).
 */
const SUN_SIDE_GREY: Record<string, number> = { generic: 129.7, recipe: 124.7, landmark: 122.9, 'city-generic': 143.0, 'city-recipe': 148.5, 'city-landmark': 148.5 };

// A measured wall colour (material extras `tintSource: 'measured'`) survives the city look's brick clamp: the rendered brick swatch
// lands on the authored colour (the paint slot keeps authored colours, so it is the reference), the unmeasured one stays clamped.
test('a measured brick material renders at its authored colour, an unmeasured one stays inside the city range', async ({ page }) => {
  test.setTimeout(120_000);
  const hexes = ['#3a2a28', '#8a3e2e', '#d8d2c4'];
  // Sunny look (default since 2026-10-16): a measured wall is drawn at its sunlit exposure (look/sunny.ts
  // `sunlitMeasuredWall`: these hexes have no recorded white, so the measured median gain 1.106 in linear light).
  const specs = hexes.flatMap(hex => [
    { slot: 'paint', hex, label: 'authored' },
    { slot: 'brick', hex, label: 'unmeasured' },
    { slot: 'brick', hex, source: 'measured' as const, label: 'measured' },
    { slot: 'paint', hex: sunlitMeasuredWall(hex), label: 'sunlit' },
  ]);
  const { means } = await renderSpecs(page, specs, 4);
  const lum = ([r, g, b]: number[]) => (Math.max(r, g, b) + Math.min(r, g, b)) / 2 / 255;
  hexes.forEach((hex, i) => {
    const [authored, unmeasured, measured, sunlit] = means.slice(i * 4, i * 4 + 4).map(lum);
    expect(Math.abs(measured - sunlit), `${hex} measured at sunlit exposure`).toBeLessThan(0.03);
    expect(measured, `${hex} measured no darker than authored`).toBeGreaterThanOrEqual(authored - 0.005);
    // The mid brick sits inside the city range already; the dark and the pale one are what the clamp moves.
    if (i !== 1) expect(Math.abs(unmeasured - authored), `${hex} unmeasured is clamped`).toBeGreaterThan(0.05);
  });
});

// Re-fitted large recipes with measured walls and glass (intent `measured`): Apollohal's glazed hall (tan base #a2937e,
// dark glass #46545c from an overcast crop) and Houthavenkade 26's two fronts (yellow-brown #917b5c, #494341, reflective
// column glass #8e9ea4), compiled to GLB and drawn through the game's city look (BAG year brick) and its default recipe
// look. Measured walls land within 0.05 L of their authored hex (÷ the facing's baked shade). Measured glass keeps the
// sky (2026-10-14, user): the measured hue at the stock pane's lightness or lighter, so the dark hall glass draws about
// as light as the kit pane on the same front, never at its overcast hex. The two looks agree.
test('a re-fitted recipe GLB draws its measured walls at their colours and its measured glass sky-lit in both game looks', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one renderer is enough');
  test.setTimeout(240_000);
  await loadWallPage(page);
  const hsl = (rgb: number[]) => { const [r, g, b] = rgb.map(v => Math.max(0, Math.min(255, v)) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; const d = mx - mn; const h = d === 0 ? 0 : mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4); return [(h + 360) % 360, l]; };
  const hexRgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  for (const pilot of [PILOTS[0], PILOTS[1]]) {
    const { rows } = await measurePilot(page, pilot, ['city', 'legacy']);
    expect(rows.map(r => r.role).sort()).toEqual(pilot === PILOTS[0] ? ['glass', 'glass', 'kit glass', 'kit glass', 'wall', 'wall'] : ['glass', 'glass', 'kit glass', 'kit glass', 'wall', 'wall', 'wall', 'wall']);
    // The kit pane on the same front as it draws today (0.40 when this was written, 0.38 since).
    const pane = Math.max(...rows.filter(r => r.role === 'kit glass').map(r => hsl(r.unshaded)[1]));
    for (const r of rows) {
      expect(r.pixels, `${r.material} visible`).toBeGreaterThan(500);
      if (r.role === 'wall' || r.role === 'arch') expect(Math.abs(r.dL), `${r.pilot} ${r.material} ${r.path}: ${r.unshaded} vs ${r.authored}`).toBeLessThan(0.05);
      if (r.role === 'glass') {
        const [h, l] = hsl(r.unshaded), [ah, al] = hsl(hexRgb(r.authored)), dh = Math.abs(h - ah);
        expect(l, `${r.material} ${r.path}: ${r.unshaded} at least the kit pane's ${pane.toFixed(2)} or its own ${al.toFixed(2)}`).toBeGreaterThan(Math.max(al, pane) - 0.03);
        expect(l, `${r.material} ${r.path}: not washed out`).toBeLessThan(Math.max(al, pane) + 0.09);
        expect(Math.min(dh, 360 - dh), `${r.material} ${r.path}: measured hue ${ah.toFixed(0)}`).toBeLessThan(10);
      }
    }
    // Not the kit pane: the game's look draws a view over a dark room in it (look/glassReflect.ts), the default look a flat pane.
    for (const r of rows.filter(x => x.path === 'city' && x.role !== 'kit glass')) {
      const legacy = rows.find(x => x.path === 'legacy' && x.material === r.material)!;
      expect(Math.abs(r.dL - legacy.dL), `${r.material}: city and default look agree`).toBeLessThan(0.02);
    }
  }
});
