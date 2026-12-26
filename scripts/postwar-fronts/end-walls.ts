/**
 * End walls of post-war rows, step 1: a photo of the free end wall of a random sample of row ends (1945-2004).
 *
 *   node --import tsx scripts/postwar-fronts/end-walls.ts [--each=14]
 *
 * An end wall is an exposed wall straight across the house from a party wall. The pick is a hash of the pand id, at most one
 * per 250 m cell, from the straightest clear city panorama (Gemeente Amsterdam, CC BY 4.0). Writes
 * artifacts/postwar-fronts/{ends/<pand>.jpg,ends.json}. What was read is in end-walls.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import * as core from '../pand-reference/core.ts';
import * as select from '../pand-reference/select.ts';
import { loadPano, rectifyWall } from '../pand-reference/rectify.ts';
import { rayBlocked } from '../house-crops/flags.ts';
import { loadCity, type CityBuilding } from '../look/cityIndex.ts';
import { modelCoveredIds } from '../look/modelCovered.ts';
import { stratumOf, type Stratum } from './strata.ts';

core.http.userAgent = 'MapRecall-PostwarFronts/1.0';
core.http.minGapMs = 120;
const OUT = path.resolve(import.meta.dirname, '../../artifacts/postwar-fronts');
fs.mkdirSync(path.join(OUT, 'ends'), { recursive: true });
const each = Number(process.argv.find(a => a.startsWith('--each='))?.slice(7) ?? 14);
const rank = (id: string) => createHash('sha256').update(`postwar-ends:${id}`).digest('hex');
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
const covered = modelCoveredIds();
const pool = loadCity().map(b => ({ b, id: short(b.id), s: stratumOf(b) }))
  .filter((r): r is { b: CityBuilding; id: string; s: Stratum } => !!r.s && r.id.startsWith('0363') && !covered.has(r.id))
  .sort((p, q) => (rank(p.id) < rank(q.id) ? -1 : 1));

/** The exposed walls straight across from a party wall at least half as long. */
export function endWalls(fp: core.Footprint, others: core.Footprint[]): select.Wall[] {
  const walls = select.exposedWalls(fp, others, 3), ring = fp.ring;
  const party = ring.map((a, i) => ({ a, b: ring[(i + 1) % ring.length] })).map(({ a, b }) => ({ mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, len: Math.hypot(b.x - a.x, b.y - a.y), ux: b.x - a.x, uy: b.y - a.y }))
    .filter(e => e.len >= 3 && !walls.some(w => Math.hypot(w.mid.x - e.mid.x, w.mid.y - e.mid.y) < Math.max(1, e.len / 2)));
  return walls.filter(w => w.len >= 5 && party.some(p => p.len >= w.len / 2 && Math.abs((p.ux * w.nx + p.uy * w.ny) / p.len) < 0.2 && (p.mid.x - w.mid.x) * w.nx + (p.mid.y - w.mid.y) * w.ny < -3));
}
const out: Record<string, unknown> = {}, got: Record<string, number> = {}, tried: Record<string, number> = {}, cells = new Set<string>();
async function shoot(r: (typeof pool)[number]): Promise<boolean> {
  const fp = (await core.findPands([r.id])).get(core.normId(r.id));
  if (!fp) return false;
  const c = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
  const others = await core.neighbourhood(c), wall = endWalls(fp, others)[0];
  if (!wall) return false;
  tried[r.s] = (tried[r.s] ?? 0) + 1;
  const rings = others.filter(o => o.id !== fp.id && Math.hypot(o.ring[0].x - wall.mid.x, o.ring[0].y - wall.mid.y) < 120).map(o => o.ring);
  const pick = select.rankPanos(wall, await select.listPanos(wall.mid)).find(p => !rayBlocked(core.lngLatToRd([p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]]), wall.mid, [wall.nx, wall.ny], rings));
  if (!pick || pick.obliquityDeg > 40) return false;
  const pano = await loadPano(pick), crop = pano && rectifyWall(pano.img, pick, wall, r.b.heightM, 40);
  if (!crop || crop.foliage > 0.35 || crop.missingFraction > 0.2) return false;
  fs.writeFileSync(path.join(OUT, 'ends', `${r.id}.jpg`), crop.jpeg);
  out[r.id] = { stratum: r.s, year: r.b.year, heightM: r.b.heightM, wallM: Math.round(wall.len * 10) / 10, at: r.b.centre, panoId: pick.panoId, panoDate: pick.timestamp?.slice(0, 10), bearingDeg: Math.round((Math.atan2(wall.nx, wall.ny) * 180 / Math.PI + 360) % 360), camera: pick.record.geometry.coordinates.slice(0, 2) };
  fs.writeFileSync(path.join(OUT, 'ends.json'), JSON.stringify(out, null, 1));
  return true;
}
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (i < pool.length) {
    const r = pool[i++], cell = `${Math.floor(r.b.centre[0] / 0.0037)},${Math.floor(r.b.centre[1] / 0.0023)}`;
    if ((got[r.s] ?? 0) >= each || cells.has(cell)) continue;
    got[r.s] = (got[r.s] ?? 0) + 1;
    let ok = false;
    try { ok = await shoot(r); } catch (e) { console.error(r.id, String((e as Error).message).slice(0, 100)); }
    if (ok) cells.add(cell); else got[r.s]--;
    if (Object.keys(got).length === 8 && Object.values(got).every(n => n >= each)) return;
  }
}));
console.log({ got, tried });
