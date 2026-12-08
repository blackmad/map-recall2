import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn, facetFrame} from './canted-bay-kit';
import {cantedBayFacets} from '../../src/canalRecall/landmarks/cantedBay';
import bourbonNoordSource from './versteeg-bourbon-noord-footprints.json';
import bourbonZuidSource from './versteeg-bourbon-zuid-footprints.json';
import colignyNoordSource from './versteeg-coligny-noord-footprints.json';
import colignyZuidSource from './versteeg-coligny-zuid-footprints.json';

/**
 * G. Versteeg's 1937 housing on the Charlotte de Bourbonstraat and Louise de Colignystraat (Bos en Lommer, Landlust-Noord;
 * ordekaart object 14865, orde 1; 34 BAG panden in artifacts/blocks/candidates.json, 33 drawn: the unaddressed 2.6 m court
 * shed 0363100012085046 stays with the tiles). Two long four-storey wings either side of a garden court, from the Willem de
 * Zwijgerlaan south-west to the Bestevâerstraat; the Charlotte de Bourbonstraat wing bends south along the street opposite
 * Vorkink's complex (vorkink-*, ordekaart 14866, across the street: no shared pand or wall), and a row of five one-storey
 * houses under a pantile hipped roof (Bestevâerstraat 222-230) closes the court's south-west side. Split per wing on the
 * whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - versteeg-bourbon-noord: Charlotte de Bourbonstraat 2-30 with the head on the Willem de Zwijgerlaan (6 panden);
 *  - versteeg-bourbon-zuid: Charlotte de Bourbonstraat 32-70, round the bend to the Bestevâerstraat (10);
 *  - versteeg-coligny-noord: Louise de Colignystraat 1-31 with the head on the Willem de Zwijgerlaan (6);
 *  - versteeg-coligny-zuid: Louise de Colignystraat 33-55 and the one-storey row Bestevâerstraat 222-230 (11).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/versteeg-*-brief.md (positions in
 * `LAYOUTS` in metres from each crop's left end, read on metre grids over the crops; heights on bn w01-134 at 41.8 px/m):
 *  - four storeys of grey-brown brick under a flat roof with a thin overhanging eaves: a pale fascia over a dark soffit;
 *  - portieken: a red door between grey side panels under a flat concrete canopy, and over it a glazed stair bay, 1.9 m wide
 *    with canted glass corners, standing proud from the canopy to the top-floor window heads;
 *  - between the stair bays, alternately a short bay (11 m: two four-light windows) and a long bay (15 m: single, four-light,
 *    four-light, single), the same on every storey including the raised ground floor; a grey downpipe in every bay's middle;
 *  - the court sides (inferred; glimpsed behind the one-storey row in cz w03-224): access galleries on the upper storeys;
 *  - the one-storey row: wide windows and red doors under a pantile hipped roof.
 */
const C = {brick: 'brick', sash: 'frame', door: 'red', metal: 'stone', concrete: 'concrete', fascia: 'pink', soffit: 'bronze',
  flat: 'slate', tile: 'ochre', rail: 'blue', glass: 'glass'} as const satisfies Record<string, Col>;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Storey rows (sill, head): the raised ground floor and three upper storeys (bn w01-134, 41.8 px/m). */
const ROWS: [number, number][] = [[2.0, 3.85], [5.0, 6.88], [8.12, 10.05], [11.2, 13.07]];
/** The glazed stair bay: from over the canopy to the top-floor heads. */
const BAY: [number, number] = [2.45, 13.12];
const TALL = 8.5;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.05, frame: C.sash, bars: [0.55], sill: C.concrete, ...o});

/**
 * A front read off a crop: `a`, `b` the crop's ends (hand-block-walls.ts --union), `els` its openings left to right as
 * `<kind><centre m>`: `S` portiek (door, side panels, canopy, glazed stair bay), `T` four-light window on every storey, `w`
 * single window on every storey, `q` small square lights in a blank head, `H` the one-storey row's wide window, `E` its door.
 */
