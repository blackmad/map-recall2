import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, roofSlope, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {enclosed, outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {cantedBayOn} from './canted-bay-kit';
import sportWest from './sportstraat-gratama-west-footprints.json';
import sportNoord from './sportstraat-gratama-noord-footprints.json';
import sportOost from './sportstraat-gratama-oost-footprints.json';
import thesNoord from './theseusstraat-gratama-noord-footprints.json';
import thesZuid from './theseusstraat-gratama-zuid-footprints.json';

/**
 * The H.A.G.A. housing complex in the Stadionbuurt, Amsterdam-Zuid (J. Gratama, 1925; gemeentelijk monument 222149, ordekaart
 * objects 10196 and 10189; artifacts/blocks/candidates.json): two ensembles of closed blocks whose inner streets pass under
 * gate buildings. Ensemble B (Olympiakade, Marathonweg, Olympiaweg, Turnerstraat; Sportstraat and Simsonstraat in a T through
 * three gates) is split into sportstraat-gratama-west / -noord / -oost; ensemble A (Olympiakade, Speerstraat, Olympiaweg,
 * Marathonweg; Theseusstraat through two gates) into theseusstraat-gratama-noord / -zuid. Each part is a 3DBAG LoD2.2 shell of
 * its BAG panden in the whole complex's frame (block-complex-prepare.ts --complex), its pand seams snapped and welded.
 *
 * Register 222149 (verbatim in sportstraat-gratama-west-brief.md): the outer ring five storeys under a flat roof, six in the
 * gate buildings; the inner streets three storeys under a broken saddle roof of red pantiles; Marathonweg and Turnerstraat four
 * storeys under a broken saddle roof with shops. Red-grey brick; on the Olympiaweg, Olympiakade and Marathonweg the ground
 * storey is painted dark and closed by a continuous white lintel; the inner streets' top storey stands over a drip course in
 * purple brick with narrow yellow bands. Stair towers project slightly on white square corbels, their narrow stair lights in red
 * frames under a horizontal top light; the high attic is almost blind but for pairs of small white hatches with diamond lights
 * under hoist beams. Gates: a depressed elliptical arch with a carved sandstone keystone and two granite bollards, a projecting
 * brick pier over the keystone between canted oriels over three storeys. The inner stair towers end above the eaves in a white
 * dormer.
 *
 * Heights read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) as fractions of each wall's 3DBAG top on the outer
 * ring: sportstraat-gratama-noord w04-305 (recording_2025-07-29_13-17-11_00488, Olympiakade), sportstraat-gratama-west w01-305
 * (_00469), theseusstraat-gratama-noord w01-123 (recording_2025-07-29_13-09-56_00022, Olympiaweg); absolute on the inner
 * streets: sportstraat-gratama-noord w02-213 (recording_2025-07-29_13-17-11_00403, Simsonstraat); shops: w01-33 (Marathonweg,
 * recording_2025-07-15_13-02-15_01068).
 * Not modelled: the elliptical arch head (a square-headed passage under the keystone), the openwork brick frieze under the
 * gates' roof edge, the decorative stair glazing bars, the diamond lights in the hatches, the hoist beams, the shop awnings.
 * Court sides (no public view) take an inferred grid.
 */
type Kind = 'inner' | 'attic' | 'shop' | 'four' | 'tower' | 'low';
type Seg2 = [P2, P2];
export type Cfg = {/** inner street centrelines, RD (EPSG:28992) metres */ inner: Seg2[]; gates: string[]; /** outward bearing of the shop front (Marathonweg) */ shops: number};
export type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Gate = {s: number; w: number; h: number; depth: number; street: boolean; /** on the Olympiakade / Olympiaweg */ main: boolean};

const C = {brick: 'brick', ground: 'greyBrick', purple: 'pink', yellow: 'ochre', white: 'stone', frame: 'frame', door: 'bronze',
  stairFrame: 'gold', tile: 'red', roof: 'slate', granite: 'concrete', dark: 'dark'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.08, bar: 0.07, frame: C.frame, ...o});

