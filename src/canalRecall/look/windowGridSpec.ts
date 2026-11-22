/**
 * A measured shader window grid (lane large-ordinary-20261122): the window size, spacing and storey heights of one
 * building's unphotographed-from-the-kit walls, read by eye off a rectified panorama crop, so the city look's shader
 * grid (windowGridGlsl.ts: one 0.44 x 0.5 window per 3.0 m bay and 3.2 m storey everywhere) draws that building's own
 * rhythm: a 1966 office's 1.8 m bays of tall windows, a 1976 slab's ribbon bands, a car park's blank ground.
 *
 * The shape borrows the measured-openings language of the canal-house line (houseLine/openingGrid.ts `OpeningGrid` on
 * the belt-review branch, 2026-11-22: `storeyM` ground storey first, a `default` window look `w`/`h`/`sill` in metres
 * over the storey's floor, `panes` as cols x rows, `by: 'pixel' | 'eye'`), copied rather than imported because that
 * branch is unmerged. What differs: a large wall is a repeating pitch (`bayM`), not a list of bay shares, and the
 * ground storey is one row look or `blank`.
 *
 * Three consumers draw the same numbers: the ride's slot shader (cityLook.ts, CITY_GRID_SPEC: four flat per-vertex
 * vec4s from `packWindowGrid`), the building-page galleries (galleryWindowGrid.ts, per-material uniforms) and the Node
 * GLB rasteriser (glbRaster/windowGrid.ts, a baked tile from `sampleWindowGrid`). Absent: nothing changes.
 */

/** One row's window, metres as photographed: width and height over the frame, sill over the storey's floor. */
export interface ShaderGridLook {
  w: number;
  h: number;
  sill: number;
  /** Lights: `cols` x `rows` (mullions and transoms 5 cm wide). Absent: one light. */
  panes?: { cols: number; rows: number };
}

/**
 * A grid in metres (the drawn form; a large intent states it in shares, buildingRecipe/otherWallsGrid.ts, and the fit
 * turns it into metres on the 3DBAG shell's storey height).
 */
export interface ShaderWindowGrid {
  /** Window axis pitch (m). */
  bayM: number;
  /** Floor-to-floor heights (m): the ground storey (pavement to first floor), then the upper storey (repeats). One value: both. */
  storeyM: number[];
  /** Window rows drawn, the ground row included (the top of a slab is often a blind parapet or plant storey). Absent: all that fit. */
  rows?: number;
  /** The upper storeys' window. */
  default: ShaderGridLook;
  /** The ground storey's window, or `blank` (a closed plinth, a car-park base). Absent: the upper window. */
  ground?: ShaderGridLook | 'blank';
  /** Frame paint (#rrggbb). Absent: the stock pale frame. */
  frame?: string;
}

/** Frame width (m) round the glass; mullion and transom width (m). */
export const GRID_SPEC_FRAME_M = 0.07;
export const GRID_SPEC_BAR_M = 0.05;
/** The stock frame (windowGridGlsl.ts) as sRGB 0..1. */
export const GRID_STOCK_FRAME: readonly [number, number, number] = [0.86, 0.85, 0.82];
/** Glass gradient ends (windowGridGlsl.ts), sRGB 0..1: the sill end and the head end. */
export const GRID_GLASS_LOW: readonly [number, number, number] = [0.17, 0.21, 0.25];
export const GRID_GLASS_HIGH: readonly [number, number, number] = [0.33, 0.39, 0.44];

/**
 * The packed form (the GLB material extra `windowGridSpec`, and the ride's four per-vertex vec4s):
 *   a: bay, ground storey, upper storey, rows (0: unlimited)
 *   b: upper window w, h, sill, panes (cols + 16 rows)
 *   c: ground window w, h, sill, panes (w 0: blank)
 *   d: frame r, g, b (0..1 sRGB), frame width (m)
 */
export type PackedWindowGrid = { a: [number, number, number, number]; b: [number, number, number, number]; c: [number, number, number, number]; d: [number, number, number, number] };

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const hex01 = (h: string): [number, number, number] => [0, 2, 4].map(i => r3(parseInt(h.slice(1 + i, 3 + i), 16) / 255)) as [number, number, number];
const panesCode = (l: ShaderGridLook) => (l.panes ? l.panes.cols + 16 * l.panes.rows : 1 + 16);

