/**
 * Purmerweg 116, Amsterdam-Noord: former school of 1931 on the Purmerplein (BAG pand 0363100012086684).
 *
 * Plan frame `P(u, v)` (`purmerweg-116-frame.ts`): `u` runs 0..37.15 m from the west gable to the east wall along the
 * street front (`v = 0`); `v` runs south-south-west into the yard (`v = 13.02` on the long wing, `13.62` on the cross wing).
 * All walls run down to `y = -1.0` (yard lies at `y = -0.9`, street foot at `y = -0.1`).
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. Street front (north), `new Front(b, P(37.15, 0), P(0, 0))` (`len = 37.15`, `t = 37.15 - u`):
 *    - Cross-wing north gable (`t = 0..8.18`, `u = 37.15..28.97`), read from `rect/front-gable.jpg` (+0) and
 *      `photos/corner-east-sun.jpg`:
 *      - Symmetric gable eaves at `y = 8.10` (`t = 0` and `t = 8.18`) rising to apex `y = 14.00` at `t = 4.09` (`u = 33.06`),
 *        with overhanging white-painted rakes (`pink`) and short horizontal eaves returns.
 *      - Asymmetric bay axis shifted right of the gable apex (left brick pier 2.52 m, right pier 1.70 m):
 *        ground-floor 3x3 window `t = 2.52..6.48`, `y = 0.25..2.78` with stone sill, no projecting lintel;
 *        first-floor 3x3 window `t = 2.52..6.48`, `y = 4.42..6.92` with stone sill and dark lower safety bars, no lintel;
 *        three narrow 1x1 attic slit windows `y = 9.25..10.42` with stone sills at `t = 3.68..4.04`, `4.32..4.68`, `4.96..5.32`.
 *      - Street-name plaque (`t = 0.18..0.66, y = 1.84..2.04`) and zinc corner downpipe (`t = 0.16, y = -0.15..7.72`).
 *    - Central long-wing ground floor (`t = 8.18..28.95`, `u = 28.97..8.20`), read from `rect/front-left.jpg` (+8.18),
 *      `rect/front-left-2025.jpg` (+8.18), `rect/front-right-2025.jpg` (+13.15), `rect/front-right.jpg` (+21.15),
 *      `photos/corner-east-sun.jpg` and `photos/front-2025.jpg`:
 *      - Zinc downpipe #1 with hopper under the strip at `t = 8.76` (`y = -0.15..4.96`).
 *      - Recessed double brown wooden entrance doors (`green`) in white frame `t = 9.86..11.60`, `y = 0.02..2.14`, each leaf
 *        carrying a 2x4 small-paned glass light (`y = 0.46..1.80`), over a stone step `t = 9.65..11.80`, `y = -0.20..0.02`.
 *      - Asymmetric flat dark entrance canopy `t = 8.66..12.26`, `y = 2.24..2.42`, projecting 0.75 m.
 *      - White signboard above canopy `t = 8.93..12.20`, `y = 3.12..3.64` (`rect/front-left.jpg`, `photos/corner-east-sun.jpg`),
 *        wall mailbox `t = 12.43..12.80`, `y = 0.88..1.20`, and `116` house-number plaque `t = 12.95..13.18`, `y = 1.66..1.88`.
 *      - Small 2-casement window (each casement 2x3 panes) `t = 13.32..14.98`, `y = 0.80..1.72`, stone sill, no dark lintel.
 *      - Three 3-bay classroom windows `y = 0.58..2.50` with stone sills and overhanging dark lintel slabs (`y = 2.50..2.64`):
 *        #1 `t = 16.10..18.86` (lintel `15.65..19.21`; 3 bays of 2x4 panes below transom `y = 1.84`, 2x2 above on left and
 *        middle bays, white ventilation panel with small dark vent in top-right bay);
 *        zinc downpipe #2 at `t = 19.55` (`y = -0.15..6.74`, stepping out over the white strip into the cornice gutter);
 *        #2 `t = 20.32..23.08` (lintel `19.95..23.43`; 3 bays of 2x4 below + 2x2 above);
 *        #3 `t = 24.50..27.26` (lintel `24.13..27.61`; 3 bays of 2x4 below + 2x2 above).
 *    - Upper white window strip (`t = 8.50..28.95`, flat top `y = 6.60` reaching back to `v = 2.65` on the roof slope), read
 *      from `rect/front-left.jpg`, `rect/front-left-2025.jpg`, `rect/front-right-2025.jpg`, `rect/front-right.jpg`:
 *      - 19 windows in total: 10 left of pipe `t = 19.55` (centres `9.50, 10.58, 11.66, 12.71, 13.76, 14.81, 15.86, 16.91,
 *        17.96, 19.01`) and 9 right of pipe `t = 19.55` (wider pier across the pipe, centres `20.13, 21.16, 22.19, 23.22,
 *        24.25, 25.28, 26.31, 27.34, 28.37`).
 *      - Window #2 over the entrance (`t = 10.15..11.01`) drops to `y = 4.54..6.36` (3x5 panes) over a projecting white sill
 *        ledge `t = 9.82..11.34`, `y = 4.30..4.48`; the other 18 windows are `w = 0.80`, `y = 5.14..6.36` (3x3 panes).
 *      - White-painted boarding (`pink`), small dark frieze vent slots over each window, overhanging white cornice (`y = 6.48..6.72`)
 *        and zinc gutter (`y = 6.68..6.78`), with white-boarded west cheek returning to the roof at `u = 8.20`.
 *    - Low-eave western stretch (`t = 28.95..37.15`, `u = 8.20..0`, eave `y = 3.00`), read from `rect/front-right.jpg` (+21.15):
 *      - Zinc downpipe #3 at `t = 29.60` (`y = -0.15..2.60`);
 *      - 2-casement window (each 2x3 panes) `t = 29.73..31.35`, `y = 0.88..1.80`, stone sill;
 *      - High horizontal 1x1 window `t = 31.79..33.51`, `y = 1.76..2.34`, stone sill;
 *      - Zinc downpipe #4 near west corner at `t = 36.67` (`y = -0.15..2.60`).
 *
 * 2. West gable, `new Front(b, P(0, 0), P(0, 13.02))` (`len = 13.02`, `t = v`), read from `rect/west-gable.jpg` and
 *    `aerial-north-up.jpg` (pale shopfront/terrace in foreground and shed are neighbours, not modelled):
 *    - Asymmetric gable: street eave `y = 3.00` (`t = 0`), ridge `y = 13.85` (`t = 8.00`), back eave `y = 7.60` (`t = 13.02`),
 *      with overhanging white-painted rakes (`pink`).
 *    - Square white-framed recessed blind/frosted window `t = 3.90..4.76`, `y = 5.26..6.18` with stone sill, and two small
 *      stone wall vents (`t = 2.75..3.30, y = 4.50..4.82` and `t = 4.02..4.60, y = 7.50..7.82`).
 *    - Row of seven 1x1 attic windows `y = 9.28..10.00` (`w = 0.38`) with stone sills at `t = 6.17, 6.88, 7.59, 8.30, 9.01,
 *      9.72, 10.43`.
 *
 * 3. East wall, `new Front(b, P(37.15, 13.62), P(37.15, 0))` (`len = 13.62`, `t = 13.62 - v`, eave `y = 8.10`), and its
 *    projecting bay (`u = 37.15..38.32, v = 6.73..9.30`, `t = 4.32..6.89`), read from `rect/east.jpg`, `rect/east-sun.jpg`,
 *    `photos/east.jpg`, `photos/east-2025.jpg`, `photos/corner-east-sun.jpg`:
 *    - Ground-floor white-cased glazed bay (`y = 0.15..2.36`, transom `y = 1.02`): 3 lights across the east front (`len = 2.57`),
 *      1 side light on the north return (`len = 1.17`) and 1 side light on the south return (`len = 1.17`); stone belt ledge
 *      `y = 2.46..2.62`; solid brick balcony parapet above (`y = 2.62..4.84`) with dark coping (`y = 4.84..4.94`) and low dark
 *      iron handrail (`y = 5.12..5.18`) on stanchions.
 *    - First-floor 2-leaf white-framed balcony doorway on the main east wall `t = 4.65..6.56`, `y = 3.90..6.18`, topped by an
 *      overhanging dark lintel slab `t = 4.25..6.96`, `y = 6.18..6.34`; small square wall vent at `t = 8.10..8.48`, `y = 4.20..4.56`.
 *    - Corner zinc downpipes at `t = 0.35` (`y = -0.85..7.60`) and `t = 13.28` (`y = -0.15..7.60`), short balcony drainpipe
 *      with hopper at `t = 7.00` (`y = -0.35..3.08`), boxed white eaves (`pink`) and zinc gutter (`copper`).
 *
 * 4. Back wall of the long wing (`v = 13.02, u = 0..28.81`) and flat-roofed back dormer (`u = 1.5..24.5, v = 10.45..12.60`,
 *    top `y = 10.80` from `FACTS.md` laser survey and `aerial-north-up.jpg`): no photo — kept simple with plain windows
 *    (modern annex `u = 17..27, v = 13..19` is another building, not modelled).
 *
 * 5. South gable of the cross wing (`v = 13.62, u = 28.81..37.15`, plus 0.60 m west return `u = 28.81, v = 13.02..13.62`):
 *    no photo — kept simple with plain windows and white gable rakes matching the roof planes.
 *
 * 6. Roofs (`FACTS.md` laser survey, `aerial-north-up.jpg`, `rect/*.jpg`, `photos/*.jpg`):
 *    - Long wing (`u = 0` to cross-wing valleys): front slope `y = 3.00` at `v = 0` to ridge `y = 13.85` at `v = 8.00`;
 *      back slope `y = 13.85` at `v = 8.00` to `y = 7.60` at `v = 13.02`; four brick chimneys on the ridge at `u = 3.6, 11.8,
 *      20.0, 28.0` rising to `y = 15.20` with zinc base flashings, corbelled brick heads and stone caps; twin small boiler
 *      flues on the west front slope (`u = 2.8, v = 3.1`).
 *    - Cross wing (`u = 28.81..37.15, v = 0..13.62`): ridge at `u = 33.06, y = 14.00`, eaves `y = 8.10` at `u = 28.97` and
 *      `u = 37.15` (`y = 7.869` at `u = 28.81`), meeting the long wing in closed north and south valleys; four skylights in two
 *      pairs on the east slope (`v = 11.0, 8.9` and `4.6, 2.3`) plus three skylights on the south-west slope (`aerial-north-up.jpg`).
 */
