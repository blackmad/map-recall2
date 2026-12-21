import * as T from 'three';
import type {BuildingTools} from './cultural-builders';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];
type V3 = [number, number, number];

/**
 * Zuidelijk ventilatiegebouw IJ-tunnel (Piet Heinkade 2, 1968, architect Enrico Hartsuyker,
 * Dienst der Publieke Werken).
 *
 * BAG pand 0363100012101157 (scripts/landmarks/zuidelijk-ventilatiegebouw-ij-tunnel-footprints.json),
 * native east/south metres from BAG bbox centre [122612.563, 487817.451], y above ground (0.767 m NAP).
 *
 * Evidence (all 4 sides photographed — 0 inferred walls):
 *   - Gemeente Amsterdam panoramas (CC BY 4.0):
 *       w01-352 (North, Piet Heinkade): recording_2025-06-17_09-10-34_01486 (2025-06-17)
 *       w04-82  (East, Piet Heinkade):  recording_2025-06-16_08-26-12_00287 (2025-06-16)
 *       w03-262 (West, Oosterdok quay): TMX7316010203-001982_pano_0000_000021 (2021-01-26)
 *       w02-171 (South/SW oblique):     TMX7316010203-001982_pano_0000_000020 (2021-01-26)
 *   - 3DBAG LoD2.2 (CC BY 4.0): ground 0.767 m NAP, balcony 6.5 m NAP (5.73 m),
 *     service box roof 19.06 m NAP (18.30 m), twin concrete towers 28.52 m NAP (27.75 m),
 *     party walls 0 m².
 */
