import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './stadsbank-van-lening-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Stadsbank van Lening (Oudezijds Voorburgwal 300, founded 1614, expanded 1669 & 1809).
 * Native east/south metres from BAG pand 0363100012179122 (stadsbank-van-lening-footprints.json).
 *
 * Features from Gemeente Amsterdam panoramas (2025) and Wikimedia Commons StadsbankvanLening.jpg:
 * - Left 24.4 m: 7-bay historic brown-brick classical wing with white sandstone Renaissance portal,
 *   dark-green wooden shutters, white dentil cornice, and steep grey-slate hipped roof with 3 arched dormers
 * - Right 17.7 m: twin steep triangular charcoal-black brick 1669 warehouse gables with bold white
 *   horizontal speklagen, white-arched centre warehouse windows, and white coping
 * - West Nes rear wing: pale warm-grey ashlar sandstone facade with dark bluestone plinth and 3 window tiers
 */
export function buildStadsbankVanLening(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  // Oudezijds Voorburgwal ESE canal front runs S = (18.769, 21.479) -> N = (27.316, -19.728)
  const S: [number, number] = [18.769, 21.479];
  const N: [number, number] = [27.316, -19.728];
  const dx = N[0] - S[0], dz = N[1] - S[1], L = Math.hypot(dx, dz); // 42.08 m
  const ux = dx / L, uz = dz / L; // S -> N along canal
  const nx = -uz, nz = ux;        // outward ESE (bearing 101.7 deg)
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

  // ---- 1. Exact BAG Base Shell (y = 0 .. 13.2 m) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 13.2), 'brick');
  add(upwardRoofPlane(fullShape, 13.2), 'slate');

  // Watertight main pitched slate roofs matching 3DBAG LoD2.2 (y = 13.2 .. 18.8 m)
  // 1a. East canal-front hipped roof over the brown-brick wing (u in [0.4, 24.4], depth 0.5..13.5 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-6.5, 13.2);
    rs.lineTo(6.5, 13.2);
    rs.lineTo(1.2, 18.8);
    rs.lineTo(-1.2, 18.8);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: 23.6, bevelEnabled: false});
    const angU = Math.atan2(ux, uz);
    const [rx, rz] = ptE(0.6, -6.8);
    add(rg, 'slate', rx, 0, rz, angU);
  }
  // 1b. Long north wing pitched slate roof running E-W (x in [-28, 26], z in [-22.5, -12.5], y = 13.2..18.2 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-4.8, 13.2);
    rs.lineTo(4.8, 13.2);
    rs.lineTo(0, 18.2);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: 48.0, bevelEnabled: false});
    add(rg, 'slate', -26.0, 0, -17.5, Math.PI / 2);
  }

  // ---- 2. LEFT 7-BAY HISTORIC BROWN-BRICK WING (u = 0 .. 24.4 m) ----
  // White classical eaves cornice (y = 12.75 .. 13.15 m, 6 cm below roof plane)
  wallBox(12.2, 12.78, 24.1, 0.36, 0.28, 'white', 0.10);

  /** Classic Amsterdam shuttered multi-pane window (zero z-fight!). */
  function shutteredWindow(u: number, y: number, w: number, h: number, shutters = true) {
    const fw = 0.10;
    wallBox(u, y + fw * 0.5, w - fw, h - fw, 0.10, 'glass', 0.10);
    wallBox(u - w / 2 + fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u + w / 2 - fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u, y, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    wallBox(u, y + h - fw, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    // Centre vertical & horizontal glazing bars
    wallBox(u, y + fw + 0.02, 0.08, h - fw * 2 - 0.04, 0.18, 'white', 0.08);
    wallBox(u - w / 4, y + h * 0.52, w / 2 - fw - 0.06, 0.08, 0.18, 'white', 0.08);
    wallBox(u + w / 4, y + h * 0.52, w / 2 - fw - 0.06, 0.08, 0.18, 'white', 0.08);
    // Sill
    wallBox(u, y - 0.14, w + 0.18, 0.14, 0.22, 'white', 0.06);
    // Flanking dark-green wooden shutters (cleanly outside frame, +0.16 proud)
    if (shutters) {
      const sw = w * 0.34;
      wallBox(u - w / 2 - sw / 2 - 0.04, y + 0.04, sw, h - 0.08, 0.16, 'green', 0.06);
      wallBox(u + w / 2 + sw / 2 + 0.04, y + 0.04, sw, h - 0.08, 0.16, 'green', 0.06);
    }
  }

  // 7 symmetric bays across u = 0 .. 24.4 m (axes at 2.0, 5.4, 8.8, 12.2, 15.6, 19.0, 22.4)
  const wingBays = [2.0, 5.4, 8.8, 12.2, 15.6, 19.0, 22.4];
  for (let i = 0; i < wingBays.length; i++) {
    const bu = wingBays[i];
    if (i === 3) {
      // Centre bay: White sandstone Dutch Renaissance portal (y = 0 .. 6.2 m)
      wallBox(bu - 1.15, 0, 0.52, 4.4, 0.34, 'white', 0.10);
      wallBox(bu + 1.15, 0, 0.52, 4.4, 0.34, 'white', 0.10);
      wallBox(bu, 0.05, 1.72, 3.65, 0.12, 'dark', 0.08);
      // Entablature, dark inscription tablet & triangular pediment
      wallBox(bu, 4.40, 3.05, 0.42, 0.38, 'white', 0.10);
      wallBox(bu, 4.82, 2.25, 1.10, 0.30, 'white', 0.10);
      wallBox(bu, 4.98, 1.50, 0.78, 0.38, 'slate', 0.02); // dark inscription tablet
      const ps = new T.Shape();
      ps.moveTo(-1.55, 0); ps.lineTo(1.55, 0); ps.lineTo(0, 0.85); ps.closePath();
      const pg = new T.ExtrudeGeometry(ps, {depth: 0.42, bevelEnabled: false});
      const [px, pz] = ptE(bu, -0.06);
      add(pg, 'white', px, 5.92, pz, angE);
    } else {
      // Ground/souterrain windows
      shutteredWindow(bu, 0.65, 1.45, 1.85, false);
      // 1st floor tall shuttered windows
      shutteredWindow(bu, 4.05, 1.55, 2.55, true);
    }
    // 2nd & 3rd floor shuttered windows across all 7 bays
    shutteredWindow(bu, 7.55, 1.55, 2.15, true);
    shutteredWindow(bu, 10.45, 1.55, 1.75, true);
  }
  // 3 arched roof dormers on the brown-brick hipped roof ('stone' cheek box so glass has a solid host wall!)
  for (const du of [5.4, 12.2, 19.0]) {
    const [dx, dz] = ptE(du, -1.65);
    box(dx, 13.8, dz, 2.2, 2.0, 1.4, 'stone', angE);
    const roofCap = new T.CylinderGeometry(1.12, 1.12, 1.6, 12, 1, false, 0, Math.PI);
    roofCap.rotateZ(Math.PI / 2);
    roofCap.rotateY(Math.PI / 2);
    add(roofCap, 'slate', dx, 15.8, dz, angE);
    const [dgx, dgz] = ptE(du, -0.95);
    box(dgx, 14.1, dgz, 1.4, 1.35, 0.16, 'glass', angE);
  }

  // ---- 3. RIGHT TWIN-GABLE CHARCOAL-BLACK 1669 WAREHOUSES (u = 24.4 .. 42.1 m) ----
  // Charcoal-black painted brick cladding ('concrete' overridden to #2c3034, front at out = +0.16, embedded -0.10)
  wallBox(33.25, 0, 17.65, 13.15, 0.16, 'concrete', 0.10);

  // Bold white horizontal speklagen across both twin black warehouses (front at out = +0.26 -> 10 cm proud!)
  for (const sy of [2.85, 6.25, 9.65, 12.65]) {
    wallBox(33.25, sy, 17.65, 0.24, 0.26, 'white', 0.04);
  }

  // Twin steep triangular charcoal-black brick gables (u = 28.85 and u = 37.65, y = 13.15 .. 19.2 m)
  for (const gu of [28.85, 37.65]) {
    const gs = new T.Shape();
    gs.moveTo(-4.35, 0);
    gs.lineTo(4.35, 0);
    gs.lineTo(0, 6.0);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 1.2, bevelEnabled: false});
    const [gx, gz] = ptE(gu, -1.04);
    add(gg, 'concrete', gx, 13.15, gz, angE);

    // Crisp pale coping along both gable rakes ('stone' architectural coping, not window trim)
    const cs = new T.Shape();
    cs.moveTo(-4.48, -0.05);
    cs.lineTo(0, 6.25);
    cs.lineTo(4.48, -0.05);
    cs.lineTo(4.10, -0.05);
    cs.lineTo(0, 5.70);
    cs.lineTo(-4.10, -0.05);
    cs.closePath();
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.36, bevelEnabled: false});
    const [cx, cz] = ptE(gu, -0.10);
    add(cg, 'stone', cx, 13.15, cz, angE);

    // Pitched slate roof behind each twin gable
    const prs = new T.Shape();
    prs.moveTo(-4.2, 13.2); prs.lineTo(4.2, 13.2); prs.lineTo(0, 18.8); prs.closePath();
    const prg = new T.ExtrudeGeometry(prs, {depth: 12.0, bevelEnabled: false});
    const [prx, prz] = ptE(gu, -13.0);
    add(prg, 'slate', prx, 0, prz, angE);

    // Ground floor: arched centre warehouse doorway + flanking arched windows (baseOut = 0.16!)
    wallBox(gu, 0.05, 2.35, 2.55, 0.28, 'dark', 0.04);
    wallBox(gu, 2.55, 2.65, 0.24, 0.34, 'white', 0.04);
    for (const side of [-2.85, 2.85]) {
      wallBox(gu + side, 0.65, 1.25, 1.65, 0.26, 'glass', 0.04);
      wallBox(gu + side, 2.32, 1.50, 0.22, 0.34, 'white', 0.04);
    }

    // 1st & 2nd floor: tall white-framed multi-pane centre warehouse windows + flanking twin side windows
    for (const [fy, fh] of [[3.55, 2.50], [6.95, 2.45], [10.15, 2.20]] as [number, number][]) {
      // Centre arched warehouse window
      wallBox(gu, fy, 2.05, fh, 0.26, 'glass', 0.04);
      wallBox(gu, fy + fh, 2.35, 0.24, 0.34, 'white', 0.04);
      wallBox(gu, fy - 0.14, 2.35, 0.14, 0.34, 'white', 0.04);
      wallBox(gu, fy, 0.10, fh, 0.34, 'white', 0.04);
      // Flanking side windows
      for (const side of [-2.85, 2.85]) {
        wallBox(gu + side, fy + 0.10, 1.35, fh - 0.20, 0.26, 'glass', 0.04);
        wallBox(gu + side, fy + fh - 0.10, 1.60, 0.20, 0.34, 'white', 0.04);
        wallBox(gu + side, fy - 0.04, 1.60, 0.14, 0.34, 'white', 0.04);
      }
    }
    // Attic gable window (y = 14.0 .. 15.8 m)
    wallBox(gu, 14.0, 1.45, 1.75, 0.26, 'glass', 0.04);
    wallBox(gu, 15.75, 1.75, 0.20, 0.34, 'white', 0.04);
  }

  // ---- 4. WEST NES SANDSTONE REAR WING (e4 + e5, facing W 281 deg) ----
  {
    const a: [number, number] = [-28.914, -14.778];
    const c: [number, number] = [-32.415, 3.478];
    const wdx = c[0] - a[0], wdz = c[1] - a[1], wLen = Math.hypot(wdx, wdz); // 18.59 m
    const wux = wdx / wLen, wuz = wdz / wLen;
    const wnx = -wuz, wnz = wux; // outward W
    const angW = Math.atan2(wnx, wnz);
    const ptW = (u: number, out = 0): [number, number] => [a[0] + wux * u + wnx * out, a[1] + wuz * u + wnz * out];

    // Pale sandstone ashlar facade cladding (front at +0.14) + bluestone plinth ('concrete', not roof 'slate')
    const [mx, mz] = ptW(wLen / 2, 0.04);
    box(mx, 2.2, mz, wLen - 0.2, 10.9, 0.22, 'stone', angW);
    box(mx, 0, mz, wLen - 0.2, 2.2, 0.26, 'concrete', angW);
    // 5 regular bays of tall recessed windows across 3 storeys
    for (let k = 0; k < 5; k++) {
      const wu = 2.0 + k * 3.6;
      for (const [wy, wh] of [[1.4, 2.6], [5.2, 2.6], [9.0, 2.4]] as [number, number][]) {
        const [gx, gz] = ptW(wu, 0.14);
        box(gx, wy, gz, 1.65, wh, 0.18, 'glass', angW);
        const [fx, fz] = ptW(wu, 0.24);
        box(fx, wy + wh * 0.5, fz, 1.65, 0.10, 0.08, 'white', angW);
      }
    }
  }

  // ---- 5. NORTH ENGE LOMBARDSTEEG FLANK (e1: (27.316,-19.728) -> (-28.53,-23.179), facing N 3.5 deg) ----
  {
    const na: [number, number] = [27.316, -19.728];
    const nb: [number, number] = [-28.53, -23.179];
    const ndx = nb[0] - na[0], ndz = nb[1] - na[1], nLen = Math.hypot(ndx, ndz); // 55.95 m
    const nux = ndx / nLen, nuz = ndz / nLen;
    const nnx = -nuz, nnz = nux; // outward N (bearing 3.5 deg): (0.0616, -0.9981)
    const angN = Math.atan2(nnx, nnz);
    const ptN = (u: number, out = 0): [number, number] => [na[0] + nux * u + nnx * out, na[1] + nuz * u + nnz * out];
    for (let u = 4.5; u <= 51.5; u += 4.7) {
      for (const [wy, wh] of [[4.2, 2.2], [7.6, 2.0], [10.4, 1.7]] as [number, number][]) {
        const [gx, gz] = ptN(u, 0.0);
        box(gx, wy, gz, 1.35, wh, 0.20, 'glass', angN);
        const [sx, sz] = ptN(u, 0.10);
        box(sx, wy - 0.12, sz, 1.50, 0.12, 0.12, 'white', angN);
      }
    }
  }
}
