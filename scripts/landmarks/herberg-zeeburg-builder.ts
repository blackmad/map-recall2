import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];
type V3 = [number, number, number];

/**
 * Herberg Zeeburg (Zeeburgerdijk 633-641, built 1675, reconfigured 1766, restored 2021-2022, Rijksmonument 6499).
 * Oldest surviving building in the Indische Buurt, Amsterdam-Oost.
 * Native east/south metres from BAG pand 0363100012096996 (scripts/landmarks/herberg-zeeburg-footprints.json).
 *
 * Evidence:
 *   - Gemeente Amsterdam panoramas (CC BY 4.0):
 *       w04-181 (S East): recording_2025-09-26_12-26-58_02306 (2025-09-26)
 *       w05-181 (S West): recording_2025-09-26_12-26-58_02308 (2025-09-26)
 *       w02-272 (West):   recording_2025-09-26_13-32-36_00316 (2025-09-26)
 *       w03-92  (East):   recording_2024-10-16_11-00-38_02539 (2024-10-16)
 *       Leaf-off south:   TMX7316010203-000243_pano_0001_001614 / 001615 (2017-04-04),
 *                         TMX7316010203-001670_pano_0000_004062 (2020-04-22)
 *   - Wikimedia Commons Category:Herberg Zeeburg (pic1-3 Public Domain, Zeeburgerdijk 633.jpg CC BY-SA 3.0)
 *   - 3DBAG LoD2.2 (CC BY 4.0): ground 1.216 m NAP, eaves ~4.60 m, south ridge 8.91 m, north ridge 7.58 m,
 *     portico pediment peak 6.72 m; freestanding (0 m² party walls).
 *   - North wall (w01-2, 14.4 m): no panorama within 35 m -> inferred in the same white-plastered 18th-century system.
 */