import type {BuildingTools} from './cultural-builders';
import {Front, deck, opening, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './purmerweg-116-frame';
import {letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];

const BRICK: Col = 'brick';
const TILE: Col = 'slate';
const FRAME: Col = 'white';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';
const DOOR: Col = 'green';
const STONE: Col = 'stone';
const ZINC: Col = 'copper';
const BOARD: Col = 'pink';

const FOOT = -1.0;

// Laser-surveyed roof geometry constants
const U_STRIP_W = 8.20;
const U_CROSS_N = 28.97;
const U_CROSS_S = 28.81;
const U_CRIDGE = 33.06;
const U_EAST = 37.15;
const V_LRIDGE = 8.00;
const V_BACK = 13.02;
const V_SOUTH = 13.62;

const Y_FRONT_EAVE = 3.00;
const Y_LRIDGE = 13.85;
const Y_BACK_EAVE = 7.60;
const Y_CRIDGE = 14.00;
const Y_CEAVE = 8.10;

const K_FRONT = (Y_LRIDGE - Y_FRONT_EAVE) / V_LRIDGE; // 1.35625
const K_BACK = (Y_LRIDGE - Y_BACK_EAVE) / (V_BACK - V_LRIDGE); // 1.24502
const K_CROSS = (Y_CRIDGE - Y_CEAVE) / (U_EAST - U_CRIDGE); // 1.44254

const yFront = (v: number) => Y_FRONT_EAVE + K_FRONT * v;
const yBack = (v: number) => Y_LRIDGE - K_BACK * (v - V_LRIDGE);
const yCrossW = (u: number) => Y_CRIDGE - K_CROSS * (U_CRIDGE - u);
const yCrossE = (u: number) => Y_CRIDGE - K_CROSS * (u - U_CRIDGE);

// Exact roof-plane intersection coordinates (strip, dormer and valleys)
const V_STRIP_MEET = (6.60 - Y_FRONT_EAVE) / K_FRONT; // 2.6544
const V_NVALLEY_0 = (Y_CEAVE - Y_FRONT_EAVE) / K_FRONT; // 3.7604 (at u = 28.97, y = 8.10)
const U_VALLEY_APEX = U_CRIDGE - (Y_CRIDGE - Y_LRIDGE) / K_CROSS; // 32.9560 (at v = 8.00, y = 13.85)
const Y_SW_EAVE = yCrossW(U_CROSS_S); // 7.8692 (at u = 28.81)
const V_SVALLEY_0 = V_LRIDGE + (Y_LRIDGE - Y_SW_EAVE) / K_BACK; // 12.8038 (at u = 28.81)
const V_DORMER_TOP = V_LRIDGE + (Y_LRIDGE - 10.80) / K_BACK; // 10.4498 (at y = 10.80)
const V_DORMER_FRONT = 12.60;

const GABLE_OVER = 0.20;

const N = (u: number, v: number, y: number): P3 => {
  const [x, z] = P(u, v);
  return [x, y, z];
};

export function buildPurmerweg116(b: BuildingTools) {
  buildNorthFront(b);
  buildWestGable(b);
  buildEastWallAndBay(b);
  buildRearWallsAndDormer(b);
  buildSouthGable(b);
  buildRoofCheeks(b);
  buildRoofsAndTrim(b);
  buildChimneys(b);
  buildSkylights(b);
}

/** Recessed small-pane window with 3D glazing bars, outer white frame and bottom rail tying glass to frame. */
function glazeGrid(f: Front, h: Hole, cols: number, rows: number, depth = 0.20, bar = 0.075, muntin = 0.032) {
  f.glaze(h, {frame: FRAME, glass: GLASS, depth, bar, lights: 1, rail: true});
  const t0 = h.t - h.w / 2 + bar;
  const t1 = h.t + h.w / 2 - bar;
  const y0 = h.y0 + bar;
  const y1 = h.y1 - bar;
  for (let i = 1; i < cols; i++) {
    const t = t0 + ((t1 - t0) * i) / cols;
    f.box(t - muntin / 2, t + muntin / 2, y0, y1, -depth, -depth + 0.062, FRAME);
  }
  for (let j = 1; j < rows; j++) {
    const y = y0 + ((y1 - y0) * j) / rows;
    f.box(t0, t1, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.068, FRAME);
  }
}

const stoneSill = (f: Front, h: Hole, out = 0.09) =>
  f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.09, h.y0, 0, out, STONE);

const darkLintel = (f: Front, h: Hole, overhang = 0.38, th = 0.14, out = 0.15) =>
  f.box(h.t - h.w / 2 - overhang, h.t + h.w / 2 + overhang, h.y1, h.y1 + th, 0, out, DARK);

