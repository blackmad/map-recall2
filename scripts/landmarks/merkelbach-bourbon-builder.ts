import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import colignySource from './merkelbach-coligny-footprints.json';
import stolbergSource from './merkelbach-stolberg-footprints.json';

/**
 * B. Merkelbach and J.F. Karsten's 1937 housing on the Louise de Colignystraat and the Juliana van Stolbergstraat (Bos en
 * Lommer, Landlust-Noord; ordekaart object 14864, orde 1; 15 BAG panden, 19 with the parts of the two heads). The mirror of
 * G. Versteeg's complex next door (versteeg-*, ordekaart 14865, across the Louise de Colignystraat; no shared pand or wall):
 * two straight 171 m four-storey wings either side of a garden court, from the Willem de Zwijgerlaan south-west to the
 * Bestevâerstraat, where a row of one-storey houses under a pantile hipped roof (Bestevâerstraat 232-238) closes the court.
 * One model per wing on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell
 * --foot-to-ground):
 *  - merkelbach-coligny: Louise de Colignystraat 2-54 with the head on the Willem de Zwijgerlaan, and the one-storey row
 *    Bestevâerstraat 232-238 (9 panden);
 *  - merkelbach-stolberg: Juliana van Stolbergstraat 1-51 with the head, Willem de Zwijgerlaan 331 (6 panden).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/merkelbach-*-brief.md and the
 * single-pand briefs of the two heads (heights on the Stolberg head crop, 2025_09_26_07_41_39_00209, 50 px/m):
 *  - the street fronts repeat one 26.1 m module per pand, symmetric about the party lines: a pair of wide windows (`B`) on
 *    each party line between two portieken, and between the portieken a single, a pair of wide windows and a single;
 *  - `B`: 3.0 m four-light windows in a pale concrete surround that runs as one bay from the raised ground floor to the eaves,
 *    a pale panel under each window with a grey grille box over its foot (the French-balcony rail);
 *  - portiek (`L`, `R`): a pale door with a fanlight in a pale surround, the stair's two-light landing windows on the half
 *    storeys and a single on the top floor, set 0.55 m to the side of the stair (left `L`, right `R`);
 *  - a deep flat eaves: a dark boarded soffit under a thin pale fascia;
 *  - the heads: a 9 m gateway through to the court under the pair of wide windows, a row of round columns down it (square
 *    posts here), and a one-storey glazed pavilion under a pantile hip at the Willem de Zwijgerlaan end;
 *  - the end gables: one `B` stack 2.1 m from the street corner and a column of small kitchen lights (w02-44, mk-h-col);
 *  - the court sides (inferred from w02-224 and the heads' court crops): a brick stack 1.5 m proud in the middle of each pand
 *    with small lights, flanked on the three upper storeys by cantilevered balconies with grey slatted balustrades;
 *  - the one-storey row (w02-224): wide windows and pale doors under a pale gutter board and pantile hip, a gated path into
 *    the court in the middle.
 */
const C = {brick: 'brick', sash: 'frame', panel: 'concrete', grille: 'stone', door: 'green', soffit: 'bronze', fascia: 'pink',
  flat: 'slate', tile: 'ochre', rail: 'blue', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Part = 'col' | 'sto';

/** The `B` windows' glass per storey, the pale panels between them, and the surround's top (Stolberg head crop, 50 px/m). */
const BGLASS: [number, number][] = [[1.8, 3.84], [4.8, 6.76], [7.7, 9.64], [10.6, 12.5]];
const BTOP = 12.76, BFOOT = 1.3;
/** Singles per storey, the stair's landing lights and door. */
const WROWS: [number, number][] = [[2.1, 3.9], [5.06, 6.84], [8.06, 9.7], [10.9, 12.5]];
const LANDINGS: [number, number][] = [[5.6, 6.9], [8.56, 9.8]];
/** Floor levels behind the court balconies. */
const FLOORS = [0.9, 3.9, 6.8, 9.7];
const TALL = 8.5, PERIOD = 26.1, GATE_H = 3.8;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.06, bar: 0.05, frame: C.sash, ...o});

