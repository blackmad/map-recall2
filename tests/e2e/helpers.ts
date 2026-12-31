import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, type Page } from '@playwright/test';

declare global {
  interface Window {
    canalRecallGame?: { state: number; player?: { x: number } | null };
  }
}

/**
 * Setup-rail selects stay in the DOM for tests/legacy wiring but are `hidden`
 * (enamel ChoiceRow is the visible control). Playwright refuses selectOption on
 * invisible nodes unless forced — that is why CI burned 15 minutes on retries.
 */
export async function setHiddenSelect(page: Page, id: string, value: string): Promise<void> {
  await page.locator(`#${id}`).selectOption(value, { force: true });
}

export type OpenRouteOptions = {
  /** The page refuses WebGL on purpose: the ride runs on nullWorldView, so skip the own-engine check. */
  nullWorld?: boolean;
  /** For specs about the question cards: a rider who has met every name before (metBefore). */
  metBefore?: boolean;
  travelMode?: 'boat' | 'car' | 'transit';
  viewMode?: 'north' | 'heading' | 'chase';
  seedRandom?: boolean;
  abortHeavyTiles?: boolean;
  /** Jump straight into racing after the player spawns. */
  enterRacing?: boolean;
  playerTimeoutMs?: number;
  /** Seed for Math.random, so different values give different routes. */
  seed?: number;
  /** Query string for the page URL, e.g. `?streetChunks=0`. */
  query?: string;
  /** Steering scheme; phones default to 'street' (follow the street). */
  controlMode?: 'street' | 'relative' | 'absolute';
};

/**
 * Page setup every ride spec shares. The own engine (src/canalRecall/engine/ownWorldView.ts) is the only world view
 * since MapLibre was deleted (2026-11-27), so `ENGINE=` and `?engine=` no longer choose anything; this only applies
 * `BUNDLES_DIR`. openRoute calls it; specs that `goto` themselves call it.
 */
export async function useEngine(page: Page): Promise<void> {
  await useBundlesDir(page);
}

/**
 * `BUNDLES_DIR=<dir>` serves the game's `*.bundle.js` from a scratch build instead of the committed ones (lanes build
 * their bundles outside the tree; the integrator rebuilds the committed ones). Bundles missing there are served as usual.
 */
export async function useBundlesDir(page: Page): Promise<void> {
  // `WORLD_DIR=<dir>` serves world-v1 (tiles.json, cells, far/, shells/) from a staged compile, as aerial-pan.mjs does.
  const world = process.env.WORLD_DIR;
  if (world) await page.route(/\/data\/extracts\/amsterdam\/world-v1\/([\w/.-]+?)(\?.*)?$/, route => {
    const file = join(world, /\/world-v1\/([\w/.-]+?)(\?.*)?$/.exec(route.request().url())![1]);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: file.endsWith('.json') ? 'application/json' : 'application/octet-stream' }) : route.continue();
  });
  // `STAGED_CANAL_DIR=<dir>` serves any /canal-drive/<path> file that exists under <dir>/<path> (a lane's staged
  // ordinary-buildings-data/catalogue.json and models/ordinary-buildings/*.glb), so a lane can frame its staged installs
  // without touching the committed catalogue; files missing there are served as usual.
  const staged = process.env.STAGED_CANAL_DIR;
  if (staged) await page.route(/\/canal-drive\/((?:ordinary-buildings-data|models)\/[\w/.-]+?)(\?.*)?$/, route => {
    const file = join(staged, /\/canal-drive\/([\w/.-]+?)(\?.*)?$/.exec(new URL(route.request().url()).pathname)![1]);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: file.endsWith('.json') ? 'application/json' : file.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream' }) : route.continue();
  });
  // `STAGED_EXTRACTS_DIR=<dir>` serves any /data/extracts/amsterdam/<file> (not world-v1) that exists as <dir>/<file>: a
  // lane's staged extract (shop-templates.json from build-templates.ts without --publish) under ?world=live.
  const extracts = process.env.STAGED_EXTRACTS_DIR;
  if (extracts) await page.route(/\/data\/extracts\/amsterdam\/([\w.-]+\.json)(\?.*)?$/, route => {
    const file = join(extracts, new URL(route.request().url()).pathname.split('/').pop()!);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: 'application/json' }) : route.continue();
  });
  const dir = process.env.BUNDLES_DIR;
  if (!dir) return;
  await page.route(/\/canal-drive\/js\/([\w-]+\.bundle\.js)(\?.*)?$/, route => {
    const file = join(dir, new URL(route.request().url()).pathname.split('/').pop()!);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: 'application/javascript' }) : route.continue();
  });
}

