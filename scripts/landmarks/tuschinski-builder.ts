import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archBand, archSlab, getSink, letters, poly, put, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {cantedBayFacets, cantedBayOutline} from '../../src/canalRecall/landmarks/cantedBay';
import {domeProfile} from '../../src/canalRecall/landmarks/roundTower';
import {bowBayFacets, bowBayOutline, fanRailing, finCrown, tuskCorbelProfile, type TO} from '../../src/canalRecall/landmarks/expressionistFront';
import footprints from './cinema-palace-footprints.json';
import specs from './cinema-palace-specs.json';

/**
 * PATHE TUSCHINSKI, Reguliersbreestraat 26-34 (BAG pand 0363100012168188, 1921, H.L. de Jong; rijksmonument). The
 * Reguliersbreestraat front: two towers flanking a recessed centre, the whole front in brown-grey glazed stone and tile.
 * Each tower carries stacked canted oriels with copper frames, a ribbed "wave" shelf over its door, ribbed pilaster
 * bundles at its corners, a crown of pointed fins and, set back on the roof, a fluted drum with a copper helmet dome, an
 * open lantern of four ribs and a gilt spire. The centre carries the canopy with PATHE, the gilt THEATER TUSCHINSKI
 * lettering, five carved tusk corbels under a four-light bow oriel, a round-arched balcony recess with a mask over it, a
 * corbelled frieze of hanging scales and, as the crown, an openwork copper railing of scalloped fans with gilt drops.
 * Bronze lamp standards stand on poster pedestals at the four tower corners; gilt lanterns flank the entrance.
 *
 * Read from the Gemeente Amsterdam panoramas (CC BY 4.0), rectified onto the BAG front at ~49 px/m
 * (artifacts/landmark-tone/r2/tuschinski/front/ in the landmark-tone lane, 2022-12-15 TMX7316010203-002858_pano_0000_000014
 * and 2022-04-22 TMX7316010203-002537_pano_0000_000577): h = (1468 - y) / 49 above the pavement, t = (x - 100) / 49 from
 * the east corner. The tower crowns, read where the rectified crops cut them off, from perspective cuts of the 2025-06-19
 * run (recording_2025-06-19_03-28-47_01618 from the east at 30 m, _01602 from the west at 41 m): drum 21.4-23.6 m, dome
 * to 27.0 m, lantern to 29.6 m, spire to 31 m (3DBAG LoD2.2 keeps points up to 33-37 m over the towers: the spires).
 * Plan from the BAG/OSM ring: the towers 4.0 and 3.9 m wide and 0.28 m proud of the centre.
 *
 * The auditorium body behind (the OSM ring extruded to 19 m, two hipped roofs and the stage tower) is the earlier
 * cinema-palace builder's, kept as it was.
 */
type C = Parameters<BuildingTools['add']>[1];
const spec = specs.find(s => s.id === 'tuschinski')!, source = footprints.find(f => f.id === 'tuschinski')!, anchor = spec.footprint.centre;
const coord = ([lng, lat]: number[]): [number, number] => [(lng - anchor[0]) * 111320 * Math.cos(anchor[1] * Math.PI / 180), -(lat - anchor[1]) * 110540];
const RING = source.ring.map(coord);

/** BAG front corners: east (19.33, -25.85) and west (6.09, -31.94) in local east/south metres. */
const nearest = (p: [number, number]) => RING.reduce((a, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? q : a));
const EAST = nearest([19.33, -25.85]), WEST = nearest([6.09, -31.94]);
export const W = Math.hypot(WEST[0] - EAST[0], WEST[1] - EAST[1]);
const TAN: [number, number] = [(WEST[0] - EAST[0]) / W, (WEST[1] - EAST[1]) / W];
/** Front frame: t from the east corner (the viewer's left, facing the front from the street), out towards the street. */
export const F: Frame = {origin: EAST, tangent: TAN, n: [-TAN[1], TAN[0]]};

