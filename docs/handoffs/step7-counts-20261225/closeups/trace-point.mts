// Which triangles cover a point, with their trace source, corners and cell. REPO=<checkout> node --import tsx trace-point.mts <cell> lat,lng dx,dy ...
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
const R = process.env.REPO!;
const { buildCell } = await import(join(R, 'src/canalRecall/ownGround/groundCell.ts'));
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { setSourceTracing, sourceOfCode } = await import(join(R, 'src/canalRecall/ownGround/sourceTrace.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam'), [cell, at, ...offs] = process.argv.slice(2);
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, deckEndLines: true });
await store.init();
const [lat, lng] = at.split(',').map(Number), [X, Y] = toLocal(lng, lat);
const keys = [cell, ...GroundStore.neighbours(cell)].filter((k: string) => store.covers(k));
setSourceTracing(true);
const built: [string, any][] = [];
try { for (const k of keys) built.push([k, buildCell(await store.cellInput(k, 0))]); } finally { setSourceTracing(false); }
const inTri = (px: number, py: number, a: number[], b: number[], c: number[]) => {
  const d = (p: number[], q: number[], r: number[]) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const d1 = d([px, py], a, b), d2 = d([px, py], b, c), d3 = d([px, py], c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
for (const o of offs.length ? offs : ['0,0']) {
  const [dx, dy] = o.split(',').map(Number), px = X + dx, py = Y + dy;
  console.log(`== ${cell} ${at} +${o}  (local ${px.toFixed(1)}, ${py.toFixed(1)})`);
  const rows: [number, string][] = [];
  for (const [k, c] of built) for (const [layer, m] of Object.entries<any>(c.layers)) {
    if (!m?.positions || !m?.indices) continue;
    const p = m.positions, idx = m.indices, src = c.sources?.[layer];
    for (let t = 0; t < idx.length; t += 3) {
      const v = [idx[t], idx[t + 1], idx[t + 2]].map((i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
      if (!inTri(px, py, v[0], v[1], v[2])) continue;
      const zs = v.map(q => q[2]), area = Math.abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1])) / 2;
      if (area < 1e-6) continue;
      rows.push([Math.max(...zs), `  ${layer.padEnd(9)} ${String(src ? sourceOfCode(src[t / 3]) : '?').padEnd(13)} cell ${k.padEnd(6)} tri ${t / 3}  corners ${v.map(q => `(${(q[0] - px).toFixed(1)},${(q[1] - py).toFixed(1)},z${q[2].toFixed(2)})`).join(' ')}  ${area.toFixed(1)} m²`]);
    }
  }
  rows.sort((a, b) => b[0] - a[0]).slice(0, 14).forEach(r => console.log(r[1]));
}