type Layout = {tag: string; a: P2; b: P2; els: string};
type Part = 'bnoord' | 'bzuid' | 'cnoord' | 'czuid';
const LAYOUTS: Record<Part, Layout[]> = {
  bnoord: [
    /** w01-134 (2025_09_26_07_41_39_00086, 41.8 px/m): Charlotte de Bourbonstraat 2-30, south-west to north-east. */
    {tag: 'w01-134', a: [30.05, -9.38], b: [75.13, -56.45],
      els: 'T1.5 S5.0 w7.6 T10.65 T14.7 w17.6 S20.1 T23.7 T27.9 S31.35 w33.9 T36.75 T40.8 w43.6 S46.15 T49.6 T53.6 S57.2 w59.6 T62.4'},
    /** h32 w01-134 (2025_09_26_07_41_39_00077, 49.9 px/m; brief of pand 0363100012076198 alone, whose BAG parts the union
     * brief missed): the head, the gateway into the court between two portieken, four-light windows over it. */
    {tag: 'h32-w01-134', a: [75.13, -56.45], b: [90.93, -72.89], els: 'T1.3 w4.85 S7.35 G13.6 U11.3 U15.4 S19.7 w21.9'},
    /** h32 w02-44 (recording_2025-06-17_11-17-15_01816): the end on the Willem de Zwijgerlaan, one stack of wide windows over
     * the one-storey glazed shop pavilion (0-4.6 m). */
    {tag: 'h32-w02-44', a: [99.28, -71.06], b: [86.71, -83.11], els: 'F2.3 T9.5'},
  ],
  bzuid: [
    /** w01-134 (_00099, 42.0 px/m): Charlotte de Bourbonstraat 32-46, from the bend north-east (the first bay hidden by trees). */
    {tag: 'w01-134', a: [-14.48, 37.03], b: [30.05, -9.38],
      els: 'w1.0 w4.3 S6.9 T9.8 T14.1 S16.8 w19.6 T22.8 T27.0 w29.8 S32.3 T35.8 T40.0 S43.5 w45.9 T48.9 T53.1 w55.9 S58.5 T62.0'},
    /** w02-78 (_00108, 42.6 px/m): Charlotte de Bourbonstraat 48-70, south to north. */
    {tag: 'w02-78', a: [-1.44, 98.1], b: [-14.82, 37.14],
      els: 'w1.7 w5.1 S7.6 T11.2 T15.3 S18.8 w21.4 T24.2 T28.2 w31.0 S33.6 T36.9 T41.0 S44.4 w46.6 T49.6 T53.6 w56.5 S59.1 w61.6'},
    /** w03-168 (2025_09_26_07_01_39_00985, 50 px/m): the south end on the Bestevâerstraat, one stack of four-light windows. */
    {tag: 'w03-168', a: [-11.26, 100.25], b: [-1.44, 98.1], els: 'T8.6'},
  ],
  cnoord: [
    /** w02-314 (2025_09_26_07_41_39_00168, 38.3 px/m): Louise de Colignystraat 1-31, north-east to south-west. */
    {tag: 'w02-314', a: [42.68, -87.62], b: [-11.53, -31.05],
      els: 'T1.5 w4.3 S6.75 T10.7 T15.1 S18.6 w21.5 T24.3 T28.2 w31.2 S33.7 T37.2 T41.3 S44.8 w47.3 T50.0 T53.8 w56.5 S59.1 T62.3 T66.3 S69.6 w71.9 T74.6'},
    /** h33 w04-314 + w02-314 (2025_09_26_07_41_39_00193, 49.9 px/m; brief of pand 0363100012112601 alone): the head, north-east
     * to south-west, the gateway into the court between two portieken (the mirror of the Charlotte de Bourbonstraat head). */
    {tag: 'h33-w02-314', a: [61.52, -107.22], b: [42.68, -87.62], els: 'T2.0 w5.3 S8.3 G14.05 U11.7 U15.8 S19.9 w22.4 T25.1'},
    /** h33 w03-44 (recording_2025-06-17_11-17-15_01823): the end on the Willem de Zwijgerlaan, one stack of wide windows over
     * the one-storey shop pavilion with its awning (0-5 m). */
    {tag: 'h33-w03-44', a: [74.06, -95.18], b: [61.52, -107.22], els: 'F2.5 T9.3'},
  ],
  czuid: [
    /** w02-314 (_00152, 40.0 px/m, 32 deg): Louise de Colignystraat 33-55, north-east to south-west. */
    {tag: 'w02-314', a: [-11.53, -31.05], b: [-61.55, 21.11],
      els: 'T2.9 w5.7 S7.9 T11.6 T15.7 S19.1 w21.6 T24.6 T28.5 w31.5 S33.8 T37.6 T41.7 S45.1 w47.6 T50.6 T54.6 w57.6 S60.0 T63.7 T67.9 S71.0'},
    /** w03-224 (_00137, 50 px/m): the one-storey row, Bestevâerstraat 222-230, five houses. */
    {tag: 'w03-224', a: [-62.7, 29.67], b: [-33.49, 57.48],
      els: 'H1.1 E3.8 H7.0 H10.3 E13.1 H15.7 H19.0 E21.7 H24.0 H27.7 E30.2 H32.9 H36.4 E39.3'},
    /** w05-223 (_00141, 50 px/m): the blank brick head of the wing over the row, two small square lights. */
    {tag: 'w05-223', a: [-61.16, 23.56], b: [-55.48, 28.94], els: 'q3.4'},
  ],
};

