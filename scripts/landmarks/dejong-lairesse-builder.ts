import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {flushFaces, geom, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, flushFront, roofSlope, squareFrontTops, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls, toRing} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn} from './canted-bay-kit';
import oostSource from './dejong-lairessestraat-oost-footprints.json';
import westSource from './dejong-lairessestraat-west-footprints.json';

/**
 * H.L. de Jong's 1923 housing on the De Lairessestraat between the Dufaystraat and the Lassusstraat (Concertgebouwbuurt,
 * Plan Zuid; ordekaart object 10164, orde 1, 15 BAG panden). One symmetrical 150 m composition on the whole row's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground), two models split at its axis, the party line
 * between De Lairessestraat 156 and 158 (BAG addresses):
 *  - dejong-lairessestraat-oost: De Lairessestraat 142-156 and Dufaystraat 12 (8 panden);
 *  - dejong-lairessestraat-west: De Lairessestraat 158-174 and Lassusstraat 9 (7 panden).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/dejong-lairessestraat-*-brief.md and
 * aimed panorama views (inventory). `t` below is metres along the row line (east-north-east, bearing 69), `off` metres out of
 * it towards the street (bearing 159), both on the complex frame; the row front stands at off 6.5, the corner towers at 11.
 *  - The wings (t -57.8..-15 and 15..57): 9.6 m houses over a sunk basement, the doors of two houses paired on every second
 *    party line up a double curved stair to an iron-railed landing (west w01-159, oost w01-159): door pair beside a round brick
 *    column, basement door pair with oval lights under the landing; two bel-etage sashes per house, a white band course at
 *    5.6 m, two four-light windows per house on the first floor, a cream attic band (four lights per house between cream piers)
 *    on a toothed course and a white ledge, white eaves at 12.4 m, red pantiles.
 *  - The centre (t -15..15, 154-160; oost w02-159, west w02-159): eaves dropped to 9.25 m under a steep pantile roof with
 *    white pointed dormers; two pairs of pointed portals (a cream-and-brick voussoir ring) up short stairs on the party lines
 *    -10.6 and 8.9; the cream attic band at 7.2-8.95; white corbelled oriels with lozenge panels at the step to the wings.
 *  - The corner towers (170-174 + Lassusstraat 9 west, 142-144 + Dufaystraat 12 east), 5 m forward of the row: a white canopy
 *    over the ground storey of door groups and office windows, one column of window pairs split by a white pilaster, a white
 *    oriel with lozenge panels at the inner end and a canted white corner oriel on the street corner; Lassusstraat 9 painted
 *    dark blue-grey with its own white oriel.
 */
/** `white` is the trim (ledges, eaves, canopies, oriel and dormer bodies), `frame` the window and door frames only: the
 * openings gate classes frame/white/dark-named and door-slot parts as openings. */
const C = {brick: 'brick', white: 'stone', frame: 'frame', ring: 'ochre', cream: 'bronze', door: 'red', tile: 'slate', glass: 'glass',
  dark: 'dark', plinth: 'greyBrick', iron: 'copper', flat: 'pink', blue: 'blue', green: 'green'} as const satisfies Record<string, Col>;
type Src = Shell & {bagId: string; extraBagIds: string[]; surfacePand: number[]; complexRings: number[][][]};
type Surf = {type: string; rings: number[][][]};
type Row = [number, number];

// the row frame: t along the front (bearing 69), off out of it (bearing 159)
const N: P2 = [Math.sin(159 * Math.PI / 180), -Math.cos(159 * Math.PI / 180)], U: P2 = [N[1], -N[0]];
const P = (t: number, off: number): P2 => [U[0] * t + N[0] * off, U[1] * t + N[1] * off];
const tOf = (x: number, z: number) => x * U[0] + z * U[1], offOf = (x: number, z: number) => x * N[0] + z * N[1];
const ROW = 6.5, LOW = 15.0, LOW_TOP = 9.25;

