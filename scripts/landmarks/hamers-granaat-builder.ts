import type {BuildingTools} from './cultural-builders';
import {poly, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {replaceWithPrisms, type Prism} from './shell-prisms';
import israelsSource from './hamers-israelskade-footprints.json';
import granaatSource from './hamers-granaatstraat-footprints.json';
import lievensSource from './hamers-jan-lievensstraat-footprints.json';
import diamantSource from './hamers-diamantstraat-footprints.json';

/**
 * Ph.J. Hamers' housing between the Jozef Israëlskade and the Granaatstraat, Diamantbuurt (1925; ordekaart object 10772,
 * orde 2, 34 BAG panden in artifacts/blocks/candidates.json; the court shed 0363100012222433 stays with the tiles). One
 * closed block split per front on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell):
 *  - hamers-israelskade: the four-storey kade front to the Amstelkanaal (13 panden, with its two corner houses);
 *  - hamers-granaatstraat: the three-storey Granaatstraat front (12), its middle third set back 6 m behind two chamfers;
 *  - hamers-jan-lievensstraat / hamers-diamantstraat: the three-storey end fronts (4 each).
 *
 * Read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, recording_2025-07-14_08-27-06, chords per front, in the
 * fronts' LAYOUTS below), heights from the 3DBAG walls (eaves 14.7 m and 11.7 m):
 *  - dark red-brown brick throughout, white sashes, a low pantile roof whose grey-red edge shows over the eaves;
 *  - portieken: a white double door under a thin white canopy, a brick balcony box over it at the first floor and a
 *    stack of round-arched loggias over the door to the top storey (light plaster inside, a brick parapet);
 *  - wide four-light windows (three lights and a transom) either side of each portiek, narrow ones between paired portieken;
 *  - an attic band of small square windows with white diamond glazing in brick surrounds;
 *  - two brick piers with stepped corbel feet rising 1.5 m over the eaves round the middle third of the long fronts;
 *  - pointed segmental arches over the corner shop windows at the street ends;
 *  - dark header courses under the upper sills.
 * Not modelled: the diagonal tie lines in the attic band, the brick lattice of the balcony boxes (a plain box), house numbers,
 * street signs, downpipes, the lamp posts; the court sides (no public view: a plain grid).
 */
const C = {brick: 'brick', course: 'greyBrick', plaster: 'stone', frame: 'frame', canopy: 'white', door: 'blue', flat: 'slate', tile: 'red', glass: 'glass'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.06, frame: C.frame, sill: false, ...o});

/** Storey rows by the eaves: four storeys under the kade's 14.7 m, three under 11.7-12.5 m, two under the 6.4 m links; the attic
 * band 1.4-2.05 m under the eaves. Heights off the rectified crops, scaled to the 3DBAG eaves. */
type Rows = {floors: [number, number][]; attic: [number, number]; top: number};
const FLOORS: [number, number][] = [[1.1, 2.5], [4.0, 5.45], [7.0, 8.45], [9.95, 11.35]];
function rowsFor(top: number): Rows {
  return {floors: FLOORS.slice(0, top > 13 ? 4 : top > 9 ? 3 : 2), attic: [top - 2.05, top - 1.4], top};
}

/**
 * The street lines in the probe frame of the whole complex (block-complex-prepare's frame plus PROBE; native x east, z
 * south): outward normal n, offset of the BAG line along n. A position s on a line is the point n * off + u * s, u = (n.z, -n.x),
 * the left-to-right axis of the rectified crop of that front.
 */
const PROBE: P2 = [0.85, -0.445];
const LINES = {
  S: {n: [0.2156, 0.9765], off: 21.68}, N: {n: [-0.2151, -0.9766], off: 25.3}, NC: {n: [-0.2158, -0.9764], off: 15.82},
  DW: {n: [-0.8418, -0.5398], off: 0.25}, DE: {n: [0.5386, -0.8426], off: -1.06},
  W: {n: [-0.9761, 0.2174], off: 58.15}, E: {n: [0.9765, -0.2157], off: 56.43},
} as const satisfies Record<string, {n: P2; off: number}>;