/** The court sides (inferred: no panorama; the galleries are seen behind the one-storey row in cz w03-224). */
const COURT: Record<Part, [P2, P2][]> = {
  bnoord: [[[69.46, -61.51], [24.35, -14.42]], [[86.71, -83.11], [70.68, -66.84]]],
  bzuid: [[[24.35, -14.42], [-20.8, 32.71]], [[-23.3, 35.32], [-10.52, 93.33]]],
  cnoord: [[[-4.23, -23.87], [51.07, -81.33]], [[53.16, -83.44], [65.97, -96.78]]],
  czuid: [[[-50.77, 24.61], [-4.23, -23.87]]],
};
/** Other exposed walls drawn with the plain grid: the heads' south-west returns over the pavilions (h32 w05-224, h33 w05-224),
 * the one-storey row's court side (w04-44) and the small returns at the south-west head (w06-134, w07-313, w08-43). */
const GRID: Record<Part, [P2, P2][]> = {bnoord: [[[90.93, -72.89], [96.19, -67.84]]], bzuid: [], cnoord: [[[65.97, -96.78], [70.98, -91.97]]],
  czuid: [[[-29.44, 53.28], [-54.05, 29.73]], [[-33.49, 57.48], [-29.44, 53.28]], [[-58.93, 25.69], [-62.7, 29.67]], [[-55.48, 28.94], [-58.93, 25.69]]]};

const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };

function onLine(a: P2, b: P2, n: P2, cx: number, cz: number, wn: P2): boolean {
  if (wn[0] * n[0] + wn[1] * n[1] < 0.97) return false;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const d = (cx - a[0]) * n[0] + (cz - a[1]) * n[1], s = (cx - a[0]) * u[0] + (cz - a[1]) * u[1];
  return Math.abs(d) < 1.3 && s > -0.5 && s < L + 0.5;
}

type El = {k: string; s: number};
const parse = (els: string): El[] => els.split(/\s+/).filter(Boolean).map(t => { const m = /^([A-Za-z]+)([\d.]+)$/.exec(t)!; return {k: m[1], s: Number(m[2])}; });

