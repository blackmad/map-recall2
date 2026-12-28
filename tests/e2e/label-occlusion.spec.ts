import { test, expect, type Page } from '@playwright/test';
import { openRoute, waitForCity } from './helpers';

// POI labels behind buildings under ?engine=own (#129, user report 2026-10-31): on Eerste Constantijn Huygensstraat
// looking north from the Overtoom crossing (chase view), "Anmol" and "Snackbar Miriam" floated over the roofs of
// the blocks whose far side holds the shop. engine/labelOcclusion.ts hides a POI label whose shopfront faces away
// from the camera or whose sightline a nearer building blocks; the street-frontage shops stay labelled.
// Shops have carried their name on the front instead of a label since note f1a5483f; `?shopLabels=1` brings the labels
// back, and with them this street's many names to hide (what is labelled by default is hidden by the same code).
//
//   PW_PORT=4523 npx playwright test label-occlusion --project=desktop
//   LABEL_OCCLUSION_OUT=artifacts/label-occlusion also saves the before (occlusion off) and after frames.

const STAND = { lng: 4.87523, lat: 52.36262, bearing: 340 }; // 20 m south of the crossing, facing up the street
const HIDDEN = ['Anmol', 'Snackbar Miriam'];
const FRONTAGE = ['Albert Heijn', 'Kartika'];

async function teleport(page: Page, p: typeof STAND): Promise<void> {
  await page.evaluate(({ lng, lat, bearing }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
    const b = bearing * Math.PI / 180;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = Math.atan2(-Math.cos(b), Math.sin(b));
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
  }, p);
}

/**
 * Drawn POI labels the rendered city hides: the facades' own pick (prismPick) at the label's pixel hits another
 * building more than 6 m nearer than the spot the label is drawn at (its frontage, or its anchor), on the ground.
 * Independent of engine/labelOcclusion.ts's footprint walk; the user's question, "is it printed across a building?".
 */
const throughBuildings = (page: Page): Promise<string[]> => page.evaluate(() => {
  const vm = (window as any).canalRecallGame.vectorMap, tb = vm._threeBuildings, L = vm._labels, T = vm._sharedFrame.THREE;
  const { width: W, height: H } = vm.host.viewport();
  // The group every building cell hangs in, meshed here or ready-made.
  const M = [...tb.chunks.values(), ...tb.bakedEntries.values()].find((c: any) => c.mesh).mesh.parent.matrixWorld, upm = new T.Vector3().setFromMatrixColumn(M, 0).length();
  const inv = tb.camera.projectionMatrix.clone().invert();
  const pois = new Map<string, any>((L.pois ?? []).map((p: any) => [p.id, p]));
  const out: string[] = [];
  for (const l of L.placed) {
    const p = pois.get(l.id);
    if (l.kind !== 'poi' || !p) continue;
    const at = L.drawAt?.get(l.id) ?? (() => { return [...L.poiBuckets.values()].flat().find((e: any) => e.c.id === l.id)?.c.at; })();
    const hit = at && tb.inspectAtScreen(l.x, l.y, W, H);
    if (!hit) continue;
    const host = vm.labelOcclusion.at(p.lngLat);
    if (host && String(host.properties?.id) === String(hit.id)) continue;
    const nx = l.x / W * 2 - 1, ny = 1 - l.y / H * 2, near = new T.Vector3(nx, ny, -1).applyMatrix4(inv);
    const da = new T.Vector3(at[0], at[1], 0).applyMatrix4(M).distanceTo(near) / upm;
    const dh = new T.Vector3(nx, ny, hit.depth).applyMatrix4(inv).distanceTo(near) / upm;
    if (dh < da - 6) out.push(`${l.text} (${Math.round(da - dh)} m)`);
  }
  return out;
});

const placedPois = (page: Page, occlusion: boolean): Promise<string[]> => page.evaluate(async on => {
  const vm = (window as any).canalRecallGame.vectorMap;
  vm.labelOcclusionOn = on;
  await new Promise(r => setTimeout(r, 1200)); // the switch forces a full placement on the next frame
  return vm._labels.placed.filter((l: { kind: string }) => l.kind === 'poi').map((l: { text: string }) => l.text);
}, occlusion);

