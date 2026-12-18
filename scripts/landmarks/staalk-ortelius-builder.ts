import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab, type Frame} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn} from './canted-bay-kit';
import westZuid from './staalk-orteliusstraat-west-zuid-footprints.json';
import westNoord from './staalk-orteliusstraat-west-noord-footprints.json';
import oostZuid from './staalk-orteliusstraat-oost-zuid-footprints.json';
import oostNoord from './staalk-orteliusstraat-oost-noord-footprints.json';

/**
 * Margaret Staal-Kropholler's 1927 housing on both sides of the Orteliusstraat (De Baarsjes; ordekaart objects 14935 and
 * 14936, orde 2; 87 BAG panden: Orteliusstraat 205-287 odd with Jan van Galenstraat 303-309, Orteliusstraat 202-284 even
 * with Jan van Galenstraat 299-301). Two straight 250 m four-storey rows, one 6 m pand per house number, split into four
 * models on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground).
 *
 * The module, read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, 2025-09-25 Orteliusstraat run; crops in
 * scripts/landmarks/staalk-orteliusstraat-*-brief.md), repeats every two panden:
 *  - a canted bay on every second party line: two facets 13-14 deg off the front meeting in a sharp brick corner 0.85 m out,
 *    cantilevered over the ground storey on a thin white soffit at 2.55 m and stopping under a pantile edge at 12.5 m, the
 *    front wall rising behind it to the 15.3 m parapet with its pantile coping;
 *  - on every facet a wide four-light window with top lights on each of the three upper storeys; under the bay the ground
 *    storey's wide window over a grey plinth;
 *  - on the flat stretch between two bays the entrance group on the other party line: four dark green doors in white frames
 *    under a white lintel, and over it, beside each bay, a column of narrow two-light stair-landing windows;
 *  - a glazed roof light with two dark flues behind the parapet over every bay corner.
 * The garden sides (no panorama reaches them) take the kit's inferred grid; the Jan van Galenstraat heads and the corner
 * houses keep their 3DBAG walls with the grid (see the inventories).
 */
const C = {brick: 'brick', band: 'greyBrick', sash: 'frame', white: 'concrete', plinth: 'stone', door: 'green', tile: 'ochre',
  flat: 'slate', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; bagId: string; extraBagIds: string[]};
type Surf = {type: string; rings: number[][][]};
type V3 = [number, number, number];
export type Part = 'west-zuid' | 'west-noord' | 'oost-zuid' | 'oost-noord';

/** The rows run on bearing 342.8 deg; `E` the east-north-east normal (x east, z south). */
const E: P2 = [Math.cos(342.8 * Math.PI / 180), Math.sin(342.8 * Math.PI / 180)];
/** Heights (m over the pavement): the bay soffit, the bay top; window rows on the facets and the stair column. */
export const Y = {soffit: 2.55, bayTop: 12.5, door: [0.05, 2.3] as [number, number], ground: [0.6, 2.35] as [number, number]};
export const BAY_ROWS: [number, number][] = [[4.0, 6.0], [7.0, 9.0], [10.0, 12.0]];
export const STAIR_ROWS: [number, number][] = [[4.05, 5.75], [7.05, 8.75], [10.05, 11.75]];
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.05, frame: C.sash, ...o});

const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const sub2 = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const add2 = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const tanOf = (n: P2): P2 => [n[1], -n[0]];

/** One pand of the module: its flat stretch on the front line and its bay facet (flat end on the line, apex 0.85 m out). */
export type Module = {k: number; street: P2; off: number; s0: number; s1: number;
  flat: [number, number]; party: number; fe: P2; apex: P2; feS: number; apexS: number};

/**
 * The module of one pand from its BAG ring (x, z), or null: its street edges (outward normal within 26 deg of `street`,
 * within 1.5 m of its most streetward point) are one flat run (normal within 5.7 deg) and one facet run whose outer end, the
 * bay apex, is on one of the pand's party ends and whose inner end meets the flat run.
 */
