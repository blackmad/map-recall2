/**
 * Lane bare-walls (datum follow-up to feedback 3b911726): do installed models (street chunks, landmarks, per-house
 * models, bridges) stand on the building tiles' datum? For each sampled model: its GLB's ground-level vertices placed
 * as the game places them (signaturePlacement placementFor + nodeFrame/models.ts modelMatrix, in local metres) against
 * the tile rings of the pands it suppresses; the translation (east, north, 5 cm grid within +-1 m) that best puts the
 * vertices on the ring edges is the model's offset from the tiles. Prints per-kind medians.
 *   node --import tsx scripts/bare-walls/model-datum.ts [--n=20] [--kind=surveyed|fitted|chunk] [--prefix=ordinary-] [--skip=ordinary-]
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { gameModels, glbBounds, loadGlbFile, modelFile } from '../../src/canalRecall/nodeFrame/models.ts';
import { placementFor } from '../../src/canalRecall/landmarks/signaturePlacement.ts';

const arg = (k: string, d: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const N = Number(arg('n', '20'));
const root = process.cwd();
const tileXY = (lng: number, lat: number) => [Math.floor((lng + 180) / 360 * 2 ** 14), Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** 14)];
const tiles = new Map<string, Map<string, number[][]>>();
const ringsNear = (lng: number, lat: number) => {
  const [x, y] = tileXY(lng, lat), out = new Map<string, number[][]>();
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    const k = `${x + dx}/${y + dy}`;
    if (!tiles.has(k)) {
      const m = new Map<string, number[][]>(), f = `public/data/extracts/amsterdam/building-tiles/14/${k}.geojson.gz`;
      if (fs.existsSync(f)) for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features) {
        const g = ft.geometry; if (!g) continue;
        m.set(String(ft.properties.id), g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]);
      }
      tiles.set(k, m);
    }
    for (const [id, r] of tiles.get(k)!) out.set(id, r);
  }
  return out;
};
const seg = (px: number, py: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };

const { specs } = await gameModels(root, [4.89, 52.37], 1e9);
const kindOf = (s: any) => s.chunkPands ? 'chunk' : s.surveyed ? 'surveyed' : 'fitted';
const want = arg('kind', '');
const prefix = arg('prefix', ''), skip = arg('skip', '');
const pool = (specs as any[]).filter(s => (!want || kindOf(s) === want) && (!prefix || String(s.id).startsWith(prefix)) && (!skip || !String(s.id).startsWith(skip)) && s.suppressOsmIds?.some((i: string) => String(i).startsWith('NL.IMBAG.Pand.')));
const step = Math.max(1, Math.floor(pool.length / N));
const rows: any[] = [];
for (let i = 0; i < pool.length && rows.length < N; i += step) {
  const s = pool[i], file = modelFile(root, s.modelUrl);
  if (!fs.existsSync(file)) continue;
  let glb, placement: any;
  try { glb = await loadGlbFile(file); const b = glbBounds(glb); placement = placementFor(s, { min: b.min, max: b.max }); } catch { continue; }
  const b = glbBounds(glb);
  const rc = s.surveyed ? [0, -b.min[1], 0] : [-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2];
  const sc = placement.scale ?? 1, sx = placement.mirror ? -sc : sc;
  let ex: number[], ey: number[];
  if (placement.horizontalBasis) { const { x, y } = placement.horizontalBasis; ex = [x[0], -y[0]]; ey = [-x[1], y[1]]; }
  else { const phi = (90 - placement.modelRotationDegrees) * Math.PI / 180, c = Math.cos(phi), sn = Math.sin(phi); ex = [c, sn]; ey = [sn, -c]; }
  const [alng, alat] = placement.anchor, kx = 111_320 * Math.cos(alat * Math.PI / 180), ky = 111_320;
  const verts: number[][] = [];
  for (const p of glb.primitives) for (let v = 0; v < p.positions.length; v += 3) {
    const X = sx * (p.positions[v] + rc[0]), Y = p.positions[v + 1] + rc[1], Z = sc * (p.positions[v + 2] + rc[2]);
    if (Y > 1.5) continue;
    verts.push([ex[0] * X + ex[1] * Z, ey[0] * X + ey[1] * Z]);
  }
  const near = ringsNear(alng, alat);
  const rings = s.suppressOsmIds.map((id: string) => near.get(String(id))).filter(Boolean).map((r: number[][]) => r.map(([lng, lat]) => [(lng - alng) * kx, (lat - alat) * ky]));
  if (!rings.length || verts.length < 8) continue;
  const edges = rings.flatMap((r: number[][]) => r.map((p, j) => [p, r[(j + 1) % r.length]]));
  const sample = verts.filter((_, j) => j % Math.max(1, Math.floor(verts.length / 400)) === 0);
  const cost = (dx: number, dy: number) => { const d = sample.map(([x, y]) => Math.min(...edges.map(([a, c]: number[][]) => seg(x + dx, y + dy, a, c)))).filter(v => v < 1.5).sort((p, q) => p - q); return d.length < sample.length * 0.3 ? Infinity : d[Math.floor(d.length / 2)]; };
  let best = { dx: 0, dy: 0, c: cost(0, 0) };
  const c0 = best.c;
  for (let dx = -1; dx <= 1.0001; dx += 0.05) for (let dy = -1; dy <= 1.0001; dy += 0.05) { const c = cost(dx, dy); if (c < best.c) best = { dx, dy, c }; }
  rows.push({ id: s.id, kind: kindOf(s), placement: placement.horizontalBasis ? 'basis' : 'rot', shiftE: +best.dx.toFixed(2), shiftN: +best.dy.toFixed(2), medianAt0: +c0.toFixed(3), medianBest: +best.c.toFixed(3) });
  console.error(JSON.stringify(rows[rows.length - 1]));
}
const med = (a: number[]) => a.length ? [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] : null;
const by: Record<string, any> = {};
for (const k of new Set(rows.map(r => r.kind))) { const r = rows.filter(x => x.kind === k && Number.isFinite(x.medianBest)); by[k] = { n: r.length, medianShiftE: med(r.map(x => x.shiftE)), medianShiftN: med(r.map(x => x.shiftN)) }; }
console.log(JSON.stringify({ pool: pool.length, sampled: rows.length, byKind: by }, null, 1));
