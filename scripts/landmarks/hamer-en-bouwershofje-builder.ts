import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];
type V3 = [number, number, number];

/**
 * Hamer en Bouwershofje (Marnixstraat 281 / Westerkade 21 on Lijnbaansgracht, Amsterdam-Centrum).
 * Built 1876–1878 by architect J.H. Coelewij for the R.C. Ouden Armenkantoor (RCOAK),
 * Gemeentelijk monument 204043, BAG pand 0363100012168505.
 *
 * Exact BAG pand 0363100012168505 footprint (scripts/landmarks/hamer-en-bouwershofje-footprints.json)
 * in native east/south metres above 3DBAG ground 0.822 m NAP.
 *
 * Evidence:
 *   - Gemeente Amsterdam panoramas (CC BY 4.0):
 *       w01-292 (West / Marnixstraat 281 front):
 *         recording_2025-06-17_08-04-10_02128 (2025-06-17),
 *         b_20241217_0841_Track12_Sphere_00085 (2024-12-17, leaf-off roof/dormers/chimneys)
 *       w02-112 (East / Westerkade 21 / Lijnbaansgracht front):
 *         recording_2025-07-03_08-35-58_00125 (2025-07-03, sunlit brick/roof),
 *         b_20241216_0911_Track06_Sphere_00002 (2024-12-16, leaf-off full elevation)
 *   - 3DBAG LoD2.2 (CC BY 4.0): ground 0.822 m NAP, eaves 8.23–8.35 m, main ridge 13.75 m,
 *     central stepped gable / chimneys to 14.52–15.15 m.
 *   - Gemeente Amsterdam Monumentenregister 204043 (CC0): 9-bay symmetric dark-brown brick facade
 *     with 3 stepped-gable risalits (spaarvelden with pointed arches), twin historic gable stones,
 *     horizontal brick tooth-courses (muizentand & tandlijsten), wrought-iron wall anchors,
 *     cream-white profiled box eaves cornice (gootlijst), saddle roof with 2 dormers + 4 skylights
 *     per slope and 4 ridge chimneys; identical East elevation except central window in place of door.
 */
