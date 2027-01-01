/**
 * St. Antoniusschool, Lastageweg 50, Amsterdam-Centrum:
 * primary school of 1988 on the corner of Rechtboomssloot and Lastageweg (BAG pand 0363100012171760).
 *
 * Plan frame `P(u, v)` (`lastageweg-50-frame.ts`):
 * - `u` runs 0..29.38 m along the canal front (Rechtboomssloot) from its west end (`u = 0.06`) to the corner (`u = 27.17`)
 *   and across to the square front (`u = 29.36..29.32`).
 * - `v` runs 0..29.46 m inward from the canal front (`v = 0.09`) along the square front (`v = 2.29..29.40`) and garden side.
 * - Canal street level is `y = 0`; the square on the east side lies at `y = 0.65`. All grounded walls and columns run down to
 *   `y = -0.46..-0.48` (never below `y = -0.48`).
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South-west / canal front (Rechtboomssloot, `v = 0.09, u = 0.06..27.17`), read from `rect/canal-2023.jpg`,
 *    `rect/canal-2019.jpg`, `rect/canal-sun.jpg`, `rect/canal-left-near.jpg`, `rect/canal-right-near.jpg`,
 *    `photos/canal-1.jpg`, `photos/canal-2.jpg` and `photos/canal-3.jpg`:
 *    - Thirteen bays between proud grey precast `concrete` posts (major fin-capped posts at `u = 0.16, 7.40, 10.10, 17.20,
 *      19.96, 27.09`; intermediate posts with floor joints and eaves brackets at `u = 2.66, 5.04, 8.75, 12.46, 14.83, 18.58,
 *      22.36, 24.74`):
 *      - West 3-storey classroom unit (`u = 0.06..7.40`, roof edge `y = 12.08`): low brown-grey `brick` foot (`y <= 0.48`)
 *        with `concrete` sill (`0.48..0.56`) and three wide 4-column window bays (`u = 0.44..2.52`, `2.80..4.90`, `5.18..7.22`)
 *        on ground (`y = 0.56..4.02`, low bottom transom at `y = 1.08`), 1st (`y = 4.96..7.86`) and 2nd (`y = 8.80..11.62`)
 *        storeys; outer columns (`0` and `3`) carry a mid-transom and dark `red` inner opening frames while middle columns
 *        (`1` and `2`) run as tall uninterrupted fixed `glass` panes.
 *      - Canal stair/hall bay pair (`u = 7.40..10.10`, roof edge `y = 12.08`): stepped-up `brick` foot (`y <= 0.94`) with
 *        `concrete` sill (`0.94..1.05`) and two mirrored narrow 2-column bays (`u = 7.58..8.63`, `8.87..9.92`) without the low
 *        ground transom row (`y = 1.05..4.02`, `4.96..7.86`, `8.80..11.62`), outer column split with `red` inner frames.
 *      - Middle 3-storey classroom unit (`u = 10.10..17.20`, roof edge `y = 12.08`): low `brick` foot (`y <= 0.48`) and three
 *        wide 4-column classroom bays (`u = 10.28..12.32`, `12.60..14.69`, `14.97..17.02`) matching the west classroom unit.
 *      - Lower 2-storey link (`u = 17.20..19.96`, roof edge `y = 8.40`): stepped-up `brick` foot (`y <= 0.94`, sill `1.05`)
 *        and two mirrored narrow 2-column bays (`u = 17.38..18.46`, `18.70..19.78`) on ground (`1.05..4.02`) and 1st
 *        (`4.96..7.86`) storeys, with set-back roof hut behind (`v = 3.85..5.45, y = 8.28..9.64`) carrying a `red`-framed
 *        window at `u = 18.26..18.90, y = 8.48..9.40`.
 *      - Corner 2-storey tall hall (`u = 19.96..27.17`, roof edge `y = 9.04`): low `brick` foot (`y <= 0.48`) and three wide
 *        3-column bays (`u = 20.14..22.22`, `22.50..24.60`, `24.88..26.93`); ground floor (`y = 0.56..4.02`) has low transom
 *        at `y = 1.08` and `red` inner frames in outer columns; tall upper hall floor (`y = 4.96..8.48`) has top transom at
 *        `y = 7.72` across all 3 columns, low bar at `y = 5.58` in the clear middle column, and `red` inner frames in outer
 *        columns; `ST. ANTONIUS / SCHOOL` sign and emblem on the `y = 4.14..4.96` concrete band of the middle bay (`u = 22.7..24.4`).
 *    - Continuous `concrete` spandrel bands (`y = 4.12..4.96` and `7.96..8.80`), `copper` window head drip profiles, double
 *      thin `copper` safety rails inside all 1st- and 2nd-floor window openings, and projecting `copper` + `concrete` roof edges.
 *
 * 2. Slanted south corner wall (`(27.17, 0.09) -> (29.36, 2.29)`, `3.10 m` wide, roof edge `y = 9.04`), read from
 *    `rect/corner.jpg`, `photos/corner.jpg` and `photos/corner-far.jpg`:
 *    - Central `concrete` post (`t = 1.44..1.66`) between bevelled corner columns, framing two mirrored 2-column bays
 *      (`t = 0.28..1.42` and `1.68..2.82`) above a `brick` foot (`y <= 0.54`, sill `0.62`): ground windows `y = 0.62..4.02`
 *      (low transom `y = 1.12`, outer columns split with `red` inner frames) and tall upper hall windows `y = 4.96..8.48`
 *      (top transom `y = 7.72`, inner clear columns split at `y = 5.58`, outer columns split at `y = 6.32` with `red` inner
 *      frames); school emblem, `ST. ANTONIUS / SCHOOL` lettering and small white plaque on the `y = 4.12..4.96` concrete band.
 *
 * 3. South-east / square front (Lastageweg, `u = 29.36..29.32, v = 2.29..29.40`, `t = v - 2.29`, square ground at `y = 0.65`),
 *    read from `rect/south-east.jpg`, `rect/south-east-far.jpg`, `photos/square-1.jpg`, `photos/square-2.jpg` and `photos/corner.jpg`:
 *    - Corner 2-storey tall hall (`t = 0.00..6.80`, `v = 2.29..9.09`, roof edge `y = 9.04`): three wide 3-column bays
 *      (`t = 0.28..2.16`, `2.42..4.40`, `4.66..6.62`) matching the canal corner hall (`y = 0.72..4.02` and `4.96..8.48`), with
 *      street-name plaque at `t = 1.72..2.12, y = 4.74..4.90`.
 *    - Entrance and stair bay pair (`t = 6.80..9.72`, `v = 9.09..12.01`, roof edge `y = 12.08`, no sunscreens): proud
 *      `concrete` portal frame with 45-degree cut-off upper corners (`t = 7.08..9.44, y = 0.65..3.38`) enclosing a deep
 *      vestibule (`0.72 m` deep, `dark` interior on right) and chamfered `red` glazed entrance door on left (`t = 7.24..8.28`),
 *      four small `white`-framed clerestory lights (`y = 3.48..3.98`) and tiny `red` alarm box above, and two mirrored narrow
 *      2-column bays (`t = 7.00..8.15`, `8.37..9.52`) on 1st (`4.96..7.86`) and 2nd (`8.80..11.62`) storeys.
 *    - South-middle 3-storey classroom unit (`t = 9.72..16.86`, `v = 12.01..19.15`, roof edge `y = 12.08`): three wide
 *      3-column classroom bays (`t = 9.90..12.00`, `12.26..14.36`, `14.62..16.68`; outer columns split with `red` inner frames,
 *      wide central column uninterrupted clear `glass`); grey `copper` sunscreens (5.5 cm thick vertical drop `y = 10.52..11.62`
 *      plus 5.2 cm outward-tilted markies flap `y = 10.02..10.52` on side arms) across the 2nd storey.
 *    - North-middle stair bay pair (`t = 16.86..19.70`, `v = 19.15..21.99`, roof edge `y = 12.08`): raised plinth (`y <= 0.90`),
 *      two mirrored narrow 2-column bays (`t = 17.04..18.17`, `18.39..19.52`), rainwater pipe beside the central post, and
 *      2nd-storey grey `copper` sunscreens.
 *    - North-east 3-storey classroom unit (`t = 19.70..27.11`, `v = 21.99..29.40`, roof edge `y = 12.08`): three wide 3-column
 *      classroom bays (`t = 19.88..21.98`, `22.24..24.34`, `24.60..26.72`) with 2nd-storey grey `copper` sunscreens.
 *
 * 4. West end wall (`u = 0.06, v = 0.09..7.35`, height `y = 12.08`), read from `photos/west-end.jpg` and `photos/canal-1.jpg`:
 *    - Plain brown-grey `brick` wall without windows between the west `concrete` corner columns, topped by a `copper` coping.
 *    - East step-up gable wall of the canal 3-storey wing (`u = 17.20, y = 8.28..12.08`) and south step-up wall of the square
 *      3-storey wing (`v = 9.09, y = 8.92..12.08`): plain brown-grey `brick` above the lower roofs, read from
 *      `rect/canal-right-near.jpg`, `photos/canal-3.jpg`, `photos/corner.jpg` and `photos/square-1.jpg`.
 *
 * 5. North-east end wall (`v = 29.46, u = 22.09..29.32`, height `y = 12.08`), read from panorama
 *    TMX7316010203-002863_pano_0001_000006 (2022): plain brown-grey `brick` in two fields around a `concrete` middle post, with a
 *    picture in orange and dark brick (a city gate over a walking pig) low in the northern field.
 *
 * 6. Inner garden (north) walls (`(22.09, 29.46)` around Garden Tower 2, the `y = 11.52` central inner angle and Garden Tower 1
 *    to `(0.05, 7.35)`): no photo — kept simple in the building's `concrete` post-and-band frame, `brick` foot, `white` window
 *    frames and `copper` roof edge, following the exact BAG outline and `FACTS.md` laser heights.
 *
 * 7. Roofs, five raised glass-and-metal skylight blocks and two white rooftop boxes, read from `FACTS.md` laser survey,
 *    `aerial-north-up.jpg`, `rect/canal-2019.jpg`, `rect/canal-2023.jpg`, `photos/canal-3.jpg` and `photos/corner.jpg`:
 *    - Closed `slate` roof slabs inset 30 cm inside outer walls across all six roof levels (`11.96`, `8.28`, `9.60`, `10.78`,
 *      `8.92`, `11.42`) with `copper`/`concrete` perimeter copings and step walls sealing every level change.
 *    - Five raised bevelled `glass`-and-`copper` skylight roof blocks (`y = 12.85` over the four 3-storey classroom units;
 *      6-sided `y = 9.82` block following the slanted corner over the 2-storey corner hall) with sloped `copper` ribs, inset
 *      `slate` flat tops and recessed `dark` interior cores.
 *    - Two `white` rooftop boxes (`y = 11.96..13.42`) in the garden tower angles near `(8.9, 9.8)` and `(19.7, 20.8)` with
 *      connecting `white` rooftop bridges (`y = 12.66`) and small cylindrical vent domes.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './lastageweg-50-frame';
import {slabWall, solid} from './shell-front-kit';

// Allowed palette colours from FACTS.md
const CONCRETE: Col = 'concrete';
const BRICK: Col = 'brick';
const WHITE: Col = 'white';
const RED: Col = 'red';
const OCHRE: Col = 'ochre';
const METAL: Col = 'copper';
const ROOF: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT_POST = -0.48;
const FOOT_WALL = -0.46;
const REVEAL_BEHIND_GLASS = 0.006;
const WIN_DEPTH = 0.15;

// Key storey and roof heights (metres, y = 0 at canal street level)
const Y_GF_HEAD = 4.02;
const Y_BAND1_BOT = 4.12;
const Y_FF_SILL = 4.96;
const Y_FF_HEAD = 7.86;
const Y_HALL_HEAD = 8.48;
const Y_BAND2_BOT = 7.96;
const Y_SF_SILL = 8.80;
const Y_SF_HEAD = 11.62;

const Y3_WALL = 11.90;
const Y3_EDGE = 12.08;
const Y3_DECK = 11.96;

const Y2_WALL = 8.86;
const Y2_EDGE = 9.04;
const Y2_DECK = 8.92;

const YLINK_WALL = 8.24;
const YLINK_EDGE = 8.40;
const YLINK_DECK = 8.28;

const YMID_WALL = 11.36;
const YMID_EDGE = 11.52;
const YMID_DECK = 11.42;

type P3 = [number, number, number];

export function buildLastageweg50(b: BuildingTools) {
  buildPerimeterColumns(b);
  buildCanalFront(b);
  buildSlantedCornerFront(b);
  buildSquareFront(b);
  buildEndAndGardenWalls(b);
  buildRoofsAndStepWalls(b);
  buildSkylightsAndRooftopBoxes(b);
}

// ---------------------------------------------------------------------------------------------------------------
// Shared geometry, wall, window, post and roof helpers

/** Closed 0.35 m inward slab wall with openings cut 6 mm deeper than the glass plane. */
function cutSlabWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = WIN_DEPTH) {
  slabWall(f, ring, holes, c, depth + REVEAL_BEHIND_GLASS);
}