/** The houses of the row: [t0, t1, door side] (the door pair on the party line `door`). */
const WEST_HOUSES: [number, number, number][] = [[-57.8, -48.4, -48.4], [-48.4, -38.5, -48.4], [-38.5, -28.9, -28.9], [-28.9, -19.3, -28.9], [-19.3, -10.6, -10.6], [-10.6, -1.0, -10.6]];
const EAST_HOUSES: [number, number, number][] = [[-1.0, 8.9, 8.9], [8.9, 18.8, 8.9], [18.8, 28.4, 28.4], [28.4, 38.0, 28.4], [38.0, 47.6, 47.6], [47.6, 57.0, 47.6]];
const STAIR_DOORS = [-48.4, -28.9, 28.4, 47.6], PORTALS = [-10.6, 8.9];
const DORMERS = [-12.6, -7.9, -2.95, 11.9], CHIMNEYS = [-38.5, -1.0, 38.0];

const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, ...o});
const BEL: Row = [3.3, 5.35], FIRST: Row = [6.9, 9.0], ATTIC: Row = [10.4, 11.55], BASE: Row = [0.35, 1.45];
const LOW_BEL: Row = [3.3, 5.3], LOW_ATTIC: Row = [7.45, 8.65];
const TOWER_ROWS: Row[] = [[5.3, 6.9], [8.9, 10.5], [12.5, 14.1]];
const lowAt = (t: number) => Math.abs(t) < LOW;

/** Openings of one row house [t0, t1] with its door on party line `p`. */
function houseWins(t0: number, t1: number, p: number): Win[] {
  const wins: Win[] = [], dir = p <= t0 + 0.01 ? 1 : -1, at = (d: number) => p + dir * d, s = (t: number) => t - t0;
  const keep = (t: number, w: number) => t - w / 2 > t0 + 0.15 && t + w / 2 < t1 - 0.15;
  const add = (t: number, w: number, y: Row, o: OpenOpts) => { if (keep(t, w)) wins.push({s: s(t), w, y, o}); };
  if (PORTALS.includes(p)) {
    // the centre houses: a pointed portal up a short stair, two bel-etage sashes, the attic band under the low eaves
    add(at(1.4), 2.2, [1.55, 5.0], {depth: 0.55, edge: 0.07, frame: C.frame, back: C.glass, colsAt: [0.6, 1.6], bars: [2.1]});
    wins[wins.length - 1].head = {spring: 3.45, seg: 5, ring: {th: 0.3, out: 0.06, c: C.ring, alt: C.brick}};
    wins[wins.length - 1].across = true;
    for (const d of [1.7, 5.1]) add(-1.0 + Math.sign(at(3) + 1.0) * d, 1.5, LOW_BEL, WIN({cols: 1, bars: [1.4]}));
    for (let t = 12.6; t > -15; t -= 2.4) if (t > t0 && t < t1 && lowAt(t)) add(t, 1.55, LOW_ATTIC, WIN({cols: 2}));
    add(at(4.6), 0.9, [0.1, 1.5], {depth: 0.2, edge: 0.06, frame: C.frame, back: C.green});
    // the high part of 154 / 160 beside the step: one attic light at the far party line
    const far = dir > 0 ? t1 - 1.2 : t0 + 1.2;
    if (!lowAt(far)) add(far, 1.5, ATTIC, WIN({cols: 2}));
    return wins;
  }
  // a wing house: the door of the pair, the basement door, bel-etage sashes, first-floor windows, the attic band
  if (STAIR_DOORS.includes(p)) {
    add(at(1.3), 0.95, [3.05, 5.0], {depth: 0.3, edge: 0.07, frame: C.frame, back: C.door});
    add(at(1.3), 0.95, [5.05, 5.45], WIN({cols: 2}));
    add(at(0.55), 0.85, [0.1, 1.95], {depth: 0.25, edge: 0.06, frame: C.frame, back: C.green});
    add(at(1.25), 0.38, [1.05, 1.55], WIN({cols: 1}));
  }
  for (const d of [4.8, 7.6]) if (!lowAt(at(d))) add(at(d), 1.45, BEL, WIN({cols: 1, bars: [1.25]}));
  if (!lowAt(at(6.2))) add(at(6.2), 1.5, BASE, WIN({cols: 3, back: C.dark}));
  for (const q of [0.25, 0.75]) { const t = t0 + (t1 - t0) * q; if (!lowAt(t)) add(t, 1.9, FIRST, WIN({cols: 2, bars: [1.5]})); }
  for (let k = 0; k < 4; k++) { const t = t0 + 1.2 + k * 2.4; if (!lowAt(t)) add(t, 1.5, ATTIC, WIN({cols: 2})); }
  return wins;
}

