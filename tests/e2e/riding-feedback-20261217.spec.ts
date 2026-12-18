import { expect, type Page, test } from '@playwright/test';
import { useBundlesDir } from './helpers';

// Lane 5 of the 2026-12-17 feedback triage (docs/handoffs/feedback-triage-20261217.md): one check per pinned place, in
// Free Ride at the note's own rider position (context.player through the camera centre). Desktop only.
//   PW_PORT=4404 npx playwright test tests/e2e/riding-feedback-20261217.spec.ts --project=desktop
// Node pins for the same places: test:canal-car (stuck notes), freeRidePlaque.test.ts, placeSearchCity.test.ts,
// fpsCamera.test.ts.

type Pose = { lat: number; lng: number; bearing: number };

async function freeRide(page: Page, query = '', travelMode = 'car'): Promise<void> {
  await page.addInitScript(mode => {
    let seed = 0x5eed1234;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
    try {
      const k = 'canalRecall.preferences.v1', p = JSON.parse(localStorage.getItem(k) || '{}');
      localStorage.setItem(k, JSON.stringify({ ...p, travelMode: mode }));
    } catch { /* storage unavailable */ }
  }, travelMode);
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await useBundlesDir(page);
  await page.goto(`/canal-drive/?ride=free&${query}`);
  await page.waitForFunction(() => {
    const g = (window as any).canalRecallGame;
    return g?.state === 4 && g.freeRide && g.camera?.introOverview === 0;
  }, null, { timeout: 240_000 });
}

/** Put the rider at a pose, stopped; `hold` keeps it there (no physics), else it rides on with the keys. */
async function place(page: Page, pose: Pose, hold = true): Promise<void> {
  await page.evaluate(({ pose, hold }) => {
    const g = (window as any).canalRecallGame, w = g.osmLoader.latLngToWorld(pose.lat, pose.lng);
    if (hold) g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    Object.assign(g.player, { x: w.x, y: w.y, angle: (pose.bearing - 90) * Math.PI / 180, speed: 0, vx: 0, vy: 0 });
    g.camera.resetForRide?.(g.player);
  }, { pose, hold });
  await page.waitForTimeout(1500);
}

const plaque = (page: Page) => page.evaluate(() => (window as any).canalRecallGame._lastPlaqueName as string | undefined);