/** One street module from party line `p`: the pair's second `B`, portiek, single, inner pair, single, portiek, the next pair's first `B`. */
const MODULE: [string, number][] = [['B', 2.05], ['L', 5.5], ['w', 8.1], ['B', 11.0], ['B', 15.1], ['w', 18.0], ['R', 20.6], ['B', 24.05]];
type El = {k: string; s: number; w?: number};
const modules = (p0: number, p1: number): El[] => {
  const out: El[] = [];
  for (let p = p0; p <= p1 + 1e-6; p += PERIOD) for (const [k, d] of MODULE) out.push({k, s: +(p + d).toFixed(2)});
  return out;
};
const parse = (els: string): El[] => els.split(/\s+/).filter(Boolean).map(t => { const m = /^([A-Za-z]+)([\d.]+)$/.exec(t)!; return {k: m[1], s: Number(m[2])}; });

/** A front: `a`, `b` the viewer's left and right ends (native metres, the complex's frame), its openings by `s` from `a`. */
type Line = {tag: string; a: P2; b: P2; els: El[]; kind: 'street' | 'gable' | 'row'};
/**
 * The street lines. Louise de Colignystraat (faces SE), from the Bestevâerstraat end: party lines at 26.01 + 26.1 k (3DBAG),
 * the head from 130.43; the head read off mk-h-col w01-134 (2025_09_26_07_41_39_00176, 48.2 px/m): the module up to the pair
 * over the gateway (154.73, 159.18), the gateway 152.3-161.6, a portiek and two singles to the corner over the pavilion.
 * Juliana van Stolbergstraat (faces NW), from the Willem de Zwijgerlaan end: the head read off mk-h-sto w05-314 (9.1 m,
 * _00206) and w01-314 (31.4 m from s 9.2, _00209), party lines at 40.56 + 26.1 k.
 */
const COL_ST: Line = {tag: 'col-w01-134', kind: 'street', a: [-27.47, 61.03], b: [90.75, -62.53],
  els: [...modules(-0.09, 104.31).filter(e => e.s < 130.43), ...parse('B132.48 L135.93 w138.53 B141.43 B145.53 w148.43 R151.03 B154.73 G156.95 B159.18 L162.93 w165.33 w167.85')]};
const STO_ST: Line = {tag: 'sto-w01-314', kind: 'street', a: [58.26, -93.6], b: [-60.21, 30.11],
  els: [...parse('w3.15 w5.1 R7.55 B11.9 G14.1 B16.5 L20.2 w22.65 B25.45 B29.5 w32.35 R34.9 B38.4'), ...modules(40.56, 144.96).filter(e => e.s < 171.29)]};
/** The four end gables (w02-44 of the Coligny head, 49.9 px/m: one `B` stack 2.06 m from the street corner, small lights 5.8 m). */
const GABLES: Record<Part, Line[]> = {
  col: [{tag: 'col-ne', kind: 'gable', a: [90.75, -62.53], b: [83.2, -69.7], els: parse('B2.06 k5.8')},
    {tag: 'col-sw', kind: 'gable', a: [-35.22, 54.08], b: [-27.68, 61.25], els: parse('B8.34 k4.6')}],
  sto: [{tag: 'sto-ne', kind: 'gable', a: [65.82, -86.36], b: [58.26, -93.6], els: parse('B8.41 k4.67')},
    {tag: 'sto-sw', kind: 'gable', a: [-60.21, 30.11], b: [-52.65, 37.35], els: parse('B2.06 k5.8')}],
};
/** The one-storey row Bestevâerstraat 232-238 (merkelbach-coligny-zuid w02-224, 2025_09_26_07_41_39_00283, 50 px/m), symmetric
 * about the gated path: `h` single, `H` wide three-light, `m` two-light, `E` door, `X` the gate. */
const ROW: Line = {tag: 'row-w02-224', kind: 'row', a: [-59.98, 37.09], b: [-34.69, 61.31],
  els: parse('h1.33 E3.93 H7.0 H10.05 E13.05 m14.95 X17.5 m20.05 E21.95 H24.95 H28.0 E31.07 h33.7')};