function openings(lay: Layout, len: number, tall: (s: number) => boolean, through: (s: number) => number | null = () => null): Win[] {
  const wins: Win[] = [];
  for (const {k, s} of parse(lay.els)) {
    if (s < -0.5 || s > len + 0.5) continue;
    const high = tall(s);
    switch (k) {
      case 'S':
        // red door between grey side panels
        wins.push({s, w: 1.0, y: [0.3, 2.15], o: {depth: 0.25, edge: 0.07, frame: C.sash, bars: [1.55], back: C.door}});
        for (const e of [-1, 1]) wins.push({s: s + e * 0.86, w: 0.6, y: [0.3, 2.15], o: {depth: 0.25, edge: 0.05, frame: C.sash, bars: [1.55], back: C.metal}});
        break;
      case 'T': if (high) ROWS.forEach(y => wins.push({s, w: 2.9, y, o: WIN({cols: 4})})); break;
      case 'w': if (high) ROWS.forEach(y => wins.push({s, w: 1.05, y, o: WIN()})); break;
      case 'q': for (const y of [6.6, 9.7]) wins.push({s, w: 0.4, y: [y, y + 0.4], o: {depth: 0.15, edge: 0.05, frame: C.sash}}); break;
      case 'U': if (high) ROWS.slice(1).forEach(y => wins.push({s, w: 2.9, y, o: WIN({cols: 4})})); break;
      // the gateway into the court, 9.3 m wide to 3.3 m (canopy and columns drawn by the front's extra): an open passage through
      // the head to its court wall (lane gap-hoofdweg-20261208), else a dark recess
      case 'G': { const d = through(s); wins.push({s, w: 9.3, y: [0.08, 3.3], o: d ? {depth: d, edge: 0, back: null, reveal: C.brick} : {depth: 0.45, edge: 0, frame: C.sash, back: C.soffit}}); break; }
      // the pavilion's glazed shop front, where the wall is the one-storey pavilion's
      case 'F': if (!high) wins.push({s, w: 3.6, y: [0.45, 3.2], o: WIN({cols: 4, bars: [2.4], sill: false})}); break;
      case 'H': wins.push({s, w: 2.1, y: [0.7, 2.4], o: WIN({cols: 3, bars: [1.25]})}); break;
      case 'E': wins.push({s, w: 0.95, y: [0.12, 2.2], o: {depth: 0.2, edge: 0.06, frame: C.sash, bars: [1.7], back: C.door}}); break;
      default: throw new Error(`versteeg: unknown element ${k}${s} on ${lay.tag}`);
    }
  }
  return wins;
}

type Surf = {type: string; rings: number[][][]};
type Piece = {s0: number; s1: number; top: number; off: number};
/** The shell wall pieces on a line (3DBAG walls within 1.3 m of its plane, from the ground): extent along it, top, and how far
 * in front of the line they stand. */
function piecesOn(a: P2, n: P2, u: P2, surfaces: Surf[]): Piece[] {
  const pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > 1.3)) continue;
    const ss = r.map(p => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 1) continue;
    pcs.push({s0, s1, top: Math.max(...r.map(p => p[1])), off: os.reduce((x, y) => x + y, 0) / os.length});
  }
  return pcs;
}
const topOf = (pcs: Piece[]) => (s: number) => Math.max(0, ...pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05).map(p => p.top));
/** The offset of the wall at s (the tallest piece covering it; 0 where none). */
const offOf = (pcs: Piece[]) => (s: number) => {
  const c = pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05).sort((x, y) => y.top - x.top)[0];
  return c ? c.off : 0;
};
/** The frame F moved `o` out along its normal. */
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});

/** The eaves: a dark soffit box 0.8 m out, its back 12 cm inside the wall and its top 13 cm over the roof edge (8 cm over the kit's
 * coping on the gallery walls), under a pale fascia board 0.42 m tall round its front; the soffit stops 10 cm short of the
 * board's ends and 7 cm under its top, so no
 * two faces of the pair lie in one plane or within 3 cm (audit:glb z-fight bands). */
function eaves(b: BuildingTools, F: FR, s0: number, s1: number, top: number) {
  if (s1 - s0 < 0.3) return;
  slab(b, F.f, (s0 + s1) / 2, top - 0.1, s1 - s0 - 0.2, 0.23, 0.92, C.soffit, -0.12);
  slab(b, F.f, (s0 + s1) / 2, top - 0.22, s1 - s0, 0.42, 0.14, C.fascia, 0.72);
}

/** Eaves along the tall stretches of a line on the wall that carries them: at every 0.25 m the tallest piece (the most
 * forward of equals), runs of one top and plane clipped to their pieces' ends and kept 2 cm off a neighbouring run, so no
 * board runs past a wall end or doubles a wall 3DBAG drew twice; a pale gutter board along the one-storey row. */
