/**
 * De Amsterdamse Montessori School, Willem Witsenstraat 14, Amsterdam-Zuid:
 * primary school of 1983 by Herman Hertzberger (one of the two Apollo schools, BAG pand 0363100012083302).
 *
 * Plan frame `P(u, v)` (`willem-witsenstraat-14-frame.ts`):
 * - `u` runs 0..24.35 m from west to east along Willem Witsenstraat.
 * - `v` runs 0..19.02 m from the south street front northward to the rear playground.
 * - Street ground is level at `y = 0`; all grounded walls and piers run down to `y = -0.5`.
 *
 * What was read per wall and roof, and from which photo:
 *
 * 1. South front (Willem Witsenstraat, `v = 0..2.15`, `u = 0.04..24.33`), read from `rect/south.jpg`,
 *    `rect/south-2019.jpg`, `photos/south.jpg`, `photos/south-west.jpg`, `photos/south-east.jpg` and `photos/corner-se.jpg`:
 *    - Off-white painted concrete-block base (`stone`) up to `y = 3.12` across the street storey; bare sandy concrete
 *      blocks (`brick`) above `y = 3.12`, with grey precast `concrete` lintels, sills, consoles, copings and stair soffit.
 *    - West overhanging bays' south return cheeks (`u = 0.04..1.05, v = 0.22`): ground storey open (`u < 1.05`), 1st-floor
 *      hanging bay (`y = 3.85..7.08`) and 2nd-floor hanging bay (`y = 7.60..10.86`) on concrete consoles, each carrying a
 *      1-column x 3-zone return window (two glass panes under a solid white top panel), white ventilation strip and concrete cap.
 *    - South-west quarter main south wall (`u = 1.05..9.24, v = 0.00`, coping top `y = 12.15`, notched down at `u = 8.48..9.24`
 *      above `y = 10.12`): narrow left ground window `u = 1.38..2.24, y = 0.72..2.98`, painted block pier `u = 2.24..3.10`,
 *      wide classroom window `u = 3.10..7.26, y = 0.72..2.98` (2 columns left of post `u = 4.72` + 3 columns right, 3 rows high),
 *      painted pier `u = 7.26..8.48`, and three-storey inner-corner window tower `u = 8.48..9.24`: ground window `y = 0.72..2.98`,
 *      1st-floor 1x3 window `y = 4.42..6.64` under concrete hood `y = 6.66..6.88`, 2nd-floor 1x3 window `y = 7.68..9.90` (with
 *      matching east return light on `u = 9.24, v = 0.35..1.25` above the `y = 7.80` stair roof) under concrete cap `y = 10.12..10.30`;
 *      three pulled-out red sloping awnings (`red`) above the three south ground-floor windows (`u = 1.32..2.30`, `3.04..7.32`,
 *      `8.46..9.24`).
 *    - Central stepped stair front and sheltered entrance (`u = 9.24..16.00`):
 *      - Recessed hall wall at `v = 2.15` (rising to `y = 12.25`, coping `12.38`): main entrance vestibule `u = 9.42..10.90,
 *        y = 0.00..2.98` (double glass doors with dark kickplate, dark top-left vent grille and glazed fanlight) under a
 *        concrete entrance hood `y = 3.26..3.46`; outdoor flight of concrete steps rising eastward behind a painted block
 *        balustrade wall (`u = 13.55..15.08, y <= 3.08` at `v = 0.35`) with grey-green/steel handrail to an upper porch landing
 *        (`y = 1.95`) and raised white door with glazed sidelight (`u = 13.85..14.88, y = 1.95..4.05`); above the stair roof,
 *        horizontal 8x4 glass-block clerestory window `u = 10.85..13.65, y = 7.95..8.92` in steel trim.
 *      - Projecting stair enclosure at `v = 0.22` (`u = 9.24..15.08`, flat roof `y = 7.80` from `FACTS.md` laser survey):
 *        thick diagonal concrete underside rising from `y = 3.46` (`u = 10.94`) to `y = 5.36` (`u = 13.74`), supporting seven
 *        white-framed stair windows sharing head `y = 7.56` whose sills step up with the stairs (`y = 3.94` on `u = 9.36..10.14`
 *        and `10.22..10.96`; `y = 4.58` on `11.04..11.80`; `y = 5.18` on `11.88..12.64`; `y = 5.74` on `12.72..13.48`,
 *        `13.56..14.26` and `14.34..15.00`).
 *      - Stepped right pier at `v = 0.00` (`u = 15.08..16.00`, cap `y = 8.62`) carrying tall 1x3 window `u = 15.18..15.90,
 *        y = 5.74..8.28` and rainwater downpipe at `u = 16.08`.
 *    - South-east quarter south wall (`u = 16.00..23.38, v = 0.00`, parapet `y = 10.75` around the `y = 9.40` roof terrace):
 *      stepped T-shaped classroom window (`u = 18.65..20.42, y = 2.18..3.04` 2-pane lower cutout; `u = 16.85..22.22,
 *      y = 3.18..4.92` upper band with casement + wide pane on each half below and 3 + 3 panes above, top-left solid white
 *      panel, concrete sills and lintel `y = 4.94..5.16`), street-name plaque (`u = 22.62..23.16, y = 2.38..2.54`), notched
 *      terrace parapet `u = 17.60..22.00` at `y = 9.75` holding a 4-panel white-framed glass balustrade (`y = 9.76..10.84`),
 *      and the south return (`u = 23.38..24.33, v = 0.22, y = 4.72..9.04`) of the south-east hanging classroom bay.
 *
 * 2. East side (Apollolaan, main wall `u = 23.38`, hanging bays out to `u = 24.33`, `v = 0.00..19.02`), read from
 *    `rect/east.jpg`, `rect/east-2019.jpg`, `photos/east.jpg`, `photos/north-east.jpg` and `photos/corner-se.jpg`:
 *    - South-east zone (`v = 0.00..7.47`): parapet at `y = 10.75` along the terrace (`v = 0.00..4.35`) stepping up to `y = 12.25`
 *      at `v = 4.35..7.47`; street-name plaque `v = 0.24..0.82, y = 2.38..2.54`; stepped T-shaped classroom window (`v = 2.15..5.55,
 *      y = 2.18..3.04` 4-pane lower cutout under `v = 1.35..6.35, y = 3.18..4.88` upper band); overhanging upper classroom bay
 *      (`u = 23.38..24.33, v = 0.22..7.47, y = 4.72..9.04`) on concrete consoles, concrete floor beam, block apron, two 3x3
 *      pane groups (top-left white infill panel) + 1x3 south/north return lights, white ventilation strip with two dark louvre
 *      slots, concrete lintel and full-width red sloping awning (`red`).
 *    - Middle pier (`v = 7.47..11.54, u = 23.38`): painted `stone` base up to `y = 3.12` and bare sandy `brick` shaft up to `y = 12.25`.
 *    - North-east zone (`v = 11.54..19.02`): recessed white ground door `v = 12.05..12.95, y = 0.00..2.28` and 3-bay ground
 *      window `v = 13.55..17.35, y = 0.70..2.32`; 1st-floor square window `v = 12.20..12.95, y = 3.92..4.88` and 4x2 classroom
 *      window `v = 13.08..17.05, y = 3.18..4.88`; north-east corner balcony (`u = 23.38..24.12, v = 17.10..18.75, y = 2.75..3.94`)
 *      with grey-green (`green`) parapet panels, upper doorway glazing `v = 17.25..18.20, y = 3.96..4.88` and grounded round
 *      concrete corner column (`u = 24.05, v = 18.72, y = -0.5..5.12`); overhanging upper classroom bay (`u = 23.38..24.33,
 *      v = 11.54..18.92, y = 4.72..9.04`) with full-width red sloping awning; and white-framed glass rooftop screen
 *      (`v = 13.00..19.02, y = 10.90..12.38`, solid white panel `13.00..13.95` + 4 glazed panels).
 *
 * 3. West side (main wall `u = 1.05`, hanging bays out to `u = 0.04`, central notch `u = 2.74`, `v = 0.00..19.02`), read from
 *    `rect/west.jpg`, `rect/west-2022.jpg`, `photos/west-end.jpg` and `photos/south-west.jpg`:
 *    - Three split-level classroom tiers under the `y = 12.05` parapet (no awnings on the west side):
 *      ground-floor classroom windows set back in `u = 1.05` (`v = 12.05..18.55` on NW and `v = 0.55..7.35` on SW, `y = 1.25..2.98`,
 *      two 3x2 groups under white ventilation strips), 1st-floor overhanging classroom bays (`u = 0.04..1.05, y = 3.45..7.08`,
 *      with small white-framed corner vent in the SW apron at `v = 7.25..7.58`) and 2nd-floor overhanging classroom bays
 *      (`u = 0.04..1.05, y = 7.20..10.86`) on both NW (`v = 11.78..18.80`) and SW (`v = 0.22..7.72`).
 *    - Central notch (`v = 7.72..11.56`, recessed wall at `u = 2.74`): sheltered ground-floor entrance door and window
 *      (`v = 8.40..10.85, y = 0.00..2.85`), cantilevered concrete balcony slab (`u = 0.18..2.74, y = 3.62..3.85`) with
 *      grey-green (`green`) panelled balustrade (`y = 3.85..4.78`) and steel rail, and two stacked 1x3 white-framed windows
 *      in the recessed notch wall (`v = 10.28..11.32`, `y = 4.92..6.75` and `y = 7.75..9.90`).
 *
 * 4. North side (`v = 19.02` on NW `u = 1.05..9.24` and NE `u = 16.30..23.38`, stepped high wall `v = 16.85` behind lower
 *    stair projection `v = 16.85..19.02, y = 7.85` on `u = 9.24..16.30` from BAG outline, laser heights and `aerial-north-up.jpg`):
 *    no photo — kept simple in the same `stone` / `brick` / `white` / `concrete` system, with the north return of the NE
 *    white-and-glass rooftop screen visible in `aerial-north-up.jpg`.
 *
 * 5. Roofs, terrace conservatory, central skylight and solar panels (`FACTS.md` laser survey, `aerial-north-up.jpg`,
 *    `rect/south.jpg`, `rect/east-2019.jpg`):
 *    - Closed `slate` roof slabs with `concrete` perimeter copings on the west roof (`y = 11.45`, coping `12.18`), central/NE
 *      high roof (`y = 12.10`, coping `12.38`), SE roof terrace (`y = 9.40`, coping `10.86`) and north/south stair bays (`y = 7.80`).
 *    - Glazed terrace access room (`u = 19.80..23.00, v = 3.45..4.35, y = 9.40..12.20`) at the north edge of the SE terrace.
 *    - Raised 7-bay pitched glass-and-metal skylight (`u = 9.85..15.95, v = 7.35..11.65`, ridge `y = 13.18`) over the central hall,
 *      with adjacent grey steel ventilation duct, air-handling box, two cylindrical vent cowls, secondary flat rooflights and
 *      grounded tilted solar-panel rows (`dark` panels in `copper` frames).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, opening, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {P} from './willem-witsenstraat-14-frame';
import {backFace, slabWall, solid} from './shell-front-kit';

// Allowed palette colours from FACTS.md
const BRICK: Col = 'brick';
const STONE: Col = 'stone';
const CONCRETE: Col = 'concrete';
const WHITE: Col = 'white';
const RED: Col = 'red';
const GREEN: Col = 'green';
const STEEL: Col = 'copper';
const ROOF: Col = 'slate';
const DARK: Col = 'dark';
const GLASS: Col = 'glass';

const FOOT = -0.48;
const Y_PAINT = 3.12;
const WALL_THK = 0.35;

/** Cut wall reveals 6 mm deeper than the glass plane so glass and frames stay distinct from the wall masonry. */
const REVEAL_BEHIND_GLASS = 0.006;