/** The court lines (`a` the viewer's left from the court). */
const COL_CT: Line = {tag: 'col-court', kind: 'street', a: [83.2, -69.7], b: [-35.22, 54.08], els: []};
const STO_CT: Line = {tag: 'sto-court', kind: 'street', a: [-52.65, 37.35], b: [65.82, -86.36], els: []};

const STREETS: Record<Part, Line[]> = {col: [COL_ST, ROW], sto: [STO_ST]};
const COURTS: Record<Part, Line> = {col: COL_CT, sto: STO_CT};

const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
const lenOf = (l: {a: P2; b: P2}) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
const unitOf = (l: {a: P2; b: P2}): P2 => { const L = lenOf(l); return [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L]; };
const shiftLine = (l: Line, o: number, tag: string): Line => { const n = normalOf(l.a, l.b); return {...l, tag, a: [l.a[0] + n[0] * o, l.a[1] + n[1] * o], b: [l.b[0] + n[0] * o, l.b[1] + n[1] * o]}; };

type Surf = {type: string; rings: number[][][]};
type Piece = {s0: number; s1: number; top: number; foot: number; off: number};
/** The shell wall pieces on a line (within 1.0 m of its plane): extent along it, foot, top, and offset. */
function piecesOn(l: {a: P2; b: P2}, surfaces: Surf[], tol = 1.0): Piece[] {
  const n = normalOf(l.a, l.b), u = unitOf(l), L = lenOf(l), pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - l.a[0]) * n[0] + (p[2] - l.a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > tol)) continue;
    // clipped to the line's own extent: the row's walls run on past the end gables' lines
    const ss = r.map(p => (p[0] - l.a[0]) * u[0] + (p[2] - l.a[1]) * u[1]), s0 = Math.max(-0.3, Math.min(...ss)), s1 = Math.min(L + 0.3, Math.max(...ss));
    if (s1 - s0 < 0.3) continue;
    pcs.push({s0, s1, top: Math.max(...r.map(p => p[1])), foot: Math.min(...r.map(p => p[1])), off: os.reduce((x, y) => x + y, 0) / os.length});
  }
  return pcs;
}
const covering = (pcs: Piece[], s: number) => pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
const topOf = (pcs: Piece[]) => (s: number) => Math.max(0, ...covering(pcs, s).map(p => p.top));
const footOf = (pcs: Piece[]) => (s: number) => Math.min(99, ...covering(pcs, s).map(p => p.foot));
const offOf = (pcs: Piece[]) => (s: number) => { const c = covering(pcs, s).sort((x, y) => y.top - x.top)[0]; return c ? c.off : 0; };
/** A front's frame moved back onto its line: the kit hands `extra` a frame on the mean plane of the walls it owns, the
 * pieces' offsets here are measured from the line itself. */
const onLine = (F: FR, l: {a: P2}): FR => ({len: F.len, f: {...F.f, origin: [l.a[0], l.a[1]]}});
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});

/** The deep eaves: a dark boarded soffit box 0.8 m out under a pale fascia board (as versteeg-bourbon-builder; `drop` lowers a
 * gable's pair 4 cm so its top never lies in the street eaves' plane where they cross at a corner). */
function eaves(b: BuildingTools, F: FR, s0: number, s1: number, top: number, drop = 0) {
  if (s1 - s0 < 0.3) return;
  slab(b, F.f, (s0 + s1) / 2, top - 0.1 - drop, s1 - s0 - 0.2, 0.23, 0.92, C.soffit, -0.12);
  slab(b, F.f, (s0 + s1) / 2, top - 0.22 - drop, s1 - s0, 0.42, 0.14, C.fascia, 0.72);
}
/** Eaves along the tall runs of a line (runs of one top and plane, kept 2 cm apart); a gutter board along the low row. */
function eavesRun(b: BuildingTools, F: FR, pcs: Piece[], drop = 0) {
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
    if (r.top > TALL) eaves(b, G, s0, s1, r.top, drop);
    // the low gutter board stops 5 cm short of each run's ends, clear of the walls it meets there
    else if (r.top > 2 && s1 - s0 > 0.4) slab(b, G.f, (s0 + s1) / 2, r.top - 0.22, s1 - s0 - 0.1, 0.22, 0.4, C.fascia, 0);
  });
}

