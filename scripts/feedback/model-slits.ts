// Slits between a model and the generated house next door, for the whole city (src/canalRecall/modelSlits.ts).
//   node --import tsx scripts/feedback/model-slits.ts [--write]    counts; --write: the strips, one list per house
// Models: every surveyed landmark, every ordinary model placed by its anchor, every street chunk. Their walls are cut
// 2 m and 6 m above their foot; the houses beside them are their register footprints.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { sharedRuns, inRing, type XY } from '../../src/canalRecall/partyWallGaps.ts';
import { modelSlitAt, type Wall } from '../../src/canalRecall/modelSlits.ts';

const R = 'public/data/extracts/amsterdam', CD = 'public/canal-drive', OUT = `${R}/model-slits.json`;
const LNG = 4.9, LAT = 52.37, KX = 111_320 * Math.cos(LAT * Math.PI / 180), KY = 110_540;
const local = ([lng, lat]: readonly number[]): XY => [(lng - LNG) * KX, (lat - LAT) * KY];
const lngLat = ([x, y]: XY): [number, number] => [+(LNG + x / KX).toFixed(7), +(LAT + y / KY).toFixed(7)];
const json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

type House = { id: string; ring: XY[]; box: number[]; heightM: number };
const houses = new Map<string, House>(), C = 25, grid = new Map<string, House[]>();
for (const x of fs.readdirSync(`${R}/building-tiles/14`).filter(n => /^\d+$/.test(n))) for (const f of fs.readdirSync(`${R}/building-tiles/14/${x}`).filter(n => n.endsWith('.geojson.gz'))) {
  for (const { properties: p, geometry: g } of JSON.parse(gunzipSync(fs.readFileSync(`${R}/building-tiles/14/${x}/${f}`)).toString()).features) {
    if (Number(p.minHeight ?? 0) > 1) continue;
    for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
      const ring = (poly[0] as number[][]).map(local), xs = ring.map(q => q[0]), ys = ring.map(q => q[1]);
      const h: House = { id: String(p.id), ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], heightM: Number(p.height) || 0 }, was = houses.get(h.id);
      if (was && (was.box[2] - was.box[0]) * (was.box[3] - was.box[1]) >= (h.box[2] - h.box[0]) * (h.box[3] - h.box[1])) continue;
      houses.set(h.id, h);
    }
  }
}
for (const h of houses.values()) for (let x = Math.floor(h.box[0] / C); x <= Math.floor(h.box[2] / C); x++) for (let y = Math.floor(h.box[1] / C); y <= Math.floor(h.box[3] / C); y++) { const k = `${x},${y}`, l = grid.get(k); if (l) l.push(h); else grid.set(k, [h]); }
const near = (b: number[], m: number) => {
  const out = new Set<House>();
  for (let x = Math.floor((b[0] - m) / C); x <= Math.floor((b[2] + m) / C); x++) for (let y = Math.floor((b[1] - m) / C); y <= Math.floor((b[3] + m) / C); y++) for (const h of grid.get(`${x},${y}`) ?? []) if (h.box[0] < b[2] + m && h.box[2] > b[0] - m && h.box[1] < b[3] + m && h.box[3] > b[1] - m) out.add(h);
  return [...out];
};

/** The walls of a placed model at height z, each with the side it is drawn from (none for a two-sided material). */
function wallsAt(pos: readonly number[], tris: ArrayLike<number>, twoSided: (t: number) => boolean, flip: number, z: number): Wall[] {
  const out: Wall[] = [];
  for (let t = 0; t + 2 < tris.length; t += 3) {
    const v = [tris[t], tris[t + 1], tris[t + 2]].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), pts: number[] = [];
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a[2] - z) * (b[2] - z) > 0 || a[2] === b[2]) continue; const f = (z - a[2]) / (b[2] - a[2]); pts.push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
    if (pts.length < 4) continue;
    const e = [0, 1, 2].map(k => v[1][k] - v[0][k]), g = [0, 1, 2].map(k => v[2][k] - v[0][k]), nx = (e[1] * g[2] - e[2] * g[1]) * flip, ny = (e[2] * g[0] - e[0] * g[2]) * flip;
    out.push(twoSided(t / 3) ? [pts[0], pts[1], pts[2], pts[3]] : [pts[0], pts[1], pts[2], pts[3], nx, ny]);
  }
  return out;
}

type Model = { id: string; file: string; anchor: number[]; north: number; mirror: boolean; basis?: { x: number[]; y: number[] }; pands: string[] };
const file = (url: string) => path.join(CD, url.replace(/\?.*$/, '')), models: Model[] = [];
let unplaced = 0;
for (const m of Object.values(json(`${CD}/models/signature-landmarks.json`).models) as any[]) {
  if (!m.surveyed) { unplaced++; continue; }
  models.push({ id: m.id, file: file(m.modelUrl), anchor: m.surveyed.anchor, north: m.surveyed.northOffsetDegrees ?? 0, mirror: !!m.mirror, basis: m.surveyed.horizontalBasis, pands: m.suppressOsmIds ?? [] });
}
const chunks = json(`${CD}/ordinary-buildings-data/chunks.json`).chunks as any[];
for (const c of chunks) models.push({ id: c.id, file: file(c.modelUrl), anchor: c.instance.anchor, north: c.instance.northOffsetDegrees, mirror: !!c.instance.mirror, pands: c.suppress });
const modelled = new Set(models.flatMap(m => m.pands));

