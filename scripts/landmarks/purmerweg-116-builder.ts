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
 *    - Cross-wing north gable (`t = 0..8.18`, `u = 37.15..28.97`), read from `photos/door-2025.jpg`, `rect/front-gable.jpg` (+0),
 *      `photos/corner-east-sun.jpg` and `photos/corner-north.jpg`:
 *      - Symmetric gable eaves at `y = 8.10` (`t = 0` and `t = 8.18`) rising to apex `y = 14.00` at `t = 4.09` (`u = 33.06`),
 *        with overhanging white-painted rakes (`pink`) ending in level horizontal white returns at both eave feet.
 *      - Asymmetric bay axis shifted right of the gable apex (left brick pier 2.52 m, right pier 1.70 m):
 *        ground-floor 3x3 window `t = 2.52..6.48`, `y = 0.25..2.78` and first-floor 3x3 window `t = 2.52..6.48`, `y = 4.42..6.92`,
 *        both having thick white posts and rails (~0.125 m), inner sash rebates, stone sills, and twin dark horizontal safety bars
 *        fitted between the white mullions across all three lower panes (`photos/door-2025.jpg`);
 *        three narrow 1x1 attic slit windows `y = 9.25..10.42` with thick white frames and stone sills at `t = 3.86, 4.50, 5.14`.
 *      - Corner zinc downpipe (`t = 0.11, y = -0.20..7.54`), blue street-name plaque (`t = 0.24..0.72, y = 1.84..2.04`), and the
 *        2025 white sign panel (`t = 7.65..8.55, y = 1.05..2.00`, `0.90 x 0.95 m`) left of the `t = 8.76` rainwater pipe carrying
 *        a green mark above and a blue mark below, no letters (`photos/door-2025.jpg`; old 2018 banner above the door removed).
 *    - Central long-wing ground floor (`t = 8.18..29.02`, `u = 28.97..8.13`), read from `photos/door-2025.jpg`,
 *      `rect/front-left-2025.jpg` (+8.18), `rect/front-right-2025.jpg` (+13.15), `rect/front-right.jpg` (+21.15), `photos/front-2025.jpg`:
 *      - Zinc downpipe #1 at `t = 8.76` (`y = -0.20..4.84`) rising straight into the white corbel cap of the strip's left pilaster.
 *      - Recessed double brown wooden entrance doors (`green`) in white frame `t = 9.86..11.60`, `y = 0.02..2.14`, tall black
 *        kickplate (`y = 0.02..0.44`), 2x4 small-paned glass light (`y = 0.54..1.80`) per leaf, stone step `t = 9.65..11.80`,
 *        left dark-base brick pier, right stone-capped stoop cheek block (`t = 11.50..12.04, y <= 0.41`), and asymmetric flat dark
 *        entrance canopy `t = 8.66..12.26`, `y = 2.24..2.42`, projecting 0.76 m.
 *      - Wall mailbox `t = 12.43..12.82`, `y = 0.82..1.16`, and `116` house-number plaque `t = 12.94..13.20`, `y = 1.63..1.86`.
 *      - Small 2-casement window (two separate white-framed casements, each 2x3 panes) `t = 13.28..14.92`, `y = 0.80..1.72`, stone sill.
 *      - Three 3-casement classroom windows `y = 0.58..2.50` with stone sills and overhanging dark lintel slabs (`y = 2.50..2.64`),
 *        each holding three separate thick-framed white casements side by side, 2 panes across x 4 panes up (2x3 below the thick
 *        transom at `y = 1.90..2.01` and 2x1 above, with thin glazing bars; top-right of #1 is a white panel with a small dark vent):
 *        #1 `t = 16.08..18.88` (lintel `15.65..19.23`); zinc downpipe #2 at `t = 19.49` stepping over the strip into the cornice;
 *        #2 `t = 20.28..23.08` (lintel `19.90..23.45`); #3 `t = 24.46..27.26` (lintel `24.08..27.63`).
 *    - Upper white window strip (`t = 8.50..29.02`, flat roof top `y = 6.67` behind white cornice `y = 6.70`, reaching back to
 *      `v = 2.66` on the roof slope), read from `rect/front-left-2025.jpg`, `rect/front-right-2025.jpg`, `photos/door-2025.jpg`,
 *      `photos/west-end.jpg`:
 *      - 19 wide windows (~0.84 m of glass and thin bars, 2 panes across x 3 up) separated by narrow white posts (~0.20 m total
 *        white between glass), with wider post at the `t = 19.49` pipe and white corner pilasters at both ends (`t = 8.50..8.96`
 *        and `t = 28.785..29.02`); window #2 (`t = 10.035..10.955`) drops to `y = 4.46..6.38` (2x5 panes, top 3 rows aligned with
 *        neighbours) over a projecting white sill ledge (`y = 4.30..4.46`) on two white end corbels. No dark frieze slots; solid
 *        white overhanging cornice (`pink`), plus one 2x3 window (`v = 0.24..1.10, y = 5.06..6.38`) in the white west side wall.
 *    - Low-eave western stretch (`t = 29.02..37.15`, `u = 8.13..0`, eave `y = 3.00`), read from `rect/front-right.jpg` (+21.15)
 *      and `photos/west-end.jpg`:
 *      - Zinc downpipe #3 at `t = 29.54`; 2-casement window (each 2x3 panes) `t = 29.74..31.36`, `y = 0.88..1.80`, stone sill;
 *        thick-framed horizontal 1x1 window `t = 31.79..33.51`, `y = 1.74..2.36`, stone sill; zinc downpipe #4 near west corner at
 *        `t = 36.88`; pale eaves board (`pink`) under a brown-black gutter line (`dark`).
 *
 * 2. West gable, `new Front(b, P(0, 0), P(0, 13.02))` (`len = 13.02`, `t = v`), read from `photos/west-end.jpg`,
 *    `photos/west-far.jpg` and `rect/west-gable.jpg` (neighbouring shopfront/terrace and shed are not modelled):
 *    - Asymmetric gable: street eave `y = 3.00` (`t = 0`), ridge `y = 13.85` (`t = 8.00`), back eave `y = 7.60` (`t = 13.02`),
 *      with overhanging white-painted rakes (`pink`) ending in level horizontal returns at both feet.
 *    - Two white-painted ground-floor doors (`photos/west-end.jpg`): left door `t = 1.70..2.70`, `y = 0.00..2.20` (`1.00 m` wide)
 *      and right door with top transom panel `t = 3.85..5.05`, `y = 0.00..2.26` (`1.20 m` wide) under the square window.
 *    - Bold white-framed recessed blind square window `t = 3.90..4.76`, `y = 5.26..6.18` with stone sill, two stone wall vents
 *      (`t = 2.75..3.30, y = 4.50..4.82` and `t = 4.02..4.60, y = 7.50..7.82`), and seven 1x1 attic slit windows `y = 9.28..10.00`
 *      (`w = 0.40`, thick white frames, stone sills) at `t = 6.17, 6.88, 7.59, 8.30, 9.01, 9.72, 10.43`.
 *
 * 3. East wall, `new Front(b, P(37.15, 13.62), P(37.15, 0))` (`len = 13.62`, `t = 13.62 - v`, eave `y = 8.10`), and projecting bay
 *    (`u = 37.15..38.32, v = 6.73..9.68`, `t = 3.94..6.89`), read from `rect/east.jpg`, `rect/east-sun.jpg`, `photos/east.jpg`,
 *    `photos/east-2025.jpg` and `photos/corner-east-sun.jpg`:
 *    - All-white ground-floor timber glazed bay (`y <= 2.46`, transom `y = 1.02`, twin dark lower safety bars): 3 front lights and
 *      1 light on each return; overhanging dark belt cap (`y = 2.46..2.60`); solid brick balcony parapet (`y = 2.60..4.84`) with
 *      dark coping (`y = 4.84..4.94`) and low dark iron handrail (`y = 5.13..5.18`) on short stanchions.
 *    - First-floor 2-leaf white-framed balcony doorway on the main east wall `t = 4.42..6.08`, `y = 3.90..6.15` with overhanging
 *      dark lintel `t = 4.10..6.40`, `y = 6.15..6.31`; square wall vent `t = 8.10..8.48`, `y = 4.20..4.56`; subtle brick dentil
 *      course (`y = 7.28..7.46`), pale eaves board (`pink`) and brown-black gutter (`dark`), corner zinc downpipes (`t = 0.32` and
 *      `13.30`) and short balcony drainpipe with hopper (`t = 6.98`).
 *
 * 4. Back wall of the long wing (`v = 13.02, u = 0..28.81`) and flat-roofed back dormer (`u = 1.5..24.5, v = 10.45..12.60`,
 *    top `y = 10.80` from `FACTS.md` laser survey and `aerial-north-up.jpg`): no photo — kept simple with plain windows.
 *
 * 5. South gable of the cross wing (`v = 13.62, u = 28.81..37.15`, plus 0.60 m west return `u = 28.81, v = 13.02..13.62`):
 *    no photo — kept simple with plain windows and white gable rakes with level foot returns.
 *
 * 6. Roofs (`FACTS.md` laser survey, `aerial-north-up.jpg`, `rect/*.jpg`, `photos/*.jpg`):
 *    - Red pantile (`slate`) long-wing and cross-wing slopes meeting cleanly in closed north and south valleys; dark bitumen
 *      (`dark`) flat roof decks behind white (`pink`) cornices on the front strip and back dormer.
 *    - Four flat-capped corbelled brick chimneys on the long-wing ridge (`u = 3.6, 11.8, 20.0, 28.0`, top `y = 15.20`) with stepped
 *      zinc base flashings; twin dark-capped boiler flues on a zinc flashing plate on the west front slope (`u = 2.15, v = 2.65`).
 *    - Four landscape skylights in two pairs lower on the cross-wing east slope (`u = 35.42..36.26`, `v = 11.75, 9.55, 4.95, 2.05`)
 *      with white inner sash frames, plus two staggered skylights on the cross-wing south-west slope (`aerial-north-up.jpg`).
 */