function eavesRun(b: BuildingTools, F: FR, pcs: Piece[]) {
  if (!pcs.length) return;
  const lo = Math.min(...pcs.map(p => p.s0)), hi = Math.max(...pcs.map(p => p.s1)), step = 0.25;
  type Run = {s0: number; s1: number; top: number; off: number};
  const runs: Run[] = [];
  for (let s = lo; s < hi; s += step) {
    const m = Math.min(hi, s + step / 2), on = pcs.filter(p => m >= p.s0 && m <= p.s1);
    if (!on.length) continue;
    const p = on.reduce((x, y) => (y.top > x.top + 0.05 || (Math.abs(y.top - x.top) <= 0.05 && y.off > x.off) ? y : x));
    const r = runs.at(-1);
    if (r && Math.abs(r.top - p.top) < 0.05 && Math.abs(r.off - p.off) < 0.05 && s <= r.s1 + 1e-6) r.s1 = Math.min(hi, Math.max(r.s1, Math.min(p.s1, s + step)));
    else runs.push({s0: Math.max(s, p.s0), s1: Math.min(p.s1, s + step), top: p.top, off: p.off});
  }
  runs.forEach((r, i) => {
    const s0 = i > 0 && runs[i - 1].s1 > r.s0 - 0.03 ? r.s0 + 0.02 : r.s0, s1 = i + 1 < runs.length && runs[i + 1].s0 < r.s1 + 0.03 ? r.s1 - 0.02 : r.s1;
    const G = shifted(F, r.off);
    if (r.top > TALL) eaves(b, G, s0, s1, r.top);
    else if (r.top > 2 && s1 - s0 > 0.3) slab(b, G.f, (s0 + s1) / 2, r.top - 0.22, s1 - s0, 0.22, 0.4, C.fascia, 0);
  });
}

/** The portiek's canopy and its glazed stair bay: a glass prism with canted corners, its grey metal mullions and 13 rows of
 * transoms laid on each facet 4 cm proud (no pane frame panels: on 0.45 m cants they met the front's in one plane). */
function portiek(b: BuildingTools, F: FR, s: number) {
  slab(b, F.f, s, 2.22, 2.6, 0.14, 0.75, C.concrete);
  const plan = {t: s, base: 1.95, front: 1.35, out: 0.32};
  cantedBayOn(b, F.f, {plan, body: BAY, bands: [{y: BAY[1], h: 0.12, d: 0.03}], colours: {wall: C.glass, trim: C.metal, glass: C.glass, frame: C.metal}});
  const rows = 13, rh = (BAY[1] - BAY[0]) / rows;
  for (const fc of cantedBayFacets(plan)) {
    const ff = facetFrame(F.f, fc), w = fc.width;
    for (let k = 0; k < rows; k++) slab(b, ff, w / 2, BAY[0] + k * rh, w - 0.1, 0.05, 0.04, C.metal);
    for (const t of fc.index === 1 ? [0.04, w / 2, w - 0.04] : [0.04, w - 0.04]) slab(b, ff, t, BAY[0], 0.05, BAY[1] - BAY[0], 0.04, C.metal);
  }
}

/** A gateway's passage: where a court line `c` runs parallel behind front `a`-`b` across the gate at `s`, the depth to it and
 * the gate's centre along `c`. */
export function passageTo(a: P2, b: P2, s: number, court: [P2, P2][]): {depth: number; at: number; line: [P2, P2]} | null {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = normalOf(a, b);
  const P: P2 = [a[0] + u[0] * s, a[1] + u[1] * s];
  for (const [c0, c1] of court) {
    const cl = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), uc: P2 = [(c1[0] - c0[0]) / cl, (c1[1] - c0[1]) / cl];
    if (Math.abs(uc[0] * u[0] + uc[1] * u[1]) < 0.97) continue;
    const at = (P[0] - c0[0]) * uc[0] + (P[1] - c0[1]) * uc[1], depth = -((c0[0] - a[0]) * n[0] + (c0[1] - a[1]) * n[1]);
    if (at > 4.65 && at < cl - 4.65 && depth > 2 && depth < 20) return {depth, at, line: [c0, c1]};
  }
  return null;
}