/** The packed form of a valid grid (rounded to millimetres, so the GLB extra is stable). */
export function packWindowGrid(g: ShaderWindowGrid): PackedWindowGrid {
  const ground = g.storeyM[0], upper = g.storeyM[g.storeyM.length - 1], gl = g.ground === 'blank' ? null : g.ground ?? g.default, f = g.frame ? hex01(g.frame) : GRID_STOCK_FRAME;
  return {
    a: [r3(g.bayM), r3(ground), r3(upper), g.rows ?? 0],
    b: [r3(g.default.w), r3(g.default.h), r3(g.default.sill), panesCode(g.default)],
    c: gl ? [r3(gl.w), r3(gl.h), r3(gl.sill), panesCode(gl)] : [0, 0, 0, 17],
    d: [f[0], f[1], f[2], GRID_SPEC_FRAME_M],
  };
}

/** A packed grid read back from a GLB extra (null when it is not one). */
export function readPackedWindowGrid(v: unknown): PackedWindowGrid | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>, vec = (x: unknown) => Array.isArray(x) && x.length === 4 && x.every(n => typeof n === 'number' && Number.isFinite(n));
  if (!vec(o.a) || !vec(o.b) || !vec(o.c) || !vec(o.d)) return null;
  const p = o as unknown as PackedWindowGrid;
  return p.a[0] > 0 && p.a[1] > 0 && p.a[2] > 0 ? p : null;
}