import type {BuildingTools} from './cultural-builders';
import {Front, opening, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './purmerweg-116-frame';
import {backFace, solid} from './shell-front-kit';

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
const BLUE: Col = 'blue';
const MARK_GREEN: Col = 'bronze';

const FOOT = -1.0;

// Laser-surveyed plan and roof geometry constants
const U_STRIP_W = 8.13;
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

/** Openings are cut this much deeper than their glass, so frame and glass stay parts of their own and do not weld to the brick. */
const REVEAL_BEHIND_GLASS = 0.006;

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

/**
 * Wall slab of thickness `thk` inward (`o = -thk..0`), cutting `holes` to `depth`.
 * `skipRim` omits sloped gable top caps that would otherwise run parallel within 2 cm of a sloped roof sheet.
 */
function closedWall(
  f: Front,
  ring: P2[],
  holes: Hole[],
  c: Col,
  depth = 0.22,
  thk = 0.35,
  skipRim: (p: P2, q: P2) => boolean = () => false,
) {
  f.wall(ring, holes, c, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -thk, 0, c, false, skipRim);
  backFace(f, ring, -thk, c);
}

/** True on sloped top edges of a counter-clockwise gable ring (`q[0] < p[0]` and `|dy| > 0.2`), tucked 8 mm under the tiles. */
const isSlopedGableTop = (p: P2, q: P2) => q[0] < p[0] - 0.05 && Math.abs(q[1] - p[1]) > 0.2;

/** Four closed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`, butt-jointed at corners with zero overlap. */
function closedFrameRect(f: Front, t0: number, t1: number, y0: number, y1: number, bar: number, z0: number, z1: number, c: Col = FRAME) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

/** Recessed small-pane window with closed 3D outer white frame, recessed glass and thin 3D glazing bars. */
function glazeGrid(f: Front, h: Hole, cols: number, rows: number, depth = 0.20, bar = 0.075, muntin = 0.024) {
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -depth + 0.065, FRAME);
  const it0 = t0 + bar;
  const it1 = t1 - bar;
  const iy0 = h.y0 + bar;
  const iy1 = h.y1 - bar;
  for (let i = 1; i < cols; i++) {
    const t = it0 + ((it1 - it0) * i) / cols;
    solid(f, t - muntin / 2, t + muntin / 2, iy0, iy1, -depth, -depth + 0.048, FRAME);
  }
  for (let j = 1; j < rows; j++) {
    const y = iy0 + ((iy1 - iy0) * j) / rows;
    solid(f, it0, it1, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.052, FRAME);
  }
}

const stoneSill = (f: Front, h: Hole, out = 0.09) =>
  solid(f, h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.09, h.y0, 0, out, STONE);

const darkLintel = (f: Front, t0: number, t1: number, y0: number, th = 0.14, out = 0.15) =>
  solid(f, t0, t1, y0, y0 + th, 0, out, DARK);

/** Two separate white-framed casements side by side around a bold central post, each casement having 2x3 panes with thin bars. */
function casementPair2x3(f: Front, h: Hole) {
  const depth = 0.20;
  const outer = 0.06;
  const postHalf = 0.055;
  const sash = 0.042;
  const muntin = 0.026;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -0.04, FRAME);
  solid(f, h.t - postHalf, h.t + postHalf, h.y0 + outer, h.y1 - outer, -depth, -0.035, FRAME);

  for (const side of [-1, 1]) {
    const a = side < 0 ? t0 + outer : h.t + postHalf;
    const e = side < 0 ? h.t - postHalf : t1 - outer;
    const cy0 = h.y0 + outer;
    const cy1 = h.y1 - outer;
    closedFrameRect(f, a, e, cy0, cy1, sash, -depth, -0.085, FRAME);
    const ga = a + sash;
    const ge = e - sash;
    const gy0 = cy0 + sash;
    const gy1 = cy1 - sash;
    const mid = (ga + ge) / 2;
    solid(f, mid - muntin / 2, mid + muntin / 2, gy0, gy1, -depth, -depth + 0.031, FRAME);
    for (let j = 1; j < 3; j++) {
      const y = gy0 + ((gy1 - gy0) * j) / 3;
      solid(f, ga, ge, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.036, FRAME);
    }
  }
  stoneSill(f, h, 0.085);
}

/**
 * Three-casement ground-floor classroom window (`rect/front-left-2025.jpg`, `rect/front-right-2025.jpg`):
 * three separate casements side by side divided by thick white posts (~0.12 m) and a thick horizontal transom (`y = 1.90..2.01`),
 * each casement framed in its own thick white sash frame around 2 panes across x 4 panes up (2x3 below transom + 2x1 above,
 * or a white blind ventilation panel with small dark vent in the top-right bay of window #1).
 */
