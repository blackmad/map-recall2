// Scripted rides over and under decks: the rider keeps his own level (ownGround/riderLevel.ts; David, 2026-12-18: "it
// magically elevates me onto the road above"). The game's own physics, road guard and riding height, stepped at 120 Hz in
// the page, so a ride takes a moment and does not depend on the machine's speed.
//
//   npm run check:rider-level -- [--base=http://127.0.0.1:5501] [--old] [--only=id,id] [--log=<dir>] [--query='levels=1']
//
// A ride with `reach` fails when he misses a waypoint (the Westerdok ones). The westerdok-turn's last two lie over the water under the
// Houttuinen's deck: he steers for that deck from below and must stay under it, so two of four is the whole of it.
// --old rides with `?riderLevel=0` (the heading rule it replaced): the rides marked `fault` must fail there.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { settle, teleport } from '../ground-sheet/shoot.ts';

type P = [number, number];
interface Ride { id: string; start: [number, number, number]; way: P[]; /** `under`: he stays on the ground below the decks; `over`: on the highest surface. */ level: 'under' | 'over'; /** He must reach this height over his start, metres. */ climb?: number; fault?: true; /** He must reach this many of the waypoints, or the ride tested nothing past them. */ reach?: number }
const RIDES: Ride[] = [
  { id: 'westerdok-turn', start: [4.89089, 52.382643, -120], way: [[4.890603, 52.382489], [4.89035, 52.38222], [4.8901, 52.38226], [4.8898, 52.3824]], level: 'under', fault: true, reach: 2 },
  { id: 'westerdok-path', start: [4.89089, 52.382643, -120], way: [[4.890603, 52.382489], [4.890126, 52.381983]], level: 'under', reach: 2 },
  { id: 'houttuinen-ramp', start: [4.88760, 52.38341, 120], way: [[4.888596, 52.382834], [4.889224, 52.382565], [4.889944, 52.38224], [4.890375, 52.382027], [4.89134, 52.381542]], level: 'over', climb: 2.5 },
  { id: 'wielingen-east', start: [4.8850, 52.344575, 92], way: [[4.885612, 52.344539], [4.88641, 52.344499], [4.887314, 52.344437]], level: 'over' },
  { id: 'wielingen-west', start: [4.887308, 52.344384, -90], way: [[4.88586, 52.344454], [4.885612, 52.344539], [4.8850, 52.344575]], level: 'over' },
];
/** How far his height may be off his own level's surface, and the most it may change over a metre ridden. */
const OFF_M = 0.35, STEP_M = 0.6;

