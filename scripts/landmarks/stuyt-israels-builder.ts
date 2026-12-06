import type {BuildingTools} from './cultural-builders';
import {archBand, ledgeStrip, poly, slab} from './nearbar-kit';
import {addPolys, balcony, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {healShell, outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {replaceWithPrisms, type Prism} from './shell-prisms';
import {dormer, PALETTE} from './de-bazel-block-kit';
import {roundLight, type Tri} from '../../src/canalRecall/landmarks/roundLight';
import kadeSource from './stuyt-israelskade-footprints.json';
import kadeNoordSource from './stuyt-israelskade-noord-footprints.json';
import hilZuidSource from './stuyt-hilligaert-zuid-footprints.json';
import hilNoordSource from './stuyt-hilligaert-noord-footprints.json';

/**
 * J. Stuyt's housing on the Jozef Israëlskade, Amsterdam-Zuid (1923; ordekaart orde 1, objects 10725 and 10726 in
 * artifacts/blocks/candidates.json): two closed blocks of four-storey portiek flats round courts of sheds, between the
 * Amstelkanaal (Jozef Israëlskade), the Vincent van Goghstraat and the Van Hilligaertstraat, the short ends on the
 * Pienemanstraat. Each block is split by front to stay in budget, each part a merged 3DBAG LoD2.2 shell of its BAG panden
 * (multi-pand-shell-prepare.ts, healed as the Harmoniehof blocks); the court sheds (3 m, 81 panden) stay with the tiles.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m, crop foot at the pavement) of the kade front,
 * recording_2025-07-15_12-19-22_00703 .. _00723 (crops w01, w05, w06, w12, w13 of scripts/landmarks/stuyt-israelskade-brief.md):
 *  - red-brown brick on a dark plinth, two dark courses over the ground storey (2.95 and 3.25 m), a band of yellow headers
 *    laid in a zigzag under the eaves (12.0-12.5 m) and a deep white eaves box with rafter ends, red tiled roof with small
 *    white dormers with pitched tiled caps;
 *  - the portiek: two pairs of dark doors with transom lights (0.2-2.7 m) in a grey concrete surround that ends in two low
 *    gables (shoulders 3.0 m, peaks 3.5 m), and above each pair a column of upright oval stair lights (0.62 x 0.86 m, centres
 *    4.8, 7.9, 10.9 m) under a brick rowlock arch;
 *  - the living-room column: a 2.6 m three-light window on every storey (ground 0.45-2.6, then 3.9-5.7, 6.95-8.75, 10.0-11.75);
 *  - three-sided canted bays at the pand seams over ground, first and second storey, a balcony with a white rail on top;
 *  - the middle house (pand 0363100012087484) symmetric: a stack of concrete balconies on corbels over a round-arched gate,
 *    French doors behind, a 2.5 m window either side and a single portiek with ovals at each end, three dormers.
 * Not modelled: the rafter ends, the round vents, the house numbers and letterboxes, downpipes, awnings, the zigzag pattern of
 * the header band (drawn as a flat ochre band), the court sides (no public view: an inferred grid).
 */
const C = {brick: 'brick', dark: 'blue', concrete: 'concrete', frame: 'frame', door: 'dark', eaves: 'stone', zig: 'ochre', roof: 'red', rail: 'pink', arch: 'greyBrick'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.06, frame: C.frame, ...o});
/**
 * A front's storey style (m above the pavement). `kade`: the four-storey fronts under the tall tiled roof on the Jozef
 * Israëlskade and the Van Hilligaertstraat (crop w05-185 of stuyt-israelskade). `street`: the fronts on the Vincent van
 * Goghstraat between the two blocks, four lower storeys of two-light windows on a 2.2 m pitch with the stair risalits (crop
 * w07-5 of stuyt-israelskade-noord: ground windows 0.6-2.3 m, upper rows 3.5-5.1, 6.4-8.0, 9.3-10.8, courses 2.5 and 2.75 m,
 * header band 11.1-11.6 m under the eaves).
 */
export type Style = {name: 'kade' | 'street'; ground: [number, number]; upper: [number, number][]; ovals: number[]; courses: number[]; bands: [number, Col][]};
export const KADE_STYLE: Style = {name: 'kade', ground: [0.45, 2.6], upper: [[3.9, 5.7], [6.95, 8.75], [10.0, 11.75]], ovals: [4.8, 7.9, 10.9], courses: [2.95, 3.25], bands: [[12.0, C.brick], [12.5, C.zig], [99, C.brick]]};
export const STREET_STYLE: Style = {name: 'street', ground: [0.6, 2.3], upper: [[3.5, 5.1], [6.4, 8.0], [9.3, 10.8]], ovals: [4.4, 7.3, 10.1], courses: [2.5, 2.75], bands: [[11.1, C.brick], [11.6, C.zig], [99, C.brick]]};
// the style of the part being built (build() sets it; every front of a part shares it)
let ST: Style = KADE_STYLE;
let GROUND = ST.ground, UPPER = ST.upper, OVALS = ST.ovals, BANDS = ST.bands, COURSES = ST.courses;
const setStyle = (s: Style) => { ST = s; GROUND = s.ground; UPPER = s.upper; OVALS = s.ovals; BANDS = s.bands; COURSES = s.courses; };
const OVAL: [number, number] = [0.68, 0.92];
const DOOR: [number, number] = [0.2, 2.7], DOOR_W = 1.9, PORCH_W = 5.0;
const BAY_TOP = 9.65;
/** The two dark courses over the ground storey are strips 4 cm proud, not wall bands (a band cuts the wall into faces, and a
 * door on the 2.9 m ground face of a short house wall then has no host face of its size for the openings gate). */
const COURSE_H = 0.13;

const unit = (r: Run): P2 => [(r.b[0] - r.a[0]) / r.len, (r.b[1] - r.a[1]) / r.len];
const near = (p: P2, q: P2, tol = 0.15) => Math.hypot(p[0] - q[0], p[1] - q[1]) < tol;

/**
 * The canted bays: a front run of 1.2-1.9 m whose two neighbours are cheeks (normals 30-60 degrees off its own) meeting its
 * ends. Returns each bay's plan (cheek foot, front, cheek foot) for a prism; `bays` the front runs' indices.
 */
export function cantedBays(runs: Run[]): {ring: P2[]; front: number; cheeks: [number, number]}[] {
  const out: {ring: P2[]; front: number; cheeks: [number, number]}[] = [];
  runs.forEach((r, i) => {
    if (r.len < 1.2 || r.len > 1.9) return;
    const cheek = (j: number) => { const c = runs[j], d = c.n[0] * r.n[0] + c.n[1] * r.n[1]; return j !== i && c.len < 1.6 && d > 0.5 && d < 0.87; };
    // the cheeks run out from the wall to the front (a recess between two bays has them running in)
    const outw = (c: Run) => (c.b[0] - c.a[0]) * r.n[0] + (c.b[1] - c.a[1]) * r.n[1];
    const L = runs.findIndex((c, j) => cheek(j) && near(c.b, r.a) && outw(c) > 0.2), R = runs.findIndex((c, j) => cheek(j) && near(c.a, r.b) && outw(c) < -0.2);
    if (L < 0 || R < 0) return;
    out.push({ring: [runs[L].a, r.a, r.b, runs[R].b], front: i, cheeks: [L, R]});
  });
  return out;
}

/**
 * The portiek and living-room columns on a flat run between bays (lengths along the run): a run of 5.3 m or more carries one
 * portiek (5.0 m), centred when the run is under 7.5 m, else at the end of its longest piece, with a 2.6 m window column
 * centred in what is left when that is 2.9 m or more; a shorter run of 2.4 m or more carries window columns only.
 */
export function flatLayout(len: number, pieces: [number, number][]): {porch: number | null; cols: number[]} {
  if (len >= 5.3) {
    let c = len / 2;
    if (len >= 7.5) {
      const [p, q] = pieces.reduce((m, x) => (x[1] - x[0] > m[1] - m[0] ? x : m), pieces[0] ?? [0, len]);
      c = (p + q) / 2 < len / 2 ? 0.25 + PORCH_W / 2 : len - 0.25 - PORCH_W / 2;
    }
    const rest: [number, number] = c < len / 2 ? [c + PORCH_W / 2, len] : [0, c - PORCH_W / 2];
    return {porch: c, cols: rest[1] - rest[0] >= 2.9 ? [(rest[0] + rest[1]) / 2] : []};
  }
  if (len < 2.4) return {porch: null, cols: []};
  const n = Math.max(1, Math.floor(len / 3.2));
  return {porch: null, cols: Array.from({length: n}, (_, k) => (k + 0.5) * len / n)};
}

/**
 * The portiek and living-room column of each house along a front (positions on the front's axis). A house of 5.5-11 m has its
 * portiek (5.0 m, 0.25 m in from the seam) at one end and its living-room column at the other. Read off the kade front: the
 * canted bays stand in pairs at a seam, each bay its house's column, so the portiek takes the house's other end; a house
 * without a bay turns its portiek to a neighbour's portiek (the portieken stand back to back, as the bays do); failing both,
 * the houses alternate.
 */
export function pandModules(spans: {p: number; q: number; bay: number | null}[]): {porches: number[]; cols: number[]} {
  const hs = spans.filter(x => x.q - x.p >= 5.5 && x.q - x.p <= 11).sort((x, y) => x.p - y.p);
  const left: (boolean | null)[] = hs.map(x => (x.bay !== null ? x.bay > (x.p + x.q) / 2 : null));
  for (let pass = 0; pass < hs.length && left.includes(null); pass++) hs.forEach((x, k) => {
    if (left[k] !== null) return;
    const w = k > 0 && Math.abs(hs[k - 1].q - x.p) < 1.2 ? left[k - 1] : null, e = k + 1 < hs.length && Math.abs(hs[k + 1].p - x.q) < 1.2 ? left[k + 1] : null;
    // the west neighbour's portiek at its east end (left false) meets this house's west end; the east one's at its west end
    if (w === false) left[k] = true;
    else if (e === true) left[k] = false;
    else if (w === true || e === false) left[k] = w === true ? false : true;
  });
  const porches: number[] = [], cols: number[] = [];
  hs.forEach((x, k) => {
    const l = left[k] ?? k % 2 === 0;
    porches.push(l ? x.p + 0.25 + PORCH_W / 2 : x.q - 0.25 - PORCH_W / 2);
    if (x.bay === null) cols.push(l ? x.q - 1.6 : x.p + 1.6);
  });
  return {porches, cols};
}

/** The smallest slide (0.05 m steps, up to `max`) that puts a `w`-wide opening centred near `s` on one wall piece, 0.12 m
 * clear of its ends (an opening across a seam between two 3DBAG pieces falls outside one of them): the new centre, or null. */
export function fitOn(pieces: {p: number; q: number}[], s: number, w: number, max = 0.6): number | null {
  for (let step = 0; step * 0.05 <= max + 1e-9; step++) for (const x of step ? [s - step * 0.05, s + step * 0.05] : [s]) {
    if (pieces.some(pc => x - w / 2 >= pc.p + 0.12 && x + w / 2 <= pc.q - 0.12)) return x;
  }
  return null;
}

type Extra = (b: BuildingTools, F: FR) => void;
type Fit = (s: number, w: number) => number | null;
const put = (b: BuildingTools, F: FR, t: number, y: number, tris: Tri[], c: Col) =>
  addPolys(b, F.f, tris.map(tri => ({pts: tri.map(p => [t + p[0], y + p[1], p[2]] as [number, number, number])})), c);

/** An oval stair light: the hole (listed in `wins`), its round mask and frame ring, the rowlock arch over it. */
function oval(wins: Win[], extras: Extra[], s: number, y: number) {
  const [w, h] = OVAL;
  wins.push({s, w, y: [y - h / 2, y + h / 2], o: {depth: 0.2, frame: C.frame, edge: 0, back: 'glass'}});
  const r = roundLight({w, h, depth: 0.18, frame: 0.05, segments: 12});
  extras.push((b, F) => {
    put(b, F, s, y, r.front.map(t => t.map(p => [p[0], p[1], p[2] - 0.004]) as Tri), C.brick);
    put(b, F, s, y, r.reveal, C.brick);
    put(b, F, s, y, r.ring, C.frame);
    archBand(b, F.f, s, y - 0.05, w + 0.34, h / 2 + 0.22 + 0.05, 0.13, 0.045, C.arch, 0, 6);
  });
}

/** The portiek centred at c: two door pairs, the concrete surround with its two gables, the oval stair lights. */
function porch(wins: Win[], extras: Extra[], c0: number, fit: Fit, ovals = true) {
  // the whole portiek slides as one: both door pairs on one piece, else each pair on its own
  const c = fit(c0, PORCH_W - 0.3) ?? c0;
  for (const sg of [-1, 1]) {
    const s = fit(c + sg * (DOOR_W / 2 + 0.11), DOOR_W);
    if (s === null) continue;
    wins.push({s, w: DOOR_W, y: DOOR, o: {depth: 0.22, frame: C.frame, edge: 0.07, back: C.door, cols: 2, bar: 0.07, bars: [2.2 - DOOR[0]]}});
    if (ovals) for (const y of OVALS) oval(wins, extras, s, y);
  }
  extras.push((b, F) => {
    const h = PORCH_W / 2, top = DOOR[1];
    // piers either side and between the pairs, then the M-shaped head: shoulders 3.0 m, peaks 3.5 m over each pair
    for (const t of [c - h + 0.12, c, c + h - 0.12]) slab(b, F.f, t, 0, t === c ? 0.2 : 0.24, top, 0.08, C.concrete);
    poly(b, F.f, c, top, [[-h, 0], [h, 0], [h, 0.3], [h / 2, 0.8], [0, 0.3], [-h / 2, 0.8], [-h, 0.3]], 0.08, C.concrete);
  });
}

/** A living-room column at s: the 2.6 m three-light window on the ground floor and every upper storey. */
function column(wins: Win[], s0: number, fit: Fit, rowsUp = UPPER, w = 2.6): number | null {
  const s = w >= 0.6 ? fit(s0, w) : null;
  if (s === null) return null;
  const cols = w > 1.8 ? 3 : 2;
  wins.push({s, w, y: GROUND, o: WIN({cols})});
  for (const y of rowsUp) wins.push({s, w, y, o: WIN({cols, bars: [0.72 * (y[1] - y[0])]})});
  return s;
}

/** The middle house (15.7 m): portiek with ovals at each end, windows either side of a balcony stack over the gate. */
function middle(wins: Win[], extras: Extra[], L: number, fit: Fit) {
  const m = L / 2;
  for (const sg of [-1, 1]) {
    const e = m + sg * (m - 0.85);
    wins.push({s: e, w: 1.45, y: DOOR, o: {depth: 0.22, frame: C.frame, edge: 0.07, back: C.door, cols: 2, bar: 0.07, bars: [2.2 - DOOR[0]]}});
    for (const y of OVALS) oval(wins, extras, e, y);
    column(wins, m + sg * 3.75, fit, UPPER, 2.5);
  }
  // the gate under the balconies, the French doors behind them
  wins.push({s: m, w: 1.75, y: [0.05, 2.75], o: {depth: 0.3, frame: C.door, edge: 0, back: C.door}});
  for (const [y0, y1] of [[3.5, 5.75], [6.9, 8.8], [10.15, 11.8]] as const) wins.push({s: m, w: 1.6, y: [y0, y1], o: WIN({cols: 2, bars: [y1 - y0 - 0.45]})});
  extras.push((b, F) => {
    archBand(b, F.f, m, 1.85, 2.15, 1.07 + 0.05, 0.18, 0.04, C.arch, 0, 8);
    for (const y of [3.4, 6.8, 10.05]) {
      balcony(b, F, m - 1.1, 2.2, 0.85, y, {slab: C.concrete, rail: C.rail, slabT: 0.22, railH: 1.0, sides: true, barSpacing: 0.25});
      for (const sg of [-1, 1]) slab(b, F.f, m + sg * 0.95, y - 0.62, 0.18, 0.4, 0.7, C.concrete);
    }
  });
  return [m - 3.75, m, m + 3.75];
}

type Kind = 'flat' | 'bay' | 'cheek' | 'end' | 'tower';
function frontFor(tag: string, e: Run, kind: Kind, plan?: {porches: number[]; cols: number[]; balc?: [boolean, boolean]}): {F: Front; dormers: number[]} {
  const u = unit(e);
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.3).sort((x, y) => x.p - y.p);
  const wins: Win[] = [], extras: Extra[] = [];
  let dormers: number[] = [];
  const L = e.len, fit: Fit = (s, w) => fitOn(pieces, s, w);
  if (kind === 'bay' || kind === 'cheek') {
    const w = kind === 'bay' ? Math.min(1.15, L - 0.36) : Math.min(0.55, L - 0.4);
    const s = w >= 0.35 ? fit(L / 2, w) : null;
    if (s !== null) for (const y of [GROUND, UPPER[0], UPPER[1]]) wins.push({s, w, y, o: WIN({cols: kind === 'bay' ? 2 : 1})});
    extras.push((b, F) => {
      // the bay's flat roof edge and the balcony rail round it
      slab(b, F.f, L / 2, BAY_TOP - 0.18, L + 0.02, 0.28, 0.12, C.concrete); // 12 cm proud (the prism walls stand up to 4 cm off the front line), its top 10 cm over the cap
      ledgeStrip(b, F.f, L / 2, BAY_TOP + 0.92, L, 0.07, 0.05, C.rail, 0.02);
      ledgeStrip(b, F.f, L / 2, BAY_TOP + 0.1, L, 0.05, 0.05, C.rail, 0.02);
      const n = Math.max(2, Math.round(L / 0.3));
      for (let k = 0; k <= n; k++) slab(b, F.f, 0.04 + (L - 0.08) * k / n, BAY_TOP, 0.03, 0.95, 0.03, C.rail, 0.02);
    });
  } else if (kind === 'tower') {
    // the chamfered corner: the house door with a transom light, a pair of narrow lights on every storey above
    const s = fit(L / 2, 1.3);
    if (s !== null) {
      wins.push({s, w: 1.3, y: [0.2, 2.75], o: {depth: 0.24, frame: C.frame, edge: 0.08, back: C.door, bars: [2.2]}});
      for (const y of UPPER) for (const sg of [-1, 1]) wins.push({s: s + sg * 0.36, w: 0.5, y: [y[0] + 0.15, y[1] - 0.1], o: WIN({})});
    }
  } else if (kind === 'flat' && ST.name === 'street' && L >= 1.8 && L <= 3.0) {
    // the stair risalit: the house door in a concrete frame, small stair lights at the half landings, a lunette under the eaves
    const s = fit(L / 2, 1.0);
    if (s !== null) {
      wins.push({s, w: 1.0, y: [0.05, 2.4], o: {depth: 0.24, frame: C.frame, edge: 0.07, back: C.door, bars: [1.9]}});
      for (const y of [[4.2, 5.2], [7.1, 8.1]] as [number, number][]) wins.push({s, w: 0.6, y, o: WIN({})});
      wins.push({s, w: 0.9, y: [9.6, 10.3], o: WIN({cols: 2})});
      extras.push((b, F) => {
        for (const sg of [-1, 1]) slab(b, F.f, s + sg * 0.62, 0, 0.22, 2.55, 0.08, C.concrete);
        slab(b, F.f, s, 2.4, 1.46, 0.18, 0.08, C.concrete);
        // the lunette's white fan over the light, a grey rim
        poly(b, F.f, s, 10.32, Array.from({length: 9}, (_, k) => [0.47 * Math.cos(Math.PI * k / 8), 0.47 * Math.sin(Math.PI * k / 8)] as [number, number]), 0.04, C.eaves);
        archBand(b, F.f, s, 10.3, 1.12, 0.56, 0.08, 0.06, C.concrete, 0, 8);
      });
    }
  } else if (kind === 'end' && ST.name === 'street' && L >= 5.3) {
    // the short end walls on the Pienemanstraat: a portiek with oval stair lights over it, as on the kade (crops w20-95 of
    // stuyt-israelskade-noord and w21-95 of stuyt-hilligaert-zuid), the rest of the wall in two-light windows
    const c = L < 7.5 ? L / 2 : 0.25 + PORCH_W / 2;
    porch(wins, extras, c, fit);
    const rest: [number, number] = c < L / 2 ? [c + PORCH_W / 2, L] : [0, c - PORCH_W / 2], n = Math.floor((rest[1] - rest[0]) / 2.2);
    for (let k = 0; k < n; k++) {
      const s = fit(rest[0] + (k + 0.5) * (rest[1] - rest[0]) / n, 1.15);
      if (s === null) continue;
      for (const y of UPPER) wins.push({s, w: 1.15, y, o: WIN({cols: 2, bars: [0.72 * (y[1] - y[0])]})});
      wins.push({s, w: 1.15, y: GROUND, o: WIN({cols: 2})});
    }
  } else if (kind === 'flat' && ST.name === 'street') {
    // punched two-light windows on a 2.2 m pitch, three-light 2.1 m windows on the ground storey under every other one
    const n = Math.max(1, Math.round(L / 2.2));
    for (let k = 0; k < n; k++) {
      const s = fit((k + 0.5) * L / n, 1.15);
      if (s === null) continue;
      // the balcony stack beside a stair risalit (crops w19-185 and w03-185 of stuyt-hilligaert-zuid, w12-5 of
      // stuyt-israelskade-noord): French doors onto a concrete balcony with a white bar rail on the first and second storeys
      const balc = n >= 3 && ((k === 0 && plan?.balc?.[0]) || (k === n - 1 && plan?.balc?.[1]));
      UPPER.forEach((y, j) => {
        if (balc && j < 2) {
          const yb = y[0] - 0.45;
          wins.push({s, w: 1.0, y: [yb, y[1]], o: {...WIN({cols: 2, bars: [0.75 * (y[1] - yb)]}), back: C.door}});
          extras.push((b, F) => balcony(b, F, s - 0.8, 1.6, 0.7, yb, {slab: C.concrete, rail: C.rail, slabT: 0.16, railH: 1.0, sides: true, barSpacing: 0.12}));
        } else wins.push({s, w: 1.15, y, o: WIN({cols: 2, bars: [0.72 * (y[1] - y[0])]})});
      });
      wins.push({s, w: 1.15, y: GROUND, o: WIN({cols: 2})});
    }
    dormers = n >= 3 ? [L / 2] : [];
  } else if (kind === 'flat' && L >= 14) {
    dormers = middle(wins, extras, L, fit);
  } else if (kind === 'flat' && plan && (plan.porches.length || plan.cols.length) && L >= 2.4) {
    for (const c of plan.porches) porch(wins, extras, c, fit);
    dormers = plan.cols.map(c => column(wins, c, fit)).filter((c): c is number => c !== null);
  } else if (kind === 'flat') {
    const lay = flatLayout(L, pieces.map(pc => [pc.p, pc.q]));
    if (lay.porch !== null) porch(wins, extras, lay.porch, fit);
    dormers = lay.cols.map(s => column(wins, s, fit)).filter((s): s is number => s !== null);
  } else if (L >= 1.9) {
    // the end and return walls: two- and three-light windows on a 2.3 m pitch
    const n = Math.max(1, Math.floor(L / 2.3));
    for (let k = 0; k < n; k++) column(wins, (k + 0.5) * L / n, fit, UPPER, Math.min(1.4, L / n - 0.5));
  }
  const top = pieces.length ? Math.min(...pieces.map(pc => pc.h)) : 12.8;
  if (kind !== 'bay' && kind !== 'cheek') extras.push((b, F) => {
    // the deep white eaves box at the wall top
    longBand(b, F, 0.02, L - 0.02, top - 0.4, top + 0.04, 0.55, C.eaves);
  });
  // on the street fronts a run chains pands whose 3DBAG faces jog by a few cm and turn by a few tenths of a degree off the
  // run's chord (Vincent van Goghstraat x 81.9-93.7: faces 0.33 degree off, up to 3 cm ahead of the chord), so the courses
  // stand 9 cm off the chord there, not 4, or they sink into the face; not on the end walls, where the portiek's concrete head stands 9 cm out (audit:glb coplanar overlap, 2026-12-07)
  const out = ST.name === 'street' && !(kind === 'end' && L >= 5.3) ? 0.05 : 0;
  extras.push((b, F) => { for (const y of COURSES) ledgeStrip(b, F.f, L / 2, y, L, COURSE_H, 0.04 + out, C.dark); });
  const segs: Seg[] = [{s: [0, L], bands: kind === 'bay' || kind === 'cheek' ? [[99, C.brick]] : BANDS, wins}];
  return {F: {tag, a: e.a, b: e.b, n: e.n, ownEdge: kind !== 'bay' && kind !== 'cheek', segs, extra: (b, F) => extras.forEach(x => x(b, F))}, dormers};
}

