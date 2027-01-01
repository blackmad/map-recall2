// The fronts of the units under a rail viaduct that fill no single brick arch (src/canalRecall/viaductFronts.json, read
// by viaductFronts.ts): each open side of a registered unit (rail-infra-buildings.json `infill`) that archUnits.json does
// not draw, from its BAG outline. Rerun after the building tiles or archUnits.json change; `--check` only compares.
//   node --import tsx scripts/own-ground/build-viaduct-fronts.ts [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { ViaductFront } from '../../src/canalRecall/viaductFronts.ts';

type V = [number, number];
const ROOT = 'public/data/extracts/amsterdam', OUT = 'src/canalRecall/viaductFronts.json';
const TILES = ['8414/5382', '8414/5383', '8413/5382', '8413/5383'];
/** Which way the concrete-framed fronts look (the Haarlemmer Houttuinen), and the road through the viaduct: the units
 *  west of it have the concrete frames, those east of it a brick arch in front of them. */
const STREET: V = [-0.62, -0.785], ROAD: V = toLocal(4.8854, 52.3851) as V;
/** A side closer than this to another unit is not seen (metres); a shorter one is only a return. */
const OPEN_M = 2.6, MIN_M = 1.5;
const dot = (p: V, q: V) => p[0] * q[0] + p[1] * q[1], sub = (p: V, q: V): V => [p[0] - q[0], p[1] - q[1]];
const toSegment = (p: V, a: V, b: V) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); return Math.hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1]); };

/** The outline's straight sides, corners under 14 degrees taken together, outside on the right of a to b. */
function sides(ring: V[]): { a: V; b: V }[] {
  const out: { a: V; b: V }[] = [], turn = (p: { a: V; b: V }, q: { a: V; b: V }) => { const u = sub(p.b, p.a), v = sub(q.b, q.a); return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], dot(u, v))) * 180 / Math.PI; };
  ring.forEach((a, i) => {
    const s = { a, b: ring[(i + 1) % ring.length] }; if (Math.hypot(...sub(s.b, s.a)) < 0.05) return;
    const last = out[out.length - 1]; if (last && turn(last, s) < 14) last.b = s.b; else out.push(s);
  });
  if (out.length > 1 && turn(out[out.length - 1], out[0]) < 14) out[0].a = out.pop()!.a;
  return out;
}

function main(): void {
  const infill = JSON.parse(readFileSync(join(ROOT, 'rail-infra-buildings.json'), 'utf8')).infill as Record<string, number>;
  const arches = JSON.parse(readFileSync('src/canalRecall/archUnits.json', 'utf8')) as Record<string, unknown>, rings = new Map<string, V[]>();
  for (const t of TILES) {
    let tile: Buffer; try { tile = readFileSync(join(ROOT, 'building-tiles/14', `${t}.geojson.gz`)); } catch { continue; }
    for (const f of JSON.parse(gunzipSync(tile).toString()).features) {
      const id = String(f.properties?.id); if (!(id in infill)) continue;
      const r = ((f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]) as V[]).slice(0, -1).map(([lng, lat]) => toLocal(lng, lat) as V);
      const area = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
      rings.set(id, area < 0 ? r.reverse() : r);
    }
  }
  const nearest = (p: V, not: string) => Math.min(...[...rings].filter(([o]) => o !== not).map(([, q]) => Math.min(...q.map((a, i) => toSegment(p, a, q[(i + 1) % q.length])))));
  const rows: Record<string, ViaductFront[]> = {}, r2 = (v: number) => Math.round(v * 100) / 100;
  for (const [id, ring] of rings) {
    if (id in arches) continue;
    const west = ring.reduce((s, p) => s + p[0] / ring.length, 0) < ROAD[0];
    for (const { a, b } of sides(ring)) {
      const len = Math.hypot(...sub(b, a)); if (len < MIN_M) continue;
      const u: V = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n: V = [u[1], -u[0]], mid: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (nearest(mid, id) < OPEN_M) continue;
      const street = dot(n, STREET), long = len > 8;
      const kind = west && long && street > 0.9 ? 'portal' : long && street < -0.9 ? 'panel' : west && n[0] > 0.5 && Math.abs(street) < 0.6 ? 'side' : 'ribbon';
      // The gap to the next unit in the row: the front runs on to its middle.
      const gap = (p: V, dir: 1 | -1) => { for (let g = 0.4; g <= OPEN_M; g += 0.1) { const q: V = [p[0] + u[0] * dir * g - n[0] * 0.5, p[1] + u[1] * dir * g - n[1] * 0.5]; if (nearest(q, id) < 0.12) return r2(g / 2); } return 0; };
      (rows[id] ??= []).push({ a: a.map(r2) as V, b: b.map(r2) as V, kind, left: long ? gap(a, -1) : 0, right: long ? gap(b, 1) : 0, ...(west ? { low: true } : {}) });
    }
  }
  const ids = Object.keys(rows).sort(), text = `{\n${ids.map(k => ` ${JSON.stringify(k)}: ${JSON.stringify(rows[k])}`).join(',\n')}\n}\n`;
  const count: Record<string, number> = {}; for (const k of ids) for (const f of rows[k]) count[f.kind] = (count[f.kind] ?? 0) + 1;
  console.log(`${ids.length} of ${rings.size - Object.keys(arches).length} units, fronts: ${JSON.stringify(count)}`);
  if (process.argv.includes('--check')) { const same = readFileSync(OUT, 'utf8') === text; console.log(same ? 'viaductFronts.json is current' : 'viaductFronts.json is STALE: rerun without --check'); process.exit(same ? 0 : 1); }
  writeFileSync(OUT, text);
}
main();