/** Two-casement window where each casement has 2x3 small panes around a wide central mullion. */
function casementPair2x3(f: Front, h: Hole) {
  const depth = 0.20;
  const bar = 0.075;
  f.glaze(h, {frame: FRAME, glass: GLASS, depth, bar, lights: 1, rail: true});
  f.box(h.t - 0.055, h.t + 0.055, h.y0 + bar, h.y1 - bar, -depth, -depth + 0.078, FRAME);
  for (const side of [-1, 1]) {
    const a = side < 0 ? h.t - h.w / 2 + bar : h.t + 0.055;
    const e = side < 0 ? h.t - 0.055 : h.t + h.w / 2 - bar;
    const mid = (a + e) / 2;
    f.box(mid - 0.015, mid + 0.015, h.y0 + bar, h.y1 - bar, -depth, -depth + 0.062, FRAME);
    for (let j = 1; j < 3; j++) {
      const y = h.y0 + bar + ((h.y1 - h.y0 - 2 * bar) * j) / 3;
      f.box(a, e, y - 0.015, y + 0.015, -depth, -depth + 0.068, FRAME);
    }
  }
  stoneSill(f, h, 0.08);
}

/** Three-bay ground-floor classroom window: 2x4 panes below transom y = 1.84, 2x2 panes above (or white vent panel in #1). */
function classroomTriple(f: Front, h: Hole, lintelT0: number, lintelT1: number, ventTopRight = false) {
  const depth = 0.22;
  const bar = 0.08;
  const transomY = 1.84;
  f.glaze(h, {frame: FRAME, glass: GLASS, depth, bar, lights: 1, rail: true});
  const left = h.t - h.w / 2 + bar;
  const right = h.t + h.w / 2 - bar;
  const bayW = (right - left) / 3;
  // Two heavy mullions and one heavy transom
  for (const i of [1, 2]) {
    const m = left + bayW * i;
    f.box(m - 0.05, m + 0.05, h.y0 + bar, h.y1 - bar, -depth, -depth + 0.085, FRAME);
  }
  f.box(left, right, transomY - 0.048, transomY + 0.048, -depth, -depth + 0.088, FRAME);

  for (let bIdx = 0; bIdx < 3; bIdx++) {
    const a = left + bayW * bIdx + (bIdx > 0 ? 0.05 : 0);
    const e = left + bayW * (bIdx + 1) - (bIdx < 2 ? 0.05 : 0);
    const mid = (a + e) / 2;
    // Lower sash: 2x4 panes
    const lo0 = h.y0 + bar;
    const lo1 = transomY - 0.048;
    f.box(mid - 0.015, mid + 0.015, lo0, lo1, -depth, -depth + 0.062, FRAME);
    for (let j = 1; j < 4; j++) {
      const y = lo0 + ((lo1 - lo0) * j) / 4;
      f.box(a, e, y - 0.015, y + 0.015, -depth, -depth + 0.068, FRAME);
    }
    // Upper transom light: 2x2 panes, or white blind ventilation panel with small dark vent on window #1 right bay
    const hi0 = transomY + 0.048;
    const hi1 = h.y1 - bar;
    if (ventTopRight && bIdx === 2) {
      f.box(a, e, hi0, hi1, -depth, -depth + 0.072, BOARD);
      const vy = (hi0 + hi1) / 2;
      f.box(mid - 0.07, mid + 0.07, vy - 0.07, vy + 0.07, -depth + 0.072, -depth + 0.125, DARK);
    } else {
      f.box(mid - 0.015, mid + 0.015, hi0, hi1, -depth, -depth + 0.062, FRAME);
      const ym = (hi0 + hi1) / 2;
      f.box(a, e, ym - 0.015, ym + 0.015, -depth, -depth + 0.068, FRAME);
    }
  }
  stoneSill(f, h, 0.09);
  f.box(lintelT0, lintelT1, h.y1, h.y1 + 0.14, 0, 0.15, DARK);
}

/** Large 3x3 cross-wing north-gable window with bold mullions/transoms and optional lower safety bars. */
function gableTriple3x3(f: Front, h: Hole, guardBars: boolean) {
  const depth = 0.22;
  const bar = 0.095;
  f.glaze(h, {frame: FRAME, glass: GLASS, depth, bar, lights: 1, rail: true});
  const t0 = h.t - h.w / 2 + bar;
  const t1 = h.t + h.w / 2 - bar;
  const y0 = h.y0 + bar;
  const y1 = h.y1 - bar;
  for (const i of [1, 2]) {
    const t = t0 + ((t1 - t0) * i) / 3;
    f.box(t - 0.05, t + 0.05, y0, y1, -depth, -depth + 0.085, FRAME);
  }
  for (const j of [1, 2]) {
    const y = y0 + ((y1 - y0) * j) / 3;
    f.box(t0, t1, y - 0.048, y + 0.048, -depth, -depth + 0.088, FRAME);
  }
  if (guardBars) {
    const span = (t1 - t0) / 3;
    for (let k = 0; k < 3; k++) {
      const a = t0 + span * k;
      const e = t0 + span * (k + 1);
      for (const dy of [0.18, 0.34]) {
        f.box(a, e, y0 + dy - 0.015, y0 + dy + 0.015, -0.14, -0.075, DARK);
      }
    }
  }
  stoneSill(f, h, 0.10);
}

/** Zinc rainwater pipe attached to the wall with mounting collars and optional collector hopper. */
function zincPipe(f: Front, t: number, y0: number, y1: number, hopper = false, o = 0.065) {
  const r = 0.046;
  f.column(t, o, y0, y1, r, ZINC, 10);
  const steps = Math.max(2, Math.round((y1 - y0) / 1.9));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.25 + ((y1 - y0 - 0.45) * i) / steps;
    f.box(t - 0.035, t + 0.035, y - 0.025, y + 0.025, 0, o + r + 0.012, ZINC);
  }
  if (hopper) {
    f.box(t - 0.13, t + 0.13, y1 - 0.02, y1 + 0.16, 0, o + 0.12, ZINC);
  }
}

/**
 * Overhanging white-painted bargeboards (`pink`) closing both slopes of a gable front without touching the tile plane:
 * under-cloak soffit (`o = 0..0.20`) sits 16 cm below the tiles, while the outer wind-board (`o = 0.20..0.28`) wraps 5 cm
 * above the tile edge at `o = 0.20` with a 5 cm proud crown fillet (`o = 0.28..0.33`).
 */
function gableRakes(f: Front, tLeft: number, yLeft: number, tApex: number, yApex: number, tRight: number, yRight: number, drop = 0.32) {
  const shift = (dy: number): P2[] => [[tLeft, yLeft + dy], [tApex, yApex + dy * 1.15], [tRight, yRight + dy]];
  f.slab([...shift(-drop), ...shift(-0.16).reverse()], 0, GABLE_OVER, BOARD);
  f.slab([...shift(-drop), ...shift(0.05).reverse()], GABLE_OVER, GABLE_OVER + 0.08, BOARD);
  f.slab([...shift(-0.04), ...shift(0.05).reverse()], GABLE_OVER + 0.08, GABLE_OVER + 0.13, BOARD);
}

