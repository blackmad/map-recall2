/**
 * Lane blank-walls (2026-12-12) step 2, models: which walls of the block-face chunk GLBs (ordinary-buildings-data/
 * chunks.json) on a z14 tile carry no glass. Two of the four blank-wall notes were a block-face chunk's return (the
 * face's front draws windows; the wall round the corner is plain massing).
 *
 *   node --import tsx scripts/look/blank-walls-chunks.ts --tile <x/y> [--tsv out]
 *
 * For every chunk whose anchor lies on the tile: the GLB's triangles in materials named `*_glass` are placed in the
 * world by the chunk's instance (instances.ts: model +X on compass bearing 90 + northOffsetDegrees, +Z the outward
 * normal), and each footprint edge of the pands the chunk suppresses (building-tiles) collects the glass area whose
 * triangle stands within 1.2 m of the edge line, inside its span, facing out of it (normal within 45 deg). An edge is
 * `blank` with no glass. Party and street tests as blank-walls-census.ts (party: 0.4 m out is inside another footprint
 * at least as tall less 1 m, at >= 3 of 5 points; street: a ray from the wall reaches a streets-routing.json centreline
 * within 30 m before any other footprint). The chunk's own pands count as neighbours for the party test (a wall between
 * two members is hidden). Reads only.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { glbFile } from '../../src/canalRecall/glbRaster/render.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const EX = path.join(ROOT, 'public/data/extracts/amsterdam');
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const tile = opt('--tile')!;
const [tx, ty] = tile.split('/').map(Number);
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)] as const; };
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
const LAT0 = 52.37, KX = 111_320 * Math.cos(LAT0 * Math.PI / 180), KY = 111_320;
const loc = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - LAT0) * KY];
const inRing = (x: number, y: number, r: ReadonlyArray<readonly [number, number]>) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

// Footprints on the tile and its neighbours.
type Foot = { id: string; h: number; rings: Array<Array<[number, number]>> };
const feet: Foot[] = [];
for (const x of [tx - 1, tx, tx + 1]) for (const y of [ty - 1, ty, ty + 1]) {
  const f = path.join(EX, `building-tiles/14/${x}/${y}.geojson.gz`); if (!fs.existsSync(f)) continue;
  for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features) {
    const g = ft.geometry, polys: number[][][][] = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    feet.push({ id: short(String(ft.properties.id)), h: Number(ft.properties.height) || 0, rings: polys.flatMap(p => p.map(r => r.map(([lng, lat]) => loc(lng, lat)))) });
  }
}
const footById = new Map(feet.map(f => [f.id, f]));

// Street centrelines.
type Seg = [number, number, number, number];
const segs: Seg[] = [];
for (const s of JSON.parse(fs.readFileSync(path.join(EX, 'streets-routing.json'), 'utf8')) as Array<{ path: [number, number][] }>) for (let i = 0; i + 1 < s.path.length; i++) {
  const a = loc(s.path[i][1], s.path[i][0]), b = loc(s.path[i + 1][1], s.path[i + 1][0]); segs.push([a[0], a[1], b[0], b[1]]);
}
function rayHit(ox: number, oy: number, dx: number, dy: number, list: Iterable<Seg>, maxT: number): number {
  let best = Infinity;
  for (const [ax, ay, bx, by] of list) {
    const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
    const t = ((ax - ox) * ey - (ay - oy) * ex) / den, s = ((ax - ox) * dy - (ay - oy) * dx) / den;
    if (t > 0.05 && t < maxT && s >= 0 && s <= 1 && t < best) best = t;
  }
  return best;
}

const chunks = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/ordinary-buildings-data/chunks.json'), 'utf8')).chunks ?? []) as Array<{ id: string; category?: string; modelUrl: string; instance?: { anchor: [number, number]; northOffsetDegrees: number; mirror?: boolean }; suppress?: string[] }>;
const rows: string[] = ['chunk\tcategory\tpand\tedge\tlenM\tfacesDeg\tmidLng\tmidLat\tglassM2\tparty\tstreet\tstreetM\tblank'];
let nChunks = 0;
for (const c of chunks) {
  if (!c.instance) continue;
  const [cx, cy] = tileOf(c.instance.anchor[0], c.instance.anchor[1]); if (cx !== tx || cy !== ty) continue;
  const file = path.join(ROOT, 'public/canal-drive', c.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
  if (!fs.existsSync(file)) { console.error(`${c.id}: no GLB ${file}`); continue; }
  nChunks++;
  const g = await glbFile(file);
  const off = c.instance.northOffsetDegrees * Math.PI / 180, co = Math.cos(off), si = Math.sin(off), mir = c.instance.mirror ? -1 : 1;
  const [ax, ay] = loc(c.instance.anchor[0], c.instance.anchor[1]);
  // Model (x, y, z) -> local east/north metres (instances.ts frame; KX at LAT0 is close enough over a block).
  const place = (x: number, z: number): [number, number] => { const X = mir * x; return [ax + co * X - si * z, ay - si * X - co * z]; };
  const glass: Array<{ x: number; y: number; nx: number; ny: number; area: number }> = [];
  for (const p of g.primitives) {
    const m = g.materials[p.material]; if (!m || !/_glass$/.test(m.name)) continue;
    const P = p.positions, I = p.indices;
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
      const u = [0, 1, 2].map(k => v[1][k] - v[0][k]), w = [0, 1, 2].map(k => v[2][k] - v[0][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nl = Math.hypot(...n); if (nl < 1e-9) continue;
      if (Math.abs(n[1] / nl) > 0.5) continue;
      const mx = (v[0][0] + v[1][0] + v[2][0]) / 3, mz = (v[0][2] + v[1][2] + v[2][2]) / 3;
      const [x, y] = place(mx, mz), [x1, y1] = place(mx + n[0] / nl, mz + n[2] / nl);
      glass.push({ x, y, nx: x1 - x, ny: y1 - y, area: nl / 2 });
    }
  }
  const members = new Set((c.suppress ?? []).map(short));
  for (const id of members) {
    const f = footById.get(id); if (!f) continue;
    f.rings.forEach(r => {
      let a2 = 0; for (let i = 0; i + 1 < r.length; i++) a2 += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
      const sgn = a2 > 0 ? 1 : -1;
      for (let i = 0; i + 1 < r.length; i++) {
        const [x0, y0] = r[i], [x1, y1] = r[i + 1], len = Math.hypot(x1 - x0, y1 - y0); if (len < 2.5) continue;
        const ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = sgn * uy, ny = -sgn * ux;
        let gl = 0;
        for (const q of glass) {
          if (q.nx * nx + q.ny * ny < 0.7) continue;
          const s = (q.x - x0) * ux + (q.y - y0) * uy, d = (q.x - x0) * nx + (q.y - y0) * ny;
          if (s < -0.2 || s > len + 0.2 || Math.abs(d) > 1.2) continue;
          gl += q.area;
        }
        let inside = 0;
        for (const s of [0.1, 0.3, 0.5, 0.7, 0.9]) { const px = x0 + (x1 - x0) * s + nx * 0.4, py = y0 + (y1 - y0) * s + ny * 0.4; if (feet.some(o => o.id !== id && o.h >= f.h - 1 && o.rings.some(rr => inRing(px, py, rr)))) inside++; }
        const mxm = (x0 + x1) / 2, mym = (y0 + y1) / 2;
        const near = segs.filter(s => Math.min(Math.hypot(s[0] - mxm, s[1] - mym), Math.hypot(s[2] - mxm, s[3] - mym)) < 35 + Math.hypot(s[2] - s[0], s[3] - s[1]));
        const block: Seg[] = [];
        for (const o of feet) if (o.id !== id) for (const rr of o.rings) for (let k = 0; k + 1 < rr.length; k++) if (Math.hypot(rr[k][0] - mxm, rr[k][1] - mym) < 60) block.push([rr[k][0], rr[k][1], rr[k + 1][0], rr[k + 1][1]]);
        let streetM = Infinity;
        for (const s of [0.2, 0.5, 0.8]) for (const deg of [0, 30, -30]) {
          const ox = x0 + (x1 - x0) * s + nx * 0.05, oy = y0 + (y1 - y0) * s + ny * 0.05, rr = deg * Math.PI / 180;
          const dx = nx * Math.cos(rr) - ny * Math.sin(rr), dy = nx * Math.sin(rr) + ny * Math.cos(rr);
          const hit = rayHit(ox, oy, dx, dy, near, 30); if (!(hit < 30)) continue;
          if (rayHit(ox, oy, dx, dy, block, hit) < hit) continue;
          streetM = Math.min(streetM, hit);
        }
        const faces = Math.round((Math.atan2(nx, ny) * 180 / Math.PI + 360) % 360);
        rows.push([c.id, c.category ?? '', id, i, len.toFixed(2), faces, (4.9 + mxm / KX).toFixed(6), (LAT0 + mym / KY).toFixed(6), gl.toFixed(1), inside >= 3, streetM < 30, streetM < 30 ? streetM.toFixed(1) : -1, gl < 0.05].join('\t'));
      }
    });
  }
}
console.error(`${tile}: ${nChunks} chunks, ${rows.length - 1} member edges >= 2.5 m`);
const tsv = opt('--tsv'); if (tsv) fs.writeFileSync(tsv, rows.join('\n') + '\n'); else console.log(rows.join('\n'));