/** Tower axes, half-widths, the tower face (just proud of the BAG line) and the recessed centre plane. */
export const TOWERS = [2.0, W - 1.98];
const TH = 1.94, FT = 0.12, PC = -0.28, C0 = 4.0, C1 = W - 3.96, CX = (C0 + C1) / 2;
/** Measured heights (m above the pavement). */
export const Y = {
  towerRoof: 21.4, finBase: 20.4, finLow: 1.6, finHigh: 2.7, drumTop: 23.6, domeTop: 27.0, lanternTop: 29.6, spireTop: 31.0,
  door: [0.45, 3.0], wave: [3.4, 4.9], window: [5.3, 7.4], apron: [7.5, 8.3], lowOriel: [8.3, 12.4], upOriel: [13.2, 16.1], fin: [16.3, 18.4], topWindow: [18.5, 20.0],
  entrance: [0.55, 3.4], canopy: 3.4, sign: [4.4, 5.0], corbels: [5.0, 7.6], bow: [7.6, 12.9], arch: [12.9, 15.8], mask: 15.7, frieze: [16.0, 18.9], parapet: 19.4, railing: 20.85,
};

/** A frame on a face of the front: 'front' (towards the street) or a side face turned 'left' (east) / 'right' (west). */
function faceFrame(t: number, out: number, face: 'front' | 'left' | 'right'): Frame {
  const o: [number, number] = [F.origin[0] + F.tangent[0] * t + F.n[0] * out, F.origin[1] + F.tangent[1] * t + F.n[1] * out];
  if (face === 'front') return {origin: o, tangent: F.tangent, n: F.n};
  if (face === 'left') return {origin: o, tangent: F.n, n: [-F.tangent[0], -F.tangent[1]]};
  return {origin: o, tangent: [-F.n[0], -F.n[1]], n: F.tangent};
}

/** A box in the front frame centred at (t, out) with its rotation about y (radians, + turns the face towards +t). */
function boxAt(b: BuildingTools, t: number, y: number, out: number, w: number, h: number, d: number, c: C, rot = 0) {
  const g = new T.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  if (rot) g.rotateY(rot);
  put(b, F, g, t, y, out, c);
}

/** A straight bar in the wall plane between two (t, y) points, `th` thick and `d` deep, its back at `out`. */
function bar(b: BuildingTools, f: Frame, a: [number, number], z: [number, number], th: number, d: number, c: C, out: number) {
  const len = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const g = new T.BoxGeometry(th, len + th, d).translate(0, len / 2, d / 2).rotateZ(-Math.atan2(z[0] - a[0], z[1] - a[1]));
  put(b, f, g, a[0], a[1], out, c);
}

/** A prism on a plan outline in (t, o) from y0 to y1, in the front frame (outline closed along the wall). */
function planPrism(b: BuildingTools, outline: TO[], y0: number, y1: number, out: number, c: C, grow = 0) {
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length;
  const s = new T.Shape(outline.map(([t, o]) => new T.Vector2(t - cx + Math.sign(t - cx) * grow, -(o + (o > 0.01 ? grow : -0.15)))));
  const g = new T.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false}).rotateX(-Math.PI / 2);
  put(b, F, g, cx, y0, out, c);
}

/** Glazing on the facets of a bay: a copper frame, the glass, a mullion and a transom per light. */
function glazeFacets(b: BuildingTools, facets: {centre: TO; width: number; angle: number}[], y0: number, y1: number, out: number, o: {lights?: number; transom?: number; glass?: C; frame?: C} = {}) {
  const glass = o.glass ?? 'glass', frame = o.frame ?? 'frame', h = y1 - y0;
  for (const fc of facets) {
    const w = fc.width - 0.28, [t, oo] = fc.centre, n: TO = [Math.sin(fc.angle), Math.cos(fc.angle)];
    const at = (off: number, along: number): [number, number] => [t + n[0] * off + Math.cos(fc.angle) * along, oo + n[1] * off - Math.sin(fc.angle) * along];
    const [gt, go] = at(0.03, 0);
    boxAt(b, gt, y0, out + go, w, h, 0.06, frame, fc.angle);
    const [g2t, g2o] = at(0.08, 0);
    boxAt(b, g2t, y0 + 0.07, out + g2o, w - 0.12, h - 0.14, 0.04, glass, fc.angle);
    const lights = o.lights ?? 1;
    for (let k = 1; k < lights; k++) { const [mt, mo] = at(0.13, -w / 2 + (w * k) / lights); boxAt(b, mt, y0, out + mo, 0.07, h, 0.05, frame, fc.angle); }
    if (o.transom) { const [tt, to] = at(0.13, 0); boxAt(b, tt, o.transom, out + to, w, 0.07, 0.05, frame, fc.angle); }
  }
}

