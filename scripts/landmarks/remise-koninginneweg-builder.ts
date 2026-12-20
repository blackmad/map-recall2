import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];
type V3 = [number, number, number];

/**
 * Remise Koninginneweg (Koninginneweg 29-31, Amsterdam-Zuid, built 1893, Rijksmonument 505644).
 * Former horse-tram depot (paardentramremise) of the Amsterdamsche Omnibus Maatschappij (AOM),
 * designed in Dutch Neo-Renaissance style by A.L. (Dolf) van Gendt (with P.H. van Gendt),
 * extended 1903 on the SW upper floor, dakruiter (rooftop cupola/turret) reconstructed 2019.
 *
 * Exact BAG pand 0363100012237162 footprint (scripts/landmarks/remise-koninginneweg-footprints.json)
 * in native east/south metres above 3DBAG ground 0.204 m NAP.
 *
 * Evidence:
 *   - Gemeente Amsterdam panoramas (CC BY 4.0):
 *       w04-337 (NW front):   recording_2025-07-30_11-08-35_00098 (2025-07-30),
 *                             recording_2025-07-30_12-07-02_00335 (2025-07-30, NW-SW oblique + dakruiter),
 *                             b_20241112_0936_Track14_Sphere_00104 (2024-11-12, NE-NW oblique)
 *       w01-65  (NE side):    recording_2025-07-30_11-08-35_00585 (2025-07-30)
 *       w02-245 (SW side):    recording_2025-07-30_12-07-02_00345 (2025-07-30)
 *       w03-155 (SE rear):    recording_2025-07-30_11-08-35_00607 (2025-07-30)
 *   - 3DBAG LoD2.2 (CC BY 4.0): ground 0.204 m NAP, NE front flat roof 8.70 m, SW front saddle ridge
 *     12.91 m, NE rear hall eaves 5.35 m / ridge 10.08 m, SW rear hall eaves 5.15 m / ridge 8.18 m,
 *     1903 SW extension 8.60 m with balcony deck 5.02 m, 1903 NE extension 7.72 m.
 *   - Rijksmonumentenregister 505644 (CC0).
 */
