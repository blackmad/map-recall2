// Frames for the blind ground sheets (Lane L): one page per side (before / after) and per device, each walks every
// place's poses in the same order with the same camera and the same wait, HUD hidden. Raw PNGs, named by place id,
// side and pose, go to a folder the reviewer never sees.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import type { Poses } from './poses.ts';

export type PoseName = 'under' | 'top' | 'air';
export type Device = 'desktop' | 'phone';
/** One drawing: a dev server base URL and the query flags that make it. */
export interface Side { name: 'before' | 'after'; base: string; query: string; /** A directory whose *.bundle.js the page loads in place of the server's. */ bundles?: string; /** A directory of /canal-drive/ files (by name) the page loads in place of the server's. */ files?: string }
export interface ShotPlace { id: string; poses: Poses }
export interface ShotOptions {
  raw: string;
  /** Minimum wait after a pose is set before the frame, ms (≥ 15 s). */
  minWaitMs?: number;
  /** `<url path prefix>=<dir>`: files under the prefix served from dir (staged extracts; never copied into public/). */
  serve?: { prefix: string; dir: string }[];
  /** Skip a frame whose PNG exists already. */
  resume?: boolean;
  log?: (s: string) => void;
}
export const VIEWPORT: Record<Device, { width: number; height: number }> = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } };
/** Poses shot per device: the phone only rides up underneath (the scope cut of 2026-12-18). */
export const DEVICE_POSES: Record<Device, PoseName[]> = { desktop: ['under', 'top', 'air'], phone: ['under'] };
export const framePath = (raw: string, id: string, side: string, device: Device, pose: PoseName) => join(raw, id, `${side}-${device}-${pose}.png`);

/** HUD off (whats-new-pair.spec.ts): only the 3D view; the first-person bars go with `bikeHud=0`. Facades are not waited for (the phone never finishes them). */
const HIDE_HUD = 'body > *:not(#vector-map) { visibility: hidden !important; } .maplibregl-control-container { display: none !important; }';

export async function openPage(browser: Browser, side: Side, device: Device, first: { at: [number, number]; heading: number }, opts: ShotOptions): Promise<Page> {
  const ctx = await browser.newContext(device === 'phone' ? { viewport: VIEWPORT.phone, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: VIEWPORT.desktop });
  const page = await ctx.newPage();
  await page.addInitScript(() => { let s = 0x5eed1234; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; });
  for (const s of opts.serve ?? []) await ctx.route(u => u.pathname.startsWith(s.prefix), route => {
    const file = join(s.dir, new URL(route.request().url()).pathname.slice(s.prefix.length));
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: 'application/octet-stream' }) : route.fulfill({ status: 404, body: '' });
  });
  // `files`: any /canal-drive/ file whose name is in the directory (a model, its manifest) comes from there.
  if (side.files) await ctx.route(u => u.pathname.startsWith('/canal-drive/') && !!u.pathname.split('/').pop() && existsSync(join(side.files!, u.pathname.split('/').pop()!)), route =>
    route.fulfill({ body: readFileSync(join(side.files!, new URL(route.request().url()).pathname.split('/').pop()!)), contentType: /\.json$/.test(route.request().url().split('?')[0]) ? 'application/json' : /\.js$/.test(route.request().url().split('?')[0]) ? 'text/javascript' : 'application/octet-stream' }));
  if (side.bundles) await ctx.route(/\/canal-drive\/.*\.bundle\.js/, route => {
    const file = join(side.bundles!, /\/([\w-]+\.bundle\.js)/.exec(route.request().url())![1]);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: 'text/javascript' }) : route.continue();
  });
  const q = `engine=own&cam=fps&bikeHud=0&at=${first.at[1]},${first.at[0]},${first.heading}${side.query ? `&${side.query}` : ''}`;
  await page.goto(`${side.base}/canal-drive/?${q}`);
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player?.x && g.state === 4 && g.camera?.introOverview === 0; }, null, { timeout: 240_000 });
  await page.evaluate(() => { const g = (window as any).canalRecallGame; g.player.handleInput = () => {}; g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; }; });
  await page.addStyleTag({ content: HIDE_HUD });
  return page;
}

export async function teleport(page: Page, at: [number, number], heading: number): Promise<void> {
  await page.evaluate(({ lng, lat, heading }) => {
    const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number, b = (heading * Math.PI) / 180;
    g.player.x = l._lastOffsetX + (lng - l._lastCenterLng) * 111320 * Math.cos((l._lastCenterLat * Math.PI) / 180) * ppm;
    g.player.y = l._lastOffsetY - (lat - l._lastCenterLat) * 111320 * ppm;
    g.player.angle = Math.atan2(-Math.cos(b), Math.sin(b));
    Object.assign(g.player, { speed: 0, vx: 0, vy: 0 });
    g.camera.resetForRide?.(g.player);
  }, { lng: at[0], lat: at[1], heading });
}