/** One tower: shaft, pilaster bundles, door, wave shelf, window, two oriels, copper fin bay, top window, crown and dome. */
function tower(b: BuildingTools, tc: number) {
  const t0 = tc - TH, t1 = tc + TH, depth = 4.52;
  slab(b, F, tc, 0, 2 * TH, Y.towerRoof, depth, 'stone', FT - depth);
  // ribbed pilaster bundles up the two corners, each a broad strip with two narrow ribs on it
  for (const s of [-1, 1]) {
    const tp = tc + s * (TH - 0.3);
    slab(b, F, tp, 0.45, 0.6, Y.towerRoof - 0.45, 0.16, 'stone', FT);
    for (const k of [-0.15, 0.15]) slab(b, F, tp + k, 0.6, 0.1, Y.towerRoof - 0.6, 0.12, 'stone', FT + 0.16);
  }
  // plinth
  slab(b, F, tc, 0, 2 * TH, 0.45, 0.22, 'stone', FT);
  // door: dark leaf in a stone surround, two steps
  slab(b, F, tc, Y.door[0], 1.6, Y.door[1] - Y.door[0] + 0.25, 0.14, 'stone', FT);
  slab(b, F, tc, Y.door[0], 1.3, Y.door[1] - Y.door[0], 0.06, 'dark', FT + 0.14);
  slab(b, F, tc, 0, 1.6, 0.22, 0.6, 'stone', FT);
  // the ribbed wave shelf over the door: five corbelled courses, each further out
  for (let k = 0; k < 5; k++) slab(b, F, tc, Y.wave[0] + k * 0.3, 2.5 + k * 0.06, 0.26, 0.22 + k * 0.15, 'stone', FT);
  // ground-storey window in a copper frame
  slab(b, F, tc, Y.window[0], 1.55, Y.window[1] - Y.window[0], 0.07, 'frame', FT);
  slab(b, F, tc, Y.window[0] + 0.07, 1.41, Y.window[1] - Y.window[0] - 0.14, 0.05, 'glass', FT + 0.07);
  slab(b, F, tc, Y.window[0], 0.07, Y.window[1] - Y.window[0], 0.12, 'frame', FT + 0.07);
  // apron under the lower oriel: stepped like the wave shelf
  for (let k = 0; k < 3; k++) slab(b, F, tc, Y.apron[0] + k * 0.27, 1.5 + k * 0.4, 0.27, 0.25 + k * 0.17, 'stone', FT);
  // lower oriel (canted, three lights per front facet, louvred side lights)
  const low = {t: tc, base: 2.4, front: 1.5, out: 0.62};
  planPrism(b, cantedBayOutline(low), Y.lowOriel[0], Y.lowOriel[1], FT, 'stone');
  glazeFacets(b, cantedBayFacets(low), Y.lowOriel[0] + 0.25, Y.lowOriel[1] - 0.3, FT, {lights: 2, transom: 11.0});
  planPrism(b, cantedBayOutline(low), Y.lowOriel[1], Y.lowOriel[1] + 0.22, FT, 'stone', 0.08);
  // upper oriel on a stone apron
  const up = {t: tc, base: 2.2, front: 1.3, out: 0.5};
  for (let k = 0; k < 2; k++) slab(b, F, tc, Y.upOriel[0] + k * 0.22, 1.6 + k * 0.4, 0.22, 0.25 + k * 0.2, 'stone', FT);
  planPrism(b, cantedBayOutline(up), Y.upOriel[0] + 0.44, Y.upOriel[1], FT, 'stone');
  glazeFacets(b, cantedBayFacets(up), Y.upOriel[0] + 0.6, Y.upOriel[1] - 0.25, FT, {lights: 2, transom: 15.2});
  planPrism(b, cantedBayOutline(up), Y.upOriel[1], Y.upOriel[1] + 0.2, FT, 'stone', 0.06);
  // copper-framed glazed fin bay with diagonal ribs (the "lantern" under the top window)
  const fin = {t: tc, base: 1.9, front: 1.1, out: 0.45};
  planPrism(b, cantedBayOutline(fin), Y.fin[0] - 0.15, Y.fin[0], FT, 'stone', 0.05);
  glazeFacets(b, cantedBayFacets(fin), Y.fin[0], Y.fin[1], FT, {lights: 1});
  const ff = faceFrame(tc, FT + fin.out + 0.1, 'front');
  for (const s of [-1, 1]) bar(b, ff, [s * 0.5, Y.fin[0] + 0.1], [s * 0.05, Y.fin[1]], 0.06, 0.06, 'copper', 0);
  bar(b, ff, [0, Y.fin[0] + 0.1], [0, Y.fin[1]], 0.06, 0.06, 'copper', 0);
  // top window, recessed between the pilaster bundles; sunk only 4 cm, so it stays clear of the body roof at 19 m behind the face
  const sunk = getSink();
  setSink(0.04);
  slab(b, F, tc, Y.topWindow[0], 1.15, Y.topWindow[1] - Y.topWindow[0], 0.07, 'frame', FT);
  slab(b, F, tc, Y.topWindow[0] + 0.07, 1.01, Y.topWindow[1] - Y.topWindow[0] - 0.14, 0.05, 'glass', FT + 0.07);
  setSink(sunk, true);
  // crown: a ring of pointed fins rising to the corners on the front and the two sides
  const finsOn = (f: Frame, a: number, z: number, count: number) => {
    for (const fn of finCrown({t0: a, t1: z, count, low: Y.finLow, high: Y.finHigh})) {
      const hw = fn.w / 2 - 0.05;
      poly(b, f, fn.t, Y.finBase, [[-hw, 0], [hw, 0], [hw * 0.8, fn.h * 0.7], [0.05, fn.h], [-0.05, fn.h * 0.96], [-hw * 0.8, fn.h * 0.66]], 0.42, 'stone', -0.2);
    }
  };
  finsOn(faceFrame(0, FT, 'front'), t0, t1, 6);
  finsOn(faceFrame(t0, FT, 'left'), -depth, 0, 6);
  finsOn(faceFrame(t1, FT, 'right'), 0, depth, 6);
  // set-back drum, helmet dome, open lantern and gilt spire
  const dc = FT - 2.2, R = 1.55;
  put(b, F, new T.CylinderGeometry(R, R, Y.drumTop - Y.towerRoof, 16).translate(0, (Y.drumTop - Y.towerRoof) / 2, 0), tc, Y.towerRoof, dc, 'stone');
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    put(b, F, new T.BoxGeometry(0.16, Y.drumTop - Y.towerRoof - 0.3, 0.16).translate(Math.sin(a) * (R + 0.04), (Y.drumTop - Y.towerRoof - 0.3) / 2, Math.cos(a) * (R + 0.04)).rotateY(0), tc, Y.towerRoof + 0.15, dc, 'stone');
  }
  put(b, F, new T.CylinderGeometry(R + 0.16, R + 0.16, 0.18, 16), tc, Y.drumTop - 0.09, dc, 'gold');
  const prof = domeProfile({radius: R + 0.1, rise: Y.domeTop - Y.drumTop, exponent: 2.3, steps: 8, neck: 0.3}).map(([r, y]) => new T.Vector2(r, y));
  put(b, F, new T.LatheGeometry(prof, 16), tc, Y.drumTop, dc, 'copper');
  // meridian ribs on the dome
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const pts = domeProfile({radius: R + 0.16, rise: Y.domeTop - Y.drumTop + 0.05, exponent: 2.3, steps: 5, neck: 0.34});
    for (let i = 0; i < pts.length - 1; i++) {
      const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], len = Math.hypot(r1 - r0, y1 - y0);
      const g = new T.BoxGeometry(0.09, len, 0.07).translate(0, len / 2, 0).rotateZ(Math.atan2(r0 - r1, y1 - y0)).translate(r0, y0, 0).rotateY(a - Math.PI / 2);
      put(b, F, g, tc, Y.drumTop, dc, 'bronze');
    }
  }
  const lb = Y.domeTop, lh = Y.lanternTop - lb;
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const g = new T.BoxGeometry(0.1, lh, 0.1).translate(0, lh / 2, 0).rotateZ(0.12).translate(0.42, 0, 0).rotateY(a);
    put(b, F, g, tc, lb, dc, 'copper');
  }
  put(b, F, new T.TorusGeometry(0.25, 0.05, 4, 12).rotateX(Math.PI / 2), tc, lb + lh * 0.62, dc, 'gold');
  put(b, F, new T.CylinderGeometry(0.06, 0.2, Y.spireTop - Y.lanternTop, 6).translate(0, (Y.spireTop - Y.lanternTop) / 2, 0), tc, Y.lanternTop - 0.1, dc, 'gold');
  put(b, F, new T.SphereGeometry(0.17, 8, 5), tc, Y.lanternTop + 0.25, dc, 'gold');
}