// Plan coordinates (metres in P(u, v))
const U_W_BAY = 0.02;
const U_W = 1.06;
const U_W_NOTCH = 2.74;
const U_SW_TOWER = 8.48;
const U_MID_W = 9.24;
const U_STAIR_E = 15.08;
const U_MID_E = 16.00;
const U_N_MID_E = 16.30;
const U_E = 23.34;
const U_E_BAY = 24.37;

const V_S = 0.00;
const V_STAIR_S = 0.22;
const V_MID_S = 2.15;
const V_TERR_N = 4.35;
const V_E_NOTCH_S = 7.47;
const V_W_NOTCH_S = 7.72;
const V_E_NOTCH_N = 11.54;
const V_W_NOTCH_N = 11.78;
const V_W_NOTCH_INNER_N = 11.56;
const V_MID_N = 16.85;
const V_N = 19.02;

// Key roof and parapet heights (metres)
const Y_W_DECK = 11.45;
const Y_W_TOP = 12.05;
const Y_E_DECK = 12.10;
const Y_E_TOP = 12.25;
const Y_TERR_DECK = 9.40;
const Y_TERR_TOP = 10.75;
const Y_STAIR_TOP = 7.64;

export function buildWillemWitsenstraat14(b: BuildingTools) {
  buildSouthWestFront(b);
  buildSouthCentralStairAndEntrance(b);
  buildSouthEastFront(b);
  buildEastSide(b);
  buildWestSide(b);
  buildNorthSide(b);
  buildRoofsAndSkylights(b);
}

// ---------------------------------------------------------------------------------------------------------------
// Shared wall, window, bay and detail helpers

/** Closed 0.35 m inward masonry wall cutting `holes` 6 mm deeper than `depth`. */
function cutSlabWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.18) {
  slabWall(f, ring, holes, c, depth + REVEAL_BEHIND_GLASS);
}

/**
 * Closed thinner wall (`thk`, e.g. 0.16 m on hanging window bays) cutting `holes` 6 mm deeper than `depth`. Narrow walls that are
 * nearly all window go without a back face (`back = false`): it lies unseen behind opaque glass.
 */
function cutThinWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth = 0.10, thk = 0.16, back = true) {
  f.wall(ring, holes, c, 0, depth + REVEAL_BEHIND_GLASS);
  f.rim(ring, -thk, 0, c);
  if (back) backFace(f, ring, -thk, c);
}

/** Watertight closed cylinder (both end caps included) at `(t, o)` from `y0` to `y1`. */
function closedCylinder(f: Front, t: number, o: number, y0: number, y1: number, r: number, c: Col, seg = 10) {
  f.put(new T.CylinderGeometry(r, r, y1 - y0, seg, 1, false).translate(t, (y0 + y1) / 2, o), c);
}

/** Four butt-jointed 6-sided frame bars inside `[t0..t1, y0..y1]` from `z0` to `z1`; callers keep `(z1 - z0) < bar`. */
function closedFrameRect(
  f: Front,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  bar: number,
  z0: number,
  z1: number,
  c: Col = WHITE,
) {
  solid(f, t0, t0 + bar, y0, y1, z0, z1, c);
  solid(f, t1 - bar, t1, y0, y1, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y0, y0 + bar, z0, z1, c);
  solid(f, t0 + bar, t1 - bar, y1 - bar, y1, z0, z1, c);
}

interface PaneGridSpec {
  depth?: number;
  frameW?: number;
  frameD?: number;
  /** Column weights across `[innerL..innerR]` and row weights up `[innerB..innerT]`. */
  colWeights: number[];
  rowWeights: number[];
  barW?: number;
  /** Cells `[colIndex, rowIndex]` (0-based from left, bottom) filled with solid panels instead of glass. */
  solidCells?: {col: number; row: number; colName?: Col}[];
  /** Cells `[colIndex, rowIndex]` carrying an extra inner casement sash frame. */
  casementCells?: {col: number; row: number}[];
}

/**
 * Glazes a rectangular region `[t0..t1, y0..y1]` at `-depth`:
 * - Outer frame shallower than wide (`frameD < frameW`), touching `-depth`.
 * - Glazing bars 3.0 cm deep (`z = -depth .. -depth + 0.030`) and 3.8 cm wide (`0.030 < 0.038`), touching the glass.
 * - Individual glass patches per open cell (`2 mm` tuck `< 5 mm` abutment tolerance) so zero glass lies behind frames or panels.
 */
function glazeRegion(f: Front, t0: number, t1: number, y0: number, y1: number, spec: PaneGridSpec) {
  const depth = spec.depth ?? 0.18;
  const frameW = spec.frameW ?? 0.072;
  const frameD = spec.frameD ?? 0.050; // 0.050 < 0.072
  const barW = spec.barW ?? 0.038;
  const barD = 0.030; // 3 cm deep, touching glass, < 0.038 wide

  if (frameW > 0) {
    closedFrameRect(f, t0, t1, y0, y1, frameW, -depth, -depth + frameD, WHITE);
  }

  const inL = t0 + frameW;
  const inR = t1 - frameW;
  const inB = y0 + frameW;
  const inT = y1 - frameW;
  const cols = spec.colWeights.length;
  const rows = spec.rowWeights.length;
  const sumC = spec.colWeights.reduce((a, b) => a + b, 0);
  const sumR = spec.rowWeights.reduce((a, b) => a + b, 0);
  const clearW = inR - inL - (cols - 1) * barW;
  const clearH = inT - inB - (rows - 1) * barW;

  const colEdges: [number, number][] = [];
  let curT = inL;
  for (let c = 0; c < cols; c++) {
    const w = (clearW * spec.colWeights[c]) / sumC;
    colEdges.push([curT, curT + w]);
    curT += w + barW;
  }

  const rowEdges: [number, number][] = [];
  let curY = inB;
  for (let r = 0; r < rows; r++) {
    const h = (clearH * spec.rowWeights[r]) / sumR;
    rowEdges.push([curY, curY + h]);
    curY += h + barW;
  }

  // Horizontal 3 cm deep glazing bars spanning full inner width
  for (let r = 0; r + 1 < rows; r++) {
    const by0 = rowEdges[r][1];
    solid(f, inL, inR, by0, by0 + barW, -depth, -depth + barD, WHITE);
  }
  // Vertical 3 cm deep glazing bars butt-jointed between horizontal bars
  for (let c = 0; c + 1 < cols; c++) {
    const bt0 = colEdges[c][1];
    for (let r = 0; r < rows; r++) {
      solid(f, bt0, bt0 + barW, rowEdges[r][0], rowEdges[r][1], -depth, -depth + barD, WHITE);
    }
  }

  // Fill each cell with either a solid flush panel or recessed glass (with optional casement sash frame)
  for (let c = 0; c < cols; c++) {
    const [ca, ce] = colEdges[c];
    for (let r = 0; r < rows; r++) {
      const [rb, rt] = rowEdges[r];
      const solidCell = spec.solidCells?.find(s => s.col === c && s.row === r);
      if (solidCell) {
        solid(f, ca, ce, rb, rt, -depth, -depth + 0.034, solidCell.colName ?? WHITE);
        continue;
      }
      const hasCasement = spec.casementCells?.some(s => s.col === c && s.row === r);
      if (hasCasement) {
        const sw = 0.045;
        closedFrameRect(f, ca, ce, rb, rt, sw, -depth, -depth + 0.034, WHITE);
        f.patch(ca + sw - 0.002, ce - sw + 0.002, rb + sw - 0.002, rt - sw + 0.002, -depth, GLASS);
      } else {
        f.patch(ca - 0.002, ce + 0.002, rb - 0.002, rt + 0.002, -depth, GLASS);
      }
    }
  }
}

/** Glazes a full `Hole` using `glazeRegion`. */
function glazeHole(f: Front, h: Hole, spec: PaneGridSpec) {
  glazeRegion(f, h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, spec);
}

/** Split two-group classroom window (`leftGroup || centralPost || rightGroup`) inside one `Hole`. */
function glazeSplitClassroomHole(
  f: Front,
  h: Hole,
  leftSpec: PaneGridSpec,
  rightSpec: PaneGridSpec,
  postW = 0.14,
  splitFrac = 0.5,
) {
  const depth = leftSpec.depth ?? 0.18;
  const frameW = leftSpec.frameW ?? 0.072;
  const frameD = leftSpec.frameD ?? 0.050;
  const t0 = h.t - h.w / 2;
  const t1 = h.t + h.w / 2;
  closedFrameRect(f, t0, t1, h.y0, h.y1, frameW, -depth, -depth + frameD, WHITE);

  const inL = t0 + frameW;
  const inR = t1 - frameW;
  const inB = h.y0 + frameW;
  const inT = h.y1 - frameW;
  const p0 = inL + (inR - inL - postW) * splitFrac;
  const p1 = p0 + postW;

  // Proud central dividing post (shallower than wide: 0.054 < 0.14)
  solid(f, p0, p1, inB, inT, -depth, -depth + 0.054, WHITE);

  glazeRegion(f, inL, p0, inB, inT, {...leftSpec, depth, frameW: 0});
  glazeRegion(f, p1, inR, inB, inT, {...rightSpec, depth, frameW: 0});
}

const concreteSill = (f: Front, t0: number, t1: number, yTop: number, th = 0.08, out = 0.075) =>
  solid(f, t0 - 0.04, t1 + 0.04, yTop - th, yTop, 0, out, CONCRETE);

const concreteLintel = (f: Front, t0: number, t1: number, yBot: number, th = 0.22, out = 0.12) =>
  solid(f, t0 - 0.06, t1 + 0.06, yBot, yBot + th, 0, out, CONCRETE);

/**
 * Red sloping awning as a 5 cm thick watertight prism with a short vertical front valence flap (`FACTS.md`),
 * counter-clockwise in `(o, y)` so all faces and end caps point strictly outward and upward.
 */
function slopingAwning(
  f: Front,
  t0: number,
  t1: number,
  yTop: number,
  yFront: number,
  proj = 0.76,
  oBase = 0,
) {
  const thk = 0.052;
  const flap = 0.14;
  const oTip = oBase + proj;
  const profile: P2[] = [
    [oBase, yTop - thk * 1.12],
    [oTip - thk, yFront - thk],
    [oTip - thk, yFront - flap],
    [oTip, yFront - flap],
    [oTip, yFront],
    [oBase, yTop],
  ];
  f.run(profile, t0, t1, RED, true);
}

/** Proud white-bordered dark Amsterdam street-name plaque (>= 5.5 cm proud, zero stacked overlap). */
function streetPlaque(f: Front, t0: number, t1: number, y0: number, y1: number) {
  const rim = 0.022;
  closedFrameRect(f, t0, t1, y0, y1, rim, 0, 0.055, WHITE);
  solid(f, t0 + rim, t1 - rim, y0 + rim, y1 - rim, 0, 0.060, DARK);
}

/** Grey steel rainwater downpipe with wall brackets. */
function rainPipe(f: Front, t: number, y0: number, y1: number, o = 0.065) {
  const r = 0.042;
  closedCylinder(f, t, o, y0, y1, r, STEEL, 10);
  const n = Math.max(2, Math.round((y1 - y0) / 2.1));
  for (let i = 0; i <= n; i++) {
    const y = y0 + 0.30 + ((y1 - y0 - 0.60) * i) / n;
    solid(f, t - 0.032, t + 0.032, y - 0.022, y + 0.022, 0, o + r + 0.008, STEEL);
  }
}

