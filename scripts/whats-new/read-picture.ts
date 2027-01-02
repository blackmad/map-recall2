/**
 * Read a What's New picture against the street photo before it is published.
 *
 *   npm run picture:read -- --pic after.jpg --at lat,lng,heading [--pic … --at …] [--boat] [--photo own.jpg …]
 *       writes the picture, three enlarged parts, the street photo and the reader's instructions to .cache/picture-read/
 *       (--photo, one per --pic: a street photo you cut yourself, for when the city's search is down or the house stood in scaffolding)
 *   npm run picture:read -- --judge .cache/picture-read/forms.json
 *       turns the reader's forms into faults, and keeps them in scripts/whats-new/picture-reads/
 *
 * The reader is a fresh Claude (Sonnet) that is not told what the picture is there to show: a reader that knows looks at
 * nothing else. `--at` is the pose given to `npm run frame`. Faults are things to look at, not a verdict: each gets an
 * "answer" in the kept file (fixed, known, or not a fault and why). Rules: src/canalRecall/whatsNewFrontForms.ts.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import sharp from 'sharp';
import { findFaults, formProblems, type PictureFault, type PictureForm } from '../../src/canalRecall/whatsNewFrontForms.ts';
import { parsePose } from '../frame/options.ts';
import { restartBehindProxy, streetPhoto } from '../frame/photo.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const WORK = join(ROOT, '.cache/picture-read');
export const READS = join(ROOT, 'scripts/whats-new/picture-reads');

export interface Read { pic: string; sha: string; at: string; photo: string; faults: (PictureFault & { answer: string })[] }
export const shaOf = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex').slice(0, 16);

export const INSTRUCTIONS = `You inspect pictures from a cycling game set in Amsterdam, against a street photo of the same place. For each picture NAME there are:
- NAME-game.jpg, the whole game picture, and NAME-zoom1/2/3.jpg, its left, middle and right part enlarged;
- NAME-photo.jpg, the street photo (missing when no camera came by). The camera may stand or point a little differently: match the houses first.

Do NOT judge the picture as a whole. Fill in one form for each front: each house, shop or side wall wider than about 3 % of the picture, from left to right, also at the edges and in the distance. Look at every file of each picture.

- id: short name. building: false for stalls, sheds, boats and bridges.
- x0, x1: left and right edge of the front in percent of the WHOLE game picture's width, at the height of the row of windows you measure.
- upperX: [left edge of the leftmost window, right edge of the rightmost window] of one upper row, at that same height, same units; null when hidden or seen at a sharp slant.
- windows: does this wall have any window or door in the game?
- columnsGame, columnsPhoto: windows side by side on an upper floor; null when you can't count all of them.
- signGame, signPhoto: the name you read, "" when there is none, "unreadable" when you can't read it.
- goodsGame: what is on show inside ("guitars", "restaurant tables", "none"). usePhoto: what the photo shows there ("synthesizer shop", "home", "daycare", "unreadable").
- sameUse: "yes", "no" or "unseen": is it the same kind of business, or a home in both?
- photoMatch: "sure", "maybe" or "none": did you find this front in the photo?
- photoCentred: "yes", "no" or "unseen": do the windows stand in the middle of this front in the photo?
- strips: strips or panels of another material or colour beside, between or above a shop front that look like filler. A list of {"what": "...", "inPhoto": "yes"|"no"|"unseen"}; [] if none.
- odd: anything broken, floating, cut through, blank where a door or window belongs, or a big part the photo shows and the game lacks (tower, gable, bay window, corner door, whole floor). Same list form; [] if none.
- details: look in the enlarged parts at these places of each front, one by one, and list what the game shows there. Same list form; [] if none of them.
  1. each door and porch: does a stripe, band or bar run across it? Is the door level with the wall, a plain dark shape without depth?
  2. above the doors and shop windows: a dark or coloured box or board with nothing written on it?
  3. each arch or opening without a window in it: is its back a pale blank wall?
  4. the joint with the next front: does the gutter or roof edge jump up or down a little there, or do corner blocks, bands or courses stop halfway? inPhoto says whether the photo has the same jump or stop.
  5. railings, balconies, front doors and shutters: does the photo show one in a strong colour (red, blue, green, yellow, white) that is another colour in the game? Name both colours.
And per picture, objects: a list of texts for things that are no building and are clearly far too large or small, broken or hanging in the air, with x,y in percent; [] if none.

The game is drawn simply on purpose. Less detail, other colours of walls, weather, trees, cars, people, bicycles, scaffolding and graffiti never count. If you can't see it, say "unseen": don't guess.

Write one JSON file, a list of {"pic": "NAME", "fronts": [form, ...], "objects": [...]}. Start no other agents and read nothing else.
`;

/** The picture's three overlapping parts above the handlebars, enlarged: a house in the distance is 80 pixels wide otherwise. */
export async function zooms(picture: Buffer): Promise<Buffer[]> {
  const { width, height } = await sharp(picture).metadata(), h = Math.round(height! * 0.66);
  return Promise.all([[0, 0.4], [0.3, 0.7], [0.6, 1]].map(([a, b]) => {
    const left = Math.round(a * width!), w = Math.round(b * width!) - left;
    return sharp(picture).extract({ left, top: 0, width: w, height: h }).resize(1300, 1300, { fit: 'inside' }).jpeg({ quality: 88 }).toBuffer();
  }));
}