function classroomTriple(f: Front, h: Hole, lintelT0: number, lintelT1: number, ventTopRight = false) {
  const depth = 0.22;
  const outer = 0.062;
  const postW = 0.12;
  const tr0 = 1.90;
  const tr1 = 2.01;
  const sash = 0.046;
  const muntin = 0.027;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -0.04, FRAME);

  const innerL = t0 + outer;
  const innerR = t1 - outer;
  const bayW = (innerR - innerL - 2 * postW) / 3;

  // Two proud vertical white posts and one proud horizontal white transom dividing the three casement units
  for (const i of [1, 2]) {
    const p0 = innerL + bayW * i + postW * (i - 1);
    solid(f, p0, p0 + postW, h.y0 + outer, h.y1 - outer, -depth, -0.035, FRAME);
  }
  solid(f, innerL, innerR, tr0, tr1, -depth, -0.04, FRAME);

  for (let bIdx = 0; bIdx < 3; bIdx++) {
    const a = innerL + bIdx * (bayW + postW);
    const e = a + bayW;

    // Lower casement: its own thick white sash frame around 2x3 panes with thin bars
    const lo0 = h.y0 + outer;
    const lo1 = tr0;
    closedFrameRect(f, a, e, lo0, lo1, sash, -depth, -0.09, FRAME);
    const la = a + sash;
    const le = e - sash;
    const ly0 = lo0 + sash;
    const ly1 = lo1 - sash;
    const lMid = (la + le) / 2;
    solid(f, lMid - muntin / 2, lMid + muntin / 2, ly0, ly1, -depth, -depth + 0.031, FRAME);
    for (let j = 1; j < 3; j++) {
      const y = ly0 + ((ly1 - ly0) * j) / 3;
      solid(f, la, le, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.036, FRAME);
    }

    // Upper fanlight casement: its own white sash frame around 2x1 panes (making 2x4 total), or white vent panel on #1 top-right
    const hi0 = tr1;
    const hi1 = h.y1 - outer;
    closedFrameRect(f, a, e, hi0, hi1, sash * 0.9, -depth, -0.09, FRAME);
    const ha = a + sash * 0.9;
    const he = e - sash * 0.9;
    const hy0 = hi0 + sash * 0.9;
    const hy1 = hi1 - sash * 0.9;
    const hMid = (ha + he) / 2;
    if (ventTopRight && bIdx === 2) {
      solid(f, ha, he, hy0, hy1, -depth, -0.125, BOARD);
      const vy = (hy0 + hy1) / 2;
      solid(f, hMid - 0.065, hMid + 0.065, vy - 0.065, vy + 0.065, -0.125, -0.085, DARK);
    } else {
      solid(f, hMid - muntin / 2, hMid + muntin / 2, hy0, hy1, -depth, -depth + 0.031, FRAME);
    }
  }
  stoneSill(f, h, 0.09);
  darkLintel(f, lintelT0, lintelT1, h.y1, 0.14, 0.15);
}

/**
 * Large 3x3 cross-wing north-gable window (`photos/door-2025.jpg`, `rect/front-gable.jpg`):
 * thick ~0.125 m white posts between the three lights, thick ~0.12 m white rails between the three rows, recessed inner sash
 * frames in all 9 lights, stone sill, and twin dark safety bars fitted inside each of the three lower lights.
 */
function gableTriple3x3(f: Front, h: Hole, guardBars: boolean) {
  const depth = 0.22;
  const outer = 0.105;
  const postW = 0.125;
  const railH = 0.12;
  const sash = 0.036;

  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, outer, -depth, -0.04, FRAME);

  const inL = t0 + outer;
  const inR = t1 - outer;
  const inB = h.y0 + outer;
  const inT = h.y1 - outer;
  const cellW = (inR - inL - 2 * postW) / 3;
  const cellH = (inT - inB - 2 * railH) / 3;

  for (const i of [1, 2]) {
    const p0 = inL + cellW * i + postW * (i - 1);
    solid(f, p0, p0 + postW, inB, inT, -depth, -0.04, FRAME);
  }
  for (const j of [1, 2]) {
    const r0 = inB + cellH * j + railH * (j - 1);
    solid(f, inL, inR, r0, r0 + railH, -depth, -0.045, FRAME);
  }
  for (let i = 0; i < 3; i++) {
    const a = inL + i * (cellW + postW);
    const e = a + cellW;
    for (let j = 0; j < 3; j++) {
      const b0 = inB + j * (cellH + railH);
      const b1 = b0 + cellH;
      closedFrameRect(f, a, e, b0, b1, sash, -depth, -0.115, FRAME);
    }
    if (guardBars) {
      for (const dy of [0.18, 0.34]) {
        solid(f, a - 0.02, e + 0.02, inB + dy - 0.015, inB + dy + 0.015, -0.11, -0.065, DARK);
      }
    }
  }
  stoneSill(f, h, 0.10);
}

/** Pale eaves board (`pink`) under a brown-black gutter line (`dark`) along a sloped tile eave (`REVIEW.md` #6). */
function eaveBoardAndGutter(f: Front, yTileOut: number, t0: number, t1: number, over = 0.30) {
  f.run(
    [
      [0, yTileOut - 0.21],
      [over - 0.02, yTileOut - 0.21],
      [over - 0.02, yTileOut - 0.09],
      [0, yTileOut - 0.09],
    ],
    t0,
    t1,
    BOARD,
  );
  f.run(
    [
      [over - 0.03, yTileOut - 0.09],
      [over + 0.09, yTileOut - 0.09],
      [over + 0.12, yTileOut + 0.03],
      [over - 0.01, yTileOut + 0.03],
    ],
    t0,
    t1,
    DARK,
  );
}

/** Zinc rainwater pipe attached to the wall with mounting brackets and optional top swan-neck offset into the eaves gutter. */
function zincPipe(
  f: Front,
  t: number,
  y0: number,
  y1: number,
  opts: {hopper?: boolean; swanOut?: number; o?: number} = {},
) {
  const {hopper = false, swanOut = 0, o = 0.065} = opts;
  const r = 0.044;
  f.column(t, o, y0, y1, r, ZINC, 10);
  const steps = Math.max(2, Math.round((y1 - y0) / 1.9));
  for (let i = 0; i <= steps; i++) {
    const y = y0 + 0.28 + ((y1 - y0 - 0.56) * i) / steps;
    solid(f, t - 0.032, t + 0.032, y - 0.02, y + 0.02, 0, o + r + 0.01, ZINC);
  }
  if (hopper) {
    solid(f, t - 0.12, t + 0.12, y1 - 0.02, y1 + 0.16, 0, o + 0.11, ZINC);
  }
  if (swanOut > o) {
    solid(f, t - 0.042, t + 0.042, y1 - 0.04, y1 + 0.10, o - 0.02, swanOut + 0.03, ZINC);
    f.column(t, swanOut, y1 + 0.06, y1 + 0.20, r * 0.95, ZINC, 8);
  }
}

/**
 * Closed overhanging white-painted bargeboards (`pink`) with >= 10.5 cm perpendicular soffit clearance under the tiles,
 * outer wind-board standing cleanly outside the tile edge `o = GABLE_OVER`, and level horizontal white returns at both feet.
 */
function gableRakes(
  f: Front,
  tLeft: number,
  yLeft: number,
  tApex: number,
  yApex: number,
  tRight: number,
  yRight: number,
  retLeft: [number, number],
  retRight: [number, number],
) {
  const drop = 0.34;
  const shift = (dy: number): P2[] => [
    [tLeft, yLeft + dy],
    [tApex, yApex + dy * 1.15],
    [tRight, yRight + dy],
  ];
  // Closed under-cloak soffit (>= 10.8 cm perpendicular below tile plane) and closed outer wind-board + crown fillet outside o = GABLE_OVER
  f.prism([...shift(-drop), ...shift(-0.19).reverse()], 0, GABLE_OVER, BOARD);
  f.prism([...shift(-drop), ...shift(0.06).reverse()], GABLE_OVER, GABLE_OVER + 0.08, BOARD);
  f.prism([...shift(-0.04), ...shift(0.06).reverse()], GABLE_OVER + 0.08, GABLE_OVER + 0.13, BOARD);

  // Level horizontal white returns (oortjes) wrapping back to the brick corners at both feet (`photos/corner-east-sun.jpg`)
  solid(f, retLeft[0], retLeft[1], yLeft - drop, yLeft - 0.04, 0, GABLE_OVER + 0.08, BOARD);
  solid(f, retLeft[0] - 0.02, retLeft[1], yLeft - 0.12, yLeft - 0.02, GABLE_OVER, GABLE_OVER + 0.13, BOARD);
  solid(f, retRight[0], retRight[1], yRight - drop, yRight - 0.04, 0, GABLE_OVER + 0.08, BOARD);
  solid(f, retRight[0], retRight[1] + 0.02, yRight - 0.12, yRight - 0.02, GABLE_OVER, GABLE_OVER + 0.13, BOARD);
}

