import { readFileSync, existsSync, appendFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2], SH = +process.argv[3], NSH = +process.argv[4], OUT = process.argv[5];
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { buildCell, GROUND_LAYERS } = await import(join(R, 'src/canalRecall/ownGround/groundCell.ts'));
const { decodeRoadCell } = await import(join(R, 'src/canalRecall/ownGround/roadCells.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const all: string[] = JSON.parse(readFileSync(join(ROOT, 'roads-v1/cells.json'), 'utf8')).cells.slice().sort();
const done = new Set(existsSync(OUT) ? readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).key) : []);
const mine = all.filter((_, i) => i % NSH === SH).filter(k => !done.has(k));
const recs = readFileSync(join(R, 'data/crossings/runtime.json'), 'utf8').split('\n').map(l => l.trim().replace(/,$/, '')).filter(l => l.startsWith('{"id"')).map(l => JSON.parse(l));
const pip = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const NOT = new Set(['deckBody', 'paint', 'kerb', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track', 'tram']);
const L = GROUND_LAYERS as string[], RES = 1;
let store: any, n = 0;
for (const key of mine) {
  if (n++ % 12 === 0) { store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init(); }
  const t0 = Date.now(); let cell: any;
  try { cell = buildCell(await store.cellInput(key, 0)); } catch (e) { appendFileSync(OUT, JSON.stringify({ key, error: String(e).slice(0, 200) }) + '\n'); continue; }
  const [x0, y0, x1, y1] = store.cellRect(key), N = Math.round((x1 - x0) / RES);
  const top = new Uint8Array(N * N).fill(255), zt = new Float32Array(N * N).fill(-1e9), zl = new Float32Array(N * N).fill(1e9), shrubZ = new Float32Array(N * N).fill(NaN);
  for (const layer of L) { if (NOT.has(layer)) continue; const m = cell.layers[layer]; if (!m) continue; const li = L.indexOf(layer), p = m.positions, ix = m.indices, green = layer === 'shrub' || layer === 'bed' || layer === 'wood';
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      const ax = (p[a] - x0) / RES, ay = (p[a + 1] - y0) / RES, bx = (p[b] - x0) / RES, by = (p[b + 1] - y0) / RES, qx = (p[c] - x0) / RES, qy = (p[c + 1] - y0) / RES;
      const mx0 = Math.max(0, Math.floor(Math.min(ax, bx, qx))), mx1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, qx))), my0 = Math.max(0, Math.floor(Math.min(ay, by, qy))), my1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, qy)));
      if (mx0 > mx1 || my0 > my1) continue; const det = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (Math.abs(det) < 1e-9) continue;
      for (let j = my0; j <= my1; j++) for (let i = mx0; i <= mx1; i++) { const X = i + 0.5, Y = j + 0.5, u = ((by - qy) * (X - qx) + (qx - bx) * (Y - qy)) / det, v = ((qy - ay) * (X - qx) + (ax - qx) * (Y - qy)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * N + i; if (z > zt[k]) { zt[k] = z; top[k] = li; } if (z < zl[k]) zl[k] = z; if (green) shrubZ[k] = z; } } }
  const bmax = new Int8Array(N * N).fill(-1), bmin = new Int8Array(N * N).fill(99), bcls = new Uint8Array(N * N), CL: string[] = [];
  const rc = await store.roadCell(key); const surfs = rc ? decodeRoadCell(rc).surfaces : [];
  for (const s of surfs) { const o = s.rings[0]; let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const q of o) { a0 = Math.min(a0, q[0]); b0 = Math.min(b0, q[1]); a1 = Math.max(a1, q[0]); b1 = Math.max(b1, q[1]); }
    const i0 = Math.max(0, Math.floor((a0 - x0) / RES)), i1 = Math.min(N - 1, Math.ceil((a1 - x0) / RES)), j0 = Math.max(0, Math.floor((b0 - y0) / RES)), j1 = Math.min(N - 1, Math.ceil((b1 - y0) / RES)); if (!CL.includes(s.c)) CL.push(s.c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + 0.5) * RES, Y = y0 + (j + 0.5) * RES; if (!pip(X, Y, o) || s.rings.slice(1).some((h: number[][]) => pip(X, Y, h))) continue; const k = j * N + i; if (s.h > bmax[k]) bmax[k] = s.h; if (s.h < bmin[k]) { bmin[k] = s.h; bcls[k] = CL.indexOf(s.c); } } }
  await store.ensureRelief([x0 - 20, y0 - 20, x1 + 20, y1 + 20]); const S = store.surface;
  const st: Record<string, number> = {}; const add = (k: string) => { st[k] = (st[k] ?? 0) + RES * RES; };
  const decked = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; const ln = top[k] === 255 ? 'none' : L[top[k]]; const rel = S.relief(x0 + (i + 0.5) * RES, y0 + (j + 0.5) * RES);
    const dk = ln === 'deckTop' || zt[k] - zl[k] >= 2 || (Number.isFinite(rel) && zt[k] - rel >= 1.5); decked[k] = dk ? 1 : 0;
    if (bmax[k] >= 1) { add('raised'); if (!dk) { add('raisedOnGround'); if (bmin[k] === 0) add('raisedOnGroundStack'); } }
    let slope = 0; if (i > 0 && i < N - 1 && j > 0 && j < N - 1 && top[k] !== 255) { const d = [zt[k + 1] - zt[k], zt[k] - zt[k - 1], zt[k + N] - zt[k], zt[k] - zt[k - N]]; if (d.every(v => Math.abs(v) < 1.5)) slope = Math.atan(Math.hypot((d[0] + d[1]) / 2, (d[2] + d[3]) / 2) / RES) * 180 / Math.PI; }
    if (['paving', 'square', 'klinker', 'brick', 'gravel'].includes(ln) && slope >= 12) { add('pavedSteep'); add('pavedSteep:' + (bmin[k] === 99 ? 'none' : CL[bcls[k]])); if (slope >= 20) add('pavedSteep20'); }
    if (Number.isFinite(shrubZ[k]) && !['shrub', 'bed', 'wood', 'deckTop'].includes(ln) && !dk) { add('greenUnder'); add('greenUnder:' + ln); } }
  // bridge ways over a street
  const osm = await store.osmCell(key); const ways: any[] = [];
  for (const w of osm?.ways ?? []) { if (!w.tags.highway || !w.tags.bridge || w.tags.bridge === 'no' || w.tags.tunnel) continue; const g = w.g.map((q: number[]) => toLocal(q[0], q[1])); let len = 0, stack = 0, bad = 0, at: number[] | null = null;
    for (let s = 0; s + 1 < g.length; s++) { const a = g[s], b = g[s + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 2)); for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t; if (X < x0 || X >= x1 || Y < y0 || Y >= y1) continue; const k = Math.floor((Y - y0) / RES) * N + Math.floor((X - x0) / RES), d = l / m; len += d; if (bmax[k] >= 1 && bmin[k] === 0) { stack += d; if (!decked[k]) { bad += d; at ??= [w.g[s][1] + (w.g[s + 1][1] - w.g[s][1]) * t, w.g[s][0] + (w.g[s + 1][0] - w.g[s][0]) * t]; } } } }
    if (stack >= 3) { const mid = at ?? [w.g[0][1], w.g[0][0]]; ways.push({ id: w.id, hw: w.tags.highway, name: w.tags.name, len: +len.toFixed(1), stack: +stack.toFixed(1), bad: +bad.toFixed(1), at: at && at.map(v => +v.toFixed(6)), rec: recs.filter(r => r.zone && pip(mid[1], mid[0], r.zone)).map(r => r.id) }); } }
  for (const k of Object.keys(st)) st[k] = Math.round(st[k]);
  appendFileSync(OUT, JSON.stringify({ key, ms: Date.now() - t0, st, ways }) + '\n');
}
