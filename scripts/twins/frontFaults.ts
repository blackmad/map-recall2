/**
 * Measures a design's street front the way a rider sees it: straight on, what stands foremost at every 4 cm, how far it stands out of the
 * wall, and in which colour. From that it names the faults riders reported on 1 January 2027: a stripe that runs on across a door, a
 * front door painted flat on the wall, an open landing with a pale back, a sign board without a name.
 */
import type {MeshBuilder} from '../../src/canalRecall/buildingTypes/mesh.ts';
import type {Box} from './house.ts';

const STEP = 0.04;
export interface FrontMap {/** how far out of the wall, and the material, at a place */ at: (x: number, y: number) => {out: number; slot: string; tint: string} | undefined; W: number; E: number}
/** The mesh seen straight on from the street; building types draw one side of a triangle, so what faces away is not there. */
export function frontMap(mesh: MeshBuilder, W: number, depth: number, E: number): FrontMap {
  const nx = Math.ceil(W / STEP), ny = Math.ceil(E / STEP), out = new Float32Array(nx * ny).fill(-Infinity), mat = new Int16Array(nx * ny).fill(-1), keys = [...mesh.buckets.values()].map(b => b.key);
  [...mesh.buckets.values()].forEach((b, m) => { const q = b.positions; for (let i = 0; i < q.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = q.slice(i, i + 9), area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (area <= 1e-7) continue;
    const x0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) + W / 2) / STEP - 0.5)), x1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) + W / 2) / STEP - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) / STEP - 0.5)), y1 = Math.min(ny - 1, Math.floor(Math.max(ay, by, cy) / STEP - 0.5));
    for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) { const x = (k + 0.5) * STEP - W / 2, y = (j + 0.5) * STEP, u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const o = az + u * (bz - az) + v * (cz - az) - depth / 2, n = j * nx + k; if (o > out[n]) { out[n] = o; mat[n] = m; } } } });
  return {W, E, at: (x, y) => { const k = Math.floor((x + W / 2) / STEP), j = Math.floor(y / STEP), n = j * nx + k; return k < 0 || j < 0 || k >= nx || j >= ny || mat[n] < 0 ? undefined : {out: out[n], slot: keys[mat[n]].slot, tint: keys[mat[n]].tint}; }};
}
/** How light a colour is, 0 to 1. */
export const light = (hex: string) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) / 255 * [0.3, 0.59, 0.11][k], 0);
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const range = (a: number, z: number) => Array.from({length: Math.max(0, Math.floor((z - a) / STEP))}, (_, i) => a + (i + 0.5) * STEP);

