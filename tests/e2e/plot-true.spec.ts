// Rule 9, plot-true (lane BA, 2026-11-13): every house the game draws keeps its walls on its BAG plot, within 0.2 m.
// At fixed spots across Centrum on the default world (compiled cells, own engine), read the drawn wall vertices of every
// generic building in the near chunks and baked cells around the rider (`?keepVerts=1` keeps the CPU copies), place them
// with the layer's own local → Mercator transform, and measure how far the plot's corners are from the nearest drawn wall.
// Not how far anything stands outside the plot, as until 2026-12-26: shop awnings, hanging signs, steps, bays and balconies
// do, rightly, on 2,321 of 19,103 houses. A house off its plot leaves its corners bare instead. A quarter of them, not half:
// between neighbours no wall is drawn, so a terraced house can have two corners without one. In a big block more can be bare,
// but then the walls it has lie on the plot's edge; round a tower only its eaves may be drawn, 0.3 m outside on every side.
// Neither is a house that has moved: there the walls have all gone one way.
// The fault this holds: Haarlemmerdijk 29 was drawn 1.58 m off its plot by the facade layer's mean-radius metre. The
// same shift, put on every house here, has to be seen (MOVED_M); the house itself is part of a hand-made block now.
//   PW_PORT=<port> npx playwright test tests/e2e/plot-true.spec.ts --project=desktop   (npm run test:plot-true)
//   PLOT_TRUE_OUT=<file.json> writes the per-building report.
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GAME_ORIGIN, GAME_FRAME_SCALE } from '../../src/canalRecall/ownGround/gameFrame';
import { FRAME_MERCATOR_FROM_LOCAL } from '../../src/canalRecall/rendererShared/worldFrame';
import { openRoute, settleWorld } from './helpers';

/** Rule 9's tolerance. 99 of 100 houses are within 0.08 m (2026-12-26). */
const TOL_M = 0.2;
/** How far the pinned fault stood off, and the share of the houses that has to fail when all are moved by it. */
const MOVED_M = 1.58, MOVED_SEEN = 0.99;
/** Wall band: vertices below this share of the building's height (eaves overhangs and roofs above it are not walls). */
const WALL_BAND = 0.7;

type Spot = { name: string; key: string; lngLat: [number, number]; headingDeg: number; fps: Record<string, unknown>; width: number; height: number };
const SPOTS: Spot[] = JSON.parse(readFileSync(new URL('./fixtures/plot-true-spots.json', import.meta.url), 'utf8')).spots;

async function openPage(page: Page): Promise<void> {
  await openRoute(page, { travelMode: 'car', query: `?engine=own&cam=fps&keepVerts=1${process.env.PLOT_TRUE_QUERY ?? ''}`, abortHeavyTiles: true });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame, vm = g.vectorMap;
    g.player.handleInput = () => {};
    if (!vm.fpsCameraOn()) vm.setFpsCamera(true);
    vm.solveFps = function solveFpsPlotTrue(this: any) { const p = (window as any).__plotTruePose; this._lastFps = { pose: p, backM: 0, stuckId: null, elevation: 0 }; return p; };
  });
}

async function setPose(page: Page, spot: Spot): Promise<void> {
  await page.evaluate(({ lngLat, headingDeg, fps }) => {
    const w = window as any, g = w.canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    w.__plotTruePose = fps;
    g.state = 4;
  }, spot);
}

/** Off its plot: a quarter of the corners bare, their walls all gone the same way and standing outside it, and half the walls not on its edge. */
const isOff = (r: Row) => r.offM > TOL_M && r.goneM > TOL_M && r.sticksOutM > Math.max(TOL_M, r.offM / 4) && r.edgeM > 0.05;

type Row = { id: string; layer: string; corners: number; walls: number; offM: number; goneM: number; edgeM: number; sticksOutM: number };