/** Crisp 5 cm+ block digits `116` on the house-number tile (`t = 12.94..13.20, y = 1.63..1.86`) with zero micro-triangles. */
function buildHouseNumber116(f: Front) {
  solid(f, 12.94, 13.20, 1.63, 1.86, 0, 0.055, BOARD);
  const o0 = 0.055;
  const o1 = 0.082;
  // '1', '1', and '6' in blue enamel strokes (>= 1.8 cm wide so zero triangles collapse under quantization)
  solid(f, 12.975, 12.996, 1.685, 1.805, o0, o1, BLUE);
  solid(f, 13.030, 13.051, 1.685, 1.805, o0, o1, BLUE);
  solid(f, 13.085, 13.105, 1.685, 1.805, o0, o1, BLUE);
  solid(f, 13.105, 13.162, 1.785, 1.805, o0, o1, BLUE);
  solid(f, 13.105, 13.162, 1.736, 1.756, o0, o1, BLUE);
  solid(f, 13.105, 13.162, 1.685, 1.705, o0, o1, BLUE);
  solid(f, 13.142, 13.162, 1.705, 1.736, o0, o1, BLUE);
}

/** Double brown wooden entrance doors (`photos/door-2025.jpg`), tall black kickplate, stoop blocks, canopy, mailbox and `116` tile. */
function buildEntrance(f: Front, door: Hole) {
  const depth = 0.22;
  const bar = 0.09;
  const t0 = door.t - door.w / 2;
  const t1 = door.t + door.w / 2;

  // Closed white outer door frame set inside brick reveal
  solid(f, t0, t0 + bar, door.y0, door.y1, -depth, -0.11, FRAME);
  solid(f, t1 - bar, t1, door.y0, door.y1, -depth, -0.11, FRAME);
  solid(f, t0 + bar, t1 - bar, door.y1 - bar, door.y1, -depth, -0.11, FRAME);

  const inL = t0 + bar;
  const inR = t1 - bar;
  const inT = door.y1 - bar;

  // Two glazed 2x4 window openings in the brown wooden door leaves (`y = 0.54..1.80`) above the tall black kickplate (`y = 0.02..0.44`)
  const leafLights = [
    opening(10.12, 10.53, 0.54, 1.80),
    opening(10.93, 11.34, 0.54, 1.80),
  ];
  const innerHole = opening(inL, inR, door.y0, inT);
  f.face(outline(innerHole), leafLights.map(l => outline(l)), -depth, DOOR);
  for (const l of leafLights) {
    const la = l.t - l.w / 2;
    const le = l.t + l.w / 2;
    f.rim(outline(l), -0.27, -depth, DOOR, true);
    f.face(outline(l), [], -0.27, GLASS);
    solid(f, l.t - 0.013, l.t + 0.013, l.y0, l.y1, -0.27, -0.215, DOOR);
    for (let j = 1; j < 4; j++) {
      const y = l.y0 + ((l.y1 - l.y0) * j) / 4;
      solid(f, la, le, y - 0.013, y + 0.013, -0.27, -0.212, DOOR);
    }
  }
  // Centre meeting stile, tall black kickplate (`photos/door-2025.jpg`), and vertical silver door handles
  solid(f, door.t - 0.02, door.t + 0.02, door.y0, inT, -depth, -0.165, DARK);
  solid(f, inL, inR, door.y0, door.y0 + 0.42, -depth, -0.168, DARK);
  for (const s of [-1, 1]) {
    f.column(door.t + s * 0.085, -0.16, 0.94, 1.18, 0.016, ZINC, 8);
  }

  // Stone threshold step, left dark-base brick pier, right stone-capped stoop cheek block, intercom and porch light
  solid(f, 9.65, 11.80, FOOT, 0.02, 0, 0.44, STONE);
  solid(f, 8.88, 9.65, FOOT, 0.18, 0, 0.16, DARK);
  solid(f, 8.88, 9.65, 0.18, 0.36, 0, 0.15, BRICK);
  solid(f, 11.52, 12.04, FOOT, 0.34, 0, 0.46, BRICK);
  solid(f, 11.49, 12.07, 0.34, 0.41, 0, 0.49, STONE);
  solid(f, 9.52, 9.64, 1.10, 1.28, 0, 0.05, ZINC);
  solid(f, 10.62, 10.84, 2.15, 2.24, 0.06, 0.22, BOARD);

  // Asymmetric flat dark canopy, grey wall mailbox, and 116 tile (old PurmerCollege banner above canopy is gone in 2025)
  solid(f, 8.66, 12.26, 2.24, 2.42, 0, 0.76, DARK);
  solid(f, 12.43, 12.82, 0.82, 1.16, 0, 0.14, ZINC);
  buildHouseNumber116(f);
}

/** Wide 2x3 (or 2x5 on dropped stairwell window #2) strip window with narrow sash stiles and thin glazing bars. */
function glazeStripWindow(f: Front, h: Hole, dropped: boolean) {
  const depth = 0.14;
  const bar = 0.042;
  const muntin = 0.026;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  f.face(outline(h), [], -depth, GLASS);
  closedFrameRect(f, t0, t1, h.y0, h.y1, bar, -depth, -0.02, FRAME);

  const ga = t0 + bar;
  const ge = t1 - bar;
  const gy0 = h.y0 + bar;
  const gy1 = h.y1 - bar;
  const mid = (ga + ge) / 2;
  solid(f, mid - muntin / 2, mid + muntin / 2, gy0, gy1, -depth, -depth + 0.031, FRAME);

  // Standard 2x3 pane rows span 5.102..6.338; dropped 2x5 window aligns its top 3 rows with neighbours and divides lower drop in 2
  const stdBottom = 5.06 + bar;
  const rowYs = dropped
    ? [
        gy0 + (stdBottom - gy0) * 0.5,
        stdBottom,
        stdBottom + (gy1 - stdBottom) / 3,
        stdBottom + ((gy1 - stdBottom) * 2) / 3,
      ]
    : [gy0 + (gy1 - gy0) / 3, gy0 + ((gy1 - gy0) * 2) / 3];

  for (const y of rowYs) {
    solid(f, ga, ge, y - muntin / 2, y + muntin / 2, -depth, -depth + 0.036, FRAME);
  }
}