/** The aerial: the camera held (sync off) at the eye AIR height over the centre's elevation, pitched, north-up. */
async function holdAir(page: Page, a: Poses['air']): Promise<void> {
  await page.evaluate(a => {
    const vm = (window as any).canalRecallGame.vectorMap;
    vm.__held ??= { sync: vm.sync, aimAtWorld: vm.aimAtWorld };
    vm.sync = () => {}; vm.aimAtWorld = () => {};
    const back = a.heightM * Math.tan((a.pitch * Math.PI) / 180), b = (a.bearing * Math.PI) / 180;
    const from: [number, number] = [a.centre[0] - (back * Math.sin(b)) / (111320 * Math.cos((a.centre[1] * Math.PI) / 180)), a.centre[1] - (back * Math.cos(b)) / 110540];
    const o = vm.cameraMap.calculateCameraOptionsFromTo(from, a.elevation + a.heightM, a.centre, a.elevation);
    vm.jumpToLngLat({ ...o, pitch: a.pitch, bearing: a.bearing });
  }, a);
}
async function releaseAir(page: Page): Promise<void> {
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (vm.__held) { vm.sync = vm.__held.sync; vm.aimAtWorld = vm.__held.aimAtWorld; vm.__held = null; } });
}

/** Until the ground cells are in and the world says settled twice running, and at least minWaitMs since the pose. */
export async function settle(page: Page, since: number, minWaitMs: number, held: boolean): Promise<{ settled: boolean; waitedMs: number }> {
  let prev = '', stable = 0, settled = false;
  while (Date.now() - since < 120_000) {
    const now = await page.evaluate(held => {
      const vm = (window as any).canalRecallGame?.vectorMap;
      if (held && vm?.settleTick) vm.settleTick(); else vm?.host?.triggerRepaint?.();
      const g = vm?._ownGround, s = g?.status?.();
      const ground = !s || (s.ready && !s.queued && !Object.keys(s.pending ?? {}).length);
      return { ground, world: vm?.worldSettled?.()?.settled ?? true, pending: (vm?.pendingWork?.() ?? []).filter((w: string) => w !== 'facades').length };
    }, held);
    const key = JSON.stringify(now), ok = now.ground && now.world && !now.pending;
    stable = ok && key === prev ? stable + 1 : 0; prev = key;
    if (stable >= 2) settled = true;
    if (settled && Date.now() - since >= minWaitMs) break;
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(1500);
  return { settled, waitedMs: Date.now() - since };
}

/** Shoot one side on one device for every place; returns per frame whether the world settled. */
async function shootRun(browser: Browser, side: Side, device: Device, places: ShotPlace[], opts: ShotOptions): Promise<Record<string, { settled: boolean; waitedMs: number } | { error: string }>> {
  const out: Record<string, { settled: boolean; waitedMs: number } | { error: string }> = {};
  const todo = places.flatMap(p => DEVICE_POSES[device].filter(k => p.poses[k]).map(k => ({ p, k }))).filter(({ p, k }) => !(opts.resume && existsSync(framePath(opts.raw, p.id, side.name, device, k))));
  if (!todo.length) return out;
  const u = todo[0].p.poses.under!;
  let page = await openPage(browser, side, device, { at: u.at, heading: u.heading }, opts);
  const minWait = Math.max(15_000, opts.minWaitMs ?? 15_000);
  for (const { p, k } of todo) {
    const key = `${p.id}/${side.name}-${device}-${k}`;
    try {
      const t = Date.now();
      if (k === 'air') {
        const a = p.poses.air, near: [number, number] = [a.centre[0], a.centre[1] - 0.0006];
        await teleport(page, near, 0); // the rider (and its ground residency) under the camera
        await holdAir(page, a);
        await page.waitForTimeout(1000);
        await holdAir(page, a);
      } else {
        const r = p.poses[k]!;
        await teleport(page, r.at, r.heading);
        await page.waitForTimeout(2500);
        await teleport(page, r.at, r.heading); // the game re-routes after the first jump; pin the spot again
      }
      const s = await settle(page, t, minWait, k === 'air');
      if (k === 'air') await holdAir(page, p.poses.air);
      const file = framePath(opts.raw, p.id, side.name, device, k);
      mkdirSync(join(opts.raw, p.id), { recursive: true });
      await page.screenshot({ path: file });
      if (k === 'air') await releaseAir(page);
      out[key] = s;
      opts.log?.(`${key}: ${s.settled ? 'settled' : 'NOT settled'} ${(s.waitedMs / 1000).toFixed(0)} s`);
    } catch (e) {
      out[key] = { error: String(e).slice(0, 300) };
      opts.log?.(`${key}: ERROR ${String(e).slice(0, 200)}`);
      // A crashed page: start again at the next place.
      if (page.isClosed() || /crash|closed|Target/.test(String(e))) { await page.context().close().catch(() => {}); page = await openPage(browser, side, device, { at: p.poses.under!.at, heading: p.poses.under!.heading }, opts); }
    }
  }
  await page.context().close();
  return out;
}

/** Every side × device run at once. Writes <raw>/frames.json. */
export async function shootAll(sides: Side[], places: ShotPlace[], opts: ShotOptions, devices: Device[] = ['desktop', 'phone'], jobs = 1): Promise<Record<string, unknown>> {
  mkdirSync(opts.raw, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    // Desktop (three poses a place) split into `jobs` pages per side; the phone (one pose) one page per side.
    const shards = (d: Device) => { const k = d === 'desktop' ? Math.max(1, jobs) : 1; return Array.from({ length: k }, (_, i) => places.filter((_, j) => j % k === i)); };
    const runs = await Promise.all(sides.flatMap(s => devices.flatMap(d => shards(d).filter(ps => ps.length).map(ps => shootRun(browser, s, d, ps, opts)))));
    const all = Object.assign({}, ...runs) as Record<string, unknown>;
    const f = join(opts.raw, 'frames.json'), prev = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Record<string, unknown> : {};
    writeFileSync(f, JSON.stringify({ ...prev, ...all }, null, 1));
    return all;
  } finally { await browser.close(); }
}
