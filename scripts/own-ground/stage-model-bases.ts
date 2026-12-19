// Where the hand-built models stand (David, 2026-12-19, e383d4e5 Hoofdweg: "building sinking into ground"). A model is one rigid
// box set on the lowest ground within 3 m of its centre, often a courtyard; along a street that climbs 1.3 m its doors drown.
// Per model inside the A10 ring this samples the ground 0.75 m outside its walls every 2 m. Where over BURIED_SHARE of them
// stand over 0.3 m above its floor, it fits a lift, and for a row of houses a slope along the street, and keeps it only where
// that clears the walls without leaving others hanging. Every other model stays where it is.
//   npm run stage:model-bases            writes src/canalRecall/ownGround/modelBases.json, prints the distribution before and after
//   npm run check:model-bases            exits 1 when the file is stale or a named model stands in the ground
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { a10Ring, inRingLL } from './levels/ringCells.ts';

type V = [number, number];
interface Spec { id: string; chunkPands?: boolean; suppressOsmIds?: string[]; surveyed?: { anchor?: V }; footprint: { centre: V; lengthMetres: number }; buildingFootprint?: { type: string; coordinates: never } | null }
const FILE = 'src/canalRecall/ownGround/modelBases.json';
const OUT_M = 0.75, STEP_M = 2, DEEP_M = 0.3, BURIED_SHARE = 0.3, GAIN = 0.15, HANG_SHARE = 0.1, LIFT_MAX_M = 3;
/** Only a row of houses follows its street: at least this many buildings over this length, at most this steep. */
const ROW_PANDS = 3, ROW_M = 40, SLOPE_MAX = 0.025;
const NAMED = [{ id: 'vdmey-hoofdweg-noord', note: 'e383d4e5 Hoofdweg 449-493: doors and windows half under the pavement' }];

