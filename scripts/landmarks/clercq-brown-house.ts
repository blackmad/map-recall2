/**
 * De Clercqstraat's brown house (1901), modelled once by hand from its photo so that it can be copied along the row.
 *
 * Seven of the ten brick houses between the FEST corner (42-44) and Da Costakade are this design. It is geometry, not a
 * description: every size below was read off no. 38 (BAG 0363100012166409) on the rectified panorama
 * recording_2025-07-03_08-35-58_00458 (Gemeente Amsterdam, CC BY 4.0; 50 px per metre; the pavement at the foot of the
 * pui is y = 0). Another house of the design is another call of `drawBrownHouse` with its own `HouseFrame`.
 *
 * House frame: t along the front from the viewer's left (0..6.0 m), y up from the pavement, o out of the wall (into the house
 * is negative).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {declareRetailBay, type P2} from './hand-block-kit';
import source from './clercq-38-footprints.json';

type Col = Parameters<BuildingTools['add']>[1];
/** Where a copy stands: the front's left foot and right foot (native x, z), seen from the street. */
export type HouseFrame = {a: P2; b: P2};

const C = {
  brick: 'brick', arch: 'greyBrick', cornice: 'white', frame: 'frame', sash: 'green', glass: 'glass', iron: 'dark',
  stone: 'stone', slate: 'slate', coping: 'concrete', lining: 'voidLining',
} as const satisfies Record<string, Col>;

export const WIDTH = 6;
/** Eaves line, mansard top and the depth over which the mansard leans back. */
const EAVES = 14.2, ROOF = 16.2, LEAN = 0.95;
/** Foot of the brick: the pui's white fascia is below it. */
const PUI = 4.05;
const GABLE = {t0: 1.58, t1: 3.98, shoulder: 16.52, n0: 2.06, n1: 3.52, top: 17.18};
/** Window centres and widths: left, middle (balcony doors), right. */
const AXES = {left: {t: 0.99, w: 1.18}, mid: {t: 2.74, w: 1.16}, right: {t: 4.5, w: 1.18}};
/** Per upper storey: sill, head of the frame, crown of the opening, foot of the balcony door, top of the slab. */
const STOREYS = [
  {sill: 4.48, head: 6.6, crown: 6.85, door: 4.08, slab: 4.0},
  {sill: 7.65, head: 9.75, crown: 10.01, door: 7.25, slab: 7.25},
  {sill: 10.82, head: 12.9, crown: 13.16, door: 10.48, slab: 10.48},
];
const SHOP = {t0: 0.3, t1: 4.0, y0: 0.15, y1: 2.65}, DOOR = {t0: 4.3, t1: 5.2, y1: 2.65};

type Pt = [number, number];

/** Points of a segmental arch from its left spring to its right spring, by way of the crown. */
export function archPoints(t: number, w: number, spring: number, crown: number, seg = 10): Pt[] {
  const h = crown - spring, r = (w * w / 4 + h * h) / (2 * h), cy = crown - r, a = Math.asin(Math.min(1, w / 2 / r));
  const half = h > w / 2 ? Math.PI - a : a;
  return Array.from({length: seg + 1}, (_, k) => {
    const g = -half + 2 * half * k / seg;
    return [t + r * Math.sin(g), cy + r * Math.cos(g)] as Pt;
  });
}

class Pen {
  private readonly m: T.Matrix4;
  constructor(private readonly b: BuildingTools, readonly f: HouseFrame) {
    const len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / len, tz = (f.b[1] - f.a[1]) / len;
    this.m = new T.Matrix4().makeBasis(new T.Vector3(tx, 0, tz), new T.Vector3(0, 1, 0), new T.Vector3(-tz, 0, tx)).setPosition(f.a[0], 0, f.a[1]);
  }
  put(g: T.BufferGeometry, c: Col) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    n.applyMatrix4(this.m);
    this.b.add(n, c);
  }
  /** A box between two corners (t, y, o). */
  box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    this.put(new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), c);
  }
  /** A flat polygon (t, y) with holes, facing the street at depth o. */
  face(ring: Pt[], holes: Pt[][], o: number, c: Col) {
    const s = new T.Shape(ring.map(p => new T.Vector2(...p)));
    s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p))));
    this.put(new T.ShapeGeometry(s).translate(0, 0, o), c);
  }
  /** A flat polygon (t, y) given thickness from o0 out to o1. */
  slab(ring: Pt[], o0: number, o1: number, c: Col, holes: Pt[][] = []) {
    const s = new T.Shape(ring.map(p => new T.Vector2(...p)));
    s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p))));
    this.put(new T.ExtrudeGeometry(s, {depth: o1 - o0, bevelEnabled: false}).translate(0, 0, o0), c);
  }
  /** A profile (o, y) run along the front from t0 to t1. */
  run(profile: Pt[], t0: number, t1: number, c: Col) {
    const s = new T.Shape(profile.map(p => new T.Vector2(...p)));
    const g = new T.ExtrudeGeometry(s, {depth: t1 - t0, bevelEnabled: false});
    // (x, y, z) = (o, y, along) -> (t, y, o), keeping the winding: t runs against the extrusion
    this.put(g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0)).setPosition(t1, 0, 0)), c);
  }
  tris(pts: [number, number, number][], c: Col) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    g.computeVertexNormals();
    this.put(g, c);
  }
  quad(p: [number, number, number], q: [number, number, number], r: [number, number, number], s: [number, number, number], c: Col) {
    this.tris([p, q, r, p, r, s], c);
  }
}

