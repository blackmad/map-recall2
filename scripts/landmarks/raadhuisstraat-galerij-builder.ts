import * as T from 'three';
import polygonClipping from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {frame} from './church-kit';
import {archBand, archSlab, ledgeStrip, poly, put, segBand, setSink, slab as closedBox, letters, type Frame} from './nearbar-kit';
import {roofPrism} from './roof-prism-kit';
import {sweepProfile, type ProfilePoint} from '../../src/canalRecall/landmarks/curvedFront';
import {CUT_CORNER, front} from './raadhuisstraat-galerij-curve';
import {declareRetailBay, RETAIL_BAY_DEPTH_M} from './hand-block-kit';
import {Front, outline, round, type Hole} from './masonry-front-kit';
import source from './raadhuisstraat-galerij-footprints.json' with {type: 'json'};

/**
 * Winkelgalerij Raadhuisstraat, Raadhuisstraat 23-55 / Herengracht 194 / Keizersgracht 197-201 (Rijksmonument 46505;
 * A.L. van Gendt for the Levensverzekering-Maatschappij "Utrecht", completed 1898 according to the two memorial stones;
 * nl.wikipedia credits his sons and gives 1899). 13 BAG pands, bouwjaar 1896/1898 (raadhuisstraat-galerij-footprints.json).
 *
 * Register text (RCE 46505, CC0), in short: a curved row of shop houses of four storeys with a gallery built out over
 * the pavement at ground floor and entresol, brick with natural-stone dressings, under a slate "afgeplat schilddak" laid
 * along the curved building line; the houses end alternately in pointed gables with cross roofs, low brick balustrades
 * with arched openings, and loggias of three arches on small columns, each crowned by stone fabulous beasts. The gallery
 * has stone clustered piers with cube capitals in seventeen bays, iron arches with wrought ironwork on the street side
 * carrying a glass lean-to roof; a stone gate with a balcony at the middle bay (nr 37); dragons and shields over the
 * entrances at both short ends. The corner houses have no gallery: nr 21 / Herengracht 194 has gables on both fronts
 * and winged beasts with a shield on the cut corner; nr 55 / Keizersgracht 197 has a rounded corner under a round tower
 * with a slate spire and a weather vane, and a carved cock beside its Keizersgracht gable.
 *
 * Everything below is read from the rectified Gemeente Amsterdam panorama strip (CC BY 4.0,
 * scripts/landmarks/raadhuisstraat-galerij-strip.ts: one crop per BAG chord, 30 px/m) and AHN4 DSM sections across the
 * gallery (PDOK, CC0): the gallery deck at 7.6 m reaches 1.6 m out, the canopy falls steeply to its street edge 3.5 m out and the
 * pavement starts 3.6 m from the BAG line. House types per chord (c00 at the tower .. c18 at the Herengracht):
 *   c00 corner 55 (tower) | c01 serre (53) | c02 L | c03 B | c04 G | c05 L | c06 G | c07 B | c08 L | c09 centre gate (37)
 *   c10 L | c11 B | c12 G | c13 L | c14 G | c15 B | c16 L (23) | c17 serre, c18 gable + cut corner (21)
 *   (L loggia, B balustrade, G pointed gable with a timber oriel).
 *
 * Native frame (x east, z south, y up from the mean 3DBAG ground 1.397 m NAP), anchor = the union ring's vertex average.
 * The street front is one smooth curve (src/canalRecall/landmarks/curvedFront.ts) through the BAG chord junctions; every
 * horizontal member along it (cornices, the gallery deck, rails and glass roof, the mansard) is swept along the curve.
 */
type C = 'brick' | 'red' | 'stone' | 'white' | 'frame' | 'glass' | 'dark' | 'slate' | 'green' | 'canopyGlass' | 'bronze' | 'gold' | 'concrete' | 'voidLining';
type XZ = [number, number];
const SRC = source as unknown as {
  nativeRing: XZ[]; pandNative: Record<string, XZ[]>; roofs: Record<string, number[][][]>;
  neighbours: {id: string; height: number; ring: XZ[]}[];
};

// ---- measured constants (strip crops at 30 px/m; heights above the pavement) -----------------------------------------
const BASE = -0.5;           // walls start below the datum: the pavement falls 0.33 m to nr 43-45
const SHOP_TOP = 4.3;        // shopfront head
const ENT = [4.75, 6.5];     // entresol windows inside the gallery
const DECK = 7.6, DECK_OUT = 1.65;   // gallery deck (balcony floor) and its reach (AHN 7.5 m at 0.5-1.5 m out)
// The canopy falls about 48 degrees: its street edge is 5.2 m up, measured on panorama recording_2025-06-16_03-46-32_01469 (17 m away); the
// AHN cell that gave 6.2 m there averages the slope.
const ROOF_LOW = 5.2, GAL_OUT = 3.55;  // the canopy's outer edge and the gallery's street line
const GATE_TOP = 7.6;        // the centre gate's balcony floor, level with the deck (strip c09, corrected for its 3.5 m stand-off)
const PARAPET = 18.85, LOW_PARAPET = 17.0; // brick tops of the loggia houses and of the others (strip c02..c16)
const PIER_OUT = 3.25;       // pier centre line
const F1 = [8.35, 10.85];    // first-floor French windows (round heads)
const F2 = [11.65, 14.15];   // second-floor T-windows
const BELT = 15.0;           // stone band under the attic storey
const TOP = 17.45;           // flat roof (3DBAG 17.2-17.7) and the loggia/serre attic line
const MANS = {o0: -0.35, y0: 15.2, o1: -3.0}; // slate mansard behind the attic elements
const SEG = 2.2;             // sweep station spacing (sagitta about 1 cm on the ~60 m radius)

const F = front();
/** The builder's shared triangle sink (set by buildRaadhuisstraatGalerij). */
let M: Mesh;
const J = F.junctionS;
const near = (s: number) => J.reduce((b, x) => (Math.abs(x - s) < Math.abs(b - s) ? x : b), J[0]);
/** Chord boundaries in arc length (strip chords c00..c18). */
/** House and bay boundaries on the BAG line (native x, z): the party-wall junctions read from the rectified strip. */
const CH_XZ: XZ[] = [[-55.842, -42.864], [-48.785, -40.223], [-43.538, -37.097], [-38.743, -33.338], [-34.323, -29.221], [-29.852, -25.078], [-25.483, -20.925], [-21.037, -16.77], [-16.642, -12.644], [-12.186, -8.524], [-6.142, -3.431], [-1.306, 0.073], [3.828, 3.309], [9.165, 6.129], [14.681, 8.696], [20.451, 10.826], [26.145, 12.569], [30.504, 13.799], [38.115, 15.024], [41.931, 15.909]];
const CH = CH_XZ.map((p, i) => (i === 0 ? 0 : near(F.project(p))));
const END = F.length;
type Kind = 'corner55' | 'serre' | 'L' | 'B' | 'G' | 'centre' | 'serre21' | 'gable21';
const KINDS: Kind[] = ['corner55', 'serre', 'L', 'B', 'G', 'L', 'G', 'B', 'L', 'centre', 'L', 'B', 'G', 'L', 'G', 'B', 'L', 'serre21', 'gable21'];
const GAL0 = CH[1], GAL1 = CH[18];        // the gallery runs from the 53/55 party wall to the 21 gable bay
const PIERS = [...CH.slice(1, 18), (CH[17] + CH[18]) / 2 + 0.6, CH[18]].filter((s, i, a) => i === 0 || s - a[i - 1] > 1);

/**
 * Open retail bays (live retail plan 2026-12-17, 2D sweep): every house's shopfront becomes one lined void the live shop
 * layer fills, one per house between its party-wall strips (0.35 m each side, as the bronze fronts stood), from a stone
 * threshold at 0.1 m to a bronze lintel under the entresol. The gallery (piers, iron arches, glass roof, deck), the centre
 * gate and the end walls are kept; the bronze three-light fronts, their doors and stall risers go (the tenant's front is
 * drawn live). The gate bay's front stands in the house wall behind the arch, inside its dark surround. Corner 55 keeps
 * its stone surround and door, corner 21 its stone ground floor and cut-corner pier.
 */
type GalBay = {s0: number; s1: number; y0: number; y1: number; depth: number};
const BAY_Y0 = 0.1, BAY_Y1 = SHOP_TOP - 0.2;
/** The bay of the house whose shopfront starts at s (GAL_BAYS). */
const bayAt = (s: number) => GAL_BAYS.reduce((b, g) => (Math.abs(g.s0 - s) < Math.abs(b.s0 - s) ? g : b), GAL_BAYS[0]);
const GAL_BAYS: GalBay[] = (() => {
  const out: GalBay[] = [];
  // corner 55 (Balmain): the shop light in its stone surround, right of the door (t 0.6, 3.9 m wide); 2.5 m deep at the tower
  const c55 = (CH[0] + CH[1]) / 2 + 0.6;
  out.push({s0: c55 - 1.95, s1: c55 + 1.95, y0: BAY_Y0, y1: 3.85, depth: 2.5});
  for (let k = 1; k < 18; k++) {
    // the gate (nr 35-37): the front in the house wall behind the arch, inside a 0.3 m dark surround
    if (k === 9) { const sm = (CH[9] + CH[10]) / 2, h = (CH[10] - CH[9] - 2.2) / 2; out.push({s0: sm - h, s1: sm + h, y0: BAY_Y0, y1: SHOP_TOP - 0.4, depth: RETAIL_BAY_DEPTH_M}); continue; }
    out.push({s0: CH[k] + 0.35, s1: CH[k + 1] - 0.35, y0: BAY_Y0, y1: BAY_Y1, depth: RETAIL_BAY_DEPTH_M});
  }
  // corner 21 (Il Panorama): the bronze front's width in its stone ground floor
  const c21 = (CH[18] + CH[19]) / 2, h21 = (CH[19] - CH[18] - 1.3) / 2;
  out.push({s0: c21 - h21, s1: c21 + h21, y0: BAY_Y0, y1: 3.85, depth: 2.5});
  return out;
})();
/** Frame on the curve at s, `o` out from the BAG line (church-kit convention: tangent = viewer's right). */
const fr = (s: number, o = 0): Frame => { const a = F.at(s); return frame([a.p[0] + a.n[0] * o, a.p[1] + a.n[1] * o], a.n); };

/** `slab` without the back face when it stands on a wall (nothing sees it there). */
function slab(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, colour: C, out = 0) {
  const add = b.add.bind(b), lean: BuildingTools = out !== 0 ? b : {...b, add: ((g: T.BufferGeometry, ...rest: unknown[]) => {
    const idx = g.getIndex(); if (idx) g.setIndex(Array.from(idx.array).slice(0, 30)); // BoxGeometry's face order ends with -z, the back
    (add as (...a: unknown[]) => void)(g, ...rest);
  }) as BuildingTools['add']};
  closedBox(lean, f, t, y, w, h, d, colour, out);
}