/** Watertight closed cylinder (both end caps included) on a `Front`. */
function closedCylinder(f: Front, t: number, o: number, y0: number, y1: number, r: number, c: Col, seg = 10) {
  f.put(new T.CylinderGeometry(r, r, y1 - y0, seg, 1, false).translate(t, (y0 + y1) / 2, o), c);
}

/**
 * Watertight 32-triangle mitered rectangular frame inside `[t0..t1, y0..y1]` with bar width `w`,
 * extruded from `z0` to `z1` (`(z1 - z0) < w` so every frame is shallower than it is wide).
 */
function closedFrame32(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  w: number,
  z0: number,
  z1: number,
  c: Col,
) {
  const A: P2[] = [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
  const B: P2[] = [[t0 + w, y0 + w], [t1 - w, y0 + w], [t1 - w, y1 - w], [t0 + w, y1 - w]];
  const tris: P3[] = [];
  const q = (p0: P3, p1: P3, p2: P3, p3: P3) => tris.push(p0, p1, p2, p0, p2, p3);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [ai, aj, bi, bj] = [A[i], A[j], B[i], B[j]];
    q([ai[0], ai[1], z1], [aj[0], aj[1], z1], [bj[0], bj[1], z1], [bi[0], bi[1], z1]); // front (+o)
    q([bi[0], bi[1], z0], [bj[0], bj[1], z0], [aj[0], aj[1], z0], [ai[0], ai[1], z0]); // back (-o)
    q([ai[0], ai[1], z1], [ai[0], ai[1], z0], [aj[0], aj[1], z0], [aj[0], aj[1], z1]); // outer rim
    q([bj[0], bj[1], z1], [bj[0], bj[1], z0], [bi[0], bi[1], z0], [bi[0], bi[1], z1]); // inner rim
  }
  f.tris(tris, c);
}

/** Offsets each edge `i` of a counter-clockwise `(u, v)` polygon inward by `d[i]` metres (`d[i] < 0` expands outward). */
function insetEdgesUV(ring: readonly P2[], d: readonly number[]): P2[] {
  const n = ring.length;
  const tangents: P2[] = [];
  const inwards: P2[] = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % n];
    const du = q[0] - p[0];
    const dv = q[1] - p[1];
    const len = Math.hypot(du, dv);
    tangents.push([du / len, dv / len]);
    inwards.push([-dv / len, du / len]);
  }
  return ring.map((curr, i) => {
    const prev = (i + n - 1) % n;
    const dPrev = d[prev];
    const dCurr = d[i];
    const tPrev = tangents[prev];
    const mPrev = inwards[prev];
    const mCurr = inwards[i];
    const denom = tPrev[0] * mCurr[0] + tPrev[1] * mCurr[1];
    const dotM = mPrev[0] * mCurr[0] + mPrev[1] * mCurr[1];
    const s = Math.abs(denom) > 1e-4 ? (dCurr - dPrev * dotM) / denom : 0;
    return [curr[0] + dPrev * mPrev[0] + s * tPrev[0], curr[1] + dPrev * mPrev[1] + s * tPrev[1]];
  });
}

/** Offsets a counter-clockwise `(u, v)` polygon uniformly inward by `d` metres (`d < 0` expands outward). */
function insetUV(ring: readonly P2[], d: number): P2[] {
  return insetEdgesUV(ring, ring.map(() => d));
}

/** Extrudes an open polyline of counter-clockwise `(u, v)` edges into a mitered coping strip with closed ends. */
function planStripPrism(
  b: BuildingTools,
  uvPath: readonly P2[],
  outOff: number,
  inOff: number,
  y0: number,
  y1: number,
  c: Col,
) {
  const m = uvPath.length;
  const tangents: P2[] = [];
  const inwards: P2[] = [];
  for (let i = 0; i + 1 < m; i++) {
    const du = uvPath[i + 1][0] - uvPath[i][0];
    const dv = uvPath[i + 1][1] - uvPath[i][1];
    const len = Math.hypot(du, dv);
    tangents.push([du / len, dv / len]);
    inwards.push([-dv / len, du / len]);
  }
  const shiftLine = (idx: number, d: number): P2 => {
    if (idx === 0) return [uvPath[0][0] + d * inwards[0][0], uvPath[0][1] + d * inwards[0][1]];
    if (idx === m - 1) return [uvPath[m - 1][0] + d * inwards[m - 2][0], uvPath[m - 1][1] + d * inwards[m - 2][1]];
    const tPrev = tangents[idx - 1];
    const mPrev = inwards[idx - 1];
    const mCurr = inwards[idx];
    const denom = tPrev[0] * mCurr[0] + tPrev[1] * mCurr[1];
    const dotM = mPrev[0] * mCurr[0] + mPrev[1] * mCurr[1];
    const s = Math.abs(denom) > 1e-4 ? (d * (1 - dotM)) / denom : 0;
    return [uvPath[idx][0] + d * mPrev[0] + s * tPrev[0], uvPath[idx][1] + d * mPrev[1] + s * tPrev[1]];
  };
  const outerPts = uvPath.map((_, i) => shiftLine(i, -outOff));
  const innerPts = uvPath.map((_, i) => shiftLine(i, inOff));
  const stripRing: P2[] = [...outerPts, ...[...innerPts].reverse()];
  planPrism(b, stripRing, y0, y1, c);
}

/** Extrudes a counter-clockwise `(u, v)` polygon into a watertight solid from `y0` to `y1`. */
function planPrism(b: BuildingTools, uvRing: readonly P2[], y0: number, y1: number, c: Col) {
  const worldRing = uvRing.map(p => P(p[0], p[1]));
  deck(b, worldRing, y1, c);

  // Bottom cap facing strictly downward (-y)
  const pts2 = worldRing.map(p => new T.Vector2(p[0], p[1]));
  const botTris: P3[] = T.ShapeUtils.triangulateShape(pts2, []).flatMap(k => {
    const [p, q, r] = k.map(i => worldRing[i]);
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    return (up ? [p, r, q] : [p, q, r]).map(v => [v[0], y0, v[1]] as P3);
  });
  const bg = new T.BufferGeometry();
  bg.setAttribute('position', new T.Float32BufferAttribute(botTris.flat(), 3));
  bg.computeVertexNormals();
  b.add(bg, c);

  // Vertical outward side quads
  for (let i = 0; i < uvRing.length; i++) {
    const a = worldRing[i];
    const e = worldRing[(i + 1) % uvRing.length];
    const f = new Front(b, a, e);
    f.patch(0, f.len, y0, y1, 0, c);
  }
}

/** Extrudes a counter-clockwise `(u, v)` ring with a concentric `(u, v)` hole into a watertight collar prism. */
function planRingPrism(
  b: BuildingTools,
  outerUV: readonly P2[],
  innerUV: readonly P2[],
  y0: number,
  y1: number,
  c: Col,
) {
  const n = outerUV.length;
  const outW = outerUV.map(p => P(p[0], p[1]));
  const inW = innerUV.map(p => P(p[0], p[1]));
  const anchor = new Front(b, [0, 0], [1, 0]);
  const capTris: P3[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [oa, ob, ia, ib] = [outW[i], outW[j], inW[i], inW[j]];
    // Top quad (+y) and bottom quad (-y)
    const ny = (ob[1] - oa[1]) * (ib[0] - oa[0]) - (ob[0] - oa[0]) * (ib[1] - oa[1]);
    if (ny >= 0) {
      capTris.push([oa[0], y1, oa[1]], [ob[0], y1, ob[1]], [ib[0], y1, ib[1]]);
      capTris.push([oa[0], y1, oa[1]], [ib[0], y1, ib[1]], [ia[0], y1, ia[1]]);
      capTris.push([oa[0], y0, oa[1]], [ib[0], y0, ib[1]], [ob[0], y0, ob[1]]);
      capTris.push([oa[0], y0, oa[1]], [ia[0], y0, ia[1]], [ib[0], y0, ib[1]]);
    } else {
      capTris.push([oa[0], y1, oa[1]], [ib[0], y1, ib[1]], [ob[0], y1, ob[1]]);
      capTris.push([oa[0], y1, oa[1]], [ia[0], y1, ia[1]], [ib[0], y1, ib[1]]);
      capTris.push([oa[0], y0, oa[1]], [ob[0], y0, ob[1]], [ib[0], y0, ib[1]]);
      capTris.push([oa[0], y0, oa[1]], [ib[0], y0, ib[1]], [ia[0], y0, ia[1]]);
    }
    const fo = new Front(b, oa, ob);
    fo.patch(0, fo.len, y0, y1, 0, c);
    const fi = new Front(b, ib, ia);
    fi.patch(0, fi.len, y0, y1, 0, c);
  }
  anchor.tris(capTris, c);
}

interface ColumnZone {
  /** Top height of this pane zone (omitted on the topmost zone, which runs to `inT`). */
  yTop?: number;
  /** Whether this pane carries an inner dark-red opening casement sash frame. */
  redSash?: boolean;
}

interface BayWindowSpec {
  depth?: number;
  /** Column width weights and per-column vertical pane subdivisions. */
  columns: {weight?: number; zones: ColumnZone[]}[];
  /** Optional continuous low bottom transom height across all columns (e.g. `y = 1.08` or `1.12`). */
  bottomTransomY?: number;
  /** Optional continuous top transom height across all columns (e.g. `y = 7.72` in the Corner Hall). */
  topTransomY?: number;
  /** Add double thin metal safety rails inside the reveal above the sill. */
  safetyRails?: boolean;
  /** Add proud concrete sill lip below the opening. */
  sill?: boolean;
  /** Add proud grey metal drip hood above the opening. */
  headDrip?: boolean;
}