const rect = (t0: number, t1: number, y0: number, y1: number): Pt[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
/** An opening's outline: a rectangle under an arch. */
const opening = (t: number, w: number, y0: number, spring: number, crown: number): Pt[] =>
  [[t - w / 2, y0], [t + w / 2, y0], ...archPoints(t, w, spring, crown).reverse()];

/** The opening's cheeks and soffit, from the wall face back to `depth`. */
function reveal(p: Pen, ring: Pt[], depth: number, c: Col) {
  ring.forEach((q, i) => {
    const r = ring[(i + 1) % ring.length];
    p.quad([q[0], q[1], 0], [q[0], q[1], -depth], [r[0], r[1], -depth], [r[0], r[1], 0], c);
  });
}

/** The brick arch over an opening: one clean band, a shade darker than the wall and just proud of it. (Separate voussoirs read as eyelashes
 *  in the game frame of 2026-12-22, and David asked for a Lego-game look: chunky and clean, not photoreal.) */
function archRing(p: Pen, t: number, w: number, spring: number, crown: number, th: number, n: number) {
  const inner = archPoints(t, w, spring, crown, n), h = crown - spring, r = (w * w / 4 + h * h) / (2 * h), cy = crown - r;
  const out = inner.map(([x, y]) => { const k = (r + th) / r; return [t + (x - t) * k, cy + (y - cy) * k] as Pt; });
  p.slab([...inner, ...out.reverse()], -0.01, 0.04, C.arch);
}

/** A sash window: cream frame, dark green sashes with the transom a third down, a low cream safety rail, a stone sill. */
function sash(p: Pen, t: number, w: number, s: {sill: number; head: number; crown: number}) {
  const a = t - w / 2, z = t + w / 2, tr = s.head - 0.66, d = 0.1;
  p.slab(rect(a, z, s.sill, s.head), -d - 0.12, -d, C.frame, [rect(a + 0.07, z - 0.07, s.sill + 0.07, s.head - 0.07)]);
  p.slab(rect(a + 0.07, z - 0.07, tr - 0.05, s.head - 0.07), -d - 0.12, -d - 0.04, C.sash, [rect(a + 0.12, z - 0.12, tr + 0.04, s.head - 0.12)]);
  p.slab(rect(a + 0.07, z - 0.07, s.sill + 0.07, tr - 0.05), -d - 0.14, -d - 0.07, C.sash, [rect(a + 0.12, z - 0.12, s.sill + 0.15, tr - 0.1)]);
  p.face(rect(a + 0.06, z - 0.06, s.sill + 0.06, s.head - 0.06), [], -d - 0.115, C.glass);
  p.box(a + 0.02, z - 0.02, s.sill + 0.26, s.sill + 0.3, -d, -d + 0.04, C.frame);
  p.box(a - 0.06, z + 0.06, s.sill - 0.13, s.sill, -d, 0.07, C.stone);
}

/** The balcony doors: a cream frame round green double doors, the transom level with the windows'. */
function balconyDoors(p: Pen, t: number, w: number, s: {door: number; head: number}) {
  const a = t - w / 2, z = t + w / 2, tr = s.head - 0.7, d = 0.1;
  p.slab(rect(a, z, s.door, s.head), -d - 0.12, -d, C.frame, [rect(a + 0.07, z - 0.07, s.door + 0.04, s.head - 0.07)]);
  p.slab(rect(a + 0.07, z - 0.07, tr - 0.05, s.head - 0.07), -d - 0.12, -d - 0.04, C.sash, [rect(a + 0.12, z - 0.12, tr + 0.05, s.head - 0.12)]);
  for (const [l, r] of [[a + 0.07, t], [t, z - 0.07]] as Pt[]) {
    p.slab(rect(l, r, s.door + 0.04, tr - 0.05), -d - 0.14, -d - 0.05, C.sash, [rect(l + 0.09, r - 0.09, s.door + 0.45, tr - 0.14)]);
  }
  p.face(rect(a + 0.06, z - 0.06, s.door + 0.04, s.head - 0.06), [], -d - 0.115, C.glass);
}

/** Iron balcony: slab on corbels, square bars, a top and a bottom rail on three sides. */
function balcony(p: Pen, t: number, w: number, top: number, corbel: 'brick' | 'bracket') {
  const a = t - w / 2, z = t + w / 2, D = 0.8, H = 1.0, R = 0.035;
  p.box(a, z, top - 0.15, top, 0, D, C.stone);
  p.box(a + 0.05, z - 0.05, top - 0.22, top - 0.15, 0, D - 0.07, C.stone);
  if (corbel === 'brick') {
    // stepped brick corbels under the slab's ends, beside the door below
    for (const c of [a + 0.18, z - 0.18]) {
      ([[0.55, 0.22, 0.45], [0.38, 0.45, 0.68], [0.2, 0.68, 0.98]] as [number, number, number][])
        .forEach(([o, y0, y1]) => p.box(c - 0.12, c + 0.12, top - y1, top - y0, 0, o, C.arch));
    }
  } else for (const c of [a + 0.25, z - 0.25]) p.run([[0, top - 0.5], [0.12, top - 0.5], [0.6, top - 0.3], [0.6, top - 0.22], [0, top - 0.22]], c - 0.08, c + 0.08, C.stone);
  const o = D - 0.05;
  for (const y of [top + 0.1, top + H - 0.16, top + H]) {
    p.box(a + 0.03, z - 0.03, y - R / 2, y + R / 2, o - R, o, C.iron);
    for (const s of [a + 0.03, z - 0.03 - R]) p.box(s, s + R, y - R / 2, y + R / 2, 0, o - R, C.iron);
  }
  const n = Math.round((w - 0.06) / 0.13), q = 0.018;
  for (let k = 0; k <= n; k++) { const x = a + 0.03 + q / 2 + (w - 0.06 - q) * k / n; p.box(x - q / 2, x + q / 2, top, top + H, o - R / 2 - q / 2, o - R / 2 + q / 2, C.iron); }
  for (const s of [a + 0.03 + R / 2, z - 0.03 - R / 2]) for (let k = 1; k < 6; k++) { const y = (o - R) * k / 6; p.box(s - q / 2, s + q / 2, top, top + H, y - q / 2, y + q / 2, C.iron); }
}

/** The white cornice either side of the gable: frieze, moulded shelf, scrolled consoles. */
function cornice(p: Pen, t0: number, t1: number) {
  p.box(t0, t1, 13.55, 14.05, 0, 0.09, C.cornice);
  p.box(t0, t1, 13.5, 13.58, 0, 0.14, C.cornice);
  p.run([[0, 14.0], [0.42, 14.0], [0.46, 14.09], [0.54, 14.15], [0.54, 14.25], [0, 14.25]], t0, t1, C.cornice);
  const n = Math.max(2, Math.round((t1 - t0) / 0.38));
  for (let k = 0; k < n; k++) {
    const x = t0 + 0.12 + (t1 - t0 - 0.24) * k / (n - 1);
    p.run([[0.09, 13.55], [0.15, 13.55], [0.2, 13.63], [0.17, 13.75], [0.25, 13.87], [0.38, 13.93], [0.38, 14.0], [0.09, 14.0]], x - 0.075, x + 0.075, C.cornice);
  }
}

/** A tilted roof light lying on the mansard (its lean: LEAN over ROOF - EAVES). */
function roofLight(p: Pen, t: number) {
  const at = (y: number, out: number): Pt => { const k = (y - EAVES) / (ROOF - EAVES), l = Math.hypot(LEAN, ROOF - EAVES); return [-LEAN * k + out * (ROOF - EAVES) / l, y + out * LEAN / l]; };
  const strip = (y0: number, y1: number, out: number, t0: number, t1: number, c: Col) => p.run([at(y0, -0.02), at(y0, out), at(y1, out), at(y1, -0.02)], t0, t1, c);
  strip(14.5, 15.3, 0.05, t - 0.33, t + 0.33, C.glass);
  strip(14.42, 14.5, 0.1, t - 0.41, t + 0.41, C.iron);
  strip(15.3, 15.38, 0.1, t - 0.41, t + 0.41, C.iron);
  for (const s of [-0.37, 0.37]) strip(14.5, 15.3, 0.1, t + s - 0.04, t + s + 0.04, C.iron);
}

/**
 * Draws one brown house. `depth` is how far the main body runs back from the front; `retail` cuts the shop as an open bay for the
 * live shop layer.
 */
export function drawBrownHouse(b: BuildingTools, f: HouseFrame, depth: number, retail = true) {
  const p = new Pen(b, f), G = GABLE, W = WIDTH;
  const holes: Pt[][] = [];
  for (const s of STOREYS) {
    const spring = s.head + 0.04;
    for (const A of [AXES.left, AXES.right]) {
      holes.push(opening(A.t, A.w, s.sill, spring, s.crown));
      sash(p, A.t, A.w, s);
      archRing(p, A.t, A.w + 0.02, spring, s.crown, 0.27, 10);
    }
    holes.push(opening(AXES.mid.t, AXES.mid.w, s.door, spring, s.crown));
    balconyDoors(p, AXES.mid.t, AXES.mid.w, s);
    archRing(p, AXES.mid.t, AXES.mid.w + 0.02, spring, s.crown, 0.27, 10);
  }
  // the round-headed attic light in the gable
  const attic = {t: 2.76, w: 1.18, y0: 13.97, spring: 15.12, crown: 15.69};
  const ring = opening(attic.t, attic.w, attic.y0, attic.spring, attic.crown);
  holes.push(ring);
  archRing(p, attic.t, attic.w + 0.02, attic.spring, attic.crown, 0.27, 16);
  const inset = (d: number) => opening(attic.t, attic.w - 2 * d, attic.y0 + d, attic.spring, attic.crown - d);
  p.slab(ring, -0.2, -0.08, C.frame, [inset(0.09)]);
  p.face(inset(0.08), [], -0.16, C.glass);
  p.box(attic.t - 0.52, attic.t + 0.52, attic.y0 + 0.17, attic.y0 + 0.21, -0.1, -0.05, C.frame);
  p.box(attic.t - 0.65, attic.t + 0.65, attic.y0 - 0.1, attic.y0, -0.1, 0.06, C.stone);

  // the brick front, one sheet from the pui to the stepped gable
  p.face([[0, PUI], [W, PUI], [W, EAVES], [G.t1, EAVES], [G.t1, G.shoulder], [G.n1, G.shoulder], [G.n1, G.top], [G.n0, G.top], [G.n0, G.shoulder], [G.t0, G.shoulder], [G.t0, EAVES], [0, EAVES]], holes, 0, C.brick);
  for (const h of holes) reveal(p, h, 0.24, C.brick);
  // the brick over each square frame, up to the arch
  for (const s of STOREYS) for (const A of Object.values(AXES)) p.face([[A.t - A.w / 2, s.head], [A.t + A.w / 2, s.head], ...archPoints(A.t, A.w, s.head + 0.04, s.crown).reverse()], [], -0.09, C.arch);

  STOREYS.forEach((s, k) => balcony(p, AXES.mid.t, k ? 1.82 : 2.28, s.slab, k ? 'brick' : 'bracket'));
  cornice(p, 0, 1.82);
  cornice(p, 3.74, W);

  // the gable's body: cheeks and saddle back to the roof, the top step a free wall
  const back = -1.35;
  for (const [t, s] of [[G.t0, 1], [G.t1, -1]] as Pt[]) {
    const q: [number, number, number][] = [[t, EAVES, back], [t, EAVES, 0], [t, G.shoulder, 0], [t, G.shoulder, back]];
    if (s > 0) p.quad(q[0], q[1], q[2], q[3], C.brick); else p.quad(q[1], q[0], q[3], q[2], C.brick);
  }
  p.quad([G.t0, G.shoulder, 0], [G.t1, G.shoulder, 0], [G.t1, G.shoulder, back], [G.t0, G.shoulder, back], C.slate);
  p.quad([G.t1, ROOF, back], [G.t0, ROOF, back], [G.t0, G.shoulder, back], [G.t1, G.shoulder, back], C.brick);
  p.box(G.n0, G.n1, G.shoulder, G.top, -0.35, -0.002, C.brick);
  for (const [t0, t1, y] of [[G.t0 - 0.05, G.n0, G.shoulder], [G.n1, G.t1 + 0.05, G.shoulder], [G.n0 - 0.05, G.n1 + 0.05, G.top]]) p.box(t0, t1, y, y + 0.08, -0.4, 0.05, C.arch);
  // the hoist beam and its hook
  p.box(2.7, 2.86, 16.6, 16.8, -0.3, 1.15, C.iron);
  p.box(2.765, 2.795, 16.3, 16.62, 0.98, 1.01, C.iron);
  p.box(2.74, 2.82, 16.24, 16.3, 0.94, 1.05, C.iron);

  // the mansard and the flat roof behind it, its white edge, the roof lights
  for (const [t0, t1] of [[0, G.t0], [G.t1, W]] as Pt[]) {
    p.quad([t0, EAVES, 0], [t1, EAVES, 0], [t1, ROOF, -LEAN], [t0, ROOF, -LEAN], C.slate);
    p.box(t0, t1, ROOF - 0.12, ROOF + 0.06, -LEAN - 0.06, -LEAN + 0.12, C.cornice);
  }
  roofLight(p, 0.83);
  roofLight(p, 4.74);
  p.quad([0, ROOF, -LEAN], [W, ROOF, -LEAN], [W, ROOF, -depth], [0, ROOF, -depth], C.slate);

  // the pui: white fascia over the shop, slate-blue piers, the house door on the right
  const shop = rect(SHOP.t0, SHOP.t1, SHOP.y0, SHOP.y1), door = rect(DOOR.t0, DOOR.t1, SHOP.y0, DOOR.y1);
  p.face(rect(0, W, 2.72, PUI), [], 0.02, C.cornice);
  p.box(0, W, PUI - 0.08, PUI + 0.02, -0.02, 0.1, C.cornice);
  p.face(rect(0, W, 0, 2.72), [shop, door], 0, C.coping);
  reveal(p, door, 0.2, C.coping);
  p.slab(door, -0.2, -0.1, C.frame, [rect(DOOR.t0 + 0.1, DOOR.t1 - 0.1, 2.22, 2.56)]);
  p.box(DOOR.t0 + 0.12, DOOR.t1 - 0.12, 0.2, 2.1, -0.1, -0.06, C.frame);
  p.face(rect(DOOR.t0 + 0.1, DOOR.t1 - 0.1, 2.2, 2.58), [], -0.18, C.glass);
  if (retail) {
    const D = 3.2, {t0, t1, y0, y1} = SHOP;
    reveal(p, shop, D, C.lining);
    p.face(shop, [], -D, C.lining);
    const at = (t: number): P2 => [f.a[0] + (f.b[0] - f.a[0]) * t / W, f.a[1] + (f.b[1] - f.a[1]) * t / W], a = at(t0), z = at(t1), l = Math.hypot(z[0] - a[0], z[1] - a[1]);
    declareRetailBay({front: 'De Clercqstraat', s: [t0, t1], a, b: z, n: [-(z[1] - a[1]) / l, (z[0] - a[0]) / l], y0, y1, depthM: D, askedDepthM: D, wallCol: C.coping});
  }
  // the zinc downpipe on the party line
  p.put(new T.CylinderGeometry(0.05, 0.05, 13.5 - PUI, 8).translate(5.84, (13.5 + PUI) / 2, 0.09), C.stone);

  // party walls and the plain back
  p.tris([[0, 0, -depth], [0, 0, 0], [0, EAVES, 0], [0, 0, -depth], [0, EAVES, 0], [0, ROOF, -LEAN], [0, 0, -depth], [0, ROOF, -LEAN], [0, ROOF, -depth]], C.brick);
  p.tris([[W, 0, 0], [W, 0, -depth], [W, EAVES, 0], [W, EAVES, 0], [W, 0, -depth], [W, ROOF, -LEAN], [W, ROOF, -LEAN], [W, 0, -depth], [W, ROOF, -depth]], C.brick);
  p.quad([W, 0, -depth], [0, 0, -depth], [0, ROOF, -depth], [W, ROOF, -depth], C.brick);
}

/** No. 38 alone: the test house. */
export function buildClercq38(_w: number, _d: number, b: BuildingTools) {
  const r = source.nativeRing as P2[], left = r[10], right = r[11];
  drawBrownHouse(b, {a: left, b: right}, 14.05);
  // the low back extension on its own outline (3DBAG: 2.8-3.6 m)
  const ext = [r[2], r[3], r[4], r[5], r[6], r[7], r[8]];
  const shape = new T.Shape(ext.map(q => new T.Vector2(q[0], -q[1])));
  const g = new T.ExtrudeGeometry(shape, {depth: 3.6, bevelEnabled: false}).rotateX(-Math.PI / 2).toNonIndexed();
  g.deleteAttribute('uv');
  b.add(g, C.brick);
}
