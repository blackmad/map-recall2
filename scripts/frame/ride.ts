/**
 * One page of the game, held at a pose until the view has finished drawing. Each rule here is a wrong picture somebody
 * once took for a bug or for a fix:
 *  - the default world (compiled cells), never `world=live`: black shop bays passed as fixed for a day (2026-12-18);
 *  - the bike, checked at the shot: a harness rode the boat (2026-12-22);
 *  - drawn means every loader is idle, no request is in flight and two shots in a row agree: bays, rooms and trees come
 *    in after the engine first reports itself settled;
 *  - a good player's picture: full quality and the detail governor off, or a machine without a graphics card is
 *    given the game's lowest tier and then loses more detail for being slow;
 *  - the same dice and the same clock on every page (markets keep opening hours), so a pair differs by the change only;
 *  - the rider stays where put: the road guard pulls an off-street rider onto the nearest street and turns the view;
 *  - the loader may re-centre under a jump, which moves the rider's game coordinates: placed again until it holds.
 */
import { PREFERENCES_STORAGE_KEY } from '../../src/canalRecall/game/preferences.ts';
import fs from 'node:fs';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import sharp from 'sharp';
import type { Cam, Device, Options, Pose } from './options.ts';
import { holesInShot, holesNote, SKY_MARK, type Holes } from './holes.ts';
import type { Site } from './site.ts';

const CHROMES = [process.env.PW_CHROME, process.env.PW_CHROMIUM, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium'];
/** Chrome on this machine: the Mac's own on Metal, else a Linux box's on software GL. */
export async function launchBrowser(): Promise<Browser> {
  const executablePath = CHROMES.find(p => p && fs.existsSync(p));
  const args = process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  return chromium.launch({ ...(executablePath ? { executablePath } : {}), args });
}

const SCREENS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
} as const;

/** Thursday noon in Amsterdam, as tests/e2e/frame-counts.spec.ts has it: shops open, no market day by chance. */
const CLOCK_MS = Date.parse('2026-06-18T10:00:00Z');
/** The city streams in at this pixel ratio and is shot at the screen's own: software GL spends its time on pixels. */
const LOADING_PIXEL_RATIO = 0.25;

/** Runs in the page before the game does. */
function preparePage({ clock, ratio }: { clock: number; ratio: number }): void {
  const w = window as any;
  let seed = 0x5eed1234;
  Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const Real = Date, offset = clock - Real.now();
  w.Date = class extends Real {
    constructor(...args: unknown[]) { if (args.length) super(...(args as [number])); else super(Real.now() + offset); }
    static now(): number { return Real.now() + offset; }
  };
  // Canal ripples drift with the clock (ownGround/canalSurfaces.ts): two shots of a canal would never agree.
  w.__canalRecallStillWater = true;
  // Trees compile in idle time, which a busy machine never has: they came minutes late.
  w.requestIdleCallback = (run: (d: { didTimeout: boolean; timeRemaining(): number }) => void) => setTimeout(() => { const end = performance.now() + 12; run({ didTimeout: false, timeRemaining: () => Math.max(0, end - performance.now()) }); }, 4);
  w.cancelIdleCallback = (id: number) => clearTimeout(id);
  const early = setInterval(() => {
    const host = w.canalRecallGame?.vectorMap?.host;
    if (!host?.setPixelRatio) return;
    clearInterval(early);
    w.__frameRatio = host.getPixelRatio();
    host.setPixelRatio(ratio);
    // The shadow map is drawn once and held while the city streams in, and redrawn for the picture.
    const frame = w.canalRecallGame.vectorMap._sharedFrame;
    w.__frameLoading = true;
    if (frame) Object.defineProperty(frame, 'shadowEvery', { get: () => (w.__frameLoading ? 1e9 : 1), set: () => {}, configurable: true });
  }, 0);
}

/** Share of the picture still moving between two shots (small greyscale copies) under which it counts as drawn. */
export const STILL_SHARE = 0.004;
/** Waiting for the very same things this long means they are not coming. */
const STUCK_MS = 120_000;
/** Shots of one view before giving up on it standing still. */
const MAX_SHOTS = 6;
const thumb = (image: Buffer): Promise<Buffer> => sharp(image).resize(360, 360, { fit: 'inside' }).greyscale().raw().toBuffer();
/** Share of pixels that differ by more than a shade between two equal-size raw greyscale images. */
export function changedShare(a: Uint8Array, b: Uint8Array, tolerance = 14): number {
  if (a.length !== b.length || !a.length) return 1;
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > tolerance) n++;
  return n / a.length;
}