/** Boot Canal Recall, set prefs via the hidden selects, and start a route. */
export async function openRoute(page: Page, options: OpenRouteOptions = {}): Promise<void> {
  const {
    travelMode = 'car',
    viewMode,
    seedRandom = true,
    abortHeavyTiles = true,
    enterRacing = true,
    playerTimeoutMs = 90_000,
    seed: seedValue = 0x5eed1234,
    query = '',
    controlMode,
    nullWorld = false,
    metBefore: met = false,
  } = options;

  if (seedRandom) {
    await page.addInitScript((initial: number) => {
      let seed = initial;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 0x100000000;
      };
    }, seedValue);
  }
  if (abortHeavyTiles) {
    await page.route(/3dbag|cesium3dtiles/i, (route) => route.abort());
  }
  await useEngine(page);

  await page.goto(`/canal-drive/${query}`);
  // The start-up holds the page's main thread, and a hosted runner drawing in software can need more than the default 10 s
  // for it (nightly driving, 25 Dec: the harness ended here before its first drive). Same patience as the player below.
  await expect.poll(() => page.evaluate(() => Boolean(window.canalRecallGame)), { timeout: playerTimeoutMs }).toBe(true);
  if (!nullWorld) expect(await page.evaluate(() => (window.canalRecallGame as any).vectorMap?.engine), 'the own engine is the world view').toBe('own');
  await expect(page.locator('#route-card')).toBeVisible();
  await setHiddenSelect(page, 'travel-mode', travelMode);
  if (viewMode) await setHiddenSelect(page, 'view-mode', viewMode);
  if (controlMode) {
    await page.evaluate(mode => {
      const g = window.canalRecallGame as unknown as { _overlay: { store: { patchPrefs(p: object, z: unknown): void } }; _overlayZoom(): unknown };
      g._overlay.store.patchPrefs({ controlMode: mode }, g._overlayZoom());
    }, controlMode);
  }
  await page.locator('#route-card').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect.poll(
    () => page.evaluate(() => Boolean(window.canalRecallGame?.player?.x)),
    { timeout: playerTimeoutMs },
  ).toBe(true);
  if (met) await metBefore(page);
  if (enterRacing) {
    await page.evaluate(() => { window.canalRecallGame.state = 4; });
  }
}

/**
 * A rider who has met every street, bridge, water and landmark on earlier rides, and is asked streets on the card.
 * Teach first (game/teachFirst.ts) asks nothing on a first ride and never asks a name it has not shown, and at Medium
 * a met street is asked by steering (game/junctionCall.ts), so a new profile never sees the cards. This ride keeps
 * its own ask budget too, not the one card a minute.
 */
export async function metBefore(page: Page): Promise<void> {
  await page.evaluate(() => {
    const g = window.canalRecallGame as any;
    g.recall.hasMet = () => true;
    g.recall.hasMetAny = () => true;
    g._landmarkNamesSeenBefore = () => g.landmarks.map((landmark: { name: string }) => landmark.name);
    g._junctionCallsOn = () => false;
    g.maxAsksPerMinute ??= g._prefs().maxAsksPerMinute;
    g._junctionCall = null;
    g._metMemo = null;
    if (g._teachRide) g._teachRide = { firstRide: false, metNames: [] };
    g.revealedNames.clear();
  });
}

/**
 * Do `work` (waiting for the city) without painting the screen, on a machine that draws in software. The city arrives a piece
 * or two per frame, and there a frame of it takes seconds: the wait at the start of a ride was over 200 s, and is 26 s like
 * this (2026-12-26). Only draws to the canvas are left out: what the game draws for itself (shadows, textures) is made as
 * always, and the whole picture is drawn once more before this returns. With a graphics card nothing changes.
 */