/** The court sides (no public view, the sheds stand in front): a plain grid on four storeys. */
const court = (yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: [[0.6, 2.4] as [number, number], ...UPPER.map(([y]): [number, number] => [y, y + 1.5])].filter(y => y[1] < yt - 0.4).map(y => ({y, pitch: 3.2, w: 1.4, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});
/** The top storey behind a bay's balcony: French doors and a window. */
const overBay = (): Zone => ({bands: [[99, C.brick]], rows: [{y: UPPER[2], pitch: 1.5, w: 1.0, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 1}}]});

/** The street normal of a part: the normal with the longest total run length. */
export function streetNormal(runs: Run[]): P2 {
  const w = (e: Run) => runs.filter(o => o.n[0] * e.n[0] + o.n[1] * e.n[1] > 0.99).reduce((s, o) => s + o.len, 0);
  return runs.reduce((m, e) => (w(e) > m.w ? {n: e.n, w: w(e)} : m), {n: [0, 1] as P2, w: 0}).n;
}

/** A block's court: its centre (RD), the block's long-axis angle in the native x/z frame and the court's half extents. */
export type Court = {rd: P2; theta: number; hu: number; hv: number};
/** Whether a wall at (x, z) facing n looks into the court: the point 1.5 m out from it lies inside the court rectangle. */
export function looksIntoCourt(c: Court, anchorRD: number[], n: P2, x: number, z: number): boolean {
  const px = x + n[0] * 1.5 - (c.rd[0] - anchorRD[0]), pz = z + n[1] * 1.5 + (c.rd[1] - anchorRD[1]);
  const u = px * Math.cos(c.theta) + pz * Math.sin(c.theta), v = -px * Math.sin(c.theta) + pz * Math.cos(c.theta);
  return Math.abs(u) < c.hu && Math.abs(v) < c.hv;
}

/** Distance from (x, z) to a ring's outline. */
function toRing(r: number[][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz));
  }
  return best;
}
/** The other parts' pand rings in this part's frame (x east, z south from its anchor). */
function seamRings(raw: Shell, others: Shell[]): number[][][] {
  const a = (raw as unknown as {anchorRD: number[]}).anchorRD;
  return others.flatMap(o => {
    const b = (o as unknown as {anchorRD: number[]}).anchorRD, dx = b[0] - a[0], dz = -(b[1] - a[1]);
    return o.nativeRings.map(r => r.map(p => [p[0] + dx, p[1] + dz]));
  });
}

