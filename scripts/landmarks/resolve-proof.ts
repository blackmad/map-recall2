/**
 * Proof that a resolved model shows the same building: both versions are drawn into a depth buffer from 13 sides (straight down, and all around at
 * 5 and 35 degrees), and every pixel where the resolved one shows something more than `SLACK_M` behind the surface that was there is a
 * hole. A cut may only ever show the face that was already in front, or at a slanting look the closing strip beside it, so the count has to be zero.
 * Straight in front of each of the largest walls, every pixel where another material shows up that stood clearly behind the one seen before is
 * painted over: a letter lost in its board. The back of a wall, seen through an open side, does not count.
 */
import type {MaterialSoup} from '../../src/canalRecall/landmarks/facadeCompare';
import {roundingStep} from '../../src/canalRecall/landmarks/faceGeometry';

/** A material that stood closer than `BEHIND_M`, or one rounding step of the file, behind another was as good as on its plane: either may show.
 *  One over `BOARD_M` behind did not come through: a part beside it has grown into the view. */
const SLACK_M = 0.06, BEHIND_M = 0.0025, FACING = 0.97, BOARD_M = 0.12, WALLS = 8, SIZE = 900, /** Pixel size for the second look. */ FINE_M = 0.02, /** A part may have moved off its plane by this much (sheetSpread.ts moves most by 3.4 cm). */ PLANE_M = 0.035, /** The furthest a front moves, and rounding. */ MOVED_M = 0.106, /** How close behind something a face counts as hidden by it. */ COVER_M = 0.2;
type Soup = Pick<MaterialSoup, 'positions' | 'indices' | 'triMaterial' | 'materials'>;
export interface Holes {pixels: number; /** m2 seen from the worst side. */ worstArea: number; /** The same in pixels. */ worstPixels: number; at?: [number, number, number]; /** m2 painted over, seen from the worst side. */ paintedOver: number; paintedPixels: number}

function depth(s: Soup, r: number[], u: number[], f: number[], x0: number, y0: number, k: number, buf: Float32Array, tri: Int32Array, /** Only this material in each pixel (-1: none). */ only?: Int32Array): void {
  buf.fill(Infinity);
  const P = s.positions, n = P.length / 3, X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2];
    X[i] = (r[0] * a + r[1] * b + r[2] * c - x0) * k; Y[i] = (u[0] * a + u[1] * b + u[2] * c - y0) * k; Z[i] = f[0] * a + f[1] * b + f[2] * c;
  }
  for (let t = 0; t < s.indices.length; t += 3) {
    const a = s.indices[t], b = s.indices[t + 1], c = s.indices[t + 2], det = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
    if (Math.abs(det) < 1e-9) continue;
    const yLo = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]) - 0.5)), yHi = Math.min(SIZE - 1, Math.floor(Math.max(Y[a], Y[b], Y[c]) - 0.5));
    const xLo = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]) - 0.5)), xHi = Math.min(SIZE - 1, Math.floor(Math.max(X[a], X[b], X[c]) - 0.5));
    for (let y = yLo; y <= yHi; y++) for (let x = xLo; x <= xHi; x++) {
      const px = x + 0.5 - X[a], py = y + 0.5 - Y[a], v = (px * (Y[c] - Y[a]) - (X[c] - X[a]) * py) / det, w = ((X[b] - X[a]) * py - px * (Y[b] - Y[a])) / det;
      if (v < -1e-9 || w < -1e-9 || v + w > 1 + 1e-9) continue;
      const z = Z[a] + v * (Z[b] - Z[a]) + w * (Z[c] - Z[a]), i = y * SIZE + x;
      if (only && only[i] !== s.triMaterial[t / 3]) continue;
      if (z < buf[i]) { buf[i] = z; tri[i] = t; }
    }
  }
}

