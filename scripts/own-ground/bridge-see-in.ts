/**
 * Places at a bridge where one sees in behind the walls: water that runs on under the land with no wall between. Read on a
 * raster at the height a boat looks from: from the open water, round the walls, on to land that lies higher.
 */
export type P = [number, number];
interface Mask { x0: number; y0: number; res: number; width: number; height: number; texels: ArrayLike<number> }

const RES_M = 0.1;
/** The land counts when it stands this much over the height looked at, m; and from this deep behind its own edge. */
const OVER_M = 0.15, DEEP_M = 0.4;
/** Open water is this far from any land, m, and one sees this far in. */
const OPEN_M = 1.2, IN_M = 1.3;
/** Fewer cells than this are the raster's own corners. */
const LEAST = 6;

/** `at`: the middle of each place, `m2` the ground one sees in under. `ground` over `level` is land. */
export function seeIn(mask: Mask, walls: readonly (readonly [P, P])[], box: readonly number[], level: number, ground: (x: number, y: number) => number, near: (p: P) => boolean): { at: P; m2: number }[] {
  const [x0, y0, x1, y1] = box, w = Math.ceil((x1 - x0) / RES_M), h = Math.ceil((y1 - y0) / RES_M), n = w * h;
  const cell = (x: number, y: number) => { const i = Math.floor((x - x0) / RES_M), j = Math.floor((y - y0) / RES_M); return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; };
  const cut = (x: number, y: number) => {
    const u = (x - mask.x0) / mask.res - 0.5, v = (y - mask.y0) / mask.res - 0.5, i = Math.max(0, Math.min(mask.width - 2, Math.floor(u))), j = Math.max(0, Math.min(mask.height - 2, Math.floor(v)));
    const t = (a: number, b: number) => mask.texels[((j + b) * mask.width + i + a) * 2], f = u - i, g = v - j;
    return (t(0, 0) * (1 - f) + t(1, 0) * f) * (1 - g) + (t(0, 1) * (1 - f) + t(1, 1) * f) * g < 127.5;
  };
  const WATER = 1, LAND = 2, kind = new Uint8Array(n), wall = new Uint8Array(n);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + 0.5) * RES_M, y = y0 + (j + 0.5) * RES_M; kind[j * w + i] = cut(x, y) ? WATER : ground(x, y) > level + OVER_M ? LAND : 0; }
  for (const [a, b] of walls) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03);
    for (let q = 0; q <= steps; q++) { const k = cell(a[0] + (b[0] - a[0]) * q / (steps || 1), a[1] + (b[1] - a[1]) * q / (steps || 1)); if (k >= 0) wall[k] = 1; }
  }
  /** Steps from the cells that `from` takes, over those that `on` takes, no further than `max` m; from the four sides. */
  const spread = (from: (k: number) => boolean, on: (k: number) => boolean, max: number): Float32Array => {
    const out = new Float32Array(n).fill(Infinity);
    let front: number[] = [];
    for (let k = 0; k < n; k++) if (from(k)) { out[k] = 0; front.push(k); }
    for (let d = RES_M; front.length && d <= max; d += RES_M) {
      const next: number[] = [];
      for (const k of front) for (const o of sides(k)) if (out[o] === Infinity && on(o)) { out[o] = d; next.push(o); }
      front = next;
    }
    return out;
  };
  const sides = (k: number): number[] => { const i = k % w, out: number[] = []; if (i) out.push(k - 1); if (i < w - 1) out.push(k + 1); if (k >= w) out.push(k - w); if (k < n - w) out.push(k + w); return out; };
  const offLand = spread(k => kind[k] !== WATER || !!wall[k], () => true, OPEN_M), open = spread(k => offLand[k] === Infinity, k => kind[k] === WATER && !wall[k], Infinity);
  const deep = spread(k => kind[k] === WATER, () => true, DEEP_M), inside = spread(k => open[k] < Infinity, k => kind[k] === LAND && !wall[k], IN_M);
  const seen = new Uint8Array(n), out: { at: P; m2: number }[] = [], takes = (k: number) => !seen[k] && kind[k] === LAND && inside[k] < Infinity && deep[k] === Infinity;
  for (let k = 0; k < n; k++) {
    if (!takes(k)) continue;
    const place = [k];
    seen[k] = 1;
    for (let q = 0; q < place.length; q++) for (const o of sides(place[q])) if (takes(o)) { seen[o] = 1; place.push(o); }
    const mean = (f: (c: number) => number) => (place.reduce((a, c) => a + f(c), 0) / place.length + 0.5) * RES_M, at: P = [x0 + mean(c => c % w), y0 + mean(c => Math.floor(c / w))];
    if (place.length >= LEAST && near(at)) out.push({ at, m2: +(place.length * RES_M * RES_M).toFixed(2) });
  }
  return out;
}