/** A stable short key of a packed grid (material names, bucket keys). */
export function packedGridKey(p: PackedWindowGrid): string {
  let h = 0x811c9dc5;
  const s = JSON.stringify(p);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** The grid this bearing takes: the entry whose bearings come within 30 degrees, else the first without bearings. */
export function gridForBearing<T extends { bearings?: number[] }>(grids: readonly T[], bearing: number): number {
  const off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  let best = -1, bestOff = 30.0001;
  grids.forEach((g, i) => { for (const b of g.bearings ?? []) { const o = off(b, bearing); if (o < bestOff) { best = i; bestOff = o; } } });
  return best >= 0 ? best : grids.findIndex(g => !g.bearings);
}

const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const box = (lo: number, hi: number, x: number, a: number) => smooth(lo - a, lo + a, x) * (1 - smooth(hi - a, hi + a, x));

/** Bars (mullions or transoms) inside a light run of `span` m split into `n` lights, at `x` m from its start. */
function bars(x: number, span: number, n: number, a: number): number {
  if (n <= 1) return 0;
  const pitch = span / n, t = x / pitch, j = Math.round(t);
  if (j < 1 || j > n - 1) return 0;
  return 1 - smooth(GRID_SPEC_BAR_M / 2 - a, GRID_SPEC_BAR_M / 2 + a, Math.abs(t - j) * pitch);
}

/**
 * The grid at wall point (mx, my) metres (u along, v up from the model's ground): `k` the window coverage 0..1 and its
 * sRGB colour. `aa` is the anti-alias half-width in metres. The CPU twin of the GLSL `cityWindowGridSpec` (tests and the
 * Node rasteriser); the far fade is left to the caller.
 */
export function sampleWindowGrid(p: PackedWindowGrid, mx: number, my: number, aa = 0.02): { k: number; colour: [number, number, number] } {
  const [bay, g, st, rows] = p.a;
  const groundRow = my < g, k = groundRow ? 0 : 1 + Math.floor((my - g) / st);
  const y = groundRow ? my : my - g - (k - 1) * st, win = groundRow ? p.c : p.b;
  const none = { k: 0, colour: [0, 0, 0] as [number, number, number] };
  if (my < 0 || (rows > 0 && k >= rows) || win[0] <= 0) return none;
  const [w, h, sill, code] = win, f = p.d[3];
  const x = (mx / bay - Math.floor(mx / bay) - 0.5) * bay;
  const ribbon = w >= bay - 1e-3;
  const ox = ribbon ? 1 : box(-w / 2, w / 2, x, aa), oy = box(sill, sill + h, y, aa);
  const gx = ribbon ? smooth(f / 2 - aa, f / 2 + aa, bay / 2 - Math.abs(x)) : box(-w / 2 + f, w / 2 - f, x, aa), gy = box(sill + f, sill + h - f, y, aa);
  const cols = code % 16, prow = Math.floor(code / 16), runW = ribbon ? bay : w;
  const bar = Math.max(bars(x + runW / 2, runW, cols, aa), bars(y - sill, h, prow, aa));
  const glass = gx * gy * (1 - bar), t = 0.3 + 0.5 * Math.min(1, Math.max(0, (y - sill) / h));
  const frame = [p.d[0], p.d[1], p.d[2]];
  const colour = [0, 1, 2].map(c => { const gc = GRID_GLASS_LOW[c] + (GRID_GLASS_HIGH[c] - GRID_GLASS_LOW[c]) * t; return frame[c] + (gc - frame[c]) * glass; }) as [number, number, number];
  return { k: ox * oy, colour };
}

const f1 = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/**
 * GLSL of the measured grid: `cityWindowGridSpec(m, A, B, C, D, c, mk)` with m the wall point in metres and A-D the
 * packed vec4s. Same arithmetic as `sampleWindowGrid`, plus the stock grid's far fade (cells under a pixel fade to wall).
 */
export const WINDOW_GRID_SPEC_GLSL = /* glsl */ `
float gsBox(float lo, float hi, float x, float a) { return smoothstep(lo - a, lo + a, x) * (1.0 - smoothstep(hi - a, hi + a, x)); }
float gsBars(float x, float span, float n, float a) {
  if (n < 1.5) return 0.0;
  float pitch = span / n, t = x / pitch, j = floor(t + 0.5);
  if (j < 0.5 || j > n - 0.5) return 0.0;
  return 1.0 - smoothstep(${f1(GRID_SPEC_BAR_M / 2)} - a, ${f1(GRID_SPEC_BAR_M / 2)} + a, abs(t - j) * pitch);
}
void cityWindowGridSpec(vec2 m, vec4 A, vec4 B, vec4 C, vec4 D, inout vec3 c, inout vec2 mk) {
  vec2 aw = max(fwidth(m), vec2(1e-4));
  float aa = 0.5 * max(aw.x, aw.y);
  float bay = A.x, g = A.y, st = A.z, rows = A.w;
  float groundRow = step(m.y, g);
  float k = groundRow > 0.5 ? 0.0 : 1.0 + floor((m.y - g) / st);
  float y = groundRow > 0.5 ? m.y : m.y - g - (k - 1.0) * st;
  vec4 win = groundRow > 0.5 ? C : B;
  float on = step(0.0, m.y) * step(1e-3, win.x) * (rows > 0.5 ? step(k + 0.5, rows) : 1.0);
  float w = win.x, h = win.y, sill = win.z, f = D.w;
  float x = (fract(m.x / bay) - 0.5) * bay;
  float ribbon = step(bay - 1e-3, w);
  float ox = ribbon > 0.5 ? 1.0 : gsBox(-w * 0.5, w * 0.5, x, aa), oy = gsBox(sill, sill + h, y, aa);
  float gx = ribbon > 0.5 ? smoothstep(f * 0.5 - aa, f * 0.5 + aa, bay * 0.5 - abs(x)) : gsBox(-w * 0.5 + f, w * 0.5 - f, x, aa);
  float gy = gsBox(sill + f, sill + h - f, y, aa);
  float cols = mod(win.w, 16.0), prow = floor(win.w / 16.0), runW = ribbon > 0.5 ? bay : w;
  float bar = max(gsBars(x + runW * 0.5, runW, cols, aa), gsBars(y - sill, h, prow, aa));
  float glass = gx * gy * (1.0 - bar);
  vec3 gc = mix(vec3(${GRID_GLASS_LOW.map(f1).join(', ')}), vec3(${GRID_GLASS_HIGH.map(f1).join(', ')}), 0.3 + 0.5 * clamp((y - sill) / h, 0.0, 1.0));
  vec3 win3 = mix(D.rgb, gc, glass);
  // far away the windows shrink under a pixel: fade the grid to the wall rather than shimmer (the stock grid's rule)
  float fade = 1.0 - smoothstep(0.08, 0.2, max(aw.x / bay, aw.y / st));
  float kk = ox * oy * on * fade;
  c = mix(c, win3, kk);
  mk.r *= 1.0 - kk;
  mk.g *= 1.0 - kk;
}`;
