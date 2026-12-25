/**
 * The depth measurement of the rider's-eye sample, in the real game: how much of each view is two surfaces fighting for
 * the same depth, and how much sky shows below the horizon. Slow (a minute or more a view on software drawing), so it
 * runs on a part of the sample.
 *
 *   node --import tsx scripts/rider-eye/fight.ts --poses=poses.json --out=<dir> [--root=<checkout>] [--every=10] [--jobs=2] [--race]
 *
 * `root` may be an older checkout: its whole public/ is served. Builds from before 18 December 2026 have no `?at=` link;
 * `--race` starts them through a shared-race link instead. Appends a line a view to <out>/fight.jsonl and skips the views
 * already there; a picture with the fighting pixels in red goes beside it.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { blobs, marksNear } from '../../src/canalRecall/riderEye/measures.js';
import { installProbe, probe } from '../frame/depthProbe.ts';
import { launchBrowser, Ride } from '../frame/ride.ts';
import { serveSite } from '../frame/site.ts';
import { surfacesAt } from '../frame/surfaces.ts';
import { CLICK_RADIUS, type NotePose } from './measure.js';

const arg = (k: string): string | undefined => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const root = path.resolve(arg('root') ?? path.resolve(import.meta.dirname, '../..')), out = path.resolve(arg('out') ?? 'artifacts/rider-eye/fight'), file = path.join(out, 'fight.jsonl');
fs.mkdirSync(out, { recursive: true });
const done = new Set(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).name as string) : []);
const every = Number(arg('every') ?? 1), queue = (JSON.parse(fs.readFileSync(arg('poses')!, 'utf8')) as NotePose[]).filter((_, i) => i % every === 0).filter(p => !done.has(p.name));
const MOST_FIGHTS = 6, TIMEOUT_MS = 420_000;
/** The page is opened afresh after this many views: a long ride over the city fills its memory. */
const VIEWS_A_PAGE = 6;
/** The older builds' link to a street ride from this place to one half a kilometre away. */
const byRace = process.argv.includes('--race'), raceLink = (p: NotePose): string => `travel=car#race=${[p.lat, p.lng, p.lat, p.lng, p.lat + 0.004, p.lng + 0.003].join()}`;
/** A marked pixel of a piece, as shares of the picture. */
function firstMarked(mark: Uint8Array, W: number, H: number, b: { x: number; y: number; w: number; h: number }): [number, number] {
  for (let y = Math.round(b.y * H); y < (b.y + b.h) * H; y++) for (let x = Math.round(b.x * W); x < (b.x + b.w) * W; x++) if (mark[y * W + x]) return [(x + 0.5) / W, (y + 0.5) / H];
  return [b.x, b.y];
}

// A browser to a job: software drawing keeps one core busy per browser, however many pages it has.
await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 2), queue.length) }, async () => {
  const browser = await launchBrowser();
  try {
    let open: { ride: Ride; site: Awaited<ReturnType<typeof serveSite>>; page: any; cam: string; left: number } | null = null;
    const shut = async (): Promise<void> => { await open?.ride.close().catch(() => {}); open?.site.close(); open = null; };
    for (let p = queue.shift(); p; p = queue.shift()) {
      const t0 = Date.now(), pose = { ...p, cam: p.chase ? 'chase' as const : 'fps' as const };
      try {
        if (open && (open.cam !== pose.cam || open.left <= 0)) await shut();
        if (!open) {
          const site = await serveSite(root);
          let ride: Ride;
          try { ride = await Ride.open(browser, { site, device: 'desktop', cam: pose.cam, query: byRace ? raceLink(pose) : '', hud: false, tap: null, boat: false, timeoutMs: TIMEOUT_MS }, pose); } catch (e) { site.close(); throw e; }
          open = { ride, site, page: (ride as any).page, cam: pose.cam, left: VIEWS_A_PAGE };
          await installProbe(open.page);
        }
        open.left--;
        const { ride, page } = open, shot = await ride.shoot(pose);
        await (ride as any).pixelRatio(null);
        const r = await probe(page, []), n = r.width * r.height, mark = new Uint8Array(n);
        // Changed by the near plane and not by standing still: a pixel that also changes by itself is a moving thing.
        for (let i = 0; i < n; i++) if (r.depth[i] && !r.still[i]) mark[i] = 1;
        const parts = blobs(mark, r.width, r.height, 4), at = parts.slice(0, MOST_FIGHTS).map(b => firstMarked(mark, r.width, r.height, b));
        const row = { name: p.name, share: mark.reduce((s, v) => s + v, 0) / n, nearClick: p.click ? marksNear(mark, r.width, r.height, p.click, CLICK_RADIUS) : undefined, moving: r.still.reduce((s, v) => s + (v ? 1 : 0), 0) / n, largest: parts.slice(0, MOST_FIGHTS), surfaces: await page.evaluate(surfacesAt, at).catch(() => []), holes: shot.holes, problems: shot.problems, seconds: Math.round((Date.now() - t0) / 1000) };
        const img = Buffer.from(r.base), raw = { raw: { width: r.width, height: r.height, channels: 3 as const } };
        await sharp(r.base, raw).jpeg({ quality: 85 }).toFile(path.join(out, `${p.name}-clean.jpg`));
        for (let i = 0; i < n; i++) if (mark[i]) img.set([255, 0, 0], i * 3);
        await sharp(img, raw).jpeg({ quality: 85 }).toFile(path.join(out, `${p.name}.jpg`));
        fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
        console.log(p.name, (row.share * 100).toFixed(4), '%', row.nearClick ?? '', `${row.seconds} s`, row.problems.join('; '));
        await (ride as any).pixelRatio(0.25);
      } catch (e) { console.error(p.name, String(e).split('\n')[0].slice(0, 200)); await shut(); }
    }
    await shut();
  } finally { await browser.close(); }
}));