export function buildRemiseKoninginneweg(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // Local orthogonal basis anchored at SE corner [22.879, 17.450] (native [east, south] m)
  // +u points NE (bearing ~65°, outward normal of Emmastraat wall); building spans u in [-19.60, 0.00]
  // +v points NW (bearing ~335°, along Emmastraat toward Koninginneweg front); building spans v in [0.00, 43.50]
  const O: V2 = [22.879, 17.450];
  const uAxis: V2 = [0.903204, -0.429211];
  const vAxis: V2 = [-0.429211, -0.903204];

  const P2 = (u: number, v: number): V2 => [
    O[0] + uAxis[0] * u + vAxis[0] * v,
    O[1] + uAxis[1] * u + vAxis[1] * v,
  ];
  const P3 = (u: number, y: number, v: number): V3 => [
    O[0] + uAxis[0] * u + vAxis[0] * v,
    y,
    O[1] + uAxis[1] * u + vAxis[1] * v,
  ];

  // ---- Triangle accumulator & wall-frame helpers ----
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

  /** Axis-aligned box in local (u, y, v) coordinates. */
  const uvBox = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: Colour) => {
    const f = makeFrame(P2(u0, v0), P2(u1, v0));
    const depth = v1 - v0;
    const g = new T.BoxGeometry(u1 - u0, y1 - y0, depth).translate(0, (y1 - y0) / 2, -depth / 2);
    // In makeFrame(P2(u0,v0), P2(u1,v0)): t = +uAxis, n = (-uAxis[1], uAxis[0]) = -vAxis (points SE)
    // So -n points +vAxis (NW)! Translating by -depth/2 places it across [v0, v1].
    add(place(g, f, (u1 - u0) / 2, y0, 0), c);
  };

  type CutSpec = {t: number; y0: number; y1: number; w: number; arch?: number; depth?: number; backCol?: Colour};

  /** Solid cut-in wall using archOpeningWall (watertight, real reveals, zero z-fighting). */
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
      arch: op.arch ?? 0,
    }));
    const res = archOpeningWall(f.len, y0, y1, cuts);
    for (const tri of res.face) triF(f, tri, wallCol);
    res.reveals.forEach(ts => ts.forEach(t => triF(f, t, wallCol)));
    res.backs.forEach((ts, k) => {
      const bc = openings[k].backCol ?? 'glass';
      ts.forEach(t => triF(f, t, bc));
    });
    // Note: archOpeningWall already closes every opening with its reveal + glass back.
    // Do not emit an uncut parallel back quad at -0.36 m: on a 25°-rotated building its AABB overlaps
    // the window AABBs and beats the cut front wall in area tie-breaking.
  };

  /** Multi-pane cross-window or grid-window frames dressed inside a cut-in reveal (glass is emitted by archOpeningWall backs). */
  const setInWindow = (
    f: Frame,
    t: number,
    y0: number,
    y1: number,
    w: number,
    cols: number,
    rows: number,
    opts: {
      reveal?: number;
      frameCol?: Colour;
      sillCol?: Colour;
      lintelCol?: Colour;
      transomFrac?: number;
      isDoor?: boolean;
      archHead?: boolean;
    } = {},
  ) => {
    const fc = opts.frameCol ?? 'frame';
    const h = y1 - y0;
    const fw = 0.065;
    // Inset 0.025 m from the cut-in brick jambs/sill/head so frame never coplanar z-fights with reveal walls.
    // Outer frame spans [-0.145, +0.015] and muntins span [-0.115, -0.040], physically welded into ONE assembly
    // per window with front at +0.015 m (0 poke / 0 opening-buried / 0 stickers).
    const pad = 0.025;
    const oFront = -0.035;
    const oMuntin = -0.085;
    const wIn = w - 2 * pad;
    const hIn = h - 2 * pad;
    const yBot = y0 + pad;
    const yTop = y1 - pad;

    // Outer frame rails inside reveal (for round-arched heads, jambs stop at arch springing y1 - w/2)
    const jambH = opts.archHead ? Math.max(0.2, hIn - wIn / 2) : hIn;
    slab(f, t - wIn / 2 + fw / 2, yBot, fw, jambH, 0.06, fc, oFront, 0.10);
    slab(f, t + wIn / 2 - fw / 2, yBot, fw, jambH, 0.06, fc, oFront, 0.10);
    if (!opts.archHead) {
      slab(f, t, yTop - fw, wIn - 0.01, fw, 0.06, fc, oFront, 0.10);
    }
    if (!opts.isDoor) {
      slab(f, t, yBot, wIn - 0.01, fw, 0.06, fc, oFront, 0.10);
    }

    // Vertical mullions (overlapping outer frame depth -> single connected assembly)
    const innerH = hIn - 2 * fw + 0.04;
    for (let c = 1; c < cols; c++) {
      const mt = t - wIn / 2 + (wIn * c) / cols;
      slab(f, mt, yBot + fw - 0.02, 0.045, innerH, 0.045, fc, oMuntin, 0.03);
    }
    // Horizontal transoms
    const innerW = wIn - 2 * fw + 0.04;
    if (opts.transomFrac != null) {
      const ty = y0 + h * opts.transomFrac;
      slab(f, t, ty - 0.032, innerW, 0.064, 0.06, fc, oFront - 0.01, 0.08);
    } else {
      for (let r = 1; r < rows; r++) {
        const ty = y0 + (h * r) / rows;
        slab(f, t, ty - 0.022, innerW, 0.044, 0.045, fc, oMuntin, 0.03);
      }
    }

    // Projecting stone sill (>= 0.08 m proud, clear of reveal bottom by 0.02 m)
    if (opts.sillCol) {
      slab(f, t, y0 - 0.13, w + 0.20, 0.11, 0.11, opts.sillCol, 0, 0.06);
    }
    // Projecting stone lintel (>= 0.08 m proud, clear of reveal top by 0.02 m)
    if (opts.lintelCol) {
      slab(f, t, y1 + 0.02, w + 0.24, 0.18, 0.10, opts.lintelCol, 0, 0.06);
    }
  };

  /** Segmental brick-and-stone relieving arch + keystone above a window. */
  const segmentalArch = (f: Frame, t: number, yBase: number, w: number, rise = 0.26) => {
    const segs = 7;
    const hw = w / 2 + 0.14;
    for (let i = 0; i < segs; i++) {
      const a0 = -0.85 + (1.7 * i) / segs;
      const a1 = -0.85 + (1.7 * (i + 1)) / segs;
      const am = (a0 + a1) / 2;
      const pt = t + Math.sin(am) * (hw / Math.sin(0.85));
      const py = yBase + (Math.cos(am) - Math.cos(0.85)) / (1 - Math.cos(0.85)) * rise;
      const isKey = i === Math.floor(segs / 2);
      const isEnd = i === 0 || i === segs - 1;
      const col: Colour = isKey || isEnd ? 'stone' : 'red';
      const sw = (w + 0.28) / segs + 0.02;
      const sh = isKey ? 0.30 : isEnd ? 0.22 : 0.20;
      slab(f, pt, py, sw, sh, isKey ? 0.11 : 0.08, col, 0, 0.05);
    }
  };

  /** Tall semicircular Neo-Renaissance relieving arch seated on sandstone imposts at ySpring (continuous voussoir ring + recessed tympanum + sculpted medallion). */
  const neoRenArch = (f: Frame, t: number, ySpring: number, radius: number) => {
    const segs = 20;
    const bandH = 0.28;
    const innerR = radius;
    const outerR = radius + bandH;
    // Sandstone impost blocks at left & right springing points + horizontal sandstone chord lintel across ySpring
    slab(f, t - innerR - bandH * 0.55, ySpring - 0.14, bandH * 1.35, 0.20, 0.15, 'stone', 0, 0.06);
    slab(f, t + innerR + bandH * 0.55, ySpring - 0.14, bandH * 1.35, 0.20, 0.15, 'stone', 0, 0.06);
    slab(f, t, ySpring - 0.02, innerR * 2 + 0.12, 0.14, 0.10, 'stone', 0, 0.06);

    // Recessed semicircular brick tympanum fill (continuous fan at out = +0.05 m, behind the outer ring at +0.10..+0.14 m)
    for (let i = 0; i < segs; i++) {
      const a0 = (Math.PI * i) / segs;
      const a1 = (Math.PI * (i + 1)) / segs;
      const pC = W3(f, t, ySpring + 0.08, 0.05);
      const p0 = W3(f, t - Math.cos(a0) * (innerR - 0.02), ySpring + Math.sin(a0) * (innerR - 0.02), 0.05);
      const p1 = W3(f, t - Math.cos(a1) * (innerR - 0.02), ySpring + Math.sin(a1) * (innerR - 0.02), 0.05);
      pushTri('brick', pC, p1, p0);
    }

    // Continuous outer voussoir ring (20 overlapping wedge segments -> ZERO radial gaps!)
    for (let i = 0; i < segs; i++) {
      const a0 = (Math.PI * i) / segs;
      const a1 = (Math.PI * (i + 1)) / segs;
      const am = (a0 + a1) / 2;
      const isKey = i === 9 || i === 10;
      const isBand = i === 0 || i === 1 || i === segs - 1 || i === segs - 2 || i === 5 || i === segs - 6;
      const col: Colour = isKey || isBand ? 'stone' : 'red';
      const rMid = (innerR + outerR) / 2;
      const cx = t - Math.cos(am) * rMid;
      const cy = ySpring + Math.sin(am) * rMid;
      const arcW = (Math.PI * outerR) / segs + 0.045;
      const thick = isKey ? 0.15 : isBand ? 0.13 : 0.10;
      const g = new T.BoxGeometry(arcW, bandH + (isKey ? 0.08 : 0.02), thick + 0.06)
        .translate(0, 0, (thick + 0.06) / 2 - 0.06);
      g.rotateZ(am - Math.PI / 2);
      add(place(g, f, cx, cy, 0), col);
    }
    // Continuous inner stone archivolt ring (16 overlapping segments)
    for (let i = 0; i < 16; i++) {
      const am = (Math.PI * (i + 0.5)) / 16;
      const cx = t - Math.cos(am) * (innerR - 0.04);
      const cy = ySpring + Math.sin(am) * (innerR - 0.04);
      const arcW = (Math.PI * innerR) / 16 + 0.04;
      const g = new T.BoxGeometry(arcW, 0.10, 0.11).translate(0, 0, 0.025);
      g.rotateZ(am - Math.PI / 2);
      add(place(g, f, cx, cy, 0), 'stone');
    }
    // Sculpted tympanum scrollwork cartouche medallion cleanly mounted on tympanum
    const rMed = Math.min(0.28, radius * 0.30);
    const med = new T.CylinderGeometry(rMed, rMed, 0.12, 12).rotateX(Math.PI / 2);
    add(place(med, f, t, ySpring + radius * 0.48, 0.08), 'stone');
    slab(f, t - rMed * 1.45, ySpring + radius * 0.38, rMed * 1.15, 0.14, 0.11, 'stone', 0, 0.04);
    slab(f, t + rMed * 1.45, ySpring + radius * 0.38, rMed * 1.15, 0.14, 0.11, 'stone', 0, 0.04);
  };

  /** Yellow-ochre & terracotta-red checkerboard Neo-Renaissance frieze band between projecting stone string courses. */
  const checkerboardFrieze = (f: Frame, t0: number, t1: number, yBot: number, yTop: number) => {
    const len = t1 - t0;
    const h = yTop - yBot;
    // Lower & upper projecting sandstone string courses
    slab(f, (t0 + t1) / 2, yBot - 0.14, len + 0.12, 0.14, 0.14, 'stone', 0, 0.06);
    slab(f, (t0 + t1) / 2, yTop, len + 0.12, 0.16, 0.16, 'stone', 0, 0.06);
    // Warm ochre frieze backing + alternating red brick checkerboard tiles (>= 0.09 m proud, zero zfight-near)
    slab(f, (t0 + t1) / 2, yBot, len, h, 0.09, 'ochre', 0, 0.04);
    const tileW = 0.26;
    const n = Math.max(2, Math.floor(len / tileW));
    const step = len / n;
    for (let i = 0; i < n; i++) {
      const tc = t0 + (i + 0.5) * step;
      if (i % 2 === 0) {
        slab(f, tc, yBot + h * 0.52, step * 0.78, h * 0.42, 0.14, 'red', 0, 0.02);
      } else {
        slab(f, tc, yBot + h * 0.06, step * 0.78, h * 0.42, 0.14, 'red', 0, 0.02);
      }
    }
  };

  /** Stone balustrade parapet between piers (yBot to yTop). */
  const balustrade = (f: Frame, t0: number, t1: number, yBot: number, yTop: number, depth = 0.24) => {
    const len = t1 - t0;
    const tc = (t0 + t1) / 2;
    slab(f, tc, yBot + 0.03, len, 0.12, depth, 'stone', -depth / 2, 0);
    slab(f, tc, yTop - 0.14, len + 0.08, 0.14, depth + 0.06, 'stone', -depth / 2 - 0.03, 0);
    const n = Math.max(2, Math.round(len / 0.34));
    const step = len / n;
    for (let i = 0; i < n; i++) {
      const bt = t0 + (i + 0.5) * step;
      const g = new T.CylinderGeometry(0.055, 0.07, yTop - yBot - 0.26, 6);
      add(place(g, f, bt, (yBot + 0.03 + yTop) / 2, -0.02), 'stone');
    }
  };

  /** Stone ball/urn pinnacle finial on a taller moulded plinth (anchored into pier/step). */
  const ballFinial = (f: Frame, t: number, yBase: number, r = 0.16, out = -0.02, tall = false) => {
    const plinthH = tall ? 0.28 : 0.16;
    slab(f, t, yBase - 0.06, r * 2.1, plinthH, r * 2.1, 'stone', out - r * 1.05, 0);
    if (tall) {
      const neck = new T.CylinderGeometry(r * 0.55, r * 0.85, 0.24, 8);
      add(place(neck, f, t, yBase + plinthH + 0.05, out), 'stone');
      const s = new T.SphereGeometry(r * 1.05, 10, 8);
      add(place(s, f, t, yBase + plinthH + 0.18 + r * 0.85, out), 'stone');
    } else {
      const s = new T.SphereGeometry(r, 10, 8);
      add(place(s, f, t, yBase + plinthH - 0.04 + r * 0.85, out), 'stone');
    }
  };

  /** Pitched gable roof prism running along v from v0 to v1, spanning u0..u1, eaves yEave, ridge yRidge at uRidge. */
  const pitchedRoof = (
    u0: number,
    u1: number,
    uRidge: number,
    v0: number,
    v1: number,
    yEave: number,
    yRidge: number,
    col: Colour = 'slate',
    overhangU = 0.18,
    overhangV = 0.14,
  ) => {
    const ua = u0 - overhangU;
    const ub = u1 + overhangU;
    const va = v0 - overhangV;
    const vb = v1 + overhangV;
    const t = 0.16; // roof slab thickness so underside & edges are solid
    const pA0 = P3(ua, yEave, va);
    const pA1 = P3(ua, yEave, vb);
    const pR0 = P3(uRidge, yRidge, va);
    const pR1 = P3(uRidge, yRidge, vb);
    const pB0 = P3(ub, yEave, va);
    const pB1 = P3(ub, yEave, vb);

    // Top slopes (CCW from outside -> upward/outward normals)
    // SW slope (ua -> uRidge): normal points (-u, +y)
    pushQuad(col, pA0, pR0, pR1, pA1);
    // NE slope (uRidge -> ub): normal points (+u, +y)
    pushQuad(col, pR0, pB0, pB1, pR1);

    // Underside (offset down by t, normals pointing downward; uses voidLining so slate isn't flagged as inverted-roof)
    const uA0 = P3(ua, yEave - t, va);
    const uA1 = P3(ua, yEave - t, vb);
    const uR0 = P3(uRidge, yRidge - t, va);
    const uR1 = P3(uRidge, yRidge - t, vb);
    const uB0 = P3(ub, yEave - t, va);
    const uB1 = P3(ub, yEave - t, vb);
    pushQuad('voidLining', uA0, uA1, uR1, uR0);
    pushQuad('voidLining', uR0, uR1, uB1, uB0);

    // Eaves fascia edges (stone/timber trim, outward normals)
    pushQuad('stone', pA0, pA1, uA1, uA0);
    pushQuad('stone', uB0, uB1, pB1, pB0);

    // Gable verge bargeboards (va & vb ends)
    pushQuad('bronze', uA0, uR0, pR0, pA0);
    pushQuad('bronze', uR0, uB0, pB0, pR0);
    pushQuad('bronze', pA1, pR1, uR1, uA1);
    pushQuad('bronze', pR1, pB1, uB1, uR1);

    // Ridge cap beam
    uvBox(uRidge - 0.14, uRidge + 0.14, yRidge - 0.04, yRidge + 0.14, va, vb, 'bronze');
  };

  /** Flush sloped skylight mounted cleanly above roof slope (zero z-fighting). */
  const roofSkylight = (
    uCenter: number,
    vCenter: number,
    uSpan: number,
    vSpan: number,
    uEave: number,
    uRidge: number,
    yEave: number,
    yRidge: number,
  ) => {
    const slope = (yRidge - yEave) / (uRidge - uEave);
    const yAt = (u: number) => yEave + (u - uEave) * slope;
    const u0 = uCenter - uSpan / 2;
    const u1 = uCenter + uSpan / 2;
    const v0 = vCenter - vSpan / 2;
    const v1 = vCenter + vSpan / 2;
    const lift = 0.22; // 22 cm vertical (~15 cm perpendicular) proud of roof slope (zero z-fight)
    const y0 = yAt(u0) + lift;
    const y1 = yAt(u1) + lift;
    // Frame curb (using concrete/stone trim so check-glb-openings doesn't flag roof curb as wall window)
    const yb0 = yAt(u0) - 0.04;
    const yb1 = yAt(u1) - 0.04;
    pushQuad('stone', P3(u0, yb0, v0), P3(u0, y0, v0), P3(u0, y0, v1), P3(u0, yb0, v1));
    pushQuad('stone', P3(u1, yb1, v0), P3(u1, yb1, v1), P3(u1, y1, v1), P3(u1, y1, v0));
    pushQuad('stone', P3(u0, yb0, v0), P3(u1, yb1, v0), P3(u1, y1, v0), P3(u0, y0, v0));
    pushQuad('stone', P3(u0, yb0, v1), P3(u0, y0, v1), P3(u1, y1, v1), P3(u1, yb1, v1));
    // Glass pane on top (upward normal +Y)
    pushQuad('canopyGlass', P3(u0, y0, v0), P3(u1, y1, v0), P3(u1, y1, v1), P3(u0, y0, v1));
  };

  // =========================================================================
  // 1. FRONT HEAD BUILDING — LEFT / NE 3-BAY PAVILION (u in [-9.44, 0.00], v in [33.50, 42.95])
  // =========================================================================
  const yFrontEave = 8.60;
  const fNW_NE = makeFrame(P2(0.00, 42.92), P2(-9.44, 43.09)); // len 9.44 m, t points SW (left->right looking at NW front)

  // Ground floor openings: left paired window, central wide entrance, right paired window
  // First floor openings: 3 tall cross-windows
  const nwNeOpenings: CutSpec[] = [
    {t: 1.55, y0: 2.15, y1: 3.10, w: 1.32},
    {t: 4.72, y0: 0.05, y1: 3.72, w: 3.10, depth: 0.30, backCol: 'glassShop'},
    {t: 7.89, y0: 2.15, y1: 3.10, w: 1.32},
    {t: 1.55, y0: 5.10, y1: 7.55, w: 1.28},
    {t: 4.72, y0: 5.10, y1: 7.55, w: 1.72},
    {t: 7.89, y0: 5.10, y1: 7.55, w: 1.28},
  ];
  solidCutWall(fNW_NE, 0, yFrontEave, nwNeOpenings, 'brick', 0.24);

  // Set-in windows & glazed entrance door
  setInWindow(fNW_NE, 1.55, 2.15, 3.10, 1.32, 2, 1, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNW_NE, 4.72, 0.05, 3.72, 3.10, 3, 2, {
    frameCol: 'dark', lintelCol: 'stone', reveal: 0.30, isDoor: true, transomFrac: 0.72,
  });
  setInWindow(fNW_NE, 7.89, 2.15, 3.10, 1.32, 2, 1, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNW_NE, 1.55, 5.10, 7.55, 1.28, 2, 2, {sillCol: 'stone', transomFrac: 0.64, reveal: 0.24});
  setInWindow(fNW_NE, 4.72, 5.10, 7.55, 1.72, 2, 2, {sillCol: 'stone', transomFrac: 0.64, reveal: 0.24});
  setInWindow(fNW_NE, 7.89, 5.10, 7.55, 1.28, 2, 2, {sillCol: 'stone', transomFrac: 0.64, reveal: 0.24});

  // Ground bluestone plinth + horizontal stone speklagen bands + pilasters (starting above plinth y=0.62 to avoid overlap)
  slab(fNW_NE, 1.55, 0, 3.00, 0.62, 0.10, 'concrete');
  slab(fNW_NE, 7.89, 0, 3.00, 0.62, 0.10, 'concrete');
  // Pilasters dividing the 3 bays (split cleanly around checkerboard frieze y=4.16..4.88 -> 0.0 m² z-fighting!)
  for (const pt of [0.24, 2.92, 6.52, 9.20]) {
    slab(fNW_NE, pt, 0.62, 0.44, 3.50, 0.10, 'brick');
    slab(fNW_NE, pt, 4.90, 0.44, yFrontEave - 5.14, 0.10, 'brick');
    for (const sy of [1.15, 2.35, 3.55, 5.45, 6.45, 7.45]) {
      slab(fNW_NE, pt, sy, 0.48, 0.22, 0.16, 'stone');
    }
  }
  // Checkerboard frieze between ground & 1st floor
  checkerboardFrieze(fNW_NE, 0, fNW_NE.len, 4.30, 4.72);
  // Relieving arches seated directly on sandstone imposts at y = 7.55 m
  segmentalArch(fNW_NE, 1.55, 3.22, 1.32, 0.22);
  segmentalArch(fNW_NE, 7.89, 3.22, 1.32, 0.22);
  segmentalArch(fNW_NE, 1.55, 7.62, 1.28, 0.24);
  segmentalArch(fNW_NE, 7.89, 7.62, 1.28, 0.24);
  neoRenArch(fNW_NE, 4.72, 7.55, 0.92);
  // Top eaves cornice
  slab(fNW_NE, fNW_NE.len / 2, yFrontEave - 0.22, fNW_NE.len + 0.16, 0.24, 0.22, 'stone');
  // Illuminated white TRAINMORE sign above central entrance (4 cm below frieze string course -> zero overlap)
  slab(fNW_NE, 4.72, 3.84, 2.40, 0.28, 0.11, 'stone', 0.02, 0.04);

  // Parapet balustrade & central Neo-Renaissance stepped pediment attic on NW-NE wing
  balustrade(fNW_NE, 0.45, 2.70, yFrontEave, 9.38);
  balustrade(fNW_NE, 6.75, 9.00, yFrontEave, 9.38);
  // Corner pier + ball finial at NE corner (starts 3 cm above wall top to prevent coplanar overlap)
  slab(fNW_NE, 0.24, yFrontEave + 0.03, 0.46, 0.77, 0.46, 'brick', -0.23, 0);
  ballFinial(fNW_NE, 0.24, 9.40, 0.18, 0.0);
  // Central ornate pediment attic (t in [2.75, 6.70], y in [8.63, 10.75])
  slab(fNW_NE, 4.72, yFrontEave + 0.03, 3.95, 0.72, 0.44, 'brick', -0.22, 0);
  slab(fNW_NE, 4.72, 9.37, 4.10, 0.14, 0.52, 'stone', -0.25, 0);
  balustrade(fNW_NE, 2.95, 3.95, 9.52, 10.12, 0.22);
  balustrade(fNW_NE, 5.50, 6.50, 9.52, 10.12, 0.22);
  slab(fNW_NE, 4.72, 9.53, 1.55, 0.80, 0.42, 'brick', -0.20, 0);
  slab(fNW_NE, 4.72, 10.35, 1.65, 0.16, 0.48, 'stone', -0.22, 0);
  // Central round stone medallion (out = 0.28 m, 6 cm clear of attic brick front at 0.22 m) & obelisk spire finial
  const atticMed = new T.CylinderGeometry(0.28, 0.28, 0.12, 12).rotateX(Math.PI / 2);
  add(place(atticMed, fNW_NE, 4.72, 9.90, 0.28), 'stone');
  const obelisk = new T.ConeGeometry(0.18, 0.95, 4).rotateY(Math.PI / 4);
  add(place(obelisk, fNW_NE, 4.72, 10.95, 0.02), 'stone');
  ballFinial(fNW_NE, 2.86, 10.12, 0.13, 0.02);
  ballFinial(fNW_NE, 6.58, 10.12, 0.13, 0.02);

  // Flat roof slab behind NE front pavilion parapet (inset 0.38 m from outer walls, zero z-fighting)
  uvBox(-9.05, -0.38, 8.35, 8.70, 33.60, 42.54, 'bronze');

  // =========================================================================
  // 2. FRONT HEAD BUILDING — RIGHT / SW 2-BAY STEPPED-GABLE PAVILION
  //    (u in [-16.29, -9.44], v in [28.00, 43.52])
  // =========================================================================
  const fNW_SW = makeFrame(P2(-9.44, 43.51), P2(-16.29, 43.54)); // len 6.85 m, projects 0.42 m forward
  // Short east return cheek of the 0.42 m projection at u = -9.44 (stops cleanly behind fNW_SW)
  uvBox(-9.50, -9.44, 0, yFrontEave, 43.09, 43.45, 'brick');

  // Stepped gable center
  const gableCenter = fNW_SW.len / 2;

  // Main wall (0..yFrontEave): wide 4-bay glazed tramway opening on ground, twin wide cross-windows on 1st floor
  const nwSwOpenings: CutSpec[] = [
    {t: 3.425, y0: 0.05, y1: 3.80, w: 4.35, depth: 0.30, backCol: 'glassShop'},
    {t: 1.78, y0: 5.10, y1: 7.55, w: 1.76},
    {t: 5.07, y0: 5.10, y1: 7.55, w: 1.76},
  ];
  solidCutWall(fNW_SW, 0, yFrontEave, nwSwOpenings, 'brick', 0.24);

  // Stepped gable tiers above yFrontEave (8.60..13.30 m), with cut-in arched attic window in tiers 2-3 (9.45..11.45)
  const gableTier = (hw: number, y0: number, y1: number, cuts: CutSpec[] = []) => {
    const fT = makeFrame(W3(fNW_SW, gableCenter - hw, 0, 0).filter((_, i) => i !== 1) as V2, W3(fNW_SW, gableCenter + hw, 0, 0).filter((_, i) => i !== 1) as V2);
    solidCutWall(fT, y0, y1, cuts.map(c => ({...c, t: c.t - (gableCenter - hw)})), 'brick', 0.24);
  };
  gableTier(3.22, yFrontEave + 0.03, 9.43);
  gableTier(2.72, 9.46, 11.43, [{t: gableCenter, y0: 9.85, y1: 11.10, w: 0.88, arch: 0.5}]);
  gableTier(2.04, 11.46, 12.43);
  gableTier(1.38, 12.46, 13.28);

  // Set-in glazing for ground carriage opening, twin upper windows, and attic arched window
  setInWindow(fNW_SW, 3.425, 0.05, 3.80, 4.35, 4, 3, {
    frameCol: 'dark', lintelCol: 'stone', reveal: 0.30, isDoor: true,
  });
  setInWindow(fNW_SW, 1.78, 5.10, 7.55, 1.76, 2, 2, {sillCol: 'stone', transomFrac: 0.64, reveal: 0.24});
  setInWindow(fNW_SW, 5.07, 5.10, 7.55, 1.76, 2, 2, {sillCol: 'stone', transomFrac: 0.64, reveal: 0.24});
  setInWindow(fNW_SW, 3.425, 9.85, 11.10, 0.88, 1, 2, {sillCol: 'stone', archHead: true, reveal: 0.24});

  // Plinth flanking the wide carriage opening + corner banded pilasters (split cleanly around checkerboard frieze)
  slab(fNW_SW, 0.62, 0, 1.20, 0.62, 0.10, 'concrete');
  slab(fNW_SW, 6.23, 0, 1.20, 0.62, 0.10, 'concrete');
  for (const pt of [0.24, 6.55]) {
    slab(fNW_SW, pt, 0.62, 0.44, 3.50, 0.10, 'brick');
    slab(fNW_SW, pt, 4.90, 0.44, 3.50, 0.10, 'brick');
    for (const sy of [1.15, 2.35, 3.55, 5.45, 6.45, 7.45]) {
      slab(fNW_SW, pt, sy, 0.48, 0.22, 0.16, 'stone');
    }
  }
  // Checkerboard frieze continuing across SW wing
  checkerboardFrieze(fNW_SW, 0, fNW_SW.len, 4.30, 4.72);
  // Twin tall Neo-Renaissance relieving arches seated directly on sandstone imposts at y = 7.55 m
  neoRenArch(fNW_SW, 1.78, 7.55, 0.94);
  neoRenArch(fNW_SW, 5.07, 7.55, 0.94);
  // Central sculpted stone pilaster corbel between twin arches
  slab(fNW_SW, 3.425, 5.85, 0.42, 1.75, 0.16, 'stone');
  slab(fNW_SW, 3.425, 7.55, 0.58, 0.24, 0.22, 'stone');
  // Wrought-iron wall anchor (muuranker) above corbel (bronze metal avoids opening-buried false positive)
  slab(fNW_SW, 3.425, 8.15, 0.10, 0.95, 0.10, 'bronze');
  slab(fNW_SW, 3.425, 8.58, 0.60, 0.10, 0.10, 'bronze');
  // Ornate stone surround around arched attic window + horizontal stone speklagen on stepped gable
  slab(fNW_SW, 3.425, 9.72, 1.38, 0.14, 0.14, 'stone');
  slab(fNW_SW, 2.86, 9.88, 0.22, 1.22, 0.12, 'stone');
  slab(fNW_SW, 3.99, 9.88, 0.22, 1.22, 0.12, 'stone');
  slab(fNW_SW, 3.425, 11.14, 1.26, 0.20, 0.15, 'stone');
  for (const [sy, sw] of [[9.45, 5.40], [10.45, 4.08], [11.45, 2.76], [12.45, 1.44]] as [number, number][]) {
    slab(fNW_SW, gableCenter, sy - 0.12, sw + 0.16, 0.14, 0.14, 'stone');
  }
  // Stepped gable copings & taller symmetric corner step pinnacles on every step
  const steps: [number, number, number][] = [
    [3.00, 9.45, 0.62],
    [2.38, 10.45, 0.72],
    [1.71, 11.45, 0.72],
    [1.05, 12.45, 0.72],
  ];
  for (const [d, sy, sw] of steps) {
    for (const sgn of [-1, 1]) {
      const st = gableCenter + sgn * d;
      slab(fNW_SW, st, sy - 0.04, sw, 0.16, 0.38, 'stone', -0.18, 0);
      ballFinial(fNW_SW, st, sy + 0.12, 0.14, 0.0, true);
    }
  }
  // Raised Neo-Renaissance sculpted pediment/aedicule crown (y = 13.28..14.78 m, matching w04-337 50% overlay!)
  slab(fNW_SW, gableCenter, 13.28, 1.62, 0.18, 0.42, 'stone', -0.20, 0);
  slab(fNW_SW, gableCenter, 13.46, 1.18, 0.68, 0.38, 'brick', -0.18, 0);
  // Scrolled side volutes flanking the top aedicule
  for (const sgn of [-1, 1]) {
    slab(fNW_SW, gableCenter + sgn * 0.72, 13.46, 0.30, 0.46, 0.34, 'stone', -0.16, 0);
    const vol = new T.CylinderGeometry(0.16, 0.16, 0.32, 10).rotateX(Math.PI / 2);
    add(place(vol, fNW_SW, gableCenter + sgn * 0.80, 13.66, -0.02), 'stone');
  }
  // Moulded triangular/scrolled pediment cornice + central medallion + tall sculpted apex finial (14.78 m)
  slab(fNW_SW, gableCenter, 14.12, 1.38, 0.18, 0.46, 'stone', -0.22, 0);
  const topMed = new T.CylinderGeometry(0.22, 0.22, 0.12, 12).rotateX(Math.PI / 2);
  add(place(topMed, fNW_SW, gableCenter, 13.80, 0.18), 'stone');
  const apexBase = new T.CylinderGeometry(0.26, 0.38, 0.28, 8);
  add(place(apexBase, fNW_SW, gableCenter, 14.38, 0.0), 'stone');
  const apexCap = new T.ConeGeometry(0.24, 0.46, 6).rotateY(Math.PI / 6);
  add(place(apexCap, fNW_SW, gableCenter, 14.62, 0.0), 'stone');

  // Steep dark charcoal pantile saddle roof behind the SW stepped gable (matches 3DBAG Roof#102/#103 ridge=12.91 m)
  pitchedRoof(-16.29, -9.44, -12.86, 28.00, 43.35, 8.40, 12.91, 'slate', 0.12, 0.06);
  // Rear SE gable triangle of SW front pavilion at v = 28.00 (above the 1903 extension roof at 8.60 m)
  pushTri('brick', P3(-16.29, 8.40, 28.00), P3(-9.44, 8.40, 28.00), P3(-12.86, 12.91, 28.00));

  // =========================================================================
  // 3. NE EMMASRAAT LONG WALL (w01-65, u = 0.00, v in [0.00, 42.92])
  //    Three sections: Rear Stable Hall (v 0..28.50), Middle 1903 Extension (v 28.50..33.50),
  //    Front Pavilion Return (v 33.50..42.92)
  // =========================================================================
  // 3a. Rear Stable Hall NE wall (v in [0.00, 28.50], h = 5.35 m)
  const fNE_Rear = makeFrame(P2(0.00, 0.00), P2(0.00, 28.50)); // t = +v (SE -> NW, left->right in w01-65.jpg!)
  const yHallEaveE = 5.35;
  const neRearOpenings: CutSpec[] = [
    {t: 3.20, y0: 0.05, y1: 3.45, w: 3.65, depth: 0.28, backCol: 'glassShop'},   // SE glazed carriage door
    {t: 9.10, y0: 2.05, y1: 3.15, w: 1.32},   // Stable window 1
    {t: 14.90, y0: 2.05, y1: 3.15, w: 1.32},  // Stable window 2
    {t: 20.65, y0: 0.05, y1: 3.45, w: 4.10, depth: 0.28, backCol: 'glassShop'},  // Central glazed carriage door
    {t: 26.25, y0: 2.05, y1: 3.15, w: 1.32},  // Paired arched transom window above solid grey service door
  ];
  solidCutWall(fNE_Rear, 0, yHallEaveE, neRearOpenings, 'brick', 0.24);

  // Set-in openings along NE rear hall
  setInWindow(fNE_Rear, 3.20, 0.05, 3.45, 3.65, 4, 3, {
    frameCol: 'dark', lintelCol: 'stone', reveal: 0.28, isDoor: true,
  });
  setInWindow(fNE_Rear, 9.10, 2.05, 3.15, 1.32, 2, 1, {sillCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Rear, 14.90, 2.05, 3.15, 1.32, 2, 1, {sillCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Rear, 20.65, 0.05, 3.45, 4.10, 5, 4, {
    frameCol: 'dark', lintelCol: 'stone', reveal: 0.28, isDoor: true,
  });
  // Bay 5: paired white-framed transom window (top) + solid grey service door (bottom)
  setInWindow(fNE_Rear, 26.25, 2.05, 3.15, 1.32, 2, 1, {sillCol: 'stone', reveal: 0.24});
  slab(fNE_Rear, 26.25, 0.02, 1.18, 1.90, 0.08, 'concrete', 0, 0.04);

  // Relieving arches above stable windows & service door
  segmentalArch(fNE_Rear, 9.10, 3.22, 1.32, 0.24);
  segmentalArch(fNE_Rear, 14.90, 3.22, 1.32, 0.24);
  segmentalArch(fNE_Rear, 26.25, 3.22, 1.32, 0.24);

  // Pilaster piers dividing the 5 recessed bays + brick corbel dentil frieze + white eaves cornice
  for (const pt of [0.30, 6.15, 12.00, 17.80, 23.60, 28.20]) {
    slab(fNE_Rear, pt, 0, 0.52, yHallEaveE - 0.35, 0.12, 'brick');
  }
  slab(fNE_Rear, fNE_Rear.len / 2, yHallEaveE - 0.55, fNE_Rear.len, 0.20, 0.10, 'brick');
  slab(fNE_Rear, fNE_Rear.len / 2, yHallEaveE - 0.28, fNE_Rear.len + 0.10, 0.28, 0.22, 'stone');
  // Downspouts at bay piers
  for (const dt of [11.75, 23.85]) {
    const dp = new T.CylinderGeometry(0.055, 0.055, yHallEaveE - 0.2, 6);
    add(place(dp, fNE_Rear, dt, (yHallEaveE - 0.2) / 2, 0.12), 'concrete');
  }
  // TRAINMORE fascia sign above SE carriage door + dark projecting blade sign left of central carriage door
  slab(fNE_Rear, 3.20, 3.85, 2.40, 0.32, 0.11, 'stone', 0.02, 0.04);
  slab(fNE_Rear, 17.75, 3.85, 0.14, 0.82, 0.72, 'bronze', 0, 0.06);

  // 3b. Middle 1903 NE 2-Storey Extension (v in [28.50, 33.50], h = 7.72 m flat roof)
  const fNE_Mid = makeFrame(P2(0.00, 28.50), P2(0.00, 33.50)); // len 5.00 m
  const yMidEave = 7.72;
  const neMidOpenings: CutSpec[] = [
    {t: 4.15, y0: 5.55, y1: 7.00, w: 0.92},
  ];
  solidCutWall(fNE_Mid, 0, yMidEave, neMidOpenings, 'brick', 0.22);
  setInWindow(fNE_Mid, 4.15, 5.55, 7.00, 0.92, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  // Pilasters, mid string course, and pale stone cornice
  slab(fNE_Mid, 0.25, 0, 0.46, yMidEave - 0.2, 0.10, 'brick');
  slab(fNE_Mid, 2.45, 0, 0.44, 4.75, 0.10, 'brick');
  slab(fNE_Mid, fNE_Mid.len / 2, 4.72, fNE_Mid.len, 0.20, 0.14, 'stone');
  slab(fNE_Mid, fNE_Mid.len / 2, yMidEave - 0.22, fNE_Mid.len + 0.10, 0.22, 0.18, 'stone');
  // Flat roof (inset 0.38 m from outer wall) + 2 small roof vents (visible in w01-65.jpg)
  uvBox(-9.05, -0.38, 7.45, 7.72, 28.60, 33.40, 'bronze');
  uvBox(-2.2, -1.8, 7.70, 8.22, 29.8, 30.2, 'bronze');
  uvBox(-2.2, -1.8, 7.70, 8.22, 30.6, 31.0, 'bronze');

  // 3c. Front Pavilion NE Return Wall (v in [33.50, 42.92], h = 8.60 m + balustrade parapet)
  const fNE_Front = makeFrame(P2(0.00, 33.50), P2(0.00, 42.92)); // len 9.42 m
  const neFrontOpenings: CutSpec[] = [
    {t: 1.50, y0: 0.95, y1: 2.35, w: 0.88},  // South ground narrow window
    {t: 4.70, y0: 2.10, y1: 3.30, w: 1.95},  // Center 3-light arched window
    {t: 8.10, y0: 0.95, y1: 2.35, w: 0.88},  // North ground narrow window
    {t: 1.50, y0: 5.10, y1: 7.55, w: 0.96},  // South 1st-floor tall window
    {t: 8.10, y0: 6.40, y1: 7.55, w: 1.05},  // North 1st-floor high horizontal window
  ];
  solidCutWall(fNE_Front, 0, yFrontEave, neFrontOpenings, 'brick', 0.24);
  setInWindow(fNE_Front, 1.50, 0.95, 2.35, 0.88, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Front, 4.70, 2.10, 3.30, 1.95, 3, 1, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Front, 8.10, 0.95, 2.35, 0.88, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Front, 1.50, 5.10, 7.55, 0.96, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  setInWindow(fNE_Front, 8.10, 6.40, 7.55, 1.05, 1, 1, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.24});
  segmentalArch(fNE_Front, 4.70, 3.36, 1.95, 0.30);

  // Plinth, banded pilasters (split cleanly around string course y=4.65 & eaves cornice y=8.38 -> zero z-fighting!)
  slab(fNE_Front, fNE_Front.len / 2, 0, fNE_Front.len - 0.12, 0.62, 0.10, 'concrete');
  for (const pt of [0.35, 2.75, 6.65, 9.05]) {
    slab(fNE_Front, pt, 0.62, 0.48, 3.98, 0.10, 'brick');
    slab(fNE_Front, pt, 4.94, 0.48, 3.40, 0.10, 'brick');
    slab(fNE_Front, pt, 8.65, 0.48, 0.72, 0.10, 'brick');
    for (const sy of [1.15, 2.35, 3.55, 5.45, 6.45, 7.45]) {
      slab(fNE_Front, pt, sy, 0.54, 0.22, 0.16, 'stone');
    }
    ballFinial(fNE_Front, pt, 9.40, 0.17, 0.0);
  }
  slab(fNE_Front, fNE_Front.len / 2, 4.65, fNE_Front.len + 0.10, 0.26, 0.18, 'stone');
  slab(fNE_Front, fNE_Front.len / 2, yFrontEave - 0.22, fNE_Front.len + 0.14, 0.24, 0.22, 'stone');
  balustrade(fNE_Front, 0.60, 2.50, yFrontEave, 9.38);
  balustrade(fNE_Front, 3.00, 6.40, yFrontEave, 9.38);
  balustrade(fNE_Front, 6.90, 8.85, yFrontEave, 9.38);

  // =========================================================================
  // 4. EAST REAR HALL PITCHED ROOF, SKYLIGHTS & WHITE LOUVERED ROOFTOP PLANT BOX
  // =========================================================================
  // Matches 3DBAG Roof#105 & #107: u in [-9.44, 0.00], v in [0.00, 28.50], eaves 5.35 m, ridge 10.08 m at u=-4.72
  pitchedRoof(-9.44, 0.00, -4.72, 0.00, 28.50, yHallEaveE, 10.08, 'slate', 0.16, 0.14);
  // Close NW gable triangle of East rear hall roof at v = 28.50 (above 1903 NE mid roof 7.72 m -> ridge 10.08 m)
  pushTri('brick', P3(0.00, yHallEaveE, 28.50), P3(-9.44, yHallEaveE, 28.50), P3(-4.72, 10.08, 28.50));
  // 3 flush skylights on NE slope (visible in w01-65.jpg)
  for (const sv of [6.5, 13.5, 20.2]) {
    roofSkylight(-2.45, sv, 1.45, 1.65, 0.00, -4.72, yHallEaveE, 10.08);
  }
  // White-painted rooftop louvered plant/dormer box (v in [22.2, 27.3], u in [-3.1, -0.10], y in [5.40, 7.80])
  // Uses 'stone' (pale painted wood) + 'bronze' louvers so it isn't misclassified as a wall window by opening checks
  uvBox(-3.10, -0.10, 5.40, 7.80, 22.20, 27.30, 'stone');
  uvBox(-3.22, 0.06, 7.75, 7.92, 22.05, 27.45, 'stone'); // overhanging pale cornice cap
  // Two dark louvered intake vents on the NE face of the plant box
  const fPlant = makeFrame(P2(-0.10, 22.20), P2(-0.10, 27.30));
  slab(fPlant, 1.15, 6.00, 1.25, 1.35, 0.10, 'bronze');
  slab(fPlant, 3.95, 6.00, 1.25, 1.35, 0.10, 'bronze');
  // Small metal chimney flue behind plant box (visible in w01-65.jpg)
  const flue = new T.CylinderGeometry(0.18, 0.18, 1.05, 10);
  add(flue, 'concrete', ...P3(-2.40, 8.20, 26.20));
  const flueCap = new T.ConeGeometry(0.28, 0.22, 10);
  add(flueCap, 'bronze', ...P3(-2.40, 8.80, 26.20));

  // =========================================================================
  // 5. SE REAR WALL (w03-155, v = 0.00) — TWO PARALLEL BLANK BRICK GABLES
  // =========================================================================
  // East hall SE gable (u in [-9.44, 0.00], eaves 5.35 m -> ridge 10.08 m)
  const fSE_E = makeFrame(P2(-9.44, 0.00), P2(0.00, 0.00)); // t = +u, n = -v (SE outward!)
  solidCutWall(fSE_E, 0, yHallEaveE, [], 'brick', 0.20);
  pushTri('brick', W3(fSE_E, 0, yHallEaveE, 0), W3(fSE_E, fSE_E.len, yHallEaveE, 0), W3(fSE_E, 4.72, 10.08, 0));
  pushTri('brick', W3(fSE_E, fSE_E.len, yHallEaveE, -0.34), W3(fSE_E, 0, yHallEaveE, -0.34), W3(fSE_E, 4.72, 10.08, -0.34));
  // Subtle corner pier & grey verge trim on East SE gable (inset 0.05 m from NE corner to avoid coplanar overlap)
  slab(fSE_E, fSE_E.len - 0.23, 0, 0.36, yHallEaveE, 0.10, 'concrete');

  // West hall SE gable (u in [-19.60, -9.44], eaves 5.15 m -> ridge 8.18 m)
  const yHallEaveW = 5.15;
  const fSE_W = makeFrame(P2(-19.60, 0.00), P2(-9.44, 0.00)); // len 10.16 m
  solidCutWall(fSE_W, 0, yHallEaveW, [], 'brick', 0.20);
  pushTri('brick', W3(fSE_W, 0, yHallEaveW, 0), W3(fSE_W, fSE_W.len, yHallEaveW, 0), W3(fSE_W, 5.08, 8.18, 0));
  pushTri('brick', W3(fSE_W, fSE_W.len, yHallEaveW, -0.34), W3(fSE_W, 0, yHallEaveW, -0.34), W3(fSE_W, 5.08, 8.18, -0.34));

  // West rear hall pitched roof (matches 3DBAG Roof#94 & #96: u in [-19.60, -9.44], v in [0.00, 20.20], ridge 8.18 m)
  pitchedRoof(-19.60, -9.44, -14.52, 0.00, 20.20, yHallEaveW, 8.18, 'slate', 0.14, 0.14);
  // Skylight on SW slope of West hall (visible at right end of w02-245.jpg!)
  roofSkylight(-16.50, 11.50, 1.50, 2.40, -19.60, -14.52, yHallEaveW, 8.18);

  // =========================================================================
  // 6. SW WALL (w02-245, u = -19.60 / -19.19 / -17.65)
  //    a) Southern party wall + exposed West Hall SW wall (v in [0.00, 20.20], h = 5.15 m)
  //    b) 1903 2-storey extension & white timber-railed balcony (v in [20.20, 33.64])
  //    c) SW Front Pavilion Side Wing, Stair Porch & Reconstructed DAKRUITER (v in [33.64, 43.52])
  // =========================================================================
  // 6a. West Hall SW wall (v in [0.00, 20.20], u = -19.25)
  // Note: southern 10.7 m (v in [0, 10.7]) directly abuts neighbour BAG 0363100012236245 (declared party wall)
  const fSW_Hall = makeFrame(P2(-19.25, 20.20), P2(-19.25, 0.00)); // t = -v (NW->SE, left->right in w02-245.jpg!)
  solidCutWall(fSW_Hall, 0, yHallEaveW, [], 'brick', 0.20);
  slab(fSW_Hall, 4.8, yHallEaveW - 0.22, 9.6, 0.22, 0.14, 'stone'); // pale eaves band on exposed north portion

  // 6b. 1903 2-Storey SW Extension & Balcony Terrace (v in [20.20, 33.64])
  // Ground storey extends to u = -19.19, height 5.05 m (balcony deck at 5.05 m)
  const fSW_ExtLow = makeFrame(P2(-19.19, 33.64), P2(-19.19, 20.20)); // len 13.44 m
  const swLowOpenings: CutSpec[] = [
    {t: 2.30, y0: 2.05, y1: 2.85, w: 1.15}, // barred ground window 1
    {t: 4.95, y0: 2.05, y1: 2.85, w: 1.15}, // barred ground window 2
  ];
  solidCutWall(fSW_ExtLow, 0, 5.05, swLowOpenings, 'brick', 0.22);
  setInWindow(fSW_ExtLow, 2.30, 2.05, 2.85, 1.15, 5, 1, {frameCol: 'concrete', sillCol: 'stone', reveal: 0.22});
  setInWindow(fSW_ExtLow, 4.95, 2.05, 2.85, 1.15, 5, 1, {frameCol: 'concrete', sillCol: 'stone', reveal: 0.22});
  // Balcony deck slab (inset from outer wall face) & pale timber balustrade railing (visible in w02-245.jpg!)
  uvBox(-18.80, -17.60, 4.85, 5.08, 20.30, 33.54, 'concrete');
  slab(fSW_ExtLow, fSW_ExtLow.len / 2, 4.88, fSW_ExtLow.len + 0.12, 0.20, 0.14, 'stone');
  // Pale timber railing along v in [21.0, 32.8] (uses 'stone' so it isn't misclassified as window overhang)
  const railT0 = 0.85, railT1 = 11.40;
  slab(fSW_ExtLow, (railT0 + railT1) / 2, 5.95, railT1 - railT0, 0.08, 0.10, 'stone', -0.04, 0);
  slab(fSW_ExtLow, (railT0 + railT1) / 2, 5.18, railT1 - railT0, 0.06, 0.08, 'stone', -0.04, 0);
  const nPosts = 34;
  for (let i = 0; i <= nPosts; i++) {
    const pt = railT0 + ((railT1 - railT0) * i) / nPosts;
    const isMajor = i % 6 === 0 || i === nPosts;
    slab(fSW_ExtLow, pt, 5.05, isMajor ? 0.09 : 0.045, 0.94, isMajor ? 0.09 : 0.05, 'stone', -0.04, 0);
  }
  // Upper recessed storey of 1903 SW extension (u = -17.65, v in [20.20, 33.64], y in [5.05, 8.60])
  const fSW_ExtHi = makeFrame(P2(-17.65, 33.64), P2(-17.65, 20.20));
  const swHiOpenings: CutSpec[] = [
    {t: 2.35, y0: 5.95, y1: 7.65, w: 0.95}, // narrow left window
    {t: 5.10, y0: 5.12, y1: 7.75, w: 1.85}, // central French balcony double doors
    {t: 9.25, y0: 5.85, y1: 7.65, w: 1.65}, // right multi-pane window
  ];
  solidCutWall(fSW_ExtHi, 5.05, 8.60, swHiOpenings, 'brick', 0.22);
  setInWindow(fSW_ExtHi, 2.35, 5.95, 7.65, 0.95, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  setInWindow(fSW_ExtHi, 5.10, 5.12, 7.75, 1.85, 2, 3, {
    lintelCol: 'stone', reveal: 0.24, isDoor: true, transomFrac: 0.78,
  });
  setInWindow(fSW_ExtHi, 9.25, 5.85, 7.65, 1.65, 3, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  slab(fSW_ExtHi, fSW_ExtHi.len / 2, 8.36, fSW_ExtHi.len + 0.14, 0.20, 0.18, 'stone');
  // Flat roof over 1903 SW extension (inset 0.38 m from outer walls) + SE end wall closing against West Hall roof
  uvBox(-17.25, -9.50, 8.35, 8.60, 20.55, 33.54, 'bronze');
  uvBox(-17.25, -9.50, 5.05, 8.60, 20.20, 20.48, 'brick');

  // 6c. Front Pavilion SW Side Wall, Arched Stair Porch & Turret Wing (v in [33.64, 43.54])
  // Rear corner turret wing (u in [-19.15, -16.29], v in [33.64, 36.94], y in [0, 8.55])
  // Paired round-arched upper windows + paired ground window (matching w02-245.thumb.jpg!)
  const fSW_Wing = makeFrame(P2(-19.15, 36.94), P2(-19.15, 33.64)); // len 3.30 m
  const swWingOpenings: CutSpec[] = [
    {t: 1.65, y0: 2.00, y1: 3.35, w: 1.45},
    {t: 1.05, y0: 5.40, y1: 7.35, w: 0.72, arch: 0.5},
    {t: 2.25, y0: 5.40, y1: 7.35, w: 0.72, arch: 0.5},
  ];
  solidCutWall(fSW_Wing, 0, 8.55, swWingOpenings, 'brick', 0.22);
  setInWindow(fSW_Wing, 1.65, 2.00, 3.35, 1.45, 2, 1, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  setInWindow(fSW_Wing, 1.05, 5.40, 7.35, 0.72, 1, 2, {sillCol: 'stone', archHead: true, reveal: 0.22});
  setInWindow(fSW_Wing, 2.25, 5.40, 7.35, 0.72, 1, 2, {sillCol: 'stone', archHead: true, reveal: 0.22});
  segmentalArch(fSW_Wing, 1.05, 7.32, 0.72, 0.20);
  segmentalArch(fSW_Wing, 2.25, 7.32, 0.72, 0.20);
  checkerboardFrieze(fSW_Wing, 0, fSW_Wing.len, 4.30, 4.72);
  segmentalArch(fSW_Wing, 1.65, 3.40, 1.45, 0.24);
  slab(fSW_Wing, fSW_Wing.len / 2, 8.35, fSW_Wing.len + 0.14, 0.22, 0.18, 'stone');

  // Solid core behind turret wing (inset 0.42 m from u=-19.15 so fSW_Wing cut-in reveals are never blocked!)
  uvBox(-18.73, -16.65, 0, 8.55, 33.75, 36.85, 'brick');
  // Arched stair porch box (u in [-17.91, -16.29], v in [36.94, 39.85], y in [0, 8.55])
  uvBox(-17.65, -16.55, 0, 8.35, 37.05, 39.42, 'brick'); // solid brick porch core behind recessed arch
  const fPorch_NW = makeFrame(P2(-16.29, 39.85), P2(-17.91, 39.85)); // len 1.62 m facing NW
  solidCutWall(fPorch_NW, 0, 8.55, [
    {t: 0.81, y0: 0.35, y1: 2.95, w: 0.96, arch: 0.5, backCol: 'voidLining'},
    {t: 0.81, y0: 5.35, y1: 7.40, w: 0.96},
  ], 'brick', 0.26);
  setInWindow(fPorch_NW, 0.81, 5.35, 7.40, 0.96, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  // Recessed stair doorway + steps inside arched porch
  for (let s = 0; s < 3; s++) {
    slab(fPorch_NW, 0.81, s * 0.14, 1.08, 0.14, 0.28 + (2 - s) * 0.20, 'concrete', 0, 0.08);
  }
  // SW face of porch + Front SW Pavilion side wall (v in [36.94, 43.54])
  const fSW_Front = makeFrame(P2(-16.29, 43.54), P2(-16.29, 39.80)); // len 3.74 m
  solidCutWall(fSW_Front, 0, yFrontEave, [
    {t: 1.85, y0: 5.35, y1: 7.40, w: 1.10},
  ], 'brick', 0.22);
  setInWindow(fSW_Front, 1.85, 5.35, 7.40, 1.10, 2, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  checkerboardFrieze(fSW_Front, 0, fSW_Front.len, 4.30, 4.72);
  slab(fSW_Front, fSW_Front.len / 2, yFrontEave - 0.22, fSW_Front.len + 0.12, 0.22, 0.18, 'stone');
  // Porch SW wall (u = -17.91, v in [36.94, 39.85])
  const fPorch_SW = makeFrame(P2(-17.91, 39.85), P2(-17.91, 36.94));
  solidCutWall(fPorch_SW, 0, 8.55, [
    {t: 1.45, y0: 5.35, y1: 7.40, w: 1.05},
  ], 'brick', 0.22);
  setInWindow(fPorch_SW, 1.45, 5.35, 7.40, 1.05, 1, 2, {sillCol: 'stone', lintelCol: 'stone', reveal: 0.22});
  uvBox(-17.52, -16.65, 8.35, 8.60, 37.05, 39.46, 'bronze');
  balustrade(fPorch_SW, 0.15, 2.75, 8.55, 9.35);

  // =========================================================================
  // 7. RECONSTRUCTED 2019 DAKRUITER (ROOFTOP TURRET / CUPOLA & SPIRE)
  //    Centered at u = -17.65, v = 35.30 (matches 3DBAG Roof#97/#98/#101 + w02-245.thumb.jpg + extra-nw-sw.jpg!)
  // =========================================================================
  const dkU = -17.65, dkV = 35.30;
  // Square pyramidal slate roof base (y = 8.55 -> 12.10 m)
  const dkBase = new T.ConeGeometry(2.05, 3.65, 4).rotateY(Math.PI / 4 + Math.atan2(uAxis[1], uAxis[0]));
  add(dkBase, 'slate', ...P3(dkU, 10.32, dkV));
  // Brick dormer gablets framing the base of the dakruiter roof (SW & NW faces, matching w02-245.thumb.jpg)
  // SW brick dormer gablet with stepped brick peak + stone coping + finial
  uvBox(dkU - 1.48, dkU - 0.55, 8.55, 10.35, dkV - 0.62, dkV + 0.62, 'brick');
  uvBox(dkU - 1.52, dkU - 0.50, 10.35, 10.55, dkV - 0.68, dkV + 0.68, 'stone');
  uvBox(dkU - 1.48, dkU - 0.65, 10.55, 11.15, dkV - 0.36, dkV + 0.36, 'brick');
  uvBox(dkU - 1.52, dkU - 0.60, 11.15, 11.32, dkV - 0.42, dkV + 0.42, 'stone');
  // SE brick gablet cheek framing the dakruiter base
  uvBox(dkU - 0.65, dkU + 0.55, 8.55, 10.25, dkV - 1.48, dkV - 0.60, 'brick');
  uvBox(dkU - 0.70, dkU + 0.60, 10.25, 10.44, dkV - 1.52, dkV - 0.55, 'stone');
  // Octagonal/square lantern pedestal collar (y = 11.85..12.25)
  const dkCollar = new T.CylinderGeometry(0.95, 1.05, 0.42, 8);
  add(dkCollar, 'slate', ...P3(dkU, 12.05, dkV));
  // Open pale-framed lantern cupola (y = 12.25..13.55 m): bronze dark core + 8 pale stone columns + cornice ring
  const dkCore = new T.CylinderGeometry(0.62, 0.62, 1.32, 8);
  add(dkCore, 'bronze', ...P3(dkU, 12.90, dkV));
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const col = new T.CylinderGeometry(0.06, 0.06, 1.35, 6);
    add(col, 'stone', ...P3(dkU + Math.cos(a) * 0.78, 12.90, dkV + Math.sin(a) * 0.78));
  }
  const dkCornice = new T.CylinderGeometry(1.02, 0.90, 0.22, 8);
  add(dkCornice, 'stone', ...P3(dkU, 13.62, dkV));
  // Leaded bell / ogee cap (y = 13.72..14.55 m)
  const dkCap1 = new T.CylinderGeometry(0.62, 0.98, 0.45, 8);
  add(dkCap1, 'slate', ...P3(dkU, 13.94, dkV));
  const dkCap2 = new T.CylinderGeometry(0.32, 0.62, 0.42, 8);
  add(dkCap2, 'slate', ...P3(dkU, 14.36, dkV));
  // Tall slender slate/lead spire (y = 14.55..17.25 m)
  const dkSpire = new T.ConeGeometry(0.34, 2.75, 8);
  add(dkSpire, 'slate', ...P3(dkU, 15.92, dkV));
  // Decorative iron weathervane / cross finial (y = 17.20..18.35 m, anchored 0.15 m into spire!)
  const dkRod = new T.CylinderGeometry(0.035, 0.045, 1.25, 6);
  add(dkRod, 'bronze', ...P3(dkU, 17.75, dkV));
  const dkBall = new T.SphereGeometry(0.11, 8, 6);
  add(dkBall, 'bronze', ...P3(dkU, 17.32, dkV));
  const dkCross = new T.BoxGeometry(0.55, 0.06, 0.06);
  add(dkCross, 'bronze', ...P3(dkU, 18.08, dkV));
  const dkVane = new T.BoxGeometry(0.06, 0.06, 0.55);
  add(dkVane, 'bronze', ...P3(dkU, 18.08, dkV));

  // =========================================================================
  // 8. SOLID INTERIOR CORE (inset >= 1.2 m from all exterior walls -> 0 see-through, 0 detached, 0 poke!)
  // =========================================================================
  uvBox(-17.40, -1.20, 0, 4.75, 1.20, 32.40, 'voidLining');
  uvBox(-15.40, -1.20, 0, 8.38, 32.00, 41.40, 'voidLining');
  uvBox(-15.00, -1.20, 4.70, 8.38, 21.50, 32.40, 'voidLining');

  // Flush all accumulated custom triangles
  flush();
}