export async function withoutPainting<T>(page: Page, work: () => Promise<T>): Promise<T> {
  await page.evaluate(() => {
    const w = window as any;
    if (w.__unpainted === undefined) {
      const P = WebGL2RenderingContext.prototype as any, offScreen = new WeakSet<object>(), bind = P.bindFramebuffer;
      const probe = document.createElement('canvas').getContext('webgl2'), info = probe?.getExtension('WEBGL_debug_renderer_info');
      const software = !!info && /swiftshader|llvmpipe|software/i.test(String(probe!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
      probe?.getExtension('WEBGL_lose_context')?.loseContext();
      w.__unpainted = 0;
      if (software && !w.__noDraw) {
        const live = w.canalRecallGame?.vectorMap?.host?.renderer?.getContext?.();
        if (live?.getParameter(live.FRAMEBUFFER_BINDING)) offScreen.add(live);
        P.bindFramebuffer = function (target: number, buffer: unknown) {
          if (target !== this.READ_FRAMEBUFFER) { if (buffer) offScreen.add(this); else offScreen.delete(this); }
          return bind.call(this, target, buffer);
        };
        for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
          const draw = P[name];
          P[name] = function (...args: unknown[]) { if (!w.__unpainted || offScreen.has(this)) return draw.apply(this, args); };
        }
      }
    }
    w.__unpainted++;
  });
  try { return await work(); } finally {
    await page.evaluate(() => { const w = window as any; if (--w.__unpainted === 0) w.canalRecallGame?.vectorMap?.host?.redraw?.(); }).catch(() => {});
  }
}

/** Wait until nothing the camera sees is still loading (engine/settle.ts). */
export async function waitForCity(page: Page, timeoutMs = 240_000): Promise<void> {
  await withoutPainting(page, () => expect.poll(() => page.evaluate(() => (window as any).canalRecallGame.vectorMap.pendingWork().join(', ')),
    { timeout: timeoutMs, intervals: [500], message: 'still loading' }).toBe(''));
}

/**
 * Wait until the own engine's world has landed for a held camera (2026-11-07, user: "screenshot logic needs to wait
 * for pop-in"). Specs that hold the camera by stubbing `vectorMap.sync` also stop the far and baked coarse tiers and
 * the ground's dissolves, which only advance from `sync`; this drives them with `settleTick()` and polls
 * `worldSettled()` (engine/ownWorldView.ts) until two polls in a row agree. Returns the last status; warns on timeout.
 */
export async function settleWorld(page: Page, where = 'settle', timeoutMs = 90_000): Promise<unknown> {
  return withoutPainting(page, () => settleTiers(page, where, timeoutMs));
}
async function settleTiers(page: Page, where: string, timeoutMs: number): Promise<unknown> {
  let previous = '', stable = 0, last: unknown = null;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    for (let k = 0; k < 5; k++) {
      await page.evaluate(() => { const vm = (window as any).canalRecallGame?.vectorMap; if (vm?.settleTick) vm.settleTick(); else vm?.host?.triggerRepaint?.(); });
      await page.waitForTimeout(100);
    }
    const now = await page.evaluate(() => (window as any).canalRecallGame?.vectorMap?.worldSettled?.() ?? { settled: true, legacy: true });
    last = now;
    const key = JSON.stringify(now);
    stable = (now as any).settled && key === previous ? stable + 1 : 0;
    previous = key;
    if (stable >= 2) return now;
  }
  console.warn(`${where}: world not settled after ${timeoutMs / 1000} s: ${previous}`);
  return last;
}

/** What a shot's world looked like when it was taken (src/canalRecall/whatsNewPairGuard.ts EngineState). */
export type ShotWorld = { settled: boolean; pending: string[]; buildings: number | null; waitedMs: number; tiers?: unknown };

/**
 * Settle for a screenshot (What's New pairs, demo shots; user 2026-11-22: a "before" frame showed empty lots because
 * it was taken on a fixed timer). settleWorld waits for the streaming tiers; this then also waits until the camera has
 * no pending work (engine/settle.ts: overview, ground, building tiles, facades within 800 m, landmark GLBs in flight)
 * and the resident building count has stopped changing for three polls in a row. Returns what it saw, so the caller
 * can record it and refuse the frame (ShotWorld.settled false) instead of publishing a half-loaded world.
 */
export async function settleForShot(page: Page, where = 'shot', timeoutMs = 120_000): Promise<ShotWorld> {
  return withoutPainting(page, () => settleShot(page, where, timeoutMs));
}
async function settleShot(page: Page, where: string, timeoutMs: number): Promise<ShotWorld> {
  const start = Date.now();
  const tiers = await settleWorld(page, where, timeoutMs);
  let previous = '', stable = 0, polls = 0;
  let last: ShotWorld = { settled: false, pending: ['not polled'], buildings: null, waitedMs: 0 };
  // At least the four polls a stable verdict needs, even when settleWorld used the whole allowance: on slow GL (CI's
  // software renderer) the tiers settled late and the shot check then never polled once (run 33999be021).
  while (Date.now() - start < timeoutMs || polls < 4) {
    polls++;
    const now = await page.evaluate(() => {
      const vm = (window as any).canalRecallGame?.vectorMap;
      if (vm?.settleTick) vm.settleTick(); else vm?.host?.triggerRepaint?.();
      const w = vm?.worldSettled?.() ?? { settled: true };
      const pending: string[] = vm?.pendingWork?.() ?? [];
      // Trees load in idle slices, outside every settle check: a picture taken without them shows a bare street.
      if (vm?._inventoryTrees?.busy?.()) pending.push('trees');
      const stats = vm?._threeBuildings?.stats?.();
      return { settled: !!w.settled, pending, buildings: typeof stats?.buildings === 'number' ? stats.buildings : null };
    });
    last = { ...now, waitedMs: Date.now() - start, tiers };
    const key = JSON.stringify(now);
    stable = now.settled && !now.pending.length && key === previous ? stable + 1 : 0;
    previous = key;
    if (stable >= 3) return last;
    await page.waitForTimeout(500);
  }
  console.warn(`${where}: not settled for a shot after ${timeoutMs / 1000} s: ${previous}`);
  return { ...last, settled: false };
}