/** In the page, for every drawn generic building, metres: how far a quarter of its plot's corners are from the nearest drawn wall
 *  at least (`offM`), how far and in one direction half of them have gone (`goneM`), how far half its walls are from the plot's edge (`edgeM`), and what stands farthest outside the plot. `movedM` measures as if everything were drawn that far east. */
async function measure(page: Page, wallBand: number, movedM = 0): Promise<{ rows: Row[]; noCpu: number }> {
  return page.evaluate(([band, movedM, origin, scale, frame]) => {
    const vm = (window as any).canalRecallGame.vectorMap, tb = vm._threeBuildings;
    const M: number[] = tb.transform.elements;
    const R = 6378137;
    // The plot where the ground draws it: the city's one flat frame (rendererShared/worldFrame.ts), not true Mercator, which
    // that frame leaves by 0.4 m at 2 km from its origin, houses and streets alike.
    const merc = (lng: number, lat: number) => [frame[0] * (lng - origin.lng) * scale.kx + frame[12], frame[5] * (lat - origin.lat) * scale.ky + frame[13]];
    const latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
    const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    const rows: any[] = []; let noCpu = 0;
    const visit = (layer: string, source: any[], ranges: Map<string, { start: number; count: number }>, geometry: any, unit: number, offset: number[]) => {
      const pos = geometry?.getAttribute?.('position');
      if (!pos) return;
      if (!pos.array) { noCpu++; return; }
      for (const f of source) {
        const id = String(f?.properties?.id ?? ''), r = ranges.get(id);
        if (!r || tb.hidden?.has?.(id)) continue;
        const polys = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates : [];
        const rings: number[][][] = polys.map((p: any) => p[0].map(([lng, lat]: number[]) => merc(lng, lat)));
        if (!rings.length) continue;
        // The wall band from the building's own lowest vertex (the own ground lifts whole buildings).
        let zMin = Infinity, zMax = -Infinity;
        for (let k = r.start; k < r.start + r.count; k++) { const z = pos.getZ(k) * unit + offset[2]; if (z < zMin) zMin = z; if (z > zMax) zMax = z; }
        const top = zMin + band * (zMax - zMin);
        let walls = 0, sticksOutM = 0; const edge: number[] = [];
        const plot = rings[0].slice(0, -1), bare = plot.map(() => Infinity), goneX = plot.map(() => 0), goneY = plot.map(() => 0), mercM = 2 * Math.PI * R * Math.cos(latOf(plot[0][1]) * Math.PI / 180);
        for (let k = r.start; k < r.start + r.count; k++) {
          const lx = pos.getX(k) * unit + offset[0], ly = pos.getY(k) * unit + offset[1], lz = pos.getZ(k) * unit + offset[2];
          if (lz > top) continue;
          walls++;
          const x = M[0] * lx + M[12] + movedM / mercM, y = M[5] * ly + M[13];
          for (let c = 0; c < plot.length; c++) { const m = Math.hypot(plot[c][0] - x, plot[c][1] - y) * mercM; if (m < bare[c]) { bare[c] = m; goneX[c] = (x - plot[c][0]) * mercM; goneY[c] = (y - plot[c][1]) * mercM; } }
          let inside = false, d = Infinity;
          for (const ring of rings) {
            for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
              const [xi, yi] = ring[i], [xj, yj] = ring[j];
              if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
              const ex = xj - xi, ey = yj - yi, L = ex * ex + ey * ey;
              const u = L ? Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / L)) : 0;
              d = Math.min(d, Math.hypot(x - xi - u * ex, y - yi - u * ey));
            }
          }
          edge.push(d * mercM);
          if (inside) continue;
          if (d * mercM > sticksOutM) sticksOutM = d * mercM;
        }
        rows.push({ id: id.replace(/^NL\.IMBAG\.Pand\./, ''), layer, corners: plot.length, walls, offM: walls ? +bare.sort((a, b) => a - b)[plot.length >> 2].toFixed(3) : 0, goneM: walls ? +Math.hypot(middle(goneX), middle(goneY)).toFixed(3) : 0, edgeM: walls ? +middle(edge).toFixed(3) : 0, sticksOutM: +sticksOutM.toFixed(3) });
      }
    };
    for (const [key, c] of tb.chunks.entries()) if (key.startsWith('near:') && c.mesh) visit(key, c.source ?? [], c.ranges, c.mesh.geometry, 1, [0, 0, 0]);
    for (const [key, e] of tb.bakedEntries.entries()) if (e.mesh) visit(`baked:${key}`, tb.bakedSources.get(key) ?? [], e.ranges, e.mesh.geometry, e.mesh.scale.x || 1, e.mesh.position.toArray());
    return { rows, noCpu };
  }, [wallBand, movedM, GAME_ORIGIN, GAME_FRAME_SCALE, [...FRAME_MERCATOR_FROM_LOCAL]] as const);
}