class Mesh {
  tris = new Map<C, number[]>();
  push(c: C, pos: number[]) { const a = this.tris.get(c) ?? []; for (const v of pos) a.push(v); this.tris.set(c, a); }
  /** Quad a-b-c-d facing `want` (flipped if needed). */
  quad(c: C, a: number[], b: number[], d: number[], e: number[], want: number[]) { this.tri(c, a, b, d, want); this.tri(c, a, d, e, want); }
  tri(c: C, a: number[], b: number[], d: number[], want: number[]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-9) return;
    this.push(c, n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? [...a, ...b, ...d] : [...a, ...d, ...b]);
  }
  flush(b: BuildingTools) {
    for (const [c, pos] of this.tris) {
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      b.add(g, c as never);
    }
    this.tris.clear();
  }
}

/** Swept profile along the curve, s0..s1. */
function sweep(m: Mesh, c: C, s0: number, s1: number, prof: ProfilePoint[], o: {closed?: boolean; caps?: boolean; step?: number} = {}) {
  if (s1 - s0 < 1e-3) return;
  m.push(c, sweepProfile(F, s0, s1, prof, {maxStep: o.step ?? SEG, closed: o.closed ?? true, caps: o.caps ?? true}));
}
/** A trim block swept along the curve from s0 to s1, from the wall plane `out` metres proud, y0 to y1 (not sunk). */
function trim(m: Mesh, c: C, s0: number, s1: number, y0: number, y1: number, out: number) {
  sweep(m, c, s0, s1, [[0, y0], [out, y0], [out, y1], [0, y1]]);
}
/** Vertical ribbon on the curve at offset o from y0 to top(s), facing out (or in with `inward`). */
function ribbon(m: Mesh, c: C, s0: number, s1: number, o: number, y0: number, top: (s: number) => number, breaks: number[] = [], inward = false) {
  const st = F.stations(s0, s1, SEG, breaks);
  for (let i = 0; i + 1 < st.length; i++) {
    const a = F.at(st[i]), b = F.at(st[i + 1]);
    const pa = [a.p[0] + a.n[0] * o, a.p[1] + a.n[1] * o], pb = [b.p[0] + b.n[0] * o, b.p[1] + b.n[1] * o];
    const ya = top(st[i]), yb = top(st[i + 1]);
    const want = [(a.n[0] + b.n[0]) * (inward ? -1 : 1), 0, (a.n[1] + b.n[1]) * (inward ? -1 : 1)];
    m.quad(c, [pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], yb, pb[1]], [pa[0], ya, pa[1]], want);
  }
}

/** Wall-mounted relief from an outline in (x, y) around (t, y): front face at out + d and the side walls, no back face
 * (the back sits 4 cm inside the wall). `pts` counter-clockwise or clockwise; flat convex or concave outlines. */
function relief(m: Mesh, f: Frame, t: number, y: number, pts: [number, number][], d: number, c: C, out = 0) {
  const W = (x: number, yy: number, o: number) => [f.origin[0] + f.tangent[0] * (t + x) + f.n[0] * o, y + yy, f.origin[1] + f.tangent[1] * (t + x) + f.n[1] * o];
  const nO = [f.n[0], 0, f.n[1]], front = out + d, back = out - 0.04;
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), [])) m.tri(c, W(pts[i][0], pts[i][1], front), W(pts[j][0], pts[j][1], front), W(pts[k][0], pts[k][1], front), nO);
  const cw = T.ShapeUtils.isClockWise(pts.map(p => new T.Vector2(p[0], p[1])));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1];
    // outward in (x, y): right of travel for a counter-clockwise outline
    const ox = cw ? -dy : dy, oy = cw ? dx : -dx;
    const want = [f.tangent[0] * ox, oy, f.tangent[1] * ox];
    m.quad(c, W(a[0], a[1], back), W(b[0], b[1], back), W(b[0], b[1], front), W(a[0], a[1], front), want);
  }
}
const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n: number) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number]; });
/** Round-headed panel w x h (bottom at 0) as an outline. */
const archOutline = (w: number, h: number, n = 4): [number, number][] => [[-w / 2, 0], [w / 2, 0], ...arcPts(0, h - w / 2, w / 2, 0, Math.PI, n)];
/** Round arch ring of thickness th, open at the bottom, outer width w, height h. */
const ringOutline = (w: number, h: number, th: number, n = 4): [number, number][] => {
  const r = w / 2, ri = r - th, yc = h - r;
  return [[-r, yc], ...arcPts(0, yc, ri, Math.PI, 0, n).map(p => p), [r, yc], ...arcPts(0, yc, r, 0, Math.PI, n)].map(p => p as [number, number]).filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
};

// ---- small parts ------------------------------------------------------------------------------------------------------
/** Window with a white frame, glass, glazing bars and a stone sill; round or flat head; red/white brick arch over a round head. */
function window(b: BuildingTools, s: number, y0: number, y1: number, w: number, o: {head?: 'round' | 'flat'; bars?: number; transom?: number; arch?: boolean; sill?: boolean; out?: number} = {}) {
  const f = fr(s, o.out ?? 0), h = y1 - y0, head = o.head ?? 'flat';
  if (head === 'round') {
    relief(M, f, 0, y0 - 0.04, archOutline(w + 0.18, h + 0.1), 0.08, 'frame');
    relief(M, f, 0, y0, archOutline(w, h), 0.13, 'glass');
    if (o.arch ?? true) {
      relief(M, f, 0, y0 - 0.04, ringOutline(w + 0.62, h + 0.32, 0.24), 0.1, 'red');
      ledgeStrip(b, f, 0, y1 + 0.02, 0.26, 0.3, 0.14, 'stone');
    }
  } else {
    slab(b, f, 0, y0 - 0.04, w + 0.18, h + 0.08, 0.08, 'frame');
    slab(b, f, 0, y0, w, h, 0.13, 'glass');
  }
  const rect = head === 'round' ? h - w / 2 : h;
  for (let k = 1; k <= (o.bars ?? 1); k++) ledgeStrip(b, f, -w / 2 + w * k / ((o.bars ?? 1) + 1), y0, 0.05, rect, 0.18, 'frame');
  if (o.transom) ledgeStrip(b, f, 0, y0 + o.transom, w, 0.06, 0.18, 'frame');
  if (o.sill ?? true) ledgeStrip(b, f, 0, y0 - 0.14, w + 0.3, 0.1, 0.2, 'stone');
}
/** A seated fabulous beast (griffin) as two crossed stone silhouettes, ~1.1 m tall, standing at (s, o, y). */
const BEAST: [number, number][] = [[-0.32, 0], [0.32, 0], [0.3, 0.25], [0.18, 0.42], [0.26, 0.72], [0.42, 0.86], [0.36, 0.98], [0.2, 0.94], [0.1, 1.1], [-0.02, 0.96], [-0.1, 0.7], [-0.36, 0.86], [-0.28, 0.5], [-0.34, 0.2]];
function beast(b: BuildingTools, s: number, o: number, y: number, scale = 1) { beastAt(b, fr(s, o), y, scale); }
function beastAt(b: BuildingTools, f: Frame, y: number, scale = 1) {
  const pts = BEAST.map(([x, yy]) => [x * scale, yy * scale] as [number, number]);
  poly(b, f, 0, y, pts, 0.32 * scale, 'stone', -0.16 * scale);
  // the crossing silhouette, turned a quarter, so the beast has body from the side too
  const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0] * 0.8, p[1]))), {depth: 0.26 * scale, bevelEnabled: false});
  g.translate(0, 0, -0.13 * scale); g.rotateY(Math.PI / 2);
  put(b, f, g, 0, y, 0, 'stone');
}
/** Pilaster between houses: brick pier with stone blocks and a stone cap, `out` proud of the front. */
function pilaster(b: BuildingTools, s: number, y0: number, y1: number, cap = true) {
  const f = fr(s);
  // fixed back planes 15 / 9 cm inside the wall (not the staggered sink): shaft and cap must never share one
  put(b, f, new T.BoxGeometry(0.5, y1 - y0, 0.35).translate(0, (y1 - y0) / 2, 0.175), 0, y0, -0.15, 'brick');
  for (let y = y0 + 0.6; y < y1 - 0.4; y += 1.25) ledgeStrip(b, f, 0, y, 0.56, 0.24, 0.24, 'stone');
  if (cap) put(b, f, new T.BoxGeometry(0.62, 0.22, 0.39).translate(0, 0.11, 0.195), 0, y1, -0.09, 'stone');
}

// ---- massing -----------------------------------------------------------------------------------------------------------
type Poly = [number, number][][];
const ringPoly = (r: XZ[]): Poly => [[...r, r[0]].map(p => [p[0], p[1]] as [number, number])];
/** Band of the front: from MANS.o1 inside the BAG line out to the street, extended past both ends along the tangent. */
function frontBand(): Poly {
  const st = F.stations(0, END, 1);
  const outer = st.map(s => { const a = F.at(s); return [a.p[0] + a.n[0] * 8, a.p[1] + a.n[1] * 8] as [number, number]; });
  const inner = st.map(s => { const a = F.at(s); return [a.p[0] + a.n[0] * MANS.o1, a.p[1] + a.n[1] * MANS.o1] as [number, number]; }).reverse();
  return [[...outer, ...inner, outer[0]]];
}
const KEIZERS = ['0363100012172351', '0363100012172350', '0363100012172312'];
const LOW = 8; // roof pieces under this are rear annexes