/**
 * Hertzberger's stepped T-shaped classroom window (`rect/south.jpg`, `rect/east.jpg`):
 * - Lower narrow cutout `y = 2.18..3.04` in the `stone` wall (2 panes on south, 4 panes on east).
 * - Upper wide band `y = 3.18..4.88/4.92` in the `brick` wall: `[casement | wide pane] || [wide pane | casement]`
 *   below transom and `[3 panes] || [3 panes]` above transom (top-left solid white panel), plus concrete sills and lintel.
 */
function glazeTWindow(
  f: Front,
  loHole: Hole,
  hiHole: Hole,
  lowerColsPerHalf: 1 | 2,
  topLeftSolid = true,
) {
  const depth = 0.18;
  // Lower cutout in `stone` wall
  if (lowerColsPerHalf === 1) {
    glazeHole(f, loHole, {
      depth,
      frameW: 0.068,
      frameD: 0.048,
      colWeights: [1, 1],
      rowWeights: [1],
      barW: 0.055,
    });
  } else {
    const halfSpec: PaneGridSpec = {depth, frameW: 0.068, frameD: 0.048, colWeights: [1, 1], rowWeights: [1]};
    glazeSplitClassroomHole(f, loHole, halfSpec, halfSpec, 0.12);
  }
  concreteSill(f, loHole.t - loHole.w / 2, loHole.t + loHole.w / 2, loHole.y0, 0.08, 0.08);

  // Continuous concrete band/sill between lower cutout and upper wide band (`y = 3.04..3.18`)
  solid(f, hiHole.t - hiHole.w / 2 - 0.05, hiHole.t + hiHole.w / 2 + 0.05, loHole.y1, hiHole.y0, 0, 0.085, CONCRETE);

  // Upper wide band: custom asymmetric middle row `[1, 2]` + symmetric top row `[1, 1, 1]` on each half
  const frameW = 0.072;
  const frameD = 0.050;
  const postW = 0.14;
  const trH = 0.075;
  const ht0 = hiHole.t - hiHole.w / 2;
  const ht1 = hiHole.t + hiHole.w / 2;
  closedFrameRect(f, ht0, ht1, hiHole.y0, hiHole.y1, frameW, -depth, -depth + frameD, WHITE);

  const inL = ht0 + frameW;
  const inR = ht1 - frameW;
  const inB = hiHole.y0 + frameW;
  const inT = hiHole.y1 - frameW;
  const mid0 = (inL + inR - postW) / 2;
  const mid1 = mid0 + postW;
  const tr0 = inB + (inT - inB - trH) * 0.52;
  const tr1 = tr0 + trH;

  solid(f, mid0, mid1, inB, inT, -depth, -depth + 0.054, WHITE);
  solid(f, inL, mid0, tr0, tr1, -depth, -depth + 0.050, WHITE);
  solid(f, mid1, inR, tr0, tr1, -depth, -depth + 0.050, WHITE);

  // Left half: lower `[casement(1) | wide picture pane(2)]`, upper `[white panel | pane | pane]`
  glazeRegion(f, inL, mid0, inB, tr0, {
    depth,
    frameW: 0,
    colWeights: [1, 2.05],
    rowWeights: [1],
    casementCells: [{col: 0, row: 0}],
  });
  glazeRegion(f, inL, mid0, tr1, inT, {
    depth,
    frameW: 0,
    colWeights: [1, 1, 1],
    rowWeights: [1],
    solidCells: topLeftSolid ? [{col: 0, row: 0, colName: WHITE}] : [],
  });

  // Right half: lower `[wide picture pane(2) | casement(1)]`, upper `[pane | pane | pane]`
  glazeRegion(f, mid1, inR, inB, tr0, {
    depth,
    frameW: 0,
    colWeights: [2.05, 1],
    rowWeights: [1],
    casementCells: [{col: 1, row: 0}],
  });
  glazeRegion(f, mid1, inR, tr1, inT, {
    depth,
    frameW: 0,
    colWeights: [1, 1, 1],
    rowWeights: [1],
  });

  concreteLintel(f, ht0, ht1, hiHole.y1, 0.22, 0.13);
}

interface ClassroomBayConfig {
  /** Base wall front (standing at `u = 23.38` on east or `u = 1.05` on west); bay projects `+proj` along `+o`. */
  host: Front;
  t0: number;
  t1: number;
  proj: number;
  yConsole0: number;
  yFloor0: number;
  yFloor1: number;
  yApron1: number;
  yWin0: number;
  yWin1: number;
  yVent1: number;
  yCap1: number;
  awning: boolean;
  skipLeftConsole?: boolean;
  skipRightConsole?: boolean;
  /** Optional small square vent in the apron near `t0` (SW 1st-floor west bay in `rect/west.jpg`). */
  apronLeftVent?: boolean;
}

/**
 * Overhanging white classroom window bay on thick concrete floor slab and consoles (`FACTS.md`):
 * closed 3-sided white bay casing (`thk = 0.16 m`) with two 3x3 front window groups + 1x3 return lights,
 * white ventilation strip with two cut recessed dark louvre grilles, overhanging concrete lintel and closed `slate` roof.
 */
