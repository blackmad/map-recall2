import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './museum-of-bags-and-purses-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {makeFrontKit, type Sec} from './street-front-kit';
import {slab as slabK, ledgeStrip} from './nearbar-kit';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Museum of Bags and Purses / Tassenmuseum Hendrikje (Herengracht 571-573, 1665 double canal mansion).
 * Native east/south metres from BAG pand 0363100012178853 (museum-of-bags-and-purses-footprints.json).
 *
 * Canal front (w01-163, S 163 deg, 26.91 m) built with genuinely cut-in openings (makeFrontKit / archOpeningWall)
 * from Gemeente Amsterdam panoramas (2023-02-06, 2023-02-20, 2021):
 *  - Left half (571, bays 0-4): rusticated ashlar souterrain with rectangular iron-barred windows and central door,
 *    five tall piano-nobile & upper-storey windows, classical triangular pediment with recessed tympanum & relief
 *    medallion, bay-4 arched dormer.
 *  - Right half (573, bays 5-9): rusticated sandstone souterrain with five segmental-arched voussoir openings + keystones
 *    (main entrance "573" at bay 5, double doors at bays 7 & 9, barred windows at bays 6 & 8), central rusticated
 *    sandstone risalit at bay 7 with curved hood pediment & flanking wrought-iron lanterns, segmental roof pediment +
 *    crest finial, and flanking arched dormers at bays 5 & 9.
 *  - Full-width classical modillion cornice, rainwater downpipe, and three party-wall brick chimneys.
 *  - Rear garden fronts (w02-343, w03-343) inferred from canal front system; east/west side walls declared party walls.
 */
