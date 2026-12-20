import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {holedWall, type HoledOpening, type WallQuad} from '../../src/canalRecall/landmarks/holedWall';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];
type V3 = [number, number, number];

/**
 * Rechthuis Watergraafsmeer (Middenweg 4 / Ringdijk, 1777, Rijksmonument 6776) together with
 * its attached 1-storey link and 1911 SE wing (Middenweg 6-10), which share BAG pand 0363100012152633.
 *
 * Native east/south metres from BAG pand 0363100012152633 (scripts/landmarks/rechthuis-watergraafsmeer-footprints.json),
 * y above local 3DBAG ground (-1.405 m NAP).
 *
 * Material palette roles (via manualCatalogue.json materialOverrides):
 * - greyBrick: sunlit charcoal-painted brick of 1777 Rechthuis, 1-storey link, and 1911 upper walls
 * - ochre:     cream-white architectural masonry/wood trim (cornices, pediments, Tuscan columns, portico,
 *              window surrounds, garlands, gable stone, cupola belfry, 1911 polygonal erkers)
 * - frame:     bright white window sash frames & muntin bars
 * - glass:     sunlit sky-tinted blue-grey reflective glazing
 * - stone:     pale rough natural stone (1911 ground-floor arcade, window sills, thresholds)
 * - concrete:  off-white plaster NW flank wall of 1911 wing
 * - slate:     dark grey-blue slate hipped roof, roof pavilion, cupola skirt, and flat bitumen decks
 * - brick:     warm red-brown historic brick chimney shafts
 * - copper:    verdigris-green copper chimney pyramid caps & cupola lead/copper ogee dome
 * - bronze:    black-iron balcony railings, blade sign, clock dial, and dark door leaves
 * - gold:      gold clock numerals/hands/rim and hanging cupola bell
 */