const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const ring = a10Ring(), specs = (JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Spec[]).filter(s => !s.chunkPands);
interface Group { anchor: V; pands: number; len: number; b0: number; pts: [number, number, number][] }
const groups = new Map<string, Group>(); let bare = 0;
for (const s of specs) {
  const anchor = s.surveyed?.anchor ?? s.footprint.centre, g = s.buildingFootprint;
  if (!inRingLL(anchor, ring)) continue;
  const polys: V[][] = g?.type === 'MultiPolygon' ? (g.coordinates as V[][][]).map(p => p[0]) : g?.type === 'Polygon' ? [(g.coordinates as V[][])[0]] : [];
  if (!polys.length) { bare++; continue; }
  const [x, y] = toLocal(...anchor), rings = polys.map(r => r.map(q => toLocal(q[0], q[1]) as V)), all = [[x, y] as V, ...rings.flat()];
  await store.ensureRelief([Math.min(...all.map(p => p[0])) - 20, Math.min(...all.map(p => p[1])) - 20, Math.max(...all.map(p => p[0])) + 20, Math.max(...all.map(p => p[1])) + 20]);
  let b0 = Infinity; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) b0 = Math.min(b0, store.surface.ground(x + dx, y + dy));
  const inside = (px: number, py: number) => rings.some(r => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) o = !o; } return o; });
  const pts: [number, number, number][] = [];
  for (const r of rings) {
    const side = r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? 1 : -1;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) continue;
      for (let k = 0, n = Math.max(1, Math.round(l / STEP_M)); k < n; k++) {
        const t = (k + 0.5) / n, px = p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / l * side * OUT_M, py = p[1] + (q[1] - p[1]) * t - (q[0] - p[0]) / l * side * OUT_M;
        if (!inside(px, py)) pts.push([px - x, py - y, store.surface.ground(px, py)]);
      }
    }
  }
  if (pts.length < 8) { bare++; continue; }
  // By id: the two halves of the Hoofdweg block share one anchor.
  groups.set(s.id, { anchor, pands: s.suppressOsmIds?.length ?? 1, len: s.footprint.lengthMetres, b0, pts });
}
/** Share of the walls the ground stands over DEEP_M above the floor (buried), and as far under it (hanging). */
const shares = (over: number[]): [number, number] => [over.filter(v => v > DEEP_M).length / over.length, over.filter(v => v < -DEEP_M).length / over.length];
/** The lift that clears the most walls without leaving more than `hang` of them hanging. */
function fit(g: Group, hang: number): { lift: number; gx: number; gy: number; after: [number, number] } {
  const n = g.pts.length, c = [0, 1, 2].map(k => g.pts.reduce((a, p) => a + p[k], 0) / n);
  let gx = 0, gy = 0;
  if (g.pands >= ROW_PANDS && g.len >= ROW_M) {
    let xx = 20 * n, yy = 20 * n, xy = 0, xz = 0, yz = 0;
    for (const p of g.pts) { const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2]; xx += dx * dx; yy += dy * dy; xy += dx * dy; xz += dx * dz; yz += dy * dz; }
    const det = xx * yy - xy * xy; gx = (xz * yy - yz * xy) / det; gy = (yz * xx - xz * xy) / det;
    const s = Math.hypot(gx, gy); if (s > SLOPE_MAX) { gx *= SLOPE_MAX / s; gy *= SLOPE_MAX / s; }
  }
  const r = g.pts.map(p => p[2] - gx * p[0] - gy * p[1]).sort((a, b) => a - b);
  let best = { z: r[0], cost: 1 };
  for (let q = 0.02; q < 0.99; q += 0.02) { const z = r[Math.floor(q * n)], [b, h] = shares(r.map(v => v - z)), cost = b; if (h <= hang && cost < best.cost - 0.01) best = { z, cost }; }
  return { lift: best.z - g.b0, gx, gy, after: shares(r.map(v => v - best.z)) };
}
const out: Record<string, { lift: number; gx: number; gy: number }> = {}, rest: string[] = [], before: number[] = [], after: number[] = []; let sunk = 0, left = 0;
for (const [key, g] of [...groups].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
  const now = g.pts.map(p => p[2] - g.b0), [b, h] = shares(now); before.push(...now);
  let use = now;
  if (b > BURIED_SHARE) {
    sunk++;
    const hang = Math.max(HANG_SHARE, h), f = fit(g, hang);
    if (f.lift > 0 && f.lift <= LIFT_MAX_M && f.after[0] <= BURIED_SHARE && f.after[0] <= b - GAIN && f.after[1] <= hang) {
      const e = out[key] = { lift: +f.lift.toFixed(2), gx: +f.gx.toFixed(4), gy: +f.gy.toFixed(4) };
      use = g.pts.map(p => p[2] - g.b0 - e.lift - e.gx * p[0] - e.gy * p[1]);
    } else { left++; rest.push(`${key}: ${Math.round(b * 100)} % of its walls over ${DEEP_M} m under the ground; best fit leaves ${Math.round(f.after[0] * 100)} % under, ${Math.round(f.after[1] * 100)} % hanging, lift ${f.lift.toFixed(2)} m`); }
  }
  after.push(...use);
}
const dist = (v: number[]) => [2, 1, 0.5, 0.3, 0.1, -0.1, -0.3, -0.5, -1].map(t => `${t > 0 ? '>' : '<'}${t} m ${(100 * v.filter(w => t > 0 ? w > t : w < t).length / v.length).toFixed(1)} %`).join(', ');
console.log(`${groups.size} models in the ring with a footprint (${bare} models without one, not measured), ${before.length} wall samples`);
console.log(`ground over the floor, before: ${dist(before)}\n                        after: ${dist(after)}`);
console.log(`${sunk} models with over ${BURIED_SHARE * 100} % of their walls over ${DEEP_M} m under the ground: ${sunk - left} moved, ${left} left as they are`);
for (const r of rest) console.log(`  ${r}`);
const text = `${JSON.stringify(out, null, 0).replace(/\},/g, '},\n')}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(FILE, 'utf8') !== text) { console.log(`${FILE} is stale: npm run stage:model-bases`); process.exitCode = 1; }
  for (const n of NAMED) if (!out[n.id]) { console.log(`NAMED model stands in the ground: ${n.id} ${n.note}`); process.exitCode = 1; }
} else writeFileSync(FILE, text);