/**
 * Stub walls (under `maxLen` m in plan) within `maxDeg` of a long wall's direction (`minLong` m or more) turned onto it about
 * the end they share with a long wall (else their midpoints), every shell vertex at a moved plan point following (welds kept; a 0.16 m stub end moves a few millimetres). A 3DBAG
 * stub's centimetre of noise turns it ~1 degree off the street, and the openings gate clusters wall planes by (bearing, offset)
 * from the first triangle it meets: a skewed stub seeded the plane of the Vincent van Goghstraat front 65 m away and split it
 * into partial clusters, so its windows read as past the wall (stuyt-hilligaert-zuid, 2026-12-07). Pure.
 */
export function squareStubs(src: Shell, maxLen = 0.5, maxDeg = 3, minLong = 3): Shell {
  type Pt = number[];
  const span = (r: Pt[]) => {
    let fa = r[0], fb = r[0], fl = 0;
    for (const u of r) for (const v of r) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > fl) { fl = l; fa = u; fb = v; } }
    return {fa, fb, fl};
  };
  const walls = src.surfaces.filter(x => x.type === 'WallSurface').map(x => span(x.rings[0] as Pt[]));
  const key = (x: number, z: number) => `${x.toFixed(6)},${z.toFixed(6)}`;
  let wi = 0;
  const wallIndex = src.surfaces.map(x => (x.type === 'WallSurface' ? wi++ : -1));
  const dirs = walls.filter(w => w.fl >= minLong).map(w => Math.atan2(w.fb[2] - w.fa[2], w.fb[0] - w.fa[0]));
  const longKeys = new Set(src.surfaces.filter((x, i) => x.type === 'WallSurface' && walls[wallIndex[i]]?.fl >= minLong).flatMap(x => x.rings[0].map(p => key(p[0], p[2]))));
  const moved = new Map<string, [number, number]>();
  for (const w of walls) {
    if (w.fl >= maxLen || w.fl < 0.02) continue;
    const a = Math.atan2(w.fb[2] - w.fa[2], w.fb[0] - w.fa[0]);
    let best: number | null = null, bestD = maxDeg * Math.PI / 180;
    for (const d of dirs) {
      let diff = Math.abs(((a - d) % Math.PI + Math.PI) % Math.PI);
      diff = Math.min(diff, Math.PI - diff);
      if (diff > 1e-9 && diff <= bestD) { bestD = diff; best = d; }
    }
    if (best === null) continue;
    // the pivot: an end the stub shares with a long wall (that wall stays put), else its midpoint
    const pin = [w.fa, w.fb].find(p => longKeys.has(key(p[0], p[2])));
    const mx = pin ? pin[0] : (w.fa[0] + w.fb[0]) / 2, mz = pin ? pin[2] : (w.fa[2] + w.fb[2]) / 2, u0 = [Math.cos(a), Math.sin(a)];
    let u1 = [Math.cos(best), Math.sin(best)];
    if (u0[0] * u1[0] + u0[1] * u1[1] < 0) u1 = [-u1[0], -u1[1]];
    for (const p of [w.fa, w.fb]) {
      const k = key(p[0], p[2]);
      if (moved.has(k)) continue;
      const t = (p[0] - mx) * u0[0] + (p[2] - mz) * u0[1];
      moved.set(k, [mx + t * u1[0], mz + t * u1[1]]);
    }
  }
  if (!moved.size) return src;
  const surfaces = src.surfaces.map(x => ({...x, rings: x.rings.map(r => r.map(p => { const m = moved.get(key(p[0], p[2])); return m ? [m[0], p[1], m[1]] : p; }))}));
  return {...src, surfaces} as Shell;
}