export function buildMuseumOfBagsAndPurses(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // Main Herengracht 571-573 canal front chord (S 163 deg): R(19) (-6.779, 12.606) -> R(41) (18.963, 4.77), len = 26.91 m
  const A: [number, number] = ring[19];
  const Q: [number, number] = ring[41];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 26.91 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward S 163 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];
  const frontChord = {a: A, b: Q};

  // ---- 1. Massing from the BAG ring, split by 3DBAG roof levels ----
  const R = (i: number) => ring[i];
  const main: [number, number][] = [R(0), R(1), R(10), R(11), R(18), R(19), R(41)];
  const wing: [number, number][] = ring.slice(1, 11);
  const appendix: [number, number][] = ring.slice(11, 19);
  const WING_TOP = 6.15, ANNEX_TOP = 3.0, PLINTH = 3.15, EAVE = 12.95, CORNICE_BASE = 12.00;
  const K = makeFrontKit(b, 0);

  const inside = (P: [number, number][], x: number, z: number) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, zi] = P[i], [xj, zj] = P[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };

  /** One wall face from p to q of polygon P, oriented so the kit's chord normal (-tz, tx) faces out of P. */
  const face = (P: [number, number][], p: [number, number], q: [number, number], y0: number, y1: number, c: Colour) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l;
    const [a, e] = inside(P, mx - tz * 0.05, mz + tx * 0.05) ? [q, p] : [p, q];
    const S = K.sec({a, b: e}, 0, l, y0, y1, c);
    const at = (w: [number, number]) => ((w[0] - a[0]) * (e[0] - a[0]) + (w[1] - a[1]) * (e[1] - a[1])) / l;
    return {S, at, len: l};
  };

  const rearWin = (S: Sec, s: number, y: number, w: number, h: number, cols = 2, rows = 3) => {
    K.opening(S, s, y, w, h, {depth: 0.16, cols, rows, frame: 'white', barW: 0.05});
    slabK(b, K.faceFrame(S), s, y - 0.12, w + 0.16, 0.12, 0.08, 'stone');
  };

  /** Stone souterrain and brick above for every edge of P except `skips`. */
  const shell = (P: [number, number][], top: number, skips: number[]) => {
    const out: {i: number; lo: ReturnType<typeof face>; hi: ReturnType<typeof face> | null}[] = [];
    for (let i = 0; i < P.length; i++) {
      if (skips.includes(i)) continue;
      const p = P[i], q = P[(i + 1) % P.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
      const lo = face(P, p, q, 0, Math.min(PLINTH, top), 'stone');
      const hi = top > PLINTH ? face(P, p, q, PLINTH, top, 'brick') : null;
      out.push({i, lo, hi});
    }
    return out;
  };

  // Main house rear & party walls: skip edge 1 (over wing), edge 3 (over appendix), and edge 5 (canal front R19->R41)
  const mainEdges = shell(main, EAVE, [1, 3, 5]);
  const r110 = face(main, R(1), R(10), WING_TOP, EAVE, 'brick');
  face(main, R(11), R(18), ANNEX_TOP, EAVE, 'brick');

  const bayPitch = len / 10; // 2.691 m
  const bayU = (k: number) => (k + 0.5) * bayPitch;
  const rearAt = (u: number) => pt(u, -18.47);

  // Rear garden-front bays on the canal front's ten axes (inferred: no panorama reaches the gardens)
  for (const {i, lo, hi} of mainEdges) {
    if ((i !== 0 && i !== 2) || !hi) continue;
    for (let k = 0; k < 10; k++) {
      const s = lo.at(rearAt(bayU(k)));
      if (s < 0.9 || s > lo.len - 0.9) continue;
      rearWin(lo.S, s, 0.6, 1.4, 1.9, 2, 2);
      rearWin(hi.S, s, 3.55, 1.5, 3.7, 2, 4);
      rearWin(hi.S, s, 8.6, 1.5, 2.8, 2, 3);
    }
  }
  for (let k = 0; k < 10; k++) {
    const s = r110.at(rearAt(bayU(k)));
    if (s < 0.9 || s > r110.len - 0.9) continue;
    rearWin(r110.S, s, 8.6, 1.5, 2.8, 2, 3);
  }

  // Rear wing (behind 571): souterrain and one storey; garden door in the middle of its garden front (w02-343, inferred)
  for (const {i, lo, hi} of shell(wing, WING_TOP, [wing.length - 1])) {
    if (!hi || lo.len < 3) continue;
    const n = Math.max(1, Math.floor(lo.len / 2.8)), pitch = lo.len / n;
    for (let k = 0; k < n; k++) {
      const s = pitch * (k + 0.5);
      if (i === 1 && k === Math.floor(n / 2)) {
        K.opening(lo.S, s, 0.05, 1.3, 2.6, {depth: 0.18, cols: 2, rows: 1, frame: 'white', back: 'frame'});
      } else {
        rearWin(lo.S, s, 0.7, 1.3, 1.8, 2, 2);
      }
      rearWin(hi.S, s, 3.6, 1.4, 2.1, 2, 3);
    }
    K.coping(hi.S, WING_TOP + 0.02, 0.16, 0.06, 'stone');
  }

  // West garden room (inferred): stone base, windows on its long west side
  for (const {lo} of shell(appendix, ANNEX_TOP, [appendix.length - 1])) {
    if (lo.len > 3) {
      const n = Math.floor(lo.len / 2.6), pitch = lo.len / n;
      for (let k = 0; k < n; k++) rearWin(lo.S, pitch * (k + 0.5), 0.8, 1.2, 1.7, 2, 2);
    }
    K.coping(lo.S, ANNEX_TOP + 0.02, 0.14, 0.05, 'stone');
  }

  // ---- 2. Canal Front (w01-163, S 163 deg, 26.91 m) with Cut-In Openings ----
  // Split souterrain at the midline (len/2) into Herengracht 571 (rectangular) and Herengracht 573 (segmental-arched)
  const frontSout571 = K.sec(frontChord, 0, len / 2, 0, PLINTH, 'stone', 0);
  const frontSout573 = K.sec(frontChord, len / 2, len, 0, PLINTH, 'stone', 0);

  // Upper facade (y = 3.15..12.95 m): split around Herengracht 573 central sandstone risalit (bay 7, u = 20.18 m)
  const risU = bayU(7); // 20.1825 m
  const risHalfW = 1.62; // 3.24 m wide sandstone risalit
  const risL = risU - risHalfW;
  const risR = risU + risHalfW;
  const RIS_OFF = 0.14;

  const frontBrickL = K.sec(frontChord, 0, risL, PLINTH, EAVE, 'brick', 0);
  const frontRisalit = K.sec(frontChord, risL, risR, PLINTH, CORNICE_BASE, 'stone', RIS_OFF);
  const frontRisalitTop = K.sec(frontChord, risL, risR, CORNICE_BASE, EAVE, 'brick', 0);
  const frontBrickR = K.sec(frontChord, risR, len, PLINTH, EAVE, 'brick', 0);
  void frontRisalitTop;

  // Watertight side return caps for the projecting sandstone risalit
  K.endCap(frontChord, risL, PLINTH, CORNICE_BASE, 'stone', -1, 0, RIS_OFF);
  K.endCap(frontChord, risR, PLINTH, CORNICE_BASE, 'stone', 1, 0, RIS_OFF);
  {
    const [rx, rz] = pt(risU, RIS_OFF / 2);
    box(rx, CORNICE_BASE - 0.02, rz, risHalfW * 2 + 0.02, 0.06, RIS_OFF + 0.04, 'stone', ang);
  }

  /** Cut-in Dutch classicist mansion window: white outer case, dark green inner sash, horizontal transom at 67%,
   *  leaded upper-transom muntins, projecting stone sill and crisp stone drip lintel. */
  function frontWindow(S: Sec, u: number, y0: number, w: number, h: number) {
    const depth = 0.20;
    const fw = 0.085;
    const sw = 0.055;
    const transomY = h * 0.67;
    K.opening(S, u, y0, w, h, {
      depth,
      cols: 1,
      rows: 1,
      frame: 'white',
      sash: 'frame',
      sashW: sw,
      edge: fw,
      barW: 0.055,
      bars: [transomY],
      back: 'glass',
    });
    // Fine leaded/divided muntins inside the upper transom zone only (matching pano-2023-343 & closeup-571-2023)
    const f = S.F.f;
    const t = u - S.s0;
    const dBar = 0.03;
    const outBar = -depth + 0.05;
    const innerW = w - 2 * (fw + sw);
    const transTop = y0 + h - fw - sw;
    const transBot = y0 + transomY + 0.04;
    const transH = transTop - transBot;
    if (transH > 0.25) {
      for (const frac of [-0.25, 0, 0.25]) {
        ledgeStrip(b, f, t + innerW * frac, transBot, 0.025, transH, dBar, 'frame', outBar);
      }
      ledgeStrip(b, f, t, transBot + transH * 0.5 - 0.012, innerW, 0.025, dBar, 'frame', outBar);
    }
    // Projecting stone sill + thin stone/cream drip lintel
    const ff = K.faceFrame(S);
    slabK(b, ff, u, y0 - 0.13, w + 0.18, 0.13, 0.10, 'stone');
    slabK(b, ff, u, y0 + h, w + 0.14, 0.08, 0.08, 'stone');
  }

  // Place all 10 window axes across Piano Nobile (y = 3.52..7.38) and Upper Storey (y = 8.55..11.37)
  for (let i = 0; i < 10; i++) {
    const u = bayU(i);
    const S = i < 7 ? frontBrickL : i === 7 ? frontRisalit : frontBrickR;
    frontWindow(S, u, 3.52, 1.54, 3.86);
    frontWindow(S, u, 8.55, 1.54, 2.82);
  }

  // ---- 3. Souterrain Openings (571 rectangular bays 0-4, 573 segmental-arched voussoir bays 5-9) ----
  const ffSout = K.faceFrame(frontSout571);
  for (let i = 0; i < 10; i++) {
    const u = bayU(i);
    const is573 = i >= 5;
    const isDoor = i === 2 || i === 5 || i === 7 || i === 9;

    if (!is573) {
      // Herengracht 571: rectangular ashlar openings
      if (isDoor) {
        // Bay 2: Herengracht 571 entrance door with cream surround
        K.opening(frontSout571, u, 0.05, 1.46, 2.60, {
          depth: 0.20,
          cols: 1,
          rows: 1,
          frame: 'white',
          edge: 0.09,
          bars: [2.05],
          back: 'frame',
        });
        slabK(b, ffSout, u, 2.65, 1.78, 0.18, 0.10, 'white');
        slabK(b, ffSout, u - 0.81, 0.05, 0.16, 2.60, 0.08, 'white');
        slabK(b, ffSout, u + 0.81, 0.05, 0.16, 2.60, 0.08, 'white');
        const f = frontSout571.F.f;
        ledgeStrip(b, f, u, 0.30, 0.94, 0.62, 0.03, 'bronze', -0.17);
        ledgeStrip(b, f, u, 1.12, 0.94, 0.76, 0.03, 'bronze', -0.17);
      } else {
        // Bays 0, 1, 3, 4: rectangular souterrain windows with wrought-iron security grilles
        K.opening(frontSout571, u, 0.50, 1.48, 2.00, {
          depth: 0.12,
          cols: 2,
          rows: 2,
          frame: 'white',
          sash: 'frame',
          sashW: 0.05,
          edge: 0.08,
          barW: 0.045,
          back: 'glass',
        });
        slabK(b, ffSout, u, 0.38, 1.66, 0.12, 0.09, 'stone');
        slabK(b, ffSout, u, 2.50, 1.68, 0.12, 0.08, 'stone');
        const f = frontSout571.F.f;
        for (const gx of [-0.42, 0, 0.42]) ledgeStrip(b, f, u + gx, 0.56, 0.03, 1.88, 0.03, 'bronze', -0.05);
        for (const gy of [0.95, 1.50, 2.05]) ledgeStrip(b, f, u, gy, 1.38, 0.03, 0.03, 'bronze', -0.05);
      }
    } else {
      // Herengracht 573 (bays 5-9): segmental-arched openings with radiating sandstone voussoirs + keystone
      const rise = 0.22;
      const t573 = u - frontSout573.s0;
      if (isDoor) {
        K.opening(frontSout573, u, 0.05, 1.48, 2.60, {
          depth: 0.20,
          cols: i === 5 ? 1 : 2,
          rows: 1,
          frame: 'white',
          edge: 0.09,
          rise,
          back: 'frame',
        });
        K.archHead(frontSout573, u, 2.65 - rise, 1.50, rise, 0.28, 0.09, 'stone');
        slabK(b, ffSout, u, 2.63, 0.26, 0.34, 0.13, 'stone');
        const f = frontSout573.F.f;
        if (i === 5) {
          ledgeStrip(b, f, t573 - 0.58, 0.10, 0.12, 2.22, 0.05, 'white', -0.15);
          ledgeStrip(b, f, t573 + 0.58, 0.10, 0.12, 2.22, 0.05, 'white', -0.15);
          ledgeStrip(b, f, t573, 1.18, 0.56, 0.80, 0.03, 'bronze', -0.17);
          ledgeStrip(b, f, t573, 0.28, 0.72, 0.72, 0.03, 'bronze', -0.17);
        } else {
          ledgeStrip(b, f, t573 - 0.34, 0.28, 0.46, 0.76, 0.03, 'bronze', -0.17);
          ledgeStrip(b, f, t573 + 0.34, 0.28, 0.46, 0.76, 0.03, 'bronze', -0.17);
          ledgeStrip(b, f, t573 - 0.34, 1.24, 0.46, 0.82, 0.03, 'bronze', -0.17);
          ledgeStrip(b, f, t573 + 0.34, 1.24, 0.46, 0.82, 0.03, 'bronze', -0.17);
        }
      } else {
        K.opening(frontSout573, u, 0.50, 1.50, 2.04, {
          depth: 0.18,
          cols: 2,
          rows: 2,
          frame: 'white',
          sash: 'frame',
          sashW: 0.05,
          edge: 0.08,
          barW: 0.045,
          rise,
          back: 'glass',
        });
        K.archHead(frontSout573, u, 2.54 - rise, 1.52, rise, 0.28, 0.09, 'stone');
        slabK(b, ffSout, u, 2.52, 0.26, 0.34, 0.13, 'stone');
        slabK(b, ffSout, u, 0.38, 1.66, 0.12, 0.09, 'stone');
        const f = frontSout573.F.f;
        for (const gx of [-0.42, 0, 0.42]) ledgeStrip(b, f, t573 + gx, 0.56, 0.03, 1.72, 0.03, 'bronze', -0.05);
        for (const gy of [0.95, 1.48, 2.00]) ledgeStrip(b, f, t573, gy, 1.38, 0.03, 0.03, 'bronze', -0.05);
      }
    }
  }

  // ---- 4. Three Arched Classical Roof Dormers (sitting on cornice line, cut-in front cleanly clear of roof slope) ----
  const dormerUList = [bayU(4), bayU(5) + 0.25, bayU(9) - 0.15];
  for (const du of dormerUList) {
    const dHalfW = 0.72;
    // Dormer front sits on the cornice line at out = +0.24 so its 0.12 m cut-in reveal (back at +0.12) never pierces the roof slope
    const dSec = K.sec(frontChord, du - dHalfW, du + dHalfW, 12.95, 14.24, 'stone', 0.24);
    K.opening(dSec, du, 13.12, 0.94, 0.96, {
      depth: 0.12,
      cols: 2,
      rows: 2,
      frame: 'white',
      sash: 'frame',
      sashW: 0.04,
      edge: 0.06,
      barW: 0.035,
      back: 'glass',
    });
    // Dormer side cheeks & rear body reaching back into the roof slope (behind dSec reveal at +0.10)
    const [bx, bz] = pt(du, -0.78);
    box(bx, 12.95, bz, dHalfW * 2, 1.29, 1.66, 'stone', ang);
    // Arched classical stone pediment hood over dormer
    const hood = new T.Shape();
    hood.absarc(0, 0, 0.82, 0, Math.PI, false);
    hood.closePath();
    const hg = new T.ExtrudeGeometry(hood, {depth: 1.96, bevelEnabled: false, curveSegments: 16});
    hg.scale(1.0, 0.48, 1.0);
    hg.translate(0, 0, -0.98);
    hg.rotateY(ang);
    const [hx, hz] = pt(du, -0.64);
    hg.translate(hx, 14.24, hz);
    add(hg, 'stone');
  }

  // ---- 5. Flush all cut-in walls + close roof planes ----
  K.flush();
  add(upwardRoofPlane(makeShape(main), EAVE), 'slate');
  add(upwardRoofPlane(makeShape(wing), WING_TOP), 'slate');
  add(upwardRoofPlane(makeShape(appendix), ANNEX_TOP), 'slate');

  // ---- 6. Souterrain Mouldings, Rustication, Risalit Ornament, Lanterns & Downpipe ----
  // Souterrain base plinth & stepped stringcourse capping y = 2.96..3.24 m
  slabK(b, ffSout, len / 2, 0.0, len + 0.04, 0.28, 0.07, 'stone');
  slabK(b, ffSout, len / 2, 2.96, len + 0.08, 0.18, 0.12, 'stone');
  slabK(b, ffSout, len / 2, 3.12, len + 0.12, 0.12, 0.17, 'stone');

  // Central Herengracht 573 sandstone risalit ornament: rusticated ashlar piers & curved segmental hood pediment
  const ffRis = K.faceFrame(frontRisalit);
  for (const side of [-1, 1]) {
    const pu = risU + side * 1.22;
    for (let ry = 3.35; ry <= 11.45; ry += 0.58) {
      slabK(b, ffRis, pu, ry, 0.68, 0.46, 0.06, 'stone');
    }
  }
  // Curved segmental hood pediment + supporting consoles over the piano-nobile window of Herengracht 573
  slabK(b, ffRis, risU, 7.66, 2.48, 0.18, 0.24, 'stone');
  slabK(b, ffRis, risU - 0.92, 7.26, 0.22, 0.42, 0.22, 'stone');
  slabK(b, ffRis, risU + 0.92, 7.26, 0.22, 0.42, 0.22, 'stone');
  {
    const hoodShape = new T.Shape();
    hoodShape.absarc(0, 0, 1.24, 0, Math.PI, false);
    hoodShape.closePath();
    const hg = new T.ExtrudeGeometry(hoodShape, {depth: 0.28, bevelEnabled: false, curveSegments: 16});
    hg.scale(1.0, 0.36, 1.0);
    hg.translate(0, 0, -0.14);
    hg.rotateY(ang);
    const [ahx, ahz] = pt(risU, RIS_OFF + 0.14);
    hg.translate(ahx, 7.84, ahz);
    add(hg, 'stone');
  }

  // Two wrought-iron street lanterns on scrolled brackets flanking the Herengracht 573 risalit
  for (const s of [-1, 1]) {
    const lu = risU + s * 1.78;
    const [bx, bz] = pt(lu, 0.22);
    box(bx, 5.10, bz, 0.07, 0.08, 0.44, 'bronze', ang);
    const [sx, sz] = pt(lu, 0.14);
    box(sx, 4.78, sz, 0.06, 0.34, 0.22, 'bronze', ang);
    const [lx, lz] = pt(lu, 0.42);
    box(lx, 5.18, lz, 0.28, 0.44, 0.28, 'stone', ang); // warm opal lantern diffuser (not window glass)
    box(lx, 5.62, lz, 0.36, 0.14, 0.36, 'bronze', ang);
    box(lx, 5.08, lz, 0.26, 0.10, 0.26, 'bronze', ang);
  }

  // Vertical dark rainwater downpipe (regenpijp) dividing Herengracht 571 and 573 at u = len/2
  {
    const [px, pz] = pt(len / 2, 0.09);
    box(px, 0.28, pz, 0.11, 11.72, 0.11, 'bronze', ang);
  }

  // ---- 7. Classical Entablature, Modillion Cornice, 571 Triangular Pediment & 573 Segmental Pediment ----
  // Architrave & frieze (y = 11.96..12.42) + projecting stepped crown cornice (y = 12.42..12.94) in stone
  {
    const [cx, cz] = pt(len / 2, 0.22);
    box(cx, 11.96, cz, len + 0.10, 0.46, 0.48, 'stone', ang);
    const [cx2, cz2] = pt(len / 2, 0.34);
    box(cx2, 12.42, cz2, len + 0.22, 0.26, 0.72, 'stone', ang);
    const [cx3, cz3] = pt(len / 2, 0.40);
    box(cx3, 12.68, cz3, len + 0.30, 0.26, 0.84, 'stone', ang);
  }
  // Classical modillion brackets + fine dentil course under the cornice overhang
  const modCount = 44;
  for (let m = 0; m < modCount; m++) {
    const mu = 0.25 + (m / (modCount - 1)) * (len - 0.50);
    const [mx, mz] = pt(mu, 0.56);
    box(mx, 12.22, mz, 0.14, 0.20, 0.20, 'stone', ang);
  }
  const dentCount = 88;
  for (let d = 0; d < dentCount; d++) {
    const du = 0.20 + (d / (dentCount - 1)) * (len - 0.40);
    const [dx2, dz2] = pt(du, 0.50);
    box(dx2, 12.04, dz2, 0.08, 0.12, 0.10, 'stone', ang);
  }

  // Herengracht 571 grand triangular classical pediment (spanning bays 1-3, u = 2.6..10.8 m, y = 12.94..14.90 m)
  {
    const pedW = 8.20;
    const pedH = 1.92;
    const pedU = bayU(2); // centered on bay 2 (6.7275 m)
    const pedShape = new T.Shape([
      new T.Vector2(-pedW / 2, 0),
      new T.Vector2(pedW / 2, 0),
      new T.Vector2(0, pedH),
    ]);
    const pg = new T.ExtrudeGeometry(pedShape, {depth: 0.46, bevelEnabled: false});
    pg.translate(0, 0, -0.23);
    pg.rotateY(ang);
    const [px, pz] = pt(pedU, 0.16);
    pg.translate(px, 12.94, pz);
    add(pg, 'stone');

    // Bold projecting raking cornice mouldings along both pediment slopes
    const slopeLen = Math.hypot(pedW / 2 + 0.18, pedH + 0.08);
    const slopeAng = Math.atan2(pedH, pedW / 2);
    for (const side of [-1, 1]) {
      const g = new T.BoxGeometry(slopeLen, 0.24, 0.36);
      g.rotateZ(-side * slopeAng);
      g.rotateY(ang);
      const [rx, rz] = pt(pedU + side * (pedW / 4), 0.38);
      g.translate(rx, 12.94 + pedH / 2 + 0.06, rz);
      add(g, 'stone');
    }
    // Carved oval relief medallion in the center of the 571 pediment tympanum
    const med = new T.Shape();
    med.absellipse(0, 0, 0.72, 0.48, 0, Math.PI * 2, false, 0);
    const mg = new T.ExtrudeGeometry(med, {depth: 0.12, bevelEnabled: false, curveSegments: 20});
    mg.translate(0, 0, -0.06);
    mg.rotateY(ang);
    const [mx, mz] = pt(pedU, 0.43);
    mg.translate(mx, 13.68, mz);
    add(mg, 'stone');
  }

  // Herengracht 573 curved segmental roof pediment + moulded architrave + carved central finial (u = risU)
  {
    const pedShape = new T.Shape();
    pedShape.absarc(0, 0, 1.98, 0, Math.PI, false);
    pedShape.closePath();
    const pg = new T.ExtrudeGeometry(pedShape, {depth: 0.48, bevelEnabled: false, curveSegments: 20});
    pg.scale(1.0, 0.56, 1.0);
    pg.translate(0, 0, -0.24);
    pg.rotateY(ang);
    const [px, pz] = pt(risU, 0.18);
    pg.translate(px, 12.94, pz);
    add(pg, 'stone');

    // Outer arched crown moulding ring on the segmental pediment
    const ringShape = new T.Shape();
    ringShape.absarc(0, 0, 2.20, 0, Math.PI, false);
    ringShape.absarc(0, 0, 1.90, Math.PI, 0, true);
    ringShape.closePath();
    const rg = new T.ExtrudeGeometry(ringShape, {depth: 0.30, bevelEnabled: false, curveSegments: 20});
    rg.scale(1.0, 0.58, 1.0);
    rg.translate(0, 0, -0.15);
    rg.rotateY(ang);
    const [rx, rz] = pt(risU, 0.38);
    rg.translate(rx, 12.94, rz);
    add(rg, 'stone');

    // Carved central crest/shell finial & flanking scroll blocks
    const [fx, fz] = pt(risU, 0.32);
    box(fx, 14.12, fz, 0.56, 0.42, 0.32, 'stone', ang);
    box(fx, 14.54, fz, 0.36, 0.46, 0.26, 'stone', ang);
    for (const side of [-1, 1]) {
      const [vx, vz] = pt(risU + side * 2.08, 0.30);
      box(vx, 12.94, vz, 0.30, 0.42, 0.30, 'stone', ang);
    }
  }

  // ---- 8. Watertight Hipped Pantile Roof & Three Party-Wall Brick Chimneys ----
  {
    const roofLen = len + 0.14;
    const roofDepth = 18.72;
    const prof = new T.Shape([
      new T.Vector2(-roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2 - 3.6, 3.30),
      new T.Vector2(-roofDepth / 2 + 3.6, 3.30),
    ]);
    const g = new T.ExtrudeGeometry(prof, {depth: roofLen, bevelEnabled: false});
    g.translate(0, 0, -roofLen / 2);
    g.rotateY(ang + Math.PI / 2);
    const [rx, rz] = pt(len / 2 + 0.015, -roofDepth / 2 + 0.12);
    g.translate(rx, EAVE, rz);
    add(g, 'slate');
  }

  // Three brick chimneys along the party walls (midline between 571 & 573, plus east & west party walls)
  for (const [cu, cOut, cH] of [
    [0.52, -1.65, 16.45],
    [len / 2, -1.35, 16.85],
    [len - 0.52, -1.55, 16.55],
  ] as [number, number, number][]) {
    const baseY = 14.0;
    const [cx, cz] = pt(cu, cOut);
    box(cx, baseY, cz, 0.92, cH - baseY, 1.15, 'brick', ang);
    box(cx, cH, cz, 1.06, 0.16, 1.28, 'stone', ang);
    for (const po of [-0.26, 0.26]) {
      const [px, pz] = pt(cu, cOut + po);
      box(px, cH + 0.16, pz, 0.22, 0.26, 0.22, 'bronze', ang);
    }
  }
}