export function moduleOf(ring: number[][], street: P2, k = 0): Module | null {
  const pts = ring.map(p => [p[0], p[p.length - 1]] as P2), n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; area += a[0] * c[1] - c[0] * a[1]; }
  const u = tanOf(street), sOf = (p: P2) => dot(p, u), oOf = (p: P2) => dot(p, street);
  const front = Math.max(...pts.map(oOf)), flat: P2[][] = [], facet: P2[][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % n], d = sub2(c, a), L = Math.hypot(d[0], d[1]);
    if (L < 0.3) continue;
    // outward normal of a counter-clockwise (area > 0) ring in (x, z) is (dz, -dx)
    const nn: P2 = area > 0 ? [d[1] / L, -d[0] / L] : [-d[1] / L, d[0] / L], c0 = dot(nn, street);
    if (c0 < 0.9 || Math.min(oOf(a), oOf(c)) < front - 1.5) continue;
    (c0 > 0.995 ? flat : facet).push([a, c]);
  }
  if (!flat.length || !facet.length) return null;
  const s0 = Math.min(...pts.map(sOf)), s1 = Math.max(...pts.map(sOf));
  const fp = facet.flat();
  let apex = fp.reduce((m, p) => (oOf(p) > oOf(m) ? p : m)), fe = fp.reduce((m, p) => (oOf(p) < oOf(m) ? p : m));
  const fl = flat.flat(), fs = fl.map(sOf), off = fl.reduce((a, p) => a + oOf(p), 0) / fl.length;
  const feS = sOf(fe);
  // the bay corner on a party end; where BAG stops the facet up to 0.4 m short of it (a blunt nose: Orteliusstraat 239-287),
  // the corner is carried on to the party line at the facet's outer offset
  const end = Math.abs(sOf(apex) - s0) < Math.abs(sOf(apex) - s1) ? s0 : s1;
  if (Math.abs(sOf(apex) - end) > 0.4) return null;
  apex = add2(add2([0, 0], street, oOf(apex)), u, end);
  const apexS = end;
  if (oOf(apex) - off < 0.4 || Math.abs(oOf(fe) - off) > 0.12) return null;
  const flatR: [number, number] = [Math.min(...fs), Math.max(...fs)];
  const party = apexS === s0 ? s1 : s0;
  return {k, street, off, s0, s1, flat: flatR, party, fe, apex, feS, apexS};
}

/**
 * The module of a pand whose BAG ring has a flat front although the photos show the bay (Orteliusstraat 215, 217, 260, 276,
 * 278): the alternation is read off its module neighbours (a bay corner and a door line on alternate party lines) and the
 * nearest neighbour's facet (its length along the front and its depth) is copied onto it. Null when no neighbour touches it
 * or its street front is not one flat run.
 */
export function moduleFromNeighbours(ring: number[][], street: P2, k: number, mods: Module[]): Module | null {
  const pts = ring.map(p => [p[0], p[p.length - 1]] as P2), u = tanOf(street), sOf = (p: P2) => dot(p, u), oOf = (p: P2) => dot(p, street);
  const s0 = Math.min(...pts.map(sOf)), s1 = Math.max(...pts.map(sOf)), front = Math.max(...pts.map(oOf));
  const onFront = pts.filter(p => oOf(p) > front - 0.2);
  if (Math.max(...onFront.map(sOf)) - Math.min(...onFront.map(sOf)) < s1 - s0 - 0.5) return null;
  const nb = mods.map(m => ({m, at: Math.abs(m.s1 - s0) < 0.3 ? s0 : Math.abs(m.s0 - s1) < 0.3 ? s1 : null})).filter(x => x.at !== null)[0];
  if (!nb) return null;
  const {m: t, at} = nb, shared = at as number, other = shared === s0 ? s1 : s0;
  // the neighbour's bay corner on the shared line: ours too; else our bay corner is on the far line
  const apexS = Math.abs(t.apexS - shared) < 0.3 ? shared : other, party = apexS === s0 ? s1 : s0;
  const flen = Math.abs(t.apexS - t.feS), depth = dot(t.apex, street) - t.off, off = front;
  const feS = apexS + Math.sign(party - apexS) * flen, at2 = (o: number, s: number): P2 => add2(add2([0, 0], street, o), u, s);
  const flat: [number, number] = [Math.min(feS, party), Math.max(feS, party)];
  return {k, street, off, s0, s1, flat, party, fe: at2(off, feS), apex: at2(off + depth, apexS), feS, apexS};
}

