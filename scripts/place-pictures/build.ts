/**
 * Draws the pictures on the fact cards (src/canalRecall/game/placePictures.ts) from the game's own city.
 *
 *   node --import tsx scripts/place-pictures/build.ts [--kind=building,landmark] [--only=<fact id>,…] [--part=1/3] [--force]
 *     draws what is not drawn yet into .cache/place-pictures (2 to 8 s for a building, about 40 s for a tile with ground)
 *   node --import tsx scripts/place-pictures/build.ts --publish
 *     lays everything drawn on sheets in public/data/extracts/amsterdam/place-pictures-v1 and prints what is missing
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { PLACE_PICTURES, type PlacePictureIndex } from '../../src/canalRecall/game/placePictures.ts';
import { placeDrawer } from './draw.ts';
import { listPlaces } from './places.ts';
import { finish, layOut, nearbyOrder } from './sheet.ts';

const root = process.cwd();
const flag = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const drawnDir = path.join(root, '.cache/place-pictures');
const fileOf = (id: string) => path.join(drawnDir, `${id}.png`);
const PER_SHEET = 12;
fs.mkdirSync(drawnDir, { recursive: true });
const { places, without } = listPlaces(root);

if (process.argv.includes('--publish')) await publish();
else await drawAll();

async function drawAll() {
  const kinds = flag('kind')?.split(','), only = flag('only')?.split(','), [part, parts] = (flag('part') ?? '1/1').split('/').map(Number);
  const wanted = nearbyOrder(places.filter(p => (!kinds || kinds.includes(p.kind)) && (!only || only.includes(p.id))));
  // A stretch of the city each, not every third place: what one place read of the city serves the next.
  const mine = wanted.slice(Math.floor(wanted.length * (part - 1) / parts), Math.floor(wanted.length * part / parts))
    .filter(p => process.argv.includes('--force') || !(fs.existsSync(fileOf(p.id)) || fs.existsSync(`${fileOf(p.id)}.none`)));
  const draw = await placeDrawer(root);
  const start = Date.now();
  let done = 0, none = 0;
  for (const place of mine) {
    let why = '';
    try {
      const drawing = await draw(place);
      if (typeof drawing === 'string') why = drawing;
      else {
        const { data, width, height } = await finish(drawing);
        await sharp(data, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 6 }).toFile(`${fileOf(place.id)}.part`);
        fs.renameSync(`${fileOf(place.id)}.part`, fileOf(place.id));
        fs.rmSync(`${fileOf(place.id)}.none`, { force: true });
      }
    } catch (error) { why = `failed: ${(error as Error).message}`; }
    if (why) { none++; fs.writeFileSync(`${fileOf(place.id)}.none`, why); console.log(`  ${place.id} (${place.name}): ${why}`); }
    if (process.env.EACH) console.log(`${place.name} ${Date.now() - start} ms, ${Math.round(process.memoryUsage().rss / 1e6)} MB`);
    if (++done % 25 === 0) console.log(`${done}/${mine.length}, ${Math.round((Date.now() - start) / done)} ms each, ${none} without`);
  }
  console.log(`drawn ${done - none} of ${mine.length}`);
}

async function publish() {
  const out = path.join(root, 'public/data/extracts/amsterdam', PLACE_PICTURES);
  const drawn = nearbyOrder(places.filter(p => fs.existsSync(fileOf(p.id))));
  const sized = [];
  for (const { id } of drawn) { const { width, height } = await sharp(fileOf(id)).metadata(); sized.push({ id, width: width!, height: height! }); }
  const { placed, sheets } = layOut(sized, PER_SHEET);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let bytes = 0;
  for (const [i, size] of sheets.entries()) {
    const file = path.join(out, `${i}.webp`);
    await sharp({ create: { ...size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(placed.filter(p => p.sheet === i).map(p => ({ input: fileOf(p.id), left: p.x, top: p.y })))
      .webp({ quality: 80, alphaQuality: 90, effort: 5 }).toFile(file);
    bytes += fs.statSync(file).size;
  }
  const index: PlacePictureIndex = { version: 1, sheets: sheets.map((s, i) => ({ file: `${i}.webp`, ...s })),
    places: Object.fromEntries(placed.map(p => [p.id, [p.sheet, p.x, p.y, p.width, p.height]])) };
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
  const kinds = new Map<string, [number, number]>();
  const have = new Set(drawn.map(p => p.id));
  for (const p of places) { const row = kinds.get(p.kind) ?? [0, 0]; row[1]++; if (have.has(p.id)) row[0]++; kinds.set(p.kind, row); }
  for (const [kind, [has, all]] of kinds) console.log(`${kind}: ${has} of ${all}`);
  console.log(`${placed.length} pictures on ${sheets.length} sheets, ${(bytes / 1e6).toFixed(1)} MB; ${without.length} places with facts have no place to draw`);
}