/**
 * One stretch of a street front read off its crops (s in metres along the line, see LINES).
 * cols: [kind, s, width?, rows?]. W a wide window (three lights and a transom; width default 2.2) on `rows` (default every
 * storey); P a portiek (door pair, canopy, balcony box, round-arched loggias over it on the upper storeys in `rows`, default
 * all); R a recessed double portiek (two doors under one canopy, a pair of loggias on the first floor, a pair of small
 * windows over); G a pointed-arch ground opening (width default 2.6).
 * attic: attic light centres; piers: brick pier centres; top: the eaves of this stretch.
 */
type ColK = ['W' | 'P' | 'R' | 'G', number, number?, number[]?];
type Sec = {s0: number; s1: number; top: number; cols: ColK[]; attic?: number[]; piers?: number[]};
type FrontSpec = {line: keyof typeof LINES; secs: Sec[]};

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Extra = (b: BuildingTools, F: FR) => void;
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];

/** A strip of a street line as a prism: s0..s1 along it, d0..d1 in from the BAG line, flat at `top`. */
type Strip = [keyof typeof LINES, number, number, number, number, number];
const strip = ([line, s0, s1, d0, d1, top]: Strip): Prism => {
  const {n, off} = LINES[line], u: P2 = [n[1], -n[0]];
  const at = (s: number, d: number): [number, number] => [n[0] * (off - d) + u[0] * s + PROBE[0], n[1] * (off - d) + u[1] * s + PROBE[1]];
  const e = d0 === 0 ? -0.04 : d0;
  return {ring: [at(s0, e), at(s1, e), at(s1, d1), at(s0, d1)], top};
};

function prepare(raw: Src, strips: Strip[]): Shell {
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f] as never)), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  let surfaces = snapAcrossPands(split.flat() as never, pandOf, 0.08) as Shell['surfaces'];
  let pands = pandOf;
  if (strips.length) { surfaces = replaceWithPrisms(surfaces as never, strips.map(strip), 0.2) as never; pands = surfaces.map(() => 0); }
  const keep = surfaces.map((_, i) => !coveredWall(surfaces, i));
  return {...raw, surfacePand: pands.filter((_, i) => keep[i]), surfaces: weldTJunctions(surfaces.filter((_, i) => keep[i]) as never) as never, groundsNAP: undefined};
}

/**
 * A wall that another wall of the part already covers: the same plane (2 cm), facing either way, its plan run and height
 * inside the other's. 3DBAG gives two neighbouring pands' court notches and the link/body step the same wall twice; the
 * second copy only z-fights (Diamantstraat s -6, Granaatstraat court x 28.3-29.3).
 */
function coveredWall(surfaces: Shell['surfaces'], i: number): boolean {
  const A = surfaces[i];
  if (A.type !== 'WallSurface') return false;
  const plan = (r: number[][]) => {
    const [p, q] = r.reduce<[number[], number[]]>(([a, b], c) => [Math.hypot(c[0] - r[0][0], c[2] - r[0][2]) > Math.hypot(a[0] - r[0][0], a[2] - r[0][2]) ? c : a, b], [r[0], r[0]]);
    const L = Math.hypot(p[0] - r[0][0], p[2] - r[0][2]);
    return L < 0.05 ? null : {o: r[0], u: [(p[0] - r[0][0]) / L, (p[2] - r[0][2]) / L], ys: [Math.min(...r.map(c => c[1])), Math.max(...r.map(c => c[1]))], r};
  };
  const a = plan(A.rings[0]);
  if (!a) return false;
  const along = (P: NonNullable<typeof a>, c: number[]) => (c[0] - P.o[0]) * P.u[0] + (c[2] - P.o[2]) * P.u[1];
  const off = (P: NonNullable<typeof a>, c: number[]) => (c[0] - P.o[0]) * -P.u[1] + (c[2] - P.o[2]) * P.u[0];
  return surfaces.some((B, j) => {
    if (j === i || B.type !== 'WallSurface') return false;
    const b = plan(B.rings[0]);
    if (!b || Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 0.02 || a.r.some(c => Math.abs(off(b, c)) > 0.02)) return false;
    const sb = b.r.map(c => along(b, c)), sa = a.r.map(c => along(b, c));
    if (Math.min(...sa) < Math.min(...sb) - 0.05 || Math.max(...sa) > Math.max(...sb) + 0.05) return false;
    if (a.ys[0] < b.ys[0] - 0.05 || a.ys[1] > b.ys[1] + 0.05) return false;
    // two identical copies: keep the first
    const same = Math.abs(Math.min(...sa) - Math.min(...sb)) < 0.05 && Math.abs(Math.max(...sa) - Math.max(...sb)) < 0.05 && Math.abs(a.ys[0] - b.ys[0]) < 0.05 && Math.abs(a.ys[1] - b.ys[1]) < 0.05;
    return !same || j < i;
  });
}

