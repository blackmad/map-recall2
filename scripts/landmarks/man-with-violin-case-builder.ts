import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {memorialFrame} from './memorial-frame';

/**
 * De man met de vioolkist (The Blue Violin Player, 1982, maker unknown; Tweede Marnixplantsoen, OSM node 5949735385): a blue lacquered steel
 * coat with nobody in it, running for tram 10, a violin case in its right hand and its left lifting a hat over the empty collar.
 * David's ride note bcabc93e. Shape from Wikimedia Commons "Tweede Marnixplantsoen, De blauwe vioolspeler foto 1" (Alf van Beem, public domain).
 * Place and size from six street panoramas of 2020 to 2025 (bearings meet within 7 cm, 2 m south of the OSM node): 1.42 m from plinth to hat,
 * leaning forward about 0.5 m over its one standing foot. It runs south-east, towards the Marnixstraat.
 * Local frame: +z is the way it runs, +x its left.
 */
const FACING = 145;
type P3 = [number, number, number];
/** One cross-section of a tube: its middle, half width, half depth. */
type Ring = [c: P3, side: number, deep: number];

/** A bent tube through its rings, lying square to the path; `side` runs along `across`. Open ends are closed flat unless `open`. */
function tube(rings: Ring[], across: P3, seg: number, open = false): T.BufferGeometry {
  const at = rings.map(([c]) => new T.Vector3(...c)), pts: number[] = [], idx: number[] = [];
  rings.forEach(([, side, deep], i) => {
    const dir = at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize(), v = new T.Vector3().crossVectors(new T.Vector3(...across), dir).normalize(), u = new T.Vector3().crossVectors(dir, v);
    for (let k = 0; k < seg; k++) { const a = 2 * Math.PI * k / seg, p = at[i].clone().addScaledVector(u, side * Math.cos(a)).addScaledVector(v, deep * Math.sin(a)); pts.push(p.x, p.y, p.z); }
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(a, b + seg, b, a, a + seg, b + seg); }
  if (!open) for (const [i, up] of [[0, false], [rings.length - 1, true]] as const) { const m = pts.length / 3; pts.push(...rings[i][0]); for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(...(up ? [m, b, a] : [m, a, b])); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals();
  f.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(f.getAttribute('position').count * 2), 2)); return f;
}