export function findHoles(before: Soup, after: Soup): Holes {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < before.positions.length; i++) { lo[i % 3] = Math.min(lo[i % 3], before.positions[i]); hi[i % 3] = Math.max(hi[i % 3], before.positions[i]); }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), half = Math.hypot(...lo.map((v, k) => hi[k] - v)) / 2 + 0.5, k = SIZE / (2 * half);
  const a = new Float32Array(SIZE * SIZE), b = new Float32Array(SIZE * SIZE), ta = new Int32Array(SIZE * SIZE), tb = new Int32Array(SIZE * SIZE), out: Holes = {pixels: 0, worstArea: 0, worstPixels: 0, paintedOver: 0, paintedPixels: 0};
  const sides: [number, number][] = [[0.1, Math.PI / 2 - 0.02]];
  for (let i = 0; i < 6; i++) for (const el of [5, 35]) sides.push([0.17 + (i * Math.PI) / 3 + (el === 35 ? Math.PI / 6 : 0), (el * Math.PI) / 180]);
  const view = (az: number, el: number) => {
    const f = [-Math.cos(el) * Math.sin(az), -Math.sin(el), -Math.cos(el) * Math.cos(az)], r = [Math.cos(az), 0, -Math.sin(az)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]].map(v => -v);
    return {f, r, u, x0: r[0] * mid[0] + r[1] * mid[1] + r[2] * mid[2] - half, y0: u[0] * mid[0] + u[1] * mid[1] + u[2] * mid[2] - half};
  };
  const ahead = surfaceAhead(after), outward = volume(before) > 0;
  /** The pixels that lost their surface, in a window of the view whose corner is x0, y0, at k pixels to the metre. */
  const lost = ({f, r, u}: {f: number[]; r: number[]; u: number[]}, x0: number, y0: number, k: number, /** First look on a large building: every difference, to look closer at. */ rough = false): number[] => {
    depth(before, r, u, f, x0, y0, k, a, ta); depth(after, r, u, f, x0, y0, k, b, tb);
    const found: number[] = [], near = Math.max(1, Math.ceil(PLANE_M * k));
    for (let i = 0; i < a.length; i++) if (b[i] > a[i] + SLACK_M && (b[i] === Infinity || (b[i] - a[i]) * Math.abs(across(before, ta[i], f)) > SLACK_M)) {
      if (rough) { found.push(i); continue; }
      // The outline of a part, off by a pixel or by as much as its front may move, is not a hole: the same depth, or the same plane at a slant, is still there beside it.
      const x = i % SIZE, y = (i - x) / SIZE, plane = planeOf(before, ta[i]); let edge = false;
      const offPlane = (j: number, x: number, y: number) => { const X = (x + 0.5) / k + x0, Y = (y + 0.5) / k + y0; return Math.abs([0, 1, 2].reduce((d, c) => d + plane.n[c] * (r[c] * X + u[c] * Y + f[c] * b[j]), -plane.d)); };
      for (let dy = -near; dy <= near && !edge; dy++) for (let dx = -near; dx <= near; dx++) { const j = (y + dy) * SIZE + x + dx; if (j >= 0 && j < a.length && b[j] < Infinity && (Math.abs(b[j] - a[i]) < SLACK_M + 2 / k || offPlane(j, x + dx, y + dy) < PLANE_M)) { edge = true; break; } }
      if (edge) continue;
      const X = (x + 0.5) / k + x0, Y = (y + 0.5) / k + y0, seen = [0, 1, 2].map(c => r[c] * X + u[c] * Y + f[c] * a[i]);
      // Still there, but a front that moved out lets a slanting look pass beside it.
      if (ahead(seen, plane.n, MOVED_M, before.materials[before.triMaterial[ta[i] / 3]].name)) continue;
      // The back of a face, seen from inside the building, that is hidden behind something from the outside.
      if (outward && plane.n[0] * f[0] + plane.n[1] * f[1] + plane.n[2] * f[2] > 0 && ahead(seen, plane.n, COVER_M)) continue;
      found.push(i);
      out.at ??= seen.map(v => +v.toFixed(2)) as [number, number, number];
    }
    return found;
  };
  for (const [az, el] of sides) {
    // On a large building a pixel is wider than a glazing bar, and a bar can fall between two of them. There, look closer wherever anything seems to differ.
    const v = view(az, el), zoom = Math.min(12, Math.ceil(1 / k / FINE_M)), fine = k * zoom;
    const first = lost(v, v.x0, v.y0, k, zoom > 1);
    let n = first.length;
    if (zoom > 1) {
      const windows = new Set(first.map(i => `${Math.floor((i % SIZE) * zoom / SIZE)},${Math.floor(Math.floor(i / SIZE) * zoom / SIZE)}`));
      n = 0;
      for (const w of windows) { const [i, j] = w.split(',').map(Number); n += lost(v, v.x0 + (i * 2 * half) / zoom, v.y0 + (j * 2 * half) / zoom, fine).length; }
    }
    out.pixels += n; out.worstPixels = Math.max(out.worstPixels, n); out.worstArea = Math.max(out.worstArea, n / (fine * fine));
  }
  // Material numbers can shift when an unused one is dropped from the file: by name.
  const inBefore = after.materials.map(m => before.materials.findIndex(b => b.name === m.name)), want = new Int32Array(SIZE * SIZE), c = new Float32Array(SIZE * SIZE), tc = new Int32Array(SIZE * SIZE);
  const behind = Math.max(BEHIND_M, roundingStep(before.positions));
  for (const [az, el] of walls(before)) {
    const {f, r, u, x0, y0} = view(az, el);
    depth(before, r, u, f, x0, y0, k, a, ta); depth(after, r, u, f, x0, y0, k, b, tb);
    let painted = 0, any = false;
    want.fill(-1);
    for (let i = 0; i < a.length; i++) if (a[i] < Infinity && b[i] < Infinity) {
      const was = before.triMaterial[ta[i] / 3], now = inBefore[after.triMaterial[tb[i] / 3]];
      if (was === now || now < 0 || before.materials[was].name === before.materials[now].name) continue;
      // An outline that moved by a pixel: the material was next to it already.
      const x = i % SIZE, y = (i - x) / SIZE; let beside = false;
      for (let dy = -1; dy <= 1 && !beside; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * SIZE + x + dx; if (j >= 0 && j < a.length && a[j] < Infinity && before.triMaterial[ta[j] / 3] === now) { beside = true; break; } }
      if (!beside) { want[i] = now; any = true; }
    }
    if (any) {
      depth(before, r, u, f, x0, y0, k, c, tc, want);
      for (let i = 0; i < a.length; i++) if (want[i] >= 0 && -across(before, ta[i], f) > FACING && c[i] - a[i] > behind && c[i] - a[i] < BOARD_M) painted++;
    }
    out.paintedPixels = Math.max(out.paintedPixels, painted); out.paintedOver = Math.max(out.paintedOver, painted / (k * k));
  }
  return out;
}