/** Bronze lamp standard on a stone poster pedestal, at the foot of a tower corner. */
function lampStandard(b: BuildingTools, t: number, out: number) {
  slab(b, F, t, 0, 0.7, 2.6, 0.45, 'stone', out);
  slab(b, F, t, 0.85, 0.5, 1.5, 0.05, 'dark', out + 0.45);
  slab(b, F, t, 0.95, 0.4, 1.3, 0.04, 'red', out + 0.5);
  const o = out + 0.25;
  put(b, F, new T.CylinderGeometry(0.1, 0.16, 4.7, 8).translate(0, 2.35, 0), t, 2.6, o, 'bronze');
  for (const y of [3.3, 4.4, 5.5, 6.6]) put(b, F, new T.CylinderGeometry(0.2, 0.14, 0.32, 8), t, y, o, 'bronze');
  put(b, F, new T.BoxGeometry(0.9, 0.08, 0.08), t, 7.25, o, 'bronze');
  for (const dt of [-0.42, 0, 0.42]) {
    put(b, F, new T.CylinderGeometry(0.03, 0.03, 0.35, 4).translate(0, 0.17, 0), t + dt, 7.28, o, 'bronze');
    put(b, F, new T.SphereGeometry(0.17, 8, 6), t + dt, 7.78, o, 'white');
    put(b, F, new T.ConeGeometry(0.16, 0.22, 8).translate(0, 0.11, 0), t + dt, 7.92, o, 'bronze');
  }
}

