import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './museum-geelvinck-hinlopen-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Museum Geelvinck-Hinlopen (Herengracht 518, built 1687).
 * Native east/south metres from BAG pand 0363100012167981 (museum-geelvinck-hinlopen-footprints.json).
 */
export function buildMuseumGeelvinckHinlopen(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  // Herengracht NNE canal front e79: E = (12.188, -18.226) -> W = (-2.227, -21.593) (len = 14.80 m, bearing 13.1 deg)
  const E: [number, number] = [12.188, -18.226];
  const W: [number, number] = [-2.227, -21.593];
  const dx = W[0] - E[0], dz = W[1] - E[1], L = Math.hypot(dx, dz); // 14.80 m
  const ux = dx / L, uz = dz / L; // E -> W (left -> right when facing facade from canal!)
  const nx = -uz, nz = ux;        // outward NNE (0.2275, -0.9738)
  const angN = Math.atan2(nx, nz);

  const ptN = (u: number, out = 0): [number, number] => [E[0] + ux * u + nx * out, E[1] + uz * u + nz * out];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.12) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptN(u, midOut);
    box(x, y, z, w, h, depth, c, angN);
  }

  /** Cream-framed canal mansion window with dark-green cross mullions (zero z-fight!). */
  function mansionWindow(u: number, y: number, w: number, h: number) {
    const fw = 0.11;
    wallBox(u, y + fw * 0.5, w - fw, h - fw, 0.10, 'glass', 0.10);
    wallBox(u - w / 2 + fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u + w / 2 - fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u, y, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    wallBox(u, y + h - fw, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    // Dark-green inner cross mullions (+0.18 proud)
    wallBox(u, y + fw + 0.02, 0.09, h - fw * 2 - 0.04, 0.18, 'green', 0.08);
    wallBox(u - w / 4, y + h * 0.62, w / 2 - fw - 0.06, 0.09, 0.18, 'green', 0.08);
    wallBox(u + w / 4, y + h * 0.62, w / 2 - fw - 0.06, 0.09, 0.18, 'green', 0.08);
    // Crisp white stone sill
    wallBox(u, y - 0.14, w + 0.18, 0.14, 0.24, 'white', 0.06);
  }

  // ---- 1. Exact BAG Shell (0..2.2 m pale bluestone plinth, 2.2..15.6 m plum-brown brick) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 2.2), 'concrete');
  add(openTopPrism(fullShape, 2.2, 15.6), 'brick');
  add(upwardRoofPlane(fullShape, 15.6), 'slate');

  // Watertight steep dark-slate hipped roof (y = 15.6 .. 18.2 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-7.8, 15.6);
    rs.lineTo(7.8, 15.6);
    rs.lineTo(2.4, 18.2);
    rs.lineTo(-2.4, 18.2);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: 14.2, bevelEnabled: false});
    const angU = Math.atan2(ux, uz);
    const [rx, rz] = ptN(0.3, -8.2);
    add(rg, 'slate', rx, 0, rz, angU);
  }

  // ---- 2. Monumental Cream Classical Console Cornice (y = 14.1 .. 15.5 m) ----
  wallBox(L / 2, 14.15, L - 0.08, 0.24, 0.22, 'white', 0.10);
  wallBox(L / 2, 14.39, L - 0.08, 0.72, 0.16, 'white', 0.10);
  wallBox(L / 2, 15.11, L - 0.04, 0.42, 0.48, 'white', 0.10);
  // Four large carved classical scroll consoles evenly spaced between the 5 bays
  for (const cu of [3.35, 6.05, 8.75, 11.45]) {
    wallBox(cu, 14.00, 0.62, 1.12, 0.46, 'stone', 0.06);
  }

  // ---- 3. Five Symmetrical Mansion Bays (center = 7.40, pitch = 2.70 m) ----
  const bays = [2.0, 4.7, 7.4, 10.1, 12.8];
  for (let i = 0; i < bays.length; i++) {
    const bu = bays[i];
    if (i === 2) {
      // Centre bay: Symmetrical double bluestone stoop (bordestrap) + classical cream sandstone portal
      const [ldX, ldZ] = ptN(bu, 0.90);
      box(ldX, 0, ldZ, 3.60, 1.85, 1.80, 'concrete', angN);
      // Symmetrical left & right stair flights stepping down to pavement
      for (const side of [-1, 1]) {
        for (let step = 0; step < 3; step++) {
          const [sx, sz] = ptN(bu + side * (2.15 + step * 0.55), 0.75);
          box(sx, 0, sz, 0.55, 1.45 - step * 0.45, 1.35, 'concrete', angN);
        }
      }
      // Wrought-iron stoop railing ('bronze' metalwork)
      const [rlX, rlZ] = ptN(bu, 1.72);
      box(rlX, 1.85, rlZ, 3.65, 0.08, 0.08, 'bronze', angN);
      box(rlX, 2.72, rlZ, 3.65, 0.08, 0.08, 'bronze', angN);
      for (let du = -1.7; du <= 1.71; du += 0.56) {
        const [px, pz] = ptN(bu + du, 1.72);
        box(px, 1.85, pz, 0.05, 0.90, 0.05, 'bronze', angN);
      }

      // Classical cream sandstone entrance portal (y = 1.85 .. 6.65 m)
      wallBox(bu - 1.15, 1.85, 0.52, 4.35, 0.34, 'white', 0.10);
      wallBox(bu + 1.15, 1.85, 0.52, 4.35, 0.34, 'white', 0.10);
      wallBox(bu, 6.20, 3.15, 0.45, 0.46, 'white', 0.10);
      // Twin dark-green panelled doors + arched fanlight
      wallBox(bu, 1.90, 1.68, 3.05, 0.14, 'green', 0.08);
      wallBox(bu, 1.90, 0.10, 3.05, 0.22, 'dark', 0.04);
      wallBox(bu, 5.15, 1.68, 0.95, 0.14, 'glass', 0.08);
      wallBox(bu, 4.98, 1.78, 0.16, 0.24, 'white', 0.06);
      // Flanking wall lanterns
      for (const side of [-1.62, 1.62]) {
        const [lx, lz] = ptN(bu + side, 0.34);
        box(lx, 5.05, lz, 0.28, 0.55, 0.28, 'bronze', angN);
      }
      // Sculpted gold-and-cream coat-of-arms cartouche above portal cornice (y = 6.72 m, cleanly below 1st-floor sill at 7.15)
      const [cx, cz] = ptN(bu, 0.24);
      const shield = new T.CylinderGeometry(0.28, 0.28, 0.16, 14);
      shield.rotateX(Math.PI / 2);
      add(shield, 'gold', cx, 6.76, cz, angN);
    } else {
      // Bel-etage tall windows on the 4 outer bays
      mansionWindow(bu, 2.55, 1.62, 3.45);
    }
    // 1st floor (y = 7.15..10.05) and 2nd floor (y = 10.95..13.25) across all 5 bays
    mansionWindow(bu, 7.15, 1.62, 2.90);
    mansionWindow(bu, 10.95, 1.62, 2.30);
  }
  // Basement side door on far right of bluestone plinth (u = 12.8 m)
  wallBox(12.8, 0.10, 1.45, 1.95, 0.10, 'green', 0.08);
}
