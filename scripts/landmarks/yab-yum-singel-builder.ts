import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './yab-yum-singel-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Singel 295–305 (historic 17th/18th-century four-house canal ensemble, former Yab Yum / Hotel Estheréa).
 * Native east/south metres from BAG pand 0363100012171294 (yab-yum-singel-footprints.json).
 *
 * Verified bay-for-bay against rectified panorama w01-276 (2025-06-16):
 * - Four joined 3-bay Amsterdam canal houses (12 vertical window axes across 21.96 m)
 * - Ground floor: raised bluestone stoops with dark iron railings and curved navy-blue awnings across all 4 houses
 * - Four diminishing upper storeys of white-framed multi-pane sash windows
 * - House #2 (u 5.5..11.0 m): stepped/neck gable (halsgevel) rising above the eaves with white scroll coping and attic window
 * - Houses #1, #3, #4: deep projecting white classical wooden cornices with brackets
 * - Spuistraat rear (w02-100): twin 3-bay shopfronts (white left, terracotta-red right) under 3 upper storeys
 */
export function buildYabYumSingel(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  const N: [number, number] = [-5.943, -11.942];
  const S: [number, number] = [-8.436, 9.877];
  const dx = S[0] - N[0], dz = S[1] - N[1], L = Math.hypot(dx, dz); // 21.96 m
  const ux = dx / L, uz = dz / L; // N -> S along Singel
  const nx = -uz, nz = ux;        // outward W (bearing 276.5 deg)
  const angW = Math.atan2(nx, nz);
  const ptW = (u: number, out = 0): [number, number] => [N[0] + ux * u + nx * out, N[1] + uz * u + nz * out];

  const S2: [number, number] = [20.564, 8.691];
  const N2: [number, number] = [22.229, -1.064];
  const edx = N2[0] - S2[0], edz = N2[1] - S2[1], LE = Math.hypot(edx, edz); // 9.90 m
  const eux = edx / LE, euz = edz / LE;
  const enx = -euz, enz = eux; // outward E
  const angE = Math.atan2(enx, enz);
  const ptE = (u: number, out = 0): [number, number] => [S2[0] + eux * u + enx * out, S2[1] + euz * u + enz * out];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function wallBox(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    u: number,
    y: number,
    w: number,
    h: number,
    proud: number,
    c: Colour,
    embed = 0.12
  ) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptFn(u, midOut);
    box(x, y, z, w, h, depth, c, ang);
  }

  /** Crisp white-framed Amsterdam multi-pane sash window (zero z-fight!). */
  function sashWindow(
    ptFn: (u: number, out?: number) => [number, number],
    ang: number,
    u: number,
    y: number,
    w: number,
    h: number
  ) {
    const fw = 0.09;
    wallBox(ptFn, ang, u, y + fw * 0.5, w - fw, h - fw, 0.10, 'glass', 0.10);
    wallBox(ptFn, ang, u - w / 2 + fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u + w / 2 - fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u, y, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u, y + h - fw, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u, y + fw + 0.02, 0.07, h - fw * 2 - 0.04, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u - w / 4, y + h * 0.56, w / 2 - fw - 0.05, 0.07, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u + w / 4, y + h * 0.56, w / 2 - fw - 0.05, 0.07, 0.18, 'white', 0.08);
    wallBox(ptFn, ang, u, y - 0.12, w + 0.14, 0.12, 0.22, 'stone', 0.06);
  }

  // ---- 1. Exact BAG Footprint Shell (0..1.0 m bluestone plinth, 1.0..15.6 m dark-brown brick) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 1.0), 'concrete');
  add(openTopPrism(fullShape, 1.0, 15.6), 'brick');
  add(upwardRoofPlane(fullShape, 15.6), 'slate');

  // Watertight steep dark-slate hipped roof over the Singel front block (y = 15.6 .. 19.6 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-6.2, 15.6);
    rs.lineTo(6.2, 15.6);
    rs.lineTo(1.8, 19.6);
    rs.lineTo(-1.8, 19.6);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: 21.4, bevelEnabled: false});
    const angU = Math.atan2(ux, uz);
    const [rx, rz] = ptW(0.3, -6.5);
    add(rg, 'slate', rx, 0, rz, angU);
  }

  // ---- 2. SINGEL WEST CANAL FRONT: 4 joined 3-bay canal houses (12 axes, 4 upper storeys) ----
  // Houses #1 (0..5.5), #3 (11.0..16.5), #4 (16.5..21.96): deep white projecting classical cornices
  for (const [u0, u1] of [[0.1, 5.45], [11.0, 21.85]]) {
    wallBox(ptW, angW, (u0 + u1) / 2, 15.10, u1 - u0, 0.44, 0.44, 'white', 0.10);
    wallBox(ptW, angW, (u0 + u1) / 2, 14.85, u1 - u0, 0.22, 0.26, 'white', 0.10);
  }

  // House #2 (u = 5.5..11.0, center = 8.23): classic Amsterdam neck gable (halsgevel) rising y = 15.6..18.8 m!
  {
    const gu = 8.23;
    const [gx, gz] = ptW(gu, -0.55);
    box(gx, 15.6, gz, 2.55, 2.75, 1.15, 'brick', angW);
    // White stone pediment & scroll-claw shoulders on the neck gable
    box(gx, 18.35, gz, 2.85, 0.24, 1.30, 'stone', angW);
    for (const side of [-1.65, 1.65]) {
      const [cx, cz] = ptW(gu + side, -0.20);
      box(cx, 15.6, cz, 0.72, 1.15, 0.48, 'stone', angW);
    }
    // Central attic window in the neck gable (y = 16.0..17.6 m)
    sashWindow(ptW, angW, gu, 16.05, 1.25, 1.55);
  }

  // 12 symmetrical window axes across L = 21.96 m (center = 10.98, pitch = 1.72 m -> 1.52..20.44 m)
  const step = 1.72;
  const uStart = 10.98 - 5.5 * step; // 1.52 m -> last bay = 20.44 m
  for (let i = 0; i < 12; i++) {
    const bu = uStart + i * step;
    // Ground floor: entrance doors at bays 3 & 8 with raised bluestone stoops, windows elsewhere
    if (i === 3 || i === 8) {
      wallBox(ptW, angW, bu, 0.85, 1.20, 2.30, 0.10, 'dark', 0.08);
      const [stX, stZ] = ptW(bu, 0.55);
      box(stX, 0, stZ, 2.10, 0.85, 1.10, 'concrete', angW);
      const [st2X, st2Z] = ptW(bu, 1.22);
      box(st2X, 0, st2Z, 2.10, 0.42, 0.42, 'concrete', angW);
      for (const side of [-0.98, 0.98]) {
        const [rx, rz] = ptW(bu + side, 0.72);
        box(rx, 0.85, rz, 0.06, 0.85, 1.15, 'bronze', angW);
      }
    } else {
      sashWindow(ptW, angW, bu, 1.05, 1.18, 2.10);
    }

    // Curved navy-blue fabric awning over each bay (closed box-and-arch valance so zero open loops!)
    const [vx, vz] = ptW(bu, 0.52);
    box(vx, 3.25, vz, 1.62, 0.55, 1.04, 'blue', angW);
    const [fx, fz] = ptW(bu, 1.02);
    box(fx, 2.95, fz, 1.62, 0.30, 0.08, 'blue', angW);

    // 4 diminishing upper storeys of white-framed multi-pane sash windows
    sashWindow(ptW, angW, bu, 4.35, 1.20, 2.15);  // 1st floor
    sashWindow(ptW, angW, bu, 7.25, 1.20, 1.95);  // 2nd floor
    sashWindow(ptW, angW, bu, 10.05, 1.20, 1.70); // 3rd floor
    sashWindow(ptW, angW, bu, 12.55, 1.20, 1.40); // 4th floor
  }

  // ---- 3. SPUISTRAAT EAST REAR FRONT (9.90 m, twin shopfronts + 3 upper storeys) ----
  wallBox(ptE, angE, 2.6, 0.05, 4.1, 3.45, 0.14, 'white', 0.08);
  wallBox(ptE, angE, 2.6, 0.45, 3.3, 2.65, 0.22, 'glass', 0.04);
  wallBox(ptE, angE, 7.3, 0.05, 4.1, 3.45, 0.14, 'red', 0.08);
  wallBox(ptE, angE, 7.8, 0.55, 2.3, 2.45, 0.22, 'glass', 0.04);
  wallBox(ptE, angE, LE / 2, 15.10, LE - 0.10, 0.36, 0.28, 'white', 0.10);
  for (const eu of [1.5, 3.8, 6.1, 8.4]) {
    sashWindow(ptE, angE, eu, 4.85, 1.35, 2.45);
    sashWindow(ptE, angE, eu, 8.35, 1.35, 2.05);
    sashWindow(ptE, angE, eu, 11.55, 1.35, 1.65);
  }
}