function makeFront(lay: Layout, surfaces: Surf[], court: [P2, P2][] = []): Front {
  const a = lay.a, b = lay.b, n = normalOf(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const pcs = piecesOn(a, n, u, surfaces), top = topOf(pcs), off = offOf(pcs), tall = (s: number) => top(s) > TALL;
  // the passage stops 3 cm short of the court wall, whose own opening (courtHeadFront) is cut 5 cm deep
  const through = (s: number) => { const p = passageTo(a, b, s, court); return p ? p.depth + off(s) - 0.03 : null; };
  const wins = openings(lay, len, tall, through);
  const segs: Seg[] = [{s: [0, len], bands: [[99, C.brick]], wins}];
  const stairs = parse(lay.els).filter(e => e.k === 'S' && tall(e.s)).map(e => e.s), gates = parse(lay.els).filter(e => e.k === 'G').map(e => e.s);
  return {tag: lay.tag, a, b, n, ownEdge: true, segs, extra: (bb, F) => {
    for (const s of stairs) portiek(bb, shifted(F, off(s)), s);
    // the gateway's canopy, 0.8 m out over its whole width, and its round-shafted middle column (a square post here)
    for (const g of gates) {
      const G = shifted(F, off(g)), d = through(g);
      slab(bb, G.f, g, 3.3, 10.0, 0.16, 0.92, C.concrete, -0.12);
      // the round-shafted columns down the passage's middle (2025_09_26_07_41_39_00186: four in a row), square posts here
      for (const k of d ? [0, 1, 2, 3] : [0]) slab(bb, G.f, g, 0, 0.35, 3.3, 0.35, C.concrete, -0.4 - k * (d! - 0.8) / 3);
    }
    // a downpipe in the middle of every bay between two stair bays
    for (let k = 0; k + 1 < stairs.length; k++) {
      let m = (stairs[k] + stairs[k + 1]) / 2;
      if (gates.some(g => Math.abs(g - m) < 5)) continue;
      // the bay middle is the party line, where 3DBAG's walls jog a few cm: the pipe stands just past the jog, clear of its face
      const e = pcs.flatMap(p => [p.s0, p.s1]).find(v => Math.abs(v - m) < 0.15);
      if (e !== undefined) m = e + 0.16;
      slab(bb, shifted(F, off(m)).f, m, 0.15, 0.12, top(m) - 0.45, 0.1, C.metal, 0.02);
    }
    eavesRun(bb, F, pcs);
  }};
}

/** The gallery storeys of a court wall: decks 1.4 m out with a grey balustrade on the three upper storeys, the eaves. */
function galleryDecks(bb: BuildingTools, F: FR, yt: number, s0 = 0, s1 = F.len) {
  const m = (s0 + s1) / 2, w = s1 - s0;
  for (let r = 1; r < ROWS.length; r++) {
    const y = ROWS[r][0] - 0.9;
    slab(bb, F.f, m, y - 0.16, w, 0.16, 1.4, C.concrete);
    slab(bb, F.f, m, y, w, 1.0, 0.05, C.rail, 1.35);
  }
  eaves(bb, F, s0, s1, yt);
}
// (the gallery doors' sills 6 cm over the deck: at the deck's level their reveal floor lay in its top)
const GALLERY_ROWS = ROWS.map((y, r) => ({y: (r === 0 ? y : [y[0] - 0.84, y[1]]) as [number, number], w: r === 0 ? 1.6 : 2.4,
  o: WIN(r === 0 ? {} : {colsAt: [0.9, 0.95], bars: [2.45], sill: false})}));

/**
 * A head's court wall with the gateway's court mouth cut through it (lane gap-hoofdweg-20261208): the gallery zone's windows
 * on its 3.6 m pitch (none on the ground storey across the mouth), the decks, and the mouth itself, 9.3 m by 3.3 m, open.
 */
function courtHeadFront(line: [P2, P2], at: number, surfaces: Surf[], tag: string): Front {
  const [a, b] = line, n = normalOf(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  // the decks and eaves along the tall pieces only (a low piece's roof at the line's end lies at the first deck's level)
  const pcs = piecesOn(a, n, u, surfaces), tall = pcs.filter(p => p.top > TALL), top = Math.max(0, ...tall.map(p => p.top));
  const t0 = Math.max(0, Math.min(...tall.map(p => p.s0))), t1 = Math.min(len, Math.max(...tall.map(p => p.s1)));
  const k = Math.floor((len - 0.6) / 3.6), s0 = (len - k * 3.6) / 2, wins: Win[] = [];
  for (let j = 0; j < k; j++) {
    const c = s0 + (j + 0.5) * 3.6;
    GALLERY_ROWS.forEach((g, r) => { if (!(r === 0 && Math.abs(c - at) < 4.65 + 0.3 + g.w / 2)) wins.push({s: c, w: g.w, y: g.y, o: g.o}); });
  }
  wins.push({s: at, w: 9.3, y: [0.08, 3.3], o: {depth: 0.05, edge: 0, back: null, reveal: C.brick}});
  return {tag, a, b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}], extra: (bb, F) => {
    galleryDecks(bb, F, top, t0, t1);
    // (from the wall plane: sunk 12 cm like the street canopy, its soffit would lie in the mouth's ceiling)
    slab(bb, F.f, at, 3.3, 10.0, 0.16, 0.8, C.concrete, 0.02);
  }};
}

