/**
 * `npm run film -- <shot> ...`: films the real game one finished frame at a time (clock.ts), so a cloud machine without
 * a graphics card makes the same smooth picture as a fast one. The bike is steered through the game's own physics
 * along a path, and questions are answered with real key presses.
 *
 *   npm run film -- --list
 *   npm run film -- boat question --size 1920x1080 --fps 30
 *   npm run film -- question --size 1080x1920          upright: drawn as a narrow window, so the cards stay readable
 *   npm run film -- boat --seconds 1 --size 960x540      a quick look
 *
 *   npm run film -- boat --then /tmp/oct --out ...       the same ride in an older version of the game (a checkout of that
 *                                                       commit's public/); then.ts says what it needs from outside
 *
 * Writes artifacts/film/<shot>/f00000.jpg ... and artifacts/film/<shot>.mp4, with a .json of what happened when.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { CDPSession, Page } from 'playwright';
import { launchBrowser } from '../frame/ride.ts';
import { serveSite } from '../frame/site.ts';
import { installFilmClock } from './clock.ts';
import { SHOTS, type Shot } from './shots.ts';
import { installRider } from './rider.ts';
import { settledThen, serveThen, thenPreferences } from './then.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const option = (name: string, fallback: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
if (args.includes('--list') || !args.length) { for (const [name, s] of Object.entries(SHOTS)) console.log(`${name.padEnd(12)} ${s.seconds} s  ${s.what}`); process.exit(0); }
const [width, height] = option('size', '1920x1080').split('x').map(Number);
const fps = Number(option('fps', '30')), secondsOverride = Number(option('seconds', '0')), out = path.resolve(ROOT, option('out', 'artifacts/film')), then = option('then', '');

/** A Thursday noon with the shops open; the same clock and dice every time, so a retake differs only by the game. */
const CLOCK_MS = Date.parse('2026-06-18T10:00:00Z');
function sameEveryTime(clock: number): void {
  const w = window as any, Real = Date, offset = clock - Real.now();
  let seed = 0x5eed1234;
  Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  w.Date = class extends Real {
    constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(Real.now() + offset); }
    static now(): number { return Real.now() + offset; }
  };
  w.requestIdleCallback = (run: (d: { didTimeout: boolean; timeRemaining(): number }) => void) => setTimeout(() => run({ didTimeout: false, timeRemaining: () => 12 }), 4);
  w.cancelIdleCallback = (id: number) => clearTimeout(id);
  try {
    localStorage.setItem('canalRecall.onboarding.v1', 'done');
    localStorage.setItem('canalRecall.preferences.v1', JSON.stringify({ viewMode: 'chase', travelMode: 'car', zoomDefaultVersion: 4 }));
  } catch { /* storage off */ }
}

/** What the view still waits for; the same tiers and loaders the still pictures wait for (scripts/frame/ride.ts). */
const pending = (page: Page): Promise<string[]> => then ? page.evaluate(settledThen) : page.evaluate(() => {
  const vm = (window as any).canalRecallGame.vectorMap, w = vm.worldSettled(), tb = vm._threeBuildings, t = vm._inventoryTrees;
  const trees = !!t && (t.busy ? t.busy() : !!(t.enabled && (!t.ready || t.pending?.size || t.queue?.length)));
  vm.host?.triggerRepaint?.();
  return [...['ground', 'city', 'buildings', 'far', 'baked'].filter(k => !w[k]), ...vm.pendingWork(), ...(tb?.loadingCount ? ['chunks'] : []), ...(trees ? ['trees'] : [])];
});

async function drawn(page: Page, idleMs: () => number, timeoutMs: number, step: () => Promise<unknown>): Promise<string[]> {
  const deadline = Date.now() + timeoutMs;
  for (let calm = 0, last: string[] = ['start']; ; ) {
    last = await pending(page);
    if (idleMs() < 400) last.push('downloads');
    calm = last.length ? 0 : calm + 1;
    if (calm >= 2) return [];
    if (Date.now() > deadline) return last;
    await step();
    await page.waitForTimeout(last.length ? 120 : 10);
  }
}