export function buildManWithViolinCase(_w: number, _d: number, b: BuildingTools) {
  const {put, box} = memorialFrame(b, FACING), BLUE = 'bronze' as const, SHADE = 'dark' as const, X: P3 = [1, 0, 0];
  const add = (g: T.BufferGeometry, c: typeof BLUE | typeof SHADE) => put(g, 0, 0, 0, c);
  // a low brown-red plinth, deep enough for the game's lower lawn (stage-model-bases.ts)
  box(0, -0.6, 0.04, 0.6, 0.68, 0.5, 'stone');
  // the standing leg, and the other thrown back with its sole to the rear
  add(tube([[[0.03, 0.12, 0.0], 0.065, 0.075], [[0.03, 0.17, 0.0], 0.075, 0.085], [[0.03, 0.34, -0.03], 0.06, 0.075], [[0.02, 0.5, 0.03], 0.075, 0.085]], X, 10), BLUE);
  add(tube([[[0.03, 0.11, -0.08], 0.04, 0.035], [[0.03, 0.1, 0.04], 0.05, 0.03], [[0.03, 0.09, 0.13], 0.035, 0.02]], X, 8), BLUE);
  add(tube([[[-0.08, 0.52, -0.02], 0.08, 0.09], [[-0.1, 0.4, -0.2], 0.07, 0.075], [[-0.11, 0.38, -0.36], 0.085, 0.085]], X, 10), BLUE);
  add(tube([[[-0.11, 0.43, -0.37], 0.045, 0.045], [[-0.11, 0.33, -0.395], 0.05, 0.035], [[-0.11, 0.23, -0.38], 0.035, 0.022]], X, 8), BLUE);
  // the coat: hem, hips, waist, chest, shoulders, leaning into the run; its skirt blows back
  const coat: Ring[] = [[[0, 0.26, -0.06], 0.185, 0.17], [[0, 0.45, -0.01], 0.175, 0.15], [[0, 0.68, 0.07], 0.16, 0.125], [[0, 0.88, 0.16], 0.155, 0.115], [[0, 1.02, 0.235], 0.165, 0.11], [[0, 1.1, 0.28], 0.13, 0.085], [[0, 1.13, 0.295], 0.075, 0.06]];
  add(tube(coat, X, 18), BLUE);
  /** A point on the coat's front, `t` to its left, at ring position `s` (0 the hem). */
  const front = (s: number, t: number, out = 0.004): P3 => {
    const i = Math.min(coat.length - 2, Math.floor(s)), f = s - i, [p, q] = [coat[i], coat[i + 1]], m = (a: number, c: number) => a + (c - a) * f, side = m(p[1], q[1]), deep = m(p[2], q[2]), d = Math.sqrt(Math.max(0, 1 - (t / side) ** 2)) * deep + out;
    const y = m(p[0][1], q[0][1]), z = m(p[0][2], q[0][2]), l = Math.hypot(coat[4][0][1] - coat[0][0][1], coat[4][0][2] - coat[0][0][2]), ny = -(coat[4][0][2] - coat[0][0][2]) / l, nz = (coat[4][0][1] - coat[0][0][1]) / l;
    return [t, y + ny * d, z + nz * d];
  };
  const strip = (line: P3[], w: number, c: typeof BLUE | typeof SHADE, deep = 0.004) => add(tube(line.map(p => [p, w, deep] as Ring), X, 6), c);
  // the closing edge, the lapels, four buttons and the pocket flaps
  strip([0, 1, 2, 3, 3.7].map(s => front(s, 0.012)), 0.006, SHADE, 0.006);
  for (const [t, u] of [[-0.05, -0.09], [0.06, 0.1]]) strip([front(3.2, 0.012, 0.008), front(4, t, 0.012), front(4.8, u * 0.8, 0.012)], 0.03, BLUE, 0.008);
  for (const s of [2.25, 2.8]) for (const t of [-0.012, 0.05]) { const p = front(s, t, 0.008), g = new T.CylinderGeometry(0.013, 0.013, 0.014, 8); g.rotateX(Math.PI / 2 - 0.35); g.translate(...p); add(g, BLUE); }
  for (const s of [-1, 1]) strip([front(1.55, s * 0.075, 0.008), front(1.75, s * 0.13, 0.01)], 0.02, BLUE, 0.008);
  // the turned-up collar, open: nobody inside
  const collar: Ring[] = [[[0, 1.09, 0.28], 0.085, 0.07], [[0, 1.15, 0.29], 0.09, 0.08], [[0, 1.215, 0.3], 0.115, 0.1]];
  add(tube(collar, X, 14, true), BLUE); { const g = tube(collar.map(([c, s, d]) => [c, s - 0.006, d - 0.006] as Ring), X, 14, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, v[0], v[1], v[2]); } g.computeVertexNormals(); add(g, SHADE); }
  { const g = new T.CircleGeometry(0.075, 12); g.rotateX(-Math.PI / 2); g.translate(0, 1.135, 0.295); add(g, SHADE); }
  // right arm down to the violin case, left arm up to the hat; an open cuff and a gloved hand on each
  const arm = (path: Ring[]) => add(tube(path, X, 10), BLUE), hand = (a: P3, c: P3) => add(tube([[a, 0.026, 0.022], [[(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], 0.034, 0.026], [c, 0.022, 0.018]], X, 8), SHADE);
  arm([[[-0.13, 1.03, 0.24], 0.05, 0.05], [[-0.185, 0.97, 0.22], 0.062, 0.062], [[-0.25, 0.8, 0.13], 0.052, 0.054], [[-0.27, 0.68, 0.13], 0.05, 0.05], [[-0.28, 0.585, 0.15], 0.055, 0.055]]);
  hand([-0.28, 0.59, 0.15], [-0.282, 0.5, 0.155]);
  arm([[[0.13, 1.03, 0.25], 0.05, 0.05], [[0.2, 1.0, 0.28], 0.06, 0.06], [[0.29, 0.98, 0.37], 0.054, 0.056], [[0.3, 1.05, 0.44], 0.05, 0.05], [[0.25, 1.13, 0.46], 0.054, 0.054]]);
  hand([0.25, 1.12, 0.46], [0.16, 1.235, 0.455]);
  // the violin case: round at the back, slim at the neck, a little nose-down
  add(tube([[[-0.285, 0.5, -0.17], 0.045, 0.05], [[-0.285, 0.5, -0.15], 0.056, 0.092], [[-0.285, 0.49, -0.06], 0.06, 0.1], [[-0.285, 0.475, 0.03], 0.058, 0.082], [[-0.285, 0.455, 0.13], 0.056, 0.076], [[-0.285, 0.43, 0.24], 0.05, 0.056], [[-0.285, 0.4, 0.4], 0.045, 0.045], [[-0.285, 0.397, 0.42], 0.036, 0.036]], X, 12), BLUE);
  // the hat, tipped forward over the collar
  const hat = (g: T.BufferGeometry, c: typeof BLUE | typeof SHADE, y: number) => { g.translate(0, y, 0); g.rotateX(0.12); g.rotateZ(-0.3); g.translate(0.02, 1.27, 0.42); add(g, c); };
  const ring = (r: number, s: number, y: number, w: number): Ring => [[0, y, 0], r * s, r * w];
  hat(tube([ring(0.14, 1, -0.006, 1.12), ring(0.145, 1, 0.004, 1.12), ring(0.08, 1, 0.012, 1.15)], X, 18), BLUE, 0);
  hat(tube([ring(0.076, 1, 0.005, 1.15), ring(0.074, 1, 0.03, 1.15), ring(0.066, 1, 0.09, 1.15), ring(0.05, 1, 0.1, 1.2)], X, 14), BLUE, 0);
  hat(tube([ring(0.079, 1, 0.012, 1.15), ring(0.0775, 1, 0.034, 1.15)], X, 14), SHADE, 0);
}