export function buildRechthuisWatergraafsmeer(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // ---- Exact BAG facadeRing key corners (native x east, z south) ----
  // Volume A: 1777 Rechthuis Watergraafsmeer
  const N: V2 = [-4.087, -13.685];
  const W: V2 = [-20.788, -0.134];
  const S_MAIN: V2 = [-10.503, 12.122];
  const E_MAIN: V2 = [6.253, -1.556];

  // Volume B: 1-storey flat-roofed link (TRIB3 entrance)
  const L_NE: V2 = [5.923, -1.266];
  const L_SE: V2 = [10.574, 3.848];
  const C_NW: V2 = [-6.540, 8.934];
  const C_SW: V2 = [-2.717, 13.183];

  // Volume C: 1911 SE wing (Middenweg 6-10)
  const W19_NW_REAR: V2 = [-3.348, 13.729];
  const W19_SW: V2 = [4.610, 22.387];
  const W19_SE: V2 = [17.384, 11.335];
  const W19_NE: V2 = [10.574, 3.848]; // shared with L_SE

  // ---- Wall-frame mesh helpers ----
  type Frame = {o: V2; t: V2; n: V2; len: number};
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => {
    let a = tris.get(c);
    if (!a) { a = []; tris.set(c, a); }
    a.push(...v);
  };
  const W3 = (f: Frame, t: number, y: number, o: number): V3 => [
    f.o[0] + f.t[0] * t + f.n[0] * o,
    y,
    f.o[1] + f.t[1] * t + f.n[1] * o,
  ];
  const quadF = (f: Frame, q: WallQuad, c: Colour) => {
    const p = q.pts.map(v => W3(f, v[0], v[1], v[2]));
    push(c, ...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
  };
  const triF = (f: Frame, t: Tri, c: Colour) => {
    for (const p of t.pts) push(c, ...W3(f, p[0], p[1], p[2]));
  };
  const pushTri3 = (c: Colour, a: V3, p1: V3, p2: V3) => {
    push(c, ...a, ...p1, ...p2);
  };
  const pushQuad3 = (c: Colour, a: V3, p1: V3, p2: V3, p3: V3) => {
    push(c, ...a, ...p1, ...p2, ...a, ...p2, ...p3);
  };
  /** Upward-facing horizontal/sloped roof quad: automatically enforces normal.y >= 0. */
  const pushUpQuad = (c: Colour, a: V3, p1: V3, p2: V3, p3: V3) => {
    const ux = p1[0] - a[0], uy = p1[1] - a[1], uz = p1[2] - a[2];
    const vx = p2[0] - a[0], vy = p2[1] - a[1], vz = p2[2] - a[2];
    const ny = uz * vx - ux * vz;
    if (ny >= 0) pushQuad3(c, a, p1, p2, p3);
    else pushQuad3(c, a, p3, p2, p1);
  };
  const flush = () => {
    for (const [c, pos] of tris) {
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      add(g, c);
    }
    tris.clear();
  };

  /** Wall frame from point a (left) to c (right) when seen from outside; n = (-tz, tx) points outward. */
  const makeFrame = (a: V2, c: V2): Frame => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const t: V2 = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    return {o: a, t, n: [-t[1], t[0]], len};
  };

  const shiftFrame = (f: Frame, dt: number, dn: number, len = f.len): Frame => ({
    o: [f.o[0] + f.t[0] * dt + f.n[0] * dn, f.o[1] + f.t[1] * dt + f.n[1] * dn],
    t: f.t,
    n: f.n,
    len,
  });

  const place = (g: T.BufferGeometry, f: Frame, t: number, y: number, out: number) => {
    const M = new T.Matrix4().makeBasis(
      new T.Vector3(f.t[0], 0, f.t[1]),
      new T.Vector3(0, 1, 0),
      new T.Vector3(f.n[0], 0, f.n[1]),
    );
    M.setPosition(f.o[0] + f.t[0] * t + f.n[0] * out, y, f.o[1] + f.t[1] * t + f.n[1] * out);
    g.applyMatrix4(M);
    return g;
  };

  /** Box centred at t, bottom y, spanning [out - sink, out + d] along outward normal. */
  const slab = (f: Frame, t: number, y: number, w: number, h: number, d: number, c: Colour, out = 0, sink = 0.05) => {
    const g = new T.BoxGeometry(w, h, d + sink).translate(0, h / 2, (d + sink) / 2 - sink);
    add(place(g, f, t, y, out), c);
  };

  /** Extruded 2D shape in wall-local (t, y), spanning [out - sink, out + d]. */
  const relief = (f: Frame, s: T.Shape, d: number, c: Colour, out = 0, sink = 0.04) => {
    const g = new T.ExtrudeGeometry(s, {depth: d + sink, bevelEnabled: false, curveSegments: 10}).translate(0, 0, -sink);
    add(place(g, f, 0, 0, out), c);
  };

  /** Emit a holedWall (face + reveals + recessed backs, no redundant back box). */
  const emitHoledWall = (
    f: Frame,
    y0: number,
    y1: number,
    openings: HoledOpening[],
    faceCol: Colour,
    revealCol: Colour | Colour[],
    backCol: Colour | Colour[],
  ) => {
    const hw = holedWall(f.len, y0, y1, openings);
    for (const q of hw.face) quadF(f, q, faceCol);
    hw.reveals.forEach((qs, i) => {
      const col = Array.isArray(revealCol) ? revealCol[i] : revealCol;
      for (const q of qs) quadF(f, q, col);
    });
    hw.backs.forEach((q, i) => {
      const col = Array.isArray(backCol) ? backCol[i] : backCol;
      quadF(f, q, col);
    });
  };

  /**
   * Add sash window frame, meeting rail, and non-overlapping muntin bars as crisp flat quads
   * 8 cm in front of the recessed glass (inside the cut reveal), plus a projecting stone sill.
   * Zero coplanar overlap between bars and zero buried-box false positives.
   */
  const sashDress = (
    f: Frame,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    cols: number,
    rows: number,
    frameCol: Colour = 'frame',
    sillCol: Colour = 'stone',
    depth = 0.24,
  ) => {
    const w = t1 - t0;
    const h = y1 - y0;
    const tm = (t0 + t1) / 2;
    const fw = 0.08;
    const oF = -depth + 0.09; // 9 cm in front of glass, recessed cleanly inside the reveal

    const fRect = (a0: number, a1: number, b0: number, b1: number) => {
      if (a1 - a0 < 1e-4 || b1 - b0 < 1e-4) return;
      pushQuad3(frameCol, W3(f, a0, b0, oF), W3(f, a1, b0, oF), W3(f, a1, b1, oF), W3(f, a0, b1, oF));
    };

    // Outer frame (non-overlapping 4 strips)
    fRect(t0, t0 + fw, y0, y1);
    fRect(t1 - fw, t1, y0, y1);
    fRect(t0 + fw, t1 - fw, y1 - fw, y1);
    fRect(t0 + fw, t1 - fw, y0, y0 + fw);

    // Horizontal meeting rail (mid-height) + horizontal muntin bars
    const innerT0 = t0 + fw, innerT1 = t1 - fw;
    const innerY0 = y0 + fw, innerY1 = y1 - fw;
    const innerW = innerT1 - innerT0;
    const innerH = innerY1 - innerY0;
    const yMid = y0 + h * 0.48;
    const mw = 0.032;

    // Collect horizontal bar bands (sorted bottom->top) so vertical bars split cleanly between them
    const hBands: [number, number][] = [[yMid - 0.035, yMid + 0.035]];
    for (let r = 1; r < rows; r++) {
      const yr = innerY0 + (innerH * r) / rows;
      if (Math.abs(yr - yMid) < 0.12) continue;
      hBands.push([yr - mw / 2, yr + mw / 2]);
    }
    hBands.sort((a, b) => a[0] - b[0]);
    for (const [b0, b1] of hBands) fRect(innerT0, innerT1, b0, b1);

    // Vertical muntin bars split cleanly between horizontal bands (zero overlap)
    for (let c = 1; c < cols; c++) {
      const tx = innerT0 + (innerW * c) / cols;
      let curY = innerY0;
      for (const [b0, b1] of hBands) {
        fRect(tx - mw / 2, tx + mw / 2, curY, b0);
        curY = b1;
      }
      fRect(tx - mw / 2, tx + mw / 2, curY, innerY1);
    }

    // Projecting sill (proud of wall plane with sink=0 so zero coplanar overlap with cut reveal)
    slab(f, tm, y0 - 0.11, w + 0.12, 0.10, 0.10, sillCol, 0, 0.0);
  };

  /** Rusticated corner pilaster (geblokte hoeklisenen) at wall position tc. */
  const rusticatedPilaster = (f: Frame, tc: number, y0: number, y1: number, w = 0.64, out = 0) => {
    const step = 0.44;
    let idx = 0;
    for (let y = y0; y < y1 - 0.1; y += step) {
      const bh = Math.min(step - 0.06, y1 - y);
      const proud = idx % 2 === 0 ? 0.095 : 0.065;
      slab(f, tc, y, w, bh, proud, 'greyBrick', out, 0.04);
      idx++;
    }
  };

  /** Continuous cream-white frieze + bracketed modillion cornice (klossen) along a wall. */
  const corniceBand = (f: Frame, t0: number, t1: number, yBase: number, out = 0, withBrackets = true) => {
    const w = t1 - t0;
    const tm = (t0 + t1) / 2;
    // Lower architrave moulding (distinct sinks avoid any coplanar back faces)
    slab(f, tm, yBase, w - 0.04, 0.09, 0.14, 'ochre', out, 0.03);
    // Smooth white frieze
    slab(f, tm, yBase + 0.10, w - 0.04, 0.39, 0.09, 'ochre', out, 0.05);
    // Upper frieze bead
    slab(f, tm, yBase + 0.50, w - 0.04, 0.07, 0.16, 'ochre', out, 0.02);
    // Bracketed modillion cornice (klossen)
    if (withBrackets) {
      const nB = Math.max(2, Math.round(w / 0.56));
      for (let i = 0; i <= nB; i++) {
        const tb = t0 + 0.22 + ((w - 0.44) * i) / Math.max(1, nB);
        slab(f, tb, yBase + 0.58, 0.12, 0.13, 0.28, 'ochre', out, 0.04);
      }
    }
    // Projecting crown soffit & fascia
    slab(f, tm, yBase + 0.72, w + 0.18, 0.13, 0.36, 'ochre', out, 0.06);
    slab(f, tm, yBase + 0.86, w + 0.26, 0.10, 0.44, 'ochre', out, 0.01);
  };

  /** Triangular classical pediment (fronton) centred at tc, spanning [tc-w/2, tc+w/2], base at yBase, peak at yBase+h. */
  const buildPediment = (f: Frame, tc: number, w: number, yBase: number, h: number, out: number) => {
    const hw = w / 2;
    // Recessed tympanum triangle
    const tymp = new T.Shape();
    tymp.moveTo(tc - hw + 0.22, yBase);
    tymp.lineTo(tc + hw - 0.22, yBase);
    tymp.lineTo(tc, yBase + h - 0.16);
    tymp.closePath();
    relief(f, tymp, 0.22, 'ochre', out, 0.06);

    // Bold raking cornice slopes (left and right); corniceBand below already forms the horizontal bed
    const slopeLen = Math.hypot(hw + 0.18, h + 0.12);
    const angle = Math.atan2(h + 0.12, hw + 0.18);
    for (const side of [-1, 1]) {
      const bar = new T.BoxGeometry(slopeLen, 0.22, 0.44);
      bar.rotateZ(-side * angle);
      bar.translate(tc + side * (hw / 2 + 0.04), yBase + h / 2 + 0.08, 0.18);
      add(place(bar, f, 0, 0, out), 'ochre');
    }
  };

  /** Wrought-iron balcony railing around [tc-w/2..tc+w/2], projecting depth d from wall plane out. */
  const ironRailing = (f: Frame, tc: number, w: number, d: number, y0: number, h: number, out: number) => {
    const hw = w / 2;
    const post = 0.045;
    slab(f, tc, y0 + h - 0.04, w, 0.045, 0.045, 'bronze', out + d - 0.04, 0);
    slab(f, tc, y0 + 0.06, w, 0.035, 0.035, 'bronze', out + d - 0.04, 0);
    const nFront = Math.max(6, Math.round(w / 0.18));
    for (let i = 0; i <= nFront; i++) {
      const tb = tc - hw + (w * i) / nFront;
      slab(f, tb, y0, i === 0 || i === nFront ? post : 0.028, h, 0.032, 'bronze', out + d - 0.035, 0);
    }
    for (const side of [-1, 1]) {
      const ts = tc + side * (hw - 0.02);
      slab(f, ts, y0 + h - 0.04, 0.045, 0.045, d, 'bronze', out, 0.02);
      slab(f, ts, y0 + 0.06, 0.035, 0.035, d, 'bronze', out, 0.02);
      const nSide = Math.max(3, Math.round(d / 0.18));
      for (let i = 1; i < nSide; i++) {
        slab(f, ts, y0, 0.028, h, 0.028, 'bronze', out + (d * i) / nSide, 0);
      }
    }
  };

  /** Side return cheeks closing a projecting risalit back to the main wall plane. */
  const risalitCheeks = (f: Frame, tLeft: number, tRight: number, y0: number, y1: number, proj: number, col: Colour) => {
    // Left cheek (facing -t)
    pushQuad3(col, W3(f, tLeft, y0, 0), W3(f, tLeft, y0, proj), W3(f, tLeft, y1, proj), W3(f, tLeft, y1, 0));
    // Right cheek (facing +t)
    pushQuad3(col, W3(f, tRight, y0, proj), W3(f, tRight, y0, 0), W3(f, tRight, y1, 0), W3(f, tRight, y1, proj));
  };

  // =========================================================================
  // VOLUME A: 1777 RECHTHUIS WATERGRAAFSMEER
  // =========================================================================
  const EAVES_Y = 9.52;
  const WALL_TOP = 8.62;
  const RIDGE_Y = 13.30;

  const fNE = makeFrame(E_MAIN, N);      // 15.94 m along Middenweg (bearing ~49)
  const fNW = makeFrame(N, W);           // 21.51 m along Ringdijk (bearing ~321)
  const fSW = makeFrame(W, S_MAIN);      // 16.00 m SW flank (first 13.27m party wall)
  const fSE = makeFrame(S_MAIN, E_MAIN); // 21.65 m SE flank (abuts link below y=4.65)

  // ---- A1. NE Middenweg Front (split into left wing + projecting risalit + right wing) ----
  {
    const L = fNE.len;
    const rc = L / 2; // 7.97 m
    const risW = 5.10;
    const risL = rc - risW / 2;
    const risR = rc + risW / 2;
    const risOut = 0.24;

    // Left wing (0..risL) with 2 bays
    const fLeft = shiftFrame(fNE, 0, 0, risL);
    const leftTs = [2.05, 4.15];
    const leftOps: HoledOpening[] = [];
    for (const tc of leftTs) {
      leftOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 0.72, y1: 3.65, depth: 0.24});
      leftOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.55, y1: 8.15, depth: 0.24});
    }
    emitHoledWall(fLeft, 0, EAVES_Y, leftOps, 'greyBrick', 'greyBrick', 'glass');
    for (const tc of leftTs) {
      sashDress(fLeft, tc - 0.82, tc + 0.82, 0.72, 3.65, 3, 4);
      sashDress(fLeft, tc - 0.82, tc + 0.82, 4.55, 8.15, 4, 6);
    }

    // Right wing (risR..L) with 2 bays
    const fRight = shiftFrame(fNE, risR, 0, L - risR);
    const rightTs = [L - risR - 4.15, L - risR - 2.05];
    const rightOps: HoledOpening[] = [];
    for (const tc of rightTs) {
      rightOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 0.72, y1: 3.65, depth: 0.24});
      rightOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.55, y1: 8.15, depth: 0.24});
    }
    emitHoledWall(fRight, 0, EAVES_Y, rightOps, 'greyBrick', 'greyBrick', 'glass');
    for (const tc of rightTs) {
      sashDress(fRight, tc - 0.82, tc + 0.82, 0.72, 3.65, 3, 4);
      sashDress(fRight, tc - 0.82, tc + 0.82, 4.55, 8.15, 4, 6);
    }

    // Rusticated corner pilasters at both ends of NE front
    rusticatedPilaster(fNE, 0.34, 0.45, WALL_TOP, 0.66);
    rusticatedPilaster(fNE, L - 0.34, 0.45, WALL_TOP, 0.66);

    // Central projecting risalit (w = 5.10 m, proud 0.24 m) + side cheeks
    risalitCheeks(fNE, risL, risR, 0, EAVES_Y, risOut, 'greyBrick');
    const fRis = shiftFrame(fNE, risL, risOut, risW);
    const rMid = risW / 2;
    const risOps: HoledOpening[] = [
      // Ground-floor double entrance doorway + fanlight
      {t0: rMid - 1.05, t1: rMid + 1.05, y0: 0.06, y1: 3.45, depth: 0.34},
      // Upper-floor French doors + 15-pane transom
      {t0: rMid - 1.02, t1: rMid + 1.02, y0: 4.45, y1: 8.10, depth: 0.26},
    ];
    emitHoledWall(fRis, 0, EAVES_Y, risOps, 'greyBrick', ['ochre', 'ochre'], ['glass', 'glass']);

    // Ground-floor entrance door details (double dark doors with lower light panels + oval-lattice fanlight)
    slab(fRis, rMid - 1.12, 0.0, 0.14, 3.55, 0.08, 'ochre', 0, 0.04);
    slab(fRis, rMid + 1.12, 0.0, 0.14, 3.55, 0.08, 'ochre', 0, 0.04);
    slab(fRis, rMid, 3.46, 2.38, 0.14, 0.09, 'ochre', 0, 0.03);
    // Solid dark double door leaves below the fanlight + lower pale panels
    slab(fRis, rMid, 0.08, 2.08, 2.42, 0.06, 'bronze', -0.32, 0);
    slab(fRis, rMid - 0.50, 0.28, 0.62, 1.05, 0.04, 'concrete', -0.25, 0);
    slab(fRis, rMid + 0.50, 0.28, 0.62, 1.05, 0.04, 'concrete', -0.25, 0);
    // Transom bar & decorative oval fanlight ring (glass back is already from holedWall!)
    slab(fRis, rMid, 2.50, 2.08, 0.10, 0.08, 'bronze', -0.28, 0);
    const fanRing = new T.TorusGeometry(0.32, 0.025, 6, 16);
    fanRing.scale(1.6, 0.95, 1);
    add(place(fanRing, fRis, rMid, 3.00, -0.20), 'bronze');
    // Vertical & horizontal fanlight muntins connecting the oval ring to the transom and head
    slab(fRis, rMid, 2.55, 0.04, 0.92, 0.04, 'bronze', -0.22, 0);
    slab(fRis, rMid, 2.98, 2.08, 0.04, 0.04, 'bronze', -0.22, 0);
    // Door threshold step
    slab(fRis, rMid, 0.0, 2.40, 0.10, 0.45, 'stone', 0, 0.04);

    // Tuscan column entrance portico (2 smooth round cream-white Tuscan columns + entablature + iron balcony)
    const portProj = 1.05;
    for (const side of [-1, 1]) {
      const tc = rMid + side * 1.48;
      slab(fRis, tc, 0.0, 0.58, 0.28, 0.58, 'ochre', portProj - 0.55, 0);
      const baseCyl = new T.CylinderGeometry(0.24, 0.27, 0.16, 20);
      baseCyl.translate(0, 0.36, 0);
      add(place(baseCyl, fRis, tc, 0, portProj - 0.26), 'ochre');
      const shaft = new T.CylinderGeometry(0.195, 0.23, 2.86, 20);
      shaft.translate(0, 0.44 + 1.43, 0);
      add(place(shaft, fRis, tc, 0, portProj - 0.26), 'ochre');
      const ech = new T.CylinderGeometry(0.26, 0.20, 0.14, 20);
      ech.translate(0, 3.37, 0);
      add(place(ech, fRis, tc, 0, portProj - 0.26), 'ochre');
      slab(fRis, tc, 3.44, 0.56, 0.11, 0.56, 'ochre', portProj - 0.54, 0);
    }
    // Portico entablature & balcony deck (2 clean stepped slabs, non-overlapping backs)
    slab(fRis, rMid, 3.56, 3.74, 0.56, portProj + 0.14, 'ochre', 0, 0.05);
    slab(fRis, rMid, 4.14, 4.04, 0.22, portProj + 0.26, 'ochre', 0, 0.02);
    ironRailing(fRis, rMid, 3.70, portProj + 0.10, 4.37, 1.02, 0.02);

    // Grand moulded white upper window/door surround (vensteromlijsting)
    slab(fRis, rMid - 1.18, 4.36, 0.32, 3.76, 0.12, 'ochre', 0, 0.05);
    slab(fRis, rMid + 1.18, 4.36, 0.32, 3.76, 0.12, 'ochre', 0, 0.05);
    slab(fRis, rMid, 8.12, 2.74, 0.22, 0.16, 'ochre', 0, 0.05);
    slab(fRis, rMid, 8.34, 2.92, 0.10, 0.22, 'ochre', 0, 0.05);
    // Upper French doors + 15-pane transom
    sashDress(fRis, rMid - 1.02, rMid + 1.02, 4.45, 8.10, 5, 5, 'frame', 'ochre', 0.26);

    // Two vertical carved white relief garlands/festoons flanking the surround
    for (const side of [-1, 1]) {
      const tg = rMid + side * 1.94;
      const topBow = new T.CylinderGeometry(0.11, 0.13, 0.18, 10);
      topBow.rotateX(Math.PI / 2);
      add(place(topBow, fRis, tg, 7.52, 0.06), 'ochre');
      for (let k = 0; k < 5; k++) {
        const rad = 0.11 - k * 0.012;
        const bead = new T.SphereGeometry(rad, 8, 6);
        bead.scale(0.95, 1.55, 0.72);
        add(place(bead, fRis, tg, 7.30 - k * 0.26, 0.06), 'ochre');
      }
    }

    // Continuous white frieze + bracketed cornice across NE front
    corniceBand(fNE, 0, risL, WALL_TOP, 0);
    corniceBand(fNE, risR, L, WALL_TOP, 0);
    corniceBand(fRis, 0, risW, WALL_TOP, 0);

    // Triangular pediment + round black-and-gold Roman-numeral clock
    buildPediment(fRis, rMid, risW + 0.45, EAVES_Y, 1.65, 0);
    const clkY = EAVES_Y + 0.72;
    const dial = new T.CylinderGeometry(0.48, 0.48, 0.10, 24);
    dial.rotateX(Math.PI / 2);
    add(place(dial, fRis, rMid, clkY, 0.24), 'bronze');
    const rim = new T.TorusGeometry(0.47, 0.032, 8, 24);
    add(place(rim, fRis, rMid, clkY, 0.30), 'gold');
    for (let h = 0; h < 12; h++) {
      const a = (h * Math.PI) / 6;
      const tick = new T.BoxGeometry(0.03, 0.11, 0.03);
      tick.rotateZ(-a);
      tick.translate(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.30);
      add(place(tick, fRis, rMid, clkY, 0), 'gold');
    }
    const hrHand = new T.BoxGeometry(0.038, 0.24, 0.035);
    hrHand.translate(0, 0.10, 0.32);
    hrHand.rotateZ(0.95);
    add(place(hrHand, fRis, rMid, clkY, 0), 'gold');
    const minHand = new T.BoxGeometry(0.028, 0.34, 0.035);
    minHand.translate(0, 0.14, 0.33);
    minHand.rotateZ(-0.95);
    add(place(minHand, fRis, rMid, clkY, 0), 'gold');
  }

  // ---- A2. NW Ringdijk Front (split into left wing + 3-bay central projecting risalit + right wing) ----
  {
    const L = fNW.len; // 21.51 m
    const rc = L / 2;  // 10.755 m
    const risW = 8.40;
    const risL = rc - risW / 2;
    const risR = rc + risW / 2;
    const risOut = 0.24;

    // Left wing (0..risL) with 2 bays
    const fLeft = shiftFrame(fNW, 0, 0, risL);
    const leftTs = [2.25, 4.75];
    const leftOps: HoledOpening[] = [];
    for (const tc of leftTs) {
      leftOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 0.72, y1: 3.65, depth: 0.24});
      leftOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.55, y1: 8.15, depth: 0.24});
    }
    emitHoledWall(fLeft, 0, EAVES_Y, leftOps, 'greyBrick', 'greyBrick', 'glass');
    for (const tc of leftTs) {
      sashDress(fLeft, tc - 0.82, tc + 0.82, 0.72, 3.65, 3, 4);
      sashDress(fLeft, tc - 0.82, tc + 0.82, 4.55, 8.15, 4, 6);
    }

    // Right wing (risR..L) with 2 bays
    const fRight = shiftFrame(fNW, risR, 0, L - risR);
    const rightTs = [L - risR - 4.75, L - risR - 2.25];
    const rightOps: HoledOpening[] = [];
    for (const tc of rightTs) {
      rightOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 0.72, y1: 3.65, depth: 0.24});
      rightOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.55, y1: 8.15, depth: 0.24});
    }
    emitHoledWall(fRight, 0, EAVES_Y, rightOps, 'greyBrick', 'greyBrick', 'glass');
    for (const tc of rightTs) {
      sashDress(fRight, tc - 0.82, tc + 0.82, 0.72, 3.65, 3, 4);
      sashDress(fRight, tc - 0.82, tc + 0.82, 4.55, 8.15, 4, 6);
    }

    // Rusticated corner pilasters at both ends of NW front
    rusticatedPilaster(fNW, 0.34, 0.45, WALL_TOP, 0.66);
    rusticatedPilaster(fNW, L - 0.34, 0.45, WALL_TOP, 0.66);

    // Carved white gable stone (gevelsteen / swan coat-of-arms) above bay 1 ground-floor window
    const gsT = leftTs[0];
    slab(fNW, gsT, 3.78, 0.62, 0.66, 0.10, 'ochre', 0, 0.04);
    const shield = new T.CylinderGeometry(0.22, 0.18, 0.06, 12);
    shield.rotateX(Math.PI / 2);
    add(place(shield, fNW, gsT, 4.10, 0.12), 'stone');

    // Central 3-bay projecting risalit (w = 8.40 m, proud 0.24 m) + side cheeks
    risalitCheeks(fNW, risL, risR, 0, EAVES_Y, risOut, 'greyBrick');
    const fRis = shiftFrame(fNW, risL, risOut, risW);
    const bayTs = [1.55, 4.20, 6.85]; // bays 3, 4, 5
    const risOps: HoledOpening[] = [
      {t0: bayTs[0] - 0.82, t1: bayTs[0] + 0.82, y0: 0.72, y1: 3.65, depth: 0.24},
      {t0: bayTs[1] - 0.82, t1: bayTs[1] + 0.82, y0: 0.72, y1: 3.65, depth: 0.24},
      // Bay 5 deeply recessed entrance doorway (Ringdijk 1)
      {t0: bayTs[2] - 0.86, t1: bayTs[2] + 0.86, y0: 0.06, y1: 3.68, depth: 0.72},
      // Bays 3, 4, 5 upper-floor tall 24-pane sash windows
      {t0: bayTs[0] - 0.82, t1: bayTs[0] + 0.82, y0: 4.55, y1: 8.15, depth: 0.24},
      {t0: bayTs[1] - 0.82, t1: bayTs[1] + 0.82, y0: 4.55, y1: 8.15, depth: 0.24},
      {t0: bayTs[2] - 0.82, t1: bayTs[2] + 0.82, y0: 4.55, y1: 8.15, depth: 0.24},
    ];
    emitHoledWall(
      fRis, 0, EAVES_Y, risOps, 'greyBrick',
      'greyBrick',
      'glass',
    );
    sashDress(fRis, bayTs[0] - 0.82, bayTs[0] + 0.82, 0.72, 3.65, 3, 4);
    sashDress(fRis, bayTs[1] - 0.82, bayTs[1] + 0.82, 0.72, 3.65, 3, 4);
    for (const tb of bayTs) sashDress(fRis, tb - 0.82, tb + 0.82, 4.55, 8.15, 4, 6);

    // Bay 5 recessed doorway dress: stone threshold, inner white frame, dark glazed door stiles/rails, iron transom grille
    const dt = bayTs[2];
    slab(fRis, dt, 0.02, 1.66, 0.12, 0.68, 'stone', -0.70, 0);
    slab(fRis, dt - 0.68, 0.14, 0.14, 2.52, 0.08, 'ochre', -0.70, 0);
    slab(fRis, dt + 0.68, 0.14, 0.14, 2.52, 0.08, 'ochre', -0.70, 0);
    slab(fRis, dt, 2.66, 1.66, 0.10, 0.09, 'ochre', -0.70, 0);
    // Dark bronze door leaf: solid lower kick panel + vertical stiles + glazing rails (matches w02-321.alt.jpg)
    slab(fRis, dt, 0.14, 1.24, 0.88, 0.06, 'bronze', -0.66, 0);
    slab(fRis, dt - 0.56, 0.14, 0.14, 2.52, 0.06, 'bronze', -0.66, 0);
    slab(fRis, dt + 0.56, 0.14, 0.14, 2.52, 0.06, 'bronze', -0.66, 0);
    slab(fRis, dt, 1.02, 0.06, 1.64, 0.05, 'bronze', -0.66, 0);
    slab(fRis, dt, 1.56, 1.12, 0.05, 0.05, 'bronze', -0.66, 0);
    slab(fRis, dt, 2.10, 1.12, 0.05, 0.05, 'bronze', -0.66, 0);
    slab(fRis, dt, 2.58, 1.24, 0.08, 0.06, 'bronze', -0.66, 0);
    // Decorative iron transom grille near outer reveal
    slab(fRis, dt, 2.75, 1.68, 0.05, 0.05, 'bronze', -0.14, 0);
    for (let k = -2; k <= 2; k++) {
      slab(fRis, dt + k * 0.30, 2.80, 0.03, 0.84, 0.03, 'bronze', -0.14, 0);
    }

    // Iron wall anchors (muurankers) between ground and upper storeys on NW Ringdijk facade
    for (const ta of [3.50, 17.95, 15.10, 6.20]) {
      slab(fNW, ta, 3.55, 0.05, 0.75, 0.06, 'bronze', 0, 0.02);
    }

    // Continuous white frieze + bracketed cornice across NW front
    corniceBand(fNW, 0, risL, WALL_TOP, 0);
    corniceBand(fNW, risR, L, WALL_TOP, 0);
    corniceBand(fRis, 0, risW, WALL_TOP, 0);

    // Triangular pediment + carved white oval cartouche/wreath + flanking floral scroll reliefs
    buildPediment(fRis, risW / 2, risW + 0.50, EAVES_Y, 1.95, 0);
    const cartY = EAVES_Y + 0.78;
    const wreath = new T.TorusGeometry(0.46, 0.09, 8, 20);
    wreath.scale(1.12, 0.92, 0.75);
    add(place(wreath, fRis, risW / 2, cartY, 0.25), 'ochre');
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const sc = new T.TorusGeometry(0.14 - k * 0.02, 0.04, 6, 12);
        add(place(sc, fRis, risW / 2 + side * (0.85 + k * 0.42), cartY - 0.18 - k * 0.12, 0.24), 'ochre');
      }
    }

    // Twin white-framed 2-light dormers standing cleanly ABOVE the NW hip slope (slope at o=-1.25 is y=10.87)
    for (const td of [5.35, L - 5.35]) {
      const fDorm = shiftFrame(fNW, td - 0.92, -1.25, 1.84);
      const dY0 = 10.90;
      const dY1 = 12.42;
      emitHoledWall(
        fDorm, dY0, dY1,
        [{t0: 0.22, t1: 1.62, y0: dY0 + 0.16, y1: dY1 - 0.16, depth: 0.20}],
        'ochre', 'ochre', 'glass',
      );
      sashDress(fDorm, 0.22, 1.62, dY0 + 0.16, dY1 - 0.16, 4, 3, 'frame', 'ochre', 0.20);
      slab(fDorm, 0.92, dY1, 2.04, 0.14, 0.28, 'ochre', 0, 0.04);
      // Open-bottom dormer cheek sides extending down into the roof slope + flat slate top (zero detached-minor, zero inverted roof)
      const dBack = -1.65;
      pushQuad3('ochre', W3(fDorm, 0, dY0 - 0.35, dBack), W3(fDorm, 0, dY0 - 0.35, 0), W3(fDorm, 0, dY1, 0), W3(fDorm, 0, dY1, dBack));
      pushQuad3('ochre', W3(fDorm, 1.84, dY0 - 0.35, 0), W3(fDorm, 1.84, dY0 - 0.35, dBack), W3(fDorm, 1.84, dY1, dBack), W3(fDorm, 1.84, dY1, 0));
      pushUpQuad('slate', W3(fDorm, 0, dY1, 0), W3(fDorm, 1.84, dY1, 0), W3(fDorm, 1.84, dY1, dBack), W3(fDorm, 0, dY1, dBack));
    }
  }

  // ---- A3. SW Flank of Rechthuis (first 13.27m party wall against 0363100012167192; last 2.73m exposed courtyard) ----
  {
    const L = fSW.len; // 16.00 m
    const swOps: HoledOpening[] = [
      {t0: L - 1.95, t1: L - 0.75, y0: 0.85, y1: 3.45, depth: 0.24},
      {t0: L - 1.95, t1: L - 0.75, y0: 4.70, y1: 7.90, depth: 0.24},
    ];
    emitHoledWall(fSW, 0, EAVES_Y, swOps, 'greyBrick', 'greyBrick', 'glass');
    sashDress(fSW, L - 1.95, L - 0.75, 0.85, 3.45, 2, 3);
    sashDress(fSW, L - 1.95, L - 0.75, 4.70, 7.90, 2, 4);
  }

  // ---- A4. SE Flank of Rechthuis (courtyard notch w05-141 at t=0..5.09; above 1-storey link at y>4.65) ----
  {
    const L = fSE.len; // 21.65 m
    const seOps: HoledOpening[] = [
      {t0: 1.05, t1: 2.35, y0: 0.85, y1: 3.45, depth: 0.24},
      {t0: 3.10, t1: 4.40, y0: 0.85, y1: 3.45, depth: 0.24},
    ];
    for (const tc of [2.4, 6.2, 10.2, 14.2, 18.2]) {
      seOps.push({t0: tc - 0.78, t1: tc + 0.78, y0: 5.05, y1: 8.05, depth: 0.24});
    }
    emitHoledWall(fSE, 0, EAVES_Y, seOps, 'greyBrick', 'greyBrick', 'glass');
    sashDress(fSE, 1.05, 2.35, 0.85, 3.45, 2, 3);
    sashDress(fSE, 3.10, 4.40, 0.85, 3.45, 2, 3);
    for (const tc of [2.4, 6.2, 10.2, 14.2, 18.2]) {
      sashDress(fSE, tc - 0.78, tc + 0.78, 5.05, 8.05, 3, 4);
    }
    corniceBand(fSE, 0, L, WALL_TOP, 0, false);
  }

  // ---- A5. Hipped Roof (Schilddak), Roof Pavilion (Dakuitbouw), Cupola (Koepeltorentje), & Twin Copper Chimneys ----
  {
    const quadPt = (u: number, v: number): V2 => {
      const a0 = E_MAIN[0] + (N[0] - E_MAIN[0]) * u;
      const a1 = E_MAIN[1] + (N[1] - E_MAIN[1]) * u;
      const b0 = S_MAIN[0] + (W[0] - S_MAIN[0]) * u;
      const b1 = S_MAIN[1] + (W[1] - S_MAIN[1]) * u;
      return [a0 + (b0 - a0) * v, a1 + (b1 - a1) * v];
    };

    const e0 = quadPt(0, 0);
    const e1 = quadPt(1, 0);
    const e2 = quadPt(1, 1);
    const e3 = quadPt(0, 1);
    const r0 = quadPt(0.30, 0.22);
    const r1 = quadPt(0.70, 0.22);
    const r2 = quadPt(0.70, 0.78);
    const r3 = quadPt(0.30, 0.78);

    const p3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
    pushUpQuad('slate', p3(e0, EAVES_Y), p3(e1, EAVES_Y), p3(r1, RIDGE_Y), p3(r0, RIDGE_Y));
    pushUpQuad('slate', p3(e1, EAVES_Y), p3(e2, EAVES_Y), p3(r2, RIDGE_Y), p3(r1, RIDGE_Y));
    pushUpQuad('slate', p3(e2, EAVES_Y), p3(e3, EAVES_Y), p3(r3, RIDGE_Y), p3(r2, RIDGE_Y));
    pushUpQuad('slate', p3(e3, EAVES_Y), p3(e0, EAVES_Y), p3(r0, RIDGE_Y), p3(r3, RIDGE_Y));
    pushUpQuad('slate', p3(r0, RIDGE_Y), p3(r1, RIDGE_Y), p3(r2, RIDGE_Y), p3(r3, RIDGE_Y));

    // Steep hipped slate roof pavilion (dakuitbouw) near Middenweg front
    const pvB = [quadPt(0.33, 0.05), quadPt(0.67, 0.05), quadPt(0.67, 0.38), quadPt(0.33, 0.38)];
    const pvT = [quadPt(0.43, 0.14), quadPt(0.57, 0.14), quadPt(0.57, 0.29), quadPt(0.43, 0.29)];
    const pvY0 = 10.60;
    const pvY1 = 13.95;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      pushUpQuad('slate', p3(pvB[i], pvY0), p3(pvB[j], pvY0), p3(pvT[j], pvY1), p3(pvT[i], pvY1));
    }
    pushUpQuad('slate', p3(pvT[0], pvY1), p3(pvT[1], pvY1), p3(pvT[2], pvY1), p3(pvT[3], pvY1));

    // Small horizontal 3-pane white dormer centred on the pavilion NE slope above the clock pediment
    const fSmallD = shiftFrame(fNE, fNE.len / 2 - 0.82, -1.85, 1.64);
    emitHoledWall(
      fSmallD, 12.15, 12.92,
      [{t0: 0.16, t1: 1.48, y0: 12.26, y1: 12.80, depth: 0.18}],
      'ochre', 'ochre', 'glass',
    );
    sashDress(fSmallD, 0.16, 1.48, 12.26, 12.80, 3, 1, 'frame', 'ochre', 0.18);
    slab(fSmallD, 0.82, 12.92, 1.78, 0.10, 0.22, 'ochre', 0, 0.04);
    // Open-bottom side cheeks extending down into the pavilion slope & top cap behind the small dormer
    pushQuad3('ochre', W3(fSmallD, 0, 11.75, -1.40), W3(fSmallD, 0, 11.75, 0), W3(fSmallD, 0, 12.92, 0), W3(fSmallD, 0, 12.92, -1.40));
    pushQuad3('ochre', W3(fSmallD, 1.64, 11.75, 0), W3(fSmallD, 1.64, 11.75, -1.40), W3(fSmallD, 1.64, 12.92, -1.40), W3(fSmallD, 1.64, 12.92, 0));
    pushUpQuad('slate', W3(fSmallD, 0, 12.92, 0), W3(fSmallD, 1.64, 12.92, 0), W3(fSmallD, 1.64, 12.92, -1.40), W3(fSmallD, 0, 12.92, -1.40));

    // Octagonal open cupola / bell-turret (koepeltorentje) centred atop the roof pavilion
    const cupC = quadPt(0.50, 0.215);
    const cupRot = Math.atan2(fNE.t[1], fNE.t[0]);
    const placeCupCol = (g: T.BufferGeometry, col: Colour) => {
      g.rotateY(-cupRot);
      g.translate(cupC[0], 0, cupC[1]);
      add(g, col);
    };

    const skirt = new T.CylinderGeometry(1.08, 1.42, 0.82, 8, 1, true);
    skirt.translate(0, 14.26, 0);
    placeCupCol(skirt, 'slate');
    const plinth = new T.CylinderGeometry(1.12, 1.12, 0.30, 8);
    plinth.translate(0, 14.80, 0);
    placeCupCol(plinth, 'bronze');
    const bSill = new T.CylinderGeometry(1.18, 1.14, 0.16, 8);
    bSill.translate(0, 15.03, 0);
    placeCupCol(bSill, 'ochre');
    const pierR = 0.98;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const pier = new T.BoxGeometry(0.24, 1.24, 0.24);
      pier.rotateY(-a);
      pier.translate(Math.cos(a) * pierR, 15.72, Math.sin(a) * pierR);
      placeCupCol(pier, 'ochre');
      // Arched spandrel haunches between adjacent piers forming 8 arched belfry heads
      const aMid = (i * Math.PI) / 4;
      const spandrelL = new T.BoxGeometry(0.18, 0.24, 0.20);
      spandrelL.rotateZ(0.45);
      spandrelL.rotateY(-aMid + Math.PI / 2);
      spandrelL.translate(Math.cos(aMid - 0.18) * pierR, 16.06, Math.sin(aMid - 0.18) * pierR);
      placeCupCol(spandrelL, 'ochre');
      const spandrelR = new T.BoxGeometry(0.18, 0.24, 0.20);
      spandrelR.rotateZ(-0.45);
      spandrelR.rotateY(-aMid + Math.PI / 2);
      spandrelR.translate(Math.cos(aMid + 0.18) * pierR, 16.06, Math.sin(aMid + 0.18) * pierR);
      placeCupCol(spandrelR, 'ochre');
    }
    const bellFloor = new T.CylinderGeometry(0.84, 0.84, 0.12, 8);
    bellFloor.translate(0, 15.12, 0);
    placeCupCol(bellFloor, 'bronze');
    const bellBody = new T.CylinderGeometry(0.18, 0.34, 0.48, 16);
    bellBody.translate(0, 15.72, 0);
    placeCupCol(bellBody, 'gold');
    const bellYoke = new T.BoxGeometry(0.85, 0.14, 0.14);
    bellYoke.translate(0, 15.96, 0);
    placeCupCol(bellYoke, 'bronze');
    const bellHanger = new T.CylinderGeometry(0.05, 0.05, 0.38, 8);
    bellHanger.translate(0, 16.12, 0);
    placeCupCol(bellHanger, 'bronze');
    const bFrieze = new T.CylinderGeometry(1.16, 1.14, 0.24, 8);
    bFrieze.translate(0, 16.34, 0);
    placeCupCol(bFrieze, 'ochre');
    const bCorn = new T.CylinderGeometry(1.30, 1.18, 0.14, 8);
    bCorn.translate(0, 16.53, 0);
    placeCupCol(bCorn, 'ochre');
    // Weathered grey lead/zinc ogee dome (matches ref-ne.jpg; verdigris copper stays on chimney caps)
    const dome1 = new T.CylinderGeometry(0.88, 1.22, 0.44, 8, 1, true);
    dome1.translate(0, 16.82, 0);
    placeCupCol(dome1, 'slate');
    const dome2 = new T.CylinderGeometry(0.08, 0.88, 0.42, 8, 1, true);
    dome2.translate(0, 17.25, 0);
    placeCupCol(dome2, 'slate');
    const finialBall = new T.SphereGeometry(0.14, 12, 8);
    finialBall.translate(0, 17.48, 0);
    placeCupCol(finialBall, 'ochre');
    const spire = new T.CylinderGeometry(0.025, 0.05, 0.68, 10);
    spire.translate(0, 17.88, 0);
    placeCupCol(spire, 'ochre');

    // Two brick chimneys flanking the pavilion left & right with verdigris-copper pyramid caps
    for (const uCh of [0.22, 0.78]) {
      const chP = quadPt(uCh, 0.25);
      const addCh = (g: T.BufferGeometry, col: Colour) => {
        g.rotateY(-cupRot);
        g.translate(chP[0], 0, chP[1]);
        add(g, col);
      };
      const shaft = new T.BoxGeometry(0.96, 2.30, 0.96);
      shaft.translate(0, 12.40, 0);
      addCh(shaft, 'brick');
      const cap = new T.BoxGeometry(1.18, 0.22, 1.18);
      cap.translate(0, 13.65, 0);
      addCh(cap, 'bronze');
      const pyr = new T.ConeGeometry(0.82, 0.62, 4, 1, true);
      pyr.rotateY(Math.PI / 4);
      pyr.translate(0, 14.07, 0);
      addCh(pyr, 'copper');
      const chFin = new T.SphereGeometry(0.09, 8, 6);
      chFin.translate(0, 14.37, 0);
      addCh(chFin, 'copper');
    }
  }

  // =========================================================================
  // VOLUME B: 1-STOREY FLAT-ROOFED LINK (TRIB3 ENTRANCE, y = 0..4.95 m)
  // =========================================================================
  {
    const LINK_H = 4.95;
    const LINK_ROOF = 4.65;
    const fLinkNE = makeFrame(L_SE, L_NE); // 6.91 m along Middenweg
    const fLinkSW = makeFrame(C_NW, C_SW); // 5.72 m along rear courtyard

    const lMid = fLinkNE.len / 2;
    const linkNeOps: HoledOpening[] = [
      {t0: lMid - 2.45, t1: lMid - 1.05, y0: 0.72, y1: 3.30, depth: 0.26},
      {t0: lMid - 0.62, t1: lMid + 0.62, y0: 0.05, y1: 3.30, depth: 0.32},
      {t0: lMid + 1.05, t1: lMid + 2.45, y0: 0.72, y1: 3.30, depth: 0.26},
    ];
    emitHoledWall(fLinkNE, 0, LINK_H, linkNeOps, 'greyBrick', 'bronze', 'glass');
    for (const [t0, t1] of [[lMid - 2.45, lMid - 1.05], [lMid + 1.05, lMid + 2.45]]) {
      sashDress(fLinkNE, t0, t1, 0.72, 3.30, 1, 2, 'bronze', 'stone', 0.26);
    }
    // Central dark door rails & lower panel in front of holedWall glass
    slab(fLinkNE, lMid, 0.08, 1.22, 0.88, 0.06, 'bronze', -0.28, 0);
    slab(fLinkNE, lMid, 2.38, 1.22, 0.14, 0.06, 'bronze', -0.28, 0);

    // Moulded 3-panel dark parapet/attic cornice (greyBrick trim, non-overlapping sinks)
    slab(fLinkNE, lMid, 3.82, fLinkNE.len + 0.06, 0.13, 0.14, 'greyBrick', 0, 0.05);
    slab(fLinkNE, lMid, 4.82, fLinkNE.len + 0.10, 0.13, 0.16, 'greyBrick', 0, 0.02);
    for (const pt of [0.22, lMid - 1.05, lMid + 1.05, fLinkNE.len - 0.22]) {
      slab(fLinkNE, pt, 3.96, 0.24, 0.85, 0.10, 'greyBrick', 0, 0.03);
    }

    // Small return wall connecting L_NE to E_MAIN
    const fRet = makeFrame(L_NE, E_MAIN);
    emitHoledWall(fRet, 0, LINK_H, [], 'greyBrick', 'greyBrick', 'greyBrick');

    // Rear courtyard SW wall (w04-228, inferred): 2 cut-in white-framed sash windows
    const linkSwOps: HoledOpening[] = [
      {t0: 0.95, t1: 2.35, y0: 0.85, y1: 3.30, depth: 0.24},
      {t0: 3.35, t1: 4.75, y0: 0.85, y1: 3.30, depth: 0.24},
    ];
    emitHoledWall(fLinkSW, 0, LINK_H, linkSwOps, 'greyBrick', 'greyBrick', 'glass');
    sashDress(fLinkSW, 0.95, 2.35, 0.85, 3.30, 2, 3);
    sashDress(fLinkSW, 3.35, 4.75, 0.85, 3.30, 2, 3);

    // Flat bitumen roof deck of the 1-storey link (upward-facing)
    pushUpQuad(
      'slate',
      [L_NE[0], LINK_ROOF, L_NE[1]],
      [L_SE[0], LINK_ROOF, L_SE[1]],
      [C_SW[0], LINK_ROOF, C_SW[1]],
      [C_NW[0], LINK_ROOF, C_NW[1]],
    );
  }

  // =========================================================================
  // VOLUME C: 1911 SE WING (MIDDENWEG 6-10, y = 0..15.05 m front / 12.00 m rear)
  // =========================================================================
  {
    const FRONT_EAVES = 13.95;
    const FRONT_TOP = 15.05;
    const REAR_TOP = 12.00;
    const GF_H = 4.15;

    const f19NE = makeFrame(W19_SE, W19_NE);         // 10.12 m Middenweg front
    const f19SW = makeFrame(W19_NW_REAR, W19_SW);    // 11.76 m rear courtyard (inferred)
    const f19SE = makeFrame(W19_SW, W19_SE);         // 16.89 m SE party wall against 0363100012161043
    const f19NW = makeFrame(W19_NE, W19_NW_REAR);    // 17.07 m NW plastered flank above 1-storey link

    // ---- C1. Ground-floor pale rough natural-stone arcade with 2 wide segmental arches ----
    const archCuts: ArchOpening[] = [
      {t0: 0.55, t1: 4.85, y0: 0.05, y1: 3.55, depth: 0.36, kind: 'segmental', rise: 0.62},
      {t0: 5.55, t1: 9.25, y0: 0.05, y1: 3.45, depth: 0.36, kind: 'segmental', rise: 0.56},
    ];
    const aw = archOpeningWall(f19NE.len, 0, GF_H, archCuts);
    for (const t of aw.face) triF(f19NE, t, 'stone');
    aw.reveals.forEach(ts => ts.forEach(t => triF(f19NE, t, 'stone')));
    aw.backs.forEach(ts => ts.forEach(t => triF(f19NE, t, 'glass')));
    // Recessed dark shopfront frames + doors inside both arches
    for (const [t0, t1, doorSide] of [[0.55, 4.85, 0], [5.55, 9.25, 1]] as [number, number, number][]) {
      const dw = 1.05;
      const dt = doorSide === 0 ? t0 + dw / 2 + 0.08 : t1 - dw / 2 - 0.08;
      slab(f19NE, dt, 0.08, dw, 2.65, 0.08, 'bronze', -0.28, 0);
      const wSpan = t1 - t0;
      for (let k = 1; k <= 3; k++) {
        slab(f19NE, t0 + (wSpan * k) / 4, 0.12, 0.08, 2.95, 0.08, 'bronze', -0.27, 0);
      }
      slab(f19NE, (t0 + t1) / 2, 2.75, wSpan - 0.12, 0.09, 0.08, 'bronze', -0.27, 0);
    }
    // Black projecting TRIB3 blade sign between the two arches
    slab(f19NE, 5.20, 3.25, 0.10, 0.78, 0.65, 'bronze', 0, 0.04);

    // ---- C2. Upper NE front (y = 4.15..13.95 m): dark charcoal brick + flanking windows + 3rd-floor balcony doors ----
    const erker1T = 3.65;
    const erker2T = 7.45;
    const ne19Ops: HoledOpening[] = [
      {t0: 0.65, t1: 1.75, y0: 4.85, y1: 6.95, depth: 0.24},
      {t0: 0.65, t1: 1.75, y0: 8.15, y1: 10.15, depth: 0.24},
      {t0: 8.85, t1: 9.75, y0: 4.85, y1: 6.95, depth: 0.24},
      {t0: 8.85, t1: 9.75, y0: 8.15, y1: 10.15, depth: 0.24},
      {t0: erker1T - 1.15, t1: erker1T + 1.15, y0: 11.20, y1: 13.40, depth: 0.24},
      {t0: erker2T - 1.05, t1: erker2T + 1.05, y0: 11.20, y1: 13.40, depth: 0.24},
    ];
    emitHoledWall(f19NE, GF_H, FRONT_EAVES, ne19Ops, 'greyBrick', 'greyBrick', 'glass');
    for (const [t0, t1, y0, y1] of [
      [0.65, 1.75, 4.85, 6.95], [0.65, 1.75, 8.15, 10.15],
      [8.85, 9.75, 4.85, 6.95], [8.85, 9.75, 8.15, 10.15],
    ]) {
      sashDress(f19NE, t0, t1, y0, y1, 1, 2);
      slab(f19NE, (t0 + t1) / 2, y1 + 0.02, t1 - t0 + 0.22, 0.16, 0.09, 'ochre', 0, 0.04);
    }
    for (const [tStart, tEnd] of [[0.65, 1.75], [8.85, 9.75]]) {
      for (let k = 0; k < 5; k++) {
        slab(f19NE, tStart + 0.08 + ((tEnd - tStart - 0.16) * k) / 4, 10.55, 0.08, 0.16, 0.09, 'ochre', 0, 0.03);
      }
    }
    sashDress(f19NE, erker1T - 1.15, erker1T + 1.15, 11.20, 13.40, 3, 2, 'frame', 'ochre', 0.24);
    sashDress(f19NE, erker2T - 1.05, erker2T + 1.05, 11.20, 13.40, 3, 2, 'frame', 'ochre', 0.24);
    ironRailing(f19NE, erker1T, 2.35, 0.85, 11.05, 0.96, 0.02);
    ironRailing(f19NE, erker2T, 2.15, 0.85, 11.05, 0.96, 0.02);

    // ---- C3. Twin 2-storey white-painted 3-sided polygonal bay windows (erkers, y = 4.28..11.05 m) ----
    const buildErker = (tc: number, baseW: number, frontW: number, proj: number) => {
      const y0 = 4.28;
      const yMid = 7.65;
      const y1 = 11.05;
      const pt = (tl: number, ol: number): V2 => [
        f19NE.o[0] + f19NE.t[0] * tl + f19NE.n[0] * ol,
        f19NE.o[1] + f19NE.t[1] * tl + f19NE.n[1] * ol,
      ];
      const p0 = pt(tc - baseW / 2, 0.0);
      const p1 = pt(tc - frontW / 2, proj);
      const p2 = pt(tc + frontW / 2, proj);
      const p3v = pt(tc + baseW / 2, 0.0);

      for (const [a, c, cols] of [[p0, p1, 1], [p1, p2, 2], [p2, p3v, 1]] as [V2, V2, number][]) {
        const ff = makeFrame(a, c);
        const pad = 0.14;
        const ops: HoledOpening[] = [
          {t0: pad, t1: ff.len - pad, y0: y0 + 0.92, y1: yMid - 0.16, depth: 0.18},
          {t0: pad, t1: ff.len - pad, y0: yMid + 0.92, y1: y1 - 0.18, depth: 0.18},
        ];
        emitHoledWall(ff, y0, y1, ops, 'ochre', 'ochre', 'glass');
        sashDress(ff, pad, ff.len - pad, y0 + 0.92, yMid - 0.16, cols, 2, 'frame', 'ochre', 0.18);
        sashDress(ff, pad, ff.len - pad, yMid + 0.92, y1 - 0.18, cols, 2, 'frame', 'ochre', 0.18);
        slab(ff, ff.len / 2, y0 - 0.08, ff.len - 0.02, 0.10, 0.09, 'ochre', 0, 0.0);
        slab(ff, ff.len / 2, yMid - 0.07, ff.len - 0.02, 0.14, 0.10, 'ochre', 0, 0.0);
        slab(ff, ff.len / 2, y1 - 0.04, ff.len - 0.02, 0.10, 0.11, 'ochre', 0, 0.0);
      }
      // Downward-facing soffit + upward-facing balcony deck cap (offset from cornice bands)
      pushQuad3('ochre', [p0[0], y0 - 0.08, p0[1]], [p3v[0], y0 - 0.08, p3v[1]], [p2[0], y0 - 0.08, p2[1]], [p1[0], y0 - 0.08, p1[1]]);
      pushUpQuad('ochre', [p0[0], y1 + 0.06, p0[1]], [p1[0], y1 + 0.06, p1[1]], [p2[0], y1 + 0.06, p2[1]], [p3v[0], y1 + 0.06, p3v[1]]);
    };
    buildErker(erker1T, 2.55, 1.48, 0.88);
    buildErker(erker2T, 2.35, 1.45, 0.88);

    // Top eaves cornice across 1911 NE front
    slab(f19NE, f19NE.len / 2, FRONT_EAVES - 0.16, f19NE.len + 0.24, 0.22, 0.30, 'ochre', 0, 0.05);

    // ---- C4. SE Party Wall (plain closed greyBrick abutting BAG 0363100012161043) ----
    emitHoledWall(f19SE, 0, REAR_TOP, [], 'greyBrick', 'greyBrick', 'greyBrick');
    const f19SEFront = shiftFrame(f19SE, f19SE.len - 9.5, 0, 9.5);
    emitHoledWall(f19SEFront, REAR_TOP, FRONT_EAVES, [], 'greyBrick', 'greyBrick', 'greyBrick');

    // ---- C5. NW Plastered Flank Wall (visible above the 1-storey link in w01-50.jpg) ----
    const nwFrontLen = 9.5;
    const f19NWFront = shiftFrame(f19NW, 0, 0, nwFrontLen);
    const f19NWRear = shiftFrame(f19NW, nwFrontLen, 0, f19NW.len - nwFrontLen);
    emitHoledWall(
      f19NWFront, 4.65, FRONT_EAVES,
      [{t0: 2.15, t1: 3.35, y0: 10.75, y1: 12.65, depth: 0.24}],
      'concrete', 'concrete', 'glass',
    );
    sashDress(f19NWFront, 2.15, 3.35, 10.75, 12.65, 2, 2);
    emitHoledWall(
      f19NWRear, 4.65, REAR_TOP,
      [{t0: 1.45, t1: 2.65, y0: 5.55, y1: 7.45, depth: 0.24}],
      'concrete', 'concrete', 'glass',
    );
    sashDress(f19NWRear, 1.45, 2.65, 5.55, 7.45, 2, 2);
    emitHoledWall(f19NW, 0, 4.65, [], 'greyBrick', 'greyBrick', 'greyBrick');

    // ---- C6. SW Rear Courtyard Facade (w03-228, inferred, 4 columns × 3 storeys) ----
    const sw19Ops: HoledOpening[] = [];
    const cols19 = [1.85, 4.55, 7.25, 9.95];
    const storeys19: [number, number][] = [[0.85, 3.25], [4.55, 7.05], [8.15, 10.65]];
    for (const tc of cols19) {
      for (const [y0, y1] of storeys19) {
        sw19Ops.push({t0: tc - 0.72, t1: tc + 0.72, y0, y1, depth: 0.24});
      }
    }
    emitHoledWall(f19SW, 0, REAR_TOP, sw19Ops, 'greyBrick', 'greyBrick', 'glass');
    for (const tc of cols19) {
      for (const [y0, y1] of storeys19) {
        sashDress(f19SW, tc - 0.72, tc + 0.72, y0, y1, 2, 3);
      }
    }

    // ---- C7. Roofs of 1911 SE Wing (pitched front attic to 15.05 m + flat rear deck at 12.00 m) ----
    const lerpV2 = (a: V2, c: V2, s: number): V2 => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
    const sSplit = nwFrontLen / f19NW.len;
    const midNW = lerpV2(W19_NE, W19_NW_REAR, sSplit);
    const midSE = lerpV2(W19_SE, W19_SW, sSplit);
    const ridgeNW = lerpV2(W19_NE, midNW, 0.28);
    const ridgeSE = lerpV2(W19_SE, midSE, 0.28);

    pushUpQuad('slate', [W19_SE[0], FRONT_EAVES, W19_SE[1]], [W19_NE[0], FRONT_EAVES, W19_NE[1]], [ridgeNW[0], FRONT_TOP, ridgeNW[1]], [ridgeSE[0], FRONT_TOP, ridgeSE[1]]);
    pushUpQuad('slate', [ridgeSE[0], FRONT_TOP, ridgeSE[1]], [ridgeNW[0], FRONT_TOP, ridgeNW[1]], [midNW[0], FRONT_TOP - 0.35, midNW[1]], [midSE[0], FRONT_TOP - 0.35, midSE[1]]);
    pushTri3('concrete', [W19_NE[0], FRONT_EAVES, W19_NE[1]], [midNW[0], FRONT_EAVES, midNW[1]], [ridgeNW[0], FRONT_TOP, ridgeNW[1]]);
    pushTri3('concrete', [midNW[0], FRONT_EAVES, midNW[1]], [midNW[0], FRONT_TOP - 0.35, midNW[1]], [ridgeNW[0], FRONT_TOP, ridgeNW[1]]);
    pushTri3('greyBrick', [midSE[0], FRONT_EAVES, midSE[1]], [W19_SE[0], FRONT_EAVES, W19_SE[1]], [ridgeSE[0], FRONT_TOP, ridgeSE[1]]);
    pushTri3('greyBrick', [midSE[0], FRONT_TOP - 0.35, midSE[1]], [midSE[0], FRONT_EAVES, midSE[1]], [ridgeSE[0], FRONT_TOP, ridgeSE[1]]);
    pushQuad3('greyBrick', [midNW[0], REAR_TOP, midNW[1]], [midSE[0], REAR_TOP, midSE[1]], [midSE[0], FRONT_TOP - 0.35, midSE[1]], [midNW[0], FRONT_TOP - 0.35, midNW[1]]);
    pushUpQuad('slate', [midNW[0], REAR_TOP, midNW[1]], [W19_NW_REAR[0], REAR_TOP, W19_NW_REAR[1]], [W19_SW[0], REAR_TOP, W19_SW[1]], [midSE[0], REAR_TOP, midSE[1]]);
  }

  // =========================================================================
  // BELOW-GROUND FOUNDATION SKIRT (-1.0..0.0 m) FOR WATERGRAAFSMEER DIKE SLOPE
  // =========================================================================
  {
    const SKIRT_Y = -1.0;
    const skirtWall = (f: Frame, col: Colour = 'greyBrick') => {
      pushQuad3(col, W3(f, 0, SKIRT_Y, 0), W3(f, f.len, SKIRT_Y, 0), W3(f, f.len, 0, 0), W3(f, 0, 0, 0));
    };
    // Volume A (1777 Rechthuis) NE & NW perimeter split around projecting risalits + Tuscan portico plinths
    const neRc = fNE.len / 2, neRisW = 5.10, neRisL = neRc - neRisW / 2, neRisR = neRc + neRisW / 2;
    skirtWall(shiftFrame(fNE, 0, 0, neRisL));
    skirtWall(shiftFrame(fNE, neRisR, 0, fNE.len - neRisR));
    risalitCheeks(fNE, neRisL, neRisR, SKIRT_Y, 0, 0.24, 'greyBrick');
    const fNeRisSkirt = shiftFrame(fNE, neRisL, 0.24, neRisW);
    skirtWall(fNeRisSkirt);
    // Under Tuscan column plinths & entrance threshold
    for (const side of [-1, 1]) {
      slab(fNeRisSkirt, neRisW / 2 + side * 1.48, SKIRT_Y, 0.58, 1.0, 0.58, 'ochre', 1.05 - 0.55, 0);
    }
    slab(fNeRisSkirt, neRisW / 2, SKIRT_Y, 2.40, 1.0, 0.45, 'stone', 0, 0.04);

    const nwRc = fNW.len / 2, nwRisW = 8.40, nwRisL = nwRc - nwRisW / 2, nwRisR = nwRc + nwRisW / 2;
    skirtWall(shiftFrame(fNW, 0, 0, nwRisL));
    skirtWall(shiftFrame(fNW, nwRisR, 0, fNW.len - nwRisR));
    risalitCheeks(fNW, nwRisL, nwRisR, SKIRT_Y, 0, 0.24, 'greyBrick');
    skirtWall(shiftFrame(fNW, nwRisL, 0.24, nwRisW));

    skirtWall(fSW);
    skirtWall(fSE);

    // Volume B (1-storey TRIB3 link)
    skirtWall(makeFrame(L_SE, L_NE));
    skirtWall(makeFrame(L_NE, E_MAIN));
    skirtWall(makeFrame(C_NW, C_SW));

    // Volume C (1911 SE wing: stone under Middenweg arcade, greyBrick on flanks & rear)
    skirtWall(makeFrame(W19_SE, W19_NE), 'stone');
    skirtWall(makeFrame(W19_NW_REAR, W19_SW));
    skirtWall(makeFrame(W19_SW, W19_SE));
    skirtWall(makeFrame(W19_NE, W19_NW_REAR));
  }

  flush();
}