/** The recessed centre: entrance, canopy, lettering, corbels, bow oriel, arch, mask, frieze, railing. */
function centre(b: BuildingTools) {
  const cw = C1 - C0;
  // entrance: dark recess behind a wrought-iron gate, three steps up
  slab(b, F, CX, Y.entrance[0], 4.8, Y.entrance[1] - Y.entrance[0], 0.06, 'dark', PC);
  for (let k = 0; k <= 16; k++) slab(b, F, CX - 2.3 + (4.6 * k) / 16, Y.entrance[0] + 0.1, 0.05, Y.entrance[1] - Y.entrance[0] - 0.25, 0.05, 'bronze', PC + 0.06);
  for (const y of [1.3, 2.4]) slab(b, F, CX, Y.entrance[0] + y, 4.6, 0.06, 0.05, 'bronze', PC + 0.06);
  for (let k = 0; k < 3; k++) slab(b, F, CX, k * 0.18, 5.2, 0.18, 1.0 - k * 0.3, 'stone', PC);
  // canopy: dark deck and fascia, PATHE in gilt letters
  slab(b, F, CX, Y.canopy, 5.3, 0.16, 1.55, 'bronze', PC);
  slab(b, F, CX, Y.canopy - 0.05, 5.4, 0.62, 0.1, 'bronze', PC + 1.55);
  slab(b, F, CX, Y.canopy + 0.57, 5.4, 0.06, 0.16, 'gold', PC + 1.53);
  letters(b, F, 'PATHE', CX, Y.canopy + 0.04, PC + 1.65, 0.04, 0.05, 'gold', 0.06);
  // THEATER TUSCHINSKI on a dark band over the canopy
  slab(b, F, CX, Y.sign[0], 5.5, Y.sign[1] - Y.sign[0], 0.12, 'dark', PC);
  letters(b, F, 'THEATER TUSCHINSKI', CX, Y.sign[0] + 0.08, PC + 0.12, 0.046, 0.05, 'gold', 0.064);
  // gilt lanterns either side of the entrance
  for (const s of [-1, 1]) {
    const t = CX + s * 2.65;
    slab(b, F, t, 3.75, 0.08, 0.08, 0.35, 'bronze', PC);
    put(b, F, new T.CylinderGeometry(0.2, 0.14, 0.8, 8).translate(0, 0.4, 0), t, 2.75, PC + 0.35, 'gold');
    put(b, F, new T.ConeGeometry(0.2, 0.3, 8).translate(0, 0.15, 0), t, 3.55, PC + 0.35, 'gold');
    put(b, F, new T.ConeGeometry(0.14, 0.25, 8).rotateX(Math.PI).translate(0, -0.12, 0), t, 2.75, PC + 0.35, 'gold');
  }
  // five carved tusk corbels under the bow, small dark lights between them
  const corbelTs = [-1.9, -0.95, 0, 0.95, 1.9].map(k => CX + k);
  const tusk = tuskCorbelProfile({yTop: Y.corbels[1] + 0.3, h: Y.corbels[1] + 0.3 - Y.corbels[0], top: 1.15, tip: 0.16, ribs: 3});
  for (const t of corbelTs) {
    const s = new T.Shape(tusk.map(([o, y]) => new T.Vector2(o, y)));
    const g = new T.ExtrudeGeometry(s, {depth: 0.56, bevelEnabled: false}).translate(0, 0, -0.28).rotateY(-Math.PI / 2);
    put(b, F, g, t, 0, PC, 'stone');
  }
  for (let i = 0; i < 4; i++) {
    const t = (corbelTs[i] + corbelTs[i + 1]) / 2;
    slab(b, F, t, 5.5, 0.5, 1.5, 0.06, 'frame', PC);
    slab(b, F, t, 5.56, 0.38, 1.38, 0.04, 'glass', PC + 0.06);
  }
  // the four-light bow oriel on an apron, capped as the balcony floor of the arch recess
  const bow = {t: CX, base: 4.6, out: 1.05, facets: 4};
  planPrism(b, bowBayOutline(bow), Y.bow[0], Y.bow[0] + 0.6, PC, 'stone', 0.06);
  planPrism(b, bowBayOutline(bow), Y.bow[0] + 0.6, Y.bow[1] - 0.3, PC, 'stone');
  glazeFacets(b, bowBayFacets(bow), Y.bow[0] + 0.9, Y.bow[1] - 0.6, PC, {lights: 1, transom: 10.6});
  planPrism(b, bowBayOutline(bow), Y.bow[1] - 0.3, Y.bow[1], PC, 'stone', 0.1);
  // balcony rail along the bow
  const rail = bowBayOutline({...bow, base: bow.base - 0.2, out: bow.out - 0.05});
  const rf = faceFrame(0, PC, 'front');
  for (let i = 0; i < rail.length - 1; i++) {
    const [a, z] = [rail[i], rail[i + 1]], len = Math.hypot(z[0] - a[0], z[1] - a[1]), ang = Math.atan2(z[1] - a[1], z[0] - a[0]);
    const mid: TO = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
    put(b, rf, new T.BoxGeometry(len + 0.05, 0.07, 0.07).rotateY(-ang), mid[0], Y.bow[1] + 0.68, mid[1], 'copper');
    for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; put(b, rf, new T.BoxGeometry(0.04, 0.68, 0.04).translate(0, 0.34, 0), a[0] + (z[0] - a[0]) * u, Y.bow[1], a[1] + (z[1] - a[1]) * u, 'copper'); }
  }
  // round-arched recess behind the balcony with its glazed lunette, in a moulded ring
  archSlab(b, F, CX, Y.arch[0] + 0.05, 3.4, Y.arch[1] - Y.arch[0] - 0.05, 0.06, 'dark', PC);
  archSlab(b, F, CX, Y.arch[0] + 0.9, 2.6, Y.arch[1] - Y.arch[0] - 1.15, 0.05, 'glass', PC + 0.06);
  archBand(b, F, CX, Y.arch[0], 3.9, Y.arch[1] - Y.arch[0] + 0.25, 0.25, 0.2, 'stone', PC);
  // mask keystone
  slab(b, F, CX, Y.mask - 0.1, 0.55, 0.7, 0.22, 'stone', PC);
  put(b, F, new T.SphereGeometry(0.24, 8, 6).scale(1, 1.25, 0.6), CX, Y.mask + 0.28, PC + 0.24, 'stone');
  // corbelled frieze of hanging scales
  slab(b, F, CX, Y.frieze[0], cw, Y.frieze[1] - Y.frieze[0], 0.22, 'stone', PC);
  for (let k = 0; k < 3; k++) slab(b, F, CX, Y.frieze[0] - 0.12 - k * 0.12, cw - 0.4 - k * 0.5, 0.12, 0.16 - k * 0.04, 'stone', PC);
  const rows = 6, cols = 16;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols + (r % 2); c++) {
    const t = C0 + 0.3 + ((cw - 0.6) * (c + (r % 2 ? 0 : 0.5))) / cols, y = Y.frieze[1] - 0.42 - r * 0.43;
    put(b, F, new T.ConeGeometry(0.17, 0.42, 4).rotateX(Math.PI).rotateY(Math.PI / 4).scale(1, 1, 0.6).translate(0, 0, 0.1), t, y, PC + 0.22, 'stone');
  }
  slab(b, F, CX, Y.frieze[1] - 0.25, cw + 0.1, 0.25, 0.45, 'stone', PC);
  // parapet and the openwork railing of scalloped copper fans with gilt drops
  slab(b, F, CX, Y.frieze[1], cw, Y.parapet - Y.frieze[1], 0.5, 'stone', PC);
  const fan = fanRailing({t0: C0 + 0.12, t1: C1 - 0.12, y: Y.parapet, height: Y.railing - Y.parapet - 0.15, fans: 5, ribs: 5});
  const ro = PC + 0.18;
  for (const [a, z] of fan.ribs) bar(b, F, a, z, 0.05, 0.05, 'copper', ro);
  for (const rim of fan.rims) for (let i = 0; i < rim.length - 1; i += 1) bar(b, F, rim[i], rim[i + 1], 0.06, 0.06, 'copper', ro);
  for (const t of fan.drops) {
    slab(b, F, t, Y.parapet, 0.06, Y.railing - Y.parapet, 0.06, 'copper', ro);
    put(b, F, new T.ConeGeometry(0.09, 0.4, 6).rotateX(Math.PI).translate(0, -0.2, 0), t, Y.parapet + 0.02, ro + 0.15, 'gold');
  }
  slab(b, F, CX, Y.parapet, cw - 0.2, 0.07, 0.07, 'copper', ro);
  slab(b, F, CX, Y.railing - 0.07, cw - 0.2, 0.07, 0.07, 'copper', ro);
}