/** The `B` bay's four-light windows (the pale panels between them are slabs in frontExtra: a recess touching a window
 * would win over it in the kit's cut, the first opening listed wins). */
function bWins(s: number, foot: number): Win[] {
  return BGLASS.filter(g => g[0] >= foot).map(g => ({s, w: 3.0, y: g, o: WIN({cols: 4, bars: [g[1] - g[0] - 0.55]})}));
}
/** The pale panels of a `B` bay between its windows, from `y0` up to the surround's head. */
function bPanels(s: number, y0: number): [number, number][] {
  const out: [number, number][] = [];
  let lo = Math.max(BFOOT, y0);
  for (const g of BGLASS) { if (g[0] - lo > 0.1) out.push([lo, g[0]]); lo = Math.max(lo, g[1]); }
  if (BTOP - lo > 0.05) out.push([lo, BTOP]);
  return out;
}

/** The foot of the openings at s: the wall's, or over a gateway the top of its beam. */
const gateFoot = (line: Line, foot: (s: number) => number) => {
  const gates = line.els.filter(e => e.k === 'G').map(e => e.s);
  return (s: number) => (gates.some(g => Math.abs(s - g) < 4.6) ? Math.max(foot(s), GATE_H + 0.3) : foot(s));
};

function openings(line: Line, len: number, tall: (s: number) => boolean, foot: (s: number) => number, through: (s: number) => number | null): Win[] {
  const wins: Win[] = [], gf = gateFoot(line, foot);
  // the gateway first: the kit's cut keeps the first of two touching openings
  for (const {k, s} of [...line.els].sort((x, y) => Number(y.k === 'G') - Number(x.k === 'G'))) {
    if (s < -0.5 || s > len + 0.5) continue;
    const high = tall(s), f = gf(s);
    switch (k) {
      case 'B': if (high) wins.push(...bWins(s, f)); break;
      case 'w': if (high) WROWS.forEach(y => wins.push({s, w: 1.05, y, o: WIN({cols: 1, bars: [y[1] - y[0] - 0.45]})})); break;
      case 'L': case 'R': {
        if (!high) break;
        // the pale door with its fanlight in one pale surround, the landing lights, the top-floor single to the side
        wins.push({s, w: 1.5, y: [0.12, 2.0], o: {depth: 0.25, edge: 0.07, frame: C.sash, cols: 2, back: C.door}});
        wins.push({s, w: 2.2, y: [2.08, 3.9], o: WIN({cols: 3})});
        LANDINGS.forEach(y => wins.push({s, w: 2.2, y, o: WIN({cols: 2})}));
        wins.push({s: s + (k === 'L' ? -0.55 : 0.55), w: 1.05, y: WROWS[3], o: WIN({bars: [1.15]})});
        break;
      }
      case 'k': if (high) for (const y of [3.55, 6.55, 9.5, 12.45]) wins.push({s, w: 1.5, y: [y, y + 0.55], o: WIN({cols: 2})}); break;
      // the gateway into the court: open through the head to its court wall, else a dark recess
      case 'G': { const d = through(s); wins.push({s, w: 9.0, y: [0.08, GATE_H], o: d ? {depth: d, edge: 0, back: null, reveal: C.brick} : {depth: 0.45, edge: 0, back: C.dark}}); break; }
      case 'h': wins.push({s, w: 1.1, y: [1.0, 2.6], o: WIN({bars: [1.25], sill: C.panel})}); break;
      case 'm': wins.push({s, w: 1.5, y: [1.0, 2.6], o: WIN({cols: 2, bars: [1.25], sill: C.panel})}); break;
      case 'H': wins.push({s, w: 2.3, y: [1.0, 2.6], o: WIN({cols: 3, bars: [1.25], sill: C.panel})}); break;
      case 'E': wins.push({s, w: 1.0, y: [0.1, 2.65], o: {depth: 0.2, edge: 0.06, frame: C.sash, bars: [2.15], back: C.door}}); break;
      // the gated path into the court: a dark opening behind a bar gate
      case 'X': wins.push({s, w: 1.6, y: [0.06, 2.15], o: {depth: 0.6, edge: 0.05, frame: C.grille, cols: 9, bar: 0.03, back: C.dark}}); break;
      default: throw new Error(`merkelbach: unknown element ${k}${s} on ${line.tag}`);
    }
  }
  return wins;
}

