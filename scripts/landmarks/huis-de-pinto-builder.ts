/**
 * Huis De Pinto, Sint Antoniesbreestraat 69 (1605, front of about 1680), BAG 0363100012182911.
 *
 * The front is read from Gemeente Amsterdam panorama b_20250108_1349_Track02_Sphere_00042 (CC BY 4.0), straightened on the BAG front line
 * and checked on _00041 and _00043. The cornice stands forward, so its height is worked back from the camera's distance. Roofs are the
 * 3DBAG (CC BY 4.0) ridges and eaves redrawn as plain solids: a hipped one behind the front, two gabled wings and a flat room in the yard.
 *
 * Native frame: x east, z south, y up from the pavement; `t` runs from the viewer's left (north).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const PLASTER: Col = 'ochre', TRIM: Col = 'stone', FRAME: Col = 'white', IRON: Col = 'copper', DOOR: Col = 'green', GILT: Col = 'gold', SIDE: Col = 'brick', SLATE: Col = 'slate', TILE: Col = 'red';
const NORTH: P2 = [-11.0, -3.16], SOUTH: P2 = [-8.432, 8.896];
const FOOT = -0.3, NECK = 9.85, CORNICE = 10.5, PARAPET = 11.6, W = 1.3;

export function buildHuisDePinto(b: BuildingTools) { front(new Front(b, NORTH, SOUTH)); roofs(b); }

/** A round iron bar bent through the given points, `o` in front of the wall. */
const bent = (f: Front, pts: P2[], o: number, closed = false) => f.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([t, y]) => new T.Vector3(t, y, o)), closed), pts.length * 3, 0.024, 4, closed), IRON);
/** The basket of iron scrolls before the lower half of a ground-floor window. */
function scrolls(f: Front, t: number) {
  const ring = (dt: number, y: number, rx: number, ry: number, o: number) => bent(f, Array.from({length: 8}, (_, k) => [t + dt + rx * Math.cos(k * Math.PI / 4), y + ry * Math.sin(k * Math.PI / 4)] as P2), o, true);
  for (const s of [-1, 1]) {
    const o = s < 0 ? 0.16 : 0.21;
    ring(s * 0.31, 1.77, 0.33, 0.34, o); ring(s * 0.36, 1.22, 0.28, 0.24, o); ring(s * 0.16, 1.0, 0.15, 0.13, o); ring(s * 0.42, 0.97, 0.13, 0.11, o);
    bent(f, [[t + s * 0.06, 2.1], [t + s * 0.2, 1.85], [t - s * 0.04, 1.5], [t - s * 0.26, 1.15], [t - s * 0.5, 0.88]], o + 0.02);
    f.box(t + s * 0.56 - 0.02, t + s * 0.56 + 0.02, 1.4, 1.46, 0, 0.2, IRON); f.box(t + s * 0.4 - 0.02, t + s * 0.4 + 0.02, 0.95, 1.0, 0, 0.2, IRON);
  }
}
/** A cross window of two sashes with small panes; `rail` splits it at the crossbar. */
function sash(f: Front, h: Hole, rows: number[], rail?: number) {
  f.glaze(h, {frame: FRAME, depth: 0.24, lights: 2, transoms: rail ? [rail] : [], bar: 0.13, rail: true});
  const bands = rail ? [[h.y0 + 0.13, rail - 0.06], [rail + 0.06, h.y1 - 0.13]] : [[h.y0 + 0.13, h.y1 - 0.13]], half = h.w / 2;
  bands.forEach(([y0, y1], i) => { for (let k = 1; k < rows[i]; k++) { const y = y0 + (y1 - y0) * k / rows[i]; f.face(rect(h.t - half + 0.13, h.t + half - 0.13, y - 0.014, y + 0.014), [], -0.2, FRAME); } });
  for (const s of [-1, 1]) for (const k of [1, 2]) { const t = h.t + s * (0.065 + (half - 0.195) * k / 3); f.face(rect(t - 0.014, t + 0.014, h.y0 + 0.13, h.y1 - 0.13), [], -0.205, FRAME); }
}