/** Outer ring storey rows as fractions of the wall top (Olympiakade w04-305: top 15.9 m). */
const ATTIC_ROWS: [number, number][] = [[0.29, 0.38], [0.48, 0.575], [0.665, 0.755]];
const ATTIC = {ground: [0.075, 0.172] as [number, number], lintel: [0.172, 0.2] as [number, number], hatch: [0.885, 0.95] as [number, number], top: 0.8};
/** Gate buildings and raised corners: the outer rows at the ring's 15.6 m top, a fourth row above. */
const TOWER_REF = 15.6;
/** Shops (Marathonweg, Turnerstraat, Speerstraat corners): white fascia over the shop windows, three rows over it. */
const SHOP = {win: [0.55, 2.85] as [number, number], fascia: [2.95, 3.35] as [number, number], rows: [[4.3, 5.8], [7.1, 8.6], [9.9, 11.4]] as [number, number][]};
/** Inner streets (Simsonstraat w02-213): ground, first floor, the purple top storey over a drip course; white eaves. */
const INNER = {ground: [1.3, 2.8] as [number, number], first: [4.3, 5.8] as [number, number], top: [7.35, 8.75] as [number, number], drip: 6.85, canopy: 2.95, high: 10.8};
const GATE_W = 5.0, GATE_H = 4.5, GATE_FRONT = 15.0, STRIP = 6.3;

/** Distance from p to segment ab. */
export function segDist(p: P2, a: P2, b: P2): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dz);
}

/** Where the infinite line through ab crosses the closed ring: the crossing points, sorted along ab. */
export function lineCrossings(ring: number[][], a: P2, b: P2): P2[] {
  const dx = b[0] - a[0], dz = b[1] - a[1], out: {t: number; p: P2}[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ez = q[1] - p[1];
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / den;
    if (u >= 0 && u <= 1) out.push({t, p: [a[0] + t * dx, a[1] + t * dz]});
  }
  return out.sort((x, y) => x.t - y.t).map(o => o.p);
}

/** The spans [p, q] along run `e` of the pand outlines standing on it (vertices within 0.6 m of its plane), longest first where
 * two overlap (as cooperatiehof-outer-builder.ts lays its modules per house). */
export function pandSpans(e: Run, rings: number[][][]): [number, number][] {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], out: [number, number][] = [];
  for (const r of rings) {
    const ss = r.filter(v => Math.abs((v[0] - e.a[0]) * e.n[0] + (v[1] - e.a[1]) * e.n[1]) < 0.6).map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]);
    if (ss.length < 2) continue;
    const p = Math.max(0, Math.min(...ss)), q = Math.min(e.len, Math.max(...ss));
    if (q - p >= 2.5) out.push([p, q]);
  }
  return out.sort((x, y) => x[0] - y[0]).filter((s, k, a) => !a.some((o, j) => j !== k && o[0] <= s[0] + 0.3 && o[1] >= s[1] - 0.3 && o[1] - o[0] > s[1] - s[0]));
}

/** The smallest slide (5 cm steps, up to `max`) that puts a `w`-wide opening centred near `s` on one piece, 0.12 m clear of its
 * ends: the piece index and the new centre, or null. */
export function fitOn(pieces: {p: number; q: number}[], s: number, w: number, max = 0.5): {s: number; k: number} | null {
  for (let step = 0; step * 0.05 <= max + 1e-9; step++) for (const x of step ? [s - step * 0.05, s + step * 0.05] : [s]) {
    const k = pieces.findIndex(pc => x - w / 2 >= pc.p + 0.12 && x + w / 2 <= pc.q - 0.12);
    if (k >= 0) return {s: x, k};
  }
  return null;
}

/** Window centres either side of a stair axis `c` on [p, q]: the first `first` m out, then every `pitch` m, `end` m clear of the
 * span's ends; with no stair (`c` null) evenly over the span. */
export function windowAxes(p: number, q: number, c: number | null, first: number, pitch: number, end = 0.9): number[] {
  if (c === null) {
    const n = Math.max(0, Math.floor((q - p - 2 * end) / pitch) + 1), w = (n - 1) * pitch, s0 = (p + q) / 2 - w / 2;
    return Array.from({length: n}, (_, k) => s0 + k * pitch);
  }
  const out: number[] = [];
  for (const sg of [-1, 1]) for (let x = c + sg * first; x > p + end && x < q - end; x += sg * pitch) out.push(x);
  return out.sort((x, y) => x - y);
}