/** A round arch head over an opening: brick spandrels filling the opening's upper corners down to the springing. */
function archHead(b: BuildingTools, f: Frame, s: number, w: number, crown: number, depth: number, rise = w / 2) {
  const r = w / 2, sp = crown - rise;
  for (const sg of [-1, 1]) {
    const pts: [number, number][] = [[sg * r, sp], [sg * r, crown]];
    for (let k = 0; k <= 5; k++) { const a = (k / 5) * Math.PI / 2; pts.push([sg * r * Math.sin(a), sp + rise * Math.cos(a)]); }
    poly(b, f, s, 0, sg < 0 ? pts : pts.slice().reverse(), depth, C.brick, -depth);
  }
}

/** The pointed head of the corner shop windows: two slopes to a short flat crown over a straight opening, a rowlock round it. */
function pointedHead(b: BuildingTools, f: Frame, s: number, w: number, crown: number, depth: number) {
  const r = w / 2, sp = crown - 0.8, k = 0.25 * r;
  for (const sg of [-1, 1]) {
    const pts: [number, number][] = [[sg * r, sp], [sg * r, crown], [sg * k, crown]];
    poly(b, f, s, 0, sg < 0 ? pts.slice().reverse() : pts, depth, C.brick, -depth);
  }
  const o: [number, number][] = [[-r - 0.16, sp], [-r, sp], [-k, crown], [k, crown], [r, sp], [r + 0.16, sp], [k + 0.06, crown + 0.16], [-k - 0.06, crown + 0.16]];
  poly(b, f, s, 0, o, 0.06, C.course);
}

