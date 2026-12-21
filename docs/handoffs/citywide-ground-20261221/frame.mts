import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2], LAT = +process.argv[3], LNG = +process.argv[4], HALF = +(process.argv[5] ?? 300), OUT = process.argv[6] ?? '/tmp/proto/f/frame';
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { buildCell, GROUND_LAYERS } = await import(join(R, 'src/canalRecall/ownGround/groundCell.ts'));
const { decodeRoadCell } = await import(join(R, 'src/canalRecall/ownGround/roadCells.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const [cx, cy] = toLocal(LNG, LAT), RES = 0.5, N = Math.round(2 * HALF / RES), x0 = cx - HALF, y0 = cy - HALF;
const keys = new Set<string>(); for (const dx of [-HALF, 0, HALF]) for (const dy of [-HALF, 0, HALF]) keys.add(store.cellAt(cx + dx, cy + dy));
const NOT = new Set(['deckBody', 'paint', 'kerb', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track', 'tram']);
const L = GROUND_LAYERS as string[];
const top = new Uint8Array(N * N).fill(255), zt = new Float32Array(N * N).fill(-1e9), zl = new Float32Array(N * N).fill(1e9), cnt = new Uint8Array(N * N), shrubZ = new Float32Array(N * N).fill(NaN), deckZ = new Float32Array(N * N).fill(NaN);
for (const key of keys) {
  const t0 = Date.now(); const cell = buildCell(await store.cellInput(key, 0)); console.error(key, 'built', Date.now() - t0, 'ms');
  for (const layer of L) { if (NOT.has(layer)) continue; const m = cell.layers[layer]; if (!m) continue; const li = L.indexOf(layer), p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      const ax = (p[a] - x0) / RES, ay = (p[a + 1] - y0) / RES, bx = (p[b] - x0) / RES, by = (p[b + 1] - y0) / RES, qx = (p[c] - x0) / RES, qy = (p[c + 1] - y0) / RES;
      const mx0 = Math.max(0, Math.floor(Math.min(ax, bx, qx))), mx1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, qx))), my0 = Math.max(0, Math.floor(Math.min(ay, by, qy))), my1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, qy)));
      if (mx0 > mx1 || my0 > my1) continue; const det = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (Math.abs(det) < 1e-9) continue;
      for (let j = my0; j <= my1; j++) for (let i = mx0; i <= mx1; i++) { const X = i + 0.5, Y = j + 0.5, u = ((by - qy) * (X - qx) + (qx - bx) * (Y - qy)) / det, v = ((qy - ay) * (X - qx) + (ax - qx) * (Y - qy)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * N + i; if (z > zt[k]) { zt[k] = z; top[k] = li; } if (z < zl[k]) zl[k] = z; cnt[k]++;
        if (layer === 'shrub' || layer === 'bed' || layer === 'wood') shrubZ[k] = z; if (layer === 'deckTop') deckZ[k] = z; } } }
}
// BGT h raster
const bmax = new Int8Array(N * N).fill(-1), bmin = new Int8Array(N * N).fill(99), bcls = new Uint8Array(N * N);
const pip = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const CL: string[] = [];
for (const key of keys) { const rc = await store.roadCell(key); if (!rc) continue; for (const s of decodeRoadCell(rc).surfaces) { const o = s.rings[0]; let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const q of o) { a0 = Math.min(a0, q[0]); b0 = Math.min(b0, q[1]); a1 = Math.max(a1, q[0]); b1 = Math.max(b1, q[1]); }
  const i0 = Math.max(0, Math.floor((a0 - x0) / RES)), i1 = Math.min(N - 1, Math.ceil((a1 - x0) / RES)), j0 = Math.max(0, Math.floor((b0 - y0) / RES)), j1 = Math.min(N - 1, Math.ceil((b1 - y0) / RES)); if (!CL.includes(s.c)) CL.push(s.c);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + 0.5) * RES, Y = y0 + (j + 0.5) * RES; if (!pip(X, Y, o) || s.rings.slice(1).some((h: number[][]) => pip(X, Y, h))) continue; const k = j * N + i; if (s.h > bmax[k]) { bmax[k] = s.h; } if (s.h < bmin[k]) { bmin[k] = s.h; bcls[k] = CL.indexOf(s.c); } } } }
