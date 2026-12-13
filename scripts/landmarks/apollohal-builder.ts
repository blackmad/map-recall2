import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './apollohal-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Apollohal (Apollolaan 2 / Stadionweg, Albert Boeken & W. Zweedijk, 1934, Rijksmonument 527829).
 * Native east/south metres from BAG pand 0363100012134507 (apollohal-footprints.json).
 */
export function buildApollohal(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  const O: [number, number] = [-36.833, -16.094];
  const SE_SW: [number, number] = [20.687, 55.556];
  const SE_NE: [number, number] = [53.57, 29.157];

  const duX = SE_SW[0] - O[0], duZ = SE_SW[1] - O[1], L = Math.hypot(duX, duZ); // 91.90 m
  const ux = duX / L, uz = duZ / L;
  const dvX = SE_NE[0] - SE_SW[0], dvZ = SE_NE[1] - SE_SW[1], W = Math.hypot(dvX, dvZ); // 42.17 m
  const vx = dvX / W, vz = dvZ / W;

  const nSWx = -vx, nSWz = -vz; // bearing 231.2 deg (Stadionweg)
  const nNEx = vx, nNEz = vz;   // bearing 51.2 deg (Apollo Hotel / canal)
  const nNWx = -ux, nNWz = -uz; // bearing 321.2 deg (Apollolaan)
  const nSEx = ux, nSEz = uz;   // bearing 141.2 deg (SE glass end)

  const angSW = Math.atan2(nSWx, nSWz);
  const angNE = Math.atan2(nNEx, nNEz);
  const angNW = Math.atan2(nNWx, nNWz);
  const angSE = Math.atan2(nSEx, nSEz);

  const ptUV = (u: number, v: number): [number, number] => [O[0] + ux * u + vx * v, O[1] + uz * u + vz * v];

  const EAVE_Y = 12.1;
  const RIDGE_Y = 14.5;
  const vaultY = (v: number) => {
    const t = (v - W / 2) / (W / 2);
    return EAVE_Y + (RIDGE_Y - EAVE_Y) * Math.max(0, 1 - t * t);
  };

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Base Footprint (0..3.6 m low podium/annexes) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 3.6), 'ochre');
  add(upwardRoofPlane(fullShape, 3.6), 'concrete');

  // ---- 2. Main Sports Hall Volume ----
  // Lower solid hall base (3.6 .. 5.2 m) in warm pale sand-brick ('ochre'), inset on NW (u = 0.18) behind plaster band
  const hallPts: [number, number][] = [
    ptUV(0.18, 0.05),
    ptUV(91.85, 0.05),
    ptUV(91.85, 42.10),
    ptUV(0.18, 42.10),
  ];
  const hallShape = makeShape(hallPts);
  add(openTopPrism(hallShape, 3.6, 5.2), 'ochre');
  add(upwardRoofPlane(hallShape, 5.2), 'concrete');

  // Upper hall structural backing shell (5.2 .. 12.1 m) in pale concrete (inset 15 cm behind curtain walls)
  const hallUpperPts: [number, number][] = [
    ptUV(0.20, 0.20),
    ptUV(91.70, 0.20),
    ptUV(91.70, 41.95),
    ptUV(0.20, 41.95),
  ];
  const hallUpperShape = makeShape(hallUpperPts);
  add(openTopPrism(hallUpperShape, 5.2, EAVE_Y), 'concrete');
  add(upwardRoofPlane(hallUpperShape, EAVE_Y), 'slate');

  // ---- 3. Watertight Curved Barrel-Vault Roof (closed ExtrudeGeometry -> 0 open boundary loops!) ----
  const nArc = 16;
  const fasciaT = 0.44;
  {
    const rs = new T.Shape();
    const v0 = -0.45, v1 = W + 0.45;
    // Trace top curve left->right, then bottom curve right->left to form a closed arch-slab cross-section
    for (let i = 0; i <= nArc; i++) {
      const vv = v0 + ((v1 - v0) * i) / nArc;
      const yy = vaultY(Math.max(0, Math.min(W, vv))) + fasciaT;
      if (i === 0) rs.moveTo(vv - W / 2, yy);
      else rs.lineTo(vv - W / 2, yy);
    }
    for (let i = nArc; i >= 0; i--) {
      const vv = v0 + ((v1 - v0) * i) / nArc;
      const yy = vaultY(Math.max(0, Math.min(W, vv)));
      rs.lineTo(vv - W / 2, yy);
    }
    rs.closePath();
    // Extrude along local +Z (= SE direction angSE, length L + 0.90)
    // Wait: when rotated by angSE, local +Z -> (nSEx, nSEz) = (+ux, +uz), and local +X -> (+nSEz, -nSEx) = (+uz, -ux) = (-vx, -vz)?
    // Check: ux = 0.6259, uz = 0.7799 -> (+uz, -ux) = (0.7799, -0.6259) = (+vx, +vz)!! EXACT MATCH!
    const rg = new T.ExtrudeGeometry(rs, {depth: L + 0.90, bevelEnabled: false});
    const [rx, rz] = ptUV(-0.45, W / 2);
    add(rg, 'slate', rx, 0, rz, angSE);

    // Crisp overhanging white fascia strips on all 4 edges (proud of roof edges by 6 cm)
    const swF = ptUV(L / 2, -0.46);
    box(swF[0], EAVE_Y - 0.02, swF[1], L + 0.94, fasciaT + 0.04, 0.14, 'white', angSW);
    const neF = ptUV(L / 2, W + 0.46);
    box(neF[0], EAVE_Y - 0.02, neF[1], L + 0.94, fasciaT + 0.04, 0.14, 'white', angNE);
  }

  /** Watertight extruded arched end-wall or glazing panel along uPos (thickness depth along +u). */
  function addExtrudedArch(uStart: number, depth: number, vStart: number, vEnd: number, yBot: number, c: Colour) {
    const s = new T.Shape();
    s.moveTo(vStart - W / 2, yBot);
    s.lineTo(vEnd - W / 2, yBot);
    for (let i = nArc; i >= 0; i--) {
      const vv = vStart + ((vEnd - vStart) * i) / nArc;
      s.lineTo(vv - W / 2, vaultY(vv));
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth, bevelEnabled: false});
    const [ax, az] = ptUV(uStart, W / 2);
    add(g, c, ax, 0, az, angSE);
  }

  // Backing concrete arch tympanums on NW (u 0.20..0.60) and SE (u 91.30..91.70)
  addExtrudedArch(0.20, 0.40, 0.20, W - 0.20, EAVE_Y, 'concrete');
  addExtrudedArch(91.30, 0.40, 0.20, W - 0.20, EAVE_Y, 'concrete');

  // ---- 4. STADIONWEG SW FACADE (u = 0..91.9 m, v = 0, facing angSW) ----
  // 4a. Continuous upper blue glass curtain wall (u = 0.4 .. 76.2 m, y = 5.25 .. 12.0 m)
  // Upper concrete wall is at v = 0.20 -> glass centered at v = 0.10, depth 0.24 -> front at v = -0.02 (22 cm proud of wall!)
  {
    const glLen = 75.8;
    const glMid = ptUV(0.4 + glLen / 2, 0.10);
    box(glMid[0], 5.25, glMid[1], glLen, 6.75, 0.24, 'glass', angSW);

    // Slender silver-white vertical steel columns every ~5.8 m (front at v = -0.14, 12 cm proud of glass)
    for (let u = 0.6; u <= 76.2; u += 5.8) {
      const cp = ptUV(u, -0.04);
      box(cp[0], 5.20, cp[1], 0.14, 6.85, 0.20, 'white', angSW);
    }
    // Horizontal steel transoms (front at v = -0.10, 8 cm proud of glass, 4 cm behind column fronts)
    for (const ty of [5.25, 7.5, 9.75, 11.90]) {
      const tp = ptUV(0.4 + glLen / 2, -0.04);
      box(tp[0], ty, tp[1], glLen, 0.10, 0.12, 'white', angSW);
    }
    // Vertical white rainwater pipes along the lower ochre brick wall (y = 0 .. 5.2 m)
    for (let u = 6.4; u <= 66.0; u += 11.6) {
      const rp = ptUV(u, -0.08);
      box(rp[0], 0.05, rp[1], 0.14, 5.15, 0.16, 'white', angSW);
    }
    // Recessed pale-grey double service doors & APOLLOHAL sign near SE end of ochre wall
    const dp = ptUV(72.0, -0.06);
    box(dp[0], 0.05, dp[1], 4.2, 3.6, 0.18, 'concrete', angSW);
    // Metallic dark APOLLOHAL lettering flush on Stadionweg ochre wall
    const sp = ptUV(67.2, 0.01);
    b.sign('APOLLOHAL', sp[0], 4.15, sp[1], 0.08, 'bronze', 3.4, angSW);
  }

  // 4b. SE Main Entrance Lobby (u = 76.4 .. 91.5 m, full-height blue glass curtain wall + cantilevered canopy)
  {
    const lobLen = 15.1;
    const lobMid = ptUV(76.4 + lobLen / 2, 0.10);
    // Upper curtain wall above canopy (y = 4.05 .. 12.0 m)
    box(lobMid[0], 4.05, lobMid[1], lobLen, 7.95, 0.24, 'glass', angSW);
    // Ground-floor glazed entrance lobby under canopy (y = 0.05 .. 3.55 m, embedded solidly into hall base)
    // Backing wall across the entrance setback (u = 76.4..91.5, v = 0.05..1.85) so glass sits solidly on a wall!
    const lobBack = ptUV(76.4 + lobLen / 2, 0.95);
    box(lobBack[0], 0, lobBack[1], lobLen, 3.60, 1.80, 'concrete', angSW);
    const lobGlass = ptUV(76.4 + lobLen / 2, -0.04);
    box(lobGlass[0], 0.05, lobGlass[1], lobLen - 0.6, 3.50, 0.22, 'glass', angSW);

    for (let u = 76.6; u <= 91.5; u += 2.95) {
      const mp = ptUV(u, -0.10);
      box(mp[0], 0.05, mp[1], 0.14, 11.95, 0.22, 'white', angSW);
    }
    for (const ty of [3.55, 6.4, 9.2, 11.90]) {
      const tp = ptUV(76.4 + lobLen / 2, -0.08);
      box(tp[0], ty, tp[1], lobLen, 0.10, 0.16, 'white', angSW);
    }
    // Iconic cantilevered flat silver-white entrance canopy (u = 77.2 .. 88.2 m, y = 3.60 .. 4.04 m, projecting 3.4 m!)
    const canP = ptUV(82.7, -1.65);
    box(canP[0], 3.62, canP[1], 11.0, 0.42, 3.40, 'white', angSW);
  }

  // ---- 5. SE ARCHED GLASS END WALL (u = 91.85 m, v = 0.25 .. W - 0.25 m, facing angSE) ----
  {
    // Solid lower concrete backing (y = 0..5.2 m) inset behind the SE glazing
    const seBack = ptUV(91.55, W / 2);
    box(seBack[0], 0, seBack[1], W - 0.4, 5.2, 0.30, 'concrete', angSE);
    // Watertight extruded full-height arched blue glass curtain wall (u = 91.70 .. 91.96 -> 11 cm proud of hall face!)
    addExtrudedArch(91.70, 0.26, 0.30, W - 0.30, 0.20, 'glass');
    // Vertical silver-white steel columns (front at u = 92.10, 14 cm proud of glass)
    for (let v = 0.5; v <= W - 0.4; v += 4.1) {
      const h = vaultY(v) - 0.15;
      const cp = ptUV(92.00, v);
      box(cp[0], 0.10, cp[1], 0.14, h, 0.20, 'white', angSE);
    }
    for (const ty of [3.6, 6.4, 9.2, 11.95]) {
      const tp = ptUV(92.00, W / 2);
      box(tp[0], ty, tp[1], W - 0.4, 0.10, 0.12, 'white', angSE);
    }
  }

  // ---- 6. APOLLOLAAN NW END WALL (u = 0, v = 0 .. 42.2 m, facing angNW) ----
  {
    // Pale grey-white smooth plaster podium band (y = 3.6 .. 6.8 m) at u = +0.03 (15 cm proud of hallPts, behind ground glass)
    const bandP = ptUV(0.19, 19.0);
    box(bandP[0], 3.60, bandP[1], 29.6, 3.20, 0.32, 'concrete', angNW);
    // Warm brown brick end piers on NW left & right corners (front at u = +0.03 -> 15 cm proud of hallPts, inset from v=0)
    const pier1 = ptUV(0.19, 2.15);
    box(pier1[0], 3.60, pier1[1], 4.10, 3.20, 0.32, 'brick', angNW);
    const pier2 = ptUV(0.19, 35.6);
    box(pier2[0], 3.60, pier2[1], 3.6, 3.20, 0.32, 'brick', angNW);

    // Glazed ground-floor ribbon windows along Apollolaan (strictly between piers & exact BAG porches, front at u = -0.10)
    for (const [v0, v1] of [[4.8, 10.4], [14.2, 21.6], [25.6, 33.0]]) {
      const glP = ptUV(0.02, (v0 + v1) / 2);
      box(glP[0], 0.35, glP[1], v1 - v0, 2.95, 0.24, 'glass', angNW);
    }

    // Two projecting entrance porches: fullShape already builds the exact BAG porch volumes (0..3.6 m)!
    // Place glazed front doors & curved barrel-vault canopies directly on the BAG porch projections.
    for (const pv of [12.28, 23.60]) {
      const pp = ptUV(-1.20, pv);
      const pf = ptUV(-2.40, pv);
      box(pf[0], 0.15, pf[1], 1.80, 2.95, 0.20, 'glass', angNW);
      const pc = new T.CylinderGeometry(1.36, 1.36, 2.6, 12, 1, false, 0, Math.PI);
      pc.rotateZ(Math.PI / 2);
      pc.rotateY(Math.PI / 2);
      add(pc, 'concrete', pp[0], 3.6, pp[1], angNW);
    }

    // Watertight extruded upper arched blue glass curtain wall (u = -0.06 .. +0.20, y = 6.85 .. vaultY(v))
    addExtrudedArch(-0.06, 0.26, 0.30, 36.70, 6.85, 'glass');
    // Silver-white steel mullions (front at u = -0.18, 12 cm proud of glass)
    for (let v = 0.5; v <= 36.7; v += 4.0) {
      const h = vaultY(v) - 6.85;
      const cp = ptUV(-0.10, v);
      box(cp[0], 6.85, cp[1], 0.14, h, 0.16, 'white', angNW);
    }
    for (const ty of [6.85, 9.4, 11.95]) {
      const tp = ptUV(-0.10, 18.5);
      box(tp[0], ty, tp[1], 36.4, 0.10, 0.10, 'white', angNW);
    }
    // Bold silver-aluminium "APOLLOHAL" fascia lettering across the NW glazed arch ('gold' overridden to #e0e4e6)
    const signNW = ptUV(-0.20, 19.5);
    b.sign('APOLLOHAL', signNW[0], 10.6, signNW[1], 0.16, 'gold', 9.0, angNW);
  }

  // ---- 7. ATTACHED 3-STOREY BRICK DIRECTOR'S HOUSE (NE-NW corner, y = 0..9.6 m) ----
  {
    const dhPts: [number, number][] = [
      ptUV(-3.5, 36.8),
      ptUV(3.5, 36.8),
      ptUV(3.5, 45.8),
      ptUV(-3.5, 45.8),
    ];
    const dhShape = makeShape(dhPts);
    add(openTopPrism(dhShape, 0, 9.6), 'brick');
    add(upwardRoofPlane(dhShape, 9.6), 'slate');

    // Crisp white concrete floor bands & roof eaves coping (top at 9.54 m, 6 cm below 9.60 m roof plane -> 0 z-fight!)
    for (const by of [3.2, 6.4, 9.32]) {
      const bp = ptUV(-3.5, 41.3);
      box(bp[0], by, bp[1], 9.0, 0.22, 0.28, 'white', angNW);
    }
    // Distinctive circular porthole window on ground floor (u = -3.5, v = 42.4, y = 1.65 m)
    const ph = ptUV(-3.54, 42.4);
    const phGlass = new T.CylinderGeometry(0.98, 0.98, 0.20, 20);
    phGlass.rotateX(Math.PI / 2);
    add(phGlass, 'glass', ph[0], 1.65, ph[1], angNW);
    const phRim = ptUV(-3.68, 42.4);
    const phRing = new T.TorusGeometry(1.02, 0.10, 6, 20);
    add(phRing, 'white', phRim[0], 1.65, phRim[1], angNW);

    // Wide white-framed horizontal ribbon windows on 1st & 2nd floors
    for (const wy of [3.7, 6.9]) {
      const wp = ptUV(-3.54, 41.3);
      box(wp[0], wy, wp[1], 7.4, 1.9, 0.22, 'glass', angNW);
      for (const dv of [-2.4, 0, 2.4]) {
        const mp = ptUV(-3.68, 41.3 + dv);
        box(mp[0], wy, mp[1], 0.10, 1.9, 0.14, 'white', angNW);
      }
    }
  }

  // ---- 8. NE FLANK (inferred Apollo Hotel / canal side, symmetrical clerestory curtain wall) ----
  {
    const glLen = 84.0;
    const glMid = ptUV(4.0 + glLen / 2, 42.05);
    box(glMid[0], 5.25, glMid[1], glLen, 6.75, 0.24, 'glass', angNE);
    for (let u = 4.2; u <= 88.0; u += 6.0) {
      const cp = ptUV(u, 42.18);
      box(cp[0], 5.20, cp[1], 0.14, 6.85, 0.20, 'white', angNE);
    }
    for (const ty of [5.25, 8.6, 11.90]) {
      const tp = ptUV(4.0 + glLen / 2, 42.16);
      box(tp[0], ty, tp[1], glLen, 0.10, 0.12, 'white', angNE);
    }
  }
}