/** Reads are asked for from this day on; older pictures were published without one. */
export const READS_FROM = '2026-12-27';
/** Pictures of newer notes that nobody read against the street photo, and faults without an answer. A reminder, never a failure. */
export function unread(notes: { date: string; images?: ({ src: string } | string)[] }[], readOf: (pic: string) => Read | null): string[] {
  return notes.filter(n => n.date >= READS_FROM).flatMap(n => (n.images ?? []).flatMap(i => {
    const src = typeof i === 'string' ? i : i.src, pic = nameOf(src);
    if (/^https?:/.test(src) || /-before$/.test(pic)) return [];
    const read = readOf(pic);
    if (!read) return [`${src}: not read against the street photo (npm run picture:read)`];
    const open = read.faults.filter(f => !f.answer.trim());
    return open.length ? [`${src}: ${open.length} of ${read.faults.length} faults have no answer in scripts/whats-new/picture-reads/${pic}.json`] : [];
  }));
}
export const keptRead = (pic: string): Read | null => { const f = join(READS, `${pic}.json`); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Read : null; };

const all = (args: string[], name: string): string[] => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] ? [args[i + 1]] : []));
const nameOf = (file: string): string => basename(file).replace(/\.(jpe?g|png|webp)$/i, '');

async function prepare(pics: string[], ats: string[], boat: boolean, own: string[] = []): Promise<void> {
  if (pics.length !== ats.length) throw new Error('give each --pic its own --at lat,lng,heading (the pose from npm run frame)');
  if (own.length && own.length !== pics.length) throw new Error('give --photo for every --pic, or for none');
  if (new Set(pics.map(nameOf)).size !== pics.length) throw new Error('two pictures have the same file name');
  const poses = ats.map(parsePose), gone = [...pics, ...own].filter(p => !existsSync(p));
  if (gone.length) throw new Error(`no such picture: ${gone.join(', ')}`);
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  const jobs: Omit<Read, 'faults'>[] = [];
  for (const [i, file] of pics.entries()) {
    const bytes = readFileSync(file), pic = nameOf(file), { width, height } = await sharp(bytes).metadata();
    let photo = 'none within 30 m';
    if (own[i]) { photo = 'cut by hand'; await sharp(own[i]).jpeg({ quality: 92 }).toFile(join(WORK, `${pic}-photo.jpg`)); } else try {
      const got = await streetPhoto(poses[i], 65, width! / height!, boat);
      if (got) { photo = `${got.year}, ${got.distM.toFixed(0)} m away`; writeFileSync(join(WORK, `${pic}-photo.jpg`), got.image); }
    } catch (e) { photo = `failed: ${(e as Error).message.slice(0, 100)}`; }
    await sharp(bytes).jpeg({ quality: 92 }).toFile(join(WORK, `${pic}-game.jpg`));
    for (const [k, z] of (await zooms(bytes)).entries()) writeFileSync(join(WORK, `${pic}-zoom${k + 1}.jpg`), z);
    jobs.push({ pic, sha: shaOf(bytes), at: ats[i], photo });
    console.log(`${pic}: street photo ${photo}`);
  }
  writeFileSync(join(WORK, 'jobs.json'), JSON.stringify(jobs, null, 1));
  writeFileSync(join(WORK, 'INSTRUCTIONS.md'), INSTRUCTIONS);
  console.log(`\nNow start one fresh Sonnet agent (at most 10 pictures each) with only this:\n  Read ${join(WORK, 'INSTRUCTIONS.md')} and do what it says for: ${jobs.map(j => j.pic).join(' ')}. The files are in that folder. Write your JSON to ${join(WORK, 'forms.json')}.\nThen: npm run picture:read -- --judge ${relative(process.cwd(), join(WORK, 'forms.json'))}`);
}

function judge(files: string[]): void {
  const forms = files.flatMap(f => { const json: unknown = JSON.parse(readFileSync(f, 'utf8')); const bad = formProblems(json); if (bad.length) throw new Error(`${f} can't be judged:\n  ${bad.join('\n  ')}`); return json as PictureForm[]; });
  const jobs = JSON.parse(readFileSync(join(WORK, 'jobs.json'), 'utf8')) as Omit<Read, 'faults'>[];
  const missing = jobs.filter(j => !forms.some(f => f.pic === j.pic)).map(j => j.pic);
  if (missing.length) throw new Error(`no form for ${missing.join(', ')}`);
  mkdirSync(READS, { recursive: true });
  for (const j of jobs) {
    const faults = findFaults(forms.find(f => f.pic === j.pic)!), file = join(READS, `${j.pic}.json`);
    // Answers already given to the same fault stay.
    const old = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Read).faults : [];
    const read: Read = { ...j, faults: faults.map(f => ({ ...f, answer: old.find(o => o.kind === f.kind && o.where === f.where && o.what === f.what)?.answer ?? '' })) };
    writeFileSync(file, `${JSON.stringify(read, null, 1)}\n`);
    console.log(`\n${j.pic} (street photo ${j.photo}): ${faults.length ? `${faults.length} to look at` : 'nothing found'}`);
    for (const f of faults) console.log(`  ${f.kind}: ${f.where}: ${f.what}`);
  }
  console.log(`\nLook at each one in the picture and the photo. Write what you did in its "answer" (${relative(ROOT, READS)}): "fixed", "known: who has it", or "not a fault: why". Commit the file with the note.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), forms = all(args, 'judge'), pics = all(args, 'pic');
  try {
    if (forms.length) judge(forms);
    else if (pics.length) { restartBehindProxy(); await prepare(pics, all(args, 'at'), args.includes('--boat'), all(args, 'photo')); }
    else { console.log('npm run picture:read -- --pic after.jpg --at lat,lng,heading [--pic … --at …] [--boat] [--photo own.jpg …]\nnpm run picture:read -- --judge forms.json'); process.exitCode = 2; }
  } catch (e) { console.error((e as Error).message); process.exitCode = 1; }
}