function inside(p: number[], r: number[][]) {
  let c = false;
  for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][1] > p[1]) !== (r[k][1] > p[1]) && p[0] < (r[k][0] - r[i][0]) * (p[1] - r[i][1]) / (r[k][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** Least-squares plane y = ax + bz + c through a roof piece's vertices (pieces are planar in 3DBAG LoD2.2). */
function fitPlane(r: number[][]): (x: number, z: number) => number {
  const n = r.length, mx = r.reduce((s, p) => s + p[0], 0) / n, mz = r.reduce((s, p) => s + p[2], 0) / n, my = r.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, sxz = 0, szz = 0, sxy = 0, szy = 0;
  for (const [x, y, z] of r) { const dx = x - mx, dz = z - mz, dy = y - my; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; sxy += dx * dy; szy += dz * dy; }
  const det = sxx * szz - sxz * sxz;
  const a = Math.abs(det) < 1e-9 ? 0 : (sxy * szz - szy * sxz) / det, c = Math.abs(det) < 1e-9 ? 0 : (szy * sxx - sxy * sxz) / det;
  return (x, z) => my + a * (x - mx) + c * (z - mz);
}
function massing(b: BuildingTools, m: Mesh) {
  const annexes: number[][][] = [], kgPieces: number[][][] = [];
  for (const [id, roofs] of Object.entries(SRC.roofs)) for (const r of roofs) {
    const ys = r.map(p => p[1]);
    if (Math.max(...ys) < LOW) annexes.push(r);
    else if (KEIZERS.includes(id)) kgPieces.push(r);
  }
  // rear annexes and the three Keizersgracht houses: a closed prism under each 3DBAG LoD2.2 roof piece (CC BY 4.0)
  // each piece clipped to the BAG union first: 3DBAG pieces overhang the BAG line by up to 0.3 m into Keizersgracht 195
  const own = polygonClipping.union(...Object.values(SRC.pandNative).map(r => ringPoly(r)));
  for (const r of [...annexes, ...kgPieces]) {
    const ys = r.map(p => p[1]), plane = fitPlane(r);
    for (const pg of polygonClipping.intersection(ringPoly(r.map(p => [p[0], p[2]] as XZ)), own)) {
      const ring = pg[0].slice(0, -1);
      if (ring.length < 3) continue;
      roofPrism(b, [ring.map(([x, z]) => [x, Math.max(plane(x, z), 0.5), z])], 'brick', Math.max(...ys) - Math.min(...ys) > 0.6 ? 'slate' : 'concrete');
    }
  }
  // the main range: union of the other ten pands minus the annexes and the front band, flat at TOP
  const mainIds = Object.keys(SRC.pandNative).filter(id => !KEIZERS.includes(id));
  let body = polygonClipping.union(...mainIds.map(id => ringPoly(SRC.pandNative[id])));
  const annexPolys = annexes.map(r => ringPoly(r.map(p => [p[0], p[2]] as XZ)));
  if (annexPolys.length) body = polygonClipping.difference(body, ...annexPolys);
  body = polygonClipping.difference(body, frontBand());
  const others: {ring: number[][]; h: number}[] = [
    ...annexes.map(r => ({ring: r.map(p => [p[0], p[2]]), h: Math.max(...r.map(p => p[1]))})),
    ...kgPieces.map(r => ({ring: r.map(p => [p[0], p[2]]), h: Math.min(...r.map(p => p[1]))})),
  ];
  const band = frontBand()[0];
  for (const pg of body) {
    const outer = pg[0].slice(0, -1);
    if (outer.length < 3) continue;
    // walls: everywhere but against the front band or an own piece (party walls stay: a lower or later neighbour must not open a hole)
    for (const ring of pg) {
      const r = ring.slice(0, -1), sgn = Math.sign(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0));
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (L < 1e-3) continue;
        const isHole = ring !== pg[0];
        const nx = (q[1] - p[1]) / L * sgn * (isHole ? -1 : 1), nz = -(q[0] - p[0]) / L * sgn * (isHole ? -1 : 1);
        // outward normal: right of travel for a counter-clockwise ring in (x, z)... checked by a probe below
        let ox = nx, oz = nz;
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (inside([mid[0] + ox * 0.05, mid[1] + oz * 0.05], outer) && !isHole) { ox = -ox; oz = -oz; }
        const probe = [mid[0] + ox * 0.3, mid[1] + oz * 0.3];
        if (inside(probe, band)) continue;
        let foot = BASE;
        for (const o of others) if (inside(probe, o.ring)) foot = Math.max(foot, o.h);
        if (foot >= TOP - 0.05) continue;
        m.quad('brick', [p[0], foot, p[1]], [q[0], foot, q[1]], [q[0], TOP, q[1]], [p[0], TOP, p[1]], [ox, 0, oz]);
      }
    }
    const flat = T.ShapeUtils.triangulateShape(outer.map(p => new T.Vector2(p[0], p[1])), pg.slice(1).map(h => h.slice(0, -1).map(p => new T.Vector2(p[0], p[1]))));
    const all = [outer, ...pg.slice(1).map(h => h.slice(0, -1))].flat();
    for (const [i, j, k] of flat) m.tri('slate', [all[i][0], TOP, all[i][1]], [all[j][0], TOP, all[j][1]], [all[k][0], TOP, all[k][1]], [0, 1, 0]);
  }
  // mansard behind the attic: slate slope from the attic foot back to the flat roof, swept along the curve
  sweep(m, 'slate', 0, END, [[MANS.o0, MANS.y0], [MANS.o1, MANS.y0], [MANS.o1, TOP], [MANS.o0 - 0.02, MANS.y0 + 0.02]], {closed: true});
  // the front wall itself, the BAG line, from the foot to the belt; attic walls per house type follow
  // (open around each retail bay: the wall stands under its sill and over its lintel)
  let at = 0;
  for (const g of GAL_BAYS) {
    ribbon(m, 'brick', at, g.s0, 0, BASE, () => BELT + 0.3, J);
    ribbon(m, 'brick', g.s0, g.s1, 0, BASE, () => g.y0);
    ribbon(m, 'brick', g.s0, g.s1, 0, g.y1, () => BELT + 0.3);
    at = g.s1;
  }
  ribbon(m, 'brick', at, END, 0, BASE, () => BELT + 0.3, J);
  for (const g of GAL_BAYS) bayVoid(m, g);
  // the strip between the front wall and the mansard foot is closed by the attic walls; under the belt, a floor-to-mansard filler
  sweep(m, 'brick', 0, END, [[0, BELT + 0.3], [MANS.o0, BELT + 0.3], [MANS.o0, MANS.y0], [0, MANS.y0]], {closed: true});
}

/** A retail bay's lined void behind the curved wall (back, floor, ceiling, ends in `voidLining`), declared for the sidecar. */
function bayVoid(m: Mesh, g: GalBay) {
  const {s0, s1, y0, y1, depth: d} = g;
  const P = (a: {p: XZ; n: XZ}, o: number, y: number) => [a.p[0] + a.n[0] * o, y, a.p[1] + a.n[1] * o];
  ribbon(m, 'voidLining', s0, s1, -d, y0, () => y1);
  const st = F.stations(s0, s1, SEG);
  for (let i = 0; i + 1 < st.length; i++) {
    const a = F.at(st[i]), c = F.at(st[i + 1]);
    m.quad('voidLining', P(a, 0, y0), P(c, 0, y0), P(c, -d, y0), P(a, -d, y0), [0, 1, 0]);
    m.quad('voidLining', P(a, 0, y1), P(c, 0, y1), P(c, -d, y1), P(a, -d, y1), [0, -1, 0]);
  }
  for (const [s, sg] of [[s0, 1], [s1, -1]] as const) {
    const a = F.at(s);
    m.quad('voidLining', P(a, 0, y0), P(a, -d, y0), P(a, -d, y1), P(a, 0, y1), [a.t[0] * sg, 0, a.t[1] * sg]);
  }
  const A = F.at(s0), B = F.at(s1), N = F.at((s0 + s1) / 2).n;
  // viewer's left to right facing the wall from the street is decreasing s here (the curve runs tower -> Herengracht with
  // the street on its left in x east / z south)
  declareRetailBay({front: 'raadhuisstraat', s: [s0, s1], a: B.p, b: A.p, n: N, y0, y1, depthM: d, askedDepthM: d, wallCol: 'bronze'});
}

/** An upright iron bar facing the street. */
function bar(m: Mesh, s: number, w: number, o: number, y0: number, y1: number, c: C = 'green') {
  const a = F.at(s - w / 2), e = F.at(s + w / 2), P = (q: typeof a, y: number) => [q.p[0] + q.n[0] * o, y, q.p[1] + q.n[1] * o];
  m.quad(c, P(a, y0), P(e, y0), P(e, y1), P(a, y1), [a.n[0], 0, a.n[1]]);
}
/** A stone fin across the front at s, `w` thick, from its outline in (o, y). */
function rib(m: Mesh, s: number, w: number, pts: XZ[]) {
  const a = F.at(s), P = ([o, y]: XZ, x: number) => [a.p[0] + a.n[0] * o + a.t[0] * x, y, a.p[1] + a.n[1] * o + a.t[1] * x];
  const v = pts.map(p => new T.Vector2(...p)), ccw = T.ShapeUtils.area(v) > 0;
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(v, [])) for (const x of [-w / 2, w / 2]) m.tri('stone', P(pts[i], x), P(pts[j], x), P(pts[k], x), [a.t[0] * x, 0, a.t[1] * x]);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], no = (q[1] - p[1]) * (ccw ? 1 : -1), ny = -(q[0] - p[0]) * (ccw ? 1 : -1); m.quad('stone', P(p, -w / 2), P(p, w / 2), P(q, w / 2), P(q, -w / 2), [a.n[0] * no, ny, a.n[1] * no]); });
}