export function buildHerbergZeeburg(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // Exact BAG facadeRing corners from herberg-zeeburg-footprints.json (native x east, z south, y up from groundNAP 1.216 m)
  const P0: V2 = [-1.522, 1.318];   // Portico NW (junction with South Main West)
  const P1: V2 = [-1.556, 4.471];   // Portico SW
  const P2: V2 = [1.363, 4.537];    // Portico SE
  const P3: V2 = [1.453, 1.403];    // Portico NE (junction with South Main East)
  const P4: V2 = [7.172, 1.568];    // Main SE
  const P5: V2 = [7.55, -11.529];   // Main NE
  const P6: V2 = [-6.864, -11.944]; // Main NW
  const P7: V2 = [-7.248, 1.152];   // Main SW

  // Local orthogonal basis for the main rectangular block (origin at P7 = Main SW)
  // u along South wall (Eastward), v along West wall (Northward)
  const mainW = Math.hypot(P4[0] - P7[0], P4[1] - P7[1]); // 14.426 m
  const mainD = Math.hypot(P6[0] - P7[0], P6[1] - P7[1]); // 13.102 m
  const uAxis: V2 = [(P4[0] - P7[0]) / mainW, (P4[1] - P7[1]) / mainW];
  const vAxis: V2 = [(P6[0] - P7[0]) / mainD, (P6[1] - P7[1]) / mainD];
  const UV = (u: number, y: number, v: number): V3 => [
    P7[0] + uAxis[0] * u + vAxis[0] * v,
    y,
    P7[1] + uAxis[1] * u + vAxis[1] * v,
  ];

  // Key vertical dimensions (metres above local ground 1.216 m NAP, matching 3DBAG LoD2.2 + photos)
  const yEave = 4.60;
  const yPortEave = 4.72;
  const yPortPeak = 6.72;
  const yRidgeS = 8.90;
  const yRidgeN = 7.58;
  const vValley = 7.56; // valley between wider/taller south wing (7.56 m) and narrower/lower north wing (5.54 m)

  // ---- Wall-frame mesh helpers ----
  type Frame = {o: V2; t: V2; n: V2; len: number};
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => {
    let a = tris.get(c);
    if (!a) { a = []; tris.set(c, a); }
    a.push(...v);
  };
  const pushTri = (c: Colour, a: V3, bb: V3, cc: V3) => push(c, ...a, ...bb, ...cc);
  const pushQuad = (c: Colour, a: V3, bb: V3, cc: V3, dd: V3) => {
    pushTri(c, a, bb, cc);
    pushTri(c, a, cc, dd);
  };
  const W3 = (f: Frame, t: number, y: number, o: number): V3 => [
    f.o[0] + f.t[0] * t + f.n[0] * o,
    y,
    f.o[1] + f.t[1] * t + f.n[1] * o,
  ];
  const triF = (f: Frame, t: Tri, c: Colour) => {
    for (const p of t.pts) push(c, ...W3(f, p[0], p[1], p[2]));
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

  /** Wall frame from point a (left) to point c (right) when seen from outside; n = (-tz, tx) points outward. */
  const makeFrame = (a: V2, c: V2): Frame => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const t: V2 = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    return {o: a, t, n: [-t[1], t[0]], len};
  };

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

  /** Box centred at t, bottom y, spanning [out - sink, out + d] along the outward normal. */
  const slab = (f: Frame, t: number, y: number, w: number, h: number, d: number, c: Colour, out = 0, sink = 0.05) => {
    const g = new T.BoxGeometry(w, h, d + sink).translate(0, h / 2, (d + sink) / 2 - sink);
    add(place(g, f, t, y, out), c);
  };

  /** Emit a cut-in solid wall using archOpeningWall with inward backing plane (watertight, zero z-fighting). */
  const solidCutWall = (
    f: Frame,
    y0: number,
    y1: number,
    cuts: ArchOpening[],
    faceCol: Colour,
    revealCols: Colour[],
    backCols: Colour[],
    backDepth = 0.34,
  ) => {
    const w = archOpeningWall(f.len, y0, y1, cuts);
    for (const t of w.face) triF(f, t, faceCol);
    w.reveals.forEach((ts, k) => ts.forEach(t => triF(f, t, revealCols[k])));
    w.backs.forEach((ts, k) => ts.forEach(t => triF(f, t, backCols[k])));

    // Close the back face at o = -backDepth so the wall is watertight from inside
    const bl = W3(f, 0, y0, -backDepth);
    const br = W3(f, f.len, y0, -backDepth);
    const tr = W3(f, f.len, y1, -backDepth);
    const tl = W3(f, 0, y1, -backDepth);
    pushQuad(faceCol, br, bl, tl, tr);
  };

  /** Multi-pane Dutch sash window dressed cleanly inside a cut-in reveal (zero proud stickers, zero z-fighting). */
  const dressMultiPaneWindow = (
    f: Frame,
    cx: number,
    y0: number,
    w: number,
    h: number,
    depth: number,
    cols: number,
    rows: number,
    opts?: {sill?: boolean; transomRatio?: number; frameThick?: number},
  ) => {
    const ft = opts?.frameThick ?? 0.065;
    const mt = 0.032; // muntin bar thickness
    const md = 0.035; // muntin depth inside reveal
    const oFront = -0.045; // recessed behind wall face
    const oMuntin = -(depth - 0.055); // cleanly in front of back glass at -depth

    // Outer frame rails inside reveal
    slab(f, cx, y0, w - 0.01, ft, 0.06, 'frame', oFront, 0.04);
    slab(f, cx, y0 + h - ft, w - 0.01, ft, 0.06, 'frame', oFront, 0.04);
    slab(f, cx - w / 2 + ft / 2, y0 + ft, ft, h - 2 * ft, 0.06, 'frame', oFront, 0.04);
    slab(f, cx + w / 2 - ft / 2, y0 + ft, ft, h - 2 * ft, 0.06, 'frame', oFront, 0.04);

    // Optional heavier horizontal transom rail (e.g. tall portico side windows or Dutch sash meeting rail)
    const innerW = w - 2 * ft;
    const innerH = h - 2 * ft;
    if (opts?.transomRatio) {
      const ty = y0 + ft + innerH * opts.transomRatio;
      slab(f, cx, ty - 0.032, innerW, 0.064, 0.055, 'frame', oFront - 0.01, 0.03);
    }

    // Vertical muntins
    for (let i = 1; i < cols; i++) {
      const mx = cx - innerW / 2 + (innerW * i) / cols;
      slab(f, mx, y0 + ft, mt, innerH, md, 'frame', oMuntin, 0.02);
    }
    // Horizontal muntins
    for (let j = 1; j < rows; j++) {
      const my = y0 + ft + (innerH * j) / rows;
      slab(f, cx, my - mt / 2, innerW, mt, md, 'frame', oMuntin, 0.02);
    }

    // Projecting grey stone sill below opening (cleanly >= 0.06 m proud of wall)
    if (opts?.sill !== false) {
      slab(f, cx, y0 - 0.095, w + 0.14, 0.095, 0.075, 'stone', 0, 0.08);
    }
  };

  /** Continuous multi-stepped white profiled wooden eaves cornice (kroonlijst). */
  const addEavesCornice = (f: Frame, yTop: number, extL = 0.0, extR = 0.0) => {
    const cx = (f.len + extR - extL) / 2;
    const len = f.len + extL + extR;
    // Lower frieze trim band (6 cm proud)
    slab(f, cx, yTop - 0.30, len, 0.09, 0.06, 'sandstone', 0, 0.05);
    // Mid cornice moulding (12 cm proud)
    slab(f, cx, yTop - 0.21, len + 0.08, 0.09, 0.12, 'sandstone', 0, 0.05);
    // Upper projecting gutter fascia (20 cm proud)
    slab(f, cx, yTop - 0.12, len + 0.18, 0.12, 0.20, 'sandstone', 0, 0.05);
  };

  /** Wrought-iron S/bar wall anchor (muuranker) under the cornice. */
  const addWallAnchor = (f: Frame, t: number, y: number) => {
    // Vertical iron bar + top/bottom scrolled curls (6 cm proud, zero z-fighting)
    slab(f, t, y - 0.18, 0.045, 0.36, 0.055, 'bronze', 0, 0.04);
    slab(f, t, y + 0.14, 0.09, 0.05, 0.06, 'bronze', 0, 0.04);
    slab(f, t, y - 0.19, 0.09, 0.05, 0.06, 'bronze', 0, 0.04);
  };

  /** Vertical zinc rainwater downspout with upper collector box. */
  const addDownspout = (f: Frame, t: number, yTop: number) => {
    // Collector box right below cornice
    slab(f, t, yTop - 0.44, 0.22, 0.22, 0.16, 'stone', 0, 0.04);
    // Cylindrical downspout pipe
    const pipeH = yTop - 0.44;
    const pipe = new T.CylinderGeometry(0.048, 0.048, pipeH, 8).translate(0, pipeH / 2, 0.09);
    add(place(pipe, f, t, 0, 0), 'stone');
    // Pipe brackets
    for (const by of [0.9, 2.2, 3.5]) {
      slab(f, t, by, 0.12, 0.04, 0.12, 'bronze', 0, 0.03);
    }
  };

  /** Plinth runs along ground level, skipping intervals occupied by basement windows or doors. */
  const addPlinth = (f: Frame, gaps: [number, number][]) => {
    const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
    let cur = 0;
    for (const [g0, g1] of sorted) {
      if (g0 > cur + 0.08) {
        const segW = g0 - cur;
        slab(f, cur + segW / 2, 0, segW, 0.24, 0.06, 'stone', 0, 0.05);
      }
      cur = Math.max(cur, g1);
    }
    if (f.len > cur + 0.08) {
      const segW = f.len - cur;
      slab(f, cur + segW / 2, 0, segW, 0.24, 0.06, 'stone', 0, 0.05);
    }
  };

  // =========================================================================
  // 1. EIGHT CUT-IN EXTERIOR WALLS ON THE EXACT BAG POLYGON (P0..P7)
  // =========================================================================
  const fSouthW = makeFrame(P7, P0); // w05-181 (5.73 m, facing S)
  const fPortW  = makeFrame(P0, P1); // w06-272 (3.15 m, facing W)
  const fPortS  = makeFrame(P1, P2); // Portico South entrance front (2.92 m, facing S)
  const fPortE  = makeFrame(P2, P3); // w07-92  (3.15 m, facing E)
  const fSouthE = makeFrame(P3, P4); // w04-181 (5.72 m, facing S)
  const fEast   = makeFrame(P4, P5); // w03-92  (13.10 m, facing E)
  const fNorth  = makeFrame(P5, P6); // w01-2   (14.42 m, facing N, inferred)
  const fWest   = makeFrame(P6, P7); // w02-272 (13.10 m, facing W)

  // --- A. South Main Wall West (w05-181, 5.73 m) ---
  {
    const cx = fSouthW.len * 0.49;
    const cuts: ArchOpening[] = [
      {t0: cx - 0.79, t1: cx + 0.79, y0: 2.02, y1: 3.52, depth: 0.18, arch: 0}, // main sash window
      {t0: cx - 0.73, t1: cx + 0.73, y0: 0.08, y1: 0.88, depth: 0.16, arch: 0}, // souterrain window
    ];
    solidCutWall(fSouthW, 0, yEave, cuts, 'concrete', ['concrete', 'concrete'], ['glass', 'glass']);
    dressMultiPaneWindow(fSouthW, cx, 2.02, 1.58, 1.50, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fSouthW, cx, 0.08, 1.46, 0.80, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    addPlinth(fSouthW, [[cx - 0.80, cx + 0.80]]);
    addEavesCornice(fSouthW, yEave, 0.18, 0.0);
    addDownspout(fSouthW, 0.16, yEave);
    for (const t of [0.65, 1.10, 4.95]) addWallAnchor(fSouthW, t, 3.98);
  }

  // --- B. South Main Wall East (w04-181, 5.72 m) ---
  {
    const cx = fSouthE.len * 0.51;
    const cuts: ArchOpening[] = [
      {t0: cx - 0.79, t1: cx + 0.79, y0: 2.02, y1: 3.52, depth: 0.18, arch: 0},
      {t0: cx - 0.73, t1: cx + 0.73, y0: 0.08, y1: 0.88, depth: 0.16, arch: 0},
    ];
    solidCutWall(fSouthE, 0, yEave, cuts, 'concrete', ['concrete', 'concrete'], ['glass', 'glass']);
    dressMultiPaneWindow(fSouthE, cx, 2.02, 1.58, 1.50, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fSouthE, cx, 0.08, 1.46, 0.80, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    addPlinth(fSouthE, [[cx - 0.80, cx + 0.80]]);
    addEavesCornice(fSouthE, yEave, 0.0, 0.18);
    addDownspout(fSouthE, fSouthE.len - 0.16, yEave);
    for (const t of [0.78, fSouthE.len - 1.10, fSouthE.len - 0.65]) addWallAnchor(fSouthE, t, 3.98);
  }

  // --- C. Portico West Wall (w06-272, 3.15 m) ---
  {
    const cx = fPortW.len * 0.52;
    const cuts: ArchOpening[] = [
      {t0: cx - 0.70, t1: cx + 0.70, y0: 1.55, y1: 3.72, depth: 0.18, arch: 0},
    ];
    solidCutWall(fPortW, 0, yPortEave, cuts, 'concrete', ['concrete'], ['glass']);
    dressMultiPaneWindow(fPortW, cx, 1.55, 1.40, 2.17, 0.18, 4, 5, {transomRatio: 0.62});
    addPlinth(fPortW, []);
    addEavesCornice(fPortW, yPortEave, 0.0, 0.16);
  }

  // --- D. Portico East Wall (w07-92, 3.15 m) ---
  {
    const cx = fPortE.len * 0.48;
    const cuts: ArchOpening[] = [
      {t0: cx - 0.70, t1: cx + 0.70, y0: 1.55, y1: 3.72, depth: 0.18, arch: 0},
    ];
    solidCutWall(fPortE, 0, yPortEave, cuts, 'concrete', ['concrete'], ['glass']);
    dressMultiPaneWindow(fPortE, cx, 1.55, 1.40, 2.17, 0.18, 4, 5, {transomRatio: 0.62});
    addPlinth(fPortE, []);
    addEavesCornice(fPortE, yPortEave, 0.16, 0.0);
  }

  // --- E. Portico South Entrance Front (2.92 m, classical pilasters + pediment + double doors + transom) ---
  {
    const cx = fPortS.len / 2;
    const doorW = 1.28;
    const doorY0 = 0.14;
    const doorY1 = 2.48;
    const transY0 = 2.58;
    const transY1 = 3.36;
    const cuts: ArchOpening[] = [
      {t0: cx - doorW / 2, t1: cx + doorW / 2, y0: doorY0, y1: doorY1, depth: 0.22, arch: 0},
      {t0: cx - doorW / 2, t1: cx + doorW / 2, y0: transY0, y1: transY1, depth: 0.20, arch: 0},
    ];
    solidCutWall(fPortS, 0, yPortEave, cuts, 'concrete', ['sandstone', 'sandstone'], ['glass', 'glass']);

    // Stone threshold step below double doors
    slab(fPortS, cx, 0, doorW + 0.18, doorY0, 0.10, 'stone', 0, 0.08);
    // Flanking plinths
    addPlinth(fPortS, [[cx - doorW / 2 - 0.10, cx + doorW / 2 + 0.10]]);

    // Classical flanking pilasters framing the central entrance bay
    for (const px of [cx - doorW / 2 - 0.18, cx + doorW / 2 + 0.18]) {
      // Base plinth
      slab(fPortS, px, 0.24, 0.34, 0.28, 0.09, 'sandstone', 0, 0.05);
      // Pilaster shaft
      slab(fPortS, px, 0.52, 0.28, 3.60, 0.07, 'sandstone', 0, 0.05);
      // Stepped capital
      slab(fPortS, px, 4.12, 0.34, 0.14, 0.10, 'sandstone', 0, 0.05);
      slab(fPortS, px, 4.26, 0.38, 0.16, 0.13, 'sandstone', 0, 0.05);
    }
    // Horizontal lintel / architrave beam between pilaster capitals above the transom
    slab(fPortS, cx, 3.42, doorW + 0.20, 0.16, 0.07, 'sandstone', 0, 0.05);
    // Outer white portal frame around door + transom
    const oFrame = -0.04;
    slab(fPortS, cx, doorY1, doorW, transY0 - doorY1, 0.07, 'sandstone', oFrame, 0.04);

    // Double Monumentengroen entrance doors (2 leaves with lower solid panels + upper 2x4 glazed panes each)
    const leafW = doorW / 2 - 0.025;
    const oDoor = -0.13;
    const panelH = 0.88;
    const upperY0 = doorY0 + panelH;
    const upperH = doorY1 - upperY0;
    // Lower solid door kick + lock panels (bottom 0.88 m of both leaves)
    slab(fPortS, cx, doorY0, doorW - 0.02, panelH, 0.07, 'green', oDoor, 0.05);
    // Raised bevelled panel detail on each leaf's lower solid section (cleanly 0.055 m proud of lower panel)
    for (const sx of [-1, 1]) {
      const lx = cx + sx * (leafW / 2 + 0.015);
      slab(fPortS, lx, doorY0 + 0.14, leafW - 0.16, 0.58, 0.055, 'green', oDoor + 0.07, 0.02);
    }
    // Upper green door frame jambs + center meeting stile + top rail (strictly above lower solid panel)
    slab(fPortS, cx - doorW / 2 + 0.03, upperY0, 0.06, upperH - 0.06, 0.07, 'green', oDoor, 0.05);
    slab(fPortS, cx + doorW / 2 - 0.03, upperY0, 0.06, upperH - 0.06, 0.07, 'green', oDoor, 0.05);
    slab(fPortS, cx, upperY0, 0.065, upperH - 0.06, 0.07, 'green', oDoor, 0.05);
    slab(fPortS, cx, doorY1 - 0.06, doorW - 0.02, 0.06, 0.07, 'green', oDoor, 0.05);
    // Vertical muntin splitting each glazed door leaf into 2 columns
    const glazeH = upperH - 0.06;
    for (const sx of [-1, 1]) {
      const lx = cx + sx * (leafW / 2 + 0.015);
      slab(fPortS, lx, upperY0, 0.032, glazeH, 0.04, 'green', oDoor, 0.03);
    }
    // 3 horizontal muntins across upper glazed door section (making 2x4 panes per leaf)
    for (let j = 1; j <= 3; j++) {
      const my = upperY0 + (glazeH * j) / 4;
      slab(fPortS, cx, my - 0.016, doorW - 0.12, 0.032, 0.04, 'green', oDoor, 0.03);
    }
    // Door handle (silver/stone lever on right leaf)
    slab(fPortS, cx + 0.09, doorY0 + 1.02, 0.11, 0.03, 0.055, 'stone', oDoor + 0.075, 0.02);

    // Transom window (5x2 white muntins)
    dressMultiPaneWindow(fPortS, cx, transY0, doorW, transY1 - transY0, 0.20, 5, 2, {sill: false, frameThick: 0.05});

    // Historic wall lantern centered above transom
    slab(fPortS, cx, 3.60, 0.05, 0.08, 0.22, 'bronze', 0, 0.04);
    slab(fPortS, cx, 3.44, 0.14, 0.16, 0.14, 'glass', 0.14, 0.02);
    slab(fPortS, cx, 3.60, 0.20, 0.05, 0.20, 'bronze', 0.12, 0.02);

    // House number plaque ("633 t/m 641") on left cheek
    slab(fPortS, 0.28, 2.58, 0.34, 0.16, 0.05, 'sandstone', 0, 0.03);

    // Classical horizontal entablature cornice at eaves
    addEavesCornice(fPortS, yPortEave, 0.18, 0.18);

    // Triangular classical pediment (tympanum + projecting raking cornice)
    const pedW = fPortS.len + 0.32;
    const pedH = yPortPeak - yPortEave; // 2.00 m
    const tympShape = new T.Shape();
    tympShape.moveTo(-fPortS.len / 2, 0);
    tympShape.lineTo(fPortS.len / 2, 0);
    tympShape.lineTo(0, pedH);
    tympShape.closePath();
    const tympG = new T.ExtrudeGeometry(tympShape, {depth: 0.26, bevelEnabled: false}).translate(0, 0, -0.26);
    add(place(tympG, fPortS, cx, yPortEave, 0), 'concrete');

    // Projecting raking cornice mouldings along both pediment slopes
    const slopeLen = Math.hypot(pedW / 2, pedH) + 0.08;
    const slopeAng = Math.atan2(pedH, pedW / 2);
    for (const side of [-1, 1]) {
      const rake = new T.BoxGeometry(slopeLen, 0.16, 0.22);
      rake.rotateZ(-side * slopeAng);
      const rx = cx + side * (pedW / 4);
      const ry = yPortEave + pedH / 2 + 0.04;
      add(place(rake, fPortS, rx, ry, 0.09), 'sandstone');
    }
  }

  // --- F. West Double-Wing Facade (w02-272, 13.10 m: North wing 0..5.54, South wing 5.54..13.10) ---
  // Note: fWest runs P6 (NW) -> P7 (SW), so t=0 is North corner and t=mainD is South corner!
  {
    const tValley = mainD - vValley; // 5.54 m from NW corner
    const cuts: ArchOpening[] = [
      // North wing: 2 narrower multi-pane sash windows (seen in wc_Zeeburgerdijk_633_jpg.jpg)
      {t0: 0.90, t1: 2.24, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      {t0: 3.15, t1: 4.49, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      // South wing: 2 wide multi-pane sash windows (seen in wc_Zeeburgerdijk_633_jpg.jpg & pic1)
      {t0: 6.48, t1: 8.20, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      {t0: 9.75, t1: 11.47, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      // Low basement/souterrain windows
      {t0: 3.25, t1: 4.39, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
      {t0: 6.65, t1: 8.03, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
      {t0: 9.92, t1: 11.30, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
    ];
    solidCutWall(fWest, 0, yEave, cuts, 'concrete', Array(cuts.length).fill('concrete'), Array(cuts.length).fill('glass'));
    dressMultiPaneWindow(fWest, 1.57, 2.02, 1.34, 1.44, 0.18, 4, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fWest, 3.82, 2.02, 1.34, 1.44, 0.18, 4, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fWest, 7.34, 2.02, 1.72, 1.44, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fWest, 10.61, 2.02, 1.72, 1.44, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fWest, 3.82, 0.08, 1.14, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    dressMultiPaneWindow(fWest, 7.34, 0.08, 1.38, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    dressMultiPaneWindow(fWest, 10.61, 0.08, 1.38, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});

    addPlinth(fWest, [[3.20, 4.44], [6.60, 8.08], [9.87, 11.35]]);
    addEavesCornice(fWest, yEave, 0.18, 0.18);
    // Valley rainwater downspout + SW corner downspout (seen in wc_Zeeburgerdijk_633_jpg.jpg!)
    addDownspout(fWest, tValley, yEave);
    addDownspout(fWest, fWest.len - 0.18, yEave);
    for (const t of [0.45, 2.70, 5.00, 6.00, 8.95, 12.15]) addWallAnchor(fWest, t, 3.98);
  }

  // --- G. East Double-Wing Facade (w03-92, 13.10 m: South wing 0..7.56, North wing 7.56..13.10) ---
  // Note: fEast runs P4 (SE) -> P5 (NE), so t=0 is South corner and t=mainD is North corner!
  {
    const tValley = vValley; // 7.56 m from SE corner
    const cuts: ArchOpening[] = [
      // South wing: 2 wide multi-pane sash windows (mirroring West facade)
      {t0: 1.63, t1: 3.35, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      {t0: 4.90, t1: 6.62, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      // North wing: 2 narrower multi-pane sash windows
      {t0: 8.61, t1: 9.95, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      {t0: 10.86, t1: 12.20, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0},
      // Low basement/souterrain windows
      {t0: 1.80, t1: 3.18, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
      {t0: 5.07, t1: 6.45, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
      {t0: 8.71, t1: 9.85, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
    ];
    solidCutWall(fEast, 0, yEave, cuts, 'concrete', Array(cuts.length).fill('concrete'), Array(cuts.length).fill('glass'));
    dressMultiPaneWindow(fEast, 2.49, 2.02, 1.72, 1.44, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fEast, 5.76, 2.02, 1.72, 1.44, 0.18, 6, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fEast, 9.28, 2.02, 1.34, 1.44, 0.18, 4, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fEast, 11.53, 2.02, 1.34, 1.44, 0.18, 4, 4, {transomRatio: 0.62});
    dressMultiPaneWindow(fEast, 2.49, 0.08, 1.38, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    dressMultiPaneWindow(fEast, 5.76, 0.08, 1.38, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    dressMultiPaneWindow(fEast, 9.28, 0.08, 1.14, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});

    addPlinth(fEast, [[1.75, 3.23], [5.02, 6.50], [8.66, 9.90]]);
    addEavesCornice(fEast, yEave, 0.18, 0.18);
    addDownspout(fEast, 0.18, yEave);
    addDownspout(fEast, tValley, yEave);
    for (const t of [0.95, 4.15, 7.10, 8.10, 10.40, 12.65]) addWallAnchor(fEast, t, 3.98);
  }

  // --- H. North Garden Facade (w01-2, 14.42 m — INFERRED in the same white-plastered 18th-century system) ---
  {
    const bays = [2.25, 5.55, 8.87, 12.17];
    const cuts: ArchOpening[] = [
      ...bays.map(cx => ({t0: cx - 0.76, t1: cx + 0.76, y0: 2.02, y1: 3.46, depth: 0.18, arch: 0})),
      {t0: 5.55 - 0.68, t1: 5.55 + 0.68, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
      {t0: 8.87 - 0.68, t1: 8.87 + 0.68, y0: 0.08, y1: 0.78, depth: 0.16, arch: 0},
    ];
    solidCutWall(fNorth, 0, yEave, cuts, 'concrete', Array(cuts.length).fill('concrete'), Array(cuts.length).fill('glass'));
    for (const cx of bays) {
      dressMultiPaneWindow(fNorth, cx, 2.02, 1.52, 1.44, 0.18, 5, 4, {transomRatio: 0.62});
    }
    dressMultiPaneWindow(fNorth, 5.55, 0.08, 1.36, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    dressMultiPaneWindow(fNorth, 8.87, 0.08, 1.36, 0.70, 0.16, 4, 2, {sill: false, frameThick: 0.05});
    addPlinth(fNorth, [[5.55 - 0.72, 5.55 + 0.72], [8.87 - 0.72, 8.87 + 0.72]]);
    addEavesCornice(fNorth, yEave, 0.18, 0.18);
    addDownspout(fNorth, 0.18, yEave);
    addDownspout(fNorth, fNorth.len - 0.18, yEave);
    for (const t of [0.85, 3.90, 7.21, 10.52, 13.57]) addWallAnchor(fNorth, t, 3.98);
  }

  // =========================================================================
  // 2. DOUBLE PARALLEL HIPPED ROOFS (SCHILDDAKEN) + PORTICO GABLE ROOF
  // =========================================================================
  const addHippedRoof = (
    u0: number,
    u1: number,
    v0: number,
    v1: number,
    yBase: number,
    yTop: number,
    hipInset: number,
  ) => {
    const vMid = (v0 + v1) / 2;
    const uRL = u0 + hipInset;
    const uRR = u1 - hipInset;

    // 4 eave corners + 2 ridge ends
    const sw = UV(u0, yBase, v0);
    const se = UV(u1, yBase, v0);
    const ne = UV(u1, yBase, v1);
    const nw = UV(u0, yBase, v1);
    const rL = UV(uRL, yTop, vMid);
    const rR = UV(uRR, yTop, vMid);

    // 4 sloped roof faces (outward-facing normals!)
    pushQuad('slate', sw, se, rR, rL); // South slope
    pushQuad('slate', ne, nw, rL, rR); // North slope
    pushTri('slate', nw, sw, rL);      // West hip
    pushTri('slate', se, ne, rR);      // East hip

    // Flat underside soffit (downward normal so watertight & zero coplanar overlap with slopes)
    pushQuad('sandstone', sw, nw, ne, se);

    // Rounded ridge tile cap (nokvorsten) & 4 hip ridge ribs (hoekkepervorsten)
    const addRoofRib = (a: V3, bb: V3, rad: number) => {
      const va = new T.Vector3(...a);
      const vb = new T.Vector3(...bb);
      const dir = new T.Vector3().subVectors(vb, va);
      const len = dir.length();
      const cyl = new T.CylinderGeometry(rad, rad, len + 0.08, 6);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
      cyl.applyQuaternion(q);
      const mid = va.add(vb).multiplyScalar(0.5);
      cyl.translate(mid.x, mid.y + rad * 0.45, mid.z);
      add(cyl, 'slate');
    };
    addRoofRib(rL, rR, 0.11);
    addRoofRib(sw, rL, 0.085);
    addRoofRib(nw, rL, 0.085);
    addRoofRib(se, rR, 0.085);
    addRoofRib(ne, rR, 0.085);

    // Subtle pantile batten ribs along South & North slopes for crisp architectural texture without textures
    const steps = 4;
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const yStep = yBase + (yTop - yBase) * f;
      const vS = v0 + (vMid - v0) * f;
      const vN = v1 - (v1 - vMid) * f;
      const uL = u0 + hipInset * f + 0.12;
      const uR = u1 - hipInset * f - 0.12;
      addRoofRib(UV(uL, yStep, vS), UV(uR, yStep, vS), 0.032);
      addRoofRib(UV(uL, yStep, vN), UV(uR, yStep, vN), 0.032);
    }
  };

  // South wing hipped roof (wider & taller: ridge 8.90 m, depth 7.56 m)
  addHippedRoof(-0.18, mainW + 0.18, -0.18, vValley + 0.04, yEave, yRidgeS, 2.35);
  // North wing hipped roof (narrower & lower: ridge 7.58 m, depth 5.54 m)
  addHippedRoof(-0.18, mainW + 0.18, vValley - 0.04, mainD + 0.18, yEave, yRidgeN, 1.85);

  // Portico pitched gable roof (running from South pediment back into the South main roof slope)
  {
    // Project P1 & P2 into (u, v) to align portico roof cleanly with the pediment
    const projUV = (p: V2): [number, number] => {
      const dx = p[0] - P7[0], dz = p[1] - P7[1];
      return [dx * uAxis[0] + dz * uAxis[1], dx * vAxis[0] + dz * vAxis[1]];
    };
    const [uPL, vPFront] = projUV(P1);
    const [uPR] = projUV(P2);
    const uPC = (uPL + uPR) / 2;
    const vBackEave = 0.25; // tucked slightly past the south main wall into the south roof
    const vBackRidge = 2.05; // meets south main roof slope where y ≈ yPortPeak (6.72 m)

    const sw = UV(uPL - 0.18, yPortEave, vPFront - 0.12);
    const se = UV(uPR + 0.18, yPortEave, vPFront - 0.12);
    const nw = UV(uPL - 0.18, yPortEave, vBackEave);
    const ne = UV(uPR + 0.18, yPortEave, vBackEave);
    const rF = UV(uPC, yPortPeak, vPFront - 0.12);
    const rB = UV(uPC, yPortPeak, vBackRidge);

    pushQuad('slate', nw, sw, rF, rB); // West slope of portico roof
    pushQuad('slate', se, ne, rB, rF); // East slope of portico roof
    pushQuad('sandstone', sw, nw, ne, se); // Underside soffit

    // Ridge cap along portico gable
    const va = new T.Vector3(...rF), vb = new T.Vector3(...rB);
    const dir = new T.Vector3().subVectors(vb, va);
    const cyl = new T.CylinderGeometry(0.095, 0.095, dir.length() + 0.08, 6);
    cyl.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
    const mid = va.add(vb).multiplyScalar(0.5);
    cyl.translate(mid.x, mid.y + 0.04, mid.z);
    add(cyl, 'slate');
  }

  // =========================================================================
  // 3. FOUR FLAT-ROOFED WHITE-CHEEKED HIP DORMERS (DAKKAPELLEN)
  // =========================================================================
  /**
   * Place a flat-roofed white-cheeked dormer on the West (side=-1) or East (side=+1) hip slope.
   * Uses a real cut-in opening on the dormer front for the double casement window!
   */
  const addHipDormer = (side: -1 | 1, vCenter: number, w: number, h: number, yBase: number, depthBack: number) => {
    // Dormer front plane sits right on the eave wall plane (op de gootlijst, matching wc_Zeeburgerdijk_633_jpg.jpg)
    // so the dormer window sits cleanly in front of the sloped hip roof with zero roof piercing and zero poke.
    // Swapping pA2/pB2 relative to side ensures n = (-tz, tx) points strictly OUTWARD (West for -1, East for +1).
    const uFront = side === -1 ? 0.0 : mainW;
    const pA2: V2 = [
      P7[0] + uAxis[0] * uFront + vAxis[0] * (vCenter - side * (w / 2)),
      P7[1] + uAxis[1] * uFront + vAxis[1] * (vCenter - side * (w / 2)),
    ];
    const pB2: V2 = [
      P7[0] + uAxis[0] * uFront + vAxis[0] * (vCenter + side * (w / 2)),
      P7[1] + uAxis[1] * uFront + vAxis[1] * (vCenter + side * (w / 2)),
    ];
    const df = makeFrame(pA2, pB2);

    // Cut-in dormer front face with double casement window opening cleanly above the hip roof line
    const padX = 0.14;
    const padBot = 0.52;
    const padTop = 0.22;
    const winDepth = 0.10;
    const cuts: ArchOpening[] = [
      {t0: padX, t1: df.len - padX, y0: yBase + padBot, y1: yBase + h - padTop, depth: winDepth, arch: 0},
    ];
    solidCutWall(df, yBase, yBase + h, cuts, 'concrete', ['sandstone'], ['glass'], 0.16);

    // Double casement muntins (2 leaves x 2 panes)
    const winW = df.len - 2 * padX;
    const winH = h - padBot - padTop;
    dressMultiPaneWindow(df, df.len / 2, yBase + padBot, winW, winH, winDepth, 2, 2, {sill: false, frameThick: 0.05});
    // Center mullion post between the two casement leaves
    slab(df, df.len / 2, yBase + padBot, 0.055, winH, 0.04, 'frame', -0.03, 0.02);

    // Side cheeks extending back into the roof slope
    const cheekH = h;
    slab(df, 0.06, yBase, 0.12, cheekH, depthBack, 'concrete', -depthBack, 0.02);
    slab(df, df.len - 0.06, yBase, 0.12, cheekH, depthBack, 'concrete', -depthBack, 0.02);
    // Solid interior rear closure so dormer never shows gaps
    slab(df, df.len / 2, yBase, df.len - 0.04, cheekH - 0.04, 0.14, 'slate', -depthBack + 0.02, 0.02);

    // Overhanging profiled white cornice rim (front + sides) around a single dark flat roof slab (zero coplanar overlap)
    slab(df, df.len / 2, yBase + h, df.len, 0.14, depthBack, 'slate', -depthBack, 0.02);
    slab(df, df.len / 2, yBase + h - 0.02, df.len + 0.24, 0.13, 0.14, 'sandstone', 0.02, 0.02);
    slab(df, -0.06, yBase + h - 0.02, 0.12, 0.13, depthBack + 0.02, 'sandstone', -depthBack, 0.02);
    slab(df, df.len + 0.06, yBase + h - 0.02, 0.12, 0.13, depthBack + 0.02, 'sandstone', -depthBack, 0.02);

    // Lead flashing apron at base of dormer
    slab(df, df.len / 2, yBase, df.len + 0.16, 0.14, 0.06, 'slate', 0, 0.04);
  };

  // West hip dormers (seen in wc_Zeeburgerdijk_633_jpg.jpg & w02-272.thumb.jpg)
  addHipDormer(-1, vValley / 2, 1.38, 2.08, 4.64, 1.95);                // West South-wing dormer
  addHipDormer(-1, (vValley + mainD) / 2, 1.18, 1.88, 4.64, 1.70);      // West North-wing dormer
  // East hip dormers (seen in pic3 & w03-92.thumb.jpg)
  addHipDormer(1, vValley / 2, 1.38, 2.08, 4.64, 1.95);                 // East South-wing dormer
  addHipDormer(1, (vValley + mainD) / 2, 1.18, 1.88, 4.64, 1.70);       // East North-wing dormer

  // =========================================================================
  // 4. TWO SLOPED ROOF SKYLIGHTS (DAKRAMEN) ON SOUTH ROOF SLOPE
  // =========================================================================
  const addSouthSkylight = (uCenter: number) => {
    const vMid = vValley / 2;
    const slopeAng = Math.atan2(yRidgeS - yEave, vMid + 0.18);
    const vSk = 1.65;
    const ySk = yEave + (yRidgeS - yEave) * ((vSk + 0.18) / (vMid + 0.18));
    const skW = 0.88, skH = 1.18, bar = 0.08, thick = 0.09;
    const p = UV(uCenter, ySk + 0.09, vSk);
    const heading = Math.atan2(-uAxis[1], uAxis[0]);
    const M = new T.Matrix4()
      .makeTranslation(p[0], p[1], p[2])
      .multiply(new T.Matrix4().makeRotationY(heading))
      .multiply(new T.Matrix4().makeRotationX(slopeAng));
    // 4 separate perimeter frame bars around the recessed glass pane (zero coplanar overlap!)
    const bars = [
      new T.BoxGeometry(skW, thick, bar).translate(0, 0, -(skH - bar) / 2),
      new T.BoxGeometry(skW, thick, bar).translate(0, 0, (skH - bar) / 2),
      new T.BoxGeometry(bar, thick, skH - 2 * bar).translate(-(skW - bar) / 2, 0, 0),
      new T.BoxGeometry(bar, thick, skH - 2 * bar).translate((skW - bar) / 2, 0, 0),
    ];
    for (const bg of bars) { bg.applyMatrix4(M); add(bg, 'bronze'); }
    const glassG = new T.BoxGeometry(skW - 2 * bar, 0.04, skH - 2 * bar).translate(0, -0.01, 0);
    glassG.applyMatrix4(M);
    add(glassG, 'glass');
  };
  addSouthSkylight(3.15);
  addSouthSkylight(mainW - 3.15);

  // =========================================================================
  // 5. TWO DARK-BRICK CHIMNEYS (SE MAIN CHIMNEY WITH 4 POTS + WEST VALLEY CHIMNEY)
  // =========================================================================
  const headingMain = Math.atan2(-uAxis[1], uAxis[0]);
  // Tall SE main chimney rising right beside the East side of the entrance portico (seen in pic2 & w04-181.thumb.jpg)
  {
    const base = UV(9.08, 4.55, 0.95);
    const hStack = 4.55; // reaches y = 9.10 m (slightly above the 8.90 m South ridge)
    const stack = new T.BoxGeometry(0.96, hStack, 0.68).translate(0, hStack / 2, 0);
    add(stack, 'brick', base[0], base[1], base[2], headingMain);

    // Corbelled brick crown bands
    const cap1 = new T.BoxGeometry(1.08, 0.14, 0.80).translate(0, hStack + 0.07, 0);
    const cap2 = new T.BoxGeometry(1.16, 0.12, 0.88).translate(0, hStack + 0.20, 0);
    add(cap1, 'brick', base[0], base[1], base[2], headingMain);
    add(cap2, 'stone', base[0], base[1], base[2], headingMain);

    // 4 terracotta chimney pots in a row along East-West axis (seen clearly in pic2 & w04-181.thumb.jpg!)
    for (const dx of [-0.33, -0.11, 0.11, 0.33]) {
      const pot = new T.CylinderGeometry(0.068, 0.082, 0.42, 8).translate(dx, hStack + 0.47, 0);
      add(pot, 'red', base[0], base[1], base[2], headingMain);
    }
  }

  // Smaller West valley brick chimney (seen in wc_Zeeburgerdijk_633_jpg.jpg between the two hipped roofs)
  {
    const base = UV(0.88, 4.55, vValley);
    const hStack = 1.48; // reaches y = 6.03 m
    const stack = new T.BoxGeometry(0.60, hStack, 0.56).translate(0, hStack / 2, 0);
    add(stack, 'brick', base[0], base[1], base[2], headingMain);
    const cap = new T.BoxGeometry(0.70, 0.12, 0.66).translate(0, hStack + 0.06, 0);
    add(cap, 'stone', base[0], base[1], base[2], headingMain);
  }

  // Flush all accumulated custom triangle meshes
  flush();
}