/** Double brown wooden entrance doors (`green`) with recessed 2x4 glazed lights, step, canopy, sign and mailbox. */
function buildEntrance(f: Front, door: Hole) {
  const depth = 0.22;
  const bar = 0.09;
  const inner = opening(door.t - door.w / 2 + bar, door.t + door.w / 2 - bar, door.y0, door.y1 - bar);
  // White outer door frame inside brick reveal
  f.face(outline(door), [outline(inner)], -0.13, FRAME);
  f.rim(outline(inner), -depth, -0.13, FRAME, true);
  // Two glazed window openings cut in the brown wooden door leaves
  const leafLights = [
    opening(10.12, 10.52, 0.46, 1.80),
    opening(10.94, 11.34, 0.46, 1.80),
  ];
  f.face(outline(inner), leafLights.map(l => outline(l)), -depth, DOOR);
  for (const l of leafLights) {
    f.rim(outline(l), -0.28, -depth, DOOR, true);
    f.face(outline(l), [], -0.28, GLASS);
    const xm = l.t;
    f.box(xm - 0.014, xm + 0.014, l.y0, l.y1, -0.28, -0.22, DOOR);
    for (let j = 1; j < 4; j++) {
      const y = l.y0 + ((l.y1 - l.y0) * j) / 4;
      f.box(l.t - l.w / 2, l.t + l.w / 2, y - 0.014, y + 0.014, -0.28, -0.215, DOOR);
    }
  }
  // Centre meeting rail, dark kickplate and silver handles
  f.box(door.t - 0.02, door.t + 0.02, door.y0, inner.y1, -depth, -0.165, DARK);
  f.box(inner.t - inner.w / 2, inner.t + inner.w / 2, door.y0, door.y0 + 0.28, -depth, -0.168, DARK);
  for (const s of [-1, 1]) {
    f.box(door.t + s * 0.08 - 0.015, door.t + s * 0.08 + 0.015, 0.94, 1.16, -depth, -0.145, ZINC);
  }
  // Stone step, asymmetric dark entrance canopy, PurmerCollege signboard, mailbox and 116 plaque
  f.box(9.65, 11.80, FOOT, 0.02, 0, 0.44, STONE);
  f.box(8.66, 12.26, 2.24, 2.42, 0, 0.76, DARK);
  f.box(8.93, 12.20, 3.12, 3.64, 0, 0.07, BOARD);
  f.box(9.08, 9.52, 3.20, 3.56, 0.07, 0.12, DARK);
  letters(f, 'PURMERCOLLEGE', 10.82, 3.29, 0.17, 2.15, 0.07, 0.12, DARK);
  f.box(12.43, 12.80, 0.88, 1.20, 0, 0.14, ZINC);
  f.box(12.93, 13.20, 1.66, 1.88, 0, 0.05, BOARD);
  letters(f, '116', 13.065, 1.71, 0.11, 0.22, 0.05, 0.10, DARK);
}

/** Street front (north): cross-wing gable, central classroom/entrance front with 19-window strip, and low west eave. */
function buildNorthFront(b: BuildingTools) {
  const f = new Front(b, P(U_EAST, 0), P(0, 0));

  // Cross-wing north gable openings (t = 0..8.18)
  const gableLo = opening(2.52, 6.48, 0.25, 2.78);
  const gableHi = opening(2.52, 6.48, 4.42, 6.92);
  const gableSlits = [3.86, 4.50, 5.14].map(t => ({t, w: 0.36, y0: 9.25, y1: 10.42}));

  // Central ground-floor openings (t = 8.18..28.95)
  const door = opening(9.86, 11.60, 0.02, 2.14);
  const smallMid = opening(13.32, 14.98, 0.80, 1.72);
  const class1 = opening(16.10, 18.86, 0.58, 2.50);
  const class2 = opening(20.32, 23.08, 0.58, 2.50);
  const class3 = opening(24.50, 27.26, 0.58, 2.50);

  // Upper white window strip: 10 windows left of pipe t = 19.55 (#2 dropped), 9 right of pipe
  const stripCentresLeft = [9.50, 10.58, 11.66, 12.71, 13.76, 14.81, 15.86, 16.91, 17.96, 19.01];
  const stripCentresRight = [20.13, 21.16, 22.19, 23.22, 24.25, 25.28, 26.31, 27.34, 28.37];
  const stripCentres = [...stripCentresLeft, ...stripCentresRight];
  const stripHoles: Hole[] = stripCentres.map((t, idx) =>
    idx === 1 ? {t, w: 0.86, y0: 4.54, y1: 6.36} : {t, w: 0.80, y0: 5.14, y1: 6.36},
  );

  // Low-eave western openings (t = 28.95..37.15)
  const smallWest = opening(29.73, 31.35, 0.88, 1.80);
  const highWest = opening(31.79, 33.51, 1.76, 2.34);

  const allHoles: Hole[] = [
    gableLo, gableHi, ...gableSlits,
    door, smallMid, class1, class2, class3,
    ...stripHoles,
    smallWest, highWest,
  ];

  // Unified north brick slabWall (0.35 m thick inward), stepped cleanly across all three roof zones
  const northRing: P2[] = [
    [0, FOOT],
    [37.15, FOOT],
    [37.15, 2.98],
    [28.95, 2.98],
    [28.95, 6.60],
    [8.18, 6.60],
    [8.18, 8.08],
    [4.09, 13.98],
    [0, 8.08],
  ];
  slabWall(f, northRing, allHoles, BRICK, 0.22);

  // Gable windows, street plaque and gable rakes
  gableTriple3x3(f, gableLo, false);
  gableTriple3x3(f, gableHi, true);
  for (const s of gableSlits) {
    glazeGrid(f, s, 1, 1, 0.20, 0.055);
    stoneSill(f, s, 0.08);
  }
  f.box(0.18, 0.66, 1.84, 2.04, 0, 0.055, DARK);
  const rakeDrop = K_CROSS * 0.30;
  gableRakes(f, -0.30, Y_CEAVE - rakeDrop, 4.09, Y_CRIDGE, 8.48, Y_CEAVE - rakeDrop);

  // Central ground-floor entrance, windows and spandrel stone vents
  buildEntrance(f, door);
  casementPair2x3(f, smallMid);
  classroomTriple(f, class1, 15.65, 19.21, true);
  classroomTriple(f, class2, 19.95, 23.43, false);
  classroomTriple(f, class3, 24.13, 27.61, false);
  for (const vt of [14.30, 22.85]) {
    f.box(vt - 0.12, vt + 0.12, 3.84, 4.10, 0, 0.055, STONE);
  }

  // White-painted upper window strip cladding (`pink`, 10 cm proud of brick, cut around all 19 window holes)
  const stripRing: P2[] = [
    [8.50, 4.98],
    [9.96, 4.98],
    [9.96, 4.48],
    [11.20, 4.48],
    [11.20, 4.98],
    [28.95, 4.98],
    [28.95, 6.50],
    [8.50, 6.50],
  ];
  f.slab(stripRing, 0, 0.10, BOARD, stripHoles.map(h => outline(h)));
  // Sill bands, dropped stairwell console ledge, vertical pilasters, frieze vents and overhanging cornice
  f.box(8.48, 9.96, 4.96, 5.08, 0.10, 0.16, BOARD);
  f.box(11.20, 28.97, 4.96, 5.08, 0.10, 0.16, BOARD);
  f.run([[0, 4.28], [0.20, 4.28], [0.28, 4.38], [0.28, 4.48], [0, 4.48]], 9.80, 11.36, BOARD);
  for (let i = 0; i < stripHoles.length; i++) {
    const h = stripHoles[i];
    glazeGrid(f, h, 3, i === 1 ? 5 : 3, 0.14, 0.06, 0.026);
    // Small dark ventilation slot in the frieze above each window under the cornice
    f.box(h.t - 0.11, h.t + 0.11, 6.41, 6.46, 0.10, 0.155, DARK);
    if (i + 1 < stripHoles.length) {
      const mid = (h.t + h.w / 2 + (stripHoles[i + 1].t - stripHoles[i + 1].w / 2)) / 2;
      f.box(mid - 0.045, mid + 0.045, 5.08, 6.48, 0.10, 0.155, BOARD);
    }
  }
  f.box(8.50, 8.95, 5.08, 6.48, 0.10, 0.155, BOARD);
  f.box(28.80, 28.95, 5.08, 6.48, 0.10, 0.155, BOARD);
  f.run([[0, 6.48], [0.34, 6.48], [0.38, 6.58], [0.38, 6.70], [0, 6.70]], 8.18, 29.23, BOARD);
  f.run([[0.32, 6.68], [0.43, 6.68], [0.45, 6.78], [0.34, 6.78]], 8.18, 29.25, ZINC);

  // Low-eave western windows, boxed eaves and gutter (t = 28.95..37.15 + 0.20)
  casementPair2x3(f, smallWest);
  glazeGrid(f, highWest, 1, 1, 0.18, 0.075);
  stoneSill(f, highWest, 0.08);
  const yLowOut = Y_FRONT_EAVE - K_FRONT * 0.30;
  f.run([[0, yLowOut - 0.11], [0.30, yLowOut - 0.11], [0.30, yLowOut], [0, yLowOut]], 28.95, 37.15 + GABLE_OVER, BOARD);
  f.run([[0.28, yLowOut - 0.08], [0.40, yLowOut - 0.08], [0.42, yLowOut + 0.04], [0.30, yLowOut + 0.04]], 28.95, 37.15 + GABLE_OVER, ZINC);

  // North rainwater downpipes: corner, left of entrance, mid-facade stepping over strip, and two on the west stretch
  zincPipe(f, 0.16, -0.15, 7.58);
  zincPipe(f, 8.76, -0.15, 4.82, true);
  // Mid-facade pipe at t = 19.55 steps out over the white strip and into the cornice gutter
  zincPipe(f, 19.55, -0.15, 4.94, false, 0.065);
  f.box(19.50, 19.60, 4.90, 5.02, 0.03, 0.23, ZINC);
  f.column(19.55, 0.20, 4.98, 6.48, 0.046, ZINC, 10);
  f.box(19.50, 19.60, 6.44, 6.54, 0.16, 0.41, ZINC);
  f.column(19.55, 0.37, 6.50, 6.72, 0.046, ZINC, 10);
  zincPipe(f, 29.60, -0.15, 2.55);
  zincPipe(f, 36.67, -0.15, 2.55);
}

