/**
 * `npm run frame -- --at lat,lng,heading`: pictures of the game as a player sees it, desktop and phone, taken only
 * once everything is drawn; `--before` adds the same view from before this branch, and the street panorama stands
 * beside them. Exit code 1 when a picture cannot be trusted. Options: options.ts USAGE. Rules: ride.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { holesNote } from './holes.ts';
import { judge, placesOf, type KnownPlaces } from './known.ts';
import { parseArgs, uniqueNames, USAGE, type Device, type Options, type Pose } from './options.ts';
import { restartBehindProxy, streetPhoto, type Photo } from './photo.ts';
import { randomPoses } from './random.ts';
import { changedShare, launchBrowser, Ride, type Shot } from './ride.ts';
import { sheet, type Tile } from './sheet.ts';
import { changedFiles, filesAt, resolveRef, serveSite } from './site.ts';
import { staleBundles, staleWorldInputs } from './stale.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
type Side = 'before' | 'after';
interface Job { side: Side; device: Device }

async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { for (let x = queue.shift(); x !== undefined; x = queue.shift()) await run(x); }));
}

async function main(o: Options): Promise<boolean> {
  const out = path.resolve(ROOT, o.out), read = (f: string): any => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8'));
  const known: KnownPlaces | null = o.known ? read(o.known) : null;
  if (known) o.poses = uniqueNames([...o.poses, ...placesOf(known)]);
  if (o.random) {
    o.poses = uniqueNames([...o.poses, ...randomPoses(read('public/data/extracts/amsterdam/streets-routing.json'), o.random, o.seed)]);
    console.log(`random ride of ${o.random} places, --seed ${o.seed}`);
  }
  let swapped: Map<string, Buffer | null> | null = null, base = '';
  try { base = resolveRef(ROOT, o.before ?? 'auto'); } catch (e) { if (o.before) throw e; }
  if (base) {
    const changed = changedFiles(ROOT, base, ['public', 'src']);
    if (changed.some(f => f.startsWith('src/')) && !o.allowStale) {
      const stale = staleBundles(ROOT);
      if (stale) throw new Error(`the game would run old code. ${stale}\nRebuild them, or pass --allow-stale.`);
    }
    if (o.before) {
      const files = changed.filter(f => f.startsWith('public/') && !f.endsWith('.md'));
      if (!files.length) throw new Error(`nothing the game loads differs from ${base.slice(0, 9)}: before and after would be the same picture`);
      swapped = filesAt(ROOT, base, files);
      console.log(`before: ${base.slice(0, 9)}, ${files.length} files swapped`);
    }
  }
  const staleWorld = await staleWorldInputs(ROOT);
  if (staleWorld.length) console.log(`note: the compiled world cells are older than ${staleWorld.join(', ')}; a change there shows only after npm run world:compile`);

  const shots = new Map<string, Shot>();
  const key = (p: Pose, j: Job): string => `${p.name}-${j.device}-${j.side}`;
  const sides: Side[] = swapped ? ['before', 'after'] : ['after'];
  const jobs = o.devices.flatMap(device => sides.map(side => ({ side, device })));
  fs.mkdirSync(out, { recursive: true });
  const fileOf = (p: Pose, j: Job): string => path.join(out, `${p.name}-${j.device}${swapped ? `-${j.side}` : ''}.jpg`);
  // An older run's picture must not pass for this one's if this run fails part-way.
  for (const p of o.poses) for (const j of jobs) fs.rmSync(fileOf(p, j), { force: true });

  const browser = await launchBrowser();
  try {
    await pool(jobs, o.jobs, async j => {
      const site = await serveSite(ROOT, j.side === 'before' ? swapped! : undefined);
      let ride: Ride | null = null;
      try {
        ride = await Ride.open(browser, { site, device: j.device, cam: o.cam, query: o.query, prefs: o.prefs, hud: o.hud, free: o.free, tap: o.tap, boat: o.boat, timeoutMs: o.timeoutS * 1000 }, o.poses[0]);
        for (const p of o.poses) {
          const shot = await ride.shoot(p);
          shots.set(key(p, j), shot);
          await sharp(shot.image).jpeg({ quality: 90 }).toFile(fileOf(p, j));
          console.log(`${path.relative(ROOT, fileOf(p, j))}  ${shot.seconds.toFixed(0)} s${shot.problems.length ? `  DO NOT USE: ${shot.problems.join('; ')}` : ''}${shot.notes.length ? `  (${shot.notes.join('; ')})` : ''}`);
        }
      } finally { await ride?.close(); site.close(); }
    });
  } finally { await browser.close(); }

  let good = true;
  const rows: Tile[][] = [];
  for (const p of o.poses) for (const device of o.devices) {
    const pair = sides.map(side => ({ side, shot: shots.get(key(p, { side, device }))! }));
    const size = await sharp(pair[0].shot.image).metadata(), row: Tile[] = [];
    if (o.photo) {
      let photo: Photo | null = null, why = 'no street photo within 30 m';
      try { photo = await streetPhoto(p, pair[0].shot.vfovDeg ?? 65, size.width! / size.height!, o.boat); } catch (e) { why = `street photo failed: ${String((e as Error).message).slice(0, 120)}`; }
      if (photo) fs.writeFileSync(path.join(out, `${p.name}-${device}-photo.jpg`), photo.image); else console.log(`${p.name}: ${why}`);
      row.push({ image: photo?.image ?? null, caption: photo ? `street ${photo.year}, taken ${photo.distM.toFixed(0)} m away` : why });
    }
    if (swapped) {
      const [a, b] = await Promise.all(pair.map(x => sharp(x.shot.image).resize(720, 720, { fit: 'inside' }).greyscale().raw().toBuffer()));
      const share = changedShare(a, b);
      console.log(`${p.name} ${device}: ${(share * 100).toFixed(1)} % of the picture differs${share < 0.001 ? ': the change does not show here' : ''}`);
      const [n0, n1] = pair.map(x => x.shot.buildings ?? 0);
      if (Math.min(n0, n1) < 0.8 * Math.max(n0, n1)) pair[n0 < n1 ? 0 : 1].shot.problems.push(`drew ${Math.min(n0, n1)} buildings, the other side ${Math.max(n0, n1)}`);
    }
    for (const { side, shot } of pair) {
      if (shot.problems.length) good = false;
      row.push({ image: shot.image, warn: !!shot.problems.length, caption: `${swapped ? side : 'game'}, ${p.name}, ${device}${shot.problems.length ? `. DO NOT USE: ${shot.problems.join('; ')}` : ''}` });
    }
    rows.push(row);
  }
  const file = path.join(out, 'sheet.jpg');
  fs.writeFileSync(file, await sheet(rows));
  const faults = o.poses.flatMap(p => o.devices.flatMap(device => {
    const shot = shots.get(key(p, { side: 'after', device }))!, seen = shot.holes && holesNote(shot.holes);
    return seen ? [{ name: p.name, at: `${p.lat.toFixed(5)},${p.lng.toFixed(5)},${Math.round(p.heading)}`, device, pct: +(shot.holes!.share * 100).toFixed(2), seen }] : [];
  }));
  fs.writeFileSync(path.join(out, 'faults.json'), `${JSON.stringify(faults, null, 1)}\n`);
  console.log(`sky showing through the ground in ${new Set(faults.map(f => f.name)).size} of ${o.poses.length} places${faults.length ? `:\n${faults.map(f => `  ${f.name} --at ${f.at} (${f.device}) ${f.pct} %`).join('\n')}` : ''}`);
  if (known) {
    const device = o.devices[0], now = Object.fromEntries(Object.keys(known).map(k => [k, shots.get(key(o.poses.find(p => p.name === k)!, { side: 'after', device }))!]));
    if (Object.values(now).some(s => s.problems.length)) console.log('a picture could not be trusted: not compared with the list');
    else {
      const { fails, next } = judge(known, Object.fromEntries(Object.entries(now).map(([k, s]) => [k, +((s.holes?.share ?? 0) * 100).toFixed(2)])));
      if (o.update) fs.writeFileSync(path.resolve(ROOT, o.known), `{\n${Object.entries(next).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
      const left = o.update ? fails.filter(f => !f.includes('better')) : fails;
      for (const f of left) console.log(`FAIL ${f}`);
      if (left.length) good = false;
    }
  }
  console.log(`${path.relative(ROOT, file)}${good ? '' : '  (red captions: do not use those pictures)'}`);
  return good;
}

if (process.argv.length < 3 || process.argv.includes('--help')) { console.log(USAGE); process.exit(process.argv.length < 3 ? 2 : 0); }
let options: Options;
try { options = parseArgs(process.argv.slice(2), f => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8'))); } catch (e) { console.error(`${(e as Error).message}\n\n${USAGE}`); process.exit(2); }
restartBehindProxy();
try { process.exit((await main(options)) ? 0 : 1); } catch (e) { console.error((e as Error).message); process.exit(1); }
