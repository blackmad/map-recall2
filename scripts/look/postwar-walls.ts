/**
 * Wall colours of the 1945-84 housing complexes, from eye readings to src/canalRecall/look/postwar-walls.json.
 *
 *   node --import tsx scripts/look/postwar-walls.ts --list=1000            the complexes to photograph, biggest first (one building each)
 *   node --import tsx scripts/look/postwar-walls.ts --readings=r.txt --sheets=artifacts/industrial-fronts/postwar-
 *                                                                          add readings of the photo sheets
 *   node --import tsx scripts/look/postwar-walls.ts --publish              spread the readings over their complexes
 *
 * Photograph a list with scripts/industrial/front-photos.ts --ids=<list> --out=artifacts/industrial-fronts/postwar-0.
 * Readings: per line `<shard>/<sheet>` and one letter per cell (look/postwarWalls.ts), `-` where no wall shows. They are
 * kept per photographed building in scripts/look/postwar-wall-readings.json, so a new building tile set only needs --publish.
 *
 * A complex nobody could read takes the wall of the nearest read complex within NEAR_M built within NEAR_YEARS: checked
 * against the readings themselves (2026-12-22) that is the right colour for 47 %, where a draw from the city's mix is for 23 %.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { packIds, isPostwarCode, POSTWAR_WALLS } from '../../src/canalRecall/look/postwarWalls.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const EXTRACT = 'public/data/extracts/amsterdam', READINGS = 'scripts/look/postwar-wall-readings.json', OUT = 'src/canalRecall/look/postwar-walls.json';
const FIRST = 1945, LAST = 1984, MIN_HEIGHT_M = 4.5;
/** Same year, this close and this alike in height: one complex. */
const SAME_M = 45, SAME_HEIGHT_M = 2.5;
const NEAR_M = 300, NEAR_YEARS = 8;
const M_LNG = 68_000, M_LAT = 111_320;

type Home = { id: string; year: number; height: number; x: number; y: number };
const gunzip = (file: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());

function homes(): Home[] {
  const tileRoot = path.join(EXTRACT, 'building-tiles/14'), found = new Map<string, Home>();
  const other = new Set(Object.keys((JSON.parse(fs.readFileSync(`${EXTRACT}/industrial-buildings.json`, 'utf8')) as { ids: Record<string, string> }).ids).map(k => k.slice(-16)));
  for (const x of fs.readdirSync(tileRoot)) for (const file of fs.readdirSync(path.join(tileRoot, x))) {
    const factsFile = path.join(EXTRACT, 'building-facts/14', x, file.replace('.geojson.gz', '.json.gz'));
    if (!fs.existsSync(factsFile)) continue;
    const facts = gunzip(factsFile).buildings as Record<string, [number]>;
    for (const f of gunzip(path.join(tileRoot, x, file)).features) {
      const id = String(f.properties?.id ?? '').slice(-16), year = facts[`P${id}`]?.[0] ?? 0, height = f.properties?.height ?? 0;
      if (!/^0363\d{12}$/.test(id) || found.has(id) || other.has(id) || year < FIRST || year > LAST || height < MIN_HEIGHT_M) continue;
      const ring = (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : f.geometry.coordinates[0]) as [number, number][];
      found.set(id, { id, year, height, x: ring.reduce((s, p) => s + p[0], 0) / ring.length * M_LNG, y: ring.reduce((s, p) => s + p[1], 0) / ring.length * M_LAT });
    }
  }
  return [...found.values()].sort((a, b) => a.id.localeCompare(b.id));
}
function complexes(all: Home[]): Home[][] {
  const cell = (h: Home, dx = 0, dy = 0) => `${Math.floor(h.x / SAME_M) + dx},${Math.floor(h.y / SAME_M) + dy}`, grid = new Map<string, Home[]>();
  for (const h of all) { const k = cell(h); grid.set(k, [...grid.get(k) ?? [], h]); }
  const seen = new Set<Home>(), out: Home[][] = [];
  for (const start of all) {
    if (seen.has(start)) continue;
    const group = [start]; seen.add(start);
    for (const h of group) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const n of grid.get(cell(h, dx, dy)) ?? []) {
      if (seen.has(n) || n.year !== h.year || Math.abs(n.height - h.height) > SAME_HEIGHT_M || Math.hypot(n.x - h.x, n.y - h.y) >= SAME_M) continue;
      seen.add(n); group.push(n);
    }
    out.push(group);
  }
  return out;
}
/** A building's own measured wall beats a neighbour's reading, but not where the pixel reader saw paint: of 51 such buildings the photos show 7. */
const measured = (JSON.parse(fs.readFileSync('src/canalRecall/buurtProfiles/modern-pand-walls.json', 'utf8')) as { walls: Record<string, string> }).walls;
const trusted = (id: string) => measured[id]?.[0] === 'b';
const middle = (c: Home[]) => ({ x: c.reduce((s, h) => s + h.x, 0) / c.length, y: c.reduce((s, h) => s + h.y, 0) / c.length });