/** West gable (`t = v = 0..13.02`): square mid-level blind/frosted window, 7 attic slits, stone vents and white rakes. */
function buildWestGable(b: BuildingTools) {
  const f = new Front(b, P(0, 0), P(0, V_BACK));
  const sqWin = opening(3.90, 4.76, 5.26, 6.18);
  const atticRow: Hole[] = [6.17, 6.88, 7.59, 8.30, 9.01, 9.72, 10.43].map(t => ({
    t,
    w: 0.38,
    y0: 9.28,
    y1: 10.00,
  }));

  const westRing: P2[] = [
    [0, FOOT],
    [V_BACK, FOOT],
    [V_BACK, Y_BACK_EAVE - 0.02],
    [V_LRIDGE, Y_LRIDGE - 0.02],
    [0, Y_FRONT_EAVE - 0.02],
  ];
  slabWall(f, westRing, [sqWin, ...atticRow], BRICK, 0.20);

  // Square window has white frame and recessed pale blind/frosted panel
  f.glaze(sqWin, {frame: FRAME, glass: GLASS, depth: 0.18, bar: 0.08, lights: 1, rail: true});
  f.box(sqWin.t - sqWin.w / 2 + 0.08, sqWin.t + sqWin.w / 2 - 0.08, sqWin.y0 + 0.08, sqWin.y1 - 0.08, -0.18, -0.125, BOARD);
  stoneSill(f, sqWin, 0.08);

  for (const h of atticRow) {
    glazeGrid(f, h, 1, 1, 0.18, 0.055);
    stoneSill(f, h, 0.08);
  }
  f.box(2.75, 3.30, 4.50, 4.82, 0, 0.055, STONE);
  f.box(4.02, 4.60, 7.50, 7.82, 0, 0.055, STONE);

  gableRakes(
    f,
    -0.30,
    Y_FRONT_EAVE - K_FRONT * 0.30,
    V_LRIDGE,
    Y_LRIDGE,
    V_BACK + 0.28,
    Y_BACK_EAVE - K_BACK * 0.28,
  );
}

/** East wall (`t = 13.62 - v`) plus projecting ground-floor glazed bay and upper brick balcony (`u = 37.15..38.32, v = 6.73..9.30`). */
function buildEastWallAndBay(b: BuildingTools) {
  const f = new Front(b, P(U_EAST, V_SOUTH), P(U_EAST, 0));
  const balcDoor = opening(4.65, 6.56, 3.90, 6.18);

  slabWall(f, rect(0, V_SOUTH, FOOT, Y_CEAVE - 0.02), [balcDoor], BRICK, 0.22);

  // Two-leaf white balcony doorway and wide overhanging dark lintel
  f.glaze(balcDoor, {frame: FRAME, glass: GLASS, depth: 0.20, bar: 0.085, lights: 1, rail: true});
  f.box(balcDoor.t - 0.055, balcDoor.t + 0.055, balcDoor.y0 + 0.085, balcDoor.y1 - 0.085, -0.20, -0.125, FRAME);
  darkLintel(f, balcDoor, 0.40, 0.16, 0.18);

  // Small square wall vent to the right of the balcony
  f.box(8.10, 8.48, 4.20, 4.56, 0, 0.055, STONE);

  // Boxed white eaves, zinc gutter and three east rainwater downpipes
  const yEastOut = Y_CEAVE - K_CROSS * 0.30;
  f.run([[0, yEastOut - 0.12], [0.30, yEastOut - 0.12], [0.30, yEastOut], [0, yEastOut]], -GABLE_OVER, V_SOUTH + GABLE_OVER, BOARD);
  f.run([[0.28, yEastOut - 0.09], [0.40, yEastOut - 0.09], [0.42, yEastOut + 0.04], [0.30, yEastOut + 0.04]], -GABLE_OVER, V_SOUTH + GABLE_OVER, ZINC);
  zincPipe(f, 0.35, -0.85, yEastOut - 0.12);
  zincPipe(f, 7.00, -0.35, 2.94, true);
  zincPipe(f, 13.28, -0.15, yEastOut - 0.12);

  // Projecting bay (u = 37.15..38.32, v = 6.73..9.30): three 0.35 m slabWalls up to brick balcony parapet y = 4.84
  const uOut = 38.32;
  const vN = 6.73;
  const vS = 9.30;
  const bayS = new Front(b, P(U_EAST, vS), P(uOut, vS)); // len 1.17
  const bayE = new Front(b, P(uOut, vS), P(uOut, vN)); // len 2.57
  const bayN = new Front(b, P(uOut, vN), P(U_EAST, vN)); // len 1.17

  const sideLight = opening(0.21, 0.96, 0.15, 2.36);
  const frontLights = [
    opening(0.22, 0.88, 0.15, 2.36),
    opening(0.955, 1.615, 0.15, 2.36),
    opening(1.69, 2.35, 0.15, 2.36),
  ];

  slabWall(bayS, rect(0, bayS.len, FOOT, 4.84), [sideLight], BRICK, 0.18);
  slabWall(bayE, rect(0, bayE.len, FOOT, 4.84), frontLights, BRICK, 0.18);
  slabWall(bayN, rect(0, bayN.len, FOOT, 4.84), [sideLight], BRICK, 0.18);

  // White ground-floor timber casing (`pink`, 6 cm proud, kept 5 cm off the main brick wall at corners)
  bayS.slab(rect(0.05, bayS.len, 0.04, 2.46), 0, 0.06, BOARD, [outline(sideLight)]);
  bayN.slab(rect(0, bayN.len - 0.05, 0.04, 2.46), 0, 0.06, BOARD, [outline(sideLight)]);
  bayE.slab(rect(-0.06, bayE.len + 0.06, 0.04, 2.46), 0, 0.06, BOARD, frontLights.map(h => outline(h)));

  const glazeBayLight = (bf: Front, h: Hole) => {
    bf.glaze(h, {frame: FRAME, glass: GLASS, depth: 0.14, bar: 0.065, lights: 1, rail: true});
    bf.box(h.t - h.w / 2 + 0.065, h.t + h.w / 2 - 0.065, 0.98, 1.06, -0.14, -0.068, FRAME);
  };
  glazeBayLight(bayS, sideLight);
  glazeBayLight(bayN, sideLight);
  for (const h of frontLights) glazeBayLight(bayE, h);

  // Stone belt ledge between ground-floor white bay and brick balcony parapet
  bayS.box(0.05, bayS.len + 0.07, 2.46, 2.60, 0, 0.08, STONE);
  bayN.box(-0.07, bayN.len - 0.05, 2.46, 2.60, 0, 0.08, STONE);
  bayE.box(-0.08, bayE.len + 0.08, 2.46, 2.60, 0, 0.08, STONE);

  // Closed balcony floor deck, stone parapet coping and low dark iron handrail on short stanchions
  deck(b, [P(U_EAST, vN), P(uOut, vN), P(uOut, vS), P(U_EAST, vS)], 3.85, STONE);
  bayS.box(0.05, bayS.len + 0.06, 4.84, 4.94, -0.35, 0.06, STONE);
  bayN.box(-0.06, bayN.len - 0.05, 4.84, 4.94, -0.35, 0.06, STONE);
  bayE.box(-0.06, bayE.len + 0.06, 4.84, 4.94, -0.35, 0.06, STONE);

  // Iron handrail (y = 5.13..5.18) and vertical stanchions around the three balcony sides
  solid(bayS, 0.15, bayS.len - 0.02, 5.13, 5.18, -0.06, -0.01, DARK);
  solid(bayN, 0.02, bayN.len - 0.15, 5.13, 5.18, -0.06, -0.01, DARK);
  solid(bayE, 0.02, bayE.len - 0.02, 5.13, 5.18, -0.06, -0.01, DARK);
  for (const t of [0.24, 0.74]) {
    solid(bayS, t - 0.02, t + 0.02, 4.94, 5.14, -0.06, -0.01, DARK);
    solid(bayN, bayN.len - t - 0.02, bayN.len - t + 0.02, 4.94, 5.14, -0.06, -0.01, DARK);
  }
  for (const t of [0.06, 0.67, 1.285, 1.90, 2.51]) {
    solid(bayE, t - 0.02, t + 0.02, 4.94, 5.14, -0.06, -0.01, DARK);
  }
}