/** A vertical quad from (s a, s b) along the line `off` out on `street`, y0..y1, wound so its Newell normal faces `out`. */
function quad(street: P2, off: number, a: number, b: number, y0: number, y1: number, out: P2): Surf {
  const u = tanOf(street), at = (s: number): P2 => add2([street[0] * off, street[1] * off], u, s);
  return vquad(at(a), at(b), y0, y1, out);
}
function vquad(p: P2, q: P2, y0: number, y1: number, out: P2): Surf {
  let r = [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]];
  // the Newell normal as hand-block-kit's wallInfo reads it
  let nx = 0, nz = 0;
  for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  if (nx * out[0] + nz * out[1] < 0) r = [...r].reverse();
  return {type: 'WallSurface', rings: [r]};
}
/** The part of a roof ring on the inner side of the line `off` on `street` (Sutherland-Hodgman, y interpolated). */
function clipBehind(ring: number[][], street: P2, off: number): number[][] {
  const out: number[][] = [], o = (p: number[]) => p[0] * street[0] + p[2] * street[1] - off;
  for (let k = 0; k < ring.length; k++) {
    const p = ring[k], q = ring[(k + 1) % ring.length], pin = o(p) <= 1e-6, qin = o(q) <= 1e-6;
    if (pin) out.push(p);
    if (pin !== qin) { const t = o(p) / (o(p) - o(q)); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
  }
  return out;
}

const frameOn = (street: P2, off: number): Frame => ({origin: [street[0] * off, street[1] * off], tangent: tanOf(street), n: street});

/** The module's openings: the main front (doors, stair column, the ground window under the bay) and the facet's windows. */
function moduleFronts(m: Module, tag: string): Front[] {
  const u = tanOf(m.street), main: Win[] = [], inward = Math.sign((m.flat[0] + m.flat[1]) / 2 - m.party);
  // the doors: two leaves each side of the party line, the stair column beside the bay
  for (const c of [0.72, 1.69]) main.push({s: m.party + inward * c, w: 0.9, y: Y.door, o: {depth: 0.25, edge: 0.06, frame: C.sash, cols: 1, back: C.door}});
  // the stair column 1.0 m from the bay, set in 0.1 m
  const stair = m.feS - inward * 1.0;
  for (const y of STAIR_ROWS) main.push({s: stair, w: 1.0, y, o: WIN({cols: 2, depth: 0.1, bars: [(y[1] - y[0]) * 0.72]})});
  // under the bay: the ground storey's wide window clear of the party pier
  const g0 = m.feS + Math.sign(m.apexS - m.feS) * 0.15, g1 = m.apexS - Math.sign(m.apexS - m.feS) * 0.3;
  main.push({s: (g0 + g1) / 2, w: Math.abs(g1 - g0), y: Y.ground, o: WIN({cols: 4, bars: [(Y.ground[1] - Y.ground[0]) * 0.78]})});
  // the front's s runs from a, 0.1 m before the pand's start
  const o0 = m.s0 - 0.1, on = add2([0, 0], m.street, m.off);
  const mainF: Front = {tag: `${tag}-m`, a: add2(on, u, o0), b: add2(on, u, m.s1 + 0.1), n: m.street, ownEdge: true, facing: 0.995,
    segs: [{s: [0, m.s1 + 0.1 - o0], bands: [[99, C.brick]], wins: main.map(w => ({...w, s: w.s - o0}))}]};
  // the facet: from its end on the front line to the apex, its frame's tangent as the kit's ([n.z, -n.x])
  const fn = facetNormal(m), ft = tanOf(fn), [a, b] = dot(m.fe, ft) < dot(m.apex, ft) ? [m.fe, m.apex] : [m.apex, m.fe];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), wins: Win[] = BAY_ROWS.map(y => ({s: L / 2, w: L - 0.7, y, o: WIN({cols: 4, bars: [(y[1] - y[0]) * 0.75]})}));
  const facetF: Front = {tag: `${tag}-f`, a, b, n: fn, ownEdge: true, facing: 0.995, segs: [{s: [0, L], bands: [[99, C.brick]], wins}]};
  return [facetF, mainF];
}
const facetNormal = (m: Module): P2 => {
  const d = sub2(m.apex, m.fe), L = Math.hypot(d[0], d[1]), n: P2 = [d[1] / L, -d[0] / L];
  return dot(n, m.street) > 0 ? n : [-n[0], -n[1]];
};