/** A gateway's passage: where the court line runs parallel behind street line `l` across the gate at `s`, the depth to it and
 * the gate's centre along the court line. */
export function passageTo(l: {a: P2; b: P2}, s: number, court: {a: P2; b: P2}): {depth: number; at: number} | null {
  const u = unitOf(l), n = normalOf(l.a, l.b), P: P2 = [l.a[0] + u[0] * s, l.a[1] + u[1] * s];
  const uc = unitOf(court), cl = lenOf(court);
  if (Math.abs(uc[0] * u[0] + uc[1] * u[1]) < 0.97) return null;
  const at = (P[0] - court.a[0]) * uc[0] + (P[1] - court.a[1]) * uc[1], depth = -((court.a[0] - l.a[0]) * n[0] + (court.a[1] - l.a[1]) * n[1]);
  return at > 4.6 && at < cl - 4.6 && depth > 2 && depth < 20 ? {depth, at} : null;
}

/** The B bays' surround jambs, the grille boxes over the window feet, the portiek surrounds, the gateway's beam and columns. */
function frontExtra(bb: BuildingTools, F0: FR, line: Line, pcs: Piece[], through: (s: number) => number | null) {
  const F = onLine(F0, line), top = topOf(pcs), foot = gateFoot(line, footOf(pcs)), off = offOf(pcs), drop = line.kind === 'gable' ? 0.04 : 0;
  for (const {k, s} of line.els) {
    if (s < 0 || s > F.len || top(s) < TALL) continue;
    const G = shifted(F, off(s)), f = foot(s);
    if (k === 'B') {
      const y0 = Math.max(BFOOT, f);
      for (const e of [-1, 1]) slab(bb, G.f, s + e * 1.54, y0, 0.08, BTOP - y0, 0.05, C.panel, 0);
      slab(bb, G.f, s, BTOP, 3.16, 0.08, 0.06, C.panel, 0);
      // the panels 5 cm proud (clear of the 3 cm z-fight band), 1 cm clear of the windows' reveals
      for (const [p0, p1] of bPanels(s, f)) slab(bb, G.f, s, p0 + 0.01, 3.0, p1 - p0 - 0.02, 0.05, C.panel, 0);
      // the grille box: a grey slatted rail 1.6 m wide over the foot of each window, 0.12 m out
      for (const g of BGLASS) if (g[0] >= f) slab(bb, G.f, s, g[0] - 0.45, 1.6, 0.92, 0.06, C.grille, 0.1);
    } else if ((k === 'L' || k === 'R') && f < 0.5) {
      for (const e of [-1, 1]) slab(bb, G.f, s + e * 1.16, 0.0, 0.12, 3.98, 0.05, C.panel, 0);
      slab(bb, G.f, s, 3.9, 2.44, 0.1, 0.06, C.panel, 0);
    } else if (k === 'G') {
      // the concrete beam over the gateway and the round-shafted columns down the passage's middle (square posts here)
      slab(bb, G.f, s, GATE_H, 9.2, 0.3, 0.08, C.panel, 0);
      const d = through(s);
      for (const j of d ? [0, 1, 2, 3] : [0]) slab(bb, G.f, s, 0, 0.32, GATE_H, 0.32, C.panel, -0.5 - j * ((d ?? 1) - 1.0) / 3);
    }
  }
  // the row's two square brick chimneys on its ridge (w02-224: 13.1-13.8 m and 21.5-22.1 m, tops about 5.1 m)
  if (line.kind === 'row') for (const s of [13.45, 21.8]) slab(bb, F.f, s, 3.0, 0.7, 2.1, 0.7, C.brick, -3.55);
  eavesRun(bb, F, pcs, drop);
}