// ---- gallery ------------------------------------------------------------------------------------------------------------
function gallery(b: BuildingTools, m: Mesh) {
  const centre = [CH[9], CH[10]];
  // the runs end halfway into the 0.6 m end walls, so their end caps are buried, not coplanar with the walls' faces
  const runs: [number, number][] = [[GAL0 + 0.3, centre[0]], [centre[1], GAL1 - 0.3]];
  for (const [s0, s1] of runs) {
    // deck: masonry vault top with a stone edge; the balcony floor of the houses above
    sweep(m, 'stone', s0, s1, [[0, DECK - 0.35], [DECK_OUT, DECK - 0.35], [DECK_OUT, DECK], [0, DECK]], {step: 3.2});
    // steep canopy of pale metal and glass panels from under the deck edge to the street line, with a standing seam every 0.85 m
    const top: XZ = [DECK_OUT - 0.05, DECK - 0.33], low: XZ = [GAL_OUT, ROOF_LOW];
    sweep(m, 'canopyGlass', s0, s1, [[top[0] - 0.04, top[1] - 0.05], [low[0] - 0.04, low[1] - 0.05], low, top], {step: 3.2});
    const n = Math.round((s1 - s0) / 0.85), d = Math.hypot(low[0] - top[0], top[1] - low[1]), up: XZ = [(top[1] - low[1]) / d * 0.055, (low[0] - top[0]) / d * 0.055];
    for (let i = 1; i < n; i++) {
      const s = s0 + (s1 - s0) * i / n, a = F.at(s - 0.03), c = F.at(s + 0.03), P = (q: typeof a, [o, y]: XZ) => [q.p[0] + q.n[0] * (o + up[0]), y + up[1], q.p[1] + q.n[1] * (o + up[0])];
      m.quad('concrete', P(a, low), P(c, low), P(c, top), P(a, top), [a.n[0], 1, a.n[1]]);
    }
    // iron gutter beam under the canopy edge, the rail below it and the hangers between them
    sweep(m, 'green', s0, s1, [[GAL_OUT - 0.14, ROOF_LOW - 0.26], [GAL_OUT + 0.03, ROOF_LOW - 0.26], [GAL_OUT + 0.03, ROOF_LOW + 0.02], [GAL_OUT - 0.14, ROOF_LOW + 0.02]], {step: 3.2});
    sweep(m, 'green', s0, s1, [[GAL_OUT - 0.1, ROOF_LOW - 0.56], [GAL_OUT - 0.02, ROOF_LOW - 0.56], [GAL_OUT - 0.02, ROOF_LOW - 0.48], [GAL_OUT - 0.1, ROOF_LOW - 0.48]], {step: 3.2});
    for (let s = s0 + 0.3; s < s1 - 0.2; s += 0.6) bar(m, s, 0.05, GAL_OUT - 0.06, ROOF_LOW - 0.48, ROOF_LOW - 0.26);
    // balcony railing on the deck: top and bottom rails, balusters every 0.55 m
    sweep(m, 'green', s0, s1, [[DECK_OUT - 0.12, DECK + 0.98], [DECK_OUT - 0.04, DECK + 0.98], [DECK_OUT - 0.04, DECK + 1.06], [DECK_OUT - 0.12, DECK + 1.06]], {step: 3.2});
    sweep(m, 'green', s0, s1, [[DECK_OUT - 0.12, DECK + 0.06], [DECK_OUT - 0.04, DECK + 0.06], [DECK_OUT - 0.04, DECK + 0.16], [DECK_OUT - 0.12, DECK + 0.16]], {step: 3.2});
    for (let s = s0 + 0.25; s < s1 - 0.2; s += 0.55) {
      const a = F.at(s - 0.02), c = F.at(s + 0.02), o = DECK_OUT - 0.08;
      m.quad('green', [a.p[0] + a.n[0] * o, DECK + 0.16, a.p[1] + a.n[1] * o], [c.p[0] + c.n[0] * o, DECK + 0.16, c.p[1] + c.n[1] * o], [c.p[0] + c.n[0] * o, DECK + 0.98, c.p[1] + c.n[1] * o], [a.p[0] + a.n[0] * o, DECK + 0.98, a.p[1] + a.n[1] * o], [a.n[0], 0, a.n[1]]);
    }
    // ceiling under the glass: the underside is the roof sheet itself; the vault soffit under the deck
  }
  // piers: slim clusters of four stone shafts on a square foot, a cube capital, and over it a stone rib that climbs the canopy and ends as
  // a capped post beside the balcony railing; a brick beam ties each pier to its party wall
  for (const s of PIERS) {
    if (s === GAL0 || s === GAL1) continue; // the end walls stand on the end piers' lines
    if (Math.abs(s - CH[9]) < 0.01 || Math.abs(s - CH[10]) < 0.01) continue; // the gate's own masonry
    const f = fr(s, PIER_OUT);
    slab(b, f, 0, BASE, 0.74, 0.5 - BASE, 0.74, 'stone', -0.37);
    for (const x of [-1, 1]) for (const z of [-1, 1]) put(b, f, new T.CylinderGeometry(0.135, 0.135, 3.06, 6, 1, true).translate(x * 0.135, 1.53, z * 0.135), 0, 0.5, 0, 'stone');
    slab(b, f, 0, 3.52, 0.6, 0.16, 0.6, 'stone', -0.3); slab(b, f, 0, 3.68, 0.7, 0.26, 0.7, 'stone', -0.35);
    slab(b, f, 0, 3.94, 0.4, 1.5, 0.42, 'stone', -0.21);
    rib(m, s, 0.34, [[3.62, 4.92], [3.72, 5.3], [3.5, 5.72], [2.2, 7.18], [1.98, 7.6], [1.98, 8.72], [1.56, 8.72], [1.56, 7.2], [3.1, 5.4], [3.1, 4.92]]);
    slab(b, fr(s, 1.5), 0, 8.72, 0.46, 0.16, 0.56, 'stone');
    slab(b, fr(s, 0), 0, 4.15, 0.26, 0.6, PIER_OUT - 0.15, 'brick', -0.02);
  }
  for (let i = 0; i + 1 < PIERS.length; i++) {
    const s0 = PIERS[i], s1 = PIERS[i + 1];
    if (s0 >= CH[9] - 0.01 && s1 <= CH[10] + 0.01) continue; // the stone gate
    // the end bays stop 0.35 m short of the end walls (0.6 m thick on the end-pier line)
    const a0 = s0 === GAL0 ? s0 + 0.35 : s0, a1 = s1 === GAL1 ? s1 - 0.35 : s1;
    // light iron arch from capital to capital, touching the rail at its crown, with uprights in its spandrels
    const sm = (a0 + a1) / 2, W = a1 - a0 - 0.44, rise = 0.82, y0 = 3.74, R = (W * W / 4 + rise * rise) / (2 * rise);
    segBand(b, fr(sm, GAL_OUT - 0.1), 0, y0, W, rise, 0.11, 0.08, 'green');
    for (const u of [-0.78, -0.5, 0.5, 0.78]) { const x = u * W / 2; bar(m, sm + x, 0.05, GAL_OUT - 0.06, y0 + rise - R + Math.sqrt(R * R - x * x) + 0.05, ROOF_LOW - 0.54); }
  }
  // shopfronts under the gallery, entresol windows over them
  for (let k = 1; k < 18; k++) {
    const s0 = CH[k], s1 = CH[k + 1];
    if (k === 9) continue;
    const sm = (s0 + s1) / 2, W = s1 - s0 - 0.7;
    // the house's shopfront is an open retail bay (GAL_BAYS): a stone threshold under it and the bronze lintel over it,
    // each in pieces on its own chord of the curve (one straight 5 m piece drifts 6 cm off the wall at its ends)
    // swept along the curve and not sunk behind the wall (a sunk back would lie on the lining's floor and ceiling)
    const g = bayAt(sm - W / 2);
    trim(m, 'stone', g.s0 - 0.05, g.s1 + 0.05, BASE, g.y0, 0.2);
    trim(m, 'bronze', g.s0, g.s1, g.y1, SHOP_TOP, 0.08);
    const away = k === 8 ? -0.3 : k === 10 ? 0.3 : 0; // nudged off the gate's walls (they cut the wall plane beside them)
    for (const t0 of [-W / 3, 0, W / 3]) { const t = t0 + away; slab(b, fr(sm + t), 0, ENT[0], W / 3.6, ENT[1] - ENT[0], 0.08, 'frame'); slab(b, fr(sm + t), 0, ENT[0] + 0.06, W / 3.6 - 0.14, ENT[1] - ENT[0] - 0.12, 0.13, 'glass'); }
  }
  // the gallery's short ends: brick end walls across the pavement with an arched passage, a stone gable with the
  // gilded memorial stone, a shield and a dragon on top (register; Commons RCE 20020324 shows the Herengracht end)
  for (const [s, dir] of [[GAL0, -1], [GAL1, 1]] as [number, number][]) {
    // 8 cm past the street line, so the gallery's frieze and roof edge butt into it instead of sharing its face
    const a = F.at(s), mid = [a.p[0] + a.n[0] * (GAL_OUT + 0.08) / 2, a.p[1] + a.n[1] * (GAL_OUT + 0.08) / 2];
    const n: XZ = [a.t[0] * dir, a.t[1] * dir];
    const f = frame([mid[0], mid[1]], n);
    const W = GAL_OUT + 0.08, sh = new T.Shape();
    sh.moveTo(-W / 2, BASE); sh.lineTo(W / 2, BASE); sh.lineTo(W / 2, 8.4); sh.lineTo(0, 9.6); sh.lineTo(-W / 2, 8.4); sh.lineTo(-W / 2, BASE);
    const hole = new T.Path(); hole.moveTo(-1.05, BASE); hole.lineTo(-1.05, 2.9); hole.absarc(0, 2.9, 1.05, Math.PI, 0, true); hole.lineTo(1.05, BASE); hole.lineTo(-1.05, BASE);
    sh.holes.push(hole);
    put(b, f, new T.ExtrudeGeometry(sh, {depth: 0.6, bevelEnabled: false, curveSegments: 8}).translate(0, 0, -0.6), 0, 0, 0, 'brick');
    relief(M, f, 0, 0, ringOutline(2.6, 4.25, 0.3, 8), 0.08, 'stone'); // no back face: it would show through the passage
    slab(b, f, 0, 6.2, 1.5, 1.0, 0.1, 'stone');            // memorial stone
    slab(b, f, 0, 6.55, 1.1, 0.12, 0.14, 'gold');         // its gilded inscription line
    slab(b, f, 0, 6.35, 0.8, 0.12, 0.14, 'gold');
    poly(b, f, 0, 7.45, [[-0.4, 0.6], [0.4, 0.6], [0.4, 0.15], [0, -0.15], [-0.4, 0.15]], 0.12, 'stone'); // shield
    beast(b, s + dir * 0.0, GAL_OUT / 2, 9.4, 1.2);
    for (const sd of [-1, 1]) relief(M, f, sd * (W / 2 - 0.25), BASE, [[-0.3, 0], [0.3, 0], [0.3, 8.5 - BASE], [-0.3, 8.5 - BASE]], 0.12, 'stone');
  }
}