/**
 * Glazes a cut bay `Hole` in St. Antoniusschool's precast concrete & white/red frame system:
 * - Outer `WHITE` mitered frame (`frameW = 0.066`, `frameD = 0.046 < 0.066`) touching `-depth`.
 * - Full-height `WHITE` vertical mullions and 3 cm deep transoms (`barD = 0.030 < barW`), touching `-depth`.
 * - Dark `RED` inner opening sash frames (`sashW = 0.042`, `sashD = 0.030 < 0.042`) touching `-depth`.
 * - Individual `GLASS` patches per cell so zero glass lies behind frames.
 */
function glazeSchoolBay(f: Front, h: Hole, spec: BayWindowSpec) {
  const depth = spec.depth ?? WIN_DEPTH;
  const frameW = 0.066;
  const frameD = 0.046;
  const mulW = 0.044;
  const barW = 0.040;
  const barD = 0.030; // 3 cm deep, touching glass
  const sashW = 0.042;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  closedFrame32(f, t0, t1, h.y0, h.y1, frameW, -depth, -depth + frameD, WHITE);

  const inL = t0 + frameW;
  const inR = t1 - frameW;
  let bandB = h.y0 + frameW;
  let bandT = h.y1 - frameW;

  const nCols = spec.columns.length;
  const weights = spec.columns.map(c => c.weight ?? 1);
  const sumW = weights.reduce((a, b) => a + b, 0);
  const clearW = inR - inL - (nCols - 1) * mulW;

  const colRanges: P2[] = [];
  let curT = inL;
  for (let i = 0; i < nCols; i++) {
    const cw = (clearW * weights[i]) / sumW;
    colRanges.push([curT, curT + cw]);
    if (i + 1 < nCols) {
      solid(f, curT + cw, curT + cw + mulW, bandB, bandT, -depth, -depth + barD, WHITE);
    }
    curT += cw + mulW;
  }

  // Optional continuous bottom transom row across all columns
  if (spec.bottomTransomY !== undefined) {
    const by0 = spec.bottomTransomY - barW / 2;
    const by1 = spec.bottomTransomY + barW / 2;
    for (let i = 0; i < nCols; i++) {
      const [ca, ce] = colRanges[i];
      solid(f, ca, ce, by0, by1, -depth, -depth + barD, WHITE);
      f.patch(ca - 0.002, ce + 0.002, bandB - 0.002, by0 + 0.002, -depth, GLASS);
    }
    bandB = by1;
  }

  // Optional continuous top transom row across all columns (2-storey Corner Hall upper windows)
  if (spec.topTransomY !== undefined) {
    const ty0 = spec.topTransomY - barW / 2;
    const ty1 = spec.topTransomY + barW / 2;
    for (let i = 0; i < nCols; i++) {
      const [ca, ce] = colRanges[i];
      solid(f, ca, ce, ty0, ty1, -depth, -depth + barD, WHITE);
      f.patch(ca - 0.002, ce + 0.002, ty1 - 0.002, bandT + 0.002, -depth, GLASS);
    }
    bandT = ty0;
  }

  // Per-column zones between bandB and bandT
  for (let i = 0; i < nCols; i++) {
    const [ca, ce] = colRanges[i];
    const zones = spec.columns[i].zones;
    let zy0 = bandB;
    for (let k = 0; k < zones.length; k++) {
      const zSpec = zones[k];
      const hasSplit = k + 1 < zones.length && zSpec.yTop !== undefined;
      const zy1 = hasSplit ? zSpec.yTop! - barW / 2 : bandT;
      if (zSpec.redSash) {
        closedFrame32(f, ca, ce, zy0, zy1, sashW, -depth, -depth + barD, RED);
        f.patch(ca + sashW - 0.002, ce - sashW + 0.002, zy0 + sashW - 0.002, zy1 - sashW + 0.002, -depth, GLASS);
      } else {
        f.patch(ca - 0.002, ce + 0.002, zy0 - 0.002, zy1 + 0.002, -depth, GLASS);
      }
      if (hasSplit) {
        solid(f, ca, ce, zy1, zy1 + barW, -depth, -depth + barD, WHITE);
        zy0 = zy1 + barW;
      }
    }
  }

  // Double thin metal safety rails anchored into both reveal jambs (`>= 5.5 cm` in front of white frame)
  if (spec.safetyRails) {
    for (const dy of [0.21, 0.39]) {
      solid(f, t0, t1, h.y0 + dy, h.y0 + dy + 0.030, -0.044, -0.016, METAL);
    }
  }
  if (spec.sill) {
    solid(f, t0 - 0.02, t1 + 0.02, h.y0 - 0.065, h.y0, -0.02, 0.065, CONCRETE);
  }
  if (spec.headDrip) {
    solid(f, t0 - 0.02, t1 + 0.02, h.y1, h.y1 + 0.085, -0.02, 0.080, METAL);
  }
}

/** Proud stepped precast concrete post along a straight `Front`, with floor collars and top eaves bracket. */
function buildFrontPost(
  f: Front,
  tCenter: number,
  width: number,
  yWallTop: number,
  major = false,
  yFoot = FOOT_POST,
) {
  const hw = width / 2;
  const out = major ? 0.27 : 0.21;
  // Slightly stepped lower and upper post lengths with small floor brackets (`FACTS.md`)
  if (yWallTop > 10.5) {
    solid(f, tCenter - hw, tCenter + hw, yFoot, Y_BAND1_BOT, -0.03, out, CONCRETE);
    solid(f, tCenter - hw, tCenter + hw, Y_BAND1_BOT, Y_BAND2_BOT, -0.03, out - 0.015, CONCRETE);
    solid(f, tCenter - hw, tCenter + hw, Y_BAND2_BOT, major ? yWallTop + 0.26 : yWallTop, -0.03, out - 0.025, CONCRETE);
    // Floor brackets and roof eaves console
    solid(f, tCenter - hw - 0.01, tCenter + hw + 0.01, Y_BAND1_BOT - 0.06, Y_BAND1_BOT + 0.12, -0.02, out + 0.055, CONCRETE);
    solid(f, tCenter - hw - 0.01, tCenter + hw + 0.01, Y_BAND2_BOT - 0.06, Y_BAND2_BOT + 0.18, -0.02, out + (major ? 0.085 : 0.055), CONCRETE);
    solid(f, tCenter - hw - 0.01, tCenter + hw + 0.01, yWallTop - 0.34, yWallTop + 0.02, -0.02, out + 0.080, CONCRETE);
  } else {
    solid(f, tCenter - hw, tCenter + hw, yFoot, Y_BAND1_BOT, -0.03, out, CONCRETE);
    solid(f, tCenter - hw, tCenter + hw, Y_BAND1_BOT, major ? yWallTop + 0.24 : yWallTop, -0.03, out - 0.015, CONCRETE);
    solid(f, tCenter - hw - 0.01, tCenter + hw + 0.01, Y_BAND1_BOT - 0.06, Y_BAND1_BOT + 0.12, -0.02, out + 0.055, CONCRETE);
    solid(f, tCenter - hw - 0.01, tCenter + hw + 0.01, yWallTop - 0.34, yWallTop + 0.02, -0.02, out + 0.080, CONCRETE);
  }
}

/** Concrete eaves soffit band strictly between corner columns (`t0..t1`); metal roof coping is mitered per roof zone. */
function buildEavesSoffit(f: Front, t0: number, t1: number, yWallTop: number) {
  if (t1 - t0 > 0.1) {
    solid(f, t0, t1, yWallTop - 0.16, yWallTop, -0.02, 0.15, CONCRETE);
  }
}

/**
 * Pulled-down grey sunscreen on the top storey of the square front (`v = 12..29`, `FACTS.md` & `photos/square-1.jpg`):
 * 5.5 cm thick vertical blind over `y = 10.52..11.62` (`>= 5.5 cm` proud of wall) kicking outward into a 5.2 cm thick
 * tilted awning flap down to `y = 10.02` at `o = 0.48`, with thin metal side arms anchored to the posts.
 */
function buildSquareSunscreen(f: Front, t0: number, t1: number) {
  const profile: P2[] = [
    [0.055, 10.52],
    [0.440, 10.02],
    [0.482, 10.055],
    [0.110, 10.54],
    [0.110, 11.62],
    [0.055, 11.62],
  ];
  f.run(profile, t0 + 0.02, t1 - 0.02, METAL, true);
  // Diagonal drop-arm brackets connecting the flap tip back to the adjacent concrete posts
  const armProfile: P2[] = [
    [-0.01, 9.76],
    [0.445, 10.02],
    [0.445, 10.06],
    [-0.01, 9.80],
  ];
  f.run(armProfile, t0 + 0.01, t0 + 0.045, METAL, true);
  f.run(armProfile, t1 - 0.045, t1 - 0.01, METAL, true);
}

/** Rainwater downpipe (`copper`) with wall brackets, stopping at `y = -0.44` (`> -0.48`). */
function buildRainPipe(f: Front, t: number, yTop: number, o = 0.065) {
  const r = 0.040;
  closedCylinder(f, t, o, -0.44, yTop, r, METAL, 10);
  const n = Math.max(2, Math.round(yTop / 2.4));
  for (let i = 0; i <= n; i++) {
    const y = 0.25 + ((yTop - 0.55) * i) / n;
    solid(f, t - 0.03, t + 0.03, y - 0.02, y + 0.02, -0.02, o + r + 0.008, METAL);
  }
}

/** Simple proud stroke capitals (`>= 5.5 cm` proud, closed 6-sided prisms tucked 1 cm into the concrete band) + school emblem. */
const SIGN_GLYPHS: Record<string, P2[][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]],
  C: [[[0.95, 0.84], [0.72, 1], [0.28, 1], [0, 0.74], [0, 0.26], [0.28, 0], [0.72, 0], [0.95, 0.16]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [[[0.26, 0], [0, 0.26], [0, 0.74], [0.26, 1], [0.74, 1], [1, 0.74], [1, 0.26], [0.74, 0], [0.26, 0]]],
  S: [[[0.95, 0.85], [0.72, 1], [0.22, 1], [0, 0.75], [0.22, 0.52], [0.78, 0.48], [1, 0.25], [0.78, 0], [0.25, 0], [0, 0.15]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.26], [0.26, 0], [0.74, 0], [1, 0.26], [1, 1]]],
  '.': [[[0.35, 0], [0.65, 0], [0.65, 0.18], [0.35, 0.18], [0.35, 0]]],
};