function buildClassroomBay(cfg: ClassroomBayConfig) {
  const {
    host, t0, t1, proj,
    yConsole0, yFloor0, yFloor1, yApron1, yWin0, yWin1, yVent1, yCap1,
    awning, skipLeftConsole = false, skipRightConsole = false, apronLeftVent = false,
  } = cfg;
  const len = t1 - t0;
  const thk = 0.16;
  const depth = 0.10;

  // Sub-fronts for the three outward faces of the projecting bay: left return, front face, right return
  const bayLeft = host.sub([t0, 0], [t0, proj]);
  const bayFront = host.sub([t0, proj], [t1, proj]);
  const bayRight = host.sub([t1, proj], [t1, 0]);

  // 1. Two chamfered precast concrete consoles supporting the bay floor
  const consoleRing: P2[] = [
    [0, yConsole0],
    [proj * 0.65, yConsole0],
    [proj * 0.92, yConsole0 + (yFloor0 - yConsole0) * 0.55],
    [proj * 0.92, yFloor0],
    [0, yFloor0],
  ];
  if (!skipLeftConsole) bayLeft.prism(consoleRing, -0.44, -0.08, CONCRETE);
  if (!skipRightConsole) {
    const rightCon = host.sub([t1 - 0.44, 0], [t1 - 0.44, proj]);
    rightCon.prism(consoleRing, -0.36, 0, CONCRETE);
  }

  // 2. Concrete floor beam, concrete-block apron, and concrete sill band
  solid(host, t0 - 0.02, t1 + 0.02, yFloor0, yFloor1, 0, proj + 0.02, CONCRETE);
  if (apronLeftVent) {
    // Cut small white-framed corner vent in the SW 1st-floor apron (`rect/west-2022.jpg` at `t = 11.45..11.80`)
    const vh = opening(0.16, 0.48, yFloor1 + 0.04, yApron1 - 0.03);
    cutThinWall(bayFront, rect(0, len, yFloor1, yApron1), [vh], BRICK, 0.08, proj);
    closedFrameRect(bayFront, 0.16, 0.48, yFloor1 + 0.04, yApron1 - 0.03, 0.045, -0.08, -0.042, WHITE);
    solid(bayFront, 0.205, 0.435, yFloor1 + 0.085, yApron1 - 0.075, -0.08, -0.052, DARK);
  } else {
    solid(host, t0, t1, yFloor1, yApron1, 0, proj, BRICK);
  }
  solid(host, t0 - 0.03, t1 + 0.03, yApron1, yWin0, 0, proj + 0.035, CONCRETE);

  // 3. Three-sided bay walls (`yWin0..yVent1`) in off-white `stone` host masonry (`proj >= 1.03 m` so side returns are full host walls),
  // butt-jointed cleanly at corners (`bayLeft` and `bayRight` span `0..proj`, `bayFront` spans `thk..len - thk`)
  const frontSpan = len - 2 * thk;
  const bayFrontInner = host.sub([t0 + thk, proj], [t1 - thk, proj]);
  const frontHole = opening(0.08, frontSpan - 0.08, yWin0 + 0.06, yWin1 - 0.06);
  const vMid = frontSpan / 2;
  const ventL = opening(vMid * 0.5 - 0.70, vMid * 0.5 + 0.70, yWin1 + 0.10, yVent1 - 0.09);
  const ventR = opening(vMid * 1.5 - 0.70, vMid * 1.5 + 0.70, yWin1 + 0.10, yVent1 - 0.09);
  cutThinWall(bayFrontInner, rect(0, frontSpan, yWin0, yVent1), [frontHole, ventL, ventR], STONE, depth, thk);

  const leftHole = opening(0.14, proj - thk - 0.08, yWin0 + 0.06, yWin1 - 0.06);
  const rightHole = opening(thk + 0.08, proj - 0.14, yWin0 + 0.06, yWin1 - 0.06);
  // The narrow side lights sit shallower than the front ones, or the corner post hides them
  const sideDepth = 0.05;
  cutThinWall(bayLeft, rect(0, proj, yWin0, yVent1), [leftHole], STONE, sideDepth, thk, false);
  cutThinWall(bayRight, rect(0, proj, yWin0, yVent1), [rightHole], STONE, sideDepth, thk, false);

  // Two 3x3 pane groups on front (tall bottom row, square middle row, shallow top row; top-left solid white panel)
  const groupLeft: PaneGridSpec = {
    depth,
    frameW: 0.062,
    frameD: 0.044,
    colWeights: [1, 1, 1],
    rowWeights: [0.96, 0.84, 0.44],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  };
  const groupRight: PaneGridSpec = {
    depth,
    frameW: 0.062,
    frameD: 0.044,
    colWeights: [1, 1, 1],
    rowWeights: [0.96, 0.84, 0.44],
  };
  glazeSplitClassroomHole(bayFrontInner, frontHole, groupLeft, groupRight, 0.15);

  // 1x3 return windows on both short cheeks (top cell solid white hopper panel)
  const sideSpec: PaneGridSpec = {
    depth: sideDepth,
    frameW: 0.056,
    frameD: 0.040,
    colWeights: [1],
    rowWeights: [0.96, 0.84, 0.44],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  };
  glazeHole(bayLeft, leftHole, sideSpec);
  glazeHole(bayRight, rightHole, sideSpec);

  // 4. White-framed recessed dark louvre grilles in the upper ventilation zone (`yWin1..yVent1`)
  for (const vh of [ventL, ventR]) {
    const va = vh.t - vh.w / 2;
    const ve = vh.t + vh.w / 2;
    closedFrameRect(bayFrontInner, va, ve, vh.y0, vh.y1, 0.042, -depth, -depth + 0.032, WHITE);
    solid(bayFrontInner, va + 0.042, ve - 0.042, vh.y0 + 0.042, vh.y1 - 0.042, -depth, -depth + 0.025, DARK);
  }

  // 5. Overhanging concrete lintel frame (`yVent1..yCap1`) and inset closed `slate` weather roof (`zero` coplanar top)
  const capOut = 0.07;
  solid(bayFront, -capOut, len + capOut, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(bayLeft, 0, proj - 0.14, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(bayRight, 0.14, proj, yVent1, yCap1, -0.14, capOut, CONCRETE);
  solid(host, t0 + 0.14 - capOut, t1 - 0.14 + capOut, yVent1, yCap1 - 0.04, 0, proj - 0.14, ROOF);

  // 6. Optional red sloping awning pulled out above the bay window
  if (awning) {
    slopingAwning(bayFront, -0.02, len + 0.02, yWin1 + 0.02, yWin1 - 0.62, 0.78, 0.005);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 1. South-West Quarter South Front & Corner Window Tower

function buildSouthWestFront(b: BuildingTools) {
  const f = new Front(b, P(U_W, V_S), P(U_MID_W, V_S)); // len = 8.19, t = u - 1.05

  // Painted `stone` ground storey (`y = -0.5..3.12`)
  const swLoLeft = opening(1.38 - U_W, 2.24 - U_W, 0.72, 2.98);
  const swLoWide = opening(3.10 - U_W, 7.26 - U_W, 0.72, 2.98);
  const swCorner0 = opening(8.54 - U_W, 9.14 - U_W, 0.72, 2.98);
  cutSlabWall(f, rect(0, f.len, FOOT, Y_PAINT), [swLoLeft, swLoWide, swCorner0], STONE, 0.18);

  glazeHole(f, swLoLeft, {
    depth: 0.18,
    colWeights: [1],
    rowWeights: [0.85, 0.90, 0.42],
  });
  concreteSill(f, swLoLeft.t - swLoLeft.w / 2, swLoLeft.t + swLoLeft.w / 2, swLoLeft.y0);

  const wideL: PaneGridSpec = {depth: 0.18, colWeights: [1, 1], rowWeights: [0.85, 0.90, 0.42]};
  const wideR: PaneGridSpec = {depth: 0.18, colWeights: [1, 1, 1], rowWeights: [0.85, 0.90, 0.42]};
  glazeSplitClassroomHole(f, swLoWide, wideL, wideR, 0.14, 0.40);
  concreteSill(f, swLoWide.t - swLoWide.w / 2, swLoWide.t + swLoWide.w / 2, swLoWide.y0);

  glazeHole(f, swCorner0, {
    depth: 0.18,
    colWeights: [1],
    rowWeights: [0.85, 0.90, 0.42],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });
  concreteSill(f, swCorner0.t - swCorner0.w / 2, swCorner0.t + swCorner0.w / 2, swCorner0.y0);

  // Three red sloping awnings along the south ground-floor windows (`rect/south.jpg`, `photos/south-west.jpg`)
  slopingAwning(f, 1.32 - U_W, 2.30 - U_W, 3.18, 2.12, 0.80, 0);
  slopingAwning(f, 3.04 - U_W, 7.32 - U_W, 3.18, 2.12, 0.80, 0);
  slopingAwning(f, 8.46 - U_W, 9.22 - U_W, 3.18, 2.12, 0.72, 0);

  // Upper `brick` wall (`y = 3.12..12.05`, stepping down at `u = 8.48..9.24` above `y = 10.12`)
  const tTower = U_SW_TOWER - U_W; // 7.43
  const swCorner1 = opening(8.54 - U_W, 9.14 - U_W, 4.42, 6.64);
  const swCorner2 = opening(8.54 - U_W, 9.14 - U_W, 7.68, 9.90);
  const swBrickRing: P2[] = [
    [0, Y_PAINT],
    [f.len, Y_PAINT],
    [f.len, 10.12],
    [tTower, 10.12],
    [tTower, Y_W_TOP],
    [0, Y_W_TOP],
  ];
  cutSlabWall(f, swBrickRing, [swCorner1, swCorner2], BRICK, 0.18);

  const cornerTowerSpec: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1],
    rowWeights: [0.74, 0.74, 0.66],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  };
  for (const h of [swCorner1, swCorner2]) {
    glazeHole(f, h, cornerTowerSpec);
    concreteSill(f, h.t - h.w / 2, h.t + h.w / 2, h.y0);
  }
  // Concrete lintel over 1st-floor corner window and top concrete hood/roof over 2nd-floor corner tower (`y = 10.12..10.30`)
  solid(f, tTower - 0.02, f.len + 0.06, 6.66, 6.88, 0, 0.12, CONCRETE);
  solid(f, tTower + 0.02, f.len + 0.06, 10.12, 10.30, -1.35, 0.12, CONCRETE);
  solid(f, tTower + 0.06, f.len - 0.04, 10.12, 10.26, -1.30, -0.06, ROOF);

  // East return cheek of SW block (`u = 9.24, v = 0.35..2.15`, butt-jointed at `v = 0.35` behind the south wall)
  const cheekE = new Front(b, P(U_MID_W, WALL_THK), P(U_MID_W, V_MID_S)); // len = 1.80, normal +u
  // Ground-floor porch return (`y = -0.5..3.46`, exposed inside sheltered entrance)
  cutSlabWall(cheekE, rect(0, cheekE.len, FOOT, 3.46), [], STONE, 0.16);
  // 2nd-floor corner-tower east return (`v = 0.35..1.35, y = 7.80..10.12`, exposed above `y = 7.80` stair roof; `photos/south-east.jpg`)
  const eastTowerHole = opening(0.14, 0.84, 7.90, 9.90);
  const cheekUpperRing: P2[] = [
    [0, 7.80],
    [1.80, 7.80],
    [1.80, Y_W_TOP],
    [1.00, Y_W_TOP],
    [1.00, 10.12],
    [0, 10.12],
  ];
  cutSlabWall(cheekE, cheekUpperRing, [eastTowerHole], BRICK, 0.16);
  glazeHole(cheekE, eastTowerHole, {
    depth: 0.16,
    colWeights: [1],
    rowWeights: [0.68, 0.68, 0.56],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });

  // High `brick` step-back return behind the `y = 10.30` corner tower (`u = 8.48, v = 0.35..1.35, y = 10.30..12.05`)
  const towerBackE = new Front(b, P(U_SW_TOWER, WALL_THK), P(U_SW_TOWER, 1.35));
  cutSlabWall(towerBackE, rect(0, towerBackE.len, 10.26, Y_W_TOP), [], BRICK, 0.16);
  const towerBackS = new Front(b, P(U_SW_TOWER, 1.35), P(U_MID_W, 1.35));
  cutSlabWall(towerBackS, rect(0, towerBackS.len, 10.26, Y_W_TOP), [], BRICK, 0.16);
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Central Stepped Stair Front, Sloping Concrete Underside & Sheltered Entrance

function buildSouthCentralStairAndEntrance(b: BuildingTools) {
  // A. Recessed main central hall wall at `v = 2.15` (`u = 9.24..16.00`, `len = 6.76`)
  const hall = new Front(b, P(U_MID_W, V_MID_S), P(U_MID_E, V_MID_S));

  // Painted `stone` sheltered porch wall (`u = 9.24..15.08`, `t = 0..5.84`, `y = -0.5..5.40`)
  const mainEntry = opening(0.18, 1.66, 0.00, 2.98); // u = 9.42..10.90
  const upperPorchDoor = opening(4.61, 5.64, 1.95, 4.05); // u = 13.85..14.88
  cutSlabWall(hall, rect(0, 5.84, FOOT, 5.40), [mainEntry, upperPorchDoor], STONE, 0.20);

  // Main ground-floor entrance doors & fanlight (`rect/south-2019.jpg`, `rect/south.jpg`)
  const ed = 0.20;
  closedFrameRect(hall, 0.18, 1.66, 0.00, 2.98, 0.075, -ed, -ed + 0.052, WHITE);
  solid(hall, 0.255, 1.585, 2.18, 2.26, -ed, -ed + 0.052, WHITE); // transom
  solid(hall, 0.94, 1.02, 0.075, 2.905, -ed, -ed + 0.050, WHITE); // meeting mullion

  // Double glazed doors with tall dark kickplates and steel pull handles
  for (const [da, de] of [[0.255, 0.94], [1.02, 1.585]] as const) {
    closedFrameRect(hall, da, de, 0.075, 2.18, 0.055, -ed, -ed + 0.040, WHITE);
    solid(hall, da + 0.055, de - 0.055, 0.075, 0.34, -ed, -ed + 0.036, DARK);
    hall.patch(da + 0.053, de - 0.053, 0.338, 2.127, -ed, GLASS);
  }
  closedCylinder(hall, 0.88, -ed + 0.06, 0.92, 1.24, 0.015, STEEL, 8);
  closedCylinder(hall, 1.08, -ed + 0.06, 0.92, 1.24, 0.015, STEEL, 8);

  // Top-left dark ventilation grille and top-right glass fanlight
  solid(hall, 0.255, 0.94, 2.26, 2.905, -ed, -ed + 0.034, DARK);
  hall.patch(1.018, 1.587, 2.258, 2.907, -ed, GLASS);

  // Upper raised-porch white door with 3-pane left glazed sidelight (`t = 4.61..5.64, y = 1.95..4.05`)
  closedFrameRect(hall, 4.61, 5.64, 1.95, 4.05, 0.068, -ed, -ed + 0.048, WHITE);
  solid(hall, 4.94, 5.01, 2.018, 3.982, -ed, -ed + 0.048, WHITE);
  glazeRegion(hall, 4.678, 4.94, 2.018, 3.982, {depth: ed, frameW: 0, colWeights: [1], rowWeights: [1, 1, 1]});
  solid(hall, 5.01, 5.572, 2.018, 3.982, -ed, -ed + 0.036, WHITE);
  closedCylinder(hall, 5.08, -ed + 0.055, 2.88, 3.04, 0.014, STEEL, 8);

  // Two small wall lamp/vent blocks on the painted porch wall (`rect/south.jpg`)
  solid(hall, 2.18, 2.34, 1.96, 2.12, 0, 0.06, CONCRETE);
  solid(hall, 2.66, 2.82, 1.96, 2.12, 0, 0.06, CONCRETE);

  // Outdoor concrete porch steps (`t = 2.15..4.31`), landing (`t = 4.31..5.84, y <= 1.95`), front balustrade & handrail
  solid(hall, 0.05, 1.80, FOOT, 0.04, 0, 1.50, CONCRETE); // entrance threshold slab
  solid(hall, 4.31, 5.84, FOOT, 1.95, 0, 1.45, CONCRETE); // upper porch landing
  const nSteps = 9;
  for (let i = 0; i < nSteps; i++) {
    const sa = 2.15 + (2.16 * i) / nSteps;
    const se = 2.15 + (2.16 * (i + 1)) / nSteps;
    const sy = ((i + 1) / nSteps) * 1.95;
    solid(hall, sa, se, FOOT, sy, 0, 1.35, CONCRETE);
  }
  // Solid painted block balustrade wall in front of the raised landing (`v = 0.35..0.70`, `o = 1.45..1.80`)
  solid(hall, 4.31, 5.84, FOOT, 3.00, 1.45, 1.80, STONE);
  solid(hall, 4.28, 5.84, 3.00, 3.08, 1.42, 1.83, CONCRETE);
  // Sloping steel handrail (`copper`) on vertical posts up the outdoor steps
  hall.prism([[2.20, 0.96], [4.31, 2.86], [4.31, 2.93], [2.20, 1.03]], 1.28, 1.35, STEEL);
  for (const frac of [0.05, 0.35, 0.65, 0.95]) {
    const pt = 2.15 + 2.16 * frac;
    const py = 1.95 * frac;
    solid(hall, pt - 0.025, pt + 0.025, py, py + 0.96, 1.28, 1.35, STEEL);
  }

  // Upper `brick` central hall wall (`v = 2.15`, above the `y = 7.80` stair roof and `y = 8.62` right pier, up to `y = 12.25`)
  const glassBlockHole = opening(1.61, 4.41, 7.96, 8.92); // u = 10.85..13.65
  const hallUpperRing: P2[] = [
    [0, 7.80],
    [5.84, 7.80],
    [5.84, 8.62],
    [6.76, 8.62],
    [6.76, Y_E_TOP],
    [0, Y_E_TOP],
  ];
  cutSlabWall(hall, hallUpperRing, [glassBlockHole], BRICK, 0.16);
  glazeHole(hall, glassBlockHole, {
    depth: 0.16,
    frameW: 0.065,
    frameD: 0.046,
    colWeights: [1, 1, 1, 1, 1, 1, 1, 1],
    rowWeights: [1, 1, 1, 1],
  });
  solid(hall, 1.56, 4.46, 8.92, 9.02, 0, 0.08, STEEL);

  // B. Projecting Stepped Stair Front (`v = 0.22`, `u = 9.24..15.08`, `len = 5.84`)
  const stair = new Front(b, P(U_MID_W, V_STAIR_S), P(U_STAIR_E, V_STAIR_S));

  // Entrance canopy slab (`u = 9.24..10.75, y = 3.26..3.46`) and diagonal sloping concrete stair soffit (`y = 3.46 -> 5.36`)
  solid(stair, 0, 1.51, 3.26, 3.46, -1.93, 0.10, CONCRETE);
  const soffitRing: P2[] = [
    [0, 3.46],
    [1.70, 3.46],
    [4.22, 5.36],
    [5.84, 5.36],
    [5.84, 5.64],
    [4.20, 5.64],
    [1.74, 3.84],
    [0, 3.84],
  ];
  stair.prism(soffitRing, -1.93, 0.02, CONCRETE);

  // Stepped front wall (`v = 0.22`, 0.35 m thick inward) with 7 stepped white-framed stair windows sharing head `y = 7.56`
  const stairHoles: Hole[] = [
    opening(0.12, 0.90, 3.94, 7.56), // #1 u = 9.36..10.14
    opening(0.98, 1.72, 3.94, 7.56), // #2 u = 10.22..10.96
    opening(1.80, 2.56, 4.58, 7.56), // #3 u = 11.04..11.80
    opening(2.64, 3.40, 5.18, 7.56), // #4 u = 11.88..12.64
    opening(3.48, 4.24, 5.74, 7.56), // #5 u = 12.72..13.48
    opening(4.32, 5.02, 5.74, 7.56), // #6 u = 13.56..14.26
    opening(5.10, 5.74, 5.74, 7.56), // #7 u = 14.34..14.98
  ];
  const stairWallRing: P2[] = [
    [0, 3.84],
    [1.74, 3.84],
    [4.20, 5.64],
    [5.84, 5.64],
    [5.84, Y_STAIR_TOP],
    [0, Y_STAIR_TOP],
  ];
  cutSlabWall(stair, stairWallRing, stairHoles, BRICK, 0.14);

  // Glaze each of the 7 stepped stair windows with exact transom positions from `rect/south.jpg`
  glazeHole(stair, stairHoles[0], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [0.74, 1.00, 1.88]});
  glazeHole(stair, stairHoles[1], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [0.74, 2.88]});
  glazeHole(stair, stairHoles[2], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [1]});
  glazeHole(stair, stairHoles[3], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [1]});
  glazeHole(stair, stairHoles[4], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [1]});
  glazeHole(stair, stairHoles[5], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [1]});
  glazeHole(stair, stairHoles[6], {depth: 0.14, frameW: 0.062, frameD: 0.044, colWeights: [1], rowWeights: [0.58, 1.24]});

  // Proud white mullions, continuous white head rail (`y = 7.56..7.64`) and stepped white sill trims (`>= 5.5 cm` proud)
  solid(stair, 0.06, 5.80, 7.56, 7.64, 0, 0.06, WHITE);
  const mullionPairs: [number, number, number][] = [
    [0.04, 0.12, 3.88],
    [0.90, 0.98, 3.88],
    [1.72, 1.80, 3.88],
    [2.56, 2.64, 4.52],
    [3.40, 3.48, 5.12],
    [4.24, 4.32, 5.68],
    [5.02, 5.10, 5.68],
    [5.74, 5.82, 5.68],
  ];
  for (const [ma, me, my0] of mullionPairs) {
    solid(stair, ma, me, my0, 7.56, 0, 0.06, WHITE);
  }
  for (const [sa, se, sy] of [
    [0.04, 1.80, 3.88],
    [1.72, 2.64, 4.52],
    [2.56, 3.48, 5.12],
    [3.40, 5.82, 5.68],
  ] as const) {
    solid(stair, sa, se, sy, sy + 0.06, 0, 0.065, WHITE);
  }

  // Concrete roof coping (`y = 7.64..7.80`) and closed `slate` flat roof deck over the stair projection (`v = 0.22..2.15`)
  solid(stair, 0, 5.84, Y_STAIR_TOP, 7.80, -0.16, 0.08, CONCRETE);
  solid(stair, 0.06, 5.78, Y_STAIR_TOP, 7.77, -1.93, -0.16, ROOF);
  rainPipe(stair, 0.08, -0.45, 3.26, -0.06);

  // C. Right Stepped Pier & Vertical Window Bay (`u = 15.08..16.00, v = 0.00..2.15`)
  const pierS = new Front(b, P(U_STAIR_E, V_S), P(U_MID_E, V_S)); // len = 0.92
  cutSlabWall(pierS, rect(0, pierS.len, FOOT, Y_PAINT), [], STONE, 0.16);

  const pierWin = opening(0.12, 0.80, 5.74, 8.28);
  cutSlabWall(pierS, rect(0, pierS.len, Y_PAINT, 8.42), [pierWin], BRICK, 0.16);
  glazeHole(pierS, pierWin, {
    depth: 0.16,
    frameW: 0.060,
    frameD: 0.042,
    colWeights: [1],
    rowWeights: [0.80, 0.90, 0.84],
    solidCells: [{col: 0, row: 2, colName: WHITE}],
  });
  concreteSill(pierS, 0.12, 0.80, 5.74);
  solid(pierS, -0.04, pierS.len + 0.02, 8.42, 8.62, -2.15, 0.10, CONCRETE);
  solid(pierS, 0.06, pierS.len - 0.06, 8.42, 8.58, -2.10, -0.12, ROOF);

  // West return of right pier closing the east side of the sheltered entrance porch (`u = 15.08, v = 0.35..2.15`)
  const pierW = new Front(b, P(U_STAIR_E, V_MID_S), P(U_STAIR_E, WALL_THK)); // len = 1.80, normal -u
  cutSlabWall(pierW, rect(0, pierW.len, FOOT, Y_PAINT), [], STONE, 0.16);
  cutSlabWall(pierW, rect(0, pierW.len, Y_PAINT, 8.42), [], BRICK, 0.16);
}