/** Point in a plan ring (even-odd). */
function inside(r: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** A planar polygon (world points) wound to face `want`, as triangles. */
function polyFacing(pts: [number, number, number][], want: [number, number, number]): number[] {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const v = nx * want[0] + ny * want[1] + nz * want[2] >= 0 ? pts : [...pts].reverse();
  const out: number[] = [];
  for (let i = 1; i + 1 < v.length; i++) out.push(...v[0], ...v[i], ...v[i + 1]);
  return out;
}

/** A lozenge panel: a white panel with a brick diamond standing in it (the oriels' and corner bays' spandrels). */
function lozenge(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, out = 0) {
  slab(b, f, t, y, w, h, 0.05, C.white, out);
  const a = Math.min(w, h * 1.6) * 0.42, v = h * 0.36;
  poly(b, f, t, y + h / 2, [[-a, 0], [0, -v], [a, 0], [0, v]], 0.06, C.brick, out + 0.05);
}

/** A white oriel with lozenge panels between the storeys' lights (canted when front < base). */
function oriel(b: BuildingTools, f: Frame, t: number, base: number, front: number, out: number, y0: number, y1: number, lights: Row[], corbel?: number) {
  cantedBayOn(b, f, {plan: {t, base, front, out} as never, body: [y0, y1], colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.frame},
    windows: lights.map(y => ({y0: y[0], y1: y[1], cols: 2, rows: 2, rowWeights: [0.3, 0.7], margin: 0.1, out: 0.02})),
    bands: [{y: y1 - 0.02, h: 0.18, d: 0.08}], ...(corbel !== undefined ? {corbel: {y0: corbel, foot: 0.35}} : {})});
  // lozenge panels on the front facet between the lights
  const gaps: Row[] = [];
  let y = y0 + 0.1;
  for (const l of lights) { if (l[0] - y > 0.45) gaps.push([y, l[0] - 0.08]); y = l[1] + 0.08; }
  if (y1 - y > 0.45) gaps.push([y, y1 - 0.1]);
  for (const g of gaps) lozenge(b, f, t, g[0], front - 0.2, g[1] - g[0], out);
}

/** Split a surface by the plane t = T into its two sides (Sutherland-Hodgman on each ring's t). */
function splitAtT(s: Surf, T: number): Surf[] {
  const ts = s.rings[0].map(p => tOf(p[0], p[2]));
  if (Math.min(...ts) > T - 0.05 || Math.max(...ts) < T + 0.05) return [s];
  const side = (keepLo: boolean) => {
    const r = s.rings[0], out: number[][] = [];
    for (let k = 0; k < r.length; k++) {
      const p = r[k], q = r[(k + 1) % r.length], tp = tOf(p[0], p[2]) - T, tq = tOf(q[0], q[2]) - T;
      const pin = keepLo ? tp <= 0 : tp >= 0, qin = keepLo ? tq <= 0 : tq >= 0;
      if (pin) out.push(p);
      if (pin !== qin) { const a = tp / (tp - tq); out.push([p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a, p[2] + (q[2] - p[2]) * a]); }
    }
    return out;
  };
  return [side(true), side(false)].filter(r => r.length >= 3).map(r => ({...s, rings: [r]}));
}


