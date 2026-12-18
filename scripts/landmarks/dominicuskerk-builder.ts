import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './dominicuskerk-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Dominicuskerk (Spuistraat 12, Amsterdam, Pierre Cuypers 1884-1886).
 * Bespoke Neo-Gothic brick church on exact BAG pand 0363100012171033 (dominicuskerk-footprints.json)
 * and 3DBAG LoD2.2 roof heights, with 6-bay Spuistraat & Korte Korsjespoortsteeg side aisles,
 * stepped brick buttresses & sandstone pinnacles, pointed-arch mullioned tracery windows,
 * central Spuistraat triangular-gablet Gothic portal, watertight closed slate aisle & nave roofs,
 * clerestory, SW nave gable tracery window, twin NE corner chapels, and unfinished 28.6 m SW octagonal tower.
 */
export function buildDominicuskerk(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const C = Math.SQRT1_2;
  const NAVE_ANG = Math.PI / 4; // +45 deg: local +X -> NE (+U), local +Z -> SE (+V)

  const toXZ = (u: number, v: number): [number, number] => [u * C + v * C, -u * C + v * C];

  function uvBox(
    u: number,
    y0: number,
    v: number,
    wU: number,
    h: number,
    dV: number,
    mat: Parameters<typeof box>[6],
  ) {
    const [x, z] = toXZ(u, v);
    box(x, y0, z, wU, h, dV, mat, NAVE_ANG);
  }

  /**
   * Closed watertight extruded prism along nave axis U (from u0 to u1) whose 2D cross-section
   * is given in (v, y) coordinates. Guarantees zero open boundary loops and zero inverted roofs!
   */
  function addUVPrism(vyPts: [number, number][], u0: number, u1: number, mat: Parameters<typeof add>[1]) {
    // Shape in 2D (x = v, y = y), extruded along +Z by (u1 - u0)
    const shape = new T.Shape(vyPts.map(([v, y]) => new T.Vector2(v, y)));
    const g = new T.ExtrudeGeometry(shape, {depth: u1 - u0, bevelEnabled: false});
    // Map local (x=v, y=y, z=u-u0) -> nave-local (X=u, Y=y, Z=v):
    // Rotating around Y by +90 deg maps local +X -> -Z and local +Z -> +X!
    // Wait: to keep right-handed outward normals, mirror v -> -v before rotateY(+PI/2):
    // Actually simpler: map local (x=-v, y=y, z=u-u0) then rotateY(+PI/2) -> (X=u-u0, Y=y, Z=v)!
    g.dispose();
    const shape2 = new T.Shape(vyPts.map(([v, y]) => new T.Vector2(-v, y)).reverse());
    const g2 = new T.ExtrudeGeometry(shape2, {depth: u1 - u0, bevelEnabled: false});
    g2.rotateY(Math.PI / 2); // now X = u-u0, Y = y, Z = v
    g2.translate(u0, 0, 0);  // now X = u, Y = y, Z = v
    g2.rotateY(NAVE_ANG);    // now world (x, y, z)
    g2.computeVertexNormals();
    add(g2, mat);
  }

  // Pointed-arch Neo-Gothic window flush on a V-facing wall (sideSign = +1 for SE, -1 for NW)
  function addGothicWindowV(u: number, vWall: number, y0: number, winW: number, winH: number, sideSign: 1 | -1) {
    const springH = winH * 0.68;
    const archH = winH - springH;
    const hw = winW / 2;
    const shape = new T.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, springH);
    shape.quadraticCurveTo(hw * 0.85, springH + archH * 0.68, 0, winH);
    shape.quadraticCurveTo(-hw * 0.85, springH + archH * 0.68, -hw, springH);
    shape.closePath();

    // Extrude 0.22 m deep centered on exact wall face vWall -> flush on BAG wall, zero z-fight, zero poke!
    const g = new T.ExtrudeGeometry(shape, {depth: 0.22, bevelEnabled: false, curveSegments: 6});
    g.translate(0, 0, -0.11);
    g.rotateY(NAVE_ANG);
    const [x, z] = toXZ(u, vWall);
    g.translate(x, y0, z);
    add(g, 'glass');

    // Sandstone sill & central vertical stone mullion (proud 6 cm past glass -> zero zfight-tight!)
    uvBox(u, y0 - 0.18, vWall + sideSign * 0.08, winW + 0.28, 0.18, 0.34, 'stone');
    uvBox(u, y0, vWall + sideSign * 0.06, 0.14, winH - 0.38, 0.34, 'stone');
    uvBox(u, y0 + springH - 0.10, vWall + sideSign * 0.06, winW - 0.10, 0.12, 0.34, 'stone');
  }

  // ---- 1. Exact BAG 114-Vertex Ground-to-Aisle-Eaves Base (0..10.60 m) ----
  const rawRing = source.nativeRing as [number, number][];
  const ring: [number, number][] = [];
  for (const p of rawRing) {
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.12) ring.push(p);
  }
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.12) {
    ring.pop();
  }
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 10.60), 'brick');
  add(upwardRoofPlane(baseShape, 10.60), 'concrete');

  // ---- 2. Main Nave Clerestory Body (10.60..20.50 m) & Watertight Pitched Slate Roof (20.50..25.64 m) ----
  const uNave0 = -9.0, uNave1 = 32.2, vNave0 = -5.0, vNave1 = 12.3, vRidge = 3.65;
  const yEaves = 20.50, yRidge = 25.64;
  uvBox((uNave0 + uNave1) / 2, 10.60, vRidge, uNave1 - uNave0, yEaves - 10.60, vNave1 - vNave0, 'brick');

  // Corbelled sandstone clerestory eaves cornice on both long nave sides (20.10..20.50 m)
  uvBox((uNave0 + uNave1) / 2, 20.10, vNave1 + 0.16, uNave1 - uNave0 + 0.3, 0.40, 0.38, 'stone');
  uvBox((uNave0 + uNave1) / 2, 20.10, vNave0 - 0.16, uNave1 - uNave0 + 0.3, 0.40, 0.38, 'stone');

  // Watertight closed pitched slate roof prism (0 open loops, 0 inverted roofs!)
  const over = 0.25;
  addUVPrism(
    [
      [vNave0 - over, yEaves],
      [vNave1 + over, yEaves],
      [vRidge, yRidge],
    ],
    uNave0 - over,
    uNave1 + over,
    'slate',
  );
  // Crisp slate ridge cap beam
  uvBox((uNave0 + uNave1) / 2, yRidge - 0.10, vRidge, uNave1 - uNave0 + 2 * over, 0.28, 0.34, 'slate');

  // ---- 3. Watertight Closed Sloped Slate Side Aisle Roofs (3DBAG 10.60..12.75 m) ----
  // SE Spuistraat aisle lean-to prism: U:[-5.4, 26.4], V:[12.2, 15.7]
  addUVPrism(
    [
      [12.2, 10.62],
      [15.7, 10.62],
      [12.2, 12.75],
    ],
    -5.4,
    26.4,
    'slate',
  );
  // NW Korte Korsjespoortsteeg aisle lean-to prism: U:[-5.6, 26.6], V:[-8.3, -4.9]
  addUVPrism(
    [
      [-8.3, 10.62],
      [-4.9, 10.62],
      [-4.9, 12.70],
    ],
    -5.6,
    26.6,
    'slate',
  );

  // Helper: exact V coordinate of the recessed BAG bay wall at nave position u (ignores buttress stubs)
  const ringUV = ring.map(([x, z]) => [x * C - z * C, x * C + z * C] as [number, number]);
  function sampleV(u: number, side: 1 | -1): number {
    let best = side === 1 ? -1e9 : 1e9;
    for (let i = 0; i < ringUV.length; i++) {
      const a = ringUV[i], p = ringUV[(i + 1) % ringUV.length];
      if ((a[0] - u) * (p[0] - u) <= 0 && a[0] !== p[0]) {
        const v = a[1] + ((u - a[0]) / (p[0] - a[0])) * (p[1] - a[1]);
        if (side === 1 ? v > best : v < best) best = v;
      }
    }
    return best;
  }
  function wallV(u: number, side: 1 | -1): number {
    return sampleV(u, side);
  }

  // ---- 4. Neo-Gothic Bays on the BAG buttress grid: Spuistraat SE (w02-136) & Korte Korsjespoortsteeg NW (w01-316) ----
  // Pier centres are the 0.7 m buttress stubs of the BAG ring (u along the nave). The SE (Spuistraat) side reads,
  // left to right in w02-136: four aisle bays, the portal bay (the 5.1 m stretch 13.06..18.14 that stands 0.3 m proud),
  // two aisle bays, then the south transept face (27.0..31.78) with its tall tracery window and crenellated top.
  const sePiers = [-5.1, 0.19, 4.59, 8.99, 13.06, 18.14, 22.25, 26.64];
  const nwPiers = [-5.0, 0.45, 4.85, 9.25, 13.68, 18.09, 22.2];
  const mids = (p: number[]) => p.slice(1).map((x, i) => (x + p[i]) / 2);
  const seBays = mids(sePiers); // 7 bays; index 4 is the portal
  const nwBays = mids(nwPiers); // 6 bays
  const PORTAL = 4;
  const vSE = 15.32, vNW = -8.14;
  const seU0 = -5.2, seU1 = 31.9, nwU0 = -5.2, nwU1 = 22.4;

  // Sandstone plinth and sill stringcourse along Spuistraat SE (w02-136), transept included
  // (the plinth stops at the portal jambs: the door stands on the pavement)
  const pu = (sePiers[PORTAL] + sePiers[PORTAL + 1]) / 2, pj0 = pu - 1.41, pj1 = pu + 1.41;
  uvBox((seU0 + pj0) / 2, 0.0, vSE + 0.14, pj0 - seU0, 1.40, 0.28, 'stone');
  uvBox((pj1 + seU1) / 2, 0.0, vSE + 0.14, seU1 - pj1, 1.40, 0.28, 'stone');
  uvBox((seU0 + seU1) / 2, 3.05, vSE + 0.14, seU1 - seU0, 0.20, 0.28, 'stone');

  // Openwork aisle balustrade over the Spuistraat aisle (w02-136: rails and close posts, the aisle roof behind)
  {
    const u0 = sePiers[0], u1 = sePiers[sePiers.length - 1], vB = vSE + 0.10;
    uvBox((u0 + u1) / 2, 10.60, vB, u1 - u0, 0.30, 0.44, 'stone'); // cornice / bottom rail
    uvBox((u0 + u1) / 2, 11.62, vB, u1 - u0, 0.18, 0.34, 'stone'); // top rail
    for (let i = 0; i + 1 < sePiers.length; i++) {
      const a = sePiers[i] + 0.55, c = sePiers[i + 1] - 0.55;
      const n = Math.max(2, Math.round((c - a) / 0.42));
      for (let k = 0; k <= n; k++) uvBox(a + ((c - a) * k) / n, 10.90, vB, 0.10, 0.72, 0.16, 'stone');
    }
  }

  // Sandstone plinth, sill stringcourse & cornice along Korte Korsjespoortsteeg NW (w01-316)
  uvBox((nwU0 + nwU1) / 2, 0.0, vNW - 0.14, nwU1 - nwU0, 1.60, 0.28, 'stone');
  uvBox((nwU0 + nwU1) / 2, 3.30, vNW - 0.14, nwU1 - nwU0, 0.24, 0.28, 'stone');
  uvBox((nwU0 + nwU1) / 2, 10.60, vNW - 0.14, nwU1 - nwU0, 0.65, 0.34, 'stone');

  // Stepped brick buttresses + carved sandstone spirelet pinnacles at each aisle pier
  function aislePier(uPier: number, vWall: number, sign: 1 | -1, tall: number) {
    uvBox(uPier, 0.0, vWall + sign * 0.36, 0.88, 5.50, 0.72, 'brick');
    uvBox(uPier, 5.50, vWall + sign * 0.38, 0.96, 0.22, 0.78, 'stone');
    uvBox(uPier, 5.72, vWall + sign * 0.28, 0.74, 5.68, 0.56, 'brick');
    uvBox(uPier, 11.40, vWall + sign * 0.20, 0.54, 1.20, 0.54, 'stone');
    const [px, pz] = toXZ(uPier, vWall + sign * 0.20);
    const spire = new T.ConeGeometry(0.32, tall, 4);
    spire.rotateY(NAVE_ANG + Math.PI / 4);
    spire.translate(px, 12.60 + tall / 2, pz);
    add(spire, 'stone');
  }
  for (const u of sePiers.slice(0, -1)) aislePier(u, vSE, 1, 1.9);
  for (const u of nwPiers) aislePier(u, vNW, -1, 1.25);

  // Clerestory brick buttress pilasters + sandstone pinnacles on both sides of the nave, on the aisle grid
  function clerPier(uPier: number, vCler: number, sign: 1 | -1) {
    uvBox(uPier, 12.75, vCler + sign * 0.22, 0.68, 7.75, 0.48, 'brick');
    uvBox(uPier, 20.50, vCler + sign * 0.18, 0.48, 0.95, 0.48, 'stone');
    const [cx, cz] = toXZ(uPier, vCler + sign * 0.18);
    const cSpire = new T.ConeGeometry(0.30, 2.6, 4);
    cSpire.rotateY(NAVE_ANG + Math.PI / 4);
    cSpire.translate(cx, 21.45 + 1.3, cz);
    add(cSpire, 'stone');
  }
  for (const u of sePiers) clerPier(u, vNave1, 1);
  for (const u of nwPiers) clerPier(u, vNave0, -1);

  // Spuistraat aisle windows (w02-136: 3.3..8.3 m, about 1.9 m of glass) and the portal bay
  seBays.forEach((uBay, k) => {
    const vBay = wallV(uBay, 1);
    if (k === PORTAL) {
      // Gothic portal (w02-136): a 1.5 m double door under a pointed arch, moulded jambs, a crocketed
      // stone gablet from 3.6 to 5.5 m, and a short window above it (5.75..8.3 m).
      uvBox(uBay - 1.10, 0.0, vBay + 0.24, 0.62, 3.60, 0.54, 'stone');
      uvBox(uBay + 1.10, 0.0, vBay + 0.24, 0.62, 3.60, 0.54, 'stone');
      uvBox(uBay, 0.0, vBay + 0.09, 1.56, 2.95, 0.10, 'dark');
      uvBox(uBay, 2.95, vBay + 0.12, 1.58, 0.65, 0.24, 'stone');
      const gShape = new T.Shape();
      gShape.moveTo(-1.55, 0);
      gShape.lineTo(1.55, 0);
      gShape.lineTo(0, 1.95);
      gShape.closePath();
      const gGeom = new T.ExtrudeGeometry(gShape, {depth: 0.44, bevelEnabled: false});
      gGeom.translate(0, 0, -0.22);
      gGeom.rotateY(NAVE_ANG);
      const [gx, gz] = toXZ(uBay, vBay + 0.28);
      gGeom.translate(gx, 3.60, gz);
      add(gGeom, 'stone');
      addGothicWindowV(uBay, vBay, 5.85, 1.70, 2.45, 1);
    } else {
      addGothicWindowV(uBay, vBay, 3.30, 1.95, 5.00, 1);
    }
  });
  // NW Korte Korsjespoortsteeg aisle windows (w01-316)
  for (const uBay of nwBays) addGothicWindowV(uBay, wallV(uBay, -1), 3.65, 2.35, 5.85, -1);

  // Clerestory pointed-arch windows (13.60..19.10 m) over every aisle bay; over the last SE bay a round window (w02-136)
  seBays.forEach((uBay, k) => {
    if (k < seBays.length - 1) {
      addGothicWindowV(uBay, vNave1, 13.60, 2.10, 5.50, 1);
      return;
    }
    const rose = new T.CylinderGeometry(1.0, 1.0, 0.22, 12);
    rose.rotateX(Math.PI / 2);
    rose.rotateY(NAVE_ANG);
    const [rx, rz] = toXZ(uBay, vNave1);
    rose.translate(rx, 16.6, rz);
    add(rose, 'glass');
    const ring = new T.TorusGeometry(1.05, 0.12, 4, 12);
    ring.rotateY(NAVE_ANG);
    const [ox, oz] = toXZ(uBay, vNave1 + 0.16);
    ring.translate(ox, 16.6, oz);
    add(ring, 'stone');
  });
  for (const uBay of nwBays) addGothicWindowV(uBay, vNave0, 13.60, 2.25, 5.50, -1);

  // ---- 4b. South transept face on Spuistraat (w02-136, right end: u 26.64..31.78) ----
  // Brick face up to a crenellated top at 16.1 m, a 2.9 m tracery window from 5.7 to 14.6 m with a stone
  // transom at 9.3 m and a ring in its head, corner buttress turrets with pinnacles to about 19 m.
  {
    const tu0 = 26.64, tu1 = 31.78, tuc = (tu0 + tu1) / 2;
    const vT = wallV(tuc, 1);
    uvBox(tuc, 10.60, (vNave1 + vT) / 2, tu1 - tu0, 5.50, vT - vNave1, 'brick');
    uvBox(tuc, 16.10, (vNave1 + vT) / 2, tu1 - tu0 + 0.2, 0.25, vT - vNave1 + 0.2, 'stone');
    const merlons = 6;
    for (let m = 0; m < merlons; m++) {
      const um = tu0 + 0.35 + ((tu1 - tu0 - 0.7) * (m + 0.5)) / merlons;
      uvBox(um, 16.35, vT - 0.05, 0.45, 0.70, 0.40, 'brick');
    }
    addGothicWindowV(tuc, vT, 5.70, 2.90, 8.90, 1);
    uvBox(tuc, 9.25, vT + 0.10, 2.80, 0.16, 0.34, 'stone');
    const head = new T.TorusGeometry(0.62, 0.08, 4, 12);
    head.rotateY(NAVE_ANG);
    const [hx, hz] = toXZ(tuc, vT + 0.16);
    head.translate(hx, 12.75, hz);
    add(head, 'stone');
    for (const uT of [tu0, tu1 + 0.1]) {
      uvBox(uT, 0.0, vT + 0.30, 0.90, 17.20, 0.80, 'brick');
      uvBox(uT, 17.20, vT + 0.30, 1.00, 0.25, 0.90, 'stone');
      const [px, pz] = toXZ(uT, vT + 0.30);
      const sp = new T.ConeGeometry(0.42, 2.0, 4);
      sp.rotateY(NAVE_ANG + Math.PI / 4);
      sp.translate(px, 17.45 + 1.0, pz);
      add(sp, 'stone');
    }
  }

  // ---- 5. Unfinished 28.6 m SW Octagonal Neo-Gothic Tower (3DBAG idx 13) ----
  const [tx, tz] = toXZ(-9.75, -4.10);
  const towerR = 4.55;
  const towerShaft = new T.CylinderGeometry(towerR, towerR, 28.60, 8);
  towerShaft.rotateY(Math.PI / 8);
  towerShaft.translate(tx, 14.30, tz);
  add(towerShaft, 'brick');

  for (const [yBand, hBand, rPad] of [[10.50, 0.36, 0.16], [17.40, 0.36, 0.16], [24.40, 0.36, 0.16], [28.10, 0.50, 0.22]] as [number, number, number][]) {
    const band = new T.CylinderGeometry(towerR + rPad, towerR + rPad, hBand, 8);
    band.rotateY(Math.PI / 8);
    band.translate(tx, yBand + hBand / 2, tz);
    add(band, 'stone');
  }

  const cap = new T.ConeGeometry(towerR + 0.28, 1.50, 8);
  cap.rotateY(Math.PI / 8);
  cap.translate(tx, 28.60 + 0.75, tz);
  add(cap, 'slate');
  box(tx, 30.00, tz, 0.12, 1.35, 0.12, 'gold', 0);
  box(tx, 30.85, tz, 0.65, 0.12, 0.12, 'gold', 0);

  // Pointed-arch belfry lancets on the exposed outer faces of the octagonal tower
  const apothem = towerR * Math.cos(Math.PI / 8);
  for (let f = 0; f < 8; f++) {
    const fAng = (f * Math.PI) / 4;
    const fx = Math.sin(fAng), fz = Math.cos(fAng);
    if (fx > 0.25) continue;
    const wx = tx + fx * apothem;
    const wz = tz + fz * apothem;
    const faceRot = Math.atan2(fx, fz);
    box(wx, 19.0, wz, 1.45, 4.60, 0.30, 'glass', faceRot);
    box(wx, 12.2, wz, 1.35, 3.90, 0.30, 'glass', faceRot);
  }

  // SW Nave Gable Tracery Windows (facing SW along -U at u = uNave0, clear of SW tower)
  for (const vOff of [4.2, 8.8]) {
    const [sx, sz] = toXZ(uNave0, vOff);
    box(sx, 12.8, sz, 0.30, 5.80, 2.20, 'glass', NAVE_ANG);
  }

  // ---- 6. NW corner chapel (3DBAG idx 0, 4, 3, 7: 10.60..15.50 m + pitched slate roof to 17.0 m); the SE one is the transept face (4b) ----
  for (const vChap of [-6.4]) {
    uvBox(29.4, 10.60, vChap, 5.2, 4.90, 3.2, 'brick');
    uvBox(29.4, 15.50, vChap, 5.4, 0.36, 3.4, 'stone');
    const [cx, cz] = toXZ(29.4, vChap);
    const roof = new T.ConeGeometry(3.2, 1.25, 4);
    roof.rotateY(NAVE_ANG + Math.PI / 4);
    roof.translate(cx, 15.86 + 0.625, cz);
    add(roof, 'slate');
  }

  // NE Choir Gable Windows (w03-45, facing NE along +U: upper on clerestory u=32.2, lower flush on BAG wall u=32.62)
  for (const vOff of [-1.2, 3.65, 8.5]) {
    const [ux, uz] = toXZ(uNave1, vOff);
    box(ux, 12.6, uz, 0.24, 6.20, 2.20, 'glass', NAVE_ANG);
    const [lx, lz] = toXZ(32.62, vOff);
    box(lx, 4.2, lz, 0.24, 5.40, 2.20, 'glass', NAVE_ANG);
  }
}