/**
 * The Reguliersdwarsstraat rear (w02-193): a plain brick wall with two diamond panels of teal glazed tile crossed by
 * lettered bands, THEATER and TUSCHINSKI (palette `green`, tagged with the measured tile colour), three small windows and
 * four orange doors (palette `red`, tagged). Read from the brief crop of
 * recording_2025-06-19_03-28-47_01697 at 50 px/m: t = x / 50 from the west end, h = (1145 - y) / 50.
 */
function rear(b: BuildingTools) {
  const i = RING.findIndex((p, k) => Math.hypot(p[0] + 13.24, p[1] - 28.99) < 0.3 && Math.hypot(RING[(k + 1) % RING.length][0] - 5.91, RING[(k + 1) % RING.length][1] - 33.32) < 0.3);
  if (i < 0) throw Error('tuschinski: rear wall edge not found in the ring');
  const {f} = ringFrame(RING, i);
  const sunk = getSink();
  setSink(0.08, true);
  for (const [tc, word, band] of [[4.9, 'THEATER', [3.6, 7.0]], [11.8, 'TUSCHINSKI', [9.3, 13.8]]] as const) {
    const [hw, hh, yc] = [1.45, 3.3, 11.9];
    poly(b, f, tc, yc - hh, [[0, 0], [hw, hh], [0, 2 * hh], [-hw, hh]], 0.08, 'green');
    slab(b, f, (band[0] + band[1]) / 2, yc - 0.45, band[1] - band[0], 0.9, 0.12, 'green');
    letters(b, f, word, (band[0] + band[1]) / 2, yc - 0.32, 0.12, 0.068, 0.04, 'dark', 0.085);
  }
  for (const [t0, t1] of [[1.7, 2.6], [4.2, 5.0], [6.4, 7.5]]) {
    slab(b, f, (t0 + t1) / 2, 5.3, t1 - t0, 1.8, 0.06, 'frame');
    slab(b, f, (t0 + t1) / 2, 5.38, t1 - t0 - 0.16, 1.64, 0.04, 'glass', 0.06);
  }
  slab(b, f, 9.85, 2.9, 19.4, 0.22, 0.08, 'dark');
  for (const [t0, t1] of [[12.8, 14.5], [15.0, 16.2], [16.6, 17.9], [18.1, 19.3]]) slab(b, f, (t0 + t1) / 2, 0, t1 - t0, 2.3, 0.08, 'red');
  setSink(sunk);
}