test.describe('riding feedback 2026-12-17', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop poses');
  test.setTimeout(420_000);

  test('Free Ride plaque names the deck, the track and the way (bcd21440, 56d184b2, 2203c245, 76b10d46)', async ({ page }) => {
    await freeRide(page);
    for (const [id, pose, want] of [
      ['bcd21440 Brug 69', { lat: 52.36262, lng: 4.88797, bearing: 30 }, /brug 69|spiegel/i],
      ['56d184b2 Nassaukade track', { lat: 52.374124, lng: 4.874962, bearing: 240 }, /nassaukade|hugo de groot/i],
      ['2203c245 Haarlemmersluis', { lat: 52.379206, lng: 4.894305, bearing: 163 }, /singel|haarlemmer/i],
      ['76b10d46 Houttuinen cycle bridge', { lat: 52.382503, lng: 4.889934, bearing: 213 }, /cycle path|haarlemmer/i],
    ] as const) {
      await place(page, pose);
      await expect.poll(() => plaque(page), { message: id, timeout: 10_000 }).toMatch(want);
    }
  });

  test('Cmd-K finds a street and an artwork (8cdb8afb Vijzelgracht, 82fa59f3 Erotica)', async ({ page }) => {
    await freeRide(page, 'farShells=0');
    await page.keyboard.press('Control+k');
    await page.locator('.pj-input').fill('Vijzelgracht');
    await expect(page.locator('.pj-item').first()).toContainText('Vijzelgracht');
    await expect(page.locator('.pj-item').first().locator('.pj-kind')).toHaveText('Street');
    await page.locator('.pj-input').fill('erwin de vries');
    await expect(page.locator('.pj-item', { hasText: 'Erotica' })).toBeVisible();
    await page.locator('.pj-input').fill('Vijzelgracht');
    await page.keyboard.press('Enter');
    // The jump starts a Free Ride on the Vijzelgracht (52.3610, 4.8912).
    await page.waitForFunction(() => {
      const g = (window as any).canalRecallGame, l = g.osmLoader, p = g.player;
      if (g.state !== 4 || !l) return false;
      const lat = l._lastCenterLat - (p.y - l._lastOffsetY) / (111320 * 3);
      const lng = l._lastCenterLng + (p.x - l._lastOffsetX) / (111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * 3);
      return Math.hypot((lat - 52.3610) * 111320, (lng - 4.8912) * 68000) < 400;
    }, null, { timeout: 240_000 });
  });

  test('street level: no neighbourhood line down the Jan van Galenstraat (56105a5c); no ghosted pand at Prinseneiland (cd7407dc)', async ({ page }) => {
    await freeRide(page, 'cam=fps');
    await place(page, { lat: 52.373188, lng: 4.851269, bearing: 69 });
    const hoods = () => page.evaluate(() => {
      const lines = (window as any).canalRecallGame.vectorMap._lines.hoods;
      return { meshes: lines.meshes.length, drawn: lines.meshes.filter((m: any) => m.fill.visible).length };
    });
    await expect.poll(async () => (await hoods()).meshes).toBeGreaterThan(0);
    expect((await hoods()).drawn, 'the boundary lines are not drawn at street level').toBe(0);
    // cd7407dc: the rider 2.5 m inside pand 0363100012177052; the eye stands outside it and nothing is ghosted.
    await place(page, { lat: 52.385699, lng: 4.886695, bearing: 34 });
    await page.waitForTimeout(3000);
    const eye = await page.evaluate(() => {
      const vm = (window as any).canalRecallGame.vectorMap;
      return { stuck: vm._lastFps?.stuckId ?? null, ghosted: vm._threeBuildings?.ghostedIds?.() ?? [] };
    });
    expect(eye.stuck, 'the first-person eye is not stuck inside a building').toBeNull();
    expect(eye.ghosted).not.toContain('NL.IMBAG.Pand.0363100012177052');
  });

  test('canal boat first person draws no hull around the eye (16a38443)', async ({ page }) => {
    await freeRide(page, 'cam=fps', 'boat');
    await page.waitForTimeout(3000);
    const boat = await page.evaluate(() => {
      const vm = (window as any).canalRecallGame.vectorMap;
      return { fps: !!vm._lastFps, visible: vm._playerBoat?.visible ?? null, mode: (window as any).canalRecallGame.travelMode };
    });
    expect(boat.mode).toBe('boat');
    expect(boat.fps, 'first person is drawn').toBe(true);
    expect(boat.visible, 'the hull is not drawn in first person').toBe(false);
  });

  // Walk-the-bike v2 (David, 2026-12-17): the Trapjesbrug's steps are carried over, the Desideriusbrug walked into the
  // bike-free Erasmuspark. Until the integrator publishes the staged extract, run with
  // STAGED_EXTRACTS_DIR=public/data/extracts/amsterdam/staging/walk-bridges-v1 (and BUNDLES_DIR for unbuilt bundles).
  test('stuck notes ride as pinned (607c81d9 roundabout rides; 36bb3f52 Trapjesbrug carried; 218082f3 Desideriusbrug walked)', async ({ page }) => {
    await freeRide(page);
    const ride = async (pose: Pose, seconds: number) => {
      await place(page, pose, false);
      await page.keyboard.down('ArrowUp');
      await page.waitForTimeout(seconds * 1000);
      await page.keyboard.up('ArrowUp');
      return page.evaluate(pose => {
        const g = (window as any).canalRecallGame, l = g.osmLoader, p = g.player;
        const lat = l._lastCenterLat - (p.y - l._lastOffsetY) / (111320 * 3);
        const lng = l._lastCenterLng + (p.x - l._lastOffsetX) / (111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * 3);
        return { lat, lng, moved: Math.hypot((lat - pose.lat) * 111320, (lng - pose.lng) * 68000) };
      }, pose);
    };
    // 607c81d9: north out of the Derkinderenstraat roundabout, straight on.
    const roundabout = await ride({ lat: 52.359230, lng: 4.840600, bearing: 0 }, 4);
    expect(roundabout.moved, `607c81d9: rides on through the roundabout (${roundabout.moved.toFixed(1)} m)`).toBeGreaterThan(20);
    // 36bb3f52 / 218082f3: hold the key and sample the rider (position, walking, the plaque's note) every 250 ms.
    const walk = async (pose: Pose, seconds: number) => {
      await place(page, pose, false);
      await page.keyboard.down('ArrowUp');
      const samples: Array<{ lat: number; lng: number; walking: boolean; note: string }> = [];
      for (let i = 0; i < seconds * 4; i++) {
        await page.waitForTimeout(250);
        samples.push(await page.evaluate(() => {
          const g = (window as any).canalRecallGame, l = g.osmLoader, p = g.player;
          return {
            lat: l._lastCenterLat - (p.y - l._lastOffsetY) / (111320 * 3),
            lng: l._lastCenterLng + (p.x - l._lastOffsetX) / (111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * 3),
            walking: !!p.walkingBike, note: g._plaqueNotes?.().restrictionNote ?? '',
          };
        }));
      }
      await page.keyboard.up('ArrowUp');
      return samples;
    };
    const metres = (s: { lat: number; lng: number }, lat: number, lng: number) => Math.hypot((s.lat - lat) * 111320, (s.lng - lng) * 68000);
    // 36bb3f52: west over the Trapjesbrug, carried up its steps at walking pace, to the Westerkade (52.37630, 4.87805).
    const trapjes = await walk({ lat: 52.376251, lng: 4.878320, bearing: 291 }, 8);
    const closest = Math.min(...trapjes.map(s => metres(s, 52.37630, 4.87805)));
    const notes = [...new Set(trapjes.filter(s => s.walking).map(s => s.note))];
    expect(closest, `36bb3f52: the bike is carried over the stepped bridge to the Westerkade (closest ${closest.toFixed(1)} m)`).toBeLessThan(6);
    expect(notes.some(n => /carry/i.test(n)), `36bb3f52: the plaque says to carry the bike (${notes.join(' | ')})`).toBe(true);
    // 218082f3: north from the landing over the Desideriusbrug into the Erasmuspark (junction 52.37448, 4.85192), walking.
    const desiderius = await walk({ lat: 52.373520, lng: 4.852352, bearing: 345 }, 12);
    const north = Math.max(...desiderius.map(s => s.lat));
    expect(north, `218082f3: the bike is walked over the Desideriusbrug into the park (furthest north ${north.toFixed(6)})`).toBeGreaterThan(52.37385);
    expect(desiderius.some(s => s.walking), '218082f3: walking pace on the bridge').toBe(true);
  });
});