function dressTower(b: BuildingTools, src: Shell, F: FR, east: boolean) {
  const L = F.len, s = (t: number) => (east ? t - 59.7 : t + 72.6);
  // the white canopy over the ground storey, its fascia and soffit
  slab(b, F.f, L / 2, 3.95, L - 0.4, 0.3, 0.55, C.white, 0);
  // the white pilaster between each window pair, rising over the lights
  const c = s(east ? 65.5 : -67.2);
  for (const y of TOWER_ROWS) slab(b, F.f, c, y[0] - 0.12, 0.36, y[1] - y[0] + 0.5, 0.1, C.white, 0);
  // white oriels with lozenge panels on the front plane 1.4 m from each end, canopy to eaves (oost 13.4 m pane: both ends of
  // the 142-144 front); the west tower's inner end carries only a lattice parapet on the canopy (west w10-158 pane)
  const corner = east ? L - 0.7 : 0.7, inner = east ? 0.7 : L - 0.7;
  oriel(b, F.f, corner, 2.0, 1.5, 0.55, 4.3, 15.1, TOWER_ROWS);
  for (const sgn of [-1, 1]) for (let y = 4.5; y < 14.9; y += 0.5) slab(b, F.f, corner + sgn * 1.2, y, 0.3, 0.25, 0.12, C.brick, 0);
  if (east) oriel(b, F.f, inner, 2.0, 1.5, 0.55, 4.3, 15.1, TOWER_ROWS);
  else lozenge(b, F.f, inner, 4.3, 2.2, 0.9, 0.0);
  // white pointed dormers on the tile roof over the front: the front's middle and 2.6 m either side
  for (const d of [-2.6, 0, 2.6]) {
    const t = L / 2 + d, x = F.f.origin[0] + F.f.tangent[0] * t - F.f.n[0] * 0.9, z = F.f.origin[1] + F.f.tangent[1] * t - F.f.n[1] * 0.9;
    const y = roofHeightAt(src.surfaces as never, x, z);
    if (y === null || y < 14.5) continue;
    poly(b, F.f, t, y - 0.3, [[-0.65, 0], [0.65, 0], [0.65, 1.5], [0, 2.4], [-0.65, 1.5]], 1.4, C.white, -2.3);
    slab(b, F.f, t, y + 0.1, 0.9, 1.1, 0.06, C.glass, -0.88);
  }
  plinth(b, F, [...towerWins(east), {s: east ? 0.8 : L - 0.8, w: 1.6, y: [0, 1]}]);
}

/** The dark glazed plinth (0.45 m) as a strip broken at the openings that reach it (a band would drop those openings). */
function plinth(b: BuildingTools, F: FR, wins: Win[], h = 0.45) {
  const cuts = wins.filter(w => w.y[0] < h).map(w => [w.s - w.w / 2 - 0.05, w.s + w.w / 2 + 0.05] as Row).sort((p, q) => p[0] - q[0]);
  let t = 0.05;
  for (const [a, c] of [...cuts, [F.len - 0.05, F.len] as Row]) { if (a - t > 0.2) ledgeStrip(b, F.f, (t + a) / 2, 0, a - t, h, 0.14, C.plinth); t = Math.max(t, c); }
}

function towerWins(east: boolean): Win[] {
  const s = (t: number) => (east ? t - 59.7 : t + 72.6), wins: Win[] = [];
  const D = (t: number, w: number, back: Col = C.door) => {
    wins.push({s: s(t), w, y: [0.12, 2.75], o: {depth: 0.3, edge: 0.07, frame: C.frame, back, ...(w > 1.2 ? {colsAt: [w / 2]} : {})}});
    wins.push({s: s(t), w, y: [2.85, 3.6], o: WIN({cols: w > 1.2 ? 2 : 1})});
  };
  if (east) { D(67.35, 1.6); D(65.8, 0.85); D(64.8, 0.85); } else { D(-69.05, 1.6); D(-67.5, 0.85); D(-66.5, 0.85); }
  // office windows on the ground storey, toward the corner and beside the inner oriel
  for (const [t, w] of east ? [[60.6, 1.4], [70.2, 1.0], [72.4, 1.4]] : [[-62.3, 1.4], [-71.9, 1.0]]) wins.push({s: s(t), w, y: [0.7, 3.6], o: WIN({cols: w > 1.2 ? 3 : 1, bars: [2.3]})});
  const c = s(east ? 65.5 : -67.2);
  for (const y of TOWER_ROWS) for (const d of [-1.0, 1.0]) wins.push({s: c + d, w: 1.6, y, o: WIN({cols: 2, bars: [1.15]})});
  // the top storey's single windows either side (oost 13.4 m pane)
  for (const d of [-3.4, 3.4]) wins.push({s: c + d, w: 1.4, y: TOWER_ROWS[2], o: WIN({cols: 2, bars: [1.15]})});
  return wins;
}

