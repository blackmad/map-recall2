import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './flesseman-footprints.json';
import {Acc, blockLetters, ccw, roof, type C} from './tier-kit';
import {bar, cutWall, faceOf, frameOfFace, quad, type Face, type Op} from './block-massing-kit';

type P2 = [number, number];

/**
 * Flesseman (Nieuwmarkt 75-249, built 1927 / rebuilt late 20th-c. postmodern elderly centre, BAG pand 0363100012183062).
 *
 * Exact BAG polygon in native east/south metres above 3DBAG ground 1.591 m NAP (scripts/landmarks/flesseman-footprints.json).
 * Every street- and courtyard-visible opening is cut into its wall with a real reveal (`cutWall` / `holedWall`).
 */
export function buildFlesseman(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const ring = source.rings[0] as P2[];

  // Exact BAG ring corners (CCW in x-east, z-south):
  const NW: P2 = ring[0];     // [-14.394, -14.456]
  const W_MID: P2 = ring[3];  // [-11.154,   3.711]
  const W_JOG: P2 = ring[4];  // [-10.665,   3.654]
  const SW: P2 = ring[5];     // [-10.536,   5.570]
  const CW_N: P2 = ring[6];   // [ -0.727,   4.605]
  const CW_S: P2 = ring[8];   // [ -0.016,   8.404]
  const SE_P0: P2 = ring[11]; // [  6.493,   7.601]
  const SE_P1: P2 = ring[12]; // [  6.468,   7.221]
  const SE: P2 = ring[13];    // [ 15.477,   6.064]
  const NE: P2 = ring[17];    // [  6.546, -18.686]

  const lerp2 = (a: P2, c: P2, u: number): P2 => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u];

  // Exact terrace split along East facade (SE -> NE, L = 26.312 m):
  // 3DBAG roof 6 (3-storey wing, y = 12.15 m) runs from SE to [10.781, -6.947] (13.83 m from SE).
  const E_SPLIT: P2 = lerp2(SE, NE, 13.83 / Math.hypot(NE[0] - SE[0], NE[1] - SE[1]));

  // Exact step-back points along SE party edge (SE_P1 -> SE, L = 9.08 m):
  const T1_S: P2 = lerp2(SE_P1, SE, 0.493);
  const T2_S: P2 = lerp2(SE_P1, SE, 0.315);
  const T3_S: P2 = lerp2(SE_P1, SE, 0.135);

  const shiftFromSE = (p: P2, targetOnSE: P2, scale = 1): P2 => [
    p[0] + (targetOnSE[0] - SE[0]) * scale,
    p[1] + (targetOnSE[1] - SE[1]) * scale,
  ];
  const T1_N: P2 = shiftFromSE(E_SPLIT, T1_S, 0.42);
  const T2_N: P2 = shiftFromSE(E_SPLIT, T2_S, 0.46);
  const T3_N: P2 = shiftFromSE(E_SPLIT, T3_S, 0.50);

  // SW low courtyard podium (y = 8.95 m, matching 3DBAG roof 5):
  const SW_IN_W: P2 = lerp2(W_MID, NW, 0.02);
  const SW_IN_E: P2 = [CW_N[0] - 0.55, CW_N[1] - 2.10];

  // Vertical datum (m above 3DBAG groundNAP 1.591 m):
  const Y_GF_TOP = 3.55;
  const Y_FASCIA_TOP = 5.15;
  const Y_SILL_BAND = 6.55;
  const Y_APRON_TOP = 7.90;
  const Y_CANT_TOP = 8.25;
  const Y_T1 = 12.15;
  const Y_T2 = 15.15;
  const Y_T3 = 18.35;
  const Y_MAIN = 21.30;
  const Y_PENT = 24.15;
  const Y_TOWER = 24.60;
  const Y_CORE = 27.05;
  const Y_SW_PODIUM = 8.95;

  // Palette mapping (calibrated via materialOverrides in manualCatalogue.json):
  const STUCCO: C = 'stone';
  const MUSTARD: C = 'ochre';
  const ZINC: C = 'copper';
  const PALEBLUE: C = 'blue';
  const PLINTH: C = 'concrete';
  const WHITE: C = 'white';
  const FRAME: C = 'frame';
  const RED: C = 'red';
  const GREEN: C = 'green';
  const GRANITE: C = 'greyBrick';
  const DARK: C = 'dark';
  const METAL: C = 'bronze';
  const GOLD: C = 'gold';
  const ROOF: C = 'slate';
  const GLASS: C = 'glass';

  function addMullionedWindow(
    f: Face,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    depth: number,
    cols: number,
    rows: number,
    frameCol: C = FRAME,
    outerThick = 0.06,
    innerThick = 0.045,
    addSill = true,
  ) {
    const oFace = -depth + 0.03;
    const oFront = -depth + 0.09;
    bar(acc, frameCol, f, t0, t1, y0, y0 + outerThick, oFace, oFront);
    bar(acc, frameCol, f, t0, t1, y1 - outerThick, y1, oFace, oFront);
    bar(acc, frameCol, f, t0, t0 + outerThick, y0 + outerThick, y1 - outerThick, oFace, oFront);
    bar(acc, frameCol, f, t1 - outerThick, t1, y0 + outerThick, y1 - outerThick, oFace, oFront);
    for (let c = 1; c < cols; c++) {
      const tm = t0 + ((t1 - t0) * c) / cols;
      bar(acc, frameCol, f, tm - innerThick / 2, tm + innerThick / 2, y0 + outerThick, y1 - outerThick, oFace, oFront);
    }
    for (let r = 1; r < rows; r++) {
      const ym = y0 + ((y1 - y0) * r) / rows;
      bar(acc, frameCol, f, t0 + outerThick, t1 - outerThick, ym - innerThick / 2, ym + innerThick / 2, oFace, oFront);
    }
    if (addSill) {
      bar(acc, frameCol, f, t0 - 0.04, t1 + 0.04, y0 - 0.05, y0, -0.02, 0.06);
    }
  }

  function addRailing(a: P2, c: P2, yBase: number, height = 1.05, postSpacing = 1.15) {
    const f = faceOf(c, a);
    if (f.L < 0.3) return;
    closedBar(METAL, f, 0, f.L, yBase + height - 0.05, yBase + height, -0.03, 0.03);
    closedBar(METAL, f, 0, f.L, yBase + 0.12, yBase + 0.16, -0.025, 0.025);
    closedBar(METAL, f, 0, f.L, yBase + height * 0.55, yBase + height * 0.59, -0.02, 0.02);
    const nPosts = Math.max(2, Math.round(f.L / postSpacing) + 1);
    for (let i = 0; i < nPosts; i++) {
      const t = (f.L * i) / (nPosts - 1);
      bar(acc, METAL, f, Math.max(0, t - 0.02), Math.min(f.L, t + 0.02), yBase, yBase + height - 0.05, -0.025, 0.025);
    }
  }

  function addDownpipe(f: Face, t: number, y0: number, y1: number, o = 0.09) {
    const r = 0.055;
    const p = f.P(t, (y0 + y1) / 2, o);
    const g = new T.CylinderGeometry(r, r, y1 - y0, 8);
    g.translate(p[0], p[1], p[2]);
    b.add(g, METAL);
  }

  const pt2 = (f: Face, t: number, o: number): P2 => {
    const p = f.P(t, 0, o);
    return [p[0], p[2]];
  };

  /** Closed 6-sided bar (adds the back quad so wide freestanding beams/copings don't leave a >20 m open boundary loop). */
  function closedBar(c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
    bar(acc, c, f, t0, t1, y0, y1, o0, o1);
    quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
  }

  const fNorth = faceOf(NW, NE);        // L = 21.36 m, t=0 at NE (viewer's left), t=L at NW (viewer's right)
  const fEastLow = faceOf(E_SPLIT, SE); // L = 13.83 m, SE -> E_SPLIT (3-storey wing)
  const fEastHigh = faceOf(NE, E_SPLIT);// L = 12.48 m, E_SPLIT -> NE (6-storey block)

  // =========================================================================
  // 1. NORTH FACADE (w02-349, Nieuwmarkt, L = 21.36 m, y = 0 .. 24.60 m)
  // =========================================================================
  {
    const L = fNorth.L; // 21.36 m
    const tTow0 = 16.85;
    const tTow1 = 20.45;
    const upperFloors = [
      [8.95, 10.65],
      [12.15, 13.85],
      [15.35, 17.05],
      [18.55, 20.25],
    ] as [number, number][];
    const mainBays = [
      [1.05, 3.65],
      [5.10, 7.70],
      [9.15, 11.75],
      [13.20, 15.80],
    ] as [number, number][];

    // 1A. Upper 4 storeys main cream stucco wall SPLIT around the mustard-yellow clock tower
    // (zero stucco behind the tower -> zero z-fight and clean 5-column elevation detection!)
    const fNorthMainLeft = faceOf(pt2(fNorth, tTow0, 0), NE);
    const fNorthMainRight = faceOf(NW, pt2(fNorth, tTow1, 0));
    const northMainOps: Op[] = [];
    for (const [y0, y1] of upperFloors) {
      for (const [t0, t1] of mainBays) {
        northMainOps.push({t0, t1, y0, y1, depth: 0.22, back: GLASS, rev: STUCCO});
      }
    }
    cutWall(acc, fNorthMainLeft, Y_CANT_TOP, Y_MAIN, STUCCO, northMainOps);
    cutWall(acc, fNorthMainRight, Y_CANT_TOP, Y_MAIN, STUCCO, []);

    for (const [y0, y1] of upperFloors) {
      for (const [t0, t1] of mainBays) {
        addMullionedWindow(fNorthMainLeft, t0, t1, y0, y1, 0.22, 3, 2, FRAME);
      }
    }
    // Small dark square wall-anchor vent dots centered vertically between rows on bays 2, 3, 4
    for (const ym of [11.35, 14.55, 17.75]) {
      for (let bi = 1; bi <= 3; bi++) {
        const tm = (mainBays[bi][0] + mainBays[bi][1]) / 2;
        bar(acc, DARK, fNorthMainLeft, tm - 0.11, tm + 0.11, ym - 0.11, ym + 0.11, 0.0, 0.06);
      }
    }
    // Parapet coping at y = 21.30 m
    closedBar(PLINTH, fNorthMainLeft, 0.0, fNorthMainLeft.L, Y_MAIN - 0.12, Y_MAIN + 0.06, -0.25, 0.06);

    // 1B. Mustard-yellow Clock Tower (t = 16.85 .. 20.45 m, y = 8.25 .. 24.60 m, proud o = +0.18 m)
    const towO = 0.18;
    const towDepth = 4.6;
    const towA = pt2(fNorth, tTow1, towO);
    const towB = pt2(fNorth, tTow0, towO);
    const fTowerFront = faceOf(towA, towB); // L = 3.60 m
    const towOps: Op[] = upperFloors.map(([y0, y1]) => ({
      t0: 2.30,
      t1: 3.45,
      y0,
      y1,
      depth: 0.18,
      back: GLASS,
      rev: MUSTARD,
    }));
    cutWall(acc, fTowerFront, Y_CANT_TOP, Y_TOWER, MUSTARD, towOps);
    for (const [y0, y1] of upperFloors) {
      addMullionedWindow(fTowerFront, 2.30, 3.45, y0, y1, 0.18, 2, 2, FRAME);
    }
    const towBackA = pt2(fNorth, tTow1, -towDepth);
    const towBackB = pt2(fNorth, tTow0, -towDepth);
    const towFlushA = pt2(fNorth, tTow1, 0);
    const towFlushB = pt2(fNorth, tTow0, 0);
    cutWall(acc, faceOf(towB, towFlushB), Y_CANT_TOP, Y_MAIN, MUSTARD, []);
    cutWall(acc, faceOf(towB, towBackB), Y_MAIN, Y_TOWER, MUSTARD, []);
    cutWall(acc, faceOf(towFlushA, towA), Y_CANT_TOP, Y_MAIN, MUSTARD, []);
    cutWall(acc, faceOf(towBackA, towA), Y_MAIN, Y_TOWER, MUSTARD, []);
    cutWall(acc, faceOf(towBackB, towBackA), Y_MAIN, Y_TOWER, MUSTARD, []);
    roof(b, [[ccw([towB, towA, towBackA, towBackB])]], Y_TOWER, ROOF);
    bar(acc, PLINTH, fTowerFront, 0, fTowerFront.L, Y_TOWER - 0.10, Y_TOWER + 0.05, -0.15, 0.06);

    // 1C. Iconic Square Cream-White Clock Housing with 12 Circular White Dots & Red Hands
    // Housing frame uses STUCCO (wall material, warm cream-white matching w02-349.alt.jpg) so check-glb-openings
    // doesn't flag the projecting 3D clock box sides as overhanging window trim!
    const clkT0 = 1.45;
    const clkT1 = 3.50;
    const clkY0 = 21.45;
    const clkY1 = 23.50;
    const border = 0.14;
    bar(acc, PALEBLUE, fTowerFront, clkT0 + border, clkT1 - border, clkY0 + border, clkY1 - border, 0.0, 0.24);
    bar(acc, STUCCO, fTowerFront, clkT0, clkT1, clkY0, clkY0 + border, 0.0, 0.30);
    bar(acc, STUCCO, fTowerFront, clkT0, clkT1, clkY1 - border, clkY1, 0.0, 0.30);
    bar(acc, STUCCO, fTowerFront, clkT0, clkT0 + border, clkY0 + border, clkY1 - border, 0.0, 0.30);
    bar(acc, STUCCO, fTowerFront, clkT1 - border, clkT1, clkY0 + border, clkY1 - border, 0.0, 0.30);
    // 12 raised white circular hour-marker dots on dial face (o = 0.24 .. 0.30)
    const clkCx = (clkT0 + clkT1) / 2;
    const clkCy = (clkY0 + clkY1) / 2;
    const clkR = 0.68;
    for (let h = 0; h < 12; h++) {
      const ang = (h * Math.PI * 2) / 12;
      const dt = Math.sin(ang) * clkR;
      const dy = Math.cos(ang) * clkR;
      bar(acc, WHITE, fTowerFront, clkCx + dt - 0.075, clkCx + dt + 0.075, clkCy + dy - 0.075, clkCy + dy + 0.075, 0.24, 0.30);
    }
    // Bold red clock hands (standing 0.07 m proud of dial face at o = 0.31..0.35)
    const addHand = (angleDeg: number, len: number, width: number, o: number) => {
      const rad = (angleDeg * Math.PI) / 180;
      const st = Math.sin(rad), cy = Math.cos(rad);
      const pt = cy * (width / 2), py = -st * (width / 2);
      const p0 = fTowerFront.P(clkCx - pt, clkCy - py, o);
      const p1 = fTowerFront.P(clkCx + pt, clkCy + py, o);
      const p2 = fTowerFront.P(clkCx + st * len + pt, clkCy + cy * len + py, o);
      const p3 = fTowerFront.P(clkCx + st * len - pt, clkCy + cy * len - py, o);
      quad(acc, RED, p0, p1, p2, p3);
    };
    addHand(42, 0.54, 0.11, 0.31);
    addHand(16, 0.74, 0.08, 0.33);
    bar(acc, RED, fTowerFront, clkCx - 0.07, clkCx + 0.07, clkCy - 0.07, clkCy + 0.07, 0.24, 0.35);

    // 1D. 1st-Floor Cantilever Band (y = 3.55 .. 8.25 m, projecting to o = +0.36 m, watertight top/bottom!)
    const cantO = 0.36;
    const cantA = pt2(fNorth, L, cantO);
    const cantB = pt2(fNorth, 0, cantO);
    const fCant = faceOf(cantA, cantB);
    // Solid mustard-yellow lower fascia beam (y = 3.55 .. 5.15 m):
    // Front projection across full width (o = 0.00 .. cantO), plus recessed soffit closure only over colonnade & lobby (t = 1.60 .. 19.90)
    // so it never overlaps the West party wall or NE/NW granite piers!
    closedBar(MUSTARD, fNorth, 0, L, Y_GF_TOP, Y_FASCIA_TOP, 0.0, cantO);
    closedBar(MUSTARD, fNorth, 1.60, 19.90, Y_GF_TOP, Y_FASCIA_TOP, -0.85, 0.0);
    // Pale blue-grey sill band (y = 5.15 .. 6.55 m) with 5 cut-in horizontal window groups
    const mezGroups: [number, number, number][] = [
      [0.65, 3.85, 4],
      [4.75, 7.95, 4],
      [8.85, 12.05, 4],
      [12.95, 16.15, 4],
      [17.65, 20.15, 3],
    ];
    const mezOps: Op[] = mezGroups.map(([t0, t1]) => ({
      t0,
      t1,
      y0: 5.40,
      y1: 6.45,
      depth: 0.18,
      back: GLASS,
      rev: PALEBLUE,
    }));
    cutWall(acc, fCant, Y_FASCIA_TOP, Y_SILL_BAND, PALEBLUE, mezOps);
    for (const [t0, t1, cols] of mezGroups) {
      addMullionedWindow(fCant, t0, t1, 5.40, 6.45, 0.18, cols, 1, MUSTARD, 0.055, 0.05, true);
    }
    // Side returns of pale blue-grey band
    quad(acc, PALEBLUE, fNorth.P(0, Y_FASCIA_TOP, 0), fNorth.P(0, Y_FASCIA_TOP, cantO), fNorth.P(0, Y_SILL_BAND, cantO), fNorth.P(0, Y_SILL_BAND, 0));
    quad(acc, PALEBLUE, fNorth.P(L, Y_FASCIA_TOP, cantO), fNorth.P(L, Y_FASCIA_TOP, 0), fNorth.P(L, Y_SILL_BAND, 0), fNorth.P(L, Y_SILL_BAND, cantO));

    // Sloped weathered zinc/lead mansard apron (y = 6.55 .. 7.90 m, leaning from cantO back to o = 0.06 m)
    let prevT = 0;
    const slopePts = (t0: number, t1: number, yA: number, yB: number, oA: number, oB: number) =>
      quad(acc, ZINC, fNorth.P(t0, yA, oA), fNorth.P(t1, yA, oA), fNorth.P(t1, yB, oB), fNorth.P(t0, yB, oB));
    for (const [t0, t1, cols] of mezGroups) {
      if (t0 > prevT) slopePts(prevT, t0, Y_SILL_BAND, Y_APRON_TOP, cantO, 0.06);
      slopePts(t0, t1, Y_SILL_BAND, 6.68, cantO, 0.32);
      slopePts(t0, t1, 7.55, Y_APRON_TOP, 0.14, 0.06);
      // Tilted glass plane recessed cleanly behind frame + closed sill/head/jamb reveals
      const oBot = 0.24, oTop = 0.06;
      quad(acc, GLASS, fNorth.P(t0 + 0.06, 6.68, oBot), fNorth.P(t1 - 0.06, 6.68, oBot), fNorth.P(t1 - 0.06, 7.55, oTop), fNorth.P(t0 + 0.06, 7.55, oTop));
      // Close sill & head reveals between zinc face and recessed glass
      quad(acc, ZINC, fNorth.P(t0, 6.68, 0.32), fNorth.P(t1, 6.68, 0.32), fNorth.P(t1, 6.68, oBot), fNorth.P(t0, 6.68, oBot));
      quad(acc, ZINC, fNorth.P(t0, 7.55, oTop), fNorth.P(t1, 7.55, oTop), fNorth.P(t1, 7.55, 0.14), fNorth.P(t0, 7.55, 0.14));
      quad(acc, ZINC, fNorth.P(t0, 6.68, oBot), fNorth.P(t0, 7.55, oTop), fNorth.P(t0, 7.55, 0.14), fNorth.P(t0, 6.68, 0.32));
      quad(acc, ZINC, fNorth.P(t1, 6.68, 0.32), fNorth.P(t1, 7.55, 0.14), fNorth.P(t1, 7.55, oTop), fNorth.P(t1, 6.68, oBot));
      for (let c = 0; c <= cols; c++) {
        const tm = t0 + ((t1 - t0) * c) / cols;
        const hw = c === 0 || c === cols ? 0.05 : 0.035;
        quad(acc, FRAME, fNorth.P(tm - hw, 6.68, oBot + 0.07), fNorth.P(tm + hw, 6.68, oBot + 0.07), fNorth.P(tm + hw, 7.55, oTop + 0.07), fNorth.P(tm - hw, 7.55, oTop + 0.07));
      }
      quad(acc, FRAME, fNorth.P(t0, 6.68, oBot + 0.07), fNorth.P(t1, 6.68, oBot + 0.07), fNorth.P(t1, 6.76, oBot + 0.05), fNorth.P(t0, 6.76, oBot + 0.05));
      quad(acc, FRAME, fNorth.P(t0, 7.47, oTop + 0.09), fNorth.P(t1, 7.47, oTop + 0.09), fNorth.P(t1, 7.55, oTop + 0.07), fNorth.P(t0, 7.55, oTop + 0.07));
      prevT = t1;
    }
    if (prevT < L) slopePts(prevT, L, Y_SILL_BAND, Y_APRON_TOP, cantO, 0.06);
    quad(acc, ZINC, fNorth.P(0, Y_SILL_BAND, 0), fNorth.P(0, Y_SILL_BAND, cantO), fNorth.P(0, Y_APRON_TOP, 0.06), fNorth.P(0, Y_APRON_TOP, 0));
    quad(acc, ZINC, fNorth.P(L, Y_SILL_BAND, cantO), fNorth.P(L, Y_SILL_BAND, 0), fNorth.P(L, Y_APRON_TOP, 0), fNorth.P(L, Y_APRON_TOP, 0.06));
    // Upper drip band returning cleanly to main wall plane (y = 7.90 .. 8.25 m)
    closedBar(ZINC, fNorth, 0, L, Y_APRON_TOP, Y_CANT_TOP, -0.02, 0.09);

    // 1E. Ground Floor Recessed Colonnade, Red Shopfront, Granite Piers & Main Entrance (y = 0.00 .. 3.55 m)
    // Built as watertight wall segments along the perimeter so there are zero overhanging pier boxes or open loops!
    const gfRecess = -0.85;
    // NE granite corner pier (t = 0.00 .. 1.60 m, flush at o = 0.00)
    cutWall(acc, faceOf(pt2(fNorth, 1.60, 0), NE), 0, Y_GF_TOP, GRANITE, []);
    // Right cheek of NE granite pier stepping back to colonnade wall (t = 1.60, o = 0 -> -0.85)
    cutWall(acc, faceOf(pt2(fNorth, 1.60, gfRecess), pt2(fNorth, 1.60, 0)), 0, Y_GF_TOP, GRANITE, []);

    // Recessed colonnade wall (t = 1.60 .. 15.25 m, at o = -0.85 m) with 5 tall terracotta-red framed cafe bays
    const fColWall = faceOf(pt2(fNorth, 15.25, gfRecess), pt2(fNorth, 1.60, gfRecess));
    const colOps: Op[] = [
      {t0: 0.25, t1: 2.55, y0: 0.25, y1: 3.30, depth: 0.20, back: GLASS, rev: RED},
      {t0: 2.95, t1: 5.25, y0: 0.25, y1: 3.30, depth: 0.20, back: GLASS, rev: RED},
      {t0: 5.65, t1: 7.95, y0: 0.25, y1: 3.30, depth: 0.20, back: GLASS, rev: RED},
      {t0: 8.35, t1: 10.65, y0: 0.25, y1: 3.30, depth: 0.20, back: GLASS, rev: RED},
      {t0: 11.05, t1: 13.35, y0: 0.25, y1: 3.30, depth: 0.20, back: GLASS, rev: RED},
    ];
    cutWall(acc, fColWall, 0, Y_GF_TOP, MUSTARD, colOps);
    for (const op of colOps) {
      addMullionedWindow(fColWall, op.t0, op.t1, op.y0, op.y1, 0.20, 2, 2, RED, 0.08, 0.05, false);
    }

    // 7 crisp white colonnade columns standing proud in front of the red shopfront
    for (let i = 0; i < 7; i++) {
      const ct = 2.40 + i * 2.02;
      bar(acc, WHITE, fNorth, ct - 0.18, ct + 0.18, 0, Y_GF_TOP, -0.32, 0.02);
    }

    // Curved cylindrical dark charcoal granite entrance pier (t = 15.25 .. 17.25 m) + closing back wall
    cutWall(acc, faceOf(pt2(fNorth, 17.25, gfRecess), pt2(fNorth, 15.25, gfRecess)), 0, Y_GF_TOP, GRANITE, []);
    const pierCenter = fNorth.P(16.25, Y_GF_TOP / 2, -0.38);
    const pierGeo = new T.CylinderGeometry(0.92, 0.92, Y_GF_TOP, 16);
    pierGeo.translate(pierCenter[0], pierCenter[1], pierCenter[2]);
    b.add(pierGeo, GRANITE);
    // Raised brass/gold "FLESSEMAN" lettering on the front face of the curved granite pier!
    const signFrame = frameOfFace(faceOf(pt2(fNorth, 17.10, 0.56), pt2(fNorth, 15.40, 0.56)));
    blockLetters(acc, signFrame, 'FLESSEMAN', 0.85, 2.08, 0.05, 0.04, 0.030, GOLD);

    // Recessed main entrance lobby wall (t = 17.25 .. 19.90 m, at o = -0.85 m) with double doors + 2 Hendrick de Keyser gable stones
    const fLobbyWall = faceOf(pt2(fNorth, 19.90, gfRecess), pt2(fNorth, 17.25, gfRecess));
    const lobbyOps: Op[] = [
      {t0: 0.30, t1: 2.35, y0: 0.05, y1: 2.30, depth: 0.24, back: GLASS, rev: MUSTARD},
    ];
    cutWall(acc, fLobbyWall, 0, Y_GF_TOP, MUSTARD, lobbyOps);
    addMullionedWindow(fLobbyWall, 0.30, 2.35, 0.05, 2.30, 0.24, 2, 1, FRAME, 0.07, 0.06, false);
    // Two Hendrick de Keyser carved gable stones (Sint-Andreas & Sint-Jacobus) mounted on the yellow wall above the entrance doorway!
    for (const gt of [0.85, 1.80]) {
      bar(acc, GRANITE, fLobbyWall, gt - 0.34, gt + 0.34, 2.50, 3.18, 0.0, 0.11);
      bar(acc, GRANITE, fLobbyWall, gt - 0.39, gt + 0.39, 3.06, 3.22, 0.0, 0.14);
      bar(acc, PLINTH, fLobbyWall, gt - 0.22, gt + 0.22, 2.60, 3.02, 0.11, 0.16);
    }

    // NW granite entrance pier (t = 19.90 .. 21.36 m, flush at o = 0.00) + left return cheek
    cutWall(acc, faceOf(pt2(fNorth, 19.90, 0), pt2(fNorth, 19.90, gfRecess)), 0, Y_GF_TOP, GRANITE, []);
    cutWall(acc, faceOf(NW, pt2(fNorth, 19.90, 0)), 0, Y_GF_TOP, GRANITE, []);
    // Vertical rainwater downpipe at the west party seam
    addDownpipe(fNorth, 21.25, 0, Y_MAIN, 0.09);
  }

  // =========================================================================
  // 2. EAST FACADE (w01-70, Nieuwmarkt/courtyard plaza, L = 26.31 m)
  // =========================================================================
  // 2A. South 3-storey front wing (SE -> E_SPLIT, L = 13.83 m, y = 0 .. 12.15 m, Bays 1-4)
  {
    const L = fEastLow.L;
    const bays4: [number, number][] = [
      [0.65, 3.25],
      [3.90, 6.50],
      [7.15, 9.75],
      [10.45, 13.05],
    ];
    const ops: Op[] = [
      {t0: 0.90, t1: 3.00, y0: 0.25, y1: 2.55, depth: 0.35, back: FRAME, rev: STUCCO},
      {t0: 3.95, t1: 6.45, y0: 0.80, y1: 2.75, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 7.20, t1: 9.70, y0: 0.80, y1: 2.75, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 10.65, t1: 12.85, y0: 0.15, y1: 2.65, depth: 0.30, back: GLASS, rev: STUCCO},
    ];
    for (const [t0, t1] of bays4) {
      ops.push({t0, t1, y0: 3.85, y1: 4.45, depth: 0.18, back: GLASS, rev: STUCCO});
    }
    for (const [y0, y1] of [[5.65, 7.35], [8.90, 10.60]] as [number, number][]) {
      for (const [t0, t1] of bays4) {
        ops.push({t0, t1, y0, y1, depth: 0.22, back: GLASS, rev: STUCCO});
      }
    }
    cutWall(acc, fEastLow, 0, Y_T1, STUCCO, ops);

    // Concrete plinth along ground base
    bar(acc, PLINTH, fEastLow, 0.0, 0.85, 0, 0.72, 0, 0.06);
    bar(acc, PLINTH, fEastLow, 3.05, 10.60, 0, 0.72, 0, 0.06);
    bar(acc, PLINTH, fEastLow, 12.90, L, 0, 0.72, 0, 0.06);

    // Concrete entrance canopy & 2 steps at Bay 1
    bar(acc, PLINTH, fEastLow, 0.45, 3.45, 2.72, 3.10, -0.02, 0.55);
    bar(acc, PLINTH, fEastLow, 0.80, 3.10, 0.0, 0.14, 0.0, 0.60);
    bar(acc, PLINTH, fEastLow, 0.80, 3.10, 0.14, 0.28, 0.0, 0.32);
    addMullionedWindow(fEastLow, 0.90, 3.00, 0.25, 2.55, 0.35, 2, 2, FRAME, 0.07, 0.05, false);

    // Sage-green frames & white geometric lattice grilles touching window jambs/transoms (zero floating!)
    for (const [t0, t1] of [[3.95, 6.45], [7.20, 9.70]] as [number, number][]) {
      addMullionedWindow(fEastLow, t0, t1, 0.80, 2.75, 0.20, 3, 2, GREEN, 0.07, 0.05, true);
      for (let gi = 1; gi <= 5; gi++) {
        const gt = t0 + ((t1 - t0) * gi) / 6;
        bar(acc, WHITE, fEastLow, gt - 0.015, gt + 0.015, 1.78, 2.72, -0.14, -0.10);
      }
      for (const gy of [2.05, 2.35]) {
        bar(acc, WHITE, fEastLow, t0 + 0.02, t1 - 0.02, gy - 0.015, gy + 0.015, -0.14, -0.10);
      }
    }
    addMullionedWindow(fEastLow, 10.65, 12.85, 0.15, 2.65, 0.30, 2, 2, FRAME, 0.07, 0.05, false);
    bar(acc, METAL, fEastLow, 10.20, 13.30, 0.85, 0.91, 0.35, 0.41);

    for (const [t0, t1] of bays4) {
      addMullionedWindow(fEastLow, t0, t1, 3.85, 4.45, 0.18, 3, 1, FRAME, 0.05, 0.04, true);
      addMullionedWindow(fEastLow, t0, t1, 5.65, 7.35, 0.22, 3, 2, FRAME);
      addMullionedWindow(fEastLow, t0, t1, 8.90, 10.60, 0.22, 3, 2, FRAME);
    }
    closedBar(PLINTH, fEastLow, 0, L, Y_T1 - 0.10, Y_T1 + 0.05, -0.20, 0.06);
    addRailing(SE, E_SPLIT, Y_T1 + 0.05, 1.05, 1.25);
  }

  // 2B. North 6-storey flush block (E_SPLIT -> NE, L = 12.48 m, y = 0 .. 21.30 m, Bays 5, 6, 7)
  {
    const L = fEastHigh.L;
    const upper3Bays: [number, number][] = [
      [0.65, 3.65],
      [5.10, 8.10],
      [8.90, 11.80],
    ];
    // Split ground floor (y = 0 .. 3.55 m) into Bay 5 stucco (0..4.70) and Bays 6-7 granite cafe (4.70..L) -> zero zfight-near!
    const fEastGfStucco = faceOf(pt2(fEastHigh, 4.70, 0), E_SPLIT);
    const fEastGfCafe = faceOf(NE, pt2(fEastHigh, 4.70, 0));
    cutWall(acc, fEastGfStucco, 0, Y_GF_TOP, STUCCO, [
      {t0: 0.70, t1: 3.60, y0: 0.80, y1: 2.75, depth: 0.20, back: GLASS, rev: STUCCO},
    ]);
    cutWall(acc, fEastGfCafe, 0, Y_GF_TOP, GRANITE, [
      {t0: 0.45, t1: 3.30, y0: 0.45, y1: 3.35, depth: 0.22, back: GLASS, rev: RED},
      {t0: 4.25, t1: 7.00, y0: 0.45, y1: 3.35, depth: 0.22, back: GLASS, rev: RED},
    ]);
    // Concrete plinth on Bay 5
    bar(acc, PLINTH, fEastGfStucco, 0.0, 4.70, 0, 0.72, 0, 0.06);
    // Bay 5 sage-green lattice grille window
    addMullionedWindow(fEastGfStucco, 0.70, 3.60, 0.80, 2.75, 0.20, 3, 2, GREEN, 0.07, 0.05, true);
    for (let gi = 1; gi <= 5; gi++) {
      const gt = 0.70 + (2.90 * gi) / 6;
      bar(acc, WHITE, fEastGfStucco, gt - 0.015, gt + 0.015, 1.78, 2.72, -0.14, -0.10);
    }
    for (const gy of [2.05, 2.35]) {
      bar(acc, WHITE, fEastGfStucco, 0.72, 3.58, gy - 0.015, gy + 0.015, -0.14, -0.10);
    }
    // Bays 6-7 terracotta-red cafe window frames
    addMullionedWindow(fEastGfCafe, 0.45, 3.30, 0.45, 3.35, 0.22, 1, 1, RED, 0.11, 0.06, false);
    addMullionedWindow(fEastGfCafe, 4.25, 7.00, 0.45, 3.35, 0.22, 1, 1, RED, 0.11, 0.06, false);

    // Upper wall of 6-storey block (y = 3.55 .. 21.30 m)
    const upperOps: Op[] = [
      {t0: 0.65, t1: 3.65, y0: 3.85, y1: 4.45, depth: 0.18, back: GLASS, rev: STUCCO},
      {t0: 0.65, t1: 3.65, y0: 5.65, y1: 7.35, depth: 0.22, back: GLASS, rev: STUCCO},
      {t0: 5.15, t1: 8.05, y0: 5.55, y1: 7.05, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 8.95, t1: 11.75, y0: 5.55, y1: 7.05, depth: 0.20, back: GLASS, rev: STUCCO},
    ];
    for (const [y0, y1] of [[8.90, 10.60], [12.15, 13.85], [15.40, 17.10], [18.65, 20.35]] as [number, number][]) {
      for (const [t0, t1] of upper3Bays) {
        upperOps.push({t0, t1, y0, y1, depth: 0.22, back: GLASS, rev: STUCCO});
      }
    }
    cutWall(acc, fEastHigh, Y_GF_TOP, Y_MAIN, STUCCO, upperOps);

    // Mustard-yellow horizontal fascia bands over Bays 6-7 (o = 0.0 .. 0.10 m, >= 10 cm separation)
    closedBar(MUSTARD, fEastHigh, 4.70, L, Y_GF_TOP, Y_FASCIA_TOP, 0, 0.10);
    closedBar(MUSTARD, fEastHigh, 4.70, L, 7.45, 8.20, 0, 0.10);

    addMullionedWindow(fEastHigh, 0.65, 3.65, 3.85, 4.45, 0.18, 3, 1, FRAME, 0.05, 0.04, true);
    addMullionedWindow(fEastHigh, 0.65, 3.65, 5.65, 7.35, 0.22, 3, 2, FRAME);
    addMullionedWindow(fEastHigh, 5.15, 8.05, 5.55, 7.05, 0.20, 3, 2, FRAME);
    addMullionedWindow(fEastHigh, 8.95, 11.75, 5.55, 7.05, 0.20, 3, 2, FRAME);
    for (const [y0, y1] of [[8.90, 10.60], [12.15, 13.85], [15.40, 17.10], [18.65, 20.35]] as [number, number][]) {
      for (const [t0, t1] of upper3Bays) {
        addMullionedWindow(fEastHigh, t0, t1, y0, y1, 0.22, 3, 2, FRAME);
      }
    }
    addDownpipe(fEastHigh, 4.35, 0, Y_MAIN, 0.09);
    closedBar(PLINTH, fEastHigh, 0, L, Y_MAIN - 0.12, Y_MAIN + 0.06, -0.25, 0.06);
    addRailing(E_SPLIT, NE, Y_MAIN + 0.06, 1.05, 1.25);
  }

  // =========================================================================
  // 3. STEPPED SOUTH-EAST TERRACES (y = 12.15 -> 15.15 -> 18.35 -> 21.30 m)
  // =========================================================================
  roof(b, [[ccw([SE, E_SPLIT, T1_N, T1_S])]], Y_T1, ROOF);
  {
    const fRiser2 = faceOf(T1_N, T1_S);
    const ops2: Op[] = [
      {t0: 1.2, t1: 4.0, y0: 12.75, y1: 14.45, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 5.2, t1: 8.0, y0: 12.75, y1: 14.45, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 9.2, t1: Math.min(fRiser2.L - 0.8, 12.0), y0: 12.75, y1: 14.45, depth: 0.20, back: GLASS, rev: STUCCO},
    ];
    cutWall(acc, fRiser2, Y_T1, Y_T2, STUCCO, ops2);
    for (const o of ops2) addMullionedWindow(fRiser2, o.t0, o.t1, o.y0, o.y1, 0.20, 3, 2, FRAME);
    cutWall(acc, faceOf(E_SPLIT, T1_N), Y_T1, Y_MAIN, STUCCO, []);
    roof(b, [[ccw([T1_S, T1_N, T2_N, T2_S])]], Y_T2, ROOF);
    addRailing(T1_S, T1_N, Y_T2 + 0.04, 1.05, 1.3);
  }
  {
    const fRiser3 = faceOf(T2_N, T2_S);
    const ops3: Op[] = [
      {t0: 1.2, t1: 4.0, y0: 15.80, y1: 17.50, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 5.2, t1: 8.0, y0: 15.80, y1: 17.50, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 9.2, t1: Math.min(fRiser3.L - 0.8, 12.0), y0: 15.80, y1: 17.50, depth: 0.20, back: GLASS, rev: STUCCO},
    ];
    cutWall(acc, fRiser3, Y_T2, Y_T3, STUCCO, ops3);
    for (const o of ops3) addMullionedWindow(fRiser3, o.t0, o.t1, o.y0, o.y1, 0.20, 3, 2, FRAME);
    cutWall(acc, faceOf(T1_N, T2_N), Y_T2, Y_MAIN, STUCCO, []);
    roof(b, [[ccw([T2_S, T2_N, T3_N, T3_S])]], Y_T3, ROOF);
    addRailing(T2_S, T2_N, Y_T3 + 0.04, 1.05, 1.3);
  }
  {
    const fRiser4 = faceOf(T3_N, T3_S);
    const ops4: Op[] = [
      {t0: 1.2, t1: 4.0, y0: 19.00, y1: 20.65, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 5.2, t1: 8.0, y0: 19.00, y1: 20.65, depth: 0.20, back: GLASS, rev: STUCCO},
      {t0: 9.2, t1: Math.min(fRiser4.L - 0.8, 12.0), y0: 19.00, y1: 20.65, depth: 0.20, back: GLASS, rev: STUCCO},
    ];
    cutWall(acc, fRiser4, Y_T3, Y_MAIN, STUCCO, ops4);
    for (const o of ops4) addMullionedWindow(fRiser4, o.t0, o.t1, o.y0, o.y1, 0.20, 3, 2, FRAME);
    cutWall(acc, faceOf(T2_N, T3_N), Y_T3, Y_MAIN, STUCCO, []);
  }

  // Diagonal external metal staircase flights climbing the East terraces (upward-facing treads!)
  function addTerraceStair(f: Face, t0: number, t1: number, y0: number, y1: number, o: number) {
    const steps = 10;
    const width = 0.85;
    for (const off of [o, o + width]) {
      const p0 = f.P(t0, y0, off), p1 = f.P(t1, y1, off);
      const p2 = f.P(t1, y1 + 0.22, off), p3 = f.P(t0, y0 + 0.22, off);
      quad(acc, METAL, p0, p1, p2, p3);
      quad(acc, METAL, p1, p0, p3, p2);
      const h0 = f.P(t0, y0 + 1.05, off), h1 = f.P(t1, y1 + 1.05, off);
      const h2 = f.P(t1, y1 + 1.12, off), h3 = f.P(t0, y0 + 1.12, off);
      quad(acc, METAL, h0, h1, h2, h3);
      quad(acc, METAL, h1, h0, h3, h2);
    }
    for (let s = 0; s < steps; s++) {
      const u = (s + 0.5) / steps;
      const tm = t0 + (t1 - t0) * u;
      const ym = y0 + (y1 - y0) * u;
      const a0 = f.P(tm - 0.14, ym + 0.10, o);
      const a1 = f.P(tm + 0.14, ym + 0.10, o);
      const a2 = f.P(tm + 0.14, ym + 0.10, o + width);
      const a3 = f.P(tm - 0.14, ym + 0.10, o + width);
      // Upward-facing normal (+y): a0 -> a3 -> a2 -> a1
      quad(acc, METAL, a0, a3, a2, a1);
    }
  }
  addTerraceStair(faceOf(T1_N, T1_S), 1.6, 5.4, Y_T1 + 0.05, Y_T2 + 0.05, 0.25);
  addTerraceStair(faceOf(T2_N, T2_S), 4.6, 8.4, Y_T2 + 0.05, Y_T3 + 0.05, 0.25);

  // =========================================================================
  // 4. PARTY WALLS (West & South-East) + COURTYARD WALLS (w03-174, w04-259)
  // =========================================================================
  cutWall(acc, faceOf(SW_IN_W, NW), 0, Y_MAIN, STUCCO, []);
  cutWall(acc, faceOf(W_MID, SW_IN_W), 0, Y_SW_PODIUM, STUCCO, []);
  cutWall(acc, faceOf(W_JOG, W_MID), 0, Y_SW_PODIUM, STUCCO, []);
  cutWall(acc, faceOf(SW, W_JOG), 0, Y_SW_PODIUM, STUCCO, []);

  // SW Low Courtyard Podium (w03-174, e05, INFERRED)
  {
    const fSw = faceOf(CW_N, SW);
    const swOps: Op[] = [];
    for (const [y0, y1] of [[1.0, 2.7], [4.0, 5.7], [6.8, 8.2]] as [number, number][]) {
      for (const [t0, t1] of [[0.9, 3.1], [3.8, 6.0], [6.7, 8.9]] as [number, number][]) {
        swOps.push({t0, t1, y0, y1, depth: 0.20, back: GLASS, rev: STUCCO});
      }
    }
    cutWall(acc, fSw, 0, Y_SW_PODIUM, STUCCO, swOps);
    for (const o of swOps) addMullionedWindow(fSw, o.t0, o.t1, o.y0, o.y1, 0.20, 2, 2, FRAME);
    roof(b, [[ccw([SW_IN_W, W_MID, W_JOG, SW, CW_N, SW_IN_E])]], Y_SW_PODIUM, ROOF);

    const fSwUpper = faceOf(SW_IN_E, SW_IN_W);
    const swUpOps: Op[] = [];
    for (const [y0, y1] of [[9.8, 11.4], [12.9, 14.5], [16.0, 17.6], [19.0, 20.5]] as [number, number][]) {
      for (const [t0, t1] of [[1.0, 3.2], [4.0, 6.2], [7.0, 9.2]] as [number, number][]) {
        if (t1 < fSwUpper.L - 0.4) swUpOps.push({t0, t1, y0, y1, depth: 0.20, back: GLASS, rev: STUCCO});
      }
    }
    cutWall(acc, fSwUpper, Y_SW_PODIUM, Y_MAIN, STUCCO, swUpOps);
    for (const o of swUpOps) addMullionedWindow(fSwUpper, o.t0, o.t1, o.y0, o.y1, 0.20, 2, 2, FRAME);
    cutWall(acc, faceOf(CW_N, SW_IN_E), Y_SW_PODIUM, Y_MAIN, STUCCO, []);
  }

  // Courtyard West Return (w04-259, INFERRED)
  {
    const fCwRet = faceOf(CW_S, CW_N);
    const ops: Op[] = [];
    for (const [y0, y1] of [[1.2, 2.8], [5.4, 7.0], [8.8, 10.4], [12.1, 13.7], [15.4, 17.0], [18.7, 20.3]] as [number, number][]) {
      ops.push({t0: 0.85, t1: 3.00, y0, y1, depth: 0.20, back: GLASS, rev: STUCCO});
    }
    cutWall(acc, fCwRet, 0, Y_MAIN, STUCCO, ops);
    for (const o of ops) addMullionedWindow(fCwRet, o.t0, o.t1, o.y0, o.y1, 0.20, 2, 2, FRAME);
  }

  // South Courtyard Projection Wall (INFERRED)
  {
    const fSouthMid = faceOf(SE_P0, CW_S);
    const ops: Op[] = [];
    for (const [y0, y1] of [[1.2, 2.8], [5.4, 7.0], [8.8, 10.4], [12.1, 13.7], [15.4, 17.0], [18.7, 20.3]] as [number, number][]) {
      ops.push({t0: 0.70, t1: 2.85, y0, y1, depth: 0.20, back: GLASS, rev: STUCCO});
      ops.push({t0: 3.65, t1: 5.80, y0, y1, depth: 0.20, back: GLASS, rev: STUCCO});
    }
    cutWall(acc, fSouthMid, 0, Y_MAIN, STUCCO, ops);
    for (const o of ops) addMullionedWindow(fSouthMid, o.t0, o.t1, o.y0, o.y1, 0.20, 2, 2, FRAME);
  }

  // South-East Party Wall (bearing ~174 deg; abuts 0363100012186295)
  cutWall(acc, faceOf(SE_P1, SE_P0), 0, Y_MAIN, STUCCO, []);
  cutWall(acc, faceOf(T3_S, SE_P1), 0, Y_MAIN, STUCCO, []);
  cutWall(acc, faceOf(T2_S, T3_S), 0, Y_T3, STUCCO, []);
  cutWall(acc, faceOf(T1_S, T2_S), 0, Y_T2, STUCCO, []);
  cutWall(acc, faceOf(SE, T1_S), 0, Y_T1, STUCCO, []);

  // Main 6-storey flat roof polygon (includes tower junction vertices on North edge so edges match cleanly!)
  roof(
    b,
    [[ccw([NW, SW_IN_W, SW_IN_E, CW_N, CW_S, SE_P0, SE_P1, T3_S, T3_N, T2_N, T1_N, E_SPLIT, NE, pt2(fNorth, 16.85, 0), pt2(fNorth, 20.45, 0)])]],
    Y_MAIN,
    ROOF,
  );

  // =========================================================================
  // 5. ROOFTOP PENTHOUSE PAVILION (y = 21.30 .. 24.15 m) & MECHANICAL CORE (y = 24.15 .. 27.05 m)
  // =========================================================================
  {
    const rN0 = pt2(fNorth, 0.2, -0.15);
    const rN1 = pt2(fNorth, 16.7, -0.15);
    addRailing(rN1, rN0, Y_MAIN + 0.05, 1.05, 1.15);

    // Set-back penthouse pavilion (t = 2.0 .. 16.85 m, cleanly abutting the east cheek of the clock tower!)
    const pNE = pt2(fNorth, 2.0, -1.7);
    const pNW = pt2(fNorth, 16.85, -1.7);
    const pSW = pt2(fNorth, 16.85, -12.5);
    const pSE = pt2(fNorth, 2.0, -12.5);

    const buildPentFace = (f: Face, nBays: number, startOffsetM = 0.45) => {
      const m = 0.45;
      const span = f.L - startOffsetM - m;
      const bayW = span / nBays;
      const ops: Op[] = [];
      for (let i = 0; i < nBays; i++) {
        const t0 = startOffsetM + i * bayW + 0.14;
        const t1 = startOffsetM + (i + 1) * bayW - 0.14;
        ops.push({t0, t1, y0: Y_MAIN + 0.35, y1: Y_PENT - 0.42, depth: 0.16, back: GLASS, rev: MUSTARD});
      }
      cutWall(acc, f, Y_MAIN, Y_PENT, MUSTARD, ops);
      for (const o of ops) addMullionedWindow(f, o.t0, o.t1, o.y0, o.y1, 0.16, 1, 2, FRAME, 0.045, 0.035, false);
      closedBar(GREEN, f, -0.25, f.L + 0.25, Y_PENT - 0.18, Y_PENT + 0.06, -0.05, 0.35);
    };
    buildPentFace(faceOf(pNW, pNE), 12);
    buildPentFace(faceOf(pNE, pSE), 9);
    buildPentFace(faceOf(pSE, pSW), 10);
    // West penthouse face: skip northern 3.5 m where it abuts the clock tower (o = -1.7..-4.6)
    buildPentFace(faceOf(pSW, pNW), 5, 3.6);
    roof(b, [[ccw([pNW, pSW, pSE, pNE])]], Y_PENT, ROOF);

    // Rooftop mechanical / elevator core (y = 24.15 .. 27.05 m, seated squarely on penthouse roof)
    const cNE = pt2(fNorth, 4.8, -6.8);
    const cNW = pt2(fNorth, 11.4, -6.8);
    const cSW = pt2(fNorth, 11.4, -12.0);
    const cSE = pt2(fNorth, 4.8, -12.0);
    cutWall(acc, faceOf(cNW, cNE), Y_PENT, Y_CORE, STUCCO, []);
    cutWall(acc, faceOf(cNE, cSE), Y_PENT, Y_CORE, STUCCO, [
      {t0: 1.5, t1: 3.7, y0: Y_PENT + 0.8, y1: Y_CORE - 0.6, depth: 0.16, back: GLASS, rev: STUCCO},
    ]);
    cutWall(acc, faceOf(cSE, cSW), Y_PENT, Y_CORE, STUCCO, []);
    cutWall(acc, faceOf(cSW, cNW), Y_PENT, Y_CORE, STUCCO, []);
    roof(b, [[ccw([cNW, cSW, cSE, cNE])]], Y_CORE, ROOF);

    for (const [mp, mh] of [[cNE, 2.8], [cSE, 2.2]] as [P2, number][]) {
      const mGeo = new T.CylinderGeometry(0.05, 0.06, mh, 6);
      mGeo.translate(mp[0] - 0.4, Y_CORE + mh / 2, mp[1] - 0.4);
      b.add(mGeo, METAL);
    }
  }

  acc.flush();
}
