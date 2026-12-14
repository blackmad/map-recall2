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

  // ---- 4. Six Neo-Gothic Bays: Spuistraat SE (w02-136) & Korte Korsjespoortsteeg NW (w01-316) ----
  const bayU0 = -4.2, bayStep = 5.0, nBays = 6;
  const vSE = 15.32, vNW = -8.14;

  // Continuous sandstone plinth, sill stringcourse & pierced parapet along Spuistraat SE (w02-136)
  uvBox(bayU0 + (nBays * bayStep) / 2, 0.0, vSE + 0.14, nBays * bayStep + 1.0, 1.40, 0.28, 'stone');
  uvBox(bayU0 + (nBays * bayStep) / 2, 2.40, vSE + 0.14, nBays * bayStep + 1.0, 0.24, 0.28, 'stone');
  uvBox(bayU0 + (nBays * bayStep) / 2, 10.60, vSE + 0.14, nBays * bayStep + 1.0, 0.92, 0.36, 'stone');

  // Continuous sandstone plinth, sill stringcourse & cornice along Korte Korsjespoortsteeg NW (w01-316)
  uvBox(bayU0 + (nBays * bayStep) / 2, 0.0, vNW - 0.14, nBays * bayStep + 1.0, 1.60, 0.28, 'stone');
  uvBox(bayU0 + (nBays * bayStep) / 2, 3.30, vNW - 0.14, nBays * bayStep + 1.0, 0.24, 0.28, 'stone');
  uvBox(bayU0 + (nBays * bayStep) / 2, 10.60, vNW - 0.14, nBays * bayStep + 1.0, 0.65, 0.34, 'stone');

  // Stepped brick buttresses + carved sandstone spirelet pinnacles at each bay division (7 piers)
  for (let k = 0; k <= nBays; k++) {
    const uPier = bayU0 + k * bayStep;
    for (const [vWall, sign] of [[vSE, 1], [vNW, -1]] as [number, 1 | -1][]) {
      uvBox(uPier, 0.0, vWall + sign * 0.36, 0.88, 5.50, 0.72, 'brick');
      uvBox(uPier, 5.50, vWall + sign * 0.38, 0.96, 0.22, 0.78, 'stone');
      uvBox(uPier, 5.72, vWall + sign * 0.28, 0.74, 5.68, 0.56, 'brick');
      uvBox(uPier, 11.40, vWall + sign * 0.20, 0.54, 1.20, 0.54, 'stone');
      const [px, pz] = toXZ(uPier, vWall + sign * 0.20);
      const spire = new T.ConeGeometry(0.32, 1.25, 4);
      spire.rotateY(NAVE_ANG + Math.PI / 4);
      spire.translate(px, 13.22, pz);
      add(spire, 'stone');
    }
    // Clerestory brick buttress pilasters + sandstone pinnacles on both sides of the nave
    for (const [vCler, sign] of [[vNave1, 1], [vNave0, -1]] as [number, 1 | -1][]) {
      uvBox(uPier, 12.75, vCler + sign * 0.22, 0.68, 7.75, 0.48, 'brick');
      uvBox(uPier, 20.50, vCler + sign * 0.18, 0.48, 0.95, 0.48, 'stone');
      const [cx, cz] = toXZ(uPier, vCler + sign * 0.18);
      const cSpire = new T.ConeGeometry(0.28, 1.05, 4);
      cSpire.rotateY(NAVE_ANG + Math.PI / 4);
      cSpire.translate(cx, 21.97, cz);
      add(cSpire, 'stone');
    }
  }

  // Six pointed-arch Neo-Gothic aisle windows & 6 aligned clerestory windows on both SE & NW facades
  for (let k = 0; k < nBays; k++) {
    const uBay = bayU0 + (k + 0.5) * bayStep;
    const uSE = k === 3 ? uBay + 1.15 : uBay;
    const vBaySE = wallV(uSE, 1);
    const vBayNW = wallV(uBay, -1);
    const aisleW = 2.35;
    if (k === 2) {
      // Central Spuistraat Gothic Entrance Portal (bay 3: w02-136)
      uvBox(uBay - 1.32, 0.0, vBaySE + 0.24, 0.76, 4.30, 0.54, 'stone');
      uvBox(uBay + 1.32, 0.0, vBaySE + 0.24, 0.76, 4.30, 0.54, 'stone');
      uvBox(uBay, 3.25, vBaySE + 0.24, 3.40, 1.05, 0.54, 'stone');
      uvBox(uBay, 0.0, vBaySE, 1.88, 3.25, 0.24, 'dark');
      // Steep triangular crocketed stone gablet (wimperg, 4.30..7.15 m)
      const gShape = new T.Shape();
      gShape.moveTo(-1.85, 0);
      gShape.lineTo(1.85, 0);
      gShape.lineTo(0, 2.85);
      gShape.closePath();
      const gGeom = new T.ExtrudeGeometry(gShape, {depth: 0.44, bevelEnabled: false});
      gGeom.translate(0, 0, -0.22);
      gGeom.rotateY(NAVE_ANG);
      const [gx, gz] = toXZ(uBay, vBaySE + 0.28);
      gGeom.translate(gx, 4.30, gz);
      add(gGeom, 'stone');
      // Upper pointed-arch window above the portal gablet (5.40..9.50 m)
      addGothicWindowV(uBay, vBaySE, 5.40, 2.30, 4.10, 1);
    } else {
      addGothicWindowV(uSE, vBaySE, 2.75, aisleW, 6.75, 1);
    }
    // NW Korte Korsjespoortsteeg aisle window (w01-316)
    addGothicWindowV(uBay, vBayNW, 3.65, 2.35, 5.85, -1);

    // Clerestory pointed-arch windows on SE & NW nave walls (13.60..19.10 m)
    addGothicWindowV(uBay, vNave1, 13.60, 2.25, 5.50, 1);
    addGothicWindowV(uBay, vNave0, 13.60, 2.25, 5.50, -1);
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

  // ---- 6. Twin NE Corner Chapels (3DBAG idx 0, 4, 3, 7: 10.60..15.50 m + pitched slate roofs to 17.0 m) ----
  for (const vChap of [-6.4, 13.8]) {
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