// ---- the centre gate (nr 37, chord c09) --------------------------------------------------------------------------------
function centreGate(b: BuildingTools, m: Mesh) {
  const s0 = CH[9], s1 = CH[10], sm = (s0 + s1) / 2, W = s1 - s0, RIS = 1.0;
  // stone gate block over the pavement: a flattened arch on two columns, five openings in a row over it, a balcony on top (strip c09)
  const fg = fr(sm, GAL_OUT), HW = 2.27, SPRING = 3.72, RISE = 1.1, R = (HW * HW + RISE * RISE) / (2 * RISE);
  const sh = new T.Shape();
  sh.moveTo(-W / 2, BASE); sh.lineTo(W / 2, BASE); sh.lineTo(W / 2, GATE_TOP); sh.lineTo(-W / 2, GATE_TOP); sh.lineTo(-W / 2, BASE);
  const hole = new T.Path(); hole.moveTo(-HW, BASE); hole.lineTo(-HW, SPRING);
  for (let i = 1; i <= 12; i++) { const x = -HW + 2 * HW * i / 12; hole.lineTo(x, SPRING + RISE - R + Math.sqrt(R * R - x * x)); }
  hole.lineTo(HW, BASE); hole.lineTo(-HW, BASE);
  sh.holes.push(hole);
  for (let i = -2; i <= 2; i++) { const x = i * 1.02, p = new T.Path(); p.moveTo(x - 0.34, 5.45); p.lineTo(x - 0.34, 6.42); p.lineTo(x + 0.34, 6.42); p.lineTo(x + 0.34, 5.45); p.lineTo(x - 0.34, 5.45); sh.holes.push(p); }
  put(b, fg, new T.ExtrudeGeometry(sh, {depth: 0.7, bevelEnabled: false}).translate(0, 0, -0.7), 0, 0, 0, 'stone');
  for (let i = -2; i <= 2; i++) {
    put(b, fg, new T.PlaneGeometry(0.68, 0.97), i * 1.02, 5.935, -0.45, 'dark');
    ledgeStrip(b, fg, i * 1.02, 6.42, 0.86, 0.16, 0.12, 'stone'); // the little hood over each opening
  }
  segBand(b, fg, 0, SPRING + 0.46, 2 * HW + 0.3, RISE, 0.46, 0.1, 'stone');
  ledgeStrip(b, fg, 0, SPRING + RISE - 0.05, 0.62, 0.62, 0.2, 'stone');
  for (const sd of [-1, 1]) {
    const x = sd * (HW + 0.1);
    slab(b, fg, x, BASE, 0.7, 0.55 - BASE, 0.4, 'stone', -0.05);
    put(b, fg, new T.CylinderGeometry(0.24, 0.24, 2.9, 10, 1, true).translate(0, 1.45, 0), x, 0.55, 0.08, 'stone');
    slab(b, fg, x, 3.42, 0.66, 0.34, 0.4, 'stone', -0.05);
    // the buttress at each end of the gate, stepped in twice on its way up
    slab(b, fg, sd * (W / 2 - 0.42), BASE, 0.8, 3.6 - BASE, 0.3, 'stone'); slab(b, fg, sd * (W / 2 - 0.36), 3.6, 0.66, 3.5, 0.16, 'stone');
  }
  // side walls of the gate block back to the front, and its roof (the balcony floor)
  for (const sd of [-1, 1]) {
    const sx = sm + sd * (W / 2 - 0.2), a = F.at(sx), n: XZ = [a.t[0] * sd, a.t[1] * sd];
    const f = frame([a.p[0] + a.n[0] * (GAL_OUT - 0.35) / 2, a.p[1] + a.n[1] * (GAL_OUT - 0.35) / 2], n);
    slab(b, f, 0, BASE, GAL_OUT - 0.35, GATE_TOP - BASE, 0.4, 'stone', -0.4);
  }
  // the shopfront under the gate, in the house wall behind the arch (strip c09: glazed front with a dark frame)
  // (an open retail bay, GAL_BAYS: the dark surround stays, 0.3 m each side and over the head, and the step under it; drawn
  // in the gallery's near-black iron green, as `dark` is glazing to the openings checks and a frame round a void is not)
  const g = bayAt(sm - (W - 2.2) / 2);
  trim(m, 'green', g.s0 - 0.3, g.s0, g.y0, SHOP_TOP, 0.15);
  trim(m, 'green', g.s1, g.s1 + 0.3, g.y0, SHOP_TOP, 0.15);
  trim(m, 'green', g.s0, g.s1, g.y1, SHOP_TOP, 0.15);
  trim(m, 'green', g.s0 - 0.3, g.s1 + 0.3, BASE, g.y0, 0.15);
  sweep(m, 'stone', s0 + 0.05, s1 - 0.05, [[0, GATE_TOP - 0.3], [GAL_OUT + 0.22, GATE_TOP - 0.3], [GAL_OUT + 0.22, GATE_TOP + 0.05], [0, GATE_TOP + 0.05]]);
  for (let i = 0; i < 13; i++) ledgeStrip(b, fr(s0 + (i + 0.5) * W / 13, GAL_OUT), 0, GATE_TOP - 0.48, 0.24, 0.18, 0.14, 'stone');
  // balcony parapet: stone posts and rail with iron between them
  sweep(m, 'stone', s0 + 0.1, s1 - 0.1, [[GAL_OUT - 0.2, 8.45], [GAL_OUT + 0.12, 8.45], [GAL_OUT + 0.12, 8.65], [GAL_OUT - 0.2, 8.65]]);
  for (let i = 0; i <= 5; i++) slab(b, fr(s0 + 0.35 + (W - 0.7) * i / 5, GAL_OUT - 0.18), 0, GATE_TOP + 0.05, i % 5 ? 0.24 : 0.5, 0.8, 0.26, 'stone');
  for (let s = s0 + 0.75; s < s1 - 0.6; s += 0.36) bar(m, s, 0.05, GAL_OUT - 0.05, GATE_TOP + 0.05, 8.45);
  // the front above, 1 m proud: brick with stone corners, everything cut in, under its own gable and saddle roof (3DBAG 23.2)
  const A = F.at(s1 - 0.05), E = F.at(s0 + 0.05), at = (q: typeof A): XZ => [q.p[0] + q.n[0] * RIS, q.p[1] + q.n[1] * RIS];
  const G = new Front(b, at(A), at(E)), L = G.len, c = L / 2, EAVE = 20.1, APEX = 22.9, IN = 0.9;
  const doors = [-2.05, 0, 2.05].map(t => round(c + t, 1.35, GATE_TOP + 0.1, 10.95));
  const wins: Hole[] = [-1.95, 0, 1.95].map(t => ({t: c + t, w: t ? 1.06 : 1.25, y0: 12.15, y1: t ? 14.0 : 14.4}));
  const arcade = [-2.5, -1.95, -1.4, -0.55, 0, 0.55, 1.4, 1.95, 2.5].map(t => round(c + t, 0.32, 16.0, 16.5)), slits = [-0.55, 0, 0.55].map(t => round(c + t, 0.3, 21.2, 21.8));
  const niche: Hole = {t: c, w: 4.8, y0: 16.95, y1: 19.7, rise: 2.4}, cut = [...doors, ...wins, ...arcade, ...slits];
  G.face([[0, GATE_TOP], [L, GATE_TOP], [L, EAVE], [L - IN, EAVE], [c + 0.35, APEX], [c - 0.35, APEX], [IN, EAVE], [0, EAVE]], [...cut, niche].map(h => outline(h)), 0, 'brick');
  for (const h of cut) G.rim(outline(h), -0.24, 0, 'brick', true);
  for (const h of [...arcade, ...slits]) G.blind(h, 'dark', 0.24);
  for (const h of doors) { G.glaze(h, {frame: 'frame', lights: 2, transoms: [10.15], bar: 0.08}); G.surround(h, 'stone', 0.3, 0.07); }
  for (const h of wins) { G.glaze(h, {frame: 'frame', lights: 2, transoms: [h.y1 - 0.6], bar: 0.08}); G.surround(h, 'stone', 0.2, 0.08); }
  G.band(c - 2.75, c + 2.75, 11.9, 12.1, 0.18, 'stone'); G.hood({t: c, w: 5.2, y0: 14, y1: 15.25, rise: 0.75}, 'red', 0.28, 0.1);
  G.band(c - 2.8, c + 2.8, 15.78, 15.95, 0.12, 'stone'); G.band(c - 2.5, c + 2.5, 16.72, 16.93, 0.16, 'stone'); G.box(c - 0.3, c + 0.3, 15.4, 16.0, 0, 0.16, 'stone');
  // the great arched loggia: a real recess with three round windows at its back
  G.rim(outline(niche), -0.95, 0, 'brick', true); G.surround(niche, 'stone', 0.4, 0.13);
  const lights = [round(c, 1.25, 17.1, 18.45), round(c - 1.3, 0.62, 17.1, 17.95), round(c + 1.3, 0.62, 17.1, 17.95)];
  G.wall(outline(niche), lights, 'red', -0.95, 0.12); for (const h of lights) G.glaze(h, {frame: 'frame', lights: h.w > 1 ? 2 : 1, depth: 0.12, bar: 0.07}, -0.95);
  // toothed stone corners and the gable's coping
  for (const sd of [0, 1]) {
    const x = (t: number) => (sd ? L - t : t), box = (t0: number, t1: number, y0: number, y1: number) => G.box(Math.min(x(t0), x(t1)), Math.max(x(t0), x(t1)), y0, y1, 0, 0.07, 'stone');
    box(0, 0.38, 8.7, EAVE); for (let y = 8.9; y < EAVE - 0.4; y += 1.02) box(0.38, 0.72, y, y + 0.5);
    const ring: XZ[] = [[-0.15, EAVE + 0.2], [-0.15, EAVE - 0.05], [IN + 0.1, EAVE - 0.05], [c - 0.33, APEX - 0.12], [c, APEX - 0.12], [c, APEX + 0.15], [c - 0.45, APEX + 0.15], [IN - 0.05, EAVE + 0.2]];
    G.slab(sd ? ring.map(([t, y]) => [L - t, y] as XZ).reverse() : ring, -0.3, 0.16, 'stone');
  }
  // side walls, saddle roof and the closed back above the main roof
  const Q = (t: number, o: number, y: number) => { const g = G.at(t, o); return [g[0], y, g[1]]; }, BK = -5.5, n = [Q(0, 1, 0)[0] - Q(0, 0, 0)[0], Q(0, 1, 0)[2] - Q(0, 0, 0)[2]], tg = [(Q(L, 0, 0)[0] - Q(0, 0, 0)[0]) / L, (Q(L, 0, 0)[2] - Q(0, 0, 0)[2]) / L];
  for (const [t, u, sd] of [[0, IN, -1], [L, L - IN, 1]] as const) {
    for (const [o0, o1, y] of [[0, -RIS - 0.15, GATE_TOP], [-RIS - 0.15, BK, TOP - 0.02]]) m.quad('brick', Q(t, o0, y), Q(t, o1, y), Q(t, o1, EAVE), Q(t, o0, EAVE), [tg[0] * sd, 0, tg[1] * sd]);
    m.quad('slate', Q(t, 0, EAVE), Q(u, 0, EAVE), Q(u, BK, EAVE), Q(t, BK, EAVE), [0, 1, 0]);
    m.quad('slate', Q(u, 0, EAVE), Q(c - sd * -0.35, 0, APEX), Q(c - sd * -0.35, BK, APEX), Q(u, BK, EAVE), [0, 1, 0]);
  }
  m.quad('slate', Q(c - 0.35, 0, APEX), Q(c + 0.35, 0, APEX), Q(c + 0.35, BK, APEX), Q(c - 0.35, BK, APEX), [0, 1, 0]);
  m.quad('brick', Q(0, BK, TOP - 0.02), Q(L, BK, TOP - 0.02), Q(L, BK, EAVE), Q(0, BK, EAVE), [-n[0], 0, -n[1]]);
  m.quad('brick', Q(IN, BK, EAVE), Q(L - IN, BK, EAVE), Q(c + 0.35, BK, APEX), Q(c - 0.35, BK, APEX), [-n[0], 0, -n[1]]);
  const mid = G.at(c, -0.05), f0 = fr(sm);
  beastAt(b, {...f0, origin: [mid[0], mid[1]]}, APEX + 0.1, 1.2);
}