const arg = (n: string, d = '') => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const base = arg('base', 'http://127.0.0.1:5501'), old = process.argv.includes('--old'), only = arg('only').split(',').filter(Boolean), log = arg('log'), query = arg('query');
const rides = RIDES.filter(r => !only.length || only.includes(r.id));
if (log) mkdirSync(log, { recursive: true });
let bad = 0;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  for (const travel of ['car', 'bike']) {
    const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(), f = rides[0].start;
    await page.goto(`${base}/canal-drive/?engine=own&bikeHud=0&travel=${travel}&at=${f[1]},${f[0]},${f[2]}${old ? '&riderLevel=0' : ''}${query ? `&${query}` : ''}`);
    await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player?.x && g.state === 4 && g.camera?.introOverview === 0; }, null, { timeout: 240_000 });
    await page.evaluate('globalThis.__name = f => f');
    for (const r of rides) {
      const t = Date.now();
      await page.evaluate(() => { const P = (window as any).canalRecallGame.player; P.handleInput = () => { P.throttle = 0; P.speed = 0; P.vx = 0; P.vy = 0; }; });
      await teleport(page, [r.start[0], r.start[1]], r.start[2]);
      await settle(page, t, 3000, false);
      const rows = await page.evaluate(({ start, way }) => {
        const g = (window as any).canalRecallGame, l = g.osmLoader, ppm = (0, eval)('PIXELS_PER_METER') as number, k = 111320 * Math.cos((l._lastCenterLat * Math.PI) / 180) * ppm, P = g.player, own = g.vectorMap._ownGround;
        const wp = way.map(p => [l._lastOffsetX + (p[0] - l._lastCenterLng) * k, l._lastOffsetY - (p[1] - l._lastCenterLat) * 111320 * ppm]);
        const here = (): [number, number] => [l._lastCenterLng + (P.x - l._lastOffsetX) / k, l._lastCenterLat - (P.y - l._lastOffsetY) / (111320 * ppm)];
        P.x = l._lastOffsetX + (start[0] - l._lastCenterLng) * k; P.y = l._lastOffsetY - (start[1] - l._lastCenterLat) * 111320 * ppm; P.angle = Math.atan2(wp[0][1] - P.y, wp[0][0] - P.x); P.speed = P.vx = P.vy = 0;
        let i = 0; const out: { at: [number, number]; z: number; ground: number; top: number; way: string; bridge: boolean; seg: number; arrived: number; blocked: number }[] = [];
        P.handleInput = function (this: any) { this._headingTarget = Math.atan2(wp[i][1] - this.y, wp[i][0] - this.x); this._cruiseFraction = 0.4; this.brake = 0; };
        let last = [NaN, NaN];
        for (let n = 0; n < 120 * 40 && i < wp.length; n++) {
          g.track.clearFrameCache(); g._stepPlayerPhysics(1 / 120);
          while (i < wp.length && Math.hypot(wp[i][0] - P.x, wp[i][1] - P.y) < 4 * ppm) i++;
          const at = here(), z = own.riderPose(at, P.angle).heightM;
          if (Number.isNaN(last[0]) || Math.hypot(P.x - last[0], P.y - last[1]) >= ppm / 2) { last = [P.x, P.y]; const c = g.track.getGuardRoad(P.x, P.y, P.angle); out.push({ at, z, ground: own.groundAt(at), top: own.heightAt(at), way: g.track.segments[c?.segIdx]?.name ?? '', bridge: !!g.track.segments[c?.segIdx]?.bridge, seg: c?.segIdx ?? -1, arrived: i, blocked: g._blockedCarFrames }); }
        }
        if (out.length) out[out.length - 1].arrived = i; // the ride ends on arrival, between two samples
        P.handleInput = () => {}; P.speed = P.vx = P.vy = 0;
        return out;
      }, { start: r.start, way: r.way });
      const faults: string[] = [], own = (x: typeof rows[0]) => (r.level === 'under' ? x.ground : x.top);
      const off = Math.max(...rows.map(x => Math.abs(x.z - own(x)))), jump = Math.max(0, ...rows.slice(2).map((x, i) => Math.abs(x.z - rows[i].z))), rise = Math.max(...rows.map(x => x.z)) - rows[0].z;
      const ways = [...new Set(rows.filter(x => r.level === 'under' && x.bridge).map(x => x.way))];
      if (off > OFF_M) faults.push(`${off.toFixed(2)} m off his own level`);
      if (jump > STEP_M) faults.push(`${jump.toFixed(2)} m of height in a metre ridden`);
      if (ways.length) faults.push(`taken by a bridge way over him: ${ways.join(', ')}`);
      if (r.climb && rise < r.climb) faults.push(`climbed ${rise.toFixed(2)} m of ${r.climb}`);
      const arrived = rows.at(-1)!.arrived;
      if (!old && r.reach && arrived < r.reach) faults.push(`reached ${arrived} of the ${r.reach} waypoints he must`);
      const wantFault = old && !!r.fault, ok = wantFault ? faults.length > 0 : old || !faults.length;
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${travel} ${r.id}: ${rows.length} samples, off ${off.toFixed(2)} m, steepest ${jump.toFixed(2)} m/m, rise ${rise.toFixed(2)} m, waypoints ${arrived}/${r.way.length}${faults.length ? `; ${faults.join('; ')}` : ''}`);
      if (log) writeFileSync(join(log, `${travel}-${r.id}${old ? '-old' : ''}.json`), JSON.stringify(rows));
    }
    await page.context().close();
  }
} finally { await browser.close(); }
console.log(bad ? `check:rider-level: ${bad} FAIL` : 'check:rider-level: ok');
process.exit(bad ? 1 : 0);
