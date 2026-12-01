/**
 * Wall family survey (lane wall-colour-20261130, #407): measure panorama wall colours over a stratified pand sample and
 * write the v4 wall-family tables (src/canalRecall/look/wallFamilies.ts reads src/canalRecall/look/wall-families.json).
 *
 *   node --import tsx scripts/look/wall-family-survey.ts [--crops=dir,dir] [--publish]
 *
 * Crops are rectified panorama wall crops as scripts/pand-reference/all-walls.ts writes them (<dir>/<pand>/walls.json
 * plus w<NN>-<bearing>.jpg); default: artifacts/wall-colour/crops and the pand-reference-walls archive. Per crop:
 *  - foliage share under MAX_FOLIAGE;
 *  - the capture's colour cast from its street pixels (panoWallReading.ts groundCast over the cached equirect,
 *    cached in artifacts/wall-colour/casts.json), then readWall: burnt pixels, leaves and trim dropped, brick faces
 *    read from their own pixels, light trim rebalancing the white;
 *  - the raw reading's L* inside RAW_L_BOUNDS, then lifted to sunlit exposure by the trim (exposureGain) and to
 *    display (displayOf: linear gain plus the judged BRICK_CHROMA_LIFT for brick) and classed (wallFamilyOf).
 * A pand's display wall is the median (per channel) of its used crops; brick when at least half its crops read brick. Strata: area (boundaries.json names, AREAS) x
 * period (BAG year). Shares are smoothed toward the period's pooled shares with SMOOTH_K pseudo-counts.
 * Writes artifacts/wall-colour/survey.json (every crop and why) and prints the tables; --publish writes the JSON table.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { MAX_FOLIAGE } from '../lib/cropWallReading.ts';
import { groundCast, readWall, type Gains } from '../../src/canalRecall/look/panoWallReading.ts';
import { listPanos } from '../pand-reference/select.ts';
import { cachedBytes } from '../pand-reference/core.ts';
import { loadCity, inRing } from './cityIndex.ts';
import { labToRgb, rgbToLab } from '../../src/canalRecall/look/brickTone.ts';
import { displayOf, exposureGain, hexOf, labOf, rgbOf, wallFamilyOf, RAW_L_BOUNDS, WALL_AREAS, WALL_FAMILIES, WALL_PERIODS, type WallFamily, type WallFamilyTable } from '../../src/canalRecall/look/wallFamilies.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const CROPS = (arg('crops') ?? `${path.join(ROOT, 'artifacts/wall-colour/crops')},${path.join(process.env.MAP_RECALL_SOURCE_DATA ?? '/Users/blackmad/Code/map-recall2-source-data', 'pand-reference-walls')}`).split(',').filter(d => fs.existsSync(d));
/** Pseudo-counts pulling a stratum's shares toward its period's pooled shares. */
export const SMOOTH_K = 6;
/** Areas, by boundaries.json names (the 19th-century ring west and east together). */
export const AREAS: Record<(typeof WALL_AREAS)[number], string[]> = {
  belt: ['Grachtengordel', 'Gouden Bocht', 'Nieuwmarkt/Lastage', 'Nieuwmarktbuurt', 'Weesperbuurt', 'Plantage'],
  jordaan: ['Jordaan'],
  'oud-zuid': ['Museumkwartier', 'Willemspark', 'Vondelparkbuurt', 'Schinkelbuurt'],
  'de-pijp': ['De Pijp', 'Oude Pijp', 'Nieuwe Pijp'],
  ring19: ['Kinkerbuurt', 'Da Costabuurt', 'Van Lennepbuurt', 'Helmersbuurt', 'Frederik Hendrikbuurt', 'Staatsliedenbuurt', 'Spaarndammerbuurt', 'Oost', 'Kadijken'],
};
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/boundaries.json'), 'utf8')) as { name: string; geometry: number[][][][] }[];
const polys = WALL_AREAS.flatMap((area, ai) => raw.filter(r => AREAS[area].includes(r.name)).flatMap(r => r.geometry.map(poly => ({ ai, ring: poly[0].map(([lat, lng]) => [lng, lat] as [number, number]) }))));
const areaIndexAt = (c: readonly [number, number]) => polys.find(p => inRing(c, p.ring))?.ai ?? -1;
const periodOf = (y: number | null) => y === null ? null : y < 1900 ? 'pre1900' : y < 1945 ? '1900-1944' : 'postwar';
const median = (a: number[]) => { const s = a.slice().sort((p, q) => p - q); return s[s.length >> 1]; };