/** The Reguliersbreestraat front. */
export function buildTuschinskiFront(b: BuildingTools) {
  const sink = getSink();
  setSink(0.1, true);
  for (const tc of TOWERS) tower(b, tc);
  centre(b);
  for (const t of [0.3, 3.6, W - 3.6, W - 0.3]) lampStandard(b, t, FT + 0.16);
  setSink(sink);
  rear(b);
}

/** Whole model: the earlier auditorium body (unchanged) and the measured front. */
export function buildTuschinski(b: BuildingTools) {
  const {add, box} = b;
  const coordV = (p: number[]) => { const [x, z] = coord(p); return new T.Vector2(x, z); };
  const shape = new T.Shape(source.ring.map(coordV));
  // the towers are their own solids: the body (and its roof at 19 m) leaves their plans open, so no roof runs through them
  for (const tc of TOWERS) {
    const at = (t: number, o: number) => new T.Vector2(F.origin[0] + F.tangent[0] * t + F.n[0] * o, F.origin[1] + F.tangent[1] * t + F.n[1] * o);
    const t0 = tc - TH + 0.25, t1 = tc + TH - 0.05, o0 = -4.35, o1 = -0.05;
    shape.holes.push(new T.Path([at(t0, o1), at(t0, o0), at(t1, o0), at(t1, o1)]));
  }
  const walls = new T.ExtrudeGeometry(shape, {depth: 19, bevelEnabled: false});
  walls.rotateX(Math.PI / 2); walls.translate(0, 19, 0); add(walls, 'stone');
  const roof = new T.ShapeGeometry(shape); roof.rotateX(Math.PI / 2); add(roof, 'slate', 0, 19.04, 0);
  // Vetted original roof masses from museumKits: auditorium, foyer, rear stage. The foyer hip is 12 x 10 m and set 2 m further
  // back than before (front edge ~5 m behind the facade): in every panorama the sky shows above the railing, never a roof.
  for (const [lng, lat, len, wid] of [[4.894505, 52.366213, 30, 26], [4.894645, 52.366444, 12, 10]]) {
    const p = coordV([lng, lat]), v = [[-len / 2, 0, -wid / 2], [len / 2, 0, -wid / 2], [len / 2, 0, wid / 2], [-len / 2, 0, wid / 2], [0, 3, 0]], f = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4], g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); g.computeVertexNormals(); g.rotateY(26.6 * Math.PI / 180); add(g, 'slate', p.x, 19, p.y);
  }
  const stage = coordV([4.894405, 52.366062]); box(stage.x, 19, stage.y, 26, 5.2, 10, 'stone', -63.4 * Math.PI / 180); box(stage.x, 24.2, stage.y, 26, 0.8, 10, 'slate', -63.4 * Math.PI / 180);
  buildTuschinskiFront(b);
}