/** Bearing (degrees from north, clockwise) of an outward normal in the native frame (x east, z south). */
const bearing = (n: P2) => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
const near = (a: number, b: number, tol: number) => Math.abs(((a - b + 540) % 360) - 180) < tol;

/** How far the outline of `rings` stands out of frame `f` at s along it (the most proud crossing within 1.5 m; 0 if none). */
export function wallOut(f: {origin: P2; tangent: P2; n: P2}, s: number, rings: number[][][]): number {
  const P: P2 = [f.origin[0] + f.tangent[0] * s, f.origin[1] + f.tangent[1] * s];
  const ds = rings.flatMap(r => lineCrossings(r, [P[0] + f.n[0] * 2, P[1] + f.n[1] * 2], [P[0] - f.n[0] * 2, P[1] - f.n[1] * 2]))
    .map(x => (x[0] - P[0]) * f.n[0] + (x[1] - P[1]) * f.n[1]).filter(d => Math.abs(d) < 1.5);
  return ds.length ? Math.max(...ds) : 0;
}

function front(i: number, e: Run, kindOf: (h: number) => Kind, gates: Gate[], rings: number[][][]): Front {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
  // pieces holding a passage: brick from the pavement (the kit cuts an opening inside one colour band; the passage rises
  // through the dark ground storey and its lintel)
  const gateKs = new Set<number>();
  const wins: Win[][] = pieces.map(() => []), extras: ((b: BuildingTools, F: FR) => void)[] = [];
  const hAt = (s: number) => (pieces.find(pc => s >= pc.p - 0.01 && s <= pc.q + 0.01) ?? pieces[0])?.h ?? 0;
  // `o` 'bay': an open retail bay (live retail, 2D sweep 2026-12-17) in place of the glazed opening
  const put = (s: number, w: number, y: [number, number], o: OpenOpts | 'bay', slide = 0.4) => {
    const f = fitOn(pieces, s, w, slide);
    // never two openings over one another (two spans sharing a stair axis at their seam drew its lights twice, 10 cm apart)
    const clash = f && wins[f.k].some(o2 => Math.abs(o2.s - f.s) < (o2.w + w) / 2 + 0.05 && o2.y[0] < y[1] && o2.y[1] > y[0]);
    if (f && !clash && y[1] < pieces[f.k].h - 0.3) wins[f.k].push(o === 'bay' ? retailBay(f.s, w, y) : {s: f.s, w, y, o});
    return f;
  };
  // gates first: the passage under the gate building (square-headed), its keystone, bollards, pier and oriels
  // openings clear of a passage; on a gate's street face the whole raised front (16 m) keeps only its own openings
  const inGate = (s: number, w: number, y1: number) => gates.some(g => y1 > 0 && (g.street ? Math.abs(s - g.s) < GATE_FRONT / 2 + w / 2 : Math.abs(s - g.s) < g.w / 2 + w / 2 + 0.3 && y1 < g.h + 1));
  for (const g0 of gates) {
    // 3DBAG often cuts the wall at the passage's sides: a 3.6-6.6 m piece round the crossing is the passage itself
    const pk = pieces.findIndex(pc => g0.s > pc.p && g0.s < pc.q && pc.q - pc.p > 3.6 && pc.q - pc.p < 6.6);
    const g = pk >= 0 ? {...g0, s: (pieces[pk].p + pieces[pk].q) / 2, w: Math.min(pieces[pk].q - pieces[pk].p - 0.3, g0.main ? 4.0 : 9)} : g0;
    const f = pk >= 0 ? {s: g.s, k: pk} : fitOn(pieces, g.s, g.w, 0.6) ?? fitOn(pieces, g.s, g.w - 0.6, 0.6);
    if (!f) continue;
    g0.s = g.s = f.s; g0.w = g.w = pk >= 0 ? g.w : (fitOn(pieces, g.s, g.w, 0) ? g.w : g.w - 0.6);
    wins[f.k].push({s: g.s, w: g.w, y: [0.05, g.h], o: {depth: g.depth, back: null, edge: 0}});
    gateKs.add(f.k);
    const top = pieces[f.k].h;
    if (g.street && g.main) for (const sg of [-1, 1]) {
      // the main gates (Olympiakade w306): small single lights 3.3 and 5.4 m out on each storey, two ground windows
      for (const x of [3.3, 5.4]) for (const y of [5.75, 8.8, 11.85]) if (y + 0.75 < top - 1.5) put(g.s + sg * x, 0.5, [y, y + 0.75], WIN({edge: 0.06}), 0.3);
      put(g.s + sg * 5.4, 1.2, [0.9, 2.5], WIN({cols: 2}), 0.4);
    }
    if (g.street && !g.main) for (const sg of [-1, 1]) {
      // the stair lights in the yellow strips and the house doors beside the gate (Turnerstraat w216: 6.3 and 7.3 m out)
      for (let y = 3.6; y + 0.9 < Math.min(top - 2.4, 13.4); y += 3.05) put(g.s + sg * STRIP, 0.45, [y, y + 0.9], WIN({frame: C.stairFrame, edge: 0.06, rows: 2}), 0.3);
      put(g.s + sg * 7.4, 1.1, [0.05, 2.4], {depth: 0.25, frame: C.white, edge: 0.1, back: C.door}, 0.4);
    }
    extras.push((b, F) => {
      // the gate's own wall plane: the extras' frame is the run's area-weighted mean plane, and a gate block standing a few
      // decimetres proud of it buried the oriels' fronts 2-3 cm behind their own window frames
      // (and square: a run's normal is its walls' mean, a degree or two off its chord, which skewed the oriels' facets against
      // their window frames)
      const t = F.f.tangent, sq: P2 = t[1] * F.f.n[0] - t[0] * F.f.n[1] >= 0 ? [t[1], -t[0]] : [-t[1], t[0]], out = wallOut(F.f, g.s, rings);
      const ff = {...F.f, n: sq, origin: [F.f.origin[0] + sq[0] * out, F.f.origin[1] + sq[1] * out] as P2};
      slab(b, ff, g.s, g.h - 0.15, 0.8, 0.9, 0.18, C.white);                                     // the carved sandstone keystone
      // the elliptical arch head: brick steps filling the passage's upper corners, 25 cm deep in the opening
      for (const sg of [-1, 1]) for (const [w, y] of [[0.95, 0.35], [0.5, 0.75], [0.22, 1.1]] as const) slab(b, ff, g.s + sg * (g.w / 2 - w / 2), g.h - y, w, y - (y === 0.35 ? 0 : y === 0.75 ? 0.35 : 0.75), 0.25, C.brick, -0.25);
      for (const sg of [-1, 1]) slab(b, ff, g.s + sg * (g.w / 2 + 0.3), 0, 0.45, 0.7, 0.45, C.granite);   // granite bollards
      if (!g.street) return;
      // the projecting brick pier over the keystone, between two canted oriels over three storeys
      slab(b, ff, g.s, g.h + 0.75, 0.9, Math.min(top - 1.6, 13.0) - g.h - 0.75, 0.2, C.brick);
      // the stair strips either side: a vertical band of yellow and red brick round the narrow stair lights
      if (!g.main) for (const sg of [-1, 1]) for (const [x, w] of [[-0.42, 0.18], [0.42, 0.18]] as const) slab(b, ff, g.s + sg * STRIP + x, 2.9, w, Math.min(top - 2.4, 13.4) - 2.9, 0.07, C.yellow);
      for (const sg of [-1, 1]) {
        const y0 = 5.3, y1 = Math.min(y0 + 3 * 3.05 - 0.4, top - 2.0);
        cantedBayOn(b, ff, {plan: {t: g.s + sg * 1.75, base: 2.6, front: 1.8, out: 0.5}, body: [y0, y1],
          windows: [0, 1, 2].map(k => ({y0: y0 + 0.3 + k * 3.05, y1: y0 + 1.6 + k * 3.05, cols: 3, rows: 1})).filter(r => r.y1 < y1 - 0.2),
          bands: [{y: y1, h: 0.2, d: 0.08, colour: C.white}, ...[0, 1, 2].flatMap(k => [{y: y0 + 0.12 + k * 3.05, h: 0.18, d: 0.04, colour: C.white}, {y: y0 + 1.62 + k * 3.05, h: 0.22, d: 0.04, colour: C.white}]).filter(x => x.y + x.h < y1 - 0.1)], corbel: {y0: y0 - 0.5, foot: 0.4, colour: C.brick},
          colours: {wall: C.brick, trim: C.white, glass: 'glass', frame: C.frame}});
      }
    });
  }
  const spans = pandSpans(e, rings);
  for (const [p, q] of spans.length ? spans : pieces.map(pc => [pc.p, pc.q] as [number, number])) {
    // the span's height: its tallest piece (a one-storey shop annex in front of a house must not blank the whole house)
    const over = pieces.filter(pc => pc.q > p + 0.5 && pc.p < q - 0.5), h = over.length ? Math.max(...over.map(pc => pc.h)) : hAt((p + q) / 2);
    const kind = kindOf(h), L = q - p;
    if (kind === 'low') continue;
    const c = L >= 8.5 ? (p + q) / 2 : null;
    if (kind === 'inner') {
      const rows: [[number, number], number, number][] = [[INNER.first, 1.7, 3], [INNER.top, 1.3, 2]];
      for (const s of windowAxes(p, q, c, 2.5, 2.25)) {
        if (inGate(s, 1.9, 99)) continue;
        put(s, 1.9, INNER.ground, WIN({cols: 3, bars: [1.05]}));
        for (const [y, w, cols] of rows) if (y[1] < h - 0.35) put(s, w, y, WIN({cols, bars: [0.95 * (y[1] - y[0])]}));
      }
      if (c !== null && !inGate(c, 1.2, 99)) {
        put(c, 1.15, [0.05, 2.45], {depth: 0.22, frame: C.white, edge: 0.1, back: C.door}, 0.7);
        put(c, 0.55, [3.55, 4.75], WIN({frame: C.stairFrame, rows: 3, edge: 0.07}), 0.2);
        put(c, 0.55, [6.0, 6.6], WIN({frame: C.stairFrame, edge: 0.07}), 0.2);
        extras.push((b, F) => {
          slab(b, F.f, c, INNER.canopy, 2.0, 0.14, 0.65, C.white);                                    // the white door canopy
          if (h <= INNER.high) slab(b, F.f, c, h - 0.05, 2.0, 1.45, 1.1, C.white, -0.3);                       // the white dormer over the stair
        });
      }
      continue;
    }
    // the outer ring: attic, shop and gate-tower fronts round one stair axis per house
    const ref = kind === 'tower' || kind === 'four' ? TOWER_REF : h, ww = kind === 'four' ? 1.6 : 1.25;
    const rows: [number, number][] = kind === 'shop' || kind === 'four' ? SHOP.rows.filter(y => y[1] < h - 0.7)
      : [...ATTIC_ROWS.map(([a, b2]): [number, number] => [a * ref, b2 * ref]), ...(kind === 'tower' && h > 17 ? [[12.7, 14.1] as [number, number]] : [])];
    const axes = kind === 'four' ? windowAxes(p, q, c, 2.6, 2.6) : windowAxes(p, q, c, 2.3, 1.8);
    for (const s of axes) {
      for (const y of rows) if (!inGate(s, ww, y[1])) put(s, ww, y, WIN({cols: ww > 1.4 ? 3 : 2, bars: [0.72 * (y[1] - y[0])]}));
      if (inGate(s, ww, 1)) continue;
      if (kind === 'shop') continue;
      put(s, ww, [ATTIC.ground[0] * ref, ATTIC.ground[1] * ref - 0.08], WIN({cols: ww > 1.4 ? 3 : 2}));
    }
    if (kind === 'shop') {
      // shop windows between the house doors, under the white fascia: open retail bays between the brick piers
      const shopAxes = windowAxes(p, q, c, 2.9, 3.4, 1.3);
      for (const s of shopAxes) if (!inGate(s, 2.6, 1)) put(s, 2.6, SHOP.win, 'bay');
    }
    if (c !== null && !inGate(c, 1.0, 99)) {
      const groundTop = kind === 'shop' ? SHOP.fascia[0] - 0.1 : ATTIC.lintel[0] * ref - 0.05;
      put(c, 1.1, [0.05, Math.min(2.5, groundTop - 0.1)], {depth: 0.25, frame: C.white, edge: 0.1, back: C.door}, 0.7);
      // the narrow stair lights in red frames between the storeys, the horizontal top light under the attic
      for (let k = 0; k + 1 < rows.length + 1; k++) {
        const y0 = k === 0 ? (kind === 'shop' ? SHOP.fascia[1] + 0.35 : ATTIC.lintel[1] * ref + 0.45) : (rows[k - 1][0] + rows[k - 1][1]) / 2 + 0.75;
        if (y0 + 1.0 < h - 1.2) put(c, 0.55, [y0, y0 + 1.0], WIN({frame: C.stairFrame, rows: 2, edge: 0.07}), 0.2);
      }
      if (kind === 'attic') put(c, 1.6, [ATTIC.top * h, ATTIC.top * h + 0.35], WIN({frame: C.stairFrame, cols: 4, edge: 0.06}), 0.2);
      // the slightly projecting stair panel: its sides and white square corbels at each floor
      extras.push((b, F) => {
        const y0 = kind === 'shop' ? SHOP.fascia[1] + 0.05 : ATTIC.lintel[1] * ref + 0.05, y1 = Math.min(h - 1.4, ATTIC.top * h + 0.6);
        for (const sg of [-1, 1]) slab(b, F.f, c + sg * 1.75, y0, 0.3, y1 - y0, 0.12, C.brick);
        for (const y of [y0, ...rows.map(r => r[0] - 0.35)]) for (const sg of [-1, 1]) slab(b, F.f, c + sg * 1.95, y, 0.3, 0.3, 0.28, C.white);
      });
    }
    // the attic's pairs of white hatches under the roof edge
    if (kind === 'attic' && L >= 6) for (const m of L >= 12 ? [p + L / 4, q - L / 4] : [(p + q) / 2]) for (const sg of [-1, 1]) {
      const s = m + sg * 0.6;
      if (Math.abs(s - (c ?? -99)) > 1.3) put(s, 0.7, [ATTIC.hatch[0] * h, ATTIC.hatch[1] * h], {depth: 0.1, edge: 0.09, frame: C.white, back: C.white}, 0.2);
    }
  }
  const segs: Seg[] = pieces.map((pc, k) => {
    const kind0 = kindOf(pc.h), {p, q, h} = pc, kind: Kind = gateKs.has(k) && kind0 !== 'inner' ? 'low' : kind0;
    extras.push((b, F) => {
      const t0 = Math.max(0.05, p), t1 = Math.min(F.len - 0.05, q);
      if (t1 - t0 < 0.3) return;
      if (kind !== kind0) longBand(b, F, t0, t1, h - 0.16, h + 0.06, 0.1, C.white);                 // a gate piece's coping
      if (kind === 'inner' && h > INNER.high) {
        // the raised middle of an inner front (on the axis of the crossing street): brick to a tiled coping
        longBand(b, F, t0, t1, h - 0.16, h + 0.06, 0.1, C.tile);
      } else if (kind === 'inner') {
        longBand(b, F, t0, t1, INNER.drip, INNER.drip + 0.14, 0.08, C.white);                          // the drip course
        for (const y of [7.15, 9.05]) if (y < h - 0.4) longBand(b, F, t0, t1, y, y + 0.09, 0.06, C.yellow);
        longBand(b, F, t0, t1, h - 0.28, h + 0.06, 0.55, C.white);                                     // the white eaves
      } else if (kind === 'shop' || kind === 'four') {
        if (kind === 'four') longBand(b, F, t0, t1, ATTIC.lintel[0] * TOWER_REF, ATTIC.lintel[1] * TOWER_REF, 0.07, C.white);
        longBand(b, F, t0, t1, SHOP.fascia[0], SHOP.fascia[1], 0.12, C.white);
        longBand(b, F, t0, t1, h - 0.2, h + 0.06, 0.35, C.white);
      } else if (kind !== 'low') {
        const ref = kind === 'tower' ? TOWER_REF : h;
        longBand(b, F, t0, t1, ATTIC.lintel[0] * ref, ATTIC.lintel[1] * ref, 0.07, C.white);         // the white lintel
        longBand(b, F, t0, t1, h - 0.16, h + 0.06, 0.1, kind === 'tower' ? C.white : C.granite);      // the coping
        if (kind === 'attic') for (let x = t0 + 0.5; x < t1 - 0.3; x += 1.05) slab(b, F.f, x, h + 0.06, 0.14, 0.16, 0.14, C.granite, -0.02);
      }
    });
    const ref = kind === 'tower' || kind === 'four' ? TOWER_REF : h;
    const bands: [number, Col][] = kind === 'inner' ? (h > INNER.drip + 1 && h <= INNER.high ? [[INNER.drip, C.brick], [99, C.purple]] : [[99, C.brick]])
      : kind === 'shop' ? [[SHOP.fascia[0], C.ground], [99, C.brick]]
      : kind === 'low' ? [[99, C.brick]] : [[ATTIC.lintel[0] * ref, C.ground], [99, C.brick]];
    return {s: [p, q], bands, wins: wins[k]};
  });
  if (!segs.length) segs.push({s: [0, e.len], bands: [[99, C.brick]], wins: []});
  return {tag: `g${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))};
}

/** The court sides (private gardens, no public view): a plain grid of two-light windows. */
const court = (yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: [[1.3, 2.7] as [number, number], [4.3, 5.7], [7.2, 8.6], [10.1, 11.5], [13.0, 14.2]].filter(y => y[1] < yt - 0.6)
    .map(y => ({y, pitch: 3.0, w: 1.3, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});

/** The street fronts of a part: its 3DBAG wall runs, less those facing a court (enclosed by the complex and over 10 m from an
 * inner street's centreline). */
/** The config with its inner streets in the shell's native frame (x east, z south of the shell's anchor). */
export function localCfg(src: Src, cfg: Cfg): Cfg {
  const [ax, ay] = (src as unknown as {anchorRD: number[]}).anchorRD;
  return {...cfg, inner: cfg.inner.map(sg => sg.map(([x, y]) => [x - ax, -(y - ay)]) as Seg2)};
}

export function partRuns(src: Src, cfg0: Cfg): {runs: Run[]; dInner: (x: number, z: number) => number} {
  const cfg = localCfg(src, cfg0);
  const dInner = (x: number, z: number) => Math.min(...cfg.inner.map(([a, c]) => segDist([x, z], a, c)));
  const isCourt = (x: number, z: number) => dInner(x, z) > 10 && enclosed(src.complexRings, x, z);
  return {runs: outerRuns({...src, nativeRings: src.complexRings}, isCourt).filter(e => e.len >= 1.6), dInner};
}

function build(b: BuildingTools, raw: Src, cfg0: Cfg) {
  const cfg = localCfg(raw, cfg0);
  // feet to the pavement: block-complex-prepare lifts each member by its own 3DBAG ground less the complex's mean (up to
  // +-12 cm), which left wall feet off y = 0 and every door cut from the pavement refused by the kit's face test
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // a shop annex flush with its house is one stepped 3DBAG wall: cut into rectangles so the house's windows are drawn
  const split = feet.map(f => splitSteppedWalls([f])), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const all = raw.complexRings, own = raw.nativeRings;
  const ownIds = new Set([raw.bagId, ...raw.extraBagIds]);
  // runs from the unwelded rectangles: welding puts the annex roof's vertex back on the house wall's side, and the runs' piece
  // tops read the lowest vertex above the foot
  const {runs, dInner} = partRuns({...raw, surfaces: split.flat()} as Src, cfg0);
  // the gates: where an inner street's line crosses a gate pand's outline, a 5 m passage through it
  const gateCuts: {p: P2; depth: number; street: boolean}[] = [];
  for (const id of cfg.gates) {
    const k = raw.complexBagIds.indexOf(id);
    if (k < 0 || !ownIds.has(id)) continue;
    for (const [a, c] of cfg.inner) {
      const xs = lineCrossings(all[k], a, c);
      if (xs.length < 2) continue;
      const [p0, p1] = [xs[0], xs[xs.length - 1]], depth = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (depth > 20) continue;
      // the street side is the end farther from the complex's centre (the frame's origin)
      for (const [p, o] of [[p0, p1], [p1, p0]]) gateCuts.push({p, depth, street: Math.hypot(p[0], p[1]) > Math.hypot(o[0], o[1])});
    }
  }
  const gatesOn = (e: Run, main: boolean): Gate[] => gateCuts.flatMap(g => {
    const d = (g.p[0] - e.a[0]) * e.n[0] + (g.p[1] - e.a[1]) * e.n[1], s = ((g.p[0] - e.a[0]) * (e.b[0] - e.a[0]) + (g.p[1] - e.a[1]) * (e.b[1] - e.a[1])) / e.len;
    return Math.abs(d) < 1.0 && s > GATE_W / 2 && s < e.len - GATE_W / 2 ? [{s, w: main ? 3.8 : GATE_W - 0.2, h: GATE_H, depth: g.street ? g.depth + 0.04 : 0.04, street: g.street, main}] : [];
  // one gate per face: two inner-street lines crossing the same gate pand found it twice, 2-3 cm apart (doubled oriels)
  }).filter((g, i, gs) => gs.findIndex(o => Math.abs(o.s - g.s) < 2) === i);
  const fronts = runs.map((e, i) => {
    const m: P2 = [(e.a[0] + e.b[0]) / 2 + e.n[0] * 1.5, (e.a[1] + e.b[1]) / 2 + e.n[1] * 1.5], br = bearing(e.n);
    // an inner-street front stands along a street (its normal across the street line), not across its end like a gate's face
    const inner = cfg.inner.some(([a, c]) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      return segDist(m, a, c) < 10 && Math.abs(e.n[0] * (c[0] - a[0]) + e.n[1] * (c[1] - a[1])) / L < 0.5;
    }), side = !inner && (near(br, 33, 45) || near(br, 213, 45)), shop = side && near(br, cfg.shops, 45);
    const kindOf = (h: number): Kind => (h < 7.5 ? 'low' : inner ? 'inner' : h >= 16.0 ? 'tower' : shop ? 'shop' : side ? 'four' : 'attic');
    return front(i, e, kindOf, gatesOn(e, !inner && !side), own);
  });
  const inOther = (x: number, z: number) => all.some((r, k) => !ownIds.has(raw.complexBagIds[k]) && inRing(r, x, z));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    roofFor: s => (roofSlope(s) > 15 ? C.tile : C.roof),
    zoned: w => (w.yt - w.yb > 5 && w.len > 2.2 ? court(w.yt) : null),
    plain: w => w.yt - w.yb < 4 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
}
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Inner streets (streets-routing.json centrelines, RD metres, cut at the gates' inner faces) and gate panden. */
const SPORT: Cfg = {inner: [[[119065.18, 484490.08], [119121.78, 484567.48]], [[119089.08, 484590.08], [119154.98, 484546.48]]], gates: ['0363100012123308', '0363100012119156', '0363100012077932'], shops: 33};
const THESEUS: Cfg = {inner: [[[119161.98, 484692.81], [119224.28, 484651.61]]], gates: ['0363100012087621', '0363100012084083'], shops: 213};

export const GRATAMA_PARTS = {
  'sportstraat-gratama-west': [sportWest, SPORT], 'sportstraat-gratama-noord': [sportNoord, SPORT], 'sportstraat-gratama-oost': [sportOost, SPORT],
  'theseusstraat-gratama-noord': [thesNoord, THESEUS], 'theseusstraat-gratama-zuid': [thesZuid, THESEUS],
} as unknown as Record<string, [Src, Cfg]>;

export const buildSportstraatGratamaWest = (_w: number, _d: number, b: BuildingTools) => build(b, sportWest as unknown as Src, SPORT);
export const buildSportstraatGratamaNoord = (_w: number, _d: number, b: BuildingTools) => build(b, sportNoord as unknown as Src, SPORT);
export const buildSportstraatGratamaOost = (_w: number, _d: number, b: BuildingTools) => build(b, sportOost as unknown as Src, SPORT);
export const buildTheseusstraatGratamaNoord = (_w: number, _d: number, b: BuildingTools) => build(b, thesNoord as unknown as Src, THESEUS);
export const buildTheseusstraatGratamaZuid = (_w: number, _d: number, b: BuildingTools) => build(b, thesZuid as unknown as Src, THESEUS);