type Strip = { id: string; model: string; a: [number, number]; b: [number, number]; topM: number; widthM: number };
const strips: Strip[] = [];
let runs = 0;
for (const m of models) {
  const own = m.pands.map(id => houses.get(id)).filter((h): h is House => !!h);
  if (!own.length || !fs.existsSync(m.file)) continue;
  const beside = new Set(own.flatMap(o => near(o.box, 1)));
  if (![...beside].some(h => !modelled.has(h.id))) continue;
  const soup = await loadMaterialSoup(m.file), n = m.north * Math.PI / 180, c = Math.cos(n), s = Math.sin(n);
  const xv = m.basis ? m.basis.x : [c, s], zv = m.basis ? [-m.basis.y[0], -m.basis.y[1]] : [-s, c], mir = m.mirror ? -1 : 1, o = local(m.anchor);
  const pos: number[] = [], src = soup.positions;
  let top = 0;
  for (let i = 0; i < src.length; i += 3) { pos.push(o[0] + xv[0] * src[i] * mir + zv[0] * src[i + 2], o[1] - xv[1] * src[i] * mir - zv[1] * src[i + 2], src[i + 1]); top = Math.max(top, src[i + 1]); }
  const two = (t: number) => !!(soup.materials[soup.triMaterial[t]] as { doubleSided?: boolean }).doubleSided;
  // Right-handed glTF (y up) to (east, north, up) keeps the winding; a mirrored placement turns it.
  const cuts = [2, 6].map(z => wallsAt(pos, soup.indices, two, mir, z));
  for (const h of beside) {
    if (modelled.has(h.id)) continue;
    const others = near(h.box, 4).filter(x => !modelled.has(x.id));
    for (const w of own) for (const run of sharedRuns([h.ring, w.ring])) {
      const dx = run.p1[0] - run.p0[0], dy = run.p1[1] - run.p0[1], l = Math.hypot(dx, dy), mid: XY = [(run.p0[0] + run.p1[0]) / 2, (run.p0[1] + run.p1[1]) / 2];
      const left = inRing(mid[0] - dy / l * 0.7, mid[1] + dx / l * 0.7, w.ring), side = left ? 1 : -1;
      if (inRing(mid[0] - dy / l * 0.2 * side, mid[1] + dx / l * 0.2 * side, h.ring)) continue;
      runs++;
      const walls: Wall[] = others.flatMap(x => x.ring.slice(1).map((q, i): Wall => [x.ring[i][0], x.ring[i][1], q[0], q[1]]));
      for (const end of [0, 1] as const) {
        const p = end ? run.p1 : run.p0, away: XY = [p[0] - dx / l * 0.5 * (end ? -1 : 1), p[1] - dy / l * 0.5 * (end ? -1 : 1)];
        // An end inside the block is no mouth.
        if ([...others, ...own].some(x => inRing(away[0], away[1], x.ring))) continue;
        const found = cuts.map((cut, i) => (i && Math.min(h.heightM, top) < 7 ? null : modelSlitAt(run, end, side, [...walls, ...cut]))).filter(x => x !== null);
        if (!found.length) continue;
        const slit = found.reduce((a, b) => (b.widthM > a.widthM ? b : a));
        // a -> b with the way out on its right, as the mesher's edges run.
        const [a, b] = (slit.to[0] - slit.from[0]) * slit.out[1] - (slit.to[1] - slit.from[1]) * slit.out[0] < 0 ? [slit.from, slit.to] : [slit.to, slit.from];
        strips.push({ id: h.id, model: m.id, a: lngLat(a), b: lngLat(b), topM: +Math.min(h.heightM, top).toFixed(1), widthM: +slit.widthM.toFixed(2) });
      }
    }
  }
}
const by = (lo: number, hi: number) => strips.filter(x => x.widthM >= lo && x.widthM < hi).length;
console.log(`${models.length} models (${unplaced} without a surveyed place left out), ${runs} walls shared with a generated house: ${strips.length} slits at ${new Set(strips.map(x => x.model)).size} models; under 10 cm ${by(0, 0.1)}, 10-30 cm ${by(0.1, 0.3)}, wider ${by(0.3, 9)}`);
for (const x of [...strips].sort((a, b) => b.widthM - a.widthM).slice(0, 12)) console.log(`  ${x.widthM} m  ${x.model} | ${x.id.slice(-12)}  ${x.a[1]},${x.a[0]}`);
if (process.argv.includes('--write')) {
  const out: Record<string, unknown[]> = {};
  for (const x of strips.sort((p, q) => p.id.localeCompare(q.id) || p.a[0] - q.a[0])) (out[x.id] ??= []).push([...x.a, ...x.b, x.topM]);
  fs.writeFileSync(OUT, `{\n${Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`wrote ${OUT}`);
}