/** The module's trim: soffit, bay top and its pantile edge, the parapet coping, the door lintel, the plinth. */
function moduleTrim(b: BuildingTools, m: Module, top: number, roofLight: boolean) {
  const F = frameOn(m.street, m.off), u = tanOf(m.street), tOf = (s: number) => s, base = (p: P2): number => dot(p, u);
  const apexOut = dot(m.apex, m.street) - m.off, foot: V3 = [base(m.apex), 0, 0];
  // the bay's soffit and top: triangles (flat end, apex, apex's foot on the line), both sides
  const tri = (y: number): V3[] => [[tOf(m.feS), y, 0], [base(m.apex), y, apexOut], [foot[0], y, 0]];
  for (const [y, c] of [[Y.soffit, C.white], [Y.bayTop, C.tile]] as [number, Col][]) addPolys(b, F, [{pts: tri(y)}, {pts: [...tri(y)].reverse()}], c);
  // the facet's soffit edge and pantile top edge
  const fn = facetNormal(m), ft = tanOf(fn), [a, c] = dot(m.fe, ft) < dot(m.apex, ft) ? [m.fe, m.apex] : [m.apex, m.fe];
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), G: FR = {f: {origin: a, tangent: ft, n: fn}, len: L};
  ledgeStrip(b, G.f, L / 2, Y.soffit - 0.1, L, 0.12, 0.06, C.white, 0);
  boxBand(b, G, 0, L, Y.bayTop - 0.06, Y.bayTop + 0.12, 0.12, C.tile);
  // the parapet coping along the pand, the white lintel over the doors and the stair column, the grey plinth under the bay
  const M: FR = {f: F, len: 0};
  boxBand(b, M, m.s0, m.s1, top - 0.04, top + 0.1, 0.07, C.tile);
  ledgeStrip(b, F, (m.flat[0] + m.flat[1]) / 2, Y.door[1] + 0.06, m.flat[1] - m.flat[0], 0.12, 0.1, C.white, 0);
  const g0 = Math.min(m.feS, m.apexS), g1 = Math.max(m.feS, m.apexS);
  ledgeStrip(b, F, (g0 + g1) / 2, 0, g1 - g0, 0.55, 0.04, C.plinth, 0);
  if (!roofLight) return;
  // the roof light behind the parapet over the bay corner: a glazed box, white frame, two dark flues
  const R: Frame = {origin: add2(F.origin, m.street, -0.45), tangent: F.tangent, n: m.street}, t = base(m.apex);
  // footed 0.45 m under the parapet top: the roof behind it sits up to 0.15 m lower than the front wall's top
  slab(b, R, t, top - 0.45, 2.3, 1.02, 0.9, C.flat, -0.9);
  slab(b, R, t, top + 0.57, 2.4, 0.08, 1.0, C.white, -0.95);
  for (const e of [-1, 1]) slab(b, R, t + e * 1.35, top - 0.45, 0.24, 1.65, 0.24, C.band, -0.6);
}

/**
 * The fronts the module does not describe, laid out from rectified crops in the west row's frame (s north along the rows from
 * the complex anchor, o east along E): the Jan van Galenstraat heads and the two corner houses at the Orteliusstraat's north
 * end. `at` is the line's fixed coordinate, `span` the other one; openings are placed by their centre `c` on that coordinate.
 *  - west row head (crop w02-345, 21.7 m from the corner, 49.9 px/m, and w02-345 at 28.2 m): eight columns of two-light
 *    windows a storey on a 2.2 m pitch, two attic lights, a black tiled ground storey with shop windows and black doors, the
 *    corner cafe's white shopfront, a five-light window over a brick balcony and the shop's canopy at the west end;
 *  - Orteliusstraat 287: the cafe's one-storey shop box (white shopfront) and over it a wide window and a stair column;
 *  - east row head: the 15.8 m corner tower with a wide window a storey, the 13.2 m head of 284/301 and 299 with single
 *    windows on a 1.9 m pitch over shop windows; Orteliusstraat 284: a door pair and a stair column, the shop on the corner.
 */
/** `bay`: an open retail bay at the opening (live retail, 2D sweep 2026-12-18): the live shop fills it (hand-block-kit `retailBay`). */
type SpecialWin = {c: number; w: number; y: [number, number]; o?: OpenOpts; bay?: true};
type Special = {tag: string; line: 'o' | 's'; at: number; span: [number, number]; n: 'E' | '-E' | 'N';
  wins: SpecialWin[]; bands?: {span: [number, number]; bands: [number, Col][]}[]; extra?: (b: BuildingTools, f: Frame, t: (c: number) => number) => void};