export interface Shot { image: Buffer; /** Why the picture cannot be trusted; empty when it can. */ problems: string[]; notes: string[]; buildings: number | null; seconds: number; vfovDeg: number | null; /** Sky showing below the horizon (holes.ts); null when the view has no sky to mark. */ holes: Holes | null }
export interface RideOptions { site: Site; device: Device; cam: Cam; query: string; prefs?: Options['prefs']; hud: boolean; free?: boolean; tap: Options['tap']; boat: boolean; timeoutMs: number; /** Screen pixels per CSS pixel, when not the device's own here. */ dpr?: number }

export class Ride {
  private readonly errors: string[] = [];
  private constructor(private readonly context: BrowserContext, private readonly page: Page, private readonly o: RideOptions) {}

  static async open(browser: Browser, o: RideOptions, first: Pose): Promise<Ride> {
    const context = await browser.newContext({ ...SCREENS[o.device], ...(o.dpr ? { deviceScaleFactor: o.dpr } : {}) });
    // Nothing outside the local site: no analytics from test rides, and no wait on a host the network refuses.
    await context.route(u => u.origin !== new URL(o.site.url).origin && /^https?:$/.test(u.protocol), r => r.abort());
    // tsx (esbuild keepNames) wraps the functions sent to the page in a helper the page does not have.
    await context.addInitScript('globalThis.__name = f => f');
    await context.addInitScript(preparePage, { clock: CLOCK_MS, ratio: LOADING_PIXEL_RATIO });
    if (o.prefs && Object.keys(o.prefs).length) {
      await context.addInitScript(({ key, prefs }) => localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? '{}'), ...prefs })), { key: PREFERENCES_STORAGE_KEY, prefs: o.prefs });
    }
    const page = await context.newPage();
    const ride = new Ride(context, page, o);
    page.on('pageerror', e => ride.errors.push(e.message.split('\n')[0].slice(0, 160)));
    try { await ride.start(first); } catch (e) { await context.close(); throw e; }
    return ride;
  }

  close(): Promise<void> { return this.context.close(); }

  private async start(p: Pose): Promise<void> {
    const { page, o } = this;
    // `?at=` is the live site's own link to a place: it starts there, on the bike.
    // A new rider is shown the street to learn as a blue band over the paving (teachFirst.ts, on by default): off here, unless --query asks for it.
    await page.goto(`${o.site.url}/canal-drive/?at=${p.lat},${p.lng},${p.heading}&cam=${o.cam === 'heading' ? 'chase' : o.cam}&tier=high&governor=0&detailNotch=0${/(^|&)teach=/.test(o.query) ? '' : '&teach=0'}${o.query ? `&${o.query}` : ''}`);
    await page.waitForFunction(() => {
      const g = (window as any).canalRecallGame;
      return g?.player && g.camera?.introOverview === 0 && g.state >= 3;
    }, null, { timeout: o.timeoutMs, polling: 250 });
    await page.evaluate(({ boat, free }) => {
      const w = window as any, g = w.canalRecallGame;
      g.state = 4;
      if (boat) g.travelMode = 'boat';
      if (free) g.freeRide = true;
      g.player.handleInput = () => {};
      g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
      // The boat's own guards sail it back to a mapped fairway: a pose close to the quay turned into a picture from the street.
      if (boat) { g._boatFitsRenderedWater = () => true; g._updateBoundaryCollisions = () => {}; }
      g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
      // The bundle's exports are getters: swap the global for a copy whose guards leave the rider alone.
      if (w.CanalRecallCar) w.CanalRecallCar = { ...w.CanalRecallCar, constrainCarToRoad: () => 'on-road', trackDeadEnd: () => false };
    }, { boat: o.boat, free: !!o.free });
    if (!o.hud) await page.addStyleTag({ content: 'body > *:not(#vector-map) { visibility: hidden !important; }' });
  }

  /** Put the rider at the pose; returns the loader's frame (it can re-centre) and how far off a street the pose is. */
  private place(p: Pose): Promise<{ frame: string; offStreetM: number | null }> {
    return this.page.evaluate(({ p, cam }) => {
      const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number;
      const kLng = 111320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm, at = l.latLngToWorld?.(p.lat, p.lng);
      const x = at ? at.x : l._lastOffsetX + (p.lng - l._lastCenterLng) * kLng, y = at ? at.y : l._lastOffsetY - (p.lat - l._lastCenterLat) * 111320 * ppm;
      Object.assign(g.player, { x, y, angle: (p.heading - 90) * Math.PI / 180, speed: 0, vx: 0, vy: 0 });
      g.__framePose = [x, y, g.player.angle];
      g.viewMode = g.camera.viewMode = cam === 'heading' ? 'heading' : 'chase';
      if (cam !== 'heading') g.vectorMap.setCamView?.(cam);
      g.camera.resetForRide?.(g.player);
      const road = g.track?.getNearestRoad?.(x, y);
      return { frame: [l._lastCenterLng, l._lastCenterLat, l._lastOffsetX, l._lastOffsetY].join(), offStreetM: road ? Math.max(0, (road.dist - road.width) / ppm) : null };
    }, { p, cam: p.cam ?? this.o.cam });
  }

  /** What the view still waits for: the engine's own tiers and loaders, then requests in flight. */
  private async busy(): Promise<{ pending: string[]; buildings: number | null }> {
    const now = await this.page.evaluate(() => {
      const vm = (window as any).canalRecallGame.vectorMap, w = vm.worldSettled(), tb = vm._threeBuildings, t = vm._inventoryTrees;
      const trees = !!t && (t.busy ? t.busy() : !!(t.enabled && (!t.ready || t.pending?.size || t.queue?.length || t.cellJob || t.cellQueue?.length || t.handoff || t.rebuilds?.pending)));
      vm.host?.triggerRepaint?.();
      return { pending: [...['ground', 'city', 'buildings', 'far', 'baked'].filter(k => !w[k]), ...vm.pendingWork(), ...(tb?.loadingCount ? [`${tb.loadingCount} building chunks`] : []), ...(trees ? ['trees'] : []), ...((window as any).__canalPlanting?.busy ? ['planting'] : [])], buildings: tb?.stats?.().buildings ?? null };
    });
    if (this.o.site.traffic().idleMs < 1500) now.pending.push('downloads');
    return now as { pending: string[]; buildings: number | null };
  }

  /** Wait until three looks in a row find nothing pending and the same number of buildings. */
  private async settle(deadline: number): Promise<{ pending: string[]; buildings: number | null }> {
    let calm = 0, buildings: number | null = -1, last = await this.busy(), seen = '', since = Date.now();
    while (Date.now() < deadline) {
      const now = JSON.stringify(last);
      if (now !== seen) { seen = now; since = Date.now(); } else if (last.pending.length && Date.now() - since > STUCK_MS) break;
      calm = !last.pending.length && last.buildings === buildings ? calm + 1 : 0;
      if (calm >= 3) return last;
      buildings = last.buildings;
      await this.page.waitForTimeout(400);
      last = await this.busy();
    }
    return last.pending.length ? last : { ...last, pending: ['the building count'] };
  }

  /** Click a point of the world where it is drawn; false when it is off the screen. */
  private async tap([lat, lng, heightM]: [number, number, number]): Promise<boolean> {
    const at = await this.page.evaluate(({ lat, lng, heightM }) => {
      const g = (window as any).canalRecallGame, vm = g.vectorMap, ground = vm._ownGround?.ready ? Number(vm._ownGround.heightAt([lng, lat])) || 0 : 0;
      const p = vm.cameraMap.camera.project([lng, lat], ground + heightM), rect = g.canvas.getBoundingClientRect(), view = vm.host.viewport();
      return p.depth > 0 ? { x: rect.left + p.x * rect.width / view.width, y: rect.top + p.y * rect.height / view.height, w: rect.width, h: rect.height } : null;
    }, { lat, lng, heightM });
    if (!at || at.x < 0 || at.y < 0 || at.x > at.w || at.y > at.h) return false;
    await this.page.mouse.click(at.x, at.y);
    await this.page.waitForTimeout(1500);
    return true;
  }

  /** Draw at this pixel ratio while loading; null is the screen's own, with live shadows, for the picture. */
  private pixelRatio(ratio: number | null): Promise<void> {
    return this.page.evaluate(r => { const w = window as any, h = w.canalRecallGame.vectorMap.host; h.setPixelRatio(r ?? w.__frameRatio); w.__frameLoading = r !== null; h.triggerRepaint(); }, ratio);
  }

  /** The same view with the sky painted a colour nothing else has: what of it shows below the horizon is a hole. */
  private async holes(): Promise<Holes | null> {
    const view = await this.page.evaluate(mark => {
      const vm = (window as any).canalRecallGame.vectorMap, u = vm._sharedFrame?.scene?.getObjectByName?.('sky-gradient')?.material?.uniforms, c = vm.cameraMap?.camera;
      if (!u?.uZenith || !u.uHorizon || !Number.isFinite(c?.pitch) || !Number.isFinite(c?.fovDeg)) return null;
      const was = [u.uZenith.value.clone(), u.uHorizon.value.clone()];
      for (const k of [u.uZenith, u.uHorizon]) k.value.setRGB(mark[0] / 255, mark[1] / 255, mark[2] / 255);
      (window as any).__skyBack = () => { u.uZenith.value.copy(was[0]); u.uHorizon.value.copy(was[1]); vm.host.triggerRepaint(); };
      vm.host.redraw();
      return { pitch: c.pitch as number, vfov: c.fovDeg as number };
    }, [...SKY_MARK]);
    if (!view) return null;
    try { return await holesInShot(await this.page.screenshot({ timeout: 180_000, type: 'png' }), view.pitch, view.vfov); } finally { await this.page.evaluate(() => (window as any).__skyBack()); }
  }

  async shoot(p: Pose): Promise<Shot> {
    const t0 = Date.now(), deadline = t0 + this.o.timeoutMs, problems: string[] = [], notes: string[] = [];
    this.errors.length = 0;
    let placed = await this.place(p);
    for (let k = 0; k < 5; k++) {
      await this.page.waitForTimeout(1200);
      const again = await this.place(p);
      const held = again.frame === placed.frame;
      placed = again;
      if (held) break;
    }
    if (placed.offStreetM !== null && placed.offStreetM > 3) notes.push(`stands ${placed.offStreetM.toFixed(0)} m off the nearest street`);
    const loaded = await this.settle(deadline);
    await this.pixelRatio(null);
    if (this.o.tap && !await this.tap(this.o.tap)) problems.push('the point to click is not on the screen');
    // The first shot only shows what was still coming: keep the one that matches the shot before it.
    let state = loaded.pending.length ? loaded : await this.settle(deadline), image = await this.page.screenshot({ timeout: 180_000, type: 'png' }), small = await thumb(image), moved = 1;
    for (let k = 1; k < MAX_SHOTS && moved > STILL_SHARE && !state.pending.length; k++) {
      await this.page.waitForTimeout(2000);
      state = await this.settle(deadline);
      image = await this.page.screenshot({ timeout: 180_000, type: 'png' });
      const next = await thumb(image);
      moved = changedShare(small, next);
      small = next;
      if (Date.now() > deadline) break;
    }
    if (state.pending.length) problems.push(`not finished drawing, still waiting for ${[...new Set(state.pending)].join(', ')}`);
    else if (moved > STILL_SHARE) problems.push(`the picture was still changing (${(moved * 100).toFixed(1)} % between the last two shots)`);
    const holes = await this.holes(), see = holes && holesNote(holes);
    if (see) notes.push(see);
    await this.pixelRatio(LOADING_PIXEL_RATIO);
    const end = await this.page.evaluate(() => {
      const g = (window as any).canalRecallGame, [x, y, a] = g.__framePose, c = g.vectorMap.cameraMap?.camera;
      return { mode: g.travelMode, driftM: Math.hypot(g.player.x - x, g.player.y - y) / (0, eval)('PIXELS_PER_METER'), turnedDeg: Math.abs(g.player.angle - a) * 180 / Math.PI, failed: g.vectorMap.status?.failed ?? [], vfovDeg: c?.fovDeg ?? null };
    });
    if (end.mode !== (this.o.boat ? 'boat' : 'car')) problems.push(`riding the ${end.mode}, not the ${this.o.boat ? 'boat' : 'bike'}`);
    if (end.driftM > 0.5 || end.turnedDeg > 1) problems.push(`the rider moved ${end.driftM.toFixed(1)} m and turned ${end.turnedDeg.toFixed(0)} degrees`);
    if (Array.isArray(end.failed) && end.failed.length) problems.push(`failed to load: ${end.failed.join(', ')}`);
    if (this.errors.length) notes.push(`page errors: ${[...new Set(this.errors)].join(' | ')}`);
    return { image, problems, notes, buildings: state.buildings, seconds: (Date.now() - t0) / 1000, vfovDeg: end.vfovDeg, holes };
  }
}