function buildSchoolSign(f: Front, tLeft: number, yBase: number, tText = tLeft + 0.34) {
  // Multi-block schoolhouse emblem on the left (`rect/canal-right-near.jpg`, `photos/corner.jpg`)
  solid(f, tLeft, tLeft + 0.08, yBase - 0.02, yBase + 0.18, -0.01, 0.056, RED);
  solid(f, tLeft + 0.085, tLeft + 0.175, yBase - 0.02, yBase + 0.24, -0.01, 0.058, METAL);
  solid(f, tLeft + 0.18, tLeft + 0.26, yBase - 0.02, yBase + 0.14, -0.01, 0.056, DARK);

  const drawWord = (word: string, tx0: number, y0: number, cap: number) => {
    const adv = cap * 0.78;
    const gw = cap * 0.54;
    const th = cap * 0.11;
    [...word].forEach((ch, idx) => {
      const x0 = tx0 + idx * adv;
      if (ch === '.') {
        solid(f, x0 + gw * 0.2, x0 + gw * 0.6, y0, y0 + cap * 0.22, -0.01, 0.055, DARK);
        return;
      }
      for (const stroke of SIGN_GLYPHS[ch] ?? []) {
        for (let i = 1; i < stroke.length; i++) {
          const p = [x0 + stroke[i - 1][0] * gw, y0 + stroke[i - 1][1] * cap];
          const q = [x0 + stroke[i][0] * gw, y0 + stroke[i][1] * cap];
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (L < 1e-4) continue;
          const dx = ((q[0] - p[0]) / L) * th;
          const dy = ((q[1] - p[1]) / L) * th;
          const bar: P2[] = [
            [p[0] - dx + dy, p[1] - dy - dx],
            [q[0] + dx + dy, q[1] + dy - dx],
            [q[0] + dx - dy, q[1] + dy + dx],
            [p[0] - dx - dy, p[1] - dy + dx],
          ];
          f.prism(bar, -0.01, 0.055, DARK);
        }
      }
    });
  };
  drawWord('ST. ANTONIUS', tText, yBase + 0.12, 0.125);
  drawWord('SCHOOL', tText, yBase - 0.03, 0.095);
}

// ---------------------------------------------------------------------------------------------------------------
// 1. Structural Perimeter Corner Columns (sealing every 90- and 135-degree corner without coplanar wall rims)

interface PerimVertex {
  uv: P2;
  yTop: number;
  out: number;
}

const PERIM_VERTICES: PerimVertex[] = [
  {uv: [0.06, 0.09], yTop: Y3_EDGE + 0.08, out: 0.16},     // 0: West-canal corner
  {uv: [27.17, 0.09], yTop: Y2_EDGE + 0.08, out: 0.20},    // 1: Canal -> slanted corner
  {uv: [29.36, 2.29], yTop: Y2_EDGE + 0.08, out: 0.20},    // 2: Slanted corner -> square
  {uv: [29.32, 29.46], yTop: Y3_EDGE + 0.08, out: 0.16},   // 3: Square -> NE end wall
  {uv: [22.09, 29.46], yTop: Y3_EDGE + 0.06, out: 0.16},   // 4: NE end wall -> rear chamfer
  {uv: [21.19, 28.56], yTop: Y3_EDGE + 0.06, out: 0.13},   // 5: Rear chamfer -> Square rear
  {uv: [21.20, 23.49], yTop: Y3_EDGE + 0.06, out: 0.13},   // 6: Concave corner into Garden Tower 2
  {uv: [17.82, 23.49], yTop: Y3_EDGE + 0.06, out: 0.13},   // 7: Garden Tower 2 NE chamfer
  {uv: [16.92, 22.59], yTop: Y3_EDGE + 0.06, out: 0.13},   // 8: Garden Tower 2 N corner
  {uv: [16.93, 19.29], yTop: Y3_EDGE + 0.06, out: 0.13},   // 9: Garden Tower 2 W chamfer
  {uv: [18.28, 18.23], yTop: Y3_EDGE + 0.06, out: 0.13},   // 10: Garden Tower 2 -> Central Inner Wing
  {uv: [18.29, 15.88], yTop: YMID_EDGE + 0.06, out: 0.13}, // 11: Central right notch
  {uv: [16.05, 15.88], yTop: YMID_EDGE + 0.06, out: 0.13}, // 12: Central east bend
  {uv: [13.57, 13.39], yTop: YMID_EDGE + 0.06, out: 0.13}, // 13: Central west bend
  {uv: [13.57, 11.20], yTop: YMID_EDGE + 0.06, out: 0.13}, // 14: Central left notch
  {uv: [11.22, 11.20], yTop: Y3_EDGE + 0.06, out: 0.13},   // 15: Central -> Garden Tower 1
  {uv: [10.18, 12.49], yTop: Y3_EDGE + 0.06, out: 0.13},   // 16: Garden Tower 1 E chamfer
  {uv: [6.87, 12.49], yTop: Y3_EDGE + 0.06, out: 0.13},    // 17: Garden Tower 1 N corner
  {uv: [5.97, 11.59], yTop: Y3_EDGE + 0.06, out: 0.13},    // 18: Garden Tower 1 W chamfer
  {uv: [5.98, 8.25], yTop: Y3_EDGE + 0.06, out: 0.13},     // 19: Concave corner out of Garden Tower 1
  {uv: [0.94, 8.25], yTop: Y3_EDGE + 0.06, out: 0.13},     // 20: Canal rear -> NW chamfer
  {uv: [0.05, 7.35], yTop: Y3_EDGE + 0.06, out: 0.16},     // 21: NW chamfer -> West brick end wall
];

