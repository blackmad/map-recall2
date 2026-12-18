import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './astoria-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';
import {Acc} from './tier-kit';
import {bar, buildBlocks, type Face, type Op} from './block-massing-kit';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Gebouw Astoria (Keizersgracht 174–176 / Leliegracht, 1904–1905, H.H. Baanders & Gerrit van Arkel).
 * Native east/south metres from BAG pand 0363100012172425 (astoria-footprints.json).
 */
export function buildAstoria(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  // Street corner C = (15.919, -4.782), SW end = (4.315, 15.0), NW end = (-6.452, -17.693)
  const C: [number, number] = [15.919, -4.782];
  const SW: [number, number] = [4.315, 15.0];
  const NW: [number, number] = [-6.452, -17.693];

  // Keizersgracht axis (uK: 0 at corner -> 22.93 at SW)
  const dkX = SW[0] - C[0], dkZ = SW[1] - C[1], LK = Math.hypot(dkX, dkZ);
  const uKx = dkX / LK, uKz = dkZ / LK;
  const nKx = uKz, nKz = -uKx; // outward SE
  const angleK = Math.atan2(nKx, nKz);

  // Leliegracht axis (uL: 0 at corner -> 25.83 at NW)
  const dlX = NW[0] - C[0], dlZ = NW[1] - C[1], LL = Math.hypot(dlX, dlZ);
  const uLx = dlX / LL, uLz = dlZ / LL;
  const nLx = -uLz, nLz = uLx; // outward NE
  const angleL = Math.atan2(nLx, nLz);

  const ptK = (u: number, out = 0): [number, number] => [C[0] + uKx * u + nKx * out, C[1] + uKz * u + nKz * out];
  const ptL = (u: number, out = 0): [number, number] => [C[0] + uLx * u + nLx * out, C[1] + uLz * u + nLz * out];
  const ptST = (s: number, t: number): [number, number] => [C[0] + uKx * s + uLx * t, C[1] + uKz * s + uLz * t];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  /** Push a triangle guaranteed to face upward (normal.y >= 0) or outward from a reference centre. */
  function pushOutwardTri(
    v: number[],
    a: [number, number, number],
    c: [number, number, number],
    e: [number, number, number],
    refCenter?: [number, number, number]
  ) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2];
    const vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    let flip = false;
    if (refCenter) {
      const mx = (a[0] + c[0] + e[0]) / 3 - refCenter[0];
      const my = (a[1] + c[1] + e[1]) / 3 - refCenter[1];
      const mz = (a[2] + c[2] + e[2]) / 3 - refCenter[2];
      flip = nx * mx + ny * my + nz * mz < 0;
    } else {
      flip = ny < 0;
    }
    if (flip) v.push(...a, ...e, ...c);
    else v.push(...a, ...c, ...e);
  }

  // ---- 1. Exact BAG footprint shell ----
  // Full BAG ring for ground bluestone plinth (0..4.0 m) + low rear annex (4.0..5.2 m)
  // The plinth storey is one block-massing-kit block: the street fronts carry their own doors and windows (below), the
  // rear annex's courtyard walls (ring[9..17], inferred: no panorama reaches the courtyard) get windows and a door cut
  // with reveals (lane lowpoly-modern facade pass)
  // (the plinth storey and the main body are walled at the end of this builder, once every window is known: SHELL)
  const cut: {pt: (u: number, out?: number) => [number, number]; u: number; y: number; w: number; h: number}[] = [];

  // Main tall building volume (4.0..24.0 m) — exact street fronts + rear wings, excluding the 5.2m low rear annex
  const mainRing: [number, number][] = [
    ...ring.slice(0, 10),
    [-7.206, 1.895],
    [-3.632, 3.933],
    [-6.444, 8.863],
    ...ring.slice(18),
  ];
  const mainShape = makeShape(mainRing);

  // Separate low rear annex polygon (ring[9..17]) so its 4.0..5.2m wall never overlaps mainRing's 4.0..24.0m wall!
  const annexRing: [number, number][] = [
    ring[9], ring[10], ring[11], ring[12], ring[13], ring[14], ring[15], ring[16], ring[17],
    [-3.632, 3.933], [-7.206, 1.895],
  ];
  const annexShape = makeShape(annexRing);
  add(openTopPrism(annexShape, 4.0, 5.2), 'stone');
  add(upwardRoofPlane(annexShape, 5.2), 'slate');

  // Main body from 4.0 to 24.0 m (no overlap with annex!)

  // ---- 2. Wall-mounted opening & ornament helpers (strict >= 6 cm separation, zero z-fighting!) ----
  function wallBox(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    u: number,
    y: number,
    w: number,
    h: number,
    proud: number,
    c: Colour,
    embed = 0.10
  ) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptFn(u, midOut);
    box(x, y, z, w, h, depth, c, ang);
  }

  /** Multi-light Jugendstil window with >= 8 cm wall clearance and >= 7 cm mullion clearance over glass. */
  function jugendWindow(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    u: number,
    y: number,
    w: number,
    h: number,
    lights: number,
    opts?: {arched?: boolean; transom?: boolean; grille?: boolean; frameCol?: Colour; mullionCol?: Colour; baseOut?: number}
  ) {
    const arched = opts?.arched ?? false;
    const transom = opts?.transom ?? true;
    const frameCol = opts?.frameCol ?? 'frame';
    const mullionCol = opts?.mullionCol ?? 'white';
    const o = opts?.baseOut ?? 0;

    // Glass pane recessed slightly inside outer frame so glass and frame never share coplanar edges!
    const fw = 0.11;
    // on the wall plane the window is cut into the shell (glass at the back of a 0.25 m reveal, SHELL below); a window
    // set on a portal or dormer (baseOut > 0) keeps its glass pane
    if (o === 0) cut.push({pt: ptFn, u, y, w, h});
    else wallBox(ptFn, ang, u, y + fw * 0.5, w - fw, h - fw, o + 0.10, 'glass', 0.10 - o);

    // Outer frame border: +0.18m proud (8 cm proud of glass, embedded into wall -> zero coplanar!)
    wallBox(ptFn, ang, u - w / 2 + fw / 2, y, fw, h, o + 0.18, frameCol, 0.08 - o);
    wallBox(ptFn, ang, u + w / 2 - fw / 2, y, fw, h, o + 0.18, frameCol, 0.08 - o);
    wallBox(ptFn, ang, u, y, w - fw * 2 - 0.04, fw, o + 0.18, frameCol, 0.08 - o);
    wallBox(ptFn, ang, u, y + h - fw, w - fw * 2 - 0.04, fw, o + 0.18, frameCol, 0.08 - o);

    // Vertical mullions: +0.18m proud, stopped 0.02 m clear of top/bottom frame bars
    for (let i = 1; i < lights; i++) {
      const mu = u - w / 2 + (w * i) / lights;
      wallBox(ptFn, ang, mu, y + fw + 0.02, 0.12, h - fw * 2 - 0.04, o + 0.18, mullionCol, 0.08 - o);
    }

    // Horizontal transom at ~68% height: +0.18m proud, placed in non-overlapping segments between mullions
    if (transom && h >= 1.8) {
      const ty = y + h * 0.68;
      for (let i = 0; i < lights; i++) {
        const segW = w / lights - (i === 0 ? fw : 0.06) - (i === lights - 1 ? fw : 0.06) - 0.04;
        const segL = u - w / 2 + (w * i) / lights + (i === 0 ? fw : 0.06) + 0.02;
        if (segW > 0.08) {
          wallBox(ptFn, ang, segL + segW / 2, ty, segW, 0.12, o + 0.18, mullionCol, 0.08 - o);
        }
      }
    }

    // Projecting stone sill (+0.26m proud, below window bottom y)
    wallBox(ptFn, ang, u, y - 0.18, w + 0.30, 0.18, o + 0.26, 'stone', 0.06 - o);

    // Lintel or segmental stone arch (+0.26m proud, above window top y + h)
    if (arched) {
      const archH = Math.min(0.45, w * 0.16);
      const s = new T.Shape();
      const hw = w / 2 + 0.15;
      s.moveTo(-hw, 0);
      s.lineTo(hw, 0);
      s.lineTo(hw, 0.16);
      s.quadraticCurveTo(0, 0.16 + archH * 1.4, -hw, 0.16);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, {depth: 0.28, bevelEnabled: false, curveSegments: 8});
      const [ax, az] = ptFn(u, o - 0.02);
      add(g, 'stone', ax, y + h, az, ang);
    } else {
      wallBox(ptFn, ang, u, y + h, w + 0.26, 0.20, o + 0.26, 'stone', 0.06 - o);
    }
  }

  /** Bowed 5-faceted bay window (erker) spanning 2 storeys (y0..y1) with wrought-iron balcony on top. */
  function buildBowedErker(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    uCenter: number,
    width: number,
    depth: number,
    y0: number,
    y1: number
  ) {
    const hw = width / 2;
    const nSeg = 5;
    const pts2: [number, number][] = [[-hw, -0.25]];
    for (let i = 0; i <= nSeg; i++) {
      const th = Math.PI - (Math.PI * i) / nSeg;
      pts2.push([Math.cos(th) * hw, Math.sin(th) * depth]);
    }
    pts2.push([hw, -0.25]);

    // NOTE: openTopPrism rotates Shape(x, y) by +PI/2 around X -> (x, 0, +y)!
    // So Vector2(p[0], +p[1]) projects OUTWARD along local +Z!
    const erkerShape = new T.Shape(pts2.map(p => new T.Vector2(p[0], p[1])));
    const [cx, cz] = ptFn(uCenter, 0);

    // Corbel base under erker (y0 - 0.55 .. y0)
    const corbelShape = new T.Shape(pts2.map(p => new T.Vector2(p[0] * 0.88, p[1] * 0.82)));
    add(openTopPrism(corbelShape, y0 - 0.55, y0), 'concrete', cx, 0, cz, ang);

    // Main erker sandstone shell (y0 .. y1)
    add(openTopPrism(erkerShape, y0, y1), 'stone', cx, 0, cz, ang);

    // Balcony slab cap on top (y1 .. y1 + 0.24)
    const slabShape = new T.Shape(pts2.map(p => new T.Vector2(p[0] * 1.06, p[1] * 1.10)));
    add(openTopPrism(slabShape, y1, y1 + 0.24), 'stone', cx, 0, cz, ang);
    add(upwardRoofPlane(slabShape, y1 + 0.24), 'stone', cx, 0, cz, ang);

    // Mid-height stone belt course between 1st and 2nd erker floors
    const yMid = (y0 + y1) / 2;
    add(openTopPrism(slabShape, yMid - 0.24, yMid + 0.18), 'stone', cx, 0, cz, ang);

    // Glazed facets on the 3 front-facing segments of the bow, for both storeys
    const floors: [number, number][] = [
      [y0 + 0.55, yMid - 0.42],
      [yMid + 0.42, y1 - 0.35],
    ];
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    const toW = (lx: number, lz: number): [number, number] => [cx + lx * cosA + lz * sinA, cz - lx * sinA + lz * cosA];

    for (let seg = 1; seg <= nSeg - 2; seg++) {
      const a = pts2[seg + 1], q = pts2[seg + 2];
      const mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2;
      const segDx = q[0] - a[0], segDz = q[1] - a[1], segLen = Math.hypot(segDx, segDz);
      // Outward normal of segment (a->q) for upper-half arc going left-to-right: (-segDz, +segDx) if segDx>0?
      // Check: a=(-1, 0.5), q=(0, 1.0) -> segDx=+1, segDz=+0.5 -> outward is (-0.5, +1) = (-segDz, +segDx)!
      const lnx = -segDz / segLen, lnz = segDx / segLen;
      const faceAng = Math.atan2(lnx * cosA + lnz * sinA, -lnx * sinA + lnz * cosA);

      for (const [fy0, fy1] of floors) {
        const fh = fy1 - fy0;
        const fw = segLen * 0.76;
        // Center glass box directly on the facet surface (depth 0.18 -> back -0.09 inside erker, front +0.09 proud!)
        const [gx, gz] = toW(mx, mz);
        box(gx, fy0, gz, fw, fh, 0.18, 'glass', faceAng);
        // Horizontal white transom bar (+0.16 proud, 7 cm proud of glass)
        const [tx, tz] = toW(mx + lnx * 0.12, mz + lnz * 0.12);
        box(tx, fy0 + fh * 0.65, tz, fw, 0.11, 0.08, 'white', faceAng);
      }
    }

    // Wrought-iron balcony railing on top of the erker (y1 + 0.24 .. y1 + 1.20) using 'dark' (ironwork)
    const railY = y1 + 0.24;
    for (let i = 1; i <= nSeg; i++) {
      const a = pts2[i], q = pts2[i + 1];
      const mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2;
      const segLen = Math.hypot(q[0] - a[0], q[1] - a[1]);
      const lnx = -(q[1] - a[1]) / segLen, lnz = (q[0] - a[0]) / segLen;
      const faceAng = Math.atan2(lnx * cosA + lnz * sinA, -lnx * sinA + lnz * cosA);
      const [rx, rz] = toW(mx * 1.02, mz * 1.04);
      box(rx, railY + 0.88, rz, segLen * 1.04, 0.08, 0.08, 'dark', faceAng);
      box(rx, railY + 0.08, rz, segLen * 1.04, 0.06, 0.06, 'dark', faceAng);
      const nBars = Math.max(2, Math.round(segLen / 0.38));
      for (let k = 0; k <= nBars; k++) {
        const f = k / nBars;
        const [bx, bz] = toW((a[0] + (q[0] - a[0]) * f) * 1.02, (a[1] + (q[1] - a[1]) * f) * 1.04);
        box(bx, railY + 0.08, bz, 0.05, 0.82, 0.05, 'dark', faceAng);
      }
    }
  }

  /** Arched allegorical tile mosaic panel (4 non-overlapping border bars + flat colour blocks, zero z-fighting). */
  function buildMosaicPanel(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    u: number,
    y: number,
    w: number,
    h: number
  ) {
    const bw = 0.24;
    // Left, right, bottom stone surround bars (+0.24m proud)
    wallBox(ptFn, ang, u - w / 2 - bw / 2, y, bw, h, 0.24, 'stone', 0.08);
    wallBox(ptFn, ang, u + w / 2 + bw / 2, y, bw, h, 0.24, 'stone', 0.08);
    wallBox(ptFn, ang, u, y - 0.22, w + bw * 2, 0.22, 0.26, 'stone', 0.08);
    // Arched stone top hood (above y + h)
    const s = new T.Shape();
    const hw = w / 2 + bw;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, 0.20);
    s.quadraticCurveTo(0, 0.92, -hw, 0.20);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth: 0.28, bevelEnabled: false, curveSegments: 10});
    const [ax, az] = ptFn(u, -0.02);
    add(g, 'stone', ax, y + h, az, ang);
    // Non-overlapping mosaic background tiles (+0.10m proud, embedded -0.08m into wall)
    wallBox(ptFn, ang, u, y + h * 0.42, w, h * 0.58, 0.10, 'blue', 0.08);
    wallBox(ptFn, ang, u, y, w, h * 0.42, 0.10, 'green', 0.08);
    // Allegorical figure accents (+0.18m proud, 8 cm proud of mosaic background -> zero z-fight!)
    wallBox(ptFn, ang, u, y + h * 0.12, w * 0.30, h * 0.66, 0.18, 'ochre', 0.02);
    wallBox(ptFn, ang, u - w * 0.26, y + h * 0.18, w * 0.16, h * 0.42, 0.18, 'gold', 0.02);
  }

  /** Curved Jugendstil clock gable with twin obelisk finials and circular white clock dial. */
  function buildClockGable(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    uCenter: number,
    width: number,
    yBase: number,
    height: number
  ) {
    const hw = width / 2;
    const s = new T.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, height * 0.38);
    s.bezierCurveTo(hw * 0.85, height * 0.82, hw * 0.42, height, 0, height);
    s.bezierCurveTo(-hw * 0.42, height, -hw * 0.85, height * 0.82, -hw, height * 0.38);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth: 0.72, bevelEnabled: false, curveSegments: 12});
    const [gx, gz] = ptFn(uCenter, -0.56);
    add(g, 'stone', gx, yBase, gz, ang);

    // Twin stone obelisk finials flanking the gable (outside hw so no overlap with gable)
    for (const side of [-1, 1]) {
      const [fx, fz] = ptFn(uCenter + side * (hw + 0.18), -0.18);
      box(fx, yBase, fz, 0.50, height * 0.72, 0.50, 'stone', ang);
      const spire = new T.ConeGeometry(0.28, 1.35, 4);
      spire.rotateY(Math.PI / 4);
      add(spire, 'stone', fx, yBase + height * 0.72 + 0.67, fz, ang);
    }

    // Circular white clock dial + dark rim + hands (each layer >= 8 cm proud of previous!)
    const clockY = yBase + height * 0.54;
    const r = 0.82;
    const [cx, cz] = ptFn(uCenter, 0.24);
    const rim = new T.CylinderGeometry(r + 0.12, r + 0.12, 0.18, 20);
    rim.rotateX(Math.PI / 2);
    add(rim, 'dark', cx, clockY, cz, ang);
    const [dx, dz] = ptFn(uCenter, 0.35);
    const dial = new T.CylinderGeometry(r, r, 0.10, 20);
    dial.rotateX(Math.PI / 2);
    add(dial, 'white', dx, clockY, dz, ang);
    const [hx, hz] = ptFn(uCenter, 0.45);
    const h1 = new T.BoxGeometry(0.08, r * 0.60, 0.05);
    h1.translate(0, r * 0.22, 0);
    h1.rotateZ(0.65);
    add(h1, 'dark', hx, clockY, hz, ang);
    const h2 = new T.BoxGeometry(0.07, r * 0.80, 0.05);
    h2.translate(0, r * 0.32, 0);
    h2.rotateZ(-0.55);
    add(h2, 'dark', hx, clockY, hz, ang);
  }

  // ---- 3. CORNER TOWER (8.6 x 8.0 m at C, y = 24..28 m + curved slate roof 28..35.1 m + EHLB cresting) ----
  const towerPts: [number, number][] = [
    ptST(0, 0),
    ptST(8.6, 0),
    ptST(8.6, 8.0),
    ptST(0, 8.0),
  ];
  const towerShape = makeShape(towerPts);
  add(openTopPrism(towerShape, 24.0, 28.0), 'stone');
  add(upwardRoofPlane(towerShape, 28.0), 'slate');

  // Steep ogee/pyramidal dark-slate corner tower roof (y = 28.0 .. 35.1 m) with outward/upward winding
  const tc = ptST(4.3, 4.0);
  const roofCenter: [number, number, number] = [tc[0], 29.0, tc[1]];
  const roofTiers: [number, number, number][] = [
    [28.0, 8.3, 7.7],
    [30.5, 6.8, 6.3],
    [32.8, 4.4, 4.0],
    [35.1, 1.8, 1.6],
  ];
  const roofPos: number[] = [];
  const tBoxCorners = (wS: number, wT: number, y: number): [number, number, number][] => {
    const hs = wS / 2, ht = wT / 2;
    const c0 = ptST(4.3 - hs, 4.0 - ht);
    const c1 = ptST(4.3 + hs, 4.0 - ht);
    const c2 = ptST(4.3 + hs, 4.0 + ht);
    const c3 = ptST(4.3 - hs, 4.0 + ht);
    return [
      [c0[0], y, c0[1]],
      [c1[0], y, c1[1]],
      [c2[0], y, c2[1]],
      [c3[0], y, c3[1]],
    ];
  };
  for (let i = 0; i < roofTiers.length - 1; i++) {
    const lo = tBoxCorners(roofTiers[i][1], roofTiers[i][2], roofTiers[i][0]);
    const hi = tBoxCorners(roofTiers[i + 1][1], roofTiers[i + 1][2], roofTiers[i + 1][0]);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      pushOutwardTri(roofPos, lo[k], lo[n], hi[n], roofCenter);
      pushOutwardTri(roofPos, lo[k], hi[n], hi[k], roofCenter);
    }
  }
  const topC = tBoxCorners(1.8, 1.6, 35.1);
  pushOutwardTri(roofPos, topC[0], topC[1], topC[2]);
  pushOutwardTri(roofPos, topC[0], topC[2], topC[3]);
  const towerRoofGeo = new T.BufferGeometry();
  towerRoofGeo.setAttribute('position', new T.Float32BufferAttribute(roofPos, 3));
  towerRoofGeo.computeVertexNormals();
  add(towerRoofGeo, 'slate');

  // Openwork wrought-iron "E.H.L.B." roof crown cresting at y = 35.1 .. 37.2 m ('dark', not 'frame')
  box(tc[0], 35.1, tc[1], 2.4, 0.14, 0.12, 'dark', angleK);
  box(tc[0], 36.7, tc[1], 2.4, 0.14, 0.12, 'dark', angleK);
  for (const off of [-1.1, -0.55, 0, 0.55, 1.1]) {
    const p = ptST(4.3 + off, 4.0);
    box(p[0], 35.1, p[1], 0.08, 1.75 + (Math.abs(off) > 0.9 ? 0.5 : 0), 0.08, 'dark', angleK);
  }

  // Twin clock gables on SE (Keizersgracht) and NE (Leliegracht) faces of the corner tower
  buildClockGable(ptK, angleK, 4.3, 6.8, 26.2, 5.2);
  buildClockGable(ptL, angleL, 4.0, 6.6, 26.2, 5.2);

  // ---- 4. STEEP SLATE WING ROOFS (guaranteed upward normals!) ----
  function pitchedWingRoof(s0: number, s1: number, t0: number, t1: number, yEave: number, yRidge: number, ridgeAlongS: boolean) {
    const p00 = ptST(s0, t0), p10 = ptST(s1, t0), p11 = ptST(s1, t1), p01 = ptST(s0, t1);
    const v: number[] = [];
    const A: [number, number, number] = [p00[0], yEave, p00[1]];
    const B: [number, number, number] = [p10[0], yEave, p10[1]];
    const Cc: [number, number, number] = [p11[0], yEave, p11[1]];
    const D: [number, number, number] = [p01[0], yEave, p01[1]];
    if (ridgeAlongS) {
      const tm = (t0 + t1) / 2;
      const r0p = ptST(s0 + 1.5, tm), r1p = ptST(s1 - 1.5, tm);
      const R0: [number, number, number] = [r0p[0], yRidge, r0p[1]];
      const R1: [number, number, number] = [r1p[0], yRidge, r1p[1]];
      pushOutwardTri(v, A, B, R1); pushOutwardTri(v, A, R1, R0);
      pushOutwardTri(v, B, Cc, R1);
      pushOutwardTri(v, Cc, D, R0); pushOutwardTri(v, Cc, R0, R1);
      pushOutwardTri(v, D, A, R0);
      // Wrought-iron ridge cresting ('dark')
      const rmid = ptST((s0 + s1) / 2, tm);
      const rlen = Math.max(2, s1 - s0 - 3.2);
      box(rmid[0], yRidge + 1.15, rmid[1], rlen, 0.08, 0.08, 'dark', angleK);
      box(rmid[0], yRidge + 0.35, rmid[1], rlen, 0.06, 0.06, 'dark', angleK);
      for (let u = s0 + 1.8; u <= s1 - 1.8; u += 1.4) {
        const pp = ptST(u, tm);
        box(pp[0], yRidge, pp[1], 0.06, 1.35, 0.06, 'dark', angleK);
      }
    } else {
      const sm = (s0 + s1) / 2;
      const r0p = ptST(sm, t0 + 1.5), r1p = ptST(sm, t1 - 1.5);
      const R0: [number, number, number] = [r0p[0], yRidge, r0p[1]];
      const R1: [number, number, number] = [r1p[0], yRidge, r1p[1]];
      pushOutwardTri(v, A, B, R0);
      pushOutwardTri(v, B, Cc, R1); pushOutwardTri(v, B, R1, R0);
      pushOutwardTri(v, Cc, D, R1);
      pushOutwardTri(v, D, A, R0); pushOutwardTri(v, D, R0, R1);
      const rmid = ptST(sm, (t0 + t1) / 2);
      const rlen = Math.max(2, t1 - t0 - 3.2);
      box(rmid[0], yRidge + 1.15, rmid[1], rlen, 0.08, 0.08, 'dark', angleL);
      box(rmid[0], yRidge + 0.35, rmid[1], rlen, 0.06, 0.06, 'dark', angleL);
      for (let u = t0 + 1.8; u <= t1 - 1.8; u += 1.4) {
        const pp = ptST(sm, u);
        box(pp[0], yRidge, pp[1], 0.06, 1.35, 0.06, 'dark', angleL);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    add(g, 'slate');
  }
  // Start Keizersgracht wing roof at t0 = 0.8 (behind wall-dormer) and Leliegracht wing roof at s0 = 0.8
  pitchedWingRoof(8.6, 22.6, 0.8, 10.6, 24.0, 27.9, true);
  pitchedWingRoof(0.8, 11.4, 8.0, 25.4, 24.0, 27.9, false);

  // ---- 5. KEIZERSGRACHT FACADE (w01-120, u = 0 at corner -> 22.93 at SW) ----
  // Horizontal sandstone belt courses (+0.16m proud, cleanly above/below openings & portal)
  for (const y of [8.25, 11.95, 15.65, 19.35, 23.65]) {
    wallBox(ptK, angleK, LK / 2, y, LK - 0.2, 0.22, 0.14, 'stone', 0.08);
  }

  // 5a. Corner bay (u = 0..8.6 m)
  jugendWindow(ptK, angleK, 4.3, 0.65, 2.4, 2.75, 2, {transom: true, frameCol: 'dark'});
  buildBowedErker(ptK, angleK, 4.3, 4.5, 1.05, 4.1, 11.8);
  jugendWindow(ptK, angleK, 4.3, 12.25, 3.8, 3.0, 3, {arched: true});
  jugendWindow(ptK, angleK, 4.3, 16.05, 4.4, 2.95, 4, {transom: true});
  buildMosaicPanel(ptK, angleK, 4.3, 20.1, 4.3, 3.6);

  // 5b. Centre-left entrance bay (u = 9.0..15.6 m):
  // Dark bluestone rusticated two-storey portal surround (y = 0..8.15 m, +0.18m proud)
  wallBox(ptK, angleK, 12.3, 0, 5.6, 8.15, 0.18, 'concrete', 0.10);
  // Arched dark double entrance doors (+0.28m proud -> 10 cm proud of portal!)
  wallBox(ptK, angleK, 12.3, 0.05, 2.8, 3.25, 0.28, 'dark', 0.04);
  wallBox(ptK, angleK, 12.3, 2.35, 2.5, 0.75, 0.36, 'glass', 0.02);
  // Central door mullion (+0.43m proud)
  wallBox(ptK, angleK, 12.3, 0.05, 0.14, 3.25, 0.43, 'frame', 0.02);
  // Flanking narrow sidelights & wall lanterns
  for (const side of [-1, 1]) {
    wallBox(ptK, angleK, 12.3 + side * 2.15, 0.6, 0.55, 2.3, 0.28, 'dark', 0.04);
    wallBox(ptK, angleK, 12.3 + side * 2.15, 3.3, 0.26, 0.42, 0.44, 'gold', 0.02);
  }
  // Gilded "ASTORIA" lettering above entrance arch (y = 3.55 m, +0.30m proud)
  const [signX, signZ] = ptK(12.3, 0.30);
  b.sign('ASTORIA', signX, 3.55, signZ, 0.09, 'gold', 2.4, angleK);

  // 1st-floor 3-light arched window inside bluestone portal (baseOut = 0.18 -> glass at +0.28, mullions at +0.36)
  jugendWindow(ptK, angleK, 12.3, 4.45, 3.2, 3.0, 3, {arched: true, baseOut: 0.18});

  // Paired tall windows on 2nd, 3rd, 4th, 5th floors (u = 10.9, 13.7)
  for (const wu of [10.9, 13.7]) {
    jugendWindow(ptK, angleK, wu, 8.75, 1.85, 2.80, 1, {transom: true});
    jugendWindow(ptK, angleK, wu, 12.45, 1.85, 2.80, 1, {transom: true});
    jugendWindow(ptK, angleK, wu, 16.25, 1.85, 2.80, 1, {transom: true});
    jugendWindow(ptK, angleK, wu, 20.10, 1.85, 2.95, 1, {arched: true});
  }

  // Projecting 3-light stone wall-dormer gable on Keizersgracht roof (u = 12.3, y = 24.0..27.4 m, cleanly above 24.0 m eaves)
  const [wdX, wdZ] = ptK(12.3, -0.48);
  box(wdX, 24.0, wdZ, 4.2, 3.4, 1.2, 'stone', angleK);
  box(wdX, 27.4, wdZ, 4.5, 0.28, 1.45, 'stone', angleK);
  jugendWindow(ptK, angleK, 12.3, 24.3, 3.1, 2.5, 3, {transom: true, baseOut: 0.12});

  // 5c. Left (SW) bay (u = 16.2..22.4 m): 3-light stacked windows + 2-light 5th floor + curved attic gablet
  jugendWindow(ptK, angleK, 19.3, 0.65, 4.4, 2.75, 3, {transom: false});
  jugendWindow(ptK, angleK, 19.3, 4.45, 4.4, 3.40, 3, {transom: true});
  jugendWindow(ptK, angleK, 19.3, 8.75, 4.4, 2.80, 3, {transom: true});
  jugendWindow(ptK, angleK, 19.3, 12.45, 4.4, 2.80, 3, {transom: true});
  jugendWindow(ptK, angleK, 19.3, 16.25, 4.4, 2.80, 3, {transom: true});
  jugendWindow(ptK, angleK, 19.3, 20.10, 3.1, 2.95, 2, {arched: true});
  const [lgX, lgZ] = ptK(19.3, -0.35);
  box(lgX, 24.0, lgZ, 5.2, 1.8, 0.70, 'stone', angleK);
  const [lpX, lpZ] = ptK(22.1, -0.25);
  box(lpX, 24.0, lpZ, 0.45, 2.6, 0.45, 'stone', angleK);

  // ---- 6. LELIEGRACHT FACADE (w02-30 + w05-30, u = 0 at corner -> 25.83 at NW) ----
  for (const y of [8.25, 11.95, 15.65, 19.35, 23.65]) {
    wallBox(ptL, angleL, LL / 2, y, LL - 0.2, 0.22, 0.14, 'stone', 0.08);
  }

  // 6a. Corner tower Leliegracht face (u = 0..7.6 m)
  jugendWindow(ptL, angleL, 3.8, 0.65, 2.6, 2.75, 2, {transom: true, frameCol: 'dark'});
  buildBowedErker(ptL, angleL, 3.8, 4.3, 1.0, 4.1, 11.8);
  jugendWindow(ptL, angleL, 3.8, 12.25, 3.7, 3.0, 3, {transom: true});
  jugendWindow(ptL, angleL, 3.8, 16.05, 3.8, 2.95, 3, {arched: true});
  jugendWindow(ptL, angleL, 3.8, 19.75, 4.5, 2.80, 4, {transom: true});
  jugendWindow(ptL, angleL, 3.8, 24.25, 4.5, 2.15, 5, {arched: true});

  // 6b. Octagonal stair-turret bay (u = 9.6 m)
  buildMosaicPanel(ptL, angleL, 9.6, 4.2, 2.6, 3.3);
  jugendWindow(ptL, angleL, 9.6, 8.75, 2.2, 2.80, 3, {transom: true});
  jugendWindow(ptL, angleL, 9.6, 12.35, 2.2, 2.50, 3, {arched: true});

  // Corbelled 3-sided projecting octagonal bay (y = 15.0 .. 26.8 m) + open-arcade octagonal bell turret (26.8 .. 34.2 m)
  const [turX, turZ] = ptL(9.6, 0.35);
  const octBase = new T.CylinderGeometry(1.75, 1.55, 1.0, 8);
  add(octBase, 'stone', turX, 15.1, turZ, angleL);
  const octShaft = new T.CylinderGeometry(1.78, 1.78, 11.4, 8);
  add(octShaft, 'stone', turX, 21.3, turZ, angleL);
  for (const by of [15.7, 19.3, 23.0, 26.8]) {
    const belt = new T.CylinderGeometry(1.94, 1.94, 0.24, 8);
    add(belt, 'stone', turX, by, turZ, angleL);
  }
  // Windows on the front 3 facets of the octagonal erker (centered on facet surface r = 1.644 = 1.78*cos(pi/8))
  const apothem = 1.78 * Math.cos(Math.PI / 8); // 1.6445 m
  for (const wy of [16.1, 19.8, 23.5]) {
    const wh = wy > 23 ? 2.6 : 2.8;
    for (const rotOff of [-Math.PI / 4, 0, Math.PI / 4]) {
      const a = angleL + rotOff;
      const gx = turX + Math.sin(a) * apothem, gz = turZ + Math.cos(a) * apothem;
      box(gx, wy, gz, 0.98, wh, 0.20, 'glass', a);
      box(gx + Math.sin(a) * 0.14, wy + wh * 0.65, gz + Math.cos(a) * 0.14, 0.98, 0.10, 0.08, 'white', a);
    }
  }
  // Open-arcade octagonal stone bell turret (y = 27.0 .. 31.6 m) + pointed stone spirelet (31.6 .. 34.2 m)
  const coreDark = new T.CylinderGeometry(1.15, 1.15, 4.2, 8);
  add(coreDark, 'dark', turX, 29.1, turZ, angleL);
  for (let i = 0; i < 8; i++) {
    const a = angleL + (i * Math.PI) / 4 + Math.PI / 8;
    const px = turX + Math.sin(a) * 1.48, pz = turZ + Math.cos(a) * 1.48;
    box(px, 27.0, pz, 0.34, 4.4, 0.34, 'stone', a);
  }
  const turCrown = new T.CylinderGeometry(1.78, 1.65, 0.55, 8);
  add(turCrown, 'stone', turX, 31.5, turZ, angleL);
  const turSpire = new T.ConeGeometry(1.62, 2.7, 8);
  add(turSpire, 'stone', turX, 33.1, turZ, angleL);

  // 6c. Leliegracht right wing (3 wide symmetrical bays: u = 14.5, 18.8, 23.2 m)
  const lBays = [14.5, 18.8, 23.2];
  for (let i = 0; i < lBays.length; i++) {
    const bu = lBays[i];
    if (i === 2) {
      wallBox(ptL, angleL, bu, 0.05, 2.6, 3.2, 0.12, 'dark', 0.08);
      wallBox(ptL, angleL, bu, 2.3, 2.3, 0.7, 0.22, 'glass', 0.04);
      wallBox(ptL, angleL, bu, 3.25, 3.0, 0.24, 0.26, 'concrete', 0.08);
    } else {
      jugendWindow(ptL, angleL, bu, 0.65, 2.4, 2.7, 2, {transom: false, frameCol: 'dark'});
    }
    jugendWindow(ptL, angleL, bu, 4.45, 2.8, 3.35, 3, {arched: true});
    jugendWindow(ptL, angleL, bu, 8.75, 2.8, 2.80, 3, {transom: true});
    jugendWindow(ptL, angleL, bu, 12.45, 2.8, 2.80, 3, {transom: true});
    jugendWindow(ptL, angleL, bu, 16.25, 2.8, 2.95, 3, {arched: true});
    jugendWindow(ptL, angleL, bu, 20.15, 2.8, 2.80, 3, {transom: true});
    // Small roof dormer above each bay in the steep slate roof (front at out = -0.35, clear of roof slope at s0 = 0.8)
    const [dx, dz] = ptL(bu, -0.95);
    box(dx, 24.0, dz, 2.2, 2.1, 1.2, 'stone', angleL);
    box(dx, 26.1, dz, 2.4, 0.2, 1.4, 'slate', angleL);
    const [dgx, dgz] = ptL(bu, -0.35);
    box(dgx, 24.45, dgz, 1.5, 1.20, 0.18, 'glass', angleL);
  }

  // ---- SHELL: plinth storey (0..4 m, the whole ring) and main body (4..24 m), every recorded window cut with a reveal ----
  // Openings sit 5.5 cm inside the frame's outer edge, half way across its 11 cm bars: the bars overlap the reveal and
  // no frame face runs within 5 cm of a reveal face. A window no single face holds keeps its glass pane (done, below).
  const done = new Set<number>();
  const cutOps = (f: Face, y0: number, y1: number): Op[] => cut.flatMap((c, i) => {
    const pa = c.pt(c.u - c.w / 2 + 0.055), pb = c.pt(c.u + c.w / 2 - 0.055);
    const ta = (pa[0] - f.b[0]) * f.u[0] + (pa[1] - f.b[1]) * f.u[1], tb = (pb[0] - f.b[0]) * f.u[0] + (pb[1] - f.b[1]) * f.u[1];
    const off = Math.abs((pa[0] - f.b[0]) * f.n[0] + (pa[1] - f.b[1]) * f.n[1]);
    const t0 = Math.min(ta, tb), t1 = Math.max(ta, tb);
    if (off > 0.3 || t0 < 0.05 || t1 > f.L - 0.05 || c.y < y0 - 0.01 || c.y + c.h > y1 - 0.05) return [];
    done.add(i);
    return [{t0, t1, y0: c.y + 0.055, y1: c.y + c.h - 0.055, depth: 0.25, back: 'glass', rev: 'stone'} as Op];
  });
  const acc = new Acc(b);
  buildBlocks(b, acc, [{id: 'plinth', ring: ring.map(p => [p[0], p[1]] as [number, number]), base: 0, top: 4.0, roof: false}], (_bl, f) => ({
    wall: 'concrete', ops: [...annexOps(f), ...cutOps(f, 0, 4.0)], extra: (ac, ff, kept) => {
      for (const o of kept) if (o.back === 'glass' && o.rev === 'white') bar(ac, 'white', ff, o.t0 - 0.06, o.t1 + 0.06, o.y0 - 0.1, o.y0, 0, 0.1, {top: true, bottom: true});
    },
  }), 'slate', 'concrete');
  buildBlocks(b, acc, [{id: 'main', ring: mainRing, base: 4.0, top: 24.0}], (_bl, f) => ({wall: 'stone', ops: cutOps(f, 4.0, 24.0)}), 'slate', 'stone');
  acc.flush();
  // windows across a joint of two ring edges (the Leliegracht wing's middle bay): the glass pane on the wall, as before
  cut.forEach((c, i) => {
    if (done.has(i)) return;
    const ang = c.pt === ptK ? angleK : angleL;
    // above the eaves (tower attic) as before; on the shell 14 cm proud, clear of the ring's few-cm jogs
    if (c.y >= 24) wallBox(c.pt, ang, c.u, c.y + 0.055, c.w - 0.11, c.h - 0.11, 0.10, 'glass', 0.10);
    else wallBox(c.pt, ang, c.u, c.y + 0.055, c.w - 0.11, c.h - 0.11, 0.14, 'glass', 0.10);
  });
}

/** The rear annex's courtyard faces: ring[9..17] of the BAG ring, off the neighbours (party edges carry nothing). */
const ANNEX = (source.rings[0] as [number, number][]).slice(9, 18);
/** Faces that run along a neighbour's outline over more than half their length are party walls. */
function againstNeighbour(f: Face): boolean {
  let hit = 0;
  for (let k = 0; k <= 10; k++) {
    const t = f.L * k / 10, p = f.P(t, 0, 0);
    for (const nb of source.neighbours as {ring: number[][]}[]) {
      const R = nb.ring;
      if (R.some((a, j) => { const c = R[(j + 1) % R.length]; const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz;
        const s = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / l2)) : 0;
        return Math.hypot(p[0] - a[0] - s * dx, p[2] - a[1] - s * dz) < 0.6; })) { hit++; break; }
    }
  }
  return hit > 5;
}
function annexOps(f: Face): Op[] {
  const onAnnex = (q: number[]) => ANNEX.some(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.05);
  if (!(onAnnex(f.a) && onAnnex(f.b)) || f.L < 3 || againstNeighbour(f)) return [];
  const n = Math.max(1, Math.round((f.L - 0.8) / 2.6)), bay = (f.L - 0.8) / n, out: Op[] = [];
  for (let i = 0; i < n; i++) {
    const tm = 0.4 + (i + 0.5) * bay;
    // the middle bay of the longest courtyard wall is the annex door
    out.push(i === Math.floor(n / 2) && f.L > 6 ? {t0: tm - 0.5, t1: tm + 0.5, y0: 0.05, y1: 2.6, depth: 0.2, back: 'dark', rev: 'white'}
      : {t0: tm - 0.6, t1: tm + 0.6, y0: 0.9, y1: 3.2, depth: 0.2, back: 'glass', rev: 'white'});
  }
  return out;
}
