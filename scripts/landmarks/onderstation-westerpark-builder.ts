import type {BuildingTools} from './cultural-builders';
import source from './onderstation-westerpark-footprints.json';
import {Acc, blockLetters, ccw, roof, type C} from './tier-kit';
import {bar, cutWall, faceOf, frameOfFace, quad, rect, type Face, type Op, type V3} from './block-massing-kit';
import {archOpeningWall, type ArchOpening} from '../../src/canalRecall/landmarks/archOpeningWall';

type P2 = [number, number];
type ArchOp = ArchOpening & {back?: C | null; rev?: C};

/**
 * Onderstation Westerpark (Houtmankade 330-336, Amsterdam; Gemeentelijk monument 200771; BAG pand 0363100012078545).
 *
 * Four-part municipal electricity substation & engineer's villa ensemble by Dienst der Publieke Werken (1915, extended
 * 1926-28, raised 1939) standing on its own island between Houtmankade/Westerpark and the raised railway embankment:
 *   1. West curved gelijkrichtersgebouw pavilion (8.50 m flat roof, reddish-brown brick, concrete plinth & lintels,
 *      blue double doors, 4 tall curved-corner windows, concrete corner buttress pier).
 *   2. Left-center reactantieruimte / VOLTA hall (12.05 m flat roof, semicircular arched entrance, VOLTA sign, 6 tall
 *      narrow vertical upper windows).
 *   3. Right-center schakelgebouw (16.45 m flat roof + tubular steel roof railing, 3 segmental-arched ground bays with
 *      bright-blue open folding steel doors, cantilevered brick balcony on 8 sculpted stone corbels, two corner bay
 *      windows / erkers with bright-blue shutters, 2+3+2 upper windows, dark-blue glazed brick bands).
 *   4. East pitched-roof ingenieurswoning villa (Houtmankade 330-332, darker warm brown brick, double blue glazed brick
 *      bands, symmetric sunburst-truss gables on SW w06-210 and SE w09-119, staggered SE bays with recessed loggia on
 *      w07-119 and projecting white timber erker on w08-120, dark-brown pantile pitched roofs peaking at 17.33 m).
 */
