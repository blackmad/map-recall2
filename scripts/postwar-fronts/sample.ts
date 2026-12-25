/**
 * Post-war housing (1945-2004), step 1: a photo of the street front of a random sample of the houses the generator draws.
 *
 *   node --import tsx scripts/postwar-fronts/sample.ts [--scale=<n>] [--strata=flat-1985,row-1985]
 *
 * Strata: flats (over 9 m or 150 m2) per decade and low rows. The pick is a hash of the pand id, at most one per 250 m
 * cell; houses with a model of their own, sheds and non-housing uses are left out. Each front is the longest road-facing
 * wall, from the straightest clear city panorama (Gemeente Amsterdam, CC BY 4.0).
 * Writes artifacts/postwar-fronts/{photos/<pand>.jpg,sample.json}. What was read is in readings.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import * as core from '../pand-reference/core.ts';
import * as select from '../pand-reference/select.ts';
import { aimedThumbnail } from '../pand-reference/rectify.ts';
import { rayBlocked } from '../house-crops/flags.ts';
import { loadCity, type CityBuilding } from '../look/cityIndex.ts';
import { modelCoveredIds } from '../look/modelCovered.ts';
import { stratumOf, type Stratum } from './strata.ts';

core.http.userAgent = 'MapRecall-PostwarFronts/1.0';
core.http.minGapMs = 120;
const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
fs.mkdirSync(path.join(OUT, 'photos'), { recursive: true });
const scale = Number(process.argv.find(a => a.startsWith('--scale='))?.slice(8) ?? 1);
const QUOTA: Record<Stratum, number> = { 'flat-1945': 24, 'flat-1955': 36, 'flat-1965': 24, 'flat-1975': 24, 'row-1945': 24, 'row-1965': 18, 'flat-1985': 36, 'row-1985': 36 };
const only = process.argv.find(a => a.startsWith('--strata='))?.slice(9).split(',');

const rank = (id: string) => createHash('sha256').update(`postwar-fronts:${id}`).digest('hex');
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
const covered = modelCoveredIds();
const pool = loadCity().map(b => ({ b, id: short(b.id), s: stratumOf(b) }))
  .filter((r): r is { b: CityBuilding; id: string; s: Stratum } => !!r.s && r.id.startsWith('0363') && !covered.has(r.id) && (!only || only.includes(r.s)))
  .sort((p, q) => (rank(p.id) < rank(q.id) ? -1 : 1));
const SAMPLE = path.join(OUT, 'sample.json');
const out: Record<string, any> = fs.existsSync(SAMPLE) ? JSON.parse(fs.readFileSync(SAMPLE, 'utf8')) : {};
const got: Record<string, number> = {}, cells = new Set<string>();
for (const r of Object.values(out)) if (r.photo) got[r.stratum] = (got[r.stratum] ?? 0) + 1;

async function shoot(r: (typeof pool)[number]) {
  const base = { stratum: r.s, year: r.b.year, heightM: r.b.heightM, areaM2: Math.round(r.b.areaM2), centre: r.b.centre };
  try {
    const fp = (await core.findPands([r.id])).get(core.normId(r.id));
    if (!fp) return { ...base, skip: 'not in tiles' };
    const c = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
    const others = await core.neighbourhood(c), picked = await select.pickWall(fp, others);
    const wall = [picked.wall, ...(picked.others ?? [])].filter((w): w is NonNullable<typeof w> => !!w && w.facing > 0.5 && w.roadDistM < 45).sort((p, q) => q.len - p.len)[0];
    if (!wall) return { ...base, skip: 'no street wall' };
    const rings = others.filter(o => o.id !== fp.id && Math.hypot(o.ring[0].x - wall.mid.x, o.ring[0].y - wall.mid.y) < 120).map(o => o.ring);
    const pick = select.rankPanos(wall, await select.listPanos(wall.mid)).find(p => !rayBlocked(core.lngLatToRd([p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]]), wall.mid, [wall.nx, wall.ny], rings));
    if (!pick || pick.obliquityDeg > 35) return { ...base, skip: pick ? 'oblique' : 'no clear panorama' };
    const thumb = await aimedThumbnail(pick, wall, r.b.heightM, 40);
    if (!thumb) return { ...base, skip: 'thumbnail failed' };
    fs.writeFileSync(path.join(OUT, 'photos', `${r.id}.jpg`), thumb.jpeg);
    return { ...base, photo: true, panoId: pick.panoId, panoDate: pick.timestamp?.slice(0, 10), wallM: Math.round(wall.len),
      bearingDeg: Math.round((Math.atan2(wall.nx, wall.ny) * 180 / Math.PI + 360) % 360), distM: Math.round(pick.distM), camera: pick.record.geometry.coordinates.slice(0, 2), headingDeg: thumb.headingDeg, fovDeg: thumb.fovDeg };
  } catch (e) { return { ...base, skip: String((e as Error).message).slice(0, 120) }; }
}
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (i < pool.length) {
    const r = pool[i++], cell = `${Math.floor(r.b.centre[0] / 0.0037)},${Math.floor(r.b.centre[1] / 0.0023)}`;
    if (out[r.id] || (got[r.s] ?? 0) >= QUOTA[r.s] * scale || cells.has(cell)) continue;
    cells.add(cell); got[r.s] = (got[r.s] ?? 0) + 1;
    out[r.id] = await shoot(r);
    if (!out[r.id].photo) got[r.s]--;
  }
}));
fs.writeFileSync(SAMPLE, JSON.stringify(out, null, 1));
const skips: Record<string, number> = {};
for (const r of Object.values(out)) if (r.skip) skips[r.skip] = (skips[r.skip] ?? 0) + 1;
console.log({ pool: pool.length, got, skips });
