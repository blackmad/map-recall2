/**
 * Wall colours of the housing complexes built since 1945, from eye readings to src/canalRecall/look/postwar-walls.json.
 *
 *   node --import tsx scripts/look/postwar-walls.ts --list=1000            the complexes to photograph, biggest first (one building each);
 *                                                                          --from= and --to= keep to those building years,
 *                                                                          --tall= to those at least that many metres high
 *   node --import tsx scripts/look/postwar-walls.ts --readings=r.txt --sheets=artifacts/industrial-fronts/postwar-
 *                                                                          add readings of the photo sheets
 *   node --import tsx scripts/look/postwar-walls.ts --publish              spread the readings over their complexes
 *
 * Photograph a list with scripts/industrial/front-photos.ts --ids=<list> --out=artifacts/industrial-fronts/postwar-0.
 * Readings: per line `<shard>/<sheet>` and one letter per cell (look/postwarWalls.ts), `-` where no wall shows. They are
 * kept per photographed building in scripts/look/postwar-wall-readings.json, so a new building tile set only needs --publish.
 *
 * A complex can hold rows of different brick (12 of the 20 complexes read twice, 2026-12-23), so a row takes its own reading and
 * only an unread row that of the nearest read row in its complex. A complex nobody could read takes the wall of the nearest read complex within NEAR_M built within NEAR_YEARS: checked
 * against the readings themselves (2026-12-22, 1945-84) that is the right colour for 47 %, where a draw from the city's mix is for 23 %.
 */
import fs from 'node:fs';
import { packIds } from '../../src/canalRecall/look/packedIds.ts';
import { isPostwarCode, POSTWAR_WALLS } from '../../src/canalRecall/look/postwarWalls.ts';
import { complexes, homes, middle, middleHome, readByRow, type Home } from './complexes.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const READINGS = 'scripts/look/postwar-wall-readings.json', OUT = 'src/canalRecall/look/postwar-walls.json';
/** The years to list; --publish always spreads the readings of all of them. */
const FIRST = Number(arg('from') ?? 1945), LAST = Number(arg('to') ?? 2030);
/** Same year, this close and this alike in height: one complex. */
const SAME = { m: 45, heightM: 2.5 };
const NEAR_M = 300, NEAR_YEARS = 8;

/** A building's own measured wall beats a neighbour's reading, but not where the pixel reader saw paint: of 51 such buildings the photos show 7. */
const measured = (JSON.parse(fs.readFileSync('src/canalRecall/buurtProfiles/modern-pand-walls.json', 'utf8')) as { walls: Record<string, string> }).walls;
const trusted = (id: string) => measured[id]?.[0] === 'b';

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
  const groups = complexes(homes(arg('list') ? FIRST : 1945, arg('list') ? LAST : 2030), SAME);
  if (arg('list')) {
    const mass = (c: Home[]) => c.reduce((s, h) => s + h.height, 0);
    const unread = groups.filter(c => !c.some(h => readings[h.id]) && c[0].height >= Number(arg('tall') ?? 0)).sort((a, b) => mass(b) - mass(a)).slice(0, Number(arg('list')));
    console.log(unread.map(c => middleHome(c).id).join(','));
  } else {
    const seen = (id: string) => readings[id] === '-' ? undefined : readings[id];
    const placed = groups.map(c => ({ c, ...middle(c), codes: readByRow(c, seen) }));
    const read = placed.filter(p => p.codes.size), byCode = new Map<string, string[]>(), tally = { read: 0, near: 0, none: 0 };
    const add = (code: string, id: string) => { const list = byCode.get(code); if (list) list.push(id); else byCode.set(code, [id]); };
    for (const p of placed) {
      if (p.codes.size) { tally.read += p.c.length; for (const [id, code] of p.codes) add(code, id); continue; }
      let from: (typeof placed)[number] | null = null, best = NEAR_M;
      for (const r of read) { const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < best && Math.abs(r.c[0].year - p.c[0].year) <= NEAR_YEARS) { best = d; from = r; } }
      tally[from ? 'near' : 'none'] += p.c.length;
      if (from) for (const h of p.c) if (!trusted(h.id)) add(from.codes.get(middleHome(from.c).id)!, h.id);
    }
    const walls = Object.fromEntries(Object.keys(POSTWAR_WALLS).filter(k => byCode.has(k)).map(k => [k, packIds(byCode.get(k)!)]));
    fs.writeFileSync(OUT, `${JSON.stringify({ walls })}\n`);
    console.log(`${tally.read} homes in read complexes, ${tally.near} take a neighbour's, ${tally.none} keep the drawn mix`);
    console.log(Object.fromEntries([...byCode].map(([k, v]) => [k, v.length])));
  }
}