/** Street front (north): cross-wing gable, central classroom/entrance front with 19-window strip, and low west eave. */
function buildNorthFront(b: BuildingTools) {
  const f = new Front(b, P(U_EAST, 0), P(0, 0));
  const tStripEnd = U_EAST - U_STRIP_W; // 29.02

  // Cross-wing north gable openings (t = 0..8.18)
  const gableLo = opening(2.52, 6.48, 0.25, 2.78);
  const gableHi = opening(2.52, 6.48, 4.42, 6.92);
  const gableSlits: Hole[] = [3.86, 4.50, 5.14].map(t => ({t, w: 0.38, y0: 9.25, y1: 10.42}));

  // Central ground-floor openings (t = 8.18..29.02)
  const door = opening(9.86, 11.60, 0.02, 2.14);
  const smallMid = opening(13.28, 14.92, 0.80, 1.72);
  const class1 = opening(16.08, 18.88, 0.58, 2.50);
  const class2 = opening(20.28, 23.08, 0.58, 2.50);
  const class3 = opening(24.46, 27.26, 0.58, 2.50);

  // Upper white window strip: 10 wide 2x3 windows left of pipe t = 19.49 (#2 dropped 2x5), 9 wide 2x3 windows right of pipe
  const stripLeft = Array.from({length: 10}, (_, i) => +(9.45 + i * 1.045).toFixed(3));
  const stripRight = Array.from({length: 9}, (_, j) => +(20.125 + j * 1.025).toFixed(3));
  const stripCentres = [...stripLeft, ...stripRight];
  const stripHoles: Hole[] = stripCentres.map((t, idx) =>
    idx === 1 ? {t, w: 0.92, y0: 4.46, y1: 6.38} : {t, w: 0.92, y0: 5.06, y1: 6.38},
  );

  // Low-eave western openings (t = 29.02..37.15)
  const smallWest = opening(29.74, 31.36, 0.88, 1.80);
  const highWest = opening(31.79, 33.51, 1.74, 2.36);

  const allHoles: Hole[] = [
    gableLo, gableHi, ...gableSlits,
    door, smallMid, class1, class2, class3,
    ...stripHoles,
    smallWest, highWest,
  ];

  // Unified north brick wall, stopping at y = 6.53 under the closed strip roof slab and skipping sloped gable top caps
  const northRing: P2[] = [
    [0, FOOT],
    [37.15, FOOT],
    [37.15, Y_FRONT_EAVE - 0.01],
    [tStripEnd, Y_FRONT_EAVE - 0.01],
    [tStripEnd, 6.53],
    [8.18, 6.53],
    [8.18, Y_CEAVE - 0.008],
    [4.09, Y_CRIDGE - 0.008],
    [0, Y_CEAVE - 0.008],
  ];
  closedWall(f, northRing, allHoles, BRICK, 0.22, 0.35, isSlopedGableTop);

  // Gable 3x3 windows (both with lower safety bars), 3 attic slits, blue street-name sign and 2025 white sign panel
  gableTriple3x3(f, gableLo, true);
  gableTriple3x3(f, gableHi, true);
  for (const s of gableSlits) {
    glazeGrid(f, s, 1, 1, 0.20, 0.075);
    stoneSill(f, s, 0.08);
  }
  // Blue Amsterdam street-name plaque clear to the right of the t = 0.11 corner downpipe
  solid(f, 0.23, 0.73, 1.83, 2.05, 0, 0.045, BOARD);
  solid(f, 0.25, 0.71, 1.85, 2.03, 0.045, 0.068, BLUE);

  // 2025 small white panel (`0.90 x 0.95 m`) on the brick left of the t = 8.76 rainwater pipe, with green and blue marks (no letters)
  solid(f, 7.65, 8.55, 1.05, 2.00, 0, 0.055, BOARD);
  solid(f, 7.73, 7.93, 1.56, 1.85, 0.055, 0.080, MARK_GREEN);
  solid(f, 7.99, 8.46, 1.60, 1.73, 0.055, 0.080, MARK_GREEN);
  solid(f, 7.73, 8.22, 1.16, 1.30, 0.055, 0.080, BLUE);

  const rakeDrop = K_CROSS * 0.30;
  gableRakes(
    f,
    -0.30,
    Y_CEAVE - rakeDrop,
    4.09,
    Y_CRIDGE,
    8.48,
    Y_CEAVE - rakeDrop,
    [-0.30, 0.22],
    [8.16, 8.48],
  );

  // Central ground-floor entrance, windows and spandrel stone vents
  buildEntrance(f, door);
  casementPair2x3(f, smallMid);
  classroomTriple(f, class1, 15.65, 19.23, true);
  classroomTriple(f, class2, 19.90, 23.45, false);
  classroomTriple(f, class3, 24.08, 27.63, false);
  for (const vt of [14.30, 22.85]) {
    solid(f, vt - 0.12, vt + 0.12, 3.84, 4.10, 0, 0.055, STONE);
  }

  // White-painted upper window strip cladding (`pink`, 9 cm proud of brick, cut cleanly around all 19 wide window holes)
  const stripRing: P2[] = [
    [8.50, 4.95],
    [9.96, 4.95],
    [9.96, 4.44],
    [11.03, 4.44],
    [11.03, 4.95],
    [tStripEnd, 4.95],
    [tStripEnd, 6.48],
    [8.50, 6.48],
  ];
  f.slab(stripRing, 0, 0.09, BOARD, stripHoles.map(h => outline(h)));

  // Sill bands, dropped stairwell console ledge with end corbels, narrow vertical post fillets, end pilasters and white cornice
  solid(f, 8.48, 9.96, 4.94, 5.06, 0.09, 0.15, BOARD);
  solid(f, 11.03, tStripEnd + 0.02, 4.94, 5.06, 0.09, 0.15, BOARD);
  f.run([[0, 4.30], [0.22, 4.30], [0.28, 4.38], [0.28, 4.46], [0, 4.46]], 9.78, 11.21, BOARD);
  solid(f, 9.86, 10.04, 4.18, 4.30, 0, 0.20, BOARD);
  solid(f, 10.95, 11.13, 4.18, 4.30, 0, 0.20, BOARD);

  // Left corner pilaster (`t = 8.50..8.96`) with corbel cap over the t = 8.76 pipe, and right end pier (`t = 28.785..29.02`)
  solid(f, 8.50, 8.96, 4.95, 6.48, 0.09, 0.15, BOARD);
  solid(f, 8.45, 8.98, 4.84, 4.95, 0, 0.165, BOARD);
  solid(f, 28.80, tStripEnd, 5.06, 6.48, 0.09, 0.145, BOARD);

  for (let i = 0; i < stripHoles.length; i++) {
    const h = stripHoles[i];
    glazeStripWindow(f, h, i === 1);
    if (i + 1 < stripHoles.length) {
      const gapL = h.t + h.w / 2;
      const gapR = stripHoles[i + 1].t - stripHoles[i + 1].w / 2;
      const mid = (gapL + gapR) / 2;
      const half = i === 9 ? 0.08 : 0.032;
      solid(f, mid - half, mid + half, 5.06, 6.46, 0.09, 0.14, BOARD);
    }
  }
  // All-white overhanging cornice over the strip (`pink`, zero `copper` on the cornice)
  f.run([[0, 6.46], [0.32, 6.46], [0.38, 6.56], [0.38, 6.70], [0, 6.70]], 8.08, tStripEnd + 0.30, BOARD);

  // Low-eave western windows, pale eaves board and brown-black gutter (t = 29.02..37.15 + 0.20)
  casementPair2x3(f, smallWest);
  glazeGrid(f, highWest, 1, 1, 0.18, 0.105);
  stoneSill(f, highWest, 0.085);
  const yLowOut = Y_FRONT_EAVE - K_FRONT * 0.30;
  eaveBoardAndGutter(f, yLowOut, tStripEnd, 37.15 + GABLE_OVER, 0.30);

  // Five north rainwater downpipes: gable corner, left of entrance, mid-facade stepping over strip, and two on the west stretch
  zincPipe(f, 0.11, -0.20, 7.42, {swanOut: 0.22});
  zincPipe(f, 8.76, -0.20, 4.84);
  zincPipe(f, 19.49, -0.20, 4.92);
  solid(f, 19.445, 19.535, 4.88, 5.00, 0.03, 0.23, ZINC);
  f.column(19.49, 0.195, 4.96, 6.46, 0.044, ZINC, 10);
  solid(f, 19.445, 19.535, 6.42, 6.52, 0.16, 0.43, ZINC);
  f.column(19.49, 0.405, 6.48, 6.68, 0.044, ZINC, 10);
  zincPipe(f, 29.54, -0.20, yLowOut - 0.24, {swanOut: 0.32});
  zincPipe(f, 36.88, -0.20, yLowOut - 0.24, {swanOut: 0.32});
}