export function buildZuidelijkVentilatiegebouwIjTunnel(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // Building local orthogonal basis aligned to exact BAG north wall bearing (8.367 deg CCW from East)
  // Native game coordinates: +x = East, +z = South, +y = Up
  // In RD: ux = +0.98936, uy = +0.14551 -> in native (x, z): uAxis = [0.98936, -0.14551]
  // North-ish vector v (in RD: [-0.14551, 0.98936]) -> in native (x, z): vAxis = [-0.14551, -0.98936]
  const ang = 8.367 * Math.PI / 180;
  const cA = Math.cos(ang);
  const sA = Math.sin(ang);
  const uAxis: V2 = [cA, -sA];   // local +u: West -> East along facade
  const vAxis: V2 = [-sA, -cA];  // local +v: South -> North along facade

  const UV = (u: number, y: number, v: number): V3 => [
    uAxis[0] * u + vAxis[0] * v,
    y,
    uAxis[1] * u + vAxis[1] * v,
  ];

  // ---- Mesh accumulation helpers ----
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...vals: number[]) => {
    let arr = tris.get(c);
    if (!arr) { arr = []; tris.set(c, arr); }
    arr.push(...vals);
  };
  const pushTri = (c: Colour, a: V3, p: V3, q: V3) => push(c, ...a, ...p, ...q);
  const pushQuad = (c: Colour, a: V3, p: V3, q: V3, r: V3) => {
    pushTri(c, a, p, q);
    pushTri(c, a, q, r);
  };

  // Axis-aligned box in local (u, y, v) coordinates
  const addUVBox = (
    c: Colour,
    u0: number, u1: number,
    y0: number, y1: number,
    v0: number, v1: number,
  ) => {
    const p000 = UV(u0, y0, v0), p100 = UV(u1, y0, v0);
    const p110 = UV(u1, y1, v0), p010 = UV(u0, y1, v0);
    const p001 = UV(u0, y0, v1), p101 = UV(u1, y0, v1);
    const p111 = UV(u1, y1, v1), p011 = UV(u0, y1, v1);
    // -v (South)
    pushQuad(c, p000, p100, p110, p010);
    // +v (North)
    pushQuad(c, p101, p001, p011, p111);
    // -u (West)
    pushQuad(c, p001, p000, p010, p011);
    // +u (East)
    pushQuad(c, p100, p101, p111, p110);
    // +y (Top)
    pushQuad(c, p010, p110, p111, p011);
    // -y (Bottom)
    pushQuad(c, p001, p101, p100, p000);
  };

  // Wall frame in local (u, v) space: origin (u0, v0), tangent t along wall (left->right seen from outside),
  // outward normal n = (tv, -tu) in (u, v) plane -> check right-hand rule!
  // In (x, y, z) where +x=E, +y=Up, +z=S:
  // UV(u, y, v): cross(uAxis, vAxis) in 2D (x,z) is uAxis[0]*vAxis[1] - uAxis[1]*vAxis[0] = -cA^2 - sA^2 = -1.
  // So (u, y, -v) is right-handed! Let's define wallFrame directly in (u, v) with explicit outward normal.
  type WallFrame = {
    oU: number; oV: number;
    tU: number; tV: number; // left -> right when viewing wall from outside
    nU: number; nV: number; // outward normal in (u, v)
    len: number;
  };
  const makeWallFrame = (uA: number, vA: number, uB: number, vB: number, nU: number, nV: number): WallFrame => {
    const du = uB - uA, dv = vB - vA;
    const len = Math.hypot(du, dv);
    return {oU: uA, oV: vA, tU: du / len, tV: dv / len, nU, nV, len};
  };
  const WF = (f: WallFrame, t: number, y: number, out: number): V3 =>
    UV(f.oU + f.tU * t + f.nU * out, y, f.oV + f.tV * t + f.nV * out);

  // Quad on a wall face (CCW facing outward: (t0,y0) -> (t1,y0) -> (t1,y1) -> (t0,y1))
  const wallQuad = (f: WallFrame, c: Colour, t0: number, t1: number, y0: number, y1: number, out = 0) => {
    pushQuad(c, WF(f, t0, y0, out), WF(f, t1, y0, out), WF(f, t1, y1, out), WF(f, t0, y1, out));
  };

  // Box in wall-frame coordinates (t0..t1, y0..y1, out0..out1)
  const wallBox = (
    f: WallFrame, c: Colour,
    t0: number, t1: number, y0: number, y1: number, out0: number, out1: number,
  ) => {
    const a0 = WF(f, t0, y0, out0), b0 = WF(f, t1, y0, out0), c0 = WF(f, t1, y1, out0), d0 = WF(f, t0, y1, out0);
    const a1 = WF(f, t0, y0, out1), b1 = WF(f, t1, y0, out1), c1 = WF(f, t1, y1, out1), d1 = WF(f, t0, y1, out1);
    pushQuad(c, a1, b1, c1, d1); // front (+out)
    pushQuad(c, b0, a0, d0, c0); // back (-out)
    pushQuad(c, a0, a1, d1, d0); // left (-t)
    pushQuad(c, b1, b0, c0, c1); // right (+t)
    pushQuad(c, d1, c1, c0, d0); // top (+y)
    pushQuad(c, a0, b0, b1, a1); // bottom (-y)
  };

  // ---- Rectangular cut-in wall helper (non-overlapping strips, zero z-fighting) ----
  type RectHole = {t0: number; t1: number; y0: number; y1: number};
  const cutRectWall = (
    f: WallFrame, c: Colour,
    tMin: number, tMax: number, yMin: number, yMax: number,
    holes: RectHole[],
    out = 0,
  ) => {
    const ys = Array.from(new Set([yMin, yMax, ...holes.flatMap(h => [Math.max(yMin, h.y0), Math.min(yMax, h.y1)])]))
      .sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      const ya = ys[j], yb = ys[j + 1];
      if (yb - ya < 1e-4) continue;
      const ym = (ya + yb) * 0.5;
      const rowHoles = holes
        .filter(h => h.y0 < ym && h.y1 > ym)
        .map(h => [Math.max(tMin, h.t0), Math.min(tMax, h.t1)] as [number, number])
        .sort((a, b) => a[0] - b[0]);
      let cur = tMin;
      for (const [ha, hb] of rowHoles) {
        if (ha > cur + 1e-4) wallQuad(f, c, cur, ha, ya, yb, out);
        cur = Math.max(cur, hb);
      }
      if (tMax > cur + 1e-4) wallQuad(f, c, cur, tMax, ya, yb, out);
    }
  };

  // ---- Recessed rectangular window/opening assembly ----
  const addRecessedOpening = (
    f: WallFrame,
    t0: number, t1: number, y0: number, y1: number,
    opts: {
      depth?: number;
      revealCol?: Colour;
      frameCol?: Colour;
      glassCol?: Colour;
      mullions?: number;
      transoms?: number[]; // relative y fractions 0..1
      sillOut?: number;
      frameW?: number;
    } = {},
  ) => {
    const depth = opts.depth ?? 0.24;
    const revCol = opts.revealCol ?? 'white';
    const frmCol = opts.frameCol ?? 'frame';
    const glsCol = opts.glassCol ?? 'glass';
    const fw = opts.frameW ?? 0.065;
    const dIn = -depth;

    // Glass sits at back of reveal; frame runs from dIn to fFront; reveal jambs run from fFront to 0 (zero coplanar overlap!)
    const gOut = dIn + 0.015;
    const fFront = gOut + 0.075;
    const fBack = dIn;

    // 4 reveal faces (jambs, head, sill) from fFront out to wall face 0
    pushQuad(revCol, WF(f, t0, y0, fFront), WF(f, t0, y0, 0), WF(f, t0, y1, 0), WF(f, t0, y1, fFront));
    pushQuad(revCol, WF(f, t1, y0, 0), WF(f, t1, y0, fFront), WF(f, t1, y1, fFront), WF(f, t1, y1, 0));
    pushQuad(revCol, WF(f, t0, y0, 0), WF(f, t1, y0, 0), WF(f, t1, y0, fFront), WF(f, t0, y0, fFront));
    pushQuad(revCol, WF(f, t0, y1, fFront), WF(f, t1, y1, fFront), WF(f, t1, y1, 0), WF(f, t0, y1, 0));

    // Recessed glass pane spans full opening inside frame (touches frame cleanly, zero detached gap)
    wallQuad(f, glsCol, t0, t1, y0, y1, gOut);

    // Perimeter frame inside the reveal (cleanly seated from fBack to fFront)
    wallBox(f, frmCol, t0, t0 + fw, y0, y1, fBack, fFront);
    wallBox(f, frmCol, t1 - fw, t1, y0, y1, fBack, fFront);
    wallBox(f, frmCol, t0 + fw, t1 - fw, y0, y0 + fw, fBack, fFront);
    wallBox(f, frmCol, t0 + fw, t1 - fw, y1 - fw, y1, fBack, fFront);

    // Internal mullions
    const mCount = opts.mullions ?? 0;
    for (let i = 1; i <= mCount; i++) {
      const tm = t0 + (t1 - t0) * (i / (mCount + 1));
      wallBox(f, frmCol, tm - fw * 0.45, tm + fw * 0.45, y0 + fw, y1 - fw, fBack, fFront);
    }
    // Internal transoms
    for (const frac of (opts.transoms ?? [])) {
      const ym = y0 + (y1 - y0) * frac;
      wallBox(f, frmCol, t0 + fw, t1 - fw, ym - fw * 0.45, ym + fw * 0.45, fBack, fFront);
    }
    if (opts.sillOut && opts.sillOut >= 0.055) {
      wallBox(f, frmCol, t0 - 0.03, t1 + 0.03, y0 - 0.06, y0, -0.02, opts.sillOut);
    }
  };

  // ---- True circular cut-in porthole cell (zero z-fighting!) ----
  // Replaces the square cell [tc - halfW, tc + halfW] x [yc - halfH, yc + halfH]
  // with a 24-segment circular cut-out, recessed reveal barrel, circular glass disc, and inner bezel ring.
  const addPortholeCell = (
    f: WallFrame,
    tc: number, yc: number,
    halfW: number, halfH: number,
    radius: number,
    wallCol: Colour,
    opts: {louverBars?: boolean} = {},
  ) => {
    const N = 24;
    const depth = 0.24;
    const gOut = -depth + 0.015;
    const rBezel = radius - 0.075;

    // Project unit ray (cos a, sin a) to rectangle boundary [-halfW, halfW] x [-halfH, halfH]
    const rectPt = (a: number): [number, number] => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const sx = Math.abs(ca) > 1e-6 ? halfW / Math.abs(ca) : 1e9;
      const sy = Math.abs(sa) > 1e-6 ? halfH / Math.abs(sa) : 1e9;
      const s = Math.min(sx, sy);
      return [tc + ca * s, yc + sa * s];
    };

    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      const a1 = ((i + 1) / N) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      // 1. Wall face ring from circle (radius) out to square cell boundary
      const ci0: V3 = WF(f, tc + radius * c0, yc + radius * s0, 0);
      const ci1: V3 = WF(f, tc + radius * c1, yc + radius * s1, 0);
      const [rx0, ry0] = rectPt(a0);
      const [rx1, ry1] = rectPt(a1);
      const co0: V3 = WF(f, rx0, ry0, 0);
      const co1: V3 = WF(f, rx1, ry1, 0);
      // Outward facing CCW: ci0 -> co0 -> co1 -> ci1
      pushQuad(wallCol, ci0, co0, co1, ci1);

      // 2. Cylindrical reveal barrel (from out=0 inward to bezel front at -0.055)
      const bzF0 = WF(f, tc + radius * c0, yc + radius * s0, -0.055);
      const bzF1 = WF(f, tc + radius * c1, yc + radius * s1, -0.055);
      pushQuad('frame', ci0, ci1, bzF1, bzF0);

      // 3. Stepped circular gasket bezel ring from -0.055 back to glass at gOut (zero gap & zero coplanar overlap)
      const bzI0 = WF(f, tc + rBezel * c0, yc + rBezel * s0, -0.055);
      const bzI1 = WF(f, tc + rBezel * c1, yc + rBezel * s1, -0.055);
      const bzB0 = WF(f, tc + rBezel * c0, yc + rBezel * s0, gOut);
      const bzB1 = WF(f, tc + rBezel * c1, yc + rBezel * s1, gOut);
      pushQuad('frame', bzI0, bzF0, bzF1, bzI1); // bezel front face
      pushQuad('frame', bzI0, bzI1, bzB1, bzB0); // inner bezel bore

      // 4. Recessed circular glass disc at gOut (meets inner bezel bore cleanly, zero detached gap!)
      const gc: V3 = WF(f, tc, yc, gOut);
      const g0: V3 = WF(f, tc + rBezel * c0, yc + rBezel * s0, gOut);
      const g1: V3 = WF(f, tc + rBezel * c1, yc + rBezel * s1, gOut);
      pushTri('glass', gc, g0, g1);
    }

    // Optional vertical louver bars (seen in North porthole #2 on w01-352.jpg)
    if (opts.louverBars) {
      for (const dx of [-0.20, 0, 0.20]) {
        const hh = Math.sqrt(Math.max(0.02, rBezel * rBezel - dx * dx)) + 0.02;
        wallBox(f, 'frame', tc + dx - 0.025, tc + dx + 0.025, yc - hh, yc + hh, -depth, gOut + 0.075);
      }
    }
  };

  // =========================================================================
  // KEY VERTICAL DIMENSIONS (m above ground 0.767 m NAP, from 3DBAG + photos)
  // =========================================================================
  const yGround = 0.0;
  const yBalcony = 5.73;     // 3DBAG 6.5 m NAP -> W/S wraparound balcony slab
  const yBoxBot = 8.40;      // Underside of cantilevered white metal-clad box
  const yStripeBot = 15.84;  // Iconic continuous red horizontal accent stripe
  const yStripeTop = 16.08;
  const yBoxTop = 18.30;     // 3DBAG 19.06 m NAP -> top of central white box parapet
  const yTowerTop = 27.75;   // 3DBAG 28.52 m NAP -> top of both twin concrete towers

  // Exact BAG plan bounds in local (u, v) coordinates
  const uBoxW = -7.875;
  const uBoxE = 7.895;
  const vBoxS = -6.577;
  const vBoxN = 6.573;

  // =========================================================================
  // 1. TWO DIAGONAL FLARING TWIN-SHAFT CONCRETE VENTILATION TOWERS (NW & SE)
  // =========================================================================
  // Each tower consists of 2 rounded-corner rectangular shafts separated by a deep vertical cleft,
  // rising straight from y=0 to y=15.8 m, then flaring dramatically outward from y=15.8 m to y=27.75 m,
  // with 6 recessed horizontal formwork joint reveals and an open recessed dark exhaust crown.
  const buildFlaringShaft = (
    uMinBase: number, uMaxBase: number,
    vMinBase: number, vMaxBase: number,
    flareU0: number, flareU1: number, // outward flare at yTowerTop on uMin (-u) and uMax (+u)
    flareV0: number, flareV1: number, // outward flare at yTowerTop on vMin (-v) and vMax (+v)
  ) => {
    const cornerR = 0.28;
    const segsPerCorner = 3; // 12-vertex chamfered/rounded perimeter

    const ringPts = (u0: number, u1: number, v0: number, v1: number, r: number): V2[] => {
      const pts: V2[] = [];
      const corners: [number, number, number][] = [
        [u1 - r, v0 + r, -Math.PI / 2], // SE
        [u1 - r, v1 - r, 0],            // NE
        [u0 + r, v1 - r, Math.PI / 2],  // NW
        [u0 + r, v0 + r, Math.PI],      // SW
      ];
      for (const [cu, cv, aStart] of corners) {
        for (let k = 0; k <= segsPerCorner; k++) {
          const a = aStart + (k / segsPerCorner) * (Math.PI / 2);
          pts.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]);
        }
      }
      return pts;
    };

    const boundsAtY = (y: number, inset = 0): [number, number, number, number] => {
      const f = y <= 15.8 ? 0 : Math.min(1, (y - 15.8) / (yTowerTop - 15.8));
      // Smooth slight ease-out curve matching the brutalist funnel flare in photos
      const e = Math.pow(f, 0.92);
      // Inner faces facing the white box only start flaring above yBoxTop + 0.1 m so they don't clip the box
      return [
        uMinBase - flareU0 * e + inset,
        uMaxBase + flareU1 * e - inset,
        vMinBase - flareV0 * e + inset,
        vMaxBase + flareV1 * e - inset,
      ];
    };

    const loftBand = (c: Colour, yA: number, yB: number, insetA = 0, insetB = 0) => {
      const [u0a, u1a, v0a, v1a] = boundsAtY(yA, insetA);
      const [u0b, u1b, v0b, v1b] = boundsAtY(yB, insetB);
      const rA = ringPts(u0a, u1a, v0a, v1a, Math.max(0.12, cornerR - insetA * 0.5));
      const rB = ringPts(u0b, u1b, v0b, v1b, Math.max(0.12, cornerR - insetB * 0.5));
      for (let i = 0; i < rA.length; i++) {
        const j = (i + 1) % rA.length;
        // Ring is CCW in (u, v); in (x, y, z) where cross(u, v) = -1,
        // outward normal requires pA[i] -> pA[j] -> pB[j] -> pB[i]
        const a0 = UV(rA[i][0], yA, rA[i][1]);
        const a1 = UV(rA[j][0], yA, rA[j][1]);
        const b1 = UV(rB[j][0], yB, rB[j][1]);
        const b0 = UV(rB[i][0], yB, rB[i][1]);
        pushQuad(c, a0, a1, b1, b0);
      }
    };

    // 7 concrete lift tiers with crisp 0.08 m deep recessed horizontal formwork shadow joints
    const joints = [4.0, 8.0, 12.0, 15.8, 19.8, 23.8];
    const jointH = 0.09;
    const jointIn = 0.075;
    let yCur = yGround;
    for (const yJ of joints) {
      const yBot = yJ - jointH * 0.5;
      const yTop = yJ + jointH * 0.5;
      loftBand('concrete', yCur, yBot, 0, 0);
      // Recessed shadow groove: step in, vertical shadow face, step out
      loftBand('stone', yBot, yBot, 0, jointIn);
      loftBand('stone', yBot, yTop, jointIn, jointIn);
      loftBand('stone', yTop, yTop, jointIn, 0);
      yCur = yTop;
    }
    loftBand('concrete', yCur, yTowerTop, 0, 0);

    // Top parapet rim & recessed dark exhaust grille deck at yTowerTop
    const [tu0, tu1, tv0, tv1] = boundsAtY(yTowerTop, 0);
    const rimT = 0.36;
    const yDeck = yTowerTop - 0.55;
    const outerTop = ringPts(tu0, tu1, tv0, tv1, cornerR);
    const innerTop = ringPts(tu0 + rimT, tu1 - rimT, tv0 + rimT, tv1 - rimT, 0.14);
    for (let i = 0; i < outerTop.length; i++) {
      const j = (i + 1) % outerTop.length;
      const o0 = UV(outerTop[i][0], yTowerTop, outerTop[i][1]);
      const o1 = UV(outerTop[j][0], yTowerTop, outerTop[j][1]);
      const n1 = UV(innerTop[j][0], yTowerTop, innerTop[j][1]);
      const n0 = UV(innerTop[i][0], yTowerTop, innerTop[i][1]);
      // Top coping ring (normal +y)
      pushQuad('concrete', o0, o1, n1, n0);
      // Inner parapet wall going down to exhaust deck (normal inward)
      const d0 = UV(innerTop[i][0], yDeck, innerTop[i][1]);
      const d1 = UV(innerTop[j][0], yDeck, innerTop[j][1]);
      pushQuad('stone', n0, n1, d1, d0);
    }
    // Dark recessed exhaust deck + louver bars across the shaft top
    const d00 = UV(tu0 + rimT, yDeck, tv0 + rimT);
    const d10 = UV(tu1 - rimT, yDeck, tv0 + rimT);
    const d11 = UV(tu1 - rimT, yDeck, tv1 - rimT);
    const d01 = UV(tu0 + rimT, yDeck, tv1 - rimT);
    pushQuad('dark', d00, d10, d11, d01);
    for (let k = 1; k <= 5; k++) {
      const vk = tv0 + rimT + (tv1 - tv0 - 2 * rimT) * (k / 6);
      addUVBox('slate', tu0 + rimT - 0.02, tu1 - rimT + 0.02, yDeck, yDeck + 0.24, vk - 0.06, vk + 0.06);
    }
  };

  // NW Twin-Shaft Tower (u: -8.12 .. -4.55, v: -0.76 .. +7.17, cleft at v = 2.65 .. 3.45)
  buildFlaringShaft(-8.117, -4.55, 3.48, 7.173, 1.05, 0.0, 0.0, 0.72);   // NW-North shaft
  buildFlaringShaft(-8.117, -4.55, -0.756, 2.78, 1.05, 0.0, 0.55, 0.0);  // NW-South shaft
  // Inner structural spine connecting the twin NW shafts deep inside the cleft (leaves 1.1 m deep shadow slot!)
  addUVBox('stone', -6.95, -4.60, yGround, yTowerTop - 0.8, 2.75, 3.51);
  // Narrow vertical white panel/louver in the NW west cleft at mid-height (seen in south-sw-0020.jpg)
  addUVBox('white', -7.45, -6.92, 13.8, 17.5, 2.88, 3.38);

  // SE Twin-Shaft Tower (u: +4.66 .. +8.29, v: -5.97 .. +1.95, cleft at v = -2.37 .. -1.68)
  buildFlaringShaft(4.664, 8.294, -5.972, -2.37, 0.0, 1.05, 0.72, 0.0);  // SE-South shaft
  buildFlaringShaft(4.664, 8.294, -1.65, 1.950, 0.0, 1.05, 0.0, 0.55);   // SE-North shaft
  // Inner structural spine connecting the twin SE shafts deep inside the cleft
  addUVBox('stone', 4.70, 7.10, yGround, yTowerTop - 0.8, -2.40, -1.62);

  // =========================================================================
  // 2. LOWER DARK BROWN BRICK PLINTH & MEZZANINE (y = 0 .. yBoxBot = 8.40 m)
  // =========================================================================
  // Ground-to-balcony dark brick base (y = 0 .. 5.73 m) across the central block footprint
  // Slightly recessed under the overhanging white box by 0.28 m on N & E (matching w01-352 & w04-82)
  // and flush with the balcony deck on W & S.
  const uPlinthW = uBoxW + 0.18;
  const uPlinthE = uBoxE - 0.25;
  const vPlinthS = vBoxS + 0.20;
  const vPlinthN = vBoxN - 0.35;

  // Lower solid brick substructure (y = 0 .. yBalcBot = 5.39 m so top never z-fights with balcony slab)
  const balcThick = 0.34;
  const yBalcBot = yBalcony - balcThick;
  // On South face (v = vPlinthS), cut 3 horizontal slatted ventilation louver grilles (seen in south-sw-0020.jpg)
  const fPlinthS = makeWallFrame(uPlinthW, vPlinthS, 2.58, vPlinthS, 0, -1);
  const sLouverHoles: RectHole[] = [
    {t0: 1.4, t1: 3.6, y0: 3.0, y1: 4.85},
    {t0: 4.3, t1: 6.5, y0: 3.0, y1: 4.85},
    {t0: 7.2, t1: 9.4, y0: 3.0, y1: 4.85},
  ];
  cutRectWall(fPlinthS, 'brick', 0, fPlinthS.len, yGround, yBalcBot, sLouverHoles);
  for (const lh of sLouverHoles) {
    // Deep recessed dark louver housing + horizontal metal slats connected to jambs
    pushQuad('dark', WF(fPlinthS, lh.t0, lh.y0, -0.22), WF(fPlinthS, lh.t1, lh.y0, -0.22), WF(fPlinthS, lh.t1, lh.y1, -0.22), WF(fPlinthS, lh.t0, lh.y1, -0.22));
    pushQuad('stone', WF(fPlinthS, lh.t0, lh.y0, -0.22), WF(fPlinthS, lh.t0, lh.y0, 0), WF(fPlinthS, lh.t0, lh.y1, 0), WF(fPlinthS, lh.t0, lh.y1, -0.22));
    pushQuad('stone', WF(fPlinthS, lh.t1, lh.y0, 0), WF(fPlinthS, lh.t1, lh.y0, -0.22), WF(fPlinthS, lh.t1, lh.y1, -0.22), WF(fPlinthS, lh.t1, lh.y1, 0));
    pushQuad('stone', WF(fPlinthS, lh.t0, lh.y0, 0), WF(fPlinthS, lh.t1, lh.y0, 0), WF(fPlinthS, lh.t1, lh.y0, -0.22), WF(fPlinthS, lh.t0, lh.y0, -0.22));
    pushQuad('stone', WF(fPlinthS, lh.t0, lh.y1, -0.22), WF(fPlinthS, lh.t1, lh.y1, -0.22), WF(fPlinthS, lh.t1, lh.y1, 0), WF(fPlinthS, lh.t0, lh.y1, 0));
    for (let k = 0; k < 7; k++) {
      const yk = lh.y0 + 0.14 + k * ((lh.y1 - lh.y0 - 0.28) / 6);
      wallBox(fPlinthS, 'frame', lh.t0, lh.t1, yk - 0.04, yk + 0.04, -0.14, -0.02);
    }
  }
  // Stepped east portion of south brick plinth (u = 2.58 .. 4.66, v = -5.30)
  addUVBox('brick', 2.58, 4.70, yGround, yBoxBot - 0.02, -5.30, 1.95);
  // West face of lower brick plinth (solid dark brick below balcony, seen in w03-262 & south-sw-0020)
  const fPlinthW = makeWallFrame(uPlinthW, -0.76, uPlinthW, vPlinthS, -1, 0);
  wallQuad(fPlinthW, 'brick', 0, fPlinthW.len, yGround, yBalcBot, 0);
  // Lower brick plinth interior core (North & East lower halves; pulled back 0.45 m from South louvers!)
  addUVBox('brick', -4.60, uPlinthE, yGround, 5.18, -0.76, vPlinthN);
  addUVBox('brick', uPlinthW + 0.45, 2.55, yGround, yBalcBot - 0.02, vPlinthS + 0.45, -0.78);

  // Upper brick plinth on North & East sides (y = 5.20 .. yBoxBot = 8.40 m)
  // Look at w04-82.thumb.jpg: NE corner has a deep covered pedestrian alcove under the overhanging white box!
  // Alcove recesses inward by 1.9 m on East (u = 5.95 .. 7.895, v = 4.10 .. 6.573)
  const uAlcove = 6.00;
  const vAlcove = 4.00;
  // North plinth wall from NW tower (u=-4.55) to alcove corner (u=6.00), at v = vPlinthN = 6.223
  // Left-to-right seen from North (+v): u goes from +6.00 (left) to -4.55 (right)
  const fPlinthN = makeWallFrame(uAlcove, vPlinthN, -4.55, vPlinthN, 0, 1);
  // In w01-352.jpg (viewed from North: left is East, right is West):
  // - Diamond-grille window at left-center (t = 4.2 .. 5.65, y = 5.95 .. 7.60)
  // - Glazed white-framed entrance door at right-center (t = 7.45 .. 8.55, y = 5.25 .. 8.32)
  const nPlinthHoles: RectHole[] = [
    {t0: 4.15, t1: 5.65, y0: 5.95, y1: 7.62},
    {t0: 7.45, t1: 8.55, y0: 5.25, y1: 8.32},
  ];
  cutRectWall(fPlinthN, 'brick', 0, fPlinthN.len, 5.20, yBoxBot, nPlinthHoles);
  // Diamond-grille window
  addRecessedOpening(fPlinthN, 4.15, 5.65, 5.95, 7.62, {
    depth: 0.22, revealCol: 'brick', frameCol: 'frame', glassCol: 'glass', mullions: 1,
  });
  // Diagonal security lattice bars across the brick plinth window (seen in w01-352.jpg)
  for (let i = 0; i < 4; i++) {
    const tA = 4.25 + i * 0.34;
    wallBox(fPlinthN, 'frame', tA - 0.02, tA + 0.02, 5.95, 7.62, -0.12, -0.04);
  }
  // Glazed white-framed entrance door
  addRecessedOpening(fPlinthN, 7.45, 8.55, 5.25, 8.32, {
    depth: 0.26, revealCol: 'brick', frameCol: 'frame', glassCol: 'glass', transoms: [0.30, 0.78],
  });
  // Small intercom/plaque plates right of entrance door (seen in w01-352.jpg, embedded into brick)
  wallBox(fPlinthN, 'frame', 8.85, 9.05, 7.05, 7.35, -0.02, 0.055);
  wallBox(fPlinthN, 'frame', 9.25, 9.55, 7.05, 7.32, -0.02, 0.055);
  wallBox(fPlinthN, 'frame', 8.85, 9.05, 6.60, 6.82, -0.02, 0.055);

  // Covered NE corner alcove walls (u=uAlcove facing East + v=vAlcove facing North, seen in w04-82.thumb.jpg)
  const fAlcoveE = makeWallFrame(uAlcove, vAlcove, uAlcove, vPlinthN, 1, 0);
  const alcoveWindow: RectHole[] = [{t0: 0.55, t1: 1.65, y0: 5.95, y1: 7.75}];
  cutRectWall(fAlcoveE, 'brick', 0, fAlcoveE.len, 5.20, yBoxBot, alcoveWindow);
  addRecessedOpening(fAlcoveE, 0.55, 1.65, 5.95, 7.75, {
    depth: 0.22, revealCol: 'brick', frameCol: 'frame', glassCol: 'glass', mullions: 1,
  });
  // Brick pier south of alcove on East side (u = uPlinthE, v = 1.95 .. vAlcove)
  addUVBox('brick', uAlcove, uPlinthE, 5.20, yBoxBot, 1.95, vAlcove);
  // Solid interior brick backing behind North plinth
  addUVBox('brick', -4.55, uAlcove - 0.30, 5.20, yBoxBot, 1.95, vPlinthN - 0.30);

  // =========================================================================
  // 3. WRAPAROUND WEST & SOUTH MEZZANINE BALCONY + GLAZED CONTROL ROOM
  //    (y = 5.73 .. 8.40 m, clearly photographed in w03-262 & south-sw-0020)
  // =========================================================================
  // Continuous L-shaped concrete balcony deck (non-overlapping corner!) wrapping West & South
  addUVBox('concrete', uBoxW, -6.55, yBalcBot, yBalcony, -5.25, -0.76);
  addUVBox('concrete', uBoxW, 2.58, yBalcBot, yBalcony, vBoxS, -5.25);

  // Teal-green steel balcony balustrade wrapping West & South outer edges (posts anchored into slab)
  const buildRail = (f: WallFrame, t0: number, t1: number) => {
    const yR0 = yBalcony + 0.08;
    const yRMid = yBalcony + 0.58;
    const yRTop = yBalcony + 1.08;
    wallBox(f, 'copper', t0, t1, yRTop - 0.055, yRTop, -0.07, -0.01);
    wallBox(f, 'copper', t0, t1, yRMid - 0.04, yRMid + 0.04, -0.07, -0.01);
    wallBox(f, 'copper', t0, t1, yR0, yR0 + 0.05, -0.07, -0.01);
    const nPosts = Math.max(3, Math.round((t1 - t0) / 1.15));
    for (let i = 0; i <= nPosts; i++) {
      const tp = t0 + (t1 - t0) * (i / nPosts);
      wallBox(f, 'copper', tp - 0.03, tp + 0.03, yBalcony - 0.04, yRTop, -0.07, -0.01);
    }
  };
  const fBalcW = makeWallFrame(uBoxW, -0.76, uBoxW, vBoxS, -1, 0);
  const fBalcS = makeWallFrame(uBoxW, vBoxS, 2.58, vBoxS, 0, -1);
  buildRail(fBalcW, 0.05, fBalcW.len - 0.05);
  buildRail(fBalcS, 0.05, fBalcS.len - 0.05);

  // Recessed glazed mezzanine control room behind the balcony (inset 1.15 m from white box face)
  const uMezW = uBoxW + 1.15;
  const vMezS = vBoxS + 1.15;
  // West mezzanine glazed curtain wall (2 bays above solid knee-wall & below soffit beam)
  const fMezW = makeWallFrame(uMezW, -0.76, uMezW, vMezS, -1, 0);
  const wMezHoles: RectHole[] = [
    {t0: 0.35, t1: 2.15, y0: yBalcony + 0.50, y1: yBoxBot - 0.35},
    {t0: 2.45, t1: fMezW.len - 0.35, y0: yBalcony + 0.50, y1: yBoxBot - 0.35},
  ];
  cutRectWall(fMezW, 'concrete', 0, fMezW.len, yBalcony, yBoxBot, wMezHoles);
  for (const h of wMezHoles) {
    addRecessedOpening(fMezW, h.t0, h.t1, h.y0, h.y1, {
      depth: 0.22, revealCol: 'concrete', frameCol: 'frame', glassCol: 'glass', mullions: 1, transoms: [0.35],
    });
  }
  // South mezzanine glazed curtain wall (3 bays above solid knee-wall & below soffit beam)
  const fMezS = makeWallFrame(uMezW, vMezS, 2.55, vMezS, 0, -1);
  const sMezHoles: RectHole[] = [
    {t0: 0.45, t1: 2.85, y0: yBalcony + 0.50, y1: yBoxBot - 0.35},
    {t0: 3.30, t1: 5.85, y0: yBalcony + 0.50, y1: yBoxBot - 0.35},
    {t0: 6.30, t1: fMezS.len - 0.45, y0: yBalcony + 0.50, y1: yBoxBot - 0.35},
  ];
  cutRectWall(fMezS, 'concrete', 0, fMezS.len, yBalcony, yBoxBot, sMezHoles);
  for (const h of sMezHoles) {
    addRecessedOpening(fMezS, h.t0, h.t1, h.y0, h.y1, {
      depth: 0.22, revealCol: 'concrete', frameCol: 'frame', glassCol: 'glass', mullions: 1, transoms: [0.35],
    });
  }

  // =========================================================================
  // 4. CANTILEVERED WHITE HORIZONTAL-PANELLED SERVICE BOX (y = 8.40 .. 18.30 m)
  // =========================================================================
  // Underside soffit of cantilevered white box (normal -y), clipped cleanly to stay inside towers (zero poke-through!)
  // North-East band (u: -4.55 .. uBoxE, v: +1.95 .. vBoxN)
  pushQuad('concrete', UV(-4.55, yBoxBot, 1.95), UV(-4.55, yBoxBot, vBoxN), UV(uBoxE, yBoxBot, vBoxN), UV(uBoxE, yBoxBot, 1.95));
  // Central waist between towers (u: -4.55 .. 4.664, v: -5.30 .. +1.95)
  pushQuad('concrete', UV(-4.55, yBoxBot, -5.30), UV(-4.55, yBoxBot, 1.95), UV(4.664, yBoxBot, 1.95), UV(4.664, yBoxBot, -5.30));
  // South-West wing (u: uBoxW .. -4.55, v: vBoxS .. -0.756)
  pushQuad('concrete', UV(uBoxW, yBoxBot, vBoxS), UV(uBoxW, yBoxBot, -0.756), UV(-4.55, yBoxBot, -0.756), UV(-4.55, yBoxBot, vBoxS));
  // South-Central projection (u: -4.55 .. 2.577, v: vBoxS .. -5.30)
  pushQuad('concrete', UV(-4.55, yBoxBot, vBoxS), UV(-4.55, yBoxBot, -5.30), UV(2.577, yBoxBot, -5.30), UV(2.577, yBoxBot, vBoxS));

  // Horizontal panel seam helper: crisp 0.055 m proud architectural trim ribs embedded into wall
  const addCladdingSeams = (f: WallFrame, tMin: number, tMax: number, holes: RectHole[]) => {
    const seamYs = [9.35, 10.30, 11.25, 12.20, 13.15, 14.10, 15.05, 16.95, 17.75];
    for (const ys of seamYs) {
      const blocks = holes
        .filter(h => h.y0 - 0.06 < ys && h.y1 + 0.06 > ys)
        .map(h => [Math.max(tMin, h.t0 - 0.04), Math.min(tMax, h.t1 + 0.04)] as [number, number])
        .sort((a, b) => a[0] - b[0]);
      let cur = tMin;
      for (const [a, b] of blocks) {
        if (a > cur + 0.15) wallBox(f, 'frame', cur, a, ys - 0.025, ys + 0.025, -0.02, 0.055);
        cur = Math.max(cur, b);
      }
      if (tMax > cur + 0.15) wallBox(f, 'frame', cur, tMax, ys - 0.025, ys + 0.025, -0.02, 0.055);
    }
  };

  // Continuous bright red horizontal stripe helper (embedded -0.02 m, proud 0.065 m -> zero z-fighting)
  const addRedStripe = (f: WallFrame, tMin: number, tMax: number) => {
    wallBox(f, 'red', tMin, tMax, yStripeBot, yStripeTop, -0.02, 0.065);
  };

  // ---- 4A. NORTH FACADE OF WHITE BOX (w01-352, u = +7.895 -> -4.55, v = +6.573, len = 12.445 m) ----
  // Viewed from North (+v): left is NE corner (t=0, u=+7.895), right is NW tower junction (t=12.445, u=-4.55)
  const fBoxN = makeWallFrame(uBoxE, vBoxN, -4.55, vBoxN, 0, 1);
  const yPorthole = 12.45;
  const rPorthole = 0.52;
  const phHalf = 0.68;
  const nPortholeTs = [2.65, 5.35, 8.05, 10.75];
  const nBoxHoles: RectHole[] = [
    // 4 circular porthole cells
    ...nPortholeTs.map(tc => ({t0: tc - phHalf, t1: tc + phHalf, y0: yPorthole - phHalf, y1: yPorthole + phHalf})),
    // Tall double-leaf service/hoist door directly under 2nd porthole (t = 4.62 .. 6.08, y = 8.46 .. 11.68)
    {t0: 4.62, t1: 6.08, y0: 8.46, y1: 11.68},
    // Upper-right (NW) 2-bay ribbon window crossing the red stripe:
    // Left bay above red stripe (t = 7.90 .. 9.35, y = 16.08 .. 17.18)
    {t0: 7.90, t1: 9.35, y0: 16.08, y1: 17.18},
    // Right bay above red stripe (t = 9.52 .. 12.15, y = 16.08 .. 17.18)
    {t0: 9.52, t1: 12.15, y0: 16.08, y1: 17.18},
    // Narrow 2-pane strip below red stripe on right bay (t = 9.52 .. 12.15, y = 15.18 .. 15.84)
    {t0: 9.52, t1: 12.15, y0: 15.18, y1: 15.84},
  ];
  cutRectWall(fBoxN, 'white', 0, fBoxN.len, yBoxBot, yBoxTop, nBoxHoles);
  nPortholeTs.forEach((tc, idx) =>
    addPortholeCell(fBoxN, tc, yPorthole, phHalf, phHalf, rPorthole, 'white', {louverBars: idx === 1}),
  );
  // Double-leaf white metal service/hoist door (recessed 0.14 m with crisp perimeter frame & center seam)
  pushQuad('frame', WF(fBoxN, 4.62, 8.46, -0.14), WF(fBoxN, 4.62, 8.46, 0), WF(fBoxN, 4.62, 11.68, 0), WF(fBoxN, 4.62, 11.68, -0.14));
  pushQuad('frame', WF(fBoxN, 6.08, 8.46, 0), WF(fBoxN, 6.08, 8.46, -0.14), WF(fBoxN, 6.08, 11.68, -0.14), WF(fBoxN, 6.08, 11.68, 0));
  pushQuad('frame', WF(fBoxN, 4.62, 8.46, 0), WF(fBoxN, 6.08, 8.46, 0), WF(fBoxN, 6.08, 8.46, -0.14), WF(fBoxN, 4.62, 8.46, -0.14));
  pushQuad('frame', WF(fBoxN, 4.62, 11.68, -0.14), WF(fBoxN, 6.08, 11.68, -0.14), WF(fBoxN, 6.08, 11.68, 0), WF(fBoxN, 4.62, 11.68, 0));
  wallQuad(fBoxN, 'white', 4.62, 6.08, 8.46, 11.68, -0.13);
  wallBox(fBoxN, 'stone', 5.33, 5.37, 8.50, 11.64, -0.13, -0.06); // center double-door vertical seam
  wallBox(fBoxN, 'stone', 4.82, 5.12, 8.85, 9.05, -0.13, -0.06);  // small lower kick/vent plate

  // Upper-NW recessed ribbon windows
  addRecessedOpening(fBoxN, 7.90, 9.35, 16.08, 17.18, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', transoms: [0.48]});
  addRecessedOpening(fBoxN, 9.52, 12.15, 16.08, 17.18, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 1, transoms: [0.48]});
  addRecessedOpening(fBoxN, 9.52, 12.15, 15.18, 15.84, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 1});
  addCladdingSeams(fBoxN, 0.04, fBoxN.len - 0.04, nBoxHoles);
  addRedStripe(fBoxN, -0.02, fBoxN.len);

  // ---- 4B. EAST FACADE OF WHITE BOX (w04-82, u = +7.895, v = +1.95 -> +6.573, len = 4.623 m) ----
  // Viewed from East (+u): left is SE tower junction (t=0, v=+1.95), right is NE corner (t=4.623, v=+6.573)
  const fBoxE = makeWallFrame(uBoxE, 1.950, uBoxE, vBoxN, 1, 0);
  const eBoxHoles: RectHole[] = [
    {t0: 2.31 - phHalf, t1: 2.31 + phHalf, y0: yPorthole - phHalf, y1: yPorthole + phHalf},
  ];
  cutRectWall(fBoxE, 'white', 0, fBoxE.len, yBoxBot, yBoxTop, eBoxHoles);
  addPortholeCell(fBoxE, 2.31, yPorthole, phHalf, phHalf, rPorthole, 'white');
  addCladdingSeams(fBoxE, 0.04, fBoxE.len - 0.04, eBoxHoles);
  addRedStripe(fBoxE, 0.0, fBoxE.len + 0.02);

  // ---- 4C. SOUTH FACADE OF WHITE BOX (w02-171, u = -7.875 -> +2.577 + step to +4.664, v = -6.577) ----
  // Viewed from South (-v): left is SW corner (t=0, u=-7.875), right is SE step (t=10.452, u=+2.577)
  const fBoxS = makeWallFrame(uBoxW, vBoxS, 2.577, vBoxS, 0, -1);
  const sPortholeTs = [1.85, 4.35, 6.85, 9.15];
  const sBoxHoles: RectHole[] = [
    ...sPortholeTs.map(tc => ({t0: tc - phHalf, t1: tc + phHalf, y0: yPorthole - phHalf, y1: yPorthole + phHalf})),
    // Upper-SW 2-bay recessed ribbon window crossing the red stripe (clearly visible in south-sw-0020.jpg!)
    {t0: 0.45, t1: 2.85, y0: 16.08, y1: 17.22},
    {t0: 0.45, t1: 2.85, y0: 15.18, y1: 15.84},
  ];
  cutRectWall(fBoxS, 'white', 0, fBoxS.len, yBoxBot, yBoxTop, sBoxHoles);
  for (const tc of sPortholeTs) {
    addPortholeCell(fBoxS, tc, yPorthole, phHalf, phHalf, rPorthole, 'white');
  }
  addRecessedOpening(fBoxS, 0.45, 2.85, 16.08, 17.22, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 1, transoms: [0.50]});
  addRecessedOpening(fBoxS, 0.45, 2.85, 15.18, 15.84, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 1});
  addCladdingSeams(fBoxS, 0.04, fBoxS.len - 0.04, sBoxHoles);
  addRedStripe(fBoxS, -0.02, fBoxS.len + 0.02);

  // Recessed east cheek & south return connecting South main face to SE tower (u=2.577..4.664, v=-5.30)
  const fBoxSECheek = makeWallFrame(2.577, vBoxS, 2.577, -5.30, 1, 0);
  wallQuad(fBoxSECheek, 'white', 0, fBoxSECheek.len, yBoxBot, yBoxTop, 0);
  addRedStripe(fBoxSECheek, 0, fBoxSECheek.len);
  const fBoxSEReturn = makeWallFrame(2.577, -5.30, 4.664, -5.30, 0, -1);
  wallQuad(fBoxSEReturn, 'white', 0, fBoxSEReturn.len, yBoxBot, yBoxTop, 0);
  addRedStripe(fBoxSEReturn, 0, fBoxSEReturn.len);

  // ---- 4D. WEST FACADE OF WHITE BOX (w03-262, u = -7.875, v = -0.756 -> -6.576, len = 5.82 m) ----
  // Viewed from West (-u): left is NW tower junction (t=0, v=-0.756), right is SW corner (t=5.82, v=-6.576)
  const fBoxW = makeWallFrame(uBoxW, -0.756, uBoxW, vBoxS, -1, 0);
  const wBoxHoles: RectHole[] = [
    // Single circular porthole at mid-height (offset slightly right of center, matching w03-262.jpg)
    {t0: 3.40 - phHalf, t1: 3.40 + phHalf, y0: yPorthole - phHalf, y1: yPorthole + phHalf},
    // Wide 2-bay upper ribbon window crossing the red stripe (matching w03-262.jpg & south-sw-0020.jpg!)
    {t0: 0.40, t1: 3.45, y0: 16.08, y1: 17.28},
    {t0: 0.40, t1: 4.85, y0: 15.18, y1: 15.84},
  ];
  cutRectWall(fBoxW, 'white', 0, fBoxW.len, yBoxBot, yBoxTop, wBoxHoles);
  addPortholeCell(fBoxW, 3.40, yPorthole, phHalf, phHalf, rPorthole, 'white');
  addRecessedOpening(fBoxW, 0.40, 3.45, 16.08, 17.28, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 1, transoms: [0.50]});
  addRecessedOpening(fBoxW, 0.40, 4.85, 15.18, 15.84, {depth: 0.24, revealCol: 'white', frameCol: 'frame', glassCol: 'glass', mullions: 2});
  addCladdingSeams(fBoxW, 0.04, fBoxW.len - 0.04, wBoxHoles);
  addRedStripe(fBoxW, 0.0, fBoxW.len + 0.02);

  // =========================================================================
  // 5. FLAT ROOF, PARAPET COPING & ROOFTOP DETAILS (y = 18.30 m)
  // =========================================================================
  const yRoofDeck = yBoxTop - 0.34;
  // Flat dark bitumen roof deck clipped cleanly to exact service-box plan (zero poke-through into towers!)
  // North-East band (u: -4.55 .. uBoxE, v: +1.95 .. vBoxN)
  pushQuad('slate', UV(-4.55, yRoofDeck, 1.95), UV(uBoxE, yRoofDeck, 1.95), UV(uBoxE, yRoofDeck, vBoxN), UV(-4.55, yRoofDeck, vBoxN));
  // Central waist between towers (u: -4.55 .. 4.664, v: -5.30 .. +1.95)
  pushQuad('slate', UV(-4.55, yRoofDeck, -5.30), UV(4.664, yRoofDeck, -5.30), UV(4.664, yRoofDeck, 1.95), UV(-4.55, yRoofDeck, 1.95));
  // South-West wing (u: uBoxW .. -4.55, v: vBoxS .. -0.756)
  pushQuad('slate', UV(uBoxW, yRoofDeck, vBoxS), UV(-4.55, yRoofDeck, vBoxS), UV(-4.55, yRoofDeck, -0.756), UV(uBoxW, yRoofDeck, -0.756));
  // South-Central projection (u: -4.55 .. 2.577, v: vBoxS .. -5.30)
  pushQuad('slate', UV(-4.55, yRoofDeck, vBoxS), UV(2.577, yRoofDeck, vBoxS), UV(2.577, yRoofDeck, -5.30), UV(-4.55, yRoofDeck, -5.30));

  // Crisp parapet wall & coping cap sitting cleanly ON TOP of yBoxTop (zero vertical wall overlap!)
  // Inner parapet walls from yRoofDeck up to yBoxTop (inset 0.28 m from outer wall face)
  addUVBox('white', -4.55, uBoxE - 0.06, yRoofDeck, yBoxTop, vBoxN - 0.28, vBoxN - 0.06);
  addUVBox('white', uBoxE - 0.28, uBoxE - 0.06, yRoofDeck, yBoxTop, 1.95, vBoxN - 0.28);
  addUVBox('white', uBoxW + 0.06, 2.52, yRoofDeck, yBoxTop, vBoxS + 0.06, vBoxS + 0.28);
  addUVBox('white', uBoxW + 0.06, uBoxW + 0.28, yRoofDeck, yBoxTop, vBoxS + 0.28, -0.76);
  addUVBox('white', 2.30, 2.52, yRoofDeck, yBoxTop, vBoxS + 0.28, -5.24);
  addUVBox('white', 2.30, 4.664, yRoofDeck, yBoxTop, -5.24, -5.02);
  // Top coping cap strictly above yBoxTop (yBoxTop .. yBoxTop + 0.06)
  addUVBox('concrete', -4.55, uBoxE, yBoxTop, yBoxTop + 0.06, vBoxN - 0.28, vBoxN);
  addUVBox('concrete', uBoxE - 0.28, uBoxE, yBoxTop, yBoxTop + 0.06, 1.95, vBoxN - 0.28);
  addUVBox('concrete', uBoxW, 2.577, yBoxTop, yBoxTop + 0.06, vBoxS, vBoxS + 0.28);
  addUVBox('concrete', uBoxW, uBoxW + 0.28, yBoxTop, yBoxTop + 0.06, vBoxS + 0.28, -0.76);
  addUVBox('concrete', 2.30, 2.577, yBoxTop, yBoxTop + 0.06, vBoxS + 0.28, -5.30);
  addUVBox('concrete', 2.30, 4.664, yBoxTop, yBoxTop + 0.06, -5.30, -5.02);

  // Roof access hatch / low mechanical skylight curb on flat roof
  addUVBox('concrete', -1.8, 1.6, yRoofDeck, yRoofDeck + 0.65, -1.6, 1.8);
  addUVBox('slate', -1.85, 1.65, yRoofDeck + 0.65, yRoofDeck + 0.74, -1.65, 1.85);
  // Small NE corner CCTV camera mast (visible in w01-352.thumb.jpg & w04-82.thumb.jpg)
  addUVBox('concrete', uBoxE - 0.45, uBoxE - 0.33, yRoofDeck, yBoxTop + 1.05, vBoxN - 0.45, vBoxN - 0.33);
  addUVBox('white', uBoxE - 0.55, uBoxE - 0.12, yBoxTop + 0.90, yBoxTop + 1.12, vBoxN - 0.50, vBoxN - 0.28);

  // Flush all accumulated geometries by material
  for (const [col, pos] of tris) {
    if (!pos.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, col);
  }
}