function front(f: Front) {
  const L = f.len, PW = 0.64, step = (L - PW) / 5, piers = Array.from({length: 6}, (_, k) => PW / 2 + k * step), bays = piers.slice(0, 5).map(t => t + step / 2), DOOR_T = bays[2];
  const win = (t: number, y0: number, y1: number, w = W): Hole => ({t, w, y0, y1});
  const low = bays.map((t, i) => i === 2 ? win(t, 2.55, 3.62) : win(t, 0.82, 3.62)), mid = bays.map(t => win(t, 5.02, 6.86)), top = bays.map(t => win(t, 8.0, 9.3)), door = win(DOOR_T, 0.06, 1.98, 1.1);
  const panels = [...bays.map(t => win(t, 3.98, 4.8, 1.16)), ...bays.map(t => win(t, 7.12, 7.8, 1.16))], pierced = [1, 3].map(i => win(bays[i], 10.72, 11.26, 1.36));
  slabWall(f, rect(0, L, FOOT, PARAPET), [...low, ...mid, ...top, door], PLASTER, 0.26);
  low.forEach((h, i) => { sash(f, h, i === 2 ? [3] : [4, 4], i === 2 ? undefined : 2.22); if (i !== 2) scrolls(f, h.t); });
  for (const h of mid) sash(f, h, [3, 2], 6.0);
  for (const h of top) sash(f, h, [4]);
  // every window sits in a raised plaster frame with a small cornice over it and a sill under it
  for (const h of [...low, ...mid, ...top]) {
    f.surround(h, TRIM, 0.1, 0.05); f.box(h.t - 0.8, h.t + 0.8, h.y1 + 0.1, h.y1 + 0.17, 0, 0.13, TRIM); f.box(h.t - 0.76, h.t + 0.76, h.y1 + 0.17, h.y1 + 0.22, 0, 0.17, TRIM);
    if (h !== low[2]) f.box(h.t - 0.78, h.t + 0.78, h.y0 - 0.1, h.y0, 0, 0.13, TRIM);
  }
  for (const p of panels) f.surround({...p}, TRIM, 0.05, 0.05);
  // pilasters: a foot, a shaft, a necking and a spreading capital
  for (const t of piers) {
    const a = t - PW / 2, e = t + PW / 2;
    f.box(a - 0.05, e + 0.05, FOOT, 0.42, 0, 0.3, PLASTER); f.box(a, e, 0.42, NECK, 0, 0.24, PLASTER);
    for (const y of [NECK - 0.3, NECK - 0.14]) f.box(a - 0.03, e + 0.03, y, y + 0.05, 0, 0.28, TRIM);
  }
  // cornice: one moulding along the wall, and a deeper one breaking forward over each pilaster
  const profile = (k: number, d: number): P2[] => [[0, NECK], [d + 0.06, NECK], [d + 0.1 * k, NECK + 0.16], [d + 0.24 * k, NECK + 0.3], [d + 0.3 * k, NECK + 0.32], [d + 0.44 * k, NECK + 0.5], [d + 0.46 * k, CORNICE], [0, CORNICE + 0.04]];
  f.run(profile(0.85, 0.02), 0, L, TRIM);
  for (const t of piers) { const at = profile(1, 0.24).map(([o, y]) => [o, y + 0.012] as P2), end = (s: number) => t + s * (PW / 2 + 0.05); f.run(at, end(-1), end(1), TRIM); solid(f, end(-1) - 0.14, end(1) + 0.14, NECK + 0.34, CORNICE + 0.03, 0.02, 0.66, TRIM); }
  // attic parapet: posts over the pilasters, a coping, and gilded letters-and-scrolls in the second and fourth bay
  f.box(0, L, PARAPET - 0.14, PARAPET, 0, 0.12, TRIM); solid(f, 0, L, PARAPET, PARAPET + 0.05, -0.42, 0.15, TRIM);
  for (const t of piers) { const a = Math.max(-0.02, t - PW / 2), e = Math.min(L + 0.02, t + PW / 2); f.box(a, e, CORNICE + 0.05, PARAPET - 0.02, 0, 0.16, PLASTER); solid(f, a, e, PARAPET + 0.05, PARAPET + 0.32, -0.4, 0.16, PLASTER); solid(f, a - 0.04, e + 0.04, PARAPET + 0.32, PARAPET + 0.42, -0.45, 0.22, TRIM); }
  for (const h of pierced) {
    f.surround(h, TRIM, 0.07, 0.07);
    for (let k = 0; k < 6; k++) { const c = h.t - 0.56 + k * 0.224; f.put(new T.TorusGeometry(0.13, 0.035, 4, 9).translate(c, 10.99, 0.05), GILT); f.box(c - 0.03, c + 0.03, 10.74, 11.24, 0, 0.06, GILT); }
  }
  // doorway: a plain plaster frame under a flat hood, two leaves, one low step
  f.box(DOOR_T - 0.78, DOOR_T - 0.55, 0, 2.12, 0, 0.14, TRIM); f.box(DOOR_T + 0.55, DOOR_T + 0.78, 0, 2.12, 0, 0.14, TRIM); f.box(DOOR_T - 0.55, DOOR_T + 0.55, 1.98, 2.12, 0, 0.14, TRIM);
  f.box(DOOR_T - 0.82, DOOR_T + 0.82, 2.12, 2.26, 0, 0.2, TRIM); f.box(DOOR_T - 0.9, DOOR_T + 0.9, 2.26, 2.38, 0, 0.3, TRIM);
  f.face(rect(DOOR_T - 0.55, DOOR_T + 0.55, 0.06, 1.98), [], -0.2, DOOR); f.box(DOOR_T - 0.02, DOOR_T + 0.02, 0.06, 1.98, -0.2, -0.16, DOOR);
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.22, 0.8], [0.95, 1.8]]) f.box(DOOR_T + s * 0.28 - 0.17, DOOR_T + s * 0.28 + 0.17, y0, y1, -0.2, -0.16, DOOR);
  f.disc(DOOR_T + 0.06, 1.08, 0.035, -0.14, GILT, 8); solid(f, DOOR_T - 0.8, DOOR_T + 0.8, -0.25, 0.05, 0.02, 0.5, SLATE);
  // notice case, bronze plate, and the hanging board on its bracket
  f.box(DOOR_T + 1.04, DOOR_T + 1.52, 1.02, 1.72, 0.24, 0.32, IRON); f.box(DOOR_T + 1.09, DOOR_T + 1.47, 1.07, 1.67, 0.32, 0.335, TRIM);
  f.box(DOOR_T - 1.3, DOOR_T - 0.92, 1.74, 2.04, 0.24, 0.29, SIDE);
  const s0 = DOOR_T - 1.1; solid(f, s0 - 0.025, s0 + 0.025, 3.2, 3.75, 0.24, 0.3, IRON); solid(f, s0 - 0.02, s0 + 0.02, 3.62, 3.66, 0.3, 1.9, IRON); solid(f, s0 - 0.04, s0 + 0.04, 3.22, 3.54, 0.42, 1.86, DOOR);
  for (const o of [0.6, 1.7]) solid(f, s0 - 0.012, s0 + 0.012, 3.54, 3.62, o - 0.012, o + 0.012, IRON);
  for (const s of [-1, 1]) { const side = new Front((f as unknown as {b: BuildingTools}).b, f.at(s0 + s * 0.04, s < 0 ? 0.42 : 1.86), f.at(s0 + s * 0.04, s < 0 ? 1.86 : 0.42)); letters(side, 'HUIS DE PINTO', 0.72, 3.31, 0.14, 1.24, -0.01, 0.02, GILT); }
}

