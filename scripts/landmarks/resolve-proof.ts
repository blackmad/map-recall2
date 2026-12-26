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
const SLACK_M = 0.06, BEHIND_M = 0.0025, FACING = 0.97, BOARD_M = 0.12, WALLS = 8, SIZE = 900;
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
  for (const [az, el] of sides) {
    const {f, r, u, x0, y0} = view(az, el);
    depth(before, r, u, f, x0, y0, k, a, ta); depth(after, r, u, f, x0, y0, k, b, tb);
    let n = 0;
    for (let i = 0; i < a.length; i++) if (b[i] > a[i] + SLACK_M && (b[i] === Infinity || (b[i] - a[i]) * Math.abs(across(before, ta[i], f)) > SLACK_M)) {
      // A single pixel on the outline of a part is rounding, not a hole: the same depth is still there one pixel on.
      const x = i % SIZE, y = (i - x) / SIZE; let edge = false;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * SIZE + x + dx; if (j >= 0 && j < a.length && Math.abs(b[j] - a[i]) < SLACK_M + 2 / k) { edge = true; break; } }
      if (edge) continue;
      n++;
      if (!out.at) { const X = (x + 0.5) / k + x0, Y = (y + 0.5) / k + y0; out.at = [0, 1, 2].map(c => +(r[c] * X + u[c] * Y + f[c] * a[i]).toFixed(2)) as [number, number, number]; }
    }
    out.pixels += n; out.worstPixels = Math.max(out.worstPixels, n); out.worstArea = Math.max(out.worstArea, n / (k * k));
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

/** How much of a step along `f` goes across the triangle's plane; negative when `f` looks at its front. */
function across(s: Soup, t: number, f: number[]): number {
  const p = [0, 1, 2].map(k => [0, 1, 2].map(c => s.positions[s.indices[t + k] * 3 + c])), u = p[1].map((x, c) => x - p[0][c]), w = p[2].map((x, c) => x - p[0][c]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  return (n[0] * f[0] + n[1] * f[1] + n[2] * f[2]) / (Math.hypot(...n) || 1);
}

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