function makeFront(line: Line, surfaces: Surf[], court: Line): Front {
  const a = line.a, b = line.b, n = normalOf(a, b), len = lenOf(line);
  const pcs = piecesOn(line, surfaces), top = topOf(pcs), foot = footOf(pcs), off = offOf(pcs);
  const tall = (s: number) => top(s) > TALL;
  // the passage stops 3 cm short of the court wall, whose own opening is cut 5 cm deep
  const through = (s: number) => { if (line.kind !== 'street') return null; const p = passageTo(line, s, court); return p ? p.depth + off(s) - 0.03 : null; };
  const wins = openings(line, len, tall, foot, through);
  return {tag: line.tag, a, b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}],
    extra: (bb, F) => frontExtra(bb, F, line, pcs, through)};
}

/** A cantilevered court balcony: a concrete deck 1.4 m out and a grey slatted balustrade round its front and ends. */
function balcony(bb: BuildingTools, F: FR, s0: number, s1: number, y: number) {
  const m = (s0 + s1) / 2, w = s1 - s0;
  slab(bb, F.f, m, y - 0.18, w, 0.18, 1.4, C.panel);
  slab(bb, F.f, m, y, w, 1.0, 0.05, C.rail, 1.35);
  for (const e of [s0 + 0.03, s1 - 0.03]) slab(bb, F.f, e, y, 0.05, 1.0, 1.32, C.rail, 0.02);
}

/**
 * The court side, inferred (no panorama reaches the gardens; the court elevations are seen across the row in w02-224 and at
 * the heads, mk-h-col w03-314, mk-h-sto w02-134): per pand a brick stack 1.5 m proud with a small light per storey, flanked
 * on the upper storeys by balconies 4.6 m long, a door and a wide window behind each, a two-light and a single beyond. The
 * heads' gateways open into the court under a run of balconies.
 */
function courtFronts(line: Line, surfaces: Surf[], part: Part): Front[] {
  const pcs = piecesOn(line, surfaces), len = lenOf(line);
  const projLine = shiftLine(line, 1.49, `${line.tag}-stack`), ppcs = piecesOn(projLine, surfaces, 0.4);
  // the stacks: projection pieces taller than the eaves line
  const stacks = ppcs.filter(p => p.top > TALL).map(p => (p.s0 + p.s1) / 2);
  const wins: Win[] = [], swins: Win[] = [], top = topOf(pcs), foot = footOf(pcs);
  // the gateways' court mouths
  const street = part === 'col' ? COL_ST : STO_ST;
  const mouths = street.els.filter(e => e.k === 'G').map(e => passageTo(street, e.s, line)?.at).filter((v): v is number => v !== undefined);
  const inMouth = (s: number, w: number) => mouths.some(m => Math.abs(s - m) < 4.5 + w / 2 + 0.25);
  for (const m of stacks) {
    for (const y of [[2.3, 3.4], [5.3, 6.4], [8.3, 9.4], [11.3, 12.4]] as [number, number][]) swins.push({s: m, w: 0.8, y, o: WIN({bars: [0.6]})});
    for (const e of [-1, 1]) {
      const at = (d: number) => m + e * d;
      for (let r = 0; r < 4; r++) {
        const f = FLOORS[r];
        if (r === 0) {
          for (const [d, w] of [[2.75, 0.9], [4.7, 2.4], [8.3, 1.8], [11.3, 1.1]] as [number, number][]) if (!inMouth(at(d), w)) wins.push({s: at(d), w, y: [2.0, 3.8], o: WIN({cols: w > 2 ? 3 : w > 1.5 ? 2 : 1})});
          continue;
        }
        wins.push({s: at(2.75), w: 0.9, y: [f + 0.02, f + 2.2], o: {depth: 0.2, edge: 0.06, frame: C.sash, bars: [1.7], back: C.door}});
        wins.push({s: at(4.7), w: 2.4, y: [f + 0.9, f + 2.25], o: WIN({cols: 3})});
        wins.push({s: at(8.3), w: 1.8, y: [f + 0.9, f + 2.25], o: WIN({cols: 2})});
        wins.push({s: at(11.3), w: 1.1, y: [f + 0.9, f + 2.25], o: WIN()});
      }
    }
  }
  for (const m of mouths) wins.push({s: m, w: 9.0, y: [0.08, GATE_H], o: {depth: 0.05, edge: 0, back: null, reveal: C.brick}});
  const flat: Front = {tag: line.tag, a: line.a, b: line.b, n: normalOf(line.a, line.b), ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}],
    extra: (bb, F0) => {
      const F = onLine(F0, line), off = offOf(pcs);
      for (const m of stacks) for (const e of [-1, 1]) {
        const s0 = Math.min(m + e * 1.9, m + e * 6.5), s1 = Math.max(m + e * 1.9, m + e * 6.5);
        if (top((s0 + s1) / 2) < TALL) continue;
        for (const f of FLOORS.slice(1)) balcony(bb, shifted(F, off((s0 + s1) / 2)), s0 + (e > 0 ? 0.03 : 0), s1 - (e < 0 ? 0.03 : 0), f);
      }
      // the balconies over the gateways' mouths and the mouth's beam
      for (const m of mouths) {
        const G = shifted(F, off(m));
        for (const f of FLOORS.slice(1)) balcony(bb, G, m - 4.7, m + 4.7, f);
        slab(bb, G.f, m, GATE_H, 9.2, 0.26, 0.08, C.panel, 0.02);
      }
      eavesRun(bb, F, pcs);
    }};
  void foot;
  const proj: Front = {tag: projLine.tag, a: projLine.a, b: projLine.b, n: normalOf(projLine.a, projLine.b), ownEdge: true,
    segs: [{s: [0, len], bands: [[99, C.brick]], wins: swins}], extra: (bb, F) => eavesRun(bb, onLine(F, projLine), ppcs.filter(p => p.top > TALL))};
  return [flat, proj];
}