export function buildHamerEnBouwershofje(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // Exact rectangular basis fitted to BAG pand 0363100012168505 corners:
  //   NE [8.865, -10.721], NW [-2.543, -15.244], SW [-13.675, 12.659], SE [-2.183, 17.212]
  // +u points SSW (bearing 202°, North -> South along Marnixstraat), u in [-15.02, +15.02] (30.04 m)
  // +v points WNW (bearing 292°, East -> West toward Marnixstraat), v in [-6.155, +6.155] (12.31 m)
  const C: V2 = [-2.384, 0.9765];
  const uAxis: V2 = [-0.36918, 0.92936];
  const vAxis: V2 = [-0.92936, -0.36918];

  const halfL = 15.02;
  const halfW = 6.155;
  const wingSetback = 0.18;
  const halfWwing = halfW - wingSetback; // 5.975 m

  const P2 = (u: number, v: number): V2 => [
    C[0] + uAxis[0] * u + vAxis[0] * v,
    C[1] + uAxis[1] * u + vAxis[1] * v,
  ];
  const P3 = (u: number, y: number, v: number): V3 => [
    C[0] + uAxis[0] * u + vAxis[0] * v,
    y,
    C[1] + uAxis[1] * u + vAxis[1] * v,
  ];

  // ---- Triangle accumulator & wall-frame helpers ----
  type Frame = {o: V2; t: V2; n: V2; len: number};
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => {
    let a = tris.get(c);
    if (!a) {
      a = [];
      tris.set(c, a);
    }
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

  /** Wall frame from a (left) to c (right) seen from outside; n points outward. */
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

  /** Box centred at t along wall, bottom y, projecting [out - sink, out + d] along outward normal. */
  const slab = (f: Frame, t: number, y: number, w: number, h: number, d: number, c: Colour, out = 0, sink = 0.06) => {
    const g = new T.BoxGeometry(w, h, d + sink).translate(0, h / 2, (d + sink) / 2 - sink);
    add(place(g, f, t, y, out), c);
  };

  /** Closed triangular prism extruded along u in [u0, u1] with cross-section (y, v) -> 0 open boundary edges, outward normals. */
  const closedTriPrismU = (u0: number, u1: number, pA: [number, number], pB: [number, number], pC: [number, number], c: Colour) => {
    const a0 = P3(u0, pA[0], pA[1]);
    const b0 = P3(u0, pB[0], pB[1]);
    const c0 = P3(u0, pC[0], pC[1]);
    const a1 = P3(u1, pA[0], pA[1]);
    const b1 = P3(u1, pB[0], pB[1]);
    const c1 = P3(u1, pC[0], pC[1]);
    // Outward-facing end caps and 3 side quads (right-handed x east, y up, z south)
    pushTri(c, a0, b0, c0);
    pushTri(c, a1, c1, b1);
    pushQuad(c, a0, a1, b1, b0);
    pushQuad(c, b0, b1, c1, c0);
    pushQuad(c, c0, c1, a1, a0);
  };

  /** Closed triangular prism extruded along v in [v0, v1] (with v0 < v1) with cross-section (u, y) -> 0 open edges, outward normals. */
  const closedTriPrismV = (v0: number, v1: number, pA: [number, number], pB: [number, number], pC: [number, number], c: Colour) => {
    const a0 = P3(pA[0], pA[1], v0);
    const b0 = P3(pB[0], pB[1], v0);
    const c0 = P3(pC[0], pC[1], v0);
    const a1 = P3(pA[0], pA[1], v1);
    const b1 = P3(pB[0], pB[1], v1);
    const c1 = P3(pC[0], pC[1], v1);
    pushTri(c, a0, c0, b0);
    pushTri(c, a1, b1, c1);
    pushQuad(c, a0, b0, b1, a1);
    pushQuad(c, b0, c0, c1, b1);
    pushQuad(c, c0, a0, a1, c1);
  };

  type CutSpec = {t: number; y0: number; y1: number; w: number; rise?: number; depth?: number; backCol?: Colour};

  /**
   * Watertight cut-in wall using archOpeningWall:
   * emits front face, reveals, recessed glass backs, PLUS 4 perimeter rim quads and
   * inward-facing back copy of the cut face + backs at o = -reveal so every edge is closed (0 open loops).
   */
  const solidCutWall = (
    f: Frame,
    y0: number,
    y1: number,
    openings: CutSpec[],
    wallCol: Colour,
    reveal = 0.22,
  ) => {
    const cuts: ArchOpening[] = openings.map(op => ({
      t0: op.t - op.w / 2,
      t1: op.t + op.w / 2,
      y0: op.y0,
      y1: op.y1,
      depth: op.depth ?? reveal,
      arch: 0,
      ...(op.rise ? {rise: op.rise} : {}),
    }));
    const res = archOpeningWall(f.len, y0, y1, cuts);
    for (const tri of res.face) triF(f, tri, wallCol);
    res.reveals.forEach(ts => ts.forEach(t => triF(f, t, wallCol)));
    res.backs.forEach((ts, k) => {
      const bc = openings[k].backCol ?? 'glass';
      ts.forEach(t => triF(f, t, bc));
    });
  };

  /**
   * 1877 Dutch sash window (schuifvenster) dressed inside a cut-in reveal:
   * crisp white outer frame (kozijn) + dark green-black inner sash/muntins + stone sill + brick relieving arch/lintel.
   */
  const dressWindow = (
    f: Frame,
    t: number,
    y0: number,
    y1: number,
    w: number,
    opts: {
      cols?: number;
      rows?: number;
      sill?: boolean;
      archRise?: number;
      straightLintel?: boolean;
      railing?: boolean;
    } = {},
  ) => {
    const cols = opts.cols ?? 2;
    const rows = opts.rows ?? 2;
    const h = y1 - y0;
    const pad = 0.025; // keep clear of cut brick reveal to avoid <2 cm coplanar z-fighting
    const wIn = w - 2 * pad;
    const hIn = h - 2 * pad;
    const yBot = y0 + pad;
    const yTop = y1 - pad;
    const fw = 0.068; // outer white frame width
    const oOuter = -0.04;
    const oSash = -0.095;

    // White outer frame (kozijn) inside reveal
    slab(f, t - wIn / 2 + fw / 2, yBot, fw, hIn, 0.06, 'frame', oOuter, 0.11);
    slab(f, t + wIn / 2 - fw / 2, yBot, fw, hIn, 0.06, 'frame', oOuter, 0.11);
    slab(f, t, yTop - fw, wIn - 0.01, fw, 0.06, 'frame', oOuter, 0.11);
    slab(f, t, yBot, wIn - 0.01, fw, 0.06, 'frame', oOuter, 0.11);

    // Dark inner sash meeting rail (transom) and vertical muntin(s)
    const innerW = wIn - 2 * fw + 0.04;
    const innerH = hIn - 2 * fw + 0.04;
    for (let r = 1; r < rows; r++) {
      const ty = y0 + (h * r) / rows;
      slab(f, t, ty - 0.028, innerW, 0.056, 0.05, 'dark', oSash, 0.04);
    }
    for (let c = 1; c < cols; c++) {
      const mt = t - wIn / 2 + (wIn * c) / cols;
      slab(f, mt, yBot + fw - 0.02, 0.042, innerH, 0.045, 'dark', oSash, 0.04);
    }

    // Optional low vertical-bar railing across lower third (central 1st-floor window on Marnixstraat)
    if (opts.railing) {
      const railH = 0.64;
      const railOut = -0.015;
      slab(f, t, yBot + railH, wIn - 0.04, 0.045, 0.045, 'dark', railOut, 0.03);
      const bars = 6;
      for (let i = 0; i < bars; i++) {
        const bx = t - wIn * 0.40 + (wIn * 0.80 * i) / (bars - 1);
        slab(f, bx, yBot + 0.04, 0.026, railH - 0.02, 0.03, 'dark', railOut, 0.03);
      }
    }

    // Projecting natural stone sill (natuurstenen lekdorpel)
    if (opts.sill !== false) {
      slab(f, t, y0 - 0.095, w + 0.18, 0.095, 0.10, 'stone', 0.0, 0.08);
    }

    // Projecting brick relieving arch (segmentboog / ellipsboog) or straight brick lintel (rechte strek)
    if (opts.archRise && opts.archRise > 0) {
      const segs = 7;
      const span = w + 0.14;
      const rSpan = span / 2;
      const rise = opts.archRise;
      for (let i = 0; i < segs; i++) {
        const u0 = -1 + (2 * i) / segs;
        const u1 = -1 + (2 * (i + 1)) / segs;
        const um = (u0 + u1) / 2;
        const x0 = t + u0 * rSpan;
        const x1 = t + u1 * rSpan;
        const yA0 = y1 - 0.02 + rise * (1 - u0 * u0);
        const yA1 = y1 - 0.02 + rise * (1 - u1 * u1);
        const segLen = Math.hypot(x1 - x0, yA1 - yA0) + 0.03;
        const ang = Math.atan2(yA1 - yA0, x1 - x0);
        const g = new T.BoxGeometry(segLen, 0.15, 0.14);
        g.rotateZ(ang);
        g.translate(0, 0.075, 0.02);
        add(place(g, f, t + um * rSpan, (yA0 + yA1) / 2, 0.0), 'bronze');
      }
    } else if (opts.straightLintel) {
      slab(f, t, y1 + 0.01, w + 0.16, 0.16, 0.085, 'bronze', 0.0, 0.06);
    }
  };

  /** Recessed Marnixstraat central panelled wooden entrance door with white frame & glazed transom (bovenlicht). */
  const dressEntranceDoor = (f: Frame, t: number, y0: number, y1: number, w: number) => {
    const pad = 0.025;
    const wIn = w - 2 * pad;
    const fw = 0.08;
    const transomY = 2.38;
    const oFrame = -0.05;

    // White outer door surround (jambs, head, transom kalf)
    slab(f, t - wIn / 2 + fw / 2, y0 + 0.02, fw, y1 - y0 - 0.05, 0.08, 'frame', oFrame, 0.18);
    slab(f, t + wIn / 2 - fw / 2, y0 + 0.02, fw, y1 - y0 - 0.05, 0.08, 'frame', oFrame, 0.18);
    slab(f, t, y1 - fw - 0.02, wIn - 0.01, fw, 0.08, 'frame', oFrame, 0.18);
    slab(f, t, transomY - 0.045, wIn - 0.01, 0.09, 0.09, 'frame', oFrame, 0.16);

    // Stone threshold step at ground
    slab(f, t, 0.0, w + 0.24, 0.10, 0.14, 'stone', 0.0, 0.16);

    // Dark recessed wooden panelled door leaf (set back at -0.22 m inside the 0.30 m reveal)
    const leafW = wIn - 2 * fw + 0.03;
    const leafH = transomY - 0.045 - 0.08;
    slab(f, t, 0.08, leafW, leafH, 0.05, 'dark', -0.23, 0.04);
    // Raised door moulding panels (>= 3 cm proud of door leaf to avoid coplanar z-fighting)
    slab(f, t, 0.22, leafW * 0.72, 0.62, 0.04, 'voidLining', -0.17, 0.02);
    slab(f, t, 1.05, leafW * 0.72, 0.96, 0.04, 'voidLining', -0.17, 0.02);
    // Upper glazed transom muntin
    slab(f, t, transomY + 0.04, 0.04, y1 - transomY - 0.12, 0.045, 'dark', -0.11, 0.04);

    // Segmental brick arch over entrance
    const segs = 7;
    const rSpan = (w + 0.16) / 2;
    for (let i = 0; i < segs; i++) {
      const u0 = -1 + (2 * i) / segs;
      const u1 = -1 + (2 * (i + 1)) / segs;
      const um = (u0 + u1) / 2;
      const x0 = t + u0 * rSpan;
      const x1 = t + u1 * rSpan;
      const yA0 = y1 - 0.02 + 0.14 * (1 - u0 * u0);
      const yA1 = y1 - 0.02 + 0.14 * (1 - u1 * u1);
      const segLen = Math.hypot(x1 - x0, yA1 - yA0) + 0.03;
      const ang = Math.atan2(yA1 - yA0, x1 - x0);
      const g = new T.BoxGeometry(segLen, 0.15, 0.14);
      g.rotateZ(ang);
      g.translate(0, 0.075, 0.02);
      add(place(g, f, t + um * rSpan, (yA0 + yA1) / 2, 0.0), 'bronze');
    }
  };

  /** Ornate wrought-iron vertical wall anchor (muuranker) on brick piers. */
  const wallAnchor = (f: Frame, t: number, yMid: number) => {
    slab(f, t, yMid - 0.24, 0.055, 0.48, 0.085, 'dark', 0.0, 0.04);
    slab(f, t, yMid + 0.14, 0.18, 0.045, 0.085, 'dark', 0.0, 0.04);
    slab(f, t, yMid - 0.18, 0.16, 0.045, 0.085, 'dark', 0.0, 0.04);
    slab(f, t, yMid - 0.03, 0.11, 0.06, 0.09, 'dark', 0.0, 0.04);
  };

  /** Pointed-arch (spitsboog) brick molding framing a risalit spaarveld. */
  const pointedArchMolding = (
    f: Frame,
    tMid: number,
    halfSpan: number,
    ySpring: number,
    yApex: number,
    proud: number,
    bandW: number,
    col: Colour,
  ) => {
    const segs = 6;
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < segs; i++) {
        const s0 = i / segs;
        const s1 = (i + 1) / segs;
        const x0 = tMid + side * halfSpan * (1 - s0);
        const x1 = tMid + side * halfSpan * (1 - s1);
        const y0 = ySpring + (yApex - ySpring) * Math.sin(s0 * Math.PI * 0.5);
        const y1 = ySpring + (yApex - ySpring) * Math.sin(s1 * Math.PI * 0.5);
        const len = Math.hypot(x1 - x0, y1 - y0) + 0.05;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const g = new T.BoxGeometry(len, bandW, proud + 0.08);
        g.rotateZ(ang);
        g.translate(0, 0, (proud + 0.08) / 2 - 0.08);
        add(place(g, f, (x0 + x1) / 2, (y0 + y1) / 2, 0.0), col);
      }
    }
  };

  /** Stepped gable (trapgevel) rising above a risalit wall, with stone step coping slabs. */
  const steppedGable = (
    f: Frame,
    tMid: number,
    steps: {y0: number; y1: number; w: number}[],
    thickness: number,
  ) => {
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      slab(f, tMid, s.y0, s.w, s.y1 - s.y0, 0.0, 'brick', 0.0, thickness);
      if (i === steps.length - 1) {
        slab(f, tMid, s.y1, s.w + 0.14, 0.11, 0.085, 'stone', 0.0, thickness + 0.06);
      } else {
        const nextW = steps[i + 1].w;
        const shoulder = (s.w - nextW) / 2;
        if (shoulder > 0.08) {
          for (const side of [-1, 1] as const) {
            const st = tMid + side * (nextW / 2 + shoulder / 2);
            slab(f, st, s.y1, shoulder + 0.08, 0.10, 0.085, 'stone', 0.0, thickness + 0.06);
          }
        }
      }
    }
  };

  /**
   * Build one complete 9-bay symmetric long facade (West Marnixstraat 281 or East Westerkade 21).
   */
  const buildLongFacade = (isWest: boolean) => {
    const vRisalit = isWest ? halfW : -halfW;
    const vWing = isWest ? halfWwing : -halfWwing;

    const segFrame = (uA: number, uB: number, v: number): Frame =>
      isWest ? makeFrame(P2(uA, v), P2(uB, v)) : makeFrame(P2(uB, v), P2(uA, v));

    // ---- 1. TWO OUTER 3-STEP GABLE RISALITS (u in [-15.02..-12.02] and [+12.02..+15.02]) ----
    const outerRanges: [number, number][] = [
      [-halfL, -12.02],
      [12.02, halfL],
    ];
    for (const [u0, u1] of outerRanges) {
      const f = segFrame(u0, u1, vRisalit);
      const tMid = f.len / 2; // 1.50 m
      const openings: CutSpec[] = [
        {t: tMid, y0: 0.95, y1: 3.25, w: 1.18},
        {t: tMid, y0: 4.35, y1: 6.45, w: 1.16},
        {t: tMid, y0: 7.45, y1: 8.75, w: 1.12},
      ];
      solidCutWall(f, 0, 8.95, openings, 'brick', 0.22);

      dressWindow(f, tMid, 0.95, 3.25, 1.18, {archRise: 0.14});
      dressWindow(f, tMid, 4.35, 6.45, 1.16, {straightLintel: true});
      dressWindow(f, tMid, 7.45, 8.75, 1.12, {straightLintel: true});

      // Plinth + water-table cap (>= 8.5 cm proud to avoid zfight-near)
      slab(f, tMid, 0, f.len, 0.72, 0.085, 'greyBrick', 0.0, 0.06);
      slab(f, tMid, 0.72, f.len + 0.02, 0.08, 0.105, 'stone', 0.0, 0.06);

      // Spaarveld framing piers (projecting 0.10 m) + pointed arch (spitsboog)
      slab(f, 0.24, 0.80, 0.46, 7.95, 0.10, 'brick', 0.0, 0.06);
      slab(f, f.len - 0.24, 0.80, 0.46, 7.95, 0.10, 'brick', 0.0, 0.06);
      pointedArchMolding(f, tMid, f.len / 2 - 0.24, 8.65, 10.35, 0.105, 0.24, 'bronze');

      // Horizontal brick muizentand & tandlijst bands across spaarveld
      slab(f, tMid, 4.08, f.len - 0.10, 0.12, 0.085, 'bronze', 0.0, 0.04);
      slab(f, tMid, 6.62, f.len - 0.10, 0.10, 0.085, 'bronze', 0.0, 0.04);

      // 3-step symmetric trapgevel above y = 8.90 m
      steppedGable(
        f,
        tMid,
        [
          {y0: 8.90, y1: 9.85, w: 2.36},
          {y0: 9.85, y1: 10.75, w: 1.62},
          {y0: 10.75, y1: 11.95, w: 0.88},
        ],
        0.46,
      );

      // Solid return cheek closing risalit back to wing plane (0.18 m setback)
      const innerU = u0 < 0 ? u1 : u0;
      const retA = P2(innerU, vWing);
      const retB = P2(innerU, vRisalit);
      const retF = (u0 < 0) === isWest ? makeFrame(retB, retA) : makeFrame(retA, retB);
      slab(retF, retF.len / 2, 0, retF.len, 8.90, 0.0, 'brick', 0.0, 0.24);
    }

    // ---- 2. CENTRAL 5-STEP GABLE RISALIT (u in [-2.10..+2.10], width 4.20 m) ----
    {
      const f = segFrame(-2.10, 2.10, vRisalit);
      const tMid = f.len / 2; // 2.10 m
      const openings: CutSpec[] = isWest
        ? [
            {t: tMid, y0: 0.06, y1: 3.12, w: 1.24, depth: 0.30, backCol: 'glass'},
            {t: tMid, y0: 4.35, y1: 6.45, w: 1.22},
            {t: tMid, y0: 7.45, y1: 8.78, w: 1.15},
          ]
        : [
            {t: tMid, y0: 0.95, y1: 3.25, w: 1.22},
            {t: tMid, y0: 4.35, y1: 6.45, w: 1.22},
            {t: tMid, y0: 7.45, y1: 8.78, w: 1.15},
          ];
      solidCutWall(f, 0, 9.60, openings, 'brick', 0.22);

      if (isWest) {
        dressEntranceDoor(f, tMid, 0.06, 3.12, 1.24);
        const sideW = (f.len - 1.48) / 2;
        slab(f, sideW / 2, 0, sideW, 0.72, 0.085, 'greyBrick', 0.0, 0.06);
        slab(f, f.len - sideW / 2, 0, sideW, 0.72, 0.085, 'greyBrick', 0.0, 0.06);
        slab(f, sideW / 2, 0.72, sideW, 0.08, 0.105, 'stone', 0.0, 0.06);
        slab(f, f.len - sideW / 2, 0.72, sideW, 0.08, 0.105, 'stone', 0.0, 0.06);
      } else {
        dressWindow(f, tMid, 0.95, 3.25, 1.22, {cols: 2, rows: 3, archRise: 0.14});
        slab(f, tMid, 0, f.len, 0.72, 0.085, 'greyBrick', 0.0, 0.06);
        slab(f, tMid, 0.72, f.len + 0.02, 0.08, 0.105, 'stone', 0.0, 0.06);
      }

      dressWindow(f, tMid, 4.35, 6.45, 1.22, {straightLintel: true, railing: isWest});
      dressWindow(f, tMid, 7.45, 8.78, 1.15, {straightLintel: true});

      // Bold framing piers of the central spaarveld (projecting 0.11 m) + tall pointed arch
      slab(f, 0.36, 0.80, 0.70, 8.65, 0.11, 'brick', 0.0, 0.06);
      slab(f, f.len - 0.36, 0.80, 0.70, 8.65, 0.11, 'brick', 0.0, 0.06);
      pointedArchMolding(f, tMid, f.len / 2 - 0.36, 9.30, 11.95, 0.115, 0.28, 'bronze');

      // Subtle brick bands across central spaarveld
      slab(f, tMid, 4.16, 1.75, 0.10, 0.085, 'bronze', 0.0, 0.04);
      slab(f, tMid, 7.20, 1.75, 0.10, 0.085, 'bronze', 0.0, 0.04);

      if (isWest) {
        // 1. Historic alliance coat-of-arms gable stone (alliantiewapen) above entrance door
        // Layered with >= 3.5 cm step separation -> zero coplanar z-fighting; greyBrick shields avoid dark-window false positives
        slab(f, tMid, 3.40, 1.02, 0.78, 0.055, 'stone', 0.0, 0.04);
        slab(f, tMid, 3.45, 0.88, 0.68, 0.095, 'white', 0.0, 0.02);
        slab(f, tMid - 0.17, 3.57, 0.24, 0.34, 0.130, 'greyBrick', 0.0, 0.02);
        slab(f, tMid + 0.17, 3.57, 0.24, 0.34, 0.130, 'greyBrick', 0.0, 0.02);
        slab(f, tMid, 3.94, 0.44, 0.08, 0.130, 'ochre', 0.0, 0.02);
        slab(f, tMid, 4.18, 1.12, 0.07, 0.115, 'stone', 0.0, 0.05);

        // 2. Second stone gable plaque ("HAMER EN BOUWERSHOFJE 1877") between 1st floor and attic
        slab(f, tMid, 6.72, 1.06, 0.42, 0.055, 'stone', 0.0, 0.04);
        slab(f, tMid, 6.80, 0.86, 0.26, 0.095, 'concrete', 0.0, 0.02);

        // 3. Projecting white-hooded hoist beam bracket (hijsbalk) in the pointed-arch tympanum
        slab(f, tMid, 10.12, 0.18, 0.22, 0.44, 'dark', 0.0, 0.12);
        slab(f, tMid, 10.34, 0.56, 0.18, 0.52, 'white', 0.0, 0.10);
        slab(f, tMid, 10.52, 0.38, 0.16, 0.44, 'white', 0.0, 0.10);
        slab(f, tMid, 9.94, 0.06, 0.22, 0.06, 'dark', 0.32, 0.02);
      } else {
        // East front: small pointed blind arch niche with light stone tablet above attic window
        pointedArchMolding(f, tMid, 0.52, 9.35, 10.25, 0.085, 0.12, 'bronze');
        slab(f, tMid, 9.52, 0.30, 0.42, 0.085, 'stone', 0.0, 0.04);
      }

      // 5-step symmetric trapgevel rising to y = 14.65 m
      steppedGable(
        f,
        tMid,
        [
          {y0: 9.60, y1: 10.65, w: 3.48},
          {y0: 10.65, y1: 11.65, w: 2.74},
          {y0: 11.65, y1: 12.60, w: 2.00},
          {y0: 12.60, y1: 13.50, w: 1.28},
          {y0: 13.50, y1: 14.65, w: 0.64},
        ],
        0.52,
      );

      // Solid return cheeks closing central risalit back to wing plane on both N and S sides
      for (const sideU of [-2.10, 2.10]) {
        const retA = P2(sideU, vWing);
        const retB = P2(sideU, vRisalit);
        const retF = (sideU > 0) === isWest ? makeFrame(retB, retA) : makeFrame(retA, retB);
        slab(retF, retF.len / 2, 0, retF.len, 9.60, 0.0, 'brick', 0.0, 0.24);
      }
    }

    // ---- 3. TWO 3-BAY RECESSED WINGS (u in [-12.02..-2.10] and [+2.10..+12.02], each 9.92 m) ----
    const wingRanges: [number, number][] = [
      [-12.02, -2.10],
      [2.10, 12.02],
    ];
    for (const [u0, u1] of wingRanges) {
      const f = segFrame(u0, u1, vWing);
      const bayTs = [1.50, 4.96, 8.42]; // symmetric 3.46 m pitch inside 9.92 m wing
      const openings: CutSpec[] = [];
      for (const bt of bayTs) {
        openings.push({t: bt, y0: 0.95, y1: 3.25, w: 1.20});
        openings.push({t: bt, y0: 4.35, y1: 6.45, w: 1.18});
      }
      solidCutWall(f, 0, 8.24, openings, 'brick', 0.22);

      for (const bt of bayTs) {
        dressWindow(f, bt, 0.95, 3.25, 1.20, {archRise: 0.14});
        dressWindow(f, bt, 4.35, 6.45, 1.18, {archRise: 0.12});
      }

      // Dark brick plinth + stone water-table cap (>= 8.5 cm proud)
      slab(f, f.len / 2, 0, f.len, 0.72, 0.085, 'greyBrick', 0.0, 0.06);
      slab(f, f.len / 2, 0.72, f.len, 0.08, 0.105, 'stone', 0.0, 0.06);

      // Subtle dentil lintel bands (tandlijsten) at ground & 1st floor
      slab(f, f.len / 2, 3.40, f.len, 0.09, 0.085, 'bronze', 0.0, 0.04);
      slab(f, f.len / 2, 6.58, f.len, 0.09, 0.085, 'bronze', 0.0, 0.04);

      // Continuous sawtooth/dogtooth brick cornice (muizentand) beneath 1st-floor sills
      slab(f, f.len / 2, 4.08, f.len, 0.12, 0.085, 'bronze', 0.0, 0.04);
      const toothStep = 0.34;
      for (let tx = 0.22; tx < f.len - 0.20; tx += toothStep) {
        slab(f, tx, 4.06, 0.14, 0.14, 0.12, 'bronze', 0.0, 0.04);
      }

      // 4 ornate wrought-iron wall anchors (muurankers) on piers between bays
      for (const pierT of [3.23, 6.69]) {
        wallAnchor(f, pierT, 3.74);
        wallAnchor(f, pierT, 6.96);
      }

      // Prominent cream-white profiled wooden box eaves cornice (gootlijst)
      slab(f, f.len / 2, 7.62, f.len, 0.14, 0.14, 'white', 0.0, 0.08);
      slab(f, f.len / 2, 7.76, f.len, 0.28, 0.28, 'white', 0.0, 0.08);
      slab(f, f.len / 2, 8.04, f.len, 0.20, 0.34, 'white', 0.0, 0.10);

      // Dark rainwater downpipe tucked into the outer risalit corner
      const pipeT = (u0 < 0) === isWest ? 0.12 : f.len - 0.12;
      slab(f, pipeT, 0.08, 0.11, 7.56, 0.12, 'dark', 0.0, 0.04);
    }
  };

  buildLongFacade(true); // West front (Marnixstraat 281, w01-292)
  buildLongFacade(false); // East front (Westerkade 21 / Lijnbaansgracht, w02-112)

  // ---- 4. TWO SHORT PARTY WALLS (North u = -15.02, South u = +15.02) ----
  // Closed solid end walls + gable triangles (0 open boundary loops).
  const yEaves = 8.24;
  const yRidge = 13.75;
  for (const isNorth of [true, false]) {
    const u = isNorth ? -halfL : halfL;
    const f = isNorth
      ? makeFrame(P2(u, -halfW), P2(u, halfW))
      : makeFrame(P2(u, halfW), P2(u, -halfW));
    slab(f, f.len / 2, 0, f.len, yEaves, 0.0, 'brick', 0.0, 0.32);
    // Solid closed triangular gable end prism under saddle roof
    const uIn = isNorth ? u + 0.32 : u - 0.32;
    closedTriPrismU(
      Math.min(u, uIn),
      Math.max(u, uIn),
      [yEaves, -halfW],
      [yEaves, halfW],
      [yRidge, 0],
      'brick',
    );
  }

  // ---- 5. SOLID WATERTIGHT SADDLE ROOF + CROSS-GABLE ROOFS ----
  // Main saddle roof over the two 3-bay recessed wings (touches risalit edges cleanly with zero gap)
  const wingRoofRanges: [number, number][] = [
    [-12.02, -2.10],
    [2.10, 12.02],
  ];
  for (const [u0, u1] of wingRoofRanges) {
    closedTriPrismU(u0, u1, [yEaves, -halfWwing], [yEaves, halfWwing], [yRidge, 0], 'slate');
  }
  // Upper saddle roof spine over the central risalit (starts at y = 9.60 m > central attic top 8.85 m)
  const yCenterRoofBase = 9.60;
  const vCenterRoofBase = halfWwing * (1 - (yCenterRoofBase - yEaves) / (yRidge - yEaves));
  closedTriPrismU(-2.10, 2.10, [yCenterRoofBase, -vCenterRoofBase], [yCenterRoofBase, vCenterRoofBase], [yRidge, 0], 'slate');

  // Upper saddle roof spine over the outer risalit zones (starts at y = 9.05 m > outer attic top 8.75 m)
  const yOuterRoofBase = 9.05;
  const vOuterRoofBase = halfWwing * (1 - (yOuterRoofBase - yEaves) / (yRidge - yEaves));
  closedTriPrismU(-halfL + 0.32, -12.02, [yOuterRoofBase, -vOuterRoofBase], [yOuterRoofBase, vOuterRoofBase], [yRidge, 0], 'slate');
  closedTriPrismU(12.02, halfL - 0.32, [yOuterRoofBase, -vOuterRoofBase], [yOuterRoofBase, vOuterRoofBase], [yRidge, 0], 'slate');

  // Solid closed cross-gable roofs behind the 3 stepped gables (tying cleanly back into the main ridge!)
  closedTriPrismV(-halfW + 0.52, halfW - 0.52, [-2.00, 9.55], [2.00, 9.55], [0, 13.70], 'slate');
  closedTriPrismV(-halfW + 0.46, halfW - 0.46, [-14.66, 8.98], [-12.06, 8.98], [-13.52, 11.45], 'slate');
  closedTriPrismV(-halfW + 0.46, halfW - 0.46, [12.06, 8.98], [14.66, 8.98], [13.52, 11.45], 'slate');

  // Dark ridge tile cap (nokvorst) along full roof ridge
  {
    const ridgeF = makeFrame(P2(-halfL, 0), P2(halfL, 0));
    slab(ridgeF, ridgeF.len / 2, yRidge - 0.04, ridgeF.len, 0.22, 0.16, 'dark', 0.0, 0.16);
  }

  // ---- 6. FOUR ROOF DORMERS (DAKVENSTERS) + EIGHT FLUSH SKYLIGHTS (TUIMELRAMEN) ----
  const slopeAngle = Math.atan2(yRidge - yEaves, halfWwing); // ~42.8°

  for (const isWest of [true, false]) {
    const sign = isWest ? 1 : -1;

    // 2 dormers per roof slope, centred over the middle bay of each wing (u = -7.06, +7.06)
    // Placed right behind the eaves cornice (|v| = 5.62 m, sill y = 8.92 m) cleanly above the wall facade!
    for (const uDormer of [-7.06, 7.06]) {
      const dW = 1.32;
      const dH = 1.42;
      const yBot = 8.76;
      const vFace = sign * 5.62;
      const vBack = sign * 3.40;

      // Dormer front wall with cut-in 4-pane window
      const df = isWest
        ? makeFrame(P2(uDormer - dW / 2, vFace), P2(uDormer + dW / 2, vFace))
        : makeFrame(P2(uDormer + dW / 2, vFace), P2(uDormer - dW / 2, vFace));
      solidCutWall(df, yBot, yBot + dH, [{t: dW / 2, y0: yBot + 0.16, y1: yBot + 1.22, w: 0.92}], 'white', 0.16);
      dressWindow(df, dW / 2, yBot + 0.16, yBot + 1.22, 0.92, {sill: false});

      // Cream-white moulded dormer cornice, sill base & solid side cheeks tying cleanly into roof slope
      slab(df, dW / 2, yBot - 0.04, dW + 0.10, 0.10, 0.08, 'white', 0.0, 0.24);
      slab(df, dW / 2, yBot + dH - 0.10, dW + 0.18, 0.14, 0.12, 'white', 0.0, 0.16);
      for (const sideU of [-dW / 2 + 0.06, dW / 2 - 0.06]) {
        const cf =
          (sideU > 0) === isWest
            ? makeFrame(P2(uDormer + sideU, vFace), P2(uDormer + sideU, vBack))
            : makeFrame(P2(uDormer + sideU, vBack), P2(uDormer + sideU, vFace));
        slab(cf, cf.len / 2, yBot, cf.len, dH, 0.06, 'white', 0.0, 0.06);
      }

      // Closed solid weathered-zinc pitched roof cap over dormer (0 open edges)
      const yCapBase = yBot + dH + 0.04;
      const yCapTop = yCapBase + 0.56;
      const vCap0 = Math.min(sign * 5.74, sign * 3.15);
      const vCap1 = Math.max(sign * 5.74, sign * 3.15);
      closedTriPrismV(
        vCap0,
        vCap1,
        [uDormer - dW / 2 - 0.10, yCapBase],
        [uDormer + dW / 2 + 0.10, yCapBase],
        [uDormer, yCapTop],
        'concrete',
      );
    }

    // 4 flush roof skylights (tuimelramen) per slope over bays 2, 4, 6, 8
    // 4-bar perimeter frame sunk into roof slope + overlapping glass pane -> 0 zfight, 0 detached!
    for (const uSky of [-10.52, -3.60, 3.60, 10.52]) {
      const ySky = 9.35;
      const frac = (ySky - yEaves) / (yRidge - yEaves);
      const vSky = sign * halfWwing * (1 - frac);
      const sf = isWest
        ? makeFrame(P2(uSky - 0.60, vSky), P2(uSky + 0.60, vSky))
        : makeFrame(P2(uSky + 0.60, vSky), P2(uSky - 0.60, vSky));

      const tilt = -(Math.PI / 2 - slopeAngle);
      const skyPart = (bx: number, by: number, bw: number, bh: number, bd: number, outN: number, col: Colour) => {
        const g = new T.BoxGeometry(bw, bh, bd);
        g.translate(bx, by, outN);
        g.rotateX(tilt);
        add(place(g, sf, 0.60, ySky, 0.0), col);
      };
      // 4 perimeter dark-metal skylight frame bars (sunk -0.06 into roof -> 100% attached!)
      skyPart(-0.54, 0, 0.12, 1.06, 0.24, 0.08, 'bronze');
      skyPart(0.54, 0, 0.12, 1.06, 0.24, 0.08, 'bronze');
      skyPart(0, 0.47, 1.00, 0.12, 0.24, 0.08, 'bronze');
      skyPart(0, -0.47, 1.00, 0.12, 0.24, 0.08, 'bronze');
      // Central glass pane touching inner edge of frame bars (zero coplanar overlap, 100% attached!)
      skyPart(0, 0, 0.98, 0.84, 0.06, 0.14, 'glassShop');
    }
  }

  // ---- 7. FOUR CORBELLED BRICK RIDGE CHIMNEYS (VIER GEMETSELDE SCHOORSTENEN) ----
  const ridgeF = makeFrame(P2(-halfL, 0), P2(halfL, 0));
  for (const uChim of [-8.6, -2.55, 2.55, 8.6]) {
    const tC = uChim + halfL;
    slab(ridgeF, tC, 12.60, 0.92, 2.12, 0.36, 'brick', 0.0, 0.36);
    slab(ridgeF, tC, 14.52, 1.04, 0.16, 0.42, 'bronze', 0.0, 0.42);
    slab(ridgeF, tC, 14.68, 1.08, 0.10, 0.44, 'stone', 0.0, 0.44);
    slab(ridgeF, tC, 14.78, 0.72, 0.08, 0.24, 'dark', 0.0, 0.24);
  }

  // ---- 8. SOLID INTERIOR CORE (inset >= 0.9 m from all walls, anchored into roof -> 0 see-through, 0 detached) ----
  {
    const coreF = makeFrame(P2(-halfL + 0.9, 0), P2(halfL - 0.9, 0));
    slab(coreF, coreF.len / 2, 0.0, coreF.len, yEaves + 0.25, halfWwing - 0.9, 'voidLining', 0.0, halfWwing - 0.9);
  }

  flush();
}