// ---------------------------------------------------------------------------------------------------------------
// 3. South-East Quarter South Front, Stepped T-Window & Roof-Terrace Glass Screen

function buildSouthEastFront(b: BuildingTools) {
  const f = new Front(b, P(U_MID_E, V_S), P(U_E, V_S)); // len = 7.38, t = u - 16.00

  // Lower `stone` storey (`y = -0.5..3.12`) with centered 2-pane T-window cutout (`u = 18.65..20.42`)
  const seLoHole = opening(18.65 - U_MID_E, 20.42 - U_MID_E, 2.18, 3.04);
  cutSlabWall(f, rect(0, f.len, FOOT, Y_PAINT), [seLoHole], STONE, 0.18);
  streetPlaque(f, 22.62 - U_MID_E, 23.16 - U_MID_E, 2.38, 2.54);
  rainPipe(f, 0.08, -0.45, Y_TERR_TOP - 0.06);

  // Upper `brick` wall (`y = 3.12..10.75`, notched to `y = 9.75` over `u = 17.60..22.00` for the roof-terrace balustrade)
  const seHiHole = opening(16.85 - U_MID_E, 22.22 - U_MID_E, 3.18, 4.92);
  const tNotchL = 17.60 - U_MID_E; // 1.60
  const tNotchR = 22.00 - U_MID_E; // 6.00
  const seBrickRing: P2[] = [
    [0, Y_PAINT],
    [f.len, Y_PAINT],
    [f.len, Y_TERR_TOP],
    [tNotchR, Y_TERR_TOP],
    [tNotchR, 9.75],
    [tNotchL, 9.75],
    [tNotchL, Y_TERR_TOP],
    [0, Y_TERR_TOP],
  ];
  cutSlabWall(f, seBrickRing, [seHiHole], BRICK, 0.18);
  glazeTWindow(f, seLoHole, seHiHole, 1, true);

  // Concrete sill & steel portal frame enclosing the 4-panel white-framed glass terrace screen (`y = 9.75..10.84`)
  const terrScreenHole = opening(tNotchL + 0.10, tNotchR - 0.10, 9.83, 10.74);
  cutSlabWall(f, rect(tNotchL, tNotchR, 9.75, 10.84), [terrScreenHole], STEEL, 0.16);
  glazeHole(f, terrScreenHole, {
    depth: 0.16,
    frameW: 0.056,
    frameD: 0.040,
    colWeights: [1, 1, 1, 1],
    rowWeights: [1],
    barW: 0.048,
  });

  // West exterior cheek of SE terrace above `y = 8.62` pier (`u = 16.00, v = 0.35..2.15, y = 8.58..10.75`)
  const seCheekW = new Front(b, P(U_MID_E, V_MID_S), P(U_MID_E, WALL_THK));
  cutSlabWall(seCheekW, rect(0, seCheekW.len, 8.58, Y_TERR_TOP), [], BRICK, 0.16);

  // East exterior cheek of central high block facing onto SE terrace (`u = 16.00, v = 2.15..4.35, y = 9.40..12.25`)
  const midTerrE = new Front(b, P(U_MID_E, V_MID_S), P(U_MID_E, V_TERR_N));
  cutSlabWall(midTerrE, rect(0, midTerrE.len, Y_TERR_DECK, Y_E_TOP), [], BRICK, 0.16);
}

// ---------------------------------------------------------------------------------------------------------------
// 4. East Side (Apollolaan): Two Hanging Classroom Bays, Red Awnings, NE Balcony & Rooftop Screen

