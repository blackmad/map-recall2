/**
 * Which tier draws a pand in the page (lane canal-stoops round 5): for each pinned pand at a depth pose, every buildings
 * chunk that holds a vertex range for it (key prefix near:/extras:/coarse..., range ids with their suffixes), the
 * `hidden` attribute state of that range (0 drawn), triangles, plus `tierAt` at the pand, the kit/landmark hides and
 * whether a baked shell is installed. Asks the page, not the code.
 *
 *   OWNER_POSES=dice-keizersgracht-175658 OWNER_PANDS=0363100012175658,0363100012175645 OWNER_FLAGS=stoops=1 \
 *     PW_PORT=4747 bash /tmp/canal-pw.sh npx playwright test tests/e2e/stoop-owner.spec.ts --project=desktop --workers=1
 *
 * OWNER_POSES=all takes every pose; a plain run (the nightly checks) the two Brederodestraat ones.
 * Writes artifacts/stoop-owner/<OWNER_OUT|run>/<pose>.json.
 */
import { test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openRoute, settleForShot } from './helpers';
import { DEPTH_POSES } from '../../scripts/perf/framePoses';

const OUT = join('artifacts', 'stoop-owner', process.env.OWNER_OUT || 'run');
const FLAGS = (process.env.OWNER_FLAGS || '').replace(/^[?&]/, '');
const ONLY = (process.env.OWNER_POSES || '').split(',').filter(Boolean);
const PANDS = (process.env.OWNER_PANDS || '').split(',').filter(Boolean);
const POSES = ONLY.includes('all') ? DEPTH_POSES : DEPTH_POSES.filter(p => ONLY.length ? ONLY.includes(p.name) : p.name.startsWith('brederode-'));

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

async function setPose(page: Page, lngLat: readonly [number, number], headingDeg: number): Promise<void> {
  await page.evaluate(({ lngLat, headingDeg }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader;
    const mLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180), ppm = 3;
    g.player.x = l._lastOffsetX + (lngLat[0] - l._lastCenterLng) * mLng * ppm;
    g.player.y = l._lastOffsetY - (lngLat[1] - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = (headingDeg - 90) * Math.PI / 180;
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.player.handleInput = () => {};
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
    g.state = 4;
  }, { lngLat, headingDeg });
}

test('stoop owner: which tier draws each pand', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport is enough');
  test.setTimeout(900_000);
  const query = `?engine=own&cam=fps${FLAGS ? `&${FLAGS}` : ''}`;
  await openRoute(page, { travelMode: 'car', query, abortHeavyTiles: true });
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (!vm.fpsCameraOn()) vm.setFpsCamera(true); });
  mkdirSync(OUT, { recursive: true });
  for (const pose of POSES) {
    await setPose(page, pose.rider, pose.bearing);
    await page.waitForTimeout(3000);
    await setPose(page, pose.rider, pose.bearing);
    const settle = await settleForShot(page, pose.name, 180_000);
    await page.waitForTimeout(1500);
    const report = await page.evaluate((pands: string[]) => {
      const vm = (window as any).canalRecallGame.vectorMap, tb = vm._threeBuildings;
      const out: any = { search: location.search, layers: Object.keys(vm).filter(k => /^_[a-z]/i.test(k) && vm[k] && typeof vm[k] === 'object').slice(0, 80), pands: {} };
      // Meshed here, and ready-made in the compiled world's cells.
      const drawn: Array<[string, any]> = [...tb.chunks, ...[...tb.bakedEntries].map(([key, e]: [string, any]) => [`baked:${key}`, e] as [string, any])];
      const chunkSummary: any[] = [];
      for (const [key, entry] of drawn) {
        if (!entry?.mesh) continue;
        chunkSummary.push({ key, sample: [...(entry.ranges?.keys?.() ?? [])].slice(0, 6), ranges: entry.ranges?.size ?? 0, coarse: !!entry.mesh.userData.coarse, bakedCoarse: !!entry.mesh.userData.bakedCoarse, visible: entry.mesh.visible });
      }
      out.chunks = chunkSummary;
      for (const id of pands) {
        const hits: any[] = [];
        for (const [key, entry] of drawn) {
          if (!entry?.mesh || !entry.ranges) continue;
          const hidden = entry.mesh.geometry.getAttribute('hidden');
          for (const [rid, r] of entry.ranges as Map<string, { start: number; count: number }>) {
            if (!rid.includes(id) && !rid.includes(id.replace(/^0363100012/, ''))) continue;
            const states = new Set<number>(); if (hidden) for (let k = r.start; k < r.start + r.count; k += Math.max(1, Math.floor(r.count / 16))) states.add(hidden.array[k]);
            hits.push({ key, range: rid, vertices: r.count, hidden: [...states], meshVisible: entry.mesh.visible });
          }
        }
        out.pands[id] = {
          hits,
          inHidden: tb.hidden?.has?.(id) ?? null, inGhosted: tb.ghosted?.has?.(id) ?? null,
          hiddenBy: tb.hiddenBy ? [...tb.hiddenBy.entries()].filter(([, s]: any) => s?.has?.(id)).map(([k]: any) => k) : null,
          installedDetail: tb.installedDetailIds?.has?.(id) ?? null,
        };
      }
      return out;
    }, PANDS);
    writeFileSync(join(OUT, `${pose.name}.json`), JSON.stringify({ pose: pose.name, flags: FLAGS, settle, ...report }, null, 1));
    console.log(pose.name, JSON.stringify(Object.fromEntries(Object.entries(report.pands).map(([id, p]: any) => [id, p.hits.map((h: any) => `${h.key}|${h.range}|${h.vertices}|h${h.hidden.join('/')}`).concat(p.hiddenBy?.length ? [`hiddenBy:${p.hiddenBy}`] : [])]))));
  }
});