/** An attic light: a small square set in, a brick sill 8 cm proud, white diamond glazing. */
function atticLight(wins: Win[], extras: Extra[], s: number, y: [number, number]) {
  const w = y[1] - y[0];
  wins.push({s, w, y, o: WIN({depth: 0.2, edge: 0.06})});
  extras.push((b, F) => {
    longBand(b, F, s - w / 2 - 0.1, s + w / 2 + 0.1, y[0] - 0.1, y[0], 0.08, C.brick);
    const h = w / 2 - 0.08, k = 0.07, d: [number, number][] = [[0, -h], [h, 0], [0, h], [-h, 0]];
    const inner: [number, number][] = [[0, -h + k], [h - k, 0], [0, h - k], [-h + k, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      poly(b, F.f, s, (y[0] + y[1]) / 2, [d[i], d[j], inner[j], inner[i]], 0.05, C.frame, -0.12);
    }
  });
}

function layoutFront(spec: FrontSpec, tag: string): Front {
  const {n, off} = LINES[spec.line], u: P2 = [n[1], -n[0]];
  const sMin = Math.min(...spec.secs.map(x => x.s0)), sMax = Math.max(...spec.secs.map(x => x.s1)), len = sMax - sMin;
  const P = (s: number): P2 => [n[0] * off + u[0] * s + PROBE[0], n[1] * off + u[1] * s + PROBE[1]];
  const wins: Win[] = [], extras: Extra[] = [];
  for (const sec of spec.secs) {
    const R = rowsFor(sec.top), F0 = R.floors, L = (s: number) => s - sMin;
    const wide = (s: number, w: number, y: [number, number]) => wins.push({s, w, y, o: WIN({cols: w > 1.7 ? 3 : 2, bars: [0.74 * (y[1] - y[0])]})});
    const loggia = (s: number, y: [number, number], w = 1.45, course = true) => {
      const crown = y[1] + 0.15;
      wins.push({s, w, y: [y[0] - 0.05, crown], o: {depth: 1.1, edge: 0, frame: C.frame, back: C.plaster, reveal: C.plaster, sill: false}});
      extras.push((b, F) => {
        archHead(b, F.f, s, w, crown, 0.3, 0.7);
        // the brick lesenes either side and the dark course under the parapet (over a balcony box its coping is the course)
        for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.07), y[0] - 0.12, 0.14, crown - y[0] + 0.32, 0.13, C.brick);
        if (course) longBand(b, F, s - w / 2 - 0.14, s + w / 2 + 0.14, y[0] - 0.14, y[0] - 0.05, 0.07, C.course);
      });
    };
    const door = (s: number, w: number) => wins.push({s, w, y: [0.05, 2.65], o: {depth: 0.3, edge: 0.08, frame: C.frame, back: C.door, colsAt: [w / 2], bar: 0.08, bars: [2.0]}});
    for (const [k, sAbs, wd, rowsIn] of sec.cols) {
      const s = L(sAbs), rows = (rowsIn ?? F0.map((_, i) => i)).filter(i => i < F0.length);
      if (k === 'W') for (const i of rows) wide(s, wd ?? 2.2, F0[i]);
      else if (k === 'P') {
        for (const i of rows) if (i > 0) loggia(s, F0[i], 1.45, i > 1);
        door(s, 1.7);
        extras.push((b, F) => {
          slab(b, F.f, s, 2.68, 2.7, 0.1, 0.65, C.canopy);
          slab(b, F.f, s, 2.78, 2.5, F0[1][0] - 0.1 - 2.78, 0.5, C.brick);
          slab(b, F.f, s, F0[1][0] - 0.12, 2.58, 0.08, 0.56, C.course);
        });
      } else if (k === 'R') {
        for (const sg of [-1, 1]) { door(s + sg * 1.05, 1.5); loggia(s + sg * 1.1, F0[1], 1.6); wide(s + sg * 1.0, 1.0, [F0[2][0] + 0.3, F0[2][1]]); }
        extras.push((b, F) => {
          slab(b, F.f, s, 2.68, 4.8, 0.1, 0.65, C.canopy);
          longBand(b, F, s - 2.2, s + 2.2, F0[2][0] - 0.2, F0[2][0], 0.1, C.course);
        });
      } else {
        const w = wd ?? 2.6, crown = 2.4;
        wins.push({s, w, y: [0.6, crown], o: WIN({cols: 2, bars: [1.45]})});
        extras.push((b, F) => pointedHead(b, F.f, s, w, crown, 0.17));
      }
    }
    for (const s of sec.attic ?? []) atticLight(wins, extras, L(s), R.attic);
    const t0 = L(sec.s0), t1 = L(sec.s1);
    extras.push((b, F) => {
      // string courses a little over each storey's window heads, the pantile edge over the eaves (a brick coping on the links)
      for (const y of F0) if (y[1] + 0.45 < R.top - 0.3) longBand(b, F, t0 + 0.02, t1 - 0.02, y[1] + 0.42, y[1] + 0.5, 0.08, C.course);
      longBand(b, F, t0, t1, R.top - 0.08, R.top + 0.16, 0.28, R.top > 8 ? C.tile : C.course);
      // the piers: 1.05 m wide, 0.45 m proud, from under the top storey's window heads to 1.7 m over the eaves, on a stepped corbel
      for (const sp of sec.piers ?? []) {
        const s = L(sp), y0 = F0[F0.length - 1][1] - 0.25;
        // rooted 10 cm into the wall so the back over the eaves stays clear of the eave band's back
        slab(b, F.f, s, y0, 1.05, R.top + 1.7 - y0, 0.55, C.brick, -0.1);
        slab(b, F.f, s, R.top + 1.66, 1.15, 0.1, 0.65, C.tile, -0.1);
        [[0.75, 0.22], [0.5, 0.44], [0.25, 0.66]].forEach(([w, dy]) => slab(b, F.f, s, y0 - dy, w, 0.22, 0.45, C.brick));
      }
    });
  }
  return {tag, a: P(sMin), b: P(sMax), n: [n[0], n[1]], ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}], extra: (b, F) => extras.forEach(x => x(b, F))};
}