function build(b: BuildingTools, raw0: Src, part: Part) {
  const dd = dropDoubledWalls(raw0.surfaces as Surf[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const fronts = LAYOUTS[part].map(lay => makeFront(lay, src.surfaces as Surf[], COURT[part]));
  // the gateways' court mouths
  for (const lay of LAYOUTS[part]) for (const g of parse(lay.els).filter(e => e.k === 'G')) {
    const p = passageTo(lay.a, lay.b, g.s, COURT[part]);
    if (p) fronts.push(courtHeadFront(p.line, p.at, src.surfaces as Surf[], `${lay.tag}-court`));
  }
  const lines = (ls: [P2, P2][]) => ls.map(([a, c]) => ({a, c, n: normalOf(a, c)}));
  const court = lines(COURT[part]), grid = lines(GRID[part]);
  const on = (ls: ReturnType<typeof lines>, w: {n: P2; cx: number; cz: number}) => ls.some(e => onLine(e.a, e.c, e.n, w.cx, w.cz, w.n));
  const gallery = (): Zone => ({bands: [[99, C.brick]], rows: ROWS.map((y, r) => ({y: r === 0 ? y : [y[0] - 0.9, y[1]] as [number, number], pitch: 3.6, w: r === 0 ? 1.6 : 2.4,
      o: WIN(r === 0 ? {} : {colsAt: [0.9, 0.95], bars: [2.45], sill: false})})),
    // the access galleries on the three upper storeys: a concrete deck 1.4 m out with a grey balustrade
    extra: (bb, F, w) => galleryDecks(bb, F, w.yt)});
  const plainGrid = (h: number): Zone => ({bands: [[99, C.brick]], rows: h > TALL ? ROWS.map(y => ({y, pitch: 3.2, w: 1.05, o: WIN()}))
    : [{y: [0.7, 2.4], pitch: 3.4, w: 1.6, o: WIN({cols: 2})}], extra: (bb, F, w) => { if (w.yt > TALL) eaves(bb, F, 0, F.len, w.yt); }});
  // the one-storey shop pavilions at the two heads on the Willem de Zwijgerlaan (pand 32, pand 33): glazed on every side
  const shopPart = part === 'bnoord' || part === 'cnoord';
  const shop = (): Zone => ({bands: [[0.45, C.brick], [99, C.brick]], rows: [{y: [0.45, 3.2], pitch: 2.0, w: 1.75, o: WIN({cols: 2, bars: [2.4], sill: false})}],
    extra: (bb, F, w) => slab(bb, F.f, F.len / 2, w.yt - 0.22, F.len, 0.22, 0.4, C.fascia, 0)});
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.concrete, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.18, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => {
      if (w.yb > 1 || w.len < 2.2) return null;
      if (shopPart && w.yt < 6) return shop();
      if (on(court, w)) return w.yt > TALL && w.len >= 4 ? gallery() : plainGrid(w.yt);
      if (on(grid, w)) return plainGrid(w.yt);
      return null;
    },
    plain: w => (!on(court, w) && !on(grid, w) && !(shopPart && w.yt < 6)) || w.yt - w.yb < 2.6 || w.len < 2.2,
  });
  resetFaces();
  flushFaces(b);
}

export const VERSTEEG_IDS = ['versteeg-bourbon-noord', 'versteeg-bourbon-zuid', 'versteeg-coligny-noord', 'versteeg-coligny-zuid'] as const;
const SOURCES: Record<(typeof VERSTEEG_IDS)[number], [unknown, Part]> = {
  'versteeg-bourbon-noord': [bourbonNoordSource, 'bnoord'], 'versteeg-bourbon-zuid': [bourbonZuidSource, 'bzuid'],
  'versteeg-coligny-noord': [colignyNoordSource, 'cnoord'], 'versteeg-coligny-zuid': [colignyZuidSource, 'czuid'],
};
export const buildVersteeg = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof VERSTEEG_IDS)[number]];
  build(b, s as Src, p);
};
