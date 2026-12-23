/**
 * npm run pano:find -- <what> [--year=2025] [--radius=35] [--top=5] [--size=4000] [--out=file.jpg] [--json]
 *
 * The best stored panorama for a place, from the archive on the external drive (docs/panorama-archive.md):
 *   pano:find -- 0363100012216988            a BAG building: captures ranked for its street front (rankPanosWithYears)
 *   pano:find -- "De Clercqstraat 34"        an address (looked up at PDOK), then the building it stands in
 *   pano:find -- 4.8697,52.3697              a coordinate (lng,lat): the newest year first, then the nearest
 * --out saves the best one. Only stored captures are listed; a newer one may exist at the city (scripts/panoramas/pick.ts).
 */
import fs from 'node:fs';
import { findPands, lngLatToRd, neighbourhood, pointInRing, type Footprint, type Rd } from '../../pand-reference/core.ts';
import { pickWall, rankPanosWithYears } from '../../pand-reference/select.ts';
import { orderRecencyFirst } from '../../../src/canalRecall/panoramas/recency.ts';
import { archivedImage, archivedNear, imageUrl, openForReading, resizedImage, toRecord, type PanoRow, type Size } from './store.ts';

const args = process.argv.slice(2), opt = (k: string) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const what = args.filter(a => !a.startsWith('--')).join(' ').trim();
const year = opt('year') ? Number(opt('year')) : undefined, radius = Number(opt('radius') ?? 35), top = Number(opt('top') ?? 5), size = Number(opt('size') ?? 4000) as Size;
type Found = { panoId: string; year: number; taken: string; distM: number; aimDeg: number; obliquityDeg?: number; path: string; sizes: number[] };

async function address(q: string): Promise<Rd> {
  const res = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=1&fq=type:adres&fq=woonplaatsnaam:Amsterdam&q=${encodeURIComponent(q)}`);
  const doc = ((await res.json()) as any).response?.docs?.[0];
  if (!doc) throw new Error(`no Amsterdam address found for "${q}"`);
  console.error(`address: ${doc.weergavenaam}`);
  const [lng, lat] = doc.centroide_ll.match(/[\d.]+/g).map(Number);
  return lngLatToRd([lng, lat]);
}

const archive = openForReading();
if (!archive) { console.error('the panorama archive is not there: is the drive connected?'); process.exit(1); }
if (!what) { console.error('usage: pano:find -- <BAG id | address | lng,lat>'); process.exit(2); }

let at: Rd | null = null, building: Footprint | undefined;
const coordinate = /^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/.exec(what);
if (coordinate) at = lngLatToRd([Number(coordinate[1]), Number(coordinate[2])]);
else if (/^(NL\.IMBAG\.Pand\.)?\d{16}$/.test(what)) {
  building = [...(await findPands([what])).values()][0];
  if (!building) { console.error(`no building ${what} in the extract`); process.exit(1); }
} else {
  at = await address(what);
  building = (await neighbourhood(at)).find(f => pointInRing(at!, f.ring));
}

const bearing = (from: Rd, to: Rd) => (Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI + 360) % 360;
const sizesOf = archive.db.prepare('SELECT size FROM image WHERE path=? ORDER BY size');
const found = (p: PanoRow, to: Rd, obliquityDeg?: number): Found => ({
  panoId: p.id, year: p.year, taken: p.ts.slice(0, 10), distM: +Math.hypot(p.x - to.x, p.y - to.y).toFixed(1), aimDeg: Math.round(bearing(p, to)),
  ...(obliquityDeg === undefined ? {} : { obliquityDeg: Math.round(obliquityDeg) }), path: p.path, sizes: (sizesOf.all(p.path) as { size: number }[]).map(r => r.size),
});
let list: Found[] = [];
if (building) {
  const { wall, note } = await pickWall(building, await neighbourhood(building.ring[0]));
  if (wall) {
    console.error(`building ${building.id}: front ${wall.len.toFixed(1)} m (${note})`);
    const rows = archivedNear(archive.db, wall.mid, radius, year), byId = new Map(rows.map(r => [r.id, r]));
    list = rankPanosWithYears(wall, rows.map(toRecord)).ranked.map(p => found(byId.get(p.panoId)!, wall.mid, p.obliquityDeg));
  }
  at ??= wall?.mid ?? building.ring[0];
}
if (!list.length) {
  const to = at!;
  list = orderRecencyFirst(archivedNear(archive.db, to, radius, year), { year: p => p.year, quality: (a, b) => Math.hypot(a.x - to.x, a.y - to.y) - Math.hypot(b.x - to.x, b.y - to.y) }).map(p => found(p, to));
}
if (args.includes('--json')) console.log(JSON.stringify(list.slice(0, top), null, 1)); else console.table(list.slice(0, top).map(({ sizes, ...f }) => ({ ...f, sizes: sizes.join(' ') })));
if (!list.length) { console.error('nothing stored there'); process.exit(1); }
const out = opt('out');
if (out) {
  const url = imageUrl(list[0].path, size), bytes = archivedImage(url) ?? await resizedImage(url);
  if (!bytes) { console.error(`the best capture is not stored at ${size} px`); process.exit(1); }
  fs.writeFileSync(out, bytes); console.error(`saved ${out}`);
}
