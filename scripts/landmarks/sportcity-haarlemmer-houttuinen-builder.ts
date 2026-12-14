import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './sportcity-haarlemmer-houttuinen-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * SportCity Haarlemmer Houttuinen (Haarlemmer Houttuinen 39-43, by Prinseneiland, Amsterdam).
 * BAG pand 0363100012167534 (1793): twin historic canal-district houses (3-storey pale off-white left house
 * with black Juliet balconies + 4-storey warm brown brick right house) over a continuous white-corniced
 * dark gym storefront with crisp white SPORTCITY. signage, backed by a deep 7.65 m brick gym hall.
 */
export function buildSportcityHaarlemmerHouttuinen(_w: number, _d: number, b: BuildingTools) {
  const {add, box, sign} = b;
  const ring = source.nativeRing as [number, number][];

  // ---- 1. Rear Gym Hall & Full Exact BAG Footprint Base (0..7.65 m, 3DBAG idx 11: 7.61..8.01 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 7.65), 'brick');
  add(upwardRoofPlane(baseShape, 7.65), 'concrete');

  // Streetfront orientation along Haarlemmer Houttuinen (e0 + e1, brg 43.5 deg)
  // e0: (20.1, -14.3) -> (14.9, -19.1) [left pale-white house, 7.17 m]
  // e1: (14.9, -19.1) -> (9.7, -24.0)  [right brown-brick house, 7.13 m]
  const pLeft = ring[0];  // [20.1, -14.3]
  const pMid = ring[1];   // [14.9, -19.1]
  const pRight = ring[2]; // [9.7, -24.0]
  const dx = pRight[0] - pLeft[0], dz = pRight[1] - pLeft[1];
  const fullLen = Math.hypot(dx, dz);
  const ux = dx / fullLen, uz = dz / fullLen; // left -> right along streetfront
  const nx = -uz, nz = ux;                    // outward street normal (NE, brg ~43.5 deg)
  const frontAng = Math.atan2(nx, nz);

  const pt = (u: number, out = 0): [number, number] => [
    pLeft[0] + ux * u + nx * out,
    pLeft[1] + uz * u + nz * out,
  ];

  // Helper for watertight pitched roof prism along streetfront U from u0 to u1
  function addPitchedRoof(u0: number, u1: number, depth: number, yEaves: number, yRidge: number) {
    const shape = new T.Shape([
      new T.Vector2(0, yEaves),
      new T.Vector2(depth, yEaves),
      new T.Vector2(depth / 2, yRidge),
    ]);
    const g = new T.ExtrudeGeometry(shape, {depth: u1 - u0, bevelEnabled: false});
    // Local +Z is u-u0; rotate so local +Z -> (ux, uz) and local +X -> (-nx, -nz) (inward)
    const m = new T.Matrix4().makeBasis(
      new T.Vector3(-nx, 0, -nz),
      new T.Vector3(0, 1, 0),
      new T.Vector3(ux, 0, uz),
    );
    g.applyMatrix4(m);
    const [sx, sz] = pt(u0, 0);
    g.translate(sx, 0, sz);
    g.computeVertexNormals();
    add(g, 'slate');
  }

  const leftLen = Math.hypot(pMid[0] - pLeft[0], pMid[1] - pLeft[1]);
  const rightLen = fullLen - leftLen;
  const frontDepth = 11.2;

  // ---- 2. Left Twin House (Pale Off-White Horizontal Cladding, 0..11.00 m + Pitched Roof to 14.10 m) ----
  const [lx, lz] = pt(leftLen / 2, -frontDepth / 2);
  // Front pale off-white house body (0..11.00 m, slightly proud 4 cm on front so it reads crisp white!)
  const [lfx, lfz] = pt(leftLen / 2, 0.04);
  box(lfx, 3.65, lfz, leftLen - 0.08, 7.35, 0.24, 'white', frontAng);
  box(lx, 7.65, lz, leftLen - 0.10, 3.35, frontDepth, 'white', frontAng);
  // Crisp white upper eaves cornice (10.62..11.00 m -> cleanly below roof eaves!)
  const [lcx, lcz] = pt(leftLen / 2, 0.14);
  box(lcx, 10.62, lcz, leftLen - 0.12, 0.38, 0.32, 'white', frontAng);
  // Watertight pitched slate roof (3DBAG idx 8 & 12: 11.00..14.10 m)
  addPitchedRoof(0.05, leftLen - 0.05, frontDepth, 11.00, 14.10);

  // ---- 3. Right Twin House (Warm Brown Brick, 0..13.90 m + Pitched Roof to 17.40 m) ----
  const [rx, rz] = pt(leftLen + rightLen / 2, -frontDepth / 2);
  box(rx, 7.65, rz, rightLen - 0.10, 6.25, frontDepth, 'brick', frontAng);
  // Crisp white upper eaves cornice (13.52..13.90 m -> cleanly below roof eaves!)
  const [rcx, rcz] = pt(leftLen + rightLen / 2, 0.14);
  box(rcx, 13.52, rcz, rightLen - 0.12, 0.38, 0.32, 'white', frontAng);
  // Watertight pitched slate roof (3DBAG idx 6 & 7: 13.90..17.40 m)
  addPitchedRoof(leftLen + 0.05, fullLen - 0.05, frontDepth, 13.90, 17.40);

  // ---- 4. Continuous White-Corniced Dark SportCity Gym Storefront (0..3.65 m) ----
  // White storefront fascia cornice running across both houses (3.35..3.72 m)
  const [scx, scz] = pt(fullLen / 2, 0.16);
  box(scx, 3.35, scz, fullLen + 0.04, 0.36, 0.36, 'white', frontAng);
  // White storefront vertical pilasters separating the left & right gym windows & entrance doors
  for (const uPil of [0.22, 3.85, 5.45, 7.15, 8.95, 10.65, fullLen - 0.22]) {
    const [px, pz] = pt(uPil, 0.10);
    box(px, 0.0, pz, 0.34, 3.35, 0.28, 'white', frontAng);
  }
  // Left big dark SportCity gym window (u: 0.40..3.68, y: 0.15..3.30) + secondary dark door bay
  const [sw1x, sw1z] = pt(2.04, 0.02);
  box(sw1x, 0.15, sw1z, 3.25, 3.15, 0.22, 'dark', frontAng);
  const [sw1bx, sw1bz] = pt(4.65, 0.02);
  box(sw1bx, 0.15, sw1bz, 1.25, 3.15, 0.22, 'dark', frontAng);
  // Right big dark SportCity gym window (u: 10.82..14.08, y: 0.15..3.30) + entrance door
  const [sw2x, sw2z] = pt(12.45, 0.02);
  box(sw2x, 0.15, sw2z, 3.20, 3.15, 0.22, 'dark', frontAng);
  const [sw2bx, sw2bz] = pt(9.80, 0.02);
  box(sw2bx, 0.15, sw2bz, 1.35, 3.15, 0.22, 'glass', frontAng);

  // Crisp white SPORTCITY. signs via sign-font-atlas right on the dark storefront fascia!
  const [sg1x, sg1z] = pt(2.04, 0.16);
  sign('SPORTCITY.', sg1x, 2.72, sg1z, 0.055, 'white', 2.8, frontAng);
  const [sg2x, sg2z] = pt(12.45, 0.16);
  sign('SPORTCITY', sg2x, 2.78, sg2z, 0.042, 'white', 2.4, frontAng);

  // ---- 5. Upper Windows & Black Iron Juliet Balconies (w02-43: 3+3 bays) ----
  // Left pale-white house: 3 bays × 2 upper storeys (1st floor tall with black Juliet balconies + 2nd floor)
  for (let k = 0; k < 3; k++) {
    const u = 1.25 + k * 2.30;
    const [wx, wz] = pt(u, 0.08);
    // 1st floor tall dark-framed window (4.35..7.10 m)
    box(wx, 4.35, wz, 1.55, 2.75, 0.26, 'glass', frontAng);
    // Black iron Juliet balcony railing (4.35..5.25 m, protruding 20 cm)
    const [bx, bz] = pt(u, 0.26);
    box(bx, 5.20, bz, 1.72, 0.06, 0.06, 'dark', frontAng);
    box(bx, 4.40, bz, 1.72, 0.06, 0.06, 'dark', frontAng);
    for (let bar = -3; bar <= 3; bar++) {
      const [barx, barz] = pt(u + bar * 0.25, 0.26);
      box(barx, 4.40, barz, 0.04, 0.82, 0.04, 'dark', frontAng);
    }
    // 2nd floor window (8.00..9.90 m)
    box(wx, 8.00, wz, 1.55, 1.90, 0.26, 'glass', frontAng);
  }

  // Right brown-brick house: 3 bays × 3 upper storeys (1st, 2nd, 3rd floors with crisp white sills)
  for (let k = 0; k < 3; k++) {
    const u = leftLen + 1.25 + k * 2.30;
    const [wx, wz] = pt(u, 0.02);
    for (const [y0, h] of [[4.35, 2.75], [8.00, 2.20], [11.05, 1.75]] as [number, number][]) {
      box(wx, y0, wz, 1.60, h, 0.24, 'glass', frontAng);
      const [sx, sz] = pt(u, 0.08);
      box(sx, y0 - 0.14, sz, 1.78, 0.14, 0.24, 'white', frontAng);
    }
  }

  // ---- 6. Rear Courtyard Wall Windows (w01-313, e2 & e3) ----
  for (const idx of [2, 3, 13, 15]) {
    const a = ring[idx], c = ring[(idx + 1) % ring.length];
    const edx = c[0] - a[0], edz = c[1] - a[1], len = Math.hypot(edx, edz);
    if (len < 6.0) continue;
    const eux = edx / len, euz = edz / len;
    const enx = -euz, enz = eux;
    const eAng = Math.atan2(enx, enz);
    const bays = Math.max(2, Math.round((len - 2.4) / 4.2));
    const bayW = (len - 2.4) / bays;
    for (const [y0, h] of [[0.65, 2.45], [4.15, 2.35]] as [number, number][]) {
      for (let k = 0; k < bays; k++) {
        const u = 1.2 + (k + 0.5) * bayW;
        box(a[0] + eux * u, y0, a[1] + euz * u, Math.max(1.2, bayW - 0.85), h, 0.22, 'glass', eAng);
      }
    }
  }
}