test('plot-true: drawn generic walls stay on their BAG plots', async ({ page }) => {
  test.setTimeout(120_000 + SPOTS.length * 90_000);
  await page.setViewportSize({ width: SPOTS[0].width, height: SPOTS[0].height });
  // BUNDLES_DIR=<dir> serves *.bundle.js from a scratch build (as house-frames.spec.ts): a source change before its bundles.
  const bundles = process.env.BUNDLES_DIR ? resolve(process.env.BUNDLES_DIR) : '';
  if (bundles) await page.context().route(/\/canal-drive\/js\/([\w-]+\.bundle\.js)(\?.*)?$/, route => {
    const file = join(bundles, /\/([\w-]+\.bundle\.js)/.exec(route.request().url())![1]);
    return existsSync(file) ? route.fulfill({ path: file, contentType: 'application/javascript' }) : route.continue();
  });
  await openPage(page);
  const report: Record<string, unknown> = {};
  const seen = new Map<string, Row>();
  for (const spot of SPOTS) {
    await setPose(page, spot); await page.waitForTimeout(1200); await setPose(page, spot);
    await settleWorld(page, spot.key, 60_000); await setPose(page, spot);
    const { rows, noCpu } = await measure(page, WALL_BAND);
    const near = rows.filter(r => r.layer.startsWith('near:'));
    const moved = (await measure(page, WALL_BAND, MOVED_M)).rows.filter(r => r.walls), caught = moved.filter(r => isOff(r)).length / moved.length;
    report[spot.name] = { buildings: rows.length, near: near.length, noCpu, caught, worst: [...rows].sort((a, b) => b.offM - a.offM).slice(0, 10) };
    for (const r of rows) { const prev = seen.get(r.id); if (!prev || r.offM > prev.offM) seen.set(r.id, r); }
    expect(near.length, `${spot.name}: no near-chunk buildings read (keepVerts not honoured?)`).toBeGreaterThan(20);
    expect(caught, `${spot.name}: houses seen to be off when all stand ${MOVED_M} m off`).toBeGreaterThan(MOVED_SEEN);
  }
  const all = [...seen.values()], failures = all.filter(r => isOff(r)).map(r => `${r.id} (${r.layer}, ${r.corners} corners) ${r.offM.toFixed(2)} m off its plot`);
  const off = all.map(r => r.offM).sort((a, b) => a - b);
  report.summary = { buildings: all.length, irregular: all.filter(r => r.corners > 4).length, overTol: failures.length, maxM: off.at(-1), p95M: off[Math.floor(all.length * 0.95)], sticksOut: all.filter(r => r.sticksOutM > 0.35).length };
  if (process.env.PLOT_TRUE_OUT) writeFileSync(process.env.PLOT_TRUE_OUT, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report.summary));
  expect(failures, `${failures.length} buildings drawn off their plot (> ${TOL_M} m):\n${failures.slice(0, 40).join('\n')}`).toEqual([]);
});