function roofs(b: BuildingTools) {
  const up = ([x, z]: P2, y: number): P3 => [x, y, z];
  /** Walls to `eave`, a ridge from over side d-a to over side b-c; `hips` pulls it in, otherwise the ends are gables. */
  const block = (c: P2[], eave: number, [r0, r1]: [P2, P2], top: number, tiles: [Col, Col], hips: boolean) => {
    const lo = c.map(p => up(p, FOOT)), hi = c.map(p => up(p, eave)), A = up(r0, top), B = up(r1, top), end = hips ? tiles[0] : SIDE;
    hull(b, [[lo, SIDE], ...lo.map((_, i) => { const j = (i + 1) % 4; return [[lo[i], lo[j], hi[j], hi[i]], SIDE] as [P3[], Col]; }), [[hi[0], hi[1], B, A], tiles[0]], [[hi[1], hi[2], B], end], [[hi[2], hi[3], A, B], tiles[1]], [[hi[3], hi[0], A], end]]);
  };
  const f = new Front(b, NORTH, SOUTH), A = f.at(0, -0.3), B = f.at(f.len, -0.3);
  block([A, B, [-2.95, 7.1], [-5.45, -4.63]], 10.6, [[-6.35, -0.6], [-5.3, 4.1]], 15.5, [SLATE, SLATE], true);
  block([[-3.4, 7.21], [7.25, 3.62], [5.3, -3.1], [-5.6, 0.44]], 9.5, [[-5.6, 4.1], [6.27, 0.26]], 15.2, [TILE, SLATE], false);
  block([[-5.0, 0.2], [2.4, -2.3], [1.14, -6.42], [-5.0, -4.75]], 9.35, [[-5.0, -2.05], [1.77, -4.36]], 12.3, [SLATE, TILE], false);
  const yard: P2[] = [[5.72, -1.37], [10.73, -2.88], [9.35, -7.39], [8.97, -7.27], [8.35, -9.14], [6.14, -8.44], [7.59, -3.84], [5.32, -3.12]];
  b.add(new T.ExtrudeGeometry(new T.Shape(yard.map(([x, z]) => new T.Vector2(x, -z))), {depth: 2.95 - FOOT, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, FOOT, 0), SIDE);
  // the small round-topped dormer that looks out over the parapet
  const t = 5.0, r = 0.62, o = -1.55, arch: P2[] = [[t - r, 11.4], [t + r, 11.4], ...Array.from({length: 9}, (_, k) => [t + r * Math.cos(k * Math.PI / 8), 11.95 + r * Math.sin(k * Math.PI / 8)] as P2)];
  f.slab(arch, o - 1.6, o, TRIM); f.put(new T.CylinderGeometry(0.36, 0.36, 0.05, 12).rotateX(Math.PI / 2).translate(t, 11.98, o + 0.02), 'glass');
}
