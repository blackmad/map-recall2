/**
 * `npm run homepage:shots [-- name ...]`: takes the homepage's pictures of the game again and writes them to
 * public/canal-drive/assets/landing/. Run it whenever the game's look has moved on; nothing on the page is placed by
 * hand. Each picture waits until the city is fully drawn (scripts/frame/ride.ts) and is refused when it is not.
 *
 * The picture of a question comes from the film, which rides until the game asks one: `npm run film -- question
 * --until-question --seconds 2 --size 1440x900` first, and `npm run film -- boat --seconds 1 --size 1440x900`,
 * then `npm run homepage:shots -- question boat`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { checkedPose, type Cam, type Device } from '../frame/options.ts';
import { launchBrowser, Ride } from '../frame/ride.ts';
import { serveSite } from '../frame/site.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/canal-drive/assets/landing');
interface View { at: [number, number, number]; device: Device; cam: Cam; /** Extra page flags. */ query?: string; width: number }
const VIEWS: Record<string, View> = {
  // The hero asks which canal this is: this bridge and its canal must fill the view (landing.html, #try). The eye is
  // raised from 1.8 m to 2.6 m to see the water over the hump of the bridge.
  'hero-desktop': { at: [52.36464, 4.89589, 180], device: 'desktop', cam: 'fps', query: 'fpsEye=2.6', width: 1440 },
  'hero-phone': { at: [52.36464, 4.89589, 180], device: 'phone', cam: 'fps', query: 'fpsEye=2.6', width: 780 },
  shops: { at: [52.38331, 4.88602, 130], device: 'desktop', cam: 'fps', width: 1200 },
  landmark: { at: [52.36110, 4.88660, 219], device: 'desktop', cam: 'fps', width: 1200 },
};
/** Pictures cut from the film at a moment in the ride: the question once it is up, the boat because it must be under way. */
const FROM_FILM: Record<string, { shot: string; after: RegExp; seconds: number; width: number }> = {
  question: { shot: 'question', after: /^question/, seconds: 1.2, width: 1200 },
  boat: { shot: 'boat', after: /^start/, seconds: 0.5, width: 1200 },
};

const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(VIEWS);
const unknown = names.filter(n => !VIEWS[n] && !FROM_FILM[n]);
if (unknown.length) { console.error(`no picture called ${unknown.join(', ')}; there are ${[...Object.keys(VIEWS), ...Object.keys(FROM_FILM)].join(', ')}`); process.exit(2); }
const save = async (name: string, image: Buffer, width: number): Promise<void> => {
  const file = path.join(OUT, `${name}.webp`);
  await sharp(image).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
  console.log(`${path.relative(ROOT, file)}  ${Math.round(fs.statSync(file).size / 1024)} KB`);
};

let failed = false;
const browser = await launchBrowser();
for (const name of names) {
  const cut = FROM_FILM[name], view = VIEWS[name];
  if (cut) {
    const film = path.join(ROOT, 'artifacts/film'), log = JSON.parse(fs.readFileSync(path.join(film, `${cut.shot}.json`), 'utf8')) as { fps: number; marks: { t: number; what: string }[] };
    const mark = log.marks.find(m => cut.after.test(m.what));
    if (!mark) { console.error(`${name}: nothing was asked in the film of ${cut.shot}`); failed = true; continue; }
    await save(name, fs.readFileSync(path.join(film, cut.shot, `f${String(Math.round((mark.t + cut.seconds) * log.fps)).padStart(5, '0')}.jpg`)), cut.width);
    continue;
  }
  const site = await serveSite(ROOT), pose = checkedPose(name, ...view.at, view.cam);
  let ride: Ride | null = null;
  try {
    ride = await Ride.open(browser, { site, device: view.device, cam: view.cam, query: view.query ?? '', hud: false, boat: false, timeoutMs: 420_000 }, pose);
    const shot = await ride.shoot(pose);
    if (shot.problems.length) { console.error(`${name}: not saved, ${shot.problems.join('; ')}`); failed = true; continue; }
    await save(name, shot.image, view.width);
  } catch (e) { console.error(`${name}: ${(e as Error).message.split('\n')[0]}`); failed = true; } finally { await ride?.close(); site.close(); }
}
await browser.close();
process.exit(failed ? 1 : 0);