function buildEastSide(b: BuildingTools) {
  // Butt-jointed at `v = 0.35` and `v = 18.67` so east wall never lies in the plane of the south/north wall end-rims
  const v0 = WALL_THK;
  const v1 = V_N - WALL_THK; // 18.67
  const f = new Front(b, P(U_E, v0), P(U_E, v1)); // len = 18.32, t = v - 0.35
  const T = (v: number) => v - v0;

  // Lower `stone` wall (`y = -0.5..3.12`, stepped to `y = 2.75` under the NE corner balcony `v = 17.05..18.67`)
  const seEastLo = opening(T(2.15), T(5.55), 2.18, 3.04); // 4-pane lower cutout of SE east T-window
  const neDoor = opening(T(12.05), T(12.95), 0.00, 2.28);
  const neGroundWin = opening(T(13.55), T(17.00), 0.70, 2.32);
  const eastStoneRing: P2[] = [
    [0, FOOT],
    [f.len, FOOT],
    [f.len, 2.75],
    [T(17.05), 2.75],
    [T(17.05), Y_PAINT],
    [0, Y_PAINT],
  ];
  cutSlabWall(f, eastStoneRing, [seEastLo, neDoor, neGroundWin], STONE, 0.18);

  streetPlaque(f, T(0.42), T(0.96), 2.38, 2.54);

  // Recessed white ground door (`v = 12.05..12.95`) and 3-bay ground window (`v = 13.55..17.00`)
  closedFrameRect(f, neDoor.t - neDoor.w / 2, neDoor.t + neDoor.w / 2, neDoor.y0, neDoor.y1, 0.068, -0.18, -0.13, WHITE);
  solid(f, neDoor.t - neDoor.w / 2 + 0.068, neDoor.t + neDoor.w / 2 - 0.068, neDoor.y0 + 0.068, neDoor.y1 - 0.068, -0.18, -0.145, WHITE);
  closedCylinder(f, neDoor.t + neDoor.w / 2 - 0.14, -0.125, 0.96, 1.12, 0.014, STEEL, 8);

  glazeHole(f, neGroundWin, {
    depth: 0.18,
    colWeights: [1, 1, 1],
    rowWeights: [0.85, 0.65],
  });
  concreteSill(f, neGroundWin.t - neGroundWin.w / 2, neGroundWin.t + neGroundWin.w / 2, neGroundWin.y0);
  concreteLintel(f, neGroundWin.t - neGroundWin.w / 2, neGroundWin.t + neGroundWin.w / 2, neGroundWin.y1, 0.16, 0.10);

  // Upper `brick` wall: `y = 10.75` along SE terrace (`v <= 4.35`), `y = 12.25` across middle (`v = 4.35..13.00`),
  // and `y = 10.90` under the NE white-and-glass rooftop screen (`v = 13.00..18.67`)
  const seEastHi = opening(T(1.35), T(6.35), 3.18, 4.88);
  const neSmallHi = opening(T(12.20), T(12.95), 3.92, 4.88);
  const neClass1 = opening(T(13.08), T(17.00), 3.18, 4.88);
  const neBalcWin = opening(T(17.22), T(18.22), 3.96, 4.88); // above `y = 3.94` balcony rail so 0% buried

  const eastBrickRing: P2[] = [
    [0, Y_PAINT],
    [T(17.05), Y_PAINT],
    [T(17.05), 2.75],
    [f.len, 2.75],
    [f.len, 10.90],
    [T(13.00), 10.90],
    [T(13.00), Y_E_TOP],
    [T(V_TERR_N), Y_E_TOP],
    [T(V_TERR_N), Y_TERR_TOP],
    [0, Y_TERR_TOP],
  ];
  cutSlabWall(f, eastBrickRing, [seEastHi, neSmallHi, neClass1, neBalcWin], BRICK, 0.18);

  glazeTWindow(f, seEastLo, seEastHi, 2, true);

  glazeHole(f, neSmallHi, {depth: 0.18, colWeights: [1], rowWeights: [1]});
  concreteSill(f, neSmallHi.t - neSmallHi.w / 2, neSmallHi.t + neSmallHi.w / 2, neSmallHi.y0);

  glazeHole(f, neClass1, {
    depth: 0.18,
    colWeights: [1, 1, 1, 1],
    rowWeights: [0.92, 0.78],
  });
  concreteSill(f, neClass1.t - neClass1.w / 2, neClass1.t + neClass1.w / 2, neClass1.y0);
  glazeHole(f, neBalcWin, {depth: 0.18, colWeights: [1, 1], rowWeights: [1]});

  // NE corner 1st-floor balcony with grey-green (`green`) panels and grounded round concrete corner column (`photos/north-east.jpg`)
  const fullE = new Front(b, P(U_E, V_S), P(U_E, V_N)); // t = v
  solid(fullE, 17.08, 18.88, 2.75, 2.95, 0, 0.76, CONCRETE); // balcony deck slab
  // Chamfered grey-green balcony parapet (`y = 2.95..3.88`) and steel top rail (`y = 3.88..3.94`)
  solid(fullE, 17.12, 18.55, 2.95, 3.88, 0.68, 0.75, GREEN);
  solid(fullE, 17.12, 17.19, 2.95, 3.88, 0, 0.75, GREEN);
  solid(fullE, 18.55, 18.84, 2.95, 3.88, 0, 0.68, GREEN);
  solid(fullE, 17.10, 18.86, 3.88, 3.94, 0.67, 0.76, STEEL);
  solid(fullE, 17.10, 17.18, 3.88, 3.94, 0, 0.76, STEEL);
  // Grounded round concrete column supporting the NE corner of the upper hanging bay (`u = 24.05, v = 18.72`)
  closedCylinder(fullE, 18.72, 0.67, FOOT, 5.12, 0.13, CONCRETE, 12);

  // Two overhanging upper classroom bays on East (`u = 23.38..24.33`, `proj = 0.95 m`) with red sloping awnings
  const baySpec = {
    host: fullE,
    proj: U_E_BAY - U_E,
    yConsole0: 4.72,
    yFloor0: 5.12,
    yFloor1: 5.34,
    yApron1: 5.92,
    yWin0: 6.00,
    yWin1: 8.38,
    yVent1: 8.76,
    yCap1: 9.04,
    awning: true,
  };
  buildClassroomBay({...baySpec, t0: 0.22, t1: V_E_NOTCH_S});
  buildClassroomBay({...baySpec, t0: V_E_NOTCH_N, t1: 18.92, skipRightConsole: true});

  // NE roof-edge white & glass screen (`v = 13.00..18.67, y = 10.90..12.38`, `rect/east-2019.jpg`, `rect/east.jpg`)
  const eastScreenHole = opening(T(13.12), f.len - 0.34, 10.98, 12.28);
  cutSlabWall(f, rect(T(13.00), f.len, 10.90, 12.38), [eastScreenHole], STONE, 0.16);
  glazeHole(f, eastScreenHole, {
    depth: 0.16,
    frameW: 0.058,
    frameD: 0.042,
    colWeights: [0.95, 1.25, 1.25, 1.25, 1.15],
    rowWeights: [1],
    barW: 0.050,
    solidCells: [{col: 0, row: 0, colName: WHITE}],
  });
}

// ---------------------------------------------------------------------------------------------------------------
// 5. West Side: Four Split-Level Hanging Classroom Bays & Central Notch with Grey-Green Balcony