export function buildOnderstationWesterpark(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const ring = source.facadeRing as P2[];

  // Exact BAG facadeRing vertices (native east/south metres above 3DBAG groundNAP 1.25 m):
  const v00: P2 = ring[0];   // junction curved pavilion -> VOLTA (u=-2.88, v=7.21)
  const v01: P2 = ring[1];   // VOLTA SW left corner (u=-2.89, v=7.54)
  const v02: P2 = ring[2];   // Schakelgebouw SW right corner (u=17.92, v=7.54)
  const v03: P2 = ring[3];   // Ingenieurswoning SW left corner (u=17.92, v=5.49)
  const v04: P2 = ring[4];   // Ingenieurswoning SW right corner (u=24.76, v=5.49)
  const v05: P2 = ring[5];   // w07-119 SE end (u=24.76, v=0.72)
  const v06: P2 = ring[6];   // e05 SW step end (u=28.37, v=0.72)
  const v07: P2 = ring[7];   // w09-119 SE gable end (u=28.38, v=-3.94)
  const v08: P2 = ring[8];   // e07 NE step end (u=26.97, v=-3.94)
  const v09: P2 = ring[9];   // w08-120 SE north bay end (u=26.99, v=-8.71)
  const v10: P2 = ring[10];  // e09 NE return end (u=23.50, v=-8.71)
  const v11: P2 = ring[11];  // e10 short jog (u=23.50, v=-9.38)
  const v12: P2 = ring[12];  // w05-29 NE end (u=12.64, v=-9.40)
  const v13: P2 = ring[13];  // e12 NE step out (u=12.64, v=-10.81)
  const v14: P2 = ring[14];  // w03-29 NE end (u=-2.51, v=-10.83)
  const v15: P2 = ring[15];  // e14 NE step in (u=-2.51, v=-9.39)
  const v16: P2 = ring[16];  // w02-29 NE end / NW corner (u=-18.01, v=-9.41)
  const v17: P2 = ring[17];  // w04-273 W straight wall end (u=-13.28, v=0.29)
  const v18: P2 = ring[18];  // curved corner facet 1
  const v19: P2 = ring[19];  // curved corner facet 2
  const v20: P2 = ring[20];  // curved corner facet 3
  const v21: P2 = ring[21];  // curved corner facet 4

  const lerp2 = (p: P2, q: P2, f: number): P2 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];

  // Exact UV basis aligned with main SW frontage v01 -> v02 (bearing 119.3° / 209.3°):
  const fMainLen = Math.hypot(v02[0] - v01[0], v02[1] - v01[1]); // 20.81 m
  const ux = (v02[0] - v01[0]) / fMainLen;
  const uz = (v02[1] - v01[1]) / fMainLen;
  const vx = -uz;
  const vz = ux;
  const fromUV = (u: number, v: number): P2 => [u * ux + v * vx, u * uz + v * vz];

  // Exact split points between the four building parts (from 3DBAG LoD2.2 roof planes & w01-209):
  // Part 2 (VOLTA): u in [-2.89, 5.95] (8.84 m wide); Part 3 (Schakelgebouw): u in [5.95, 17.92] (11.97 m wide)
  const U_SPLIT = 5.95;
  const U_VILLA = 17.92;
  const SW_SPLIT: P2 = lerp2(v01, v02, 8.84 / fMainLen); // [1.49, 9.49]
  const NE_SPLIT_3: P2 = fromUV(U_SPLIT, -10.82);        // rear split on w03-29 between VOLTA and Schakelgebouw
  const NE_VILLA_5: P2 = fromUV(U_VILLA, -9.39);         // rear split on w05-29 between Schakelgebouw and Villa
  const PAV_JOIN_NE: P2 = fromUV(-2.89, -9.40);          // junction of Part 1 (8.5m) and Part 2 (12.05m) at rear

  // Heights (metres above 3DBAG groundNAP 1.25 m):
  const Y_PAV = 8.50;         // Part 1: curved west pavilion
  const Y_VOLTA = 12.05;      // Part 2: reactantieruimte (VOLTA)
  const Y_SCHAKEL = 16.45;    // Part 3: schakelgebouw flat roof
  const Y_VILLA_EAVES = 12.60;// Part 4: ingenieurswoning eaves
  const Y_VILLA_RIDGE = 17.25;// Part 4: ingenieurswoning main ridge (3DBAG max 17.33 m)

  // Palette mapping (calibrated via materialOverrides in manualCatalogue.json):
  const BRICK: C = 'brick';         // #8c5642 warm reddish-brown substation brick
  const VBRICK: C = 'greyBrick';    // #6a5547 darker warm brown ingenieurswoning brick
  const BLUE: C = 'blue';           // #147ba8 vibrant blue steel folding doors & shutters
  const BLUEBAND: C = 'green';      // #284d68 dark glazed blue brick horizontal bands (non-roof slot)
  const STONE: C = 'stone';         // #c8c1b2 light buff stone corbels, sills, lintels, plinth caps
  const CONC: C = 'concrete';       // #aba79e light grey concrete plinth, lintels, junction pier
  const WHITE: C = 'white';         // #eceae2 crisp off-white eaves, bargeboards, sunbursts, timber erker
  const FRAME: C = 'frame';         // #e4e2d8 white painted window/door frames & mullions
  const RED: C = 'red';             // #9e2c26 red paneled villa front door
  const TILE: C = 'ochre';          // #6e4438 dark reddish-brown ceramic pantiles
  const BITUMEN: C = 'slate';       // #4c4c4a flat bitumen roofs
  const METAL: C = 'bronze';        // #3e4a49 dark grey-green tubular steel roof railing & downpipes
  const DARK: C = 'dark';           // #333538 deep shadow / sign backing / door louver shadow
  const GLASS: C = 'glass';         // #607c92 calibrated sunlit blue-grey glass

  // Helper: face from viewer's left point `left` to viewer's right point `right` with outward normal.
  const faceLR = (left: P2, right: P2): Face => faceOf(right, left);

  // Helper: cut wall supporting semicircular (`arch: 0.5`), segmental (`rise`), and rectangular (`arch: 0`) openings.
  function cutArchWall(f: Face, y0: number, y1: number, wallCol: C, ops: ArchOp[]) {
    const ok = ops.filter(o => o.t1 > o.t0 + 0.05 && o.y1 > o.y0 + 0.05);
    const w = archOpeningWall(f.L, y0, y1, ok);
    const em = (cc: C, t: {pts: [V3, V3, V3]}) => {
      const [a, c, d] = t.pts.map(([tv, yv, ov]) => f.P(tv, yv, ov));
      acc.tri(cc, a, c, d);
    };
    for (const t of w.face) em(wallCol, t);
    w.reveals.forEach((rs, i) => rs.forEach(t => em(ok[i].rev ?? wallCol, t)));
    w.backs.forEach((bs, i) => {
      const bk = ok[i].back;
      if (bk !== null) bs.forEach(t => em(bk ?? GLASS, t));
    });
  }

  // Helper: mullions + frame inside a rectangular cut opening (inset at -depth + 0.03..0.09, never proud of wall!).
  function addWindowFrame(
    f: Face,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    depth: number,
    cols: number,
    rows: number,
    frameCol: C = FRAME,
    outerThick = 0.075,
    innerThick = 0.055,
    sillCol: C | null = STONE,
    lintelCol: C | null = null,
  ) {
    const oBack = -depth + 0.005;
    const oFront = -depth + 0.050;
    bar(acc, frameCol, f, t0, t1, y0, y0 + outerThick, oBack, oFront);
    bar(acc, frameCol, f, t0, t1, y1 - outerThick, y1, oBack, oFront);
    bar(acc, frameCol, f, t0, t0 + outerThick, y0 + outerThick, y1 - outerThick, oBack, oFront);
    bar(acc, frameCol, f, t1 - outerThick, t1, y0 + outerThick, y1 - outerThick, oBack, oFront);
    for (let c = 1; c < cols; c++) {
      const tm = t0 + ((t1 - t0) * c) / cols;
      bar(acc, frameCol, f, tm - innerThick / 2, tm + innerThick / 2, y0 + outerThick, y1 - outerThick, oBack, oFront);
    }
    for (let r = 1; r < rows; r++) {
      const ym = y0 + ((y1 - y0) * r) / rows;
      bar(acc, frameCol, f, t0 + outerThick, t1 - outerThick, ym - innerThick / 2, ym + innerThick / 2, oBack, oFront);
    }
    if (sillCol) {
      bar(acc, sillCol, f, t0 - 0.06, t1 + 0.06, y0 - 0.14, y0, 0.0, 0.095);
    }
    if (lintelCol) {
      bar(acc, lintelCol, f, t0 - 0.08, t1 + 0.08, y1, y1 + 0.22, 0.0, 0.09);
    }
  }

  // Helper: white overhanging flat-roof eaves cornice + dark fascia strip (standoff >= 0.06 m).
  function addFlatEaves(f: Face, yTop: number, proj = 0.36, thick = 0.22, tStart = 0, tEnd = f.L) {
    // White soffit & fascia
    bar(acc, WHITE, f, tStart - 0.05, tEnd + 0.05, yTop - thick, yTop - 0.06, 0.0, proj);
    // Dark metal drip-edge cap
    bar(acc, METAL, f, tStart - 0.06, tEnd + 0.06, yTop - 0.06, yTop + 0.06, 0.0, proj + 0.03);
  }

  // Helper: overhanging pitched eaves with stone/cream rafter tails (ingenieurswoning).
  function addVillaEaves(f: Face, yEaves: number, proj = 0.42, rafterSpacing = 0.90) {
    bar(acc, WHITE, f, -0.06, f.L + 0.06, yEaves - 0.14, yEaves, 0.0, proj);
    const n = Math.max(2, Math.round((f.L - 0.70) / rafterSpacing));
    for (let i = 0; i <= n; i++) {
      const tm = 0.35 + ((f.L - 0.70) * i) / n;
      bar(acc, STONE, f, tm - 0.045, tm + 0.045, yEaves - 0.36, yEaves - 0.14, 0.0, proj - 0.10);
    }
  }

  // Helper: full-height vertical downpipe standing cleanly off the wall (o = 0.0..0.14).
  function addDownpipe(f: Face, t: number, y0: number, y1: number) {
    bar(acc, METAL, f, t - 0.05, t + 0.05, y0, y1, 0.0, 0.14);
  }

  // Helper: double horizontal blue glazed brick bands (1915 Publieke Werken motif) broken around openings.
  function addBlueBands(f: Face, spans: [number, number][], ys: number[] = [1.55, 2.45]) {
    for (const y of ys) {
      for (const [t0, t1] of spans) {
        if (t1 - t0 > 0.12) bar(acc, BLUEBAND, f, t0, t1, y, y + 0.22, 0.0, 0.09);
      }
    }
  }

  // Helper: concrete/stone plinth along a wall, broken around ground-level doors.
  function addPlinth(f: Face, col: C, yTop: number, spans: [number, number][] = [[0, f.L]], capCol?: C) {
    for (const [t0, t1] of spans) {
      if (t1 - t0 > 0.10) {
        bar(acc, col, f, t0, t1, 0, yTop, 0.0, 0.095);
        if (capCol) bar(acc, capCol, f, t0, t1, yTop, yTop + 0.11, 0.0, 0.115);
      }
    }
  }

  // Helper: decorative pitched gable triangle with white bargeboards, attic twin window, and white radial sunburst truss.
  function buildSunburstGable(
    f: Face,
    yBase: number,
    yPeak: number,
    wallCol: C,
    atticW = 1.65,
    atticY0 = 11.95,
    atticY1 = 13.30,
  ) {
    const mid = f.L / 2;
    const h = yPeak - yBase;
    const a0 = mid - atticW / 2;
    const a1 = mid + atticW / 2;
    const depth = 0.22;

    // Gable brick wall below attic window (yBase .. atticY0) and flanking attic window up to slope
    // Left & right slope height at any t:
    const slopeY = (t: number) => yBase + h * (1 - Math.abs(t - mid) / mid);

    // Lower band of gable (yBase .. atticY0) if atticY0 > yBase
    if (atticY0 > yBase + 0.02) {
      const tL0 = mid * (atticY0 - yBase) / h;
      const tR0 = f.L - tL0;
      quad(acc, wallCol, f.P(0, yBase, 0), f.P(f.L, yBase, 0), f.P(tR0, atticY0, 0), f.P(tL0, atticY0, 0));
    }

    // Left cheek beside attic window (from tL0..a0, height atticY0..atticY1)
    const tL0 = Math.max(0, mid * (Math.max(atticY0, yBase) - yBase) / h);
    const tL1 = Math.max(0, mid * (atticY1 - yBase) / h);
    const tR0 = f.L - tL0;
    const tR1 = f.L - tL1;
    const yStart = Math.max(yBase, atticY0);

    // Left trapezoid from slope to a0
    if (a0 > tL1 + 0.05) {
      quad(acc, wallCol, f.P(tL0, yStart, 0), f.P(a0, yStart, 0), f.P(a0, atticY1, 0), f.P(tL1, atticY1, 0));
    } else {
      acc.tri(wallCol, f.P(tL0, yStart, 0), f.P(a0, yStart, 0), f.P(a0, slopeY(a0), 0));
    }
    // Right trapezoid from a1 to slope
    if (tR1 > a1 + 0.05) {
      quad(acc, wallCol, f.P(a1, yStart, 0), f.P(tR0, yStart, 0), f.P(tR1, atticY1, 0), f.P(a1, atticY1, 0));
    } else {
      acc.tri(wallCol, f.P(a1, yStart, 0), f.P(tR0, yStart, 0), f.P(a1, slopeY(a1), 0));
    }

    // Upper gable triangle above atticY1
    const apexT0 = Math.max(0, mid * (atticY1 - yBase) / h);
    const apexT1 = f.L - apexT0;
    acc.tri(wallCol, f.P(apexT0, atticY1, 0), f.P(apexT1, atticY1, 0), f.P(mid, yPeak, 0));

    // Cut-in attic window recess (reveals + glass + white twin frame + stone sill & lintel)
    quad(acc, GLASS, f.P(a0, atticY0, -depth), f.P(a1, atticY0, -depth), f.P(a1, atticY1, -depth), f.P(a0, atticY1, -depth));
    quad(acc, wallCol, f.P(a0, atticY0, 0), f.P(a0, atticY0, -depth), f.P(a0, atticY1, -depth), f.P(a0, atticY1, 0));
    quad(acc, wallCol, f.P(a1, atticY0, -depth), f.P(a1, atticY0, 0), f.P(a1, atticY1, 0), f.P(a1, atticY1, -depth));
    quad(acc, wallCol, f.P(a0, atticY0, 0), f.P(a1, atticY0, 0), f.P(a1, atticY0, -depth), f.P(a0, atticY0, -depth));
    quad(acc, wallCol, f.P(a0, atticY1, -depth), f.P(a1, atticY1, -depth), f.P(a1, atticY1, 0), f.P(a0, atticY1, 0));
    addWindowFrame(f, a0, a1, atticY0, atticY1, depth, 2, 1, FRAME, 0.06, 0.055, STONE, STONE);

    // Overhanging white gable bargeboards along both roof slopes (o = 0.0..0.42)
    const proj = 0.42;
    const bw = 0.22;
    const addBarge = (p0: [number, number], p1: [number, number]) => {
      const dt = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dt, dy);
      const nt = -dy / len, ny = dt / len;
      const sx = nt > 0 ? (ny > 0 ? 1 : -1) : (ny > 0 ? 1 : -1);
      // Outward normal of roof slope pointing UP
      const ut = ny >= 0 ? nt : -nt;
      const uy = ny >= 0 ? ny : -ny;
      const a = f.P(p0[0], p0[1], proj);
      const c = f.P(p1[0], p1[1], proj);
      const d = f.P(p1[0] + ut * bw, p1[1] + uy * bw, proj);
      const e = f.P(p0[0] + ut * bw, p0[1] + uy * bw, proj);
      const a0p = f.P(p0[0], p0[1], 0);
      const c0p = f.P(p1[0], p1[1], 0);
      const d0p = f.P(p1[0] + ut * bw, p1[1] + uy * bw, 0);
      const e0p = f.P(p0[0] + ut * bw, p0[1] + uy * bw, 0);
      // Front face (verify CCW)
      if (dt > 0) {
        quad(acc, WHITE, a, c, d, e);
        quad(acc, WHITE, e0p, d0p, d, e); // top
        quad(acc, WHITE, a, a0p, c0p, c); // soffit underside
      } else {
        quad(acc, WHITE, c, a, e, d);
        quad(acc, WHITE, d0p, e0p, e, d);
        quad(acc, WHITE, c, c0p, a0p, a);
      }
    };
    addBarge([-0.32, yBase - 0.28], [mid, yPeak]);
    addBarge([mid, yPeak], [f.L + 0.32, yBase - 0.28]);

    // Decorative white sunburst radial timber truss in gable peak (o = 0.0..0.22, cleanly above attic lintel)
    const sunY = yPeak - 1.12;
    const sunHalf = mid * (yPeak - sunY) / h - 0.22;
    if (sunHalf > 0.5) {
      // Horizontal tie beam
      bar(acc, WHITE, f, mid - sunHalf, mid + sunHalf, sunY, sunY + 0.14, 0.0, 0.22);
      // Center vertical king post
      bar(acc, WHITE, f, mid - 0.07, mid + 0.07, sunY + 0.14, yPeak - 0.12, 0.0, 0.20);
      // Two diagonal sunburst struts radiating from center of tie beam
      for (const sgn of [-1, 1]) {
        const x1 = mid + sgn * sunHalf * 0.52;
        const y1 = sunY + 0.14 + (yPeak - sunY - 0.35) * 0.65;
        const dx = x1 - mid, dy = y1 - (sunY + 0.14), L = Math.hypot(dx, dy);
        const px = (-dy / L) * 0.055, py = (dx / L) * 0.055;
        quad(
          acc,
          WHITE,
          f.P(mid - px, sunY + 0.14 - py, 0.16),
          f.P(mid + px, sunY + 0.14 + py, 0.16),
          f.P(x1 + px, y1 + py, 0.16),
          f.P(x1 - px, y1 - py, 0.16),
        );
      }
    }
  }

  // =========================================================================
  // PART 1: CURVED WEST PAVILION (Gelijkrichtersgebouw, 1926-28, y = 0..8.50 m)
  // =========================================================================
  const fW04 = faceLR(v16, v17); // West straight wall (10.78 m, bearing 273°, w04-273)
  {
    const ops: Op[] = [
      // Left bright-blue utility door (6 cm threshold step at y0 = 0.06)
      {t0: 1.55, t1: 2.55, y0: 0.06, y1: 2.45, depth: 0.22, back: BLUE},
      // Center-left pair of tall white-framed windows
      {t0: 4.55, t1: 5.55, y0: 1.45, y1: 5.65, depth: 0.24, back: GLASS},
      {t0: 5.90, t1: 6.90, y0: 1.45, y1: 5.65, depth: 0.24, back: GLASS},
      // Right large 3x3 industrial window + bright-blue double doors (6 cm threshold step at y0 = 0.06)
      {t0: 7.75, t1: 10.35, y0: 0.06, y1: 5.75, depth: 0.28, back: GLASS},
    ];
    cutWall(acc, fW04, 0, Y_PAV, BRICK, ops);
    addPlinth(fW04, CONC, 0.95, [[0.28, 1.50], [2.60, 7.70], [10.40, fW04.L]]);

    // Left vertical blue trim & concrete band over utility door (matching w04-273.thumb.jpg)
    bar(acc, BLUE, fW04, 0.0, 0.28, 0.0, 2.75, 0.0, 0.11);
    bar(acc, CONC, fW04, 0.0, 4.10, 2.50, 2.85, 0.0, 0.10);
    bar(acc, CONC, fW04, 3.65, 4.35, 0.95, 4.15, 0.0, 0.095);

    // Paired tall windows: crisp white 3-pane frames + continuous stepped concrete lintel & sill
    addWindowFrame(fW04, 4.55, 5.55, 1.45, 5.65, 0.24, 1, 3, FRAME, 0.07, 0.05, null, null);
    addWindowFrame(fW04, 5.90, 6.90, 1.45, 5.65, 0.24, 1, 3, FRAME, 0.07, 0.05, null, null);
    bar(acc, CONC, fW04, 4.32, 7.12, 5.65, 6.08, 0.0, 0.095); // shared concrete lintel
    bar(acc, CONC, fW04, 4.25, 4.55, 5.35, 5.65, 0.0, 0.095); // left ear
    bar(acc, CONC, fW04, 6.90, 7.20, 5.35, 5.65, 0.0, 0.095); // right ear
    bar(acc, CONC, fW04, 4.38, 7.06, 1.22, 1.45, 0.0, 0.10);  // shared concrete sill

    // Large industrial opening: bright-blue double doors (y = 0.06..2.35) + white side lights + 3x3 white grid above
    const d0 = 7.75, d1 = 10.35, dMid = (d0 + d1) / 2;
    // Blue double doors inset at -0.24..-0.14
    bar(acc, BLUE, fW04, d0 + 0.36, dMid - 0.04, 0.08, 2.30, -0.24, -0.14);
    bar(acc, BLUE, fW04, dMid + 0.04, d1 - 0.36, 0.08, 2.30, -0.24, -0.14);
    // White louver grilles on door lower panels
    for (const yL of [0.35, 0.55, 0.75]) {
      bar(acc, WHITE, fW04, d0 + 0.48, dMid - 0.16, yL, yL + 0.08, -0.14, -0.06);
      bar(acc, WHITE, fW04, dMid + 0.16, d1 - 0.48, yL, yL + 0.08, -0.14, -0.06);
    }
    // White frame around full industrial opening & 3x3 upper grid
    addWindowFrame(fW04, d0, d1, 2.35, 5.75, 0.28, 3, 3, FRAME, 0.075, 0.05, null, null);
    bar(acc, FRAME, fW04, d0, d0 + 0.08, 0.08, 2.35, -0.275, -0.20);
    bar(acc, FRAME, fW04, d1 - 0.08, d1, 0.08, 2.35, -0.275, -0.20);
    bar(acc, FRAME, fW04, d0 + 0.30, d0 + 0.37, 0.08, 2.35, -0.275, -0.20);
    bar(acc, FRAME, fW04, d1 - 0.37, d1 - 0.30, 0.08, 2.35, -0.275, -0.20);
    bar(acc, FRAME, fW04, dMid - 0.04, dMid + 0.04, 0.08, 2.35, -0.275, -0.20);
    // Stepped concrete lintel over large opening
    bar(acc, CONC, fW04, d0 - 0.22, d1 + 0.22, 5.75, 6.18, 0.0, 0.095);
    bar(acc, CONC, fW04, d0 - 0.26, d0, 5.45, 5.75, 0.0, 0.095);
    bar(acc, CONC, fW04, d1, d1 + 0.26, 5.45, 5.75, 0.0, 0.095);

    addDownpipe(fW04, 7.35, 0.0, Y_PAV - 0.20);
    addFlatEaves(fW04, Y_PAV, 0.38, 0.24);
  }

  // Curved SW corner of Part 1 (e17..e21, 5 facets following exact BAG curve, matching curved-sw.jpg!)
  const curveEdges: [P2, P2, boolean][] = [
    [v17, v18, false], // transition facet (4.15 m)
    [v18, v19, true],  // curved window 1 (2.61 m)
    [v19, v20, true],  // curved window 2 (2.25 m)
    [v20, v21, true],  // curved window 3 (2.24 m)
    [v21, v00, true],  // curved window 4 (2.01 m)
  ];
  for (let i = 0; i < curveEdges.length; i++) {
    const [pL, pR, hasWin] = curveEdges[i];
    const fc = faceLR(pL, pR);
    if (hasWin) {
      const pad = Math.max(0.32, (fc.L - 1.32) / 2);
      const t0 = pad, t1 = fc.L - pad;
      cutWall(acc, fc, 0, Y_PAV, BRICK, [{t0, t1, y0: 1.55, y1: 5.65, depth: 0.24, back: GLASS}]);
      addWindowFrame(fc, t0, t1, 1.55, 5.65, 0.24, 1, 3, FRAME, 0.07, 0.05, null, null);
      // Continuous stepped concrete lintel & sill wrapping the curved corner
      bar(acc, CONC, fc, -0.05, fc.L + 0.05, 5.65, 6.08, 0.0, 0.095);
      bar(acc, CONC, fc, -0.05, fc.L + 0.05, 1.25, 1.55, 0.0, 0.095);
    } else {
      // Transition facet e17 (4.15 m): solid reddish-brown brick + downpipe (matches curved-sw.jpg & w04-273.thumb.jpg)
      cutWall(acc, fc, 0, Y_PAV, BRICK, []);
      addDownpipe(fc, fc.L - 0.25, 0.0, Y_PAV - 0.20);
    }
    addPlinth(fc, CONC, 0.95);
    addFlatEaves(fc, Y_PAV, 0.38, 0.24);
  }

  // Short step e00 (v00 -> v01, 0.33 m) + iconic sculpted grey concrete junction buttress pier (curved-sw.jpg!)
  const fE00 = faceLR(v00, v01);
  cutWall(acc, fE00, 0, Y_PAV, BRICK, []);
  // Concrete corner buttress pier standing right at the VOLTA / curved-pavilion junction (y = 0..2.75 m)
  bar(acc, CONC, fE00, -0.45, 0.75, 0.0, 2.45, 0.0, 0.42);
  bar(acc, CONC, fE00, -0.58, 0.88, 2.45, 2.78, 0.0, 0.52);

  // NE rear wall of Part 1 (w02-29, v15 -> v16, 15.50 m, INFERRED — faces railway embankment)
  const fW02 = faceLR(v15, v16);
  {
    const ops: Op[] = [];
    const nWin = 5;
    const span = fW02.L - 2.4;
    const step = span / nWin;
    for (let i = 0; i < nWin; i++) {
      const t0 = 1.2 + i * step + 0.35;
      const t1 = t0 + 1.55;
      ops.push({t0, t1, y0: 2.00, y1: 5.75, depth: 0.22, back: GLASS});
    }
    cutWall(acc, fW02, 0, Y_PAV, BRICK, ops);
    for (const o of ops) {
      addWindowFrame(fW02, o.t0, o.t1, o.y0, o.y1, 0.22, 2, 3, FRAME, 0.065, 0.045, CONC, CONC);
    }
    addPlinth(fW02, CONC, 0.95);
    addFlatEaves(fW02, Y_PAV, 0.36, 0.22);
  }

  // Part 1 flat bitumen roof (y = Y_PAV = 8.50 m)
  roof(b, [[ccw([v16, v17, v18, v19, v20, v21, v00, PAV_JOIN_NE])]], Y_PAV, BITUMEN);

  // =========================================================================
  // PART 2: REACTANTIERUIMTE / VOLTA HALL (u in [-2.89, 5.95], y = 0..12.05 m)
  // =========================================================================
  const fVoltaSW = faceLR(v01, SW_SPLIT); // Left 8.84 m of w01-209 (VOLTA front)
  {
    const ops: ArchOp[] = [
      // Semicircular arched entrance (t = 2.45..6.35, y = 0.06..3.85 — 6 cm threshold sill)
      {t0: 2.45, t1: 6.35, y0: 0.06, y1: 3.85, depth: 0.34, arch: 0.5, segments: 8, back: GLASS},
    ];
    // 6 tall narrow uniform upper-floor windows (t = 0.55..8.29, y = 6.55..11.25)
    const nUpper = 6;
    const wWin = 0.92;
    const gap = (7.74 - nUpper * wWin) / (nUpper - 1);
    const upperOps: [number, number][] = [];
    for (let i = 0; i < nUpper; i++) {
      const t0 = 0.55 + i * (wWin + gap);
      const t1 = t0 + wWin;
      upperOps.push([t0, t1]);
      ops.push({t0, t1, y0: 6.55, y1: 11.25, depth: 0.25, arch: 0, back: GLASS});
    }
    cutArchWall(fVoltaSW, 0, Y_VOLTA, BRICK, ops);
    addPlinth(fVoltaSW, CONC, 0.65, [[0, 2.42], [6.38, fVoltaSW.L]]);

    // White glazed double doors & semicircular fanlight mullions inside the VOLTA arch
    const aL = 2.45, aR = 6.35, aMid = (aL + aR) / 2;
    const oB = -0.335, oF = -0.26;
    bar(acc, FRAME, fVoltaSW, aL + 0.05, aR - 0.05, 2.28, 2.38, oB, oF); // transom
    bar(acc, FRAME, fVoltaSW, aMid - 0.05, aMid + 0.05, 0.08, 3.78, oB, oF); // center mullion
    bar(acc, FRAME, fVoltaSW, aL + 0.95, aL + 1.04, 0.08, 3.55, oB, oF); // left door stile
    bar(acc, FRAME, fVoltaSW, aR - 1.04, aR - 0.95, 0.08, 3.55, oB, oF); // right door stile
    bar(acc, FRAME, fVoltaSW, aL + 0.95, aR - 0.95, 0.08, 0.28, oB, oF); // door kickplate
    bar(acc, FRAME, fVoltaSW, aL + 0.95, aR - 0.95, 1.10, 1.18, oB, oF); // door mid rail

    // Iconic VOLTA sign above the arch (y = 4.65..5.85, framed white box + 3D block letters + subtitle bars)
    const sL = aMid - 1.32, sR = aMid + 1.32;
    bar(acc, DARK, fVoltaSW, sL, sR, 4.65, 5.85, 0.0, 0.08);
    bar(acc, WHITE, fVoltaSW, sL, sR, 4.65, 4.74, 0.08, 0.16);
    bar(acc, WHITE, fVoltaSW, sL, sR, 5.76, 5.85, 0.08, 0.16);
    bar(acc, WHITE, fVoltaSW, sL, sL + 0.09, 4.74, 5.76, 0.08, 0.16);
    bar(acc, WHITE, fVoltaSW, sR - 0.09, sR, 4.74, 5.76, 0.08, 0.16);
    blockLetters(acc, frameOfFace(fVoltaSW), 'VOLTA', aMid, 4.96, 0.19, 0.09, 0.078, WHITE);
    // Subtitle lines ("PODIUM POPSCHOOL / WORKSHOPS") attached cleanly to wall (o = 0.0..0.09)
    bar(acc, STONE, fVoltaSW, aMid - 1.05, aMid + 1.05, 4.35, 4.46, 0.0, 0.09);
    bar(acc, STONE, fVoltaSW, aMid - 0.65, aMid + 0.65, 4.14, 4.24, 0.0, 0.09);

    // 6 tall narrow upper windows: 3-pane white frames + continuous stone sill
    for (const [t0, t1] of upperOps) {
      addWindowFrame(fVoltaSW, t0, t1, 6.55, 11.25, 0.25, 1, 3, FRAME, 0.065, 0.045, null, null);
    }
    bar(acc, STONE, fVoltaSW, 0.42, 8.42, 6.32, 6.55, 0.0, 0.10);

    addDownpipe(fVoltaSW, fVoltaSW.L - 0.14, 0.0, Y_VOLTA - 0.20);
    addFlatEaves(fVoltaSW, Y_VOLTA, 0.38, 0.24);
  }

  // Exposed West flank of Part 2 rising above Part 1 (y = 8.50..12.05 m, v00 -> PAV_JOIN_NE)
  const fVoltaW = faceLR(PAV_JOIN_NE, v01);
  {
    const ops: Op[] = [
      {t0: 2.8, t1: 4.3, y0: 9.25, y1: 11.15, depth: 0.22, back: GLASS},
      {t0: 7.4, t1: 8.9, y0: 9.25, y1: 11.15, depth: 0.22, back: GLASS},
      {t0: 12.0, t1: 13.5, y0: 9.25, y1: 11.15, depth: 0.22, back: GLASS},
    ];
    cutWall(acc, fVoltaW, Y_PAV, Y_VOLTA, BRICK, ops);
    for (const o of ops) addWindowFrame(fVoltaW, o.t0, o.t1, o.y0, o.y1, 0.22, 2, 2, FRAME, 0.06, 0.045, STONE, null);
    addFlatEaves(fVoltaW, Y_VOLTA, 0.34, 0.22);
  }

  // Rear step e14 (v14 -> v15, 1.44 m)
  const fE14 = faceLR(v14, v15);
  cutWall(acc, fE14, 0, Y_VOLTA, BRICK, []);
  addFlatEaves(fE14, Y_VOLTA, 0.32, 0.22);

  // NE rear wall of Part 2 (left half of w03-29: NE_SPLIT_3 -> v14, 8.46 m, INFERRED)
  const fVoltaNE = faceLR(NE_SPLIT_3, v14);
  {
    const ops: Op[] = [];
    for (let i = 0; i < 4; i++) {
      const t0 = 0.85 + i * 1.85;
      ops.push({t0, t1: t0 + 1.15, y0: 2.0, y1: 5.0, depth: 0.22, back: GLASS});
      ops.push({t0, t1: t0 + 1.15, y0: 6.6, y1: 10.6, depth: 0.22, back: GLASS});
    }
    cutWall(acc, fVoltaNE, 0, Y_VOLTA, BRICK, ops);
    for (const o of ops) addWindowFrame(fVoltaNE, o.t0, o.t1, o.y0, o.y1, 0.22, 1, 3, FRAME, 0.06, 0.045, STONE, null);
    addPlinth(fVoltaNE, CONC, 0.65);
    addFlatEaves(fVoltaNE, Y_VOLTA, 0.34, 0.22);
  }

  // Part 2 flat bitumen roof (y = Y_VOLTA = 12.05 m)
  roof(b, [[ccw([v01, SW_SPLIT, NE_SPLIT_3, v14, v15, PAV_JOIN_NE])]], Y_VOLTA, BITUMEN);

  // =========================================================================
  // PART 3: SCHAKELGEBOUW (1915 / raised 1939, u in [5.95, 17.92], y = 0..16.45 m)
  // =========================================================================
  const fSchSW = faceLR(SW_SPLIT, v02); // Right 11.97 m of w01-209
  {
    const ops: ArchOp[] = [
      // Ground floor: 3 segmental-arched bays
      {t0: 0.85, t1: 3.15, y0: 1.35, y1: 4.70, depth: 0.28, rise: 0.48, segments: 6, back: GLASS},
      {t0: 4.55, t1: 7.45, y0: 0.06, y1: 4.75, depth: 0.34, rise: 0.55, segments: 7, back: GLASS},
      {t0: 8.85, t1: 11.15, y0: 1.35, y1: 4.70, depth: 0.28, rise: 0.48, segments: 6, back: GLASS},
      // 1st floor recessed central bay (3 windows between the two corner erkers)
      {t0: 4.25, t1: 5.20, y0: 7.35, y1: 10.15, depth: 0.24, arch: 0, back: GLASS},
      {t0: 5.50, t1: 6.45, y0: 7.35, y1: 10.15, depth: 0.24, arch: 0, back: GLASS},
      {t0: 6.75, t1: 7.70, y0: 7.35, y1: 10.15, depth: 0.24, arch: 0, back: GLASS},
      // 2nd floor: 7 windows grouped 2 + 3 + 2
      {t0: 0.70, t1: 1.65, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 2.00, t1: 2.95, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 4.25, t1: 5.20, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 5.50, t1: 6.45, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 6.75, t1: 7.70, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 9.00, t1: 9.95, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
      {t0: 10.30, t1: 11.25, y0: 11.90, y1: 14.65, depth: 0.24, arch: 0, back: GLASS},
    ];
    cutArchWall(fSchSW, 0, Y_SCHAKEL, BRICK, ops);

    // Plinth & signature 1915 dark-blue glazed brick bands on ground-floor piers
    addPlinth(fSchSW, BRICK, 1.00, [[0, 4.50], [7.50, fSchSW.L]], STONE);
    addBlueBands(fSchSW, [[0, 0.80], [3.20, 4.50], [7.50, 8.80], [11.20, fSchSW.L]], [1.85, 3.35]);

    // Ground floor left & right segmental-arched twin windows: white outer jamb/sill/head frames + mullions + stone sills & keystones
    for (const [t0, t1] of [[0.85, 3.15], [8.85, 11.15]] as [number, number][]) {
      const tm = (t0 + t1) / 2;
      // Outer perimeter jambs & bottom sill bar (welded at -0.275..-0.23, wider than deep)
      bar(acc, FRAME, fSchSW, t0, t1, 1.35, 1.425, -0.275, -0.23);
      bar(acc, FRAME, fSchSW, t0, t0 + 0.075, 1.425, 4.22, -0.275, -0.23);
      bar(acc, FRAME, fSchSW, t1 - 0.075, t1, 1.425, 4.22, -0.275, -0.23);
      // Inner center mullion & horizontal transoms
      bar(acc, FRAME, fSchSW, tm - 0.055, tm + 0.055, 1.425, 4.65, -0.275, -0.23);
      bar(acc, FRAME, fSchSW, t0 + 0.075, t1 - 0.075, 2.55, 2.63, -0.275, -0.23);
      bar(acc, FRAME, fSchSW, t0 + 0.075, t1 - 0.075, 3.75, 3.83, -0.275, -0.23);
      bar(acc, STONE, fSchSW, t0 - 0.08, t1 + 0.08, 1.15, 1.35, 0.0, 0.10);
      bar(acc, STONE, fSchSW, tm - 0.14, tm + 0.14, 4.68, 5.00, 0.0, 0.095); // keystone
    }

    // Center entrance: white glazed double doors + arched fanlight + TWO ICONIC BRIGHT-BLUE FOLDING STEEL DOORS!
    const e0 = 4.55, e1 = 7.45, eMid = (e0 + e1) / 2;
    bar(acc, FRAME, fSchSW, e0 + 0.05, e1 - 0.05, 2.52, 2.64, -0.335, -0.26);
    bar(acc, FRAME, fSchSW, eMid - 0.055, eMid + 0.055, 0.08, 4.70, -0.335, -0.26);
    bar(acc, FRAME, fSchSW, e0 + 0.05, e0 + 0.16, 0.08, 4.20, -0.335, -0.26);
    bar(acc, FRAME, fSchSW, e1 - 0.16, e1 - 0.05, 0.08, 4.20, -0.335, -0.26);
    bar(acc, FRAME, fSchSW, e0 + 0.16, e1 - 0.16, 0.08, 0.25, -0.335, -0.26);
    bar(acc, FRAME, fSchSW, e0 + 0.16, e1 - 0.16, 1.15, 1.24, -0.335, -0.26);
    bar(acc, STONE, fSchSW, eMid - 0.16, eMid + 0.16, 4.72, 5.08, 0.0, 0.095); // entrance keystone
    // Tall bright-blue folding steel doors standing open against the piers (o = 0.0..0.14, attached to wall)
    bar(acc, BLUE, fSchSW, 3.32, 4.50, 0.0, 4.82, 0.0, 0.14);
    bar(acc, BLUE, fSchSW, 7.50, 8.68, 0.0, 4.82, 0.0, 0.14);

    // 8 sculpted light-stone corbels supporting the cantilevered 1st-floor balcony (y = 5.25..6.15)
    for (let i = 0; i < 8; i++) {
      const tc = 0.55 + (10.85 * i) / 7;
      bar(acc, STONE, fSchSW, tc - 0.19, tc + 0.19, 5.28, 5.65, 0.0, 0.55);
      bar(acc, STONE, fSchSW, tc - 0.22, tc + 0.22, 5.65, 6.15, 0.0, 0.96);
    }

    // Cantilevered full-width brick balcony slab & decorative parapet (y = 6.15..7.35, o = 0.0..1.00 m)
    bar(acc, STONE, fSchSW, 0.15, fSchSW.L - 0.15, 6.15, 6.38, 0.0, 1.02);
    bar(acc, BRICK, fSchSW, 0.20, fSchSW.L - 0.20, 6.38, 7.24, 0.0, 0.96);
    bar(acc, STONE, fSchSW, 0.15, fSchSW.L - 0.15, 7.24, 7.36, 0.0, 1.02);
    // Decorative recessed brick relief ribs on the balcony parapet front
    for (let i = 0; i < 12; i++) {
      const tx = 0.60 + i * 0.92;
      bar(acc, STONE, fSchSW, tx, tx + 0.42, 6.56, 7.06, 0.96, 1.05);
    }

    // Two projecting corner bay windows (erkers) on 1st floor with bright-blue shutters & white overhanging roofs!
    const buildErker = (tL: number, tR: number) => {
      const proj = 0.94;
      const y0 = 7.36, y1 = 10.42;
      const pBL: P2 = [fSchSW.P(tL, 0, proj)[0], fSchSW.P(tL, 0, proj)[2]];
      const pBR: P2 = [fSchSW.P(tR, 0, proj)[0], fSchSW.P(tR, 0, proj)[2]];
      const pWL: P2 = [fSchSW.P(tL, 0, 0)[0], fSchSW.P(tL, 0, 0)[2]];
      const pWR: P2 = [fSchSW.P(tR, 0, 0)[0], fSchSW.P(tR, 0, 0)[2]];

      // Erker front face (cut with 2 twin bright-blue shuttered windows!)
      const fErk = faceLR(pBL, pBR);
      const wE = fErk.L;
      const eOps: Op[] = [
        {t0: 0.45, t1: wE / 2 - 0.14, y0: y0 + 0.25, y1: y1 - 0.35, depth: 0.20, back: BLUE},
        {t0: wE / 2 + 0.14, t1: wE - 0.45, y0: y0 + 0.25, y1: y1 - 0.35, depth: 0.20, back: BLUE},
      ];
      cutWall(acc, fErk, y0, y1, BRICK, eOps);
      for (const o of eOps) {
        addWindowFrame(fErk, o.t0, o.t1, o.y0, o.y1, 0.20, 2, 2, BLUE, 0.06, 0.045, STONE, STONE);
        // Upper bright-blue transom highlight
        bar(acc, FRAME, fErk, o.t0 + 0.06, o.t1 - 0.06, o.y1 - 0.65, o.y1 - 0.57, -0.17, -0.10);
      }

      // Erker left & right side return walls (with small cut-in blue-framed side lights)
      const fSideL = faceLR(pWL, pBL);
      cutWall(acc, fSideL, y0, y1, BRICK, [{t0: 0.20, t1: fSideL.L - 0.20, y0: y0 + 0.30, y1: y1 - 0.40, depth: 0.18, back: BLUE}]);
      const fSideR = faceLR(pBR, pWR);
      cutWall(acc, fSideR, y0, y1, BRICK, [{t0: 0.20, t1: fSideR.L - 0.20, y0: y0 + 0.30, y1: y1 - 0.40, depth: 0.18, back: BLUE}]);

      // Flat overhanging white roof lid over the erker
      bar(acc, WHITE, fSchSW, tL - 0.22, tR + 0.22, y1, y1 + 0.24, 0.0, proj + 0.24);
    };
    buildErker(0.30, 3.55);
    buildErker(8.45, 11.65);

    // Central 1st-floor 3 windows + checkerboard brick panel above (y = 10.30..11.00)
    for (let i = 0; i < 3; i++) {
      const t0 = 4.25 + i * 1.25;
      addWindowFrame(fSchSW, t0, t0 + 0.95, 7.35, 10.15, 0.24, 1, 3, FRAME, 0.06, 0.045, STONE, null);
      if (i === 0) bar(acc, BLUE, fSchSW, t0 + 0.06, t0 + 0.89, 7.42, 8.35, -0.22, -0.14); // blue lower-left panel
    }
    bar(acc, STONE, fSchSW, 4.10, 7.85, 10.22, 10.42, 0.0, 0.095);
    for (let c = 0; c < 6; c++) {
      bar(acc, VBRICK, fSchSW, 4.25 + c * 0.58, 4.55 + c * 0.58, 10.48, 10.95, 0.0, 0.09);
    }

    // 2nd floor 7 windows (2 + 3 + 2): crisp 2-pane white frames + stone sills
    const f2xs = [0.70, 2.00, 4.25, 5.50, 6.75, 9.00, 10.30];
    for (const t0 of f2xs) {
      addWindowFrame(fSchSW, t0, t0 + 0.95, 11.90, 14.65, 0.24, 1, 2, FRAME, 0.065, 0.045, STONE, null);
    }

    // Overhanging white cornice & iconic tubular steel roof railing (y = 16.45..17.45 m)
    addFlatEaves(fSchSW, Y_SCHAKEL, 0.38, 0.26);
    const rY0 = Y_SCHAKEL, rY1 = Y_SCHAKEL + 1.00;
    bar(acc, METAL, fSchSW, 0.30, fSchSW.L - 0.30, rY1 - 0.06, rY1, 0.0, 0.06);
    bar(acc, METAL, fSchSW, 0.30, fSchSW.L - 0.30, rY0 + 0.48, rY0 + 0.54, 0.0, 0.06);
    for (let i = 0; i <= 10; i++) {
      const tp = 0.30 + ((fSchSW.L - 0.60) * i) / 10;
      bar(acc, METAL, fSchSW, tp - 0.03, tp + 0.03, rY0, rY1, 0.0, 0.06);
    }
  }

  // Exposed West upper flank of Part 3 above VOLTA (y = 12.05..16.45 m, NE_SPLIT_3 -> SW_SPLIT)
  const fSchW = faceLR(NE_SPLIT_3, SW_SPLIT);
  {
    const ops: Op[] = [
      {t0: 3.0, t1: 4.4, y0: 12.85, y1: 15.10, depth: 0.22, back: GLASS},
      {t0: 8.2, t1: 9.6, y0: 12.85, y1: 15.10, depth: 0.22, back: GLASS},
      {t0: 13.4, t1: 14.8, y0: 12.85, y1: 15.10, depth: 0.22, back: GLASS},
    ];
    cutWall(acc, fSchW, Y_VOLTA, Y_SCHAKEL, BRICK, ops);
    for (const o of ops) addWindowFrame(fSchW, o.t0, o.t1, o.y0, o.y1, 0.22, 2, 2, FRAME, 0.06, 0.045, STONE, null);
    addFlatEaves(fSchW, Y_SCHAKEL, 0.34, 0.24);
  }

  // Exposed East return e02 (v02 -> v03, 2.05 m) & upper East wall of Part 3 above Villa eaves (y = 12.60..16.45)
  const fE02 = faceLR(v02, v03);
  cutWall(acc, fE02, 0, Y_SCHAKEL, BRICK, []);
  addPlinth(fE02, BRICK, 1.00, [[0, fE02.L]], STONE);
  addBlueBands(fE02, [[0, fE02.L]], [1.85, 3.35]);
  addDownpipe(fE02, fE02.L - 0.16, 0.0, Y_SCHAKEL - 0.24);
  addFlatEaves(fE02, Y_SCHAKEL, 0.34, 0.24);

  const fSchUpperE = faceLR(v03, NE_VILLA_5);
  {
    const ops: Op[] = [
      {t0: 2.5, t1: 3.8, y0: 13.2, y1: 15.1, depth: 0.22, back: GLASS},
      {t0: 7.0, t1: 8.3, y0: 13.2, y1: 15.1, depth: 0.22, back: GLASS},
      {t0: 11.2, t1: 12.5, y0: 13.2, y1: 15.1, depth: 0.22, back: GLASS},
    ];
    cutWall(acc, fSchUpperE, Y_VILLA_EAVES, Y_SCHAKEL, BRICK, ops);
    for (const o of ops) addWindowFrame(fSchUpperE, o.t0, o.t1, o.y0, o.y1, 0.22, 1, 2, FRAME, 0.06, 0.045, STONE, null);
    addFlatEaves(fSchUpperE, Y_SCHAKEL, 0.34, 0.24);
  }

  // Rear step e12 (v12 -> v13, 1.41 m)
  const fE12 = faceLR(v12, v13);
  cutWall(acc, fE12, 0, Y_SCHAKEL, BRICK, []);
  addFlatEaves(fE12, Y_SCHAKEL, 0.32, 0.22);

  // NE rear walls of Part 3: right half of w03-29 (v13 -> NE_SPLIT_3, 6.69 m) + left half of w05-29 (NE_VILLA_5 -> v12, 5.28 m) (INFERRED)
  const fSchNE1 = faceLR(v13, NE_SPLIT_3);
  {
    const ops: Op[] = [];
    for (let i = 0; i < 3; i++) {
      const t0 = 0.75 + i * 1.95;
      for (const [y0, y1] of [[2.0, 4.6], [7.2, 10.0], [11.9, 14.6]] as [number, number][]) {
        ops.push({t0, t1: t0 + 1.15, y0, y1, depth: 0.22, back: GLASS});
      }
    }
    cutWall(acc, fSchNE1, 0, Y_SCHAKEL, BRICK, ops);
    for (const o of ops) addWindowFrame(fSchNE1, o.t0, o.t1, o.y0, o.y1, 0.22, 1, 2, FRAME, 0.06, 0.045, STONE, null);
    addPlinth(fSchNE1, BRICK, 1.00, [[0, fSchNE1.L]], STONE);
    addFlatEaves(fSchNE1, Y_SCHAKEL, 0.34, 0.24);
  }
  const fSchNE2 = faceLR(NE_VILLA_5, v12);
  {
    const ops: Op[] = [];
    for (let i = 0; i < 2; i++) {
      const t0 = 0.85 + i * 2.25;
      for (const [y0, y1] of [[2.0, 4.6], [7.2, 10.0], [11.9, 14.6]] as [number, number][]) {
        ops.push({t0, t1: t0 + 1.20, y0, y1, depth: 0.22, back: GLASS});
      }
    }
    cutWall(acc, fSchNE2, 0, Y_SCHAKEL, BRICK, ops);
    for (const o of ops) addWindowFrame(fSchNE2, o.t0, o.t1, o.y0, o.y1, 0.22, 1, 2, FRAME, 0.06, 0.045, STONE, null);
    addPlinth(fSchNE2, BRICK, 1.00, [[0, fSchNE2.L]], STONE);
    addFlatEaves(fSchNE2, Y_SCHAKEL, 0.34, 0.24);
  }

  // Part 3 flat bitumen roof (y = Y_SCHAKEL = 16.45 m)
  roof(b, [[ccw([SW_SPLIT, v02, v03, NE_VILLA_5, v12, v13, NE_SPLIT_3])]], Y_SCHAKEL, BITUMEN);

  // =========================================================================
  // PART 4: INGENIEURSWONING VILLA (Houtmankade 330-332, 1915, u in [17.92, 28.38])
  // =========================================================================

  // w06-210: SW Gable Front (v03 -> v04, 6.84 m, bearing 209°)
  const fW06 = faceLR(v03, v04);
  {
    const ops: ArchOp[] = [
      // Ground floor: left red door with semicircular fanlight + right wide segmental-arched window
      {t0: 0.65, t1: 1.85, y0: 0.06, y1: 3.15, depth: 0.26, arch: 0.5, segments: 6, back: GLASS},
      {t0: 2.55, t1: 5.95, y0: 1.25, y1: 3.35, depth: 0.24, rise: 0.48, segments: 6, back: GLASS},
      // 1st floor: tripartite window (narrow - wide - narrow)
      {t0: 1.50, t1: 2.35, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.55, t1: 4.29, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 4.49, t1: 5.34, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      // 2nd floor: tripartite window (narrow - wide - narrow)
      {t0: 1.50, t1: 2.35, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.55, t1: 4.29, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
      {t0: 4.49, t1: 5.34, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
    ];
    cutArchWall(fW06, 0, Y_VILLA_EAVES, VBRICK, ops);
    addPlinth(fW06, VBRICK, 1.00, [[0, 0.60], [1.90, fW06.L]], STONE);
    addBlueBands(fW06, [[0, 0.60], [1.90, 2.50], [6.00, fW06.L]], [1.55, 2.45]);

    // Red paneled front door (y = 0.08..2.30) + white radial fanlight (y = 2.30..3.15)
    bar(acc, RED, fW06, 0.72, 1.78, 0.08, 2.28, -0.255, -0.16);
    bar(acc, FRAME, fW06, 0.68, 1.82, 2.28, 2.38, -0.255, -0.18);
    bar(acc, FRAME, fW06, 1.21, 1.29, 2.38, 3.10, -0.255, -0.18);
    // Wide segmental-arched ground window mullions & stone sill
    for (const tx of [3.38, 4.25, 5.12]) bar(acc, FRAME, fW06, tx - 0.04, tx + 0.04, 1.28, 3.25, -0.235, -0.16);
    bar(acc, FRAME, fW06, 2.58, 5.92, 2.35, 2.43, -0.235, -0.16);
    bar(acc, STONE, fW06, 2.48, 6.02, 1.08, 1.25, 0.0, 0.095);

    // Subtle crisp white "FamilySupporters" architectural sign bar over ground floor (attached o = 0.0..0.09)
    bar(acc, STONE, fW06, 1.15, 5.65, 3.72, 4.02, 0.0, 0.09);

    // 1st & 2nd floor tripartite window frames + continuous stone sills & lintels
    for (const [y0, y1] of [[4.65, 7.35], [8.40, 10.95]] as [number, number][]) {
      addWindowFrame(fW06, 1.50, 2.35, y0, y1, 0.22, 1, 2, FRAME, 0.055, 0.04, null, null);
      addWindowFrame(fW06, 2.55, 4.29, y0, y1, 0.22, 2, 2, FRAME, 0.055, 0.04, null, null);
      addWindowFrame(fW06, 4.49, 5.34, y0, y1, 0.22, 1, 2, FRAME, 0.055, 0.04, null, null);
      bar(acc, STONE, fW06, 1.40, 5.44, y0 - 0.16, y0, 0.0, 0.095);
      bar(acc, STONE, fW06, 1.40, 5.44, y1, y1 + 0.20, 0.0, 0.09);
    }

    // Symmetric sunburst gable peak above w06-210 (eaves 12.60 m -> peak 15.65 m; attic window strictly above eaves)
    buildSunburstGable(fW06, Y_VILLA_EAVES, 15.65, VBRICK, 1.65, 12.72, 13.85);
    addDownpipe(fW06, fW06.L - 0.14, 0.0, Y_VILLA_EAVES);
  }

  // w07-119: SE Staggered Bay 1 (v04 -> v05, 4.77 m, bearing 119°)
  const fW07 = faceLR(v04, v05);
  {
    const ops: ArchOp[] = [
      // Ground floor: 3-part segmental-arched window
      {t0: 0.70, t1: 1.40, y0: 1.25, y1: 3.10, depth: 0.22, rise: 0.22, segments: 4, back: GLASS},
      {t0: 1.65, t1: 3.10, y0: 1.25, y1: 3.30, depth: 0.22, rise: 0.32, segments: 5, back: GLASS},
      {t0: 3.35, t1: 4.05, y0: 1.25, y1: 3.10, depth: 0.22, rise: 0.22, segments: 4, back: GLASS},
      // 1st floor: row of 4 tall narrow white-framed windows
      {t0: 0.55, t1: 1.35, y0: 4.65, y1: 7.55, depth: 0.22, arch: 0, back: GLASS},
      {t0: 1.55, t1: 2.35, y0: 4.65, y1: 7.55, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.55, t1: 3.35, y0: 4.65, y1: 7.55, depth: 0.22, arch: 0, back: GLASS},
      {t0: 3.55, t1: 4.35, y0: 4.65, y1: 7.55, depth: 0.22, arch: 0, back: GLASS},
      // 2nd floor: left small window + right deeply recessed open loggia (depth 0.95 m!)
      {t0: 0.65, t1: 1.65, y0: 9.55, y1: 11.20, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.35, t1: 4.30, y0: 9.55, y1: 11.45, depth: 0.95, arch: 0, back: DARK},
    ];
    cutArchWall(fW07, 0, Y_VILLA_EAVES, VBRICK, ops);
    addPlinth(fW07, VBRICK, 1.00, [[0, fW07.L]], STONE);
    addBlueBands(fW07, [[0, 0.65], [4.10, fW07.L]], [1.55, 2.45]);
    // Ground sill & white outer perimeter frames + mullions on all three arched lights
    bar(acc, STONE, fW07, 0.62, 4.13, 1.08, 1.25, 0.0, 0.095);
    addWindowFrame(fW07, 0.70, 1.40, 1.25, 2.88, 0.22, 1, 2, FRAME, 0.06, 0.04, null, null);
    addWindowFrame(fW07, 1.65, 3.10, 1.25, 3.00, 0.22, 2, 2, FRAME, 0.06, 0.04, null, null);
    addWindowFrame(fW07, 3.35, 4.05, 1.25, 2.88, 0.22, 1, 2, FRAME, 0.06, 0.04, null, null);
    // 1st floor 4 tall windows
    for (const t0 of [0.55, 1.55, 2.55, 3.55]) {
      addWindowFrame(fW07, t0, t0 + 0.80, 4.65, 7.55, 0.22, 1, 2, FRAME, 0.055, 0.04, null, null);
    }
    bar(acc, STONE, fW07, 0.45, 4.45, 4.48, 4.65, 0.0, 0.095);
    bar(acc, STONE, fW07, 0.45, 4.45, 7.55, 7.75, 0.0, 0.09);
    // 2nd floor brick balustrade parapet (y = 8.45..9.55) + loggia center pier
    bar(acc, STONE, fW07, 0.35, 4.45, 8.42, 8.60, 0.0, 0.24);
    bar(acc, VBRICK, fW07, 0.40, 4.40, 8.60, 9.45, 0.0, 0.20);
    bar(acc, STONE, fW07, 0.35, 4.45, 9.45, 9.58, 0.0, 0.24);
    addWindowFrame(fW07, 0.65, 1.65, 9.55, 11.20, 0.22, 1, 2, FRAME, 0.055, 0.04, null, STONE);
    bar(acc, VBRICK, fW07, 3.22, 3.44, 9.55, 11.45, -0.25, 0.0); // central loggia brick pier
    bar(acc, STONE, fW07, 2.28, 4.38, 11.45, 11.66, 0.0, 0.095); // loggia lintel
    addVillaEaves(fW07, Y_VILLA_EAVES);
  }

  // e05: SW Step Bay (v05 -> v06, 3.61 m, bearing 209°, visible right side of w06-210.thumb.jpg!)
  const fE05 = faceLR(v05, v06);
  {
    const ops: ArchOp[] = [
      {t0: 0.45, t1: 1.35, y0: 1.25, y1: 3.15, depth: 0.22, arch: 0.5, segments: 5, back: GLASS},
      {t0: 2.05, t1: 2.95, y0: 0.06, y1: 2.55, depth: 0.22, arch: 0, back: WHITE},
      {t0: 0.45, t1: 1.35, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.05, t1: 2.95, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 2.05, t1: 2.95, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
    ];
    cutArchWall(fE05, 0, Y_VILLA_EAVES, VBRICK, ops);
    addPlinth(fE05, VBRICK, 1.00, [[0, 2.00], [3.00, fE05.L]], STONE);
    addBlueBands(fE05, [[0, 0.40], [1.40, 2.00], [3.00, fE05.L]], [1.55, 2.45]);
    addWindowFrame(fE05, 0.45, 1.35, 4.65, 7.35, 0.22, 1, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addWindowFrame(fE05, 2.05, 2.95, 4.65, 7.35, 0.22, 1, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addWindowFrame(fE05, 2.05, 2.95, 8.40, 10.95, 0.22, 1, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addVillaEaves(fE05, Y_VILLA_EAVES);
  }

  // w09-119: SE Projecting Gable Bay 2 (v06 -> v07, 4.66 m, bearing 119°, read leaf-off from w09-119.alt.jpg!)
  const fW09 = faceLR(v06, v07);
  {
    const ops: ArchOp[] = [
      // Ground floor: wide segmental-arched 4-light window
      {t0: 0.65, t1: 4.00, y0: 1.25, y1: 3.30, depth: 0.24, rise: 0.45, segments: 6, back: GLASS},
      // 1st floor: tripartite window (narrow - wide - narrow)
      {t0: 0.50, t1: 1.25, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 1.45, t1: 3.20, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      {t0: 3.40, t1: 4.15, y0: 4.65, y1: 7.35, depth: 0.22, arch: 0, back: GLASS},
      // 2nd floor: tripartite window (narrow - wide - narrow)
      {t0: 0.50, t1: 1.25, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
      {t0: 1.45, t1: 3.20, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
      {t0: 3.40, t1: 4.15, y0: 8.40, y1: 10.95, depth: 0.22, arch: 0, back: GLASS},
    ];
    cutArchWall(fW09, 0, Y_VILLA_EAVES, VBRICK, ops);
    addPlinth(fW09, VBRICK, 1.00, [[0, fW09.L]], STONE);
    addBlueBands(fW09, [[0, 0.60], [4.05, fW09.L]], [1.55, 2.45]);
    // Ground mullions & sill
    for (const tx of [1.48, 2.33, 3.18]) bar(acc, FRAME, fW09, tx - 0.04, tx + 0.04, 1.28, 3.20, -0.235, -0.16);
    bar(acc, FRAME, fW09, 0.68, 3.97, 2.32, 2.40, -0.235, -0.16);
    bar(acc, STONE, fW09, 0.55, 4.10, 1.08, 1.25, 0.0, 0.095);
    // 1st & 2nd floor tripartite frames + continuous sills & lintels
    for (const [y0, y1] of [[4.65, 7.35], [8.40, 10.95]] as [number, number][]) {
      addWindowFrame(fW09, 0.50, 1.25, y0, y1, 0.22, 1, 2, FRAME, 0.055, 0.04, null, null);
      addWindowFrame(fW09, 1.45, 3.20, y0, y1, 0.22, 2, 2, FRAME, 0.055, 0.04, null, null);
      addWindowFrame(fW09, 3.40, 4.15, y0, y1, 0.22, 1, 2, FRAME, 0.055, 0.04, null, null);
      bar(acc, STONE, fW09, 0.42, 4.23, y0 - 0.16, y0, 0.0, 0.095);
      bar(acc, STONE, fW09, 0.42, 4.23, y1, y1 + 0.20, 0.0, 0.09);
    }
    // Symmetric sunburst gable peak above w09-119 (eaves 12.60 m -> peak 15.20 m; attic window strictly above eaves)
    buildSunburstGable(fW09, Y_VILLA_EAVES, 15.20, VBRICK, 1.50, 12.72, 13.75);
  }

  // e07: NE step return (v07 -> v08, 1.42 m)
  const fE07 = faceLR(v07, v08);
  cutWall(acc, fE07, 0, Y_VILLA_EAVES, VBRICK, []);
  addPlinth(fE07, VBRICK, 1.00, [[0, fE07.L]], STONE);
  addBlueBands(fE07, [[0, fE07.L]], [1.55, 2.45]);
  addVillaEaves(fE07, Y_VILLA_EAVES);

  // w08-120: SE Northern Bay 3 (v08 -> v09, 4.77 m, bearing 120°, read leaf-off from w08-120.alt.jpg!)
  const fW08 = faceLR(v08, v09);
  {
    const ops: ArchOp[] = [
      // Ground floor: wide segmental-arched 4-light window
      {t0: 0.70, t1: 3.95, y0: 1.25, y1: 3.30, depth: 0.24, rise: 0.45, segments: 6, back: GLASS},
      // 1st floor: right tall window (left half is brick below the projecting 2nd-floor timber erker)
      {t0: 2.75, t1: 4.00, y0: 4.65, y1: 7.45, depth: 0.22, arch: 0, back: GLASS},
      // 2nd floor: right tall window (left half carries the projecting white timber erker!)
      {t0: 2.75, t1: 4.00, y0: 8.40, y1: 11.15, depth: 0.22, arch: 0, back: GLASS},
    ];
    cutArchWall(fW08, 0, Y_VILLA_EAVES, VBRICK, ops);
    addPlinth(fW08, VBRICK, 1.00, [[0, fW08.L]], STONE);
    addBlueBands(fW08, [[0, 0.65], [4.00, fW08.L]], [1.55, 2.45]);
    // Ground mullions & sill
    for (const tx of [1.52, 2.33, 3.14]) bar(acc, FRAME, fW08, tx - 0.04, tx + 0.04, 1.28, 3.20, -0.235, -0.16);
    bar(acc, FRAME, fW08, 0.73, 3.92, 2.32, 2.40, -0.235, -0.16);
    bar(acc, STONE, fW08, 0.60, 4.05, 1.08, 1.25, 0.0, 0.095);
    // Right 1st & 2nd floor windows
    addWindowFrame(fW08, 2.75, 4.00, 4.65, 7.45, 0.22, 2, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addWindowFrame(fW08, 2.75, 4.00, 8.40, 11.15, 0.22, 2, 2, FRAME, 0.055, 0.04, STONE, STONE);

    // Iconic 2nd-floor projecting white-painted timber bay window (serre/erker) on left (t = 0.20..2.15, y = 8.35..12.35)
    const eL = 0.20, eR = 2.15, eProj = 0.62;
    const pEL: P2 = [fW08.P(eL, 0, eProj)[0], fW08.P(eL, 0, eProj)[2]];
    const pER: P2 = [fW08.P(eR, 0, eProj)[0], fW08.P(eR, 0, eProj)[2]];
    const pWL: P2 = [fW08.P(eL, 0, 0)[0], fW08.P(eL, 0, 0)[2]];
    const pWR: P2 = [fW08.P(eR, 0, 0)[0], fW08.P(eR, 0, 0)[2]];
    // White timber brackets supporting erker
    bar(acc, WHITE, fW08, eL + 0.05, eL + 0.22, 7.80, 8.35, 0.0, eProj - 0.06);
    bar(acc, WHITE, fW08, eR - 0.22, eR - 0.05, 7.80, 8.35, 0.0, eProj - 0.06);
    bar(acc, WHITE, fW08, eL - 0.05, eR + 0.05, 8.22, 8.40, 0.0, eProj + 0.06);
    // Erker front face cut with 2 tall multi-pane white windows
    const fTErk = faceLR(pEL, pER);
    cutWall(acc, fTErk, 8.40, 12.25, WHITE, [
      {t0: 0.18, t1: fTErk.L / 2 - 0.08, y0: 9.25, y1: 11.85, depth: 0.16, back: GLASS},
      {t0: fTErk.L / 2 + 0.08, t1: fTErk.L - 0.18, y0: 9.25, y1: 11.85, depth: 0.16, back: GLASS},
    ]);
    addWindowFrame(fTErk, 0.18, fTErk.L / 2 - 0.08, 9.25, 11.85, 0.16, 2, 3, FRAME, 0.05, 0.035, null, null);
    addWindowFrame(fTErk, fTErk.L / 2 + 0.08, fTErk.L - 0.18, 9.25, 11.85, 0.16, 2, 3, FRAME, 0.05, 0.035, null, null);
    // Erker side cheeks
    const fTSL = faceLR(pWL, pEL);
    cutWall(acc, fTSL, 8.40, 12.25, WHITE, []);
    const fTSR = faceLR(pER, pWR);
    cutWall(acc, fTSR, 8.40, 12.25, WHITE, [{t0: 0.12, t1: fTSR.L - 0.12, y0: 9.25, y1: 11.85, depth: 0.14, back: GLASS}]);
    // White erker roof cap
    bar(acc, WHITE, fW08, eL - 0.10, eR + 0.10, 12.25, 12.45, 0.0, eProj + 0.14);

    addVillaEaves(fW08, Y_VILLA_EAVES);
  }

  // NE rear walls of Ingenieurswoning: e09 (v09 -> v10, 3.49 m), e10 (v10 -> v11, 0.67 m), right half of w05-29 (v11 -> NE_VILLA_5, 5.58 m) (INFERRED)
  const fE09 = faceLR(v09, v10);
  {
    const ops: Op[] = [
      {t0: 1.05, t1: 2.45, y0: 1.40, y1: 3.30, depth: 0.22, back: GLASS},
      {t0: 1.05, t1: 2.45, y0: 4.65, y1: 7.35, depth: 0.22, back: GLASS},
      {t0: 1.05, t1: 2.45, y0: 8.40, y1: 10.95, depth: 0.22, back: GLASS},
    ];
    cutWall(acc, fE09, 0, Y_VILLA_EAVES, VBRICK, ops);
    for (const o of ops) addWindowFrame(fE09, o.t0, o.t1, o.y0, o.y1, 0.22, 2, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addPlinth(fE09, VBRICK, 1.00, [[0, fE09.L]], STONE);
    addBlueBands(fE09, [[0, 1.00], [2.50, fE09.L]], [1.55, 2.45]);
    addVillaEaves(fE09, Y_VILLA_EAVES);
  }
  const fE10 = faceLR(v10, v11);
  cutWall(acc, fE10, 0, Y_VILLA_EAVES, VBRICK, []);

  const fVillaNE = faceLR(v11, NE_VILLA_5);
  {
    const ops: Op[] = [];
    for (const t0 of [0.85, 3.20]) {
      for (const [y0, y1] of [[1.40, 3.30], [4.65, 7.35], [8.40, 10.95]] as [number, number][]) {
        ops.push({t0, t1: t0 + 1.35, y0, y1, depth: 0.22, back: GLASS});
      }
    }
    cutWall(acc, fVillaNE, 0, Y_VILLA_EAVES, VBRICK, ops);
    for (const o of ops) addWindowFrame(fVillaNE, o.t0, o.t1, o.y0, o.y1, 0.22, 2, 2, FRAME, 0.055, 0.04, STONE, STONE);
    addPlinth(fVillaNE, VBRICK, 1.00, [[0, fVillaNE.L]], STONE);
    addBlueBands(fVillaNE, [[0, 0.80], [2.25, 3.15], [4.60, fVillaNE.L]], [1.55, 2.45]);
    addVillaEaves(fVillaNE, Y_VILLA_EAVES);
  }

  // =========================================================================
  // PART 4 PITCHED / HIPPED PANTILE ROOFS (Ingenieurswoning, y = 12.60..17.25 m)
  // =========================================================================
  // Flat deck base at eaves height so there are never interior gaps under the pitched slopes
  roof(b, [[ccw([v03, v04, v05, v06, v07, v08, v09, v10, v11, NE_VILLA_5])]], Y_VILLA_EAVES - 0.12, BITUMEN);

  // Main villa hipped/pitched roof block (u in [17.92, 26.99], v in [-9.39, 5.49]) peaking at ridge (u=22.4, v=-5.5..0.5, y=17.25)
  const p3 = (p: P2, y: number): V3 => [p[0], y, p[1]];
  const R_N: V3 = p3(fromUV(22.40, -5.20), Y_VILLA_RIDGE); // north main ridge point
  const R_S: V3 = p3(fromUV(21.34, 1.20), 15.65);          // south gable ridge junction (aligned with w06-210 peak!)
  const R_SW_PEAK: V3 = p3(lerp2(v03, v04, 0.5), 15.65);   // w06-210 SW gable apex
  const R_SE_PEAK: V3 = p3(lerp2(v06, v07, 0.5), 15.20);   // w09-119 SE gable apex
  const R_SE_BACK: V3 = p3(fromUV(23.20, -1.61), 15.20);   // w09-119 cross-gable ridge junction

  // Helper to emit an upward-facing roof triangle/quad cleanly
  const roofTri = (a: V3, c: V3, d: V3) => {
    const e1x = c[0] - a[0], e1z = c[2] - a[2];
    const e2x = d[0] - a[0], e2z = d[2] - a[2];
    // y-component of cross(e1, e2) is e1z*e2x - e1x*e2z (must be > 0 for upward normal!)
    if (e1z * e2x - e1x * e2z >= 0) acc.tri(TILE, a, c, d);
    else acc.tri(TILE, a, d, c);
  };
  const roofQuad = (a: V3, c: V3, d: V3, e: V3) => {
    roofTri(a, c, d);
    roofTri(a, d, e);
  };

  // SW Gable roof slopes over w06-210 (v03..v04)
  const E_V03 = p3(v03, Y_VILLA_EAVES);
  const E_V04 = p3(v04, Y_VILLA_EAVES);
  const E_V05 = p3(v05, Y_VILLA_EAVES);
  const E_V06 = p3(v06, Y_VILLA_EAVES);
  const E_V07 = p3(v07, Y_VILLA_EAVES);
  const E_V08 = p3(v08, Y_VILLA_EAVES);
  const E_V09 = p3(v09, Y_VILLA_EAVES);
  const E_V10 = p3(v10, Y_VILLA_EAVES);
  const E_V11 = p3(v11, Y_VILLA_EAVES);
  const E_NEV = p3(NE_VILLA_5, Y_VILLA_EAVES);
  const E_W_MID = p3(fromUV(U_VILLA, 1.20), Y_VILLA_EAVES);

  // Front SW gable (left & right slopes)
  roofQuad(E_V03, E_W_MID, R_S, R_SW_PEAK);
  roofQuad(E_V04, E_V05, R_S, R_SW_PEAK);
  // Central slope rising from R_S (15.65 m) up to R_N (17.25 m)
  roofQuad(E_W_MID, E_NEV, R_N, R_S);
  // NE rear hipped slope (NE_VILLA_5 -> v11 -> v10 -> v09 up to R_N)
  roofTri(E_NEV, E_V11, R_N);
  roofQuad(E_V11, E_V10, E_V09, R_N);
  // SE slope over w08-120 (v09 -> v08 up to R_N and R_SE_BACK)
  roofQuad(E_V09, E_V08, R_SE_BACK, R_N);
  roofTri(E_V08, E_V07, R_SE_BACK);
  // SE Cross-gable over w09-119 (v06 -> v07)
  roofQuad(E_V07, R_SE_PEAK, R_SE_BACK, E_V08);
  roofQuad(E_V06, E_V05, R_S, R_SE_PEAK);
  roofTri(R_S, R_SE_BACK, R_SE_PEAK);
  roofTri(R_S, R_N, R_SE_BACK);

  // Brick chimney stack rising near the north-east villa ridge (visible in w08-120.thumb.jpg)
  const chA = fromUV(22.2, -5.8);
  const chB = fromUV(23.1, -5.8);
  const fCh = faceLR(chA, chB);
  bar(acc, VBRICK, fCh, 0.0, 0.90, 14.8, 17.85, 0.0, 0.75);
  bar(acc, STONE, fCh, -0.06, 0.96, 17.85, 18.00, -0.06, 0.81);

  acc.flush();
}
