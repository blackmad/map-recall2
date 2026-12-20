import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archOpeningWall, archOutline, springing, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];

/**
 * Bloemgrachtkerk (Bloemgracht 98, 1880, Willem II Neo-Gothic, Rijksmonument 518325).
 * Native east/south metres from BAG pand 0363100012168159 (scripts/landmarks/bloemgrachtkerk-footprints.json).
 *
 * South front (w02-160, facing Bloemgracht, 11.34 m wide):
 *   Measured from Gemeente Amsterdam panoramas recording_2025-07-03_08-35-58_00675 (2025-07-03) and
 *   b_20241216_0911_Track09_Sphere_00057 (2024, CC BY 4.0):
 *   - Symmetric 3-bay red-brick gable facade divided by 4 two-stage plastered stone pilasters with recessed lower panels,
 *     horizontal weathering bands, moulded cornice caps and 4 tall stone pinnacles (outer to 13.35 m, inner to 17.25 m).
 *   - Ground floor: white-plastered classical columned pedimented portico with recessed double oak doors and trefoil
 *     fanlight, flanked by two round-arched side doors with white frames, oak leaves and 5-bar Gothic fanlights.
 *   - Upper facade: monumental round-arched central window with brick archivolt, stone sill and white 6-spoke rosette
 *     tracery over sunlit leaded glass, flanked by two tall round-arched 2-light Gothic windows.
 *   - Gable: stepped brick corbel-table arcades (boogfries) on both side slopes beneath stone coping, central gable
 *     blind arcade with twin stone colonnettes and 3+3 stepped niches, and flat apex stone pedestal.
 *
 * Party walls (bloemgrachtkerk-spec.json):
 *   - East (70 deg, 24.0 m) against BAG 0363100012571976 (10.01 m) and BAG 0363100012169912 (10.39 m).
 *   - West (250 deg, 24.3 m) against BAG 0363100012168158 (15.44 m, Bloemgracht 100/102).
 *
 * North rear gable (w01-341, 11.50 m wide, facing interior courtyard behind Nieuwe Leliestraat 109):
 *   Inferred in the same red-brick and stone system: pitched gable matching 3DBAG ridge (15.80 m), corner pilasters,
 *   cut-in round-arched windows with white frames/mullions and sills, and a central arched rear service door.
 */