await store.ensureRelief([x0 - 20, y0 - 20, x0 + 2 * HALF + 20, y0 + 2 * HALF + 20]); const S = store.surface;
const COL: Record<string, number[]> = { land: [150, 160, 120], park: [110, 170, 80], wood: [60, 110, 50], square: [205, 200, 190], parking: [90, 90, 95], lawn: [120, 180, 85], bed: [70, 120, 55], shrub: [45, 100, 45], asphalt: [75, 75, 78], klinker: [150, 120, 105], brick: [160, 110, 95], cycle: [200, 110, 95], paving: [215, 212, 205], gravel: [190, 180, 160], deckTop: [120, 120, 200], garden: [100, 160, 90], ballast: [130, 115, 100], bare: [180, 165, 130], pond: [90, 140, 190], parkPath: [200, 190, 170], turf: [100, 170, 70] };
const img = Buffer.alloc(N * N * 3), A = RES * RES; const st: Record<string, number> = {};
const add = (k: string, v = A) => { st[k] = (st[k] ?? 0) + v; };
const mark = new Uint8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, o = ((N - 1 - j) * N + i) * 3; const ln = top[k] === 255 ? 'none' : L[top[k]]; const c = COL[ln] ?? [255, 0, 255]; let [r, g, b] = ln === 'none' ? [20, 20, 30] : c;
  const X = x0 + (i + 0.5) * RES, Y = y0 + (j + 0.5) * RES, rel = S.relief(X, Y);
  const stack = bmax[k] >= 1 && bmin[k] === 0, raisedOnly = bmax[k] >= 1 && bmin[k] >= 1;
  const two = zt[k] - zl[k] >= 2;
  // slope of top surface
  let slope = 0; if (i > 0 && i < N - 1 && j > 0 && j < N - 1 && top[k] !== 255) { const gx = (zt[k + 1] - zt[k - 1]) / (2 * RES), gy = (zt[k + N] - zt[k - N]) / (2 * RES); if (Math.abs(gx) < 5 && Math.abs(gy) < 5) slope = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI; }
  if (bmax[k] >= 1) { add('BGT raised surface'); if (stack) add('BGT raised over a BGT ground surface (stack)');
    const decked = ln === 'deckTop' || two || (Number.isFinite(rel) && zt[k] - rel >= 1.5);
    if (!decked) { add('BGT raised, drawn as one surface on the ground'); if (stack) add('  of which stack'); mark[k] = 1; r = 255; g = 60; b = 60; }
    else add('BGT raised, drawn raised or doubled') }
  const pav = ['paving', 'square', 'klinker', 'brick', 'gravel'].includes(ln);
  if (pav && slope >= 12) { add('paved top surface steeper than 12 deg'); if (bmax[k] >= 1) add('  under a BGT raised surface'); else add('  with no BGT raised surface over it'); add('  BGT class ' + (bmin[k] === 99 ? 'none' : CL[bcls[k]])); mark[k] |= 2; r = 255; g = 200; b = 0; }
  if (Number.isFinite(shrubZ[k]) && !['shrub', 'bed', 'wood'].includes(ln) && ln !== 'deckTop') { add('green bed with another surface on top'); add('  top is ' + ln + (zt[k] - shrubZ[k] > 0.3 ? ' (>0.3 m above)' : ' (within 0.3 m)')); mark[k] |= 4; r = 0; g = 255; b = 255; }
  img[o] = r; img[o + 1] = g; img[o + 2] = b; }
writeFileSync(OUT + '.ppm', Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), img]));
console.log(JSON.stringify({ at: [LAT, LNG], half: HALF, cells: [...keys] })); for (const k of Object.keys(st)) console.log(k.padEnd(52), Math.round(st[k]), 'm2');