const ROWS_JVG: [number, number][] = [[4.21, 5.81], [7.27, 8.88], [10.36, 11.96]];
const two = (o: Partial<OpenOpts> = {}) => WIN({cols: 2, bars: [1.15], ...o});
const shopGlass = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.2, edge: 0.08, frame: C.sash, cols: 2, back: C.glass, ...o});
const blackDoor = (cols = 1): OpenOpts => ({depth: 0.25, edge: 0.06, frame: C.dark, cols, back: C.dark});
const SPECIAL: Partial<Record<Part, Special[]>> = {
  'west-noord': [
    // the corner step (4 m, 0.5 m proud of the head): a column of two-light windows over the cafe's glass
    {tag: 'jvg-corner', line: 's', at: 124.83, span: [-9.5, -13.47], n: 'N',
      wins: [...ROWS_JVG.map(y => ({c: -11.5, w: 1.25, y, o: two()})), {c: -11.5, w: 3.0, y: [0.15, 2.6], bay: true}],
      extra: (b, f, t) => slab(b, f, t(-11.5), 2.65, 3.9, 0.5, 0.3, C.white, 0)},
    // the head itself: the 21.7 m crop runs from the step (o -13.5) to the west end
    {tag: 'jvg-west', line: 's', at: 124.3, span: [-13.5, -35.45], n: 'N',
      wins: [
        ...[2.1, 4.41, 6.75, 9.08, 11.26, 13.49, 15.69, 17.9, 20.4].flatMap(t => ROWS_JVG
          .filter(y => !(y[0] < 6 && t > 15 && t < 19)).map(y => ({c: -13.5 - t, w: t === 6.75 ? 1.36 : 1.25, y, o: two()}))),
        ...[11.0, 17.55].map(t => ({c: -13.5 - t, w: 0.6, y: [14.6, 15.3] as [number, number], o: WIN({cols: 1})})),
        // the ground storey: the cafe, shop windows in the black tiled base, the doors, the shop under the canopy
        {c: -13.5 - 1.45, w: 2.6, y: [0.15, 2.6], bay: true}, // the cafe (Anadolu): open retail bays here and round the corner
        ...[3.95, 5.5, 8.5, 10.85].map(t => ({c: -13.5 - t, w: 1.4, y: [1.0, 2.45] as [number, number], o: two()})),
        {c: -13.5 - 13.4, w: 2.0, y: [0.1, 2.5], o: blackDoor(2)},
        {c: -13.5 - 15.35, w: 0.9, y: [0.1, 2.5], o: blackDoor()},
        {c: -13.5 - 18.8, w: 5.0, y: [0.45, 2.55], bay: true}, // Sumakh Roses: an open retail bay
      ],
      bands: [{span: [-13.5 - 2.5, -13.5 - 21.7], bands: [[2.62, C.dark], [99, C.brick]]}],
      extra: (b, f, t) => {
        // the cafe's white fascia and the shop canopy; the brick balcony under the five-light window
        slab(b, f, t(-13.5 - 1.5), 2.65, 3.0, 0.5, 0.3, C.white, 0);
        slab(b, f, t(-13.5 - 18.1), 2.95, 7.2, 0.14, 1.0, C.white, 0);
        slab(b, f, t(-13.5 - 18.1), 3.1, 7.2, 1.05, 0.25, C.brick, 0.45);
        // over the shop the shallow canted oriel on the balcony (gap round 37, wall-342 pano of the round 36 sheet; it was a
        // flat five-light window): a three-light front with top lights and a light in each cheek, white frames, a white
        // roof board and sill, standing 0.5 m out of the wall
        cantedBayOn(b, f, {plan: {t: t(-13.5 - 17.25), base: 3.6, front: 2.6, out: 0.5}, body: [4.15, 6.2],
          windows: [{y0: 4.3, y1: 6.05, cols: 3, rows: 2, rowWeights: [0.3, 0.7], sideCols: 1, margin: 0.08, out: 0.02}],
          bands: [{y: 6.2, h: 0.14, d: 0.06}, {y: 4.07, h: 0.1, d: 0.04}],
          colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.sash}});
      }},
    {tag: 'o287-upper', line: 'o', at: -9.7, span: [115.6, 123.7], n: 'E',
      wins: [...BAY_ROWS.map(y => ({c: 117.25, w: 2.3, y, o: WIN({cols: 4, bars: [1.5]})})), ...STAIR_ROWS.map(y => ({c: 119.0, w: 1.0, y, o: WIN({cols: 2, bars: [1.2]})}))]},
    {tag: 'o287-cafe', line: 'o', at: -7.35, span: [117.05, 123.68], n: 'E',
      wins: [118.25, 120.35, 122.45].map(c => ({c, w: 1.95, y: [0.15, 2.5] as [number, number], bay: true as const})),
      bands: [{span: [117.05, 123.68], bands: [[99, C.white]]}]},
  ],
  'oost-noord': [
    // the head first: the kit gives a wall to the first front in reach, and the tower's line is 1.2 m from the head's
    {tag: 'jvg-oost', line: 's', at: 122.75, span: [14.7, 28.3], n: 'N',
      // seven columns of uneven width (gap round 37: wall-342 pano of the round 36 sheet, each storey's window edges mapped to
      // the wall by a line homography fitted to the model's own columns, agreeing to 0.1 m across the three storeys): a narrow
      // one by the tower, two-lights of 1.5-1.6 m, one three-light of 2.15 m, a narrow one at the east end
      wins: [...([[15.74, 1.1, 1], [17.41, 1.55, 2], [19.66, 2.15, 3], [21.8, 1.5, 2], [23.63, 1.6, 2], [25.5, 1.55, 2], [27.07, 1.2, 1]] as const)
        .flatMap(([c, w, cols]) => [[4.2, 5.7], [7.2, 8.7], [10.2, 11.7]].map(y => ({c, w, y: y as [number, number], o: two({cols, bars: [1.1]})}))),
        // the ground: a shop window, the glazed double door, a shop window, three black doors under one lintel
        {c: 16.25, w: 2.8, y: [0.4, 2.6], o: shopGlass({cols: 3})}, {c: 19.63, w: 2.2, y: [0.32, 2.5], o: shopGlass({cols: 4})},
        {c: 22.48, w: 2.2, y: [0.4, 2.6], o: shopGlass({cols: 2})},
        ...[24.85, 25.75, 26.68].map(c => ({c, w: 0.8, y: [0.32, 2.4] as [number, number], o: blackDoor()}))],
      // a window or door is cut inside one band: the plinth stops under them
      bands: [{span: [14.7, 28.3], bands: [[0.3, C.band], [99, C.brick]]}]},
    {tag: 'jvg-tower', line: 's', at: 124.05, span: [10.45, 14.54], n: 'N',
      wins: [...[[4.2, 5.8], [7.27, 8.88], [10.36, 11.96], [13.3, 14.7]].map(y => ({c: 12.5, w: 2.3, y: y as [number, number], o: WIN({cols: 3, bars: [1.15]})})),
        {c: 12.5, w: 3.0, y: [0.3, 2.6], o: shopGlass({cols: 3})}]},
    {tag: 'o284', line: 'o', at: 10.43, span: [115.79, 124.05], n: '-E',
      wins: [...[117.4, 118.9].flatMap(c => STAIR_ROWS.map(y => ({c, w: 0.95, y, o: WIN({cols: 2, bars: [1.2]})}))),
        ...[116.75, 117.7].map(c => ({c, w: 0.85, y: Y.door, o: {depth: 0.25, edge: 0.06, frame: C.sash, cols: 1, back: C.door} as OpenOpts})),
        {c: 121.8, w: 3.8, y: [0.3, 2.6], o: shopGlass({cols: 3})}]},
  ],
};
function specialFront(sp: Special): Front {
  const u = tanOf(E), pt = (c: number): P2 => (sp.line === 's' ? add2(add2([0, 0], u, sp.at), E, c) : add2(add2([0, 0], E, sp.at), u, c));
  const n: P2 = sp.n === 'E' ? E : sp.n === '-E' ? [-E[0], -E[1]] : u, tg = tanOf(n);
  const [p, q] = [pt(sp.span[0]), pt(sp.span[1])], [a, b] = dot(p, tg) < dot(q, tg) ? [p, q] : [q, p], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = (c: number) => dot(sub2(pt(c), a), tg);
  const wins: Win[] = sp.wins.map(w => w.bay ? retailBay(t(w.c), w.w, w.y) : {s: t(w.c), w: w.w, y: w.y, o: w.o});
  const cuts = [0, L, ...(sp.bands ?? []).flatMap(x => x.span.map(t))].map(v => Math.max(0, Math.min(L, v))).sort((x, y) => x - y);
  const segs = cuts.slice(0, -1).map((c0, i) => [c0, cuts[i + 1]] as [number, number]).filter(([c0, c1]) => c1 - c0 > 0.01).map(([c0, c1]) => {
    const band = sp.bands?.find(x => { const [x0, x1] = x.span.map(t).sort((m, k) => m - k); return (c0 + c1) / 2 > x0 && (c0 + c1) / 2 < x1; });
    return {s: [c0, c1] as [number, number], bands: band?.bands ?? [[99, C.brick]] as [number, Col][], wins: wins.filter(w => w.s >= c0 && w.s < c1)};
  });
  const extra = sp.extra ? (bb: BuildingTools, F: FR) => sp.extra!(bb, F.f, (c: number) => t(c)) : undefined;
  return {tag: sp.tag, a, b, n, ownEdge: false, segs, ...(extra ? {extra} : {})};
}