export function buildBloemgrachtkerk(_w: number, _d: number, b: BuildingTools) {
  const {add} = b;

  // Exact BAG facadeRing corners from bloemgrachtkerk-footprints.json (native x east, z south, y up from groundNAP 0.479 m)
  const SW: V2 = [-2.58, 15.117];
  const SE: V2 = [8.087, 11.268];
  const SE2: V2 = [8.159, 11.002];
  const NE: V2 = [0.193, -11.66];
  const NW: V2 = [-10.647, -7.832];

  // ---- Wall-frame mesh helpers ----
  type Frame = {o: V2; t: V2; n: V2; len: number};
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => {
    let a = tris.get(c);
    if (!a) { a = []; tris.set(c, a); }
    a.push(...v);
  };
  const W3 = (f: Frame, t: number, y: number, o: number): [number, number, number] => [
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

  /** Extruded 2D shape in wall-local (t, y), spanning [out - sink, out + d]. */
  const relief = (f: Frame, s: T.Shape, d: number, c: Colour, out = 0, sink = 0.04) => {
    const g = new T.ExtrudeGeometry(s, {depth: d + sink, bevelEnabled: false, curveSegments: 10}).translate(0, 0, -sink);
    add(place(g, f, 0, 0, out), c);
  };

  /**
   * Emit a closed watertight solid wall from archOpeningWall:
   * the front face + reveals + backs are closed behind by a backing plane at o = -backDepth
   * stitched to every open boundary edge of the front face.
   */
  const solidArchWall = (
    f: Frame,
    y0: number,
    y1: number,
    cuts: ArchOpening[],
    faceCol: Colour,
    revealCols: Colour[],
    backCols: Colour[],
    backDepth = 0.56,
  ) => {
    const w = archOpeningWall(f.len, y0, y1, cuts);
    const allTris: Tri[] = [...w.face];
    for (const t of w.face) triF(f, t, faceCol);
    w.reveals.forEach((ts, k) => ts.forEach(t => { triF(f, t, revealCols[k]); allTris.push(t); }));
    w.backs.forEach((ts, k) => ts.forEach(t => { triF(f, t, backCols[k]); allTris.push(t); }));

    // Find directed outer-perimeter boundary edges of w.face (both endpoints on the SAME outer rectangle side)
    const sameOuterEdge = (a: [number, number, number], c: [number, number, number]) =>
      Math.abs(a[2]) < 1e-4 && Math.abs(c[2]) < 1e-4 && (
        (a[0] <= 1e-4 && c[0] <= 1e-4) ||
        (a[0] >= f.len - 1e-4 && c[0] >= f.len - 1e-4) ||
        (a[1] <= y0 + 1e-4 && c[1] <= y0 + 1e-4) ||
        (a[1] >= y1 - 1e-4 && c[1] >= y1 - 1e-4)
      );
    const key = (p: [number, number, number]) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
    const edgeSet = new Map<string, [[number, number, number], [number, number, number]]>();
    for (const t of w.face) {
      for (let i = 0; i < 3; i++) {
        const a = t.pts[i], c = t.pts[(i + 1) % 3];
        const rk = `${key(c)}|${key(a)}`;
        if (edgeSet.has(rk)) edgeSet.delete(rk);
        else edgeSet.set(`${key(a)}|${key(c)}`, [a, c]);
      }
    }
    const ctr: [number, number, number] = [f.len / 2, (y0 + y1) / 2, -backDepth];
    for (const [a, c] of edgeSet.values()) {
      if (!sameOuterEdge(a, c)) continue;
      const aB: [number, number, number] = [a[0], a[1], -backDepth];
      const cB: [number, number, number] = [c[0], c[1], -backDepth];
      push(faceCol, ...W3(f, c[0], c[1], c[2]), ...W3(f, a[0], a[1], a[2]), ...W3(f, aB[0], aB[1], aB[2]));
      push(faceCol, ...W3(f, c[0], c[1], c[2]), ...W3(f, aB[0], aB[1], aB[2]), ...W3(f, cB[0], cB[1], cB[2]));
      push(faceCol, ...W3(f, ctr[0], ctr[1], ctr[2]), ...W3(f, aB[0], aB[1], aB[2]), ...W3(f, cB[0], cB[1], cB[2]));
    }
  };

  /** Emit a closed solid slab from a 3D quad extruded along `offset` (direction of thickness). */
  const solidQuad = (p0: T.Vector3, p1: T.Vector3, p2: T.Vector3, p3: T.Vector3, offset: T.Vector3, c: Colour) => {
    const q0 = p0.clone().add(offset);
    const q1 = p1.clone().add(offset);
    const q2 = p2.clone().add(offset);
    const q3 = p3.clone().add(offset);
    const out = new T.Vector3().subVectors(p1, p0).cross(new T.Vector3().subVectors(p2, p0));
    const emitQ = (a: T.Vector3, b_: T.Vector3, cc: T.Vector3, d_: T.Vector3, dir: T.Vector3) => {
      const n = new T.Vector3().subVectors(b_, a).cross(new T.Vector3().subVectors(cc, a));
      if (n.dot(dir) >= 0) {
        push(c, a.x, a.y, a.z, b_.x, b_.y, b_.z, cc.x, cc.y, cc.z);
        push(c, a.x, a.y, a.z, cc.x, cc.y, cc.z, d_.x, d_.y, d_.z);
      } else {
        push(c, a.x, a.y, a.z, cc.x, cc.y, cc.z, b_.x, b_.y, b_.z);
        push(c, a.x, a.y, a.z, d_.x, d_.y, d_.z, cc.x, cc.y, cc.z);
      }
    };
    const outDir = out.dot(offset) <= 0 ? out : out.clone().negate();
    const inDir = outDir.clone().negate();
    emitQ(p0, p1, p2, p3, outDir);
    emitQ(q0, q3, q2, q1, inDir);
    const ringP = [p0, p1, p2, p3];
    const ringQ = [q0, q1, q2, q3];
    const cen = new T.Vector3().add(p0).add(p1).add(p2).add(p3).multiplyScalar(0.25);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mid = new T.Vector3().addVectors(ringP[i], ringP[j]).multiplyScalar(0.5);
      const sideDir = new T.Vector3().subVectors(mid, cen);
      emitQ(ringP[i], ringP[j], ringQ[j], ringQ[i], sideDir);
    }
  };

  /**
   * Round-arch band (archivolt / surround) between inner cut (optionally inset/outset by `innerPad`)
   * and outer band width `bw`. Positive `innerPad` keeps the inner curve outside an archOpeningWall reveal
   * so there is zero coplanar overlap with the reveal soffit.
   */
  const archBand = (
    f: Frame,
    cut: ArchOpening,
    bw: number,
    d: number,
    c: Colour,
    out = 0,
    sink = 0.09,
    fullJambs = false,
    innerPad = 0.025,
  ) => {
    const inner = archOutline({
      ...cut,
      t0: cut.t0 - innerPad,
      t1: cut.t1 + innerPad,
      y0: fullJambs ? cut.y0 : springing(cut) - 0.06,
      y1: cut.y1 + innerPad,
    });
    const outer = archOutline({
      ...cut,
      t0: cut.t0 - innerPad - bw,
      t1: cut.t1 + innerPad + bw,
      y0: fullJambs ? cut.y0 : springing(cut) - 0.06,
      y1: cut.y1 + innerPad + bw,
    });
    const pts: T.Vector2[] = fullJambs
      ? [outer[1], ...outer.slice(2), outer[0], inner[0], ...inner.slice(2).reverse(), inner[1]].map(p => new T.Vector2(p[0], p[1]))
      : [...outer.slice(2), ...inner.slice(2).reverse()].map(p => new T.Vector2(p[0], p[1]));
    relief(f, new T.Shape(pts), d, c, out, sink);
  };

  /** Helper for a circular ring in wall-local (t, y) (e.g. rosette / oculus tracery). */
  const ringShape = (cx: number, cy: number, rOuter: number, rInner: number): T.Shape => {
    const s = new T.Shape();
    s.absarc(cx, cy, rOuter, 0, Math.PI * 2, false);
    const h = new T.Path();
    h.absarc(cx, cy, rInner, 0, Math.PI * 2, true);
    s.holes.push(h);
    return s;
  };

  /** Add a bar between two (t, y) points in wall-local coordinates at normal offset `out`, depth `d`. */
  const bar2D = (f: Frame, t0: number, y0: number, t1: number, y1: number, thick: number, d: number, c: Colour, out: number) => {
    const dx = t1 - t0, dy = y1 - y0, L = Math.hypot(dx, dy);
    if (L < 1e-4) return;
    const g = new T.BoxGeometry(L, thick, d);
    g.rotateZ(Math.atan2(dy, dx));
    add(place(g, f, (t0 + t1) / 2, (y0 + y1) / 2, out), c);
  };

  // ===================================================================================================================
  // 1. SOUTH FRONT FACADE (w02-160, Bloemgracht 98, SW -> SE)
  // ===================================================================================================================
  const F = makeFrame(SW, SE);
  const Lf = F.len; // 11.340 m
  const tc = Lf / 2; // 5.670 m

  // Key vertical datums (measured from rectified w02-160.jpg @ 50 px/m + 3DBAG ridge 15.87 m)
  const EAVE_FRONT = 10.45;
  const CENTRAL_BAND_Y = 13.50;
  const GABLE_PEAK_Y = 16.05;
  const ROOF_EAVE = 9.85;
  const ROOF_RIDGE = 15.80;

  // Pilaster centres (outer pilasters inset 0.04 m from ends so never coplanar with party walls)
  const tOutL = 0.35, tOutR = Lf - 0.35;
  const tInL = 3.05, tInR = Lf - 3.05;
  const tSideL = (tOutL + tInL) / 2; // 1.70 m
  const tSideR = (tOutR + tInR) / 2; // 9.64 m

  const subFrame = (f: Frame, tStart: number, tEnd: number): Frame => ({
    o: [f.o[0] + f.t[0] * tStart, f.o[1] + f.t[1] * tStart],
    t: f.t,
    n: f.n,
    len: tEnd - tStart,
  });

  // 1a. Left side bay wall (t = 0.0 .. tInL - 0.05) — watertight solid
  const FL = subFrame(F, 0, tInL - 0.05);
  const lLocal = tSideL;
  const leftDoor: ArchOpening = {t0: lLocal - 0.66, t1: lLocal + 0.66, y0: 0.14, y1: 3.66, depth: 0.38, arch: 0.5, segments: 8};
  const leftWin: ArchOpening = {t0: lLocal - 0.66, t1: lLocal + 0.66, y0: 4.95, y1: 9.35, depth: 0.36, arch: 0.5, segments: 8};
  solidArchWall(FL, 0, EAVE_FRONT, [leftDoor, leftWin], 'brick', ['brick', 'brick'], ['bronze', 'glass'], 0.56);

  // 1b. Right side bay wall (t = tInR + 0.05 .. Lf) — watertight solid
  const FR = subFrame(F, tInR + 0.05, Lf);
  const rLocal = tSideR - (tInR + 0.05);
  const rightDoor: ArchOpening = {t0: rLocal - 0.66, t1: rLocal + 0.66, y0: 0.14, y1: 3.66, depth: 0.38, arch: 0.5, segments: 8};
  const rightWin: ArchOpening = {t0: rLocal - 0.66, t1: rLocal + 0.66, y0: 4.95, y1: 9.35, depth: 0.36, arch: 0.5, segments: 8};
  solidArchWall(FR, 0, EAVE_FRONT, [rightDoor, rightWin], 'brick', ['brick', 'brick'], ['bronze', 'glass'], 0.56);

  // 1c. Central bay wall (t = tInL + 0.05 .. tInR - 0.05, height 0 .. CENTRAL_BAND_Y) — watertight solid
  const FC = subFrame(F, tInL + 0.05, tInR - 0.05);
  const cMid = FC.len / 2;
  const mainDoor: ArchOpening = {t0: cMid - 1.02, t1: cMid + 1.02, y0: 0.14, y1: 3.86, depth: 0.44, arch: 0.5, segments: 10};
  const mainWin: ArchOpening = {t0: cMid - 1.43, t1: cMid + 1.43, y0: 5.52, y1: 12.35, depth: 0.38, arch: 0.5, segments: 10};
  solidArchWall(FC, 0, CENTRAL_BAND_Y, [mainDoor, mainWin], 'brick', ['brick', 'brick'], ['bronze', 'glass'], 0.58);
  flush();

  // 1d. Front gable triangular brick spandrels as closed extruded solids (zero overlap with walls below)
  const gableY = (t: number) => GABLE_PEAK_Y - Math.abs(t - tc) * ((GABLE_PEAK_Y - EAVE_FRONT) / (tc - tOutL));
  relief(F, new T.Shape([
    new T.Vector2(0.06, EAVE_FRONT + 0.01),
    new T.Vector2(tInL - 0.06, EAVE_FRONT + 0.01),
    new T.Vector2(tInL - 0.06, gableY(tInL - 0.06)),
  ]), 0.0, 'brick', 0.0, 0.48);
  relief(F, new T.Shape([
    new T.Vector2(tInR + 0.06, EAVE_FRONT + 0.01),
    new T.Vector2(Lf - 0.06, EAVE_FRONT + 0.01),
    new T.Vector2(tInR + 0.06, gableY(tInR + 0.06)),
  ]), 0.0, 'brick', 0.0, 0.48);
  relief(F, new T.Shape([
    new T.Vector2(tInL + 0.06, CENTRAL_BAND_Y + 0.01),
    new T.Vector2(tInR - 0.06, CENTRAL_BAND_Y + 0.01),
    new T.Vector2(tc, GABLE_PEAK_Y),
  ]), 0.0, 'brick', 0.0, 0.48);

  // ---- Stone base plinth along front wall (split cleanly between pilasters & doors) ----
  const plinthSegs: [number, number][] = [
    [0.70, tSideL - 0.69],
    [tSideL + 0.69, tInL - 0.44],
    [tInL + 0.44, tc - 1.44],
    [tc + 1.44, tInR - 0.44],
    [tInR + 0.44, tSideR - 0.69],
    [tSideR + 0.69, Lf - 0.70],
  ];
  for (const [a, c] of plinthSegs) {
    slab(F, (a + c) / 2, 0, c - a, 0.56, 0.09, 'stone', 0);
  }

  // ---- Four Plastered Stone Pilasters + Pinnacles (clean non-overlapping blocks, 0 z-fight) ----
  const buildPilaster = (tPos: number, w: number, proj: number, bandY: number, capY: number, pinTopY: number) => {
    // Base plinth
    slab(F, tPos, 0, w + 0.10, 0.62, proj + 0.09, 'stone', 0);
    // Lower shaft: recessed core + two flanking vertical panel piers (deep 0.10 m reveal, zero stone/stone coplanar!)
    const lowerH = bandY - 0.62;
    const coreW = w * 0.54;
    const pierW = (w - coreW) / 2;
    slab(F, tPos, 0.62, coreW, lowerH, proj - 0.10, 'stone', 0);
    slab(F, tPos - (coreW + pierW) / 2, 0.62, pierW, lowerH, proj, 'stone', 0);
    slab(F, tPos + (coreW + pierW) / 2, 0.62, pierW, lowerH, proj, 'stone', 0);
    // Mid-height weathered stone offset band
    slab(F, tPos, bandY, w + 0.12, 0.24, proj + 0.10, 'stone', 0);
    // Upper shaft
    slab(F, tPos, bandY + 0.24, w, capY - (bandY + 0.24), proj, 'stone', 0);
    // Moulded cornice cap (2-step)
    slab(F, tPos, capY, w + 0.10, 0.16, proj + 0.09, 'stone', 0);
    slab(F, tPos, capY + 0.16, w + 0.18, 0.18, proj + 0.16, 'stone', 0);
    // Pinnacle shaft + cornice + 4-sided pyramidal spirelet
    const pinBaseY = capY + 0.34;
    const spireH = (pinTopY - pinBaseY) * 0.44;
    const shaftH = (pinTopY - pinBaseY) - spireH - 0.14;
    const pw = w * 0.72;
    const pinOut = proj * 0.35;
    slab(F, tPos, pinBaseY - 0.04, pw, shaftH + 0.04, pw, 'stone', pinOut - pw / 2, 0);
    slab(F, tPos, pinBaseY + shaftH, pw + 0.12, 0.14, pw + 0.12, 'stone', pinOut - (pw + 0.12) / 2, 0);
    const spire = new T.ConeGeometry(pw * 0.66, spireH, 4);
    spire.rotateY(Math.PI / 4);
    add(place(spire, F, tPos, pinBaseY + shaftH + 0.12 + spireH / 2, pinOut), 'stone');
  };

  buildPilaster(tOutL, 0.62, 0.24, 4.78, 10.42, 13.35);
  buildPilaster(tOutR, 0.62, 0.24, 4.78, 10.42, 13.35);
  buildPilaster(tInL, 0.76, 0.28, 5.10, 14.05, 17.25);
  buildPilaster(tInR, 0.76, 0.28, 5.10, 14.05, 17.25);

  // ---- Central Classical White-Plastered Portico & Double Doors ----
  {
    const colSpan = 1.38;
    const colOut = 0.28;
    const impostY = 3.22;
    for (const s of [-1, 1]) {
      const ct = tc + s * colSpan;
      slab(F, ct, 0.0, 0.34, 0.44, 0.44, 'stone', 0.0);
      slab(F, ct, 0.44, 0.28, 0.14, 0.38, 'white', 0.0);
      const col = new T.CylinderGeometry(0.11, 0.125, 2.32, 14);
      add(place(col, F, ct, 0.56 + 1.16, colOut), 'white');
      const cap = new T.CylinderGeometry(0.17, 0.11, 0.22, 14);
      add(place(cap, F, ct, 2.86 + 0.11, colOut), 'white');
      slab(F, ct, 3.06, 0.38, 0.16, 0.46, 'white', 0.0);
    }
    // White-plastered portico jamb piers (y = 0.14..impostY, cleanly clear of brick reveal by 4.5 cm)
    for (const s of [-1, 1]) {
      const innerEdge = tc + s * (1.02 + 0.045);
      const outerEdge = tc + s * (colSpan - 0.04);
      const wPier = Math.abs(outerEdge - innerEdge);
      slab(F, (innerEdge + outerEdge) / 2, 0.14, wPier, impostY - 0.14, 0.26, 'white', 0.0, 0.09);
    }
    // Unified white-plastered pediment + spandrels springing directly from column imposts (y = 3.22)
    // and enclosing the round arch extrados cleanly with zero red-brick gap
    const pedPeakY = 4.96, pedHalfW = 1.56;
    const archR = 1.02 + 0.045;
    const archCy = springing(mainDoor); // 2.84 m
    const startAng = Math.asin(Math.max(-1, Math.min(1, (impostY - archCy) / archR)));
    const pedPts: T.Vector2[] = [
      new T.Vector2(tc + pedHalfW, impostY),
      new T.Vector2(tc, pedPeakY),
      new T.Vector2(tc - pedHalfW, impostY),
    ];
    const nArc = 16;
    for (let i = 0; i <= nArc; i++) {
      const ang = (Math.PI - startAng) - (i / nArc) * (Math.PI - 2 * startAng);
      pedPts.push(new T.Vector2(tc + archR * Math.cos(ang), archCy + archR * Math.sin(ang)));
    }
    relief(F, new T.Shape(pedPts), 0.34, 'white', 0.0, 0.09);
    // Moulded white archivolts projecting 6 cm proud of the spandrel around the round arch
    archBand(FC, mainDoor, 0.16, 0.39, 'white', 0.0, 0.09, false, 0.045);
    // Sloping stone pediment coping + horizontal stone impost returns atop the columns
    bar2D(F, tc - pedHalfW - 0.14, impostY - 0.04, tc + 0.05, pedPeakY + 0.08, 0.16, 0.50, 'stone', 0.18);
    bar2D(F, tc + pedHalfW + 0.14, impostY - 0.04, tc - 0.05, pedPeakY + 0.08, 0.16, 0.50, 'stone', 0.18);
    slab(F, tc - pedHalfW + 0.08, impostY - 0.12, 0.44, 0.14, 0.50, 'stone', 0.0);
    slab(F, tc + pedHalfW - 0.08, impostY - 0.12, 0.44, 0.14, 0.50, 'stone', 0.0);

    // Double oak door vertical stile + wrought-iron strap hinges (attached to oak back at -0.44)
    slab(F, tc, 0.14, 0.08, 2.74, 0.08, 'dark', -0.44, 0.02);
    for (const s of [-1, 1]) {
      for (const hy of [0.95, 2.25]) {
        slab(F, tc + s * 0.62, hy, 0.64, 0.07, 0.07, 'dark', -0.44, 0.02);
      }
    }
    // White transom bar + Gothic trefoil/oculus fanlight (> 9 cm in front of -0.44 back so 0 z-fight-near)
    const transY = 2.86;
    slab(FC, cMid, transY, mainDoor.t1 - mainDoor.t0 + 0.04, 0.12, 0.22, 'white', -0.44, 0.02);
    const fanPts = archOutline({...mainDoor, y0: transY + 0.10});
    const fanShape = new T.Shape();
    fanShape.moveTo(fanPts[0][0], transY + 0.10);
    for (let i = 1; i < fanPts.length; i++) fanShape.lineTo(fanPts[i][0], fanPts[i][1]);
    relief(FC, fanShape, 0.12, 'glass', -0.44, 0.02);
    // Central oculus ring + spokes attached to glass at -0.32
    relief(FC, ringShape(cMid, 3.45, 0.26, 0.19), 0.12, 'white', -0.33, 0.02);
    bar2D(FC, cMid - 0.62, transY + 0.08, cMid - 0.20, 3.36, 0.07, 0.12, 'white', -0.27);
    bar2D(FC, cMid + 0.62, transY + 0.08, cMid + 0.20, 3.36, 0.07, 0.12, 'white', -0.27);
    bar2D(FC, cMid, transY + 0.08, cMid, 3.24, 0.07, 0.12, 'white', -0.27);
  }

  // ---- Flanking Arched Side Doors (left & right) ----
  const dressSideDoor = (f: Frame, cut: ArchOpening) => {
    const mid = (cut.t0 + cut.t1) / 2;
    archBand(f, cut, 0.20, 0.09, 'brick', 0.0, 0.09, false, 0.045);
    // Crisp white wooden arched door surround at front of opening (matches w02-160.jpg)
    archBand(f, {...cut, t0: cut.t0 + 0.14, t1: cut.t1 - 0.14, y1: cut.y1 - 0.14}, 0.14, 0.22, 'white', -0.18, 0.0, true, 0.0);
    const transY = 2.74;
    slab(f, mid, transY, cut.t1 - cut.t0 - 0.06, 0.10, 0.20, 'white', -0.37, 0.0);
    // Glazed arched fanlight solid (> 9 cm thick from -0.37 back)
    const fanPts = archOutline({...cut, t0: cut.t0 + 0.12, t1: cut.t1 - 0.12, y0: transY + 0.08, y1: cut.y1 - 0.12});
    const fanShape = new T.Shape();
    fanShape.moveTo(fanPts[0][0], transY + 0.08);
    for (let i = 1; i < fanPts.length; i++) fanShape.lineTo(fanPts[i][0], fanPts[i][1]);
    relief(f, fanShape, 0.11, 'glass', -0.37, 0.0);
    for (let k = -2; k <= 2; k++) {
      const bt = mid + k * 0.19;
      const topY = cut.y1 - 0.14 - Math.abs(k) * 0.08;
      bar2D(f, bt, transY + 0.06, bt, topY, 0.045, 0.12, 'white', -0.24);
    }
    for (const hy of [0.95, 2.20]) {
      slab(f, mid, hy, 0.72, 0.06, 0.07, 'dark', -0.37, 0.0);
    }
  };
  dressSideDoor(FL, leftDoor);
  dressSideDoor(FR, rightDoor);

  // ---- Monumental Central Rosette Window ----
  {
    slab(FC, cMid, mainWin.y0 - 0.18, mainWin.t1 - mainWin.t0 + 0.36, 0.18, 0.22, 'stone', 0.0, 0.0);
    archBand(FC, mainWin, 0.26, 0.10, 'brick', 0.0, 0.09, false, 0.03);
    // Outer recessed white frame (strictly inside reveal, anchored at -0.37)
    const fr = {...mainWin, t0: mainWin.t0 + 0.11, t1: mainWin.t1 - 0.11, y0: mainWin.y0 + 0.08, y1: mainWin.y1 - 0.11};
    archBand(FC, fr, 0.09, 0.15, 'white', -0.37, 0.0, true, 0.0);
    slab(FC, cMid, mainWin.y0 + 0.01, mainWin.t1 - mainWin.t0 - 0.04, 0.08, 0.15, 'white', -0.37, 0.0);
    // Mullion & 2 transoms
    const ys = springing(mainWin);
    slab(FC, cMid, mainWin.y0 + 0.08, 0.10, ys - mainWin.y0 - 0.22, 0.14, 'white', -0.37, 0.0);
    for (const ty of [7.35, 9.15]) {
      slab(FC, cMid, ty, mainWin.t1 - mainWin.t0 - 0.08, 0.10, 0.14, 'white', -0.37, 0.0);
    }
    for (const dt of [-0.68, 0.68]) {
      slab(FC, cMid + dt, mainWin.y0 + 0.08, 0.05, 9.16 - mainWin.y0 - 0.08, 0.12, 'white', -0.37, 0.0);
    }
    // Two pointed sub-arches + iconic 6-spoke circular rosette
    const subSpan = (fr.t1 - fr.t0) / 2;
    for (const s of [-1, 1]) {
      const sc = cMid + s * subSpan / 2;
      const subCut: ArchOpening = {t0: sc - subSpan / 2 + 0.03, t1: sc + subSpan / 2 - 0.03, y0: 9.85, y1: 10.86, depth: 0.1, arch: 0.72, segments: 6};
      archBand(FC, subCut, 0.07, 0.13, 'white', -0.37, 0.0, false, 0.0);
    }
    const roseY = 11.46, rOut = 0.62, rIn = 0.51;
    relief(FC, ringShape(cMid, roseY, rOut, rIn), 0.13, 'white', -0.37, 0.0);
    relief(FC, ringShape(cMid, roseY, 0.16, 0.08), 0.13, 'white', -0.37, 0.0);
    for (let k = 0; k < 6; k++) {
      const ang = (k * Math.PI) / 3 + Math.PI / 6;
      bar2D(
        FC,
        cMid + 0.10 * Math.cos(ang),
        roseY + 0.10 * Math.sin(ang),
        cMid + (rIn + 0.03) * Math.cos(ang),
        roseY + (rIn + 0.03) * Math.sin(ang),
        0.065,
        0.13,
        'white',
        -0.305,
      );
    }
  }

  // ---- Flanking Tall Arched Gothic Windows (left & right) ----
  const dressSideWindow = (f: Frame, cut: ArchOpening) => {
    const mid = (cut.t0 + cut.t1) / 2;
    slab(f, mid, cut.y0 - 0.16, cut.t1 - cut.t0 + 0.30, 0.16, 0.20, 'stone', 0.0, 0.0);
    archBand(f, cut, 0.18, 0.09, 'brick', 0.0, 0.09, false, 0.03);
    const fr = {...cut, t0: cut.t0 + 0.09, t1: cut.t1 - 0.09, y0: cut.y0 + 0.07, y1: cut.y1 - 0.09};
    archBand(f, fr, 0.075, 0.14, 'white', -0.35, 0.0, true, 0.0);
    slab(f, mid, cut.y0 + 0.01, cut.t1 - cut.t0 - 0.04, 0.07, 0.14, 'white', -0.35, 0.0);
    slab(f, mid, cut.y0 + 0.07, 0.075, 8.65 - cut.y0 - 0.07, 0.12, 'white', -0.35, 0.0);
    for (const ty of [6.32, 7.62]) {
      slab(f, mid, ty, cut.t1 - cut.t0 - 0.08, 0.075, 0.12, 'white', -0.35, 0.0);
    }
    const subSpan = (fr.t1 - fr.t0) / 2;
    for (const s of [-1, 1]) {
      const sc = mid + s * subSpan / 2;
      const subCut: ArchOpening = {t0: sc - subSpan / 2 + 0.03, t1: sc + subSpan / 2 - 0.03, y0: 8.20, y1: 8.76, depth: 0.08, arch: 0.72, segments: 5};
      archBand(f, subCut, 0.055, 0.11, 'white', -0.35, 0.0, false, 0.0);
    }
    relief(f, ringShape(mid, 8.98, 0.18, 0.12), 0.11, 'white', -0.35, 0.0);
  };
  dressSideWindow(FL, leftWin);
  dressSideWindow(FR, rightWin);

  // ---- Gable Coping, Stepped Brick Corbel-Table Arcades (Boogfries), and Central Gable Blind Arcade ----
  bar2D(F, tOutL + 0.15, gableY(tOutL + 0.15), tInL - 0.20, gableY(tInL - 0.20), 0.22, 0.56, 'stone', -0.14);
  bar2D(F, tOutR - 0.15, gableY(tOutR - 0.15), tInR + 0.20, gableY(tInR + 0.20), 0.22, 0.56, 'stone', -0.14);
  bar2D(F, tInL + 0.22, gableY(tInL + 0.22), tc + 0.04, GABLE_PEAK_Y + 0.04, 0.24, 0.58, 'stone', -0.14);
  bar2D(F, tInR - 0.22, gableY(tInR - 0.22), tc - 0.04, GABLE_PEAK_Y + 0.04, 0.24, 0.58, 'stone', -0.14);

  // Flat-topped stone finial pedestal at gable apex
  slab(F, tc, GABLE_PEAK_Y - 0.12, 0.74, 0.64, 0.56, 'stone', -0.44, 0);
  slab(F, tc, GABLE_PEAK_Y + 0.52, 0.86, 0.14, 0.64, 'stone', -0.48, 0);

  // Linked stepped brick corbel-table blind arches (7 per side slope) with pale grey stone corbel drops
  for (const side of [-1, 1]) {
    const nArch = 7;
    const tStart = side < 0 ? tOutL + 0.38 : tOutR - 0.38;
    const tEnd = side < 0 ? tInL - 0.40 : tInR + 0.40;
    const step = (tEnd - tStart) / nArch;
    const halfSpan = Math.abs(step) * 0.46;
    for (let k = 0; k < nArch; k++) {
      const tPos = tStart + (k + 0.5) * step;
      const topY = gableY(tPos) - 0.20;
      const corbelCut: ArchOpening = {t0: tPos - halfSpan, t1: tPos + halfSpan, y0: topY - 0.38, y1: topY, depth: 0.08, arch: 0.5, segments: 5};
      archBand(F, corbelCut, 0.08, 0.11, 'brick', 0.0, 0.04, true, 0.0);
      // Pale grey stone corbel drop at each linked arch pier so the boogfries reads crisply from across the canal
      const pierT = tStart + k * step;
      const pierY = gableY(pierT) - 0.62;
      slab(F, pierT, pierY, 0.12, 0.18, 0.14, 'stone', 0.0, 0.04);
    }
    const lastPierY = gableY(tEnd) - 0.62;
    slab(F, tEnd, lastPierY, 0.12, 0.18, 0.14, 'stone', 0.0, 0.04);
  }

  // Central gable horizontal stone cornice band
  slab(F, tc, CENTRAL_BAND_Y - 0.08, tInR - tInL - 0.82, 0.22, 0.22, 'stone', 0.0);

  // Central gable twin stone colonnettes + bridging central stone arch + 3+3 stepped blind arched brick niches
  const colBot = CENTRAL_BAND_Y + 0.14;
  const colTop = gableY(tc + 0.44) - 0.24;
  for (const s of [-1, 1]) {
    const ct = tc + s * 0.44;
    const colH = colTop - colBot;
    const col = new T.CylinderGeometry(0.085, 0.09, colH, 10);
    add(place(col, F, ct, colBot + colH / 2, 0.12), 'stone');
    slab(F, ct, colBot, 0.24, 0.14, 0.22, 'stone', 0.0);
    slab(F, ct, colTop - 0.14, 0.24, 0.14, 0.22, 'stone', 0.0);
    for (let k = 0; k < 3; k++) {
      const nt = tc + s * (0.86 + k * 0.44);
      const nTop = gableY(nt) - 0.24;
      const nCut: ArchOpening = {t0: nt - 0.14, t1: nt + 0.14, y0: colBot + 0.04, y1: nTop, depth: 0.08, arch: 0.5, segments: 5};
      archBand(F, nCut, 0.07, 0.10, 'brick', 0.0, 0.04, true);
    }
  }
  // Central round stone arch bridging the twin colonnettes under the gable apex
  const centerBridge: ArchOpening = {
    t0: tc - 0.44,
    t1: tc + 0.44,
    y0: colTop - 0.20,
    y1: colTop + 0.24,
    depth: 0.10,
    arch: 0.5,
    segments: 8,
  };
  archBand(F, centerBridge, 0.11, 0.16, 'stone', 0.0, 0.04, false, 0.0);

  // ===================================================================================================================
  // 2. NORTH REAR GABLE WALL (w01-341, inferred, NE -> NW) — watertight solid, inset 0.05 m from party walls
  // ===================================================================================================================
  const Rfull = makeFrame(NE, NW);
  const R = subFrame(Rfull, 0.05, Rfull.len - 0.05);
  const Lr = R.len;
  const rMid = Lr / 2;

  const rearOpenings: ArchOpening[] = [
    {t0: rMid - 3.20 - 0.66, t1: rMid - 3.20 + 0.66, y0: 1.15, y1: 3.65, depth: 0.34, arch: 0.5, segments: 6},
    {t0: rMid - 0.68, t1: rMid + 0.68, y0: 0.12, y1: 3.30, depth: 0.38, arch: 0.5, segments: 6},
    {t0: rMid + 3.20 - 0.66, t1: rMid + 3.20 + 0.66, y0: 1.15, y1: 3.65, depth: 0.34, arch: 0.5, segments: 6},
    {t0: rMid - 3.20 - 0.66, t1: rMid - 3.20 + 0.66, y0: 4.95, y1: 9.05, depth: 0.34, arch: 0.5, segments: 6},
    {t0: rMid - 0.80, t1: rMid + 0.80, y0: 4.95, y1: 9.25, depth: 0.34, arch: 0.5, segments: 8},
    {t0: rMid + 3.20 - 0.66, t1: rMid + 3.20 + 0.66, y0: 4.95, y1: 9.05, depth: 0.34, arch: 0.5, segments: 6},
  ];
  solidArchWall(
    R,
    0,
    ROOF_EAVE,
    rearOpenings,
    'brick',
    ['brick', 'brick', 'brick', 'brick', 'brick', 'brick'],
    ['glass', 'bronze', 'glass', 'glass', 'glass', 'glass'],
    0.54,
  );
  flush();

  // Rear triangular gable as closed solid prism (zero overlap with wall below)
  relief(R, new T.Shape([
    new T.Vector2(0.06, ROOF_EAVE + 0.01),
    new T.Vector2(Lr - 0.06, ROOF_EAVE + 0.01),
    new T.Vector2(rMid, ROOF_RIDGE),
  ]), 0.0, 'brick', 0.0, 0.48);

  // Rear architectural dressings (inset 0.06 m from ends so never coplanar with east/west party walls!)
  slab(R, rMid, 0, Lr - 1.36, 0.52, 0.09, 'stone', 0);
  slab(R, rMid, 4.60, Lr - 1.36, 0.20, 0.11, 'stone', 0);
  slab(R, 0.36, 0, 0.58, ROOF_EAVE + 0.12, 0.16, 'stone', 0);
  slab(R, Lr - 0.36, 0, 0.58, ROOF_EAVE + 0.12, 0.16, 'stone', 0);
  bar2D(R, 0.06, ROOF_EAVE, rMid + 0.05, ROOF_RIDGE + 0.05, 0.20, 0.44, 'stone', -0.14);
  bar2D(R, Lr - 0.06, ROOF_EAVE, rMid - 0.05, ROOF_RIDGE + 0.05, 0.20, 0.44, 'stone', -0.14);

  rearOpenings.forEach((cut, idx) => {
    const mid = (cut.t0 + cut.t1) / 2;
    archBand(R, cut, 0.15, 0.09, 'brick', 0.0, 0.09, false, 0.03);
    const fr = {...cut, t0: cut.t0 + 0.09, t1: cut.t1 - 0.09, y0: cut.y0 + 0.07, y1: cut.y1 - 0.09};
    archBand(R, fr, 0.07, 0.13, 'white', -cut.depth + 0.01, 0.0, true, 0.0);
    if (idx === 1) {
      slab(R, mid, 2.45, cut.t1 - cut.t0 - 0.04, 0.09, 0.13, 'white', -cut.depth + 0.01, 0.0);
    } else {
      slab(R, mid, cut.y0 - 0.14, cut.t1 - cut.t0 + 0.24, 0.14, 0.16, 'stone', 0.0, 0.0);
      slab(R, mid, cut.y0 + 0.01, cut.t1 - cut.t0 - 0.04, 0.07, 0.13, 'white', -cut.depth + 0.01, 0.0);
      slab(R, mid, cut.y0 + 0.06, 0.065, springing(cut) - cut.y0 - 0.06, 0.11, 'white', -cut.depth + 0.01, 0.0);
      const midY = (cut.y0 + springing(cut)) / 2;
      slab(R, mid, midY, cut.t1 - cut.t0 - 0.08, 0.065, 0.11, 'white', -cut.depth + 0.01, 0.0);
    }
  });

  // ===================================================================================================================
  // 3. EAST & WEST PARTY WALLS + STEEP PITCHED SLATE ROOF (all closed solid slabs, 0 open loops, 0 z-fight)
  // ===================================================================================================================
  // East party wall (SE2 -> NE, meets front/rear wall backs seamlessly with zero corner sliver)
  const E = makeFrame(SE2, NE);
  slab(E, E.len / 2, 0, E.len - 1.10, ROOF_EAVE, 0.0, 'brick', 0, 0.38);
  // West party wall (NW -> SW, meets front/rear wall backs seamlessly with zero corner sliver)
  const W = makeFrame(NW, SW);
  slab(W, W.len / 2, 0, W.len - 1.10, ROOF_EAVE, 0.0, 'brick', 0, 0.38);

  // Main pitched roof slopes as closed 0.34 m thick solid slabs (recessed behind front/rear gables, above party walls)
  const fBack = (t: number, y: number) => new T.Vector3(...W3(F, t, y, -0.52));
  const rp3 = (t: number, y: number, o = 0) => new T.Vector3(...W3(R, t, y, o));
  const ridgeFront = fBack(tc, ROOF_RIDGE);
  const ridgeRear = rp3(rMid, ROOF_RIDGE, -0.50);
  const eaveSW = fBack(0.04, ROOF_EAVE + 0.02);
  const eaveSE = fBack(Lf - 0.04, ROOF_EAVE + 0.02);
  const eaveNW = rp3(Lr - 0.04, ROOF_EAVE + 0.02, -0.50);
  const eaveNE = rp3(0.04, ROOF_EAVE + 0.02, -0.50);

  solidQuad(eaveNW, eaveSW, ridgeFront, ridgeRear, new T.Vector3(0, -0.34, 0), 'slate');
  solidQuad(eaveSE, eaveNE, ridgeRear, ridgeFront, new T.Vector3(0, -0.34, 0), 'slate');

  // Ridge cap beam seated firmly into roof ridge (zero detached parts)
  {
    const delta = new T.Vector3().subVectors(ridgeRear, ridgeFront);
    const len = delta.length();
    const g = new T.BoxGeometry(0.30, 0.32, len);
    const mid = new T.Vector3().addVectors(ridgeFront, ridgeRear).multiplyScalar(0.5);
    const yaw = Math.atan2(delta.x, delta.z);
    add(g, 'stone', mid.x, mid.y + 0.02, mid.z, yaw);
  }
  flush();
}