test('a POI label behind a nearer building is not drawn; the street-frontage labels still are', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1800, height: 1100 });
  await openRoute(page, { query: '?shopLabels=1', viewMode: 'chase' });
  expect(await page.evaluate(() => (window as any).canalRecallGame.vectorMap.engine)).toBe('own');
  await teleport(page, STAND);
  await page.waitForTimeout(2500);
  await teleport(page, STAND); // the game re-routes after the first jump; pin the spot again
  await waitForCity(page);
  await page.waitForTimeout(3000);

  const out = process.env.LABEL_OCCLUSION_OUT;
  const off = await placedPois(page, false);
  if (out) await page.screenshot({ path: `${out}/before-occlusion.png` });
  const on = await placedPois(page, true);
  if (out) await page.screenshot({ path: `${out}/after-occlusion.png` });
  console.log(JSON.stringify({ off, on }));

  // Every drawn POI the city hides, counted at the same pose by the facades' own pick, which knows nothing of the walk
  // (lane materials 2026-10-31): with the test off a name is printed across a nearer block, with it on none is.
  // Asked looking due north: since the camera rides lower, the names at the report's own heading stand clear of the blocks,
  // and here Arjan bloemen is printed across one 33 m nearer.
  await teleport(page, { ...STAND, bearing: 0 });
  await page.waitForTimeout(2500);
  await placedPois(page, false);
  const throughOff = await throughBuildings(page);
  await placedPois(page, true);
  const throughOn = await throughBuildings(page);
  const occluded = await page.evaluate(() => (window as any).canalRecallGame.vectorMap._labels.stats.occluded);
  console.log(JSON.stringify({ throughOff, throughOn }));
  expect(throughOff.length, 'the pose shows the bug without the test').toBeGreaterThanOrEqual(1);
  expect(throughOn, 'POI labels printed across a nearer building').toEqual([]);
  await teleport(page, STAND);
  await page.waitForTimeout(2500);
  await placedPois(page, true);

  for (const name of HIDDEN) {
    // From the lower camera these two no longer compete at the report's heading; the pose above shows the test at work.
    expect(on, `${name} sits behind a nearer roof: not drawn`).not.toContain(name);
  }
  for (const name of FRONTAGE) expect(on, `${name} faces the street: still drawn`).toContain(name);
  expect(occluded, 'occlusion hid something at the full placement where a name was printed across a block').toBeGreaterThan(0);
});

test('riding: between full placements no street or water name stays drawn behind a building, at a bounded cost', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1800, height: 1100 });
  await openRoute(page, { query: '?shopLabels=1', viewMode: 'chase' });
  await teleport(page, STAND);
  await page.waitForTimeout(2500);
  await teleport(page, STAND);
  await waitForCity(page);
  // A player who has learned every street and canal name, with the street-labels toggle (D) on: they may all be named.
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, d = g.vectorMap._labels.data;
    if (!(g._mapLabelNames instanceof Set)) g._mapLabelNames = new Set();
    for (const s of [...d.streets, ...d.waterLines]) if (s.name) g._mapLabelNames.add(s.name);
    g.vectorMap.setLabelsVisible(true);
  });
  await page.waitForTimeout(2000);
  // Ride north up the street for 5 s; every 250 ms, ask the occlusion test about every drawn street and water name.
  const s0 = await page.evaluate(() => { const L = (window as any).canalRecallGame.vectorMap._labels; return { ...L.stats }; });
  await page.evaluate(() => { const p = (window as any).canalRecallGame.player; delete p.handleInput; });
  await page.keyboard.down('ArrowUp');
  // A copy that went behind a building is re-tested within one round of the per-frame round-robin (8 sightlines a
  // frame, ~10-30 drawn names): it may be caught in one sample, never in two in a row (250 ms apart).
  const stale: string[] = [];
  let lines = 0, last = new Set<string>();
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(250);
    const r = await page.evaluate((sample) => {
      const L = (window as any).canalRecallGame.vectorMap._labels, out = { lines: 0, hidden: [] as string[] }, copies = new Map<string, number>();
      for (const l of L.placed) {
        const n = copies.get(l.id) ?? 0; copies.set(l.id, n + 1);
        if ((l.kind !== 'street' && l.kind !== 'water') || !l.anchors?.length || !L.lineTest) continue;
        out.lines++;
        // Every drawn copy (a long street repeats), under a fresh probe key each sample: judged from the shown side,
        // so only a name clearly behind a building (beyond the hysteresis margin) counts, as the layer judges it.
        if (L.lineTest(`probe${sample}:${l.id}@${n}`, l.anchors)) out.hidden.push(`${l.text} #${n}`);
      }
      return out;
    }, i);
    lines += r.lines;
    for (const h of r.hidden) if (last.has(h)) stale.push(h);
    last = new Set(r.hidden);
  }
  await page.keyboard.up('ArrowUp');
  const s1 = await page.evaluate(() => { const L = (window as any).canalRecallGame.vectorMap._labels; return { ...L.stats }; });
  const frames = s1.winnersOnly - s0.winnersOnly;
  const usPerFrame = (s1.betweenMs - s0.betweenMs) * 1000 / Math.max(1, frames);
  console.log(JSON.stringify({ lines, stale, frames, usPerFrame: +usPerFrame.toFixed(1), sightlinesPerFrame: +((s1.betweenSightlines - s0.betweenSightlines) / Math.max(1, frames)).toFixed(2) }));
  expect(lines, 'street names are drawn on this ride').toBeGreaterThan(0);
  expect(frames, 'frames between full placements happened').toBeGreaterThan(20);
  expect(stale, 'street or water names still drawn 250 ms after a building hid them').toEqual([]);
  // 8 sightlines a frame at ~20 us each (lab 2026-11-01: 140-200 us on the M4 Pro).
  expect(usPerFrame, 'between-pass occlusion cost per frame (us)').toBeLessThan(500);
});