/**
 * Walls left plain (native x, z of the wall's centre, this part's frame) because the openings gate cannot host their openings:
 *  - noord: the 17.6 m court wall behind 0363100012087484 (rows at x 63.3 and 69.9). A 0.12 m 3DBAG stub 50 m west (x 16.7), a
 *    degree off the block, seeds the wall plane the gate clusters it into, and squaring the stub (squareStubs) does not survive
 *    the export's 16-bit positions (2 mm over 0.12 m). The court is not seen from the streets.
 *  - zuid: the stair risalit at x 95.2 on the Vincent van Goghstraat. Its 3DBAG face is warped 0.7 degree, so the gate splits it
 *    into two planes and reads its door and stair lights as past the wall. The neighbouring risalits keep theirs.
 */
const PLAIN_HOLDOUTS: Record<'noord' | 'zuid', [number, number][]> = {noord: [[65.8, -7.6]], zuid: [[95.15, 30.55]]};

function build(b: BuildingTools, raw: Shell, court0: Court, others: Shell[], style: Style = KADE_STYLE) {
  setStyle(style);
  let src = style.name === 'street' ? squareStubs(healShell(raw)) : healShell(raw);
  const anchorRD = (raw as unknown as {anchorRD: number[]}).anchorRD;
  // walls against another part of the block (each part stands closed on its own) and walls looking into the court
  const seams = seamRings(raw, others);
  const onSeam = (x: number, z: number) => seams.some(r => toRing(r, x, z) < 0.35);
  const faces = (n: P2, x: number, z: number) => looksIntoCourt(court0, anchorRD, n, x, z) || onSeam(x, z);
  // a run is a back or seam run when its middle looks into the court or most of it lies on another part's outline (a long run
  // along a seam can have its middle just off it, past a step in the other part's wall)
  const back = (e: Run) => faces(e.n, (e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2) ||
    [0.1, 0.3, 0.5, 0.7, 0.9].filter(t => onSeam(e.a[0] + t * (e.b[0] - e.a[0]), e.a[1] + t * (e.b[1] - e.a[1]))).length >= 3;
  // the canted bays end at the second floor (a balcony on top): their 3DBAG prisms (11.9 m, the rail read as wall) cut down
  const bays0 = cantedBays(outerRuns(src).filter(e => !back(e)));
  const prisms: Prism[] = bays0.map(bay => ({ring: bay.ring.map(p => [p[0], p[1]] as [number, number]), top: BAY_TOP}));
  src = {...src, surfaces: replaceWithPrisms(src.surfaces as never, prisms) as never};
  const runs = outerRuns(src).filter(e => e.len >= 0.6 && !back(e));
  const bays = cantedBays(runs), bayFront = new Set(bays.map(x => x.front)), cheeks = new Set(bays.flatMap(x => x.cheeks));
  const main = streetNormal(runs);
  const holdouts = raw === KADE_N ? PLAIN_HOLDOUTS.noord : raw === HIL_Z ? PLAIN_HOLDOUTS.zuid : [];
  const plainHoldout = (x: number, z: number) => holdouts.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 2);
  const kindOf = (e: Run, i: number): Kind => {
    const d = e.n[0] * main[0] + e.n[1] * main[1];
    return bayFront.has(i) ? 'bay' : cheeks.has(i) ? 'cheek' : d > 0.99 ? 'flat' : d > 0.5 && d < 0.87 && e.len >= 2.4 ? 'tower' : 'end';
  };
  const order = runs.map((e, i) => ({e, i, k: kindOf(e, i)})).sort((x, y) => (x.k === 'bay' || x.k === 'cheek' || x.k === 'tower' ? 0 : 1) - (y.k === 'bay' || y.k === 'cheek' || y.k === 'tower' ? 0 : 1));
  // the houses along the street front, on the front's axis t
  const t: P2 = [-main[1], main[0]], g = (p: P2) => p[0] * t[0] + p[1] * t[1], dn = (p: P2) => p[0] * main[0] + p[1] * main[1];
  const flats = order.filter(x => x.k === 'flat');
  const spans = (src.nativeRings as number[][][]).flatMap(r => {
    const onFront = flats.some(({e}) => r.some(v => Math.abs(dn(v as P2) - dn(e.a)) < 1.0 && g(v as P2) > Math.min(g(e.a), g(e.b)) - 0.5 && g(v as P2) < Math.max(g(e.a), g(e.b)) + 0.5));
    if (!onFront) return [];
    const gs = r.map(v => g(v as P2)), p = Math.min(...gs), q = Math.max(...gs);
    const bay = bays.map(x => (g(runs[x.front].a) + g(runs[x.front].b)) / 2).find(c => c > p && c < q) ?? null;
    return [{p, q, bay}];
  });
  const mods = pandModules(spans);
  const planFor = (e: Run) => {
    const sg = Math.sign(unit(e)[0] * t[0] + unit(e)[1] * t[1]) || 1, g0 = g(e.a), loc = (x: number) => (x - g0) * sg;
    const inRun = (x: number, w: number) => loc(x) - w / 2 > -0.3 && loc(x) + w / 2 < e.len + 0.3;
    return {porches: mods.porches.filter(x => inRun(x, PORCH_W - 0.6)).map(loc), cols: mods.cols.filter(x => inRun(x, 2.0)).map(loc)};
  };
  // street style: which ends of a flat run meet a stair risalit (a 1.8-3.0 m flat run facing the same way; most measure 2.93 m)
  const risalits = ST.name === 'street' ? runs.filter((r, i) => kindOf(r, i) === 'flat' && r.len >= 1.8 && r.len <= 3.0) : [];
  const meets = (p: P2, e: Run) => risalits.some(r => r !== e && r.n[0] * e.n[0] + r.n[1] * e.n[1] > 0.9 && Math.min(Math.hypot(r.a[0] - p[0], r.a[1] - p[1]), Math.hypot(r.b[0] - p[0], r.b[1] - p[1])) < 0.8);
  const streetPlan = (e: Run) => ({porches: [], cols: [], balc: [meets(e.a, e), meets(e.b, e)] as [boolean, boolean]});
  const made = order.filter(({e}) => !plainHoldout((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)).map(({e, i, k}) => frontFor(`s${i + 1}`, e, k, ST.name === 'street' && k === 'flat' ? streetPlan(e) : k === 'flat' && e.len < 14 ? planFor(e) : undefined));
  const fronts = made.map(m => m.F);
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    zoned: w => (onSeam(w.cx, w.cz) ? null : w.yb > BAY_TOP - 0.3 && w.yt - w.yb > 1.5 && !faces(w.n, w.cx, w.cz) ? overBay() : faces(w.n, w.cx, w.cz) && w.yt - w.yb > 5 && w.len > 2.2 ? court(w.yt) : null),
    plain: w => w.yt - w.yb < 2 || w.len < 1.8 || onSeam(w.cx, w.cz) || plainHoldout(w.cx, w.cz),
  });
  // dormers over the living-room columns, on the roof slope behind the eaves
  made.forEach(({F, dormers}) => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    const FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
    for (const s of dormers) dormer(b, FR, src as never, s, ST.name === 'street' ? 11.8 : 12.6, {...PALETTE, white: C.eaves, roof: C.roof, glass: 'glass'}, {hw: 0.7, back: -0.6});
  });
}