const CASTS_FILE = path.join(ROOT, 'artifacts/wall-colour/casts.json');
const casts: Record<string, Gains | null> = fs.existsSync(CASTS_FILE) ? JSON.parse(fs.readFileSync(CASTS_FILE, 'utf8')) : {};
/** The capture's cast (panoWallReading.groundCast over its equirectangular panorama, from the panorama cache). */
async function castOf(panoId: string, near: [number, number]): Promise<Gains | null> {
  if (panoId in casts) return casts[panoId];
  let g: Gains | null = null;
  try {
    const rec = (await listPanos(near as any, 45)).find((p: any) => p.pano_id === panoId);
    const href = rec?._links?.equirectangular_full?.href ?? rec?._links?.equirectangular_medium?.href;
    if (href) { const { data, info } = await sharp(await cachedBytes(href, '.jpg')).resize(1024).removeAlpha().raw().toBuffer({ resolveWithObject: true }); g = groundCast(data, info.width, info.height, 3); }
  } catch { g = null; }
  casts[panoId] = g ? g.map(v => +v.toFixed(3)) as unknown as Gains : null;
  return casts[panoId];
}

type Crop = { file: string; tag: string; panoId?: string; capturedAt?: string; cast?: Gains | null; raw?: string; brick?: boolean; brickShare?: number; trim?: string | null; gain?: number; display?: string; rawL?: number; used: boolean; why?: string };
type Row = { pand: string; dir: string; year: number | null; area: string; period: string | null; crops: Crop[]; display: string | null; family: WallFamily | null };

