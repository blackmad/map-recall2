import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './netherlands-media-art-institute-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Netherlands Media Art Institute / NIMk (Keizersgracht 264, built 1715).
 * Native east/south metres from BAG pand 0363100012169113 (netherlands-media-art-institute-footprints.json).
 */
export function buildNetherlandsMediaArtInstitute(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  // Keizersgracht east front runs S = (11.868, 3.386) -> N = (12.215, -2.218) (len = 5.61 m, bearing 93.5 deg)
  const S: [number, number] = [11.868, 3.386];
  const N: [number, number] = [12.215, -2.218];
  const dx = N[0] - S[0], dz = N[1] - S[1], L = Math.hypot(dx, dz); // 5.61 m
  const ux = dx / L, uz = dz / L;
  const nx = -uz, nz = ux; // outward E (0.9981, 0.0618)
  const angE = Math.atan2(nx, nz);
  const ptE = (u: number, out = 0): [number, number] => [S[0] + ux * u + nx * out, S[1] + uz * u + nz * out];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.12) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptE(u, midOut);
    box(x, y, z, w, h, depth, c, angE);
  }

  function canalWindow(u: number, y: number, w: number, h: number) {
    const fw = 0.09;
    wallBox(u, y + fw * 0.5, w - fw, h - fw, 0.10, 'glass', 0.10);
    wallBox(u - w / 2 + fw / 2, y, fw, h, 0.18, 'stone', 0.08);
    wallBox(u + w / 2 - fw / 2, y, fw, h, 0.18, 'stone', 0.08);
    wallBox(u, y, w - fw * 2 - 0.04, fw, 0.18, 'stone', 0.08);
    wallBox(u, y + h - fw, w - fw * 2 - 0.04, fw, 0.18, 'stone', 0.08);
    wallBox(u, y + fw + 0.02, 0.07, h - fw * 2 - 0.04, 0.18, 'green', 0.08);
    wallBox(u - w / 4, y + h * 0.54, w / 2 - fw - 0.05, 0.07, 0.18, 'green', 0.08);
    wallBox(u + w / 4, y + h * 0.54, w / 2 - fw - 0.05, 0.07, 0.18, 'green', 0.08);
    wallBox(u, y - 0.12, w + 0.14, 0.12, 0.24, 'stone', 0.06);
  }

  // ---- 1. Exact BAG Shell (simplify collinear east-front vertices into 1 clean edge, < 1 mm deviation) ----
  const cleanRing = ring.slice(2, 13); // starts at N (12.215,-2.218) -> around building -> ends at S (11.868,3.386)
  const fullShape = makeShape(cleanRing);
  add(openTopPrism(fullShape, 0, 12.8), 'brick');
  add(upwardRoofPlane(fullShape, 12.8), 'slate');

  // Steep dark-slate pitched roof over front house (y = 12.8 .. 15.2 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-2.7, 12.8);
    rs.lineTo(2.7, 12.8);
    rs.lineTo(0, 15.2);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: 12.5, bevelEnabled: false});
    const [rx, rz] = ptE(L / 2, -12.6);
    add(rg, 'slate', rx, 0, rz, angE);
  }

  // ---- 2. KEIZERSGRACHT 264 FRONT (3 symmetric bays: u = 1.24, 2.80, 4.36 m) ----
  // Ground floor: 2 tall windows left & centre + wall lantern + right-bay white classical portal
  canalWindow(1.24, 0.65, 1.12, 2.95);
  canalWindow(2.80, 0.65, 1.12, 2.95);
  const [lx, lz] = ptE(2.02, 0.30);
  box(lx, 2.65, lz, 0.24, 0.48, 0.24, 'bronze', angE);

  // Right-bay white classical wooden entrance portal (u = 4.36, y = 0 .. 3.85 m)
  wallBox(4.36 - 0.56, 0, 0.22, 3.60, 0.26, 'white', 0.08);
  wallBox(4.36 + 0.56, 0, 0.22, 3.60, 0.26, 'white', 0.08);
  wallBox(4.36, 3.60, 1.50, 0.28, 0.36, 'white', 0.08);
  wallBox(4.36, 0.05, 0.90, 2.35, 0.12, 'green', 0.08);
  wallBox(4.36, 2.55, 0.90, 0.92, 0.12, 'glass', 0.08);
  wallBox(4.36, 2.40, 0.96, 0.14, 0.20, 'white', 0.06);

  // Three diminishing upper storeys (3 symmetric bays)
  for (const bu of [1.24, 2.80, 4.36]) {
    canalWindow(bu, 4.35, 1.12, 2.65);  // 1st floor
    canalWindow(bu, 7.65, 1.12, 2.15);  // 2nd floor
    canalWindow(bu, 10.45, 1.12, 1.65); // 3rd floor
  }

  // Ornate white classical wooden attic balustrade & central arched dormer crown (y = 12.80 .. 14.85 m, flush with wall at out = 0)
  const [ax, az] = ptE(L / 2, -0.45);
  box(ax, 12.80, az, 5.45, 1.85, 0.90, 'stone', angE);
  wallBox(L / 2, 12.65, 5.55, 0.26, 0.36, 'white', 0.10);
  wallBox(L / 2, 14.65, 5.55, 0.22, 0.36, 'white', 0.10);
  // Central attic window on the crown front (front of stone box is at out = 0.0)
  const [dgx, dgz] = ptE(L / 2, 0.0);
  box(dgx, 13.15, dgz, 1.25, 1.25, 0.18, 'glass', angE);
  // Projecting wooden hoist beam at apex
  const [hx, hz] = ptE(L / 2, 0.45);
  box(hx, 14.70, hz, 0.14, 0.16, 0.90, 'white', angE);
}
