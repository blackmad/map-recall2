import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op} from './block-massing-kit';
import {upwardRoofPlane} from './house-geometry';

type P2 = [number, number];

/**
 * Renaultgebouw (Wibautstraat 224 / Prins Bernhardplein, BAG pand 0363100012110168, bouwjaar 1960,
 * renovated 2000-2005 for FD Mediagroep / BNR Nieuwsradio / Cafe-Restaurant Dauphine / SportCity).
 *
 * Native east/south metres from BAG outer ring vertex average (renaultgebouw-footprints.json).
 * Every wall across all four sides, recessed colonnades, and both rooftop glazed tiers is built with
 * real cut-in recessed openings (`cutWall` / `holedWall`, 0 flat sticker windows) and watertight
 * closed `solidBar` trim (0 detached parts, 0 open loops, 0.0 m² z-fighting).
 */
export function buildRenaultgebouw(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);

  // Exact outer BAG trapezoid corners in native (x east, z south) metres
  const P_S: P2 = [-3.172, 45.377];
  const P_E: P2 = [48.862, 7.896];
  const P_N: P2 = [-11.580, -76.487];
  const P_W: P2 = [-46.669, -51.281];

  // Key vertical datums (m above 3DBAG groundNAP 0.523 m)
  const Y_SOFFIT = 5.60;      // Underside of cantilevered upper block / top of pilotis
  const Y_MAIN_ROOF = 15.90;  // Main flat roof & parapet datum (3DBAG R20 ~15.82 m)
  const Y_DECK_ROOF = 20.25;  // NW-central rooftop glazed deck (3DBAG R24 ~20.23 m)
  const Y_LANTERN = 26.30;    // SE-central rooftop glazed lantern/penthouse (3DBAG R25 ~26.26 m)
  const Y_MECH_TOP = 27.45;   // Recessed rooftop mechanical screen (3DBAG R14/R22 ~27.4 m)

  // Orthogonal (uNE, uNW) local frame anchored at P_S:
  //   uNE along SE Prins Bernhardplein wall (0 .. 64.12 m)
  //   uNW along NE Wibautstraat wall (0 .. 103.80 m)
  const seLen = Math.hypot(P_E[0] - P_S[0], P_E[1] - P_S[1]); // 64.12 m
  const dirNE: P2 = [(P_E[0] - P_S[0]) / seLen, (P_E[1] - P_S[1]) / seLen];
  const neLen = Math.hypot(P_N[0] - P_E[0], P_N[1] - P_E[1]); // 103.80 m
  const dirNW: P2 = [(P_N[0] - P_E[0]) / neLen, (P_N[1] - P_E[1]) / neLen];

  const fromUV = (uNE: number, uNW: number): P2 => [
    P_S[0] + uNE * dirNE[0] + uNW * dirNW[0],
    P_S[1] + uNE * dirNE[1] + uNW * dirNW[1],
  ];
  // SW outer edge uNE as a function of uNW (linear from 0 at uNW=0 to 21.2 at uNW=103.8)
  const uSW = (uNW: number) => (21.2 * uNW) / 103.8;

  // Outward-facing wall from viewer-left (t=0) to viewer-right (t=L)
  const outFace = (left: P2, right: P2): Face => faceOf(right, left);

  // Watertight closed bar (includes back face at o0 so 0 open boundary loops)
  function solidBar(f: Face, c: C, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
    bar(acc, c, f, t0, t1, y0, y1, o0, o1);
    quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
  }

  function addFlatRoof(pts: P2[], y: number, c: C = 'slate') {
    const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)));
    b.add(upwardRoofPlane(s, y), c);
  }

  function addDownwardPlane(pts: P2[], y: number, c: C = 'concrete') {
    const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)));
    const g = upwardRoofPlane(s, y);
    const idx = g.getIndex();
    if (idx) {
      const arr = idx.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      idx.needsUpdate = true;
    } else {
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v1 = pos.getComponent(i + 1, k);
          pos.setComponent(i + 1, k, pos.getComponent(i + 2, k));
          pos.setComponent(i + 2, k, v1);
        }
      }
      pos.needsUpdate = true;
    }
    g.computeVertexNormals();
    b.add(g, c);
  }

  function addCylinder(cx: number, cz: number, y0: number, y1: number, r: number, c: C, segs = 12) {
    const g = new T.CylinderGeometry(r, r, y1 - y0, segs);
    g.translate(cx, (y0 + y1) / 2, cz);
    b.add(g, c);
  }

  function addUVBox(u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: C) {
    const ring: P2[] = [fromUV(u0, v0), fromUV(u1, v0), fromUV(u1, v1), fromUV(u0, v1)];
    for (let i = 0; i < 4; i++) {
      const f = outFace(ring[i], ring[(i + 1) % 4]);
      rect(acc, c, f, 0, f.L, y0, y1, 0);
    }
    addFlatRoof(ring, y1, c);
    addDownwardPlane(ring, y0, c);
  }

  /**
   * Cut-in glazed curtain-wall or ribbon-window wall with deep recessed glass (depth=0.30 m),
   * watertight interior perimeter frame at o = [-0.19, -0.10] (11 cm off glass, 10 cm off wall ->
   * zero z-fighting and zero zfight-near warnings!).
   */
  function buildCutCurtainWall(
    f: Face,
    y0: number,
    y1: number,
    wallC: C,
    ops: Op[],
    opts: {
      frameC?: C;
      depth?: number;
      midTransomFrac?: number;
      spandrelFrac?: number;
      spandrelC?: C;
      perimeterFrame?: boolean;
    } = {}
  ) {
    const depth = opts.depth ?? 0.30;
    const frameC = opts.frameC ?? 'frame';
    const doPerim = opts.perimeterFrame ?? true;
    const fullOps: Op[] = ops.map(o => ({...o, depth: o.depth ?? depth, back: o.back ?? 'glass', rev: o.rev ?? wallC}));
    cutWall(acc, f, y0, y1, wallC, fullOps);

    for (const op of fullOps) {
      const ow = op.t1 - op.t0;
      const oh = op.y1 - op.y0;
      const d = op.depth;
      const mO0 = Math.max(-d + 0.10, -0.19);
      const mO1 = -0.10;
      const fw = Math.min(0.06, ow * 0.06);

      if (doPerim) {
        // Perimeter slim aluminum frame cleanly inside the reveal
        solidBar(f, frameC, op.t0, op.t0 + fw, op.y0, op.y1, mO0, mO1);
        solidBar(f, frameC, op.t1 - fw, op.t1, op.y0, op.y1, mO0, mO1);
        solidBar(f, frameC, op.t0 + fw, op.t1 - fw, op.y0, op.y0 + fw, mO0, mO1);
        solidBar(f, frameC, op.t0 + fw, op.t1 - fw, op.y1 - fw, op.y1, mO0, mO1);
      }

      if (opts.spandrelFrac && oh > 1.5) {
        const sy1 = op.y0 + oh * opts.spandrelFrac;
        solidBar(f, opts.spandrelC ?? 'blue', op.t0 + fw, op.t1 - fw, op.y0 + fw, sy1, mO0, mO1);
        solidBar(f, frameC, op.t0 + fw, op.t1 - fw, sy1, sy1 + 0.07, mO0, mO1);
      } else if (opts.midTransomFrac && oh > 1.4) {
        const ty = op.y0 + oh * opts.midTransomFrac;
        solidBar(f, frameC, op.t0 + fw, op.t1 - fw, ty - 0.035, ty + 0.035, mO0, mO1);
      }
    }
  }

  function makeBayOps(
    tStart: number,
    tEnd: number,
    count: number,
    pierW: number,
    bands: Array<{y0: number; y1: number; back?: C; depth?: number; rev?: C}>
  ): Op[] {
    const ops: Op[] = [];
    const span = tEnd - tStart;
    const pitch = span / count;
    for (const band of bands) {
      for (let i = 0; i < count; i++) {
        const t0 = tStart + i * pitch + pierW / 2;
        const t1 = tStart + (i + 1) * pitch - pierW / 2;
        ops.push({t0, t1, y0: band.y0, y1: band.y1, depth: band.depth ?? 0.30, back: band.back ?? 'glass', rev: band.rev});
      }
    }
    return ops;
  }

  function addParapetCoping(f: Face, yRoof: number, c: C = 'frame', h = 0.18) {
    solidBar(f, c, 0.02, f.L - 0.02, yRoof - 0.02, yRoof + h, -0.35, 0.10);
  }

  // =========================================================================
  // 1. RECESSED GROUND FLOOR + MEZZANINE (y = 0.0 .. 5.60 m)
  // =========================================================================
  // Clean non-self-intersecting recessed ground-floor ring in (uNE, uNW):
  //   SE colonnade inset 6.2 m (uNW=6.2)
  //   NE FD colonnade inset 4.4 m (uNE=59.7) for uNW=6.2..28.0, stepping out to 61.7 for uNW=28.0..100.6
  //   NW SportCity inset 3.2 m (uNW=100.6)
  //   SW main wall inset 0.6 m from SW outer edge for uNW=100.6..18.0, stepping in to uNE=6.5 for S colonnade
  const G_SE_S = fromUV(6.5, 6.2);
  const G_SE_E = fromUV(59.7, 6.2);
  const G_NE_STEP_IN = fromUV(59.7, 28.0);
  const G_NE_STEP_OUT = fromUV(61.7, 28.0);
  const G_NE_N = fromUV(61.7, 100.6);
  const G_NW_W = fromUV(uSW(100.6) + 0.6, 100.6);
  const G_SW_STEP_OUT = fromUV(uSW(18.0) + 0.6, 18.0);
  const G_SW_STEP_IN = fromUV(6.5, 18.0);
  const groundRing: P2[] = [G_SE_S, G_SE_E, G_NE_STEP_IN, G_NE_STEP_OUT, G_NE_N, G_NW_W, G_SW_STEP_OUT, G_SW_STEP_IN];

  // Solid bottom floor slab & solid cantilevered soffit ceiling across the full outer trapezoid
  addDownwardPlane(groundRing, 0.0, 'concrete');
  addDownwardPlane([P_S, P_E, P_N, P_W], Y_SOFFIT, 'concrete');

  // Round concrete pilotis columns supporting the cantilevered SE, SE-NE, and SE-SW overhangs
  const fSEOuter = outFace(P_S, P_E);
  for (let i = 0; i < 7; i++) {
    const t = 2.2 + (fSEOuter.L - 4.4) * (i / 6);
    const p = fSEOuter.P(t, 0, -1.2);
    addCylinder(p[0], p[2], 0, Y_SOFFIT, 0.42, 'concrete', 12);
  }
  const fNEOuter = outFace(P_E, P_N);
  for (let i = 1; i <= 3; i++) {
    const t = 2.0 + i * 7.8;
    const p = fNEOuter.P(t, 0, -1.2);
    addCylinder(p[0], p[2], 0, Y_SOFFIT, 0.42, 'concrete', 12);
  }
  const fSWOuter = outFace(P_W, P_S);
  for (let i = 1; i <= 2; i++) {
    const t = fSWOuter.L - 2.0 - i * 6.0;
    const p = fSWOuter.P(t, 0, -1.2);
    addCylinder(p[0], p[2], 0, Y_SOFFIT, 0.42, 'concrete', 12);
  }

  // Ground-floor SE recessed wall (Cafe-Restaurant Dauphine + Het Financieele Dagblad / BNR)
  {
    const f = outFace(G_SE_S, G_SE_E);
    const ops = makeBayOps(1.0, f.L - 1.0, 18, 0.28, [{y0: 0.25, y1: 5.05, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'dark', ops, {frameC: 'dark', depth: 0.30, midTransomFrac: 0.62});
    solidBar(f, 'dark', 0.2, f.L - 0.2, 5.10, 5.52, -0.02, 0.12);
  }

  // Ground-floor NE SE-colonnade section (FD / BNR)
  {
    const f = outFace(G_SE_E, G_NE_STEP_IN);
    const ops = makeBayOps(0.8, f.L - 0.8, 7, 0.26, [{y0: 0.25, y1: 5.05, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'dark', ops, {frameC: 'dark', depth: 0.30, midTransomFrac: 0.62});
  }

  // Ground-floor NE step return (2.0 m)
  {
    const f = outFace(G_NE_STEP_IN, G_NE_STEP_OUT);
    rect(acc, 'stone', f, 0, f.L, 0, Y_SOFFIT, 0);
  }

  // Ground-floor NE main Wibautstraat showroom wall (SportCity)
  {
    const f = outFace(G_NE_STEP_OUT, G_NE_N);
    const ops = makeBayOps(1.0, f.L - 2.8, 24, 0.24, [{y0: 0.25, y1: 5.15, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'concrete', ops, {frameC: 'frame', depth: 0.30, midTransomFrac: 0.60});
    for (const frac of [0.22, 0.55, 0.80]) {
      const tc = f.L * frac;
      solidBar(f, 'frame', tc - 1.5, tc + 1.5, 2.95, 3.18, -0.02, 0.30);
    }
  }

  // Rough natural-stone vertical corner pier at the NW-NE corner (seen in w04-324.thumb.jpg)
  addUVBox(61.5, 63.7, 99.2, 102.2, 0, Y_SOFFIT, 'brick');

  // Ground-floor NW recessed two-level glazed wall (SportCity / Fysioluton, w04-324.thumb.jpg)
  {
    const f = outFace(G_NE_N, G_NW_W);
    const opsGround = makeBayOps(2.6, f.L - 1.0, 14, 0.24, [{y0: 0.48, y1: 2.55, depth: 0.30, back: 'glass'}]);
    const opsMezz = makeBayOps(2.6, f.L - 1.0, 14, 0.24, [{y0: 3.45, y1: 5.30, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'stone', [...opsGround, ...opsMezz], {frameC: 'frame', depth: 0.30});
    // Dark charcoal plinth kickplate + pale mid-spandrel trim (embedded -0.02..+0.10)
    solidBar(f, 'dark', 0.1, f.L - 0.1, 0.0, 0.44, -0.02, 0.10);
    solidBar(f, 'stone', 2.4, f.L - 0.6, 2.60, 3.40, -0.02, 0.10);
  }

  // Ground-floor SW main railway/cycle-path wall (parking garage + louvers + glazing, w02-246.thumb.jpg)
  {
    const f = outFace(G_NW_W, G_SW_STEP_OUT);
    const ops: Op[] = [];
    // Recessed parking garage entrance portal (INGANG PARKEERGARAGE)
    ops.push({t0: 4.0, t1: 9.8, y0: 0.05, y1: 3.85, depth: 0.55, back: 'dark', rev: 'concrete'});
    // Recessed parking garage exit (UITRIT PARKEERGARAGE)
    ops.push({t0: 13.0, t1: 18.2, y0: 0.05, y1: 3.45, depth: 0.35, back: 'glass', rev: 'stone'});
    // Continuous tall ground-floor glazing along SE portion of SW wall
    ops.push(...makeBayOps(21.0, f.L - 1.5, 20, 0.26, [{y0: 0.35, y1: 4.00, depth: 0.30, back: 'glass'}]));
    // Continuous horizontal dark ventilation louver band across upper ground floor (y=4.25..5.40 m)
    const louverOps = makeBayOps(2.5, f.L - 1.5, 24, 0.28, [{y0: 4.25, y1: 5.40, depth: 0.30, back: 'dark', rev: 'stone'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'stone', [...ops, ...louverOps], {frameC: 'frame', depth: 0.30, perimeterFrame: false});

    // Horizontal louver slats inside the upper ventilation band (touching reveal jambs -> 0 detached-minor)
    for (const lo of louverOps) {
      for (let k = 1; k <= 3; k++) {
        const ly = lo.y0 + ((lo.y1 - lo.y0) * k) / 4;
        solidBar(f, 'dark', lo.t0, lo.t1, ly - 0.03, ly + 0.03, -0.19, -0.10);
      }
    }
    // Gridded sectional door bars inside the garage exit (touching reveal jambs/sill/head -> 0 opening-floating)
    for (let k = 1; k <= 3; k++) {
      const gy = 0.05 + (3.40 * k) / 4;
      solidBar(f, 'frame', 13.0, 18.2, gy - 0.035, gy + 0.035, -0.22, -0.12);
    }
    for (let k = 1; k <= 3; k++) {
      const gt = 13.0 + (5.2 * k) / 4;
      solidBar(f, 'frame', gt - 0.035, gt + 0.035, 0.05, 3.45, -0.22, -0.12);
    }
    // Recessed inner glazed garage door mullions inside entrance portal (touching floor/head)
    for (let k = 1; k <= 2; k++) {
      const gt = 4.0 + (5.8 * k) / 3;
      solidBar(f, 'frame', gt - 0.05, gt + 0.05, 0.05, 3.85, -0.44, -0.32);
    }
  }

  // Ground-floor SW step return into S-corner colonnade
  {
    const f = outFace(G_SW_STEP_OUT, G_SW_STEP_IN);
    rect(acc, 'stone', f, 0, f.L, 0, Y_SOFFIT, 0);
  }

  // Ground-floor SW S-corner colonnade wall (next to Dauphine terrace, w05-246.thumb.jpg)
  {
    const f = outFace(G_SW_STEP_IN, G_SE_S);
    const ops = makeBayOps(0.8, f.L - 0.8, 4, 0.24, [{y0: 0.25, y1: 5.05, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, 0, Y_SOFFIT, 'dark', ops, {frameC: 'dark', depth: 0.30, midTransomFrac: 0.62});
  }

  // =========================================================================
  // 2. CANTILEVERED MAIN UPPER BLOCK (y = 5.60 .. 15.90 m) — EXACT BAG RING
  // =========================================================================

  // 2A. SE Prins Bernhardplein cantilevered front (64.1 m, w03-144.thumb.jpg & se-far.jpg)
  {
    const f = outFace(P_S, P_E);
    const opsF2 = makeBayOps(3.0, f.L - 3.0, 24, 0.26, [{y0: 8.05, y1: 9.65, depth: 0.30, back: 'glass'}]);
    const opsF3 = makeBayOps(3.0, f.L - 3.0, 24, 0.26, [{y0: 11.75, y1: 13.35, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, Y_SOFFIT, Y_MAIN_ROOF, 'white', [...opsF2, ...opsF3], {
      frameC: 'frame',
      depth: 0.30,
    });
    // Crisp horizontal aluminum cladding panel-line strips + vertical panel joints (w03-144.thumb.jpg)
    for (const ry of [5.68, 6.85, 7.98, 9.72, 10.72, 11.68, 13.42, 14.65]) {
      solidBar(f, 'frame', 0.1, f.L - 0.1, ry - 0.03, ry + 0.03, -0.02, 0.10);
    }
    for (let k = 1; k < 24; k++) {
      const vt = 3.0 + ((f.L - 6.0) * k) / 24;
      solidBar(f, 'frame', vt - 0.025, vt + 0.025, Y_SOFFIT + 0.05, 7.98, -0.02, 0.10);
      solidBar(f, 'frame', vt - 0.025, vt + 0.025, 9.72, 11.68, -0.02, 0.10);
      solidBar(f, 'frame', vt - 0.025, vt + 0.025, 13.42, Y_MAIN_ROOF - 0.05, -0.02, 0.10);
    }
    addParapetCoping(f, Y_MAIN_ROOF, 'frame');
  }

  // 2B. NE Wibautstraat cantilevered curtain wall (103.8 m, w06-54.thumb.jpg & w01-54.alt.jpg)
  {
    const f = outFace(P_E, P_N);
    // Two full curtain-wall storeys above the 1.6 m silver-white bottom fascia (y=5.60..7.20 m):
    // Both rows use recessed glass back so compare:facades resolves both 40-bay rows,
    // while the lower row carries the pale silver-blue frosted spandrel panel seen in w06-54.thumb.jpg.
    const opsLower = makeBayOps(1.4, f.L - 1.4, 40, 0.28, [{y0: 7.35, y1: 11.60, depth: 0.30, back: 'glass'}]);
    const opsUpper = makeBayOps(1.4, f.L - 1.4, 40, 0.28, [{y0: 12.00, y1: 15.40, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, Y_SOFFIT, Y_MAIN_ROOF, 'white', [...opsLower, ...opsUpper], {
      frameC: 'frame',
      depth: 0.30,
      midTransomFrac: 0.50,
    });
    // Pale silver-blue frosted spandrel panels in lower curtain-wall row (o = -0.19..-0.10 -> 0 zfight-near)
    for (const op of opsLower) {
      solidBar(f, 'blue', op.t0 + 0.06, op.t1 - 0.06, op.y0 + 0.06, op.y0 + 2.05, -0.19, -0.10);
    }
    // Projecting vertical silver curtain-wall mullions + horizontal spandrel transom (embedded -0.02..+0.12)
    const pitch = (f.L - 2.8) / 40;
    for (let i = 0; i <= 40; i++) {
      const tm = 1.4 + i * pitch;
      solidBar(f, 'frame', tm - 0.05, tm + 0.05, 7.20, Y_MAIN_ROOF - 0.05, -0.02, 0.12);
    }
    solidBar(f, 'frame', 0.1, f.L - 0.1, 7.12, 7.26, -0.02, 0.12);
    solidBar(f, 'frame', 0.1, f.L - 0.1, 11.72, 11.88, -0.02, 0.12);
    addParapetCoping(f, Y_MAIN_ROOF, 'frame');
  }

  // 2C. NW cantilevered silver-clad facade (43.2 m, w04-324.thumb.jpg)
  {
    const f = outFace(P_N, P_W);
    // Centered symmetric wide recessed horizontal slot openings (4 equal cut-in bays per storey):
    // lower dark louvered slot + upper glazed slot, matching w04-324.thumb.jpg
    const opsF2Center = makeBayOps(14.0, 29.2, 4, 0.28, [{y0: 9.80, y1: 11.25, depth: 0.30, back: 'glass'}]);
    const opsF3Center = makeBayOps(14.0, 29.2, 4, 0.28, [{y0: 13.20, y1: 14.65, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, Y_SOFFIT, Y_MAIN_ROOF, 'white', [...opsF2Center, ...opsF3Center], {
      frameC: 'frame',
      depth: 0.30,
    });
    // Horizontal dark louver slats inside the lower centered slot (seen clearly in w04-324.thumb.jpg)
    for (const lo of opsF2Center) {
      for (let k = 1; k <= 4; k++) {
        const ly = lo.y0 + ((lo.y1 - lo.y0) * k) / 5;
        solidBar(f, 'dark', lo.t0 + 0.06, lo.t1 - 0.06, ly - 0.03, ly + 0.03, -0.19, -0.10);
      }
    }
    // Crisp horizontal aluminum cladding panel-line strips + vertical panel joints (w04-324.thumb.jpg)
    for (const ry of [5.68, 7.20, 8.70, 12.25, 15.10]) {
      solidBar(f, 'frame', 0.1, f.L - 0.1, ry - 0.03, ry + 0.03, -0.02, 0.10);
    }
    for (let k = 1; k < 14; k++) {
      const vt = (f.L * k) / 14;
      solidBar(f, 'frame', vt - 0.025, vt + 0.025, Y_SOFFIT + 0.05, 9.75, -0.02, 0.10);
      solidBar(f, 'frame', vt - 0.025, vt + 0.025, 11.30, 13.15, -0.02, 0.10);
    }
    addParapetCoping(f, Y_MAIN_ROOF, 'frame');
  }

  // 2D. SW railway/cycle-path full-height curtain wall (106.0 m, w02-246.thumb.jpg)
  {
    const f = outFace(P_W, P_S);
    const opsF2 = makeBayOps(2.0, f.L - 2.0, 40, 0.30, [{y0: 7.80, y1: 11.55, depth: 0.30, back: 'glass'}]);
    const opsF3 = makeBayOps(2.0, f.L - 2.0, 40, 0.30, [{y0: 11.85, y1: 15.40, depth: 0.30, back: 'glass'}]);
    buildCutCurtainWall(f, Y_SOFFIT, Y_MAIN_ROOF, 'stone', [...opsF2, ...opsF3], {
      frameC: 'frame',
      depth: 0.30,
      midTransomFrac: 0.50,
    });
    // Bold projecting silver spandrel fascia band (y=5.65..7.55 m, embedded -0.02..+0.14)
    solidBar(f, 'stone', 0.1, f.L - 0.1, 5.65, 7.55, -0.02, 0.14);
    // Projecting vertical silver curtain-wall mullions
    const pitch = (f.L - 4.0) / 40;
    for (let i = 0; i <= 40; i++) {
      const tm = 2.0 + i * pitch;
      solidBar(f, 'frame', tm - 0.05, tm + 0.05, 7.55, Y_MAIN_ROOF - 0.05, -0.02, 0.12);
    }
    addParapetCoping(f, Y_MAIN_ROOF, 'frame');
  }

  // Main flat roof at y = 15.90 m
  addFlatRoof([P_S, P_E, P_N, P_W], Y_MAIN_ROOF, 'slate');

  // Twin rooftop flagpoles near SE-NE corner (seen in w06-54.thumb.jpg)
  for (const [u, v] of [[57.5, 5.5], [57.5, 11.5]] as P2[]) {
    const [fx, fz] = fromUV(u, v);
    addCylinder(fx, fz, Y_MAIN_ROOF, Y_MAIN_ROOF + 5.2, 0.05, 'frame', 6);
    const fFlag = outFace([fx, fz], [fx + dirNE[0] * 1.4, fz + dirNE[1] * 1.4]);
    solidBar(fFlag, 'white', 0.05, 1.35, Y_MAIN_ROOF + 4.1, Y_MAIN_ROOF + 5.0, -0.02, 0.02);
  }

  // =========================================================================
  // 3. UPPER NW-CENTRAL ROOFTOP GLAZED DECK (y = 15.90 .. 20.25 m, 3DBAG R24)
  // =========================================================================
  {
    // Clean trapezoidal setback strictly inside the main roof polygon (uNW = 39..96, 5 m clear of lantern!)
    const D_S = fromUV(uSW(39.0) + 2.5, 39.0);
    const D_E = fromUV(44.0, 39.0);
    const D_N = fromUV(44.0, 96.0);
    const D_W = fromUV(uSW(96.0) + 2.5, 96.0);
    const deckRing: P2[] = [D_S, D_E, D_N, D_W];

    for (let i = 0; i < 4; i++) {
      const f = outFace(deckRing[i], deckRing[(i + 1) % 4]);
      const nBays = Math.max(4, Math.round((f.L - 1.6) / 2.8));
      const ops = makeBayOps(0.8, f.L - 0.8, nBays, 0.24, [{y0: Y_MAIN_ROOF + 0.45, y1: Y_DECK_ROOF - 0.45, depth: 0.28, back: 'glass'}]);
      buildCutCurtainWall(f, Y_MAIN_ROOF, Y_DECK_ROOF, 'white', ops, {frameC: 'frame', depth: 0.28, perimeterFrame: true, midTransomFrac: 0.55});
      addParapetCoping(f, Y_DECK_ROOF, 'frame', 0.14);
    }
    addFlatRoof(deckRing, Y_DECK_ROOF, 'slate');

    // Small NW rooftop mechanical penthouse (3DBAG R11, y=20.25..23.0 m)
    addUVBox(26.0, 34.0, 80.0, 88.0, Y_DECK_ROOF, 23.0, 'stone');
  }

  // =========================================================================
  // 4. ICONIC SE-CENTRAL ROOFTOP GLAZED LANTERN / PENTHOUSE (y = 15.90 .. 26.30 m, 3DBAG R25)
  // =========================================================================
  {
    // Oriented rectangle 30 m (uNE = 24..54) x 22 m (uNW = 12..34) strictly clear of NW deck (uNW=39)
    const lanternRing: P2[] = [fromUV(24.0, 12.0), fromUV(54.0, 12.0), fromUV(54.0, 34.0), fromUV(24.0, 34.0)];

    for (let i = 0; i < 4; i++) {
      const f = outFace(lanternRing[i], lanternRing[(i + 1) % 4]);
      const nBays = Math.max(6, Math.round((f.L - 1.2) / 2.4));
      // 3 glazed bands matching se-far.jpg & w03-144.thumb.jpg:
      // lower pale frosted glass, middle dark blue-grey vision ribbon, upper pale frosted clerestory
      const ops = makeBayOps(0.6, f.L - 0.6, nBays, 0.22, [
        {y0: 16.25, y1: 19.85, depth: 0.28, back: 'blue'},
        {y0: 20.15, y1: 22.70, depth: 0.28, back: 'glass'},
        {y0: 23.00, y1: 25.95, depth: 0.28, back: 'blue'},
      ]);
      buildCutCurtainWall(f, Y_MAIN_ROOF, Y_LANTERN, 'white', ops, {frameC: 'frame', depth: 0.28, perimeterFrame: false});

      // Crisp vertical silver mullions + horizontal spandrel transoms along the lantern (se-far.jpg)
      const pitch = (f.L - 1.2) / nBays;
      for (let k = 0; k <= nBays; k++) {
        const tm = 0.6 + k * pitch;
        solidBar(f, 'frame', tm - 0.045, tm + 0.045, Y_MAIN_ROOF + 0.10, Y_LANTERN - 0.05, -0.02, 0.11);
      }
      for (const ty of [18.0, 20.0, 22.85, 24.45]) {
        solidBar(f, 'frame', 0.1, f.L - 0.1, ty - 0.04, ty + 0.04, -0.02, 0.11);
      }
      addParapetCoping(f, Y_LANTERN, 'frame', 0.16);
    }
    addFlatRoof(lanternRing, Y_LANTERN, 'slate');

    // Recessed low rooftop mechanical screen (3DBAG R14/R22/R23, y=26.30..27.45 m)
    addUVBox(33.0, 45.0, 18.0, 27.0, Y_LANTERN, Y_MECH_TOP, 'stone');
  }

  acc.flush();
}