async function main() {
  const city = new Map(loadCity().map(b => [b.id.slice(14), b]));
  const seen = new Set<string>(), rows: Row[] = [];
  // --reuse: re-aggregate the crop readings survey.json holds (the reading is the slow part).
  if (process.argv.includes('--reuse')) for (const r of JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/wall-colour/survey.json'), 'utf8')) as Row[]) { seen.add(r.pand); aggregate(r); rows.push(r); }
  for (const dir of CROPS) for (const pand of fs.readdirSync(dir).filter(d => /^\d{16}$/.test(d))) {
    if (seen.has(pand)) continue;
    const wj = path.join(dir, pand, 'walls.json');
    if (!fs.existsSync(wj)) continue;
    seen.add(pand);
    const b = city.get(pand);
    const row: Row = { pand, dir: path.basename(dir), year: b?.year ?? null, area: b ? (WALL_AREAS[areaIndexAt(b.centre)] ?? 'other') : 'other', period: periodOf(b?.year ?? null), crops: [], display: null, family: null };
    for (const w of (JSON.parse(fs.readFileSync(wj, 'utf8')).walls ?? []) as { tag: string; foliage?: number; panoId?: string; capturedAt?: string; centre?: [number, number] }[]) {
      const file = path.join(dir, pand, `${w.tag}.jpg`);
      if (!fs.existsSync(file)) continue;
      const c: Crop = { file: path.relative(ROOT, file), tag: w.tag, panoId: w.panoId, capturedAt: w.capturedAt, used: false };
      row.crops.push(c);
      if (typeof w.foliage === 'number' && w.foliage > MAX_FOLIAGE) { c.why = `foliage ${w.foliage}`; continue; }
      c.cast = w.panoId && w.centre ? await castOf(w.panoId, w.centre) : null;
      const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const r = readWall(data, info.width, info.height, info.channels, c.cast ?? [1, 1, 1]);
      if (!r) { c.why = 'too few wall pixels'; continue; }
      c.raw = hexOf(r.rgb); c.brick = r.brick; c.brickShare = r.brickShare; c.trim = r.trim ? hexOf(r.trim) : null;
      const L = rgbToLab(r.rgb)[0];
      c.rawL = +L.toFixed(1);
      if (L < RAW_L_BOUNDS[0] || L > RAW_L_BOUNDS[1]) { c.why = `raw L* ${L.toFixed(0)}`; continue; }
      const gain = exposureGain(r.trim), d = displayOf(r.rgb, gain, r.brick);
      c.gain = +gain.toFixed(3); c.display = hexOf(d); c.used = true;
    }
    aggregate(row);
    rows.push(row);
  }
  fs.writeFileSync(CASTS_FILE, JSON.stringify(casts));
  fs.mkdirSync(path.join(ROOT, 'artifacts/wall-colour'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'artifacts/wall-colour/survey.json'), JSON.stringify(rows, null, 1));

  const measured = rows.filter(r => r.family && r.period);
  console.log(`pands with crops ${rows.length}, measured ${measured.length}`);
  // Shares per stratum.
  const count = (rs: Row[]) => { const c: Partial<Record<WallFamily, number>> = {}; for (const r of rs) c[r.family!] = (c[r.family!] ?? 0) + 1; return c; };
  const strata: WallFamilyTable['strata'] = {};
  const table: string[] = [];
  for (const period of WALL_PERIODS) {
    const all = measured.filter(r => r.period === period), pooled = count(all), n0 = all.length;
    if (!n0) continue;
    strata[`*|${period}`] = Object.fromEntries(WALL_FAMILIES.filter(f => pooled[f]).map(f => [f, +(pooled[f]! / n0).toFixed(3)]));
    table.push(`*|${period} n=${n0} ${fmt(strata[`*|${period}`])}`);
    for (const area of WALL_AREAS) {
      const rs = all.filter(r => r.area === area), c = count(rs), n = rs.length;
      if (!n) continue;
      const s: Partial<Record<WallFamily, number>> = {};
      for (const f of WALL_FAMILIES) { const v = ((c[f] ?? 0) + SMOOTH_K * (strata[`*|${period}`][f] ?? 0)) / (n + SMOOTH_K); if (v > 0.0005) s[f] = +v.toFixed(3); }
      strata[`${area}|${period}`] = s;
      table.push(`${area}|${period} n=${n} raw ${fmt(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, +(v! / n).toFixed(2)])))}`);
    }
  }
  console.log(table.join('\n'));
  // Swatches: per family, the pre-1945 readings (all, when fewer than 6), quantile picks by L*.
  const swatches: WallFamilyTable['swatches'] = {};
  for (const f of WALL_FAMILIES) {
    // Brick swatches from the chromatic readings only (C* >= SWATCH_MIN_C): a dull (overcast) brick reading counts toward
    // its family's share but would draw grey; the light paints at least LIGHT_PAINT_MIN_L (see below).
    const ok = (h: string) => !BRICK.has(f) || (labOf(h).C >= SWATCH_MIN_C && (f === 'buff-brick' || labOf(h).h <= SWATCH_MAX_H));
    let hs = measured.filter(r => r.family === f && r.period !== 'postwar' && ok(r.display!)).map(r => r.display!);
    if (hs.length < 6) hs = measured.filter(r => r.family === f && ok(r.display!)).map(r => r.display!);
    if (f === 'light-paint') hs = hs.map(liftPaint);
    if (!hs.length) continue;
    const s = hs.sort((a, b) => labOf(a).L - labOf(b).L);
    swatches[f] = [...new Set([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(q => s[Math.min(s.length - 1, Math.floor(q * s.length))]))];
    const m = s[s.length >> 1], l = labOf(m);
    console.log(`swatch ${f} n=${hs.length} median ${m} (L* ${l.L.toFixed(0)} C* ${l.C.toFixed(0)}) ${swatches[f]!.join(' ')}`);
  }
  const pands: WallFamilyTable['pands'] = {};
  // A pand's own reading when it reads its family (a chromatic brick, a paint), else its family's swatch nearest in L*.
  for (const r of measured) {
    const own = r.family === 'light-paint' ? liftPaint(r.display!) : r.display!, list = swatches[r.family!] ?? [own];
    pands[r.pand] = [!BRICK.has(r.family!) || (labOf(own).C >= SWATCH_MIN_C && (r.family === 'buff-brick' || labOf(own).h <= SWATCH_MAX_H)) ? own : list.reduce((b, h) => Math.abs(labOf(h).L - labOf(own).L) < Math.abs(labOf(b).L - labOf(own).L) ? h : b), r.family!];
  }
  const all = rows.flatMap(r => r.crops), why = new Map<string, number>();
  for (const c of all) { const k = c.used ? 'used' : (c.why ?? 'unused').replace(/[\d.#a-f]+$/i, '').trim(); why.set(k, (why.get(k) ?? 0) + 1); }
  console.log('crops:', [...why].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  if (process.argv.includes('--publish')) {
    const out: WallFamilyTable = { v: 1, source: `scripts/look/wall-family-survey.ts ${new Date().toISOString().slice(0, 10)}: ${measured.length} measured pands (panorama crops, Gemeente Amsterdam CC BY 4.0)`, grid: areaGrid(), strata, swatches, pands };
    fs.writeFileSync(path.join(ROOT, 'src/canalRecall/look/wall-families.json'), JSON.stringify(out) + '\n');
    console.log('published src/canalRecall/look/wall-families.json');
  }
}
/** A pand's display wall and family from its used crops: the median display; a brick family when most crops read brick. */
function aggregate(row: Row): void {
  const used = row.crops.filter(c => c.used && c.raw && c.gain);
  if (!used.length) { row.display = null; row.family = null; return; }
  const brick = used.filter(c => c.brick).length * 2 >= used.length;
  const ds = used.map(c => displayOf(rgbOf(c.raw!), c.gain!, brick));
  const d = [0, 1, 2].map(i => median(ds.map(x => x[i])));
  row.display = hexOf(d); row.family = wallFamilyOf(d);
}
const BRICK = new Set<WallFamily>(['red-brick', 'brown-brick', 'dark-brick', 'buff-brick']);
/** Brick swatches: readings at least this chromatic. */
export const SWATCH_MIN_C = 10;
/** Red, brown and dark brick swatches: hue at most this (Lab degrees); yellower reads are a residual green-yellow cast. */
export const SWATCH_MAX_H = 66;
/**
 * Light paint at sunlit white (judged, David's call): white and cream fronts read L* 62-75 on the overcast captures, whose
 * auto exposure burns the trim (no lift then); a painted front is lifted to at least this L*, hue and chroma kept.
 */
export const LIGHT_PAINT_MIN_L = 84;
function liftPaint(hex: string): string {
  const [L, a, b] = rgbToLab(rgbOf(hex));
  return L >= LIGHT_PAINT_MIN_L ? hex : hexOf(labToRgb([LIGHT_PAINT_MIN_L, a, b]));
}
const fmt = (s: Partial<Record<string, number>>) => Object.entries(s).sort((a, b) => b[1]! - a[1]!).map(([k, v]) => `${k} ${v}`).join(', ');

/** The area grid: 0.003 x 0.002 deg cells (about 205 x 222 m) whose centre stands in an area. */
function areaGrid(): WallFamilyTable['grid'] {
  const lng0 = 4.82, lat0 = 52.33, dLng = 0.003, dLat = 0.002, cells: Record<string, number> = {};
  for (let i = 0; i * dLng < 0.14; i++) for (let j = 0; j * dLat < 0.07; j++) {
    const ai = areaIndexAt([lng0 + (i + 0.5) * dLng, lat0 + (j + 0.5) * dLat]);
    if (ai >= 0) cells[`${i},${j}`] = ai;
  }
  return { lng0, lat0, dLng, dLat, cells };
}

await main();