/** A spot `standM` metres from `centre` on bearing `standDeg`, looking back at it (or along `faceDeg`). */
export function standpoint(s: { centre: readonly [number, number]; standDeg: number; standM: number; faceDeg?: number }): { lng: number; lat: number; bearing: number } {
  const b = s.standDeg * Math.PI / 180;
  const dLat = s.standM * Math.cos(b) / 111320;
  const dLng = s.standM * Math.sin(b) / (111320 * Math.cos(s.centre[1] * Math.PI / 180));
  return { lng: s.centre[0] + dLng, lat: s.centre[1] + dLat, bearing: s.faceDeg ?? (s.standDeg + 180) % 360 };
}

/** Put the rider at a lng/lat facing `bearing`, stopped and deaf to input (demo shots, What's New pairs). */
export async function teleportRider(page: Page, p: { lng: number; lat: number; bearing: number }): Promise<void> {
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

/** A finish/pause/run-card action's hit box, in canvas units (presentationRuntime `_finishButtonBounds`). */
export type CardActionBounds = { x: number; y: number; w: number; h: number; id: string };

/**
 * Screen (CSS px) centre of an arrival-card action. `_finishButtonBounds` are canvas units
 * (CANVAS_W × CANVAS_H), not CSS px: on desktop the 1280 × 800 canvas is scaled to the window
 * (1.125 at 1440 × 900), so a click at the raw bounds lands ~80 px above the row and falls through
 * to the building inspector (#278: that probe artefact was once read as a dead-click bug). Always
 * map through the canvas rect; on the phone the scale is 1, so the two agree there.
 */
export async function finishKeycapCentre(page: Page, id: string): Promise<{ x: number; y: number; w: number; h: number } | null> {
  return page.evaluate(want => {
    const g = (window as any).canalRecallGame;
    const rect = g.canvas.getBoundingClientRect() as DOMRect;
    const kx = rect.width / (0, eval)('CANVAS_W'), ky = rect.height / (0, eval)('CANVAS_H');
    const b = (g._finishButtonBounds as Array<{ x: number; y: number; w: number; h: number; id: string }> | undefined)?.find(bounds => bounds.id === want);
    return b ? { x: rect.left + (b.x + b.w / 2) * kx, y: rect.top + (b.y + b.h / 2) * ky, w: b.w * kx, h: b.h * ky } : null;
  }, id);
}

/**
 * `window.__houseChunks()`: every drawn piece of the city as [key, { mesh, ranges, source, lift, hidden }]. Meshed in the page
 * (`tb.chunks`: `near:`, `coarse:` and so on), or a ready-made far shell from the compiled world (`tb.bakedEntries`, here
 * `baked:<cell>`), which on a computer stands in for the `coarse:` pieces. A ready-made cell stands at its own origin, so
 * `mesh` is what its buildings are measured from: the group it hangs in.
 */
export async function installHouseChunks(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as any).__houseChunks = () => {
      const tb = (window as any).canalRecallGame.vectorMap._threeBuildings, hidden = (m: any) => m?.geometry.getAttribute('hidden');
      return [
        ...[...tb.chunks].map(([key, c]: [string, any]) => [key, { mesh: c.mesh, ranges: c.ranges, source: c.source, lift: c.lift, hidden: hidden(c.mesh) }]),
        ...[...tb.bakedEntries].map(([key, e]: [string, any]) => [`baked:${key}`, { mesh: e.mesh?.parent, ranges: e.ranges, source: tb.bakedSources.get(key) ?? [], lift: e, hidden: hidden(e.mesh) }]),
      ];
    };
  });
}
