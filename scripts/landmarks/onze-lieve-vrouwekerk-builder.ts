import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './onze-lieve-vrouwekerk-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Onze-Lieve-Vrouwekerk / Church of Our Lady (Keizersgracht 220, Theo Molkenboer, 1852–1854, RM 2535).
 * Native east/south metres from BAG pand 0363100012169365 (onze-lieve-vrouwekerk-footprints.json).
 *
 * Symmetric tripartite Neo-Gothic brick-and-pale-stone basilica front facing east onto Keizersgracht,
 * backed by steep dark-slate cruciform nave and transept roofs matching 3DBAG LoD2.2 heights (27 m ridge).
 */
export function buildOnzeLieveVrouwekerk(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  // Central bay east wall (e39): (13.572, 5.074) -> (14.01, -1.297), len = 6.386 m, outBearing = 93.9 deg
  const pS: [number, number] = [13.572, 5.074];
  const pN: [number, number] = [14.01, -1.297];
  const mx = (pS[0] + pN[0]) / 2, mz = (pS[1] + pN[1]) / 2; // (13.791, 1.8885)
  const fdx = pN[0] - pS[0], fdz = pN[1] - pS[1], fLen = Math.hypot(fdx, fdz);
  // u runs south -> north along the east front; u = 0 is the exact nave centreline
  const ux = fdx / fLen, uz = fdz / fLen; // (0.0686, -0.9976)
  // Outward normal facing east (Keizersgracht)
  const nx = -uz, nz = ux; // (0.9976, 0.0686)
  const angleE = Math.atan2(nx, nz);

  // Convert (u along front S->N, out eastward from central bay wall) to native (x, z)
  const ptE = (u: number, out = 0): [number, number] => [mx + ux * u + nx * out, mz + uz * u + nz * out];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function pushUpTri(v: number[], a: [number, number, number], c: [number, number, number], e: [number, number, number]) {
    const ux1 = c[0] - a[0], uy1 = c[1] - a[1], uz1 = c[2] - a[2];
    const vx1 = e[0] - a[0], vy1 = e[1] - a[1], vz1 = e[2] - a[2];
    const ny = uz1 * vx1 - ux1 * vz1;
    if (ny < 0) v.push(...a, ...e, ...c);
    else v.push(...a, ...c, ...e);
  }

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.12) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptE(u, midOut);
    box(x, y, z, w, h, depth, c, angleE);
  }

  // ---- 1. Exact BAG base footprint (aisles & lower chapels up to y = 11.5 m) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 11.5), 'brick');
  add(upwardRoofPlane(fullShape, 11.5), 'slate');

  // ---- 2. Cruciform Basilica Upper Nave & Transept Volumes (11.5..19.8 m + steep slate roofs to 26.9 m) ----
  // Nave runs from east front (out = 0) westward to x = -28.0 (out = -41.5 m), width u in [-4.5, +4.5]
  const navePts: [number, number][] = [
    ptE(-4.5, 0),
    ptE(4.5, 0),
    ptE(4.5, -41.2),
    ptE(-4.5, -41.2),
  ];
  const naveShape = makeShape(navePts);
  add(openTopPrism(naveShape, 11.5, 20.0), 'brick');
  add(upwardRoofPlane(naveShape, 20.0), 'slate');

  // Steep pitched nave slate roof (y = 20.0 -> 26.9 m) — closed with east gable triangle and bottom plane so zero open boundary loops!
  {
    const v: number[] = [];
    const eS = ptE(-4.5, -0.3), eN = ptE(4.5, -0.3), wS = ptE(-4.5, -41.2), wN = ptE(4.5, -41.2);
    const rE = ptE(0, -0.3), rW = ptE(0, -40.2);
    const ES: [number, number, number] = [eS[0], 20.0, eS[1]];
    const EN: [number, number, number] = [eN[0], 20.0, eN[1]];
    const WS: [number, number, number] = [wS[0], 20.0, wS[1]];
    const WN: [number, number, number] = [wN[0], 20.0, wN[1]];
    const RE: [number, number, number] = [rE[0], 26.9, rE[1]];
    const RW: [number, number, number] = [rW[0], 26.9, rW[1]];
    pushUpTri(v, ES, WS, RW); pushUpTri(v, ES, RW, RE);
    pushUpTri(v, EN, RE, RW); pushUpTri(v, EN, RW, WN);
    pushUpTri(v, WS, WN, RW);
    // East gable closing triangle (facing east)
    v.push(...ES, ...RE, ...EN);
    // Bottom closing quad (facing down)
    v.push(...ES, ...EN, ...WN, ...ES, ...WN, ...WS);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    add(g, 'slate');
  }

  // Crossing transept (out in [-31.8, -25.8], u in [-8.6, +8.6], eaves 20.0, ridge 26.9)
  const trPts: [number, number][] = [
    ptE(-8.6, -25.8),
    ptE(8.6, -25.8),
    ptE(8.6, -31.8),
    ptE(-8.6, -31.8),
  ];
  const trShape = makeShape(trPts);
  add(openTopPrism(trShape, 11.5, 20.0), 'brick');
  add(upwardRoofPlane(trShape, 20.0), 'slate');
  {
    const v: number[] = [];
    const sE = ptE(-8.6, -25.8), sW = ptE(-8.6, -31.8), nE = ptE(8.6, -25.8), nW = ptE(8.6, -31.8);
    const rS = ptE(-8.4, -28.8), rN = ptE(8.4, -28.8);
    const SE: [number, number, number] = [sE[0], 20.0, sE[1]];
    const SW: [number, number, number] = [sW[0], 20.0, sW[1]];
    const NE: [number, number, number] = [nE[0], 20.0, nE[1]];
    const NW: [number, number, number] = [nW[0], 20.0, nW[1]];
    const RS: [number, number, number] = [rS[0], 26.9, rS[1]];
    const RN: [number, number, number] = [rN[0], 26.9, rN[1]];
    pushUpTri(v, SE, NE, RN); pushUpTri(v, SE, RN, RS);
    pushUpTri(v, SW, RS, RN); pushUpTri(v, SW, RN, NW);
    pushUpTri(v, SE, SW, RS); pushUpTri(v, NE, RN, NW);
    // Bottom closing quad (facing down)
    v.push(...SE, ...SW, ...NW, ...SE, ...NW, ...NE);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    add(g, 'slate');
  }

  // ---- 3. EAST KEIZERSGRACHT NEO-GOTHIC FRONT ----
  // 3a. Central pointed brick gable rising from y = 20.0 to y = 29.3 m
  {
    const s = new T.Shape();
    s.moveTo(-4.5, 0);
    s.lineTo(4.5, 0);
    s.lineTo(4.5, 1.8);
    s.lineTo(0, 9.3);
    s.lineTo(-4.5, 1.8);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth: 1.15, bevelEnabled: false});
    const [gx, gz] = ptE(0, -1.10);
    add(g, 'brick', gx, 20.0, gz, angleE);

    // Pale-stone raking gable coping along both slopes
    const cs = new T.Shape();
    cs.moveTo(-4.65, 1.65);
    cs.lineTo(0, 9.55);
    cs.lineTo(4.65, 1.65);
    cs.lineTo(4.25, 1.40);
    cs.lineTo(0, 8.85);
    cs.lineTo(-4.25, 1.40);
    cs.closePath();
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.42, bevelEnabled: false});
    const [cx, cz] = ptE(0, -0.18);
    add(cg, 'stone', cx, 20.0, cz, angleE);

    // Gable apex pedestal & dark Gothic cross (y = 29.3 .. 31.4 m)
    const [px, pz] = ptE(0, 0.02);
    box(px, 29.3, pz, 0.52, 0.55, 0.52, 'stone', angleE);
    box(px, 29.85, pz, 0.14, 1.65, 0.14, 'dark', angleE);
    box(px, 30.85, pz, 0.95, 0.14, 0.14, 'dark', angleE);
  }

  // 3b. Side-aisle raking lean-to front walls (u in [-7.65, -4.5] and [+4.5, +7.65], y = 11.5 .. 18.8 m)
  for (const side of [-1, 1]) {
    const s = new T.Shape();
    if (side < 0) {
      s.moveTo(-7.65, 0);
      s.lineTo(-4.5, 0);
      s.lineTo(-4.5, 7.2);
      s.lineTo(-7.65, 2.8);
    } else {
      s.moveTo(4.5, 0);
      s.lineTo(7.65, 0);
      s.lineTo(7.65, 2.8);
      s.lineTo(4.5, 7.2);
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth: 0.90, bevelEnabled: false});
    const [ax, az] = ptE(0, -1.40);
    add(g, 'brick', ax, 11.5, az, angleE);

    // Pale-stone raking coping along aisle gable slope
    const cs = new T.Shape();
    if (side < 0) {
      cs.moveTo(-7.75, 2.75);
      cs.lineTo(-4.45, 7.35);
      cs.lineTo(-4.45, 6.85);
      cs.lineTo(-7.75, 2.35);
    } else {
      cs.moveTo(4.45, 7.35);
      cs.lineTo(7.75, 2.75);
      cs.lineTo(7.75, 2.35);
      cs.lineTo(4.45, 6.85);
    }
    cs.closePath();
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.36, bevelEnabled: false});
    const [cx, cz] = ptE(0, -0.68);
    add(cg, 'stone', cx, 11.5, cz, angleE);
  }

  // 3c. Four stepped brick buttresses with pale-stone weatherings and tall octagonal Gothic pinnacles!
  function buildButtress(uCenter: number, baseOut: number, yTop: number, pinnacleH: number) {
    // 3 stepped brick tiers (wider at bottom, stepping back cleanly)
    const tiers: [number, number, number, number][] = [
      [0.0, 4.4, 1.38, baseOut + 0.65],
      [4.4, Math.min(11.6, yTop), 1.24, baseOut + 0.48],
      [11.6, yTop, 1.12, baseOut + 0.30],
    ];
    for (const [y0, y1, bw, outFront] of tiers) {
      if (y1 <= y0) continue;
      const depth = outFront - (baseOut - 0.60);
      const midOut = (outFront + (baseOut - 0.60)) / 2;
      const [bx, bz] = ptE(uCenter, midOut);
      box(bx, y0, bz, bw, y1 - y0, depth, 'brick', angleE);
      // Pale-stone weathering cap at each step
      if (y1 < yTop) {
        box(bx, y1, bz, bw + 0.14, 0.24, depth + 0.14, 'stone', angleE);
      }
    }
    // Moulded stone pinnacle base + octagonal Gothic pinnacle shaft + spirelet + finial
    const [px, pz] = ptE(uCenter, baseOut + 0.02);
    box(px, yTop, pz, 1.26, 0.34, 1.05, 'stone', angleE);
    const pShaftH = pinnacleH * 0.54;
    const pSpireH = pinnacleH * 0.46;
    const shaft = new T.CylinderGeometry(0.46, 0.52, pShaftH, 8);
    add(shaft, 'stone', px, yTop + 0.34 + pShaftH / 2, pz, angleE);
    const spire = new T.ConeGeometry(0.48, pSpireH, 8);
    add(spire, 'stone', px, yTop + 0.34 + pShaftH + pSpireH / 2, pz, angleE);
    // Small Gothic cross finial at pinnacle tip
    box(px, yTop + 0.34 + pShaftH + pSpireH - 0.05, pz, 0.10, 0.55, 0.10, 'stone', angleE);
    box(px, yTop + 0.34 + pShaftH + pSpireH + 0.22, pz, 0.36, 0.10, 0.10, 'stone', angleE);
  }
  // Inner two monumental buttresses (u = ±3.85, rising to 24.4 m + 4.4 m pinnacles = 28.8 m!)
  buildButtress(-3.85, 0.0, 24.4, 4.4);
  buildButtress(3.85, 0.0, 24.4, 4.4);
  // Outer two aisle buttresses (u = ±8.30, rising to 14.4 m + 3.4 m pinnacles = 17.8 m!)
  buildButtress(-8.30, -0.50, 14.4, 3.4);
  buildButtress(8.30, -0.50, 14.4, 3.4);

  // 3d. Monumental Pale-Stone Pointed-Arch Portal (u = 0, y = 0 .. 8.9 m)
  {
    // Stepped stone threshold
    wallBox(0, 0, 5.4, 0.30, 0.52, 'stone', 0.10);

    // Outer pointed-arch stone gablet (wimperg) framing the portal
    const gs = new T.Shape();
    gs.moveTo(-3.05, 0.30);
    gs.lineTo(-3.05, 3.6);
    gs.lineTo(0, 8.85);
    gs.lineTo(3.05, 3.6);
    gs.lineTo(3.05, 0.30);
    gs.lineTo(2.15, 0.30);
    gs.lineTo(2.15, 3.85);
    gs.quadraticCurveTo(2.15, 6.45, 0, 7.15);
    gs.quadraticCurveTo(-2.15, 6.45, -2.15, 3.85);
    gs.lineTo(-2.15, 0.30);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 0.58, bevelEnabled: false, curveSegments: 10});
    const [gx, gz] = ptE(0, -0.10);
    add(gg, 'stone', gx, 0, gz, angleE);

    // Twin dark-brown pointed-arch Gothic doors (u = -0.95 and +0.95, y = 0.30 .. 4.35 m)
    for (const du of [-0.96, 0.96]) {
      const ds = new T.Shape();
      ds.moveTo(-0.82, 0);
      ds.lineTo(0.82, 0);
      ds.lineTo(0.82, 3.05);
      ds.quadraticCurveTo(0.82, 3.85, 0, 4.10);
      ds.quadraticCurveTo(-0.82, 3.85, -0.82, 3.05);
      ds.closePath();
      const dg = new T.ExtrudeGeometry(ds, {depth: 0.24, bevelEnabled: false, curveSegments: 8});
      const [dx, dz] = ptE(du, -0.06);
      add(dg, 'red', dx, 0.30, dz, angleE);
      // Door vertical stile
      wallBox(du, 0.30, 0.10, 3.85, 0.26, 'dark', 0.02);
    }
    // Central pale-stone trumeau pillar between twin doors
    wallBox(0, 0.30, 0.30, 4.25, 0.38, 'stone', 0.08);

    // Circular pale-stone rose tracery tympanum (y = 5.35 m, r = 0.92 m) — solid stone disc behind tracery
    const [rx, rz] = ptE(0, 0.14);
    const tympBack = new T.CylinderGeometry(0.95, 0.95, 0.18, 20);
    tympBack.rotateX(Math.PI / 2);
    add(tympBack, 'stone', rx, 5.35, rz, angleE);
    const [rx2, rz2] = ptE(0, 0.28);
    const roseRing = new T.TorusGeometry(0.88, 0.10, 6, 20);
    add(roseRing, 'stone', rx2, 5.35, rz2, angleE);
    for (let k = 0; k < 6; k++) {
      const sp = new T.BoxGeometry(1.72, 0.07, 0.08);
      sp.rotateZ((k * Math.PI) / 6);
      add(sp, 'stone', rx2, 5.35, rz2, angleE);
    }
    // Gablet apex finial
    wallBox(0, 8.85, 0.34, 0.65, 0.42, 'stone', 0.04);
  }

  // 3e. Monumental 4-Light Gothic Traceried Window (u = 0, y = 9.2 .. 19.6 m)
  {
    // Deep pale-stone pointed-arch window surround (extruded arch frame around the window)
    const os = new T.Shape();
    os.moveTo(-2.45, 0);
    os.lineTo(2.45, 0);
    os.lineTo(2.45, 7.1);
    os.quadraticCurveTo(2.45, 9.7, 0, 10.7);
    os.quadraticCurveTo(-2.45, 9.7, -2.45, 7.1);
    os.closePath();
    const hole = new T.Path();
    hole.moveTo(-1.95, 0.35);
    hole.lineTo(1.95, 0.35);
    hole.lineTo(1.95, 7.0);
    hole.quadraticCurveTo(1.95, 9.2, 0, 10.05);
    hole.quadraticCurveTo(-1.95, 9.2, -1.95, 7.0);
    hole.closePath();
    os.holes.push(hole);
    const og = new T.ExtrudeGeometry(os, {depth: 0.44, bevelEnabled: false, curveSegments: 10});
    const [ox, oz] = ptE(0, -0.10);
    add(og, 'stone', ox, 9.1, oz, angleE);

    // Glazed pointed-arch lancet body (embedded -0.10 inside wall, front at +0.10 proud!)
    const gl = new T.Shape();
    gl.moveTo(-1.92, 0.38);
    gl.lineTo(1.92, 0.38);
    gl.lineTo(1.92, 7.0);
    gl.quadraticCurveTo(1.92, 9.15, 0, 9.98);
    gl.quadraticCurveTo(-1.92, 9.15, -1.92, 7.0);
    gl.closePath();
    const glg = new T.ExtrudeGeometry(gl, {depth: 0.20, bevelEnabled: false, curveSegments: 10});
    const [glx, glz] = ptE(0, -0.10);
    add(glg, 'glass', glx, 9.1, glz, angleE);

    // 3 slender vertical stone mullions dividing the 4 lancet lights (+0.20 proud, 10 cm proud of glass)
    for (const mu of [-0.96, 0, 0.96]) {
      wallBox(mu, 9.52, 0.13, 6.65, 0.22, 'stone', 0.04);
    }
    // 2 horizontal transoms across the 4 lancet lights
    for (const ty of [11.6, 13.9, 16.05]) {
      for (const segU of [-1.44, -0.48, 0.48, 1.44]) {
        wallBox(segU, ty, 0.80, 0.11, 0.22, 'stone', 0.04);
      }
    }
    // Large circular stone rose tracery inside the pointed arch head (y = 17.45 m, r = 1.25 m)
    const [wx, wz] = ptE(0, 0.22);
    const wRing = new T.TorusGeometry(1.22, 0.11, 6, 20);
    add(wRing, 'stone', wx, 17.45, wz, angleE);
    for (let k = 0; k < 6; k++) {
      const sp = new T.BoxGeometry(2.38, 0.08, 0.08);
      sp.rotateZ((k * Math.PI) / 6);
      add(sp, 'stone', wx, 17.45, wz, angleE);
    }
  }

  // 3f. Upper Gable Circular Rose Window (u = 0, y = 23.4 m, r = 1.55 m) — gable front is at out = +0.05
  {
    const [gx, gz] = ptE(0, 0.13);
    const roseGlass = new T.CylinderGeometry(1.48, 1.48, 0.16, 20);
    roseGlass.rotateX(Math.PI / 2);
    add(roseGlass, 'glass', gx, 23.4, gz, angleE);
    const [rx, rz] = ptE(0, 0.28);
    const outerRing = new T.TorusGeometry(1.52, 0.16, 6, 24);
    add(outerRing, 'stone', rx, 23.4, rz, angleE);
    const innerRing = new T.TorusGeometry(0.62, 0.09, 6, 16);
    add(innerRing, 'stone', rx, 23.4, rz, angleE);
    for (let k = 0; k < 6; k++) {
      const sp = new T.BoxGeometry(2.96, 0.08, 0.08);
      sp.rotateZ((k * Math.PI) / 6);
      add(sp, 'stone', rx, 23.4, rz, angleE);
    }
    // Pointed stone hood moulding over the rose window & gable apex niche
    wallBox(0, 20.6, 5.4, 0.24, 0.26, 'stone', 0.08);
  }

  // 3g. Side-Aisle Blind Traceried Pointed-Arch Panels (u = ±6.3 m, baseOut = -0.50 m)
  for (const side of [-1, 1]) {
    const bu = side * 6.32;
    const ps = new T.Shape();
    ps.moveTo(-1.05, 0);
    ps.lineTo(1.05, 0);
    ps.lineTo(1.05, 4.4);
    ps.quadraticCurveTo(1.05, 5.8, 0, 6.4);
    ps.quadraticCurveTo(-1.05, 5.8, -1.05, 4.4);
    ps.closePath();
    const pg = new T.ExtrudeGeometry(ps, {depth: 0.22, bevelEnabled: false, curveSegments: 8});
    const [px, pz] = ptE(bu, -0.56);
    add(pg, 'stone', px, 5.2, pz, angleE);
    // Horizontal sill under aisle panel
    const [sx, sz] = ptE(bu, -0.36);
    box(sx, 4.95, sz, 2.35, 0.24, 0.32, 'stone', angleE);
  }

  // Small south passage arched side door on exact e27 midpoint (12.603, 11.738)
  {
    box(12.62, 0.1, 11.74, 0.95, 2.55, 0.24, 'red', angleE);
  }

  // 3h. Wrought-Iron Street Fence in front of the church (out = +1.15 m, y = 0 .. 1.35 m, using 'dark')
  {
    const [fx, fz] = ptE(0, 1.15);
    box(fx, 1.25, fz, 17.6, 0.07, 0.07, 'dark', angleE);
    box(fx, 0.22, fz, 17.6, 0.06, 0.06, 'dark', angleE);
    for (let u = -8.6; u <= 8.6; u += 0.65) {
      if (Math.abs(u) < 1.1) continue; // open centre entrance gate
      const [px, pz] = ptE(u, 1.15);
      const isPost = Math.abs(u) > 8.2 || Math.abs(Math.abs(u) - 3.9) < 0.35;
      box(px, 0, pz, isPost ? 0.12 : 0.04, isPost ? 1.48 : 1.32, isPost ? 0.12 : 0.04, 'dark', angleE);
    }
  }
}