// ---- house fronts -------------------------------------------------------------------------------------------------------
/** Loggia houses: arches in the attic, and whether a stone bay stands under them (strip c02, c05, c08, c10, c13, c16). */
const LOGGIA: Record<number, {n: number; bay: boolean}> = {2: {n: 3, bay: true}, 5: {n: 3, bay: false}, 8: {n: 4, bay: true}, 10: {n: 4, bay: true}, 13: {n: 3, bay: false}, 16: {n: 3, bay: true}};
/** Gable houses: how far the gable and its oriel stand off the middle of the house (strip c04, c06, c12, c14). */
const GABLE_AT: Record<number, number> = {4: -1.05, 6: 1.0, 12: -1.0, 14: 1.0};
/** First and second floors common to the gallery houses: three French windows, three T-windows (or two). */
function storeys(b: BuildingTools, k: number, s0: number, s1: number, kind: Kind, away = 0) {
  const sm = (s0 + s1) / 2 + away, W = s1 - s0, dt = W / 3.4, g = GABLE_AT[k];
  const top = (s: number) => { window(b, s, F2[0], F2[1], 1.05, {bars: 1, transom: 1.65}); relief(M, fr(s), 0, F2[1] + 0.05, ringOutline(1.5, 0.85, 0.2, 3), 0.1, 'red'); };
  if (kind === 'G') {
    // one wide three-light door under the oriel in a stone frame, one window axis beside it
    const side = sm - Math.sign(g) * 1.85;
    slab(b, fr(sm + g), 0, F1[1] + 0.06, 2.95, 0.28, 0.16, 'stone');
    for (const x of [-1.36, 1.36]) ledgeStrip(b, fr(sm + g), x, F1[0], 0.22, F1[1] - F1[0] + 0.06, 0.12, 'stone');
    window(b, sm + g, F1[0] + 0.05, F1[1], 2.3, {bars: 2, transom: 1.75, sill: false});
    window(b, side, F1[0], F1[1], 1.05, {head: 'round', bars: 1, transom: 1.75}); top(side);
    return;
  }
  const ts = kind === 'serre' || kind === 'serre21' ? [-dt * 0.75, dt * 0.75] : [-dt, 0, dt];
  for (const t of [-dt, 0, dt]) window(b, sm + t, F1[0], F1[1], t === 0 && kind === 'L' ? 1.2 : 1.05, {head: 'round', bars: 1, transom: 1.75});
  if (LOGGIA[k]?.bay) return; // the stone bay on the second floor
  for (const t of ts) top(sm + t);
}
/** Shallow stone bay of a loggia house: n lights with small lights over them, on a sill with consoles. */
function stoneBay(b: BuildingTools, sm: number, n: number, P: number) {
  const D = 0.45, w = n * P + 0.06, f = fr(sm);
  slab(b, f, 0, F2[0] + 0.2, w + 0.2, 0.22, D + 0.16, 'stone');
  for (let i = 0; i < n - 1; i++) slab(b, fr(sm + (i - (n - 2) / 2) * P), 0, F2[0] - 0.2, 0.26, 0.4, D - 0.05, 'stone');
  slab(b, f, 0, F2[0] + 0.42, w, 2.68, D, 'stone');
  slab(b, f, 0, F2[0] + 2.02, w + 0.1, 0.12, D + 0.1, 'stone');
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * P, lw = P - 0.34; // on the bay's own flat front, not on the curve
    for (const [y, h] of [[F2[0] + 0.5, 1.46], [F2[0] + 2.24, 0.62]]) { slab(b, f, t, y, lw, h, 0.06, 'frame', D); slab(b, f, t, y + 0.07, lw - 0.14, h - 0.14, 0.11, 'glass', D); }
    ledgeStrip(b, f, t, F2[0] + 0.57, 0.05, 1.32, 0.16, 'frame', D);
  }
}
/** White timber three-sided oriel on stone consoles (gable houses, nr 21's Raadhuisstraat gable). */
function timberOriel(b: BuildingTools, sm: number, y0 = 12.0, y1 = 14.8) {
  const D = 0.6, Wf = 1.5, Wb = 2.4, f = fr(sm), h = y1 - y0;
  const outline: [number, number][] = [[-Wb / 2, 0], [Wb / 2, 0], [Wf / 2, D], [-Wf / 2, D]];
  // plan prism: build as an extrusion of the trapezoid upward
  const shp = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ExtrudeGeometry(shp, {depth: h, bevelEnabled: false}); g.rotateX(-Math.PI / 2);
  put(b, f, g, 0, y0, -0.02, 'white');
  const cap = new T.ExtrudeGeometry(new T.Shape([[-Wb / 2 - 0.1, 0.05], [Wb / 2 + 0.1, 0.05], [Wf / 2 + 0.1, -D - 0.12], [-Wf / 2 - 0.1, -D - 0.12]].map(([x, z]) => new T.Vector2(x, z))), {depth: 0.18, bevelEnabled: false});
  cap.rotateX(-Math.PI / 2);
  const capLow = cap.clone();
  put(b, f, cap, 0, y1, -0.02, 'white');
  put(b, f, capLow, 0, y0 - 0.18, -0.02, 'white');
  for (const sd of [-0.5, 0.5]) slab(b, f, sd * 1.2, y0 - 0.85, 0.22, 0.67, 0.5, 'stone');
  // glazing on the front face and both cheeks
  slab(b, fr(sm, D), 0, y0 + 0.35, Wf - 0.3, h - 0.75, 0.06, 'glass');
  slab(b, fr(sm, D), 0, y0 + 1.75, Wf - 0.3, 0.06, 0.1, 'white');
  for (const sd of [-1, 1]) {
    const a = F.at(sm), tx = a.t[0], tz = a.t[1];
    const ang = Math.atan2(D, (Wb - Wf) / 2);
    // the cheek's outward normal: between the tangent side and the front normal
    const nx = sd * tx * Math.sin(ang) + a.n[0] * Math.cos(ang), nz = sd * tz * Math.sin(ang) + a.n[1] * Math.cos(ang);
    const mid = [a.p[0] + tx * sd * (Wb + Wf) / 4 + a.n[0] * D / 2, a.p[1] + tz * sd * (Wb + Wf) / 4 + a.n[1] * D / 2];
    const g2 = frame([mid[0], mid[1]], [nx, nz]);
    slab(b, g2, 0, y0 + 0.35, 0.42, h - 0.75, 0.06, 'glass');
  }
}

function attic(b: BuildingTools, m: Mesh, k: number, kind: Kind) {
  const s0 = CH[k], s1 = CH[k + 1], sm = (s0 + s1) / 2, W = s1 - s0;
  // stone belt under the attic, swept per house
  sweep(m, 'stone', s0, s1, [[0, BELT], [0.14, BELT], [0.14, BELT + 0.3], [0, BELT + 0.3]]);
  if (kind === 'L' || kind === 'corner55') {
    // the brick parapet stands clear above the flat roof (strip: 18.9 m), with a stone coping and three small stone lozenges
    sweep(m, 'brick', s0, s1, [[0, BELT + 0.3], [0, PARAPET], [-0.4, PARAPET], [-0.4, BELT + 0.3]]);
    sweep(m, 'stone', s0, s1, [[-0.46, PARAPET], [0.14, PARAPET], [0.14, PARAPET + 0.16], [-0.46, PARAPET + 0.16]]);
    // loggia: round arches on small stone columns over a stone balustrade, the recess dark
    // on nr 55 the turret takes the first 3.3 m of the front: the loggia stands beside it
    const {n, bay} = LOGGIA[k] ?? {n: 3, bay: false}, l0 = kind === 'corner55' ? s0 + 2.4 : s0, lm = (l0 + s1) / 2;
    const sp = Math.min(1.42, (s1 - l0 - 0.75) / n), aw = sp - 0.42, x = (i: number) => lm + (i - (n - 1) / 2) * sp, hw = n * sp / 2;
    for (let i = 0; i < n; i++) { relief(m, fr(x(i)), 0, 15.6, archOutline(aw, 1.5), 0.05, 'dark'); relief(m, fr(x(i)), 0, 16.5, ringOutline(aw + 0.42, 0.81, 0.21), 0.12, 'red'); }
    for (let i = 0; i <= n; i++) { const c = fr(lm + (i - n / 2) * sp); slab(b, c, 0, 15.6, 0.2, 0.85, 0.16, 'stone'); slab(b, c, 0, 16.42, 0.36, 0.2, 0.2, 'stone'); }
    if (bay || kind === 'corner55') {
      sweep(m, 'stone', lm - hw, lm + hw, [[0, 15.72], [0.22, 15.72], [0.22, 15.84], [0, 15.84]]);
      for (let i = 0; i < n; i++) for (let j = -1; j <= 1; j++) ledgeStrip(b, fr(x(i) + j * 0.3), 0, 15.3, 0.13, 0.42, 0.18, 'stone');
    }
    for (const t of [-1.45, 0, 1.45]) if (Math.abs(t) < hw) relief(m, fr(lm + t), 0, 17.95, [[-0.17, 0], [0, -0.17], [0.17, 0], [0, 0.17]], 0.05, 'stone');
    if (bay) stoneBay(b, sm, n, sp);
  } else if (kind === 'B') {
    ribbon(m, 'brick', s0, s1, 0, BELT + 0.3, () => LOW_PARAPET - 0.05);
    sweep(m, 'stone', s0, s1, [[-0.05, LOW_PARAPET - 0.1], [0.14, LOW_PARAPET - 0.1], [0.14, LOW_PARAPET + 0.12], [-0.05, LOW_PARAPET + 0.12]]);
    for (const t of [-1.95, -1.5, -0.45, 0, 0.45, 1.5, 1.95]) relief(m, fr(sm + t), 0, 15.75, archOutline(0.3, 0.6, 3), 0.05, 'dark');
  } else if (kind === 'G' || kind === 'gable21') {
    const apex = kind === 'gable21' ? 19.0 : 19.3, half = kind === 'G' ? 1.8 : W / 2 - 0.35, sh = kind === 'G' ? LOW_PARAPET : 16.4, gc = sm + (GABLE_AT[k] ?? 0);
    const top = (s: number) => { const t = Math.abs(s - gc); return t >= half ? sh : sh + (apex - sh) * (1 - t / half); };
    ribbon(m, 'brick', s0, s1, 0, BELT + 0.3, top, [gc, gc - half, gc + half]);
    // stone copings along both rakes, the apex finial and the corner piers (hoekpijlertjes)
    const fm = fr(gc);
    const rake = (sd: number): [number, number][] => [[0, apex - sh + 0.25], [sd * (half + 0.2), -0.05], [sd * (half + 0.2), -0.3], [0, apex - sh - 0.05]];
    for (const sd of [-1, 1]) poly(b, fm, 0, sh, rake(sd), 0.16, 'stone');
    for (const sd of [-1, 1]) { slab(b, fr(gc + sd * (half + 0.12)), 0, BELT + 0.3, 0.45, sh + 0.9 - BELT - 0.3, 0.13, 'brick'); slab(b, fr(gc + sd * (half + 0.12)), 0, sh + 0.9, 0.55, 0.25, 0.28, 'stone'); }
    beast(b, gc, 0.1, apex + 0.2, 0.9);
    // five-light window in an arched stone niche
    archSlab(b, fm, 0, 15.55, 2.4, 2.0, 0.05, 'stone', 0, 8);
    for (let i = -2; i <= 2; i++) slab(b, fr(gc + i * 0.44), 0, 15.7, 0.36, 1.2, 0.12, 'glass');
    slab(b, fm, 0, 15.62, 2.3, 0.08, 0.16, 'stone');
    if (kind === 'G') {
      const lo = s0 + 0.2, hi = s1 - 0.2, sd = Math.sign(GABLE_AT[k]), e0 = sd > 0 ? lo : gc + half + 0.38, e1 = sd > 0 ? gc - half - 0.38 : hi;
      sweep(m, 'stone', e0, e1, [[-0.05, sh], [0.14, sh], [0.14, sh + 0.16], [-0.05, sh + 0.16]]);
      for (const t of [-0.4, 0, 0.4]) relief(m, fr((e0 + e1) / 2 + t), 0, 15.75, archOutline(0.28, 0.6, 3), 0.05, 'dark');
    }
    // the cross roof (insteekkap) back into the mansard
    const a = F.at(gc), L = F.at(gc - half), R = F.at(gc + half), bk = -3.0;
    const P = (q: typeof a, o: number, y: number) => [q.p[0] + q.n[0] * o, y, q.p[1] + q.n[1] * o];
    m.quad('slate', P(L, -0.05, sh), P(a, -0.05, apex), P(a, bk, apex), P(L, bk, sh), [0, 1, 0]);
    m.quad('slate', P(R, -0.05, sh), P(a, -0.05, apex), P(a, bk, apex), P(R, bk, sh), [0, 1, 0]);
    m.tri('brick', P(L, bk, TOP), P(a, bk, apex), P(R, bk, TOP), [-a.n[0], 0, -a.n[1]]);
    if (kind === 'G') timberOriel(b, gc); else timberOriel(b, gc, 11.9, 14.6);
  } else if (kind === 'serre' || kind === 'serre21') {
    ribbon(m, 'brick', s0, s1, 0, BELT + 0.3, () => 15.75);
    // the later timber serre in the top: a white glazed box set back on the parapet
    const w = W - 1.0, f = fr(sm, -0.6), h = TOP + 0.15 - 15.75;
    slab(b, f, 0, 15.75, w, h, 0.6, 'white', -0.05);
    // six lights, kept 1.2 m in from the party walls (the neighbours' attic walls rise beside them)
    // nr 23-27 (serre21): five lights, the west one left blind by the party wall (the audit reads its parapet facet as taller)
    const gw = W - 2.4, n0 = kind === 'serre21' ? 1 : 0;
    for (let i = n0; i < 6; i++) slab(b, fr(sm - gw / 2 + gw * (i + 0.5) / 6, 0), 0, 16.15, gw / 6 - 0.14, 1.15, 0.06, 'glass', 0.0);
    sweep(m, 'stone', s0, s1, [[-0.05, 15.72], [0.14, 15.72], [0.14, 15.9], [-0.05, 15.9]]);
  }
}