function build(b: BuildingTools, raw0: Src, part: Part) {
  const raw1 = raw0;
  const dd = dropDoubledWalls(raw1.surfaces as Surf[], raw1.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw1, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const surfs = src.surfaces as Surf[], court = COURTS[part];
  const fronts: Front[] = [...STREETS[part], ...GABLES[part]].map(l => makeFront(l, surfs, court));
  fronts.push(...courtFronts(court, surfs, part));
  // the one-storey glazed pavilions at the heads: brick plinth, tall lights with a transom (the kit's pale coping is the gutter board)
  const pavilion = (): Zone => ({bands: [[0.5, C.brick], [99, C.brick]], rows: [{y: [0.5, 3.0], pitch: 1.5, w: 1.3, o: WIN({cols: 1, bars: [1.9], sill: false})}]});
  // the row's court side and ends: wide windows (the kit's pale coping is the gutter board)
  const rowGrid = (): Zone => ({bands: [[99, C.brick]], rows: [{y: [1.0, 2.6], pitch: 3.2, w: 1.6, o: WIN({cols: 2, bars: [1.25]})}]});
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.panel, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => {
      if (w.yb > 1 || w.len < 2.2 || w.yt > 6) return null;
      // the pavilions stand at the Willem de Zwijgerlaan heads, the row at the Bestevâerstraat end (z > 25 in this frame)
      return w.cz > 25 ? rowGrid() : pavilion();
    },
    plain: w => w.yt > 6 || w.yt - w.yb < 2.2 || w.len < 2.2,
  });
  resetFaces();
  flushFaces(b);
}

export const MERKELBACH_IDS = ['merkelbach-coligny', 'merkelbach-stolberg'] as const;
const SOURCES: Record<(typeof MERKELBACH_IDS)[number], [unknown, Part]> = {
  'merkelbach-coligny': [colignySource, 'col'], 'merkelbach-stolberg': [stolbergSource, 'sto'],
};
export const buildMerkelbach = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof MERKELBACH_IDS)[number]];
  build(b, s as Src, p);
};