function build(b: BuildingTools, raw: Src) {
  const ids = [raw.bagId, ...raw.extraBagIds].map(i => String(i).replace('NL.IMBAG.Pand.', ''));
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  // the steps between the low centre and the wings: every surface split at t = +-15, the 3DBAG oriel projections at the steps
  // laid on the row line (the oriels are drawn), the centre's front walls cut to the 9.25 m eaves and its roof edge lowered
  type TS = Surf & {_p: number};
  let surfs: TS[] = [];
  dd.surfaces.forEach((f, i) => { let parts: Surf[] = [f as Surf]; for (const T of [-LOW, LOW]) parts = parts.flatMap(p => splitAtT(p, T)); surfs.push(...parts.map(q => ({...q, _p: dd.pands[i]}))); });
  surfs = surfs.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const line = {a: P(-80, ROW), b: P(80, ROW)};
  for (const [s0, s1] of [[63.0, 66.6], [93.8, 97.5]]) surfs = flushFront(surfs, line, s0, s1, 1.4);
  surfs = squareFrontTops(surfs, line, [{s0: 80 - LOW, s1: 80 + LOW, top: LOW_TOP}]);
  const pands = surfs.map(f => f._p);
  const split = surfs.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, 0.2) as never) as never};
  const pandAt = (x: number, z: number) => { let best = 0, d = Infinity; raw.nativeRings.forEach((r, i) => { const e = toRing(r, x, z); if (e < d) { d = e; best = i; } }); return ids[best]; };
  const TOWERS = new Set(['0363100012122278', '0363100012119524', '0363100012126260', '0363100012146312']);
  const has = (t: number, off = ROW - 0.3) => raw.nativeRings.some(r => inside(r, ...P(t, off)));

  const fronts: Front[] = [];
  for (const [t0, t1, p] of [...WEST_HOUSES, ...EAST_HOUSES]) {
    if (!has((t0 + t1) / 2)) continue;
    const bands: [number, Col][] = lowAt((t0 + t1) / 2) && PORTALS.includes(p)
      ? [[7.2, C.brick], [8.95, C.cream], [99, C.white]] : [[10.2, C.brick], [11.85, C.cream], [99, C.white]];
    // 154 and 160 carry the step: their low part takes the centre's bands
    const segs = PORTALS.includes(p) && !(lowAt(t0) && lowAt(t1))
      ? (() => { const T = t0 < 0 ? -LOW : LOW, lo: [number, Col][] = [[7.2, C.brick], [8.95, C.cream], [99, C.white]];
        const wins = houseWins(t0, t1, p); const sT = T - t0;
        return t0 < 0 ? [{s: [0, sT] as [number, number], bands, wins}, {s: [sT, t1 - t0] as [number, number], bands: lo, wins}]
          : [{s: [0, sT] as [number, number], bands: lo, wins}, {s: [sT, t1 - t0] as [number, number], bands, wins}]; })()
      : [{s: [0, t1 - t0] as [number, number], bands, wins: houseWins(t0, t1, p)}];
    fronts.push({tag: `h${t0}`, a: P(t0, ROW), b: P(t1, ROW), n: N, segs, extra: (bb, F) => { dressHouse(bb, src, F, t0, t1, p); plinth(bb, F, houseWins(t0, t1, p)); }});
  }
  for (const east of [false, true]) {
    const [t0, t1, off] = east ? [59.7, 73.1, 11.6] : [-72.6, -58.5, 11.0];
    if (has((t0 + t1) / 2, off - 0.3)) {
      fronts.push({tag: east ? 'tE' : 'tW', a: P(t0, off), b: P(t1, off), n: N, facing: 0.95,
        segs: [{s: [0, t1 - t0], bands: [[99, C.brick]], wins: towerWins(east)}], extra: (bb, F) => dressTower(bb, src, F, east)});
    }
  }
  const party = (x: number, z: number) => raw.complexRings.filter(r => toRing(r, x, z) < 0.3).length > 1;
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.tile, ledge: C.white, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    wallFor: w => (pandAt(w.cx, w.cz) === '0363100012146312' ? C.blue : C.brick),
    zoned: w => {
      if (!TOWERS.has(pandAt(w.cx, w.cz)) || !(w.yt - w.yb > 8 && w.len > 1.6 && w.yb < 1)) return null;
      const blue = pandAt(w.cx, w.cz) === '0363100012146312', wall = blue ? C.blue : C.brick;
      return {bands: [[0.6, C.plinth], [99, wall]],
        rows: [{y: [0.7, 3.5] as Row, pitch: 3.4, w: 2.0, o: WIN({cols: 3, bars: [2.1]})}, ...TOWER_ROWS.filter(y => y[1] < w.yt - 0.6).map(y => ({y, pitch: 3.2, w: 1.8, o: WIN({cols: 3, bars: [1.1]})}))],
        extra: (bb, F) => { if (F.len > 2.5) slab(bb, F.f, F.len / 2, 3.95, F.len - 0.2, 0.3, 0.55, C.white, 0); }};
    },
    plain: w => w.yt - w.yb < 2.6 || w.len < 0.9 || party(w.cx, w.cz),
  });
  // Lassusstraat 9's own white oriel on the dark blue-grey front
  if (has(-64) && ids.includes('0363100012146312')) {
    const A = P(-77.6, -16.0), B = P(-77.4, -5.5), L = Math.hypot(B[0] - A[0], B[1] - A[1]), tg: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const f: Frame = {origin: A, tangent: tg, n: [-tg[1], tg[0]][0] * U[0] + [-tg[1], tg[0]][1] * U[1] < 0 ? [-tg[1], tg[0]] : [tg[1], -tg[0]]};
    oriel(b, f, 3.0, 2.6, 1.8, 0.6, 4.3, 11.2, [TOWER_ROWS[0], TOWER_ROWS[1]], 3.7);
  }
  // the steps' gable cheeks: the wing's roof edge over the centre's lowered eaves
  for (const T of [-LOW, LOW]) {
    if (!has(T)) continue;
    const hi = T + Math.sign(T) * 0.3, [x1, z1] = P(hi, ROW - 0.05), yHi = roofHeightAt(src.surfaces as never, x1, z1) ?? 12.4;
    const [xr, zr] = P(hi, 4.0), yR = roofHeightAt(src.surfaces as never, xr, zr) ?? 16.1;
    const w = (off: number, y: number): [number, number, number] => { const q = P(T, off); return [q[0], y, q[1]]; };
    b.add(geom(polyFacing([w(ROW, LOW_TOP), w(ROW, yHi), w(4.0, yR)], [-Math.sign(T) * U[0], 0, -Math.sign(T) * U[1]])), C.brick);
  }
  flushFaces(b);
}