function houses(b: BuildingTools, m: Mesh) {
  for (let k = 0; k < KINDS.length; k++) {
    const kind = KINDS[k], s0 = CH[k], s1 = CH[k + 1], sm = (s0 + s1) / 2;
    if (kind === 'centre') { pilaster(b, s0, DECK, PARAPET + 0.45); continue; }
    attic(b, m, k, kind);
    if (kind === 'corner55') corner55(b, m, s0, s1);
    else if (kind === 'gable21') corner21(b, m, s0, s1);
    else storeys(b, k, s0, s1, kind, k === 8 ? -0.3 : k === 10 ? 0.3 : 0);
    // the pilasters between houses rise above the attic to carry the beasts
    const tall = [k - 1, k].some(i => KINDS[i] === 'L' || KINDS[i] === 'corner55');
    if (k > 0) pilaster(b, s0, DECK, tall ? PARAPET + 0.45 : LOW_PARAPET + 0.3);
    if (k > 0 && tall) beast(b, s0, 0.1, PARAPET + 0.67, 0.8);
    void sm;
  }
}

// ---- corner 55 with the round tower (Keizersgracht) and corner 21 (Herengracht) --------------------------------------
function corner55(b: BuildingTools, m: Mesh, s0: number, s1: number) {
  const sm = (s0 + s1) / 2, f = fr(sm);
  // ground: shopfront in a stone surround; entresol: wide segmental window; storeys: two windows each
  // the shop light is an open retail bay (GAL_BAYS): the stone plinth stays left of it under the door, a threshold under it,
  // and the surround's bronze head over it
  const pl = (s1 - s0 - 1.0) / 2, g = bayAt(sm + 0.6 - 1.95); // the plinth's half width (centred on the chord)
  trim(m, 'stone', sm - pl, g.s0, BASE, 0.9, 0.2);
  trim(m, 'stone', g.s1, sm + pl, BASE, 0.9, 0.2);
  trim(m, 'stone', g.s0, g.s1, BASE, g.y0, 0.2);
  trim(m, 'bronze', g.s0 - 0.15, g.s1 + 0.15, g.y1, g.y1 + 0.15, 0.08);
  trim(m, 'bronze', g.s0 - 0.15, g.s0, 0.9, g.y1, 0.08);
  trim(m, 'bronze', g.s1, g.s1 + 0.15, 0.9, g.y1, 0.08);
  slab(b, f, 2.4, 0.1, 1.0, 2.9, 0.26, 'dark'); // left of the shop as seen from the street is +t: it stood across the open shop before
  segBand(b, f, 0, 7.6, 4.8, 0.6, 0.28, 0.12, 'red');
  slab(b, f, 0, 5.3, 4.4, 2.3, 0.08, 'frame'); slab(b, f, 0, 5.4, 4.2, 2.1, 0.13, 'glass');
  for (const t of [-0.8, 0.8]) slab(b, f, t, 5.4, 0.06, 2.1, 0.18, 'frame');
  sweep(m, 'stone', s0, s1, [[0, 4.45], [0.16, 4.45], [0.16, 4.75], [0, 4.75]]);
  for (const t of [-1.35, 1.35]) { window(b, sm + t, 9.0, 10.9, 1.0, {head: 'round'}); window(b, sm + t, 11.9, 14.0, 1.0, {transom: 1.5}); }
}

function tower(b: BuildingTools, m: Mesh) {
  // centre and radius from the 3DBAG cone pieces of pand 0363100012169304 (x -56.6..-53.4, z -42.9..-40.2), top 27.2 m
  const cx = -55.0, cz = -41.4, r = 1.65, y0 = 15.2, y1 = 20.8, apex = 27.2, N = 10; // ten facets: each over 1 m wide, a wall its window can stand on
  const ring = (rr: number, y: number) => Array.from({length: N}, (_, i) => [cx + rr * Math.cos(i / N * 2 * Math.PI), y, cz + rr * Math.sin(i / N * 2 * Math.PI)]);
  const band = (c: C, ra: number, ya: number, rb: number, yb: number) => {
    const A = ring(ra, ya), B = ring(rb, yb);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, mx = (A[i][0] + A[j][0]) / 2 - cx, mz = (A[i][2] + A[j][2]) / 2 - cz; m.quad(c, A[i], A[j], B[j], B[i], [mx, yb > ya ? (ra - rb) : (rb - ra), mz]); }
  };
  band('brick', 0.6, y0 - 1.3, r, y0);            // corbel out of the rounded corner
  band('brick', r, y0, r, y1);                    // the turret
  band('stone', r + 0.12, y1 - 0.15, r + 0.12, y1 + 0.2);
  for (let i = 0; i < N; i++) { const A = ring(r + 0.12, y1 + 0.2), B = ring(r, y1 + 0.2), j = (i + 1) % N; m.quad('stone', A[i], A[j], B[j], B[i], [0, 1, 0]); }
  band('stone', r + 0.12, y1 - 0.15, r, y1 - 0.15);
  // slate spire (flared at the foot) with a weather vane
  const C2 = [cx, apex, cz];
  const foot = ring(r + 0.05, y1 + 0.2), knee = ring(r - 0.25, y1 + 1.0);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.quad('slate', foot[i], foot[j], knee[j], knee[i], [foot[i][0] - cx, 1, foot[i][2] - cz]); m.tri('slate', knee[i], knee[j], C2, [knee[i][0] - cx, 0.5, knee[i][2] - cz]); }
  for (const a of [0.5, 2.1, 3.7, 5.3]) {
    const f = frame([cx + (r - 0.3) * Math.cos(a), cz + (r - 0.3) * Math.sin(a)], [Math.cos(a), Math.sin(a)]);
    archSlab(b, f, 0, y1 + 0.45, 0.45, 0.6, 0.35, 'slate', -0.1, 5); archSlab(b, f, 0, y1 + 0.5, 0.3, 0.42, 0.37, 'glass', -0.1, 5);
  }
  slab(b, frame([cx, cz], [0, -1]), 0, apex - 0.1, 0.06, 1.6, 0.06, 'dark', -0.03);
  slab(b, frame([cx, cz], [0, -1]), 0.25, apex + 1.0, 0.5, 0.3, 0.03, 'dark', -0.015);
  // turret windows
  // turret windows, each centred on one facet of the 16-gon (a window across a facet edge hangs off both)
  for (const a0 of [-0.6, -1.4, -2.2, -3.0]) {
    const a = (Math.round(a0 / (2 * Math.PI / N) - 0.5) + 0.5) * 2 * Math.PI / N, ap = r * Math.cos(Math.PI / N);
    const f = frame([cx + ap * Math.cos(a), cz + ap * Math.sin(a)], [Math.cos(a), Math.sin(a)]);
    slab(b, f, 0, 17.6, 0.55, 2.1, 0.08, 'frame'); slab(b, f, 0, 17.68, 0.45, 1.94, 0.12, 'glass');
    slab(b, f, 0, 19.9, 0.7, 0.2, 0.14, 'stone');
  }
  // rounded corner below: balcony on the entresol and the initialled shield (register)
  const cf = frame([-56.25, -42.55], [-0.6, -0.8]);
  slab(b, cf, 0, 7.3, 2.0, 0.25, 1.05, 'stone', -0.15);
  slab(b, cf, 0, 7.55, 2.0, 0.95, 0.06, 'green', 0.8);
  poly(b, cf, 0, 10.2, [[-0.45, 0.8], [0.45, 0.8], [0.45, 0.2], [0, -0.25], [-0.45, 0.2]], 0.16, 'stone');
}

function corner21(b: BuildingTools, m: Mesh, s0: number, s1: number) {
  const sm = (s0 + s1) / 2, f = fr(sm);
  // no gallery: stone ground floor with the shop, the big arched entresol window, one window over it, then the oriel
  // the shop is an open retail bay (GAL_BAYS): the stone ground floor stays either side of it, the bronze frame round its head
  const g = bayAt(sm - (s1 - s0 - 1.3) / 2);
  trim(m, 'stone', s0 + 0.2, g.s0, BASE, 1.0, 0.2);
  trim(m, 'stone', g.s1, s1 - 0.2, BASE, 1.0, 0.2);
  trim(m, 'stone', g.s0, g.s1, BASE, g.y0, 0.2);
  trim(m, 'bronze', g.s0 - 0.2, g.s1 + 0.2, g.y1, 4.0, 0.08);
  trim(m, 'bronze', g.s0 - 0.2, g.s0, 1.0, g.y1, 0.08);
  trim(m, 'bronze', g.s1, g.s1 + 0.2, 1.0, g.y1, 0.08);
  archSlab(b, f, 0, 4.6, 2.6, 2.4, 0.08, 'frame', 0, 8); archSlab(b, f, 0, 4.66, 2.45, 2.3, 0.13, 'glass', 0, 8);
  archBand(b, f, 0, 4.6, 3.1, 2.65, 0.25, 0.1, 'red', 0, 8);
  window(b, sm, 9.4, 10.9, 0.95, {head: 'round'});
  // the cut corner: stone pier, winged beasts holding a shield (register), up to the attic
  const cf = frame(CUT_CORNER.mid, CUT_CORNER.n);
  slab(b, cf, 0, BASE, 1.2, 4.6 - BASE, 0.2, 'stone');
  beastAt(b, frame([CUT_CORNER.mid[0] + CUT_CORNER.n[0] * 0.25, CUT_CORNER.mid[1] + CUT_CORNER.n[1] * 0.25], CUT_CORNER.n), 8.4, 1.1);
  poly(b, cf, 0, 7.6, [[-0.45, 0.8], [0.45, 0.8], [0.45, 0.2], [0, -0.25], [-0.45, 0.2]], 0.42, 'stone');
}

// ---- canal fronts -----------------------------------------------------------------------------------------------------
/** Window rows on a straight canal front from p to q (native), outward normal n. */
function canalFront(b: BuildingTools, p: XZ, q: XZ, n: XZ, rows: {y0: number; y1: number; ts: number[]; w: number; head?: 'round' | 'flat'; out?: number}[]) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), tg: XZ = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  // church-kit frame: tangent = (n.z, -n.x); place by absolute position along p->q
  for (const r of rows) for (const t of r.ts) {
    const o = r.out ?? 0, at: XZ = [p[0] + tg[0] * t + n[0] * o, p[1] + tg[1] * t + n[1] * o], f = frame(at, n), h = r.y1 - r.y0;
    if (r.head === 'round') { relief(M, f, 0, r.y0 - 0.04, archOutline(r.w + 0.18, h + 0.1), 0.08, 'frame'); relief(M, f, 0, r.y0, archOutline(r.w, h), 0.13, 'glass'); relief(M, f, 0, r.y0 - 0.04, ringOutline(r.w + 0.6, h + 0.3, 0.22), 0.1, 'red'); }
    else { slab(b, f, 0, r.y0 - 0.04, r.w + 0.18, h + 0.08, 0.08, 'frame'); slab(b, f, 0, r.y0, r.w, h, 0.13, 'glass'); }
    ledgeStrip(b, f, 0, r.y0 - 0.14, r.w + 0.3, 0.1, 0.2, 'stone');
    ledgeStrip(b, f, 0, r.y0 + Math.min(1.6, h * 0.6), r.w, 0.06, 0.18, 'frame');
  }
}