/** West gable (`t = v = 0..13.02`): two white ground-floor doors, square blind window, 7 attic slits, vents and white rakes. */
function buildWestGable(b: BuildingTools) {
  const f = new Front(b, P(0, 0), P(0, V_BACK));
  const door1 = opening(1.70, 2.70, 0.00, 2.20);
  const door2 = opening(3.85, 5.05, 0.00, 2.26);
  const sqWin = opening(3.90, 4.76, 5.26, 6.18);
  const atticRow: Hole[] = [6.17, 6.88, 7.59, 8.30, 9.01, 9.72, 10.43].map(t => ({
    t,
    w: 0.40,
    y0: 9.28,
    y1: 10.00,
  }));

  const westRing: P2[] = [
    [0, FOOT],
    [V_BACK, FOOT],
    [V_BACK, Y_BACK_EAVE - 0.008],
    [V_LRIDGE, Y_LRIDGE - 0.008],
    [0, Y_FRONT_EAVE - 0.008],
  ];
  closedWall(f, westRing, [door1, door2, sqWin, ...atticRow], BRICK, 0.20, 0.35, isSlopedGableTop);

  // Two white-painted ground-floor doors (`photos/west-end.jpg`): 1.00 m left door and 1.20 m right door with transom panel
  const paintWhiteDoor = (h: Hole, withTransom: boolean) => {
    const t0 = h.t - h.w / 2;
    const t1 = h.t + h.w / 2;
    const bar = 0.075;
    solid(f, t0, t0 + bar, h.y0, h.y1, -0.20, -0.06, FRAME);
    solid(f, t1 - bar, t1, h.y0, h.y1, -0.20, -0.06, FRAME);
    solid(f, t0 + bar, t1 - bar, h.y1 - bar, h.y1, -0.20, -0.06, FRAME);
    if (withTransom) {
      solid(f, t0 + bar, t1 - bar, 1.96, 2.03, -0.20, -0.07, FRAME);
      solid(f, t0 + bar, t1 - bar, 2.03, h.y1 - bar, -0.20, -0.13, BOARD);
      solid(f, t0 + bar, t1 - bar, h.y0, 1.96, -0.20, -0.14, BOARD);
      solid(f, h.t - 0.012, h.t + 0.012, h.y0, 1.96, -0.14, -0.11, FRAME);
    } else {
      solid(f, t0 + bar, t1 - bar, h.y0, h.y1 - bar, -0.20, -0.14, BOARD);
    }
    f.column(t1 - bar - 0.09, -0.115, 0.96, 1.12, 0.015, ZINC, 6);
    solid(f, t0 - 0.04, t1 + 0.04, -0.12, h.y0, 0, 0.06, STONE);
  };
  paintWhiteDoor(door1, false);
  paintWhiteDoor(door2, true);
  // Small exterior wall lamp just left of the wider door (`photos/west-end.jpg`)
  solid(f, 3.60, 3.72, 2.02, 2.16, 0, 0.10, BOARD);

  // Mid-level square window: bold proud white outer frame and deeply recessed blind panel
  closedFrameRect(f, sqWin.t - sqWin.w / 2, sqWin.t + sqWin.w / 2, sqWin.y0, sqWin.y1, 0.095, -0.20, -0.12, FRAME);
  solid(f, sqWin.t - sqWin.w / 2 + 0.095, sqWin.t + sqWin.w / 2 - 0.095, sqWin.y0 + 0.095, sqWin.y1 - 0.095, -0.22, -0.165, BOARD);
  stoneSill(f, sqWin, 0.085);

  for (const h of atticRow) {
    glazeGrid(f, h, 1, 1, 0.18, 0.08);
    stoneSill(f, h, 0.08);
  }
  solid(f, 2.75, 3.30, 4.50, 4.82, 0, 0.055, STONE);
  solid(f, 4.02, 4.60, 7.50, 7.82, 0, 0.055, STONE);

  gableRakes(
    f,
    -0.30,
    Y_FRONT_EAVE - K_FRONT * 0.30,
    V_LRIDGE,
    Y_LRIDGE,
    V_BACK + 0.28,
    Y_BACK_EAVE - K_BACK * 0.28,
    [-0.30, 0.24],
    [V_BACK - 0.24, V_BACK + 0.28],
  );
}

/** East wall (`t = 13.62 - v`) plus all-white ground-floor glazed bay and upper brick balcony (`u = 37.15..38.32, v = 6.73..9.68`). */
function buildEastWallAndBay(b: BuildingTools) {
  const f = new Front(b, P(U_EAST, V_SOUTH), P(U_EAST, 0));
  const balcDoor = opening(4.42, 6.08, 3.90, 6.15);

  closedWall(f, rect(0, V_SOUTH, FOOT, Y_CEAVE - 0.01), [balcDoor], BRICK, 0.22);

  // Two-leaf white balcony doorway (`t = 4.42..6.08` on `rect/east.jpg`) and overhanging dark lintel (`t = 4.10..6.40`)
  f.face(outline(balcDoor), [], -0.20, GLASS);
  closedFrameRect(f, balcDoor.t - balcDoor.w / 2, balcDoor.t + balcDoor.w / 2, balcDoor.y0, balcDoor.y1, 0.085, -0.20, -0.05, FRAME);
  solid(f, balcDoor.t - 0.055, balcDoor.t + 0.055, balcDoor.y0 + 0.085, balcDoor.y1 - 0.085, -0.20, -0.06, FRAME);
  darkLintel(f, 4.10, 6.40, balcDoor.y1, 0.16, 0.18);

  // Small square wall vent to the right of the balcony and subtle brick header dentil course under the pale eaves board
  solid(f, 8.10, 8.48, 4.20, 4.56, 0, 0.055, STONE);
  f.dentils(0.45, V_SOUTH - 0.45, 7.28, 7.46, 0.44, 0.42, 0.05, BRICK);

  // Pale eaves board (`pink`), brown-black gutter (`dark`) and three east zinc downpipes
  const yEastOut = Y_CEAVE - K_CROSS * 0.30;
  eaveBoardAndGutter(f, yEastOut, -GABLE_OVER, V_SOUTH + GABLE_OVER, 0.30);
  zincPipe(f, 0.32, -0.85, yEastOut - 0.25, {swanOut: 0.32});
  zincPipe(f, 6.98, -0.35, 2.90, {hopper: true});
  zincPipe(f, 13.30, -0.20, yEastOut - 0.25, {swanOut: 0.32});

  // Projecting bay (`u = 37.15..38.32, v = 6.73..9.68`): split into all-white ground-floor casing (`y <= 2.46`) and brick parapet (`2.60..4.84`)
  const uOut = 38.32;
  const vN = 6.73;
  const vS = 9.68; // BAG stops at 9.30; the photo of the east wall shows a front of about 2.95 m
  const bayS = new Front(b, P(U_EAST, vS), P(uOut, vS)); // len 1.17
  const bayE = new Front(b, P(uOut, vS), P(uOut, vN)); // len 2.95
  const bayN = new Front(b, P(uOut, vN), P(U_EAST, vN)); // len 1.17

  const sideLight = opening(0.20, 0.97, 0.14, 2.36);
  const frontLights = [
    opening(0.20, 0.99, 0.14, 2.36),
    opening(1.08, 1.87, 0.14, 2.36),
    opening(1.96, 2.75, 0.14, 2.36),
  ];

  // Ground-floor bay built wholly in white timber (`pink`) so zero brown brick shows inside the reveals (`thk = 0.16` clears side lights)
  closedWall(bayS, rect(0, bayS.len, FOOT, 2.46), [sideLight], BOARD, 0.14, 0.16);
  closedWall(bayE, rect(0, bayE.len, FOOT, 2.46), frontLights, BOARD, 0.14, 0.16);
  closedWall(bayN, rect(0, bayN.len, FOOT, 2.46), [sideLight], BOARD, 0.14, 0.16);

  const glazeBayLight = (bf: Front, h: Hole) => {
    const t0 = h.t - h.w / 2;
    const t1 = h.t + h.w / 2;
    bf.face(outline(h), [], -0.14, GLASS);
    closedFrameRect(bf, t0, t1, h.y0, h.y1, 0.055, -0.14, -0.02, FRAME);
    solid(bf, t0 + 0.055, t1 - 0.055, 0.98, 1.06, -0.14, -0.025, FRAME);
    for (const y of [0.32, 0.48]) {
      solid(bf, t0 + 0.04, t1 - 0.04, y - 0.013, y + 0.013, -0.10, -0.055, DARK);
    }
  };
  glazeBayLight(bayS, sideLight);
  glazeBayLight(bayN, sideLight);
  for (const h of frontLights) glazeBayLight(bayE, h);

  // Overhanging dark belt cap (`y = 2.46..2.60`) between white ground-floor bay and brick balcony parapet (`rect/east.jpg`)
  solid(bayE, -0.06, bayE.len + 0.06, 2.46, 2.60, -1.17, 0.06, DARK);

  // Solid brick balcony parapet (`y = 2.60..4.84`), closed inner balcony deck (`y = 3.70..3.85`), and dark parapet coping (`4.84..4.94`)
  closedWall(bayS, rect(0, bayS.len, 2.60, 4.84), [], BRICK, 0.18, 0.28);
  closedWall(bayE, rect(0, bayE.len, 2.60, 4.84), [], BRICK, 0.18, 0.28);
  closedWall(bayN, rect(0, bayN.len, 2.60, 4.84), [], BRICK, 0.18, 0.28);
  solid(bayE, 0.28, bayE.len - 0.28, 3.70, 3.85, -1.17, -0.28, STONE);

  solid(bayS, 0.04, bayS.len, 4.84, 4.94, -0.32, 0.06, DARK);
  solid(bayN, 0, bayN.len - 0.04, 4.84, 4.94, -0.32, 0.06, DARK);
  solid(bayE, -0.06, bayE.len + 0.06, 4.84, 4.94, -0.32, 0.06, DARK);

  // Low dark iron handrail (`y = 5.13..5.18`) and vertical stanchions around the three balcony sides
  solid(bayS, 0.15, bayS.len - 0.02, 5.13, 5.18, -0.06, -0.01, DARK);
  solid(bayN, 0.02, bayN.len - 0.15, 5.13, 5.18, -0.06, -0.01, DARK);
  solid(bayE, 0.02, bayE.len - 0.02, 5.13, 5.18, -0.06, -0.01, DARK);
  for (const t of [0.24, 0.74]) {
    solid(bayS, t - 0.02, t + 0.02, 4.94, 5.14, -0.06, -0.01, DARK);
    solid(bayN, bayN.len - t - 0.02, bayN.len - t + 0.02, 4.94, 5.14, -0.06, -0.01, DARK);
  }
  for (const t of [0.06, 0.77, 1.475, 2.18, 2.89]) {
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
  closedWall(back, rect(0, back.len, FOOT, Y_BACK_EAVE - 0.01), backHoles, BRICK, 0.20);
  for (const h of backHoles) {
    glazeGrid(back, h, 2, 2, 0.18, 0.075);
    stoneSill(back, h, 0.08);
  }
  const yBackOut = Y_BACK_EAVE - K_BACK * 0.28;
  eaveBoardAndGutter(back, yBackOut, -GABLE_OVER, back.len, 0.28);

  // Long flat-roofed dormer on the back slope (`u = 1.5..24.5, v = 10.45..12.60`, top `y = 10.80`; no photo)
  const dormer = new Front(b, P(1.50, V_DORMER_FRONT), P(24.50, V_DORMER_FRONT));
  const dCols = [2.3, 6.1, 9.9, 13.7, 17.5, 20.8];
  const dHoles: Hole[] = dCols.map(t => ({t, w: 1.20, y0: 8.85, y1: 10.20}));
  closedWall(dormer, rect(0, dormer.len, 7.95, 10.62), dHoles, BOARD, 0.16, 0.25);
  for (const h of dHoles) glazeGrid(dormer, h, 2, 2, 0.14, 0.065);
  dormer.run([[0, 10.62], [0.22, 10.62], [0.24, 10.80], [0, 10.80]], -0.22, dormer.len + 0.22, BOARD);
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
    [f.len, Y_CEAVE - 0.008],
    [tApex, Y_CRIDGE - 0.008],
    [0, Y_SW_EAVE - 0.008],
  ];
  closedWall(f, ring, holes, BRICK, 0.20, 0.35, isSlopedGableTop);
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
    [-0.28, 0.24],
    [f.len - 0.24, f.len + 0.30],
  );
}