/** Back wall of the long wing (`v = 13.02`) and back dormer (`u = 1.5..24.5, v = 12.60`): no photo — simple plain windows. */
function buildRearWallsAndDormer(b: BuildingTools) {
  // Back wall (no photo): plain two-storey window rhythm
  const back = new Front(b, P(0, V_BACK), P(U_CROSS_S, V_BACK));
  const cols = [2.8, 7.0, 11.2, 15.4, 19.6, 23.8];
  const backHoles: Hole[] = [
    ...cols.map(t => ({t, w: 1.40, y0: 0.75, y1: 2.45})),
    ...cols.map(t => ({t, w: 1.40, y0: 4.15, y1: 5.85})),
  ];
  slabWall(back, rect(0, back.len, FOOT, Y_BACK_EAVE - 0.02), backHoles, BRICK, 0.20);
  for (const h of backHoles) {
    glazeGrid(back, h, 2, 2, 0.18, 0.075);
    stoneSill(back, h, 0.08);
  }
  const yBackOut = Y_BACK_EAVE - K_BACK * 0.28;
  back.run([[0, yBackOut - 0.12], [0.28, yBackOut - 0.12], [0.28, yBackOut], [0, yBackOut]], -GABLE_OVER, back.len, BOARD);
  back.run([[0.26, yBackOut - 0.09], [0.38, yBackOut - 0.09], [0.40, yBackOut + 0.04], [0.28, yBackOut + 0.04]], -GABLE_OVER, back.len, ZINC);

  // Long flat-roofed dormer on the back slope (u = 1.5..24.5, v = 10.45..12.60, flat top y = 10.80; no photo)
  const dormer = new Front(b, P(1.50, V_DORMER_FRONT), P(24.50, V_DORMER_FRONT));
  const dCols = [2.3, 6.1, 9.9, 13.7, 17.5, 20.8];
  const dHoles: Hole[] = dCols.map(t => ({t, w: 1.20, y0: 8.85, y1: 10.20}));
  slabWall(dormer, rect(0, dormer.len, 7.95, 10.72), dHoles, BRICK, 0.18);
  dormer.slab(rect(0, dormer.len, 8.20, 10.72), 0, 0.08, BOARD, dHoles.map(h => outline(h)));
  for (const h of dHoles) glazeGrid(dormer, h, 2, 2, 0.14, 0.065);
  dormer.run([[0, 10.66], [0.24, 10.66], [0.26, 10.80], [0, 10.80]], -0.12, dormer.len + 0.12, BOARD);
}

/** South gable of the cross wing (`v = 13.62, u = 28.81..37.15`): no photo — simple plain windows and white rakes. */
function buildSouthGable(b: BuildingTools) {
  const f = new Front(b, P(U_CROSS_S, V_SOUTH), P(U_EAST, V_SOUTH));
  const tApex = U_CRIDGE - U_CROSS_S; // 4.25
  const holes: Hole[] = [
    {t: 2.55, w: 1.35, y0: 0.75, y1: 2.45},
    {t: 5.85, w: 1.35, y0: 0.75, y1: 2.45},
    {t: 2.55, w: 1.35, y0: 4.25, y1: 5.95},
    {t: 5.85, w: 1.35, y0: 4.25, y1: 5.95},
    {t: tApex, w: 0.80, y0: 9.20, y1: 10.30},
  ];
  const ring: P2[] = [
    [0, FOOT],
    [f.len, FOOT],
    [f.len, Y_CEAVE - 0.02],
    [tApex, Y_CRIDGE - 0.02],
    [0, Y_SW_EAVE - 0.02],
  ];
  slabWall(f, ring, holes, BRICK, 0.20);
  for (const h of holes) {
    glazeGrid(f, h, 2, 2, 0.18, 0.075);
    stoneSill(f, h, 0.08);
  }
  gableRakes(
    f,
    -0.28,
    Y_SW_EAVE - K_CROSS * 0.28,
    tApex,
    Y_CRIDGE,
    f.len + 0.30,
    Y_CEAVE - K_CROSS * 0.30,
  );
}