export interface Front {mesh: MeshBuilder; nominal: {L0: number; W0: number; E0: number}; openings: Box[]; entrances: Box[]}
export function frontFaults({mesh, nominal, openings, entrances}: Front): string[] {
  const m = frontMap(mesh, nominal.L0, nominal.W0, nominal.E0), faults: string[] = [], where = ([a, z, y0]: Box) => `${((a + z) / 2).toFixed(2)} m along, ${y0.toFixed(1)} m up`;
  // a stripe or course lies on the wall, 1 to 16 cm out of it; seen in an opening from side to side it runs across it
  for (const [list, what] of [[entrances, 'front door'], [openings.filter(o => !entrances.some(q => q.every((v, i) => Math.abs(v - o[i]) < 1e-6))), 'window']] as const) for (const o of list) {
    const xs = range(o[0] + 0.1, o[1] - 0.1), ys = range(Math.max(0, o[2]), Math.min(o[3] - 0.3, o[2] + 3.5)); if (xs.length < 4) continue;
    const over = ys.map(y => { const q = xs.map(x => m.at(x, y)?.out ?? -1); if (!q.every(v => v > 0.008)) return 0;
      // it crosses when it is the same strip on the wall at both sides; a window's own bar stops at its frame
      const c = m.at((o[0] + o[1]) / 2, y)!, sides = [o[0] - 0.2, o[1] + 0.2].map(x => Math.abs(x) > m.W / 2 ? undefined : m.at(x, y)); return q.every(v => v < 0.16) && sides.some(Boolean) && sides.every(v => !v || v.tint === c.tint && Math.abs(v.out - c.out) < 0.02) ? 2 : 1; });
    // steps before a door and a board before a window's foot cover it from below; an iron bar is thinner than two rows
    const open = ys.findIndex((y, i) => y > o[2] + 0.1 && !over[i]), at = open < 0 ? -1 : over.findIndex((v, i) => i > open && v === 2 && over[i + 1] === 2);
    if (at > 0) faults.push(`a stripe crosses the ${what} ${where(o)}, at ${ys[at].toFixed(2)} m`);
  }
  for (const o of entrances) {
    const outs = range(o[0] + 0.08, o[1] - 0.08).flatMap(x => range(o[2] + 0.1, Math.min(o[3] - 0.25, o[2] + 2.6)).map(y => m.at(x, y)?.out ?? 0)).filter(v => v < 0.02 || v > 0.03 && v < 0.06); if (!outs.length) continue;
    const d = -median(outs); if (d < 0.1) faults.push(`the front door ${where(o)} lies ${Math.round(d * 100)} cm deep`);
  }
  // a door nobody cut a hole for: dark wood or glass level with the wall, from the pavement to over a man's height
  const flush = range(-m.W / 2, m.W / 2).map(x => range(0.7, 1.9).every(y => { const q = m.at(x, y); return q && q.out > -0.1 && q.out < 0.1 && (q.slot === 'door' || q.slot === 'glass' || q.slot === 'paint' && light(q.tint) < 0.25); }));
  for (let i = 0; i < flush.length; i++) { const n = (k => k < 0 ? flush.length : k)(flush.findIndex((v, k) => k > i && !v)) - i; if (!flush[i]) continue; const seen = range((i + 1) * STEP - m.W / 2, (i + n - 1) * STEP - m.W / 2).flatMap(x => range(0.7, 1.9).map(y => m.at(x, y)?.tint ?? '')), most = Math.max(...[...new Set(seen)].map(t => seen.filter(v => v === t).length));
    // a painted pier is one colour, a door has lines, panels or glass
    if (n * STEP > 0.6 && most < seen.length * 0.97) faults.push(`a door of ${(n * STEP).toFixed(1)} m is painted on the wall ${((i + n / 2) * STEP - m.W / 2).toFixed(2)} m along`); i += n; }
  for (const o of openings) {
    const all = range(o[0] + 0.1, o[1] - 0.1).flatMap(x => range(Math.max(o[2] + 0.1, (o[2] + o[3]) / 2 - 0.5), o[3] - 0.15).map(y => m.at(x, y))), back = all.filter(q => q && q.out < -0.5 && q.slot !== 'glass');
    // a wall of windows at the back is light enough by itself
    if (back.length > 60 && back.length > all.length * 0.75 && median(back.map(q => light(q!.tint))) > 0.55) faults.push(`the open landing ${where(o)} has a pale back`);
  }
  // the slanted end stone of an arch is laid in the brick, level with it; only a carved middle stone stands out
  const stones = new Set<string>(); let raised = 0;
  for (const o of openings) for (const s of [-1, 1]) for (const y of range(o[3] - 0.45, o[3] + 0.3)) for (const u of [0.04, 0.12, 0.2]) {
    const [i, j] = [Math.floor((o[s < 0 ? 0 : 1] + s * u + m.W / 2) / STEP), Math.floor(y / STEP)], cell = (k: number, n: number) => m.at((k + 0.5) * STEP - m.W / 2, (n + 0.5) * STEP), c = cell(i, j); if (!c || c.out < 0.03 || c.out > 0.09 || light(c.tint) < 0.5 || stones.has(`${i},${j}`)) continue;
    const same = (k: number, n: number) => { const q = cell(k, n); return q && q.tint === c.tint && Math.abs(q.out - c.out) < 0.004; }, seen: [number, number][] = [[i, j]], keys = new Set([`${i},${j}`]);
    for (let n = 0; n < seen.length && n < 160; n++) for (const [k, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [x, v] = [seen[n][0] + k, seen[n][1] + l]; if (!keys.has(`${x},${v}`) && same(x, v)) { keys.add(`${x},${v}`); seen.push([x, v]); } }
    for (const k of keys) stones.add(k); if (seen.length > 150 || seen.length < 12) continue;
    const rows = [...new Set(seen.map(q => q[1]))].sort((a, b) => a - b), mid = (n: number) => { const q = seen.filter(v => v[1] === n).map(v => v[0]); return q.reduce((a, b) => a + b, 0) / q.length * STEP; }; if (rows.length * STEP < 0.2 || rows.length * STEP > 0.7) continue;
    if (s * (mid(rows[rows.length - 2]) - mid(rows[1])) > 0.04) raised++; }
  // fewer than four is a balcony's corner or a bracket cut off by something before it
  if (raised > 3) faults.push(`${raised} end stones of arches stand out of the brick`);
  // a dark board by itself on a light wall, over the height of a door: a beam has bolts, a sign its name; the fascia of a dark shop front has dark wood or glass under it
  const dark = (x: number, y: number) => { const q = m.at(x, y); return q && q.out > 0.05 && q.out < 0.9 && q.slot !== 'glass' && light(q.tint) < 0.45 ? `${q.tint} ${q.out.toFixed(2)}` : ''; };
  const xs = range(-m.W / 2, m.W / 2), ys = range(2.1, Math.min(4.6, m.E)), cells = ys.map(y => xs.map(x => dark(x, y))), done = new Set<number>();
  ys.forEach((_, j) => xs.forEach((_, i) => {
    const k = cells[j][i]; if (!k || done.has(j * xs.length + i)) return;
    let w = 1; while (cells[j][i + w] === k) w++; let n = 1; while (cells[j + n] && cells[j + n].slice(i, i + w).every(v => v === k)) n++;
    for (let b = 0; b < n; b++) for (let a = 0; a < w; a++) done.add((j + b) * xs.length + i + a);
    if (w * STEP < 0.8 || w * STEP > 4.5 || n * STEP < 0.24 || n * STEP > 0.8) return;
    const near = [m.at(xs[i] - 0.14, ys[j + (n >> 1)]), m.at(xs[i + w - 1] + 0.14, ys[j + (n >> 1)]), m.at(xs[i + (w >> 1)], ys[j + n - 1] + 0.1), m.at(xs[i + (w >> 1)], ys[j] - 0.1)];
    if (near.slice(0, 3).every(q => !q || light(q.tint) > light(k.split(' ')[0]) + 0.25) && near.some(Boolean) && (!near[3] || near[3].slot === 'glass' || light(near[3].tint) > 0.45)) faults.push(`a dark board of ${(w * STEP).toFixed(1)} m without a name ${((i + w / 2) * STEP - m.W / 2).toFixed(2)} m along, ${ys[j].toFixed(1)} m up`);
  }));
  return faults;
}