/** The dress of one row house: courses, ledges, stairs and landings, portals, oriels, dormers, chimneys. */
function dressHouse(b: BuildingTools, src: Shell, F: FR, t0: number, t1: number, p: number) {
  const s = (t: number) => t - t0, len = t1 - t0, wing = (t: number) => !lowAt(t);
  // band course over the bel-etage, the attic ledge and its toothed course, in the wings; the centre's ledge and teeth
  const spans: [number, number, boolean][] = [];
  if (t0 < -LOW && t1 > -LOW) spans.push([t0, -LOW, true], [-LOW, t1, false]);
  else if (t0 < LOW && t1 > LOW) spans.push([t0, LOW, false], [LOW, t1, true]);
  else spans.push([t0, t1, wing((t0 + t1) / 2)]);
  for (const [a, c, w] of spans) {
    const m = s((a + c) / 2), L = c - a;
    if (w) {
      ledgeStrip(b, F.f, m, 5.6, L, 0.25, 0.1, C.white);
      ledgeStrip(b, F.f, m, 10.2, L, 0.14, 0.1, C.white);
      ledgeStrip(b, F.f, m, 12.15, L, 0.25, 0.35, C.white);
      for (let x = a + 0.15; x < c - 0.1; x += 0.32) ledgeStrip(b, F.f, s(x), 9.92, 0.14, 0.2, 0.06, C.brick);
    } else {
      ledgeStrip(b, F.f, m, 7.2, L, 0.14, 0.1, C.white);
      ledgeStrip(b, F.f, m, 8.98, L, 0.25, 0.35, C.white);
      for (let x = a + 0.15; x < c - 0.1; x += 0.32) ledgeStrip(b, F.f, s(x), 6.92, 0.14, 0.2, 0.06, C.brick);
    }
  }
  if (STAIR_DOORS.includes(p) && Math.abs(p - t0) < 0.01) {
    // the double stair, landing and railing of the pair, drawn once by the house east of the party line
    {
      const c = s(p);
      slab(b, F.f, c, 2.85, 4.0, 0.2, 1.45, C.brick, 0);
      for (const d of [-1, 1]) {
        for (let k = 0; k < 8; k++) slab(b, F.f, c + d * (2.15 + k * 0.28), 0, 0.3, 2.85 - k * 0.36, 1.25, C.brick, 0);
        // the curling iron railing down the flight and along the landing
        slab(b, F.f, c + d * 3.1, 2.4, 2.1, 0.05, 0.05, C.iron, 1.3);
      }
      slab(b, F.f, c, 3.85, 4.0, 0.05, 0.05, C.iron, 1.4);
      for (let x = -1.9; x <= 1.91; x += 0.38) slab(b, F.f, c + x, 3.05, 0.035, 0.8, 0.035, C.iron, 1.41);
      // the round brick column between the doors and its white cap under the band course
      slab(b, F.f, c, 3.05, 0.5, 2.55, 0.35, C.brick, 0);
      slab(b, F.f, c, 5.35, 0.62, 0.25, 0.42, C.white, 0);
    }
  }
  if (PORTALS.includes(p) && Math.abs(p - t0) < 0.01) {
    // the portals' stairs between brick cheeks (the house east of the party line draws both)
    const c = s(p);
    for (const d of [-1.4, 1.4]) for (let k = 0; k < 5; k++) slab(b, F.f, c + d, 0, 2.0, 1.55 - k * 0.31, 0.3 + k * 0.28, C.brick, 0);
    for (const d of [-2.75, 0, 2.75]) slab(b, F.f, c + d, 0, 0.42, 1.75, 1.75, C.brick, 0);
    // the doors at the back of the portals, between the side lights
    for (const d of [-1.4, 1.4]) slab(b, F.f, c + d, 1.6, 0.92, 2.0, 0.05, C.green, -0.5);
  }
  // the white oriel at the step from the centre to the wing
  for (const T of [-15.3, 15.3]) if (T > t0 && T < t1) {
    oriel(b, F.f, s(T), 1.9, 1.9, 0.75, 1.6, 12.4, [[3.35, 5.3], [7.2, 8.9]], 0.85);
    for (let k = 0; k < 3; k++) slab(b, F.f, s(T), 12.4 + k * 0.3, 1.9 - k * 0.5, 0.3, 0.7 - k * 0.2, C.tile, 0);
  }
  // dormers on the centre's steep roof: white pointed fronts
  for (const t of DORMERS) if (t > t0 + 0.6 && t < t1 - 0.6) {
    const [x, z] = P(t, ROW - 0.75), y = roofHeightAt(src.surfaces as never, x, z) ?? 11.3;
    poly(b, F.f, s(t), y - 0.3, [[-0.72, 0], [0.72, 0], [0.72, 2.0], [0, 2.85], [-0.72, 2.0]], 1.5, C.white, -2.3);
    slab(b, F.f, s(t), y + 0.15, 1.0, 1.35, 0.06, C.glass, -0.78);
  }
  // chimneys on the party lines
  for (const t of CHIMNEYS) if (Math.abs(t - t0) < 0.01) {
    const [x, z] = P(t, 2.5), y = roofHeightAt(src.surfaces as never, x, z) ?? 15.5;
    slab(b, F.f, s(t), y - 0.5, 0.75, 17.4 - y + 0.5, 0.9, C.brick, -4.4);
  }
  void len;
}

const SOURCES: Record<string, unknown> = {'dejong-lairessestraat-oost': oostSource, 'dejong-lairessestraat-west': westSource};
export const DEJONG_LAIRESSE_IDS = ['dejong-lairessestraat-oost', 'dejong-lairessestraat-west'] as const;
export const buildDejongLairesse = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, SOURCES[id] as Src);