/** Cheek and return walls closing every step between the intersecting roofs and wings so zero sky gaps exist. */
function buildRoofCheeks(b: BuildingTools) {
  // 1. Cross-wing north-west brick step wall above the white strip (u = 28.97, v = 0..3.7604, y = 6.50..8.08)
  const nwStep = new Front(b, P(U_CROSS_N, 0), P(U_CROSS_N, V_NVALLEY_0));
  const yNwOut = Y_CEAVE - K_CROSS * 0.30;
  nwStep.prism([[0, 6.50], [V_STRIP_MEET, 6.50], [V_NVALLEY_0, Y_CEAVE - 0.02], [0, Y_CEAVE - 0.02]], -0.35, 0, BRICK);
  nwStep.run([[0, yNwOut - 0.12], [0.30, yNwOut - 0.12], [0.30, yNwOut], [0, yNwOut]], -GABLE_OVER, V_NVALLEY_0, BOARD);
  nwStep.run([[0.28, yNwOut - 0.09], [0.40, yNwOut - 0.09], [0.42, yNwOut + 0.04], [0.30, yNwOut + 0.04]], -GABLE_OVER, V_NVALLEY_0, ZINC);

  // 2. West cheek of the tall front wall and white window strip at u = 8.20 (v = 0..2.72)
  const stripCheek = new Front(b, P(U_STRIP_W, 0), P(U_STRIP_W, 2.75));
  const vMid = (5.00 - Y_FRONT_EAVE) / K_FRONT; // 1.4747
  stripCheek.prism([[0, 2.95], [vMid + 0.05, 5.00], [0, 5.00]], -0.35, 0, BRICK);
  stripCheek.prism([[-0.10, 4.98], [vMid, 4.98], [2.72, 6.66], [-0.10, 6.66]], -0.30, 0, BOARD);
  stripCheek.run([[0, 6.48], [0.28, 6.48], [0.30, 6.70], [0, 6.70]], 0, 2.72, BOARD);

  // 3. Cross-wing south-west 0.60 m return wall (u = 28.81, v = 12.804..13.62)
  const swRet = new Front(b, P(U_CROSS_S, V_SVALLEY_0), P(U_CROSS_S, V_SOUTH));
  const tBack = V_BACK - V_SVALLEY_0; // 0.2162
  const swRing: P2[] = [
    [tBack, FOOT],
    [swRet.len, FOOT],
    [swRet.len, Y_SW_EAVE - 0.02],
    [0, Y_SW_EAVE - 0.02],
    [0, 7.52],
    [tBack, 7.52],
  ];
  slabWall(swRet, swRing, [], BRICK, 0.18);
  const ySwOut = Y_SW_EAVE - K_CROSS * 0.28;
  swRet.run([[0, ySwOut - 0.12], [0.28, ySwOut - 0.12], [0.28, ySwOut], [0, ySwOut]], tBack, swRet.len + GABLE_OVER, BOARD);

  // 4. Back dormer west and east triangular cheeks (u = 1.50 and u = 24.50, v = 10.45..12.60)
  const dLen = V_DORMER_FRONT - V_DORMER_TOP;
  const dWest = new Front(b, P(1.50, V_DORMER_TOP), P(1.50, V_DORMER_FRONT));
  dWest.prism([[0, 10.78], [dLen, yBack(V_DORMER_FRONT) - 0.04], [dLen, 10.78]], -0.25, 0, BOARD);
  const dEast = new Front(b, P(24.50, V_DORMER_FRONT), P(24.50, V_DORMER_TOP));
  dEast.prism([[0, yBack(V_DORMER_FRONT) - 0.04], [dLen, 10.78], [0, 10.78]], -0.25, 0, BOARD);
}

/** Closed red-tile (`slate`) roof planes decomposed into strictly convex quads meeting cleanly at both valleys, plus ridges and flat decks. */
function buildRoofsAndTrim(b: BuildingTools) {
  // Flat zinc decks abutting the inner edge of the white cornices (zero coplanar overlap)
  deck(b, [P(U_STRIP_W, 0), P(U_CROSS_N, 0), P(U_CROSS_N, 2.72), P(U_STRIP_W, 2.72)], 6.70, ZINC);
  deck(b, [P(1.50, V_DORMER_TOP), P(24.50, V_DORMER_TOP), P(24.50, V_DORMER_FRONT), P(1.50, V_DORMER_FRONT)], 10.80, ZINC);

  // Long-wing front (north) roof: 3 convex quads
  const F = (u: number, v: number) => N(u, v, yFront(v));
  roof(b, [F(-GABLE_OVER, -0.30), F(U_STRIP_W, -0.30), F(U_STRIP_W, V_LRIDGE), F(-GABLE_OVER, V_LRIDGE)], TILE);
  roof(b, [F(U_STRIP_W, V_STRIP_MEET), F(U_CROSS_N, V_STRIP_MEET), F(U_CROSS_N, V_NVALLEY_0), F(U_STRIP_W, V_NVALLEY_0)], TILE);
  roof(b, [F(U_STRIP_W, V_NVALLEY_0), F(U_CROSS_N, V_NVALLEY_0), F(U_VALLEY_APEX, V_LRIDGE), F(U_STRIP_W, V_LRIDGE)], TILE);

  // Long-wing back (south) roof around the dormer: 5 convex quads
  const B = (u: number, v: number) => N(u, v, yBack(v));
  const vBackOut = V_BACK + 0.28;
  roof(b, [B(-GABLE_OVER, V_LRIDGE), B(1.50, V_LRIDGE), B(1.50, vBackOut), B(-GABLE_OVER, vBackOut)], TILE);
  roof(b, [B(1.50, V_LRIDGE), B(24.50, V_LRIDGE), B(24.50, V_DORMER_TOP), B(1.50, V_DORMER_TOP)], TILE);
  roof(b, [B(1.50, V_DORMER_FRONT), B(24.50, V_DORMER_FRONT), B(24.50, vBackOut), B(1.50, vBackOut)], TILE);
  roof(b, [B(24.50, V_LRIDGE), B(U_VALLEY_APEX, V_LRIDGE), B(U_CROSS_S, V_SVALLEY_0), B(24.50, V_SVALLEY_0)], TILE);
  roof(b, [B(24.50, V_SVALLEY_0), B(U_CROSS_S, V_SVALLEY_0), B(U_CROSS_S, vBackOut), B(24.50, vBackOut)], TILE);

  // Cross-wing west roof: 6 convex quads sharing the exact north and south valley edges
  const CW = (u: number, v: number) => N(u, v, yCrossW(u));
  const vNorthOut = -GABLE_OVER;
  const vSouthOut = V_SOUTH + GABLE_OVER;
  roof(b, [CW(U_CROSS_N - 0.30, vNorthOut), CW(U_CROSS_N, vNorthOut), CW(U_CROSS_N, V_NVALLEY_0), CW(U_CROSS_N - 0.30, V_NVALLEY_0)], TILE);
  roof(b, [CW(U_CROSS_N, vNorthOut), CW(U_CRIDGE, vNorthOut), CW(U_CRIDGE, V_NVALLEY_0), CW(U_CROSS_N, V_NVALLEY_0)], TILE);
  roof(b, [CW(U_CROSS_N, V_NVALLEY_0), CW(U_CRIDGE, V_NVALLEY_0), CW(U_CRIDGE, V_LRIDGE), CW(U_VALLEY_APEX, V_LRIDGE)], TILE);
  roof(b, [CW(U_VALLEY_APEX, V_LRIDGE), CW(U_CRIDGE, V_LRIDGE), CW(U_CRIDGE, V_SVALLEY_0), CW(U_CROSS_S, V_SVALLEY_0)], TILE);
  roof(b, [CW(U_CROSS_S, V_SVALLEY_0), CW(U_CRIDGE, V_SVALLEY_0), CW(U_CRIDGE, vSouthOut), CW(U_CROSS_S, vSouthOut)], TILE);
  roof(b, [CW(U_CROSS_S - 0.28, V_BACK), CW(U_CROSS_S, V_BACK), CW(U_CROSS_S, vSouthOut), CW(U_CROSS_S - 0.28, vSouthOut)], TILE);

  // Cross-wing east roof: 1 convex quad
  const CE = (u: number, v: number) => N(u, v, yCrossE(u));
  roof(b, [CE(U_CRIDGE, vNorthOut), CE(U_EAST + 0.30, vNorthOut), CE(U_EAST + 0.30, vSouthOut), CE(U_CRIDGE, vSouthOut)], TILE);

  // Ridge tiles along both ridges, seated deeply into both slopes so zero underside gap shows
  const lRidge = new Front(b, P(-GABLE_OVER, V_LRIDGE), P(U_VALLEY_APEX, V_LRIDGE));
  solid(lRidge, 0, lRidge.len, Y_LRIDGE - 0.24, Y_LRIDGE + 0.10, -0.14, 0.14, TILE);
  for (let t = 0.15; t < lRidge.len - 0.15; t += 0.35) {
    solid(lRidge, t - 0.07, t + 0.07, Y_LRIDGE - 0.26, Y_LRIDGE + 0.14, -0.16, 0.16, TILE);
  }

  const cRidge = new Front(b, P(U_CRIDGE, vNorthOut), P(U_CRIDGE, vSouthOut));
  solid(cRidge, 0, cRidge.len, Y_CRIDGE - 0.24, Y_CRIDGE + 0.10, -0.14, 0.14, TILE);
  for (let t = 0.15; t < cRidge.len - 0.15; t += 0.35) {
    solid(cRidge, t - 0.07, t + 0.07, Y_CRIDGE - 0.26, Y_CRIDGE + 0.14, -0.16, 0.16, TILE);
  }

  // Twin small boiler flues on a sloped zinc flashing apron on the west front roof slope (`rect/front-right.jpg`, `rect/west-gable.jpg`)
  const flueSlope = new Front(b, P(2.80, 0), P(2.80, V_LRIDGE));
  flueSlope.prism([[2.85, yFront(2.85) - 0.08], [3.45, yFront(3.45) - 0.08], [3.45, yFront(3.45) + 0.12], [2.85, yFront(2.85) + 0.12]], -0.36, 0.36, ZINC);
  const fy = yFront(3.15);
  flueSlope.column(3.15, -0.16, fy - 0.05, fy + 0.58, 0.055, ZINC, 8);
  flueSlope.column(3.15, 0.16, fy - 0.05, fy + 0.58, 0.055, ZINC, 8);
  solid(flueSlope, 3.06, 3.24, fy + 0.58, fy + 0.63, -0.25, -0.07, ZINC);
  solid(flueSlope, 3.06, 3.24, fy + 0.58, fy + 0.63, 0.07, 0.25, ZINC);
}

