import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './huis-met-de-kolommen-footprints.json';
import {Acc, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op, type V3} from './block-massing-kit';

type P2 = [number, number];

/**
 * Huis met de Kolommen / Deutzhuis (Herengracht 502, built 1672 by Paulus Godin; official residence of the
 * Mayor of Amsterdam since 1927). Rijksmonument 1871, BAG pand 0363100012179338.
 *
 * Native east/south metres from BAG outer ring vertex average (huis-met-de-kolommen-footprints.json).
 * Every street- and courtyard-visible opening is cut into its wall with a real reveal (`cutWall` / `holedWall`).
 */
export function buildHuisMetDeKolommen(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const ring = source.rings[0] as P2[];

  // Exact BAG ring corners:
  // Front wall (Herengracht, bearing 12.4 deg): ring[0] (E) -> ring[3] (W), length 14.901 m
  const F_E: P2 = ring[0]; // [11.218, -16.391]
  const F_W: P2 = ring[3]; // [-3.335, -19.594]

  // Rear courtyard corners from BAG ring:
  const W_OUT_MID: P2 = ring[4]; // [-8.753, 4.333]
  const W_OUT_S: P2 = ring[5];   // [-10.099, 10.286]
  const W_IN_S: P2 = ring[6];    // [-8.16, 10.725]
  const W_IN_N: P2 = ring[7];    // [-6.541, 3.577]
  const E_IN_N: P2 = ring[8];    // [4.202, 5.964]
  const E_IN_S: P2 = ring[9];    // [2.589, 13.221]
  const E_OUT_S: P2 = ring[10];  // [4.541, 13.655]
  const E_OUT_MID: P2 = ring[11];// [5.361, 9.964]

  // Intersect rear main garden line (W_IN_N -> E_IN_N) with West party line (F_W -> W_OUT_MID)
  // and East party line (E_OUT_MID -> F_E) so the main house + two low rear garden wings partition
  // the exact BAG polygon with zero overlap and zero gaps.
  function intersectLines(a1: P2, a2: P2, b1: P2, b2: P2): P2 {
    const dax = a2[0] - a1[0], daz = a2[1] - a1[1];
    const dbx = b2[0] - b1[0], dbz = b2[1] - b1[1];
    const denom = dax * dbz - daz * dbx;
    const t = ((b1[0] - a1[0]) * dbz - (b1[1] - a1[1]) * dbx) / denom;
    return [a1[0] + dax * t, a1[1] + daz * t];
  }
  const R_W = intersectLines(W_IN_N, E_IN_N, F_W, W_OUT_MID); // ~[-8.48, 3.15]
  const R_E = intersectLines(W_IN_N, E_IN_N, E_OUT_MID, F_E); // ~[6.15, 6.40]

  // Wall faces (t runs viewer-left -> viewer-right when facing the wall from outside, n points outward)
  const fFront = faceOf(F_W, F_E);        // NNE 12.4 deg, L = 14.901 m
  const fWestParty = faceOf(R_W, F_W);    // WNW 282.8 deg, main house west party wall
  const fEastParty = faceOf(F_E, R_E);    // ESE 102.5 deg, main house east party wall
  const fRearCenter = faceOf(E_IN_N, W_IN_N); // SSW 192.5 deg, L = 11.00 m (w02-192)
  const fRearLeftWingEnd = faceOf(W_IN_N, R_W);  // SSW above west low wing
  const fRearRightWingEnd = faceOf(R_E, E_IN_N); // SSW above east low wing

  // Vertical datum (m above 3DBAG groundNAP 0.48 m)
  const Y_PLINTH_TOP = 4.35;  // top of rusticated sandstone ground floor + belt course
  const Y_EAVES = 17.55;      // top of brick wall / bottom of monumental white cornice
  const Y_CORNICE_TOP = 18.70;// top of overhanging modillion cornice
  const Y_RIDGE = 21.35;      // slate hipped roof ridge (matches 3DBAG 21.5 m max)
  const Y_WING_TOP = 4.30;    // 1-storey rear garden wings (3DBAG ~4.3–4.5 m)

  // ---- Helper: lathe / cylinder / sphere in face-local coordinates ----
  function addLathe(
    f: Face,
    tCenter: number,
    oCenter: number,
    profile: [number, number][], // [radius, y]
    segs: number,
    c: C
  ) {
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, y0] = profile[i];
      const [r1, y1] = profile[i + 1];
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = f.P(tCenter + c0 * r0, y0, oCenter + s0 * r0);
        const p10 = f.P(tCenter + c1 * r0, y0, oCenter + s1 * r0);
        const p11 = f.P(tCenter + c1 * r1, y1, oCenter + s1 * r1);
        const p01 = f.P(tCenter + c0 * r1, y1, oCenter + s0 * r1);
        if (r0 > 1e-4 && r1 > 1e-4) {
          quad(acc, c, p00, p10, p11, p01);
        } else if (r0 <= 1e-4 && r1 > 1e-4) {
          acc.tri(c, p00, p11, p01);
        } else if (r0 > 1e-4 && r1 <= 1e-4) {
          acc.tri(c, p00, p10, p11);
        }
      }
    }
  }

  /** Helper: add a 3D prism / box aligned to a Face from t0..t1, y0..y1, o0..o1 (all 6 sides). */
  function solidBar(f: Face, c: C, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
    bar(acc, c, f, t0, t1, y0, y1, o0, o1);
    // Back face at o0 facing -n
    quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
  }

  /** Helper: add a recessed Amsterdam cross-bar window assembly inside an already-cut opening. */
  function addCrossWindowDetail(
    f: Face,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    depth: number,
    opts: {
      transomFrac?: number;
      doubleVertical?: boolean;
      ironGuardH?: number;
      sillColor?: C;
      sillProud?: number;
      outerFrameColor?: C;
      mullionColor?: C;
    } = {}
  ) {
    const outerC = opts.outerFrameColor ?? 'white';
    const mullC = opts.mullionColor ?? 'green';
    const tm = (t0 + t1) / 2;
    const fw = 0.075; // outer white frame width
    const oGlass = -depth;
    const oOuter0 = oGlass;
    const oOuter1 = oGlass + 0.14;
    const oMull0 = oGlass;
    const oMull1 = oGlass + 0.095;

    // Cream/white outer window frame lining the reveal (left, right, top, bottom)
    bar(acc, outerC, f, t0, t0 + fw, y0, y1, oOuter0, oOuter1);
    bar(acc, outerC, f, t1 - fw, t1, y0, y1, oOuter0, oOuter1);
    bar(acc, outerC, f, t0 + fw, t1 - fw, y1 - fw, y1, oOuter0, oOuter1);
    bar(acc, outerC, f, t0 + fw, t1 - fw, y0, y0 + fw, oOuter0, oOuter1);

    // Dark-green inner casement border & cross mullions
    const mw = 0.055;
    bar(acc, mullC, f, t0 + fw, t0 + fw + 0.04, y0 + fw, y1 - fw, oMull0, oMull1);
    bar(acc, mullC, f, t1 - fw - 0.04, t1 - fw, y0 + fw, y1 - fw, oMull0, oMull1);
    bar(acc, mullC, f, t0 + fw, t1 - fw, y1 - fw - 0.04, y1 - fw, oMull0, oMull1);
    bar(acc, mullC, f, t0 + fw, t1 - fw, y0 + fw, y0 + fw + 0.04, oMull0, oMull1);

    // Central vertical mullion
    bar(acc, mullC, f, tm - mw / 2, tm + mw / 2, y0 + fw, y1 - fw, oMull0, oMull1);

    // Upper horizontal transom
    if (opts.transomFrac && opts.transomFrac > 0) {
      const yt = y0 + (y1 - y0) * opts.transomFrac;
      bar(acc, mullC, f, t0 + fw, t1 - fw, yt - mw / 2, yt + mw / 2, oMull0, oMull1);
    }

    // Projecting stone/white sill
    if (opts.sillColor) {
      const sp = opts.sillProud ?? 0.11;
      bar(acc, opts.sillColor, f, t0 - 0.07, t1 + 0.07, y0 - 0.11, y0, -0.02, sp);
    }

    // Wrought-iron window guard railing set cleanly inside the window reveal (just like the real building)
    if (opts.ironGuardH && opts.ironGuardH > 0) {
      const gh = opts.ironGuardH;
      const oRail0 = -0.07;
      const oRail1 = -0.01;
      bar(acc, 'bronze', f, t0 + 0.02, t1 - 0.02, y0 + gh - 0.035, y0 + gh, oRail0, oRail1);
      bar(acc, 'bronze', f, t0 + 0.02, t1 - 0.02, y0 + 0.06, y0 + 0.09, oRail0, oRail1);
      const nBars = Math.max(5, Math.round((t1 - t0) / 0.18));
      for (let i = 1; i < nBars; i++) {
        const tb = t0 + ((t1 - t0) * i) / nBars;
        bar(acc, 'bronze', f, tb - 0.015, tb + 0.015, y0 + 0.06, y0 + gh, oRail0, oRail1);
      }
    }
  }

  // ============================================================================
  // 1. FRONT FACADE (w01-12, Herengracht 502, 14.901 m wide, 5 symmetrical bays)
  // ============================================================================
  const fMid = fFront.L / 2; // 7.4505 m
  const bayOffsets = [-5.60, -2.80, 0.0, 2.80, 5.60];
  const bayT = bayOffsets.map(o => fMid + o);

  // ---- 1A. Rusticated sandstone ground floor (y = 0 .. 4.35 m) ----
  const groundOps: Op[] = [];
  // 4 souterrain cellar openings (bays 1, 2, 4, 5)
  for (const idx of [0, 1, 3, 4]) {
    const tc = bayT[idx];
    groundOps.push({t0: tc - 0.68, t1: tc + 0.68, y0: 0.06, y1: 0.72, depth: 0.24, back: 'dark', rev: 'stone'});
    // Ground-floor rectangular windows (bays 1, 2, 4, 5)
    groundOps.push({t0: tc - 0.74, t1: tc + 0.74, y0: 1.45, y1: 3.45, depth: 0.24, back: 'glass', rev: 'stone'});
  }
  // Central recessed arched entrance portal (bay 3, t = fMid): split into door (0..2.75) + glazed fanlight (2.75..3.72)
  groundOps.push({t0: fMid - 1.05, t1: fMid + 1.05, y0: 0.0, y1: 2.75, depth: 0.46, back: 'green', rev: 'stone'});
  groundOps.push({t0: fMid - 1.05, t1: fMid + 1.05, y0: 2.75, y1: 3.72, depth: 0.46, back: 'glass', rev: 'stone'});

  cutWall(acc, fFront, 0.0, Y_PLINTH_TOP, 'stone', groundOps);

  // Rusticated ashlar horizontal stone bands across the plinth (strictly >= 5 cm proud, split cleanly around openings)
  const rusticationYs = [0.85, 1.32, 1.85, 2.38, 2.91, 3.45, 3.85];
  for (const ry of rusticationYs) {
    // Emit thin chamfered horizontal course strips on the solid stone piers between openings
    const piers: [number, number][] = [
      [0.0, bayT[0] - 0.76],
      [bayT[0] + 0.76, bayT[1] - 0.76],
      [bayT[1] + 0.76, fMid - 1.25],
      [fMid + 1.25, bayT[3] - 0.76],
      [bayT[3] + 0.76, bayT[4] - 0.76],
      [bayT[4] + 0.76, fFront.L],
    ];
    for (const [p0, p1] of piers) {
      if (p1 - p0 > 0.15) bar(acc, 'stone', fFront, p0, p1, ry - 0.025, ry + 0.025, 0.0, 0.055);
    }
  }

  // Moulded sandstone belt course / cornice at top of plinth (y = 4.08 .. 4.35 m)
  bar(acc, 'stone', fFront, 0.0, fFront.L, 4.08, 4.22, 0.0, 0.09);
  bar(acc, 'stone', fFront, 0.0, fFront.L, 4.22, 4.35, 0.0, 0.15);

  // Ground-floor window frames, sills, splayed voussoir lintels, and souterrain grilles
  for (const idx of [0, 1, 3, 4]) {
    const tc = bayT[idx];
    addCrossWindowDetail(fFront, tc - 0.74, tc + 0.74, 1.45, 3.45, 0.24, {
      transomFrac: 0.72,
      sillColor: 'stone',
      sillProud: 0.12,
      outerFrameColor: 'white',
      mullionColor: 'green',
    });
    // Splayed voussoir stone lintel blocks above ground-floor windows
    bar(acc, 'stone', fFront, tc - 0.82, tc + 0.82, 3.46, 3.74, 0.0, 0.07);
    bar(acc, 'stone', fFront, tc - 0.16, tc + 0.16, 3.44, 3.78, 0.0, 0.10); // keystone

    // Souterrain cellar opening arched head mask & iron bars
    bar(acc, 'stone', fFront, tc - 0.74, tc + 0.74, 0.72, 0.86, 0.0, 0.07);
    for (let k = -3; k <= 3; k++) {
      const tb = tc + k * 0.18;
      bar(acc, 'bronze', fFront, tb - 0.015, tb + 0.015, 0.08, 0.70, -0.14, -0.08);
    }
    bar(acc, 'bronze', fFront, tc - 0.66, tc + 0.66, 0.38, 0.41, -0.14, -0.08);
  }

  // ---- 1B. Central Arched Entrance Portal (bay 3) ----
  // Stone portal jambs, imposts, semicircular arch & keystone
  bar(acc, 'stone', fFront, fMid - 1.25, fMid - 1.03, 0.0, 3.85, 0.0, 0.11);
  bar(acc, 'stone', fFront, fMid + 1.03, fMid + 1.25, 0.0, 3.85, 0.0, 0.11);
  bar(acc, 'stone', fFront, fMid - 1.28, fMid - 0.98, 2.68, 2.82, 0.0, 0.15); // left impost
  bar(acc, 'stone', fFront, fMid + 0.98, fMid + 1.28, 2.68, 2.82, 0.0, 0.15); // right impost

  // Semicircular stone arch ring over the recessed doorway (center at y = 2.75 m, r = 0.96..1.16 m)
  const archCY = 2.72, archRIn = 0.94, archROut = 1.15, archSegs = 14;
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const t0i = fMid + Math.cos(a0) * archRIn, y0i = archCY + Math.sin(a0) * archRIn;
    const t1i = fMid + Math.cos(a1) * archRIn, y1i = archCY + Math.sin(a1) * archRIn;
    const t0o = fMid + Math.cos(a0) * archROut, y0o = archCY + Math.sin(a0) * archROut;
    const t1o = fMid + Math.cos(a1) * archROut, y1o = archCY + Math.sin(a1) * archROut;
    const oA = 0.12;
    // Front face of arch ring
    quad(acc, 'stone', fFront.P(t0i, y0i, oA), fFront.P(t0o, y0o, oA), fFront.P(t1o, y1o, oA), fFront.P(t1i, y1i, oA));
    // Inner soffit of arch ring
    quad(acc, 'stone', fFront.P(t0i, y0i, -0.35), fFront.P(t0i, y0i, oA), fFront.P(t1i, y1i, oA), fFront.P(t1i, y1i, -0.35));
    // Outer rim of arch ring
    quad(acc, 'stone', fFront.P(t0o, y0o, oA), fFront.P(t0o, y0o, 0.0), fFront.P(t1o, y1o, 0.0), fFront.P(t1o, y1o, oA));
  }
  // Keystone at crown of arch
  bar(acc, 'stone', fFront, fMid - 0.16, fMid + 0.16, 3.66, 4.02, 0.0, 0.18);

  // Double panelled dark-green doors with raised mouldings & brass monograms
  const oDoor = -0.46;
  bar(acc, 'stone', fFront, fMid - 1.05, fMid + 1.05, 0.0, 0.14, oDoor, 0.05); // threshold step
  bar(acc, 'green', fFront, fMid - 1.02, fMid + 1.02, 2.66, 2.78, oDoor, oDoor + 0.12); // door transom
  bar(acc, 'green', fFront, fMid - 0.045, fMid + 0.045, 0.14, 2.66, oDoor, oDoor + 0.10); // center meeting stile
  for (const side of [-1, 1]) {
    const dc = fMid + side * 0.46;
    // Lower & upper raised door panels (depth >= 9 cm so zero zfight-near)
    bar(acc, 'dark', fFront, dc - 0.30, dc + 0.30, 0.30, 0.95, oDoor, oDoor + 0.09);
    bar(acc, 'dark', fFront, dc - 0.30, dc + 0.30, 1.15, 2.45, oDoor, oDoor + 0.09);
    // Brass/gold decorative grille/monogram medallion
    bar(acc, 'gold', fFront, dc - 0.12, dc + 0.12, 1.40, 1.72, oDoor + 0.09, oDoor + 0.12);
  }
  // Warm spherical hanging lantern inside portal (fanlight glass is already the cut opening back at 2.75..3.72)
  addLathe(
    fFront,
    fMid,
    -0.20,
    [
      [0.02, 3.55],
      [0.02, 3.22],
      [0.14, 3.16],
      [0.18, 3.04],
      [0.14, 2.92],
      [0.04, 2.86],
    ],
    10,
    'gold'
  );

  // ---- 1C. SIGNATURE FEATURE: Twin Monumental White Tuscan Columns & Balustraded Balcony ----
  const colOut = 1.08; // projection of column center in front of wall
  for (const side of [-1, 1]) {
    const colT = fMid + side * 1.48;
    // Square stone plinth block (y = 0 .. 0.48 m)
    solidBar(fFront, 'stone', colT - 0.36, colT + 0.36, 0.0, 0.48, colOut - 0.36, colOut + 0.36);
    // Moulded Attic base + tapered Tuscan marble shaft + echinus capital (20-sided lathe)
    addLathe(
      fFront,
      colT,
      colOut,
      [
        [0.32, 0.48],
        [0.32, 0.56],
        [0.27, 0.62],
        [0.29, 0.68],
        [0.24, 0.74],
        [0.23, 1.40],
        [0.215, 2.70],
        [0.198, 3.82],
        [0.225, 3.88],
        [0.205, 3.94],
        [0.27, 4.06],
        [0.31, 4.14],
      ],
      20,
      'concrete'
    );
    // Square abacus capital (y = 4.14 .. 4.26 m)
    solidBar(fFront, 'concrete', colT - 0.34, colT + 0.34, 4.14, 4.26, colOut - 0.34, colOut + 0.34);
  }

  // Projecting stone balcony entablature slab (y = 4.26 .. 4.68 m)
  solidBar(fFront, 'stone', fMid - 1.86, fMid + 1.86, 4.26, 4.50, -0.05, colOut + 0.38);
  solidBar(fFront, 'stone', fMid - 1.94, fMid + 1.94, 4.50, 4.68, -0.05, colOut + 0.45);

  // Carved stone balustraded balcony (y = 4.68 .. 5.65 m)
  const balO = colOut + 0.28;
  // Bottom rail & top coping handrail (front + left/right returns, cleanly separated from wall openings)
  solidBar(fFront, 'stone', fMid - 1.84, fMid + 1.84, 4.68, 4.82, balO - 0.13, balO + 0.13);
  solidBar(fFront, 'stone', fMid - 1.88, fMid + 1.88, 5.50, 5.66, balO - 0.16, balO + 0.16);
  for (const side of [-1, 1]) {
    const rt = fMid + side * 1.72;
    solidBar(fFront, 'stone', rt - 0.12, rt + 0.12, 4.68, 4.82, 0.05, balO + 0.13);
    solidBar(fFront, 'stone', rt - 0.15, rt + 0.15, 5.50, 5.66, 0.05, balO + 0.16);
    // Corner solid dies with recessed relief panel
    const dt = fMid + side * 1.66;
    solidBar(fFront, 'stone', dt - 0.20, dt + 0.20, 4.68, 5.66, balO - 0.16, balO + 0.16);
    bar(acc, 'concrete', fFront, dt - 0.12, dt + 0.12, 4.88, 5.42, balO + 0.16, balO + 0.21);
  }
  // 9 turned vase-shaped stone balusters across the front
  for (let i = 0; i < 9; i++) {
    const bt = fMid - 1.24 + (i * 2.48) / 8;
    addLathe(
      fFront,
      bt,
      balO,
      [
        [0.07, 4.82],
        [0.045, 4.92],
        [0.082, 5.10],
        [0.068, 5.28],
        [0.042, 5.40],
        [0.068, 5.50],
      ],
      10,
      'concrete'
    );
  }
  // 3 turned stone balusters on each side return
  for (const side of [-1, 1]) {
    const rt = fMid + side * 1.72;
    for (let i = 0; i < 3; i++) {
      const bo = 0.24 + i * 0.34;
      addLathe(
        fFront,
        rt,
        bo,
        [
          [0.065, 4.82],
          [0.042, 4.94],
          [0.078, 5.12],
          [0.062, 5.30],
          [0.040, 5.40],
          [0.065, 5.50],
        ],
        8,
        'concrete'
      );
    }
  }

  // ---- 1D. Sidewalk cylindrical stone bollards & draped iron chains ----
  const bollardTs = [fMid - 6.85, fMid - 4.35, fMid - 1.90, fMid + 1.90, fMid + 4.35, fMid + 6.85];
  const bollardO = 1.38;
  for (const bt of bollardTs) {
    addLathe(
      fFront,
      bt,
      bollardO,
      [
        [0.19, 0.0],
        [0.18, 0.12],
        [0.16, 0.68],
        [0.175, 0.72],
        [0.14, 0.80],
        [0.07, 0.86],
        [0.001, 0.88],
      ],
      12,
      'stone'
    );
  }
  // Draped catenary iron chains between bollards on left & right sides (leaving central entrance clear!)
  const chainPairs: [number, number][] = [
    [bollardTs[0], bollardTs[1]],
    [bollardTs[1], bollardTs[2]],
    [bollardTs[3], bollardTs[4]],
    [bollardTs[4], bollardTs[5]],
  ];
  for (const [tA, tB] of chainPairs) {
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const ta = tA + (tB - tA) * u0, tb = tA + (tB - tA) * u1;
      const sag0 = 0.28 * 4 * u0 * (1 - u0);
      const sag1 = 0.28 * 4 * u1 * (1 - u1);
      const ya = 0.64 - sag0, yb = 0.64 - sag1;
      const r = 0.025;
      // Small tilted chain segment
      quad(acc, 'bronze', fFront.P(ta, ya - r, bollardO + r), fFront.P(tb, yb - r, bollardO + r), fFront.P(tb, yb + r, bollardO + r), fFront.P(ta, ya + r, bollardO + r));
      quad(acc, 'bronze', fFront.P(ta, ya + r, bollardO + r), fFront.P(tb, yb + r, bollardO + r), fFront.P(tb, yb + r, bollardO - r), fFront.P(ta, ya + r, bollardO - r));
      quad(acc, 'bronze', fFront.P(ta, ya - r, bollardO - r), fFront.P(tb, yb - r, bollardO - r), fFront.P(tb, yb - r, bollardO + r), fFront.P(ta, ya - r, bollardO + r));
    }
  }

  // ---- 1E. Upper Brick Facade (y = 4.35 .. 17.55 m, 3 storeys × 5 bays, all cut-in reveals!) ----
  const upperOps: Op[] = [];
  // Bel-etage (storey 2): 5 very tall windows (y = 4.85 .. 8.75 m, bay 3 is balcony door y = 4.85 .. 8.55 m)
  for (let i = 0; i < 5; i++) {
    const tc = bayT[i];
    const hw = i === 2 ? 0.76 : 0.78;
    const y1 = i === 2 ? 8.55 : 8.75;
    upperOps.push({t0: tc - hw, t1: tc + hw, y0: 4.85, y1, depth: 0.24, back: 'glass', rev: 'brick'});
  }
  // 3rd storey: 5 medium-tall windows (y = 10.55 .. 13.50 m)
  for (let i = 0; i < 5; i++) {
    const tc = bayT[i];
    upperOps.push({t0: tc - 0.76, t1: tc + 0.76, y0: 10.55, y1: 13.50, depth: 0.24, back: 'glass', rev: 'brick'});
  }
  // 4th storey (attic): 5 shorter square-ish windows (y = 14.95 .. 16.80 m)
  for (let i = 0; i < 5; i++) {
    const tc = bayT[i];
    upperOps.push({t0: tc - 0.75, t1: tc + 0.75, y0: 14.95, y1: 16.80, depth: 0.24, back: 'glass', rev: 'brick'});
  }

  // Extend front brick wall up to Y_CORNICE_TOP so the modillion cornice sits squarely on the wall
  cutWall(acc, fFront, Y_PLINTH_TOP, Y_CORNICE_TOP, 'brick', upperOps);

  // Add frames, mullions, sills, and wrought-iron window guards to every upper front window
  for (let i = 0; i < 5; i++) {
    const tc = bayT[i];
    // Bel-etage
    const hw2 = i === 2 ? 0.76 : 0.78;
    const y1_2 = i === 2 ? 8.55 : 8.75;
    addCrossWindowDetail(fFront, tc - hw2, tc + hw2, 4.85, y1_2, 0.24, {
      transomFrac: 0.74,
      ironGuardH: i === 2 ? 0 : 0.62,
      sillColor: i === 2 ? undefined : 'white',
      sillProud: 0.10,
    });
    // 3rd storey
    addCrossWindowDetail(fFront, tc - 0.76, tc + 0.76, 10.55, 13.50, 0.24, {
      transomFrac: 0.68,
      ironGuardH: 0.52,
      sillColor: 'white',
      sillProud: 0.10,
    });
    // 4th storey (attic)
    addCrossWindowDetail(fFront, tc - 0.75, tc + 0.75, 14.95, 16.80, 0.24, {
      transomFrac: 0.56,
      ironGuardH: 0.26,
      sillColor: 'white',
      sillProud: 0.10,
    });
  }

  // ---- 1F. Central Bel-Etage Monumental Stone Surround (bay 3, y = 5.66 .. 9.65 m) ----
  // Moulded stone pilasters flanking the balcony door
  bar(acc, 'concrete', fFront, fMid - 1.24, fMid - 0.78, 5.66, 9.15, 0.0, 0.14);
  bar(acc, 'concrete', fFront, fMid + 0.78, fMid + 1.24, 5.66, 9.15, 0.0, 0.14);
  // Inner recessed pilaster flutes / panels
  bar(acc, 'stone', fFront, fMid - 1.12, fMid - 0.90, 5.85, 8.95, 0.14, 0.19);
  bar(acc, 'stone', fFront, fMid + 0.90, fMid + 1.12, 5.85, 8.95, 0.14, 0.19);
  // Carved lintel frieze & consoles
  bar(acc, 'concrete', fFront, fMid - 1.26, fMid + 1.26, 8.58, 9.26, 0.0, 0.16);
  bar(acc, 'concrete', fFront, fMid - 1.32, fMid - 0.98, 8.75, 9.28, 0.16, 0.24); // left console
  bar(acc, 'concrete', fFront, fMid + 0.98, fMid + 1.32, 8.75, 9.28, 0.16, 0.24); // right console
  // Projecting classical cornice hood
  bar(acc, 'concrete', fFront, fMid - 1.42, fMid + 1.42, 9.26, 9.52, 0.0, 0.30);
  bar(acc, 'stone', fFront, fMid - 1.36, fMid + 1.36, 9.52, 9.60, 0.0, 0.24);

  // Slender angled white mayoral flagpole above the central cornice hood
  {
    const baseP = fFront.P(fMid, 9.75, 0.18);
    const tipP = fFront.P(fMid + 0.65, 16.40, 1.55);
    const dx = tipP[0] - baseP[0], dy = tipP[1] - baseP[1], dz = tipP[2] - baseP[2];
    const len = Math.hypot(dx, dy, dz);
    const r = 0.032;
    // Two orthogonal vectors perpendicular to pole axis
    const px = fFront.u[0] * r, pz = fFront.u[1] * r;
    const qx = fFront.n[0] * r, qz = fFront.n[1] * r;
    const ring0: V3[] = [
      [baseP[0] + px, baseP[1], baseP[2] + pz],
      [baseP[0] + qx, baseP[1], baseP[2] + qz],
      [baseP[0] - px, baseP[1], baseP[2] - pz],
      [baseP[0] - qx, baseP[1], baseP[2] - qz],
    ];
    const ring1: V3[] = [
      [tipP[0] + px * 0.6, tipP[1], tipP[2] + pz * 0.6],
      [tipP[0] + qx * 0.6, tipP[1], tipP[2] + qz * 0.6],
      [tipP[0] - px * 0.6, tipP[1], tipP[2] - pz * 0.6],
      [tipP[0] - qx * 0.6, tipP[1], tipP[2] - qz * 0.6],
    ];
    for (let i = 0; i < 4; i++) {
      const ni = (i + 1) % 4;
      quad(acc, 'concrete', ring0[i], ring0[ni], ring1[ni], ring1[i]);
    }
    // Finial ball at tip (len check just to avoid unused var)
    if (len > 1) bar(acc, 'gold', fFront, fMid + 0.60, fMid + 0.70, 16.36, 16.48, 1.50, 1.62);
  }

  // ---- 1G. Monumental Projecting White Modillion Cornice (y = 17.55 .. 18.70 m) ----
  // Painted architectural cornice entablature in warm limestone-white (`concrete` overridden to #e2e0d8)
  bar(acc, 'concrete', fFront, 0.0, fFront.L, 17.55, 17.76, 0.0, 0.14); // lower architrave
  bar(acc, 'concrete', fFront, 0.0, fFront.L, 17.76, 18.22, 0.0, 0.08); // recessed frieze
  // 22 bold classical modillion console brackets welded cleanly into the frieze and crown
  const nModillions = 22;
  for (let i = 0; i < nModillions; i++) {
    const mt = 0.25 + (i * (fFront.L - 0.50)) / (nModillions - 1);
    bar(acc, 'concrete', fFront, mt - 0.09, mt + 0.09, 17.74, 18.24, 0.0, 0.36);
    bar(acc, 'concrete', fFront, mt - 0.07, mt + 0.07, 17.66, 17.80, 0.0, 0.22); // lower scroll step
  }
  // Deep overhanging crown fascia & gutter lip
  bar(acc, 'concrete', fFront, -0.04, fFront.L + 0.04, 18.20, 18.58, 0.0, 0.50);
  bar(acc, 'stone', fFront, -0.04, fFront.L + 0.04, 18.58, 18.70, 0.0, 0.54);

  // ============================================================================
  // 2. SIDE PARTY WALLS (declared in spec.json: bearings 103 & 283)
  // ============================================================================
  // Plain closed party walls up to eaves/cornice top (abutting Herengracht 500 & 504)
  cutWall(acc, fWestParty, 0.0, Y_CORNICE_TOP, 'brick', []);
  cutWall(acc, fEastParty, 0.0, Y_CORNICE_TOP, 'brick', []);

  // ============================================================================
  // 3. REAR GARDEN FACADE (w02-192, 11.00 m wide, inferred) + REAR UPPER ENDS
  // ============================================================================
  // Main central rear facade (y = 0 .. Y_EAVES): 4 symmetrical bays with cut-in recessed windows
  const rearOpsGround: Op[] = [];
  const rearOpsUpper: Op[] = [];
  const rearBays = [1.85, 4.28, 6.72, 9.15];
  for (let i = 0; i < 4; i++) {
    const tc = rearBays[i];
    // Ground floor: central pair are tall recessed garden French doors, outer pair are windows
    if (i === 1 || i === 2) {
      rearOpsGround.push({t0: tc - 0.72, t1: tc + 0.72, y0: 0.15, y1: 3.45, depth: 0.22, back: 'glass', rev: 'stone'});
    } else {
      rearOpsGround.push({t0: tc - 0.68, t1: tc + 0.68, y0: 1.35, y1: 3.40, depth: 0.22, back: 'glass', rev: 'stone'});
    }
    // 3 upper brick storeys matching front's storey heights
    rearOpsUpper.push({t0: tc - 0.72, t1: tc + 0.72, y0: 4.90, y1: 8.60, depth: 0.22, back: 'glass', rev: 'brick'});
    rearOpsUpper.push({t0: tc - 0.70, t1: tc + 0.70, y0: 10.55, y1: 13.45, depth: 0.22, back: 'glass', rev: 'brick'});
    rearOpsUpper.push({t0: tc - 0.68, t1: tc + 0.68, y0: 14.95, y1: 16.75, depth: 0.22, back: 'glass', rev: 'brick'});
  }
  cutWall(acc, fRearCenter, 0.0, Y_PLINTH_TOP, 'stone', rearOpsGround);
  // Extend rear brick wall up to Y_CORNICE_TOP so rear eaves cornice sits squarely on the wall
  cutWall(acc, fRearCenter, Y_PLINTH_TOP, Y_CORNICE_TOP, 'brick', rearOpsUpper);

  for (let i = 0; i < 4; i++) {
    const tc = rearBays[i];
    if (i === 1 || i === 2) {
      addCrossWindowDetail(fRearCenter, tc - 0.72, tc + 0.72, 0.15, 3.45, 0.22, {transomFrac: 0.76});
    } else {
      addCrossWindowDetail(fRearCenter, tc - 0.68, tc + 0.68, 1.35, 3.40, 0.22, {transomFrac: 0.70, sillColor: 'stone'});
    }
    addCrossWindowDetail(fRearCenter, tc - 0.72, tc + 0.72, 4.90, 8.60, 0.22, {transomFrac: 0.74, sillColor: 'white'});
    addCrossWindowDetail(fRearCenter, tc - 0.70, tc + 0.70, 10.55, 13.45, 0.22, {transomFrac: 0.68, sillColor: 'white'});
    addCrossWindowDetail(fRearCenter, tc - 0.68, tc + 0.68, 14.95, 16.75, 0.22, {transomFrac: 0.56, sillColor: 'white'});
  }
  // Rear stone belt course & simplified white eaves cornice
  bar(acc, 'stone', fRearCenter, 0.0, fRearCenter.L, 4.12, 4.35, 0.0, 0.10);
  bar(acc, 'concrete', fRearCenter, 0.0, fRearCenter.L, 17.55, 18.70, 0.0, 0.26);

  // Rear upper walls above the two narrow 2.0 m rear garden wings (y = Y_WING_TOP .. Y_CORNICE_TOP)
  for (const fEnd of [fRearLeftWingEnd, fRearRightWingEnd]) {
    cutWall(acc, fEnd, Y_WING_TOP, Y_CORNICE_TOP, 'brick', []);
    bar(acc, 'concrete', fEnd, 0.0, fEnd.L, 17.55, 18.70, 0.0, 0.22);
  }

  // ============================================================================
  // 4. TWO LOW 1-STOREY REAR GARDEN WINGS (w03-282, w04-103, y = 0 .. 4.30 m)
  // ============================================================================
  // West garden wing: outer party wall (R_W -> W_OUT_MID -> W_OUT_S), south end (W_OUT_S -> W_IN_S), inner courtyard (W_IN_S -> W_IN_N, w04-103)
  const fWestWingOut1 = faceOf(W_OUT_MID, R_W);
  const fWestWingOut2 = faceOf(W_OUT_S, W_OUT_MID);
  const fWestWingSouth = faceOf(W_IN_S, W_OUT_S);
  const fWestWingCourt = faceOf(W_IN_N, W_IN_S); // w04-103, facing E 103 deg, 7.33 m

  cutWall(acc, fWestWingOut1, 0.0, Y_WING_TOP, 'brick', []);
  cutWall(acc, fWestWingOut2, 0.0, Y_WING_TOP, 'brick', []);
  // South end of west garden wing (2.0 m wide): 1 garden window
  cutWall(acc, fWestWingSouth, 0.0, Y_WING_TOP, 'brick', [
    {t0: 0.45, t1: fWestWingSouth.L - 0.45, y0: 1.05, y1: 3.25, depth: 0.20, back: 'glass', rev: 'brick'},
  ]);
  addCrossWindowDetail(fWestWingSouth, 0.45, fWestWingSouth.L - 0.45, 1.05, 3.25, 0.20, {transomFrac: 0.70, sillColor: 'white'});
  bar(acc, 'stone', fWestWingSouth, 0.0, fWestWingSouth.L, Y_WING_TOP - 0.22, Y_WING_TOP, 0.0, 0.08);

  // Inner courtyard wall w04-103 (7.33 m): 3 tall recessed garden/conservatory windows
  const wCourtOps: Op[] = [];
  for (let i = 0; i < 3; i++) {
    const tc = 1.25 + i * 2.40;
    wCourtOps.push({t0: tc - 0.72, t1: tc + 0.72, y0: 0.90, y1: 3.35, depth: 0.20, back: 'glass', rev: 'brick'});
  }
  cutWall(acc, fWestWingCourt, 0.0, Y_WING_TOP, 'brick', wCourtOps);
  for (const op of wCourtOps) {
    addCrossWindowDetail(fWestWingCourt, op.t0, op.t1, op.y0, op.y1, 0.20, {transomFrac: 0.72, sillColor: 'white'});
  }
  bar(acc, 'stone', fWestWingCourt, 0.0, fWestWingCourt.L, Y_WING_TOP - 0.22, Y_WING_TOP, 0.0, 0.08);

  // Flat roof deck for west rear garden wing
  {
    const shp = new T.Shape([R_W, W_OUT_MID, W_OUT_S, W_IN_S, W_IN_N].map(p => new T.Vector2(p[0], p[1])));
    const geo = new T.ShapeGeometry(shp);
    const pos = geo.getAttribute('position');
    const idx = geo.getIndex();
    const pt = (k: number): V3 => [pos.getX(k), Y_WING_TOP, pos.getY(k)];
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const a = pt(idx.getX(i)), b1 = pt(idx.getX(i + 1)), c1 = pt(idx.getX(i + 2));
        // Ensure upward normal (+Y)
        const ny = (b1[2] - a[2]) * (c1[0] - a[0]) - (b1[0] - a[0]) * (c1[2] - a[2]);
        if (ny >= 0) acc.tri('slate', a, b1, c1);
        else acc.tri('slate', a, c1, b1);
      }
    }
  }

  // East garden wing: inner courtyard (E_IN_N -> E_IN_S, w03-282), south end (E_IN_S -> E_OUT_S), outer party wall (E_OUT_S -> E_OUT_MID -> R_E)
  const fEastWingCourt = faceOf(E_IN_S, E_IN_N); // w03-282, facing W 282 deg, 7.43 m
  const fEastWingSouth = faceOf(E_OUT_S, E_IN_S);
  const fEastWingOut1 = faceOf(E_OUT_MID, E_OUT_S);
  const fEastWingOut2 = faceOf(R_E, E_OUT_MID);

  cutWall(acc, fEastWingOut1, 0.0, Y_WING_TOP, 'brick', []);
  cutWall(acc, fEastWingOut2, 0.0, Y_WING_TOP, 'brick', []);
  cutWall(acc, fEastWingSouth, 0.0, Y_WING_TOP, 'brick', [
    {t0: 0.45, t1: fEastWingSouth.L - 0.45, y0: 1.05, y1: 3.25, depth: 0.20, back: 'glass', rev: 'brick'},
  ]);
  addCrossWindowDetail(fEastWingSouth, 0.45, fEastWingSouth.L - 0.45, 1.05, 3.25, 0.20, {transomFrac: 0.70, sillColor: 'white'});
  bar(acc, 'stone', fEastWingSouth, 0.0, fEastWingSouth.L, Y_WING_TOP - 0.22, Y_WING_TOP, 0.0, 0.08);

  const eCourtOps: Op[] = [];
  for (let i = 0; i < 3; i++) {
    const tc = 1.30 + i * 2.40;
    eCourtOps.push({t0: tc - 0.72, t1: tc + 0.72, y0: 0.90, y1: 3.35, depth: 0.20, back: 'glass', rev: 'brick'});
  }
  cutWall(acc, fEastWingCourt, 0.0, Y_WING_TOP, 'brick', eCourtOps);
  for (const op of eCourtOps) {
    addCrossWindowDetail(fEastWingCourt, op.t0, op.t1, op.y0, op.y1, 0.20, {transomFrac: 0.72, sillColor: 'white'});
  }
  bar(acc, 'stone', fEastWingCourt, 0.0, fEastWingCourt.L, Y_WING_TOP - 0.22, Y_WING_TOP, 0.0, 0.08);

  // Flat roof deck for east rear garden wing
  {
    const shp = new T.Shape([E_IN_N, E_IN_S, E_OUT_S, E_OUT_MID, R_E].map(p => new T.Vector2(p[0], p[1])));
    const geo = new T.ShapeGeometry(shp);
    const pos = geo.getAttribute('position');
    const idx = geo.getIndex();
    const pt = (k: number): V3 => [pos.getX(k), Y_WING_TOP, pos.getY(k)];
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const a = pt(idx.getX(i)), b1 = pt(idx.getX(i + 1)), c1 = pt(idx.getX(i + 2));
        const ny = (b1[2] - a[2]) * (c1[0] - a[0]) - (b1[0] - a[0]) * (c1[2] - a[2]);
        if (ny >= 0) acc.tri('slate', a, b1, c1);
        else acc.tri('slate', a, c1, b1);
      }
    }
  }

  // ============================================================================
  // 5. SLOPED PERIMETER SLATE ROOF, 3 ARCHED-PEDIMENT DORMERS & 2 CHIMNEYS
  // ============================================================================
  // Main house outer eaves corners at Y_CORNICE_TOP (18.70 m): F_E, F_W, R_W, R_E
  // Inset ridge rectangle (3.6 m inset from front & rear, 1.8 m inset from east & west party walls) at Y_RIDGE (21.35 m)
  const lerp2 = (p: P2, q: P2, s: number): P2 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
  // Compute clean inset points in the main house's frame
  const frontDepthFrac = 0.16; // ~3.8 m back from front wall
  const rearDepthFrac = 0.84;  // ~3.8 m forward from rear wall
  const sideInsetFrac = 0.11;  // ~1.6 m inward from party walls

  const bilerp = (uFrac: number, vFrac: number): P2 => {
    const fPt = lerp2(F_E, F_W, uFrac);
    const rPt = lerp2(R_E, R_W, uFrac);
    return lerp2(fPt, rPt, vFrac);
  };
  const RF_E = bilerp(sideInsetFrac, frontDepthFrac);
  const RF_W = bilerp(1 - sideInsetFrac, frontDepthFrac);
  const RR_W = bilerp(1 - sideInsetFrac, rearDepthFrac);
  const RR_E = bilerp(sideInsetFrac, rearDepthFrac);

  // Helper to emit an upward-facing quad
  function upQuad(c: C, p0: V3, p1: V3, p2: V3, p3: V3) {
    const ny = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
    if (ny >= 0) quad(acc, c, p0, p1, p2, p3);
    else quad(acc, c, p0, p3, p2, p1);
  }

  // Four sloped slate perimeter roof planes rising from Y_CORNICE_TOP to Y_RIDGE
  upQuad('slate', [F_E[0], Y_CORNICE_TOP, F_E[1]], [F_W[0], Y_CORNICE_TOP, F_W[1]], [RF_W[0], Y_RIDGE, RF_W[1]], [RF_E[0], Y_RIDGE, RF_E[1]]);
  upQuad('slate', [F_W[0], Y_CORNICE_TOP, F_W[1]], [R_W[0], Y_CORNICE_TOP, R_W[1]], [RR_W[0], Y_RIDGE, RR_W[1]], [RF_W[0], Y_RIDGE, RF_W[1]]);
  upQuad('slate', [R_W[0], Y_CORNICE_TOP, R_W[1]], [R_E[0], Y_CORNICE_TOP, R_E[1]], [RR_E[0], Y_RIDGE, RR_E[1]], [RR_W[0], Y_RIDGE, RR_W[1]]);
  upQuad('slate', [R_E[0], Y_CORNICE_TOP, R_E[1]], [F_E[0], Y_CORNICE_TOP, F_E[1]], [RF_E[0], Y_RIDGE, RF_E[1]], [RR_E[0], Y_RIDGE, RR_E[1]]);

  // Flat central roof terrace / deck at Y_RIDGE - 0.15 m (auto-textured as flat bitumen via levelFacesAsFlatRoof)
  upQuad('slate', [RF_E[0], Y_RIDGE, RF_E[1]], [RF_W[0], Y_RIDGE, RF_W[1]], [RR_W[0], Y_RIDGE, RR_W[1]], [RR_E[0], Y_RIDGE, RR_E[1]]);

  // ---- 5A. Three Classical Semicircular-Pediment Dormers on the Front Roof Slope ----
  // Seen clearly in winter across-canal panorama TMX7316010203-002925_pano_0002_000260:
  // Larger central dormer at fMid, plus two symmetric flanking dormers at fMid ± 4.10 m.
  // Each dormer stands at oFront = -0.42 m (distinct from fFront at o = 0), with its window starting at yBase + 0.25 (19.25 m)
  // where the pitched roof slope is already at o = -0.79 m (well behind the dormer glass at o = -0.56 m).
  const dormers: {t: number; w: number; h: number}[] = [
    {t: fMid - 4.10, w: 1.42, h: 1.42},
    {t: fMid,        w: 1.84, h: 1.72},
    {t: fMid + 4.10, w: 1.42, h: 1.42},
  ];
  for (const dm of dormers) {
    const yBase = 19.00;
    const yTop = yBase + dm.h;
    const oFront = -0.42;
    const oBack = -3.10;   // deep enough to embed cleanly into the pitched roof slope
    const hw = dm.w / 2;

    // Dormer front wall face (in stone) with a real cut-in recessed window opening!
    const dLeft = fFront.P(dm.t - hw, 0, oFront);
    const dRight = fFront.P(dm.t + hw, 0, oFront);
    const fDormer = faceOf([dRight[0], dRight[2]], [dLeft[0], dLeft[2]]);
    const padX = 0.22, padBot = 0.25, padTop = 0.20;
    cutWall(acc, fDormer, yBase, yTop, 'stone', [
      {t0: padX, t1: dm.w - padX, y0: yBase + padBot, y1: yTop - padTop, depth: 0.14, back: 'glass', rev: 'stone'},
    ]);
    // Dark green cross mullions inside the dormer window reveal
    const oDMull0 = -0.14, oDMull1 = -0.05;
    bar(acc, 'green', fDormer, hw - 0.03, hw + 0.03, yBase + padBot, yTop - padTop, oDMull0, oDMull1);
    bar(acc, 'green', fDormer, padX, dm.w - padX, yBase + dm.h * 0.56, yBase + dm.h * 0.56 + 0.05, oDMull0, oDMull1);

    // Dormer side cheeks (stone)
    solidBar(fFront, 'stone', dm.t - hw, dm.t - hw + 0.18, yBase, yTop, oBack, oFront - 0.01);
    solidBar(fFront, 'stone', dm.t + hw - 0.18, dm.t + hw, yBase, yTop, oBack, oFront - 0.01);
    // Stone sill & head cornice on dormer front
    bar(acc, 'stone', fFront, dm.t - hw - 0.04, dm.t + hw + 0.04, yBase, yBase + 0.14, oFront, oFront + 0.10);
    bar(acc, 'stone', fFront, dm.t - hw - 0.06, dm.t + hw + 0.06, yTop - 0.14, yTop, oFront, oFront + 0.12);

    // Semicircular classical pediment tympanum & moulded arch hood above dormer
    const pedR = hw * 0.85;
    const pedSegs = 12;
    for (let i = 0; i < pedSegs; i++) {
      const a0 = (i / pedSegs) * Math.PI;
      const a1 = ((i + 1) / pedSegs) * Math.PI;
      const t0 = dm.t + Math.cos(a0) * pedR, y0 = yTop + Math.sin(a0) * pedR * 0.72;
      const t1 = dm.t + Math.cos(a1) * pedR, y1 = yTop + Math.sin(a1) * pedR * 0.72;
      const t0o = dm.t + Math.cos(a0) * (pedR + 0.14), y0o = yTop + Math.sin(a0) * (pedR + 0.14) * 0.72;
      const t1o = dm.t + Math.cos(a1) * (pedR + 0.14), y1o = yTop + Math.sin(a1) * (pedR + 0.14) * 0.72;
      // Tympanum face
      acc.tri('stone', fFront.P(dm.t, yTop, oFront + 0.02), fFront.P(t0, y0, oFront + 0.02), fFront.P(t1, y1, oFront + 0.02));
      // Moulded curved pediment rim
      quad(acc, 'stone', fFront.P(t0, y0, oFront + 0.12), fFront.P(t0o, y0o, oFront + 0.12), fFront.P(t1o, y1o, oFront + 0.12), fFront.P(t1, y1, oFront + 0.12));
      // Barrel-vaulted slate dormer roof behind pediment
      quad(acc, 'slate', fFront.P(t0o, y0o, oFront + 0.10), fFront.P(t0o, y0o, oBack), fFront.P(t1o, y1o, oBack), fFront.P(t1o, y1o, oFront + 0.10));
    }
  }

  // ---- 5B. Two Tall Brick Chimneys at the East & West Party-Wall Ends ----
  const chimneys: {t: number; o: number; w: number; d: number; yTop: number}[] = [
    {t: 0.72,           o: -1.95, w: 0.95, d: 1.45, yTop: 22.15}, // East party-wall chimney
    {t: fFront.L - 0.72, o: -1.95, w: 0.95, d: 1.45, yTop: 21.95}, // West party-wall chimney
    {t: 0.72,           o: -19.5, w: 0.90, d: 1.35, yTop: 21.90}, // Rear east chimney
  ];
  for (const ch of chimneys) {
    solidBar(fFront, 'brick', ch.t - ch.w / 2, ch.t + ch.w / 2, Y_CORNICE_TOP - 0.2, ch.yTop - 0.22, ch.o - ch.d / 2, ch.o + ch.d / 2);
    // Stone necking & corbelled cap
    solidBar(fFront, 'stone', ch.t - ch.w / 2 - 0.08, ch.t + ch.w / 2 + 0.08, ch.yTop - 0.22, ch.yTop, ch.o - ch.d / 2 - 0.08, ch.o + ch.d / 2 + 0.08);
    // Pair of terracotta/stone chimney pots
    for (const po of [-0.32, 0.32]) {
      addLathe(
        fFront,
        ch.t,
        ch.o + po,
        [
          [0.14, ch.yTop],
          [0.12, ch.yTop + 0.34],
          [0.15, ch.yTop + 0.38],
          [0.10, ch.yTop + 0.40],
        ],
        8,
        'stone'
      );
    }
  }

  acc.flush();
}