function buildPerimeterColumns(b: BuildingTools) {
  const n = PERIM_VERTICES.length;
  const arm = 0.28; // overlaps walls inset at 0.20 m by 8 cm
  const inn = 0.40; // 5 cm deeper than -0.35 slabWall back face
  for (let i = 0; i < n; i++) {
    const prev = PERIM_VERTICES[(i + n - 1) % n].uv;
    const {uv: curr, yTop, out} = PERIM_VERTICES[i];
    const next = PERIM_VERTICES[(i + 1) % n].uv;

    const l1 = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    const l2 = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
    const T1: P2 = [(curr[0] - prev[0]) / l1, (curr[1] - prev[1]) / l1];
    const N1: P2 = [T1[1], -T1[0]];
    const T2: P2 = [(next[0] - curr[0]) / l2, (next[1] - curr[1]) / l2];
    const N2: P2 = [T2[1], -T2[0]];

    const miter = (off: number): P2 => {
      const denom = T1[0] * N2[0] + T1[1] * N2[1];
      const dotN = N1[0] * N2[0] + N1[1] * N2[1];
      const s = Math.abs(denom) > 1e-4 ? (off * (1 - dotN)) / denom : 0;
      return [curr[0] + off * N1[0] + s * T1[0], curr[1] + off * N1[1] + s * T1[1]];
    };

    const colRing: P2[] = [
      [curr[0] - arm * T1[0] - inn * N1[0], curr[1] - arm * T1[1] - inn * N1[1]],
      [curr[0] - arm * T1[0] + out * N1[0], curr[1] - arm * T1[1] + out * N1[1]],
      miter(out),
      [curr[0] + arm * T2[0] + out * N2[0], curr[1] + arm * T2[1] + out * N2[1]],
      [curr[0] + arm * T2[0] - inn * N2[0], curr[1] + arm * T2[1] - inn * N2[1]],
      miter(-inn),
    ];
    planPrism(b, colRing, FOOT_POST, yTop, CONCRETE);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Canal Front (Rechtboomssloot, v = 0.09, u = 0.06..27.17)

function buildCanalFront(b: BuildingTools) {
  const uStart = 0.06;
  const f = new Front(b, P(uStart, 0.09), P(27.17, 0.09)); // len = 27.11
  const U = (u: number) => u - uStart;
  const tL = 0.20;
  const tR = f.len - 0.20;

  // Stepped brown-grey `brick` plinth foot: y <= 0.48 under classrooms & corner hall, y <= 0.94 under stair & lower link
  const plinthRing: P2[] = [
    [tL, FOOT_WALL],
    [tR, FOOT_WALL],
    [tR, 0.48],
    [U(19.96), 0.48],
    [U(19.96), 0.94],
    [U(17.20), 0.94],
    [U(17.20), 0.48],
    [U(10.10), 0.48],
    [U(10.10), 0.94],
    [U(7.40), 0.94],
    [U(7.40), 0.48],
    [tL, 0.48],
  ];
  cutSlabWall(f, plinthRing, [], BRICK, 0.12);

  // Proud concrete plinth sill copings along each plinth level
  for (const [ua, ub, y0, y1] of [
    [0.24, 7.36, 0.46, 0.56],
    [7.44, 10.06, 0.92, 1.05],
    [10.14, 17.16, 0.46, 0.56],
    [17.24, 19.92, 0.92, 1.05],
    [20.00, 26.94, 0.46, 0.56],
  ] as const) {
    solid(f, U(ua), U(ub), y0, y1, -0.02, 0.075, CONCRETE);
  }

  // Collect all 34 canal window holes before cutting the single stepped `concrete` canal wall
  const holes: {hole: Hole; spec: BayWindowSpec}[] = [];

  const fourColSplit = (yMid: number): BayWindowSpec['columns'] => [
    {zones: [{yTop: yMid, redSash: true}, {redSash: true}]},
    {zones: [{}]},
    {zones: [{}]},
    {zones: [{yTop: yMid, redSash: true}, {redSash: true}]},
  ];

  // Six wide 4-column 3-storey classroom bays (Units A and B)
  const wideCanalBays: P2[] = [
    [0.44, 2.52],
    [2.80, 4.90],
    [5.18, 7.22],
    [10.28, 12.32],
    [12.60, 14.69],
    [14.97, 17.02],
  ];
  for (const [ua, ub] of wideCanalBays) {
    holes.push({
      hole: opening(U(ua), U(ub), 0.56, Y_GF_HEAD),
      spec: {columns: fourColSplit(2.64), bottomTransomY: 1.08, headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: fourColSplit(6.30), safetyRails: true, sill: true, headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_SF_SILL, Y_SF_HEAD),
      spec: {columns: fourColSplit(10.12), safetyRails: true, sill: true, headDrip: true},
    });
  }

  // Two mirrored narrow 2-column 3-storey stair bays (`u = 7.58..8.63`, `8.87..9.92`)
  const twoColMirrored = (yMid: number, redLeft: boolean): BayWindowSpec['columns'] =>
    redLeft
      ? [{zones: [{yTop: yMid, redSash: true}, {redSash: true}]}, {zones: [{}]}]
      : [{zones: [{}]}, {zones: [{yTop: yMid, redSash: true}, {redSash: true}]}];

  for (const [ua, ub, redLeft] of [
    [7.58, 8.63, true],
    [8.87, 9.92, false],
  ] as const) {
    holes.push({
      hole: opening(U(ua), U(ub), 1.05, Y_GF_HEAD),
      spec: {columns: twoColMirrored(2.64, redLeft), headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: twoColMirrored(6.30, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_SF_SILL, Y_SF_HEAD),
      spec: {columns: twoColMirrored(10.12, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
  }

  // Two mirrored narrow 2-column bays in the 2-storey Lower Link (`u = 17.38..18.46`, `18.70..19.78`)
  for (const [ua, ub, redLeft] of [
    [17.38, 18.46, true],
    [18.70, 19.78, false],
  ] as const) {
    holes.push({
      hole: opening(U(ua), U(ub), 1.05, Y_GF_HEAD),
      spec: {columns: twoColMirrored(2.64, redLeft), headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: twoColMirrored(6.30, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
  }

  // Three wide 3-column bays in the 2-storey Corner Hall (`u = 20.14..22.22`, `22.50..24.60`, `24.88..26.93`)
  const cornerGfCols: BayWindowSpec['columns'] = [
    {zones: [{yTop: 2.58, redSash: true}, {redSash: true}]},
    {weight: 1.06, zones: [{}]},
    {zones: [{yTop: 2.58, redSash: true}, {redSash: true}]},
  ];
  const cornerHallUpperCols: BayWindowSpec['columns'] = [
    {zones: [{yTop: 6.32, redSash: true}, {redSash: true}]},
    {weight: 1.06, zones: [{yTop: 5.58}, {}]},
    {zones: [{yTop: 6.32, redSash: true}, {redSash: true}]},
  ];
  for (const [ua, ub] of [
    [20.14, 22.22],
    [22.50, 24.60],
    [24.88, 26.93],
  ] as const) {
    holes.push({
      hole: opening(U(ua), U(ub), 0.56, Y_GF_HEAD),
      spec: {columns: cornerGfCols, bottomTransomY: 1.08, headDrip: true},
    });
    holes.push({
      hole: opening(U(ua), U(ub), Y_FF_SILL, Y_HALL_HEAD),
      spec: {columns: cornerHallUpperCols, topTransomY: 7.72, safetyRails: true, sill: true, headDrip: true},
    });
  }

  // Stepped `concrete` canal wall polygon above the stepped `brick` plinth
  const canalWallRing: P2[] = [
    [tL, 0.48],
    [U(7.40), 0.48],
    [U(7.40), 0.94],
    [U(10.10), 0.94],
    [U(10.10), 0.48],
    [U(17.20), 0.48],
    [U(17.20), 0.94],
    [U(19.96), 0.94],
    [U(19.96), 0.48],
    [tR, 0.48],
    [tR, Y2_WALL],
    [U(19.96), Y2_WALL],
    [U(19.96), YLINK_WALL],
    [U(17.20), YLINK_WALL],
    [U(17.20), Y3_WALL],
    [tL, Y3_WALL],
  ];
  cutSlabWall(f, canalWallRing, holes.map(h => h.hole), CONCRETE, WIN_DEPTH);
  for (const {hole, spec} of holes) glazeSchoolBay(f, hole, spec);

  // Proud stepped concrete posts along the canal front
  const canalPosts: [number, number, number, boolean][] = [
    [2.66, 0.24, Y3_WALL, false],
    [5.04, 0.24, Y3_WALL, false],
    [7.40, 0.32, Y3_WALL, true],
    [8.75, 0.22, Y3_WALL, false],
    [10.10, 0.32, Y3_WALL, true],
    [12.46, 0.24, Y3_WALL, false],
    [14.83, 0.24, Y3_WALL, false],
    [17.20, 0.34, Y3_WALL, true],
    [18.58, 0.22, YLINK_WALL, false],
    [19.96, 0.34, Y2_WALL, true],
    [22.36, 0.24, Y2_WALL, false],
    [24.74, 0.24, Y2_WALL, false],
  ];
  for (const [uPos, w, yTop, major] of canalPosts) {
    buildFrontPost(f, U(uPos), w, yTop, major);
  }

  // Concrete eaves soffits strictly between corner columns (metal copings are built as mitered zone rings)
  buildEavesSoffit(f, 0.29, U(17.02), Y3_WALL);
  buildEavesSoffit(f, U(17.38), U(19.78), YLINK_WALL);
  buildEavesSoffit(f, U(20.14), f.len - 0.29, Y2_WALL);

  // School sign on the spandrel band of middle Corner Hall bay (`u = 22.74..24.45`) and rainwater pipe at lower link
  buildSchoolSign(f, U(22.74), 4.44);
  buildRainPipe(f, U(17.43), YLINK_WALL - 0.18);
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Slanted South Corner Wall ((27.17, 0.09) -> (29.36, 2.29), width 3.104 m)

function buildSlantedCornerFront(b: BuildingTools) {
  const f = new Front(b, P(27.17, 0.09), P(29.36, 2.29)); // len = 3.104
  const tL = 0.20;
  const tR = f.len - 0.20;

  // Brick foot (`y <= 0.54`) and proud concrete sill (`0.52..0.62`)
  cutSlabWall(f, rect(tL, tR, FOOT_WALL, 0.54), [], BRICK, 0.12);
  solid(f, tL, tR, 0.52, 0.62, -0.02, 0.075, CONCRETE);

  // Two mirrored 2-column bays (`t = 0.28..1.42` and `1.68..2.82`)
  const gfL = opening(0.28, 1.42, 0.62, Y_GF_HEAD);
  const gfR = opening(1.68, 2.82, 0.62, Y_GF_HEAD);
  const ufL = opening(0.28, 1.42, Y_FF_SILL, Y_HALL_HEAD);
  const ufR = opening(1.68, 2.82, Y_FF_SILL, Y_HALL_HEAD);

  cutSlabWall(f, rect(tL, tR, 0.54, Y2_WALL), [gfL, gfR, ufL, ufR], CONCRETE, WIN_DEPTH);

  glazeSchoolBay(f, gfL, {
    columns: [{zones: [{yTop: 2.58, redSash: true}, {redSash: true}]}, {zones: [{}]}],
    bottomTransomY: 1.12,
    headDrip: true,
  });
  glazeSchoolBay(f, gfR, {
    columns: [{zones: [{}]}, {zones: [{yTop: 2.58, redSash: true}, {redSash: true}]}],
    bottomTransomY: 1.12,
    headDrip: true,
  });
  glazeSchoolBay(f, ufL, {
    columns: [{zones: [{yTop: 6.32, redSash: true}, {redSash: true}]}, {zones: [{yTop: 5.58}, {}]}],
    topTransomY: 7.72,
    safetyRails: true,
    sill: true,
    headDrip: true,
  });
  glazeSchoolBay(f, ufR, {
    columns: [{zones: [{yTop: 5.58}, {}]}, {zones: [{yTop: 6.32, redSash: true}, {redSash: true}]}],
    topTransomY: 7.72,
    safetyRails: true,
    sill: true,
    headDrip: true,
  });

  // Central concrete post, eaves soffit, school sign and small white plaque (`rect/corner.jpg`)
  buildFrontPost(f, f.len / 2, 0.22, Y2_WALL, false);
  buildEavesSoffit(f, 0.29, f.len - 0.29, Y2_WALL);
  buildSchoolSign(f, 1.10, 4.46, 1.70); // the emblem left of the middle post, the name right of it
  solid(f, 2.16, 2.68, 4.18, 4.32, -0.01, 0.056, WHITE);
}

// ---------------------------------------------------------------------------------------------------------------
// 4. Square Front (Lastageweg, u = 29.36..29.32, v = 2.29..29.40; square pavement at y = 0.65)

function buildSquareFront(b: BuildingTools) {
  const f = new Front(b, P(29.36, 2.29), P(29.32, 29.40)); // len = 27.11, t = v - 2.29
  const tL = 0.20;
  const tR = f.len - 0.20;

  // Low brick/concrete foot meeting the `y = 0.65` square pavement (`y <= 0.64`, raised to `0.90` at Stair Node 2)
  const plinthRing: P2[] = [
    [tL, FOOT_WALL],
    [tR, FOOT_WALL],
    [tR, 0.64],
    [19.70, 0.64],
    [19.70, 0.90],
    [16.86, 0.90],
    [16.86, 0.64],
    [tL, 0.64],
  ];
  cutSlabWall(f, plinthRing, [], BRICK, 0.12);

  for (const [ta, tb, y0, y1] of [
    [0.24, 6.66, 0.62, 0.72],
    [9.86, 16.72, 0.62, 0.72],
    [17.00, 19.56, 0.88, 1.00],
    [19.84, 26.76, 0.62, 0.72],
  ] as const) {
    solid(f, ta, tb, y0, y1, -0.02, 0.075, CONCRETE);
  }

  const holes: {hole: Hole; spec: BayWindowSpec}[] = [];

  // A. Three wide 3-column bays of the 2-storey Corner Hall (`t = 0.28..6.62`)
  const cornerGfCols: BayWindowSpec['columns'] = [
    {zones: [{yTop: 2.58, redSash: true}, {redSash: true}]},
    {weight: 1.06, zones: [{}]},
    {zones: [{yTop: 2.58, redSash: true}, {redSash: true}]},
  ];
  const cornerUpperCols: BayWindowSpec['columns'] = [
    {zones: [{yTop: 6.32, redSash: true}, {redSash: true}]},
    {weight: 1.06, zones: [{yTop: 5.58}, {}]},
    {zones: [{yTop: 6.32, redSash: true}, {redSash: true}]},
  ];
  for (const [ta, tb] of [
    [0.28, 2.16],
    [2.42, 4.40],
    [4.66, 6.62],
  ] as const) {
    holes.push({
      hole: opening(ta, tb, 0.72, Y_GF_HEAD),
      spec: {columns: cornerGfCols, bottomTransomY: 1.12, headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_FF_SILL, Y_HALL_HEAD),
      spec: {columns: cornerUpperCols, topTransomY: 7.72, safetyRails: true, sill: true, headDrip: true},
    });
  }

  // B. Main Square Entrance Vestibule (`t = 7.24..9.28, y = 0.68..3.22`), 4 clerestory lights, and 4 upper 2-column windows
  const entryHole = opening(7.24, 9.28, 0.68, 3.22);
  const clerestories = [
    opening(7.10, 7.46, 3.48, 3.98),
    opening(7.56, 7.98, 3.48, 3.98),
    opening(8.54, 8.96, 3.48, 3.98),
    opening(9.06, 9.42, 3.48, 3.98),
  ];

  const twoColMirrored = (yMid: number, redLeft: boolean): BayWindowSpec['columns'] =>
    redLeft
      ? [{zones: [{yTop: yMid, redSash: true}, {redSash: true}]}, {zones: [{}]}]
      : [{zones: [{}]}, {zones: [{yTop: yMid, redSash: true}, {redSash: true}]}];

  for (const [ta, tb, redLeft] of [
    [7.00, 8.15, true],
    [8.37, 9.52, false],
  ] as const) {
    holes.push({
      hole: opening(ta, tb, Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: twoColMirrored(6.30, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_SF_SILL, Y_SF_HEAD),
      spec: {columns: twoColMirrored(10.12, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
  }

  // C. Six wide 3-column 3-storey classroom bays on the Square (`photos/square-1.jpg`, `rect/south-east-far.jpg`)
  const squareThreeCol = (yMid: number): BayWindowSpec['columns'] => [
    {zones: [{yTop: yMid, redSash: true}, {redSash: true}]},
    {weight: 1.08, zones: [{}]},
    {zones: [{yTop: yMid, redSash: true}, {redSash: true}]},
  ];
  // Top storey under `y = 10.52..11.62` grey sunscreens: glazed up to `y = 10.52` so zero glass sits behind vertical blind
  const squareTopThreeCol: BayWindowSpec['columns'] = [
    {zones: [{redSash: true}]},
    {weight: 1.08, zones: [{}]},
    {zones: [{redSash: true}]},
  ];

  const wideSquareBays: P2[] = [
    [9.90, 12.00],
    [12.26, 14.36],
    [14.62, 16.68],
    [19.88, 21.98],
    [22.24, 24.34],
    [24.60, 26.72],
  ];
  for (const [ta, tb] of wideSquareBays) {
    holes.push({
      hole: opening(ta, tb, 0.72, Y_GF_HEAD),
      spec: {columns: squareThreeCol(2.58), bottomTransomY: 1.12, headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: squareThreeCol(6.30), safetyRails: true, sill: true, headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_SF_SILL, 10.52),
      spec: {columns: squareTopThreeCol, safetyRails: true, sill: true},
    });
  }

  // D. Two mirrored narrow 2-column stair bays at `t = 17.04..18.17` and `18.39..19.52` (with 2nd-storey sunscreens)
  for (const [ta, tb, redLeft] of [
    [17.04, 18.17, true],
    [18.39, 19.52, false],
  ] as const) {
    holes.push({
      hole: opening(ta, tb, 1.00, Y_GF_HEAD),
      spec: {columns: twoColMirrored(2.58, redLeft), headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_FF_SILL, Y_FF_HEAD),
      spec: {columns: twoColMirrored(6.30, redLeft), safetyRails: true, sill: true, headDrip: true},
    });
    holes.push({
      hole: opening(ta, tb, Y_SF_SILL, 10.52),
      spec: {
        columns: redLeft ? [{zones: [{redSash: true}]}, {zones: [{}]}] : [{zones: [{}]}, {zones: [{redSash: true}]}],
        safetyRails: true,
        sill: true,
      },
    });
  }

  // Cut single stepped `concrete` Square Front wall
  const squareWallRing: P2[] = [
    [tL, 0.64],
    [16.86, 0.64],
    [16.86, 0.90],
    [19.70, 0.90],
    [19.70, 0.64],
    [tR, 0.64],
    [tR, Y3_WALL],
    [6.80, Y3_WALL],
    [6.80, Y2_WALL],
    [tL, Y2_WALL],
  ];
  const allSquareHoles = [entryHole, ...clerestories, ...holes.map(h => h.hole)];
  cutSlabWall(f, squareWallRing, allSquareHoles, CONCRETE, WIN_DEPTH);

  for (const {hole, spec} of holes) glazeSchoolBay(f, hole, spec);
  for (const ch of clerestories) {
    glazeSchoolBay(f, ch, {columns: [{zones: [{}]}]});
  }

  // Build chamfered concrete entrance portal, deep vestibule (`dark` >= 0.5 m behind door glass) and dark red door
  buildSquareEntrancePortal(f);

  // Pulled-down grey sunscreens on all 8 bays for `v = 12..29` (`t = 9.90..26.72`)
  for (const [ta, tb] of [...wideSquareBays, [17.04, 18.17] as P2, [18.39, 19.52] as P2]) {
    buildSquareSunscreen(f, ta, tb);
  }

  // Proud stepped concrete posts along the Square Front (note post at `t = 8.26` starts above the entrance portal)
  const squarePosts: [number, number, number, boolean, number][] = [
    [2.29, 0.24, Y2_WALL, false, FOOT_POST],
    [4.53, 0.24, Y2_WALL, false, FOOT_POST],
    [6.80, 0.36, Y3_WALL, true, FOOT_POST],
    [8.26, 0.22, Y3_WALL, false, Y_BAND1_BOT],
    [9.72, 0.36, Y3_WALL, true, FOOT_POST],
    [12.13, 0.24, Y3_WALL, false, FOOT_POST],
    [14.49, 0.24, Y3_WALL, false, FOOT_POST],
    [16.86, 0.34, Y3_WALL, true, FOOT_POST],
    [18.28, 0.22, Y3_WALL, false, FOOT_POST],
    [19.70, 0.34, Y3_WALL, true, FOOT_POST],
    [22.11, 0.24, Y3_WALL, false, FOOT_POST],
    [24.47, 0.24, Y3_WALL, false, FOOT_POST],
  ];
  for (const [tPos, w, yTop, major, yFoot] of squarePosts) {
    buildFrontPost(f, tPos, w, yTop, major, yFoot);
  }

  buildEavesSoffit(f, 0.29, 6.61, Y2_WALL);
  buildEavesSoffit(f, 6.99, f.len - 0.29, Y3_WALL);

  // Street-name plaque near SW corner of square front and rainwater pipe at Stair Node 2
  solid(f, 1.72, 2.12, 4.74, 4.89, -0.01, 0.056, DARK);
  buildRainPipe(f, 18.08, Y3_WALL - 0.20);
}

function buildSquareEntrancePortal(f: Front) {
  // Deep vestibule enclosure (`o = -0.78..-0.35`, `dark` back wall 0.53 m behind the `o = -0.21` door glass)
  solid(f, 7.16, 7.24, FOOT_WALL, 3.28, -0.78, -0.34, CONCRETE);
  solid(f, 9.28, 9.36, FOOT_WALL, 3.28, -0.78, -0.34, CONCRETE);
  solid(f, 7.16, 9.36, 3.22, 3.30, -0.78, -0.34, CONCRETE);
  solid(f, 7.16, 9.36, FOOT_WALL, 0.68, -0.78, 0.24, CONCRETE);
  solid(f, 7.16, 9.36, 0.68, 3.24, -0.80, -0.74, DARK);

  // Proud concrete portal surround (`o = -0.36..+0.26`) with 45-degree cut-off upper corners (`photos/square-1.jpg`)
  solid(f, 7.08, 7.24, FOOT_WALL, 2.74, -0.36, 0.26, CONCRETE);
  solid(f, 9.28, 9.44, FOOT_WALL, 2.74, -0.36, 0.26, CONCRETE);
  const archHood: P2[] = [
    [7.08, 2.74],
    [7.24, 2.74],
    [7.72, 3.22],
    [8.80, 3.22],
    [9.28, 2.74],
    [9.44, 2.74],
    [9.44, 2.86],
    [8.92, 3.38],
    [7.60, 3.38],
    [7.08, 2.86],
  ];
  f.prism(archHood, -0.36, 0.26, CONCRETE);

  // Tiny red fire-alarm bell centered above the portal (`t = 8.26, y = 3.82`)
  solid(f, 8.21, 8.31, 3.78, 3.88, -0.01, 0.056, RED);

  // Chamfered dark-red glazed entrance door leaf on the left (`t = 7.24..8.28`, `o = -0.24..-0.18`)
  solid(f, 7.24, 8.28, 0.68, 1.04, -0.24, -0.18, RED); // tall red bottom kick rail
  solid(f, 7.24, 7.36, 1.04, 2.74, -0.24, -0.18, RED); // left stile
  solid(f, 8.16, 8.28, 1.04, 3.22, -0.24, -0.18, RED); // right meeting stile
  const redChamferTop: P2[] = [
    [7.24, 2.74],
    [7.36, 2.74],
    [7.74, 3.12],
    [8.16, 3.12],
    [8.16, 3.22],
    [7.72, 3.22],
  ];
  f.prism(redChamferTop, -0.24, -0.18, RED);

  // Glazed door pane (`glass`) tucked inside the chamfered red door leaf
  const doorGlass: P2[] = [
    [7.358, 1.038],
    [8.162, 1.038],
    [8.162, 3.122],
    [7.738, 3.122],
    [7.358, 2.742],
  ];
  f.face(doorGlass, [], -0.21, GLASS);
  closedCylinder(f, 8.10, -0.15, 1.35, 1.72, 0.015, METAL, 8);
}

// ---------------------------------------------------------------------------------------------------------------
// 5. West End Wall (`photos/west-end.jpg`), NE End Wall ("no photo") & Inner Garden Walls ("no photo")

function buildEndAndGardenWalls(b: BuildingTools) {
  // West End Wall (`u = 0.05..0.06, v = 7.35 -> 0.09`, read from `photos/west-end.jpg`: plain brown-grey brick, no windows)
  const westEnd = new Front(b, P(0.05, 7.35), P(0.06, 0.09));
  cutSlabWall(westEnd, rect(0.20, westEnd.len - 0.20, FOOT_WALL, Y3_WALL), [], BRICK, 0.12);

  // North-East End Wall (`v = 29.46, u = 29.32 -> 22.09`, panorama TMX7316010203-002863_pano_0001_000006): two plain brick fields
  // around a middle concrete post, the northern one with a picture in coloured brick: the old city gate and Saint Anthony's pig.
  const neEnd = new Front(b, P(29.32, 29.46), P(22.09, 29.46));
  cutSlabWall(neEnd, rect(0.20, neEnd.len - 0.20, FOOT_WALL, Y3_WALL), [], BRICK, 0.12);
  buildFrontPost(neEnd, neEnd.len / 2, 0.24, Y3_WALL, false);
  buildBrickPicture(neEnd, 5.36);

  // Inner Garden Walls (PERIM_VERTICES indices 4 -> 21; no photo — simple concrete frame, brick foot & white windows)
  for (let i = 4; i < 21; i++) {
    const a = PERIM_VERTICES[i].uv;
    const e = PERIM_VERTICES[i + 1].uv;
    const isCentralLow = i >= 10 && i <= 14; // Central inner angle (`y = 11.52`)
    const yWall = isCentralLow ? YMID_WALL : Y3_WALL;
    const yTopWin = isCentralLow ? 11.10 : Y_SF_HEAD;
    buildSimpleGardenSegment(b, a, e, yWall, yTopWin);
  }
}

/** The gate with its dark spires and the walking pig, in brick 5.5 cm proud of the end wall. */
function buildBrickPicture(f: Front, tc: number) {
  const put = (c: Col, ...pts: P2[]) => f.prism(pts.map(([t, y]) => [tc + t, y] as P2), -0.01, 0.055, c);
  put(OCHRE, [-1.05, 3.75], [-0.28, 3.75], [-0.28, 4.45], [0, 4.72], [0, 5.0], [-1.05, 5.0]);
  put(OCHRE, [0.28, 3.75], [1.05, 3.75], [1.05, 5.0], [0, 5.0], [0, 4.72], [0.28, 4.45]);
  put(DARK, [-0.6, 5.0], [0.6, 5.0], [0.18, 6.05], [0, 6.75], [-0.18, 6.05]);
  for (const t of [-0.92, 0.92]) put(DARK, [t - 0.13, 5.0], [t + 0.13, 5.0], [t + 0.1, 5.5], [t, 6.1], [t - 0.1, 5.5]);
  put(OCHRE, [-1.0, 2.35], [-0.72, 2.2], [0.72, 2.2], [0.86, 2.62], [0.6, 2.8], [-0.55, 2.8], [-0.78, 2.68]);
  for (const t of [-0.62, -0.38, 0.42, 0.62]) put(OCHRE, [t - 0.07, 1.86], [t + 0.07, 1.86], [t + 0.09, 2.2], [t - 0.09, 2.2]);
}

function buildSimpleGardenSegment(
  b: BuildingTools,
  aUV: P2,
  eUV: P2,
  yWall: number,
  yTopWin: number,
) {
  const f = new Front(b, P(aUV[0], aUV[1]), P(eUV[0], eUV[1]));
  const t0 = 0.20;
  const t1 = f.len - 0.20;

  // Brick foot (`y <= 0.62`) and concrete sill
  cutSlabWall(f, rect(t0, t1, FOOT_WALL, 0.62), [], BRICK, 0.12);
  solid(f, t0, t1, 0.60, 0.70, -0.02, 0.065, CONCRETE);

  const holes: Hole[] = [];
  const specs: BayWindowSpec[] = [];

  // Short 1.27..1.50 m 45-degree chamfer facets stay as clean concrete corner piers; walls >= 2.1 m get simple windows
  if (f.len >= 4.5) {
    const mid = f.len / 2;
    const bayRanges: P2[] = [[0.44, mid - 0.14], [mid + 0.14, f.len - 0.44]];
    for (const [ba, bb] of bayRanges) {
      for (const [ya, yb, up] of [[0.70, Y_GF_HEAD, false], [Y_FF_SILL, Y_FF_HEAD, true], [Y_SF_SILL, yTopWin, true]] as const) {
        holes.push(opening(ba, bb, ya, yb));
        specs.push({
          columns: [{zones: [{yTop: (ya + yb) / 2}, {}]}, {zones: [{}]}, {zones: [{yTop: (ya + yb) / 2}, {}]}],
          sill: up,
        });
      }
    }
    buildFrontPost(f, mid, 0.22, yWall, false);
  } else if (f.len >= 3.0) {
    const mid = f.len / 2;
    const bayRanges: P2[] = [[0.42, mid - 0.12], [mid + 0.12, f.len - 0.42]];
    for (const [ba, bb] of bayRanges) {
      for (const [ya, yb, up] of [[0.70, Y_GF_HEAD, false], [Y_FF_SILL, Y_FF_HEAD, true], [Y_SF_SILL, yTopWin, true]] as const) {
        holes.push(opening(ba, bb, ya, yb));
        specs.push({
          columns: [{zones: [{yTop: (ya + yb) / 2}, {}]}, {zones: [{}]}],
          sill: up,
        });
      }
    }
    buildFrontPost(f, mid, 0.20, yWall, false);
  } else if (f.len >= 2.0) {
    for (const [ya, yb, up] of [[0.70, Y_GF_HEAD, false], [Y_FF_SILL, Y_FF_HEAD, true], [Y_SF_SILL, yTopWin, true]] as const) {
      holes.push(opening(0.46, f.len - 0.46, ya, yb));
      specs.push({
        columns: [{zones: [{yTop: (ya + yb) / 2}, {}]}, {zones: [{}]}],
        sill: up,
      });
    }
  }

  cutSlabWall(f, rect(t0, t1, 0.62, yWall), holes, CONCRETE, WIN_DEPTH);
  holes.forEach((h, idx) => glazeSchoolBay(f, h, specs[idx]));
  buildEavesSoffit(f, 0.29, f.len - 0.29, yWall);
}

// ---------------------------------------------------------------------------------------------------------------
// 6. Roof Slabs (inset 30 cm inside outer walls), Internal Step Walls, Copings & Lower-Link Roof Hut

function buildRoofsAndStepWalls(b: BuildingTools) {
  // Exact 6-zone partition of the BAG footprint matching laser heights and `aerial-north-up.jpg`
  const zoneA: P2[] = [
    [0.06, 0.09],
    [17.20, 0.09],
    [17.20, 7.85],
    [11.22, 7.85],
    [11.22, 11.20],
    [10.18, 12.49],
    [6.87, 12.49],
    [5.97, 11.59],
    [5.98, 8.25],
    [0.94, 8.25],
    [0.05, 7.35],
  ];
  const zoneB1: P2[] = [
    [17.20, 0.09],
    [19.96, 0.09],
    [19.96, 5.45],
    [17.20, 5.45],
  ];
  const zoneB2: P2[] = [
    [17.20, 5.45],
    [19.96, 5.45],
    [19.96, 6.95],
    [20.86, 7.85],
    [17.20, 7.85],
  ];
  const zoneC: P2[] = [
    [19.96, 0.09],
    [27.17, 0.09],
    [29.36, 2.29],
    [29.35, 9.09],
    [22.10, 9.09],
    [19.96, 6.95],
  ];
  const zoneD: P2[] = [
    [11.22, 7.85],
    [20.86, 7.85],
    [22.10, 9.09],
    [22.10, 18.23],
    [18.28, 18.23],
    [18.29, 15.88],
    [16.05, 15.88],
    [13.57, 13.39],
    [13.57, 11.20],
    [11.22, 11.20],
  ];
  const zoneE: P2[] = [
    [22.10, 9.09],
    [29.35, 9.09],
    [29.32, 29.46],
    [22.09, 29.46],
    [21.19, 28.56],
    [21.20, 23.49],
    [17.82, 23.49],
    [16.92, 22.59],
    [16.93, 19.29],
    [18.28, 18.23],
    [22.10, 18.23],
  ];

  // Closed `slate` roof slabs inset 30 cm (`>= 5 cm`) inside outer wall planes
  planPrism(b, insetUV(zoneA, 0.30), Y3_DECK - 0.22, Y3_DECK, ROOF);
  planPrism(b, insetUV(zoneB1, 0.28), YLINK_DECK - 0.20, YLINK_DECK, ROOF);
  planPrism(b, insetUV(zoneB2, 0.26), 10.58, 10.78, ROOF);
  planPrism(b, insetUV(zoneC, 0.30), Y2_DECK - 0.22, Y2_DECK, ROOF);
  planPrism(b, insetUV(zoneD, 0.28), YMID_DECK - 0.22, YMID_DECK, ROOF);
  planPrism(b, insetUV(zoneE, 0.30), Y3_DECK - 0.22, Y3_DECK, ROOF);

  // Mitered non-overlapping `copper` perimeter roof copings for every roof level
  // Zone A (`11.90..12.08`): 0.06 m proud on west brick end wall (edge 10) and internal steps (edges 1..3), 0.24 m on street & garden
  const zoneAOut = [-0.24, -0.08, -0.08, -0.08, -0.22, -0.22, -0.22, -0.22, -0.22, -0.22, -0.06];
  planRingPrism(b, insetEdgesUV(zoneA, zoneAOut), insetUV(zoneA, 0.38), Y3_WALL, Y3_EDGE, METAL);

  // Zone E (`11.90..12.08`): 0.06 m proud on NE brick end wall (edge 2) and internal steps (edges 0, 9, 10), 0.24 m on square & garden
  const zoneEOut = [-0.08, -0.24, -0.06, -0.22, -0.22, -0.22, -0.22, -0.22, -0.22, -0.08, -0.08];
  planRingPrism(b, insetEdgesUV(zoneE, zoneEOut), insetUV(zoneE, 0.38), Y3_WALL, Y3_EDGE, METAL);

  // Zone C (`8.86..9.04`): exposed 3-sided street cornice along canal, slanted corner and square (stops cleanly at higher walls)
  planStripPrism(
    b,
    [[20.00, 0.09], [27.17, 0.09], [29.36, 2.29], [29.35, 9.05]],
    0.24,
    0.38,
    Y2_WALL,
    Y2_EDGE,
    METAL,
  );
  // Zone C west step coping over Lower Link
  planStripPrism(b, [[19.96, 5.40], [19.96, 0.46]], 0.08, 0.38, Y2_WALL, Y2_EDGE, METAL);

  // Zone B1 (`8.24..8.40`): exposed canal roof edge of Lower Link
  planStripPrism(b, [[17.24, 0.09], [19.92, 0.09]], 0.24, 0.38, YLINK_WALL, YLINK_EDGE, METAL);

  // Zone B2 (`10.72..10.86`): exposed step coping over Roof Hut and Corner Hall
  planStripPrism(b, [[17.24, 5.45], [19.96, 5.45], [19.96, 6.95], [20.82, 7.81]], 0.08, 0.36, 10.72, 10.86, METAL);

  // Zone D (`11.36..11.52`): exposed 5-segment garden cornice + 2-segment south-east step coping
  planStripPrism(
    b,
    [[18.24, 18.23], [18.29, 15.88], [16.05, 15.88], [13.57, 13.39], [13.57, 11.20], [11.26, 11.20]],
    0.22,
    0.38,
    YMID_WALL,
    YMID_EDGE,
    METAL,
  );
  planStripPrism(b, [[17.24, 7.85], [20.86, 7.85], [22.06, 9.05]], 0.08, 0.38, YMID_WALL, YMID_EDGE, METAL);

  // Internal step walls (inset 0.16 m from internal corners, sealed by concrete step-corner posts so zero end-rims touch)
  const addStepWall = (aUV: P2, eUV: P2, yLo: number, yWall: number, c: Col) => {
    const sf = new Front(b, P(aUV[0], aUV[1]), P(eUV[0], eUV[1]));
    cutSlabWall(sf, rect(0.16, sf.len - 0.16, yLo, yWall), [], c, 0.10);
  };
  for (const [cu, cv, yLo, yHi] of [
    [17.20, 7.85, 10.70, Y3_WALL],
    [11.22, 7.85, YMID_DECK - 0.06, Y3_WALL],
    [19.96, 5.45, YLINK_DECK - 0.06, 10.72],
    [19.96, 6.95, Y2_DECK - 0.06, 10.72],
    [20.86, 7.85, Y2_DECK - 0.06, YMID_WALL],
    [22.10, 9.09, Y2_DECK - 0.06, Y3_WALL],
    [22.10, 18.23, YMID_DECK - 0.06, Y3_WALL],
  ] as const) {
    planPrism(b, [[cu - 0.20, cv - 0.20], [cu + 0.20, cv - 0.20], [cu + 0.20, cv + 0.20], [cu - 0.20, cv + 0.20]], yLo, yHi, CONCRETE);
  }

  // Single stepped east brick gable wall of Zone A along `u = 17.20, v = 0.30..7.85` (`rect/canal-right-near.jpg`)
  const eastStepA = new Front(b, P(17.20, 0.46), P(17.20, 7.85)); // len = 7.39, tucked 14 cm into solid Post C8 wall
  cutSlabWall(
    eastStepA,
    [
      [0, YLINK_DECK - 0.06],
      [4.99, YLINK_DECK - 0.06],
      [4.99, 10.70],
      [eastStepA.len - 0.16, 10.70],
      [eastStepA.len - 0.16, Y3_WALL],
      [0, Y3_WALL],
    ],
    [],
    BRICK,
    0.10,
  );
  addStepWall([17.20, 7.85], [11.22, 7.85], YMID_DECK - 0.06, Y3_WALL, CONCRETE);
  addStepWall([11.22, 7.85], [11.22, 11.16], YMID_DECK - 0.06, Y3_WALL, CONCRETE);

  // Zone C (`9.04`) stepping down west over Lower Link (`8.28`), tucked 14 cm into solid Post C10 wall
  const westStepC = new Front(b, P(19.96, 5.45), P(19.96, 0.46));
  cutSlabWall(westStepC, rect(0.16, westStepC.len, YLINK_DECK - 0.06, Y2_WALL), [], BRICK, 0.10);

  // Zone B2 (`10.86`) stepping down over Roof Hut (`9.60`) and Corner Hall (`8.92`)
  addStepWall([17.20, 5.45], [19.96, 5.45], 9.54, 10.72, CONCRETE);
  addStepWall([19.96, 5.45], [19.96, 6.95], Y2_DECK - 0.06, 10.72, CONCRETE);
  addStepWall([19.96, 6.95], [20.86, 7.85], Y2_DECK - 0.06, 10.72, CONCRETE);

  // Zone D (`11.52`) stepping down over Zone B2 (`10.78`) and Corner Hall (`8.92`)
  addStepWall([17.20, 7.85], [20.86, 7.85], 10.70, YMID_WALL, CONCRETE);
  addStepWall([20.86, 7.85], [22.10, 9.09], Y2_DECK - 0.06, YMID_WALL, CONCRETE);

  // Zone E (`12.08`) stepping down south over Corner Hall (`8.92`) and west over Zone D (`11.42`)
  const southStepE = new Front(b, P(22.10, 9.09), P(28.99, 9.09)); // ends at the inner face of the square front's wall
  cutSlabWall(southStepE, rect(0.16, southStepE.len, Y2_DECK - 0.06, Y3_WALL), [], BRICK, 0.10);
  addStepWall([22.10, 18.23], [22.10, 9.09], YMID_DECK - 0.06, Y3_WALL, CONCRETE);
  addStepWall([18.30, 18.23], [22.10, 18.23], YMID_DECK - 0.06, Y3_WALL, CONCRETE);

  // Full-width set-back roof hut on Lower Link (`u = 17.22..19.94, v = 3.85..5.50, y = 8.26..9.64`, `rect/canal-2019.jpg`)
  const hutFront = new Front(b, P(17.22, 3.85), P(19.94, 3.85)); // len = 2.72
  const hutWin = opening(1.04, 1.68, 8.48, 9.38);
  cutSlabWall(hutFront, rect(0, hutFront.len, YLINK_DECK - 0.02, 9.50), [hutWin], CONCRETE, 0.12);
  closedFrame32(hutFront, 1.04, 1.68, 8.48, 9.38, 0.055, -0.12, -0.075, RED);
  hutFront.patch(1.093, 1.627, 8.533, 9.327, -0.12, GLASS);
  solid(hutFront, 0.04, 0.20, YLINK_DECK - 0.02, 9.50, -1.65, -0.35, CONCRETE);
  solid(hutFront, hutFront.len - 0.20, hutFront.len - 0.04, YLINK_DECK - 0.02, 9.50, -1.65, -0.35, CONCRETE);
  solid(hutFront, 0.02, hutFront.len - 0.02, 9.50, 9.64, -1.66, 0.14, METAL);
  solid(hutFront, 0.10, hutFront.len - 0.10, 9.44, 9.60, -1.58, -0.08, ROOF);
  closedCylinder(hutFront, 1.92, -0.55, 9.58, 9.98, 0.055, DARK, 8);
  closedCylinder(hutFront, 1.92, -0.55, 9.98, 10.04, 0.095, METAL, 8);
}

// ---------------------------------------------------------------------------------------------------------------
// 7. Five Raised Glass-and-Metal Skylight Roof Blocks & Two White Rooftop Boxes (`FACTS.md` & `aerial-north-up.jpg`)

/**
 * Raised shallow glass-and-metal roof block (`FACTS.md`):
 * - Seated on `yDeck` with a `copper` base curb (`yDeck..yDeck + 0.14`),
 * - Bevelled sloped `glass` clerestory ribbon divided by proud sloped `copper` ribs every ~0.85 m,
 * - Recessed `dark` interior core (`>= 0.48 m` behind the glass, so zero opaque face sits right behind glass),
 * - Overhanging `copper` top fascia (`yTop - 0.24..yTop`) and inset `slate` flat top (`yTop - 0.04`, 8 cm inside fascia).
 */
function buildRaisedSkylightBlock(b: BuildingTools, baseUV: readonly P2[], yDeck: number, yTop: number) {
  const yCurb = yDeck + 0.14;
  const yCapBot = yTop - 0.24;

  const glassBotOuter = insetUV(baseUV, 0.04);
  const glassBotInner = insetUV(baseUV, 0.10);
  const glassTopOuter = insetUV(baseUV, 0.38);
  const glassTopInner = insetUV(baseUV, 0.44);
  const fasciaOuter = insetUV(baseUV, 0.32);
  const roofTopInner = insetUV(baseUV, 0.42);
  const darkCoreRing = insetUV(baseUV, 0.62); // >= 0.48 m behind glass slope

  // 1. Metal base curb collar (`copper`) and deep recessed `dark` interior core (tucked 2 cm into roof slab)
  planRingPrism(b, baseUV, insetUV(baseUV, 0.14), yDeck - 0.02, yCurb, METAL);
  planPrism(b, darkCoreRing, yDeck - 0.02, yCapBot, DARK);

  // 2. Watertight closed sloped `glass` clerestory shell + proud sloped `copper` ribs along each side
  const anchor = new Front(b, [0, 0], [1, 0]);
  const gTris: P3[] = [];
  const q = (p0: P3, p1: P3, p2: P3, p3: P3) => gTris.push(p0, p1, p2, p0, p2, p3);
  const n = baseUV.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const boA = P(glassBotOuter[i][0], glassBotOuter[i][1]);
    const boB = P(glassBotOuter[j][0], glassBotOuter[j][1]);
    const biA = P(glassBotInner[i][0], glassBotInner[i][1]);
    const biB = P(glassBotInner[j][0], glassBotInner[j][1]);
    const toA = P(glassTopOuter[i][0], glassTopOuter[i][1]);
    const toB = P(glassTopOuter[j][0], glassTopOuter[j][1]);
    const tiA = P(glassTopInner[i][0], glassTopInner[i][1]);
    const tiB = P(glassTopInner[j][0], glassTopInner[j][1]);

    // Outer sloped face, inner sloped face, top rim, bottom rim
    q([boA[0], yCurb, boA[1]], [boB[0], yCurb, boB[1]], [toB[0], yCapBot, toB[1]], [toA[0], yCapBot, toA[1]]);
    q([biB[0], yCurb, biB[1]], [biA[0], yCurb, biA[1]], [tiA[0], yCapBot, tiA[1]], [tiB[0], yCapBot, tiB[1]]);
    q([toA[0], yCapBot, toA[1]], [toB[0], yCapBot, toB[1]], [tiB[0], yCapBot, tiB[1]], [tiA[0], yCapBot, tiA[1]]);
    q([biA[0], yCurb, biA[1]], [biB[0], yCurb, biB[1]], [boB[0], yCurb, boB[1]], [boA[0], yCurb, boA[1]]);

    // Proud sloped `copper` glazing ribs (`6 cm` proud of the glass slope) along this edge
    const edgeF = new Front(b, boA, boB);
    const nRibs = Math.max(2, Math.round(edgeF.len / 0.85));
    const ribProfile: P2[] = [
      [-0.02, yCurb - 0.01],
      [0.06, yCurb - 0.01],
      [-0.28, yCapBot + 0.01],
      [-0.36, yCapBot + 0.01],
    ];
    for (let k = 1; k < nRibs; k++) {
      const rt = (edgeF.len * k) / nRibs;
      edgeF.run(ribProfile, rt - 0.032, rt + 0.032, METAL, true);
    }
  }
  anchor.tris(gTris, GLASS);

  // 3. Overhanging `copper` top fascia collar and inset `slate` flat top (`7 cm >= 5 cm` inside fascia)
  planRingPrism(b, fasciaOuter, roofTopInner, yCapBot, yTop, METAL);
  planPrism(b, insetUV(baseUV, 0.39), yCapBot + 0.03, yTop - 0.04, ROOF);
}

function buildSkylightsAndRooftopBoxes(b: BuildingTools) {
  // 1. Canal West 3-storey classroom skylight (`u = 0.80..7.05, v = 0.80..7.50`, NW corner chamfered; `y = 12.85`)
  buildRaisedSkylightBlock(
    b,
    [
      [0.80, 0.80],
      [7.05, 0.80],
      [7.05, 7.50],
      [1.40, 7.50],
      [0.80, 6.90],
    ],
    Y3_DECK,
    12.85,
  );

  // 2. Canal Middle 3-storey classroom skylight (`u = 10.50..16.80, v = 0.80..7.25`; `y = 12.85`)
  buildRaisedSkylightBlock(
    b,
    [
      [10.50, 0.80],
      [16.80, 0.80],
      [16.80, 7.25],
      [10.50, 7.25],
    ],
    Y3_DECK,
    12.85,
  );

  // 3. Corner Hall 6-sided skylight following the slanted corner (`y = 8.92..9.82`, `aerial-north-up.jpg`)
  const cornerZone: P2[] = [
    [19.96, 0.09],
    [27.17, 0.09],
    [29.36, 2.29],
    [29.35, 9.09],
    [22.10, 9.09],
    [19.96, 6.95],
  ];
  buildRaisedSkylightBlock(b, insetUV(cornerZone, 0.72), Y2_DECK, 9.82);

  // 4. Square South-Middle 3-storey classroom skylight (`u = 22.65..28.60, v = 12.30..18.65`; `y = 12.85`)
  buildRaisedSkylightBlock(
    b,
    [
      [22.65, 12.30],
      [28.60, 12.30],
      [28.60, 18.65],
      [22.65, 18.65],
    ],
    Y3_DECK,
    12.85,
  );

  // 5. Square North-East 3-storey classroom skylight (`u = 22.00..28.60, v = 22.25..28.70`, NW corner chamfered; `y = 12.85`)
  buildRaisedSkylightBlock(
    b,
    [
      [22.00, 22.25],
      [28.60, 22.25],
      [28.60, 28.70],
      [22.60, 28.70],
      [22.00, 28.10],
    ],
    Y3_DECK,
    12.85,
  );

  // 6. Two white rooftop boxes in the garden tower angles (`y = 11.96..13.42`) & connecting bridges (`aerial-north-up.jpg`)
  const addWhiteRoofBox = (u0: number, u1: number, v0: number, v1: number) => {
    const boxRing: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    planPrism(b, boxRing, Y3_DECK - 0.02, 13.34, CONCRETE);
    planRingPrism(b, insetUV(boxRing, -0.055), insetUV(boxRing, 0.12), 13.34, 13.42, METAL);
    planPrism(b, insetUV(boxRing, 0.09), 13.35, 13.38, ROOF);
  };
  addWhiteRoofBox(7.45, 10.35, 8.35, 11.25);
  addWhiteRoofBox(18.25, 21.15, 19.35, 22.25);

  // Connecting rooftop ductwork bridges (`y = 11.96..12.66`) between white boxes and classroom skylights
  const bridge1: P2[] = [[8.35, 5.55], [9.45, 5.55], [9.45, 8.33], [8.35, 8.33]];
  planPrism(b, bridge1, Y3_DECK - 0.02, 12.60, CONCRETE);
  planRingPrism(b, insetUV(bridge1, -0.05), insetUV(bridge1, 0.10), 12.60, 12.66, METAL);
  planPrism(b, insetUV(bridge1, 0.07), 12.61, 12.63, ROOF);

  const bridge2: P2[] = [[21.17, 20.25], [23.95, 20.25], [23.95, 21.35], [21.17, 21.35]];
  planPrism(b, bridge2, Y3_DECK - 0.02, 12.60, CONCRETE);
  planRingPrism(b, insetUV(bridge2, -0.05), insetUV(bridge2, 0.10), 12.60, 12.66, METAL);
  planPrism(b, insetUV(bridge2, 0.07), 12.61, 12.63, ROOF);

  // Small circular rooftop vent domes visible in `aerial-north-up.jpg`
  const axis = new Front(b, P(0, 0), P(1, 0)); // t = u, -o = v
  for (const [vu, vv, yBase] of [
    [7.75, 7.65, Y3_DECK],
    [22.05, 21.95, Y3_DECK],
    [18.10, 6.45, 10.78],
    [18.95, 7.15, 10.78],
    [19.20, 13.80, YMID_DECK],
  ] as const) {
    closedCylinder(axis, vu, -vv, yBase - 0.02, yBase + 0.22, 0.26, METAL, 10);
    closedCylinder(axis, vu, -vv, yBase + 0.21, yBase + 0.30, 0.30, WHITE, 10);
  }
}