function buildWestSide(b: BuildingTools) {
  // Butt-jointed at `v = 18.67` and `v = 0.35`; on West front `t = vHigh - v`
  const vHi = V_N - WALL_THK; // 18.67
  const vLo = WALL_THK; // 0.35

  // A. North-West Quarter Main West Wall (`u = 1.05, v = 11.56..18.67`, `len = 7.11`)
  const nw = new Front(b, P(U_W, vHi), P(U_W, V_W_NOTCH_INNER_N));
  const nwGroundHole = opening(0.32, 6.52, 1.25, 2.98); // v = 12.15..18.35
  cutSlabWall(nw, rect(0, nw.len, FOOT, Y_PAINT), [nwGroundHole], STONE, 0.18);
  cutSlabWall(nw, rect(0, nw.len, Y_PAINT, Y_W_TOP), [], BRICK, 0.18);

  const groundGroupL: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1, 1, 1],
    rowWeights: [1.15, 0.45],
    solidCells: [{col: 0, row: 1, colName: WHITE}],
  };
  const groundGroupR: PaneGridSpec = {
    depth: 0.18,
    colWeights: [1, 1, 1],
    rowWeights: [1.15, 0.45],
  };
  glazeSplitClassroomHole(nw, nwGroundHole, groundGroupL, groundGroupR, 0.14);
  concreteSill(nw, 0.32, 6.52, 1.25);
  solid(nw, 0.28, 6.56, 3.00, 3.32, 0, 0.06, WHITE); // ground-floor white ventilation band

  // B. South-West Quarter Main West Wall (`u = 1.05, v = 0.35..7.72`, `len = 7.37`)
  const sw = new Front(b, P(U_W, V_W_NOTCH_S), P(U_W, vLo));
  const swGroundHole = opening(0.36, 6.82, 1.25, 2.98); // v = 0.90..7.36
  cutSlabWall(sw, rect(0, sw.len, FOOT, Y_PAINT), [swGroundHole], STONE, 0.18);
  cutSlabWall(sw, rect(0, sw.len, Y_PAINT, Y_W_TOP), [], BRICK, 0.18);
  glazeSplitClassroomHole(sw, swGroundHole, groundGroupL, groundGroupR, 0.14);
  concreteSill(sw, 0.36, 6.82, 1.25);
  solid(sw, 0.32, 6.86, 3.00, 3.32, 0, 0.06, WHITE);

  // Four overhanging classroom bays on West (`u = 1.05 -> 0.04`, `proj = 1.01 m`, no awnings)
  const fullW = new Front(b, P(U_W, V_N), P(U_W, V_S)); // t = 19.02 - v
  const projW = U_W - U_W_BAY; // 1.01
  const tier1 = {
    host: fullW,
    proj: projW,
    yConsole0: 3.45,
    yFloor0: 3.85,
    yFloor1: 4.05,
    yApron1: 4.38,
    yWin0: 4.46,
    yWin1: 6.42,
    yVent1: 6.80,
    yCap1: 7.08,
    awning: false,
  };
  const tier2 = {
    host: fullW,
    proj: projW,
    yConsole0: 7.20,
    yFloor0: 7.60,
    yFloor1: 7.80,
    yApron1: 8.12,
    yWin0: 8.20,
    yWin1: 10.20,
    yVent1: 10.58,
    yCap1: 10.86,
    awning: false,
  };
  // NW bays (`v = 11.78..18.80` -> `t = 0.22..7.24`)
  buildClassroomBay({...tier1, t0: V_N - 18.80, t1: V_N - V_W_NOTCH_N});
  buildClassroomBay({...tier2, t0: V_N - 18.80, t1: V_N - V_W_NOTCH_N});
  // SW bays (`v = 0.22..7.72` -> `t = 11.30..18.80`)
  buildClassroomBay({...tier1, t0: V_N - V_W_NOTCH_S, t1: V_N - 0.22, apronLeftVent: true});
  buildClassroomBay({...tier2, t0: V_N - V_W_NOTCH_S, t1: V_N - 0.22});

  // C. Central West Notch (`v = 7.72..11.56`, recessed wall at `u = 2.74`, `len = 3.84`)
  const notchBack = new Front(b, P(U_W_NOTCH, V_W_NOTCH_INNER_N), P(U_W_NOTCH, V_W_NOTCH_S));
  const notchPorchDoor = opening(0.75, 2.95, 0.00, 2.85);
  cutSlabWall(notchBack, rect(0, notchBack.len, FOOT, 3.62), [notchPorchDoor], STONE, 0.18);
  glazeHole(notchBack, notchPorchDoor, {
    depth: 0.18,
    colWeights: [1.1, 0.9, 0.9],
    rowWeights: [2.15, 0.55],
    solidCells: [{col: 0, row: 0, colName: WHITE}],
  });

  // Two stacked 1x3 white-framed windows on the north side of the recessed notch wall (`rect/west-2022.jpg` at `t = 7.4..8.6`)
  const notchWin1 = opening(0.24, 1.28, 4.92, 6.75); // sill above `y = 4.78` balcony rail
  const notchWin2 = opening(0.24, 1.28, 7.75, 9.90);
  cutSlabWall(notchBack, rect(0, notchBack.len, 3.85, Y_W_TOP), [notchWin1, notchWin2], BRICK, 0.18);
  for (const nh of [notchWin1, notchWin2]) {
    glazeHole(notchBack, nh, {
      depth: 0.18,
      colWeights: [1],
      rowWeights: [0.65, 0.65, 0.52],
      solidCells: [{col: 0, row: 2, colName: WHITE}],
    });
    concreteSill(notchBack, nh.t - nh.w / 2, nh.t + nh.w / 2, nh.y0);
    concreteLintel(notchBack, nh.t - nh.w / 2, nh.t + nh.w / 2, nh.y1, 0.18, 0.10);
  }

  // North and south return cheeks of the West Notch (`u = 1.40..2.74`, butt-jointed at `1.40` behind `u = 1.05` `0.35 m` walls)
  const notchN = new Front(b, P(U_W + WALL_THK, V_W_NOTCH_INNER_N), P(U_W_NOTCH, V_W_NOTCH_INNER_N)); // faces south (-v)
  cutSlabWall(notchN, rect(0, notchN.len, FOOT, 3.62), [], STONE, 0.16);
  cutSlabWall(notchN, rect(0, notchN.len, 3.85, Y_W_TOP), [], BRICK, 0.16);

  const notchS = new Front(b, P(U_W_NOTCH, V_W_NOTCH_S), P(U_W + WALL_THK, V_W_NOTCH_S)); // faces north (+v)
  cutSlabWall(notchS, rect(0, notchS.len, FOOT, 3.62), [], STONE, 0.16);
  cutSlabWall(notchS, rect(0, notchS.len, 3.85, Y_W_TOP), [], BRICK, 0.16);

  // Cantilevered concrete balcony slab (`u = 0.18..2.74, v = 7.72..11.56, y = 3.62..3.85`) & grey-green (`green`) balustrade
  const tNotch0 = V_N - V_W_NOTCH_INNER_N; // 7.46
  const tNotch1 = V_N - V_W_NOTCH_S; // 11.30
  solid(fullW, tNotch0, tNotch1, 3.62, 3.85, -(U_W_NOTCH - U_W), 0.87, CONCRETE);
  // Three grey-green front panels (`o = 0.78..0.85`), side return panels and steel top handrail (`y = 4.72..4.78`)
  solid(fullW, tNotch0 + 0.06, tNotch1 - 0.06, 3.88, 4.70, 0.78, 0.85, GREEN);
  solid(fullW, tNotch0 + 0.04, tNotch0 + 0.11, 3.88, 4.70, 0, 0.85, GREEN);
  solid(fullW, tNotch1 - 0.11, tNotch1 - 0.04, 3.88, 4.70, 0, 0.85, GREEN);
  solid(fullW, tNotch0 + 0.03, tNotch1 - 0.03, 4.72, 4.78, 0.77, 0.86, STEEL);
  solid(fullW, tNotch0 + 0.03, tNotch0 + 0.11, 4.72, 4.78, 0, 0.86, STEEL);
  solid(fullW, tNotch1 - 0.11, tNotch1 - 0.03, 4.72, 4.78, 0, 0.86, STEEL);
  for (const pt of [tNotch0 + 0.07, (tNotch0 + tNotch1) / 2, tNotch1 - 0.07]) {
    solid(fullW, pt - 0.03, pt + 0.03, 3.85, 4.73, 0.77, 0.86, STEEL);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 6. North Side ("no photo" — kept simple in the building's vocabulary, matching BAG outline, laser heights & aerial)

function buildNorthSide(b: BuildingTools) {
  // A. North-East Quarter North Wall (`v = 19.02, u = 16.30..23.38`, `len = 7.08`; no photo)
  const neN = new Front(b, P(U_E, V_N), P(U_N_MID_E, V_N));
  const neLoWin = opening(1.30, 5.70, 0.80, 2.75);
  cutSlabWall(neN, rect(0, neN.len, FOOT, Y_PAINT), [neLoWin], STONE, 0.18);
  glazeHole(neN, neLoWin, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.1, 0.6]});
  concreteSill(neN, 1.30, 5.70, 0.80);

  const neMidWin = opening(1.30, 5.70, 4.20, 6.20);
  const neHiWin = opening(1.30, 5.70, 7.60, 9.60);
  cutSlabWall(neN, rect(0, neN.len, Y_PAINT, 10.90), [neMidWin, neHiWin], BRICK, 0.18);
  for (const h of [neMidWin, neHiWin]) {
    glazeHole(neN, h, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.1, 0.6]});
    concreteSill(neN, h.t - h.w / 2, h.t + h.w / 2, h.y0);
    concreteLintel(neN, h.t - h.w / 2, h.t + h.w / 2, h.y1, 0.20, 0.11);
  }

  // North leg of the white-framed glass rooftop screen visible in `aerial-north-up.jpg` (`u = 16.30..23.34, y = 10.90..12.38`)
  const northScreenHole = opening(0.34, neN.len - 0.14, 10.98, 12.28);
  cutSlabWall(neN, rect(0, neN.len, 10.90, 12.38), [northScreenHole], STONE, 0.16);
  glazeHole(neN, northScreenHole, {
    depth: 0.16,
    frameW: 0.058,
    frameD: 0.042,
    colWeights: [1, 1, 1, 1, 0.8],
    rowWeights: [1],
    barW: 0.050,
    solidCells: [{col: 4, row: 0, colName: WHITE}],
  });

  // B. North-Central Lower Stair Projection (`v = 19.02, u = 9.24..16.30, y <= 7.85`) & Set-Back High Wall (`v = 16.85`; no photo)
  const midLowN = new Front(b, P(U_N_MID_E, V_N), P(U_MID_W, V_N)); // len = 7.06
  const nDoor = opening(2.70, 4.36, 0.00, 2.55);
  cutSlabWall(midLowN, rect(0, midLowN.len, FOOT, Y_PAINT), [nDoor], STONE, 0.18);
  glazeHole(midLowN, nDoor, {depth: 0.18, colWeights: [1, 1], rowWeights: [1.9, 0.5]});

  const nStairBand = opening(1.10, 5.96, 4.40, 7.20);
  cutSlabWall(midLowN, rect(0, midLowN.len, Y_PAINT, 7.72), [nStairBand], BRICK, 0.18);
  glazeHole(midLowN, nStairBand, {depth: 0.18, colWeights: [1, 1, 1, 1, 1], rowWeights: [1, 1.2]});
  concreteSill(midLowN, 1.10, 5.96, 4.40);
  solid(midLowN, 0, midLowN.len, 7.72, 7.88, -0.18, 0.07, CONCRETE);
  solid(midLowN, 0.08, midLowN.len - 0.08, 7.72, 7.85, -(V_N - V_MID_N), -0.18, ROOF);

  // Set-back high north wall at `v = 16.85` (`u = 9.24..16.30, y = 7.85..12.25`) + NW/NE notch cheeks (`v = 16.85..18.67`)
  const midHighN = new Front(b, P(U_N_MID_E, V_MID_N), P(U_MID_W, V_MID_N));
  const nClerestory = opening(1.80, 5.26, 8.35, 9.55);
  cutSlabWall(midHighN, rect(0, midHighN.len, 7.85, Y_E_TOP), [nClerestory], BRICK, 0.16);
  glazeHole(midHighN, nClerestory, {depth: 0.16, colWeights: [1, 1, 1, 1, 1], rowWeights: [1, 1]});

  const nwNotchE = new Front(b, P(U_MID_W, V_MID_N), P(U_MID_W, V_N - WALL_THK)); // faces east (+u)
  cutSlabWall(nwNotchE, rect(0, nwNotchE.len, 7.85, Y_W_TOP), [], BRICK, 0.16);

  const neNotchW = new Front(b, P(U_N_MID_E, V_N - WALL_THK), P(U_N_MID_E, V_MID_N)); // faces west (-u)
  cutSlabWall(neNotchW, rect(0, neNotchW.len, 7.85, Y_E_TOP), [], BRICK, 0.16);

  // C. North-West Quarter North Wall (`v = 19.02, u = 1.05..9.24`, `len = 8.19`; no photo)
  const nwN = new Front(b, P(U_MID_W, V_N), P(U_W, V_N));
  const nwLoWin = opening(1.50, 6.70, 0.80, 2.75);
  cutSlabWall(nwN, rect(0, nwN.len, FOOT, Y_PAINT), [nwLoWin], STONE, 0.18);
  glazeHole(nwN, nwLoWin, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.1, 0.6]});
  concreteSill(nwN, 1.50, 6.70, 0.80);

  const nwMidWin = opening(1.50, 6.70, 4.30, 6.30);
  const nwHiWin = opening(1.50, 6.70, 7.75, 9.75);
  cutSlabWall(nwN, rect(0, nwN.len, Y_PAINT, Y_W_TOP), [nwMidWin, nwHiWin], BRICK, 0.18);
  for (const h of [nwMidWin, nwHiWin]) {
    glazeHole(nwN, h, {depth: 0.18, colWeights: [1, 1, 1, 1], rowWeights: [1.1, 0.6]});
    concreteSill(nwN, h.t - h.w / 2, h.t + h.w / 2, h.y0);
    concreteLintel(nwN, h.t - h.w / 2, h.t + h.w / 2, h.y1, 0.20, 0.11);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 7. Roofs, Copings, SE Terrace Conservatory, Central Hall Skylight & Grounded Solar Panels

function buildRoofsAndSkylights(b: BuildingTools) {
  // Reference south-facing axis at `v = 0` (`t = u`, `-o = +v` northward into the plan)
  const axis = new Front(b, P(0, 0), P(1, 0));
  const planBox = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) =>
    solid(axis, u0, u1, y0, y1, -v1, -v0, c);

  // 1. West flat roof deck (`y = 11.28..11.45`, inset inside 0.35 m parapet walls, cut around West Notch and SW corner tower)
  planBox(U_W + WALL_THK, U_SW_TOWER - WALL_THK, WALL_THK, 1.35, 11.28, Y_W_DECK, ROOF);
  planBox(U_W + WALL_THK, U_MID_W + 0.1, 1.35, V_W_NOTCH_S - WALL_THK, 11.28, Y_W_DECK, ROOF);
  planBox(U_W_NOTCH + WALL_THK, U_MID_W + 0.1, V_W_NOTCH_S - WALL_THK, V_W_NOTCH_INNER_N, 11.28, Y_W_DECK, ROOF);
  planBox(U_W + WALL_THK, U_MID_W + 0.1, V_W_NOTCH_INNER_N, V_N - WALL_THK, 11.28, Y_W_DECK, ROOF);

  // West parapet concrete copings (`y = 12.05..12.18`, non-overlapping butt-jointed runs)
  const cOver = 0.04;
  planBox(U_W - cOver, U_SW_TOWER + cOver, -cOver, WALL_THK + 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_SW_TOWER - cOver, U_SW_TOWER + WALL_THK, WALL_THK + 0.02, 1.35 + 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_SW_TOWER + WALL_THK, U_MID_W + cOver, 1.35 - WALL_THK, 1.35 + 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_MID_W - WALL_THK, U_MID_W + cOver, 1.35 + 0.02, V_MID_S, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_MID_W - WALL_THK, U_MID_W + cOver, V_MID_N, V_N - WALL_THK - 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W - cOver, U_MID_W + cOver, V_N - WALL_THK - 0.02, V_N + cOver, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W - cOver, U_W + WALL_THK + 0.02, WALL_THK + 0.02, V_W_NOTCH_S + 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W + WALL_THK + 0.02, U_W_NOTCH + WALL_THK, V_W_NOTCH_S - WALL_THK, V_W_NOTCH_S + 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W_NOTCH - cOver, U_W_NOTCH + WALL_THK + 0.02, V_W_NOTCH_S + 0.02, V_W_NOTCH_INNER_N - 0.02, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W + WALL_THK + 0.02, U_W_NOTCH + WALL_THK, V_W_NOTCH_INNER_N - 0.02, V_W_NOTCH_INNER_N + WALL_THK, Y_W_TOP, 12.18, CONCRETE);
  planBox(U_W - cOver, U_W + WALL_THK + 0.02, V_W_NOTCH_INNER_N - 0.02, V_N - WALL_THK - 0.02, Y_W_TOP, 12.18, CONCRETE);

  // West-facing step wall along `u = 9.24, v = 2.15..16.85` closing the `y = 11.45 -> 12.25` roof step
  const stepW = new Front(b, P(U_MID_W, V_MID_N), P(U_MID_W, V_MID_S));
  cutSlabWall(stepW, rect(0, stepW.len, Y_W_DECK, Y_E_TOP), [], BRICK, 0.16);

  // 2. Central & North-East high flat roof deck (`y = 11.92..12.10`) and concrete parapet copings (`y = 12.25..12.38`)
  planBox(U_MID_W + WALL_THK, U_MID_E - WALL_THK, V_MID_S + WALL_THK, V_TERR_N + WALL_THK, 11.92, Y_E_DECK, ROOF);
  planBox(U_MID_W + WALL_THK, U_E - WALL_THK, V_TERR_N + WALL_THK, V_MID_N - WALL_THK, 11.92, Y_E_DECK, ROOF);
  planBox(U_N_MID_E + WALL_THK, U_E - WALL_THK, V_MID_N - WALL_THK, V_N - WALL_THK, 11.92, Y_E_DECK, ROOF);

  planBox(U_MID_W - cOver, U_MID_W + WALL_THK + 0.02, V_MID_S, V_MID_N, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_MID_W + WALL_THK + 0.02, U_MID_E + cOver, V_MID_S - cOver, V_MID_S + WALL_THK + 0.02, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_MID_E - WALL_THK, U_MID_E + cOver, V_MID_S + WALL_THK + 0.02, V_TERR_N, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_MID_E - WALL_THK, U_E + cOver, V_TERR_N - cOver, V_TERR_N + WALL_THK + 0.02, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_E - WALL_THK - 0.02, U_E + cOver, V_TERR_N + WALL_THK + 0.02, 13.00, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_MID_W + WALL_THK + 0.02, U_N_MID_E + WALL_THK, V_MID_N - WALL_THK - 0.02, V_MID_N + cOver, Y_E_TOP, 12.38, CONCRETE);
  planBox(U_N_MID_E - cOver, U_N_MID_E + WALL_THK + 0.02, V_MID_N + cOver, V_N + cOver, Y_E_TOP, 12.38, CONCRETE);

  // 3. South-East Roof Terrace (`y = 9.25..9.40`), south-facing terrace step wall (`v = 4.35, y = 9.40..12.25`) & conservatory
  planBox(U_MID_E + WALL_THK, U_E - WALL_THK, WALL_THK, V_TERR_N, 9.25, Y_TERR_DECK, ROOF);
  // Terrace parapet copings (`y = 10.75..10.86`, leaving `u = 17.60..22.00` open for the 4-panel glass screen)
  planBox(U_MID_E - cOver, 17.60, -cOver, WALL_THK + 0.02, Y_TERR_TOP, 10.86, CONCRETE);
  planBox(22.00, U_E + cOver, -cOver, WALL_THK + 0.02, Y_TERR_TOP, 10.86, CONCRETE);
  planBox(U_MID_E - cOver, U_MID_E + WALL_THK + 0.02, WALL_THK + 0.02, V_MID_S, Y_TERR_TOP, 10.86, CONCRETE);
  planBox(U_E - WALL_THK - 0.02, U_E + cOver, WALL_THK + 0.02, V_TERR_N, Y_TERR_TOP, 10.86, CONCRETE);

  // South-facing terrace wall at `v = 4.35` (`u = 16.35..23.03`) with terrace access door and glazed conservatory box (`rect/east-2019.jpg`)
  const terrWall = new Front(b, P(U_MID_E + WALL_THK, V_TERR_N), P(U_E - WALL_THK, V_TERR_N)); // len = 6.68
  const terrDoor = opening(0.75, 2.55, 9.48, 11.65);
  cutSlabWall(terrWall, rect(0, terrWall.len, Y_TERR_DECK, Y_E_TOP), [terrDoor], BRICK, 0.16);
  glazeHole(terrWall, terrDoor, {depth: 0.16, colWeights: [1, 1], rowWeights: [1.5, 0.6]});

  // Glazed rooftop conservatory / terrace stairhead (`u = 19.80..22.95, v = 3.10..4.35, y = 9.40..12.20`)
  const consThk = 0.16;
  const consS = new Front(b, P(19.80 + consThk, 3.10), P(22.95 - consThk, 3.10)); // len = 2.83
  const consW = new Front(b, P(19.80, V_TERR_N), P(19.80, 3.10)); // len = 1.25 (>= 1.0 m host wall)
  const consE = new Front(b, P(22.95, 3.10), P(22.95, V_TERR_N)); // len = 1.25 (>= 1.0 m host wall)
  const consFrontHole = opening(0.24, consS.len - 0.24, 9.56, 11.92);
  const consSideHole = opening(0.30, 0.95, 9.75, 11.55);
  cutThinWall(consS, rect(0, consS.len, Y_TERR_DECK, 12.10), [consFrontHole], STONE, 0.05, consThk, false);
  cutThinWall(consW, rect(0, 1.25, Y_TERR_DECK, 12.10), [consSideHole], STONE, 0.05, consThk, false);
  cutThinWall(consE, rect(0, 1.25, Y_TERR_DECK, 12.10), [consSideHole], STONE, 0.05, consThk, false);
  glazeHole(consS, consFrontHole, {depth: 0.05, frameW: 0.055, frameD: 0.038, colWeights: [1, 1, 1], rowWeights: [1.5, 0.8]});
  glazeHole(consW, consSideHole, {depth: 0.05, frameW: 0.050, frameD: 0.036, colWeights: [1], rowWeights: [1.2, 0.7]});
  glazeHole(consE, consSideHole, {depth: 0.05, frameW: 0.050, frameD: 0.036, colWeights: [1], rowWeights: [1.2, 0.7]});
  planBox(19.76, 22.99, 3.06, V_TERR_N, 12.10, 12.20, CONCRETE);

  // 4. Central Hall Raised Glass & Metal Skylight (`u = 9.85..15.95, v = 7.35..11.65`, ridge `y = 13.18`; `FACTS.md` & `aerial-north-up.jpg`)
  const skU0 = 9.85;
  const skU1 = 15.95;
  const skV0 = 7.35;
  const skV1 = 11.65;
  const skHalfW = (skV1 - skV0) / 2; // 2.15
  const skVm = (skV0 + skV1) / 2; // 9.50
  const skF = new Front(b, P(skU0, skVm), P(skU1, skVm)); // len = 6.10, +o = south (-v), -o = north (+v)

  // Curb walls and gable ends seated directly on the `y = 12.10` roof deck
  const skEaveY = 12.56;
  const skRidgeY = 13.18;
  const skGableProfile: P2[] = [
    [-skHalfW, Y_E_DECK],
    [skHalfW, Y_E_DECK],
    [skHalfW, skEaveY],
    [0, skRidgeY],
    [-skHalfW, skEaveY],
  ];
  skF.run(skGableProfile, 0, 0.14, STEEL, true);
  skF.run(skGableProfile, skF.len - 0.14, skF.len, STEEL, true);
  solid(skF, 0.14, skF.len - 0.14, Y_E_DECK, skEaveY - 0.06, skHalfW - 0.14, skHalfW, CONCRETE);
  solid(skF, 0.14, skF.len - 0.14, Y_E_DECK, skEaveY - 0.06, -skHalfW, -skHalfW + 0.14, CONCRETE);

  // Pitched glass skylight slopes (`y = 12.50 -> 13.14`) and 7 proud grey steel glazing ribs (`>= 6 cm` proud of glass)
  const glassProfile: P2[] = [
    [-skHalfW, skEaveY - 0.08],
    [-skHalfW + 0.12, skEaveY - 0.08],
    [0, skRidgeY - 0.12],
    [skHalfW - 0.12, skEaveY - 0.08],
    [skHalfW, skEaveY - 0.08],
    [skHalfW, skEaveY],
    [0, skRidgeY - 0.04],
    [-skHalfW, skEaveY],
  ];
  skF.run(glassProfile, 0.14, skF.len - 0.14, GLASS, true);

  const ribProfile: P2[] = [
    [-skHalfW - 0.04, skEaveY - 0.02],
    [0, skRidgeY - 0.03],
    [skHalfW + 0.04, skEaveY - 0.02],
    [skHalfW + 0.04, skEaveY + 0.07],
    [0, skRidgeY + 0.06],
    [-skHalfW - 0.04, skEaveY + 0.07],
  ];
  const nBays = 7;
  for (let i = 1; i < nBays; i++) {
    const rt = 0.14 + ((skF.len - 0.28) * i) / nBays;
    skF.run(ribProfile, rt - 0.045, rt + 0.045, STEEL, true);
  }
  solid(skF, 0, skF.len, skRidgeY - 0.02, skRidgeY + 0.07, -0.09, 0.09, STEEL); // ridge cap

  // Rooftop silver ventilation duct, air-handling unit and two cylindrical vent cowls (`aerial-north-up.jpg`, `rect/east-2019.jpg`)
  planBox(9.65, 16.45, 6.55, 7.00, Y_E_DECK, 12.52, STEEL);
  planBox(16.10, 16.55, 7.00, 10.55, Y_E_DECK, 12.52, STEEL);
  planBox(16.55, 18.45, 9.85, 10.75, Y_E_DECK, 12.68, STEEL);

  for (const [vu, vv, r] of [
    [15.40, 10.05, 0.11],
    [15.45, 10.65, 0.16],
  ] as const) {
    closedCylinder(axis, vu, -vv, Y_E_DECK, 12.74, r, STEEL, 10);
    closedCylinder(axis, vu, -vv, 12.74, 12.82, r + 0.05, DARK, 10);
  }

  // Secondary small flat skylights visible in `aerial-north-up.jpg`
  for (const [su0, su1, sv0, sv1] of [
    [10.05, 11.45, 13.95, 14.85],
    [13.05, 14.45, 13.95, 14.85],
    [14.95, 16.05, 13.80, 14.90],
  ] as const) {
    planBox(su0, su1, sv0, sv1, Y_E_DECK, 12.32, CONCRETE);
    planBox(su0 + 0.10, su1 - 0.10, sv0 + 0.10, sv1 - 0.10, 12.32, 12.39, GLASS);
  }

  // 5. Grounded tilted solar-panel rows (`FACTS.md` laser heights 11.3..12.3 & `aerial-north-up.jpg`)
  const addSolarRow = (u0: number, u1: number, vSouth: number, yDeck: number) => {
    const d = 0.92;
    const rowF = new Front(b, P(u0, vSouth), P(u1, vSouth)); // +o = south, -o = north
    // Tilted steel mounting cradle seated directly on `yDeck` (zero floating gap)
    const baseProfile: P2[] = [
      [-d, yDeck],
      [0, yDeck],
      [0, yDeck + 0.14],
      [-d, yDeck + 0.48],
    ];
    rowF.run(baseProfile, 0, rowF.len, STEEL, true);
    // Dark photovoltaic slab (`>= 6 cm` thick above cradle)
    const panelProfile: P2[] = [
      [-d - 0.02, yDeck + 0.48],
      [0.02, yDeck + 0.14],
      [0.04, yDeck + 0.21],
      [-d, yDeck + 0.55],
    ];
    rowF.run(panelProfile, 0.03, rowF.len - 0.03, DARK, true);
  };

  // 11 rows on the west roof (`yDeck = 11.45`)
  const westRows: [number, number, number][] = [
    [1.80, 5.10, 1.15],
    [1.80, 5.10, 2.55],
    [1.80, 8.55, 4.00],
    [1.80, 8.55, 5.45],
    [3.35, 8.55, 6.90],
    [3.35, 8.55, 8.35],
    [3.35, 8.55, 9.80],
    [3.35, 8.55, 11.25],
    [1.80, 8.55, 12.75],
    [1.80, 8.55, 14.25],
    [1.80, 5.10, 15.75],
    [1.80, 5.10, 17.15],
  ];
  for (const [u0, u1, vs] of westRows) addSolarRow(u0, u1, vs, Y_W_DECK);

  // Solar rows on the central and north-east high roof (`yDeck = 12.10`, `aerial-north-up.jpg`)
  const eastRows: [number, number, number][] = [
    [10.20, 14.40, 5.05],
    [9.95, 15.95, 12.35],
    [17.30, 21.80, 7.65],
    [17.45, 22.35, 13.15],
    [17.45, 22.35, 14.55],
    [17.45, 22.35, 15.95],
    [17.45, 22.35, 17.35],
  ];
  for (const [u0, u1, vs] of eastRows) addSolarRow(u0, u1, vs, Y_E_DECK);
}