function build(b: BuildingTools, raw: Src, part: Part) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  let surfaces = weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as unknown as Surf[];
  let pands = pandOf;
  // the row's own line: the fronts drift 0.24 m off the 342.8 degree bearing over 120 m (0.11 degrees), so each pand's front,
  // drawn on its own offset, stepped 2 cm at every party line and the openings gate read the plane fitted through the steps as
  // the wall beside a window. The street normal is turned onto the least-squares line through the module fronts.
  const street0: P2 = part.startsWith('west') ? E : [-E[0], -E[1]], u0 = tanOf(street0);
  const fit = raw.nativeRings.map((r, k) => moduleOf(r, street0, k)).filter((m): m is Module => !!m).map(m => [(m.s0 + m.s1) / 2, m.off]);
  const ms = fit.reduce((a, q) => a + q[0], 0) / fit.length, mo = fit.reduce((a, q) => a + q[1], 0) / fit.length;
  const slope = fit.reduce((a, q) => a + (q[0] - ms) * (q[1] - mo), 0) / fit.reduce((a, q) => a + (q[0] - ms) ** 2, 0);
  const sl = Math.hypot(1, slope), street: P2 = [(street0[0] - slope * u0[0]) / sl, (street0[1] - slope * u0[1]) / sl];
  const mods = raw.nativeRings.map((r, k) => moduleOf(r, street, k)).filter((m): m is Module => !!m);
  for (let pass = 0; pass < 3; pass++) raw.nativeRings.forEach((r, k) => {
    if (mods.some(m => m.k === k)) return;
    const m = moduleFromNeighbours(r, street, k, mods);
    if (m) mods.push(m);
  });
  // the front walls of each module pand are replaced: drop 3DBAG's, keep their top
  const tops = new Map<number, number>(), keep: boolean[] = surfaces.map(() => true), u = tanOf(street);
  surfaces.forEach((s, i) => {
    if (s.type === 'RoofSurface') return;
    const m = mods.find(mm => mm.k === pands[i]);
    if (!m || s.type !== 'WallSurface') return;
    const r = s.rings[0], os = r.map(p => p[0] * street[0] + p[2] * street[1]), ss = r.map(p => p[0] * u[0] + p[2] * u[1]);
    if (Math.min(...os) < m.off - 0.25 || Math.min(...ss) < m.s0 - 0.05 || Math.max(...ss) > m.s1 + 0.05) return;
    keep[i] = false;
    tops.set(m.k, Math.max(tops.get(m.k) ?? 0, ...r.map(p => p[1])));
  });
  const added: Surf[] = [], addedPand: number[] = [];
  for (const m of mods) {
    const top = tops.get(m.k) ?? 15.3, push = (s: Surf) => { added.push(s); addedPand.push(m.k); };
    const g0 = Math.min(m.feS, m.apexS), g1 = Math.max(m.feS, m.apexS);
    push(quad(street, m.off, m.s0, m.s1, 0, Y.soffit, street));
    push(quad(street, m.off, m.flat[0], m.flat[1], Y.soffit, top, street));
    push(quad(street, m.off, g0, g1, Y.bayTop, top, street));
    push(vquad(m.fe, m.apex, Y.soffit, Y.bayTop, facetNormal(m)));
    // a bay corner with no mirrored facet beside it (a row end) is closed by a cheek
    if (!mods.some(o => o !== m && Math.hypot(o.apex[0] - m.apex[0], o.apex[1] - m.apex[1]) < 0.2)) {
      const foot = add2([street[0] * m.off, street[1] * m.off], u, m.apexS), side = Math.sign(m.apexS - m.feS);
      push(vquad(foot, m.apex, Y.soffit, Y.bayTop, [u[0] * side, u[1] * side]));
    }
  }
  // the 3DBAG roofs and side walls of the module pands end at the front line (the bay has its own top at 12.5 m; a side wall
  // on a bay corner's party line otherwise stands out to the BAG nose in front of the ground storey)
  surfaces = surfaces.map((s, i) => {
    const m = mods.find(mm => mm.k === pands[i]);
    return m && keep[i] ? {...s, rings: [clipBehind(s.rings[0], street, m.off + 0.01)]} : s;
  });
  // two pands' roofs meeting on a party line a few centimetres apart in height (3DBAG fits each pand's roof on its own) leave a
  // slit that joins the party-wall pieces behind it into one open loop: such corners take the higher of the two heights
  const roofPts = surfaces.flatMap((s, i) => (s.type === 'RoofSurface' && keep[i] ? s.rings[0].map(p => ({p, k: pands[i]})) : []));
  for (const a of roofPts) for (const c of roofPts) {
    if (a.k === c.k || Math.hypot(a.p[0] - c.p[0], a.p[2] - c.p[2]) > 0.2 || Math.abs(a.p[1] - c.p[1]) > 0.12) continue;
    a.p[1] = c.p[1] = Math.max(a.p[1], c.p[1]);
  }
  const kept = surfaces.map((s, i) => [s, pands[i]] as const).filter(([s], i) => keep[i] && s.rings[0].length >= 3);
  surfaces = [...kept.map(([s]) => s), ...added];
  pands = [...kept.map(([, p]) => p), ...addedPand];
  const src: Shell = {...raw, surfacePand: pands, surfaces: surfaces as never};

  const fronts = [...mods.flatMap(m => moduleFronts(m, `p${m.k}`)), ...(SPECIAL[part] ?? []).map(specialFront)];
  // walls on another part's outline (the seams between the four models) stay plain
  const own = new Set(raw.nativeRings.map(r => JSON.stringify(r[0])));
  const others = raw.complexRings.filter(r => !own.has(JSON.stringify(r[0])));
  const onOther = (cx: number, cz: number) => others.some(r => r.some((p, k) => {
    const q = r[(k + 1) % r.length], d: P2 = [q[0] - p[0], q[q.length - 1] - p[p.length - 1]], L = Math.hypot(d[0], d[1]);
    if (L < 1e-6) return false;
    const t = ((cx - p[0]) * d[0] + (cz - p[p.length - 1]) * d[1]) / (L * L);
    if (t < -0.02 || t > 1.02) return false;
    return Math.abs((cx - p[0]) * d[1] - (cz - p[p.length - 1]) * d[0]) / L < 0.3;
  }));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.tile, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.0, firstSill: 4.05, gridWin: 1.15,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    plain: w => w.len < 2.2 || w.yb > 2 || w.yt < 5 || onOther(w.cx, w.cz),
  });
  for (const m of mods) {
    // one roof light per bay corner: drawn by the pand whose apex is its higher s end (or by a lone facet)
    const twin = mods.find(o => o !== m && Math.hypot(o.apex[0] - m.apex[0], o.apex[1] - m.apex[1]) < 0.2);
    moduleTrim(b, m, tops.get(m.k) ?? 15.3, !twin || m.apexS < m.feS);
  }
  flushFaces(b);
}

export const STAALK_IDS = ['staalk-orteliusstraat-west-zuid', 'staalk-orteliusstraat-west-noord', 'staalk-orteliusstraat-oost-zuid', 'staalk-orteliusstraat-oost-noord'] as const;
const SOURCES: Record<(typeof STAALK_IDS)[number], [unknown, Part]> = {
  'staalk-orteliusstraat-west-zuid': [westZuid, 'west-zuid'], 'staalk-orteliusstraat-west-noord': [westNoord, 'west-noord'],
  'staalk-orteliusstraat-oost-zuid': [oostZuid, 'oost-zuid'], 'staalk-orteliusstraat-oost-noord': [oostNoord, 'oost-noord'],
};
export const buildStaalK = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof STAALK_IDS)[number]];
  build(b, s as Src, p);
};