/** Four brick chimneys on the long-wing ridge (`u = 3.6, 11.8, 20.0, 28.0`) with zinc base flashing, corbelled heads and stone caps. */
function buildChimneys(b: BuildingTools) {
  for (const u of [3.6, 11.8, 20.0, 28.0]) {
    // Cross-ridge front (`t = v`, `o` along `-u`) so the zinc saddle collar hugs both roof slopes cleanly
    const cf = new Front(b, P(u, 0), P(u, V_BACK));
    const v0 = V_LRIDGE - 0.76;
    const v1 = V_LRIDGE + 0.76;
    const collar: P2[] = [
      [v0, yFront(v0) - 0.10],
      [v1, yBack(v1) - 0.10],
      [v1, yBack(v1) + 0.14],
      [V_LRIDGE, Y_LRIDGE + 0.16],
      [v0, yFront(v0) + 0.14],
    ];
    cf.prism(collar, -0.54, 0.54, ZINC);

    // Main brick shaft (`0.96 m` along ridge x `1.40 m` across ridge) and three oversailing brick courses
    solid(cf, V_LRIDGE - 0.70, V_LRIDGE + 0.70, 12.60, 14.86, -0.48, 0.48, BRICK);
    solid(cf, V_LRIDGE - 0.73, V_LRIDGE + 0.73, 14.86, 14.94, -0.51, 0.51, BRICK);
    solid(cf, V_LRIDGE - 0.76, V_LRIDGE + 0.76, 14.94, 15.02, -0.54, 0.54, BRICK);
    solid(cf, V_LRIDGE - 0.79, V_LRIDGE + 0.79, 15.02, 15.10, -0.57, 0.57, BRICK);
    // Stone cap slab (top y = 15.20) and twin short flue pots
    solid(cf, V_LRIDGE - 0.84, V_LRIDGE + 0.84, 15.10, 15.20, -0.62, 0.62, STONE);
    cf.column(V_LRIDGE - 0.28, 0, 15.20, 15.34, 0.10, ZINC, 8);
    cf.column(V_LRIDGE + 0.28, 0, 15.20, 15.34, 0.10, ZINC, 8);
  }
}

/** Sloped roof skylights standing 12 cm proud of the cross-wing tiles (4 in two pairs on east slope, 3 on south-west slope). */
function buildSkylights(b: BuildingTools) {
  const world = new Front(b, [0, 0], [1, 0]);
  const L = Math.hypot(1, K_CROSS);

  const putSkylight = (u0: number, u1: number, v0: number, v1: number, eastSide: boolean) => {
    const dir = eastSide ? 1 : -1;
    const yAt = eastSide ? yCrossE : yCrossW;
    const pt = (u: number, v: number, h: number): P3 =>
      N(u + dir * (K_CROSS / L) * h, v, yAt(u) + h / L);

    const hFlashing = 0.11;
    const hTop = 0.135;
    const hGlass = 0.095;
    const bnd = 0.09;
    const out: [number, number][] = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
    const inn: [number, number][] = [[u0 + bnd, v0 + bnd], [u0 + bnd, v1 - bnd], [u1 - bnd, v1 - bnd], [u1 - bnd, v0 + bnd]];

    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const [ou0, ov0] = out[i];
      const [ou1, ov1] = out[j];
      const [iu0, iv0] = inn[i];
      const [iu1, iv1] = inn[j];
      // Zinc flashing curb on the tiles, dark upper sash frame and inner reveal down to recessed glass (no bottom face)
      world.quad(pt(ou0, ov0, hFlashing), pt(ou0, ov0, 0), pt(ou1, ov1, 0), pt(ou1, ov1, hFlashing), ZINC);
      world.quad(pt(ou0, ov0, hTop), pt(ou0, ov0, hFlashing), pt(ou1, ov1, hFlashing), pt(ou1, ov1, hTop), DARK);
      world.quad(pt(iu0, iv0, hTop), pt(ou0, ov0, hTop), pt(ou1, ov1, hTop), pt(iu1, iv1, hTop), DARK);
      world.quad(pt(iu1, iv1, hTop), pt(iu1, iv1, hGlass), pt(iu0, iv0, hGlass), pt(iu0, iv0, hTop), DARK);
    }
    world.quad(
      pt(inn[0][0], inn[0][1], hGlass),
      pt(inn[1][0], inn[1][1], hGlass),
      pt(inn[2][0], inn[2][1], hGlass),
      pt(inn[3][0], inn[3][1], hGlass),
      GLASS,
    );
  };

  // Four skylights on the cross-wing east slope in two pairs (`rect/east.jpg`, `photos/east.jpg`, `aerial-north-up.jpg`)
  for (const vc of [11.0, 8.9, 4.6, 2.3]) {
    putSkylight(35.05, 36.10, vc - 0.58, vc + 0.58, true);
  }
  // Three skylights on the cross-wing south-west slope (`aerial-north-up.jpg`)
  for (const vc of [9.35, 10.90, 12.40]) {
    putSkylight(30.25, 31.15, vc - 0.45, vc + 0.45, false);
  }
}