/** Whether a step of `reach` along the normal `n` from a point meets a surface (of one material, by name). */
function surfaceAhead(s: Soup): (at: number[], n: number[], reach: number, material?: string) => boolean {
  const P = s.positions, B = 0.02; // starts a little behind the point: it may have been rounded through the surface
  let box: Float64Array | undefined;
  const cells = new Map<string, number[]>(), C = 2, cell = (x: number) => Math.floor(x / C);
  return (at, n, reach, material) => {
    if (!box) {
      box = new Float64Array(s.indices.length * 2);
      for (let t = 0; t < s.indices.length; t += 3) {
        for (let c = 0; c < 3; c++) { const v = [0, 1, 2].map(k => P[s.indices[t + k] * 3 + c]); box[t * 2 + c] = Math.min(...v) - 1e-4; box[t * 2 + 3 + c] = Math.max(...v) + 1e-4; }
        for (let x = cell(box[t * 2]); x <= cell(box[t * 2 + 3]); x++) for (let y = cell(box[t * 2 + 1]); y <= cell(box[t * 2 + 4]); y++) for (let z = cell(box[t * 2 + 2]); z <= cell(box[t * 2 + 5]); z++) {
          const key = `${x},${y},${z}`, l = cells.get(key); if (l) l.push(t); else cells.set(key, [t]);
        }
      }
    }
    const from = at.map((x, c) => x - n[c] * B), to = at.map((x, c) => x + n[c] * reach), lo = from.map((x, c) => Math.min(x, to[c])), hi = from.map((x, c) => Math.max(x, to[c]));
    for (let x = cell(lo[0]); x <= cell(hi[0]); x++) for (let y = cell(lo[1]); y <= cell(hi[1]); y++) for (let z = cell(lo[2]); z <= cell(hi[2]); z++) for (const t of cells.get(`${x},${y},${z}`) ?? []) {
      const j = t * 2;
      if (hi[0] < box[j] || hi[1] < box[j + 1] || hi[2] < box[j + 2] || lo[0] > box[j + 3] || lo[1] > box[j + 4] || lo[2] > box[j + 5]) continue;
      if (material !== undefined && s.materials[s.triMaterial[t / 3]].name !== material) continue;
      const p = [0, 1, 2].map(k => [0, 1, 2].map(c => P[s.indices[t + k] * 3 + c])), plane = planeOf(s, t), slope = plane.n[0] * n[0] + plane.n[1] * n[1] + plane.n[2] * n[2];
      if (Math.abs(slope) < 0.5) continue;
      const step = (plane.d - plane.n[0] * from[0] - plane.n[1] * from[1] - plane.n[2] * from[2]) / slope;
      if (step < 0 || step > reach + B) continue;
      const q = from.map((x, c) => x + n[c] * step), side = [0, 1, 2].map(k => { const a = p[k], b = p[(k + 1) % 3], u = b.map((x, c) => x - a[c]), w = q.map((x, c) => x - a[c]); return plane.n[0] * (u[1] * w[2] - u[2] * w[1]) + plane.n[1] * (u[2] * w[0] - u[0] * w[2]) + plane.n[2] * (u[0] * w[1] - u[1] * w[0]); });
      if (side.every(x => x >= -1e-5)) return true;
    }
    return false;
  };
}