const readings: Record<string, string> = fs.existsSync(READINGS) ? JSON.parse(fs.readFileSync(READINGS, 'utf8')) : {};
if (arg('readings')) {
  const sheets = arg('sheets') ?? 'artifacts/industrial-fronts/postwar-';
  for (const line of fs.readFileSync(arg('readings')!, 'utf8').split('\n').filter(l => l.trim())) {
    const [sheet, codes] = line.trim().split(/\s+/), [shard, n] = sheet.split('/');
    const pands = fs.readFileSync(`${sheets}${shard}/sheets/${n}.txt`, 'utf8').trim().split('\n');
    if (codes.length !== pands.length) throw new Error(`${sheet}: ${codes.length} codes for ${pands.length} buildings`);
    [...codes].forEach((code, i) => {
      if (code !== '-' && !isPostwarCode(code)) throw new Error(`${sheet} cell ${i + 1}: ${code} is not a code`);
      readings[pands[i]] = code;
    });
  }
  fs.writeFileSync(READINGS, `${JSON.stringify(Object.fromEntries(Object.entries(readings).sort(([a], [b]) => a.localeCompare(b))))}\n`);
  console.log(`${Object.values(readings).filter(c => c !== '-').length} complexes read, ${Object.values(readings).filter(c => c === '-').length} without a visible wall`);
}
if (arg('list') || process.argv.includes('--publish')) {
  const groups = complexes(homes());
  if (arg('list')) {
    const mass = (c: Home[]) => c.reduce((s, h) => s + h.height, 0);
    const unread = groups.filter(c => !c.some(h => readings[h.id])).sort((a, b) => mass(b) - mass(a)).slice(0, Number(arg('list')));
    console.log(unread.map(c => { const m = middle(c); return c.reduce((a, b) => Math.hypot(b.x - m.x, b.y - m.y) < Math.hypot(a.x - m.x, a.y - m.y) ? b : a).id; }).join(','));
  } else {
    const placed = groups.map(c => ({ c, ...middle(c), code: c.map(h => readings[h.id]).find(r => r && r !== '-') }));
    const read = placed.filter(p => p.code), byCode = new Map<string, string[]>(), tally = { read: 0, near: 0, none: 0 };
    for (const p of placed) {
      let code = p.code, best = NEAR_M;
      if (!code) for (const r of read) { const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < best && Math.abs(r.c[0].year - p.c[0].year) <= NEAR_YEARS) { best = d; code = r.code; } }
      tally[p.code ? 'read' : code ? 'near' : 'none'] += p.c.length;
      if (code) byCode.set(code, [...byCode.get(code) ?? [], ...p.c.map(h => h.id).filter(id => p.code || !trusted(id))]);
    }
    const walls = Object.fromEntries(Object.keys(POSTWAR_WALLS).filter(k => byCode.has(k)).map(k => [k, packIds(byCode.get(k)!)]));
    fs.writeFileSync(OUT, `${JSON.stringify({ walls })}\n`);
    console.log(`${tally.read} homes in read complexes, ${tally.near} take a neighbour's, ${tally.none} keep the drawn mix`);
    console.log(Object.fromEntries([...byCode].map(([k, v]) => [k, v.length])));
  }
}