const court = (yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: rowsFor(yt).floors.filter(y => y[1] < yt - 0.4).map(y => ({y, pitch: 3.0, w: 1.4, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});

function build(b: BuildingTools, raw: Src, specs: FrontSpec[], strips: Strip[] = []) {
  const src = prepare(raw, strips);
  const fronts = specs.map((L, i) => layoutFront(L, `h${i}`));
  const own = new Set([raw.bagId, ...raw.extraBagIds]);
  const inOther = (x: number, z: number) => raw.complexRings.some((r, k) => !own.has(raw.complexBagIds[k]) && inRing(r, x, z));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    roofFor: s => (roofSlope(s) < 10 ? C.flat : C.tile),
    zoned: w => (w.yt - w.yb > 5 && w.len > 3.0 && w.yb < 1 ? court(w.yt) : null),
    // risers on the roofs (the four-storey body behind the kade's lower links, the step walls) stay plain
    plain: w => w.yt - w.yb < 2.5 || w.len < 2.2 || (w.yb > 5 && w.yt - w.yb < 3.2) || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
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

/**
 * The fronts, s read off the rectified chords (Gemeente Amsterdam panoramas recording_2025-07-14_08-27-06, CC BY 4.0) on a
 * 1 m grid: S _01408/_01406/_01403/_01400/_01396/_01393 (the east end also TMX7316010203-001968_pano_0000_000442 from the
 * water); N _01354/_01351 (east third), _01338/_01330 (west third); NC _01343/_01345 (the recessed middle, behind trees);
 * DW/DE _01346/_01344; W _01535/_01538; E _01370/_01362/_01359. Both long fronts and both ends are symmetric about their
 * middles; stretches hidden by trees (NC left of the middle, the diagonals, the end corners) follow the mirror.
 */
const ISRAELSKADE: FrontSpec[] = [
  {line: 'S', secs: [
    // the west four-storey wing: a corner shop arch, portieken flanked by wide and narrow windows
    {s0: -57.11, s1: -33.3, top: 14.7, cols: [['G', -54.71], ['W', -54.8, 1.4, [1, 2, 3]], ['P', -51.71], ['W', -48.51, 2.3], ['W', -45.45, 1.55], ['P', -42.85], ['W', -39.87, 2.2], ['W', -35.39, 2.3]],
      attic: [-54.97, -51.71, -48.61, -45.45, -42.91, -39.81, -35.4]},
    // the lower three-storey link
    {s0: -33.3, s1: -26.0, top: 12.1, cols: [['P', -32.5], ['W', -29.8, 1.5], ['P', -26.7]], attic: [-33.1, -31.0, -29.0, -27.6]},
    // the middle wing with its two piers
    {s0: -26.0, s1: 24.2, top: 14.7, cols: [['W', -23.83, 2.25], ['W', -19.37, 2.25], ['P', -16.5], ['W', -13.6, 1.5], ['P', -11.0], ['W', -8.0, 2.25],
      ['W', -3.93, 2.2], ['P', -0.93], ['W', 2.07, 2.2], ['W', 6.28, 2.15], ['P', 9.28], ['W', 11.98, 1.5], ['P', 14.68], ['W', 17.68, 2.25], ['W', 22.18, 2.2]],
    attic: [-23.83, -19.37, -16.5, -13.6, -11.0, -8.0, -3.93, -0.93, 2.07, 6.28, 9.28, 11.98, 14.68, 17.68, 22.18], piers: [-5.83, 3.97]},
    {s0: 24.2, s1: 31.2, top: 12.1, cols: [['P', 25.0], ['W', 28.05, 1.5], ['P', 30.65]], attic: [26.35, 28.4, 30.35]},
    {s0: 31.2, s1: 55.44, top: 14.7, cols: [['W', 33.6, 2.25], ['W', 37.95, 2.15], ['P', 41.15], ['W', 43.75, 1.55], ['W', 46.8, 2.3], ['P', 50.0], ['G', 53.1], ['W', 53.1, 1.4, [1, 2, 3]]],
      attic: [33.6, 37.95, 41.15, 43.75, 46.8, 50.0, 53.2]},
  ]},
  // the corner houses' end sides: a narrow window column and the corner shop arch
  {line: 'W', secs: [{s0: 13.58, s1: 20.61, top: 14.7, cols: [['W', 14.6, 1.0], ['G', 18.6, 2.5], ['W', 18.6, 1.4, [1, 2, 3]]], attic: [14.6, 18.6]}]},
  {line: 'E', secs: [{s0: -20.71, s1: -13.7, top: 14.7, cols: [['G', -19.0, 2.6], ['W', -19.0, 1.55, [1, 2, 3]], ['W', -14.77, 1.0]], attic: [-19.0, -14.77]}]},
];

const GRANAATSTRAAT: FrontSpec[] = [
  {line: 'N', secs: [
    // the east third (crop left = east): portiek groups of wide window, portiek, wide window between two piers
    {s0: -55.45, s1: -22.13, top: 11.7, cols: [['G', -52.95, 2.5], ['W', -52.95, 2.15, [1, 2]], ['P', -49.8], ['W', -46.65, 2.3], ['W', -41.95, 2.2], ['P', -38.9],
      ['W', -35.8, 2.25], ['W', -31.05, 2.3], ['P', -28.05], ['G', -24.8, 2.7], ['W', -24.8, 2.25, [1, 2]]],
    attic: [-53.0, -49.7, -46.65, -41.95, -38.9, -35.83, -31.05, -28.05, -24.79], piers: [-44.2, -33.6]},
    // the west third
    {s0: 23.92, s1: 57.74, top: 11.7, cols: [['W', 26.52, 2.15], ['P', 29.76], ['W', 32.72, 2.3], ['W', 37.38, 2.25], ['P', 40.32], ['W', 43.28, 2.2],
      ['W', 48.35, 2.3], ['P', 51.4], ['G', 54.5, 2.6], ['W', 54.1, 1.2, [1, 2]]],
    attic: [26.48, 29.72, 32.72, 37.38, 40.32, 43.32, 48.35, 51.2, 54.1], piers: [35.22, 45.32]},
  ]},
  // the recessed middle: two recessed double portieken either side of two piers
  {line: 'NC', secs: [{s0: -15.88, s1: 17.61, top: 11.7, cols: [['W', -14.35, 2.2], ['W', -12.0, 1.6], ['R', -8.33], ['W', -4.59, 1.55], ['W', -0.73, 1.5],
    ['W', 2.37, 1.5], ['W', 6.23, 1.55], ['R', 9.97], ['W', 13.71, 1.55], ['W', 16.07, 2.2]],
  attic: [-14.36, -10.63, -9.43, -7.23, -5.93, -1.14, 2.78, 7.57, 8.87, 11.07, 12.27, 16.0], piers: [-3.07, 4.71]}]},
  {line: 'DW', secs: [{s0: -29.8, s1: -22.41, top: 11.7, cols: [['W', -28.1, 1.4], ['P', -23.8]], attic: [-28.1, -24.1]}]},
  {line: 'DE', secs: [{s0: 23.64, s1: 31.04, top: 11.7, cols: [['P', 24.9], ['W', 28.6, 1.4]], attic: [24.4, 28.3]}]},
  // the corner houses' end sides
  {line: 'W', secs: [{s0: -24.99, s1: -17.48, top: 11.7, cols: [['G', -22.76, 2.1], ['W', -22.7, 1.5, [1, 2]], ['W', -18.86, 1.55]], attic: [-22.7]}]},
  {line: 'E', secs: [{s0: 17.36, s1: 24.36, top: 11.7, cols: [['W', 18.71, 1.55], ['G', 22.45, 2.25], ['W', 22.45, 1.45, [1, 2]]], attic: [22.45]}]},
];

/** The end fronts: a three-storey middle between two links whose second storey is a terrace behind a brick parapet. */
const LIEVENS: FrontSpec[] = [{line: 'W', secs: [
  {s0: -17.48, s1: -12.36, top: 6.4, cols: [['W', -15.82, 1.5, [0, 1]], ['P', -13.3]]},
  {s0: -12.36, s1: 8.21, top: 11.7, cols: [['W', -10.26, 2.25], ['P', -7.16], ['W', -3.89, 2.0], ['W', 0.07, 2.15], ['P', 3.01], ['W', 6.11, 2.2]],
    attic: [-10.26, -7.16, -3.89, 0.07, 3.01, 6.11]},
  {s0: 8.21, s1: 13.58, top: 6.4, cols: [['P', 9.21], ['W', 11.71, 1.4, [0, 1]]]},
]}];
const DIAMANT: FrontSpec[] = [{line: 'E', secs: [
  // the south link's terrace stops at s -9.9 in 3DBAG (the mirror would put it at -8.4; behind trees in every crop): the
  // portiek on the step keeps its one loggia under the terrace
  {s0: -13.7, s1: -9.94, top: 6.4, cols: [['W', -12.11, 1.55, [0, 1]], ['P', -9.47]]},
  {s0: -9.94, s1: 12.03, top: 11.7, cols: [['W', -6.47, 2.25], ['P', -3.17], ['W', -0.21, 2.3], ['W', 3.89, 2.3], ['P', 6.95], ['W', 9.89, 2.25]],
    attic: [-6.47, -3.27, -0.21, 3.89, 6.87, 9.93]},
  {s0: 12.03, s1: 17.36, top: 6.4, cols: [['P', 12.95], ['W', 15.59, 1.4, [0, 1]]]},
]}];

/**
 * Where 3DBAG's notches do not describe the front (the crops rule): on the kade the two lower links stand 12.1 m to the eaves
 * with the attic band (3DBAG: 9.5-10.2 m, so the attic lights floated), the full four storeys behind them, and the 15.9 m
 * shards beside them (no such height in any crop) are cut to the 14.7 m eaves; on the Diamantstraat the main front runs flush
 * to 11.7 m up to s 12.0 (3DBAG starts the north link's terrace at 8.6 m). A strip on the BAG line starts 4 cm outside it, so
 * the 3DBAG walls on the line are dropped, not doubled; the courses stand 8 cm proud so they clear that face too.
 */
const KADE_STRIPS: Strip[] = [
  ['S', -34.0, -33.3, 0, 5.0, 14.7], ['S', -33.3, -26.0, 0, 2.2, 12.1], ['S', -33.3, -26.0, 2.2, 5.0, 14.7], ['S', -26.0, -25.4, 0, 5.0, 14.7],
  ['S', 23.7, 24.2, 0, 5.1, 14.7], ['S', 24.2, 31.2, 0, 2.2, 12.1], ['S', 24.2, 31.2, 2.2, 5.0, 14.7], ['S', 31.2, 32.3, 0, 5.0, 14.7],
];
const DIAMANT_STRIPS: Strip[] = [['E', 8.0, 12.03, 0, 1.8, 11.7]];

const part = (s: unknown) => s as Src;
export const buildHamersIsraelskade = (_w: number, _d: number, b: BuildingTools) => build(b, part(israelsSource), ISRAELSKADE, KADE_STRIPS);
export const buildHamersGranaatstraat = (_w: number, _d: number, b: BuildingTools) => build(b, part(granaatSource), GRANAATSTRAAT);
export const buildHamersJanLievensstraat = (_w: number, _d: number, b: BuildingTools) => build(b, part(lievensSource), LIEVENS);
export const buildHamersDiamantstraat = (_w: number, _d: number, b: BuildingTools) => build(b, part(diamantSource), DIAMANT, DIAMANT_STRIPS);