/** The volume the triangles enclose: positive when the faces look outward. */
function volume(s: Soup): number {
  let v = 0;
  for (let t = 0; t < s.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(i => s.positions[s.indices[t + k] * 3 + i]));
    v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return v;
}

/** The plane a triangle lies in: the unit normal and its distance from the origin. */
function planeOf(s: Soup, t: number): {n: number[]; d: number} {
  const p = [0, 1, 2].map(k => [0, 1, 2].map(c => s.positions[s.indices[t + k] * 3 + c])), u = p[1].map((x, c) => x - p[0][c]), w = p[2].map((x, c) => x - p[0][c]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, m = n.map(x => x / l);
  return {n: m, d: m[0] * p[0][0] + m[1] * p[0][1] + m[2] * p[0][2]};
}

/** How much of a step along `f` goes across the triangle's plane; negative when `f` looks at its front. */
function across(s: Soup, t: number, f: number[]): number { const {n} = planeOf(s, t); return n[0] * f[0] + n[1] * f[1] + n[2] * f[2]; }

/** The directions the most surface faces, at least 8 degrees apart: [azimuth, elevation] to look at each straight on. */
function walls(s: Soup): [number, number][] {
  const bins = new Map<string, {n: number[]; area: number}>(), P = s.positions, out: number[][] = [];
  for (let t = 0; t < s.indices.length; t += 3) {
    const p = [0, 1, 2].map(k => [0, 1, 2].map(c => P[s.indices[t + k] * 3 + c])), u = p[1].map((x, c) => x - p[0][c]), w = p[2].map((x, c) => x - p[0][c]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (!(l > 0) || n[1] / l < -0.5) continue;
    const key = n.map(x => Math.round((x / l) * 20)).join(), bin = bins.get(key);
    if (bin) { bin.area += l; n.forEach((x, c) => { bin.n[c] += x; }); } else bins.set(key, {n, area: l});
  }
  for (const {n} of [...bins.values()].sort((a, b) => b.area - a.area)) {
    const l = Math.hypot(...n), d = n.map(x => x / l);
    if (out.length < WALLS && out.every(o => o[0] * d[0] + o[1] * d[1] + o[2] * d[2] < Math.cos((8 * Math.PI) / 180))) out.push(d);
  }
  return out.map(d => [Math.atan2(d[0], d[2]), Math.asin(Math.max(-1, Math.min(1, d[1])))]);
}