/** The two courts' centres (RD), from the merged footprints of all the members of objects 10725 and 10726. */
// the courts, from the parts' back walls (1.5 m out): block A's run from the kade houses' backs (v 5-9) to the Vincent van
// Goghstraat houses' backs (v -14.6 to -13.1), clear of both streets (v 20.6 and -24.9)
const HOF_A: Court = {rd: [121127.31, 484654.68], theta: 5.36 * Math.PI / 180, hu: 60, hv: 14.3};

// block B's from the Van Hilligaertstraat houses' backs (v -9.8 to -6.6) to the Vincent van Goghstraat houses' (10.5-13.3)
const HOF_B: Court = {rd: [121136.64, 484712.50], theta: 5.38 * Math.PI / 180, hu: 60, hv: 12.25};
const KADE = kadeSource as unknown as Shell, KADE_N = kadeNoordSource as unknown as Shell;
const HIL_Z = hilZuidSource as unknown as Shell, HIL_N = hilNoordSource as unknown as Shell;

export const buildStuytIsraelskade = (_w: number, _d: number, b: BuildingTools) => build(b, KADE, HOF_A, [KADE_N]);
export const buildStuytIsraelskadeNoord = (_w: number, _d: number, b: BuildingTools) => build(b, KADE_N, HOF_A, [KADE], STREET_STYLE);
export const buildStuytHilligaertZuid = (_w: number, _d: number, b: BuildingTools) => build(b, HIL_Z, HOF_B, [HIL_N], STREET_STYLE);
export const buildStuytHilligaertNoord = (_w: number, _d: number, b: BuildingTools) => build(b, HIL_N, HOF_B, [HIL_Z]);