/** Cheek and return walls closing every step between the intersecting roofs and wings, including the west cheek window of the strip. */
function buildRoofCheeks(b: BuildingTools) {
  // 1. Cross-wing north-west brick step wall above the white strip (`u = 28.97, v = 0..3.7604, y = 6.53..8.09`)
  const nwStep = new Front(b, P(U_CROSS_N, 0), P(U_CROSS_N, V_NVALLEY_0));
  const yNwOut = Y_CEAVE - K_CROSS * 0.30;
  nwStep.prism([[0, 6.53], [V_STRIP_MEET, 6.53], [V_NVALLEY_0, Y_CEAVE - 0.01], [0, Y_CEAVE - 0.01]], -0.35, 0, BRICK);
  eaveBoardAndGutter(nwStep, yNwOut, -GABLE_OVER, V_NVALLEY_0, 0.30);

  // 2. West cheek of the tall front wall and white window strip at `u = U_STRIP_W` (`v = 0..2.70`), with its 2x3 side window (`photos/west-end.jpg`)
  const stripCheek = new Front(b, P(U_STRIP_W, 0), P(U_STRIP_W, 2.72));
  const vMid = (4.96 - Y_FRONT_EAVE) / K_FRONT; // 1.4452
  stripCheek.prism([[0, 2.96], [vMid + 0.04, 4.96], [0, 4.96]], -0.35, 0, BRICK);

  const cheekWin = opening(0.24, 1.10, 5.06, 6.38);
  const cheekRing: P2[] = [
    [-0.09, 4.95],
    [vMid, 4.95],
    [2.64, 6.53],
    [0, 6.53],
    [0, 6.46],
    [-0.09, 6.46],
  ];
  closedWall(stripCheek, cheekRing, [cheekWin], BOARD, 0.14, 0.30);
  glazeStripWindow(stripCheek, cheekWin, false);
  solid(stripCheek, -0.09, vMid + 0.02, 4.94, 5.06, 0, 0.06, BOARD);
  stripCheek.run([[0, 6.46], [0.26, 6.46], [0.30, 6.56], [0.30, 6.70], [0, 6.70]], 0, 2.70, BOARD);

  // 3. Cross-wing south-west 0.60 m return wall (`u = 28.81, v = 12.804..13.62`)
  const swRet = new Front(b, P(U_CROSS_S, V_SVALLEY_0), P(U_CROSS_S, V_SOUTH));
  const tBack = V_BACK - V_SVALLEY_0; // 0.2162
  const swRing: P2[] = [
    [tBack, FOOT],
    [swRet.len, FOOT],
    [swRet.len, Y_SW_EAVE - 0.01],
    [0, Y_SW_EAVE - 0.01],
    [0, 7.52],
    [tBack, 7.52],
  ];
  closedWall(swRet, swRing, [], BRICK, 0.18);
  const ySwOut = Y_SW_EAVE - K_CROSS * 0.28;
  eaveBoardAndGutter(swRet, ySwOut, tBack, swRet.len + GABLE_OVER, 0.28);

  // 4. Back dormer west and east triangular cheeks (`u = 1.50` and `u = 24.50, v = 10.45..12.60`, stopping at `y = 10.62` under flat roof slab)
  const dLen = V_DORMER_FRONT - V_DORMER_TOP;
  const vTopMeet = (10.80 - 10.62) / K_BACK;
  const dWest = new Front(b, P(1.50, V_DORMER_TOP), P(1.50, V_DORMER_FRONT));
  dWest.prism([[vTopMeet, 10.62], [dLen, yBack(V_DORMER_FRONT) - 0.02], [dLen, 10.62]], -0.25, 0, BOARD);
  dWest.run([[0, 10.62], [0.20, 10.62], [0.22, 10.80], [0, 10.80]], 0, dLen, BOARD);

  const dEast = new Front(b, P(24.50, V_DORMER_FRONT), P(24.50, V_DORMER_TOP));
  dEast.prism([[0, yBack(V_DORMER_FRONT) - 0.02], [dLen - vTopMeet, 10.62], [0, 10.62]], -0.25, 0, BOARD);
  dEast.run([[0, 10.62], [0.20, 10.62], [0.22, 10.80], [0, 10.80]], 0, dLen, BOARD);
}