async function film(name: string, shot: Shot): Promise<void> {
  const t0 = Date.now(), dir = path.join(out, name), site = await serveSite(then || ROOT), browser = await launchBrowser();
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  try {
    const context = await browser.newContext(shot.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : height > width ? { viewport: { width: width / 2, height: height / 2 }, deviceScaleFactor: 2 } : { viewport: { width, height } });
    await context.route(u => u.origin !== new URL(site.url).origin && /^https?:$/.test(u.protocol) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), r => r.abort());
    await context.addInitScript('globalThis.__name = f => f');
    if (then) await serveThen(context);
    await context.addInitScript(sameEveryTime, CLOCK_MS);
    if (then) await context.addInitScript(thenPreferences, !!shot.boat);
    await context.addInitScript(installFilmClock);
    const page = await context.newPage();
    page.on('pageerror', e => console.log(`${name}: page error: ${e.message.split('\n')[0].slice(0, 160)}`));
    const start = shot.path?.[0] ?? shot.ride![0];
    const link = then ? `?travel=${shot.boat ? 'boat' : 'car'}&` : shot.ride ? `?travel=${shot.boat ? 'boat' : 'car'}&` : `?at=${start[0]},${start[1]},${shot.heading ?? 0}&`;
    // An older version had no `?at=`: it gets a ride that begins where the path does, and the rider takes the path from there.
    const [from, to] = shot.ride ?? [start, [start[0] + 0.006, start[1] + 0.006]];
    const race = shot.ride || then ? `#race=${[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, ...from, ...to].map(n => n.toFixed(5)).join(',')}` : '';
    await page.goto(`${site.url}/canal-drive/${link}cam=${shot.cam}&tier=high&governor=0&detailNotch=0${shot.query ? `&${shot.query}` : ''}${race}`);
    await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player && !g.camera?.introOverview && !g._intro && g.state === 4; }, null, { timeout: 300_000, polling: 250 });
    await page.evaluate(installRider, { path: shot.path ?? null, speedKmh: shot.speedKmh ?? 18, met: !!shot.met, boat: !!shot.boat, quiet: !!shot.quiet, hud: shot.hud !== false });
    if (shot.hud === false) await page.addStyleTag({ content: 'body > *:not(#vector-map), .engine-labels { visibility: hidden !important; }' });
    // Load at a small size: software drawing spends its time on pixels, not on the city.
    await page.evaluate(() => { const w = window as any, v = w.canalRecallGame.vectorMap, h = v.host ?? v.map; w.__ratio = h.getPixelRatio(); h.setPixelRatio(0.25); });
    let left = await drawn(page, () => site.traffic().idleMs, 420_000, async () => {});
    if (left.length) console.log(`${name}: still waiting for ${left.join(', ')} at the start`);
    await page.evaluate(() => { const w = window as any; w.__film.hold(); w.__rider.go(); });
    // The ride up to where the film starts is stepped, not filmed; the game slows down in steps longer than 1/12 s.
    const runUp = Math.max(12, Math.min(fps, 15)), limit = Math.round((shot.filmFromTurnM ? 60 : shot.runUpSeconds ?? 0) * runUp);
    let ran = 0;
    for (; ran < limit; ran++) {
      const at = await page.evaluate(ms => { const w = window as any; w.__film.step(ms); return w.__rider.state(); }, 1000 / runUp);
      if (ran % (runUp * 5) === 0) console.log(`${name}: ${ran / runUp} s ridden, ${at.kmh.toFixed(0)} km/h`);
      if (shot.filmFromTurnM && at.turnM <= shot.filmFromTurnM) break;
    }
    if (limit) console.log(`${name}: rode ${(ran / runUp).toFixed(1)} s before filming`);
    await page.evaluate(() => { const w = window as any; const v = w.canalRecallGame.vectorMap; (v.host ?? v.map).setPixelRatio(w.__ratio); });
    const cdp: CDPSession = await context.newCDPSession(page), marks: { t: number; what: string }[] = [{ t: 0, what: 'start' }];
    // Without a clip at the page's own scale, a phone or upright shot comes back at half its sharpness.
    const clip = await page.evaluate(() => ({ x: 0, y: 0, width: innerWidth, height: innerHeight, scale: devicePixelRatio }));
    const total = Math.round((secondsOverride || shot.seconds) * fps), late: number[] = [];
    let asked = '', askedAt = 0, called = '';
    console.log(`${name}: ready after ${((Date.now() - t0) / 1000).toFixed(0)} s, ${total} frames to draw`);
    for (let i = 0; i < total; i++) {
      await page.evaluate(ms => (window as any).__film.step(ms), 1000 / fps);
      left = await drawn(page, () => site.traffic().idleMs + (site.traffic().open ? 0 : 400), 20_000, () => page.evaluate(() => { const w = window as any; w.__rider.held = true; w.__film.pump(); w.__rider.held = false; }));
      if (left.length) late.push(i);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true, clip });
      fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
      const s = await page.evaluate(() => (window as any).__rider.state());
      if (s.question && s.question !== asked) { asked = s.question; askedAt = i; marks.push({ t: i / fps, what: `question: ${asked}` }); }
      if (s.question && i === askedAt + Math.round((shot.readSeconds ?? 1.8) * fps)) {
        const k = s.choices.indexOf(s.question) + 1;
        if (k) { await page.keyboard.press(`Digit${k}`); marks.push({ t: i / fps, what: `answered: ${s.question}` }); }
      }
      if (!s.question) asked = '';
      if (s.called && !called) marks.push({ t: i / fps, what: `turn called: ${s.called}` });
      if (called && !s.called) marks.push({ t: i / fps, what: `answered: ${called}` });
      called = s.called;
      if (i % fps === 0) console.log(`${name}: ${i / fps} s of film, ${((Date.now() - t0) / 1000).toFixed(0)} s of work, ${s.kmh.toFixed(0)} km/h`);
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.jpg'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', path.join(out, `${name}.mp4`)]);
    fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ shot: name, fps, frames: total, marks, late }, null, 1));
    console.log(`${name}: done in ${((Date.now() - t0) / 1000).toFixed(0)} s${late.length ? `, ${late.length} frames were drawn before everything had loaded` : ''}`);
  } finally { await browser.close(); site.close(); }
}

let failed = false;
for (const name of args) {
  const shot = SHOTS[name];
  if (!shot) { console.error(`no shot called ${name}; --list shows them`); failed = true; continue; }
  try { await film(name, shot); } catch (e) { console.error(`${name} failed: ${(e as Error).message}`); failed = true; }
}
process.exit(failed ? 1 : 0);