function canalFronts(b: BuildingTools, m: Mesh) {
  // Keizersgracht: the long west edge of the union ring (BAG), from the tower corner south to Keizersgracht 201
  const ring = SRC.nativeRing;
  const west = ring.filter(p => p[0] < -56.4).sort((a, c) => a[1] - c[1]);
  const pN = west[0], pS = west[west.length - 1];
  const nW: XZ = (() => { const dx = pS[0] - pN[0], dz = pS[1] - pN[1], L = Math.hypot(dx, dz); return [dz / L, -dx / L]; })();
  const n: XZ = nW[0] < 0 ? nW : [-nW[0], -nW[1]];
  const L = Math.hypot(pS[0] - pN[0], pS[1] - pN[1]);
  // church-kit frame tangent at this face is (n.z, -n.x): facing west, the viewer's right is north, so walk from the south end
  const p = pS, q = pN; void q;
  const at = (z: number) => L - (z - pN[1]) / ((pS[1] - pN[1]) / L); // distance from the south end for a z on the line
  const zs = {k201: [-14.5, -7.2], k199: [-20.8, -14.5], k197: [-32.1, -20.8], c55: [pN[1] + 1.4, -32.1]};
  const mid = (r: number[]) => at((r[0] + r[1]) / 2);
  const span = (r: number[]) => Math.abs(r[1] - r[0]);
  void span;
  const rows = [
    // 55's Keizersgracht side: a wide arched entresol window, two storeys of three windows, the oriel and the gable
    {y0: 5.0, y1: 7.4, ts: [mid(zs.c55) - 2.0, mid(zs.c55) + 2.0], w: 2.6, head: 'round' as const},
    {y0: 8.6, y1: 10.8, ts: [mid(zs.c55) - 2.6, mid(zs.c55), mid(zs.c55) + 2.6], w: 1.0, head: 'round' as const},
    {y0: 11.8, y1: 14.0, ts: [mid(zs.c55) - 2.6, mid(zs.c55) + 2.6], w: 1.0},
    // Keizersgracht 197: two round entresol windows, four round first-floor windows, four square second-floor windows
    {y0: 4.6, y1: 6.6, ts: [mid(zs.k197) - 2.6, mid(zs.k197) + 2.6], w: 1.3, head: 'round' as const},
    {y0: 7.9, y1: 10.2, ts: [-3.9, -1.3, 1.3, 3.9].map(t => mid(zs.k197) + t), w: 1.05, head: 'round' as const},
    {y0: 11.1, y1: 13.3, ts: [-3.9, -1.3, 1.3, 3.9].map(t => mid(zs.k197) + t), w: 1.05},
    // 199: three window axes
    {y0: 5.0, y1: 7.0, ts: [-1.8, 0, 1.8].map(t => mid(zs.k199) + t), w: 1.0, head: 'round' as const},
    {y0: 8.2, y1: 10.4, ts: [-1.8, 0, 1.8].map(t => mid(zs.k199) + t), w: 1.0, head: 'round' as const},
    {y0: 11.4, y1: 13.6, ts: [-1.8, 0, 1.8].map(t => mid(zs.k199) + t), w: 1.0},
    // 201: big arched ground window between two doors, three round windows over it, the five-light top window
    {y0: 1.0, y1: 4.2, ts: [mid(zs.k201)], w: 2.6, head: 'round' as const, out: 0.1},
    {y0: 5.6, y1: 8.0, ts: [-2.0, 0, 2.0].map(t => mid(zs.k201) + t), w: 1.0, head: 'round' as const},
    {y0: 9.0, y1: 11.2, ts: [-2.0, 0, 2.0].map(t => mid(zs.k201) + t), w: 1.0, head: 'round' as const},
    {y0: 12.4, y1: 14.0, ts: [-1.6, -0.8, 0, 0.8, 1.6].map(t => mid(zs.k201) + t), w: 0.62},
  ];
  canalFront(b, p, [pN[0], pN[1]], n, rows);
  // shop and doors at the foot, stone plinth, 201's grey stone ground floor
  const fAt = (t: number) => frame([p[0] + (pN[0] - p[0]) / L * t, p[1] + (pN[1] - p[1]) / L * t], n);
  slab(b, fAt(mid(zs.k201)), 0, BASE, 6.2, 4.6 - BASE, 0.1, 'stone');
  for (const t of [-2.4, 2.4]) slab(b, fAt(mid(zs.k201) + t), 0, 0.3, 0.95, 2.5, 0.14, 'dark');
  slab(b, fAt(mid(zs.k197)), 0, BASE, 9.6, 3.8 - BASE, 0.1, 'stone');
  slab(b, fAt(mid(zs.k197) - 1.0), 0, 0.4, 6.0, 3.0, 0.14, 'glass');
  slab(b, fAt(mid(zs.k197) + 3.6), 0, 0.3, 1.0, 2.6, 0.14, 'dark');
  slab(b, fAt(mid(zs.c55)), 0, BASE, 8.0, 4.2 - BASE, 0.1, 'stone');
  slab(b, fAt(mid(zs.c55)), 0, 0.5, 6.6, 3.3, 0.14, 'glass');
  // 55's Keizersgracht gable with the carved cock beside it (register; Commons 2024-11-25 photo 2)
  {
    const tc = mid(zs.c55), f = fAt(tc), sh = TOP, apex = 20.0, half = 3.6;
    poly(b, f, 0, sh, [[-half, 0], [half, 0], [half, 0.6], [0, apex - sh], [-half, 0.6]], 0.3, 'brick', -0.3);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [half + 0.2, 0.55], [half + 0.2, 0.3], [0, apex - sh - 0.05]], 0.14, 'stone', 0.0);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [-half - 0.2, 0.55], [-half - 0.2, 0.3], [0, apex - sh - 0.05]], 0.14, 'stone', 0.0);
    relief(M, f, 0, sh + 0.3, archOutline(1.6, 1.4, 6), 0.06, 'glass'); // no sunk back: the 3DBAG roof prism starts right behind the gable
    const ck = fAt(tc + half + 0.4);
    poly(b, ck, 0, sh + 0.55, [[-0.35, 0], [0.3, 0], [0.42, 0.45], [0.2, 0.62], [0.28, 0.95], [0.12, 1.05], [-0.05, 0.85], [-0.4, 0.55]], 0.3, 'stone', -0.15);
  }
  // 199's gable over its three axes and 201's raised top
  {
    // 0.2 m proud of the BAG line: 3DBAG's gable piece reaches to 0.12 m behind it, so a gable on the line sat inside the roof
    const tc = mid(zs.k199), f = fAt(tc), sh = 15.45, apex = 18.9, half = 3.0, go = 0.2;
    poly(b, f, 0, sh, [[-half, 0], [half, 0], [0, apex - sh]], 0.3 + go, 'brick', -0.3);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [half + 0.2, -0.05], [half + 0.2, -0.3], [0, apex - sh - 0.05]], 0.14, 'stone', go);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [-half - 0.2, -0.05], [-half - 0.2, -0.3], [0, apex - sh - 0.05]], 0.14, 'stone', go);
    relief(M, f, 0, sh + 0.5, archOutline(1.4, 1.5, 6), 0.13, 'glass', go);
  }
  // the painted name plaque on 201 (register: "geschilderde plaquette met naamvermelding")
  slab(b, fAt(mid(zs.k201)), 0, 11.58, 3.6, 0.6, 0.1, 'white', 0.12);
  slab(b, fAt(mid(zs.k201)), 0, 11.73, 3.2, 0.3, 0.06, 'red', 0.22);

  // Herengracht: the east edge of nr 21, with UTRECHT in stone letters over the entresol window
  const east = ring.filter(p => p[0] > 42.25).sort((a, c) => a[1] - c[1]);
  const e0 = east[0], e1 = east[east.length - 1], LE = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
  // BAG draws this front with 0.2-0.3 m stoop and cellar-light jogs either side of the straight line e0-e1; a brick face
  // 0.28 m proud of the line (ahead of every jog) carries the openings, so no window spans a recess
  const HO = 0.28, nE: XZ = [(e1[1] - e0[1]) / LE, -(e1[0] - e0[0]) / LE];
  const eN: XZ = [e0[0] + nE[0] * HO, e0[1] + nE[1] * HO], eS: XZ = [e1[0] + nE[0] * HO, e1[1] + nE[1] * HO];
  const eAt = (t: number) => frame([eN[0] + (eS[0] - eN[0]) / LE * t, eN[1] + (eS[1] - eN[1]) / LE * t], nE);
  const em = LE / 2;
  put(b, eAt(em), new T.BoxGeometry(LE, TOP + 0.15 - BASE, HO + 0.35).translate(0, (TOP + 0.15 - BASE) / 2, -(HO + 0.35) / 2), 0, BASE, 0, 'brick');
  slab(b, eAt(em), 0, BASE, LE - 0.4, 1.4 - BASE, 0.14, 'stone');
  for (const t of [em - 2.2, em + 2.6]) slab(b, eAt(t), 0, 0.3, 1.0, 2.6, 0.22, 'dark');
  archSlab(b, eAt(em - 0.4), 0, 5.4, 3.0, 4.2, 0.08, 'frame', 0, 8); archSlab(b, eAt(em - 0.4), 0, 5.48, 2.84, 4.05, 0.13, 'glass', 0, 8);
  archBand(b, eAt(em - 0.4), 0, 5.4, 3.5, 4.45, 0.25, 0.1, 'red', 0, 8);
  letters(b, eAt(em - 0.4), 'UTRECHT', 0, 10.85, 0.01, 0.075, 0.08, 'stone');
  canalFront(b, eN, eS, nE, [
    {y0: 12.0, y1: 13.7, ts: [em - 2.4, em + 0.0, em + 2.4], w: 1.0, head: 'round'},
    {y0: 14.8, y1: 16.6, ts: [em - 1.4, em + 1.4], w: 0.95},
  ]);
  {
    const f = eAt(em), sh = TOP, apex = 19.6, half = LE / 2 - 0.3;
    poly(b, f, 0, sh, [[-half, 0], [half, 0], [half, 0.7], [0, apex - sh], [-half, 0.7]], 0.3, 'brick', -0.3);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [half + 0.2, 0.65], [half + 0.2, 0.4], [0, apex - sh - 0.05]], 0.14, 'stone', 0.0);
    poly(b, f, 0, sh, [[0, apex - sh + 0.25], [-half - 0.2, 0.65], [-half - 0.2, 0.4], [0, apex - sh - 0.05]], 0.14, 'stone', 0.0);
    for (let i = -1; i <= 1; i++) relief(M, eAt(em + i * 0.9), 0, sh + 0.35, archOutline(0.55, 1.0, 4), 0.14, 'dark');
  }
}

export function buildRaadhuisstraatGalerij(_w: number, _d: number, b: BuildingTools) {
  const m = new Mesh();
  M = m;
  // stagger the hidden back planes of layered trims (frame behind glass behind bronze) so they are not coplanar
  setSink(0.04, true);
  massing(b, m);
  gallery(b, m);
  centreGate(b, m);
  houses(b, m);
  tower(b, m);
  canalFronts(b, m);
  m.flush(b);
  setSink(0);
}