/** Closed red-tile (`slate`) roof planes, closed dark bitumen (`dark`) flat roof slabs, ridge tiles and twin dark-capped boiler flues. */
function buildRoofsAndTrim(b: BuildingTools) {
  // Closed 14-15 cm thick dark bitumen flat roof slabs behind the white cornices (zero coplanar overlap, zero open sheet loops)
  const stripAxis = new Front(b, P(U_STRIP_W, 0), P(U_CROSS_N, 0));
  solid(stripAxis, 0, stripAxis.len, 6.53, 6.66, 0.02, 2.68, DARK);

  const dormerAxis = new Front(b, P(1.50, V_DORMER_FRONT), P(24.50, V_DORMER_FRONT));
  solid(dormerAxis, 0, dormerAxis.len, 10.62, 10.77, -(V_DORMER_FRONT - V_DORMER_TOP), 0, DARK);

  // Long-wing front (north) roof: 3 convex quads sharing exact internal edges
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

  // Ridge tiles along both ridges, seated into both slopes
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

  // Twin dark-capped boiler flues on a zinc flashing plate on the west front slope (`u = 2.15, v = 2.65`; `rect/front-right.jpg`, `rect/west-gable.jpg`)
  const flueSlope = new Front(b, P(2.15, 0), P(2.15, V_LRIDGE));
  flueSlope.prism(
    [
      [2.38, yFront(2.38) - 0.06],
      [2.92, yFront(2.92) - 0.06],
      [2.92, yFront(2.92) + 0.11],
      [2.38, yFront(2.38) + 0.11],
    ],
    -0.38,
    0.38,
    ZINC,
  );
  const fy = yFront(2.65);
  for (const off of [-0.18, 0.18]) {
    flueSlope.column(2.65, off, fy + 0.08, fy + 0.34, 0.052, ZINC, 8);
    solid(flueSlope, 2.54, 2.76, fy + 0.34, fy + 0.38, off - 0.11, off + 0.11, DARK);
    solid(flueSlope, 2.57, 2.73, fy + 0.42, fy + 0.46, off - 0.085, off + 0.085, DARK);
    flueSlope.column(2.65, off, fy + 0.38, fy + 0.42, 0.032, ZINC, 6);
  }
}

/** Four flat-topped brick chimneys on the long-wing ridge (`u = 3.6, 11.8, 20.0, 28.0`) with stepped zinc base flashings and corbelled heads. */
function buildChimneys(b: BuildingTools) {
  for (const u of [3.6, 11.8, 20.0, 28.0]) {
    const cf = new Front(b, P(u, 0), P(u, V_BACK));
    const v0 = V_LRIDGE - 0.78;
    const v1 = V_LRIDGE + 0.78;
    const collar: P2[] = [
      [v0, yFront(v0) - 0.10],
      [v1, yBack(v1) - 0.10],
      [v1, yBack(v1) + 0.14],
      [V_LRIDGE, Y_LRIDGE + 0.16],
      [v0, yFront(v0) + 0.14],
    ];
    cf.prism(collar, -0.54, 0.54, ZINC);

    // Main brick shaft, three oversailing brick corbel courses and flat stone cap (`photos/front-2025.jpg`, `rect/front-right.jpg`)
    solid(cf, V_LRIDGE - 0.70, V_LRIDGE + 0.70, 12.60, 14.86, -0.48, 0.48, BRICK);
    solid(cf, V_LRIDGE - 0.73, V_LRIDGE + 0.73, 14.86, 14.94, -0.51, 0.51, BRICK);
    solid(cf, V_LRIDGE - 0.76, V_LRIDGE + 0.76, 14.94, 15.02, -0.54, 0.54, BRICK);
    solid(cf, V_LRIDGE - 0.79, V_LRIDGE + 0.79, 15.02, 15.10, -0.57, 0.57, BRICK);
    solid(cf, V_LRIDGE - 0.83, V_LRIDGE + 0.83, 15.10, 15.20, -0.61, 0.61, STONE);
  }
}

/** Low-profile roof skylights on the cross-wing tiles: 4 in two pairs lower on the east slope, 2 staggered on the south-west slope. */
function buildSkylights(b: BuildingTools) {
  const world = new Front(b, [0, 0], [1, 0]);
  const L = Math.hypot(1, K_CROSS);

  const putSkylight = (u0: number, u1: number, v0: number, v1: number, eastSide: boolean) => {
    const dir = eastSide ? 1 : -1;
    const yAt = eastSide ? yCrossE : yCrossW;
    const pt = (u: number, v: number, h: number): P3 =>
      N(u + dir * (K_CROSS / L) * h, v, yAt(u) + h / L);

    const hFlashing = 0.052;
    const hTop = 0.072;
    const hSash = 0.064;
    const hGlass = 0.044;
    const rim = 0.06;
    const sash = 0.13;
    const out: [number, number][] = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
    const mid: [number, number][] = [[u0 + rim, v0 + rim], [u0 + rim, v1 - rim], [u1 - rim, v1 - rim], [u1 - rim, v0 + rim]];
    const inn: [number, number][] = [[u0 + sash, v0 + sash], [u0 + sash, v1 - sash], [u1 - sash, v1 - sash], [u1 - sash, v0 + sash]];

    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const [ou0, ov0] = out[i];
      const [ou1, ov1] = out[j];
      const [mu0, mv0] = mid[i];
      const [mu1, mv1] = mid[j];
      const [iu0, iv0] = inn[i];
      const [iu1, iv1] = inn[j];
      // Low zinc curb, dark outer frame, and white inner sash frame around recessed glass (`photos/east.jpg`, `rect/east.jpg`)
      world.quad(pt(ou0, ov0, hFlashing), pt(ou0, ov0, 0), pt(ou1, ov1, 0), pt(ou1, ov1, hFlashing), ZINC);
      world.quad(pt(ou0, ov0, hTop), pt(ou0, ov0, hFlashing), pt(ou1, ov1, hFlashing), pt(ou1, ov1, hTop), DARK);
      world.quad(pt(mu0, mv0, hTop), pt(ou0, ov0, hTop), pt(ou1, ov1, hTop), pt(mu1, mv1, hTop), DARK);
      world.quad(pt(mu1, mv1, hTop), pt(mu1, mv1, hSash), pt(mu0, mv0, hSash), pt(mu0, mv0, hTop), DARK);
      world.quad(pt(iu0, iv0, hSash), pt(mu0, mv0, hSash), pt(mu1, mv1, hSash), pt(iu1, iv1, hSash), FRAME);
      world.quad(pt(iu1, iv1, hSash), pt(iu1, iv1, hGlass), pt(iu0, iv0, hGlass), pt(iu0, iv0, hSash), FRAME);
    }
    world.quad(
      pt(inn[0][0], inn[0][1], hGlass),
      pt(inn[1][0], inn[1][1], hGlass),
      pt(inn[2][0], inn[2][1], hGlass),
      pt(inn[3][0], inn[3][1], hGlass),
      GLASS,
    );
  };

  // Four landscape skylights in two pairs lower down the cross-wing east slope (`photos/east.jpg`, `photos/east-2025.jpg`)
  for (const vc of [11.75, 9.55, 4.95, 2.05]) {
    putSkylight(35.42, 36.26, vc - 0.63, vc + 0.63, true);
  }
  // Two staggered skylights on the cross-wing south-west slope, strictly east of the south valley (`aerial-north-up.jpg`)
  putSkylight(31.55, 32.25, 10.25, 11.15, false);
  putSkylight(30.30, 31.10, 12.00, 12.90, false);
}
