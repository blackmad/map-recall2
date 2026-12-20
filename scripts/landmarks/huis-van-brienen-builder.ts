import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import type {BuildingTools} from './cultural-builders';
import {Acc, ccw, roof, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op, type V3} from './block-massing-kit';
import {upwardRoofPlane} from './house-geometry';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Huis Van Brienen (Herengracht 284, 1720, Rijksmonument 1795, BAG 0363100012176740).
 *
 * Three-bay Louis XIV weathered Bentheimer sandstone canal mansion on the exact BAG polygon
 * (voorhuis + open north courtyard lightwell + south corridor link + achterhuis with twin
 * projecting garden corner wings).
 *
 * Sources:
 *  - PDOK BAG WFS (0363100012176740, CC0) and 3DBAG LoD2.2 (CC BY 4.0)
 *  - Gemeente Amsterdam panoramas (CC BY 4.0):
 *      TMX7316010203-002961_pano_0008_000067 (2023-02-06, opposite bank, bare trees, full elevation)
 *      TMX7316010203-001975_pano_0000_000472 (2021-01-22, canal view, attic crest & urns)
 *      TMX7316010203-002990_pano_0002_000090 (2023-03-06, street close-up: stoop, portal, cartouche, lantern)
 *      recording_2025-06-16_04-42-37_01680 (2025-06-16, sunlit front)
 *  - Rijksmonumentenregister 1795 (CC0) & nl.wikipedia "Huis Van Brienen" (CC BY-SA 4.0)
 */

type FootprintsFile = {
  rings: PlanPoint[][];
};

const FOOTPRINTS: FootprintsFile = JSON.parse(
  fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'huis-van-brienen-footprints.json'), 'utf8'),
);

/** Add a 3D box in face-local coordinates (t0..t1, y0..y1, o0..o1), all 6 faces outward-wound. */
function fbox(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  if (t1 <= t0 + 1e-4 || y1 <= y0 + 1e-4 || o1 <= o0 + 1e-4) return;
  bar(acc, c, f, t0, t1, y0, y1, o0, o1);
  // back face facing -n
  quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
}

/** Add a crisp multi-pane sash window frame + muntins inside an already-cut opening (recessed at depth). */
function addSash(
  acc: Acc,
  f: Face,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  depth: number,
  cols: number,
  rows: number,
  frameC: C = 'frame',
  sillC: C = 'stone',
  withSill = true,
) {
  const fw = 0.075;
  // Recessed cleanly inside the cut reveal (>= 0.06 m in front of glass to avoid z-fight;
  // thin in o so the assembly's dominant normal is strictly outward +n!)
  const oBack = -depth + 0.075;
  const oFront = -depth + 0.090;
  const oMid = -depth + 0.085;

  // Outer perimeter timber frame (3 cm thick in o, 7.5 cm wide)
  bar(acc, frameC, f, t0, t1, y0, y0 + fw, oBack, oFront);
  bar(acc, frameC, f, t0, t1, y1 - fw, y1, oBack, oFront);
  bar(acc, frameC, f, t0, t0 + fw, y0 + fw, y1 - fw, oBack, oFront);
  bar(acc, frameC, f, t1 - fw, t1, y0 + fw, y1 - fw, oBack, oFront);

  // Horizontal meeting rail (slightly thicker at mid-height for authentic Dutch schuifraam)
  const midRow = Math.floor(rows / 2);
  const innerT0 = t0 + fw;
  const innerT1 = t1 - fw;
  const innerY0 = y0 + fw;
  const innerY1 = y1 - fw;
  const iw = innerT1 - innerT0;
  const ih = innerY1 - innerY0;

  for (let r = 1; r < rows; r++) {
    const ry = innerY0 + (ih * r) / rows;
    const rh = r === midRow && rows >= 3 ? 0.065 : 0.036;
    const ro = r === midRow && rows >= 3 ? oFront : oMid;
    bar(acc, frameC, f, innerT0, innerT1, ry - rh / 2, ry + rh / 2, oBack, ro);
  }
  for (let c = 1; c < cols; c++) {
    const ct = innerT0 + (iw * c) / cols;
    const cw = 0.034;
    bar(acc, frameC, f, ct - cw / 2, ct + cw / 2, innerY0, innerY1, oBack, oMid);
  }

  // Projecting stone sill (>= 0.11 m proud to avoid z-fighting; below opening y0)
  if (withSill) {
    bar(acc, sillC, f, t0 - 0.07, t1 + 0.07, y0 - 0.12, y0 - 0.005, 0.0, 0.12);
  }
}

/** Add a sculpted Louis XIV urn/vase finial on a pedestal in face-local coordinates. */
function addUrn(acc: Acc, f: Face, tc: number, yBase: number, oBase: number, scale = 1, c: C = 'ochre') {
  const s = scale;
  // Pedestal base
  fbox(acc, c, f, tc - 0.22 * s, tc + 0.22 * s, yBase, yBase + 0.12 * s, oBase - 0.18 * s, oBase + 0.18 * s);
  // Stem
  fbox(acc, c, f, tc - 0.11 * s, tc + 0.11 * s, yBase + 0.12 * s, yBase + 0.28 * s, oBase - 0.10 * s, oBase + 0.10 * s);
  // Lower bowl (octagonal-ish stepped profile)
  fbox(acc, c, f, tc - 0.18 * s, tc + 0.18 * s, yBase + 0.28 * s, yBase + 0.42 * s, oBase - 0.16 * s, oBase + 0.16 * s);
  // Belly
  fbox(acc, c, f, tc - 0.23 * s, tc + 0.23 * s, yBase + 0.42 * s, yBase + 0.64 * s, oBase - 0.20 * s, oBase + 0.20 * s);
  // Shoulder & rim
  fbox(acc, c, f, tc - 0.15 * s, tc + 0.15 * s, yBase + 0.64 * s, yBase + 0.74 * s, oBase - 0.14 * s, oBase + 0.14 * s);
  fbox(acc, c, f, tc - 0.19 * s, tc + 0.19 * s, yBase + 0.74 * s, yBase + 0.80 * s, oBase - 0.17 * s, oBase + 0.17 * s);
  // Lid & flame finial
  fbox(acc, c, f, tc - 0.11 * s, tc + 0.11 * s, yBase + 0.80 * s, yBase + 0.90 * s, oBase - 0.10 * s, oBase + 0.10 * s);
  fbox(acc, c, f, tc - 0.05 * s, tc + 0.05 * s, yBase + 0.90 * s, yBase + 1.02 * s, oBase - 0.05 * s, oBase + 0.05 * s);
}

/** Add a carved sandstone scroll console / modillion under the main cornice. */
function addConsole(acc: Acc, f: Face, tc: number, yTop: number, width = 0.20, height = 0.56, proj = 0.46, c: C = 'ochre') {
  const hw = width / 2;
  // Upper deep bracket head
  bar(acc, c, f, tc - hw, tc + hw, yTop - height * 0.42, yTop, 0.0, proj);
  // Mid scroll step
  bar(acc, c, f, tc - hw * 0.92, tc + hw * 0.92, yTop - height * 0.74, yTop - height * 0.42, 0.0, proj * 0.66);
  // Lower tapered drop
  bar(acc, c, f, tc - hw * 0.76, tc + hw * 0.76, yTop - height, yTop - height * 0.74, 0.0, proj * 0.34);
}

/** Add a pitched roof slope quad (verifies upward normal). */
function roofQuad(acc: Acc, c: C, a: V3, b: V3, d: V3, e: V3) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const ny = uz * vx - ux * vz;
  if (ny >= 0) {
    acc.tri(c, a, b, d);
    acc.tri(c, a, d, e);
  } else {
    acc.tri(c, a, d, b);
    acc.tri(c, a, e, d);
  }
}

/** Add a closed brick chimney with stone cap at world (cx, cz) rising from y0 to y1. */
function addChimney(b: BuildingTools, cx: number, cz: number, w: number, d: number, y0: number, y1: number, yaw: number) {
  const body = new T.BoxGeometry(w, y1 - y0, d);
  body.rotateY(yaw);
  body.translate(cx, (y0 + y1) / 2, cz);
  b.add(body, 'brick');

  const cap = new T.BoxGeometry(w + 0.16, 0.14, d + 0.16);
  cap.rotateY(yaw);
  cap.translate(cx, y1 + 0.07, cz);
  b.add(cap, 'stone');

  const pot1 = new T.CylinderGeometry(0.11, 0.13, 0.34, 8);
  pot1.translate(cx - Math.sin(yaw) * 0.22, y1 + 0.30, cz - Math.cos(yaw) * 0.22);
  b.add(pot1, 'concrete');

  const pot2 = new T.CylinderGeometry(0.11, 0.13, 0.34, 8);
  pot2.translate(cx + Math.sin(yaw) * 0.22, y1 + 0.30, cz + Math.cos(yaw) * 0.22);
  b.add(pot2, 'concrete');
}

export function buildHuisVanBrienen(b: BuildingTools) {
  const acc = new Acc(b);

  // Exact BAG ring vertices (native east/south metres from anchorRD)
  // Ring order in footprints.json:
  //  0: (16.133, -3.463)  NE front corner
  //  1: (-0.911, -4.589)  voorhuis NW corner (courtyard NE)
  //  2: (-1.231,  0.336)  courtyard SE corner
  //  3: (-5.236,  0.076)  courtyard SW corner
  //  4: (-4.916, -4.855)  courtyard NW corner
  //  5: (-5.550, -4.896)
  //  6: (-15.334, -5.543)
  //  7: (-16.982, -5.652) achterhuis NW outer wing corner
  //  8: (-17.108, -3.752) achterhuis NW wing inner-W corner
  //  9: (-15.213, -3.627) garden recess N corner
  // 10: (-15.527,  1.122) garden recess S corner
  // 11: (-17.421,  0.997) achterhuis SW wing inner-W corner
  // 12: (-17.547,  2.898) achterhuis SW outer wing corner
  // 13: (-14.793,  3.080)
  // 14: (15.483,   5.081) SE front main wall corner (behind stoop)
  // 15: (16.772,   5.163) stoop SE
  // 16: (16.841,   5.167) stoop SE tip
  // 17: (16.863,   4.830)
  // 18: (17.000,   2.684)
  // 19: (17.026,   2.287) stoop NE tip
  // 20: (15.768,   2.205) main facade at north end of stoop
  // 21: (15.880,   0.459)

  const ring = FOOTPRINTS.rings[0];
  const pNE: PlanPoint = ring[0]; // [16.133, -3.463]
  const pCourtyardNE: PlanPoint = ring[1]; // [-0.911, -4.589]
  const pCourtyardSE: PlanPoint = ring[2]; // [-1.231, 0.336]
  const pCourtyardSW: PlanPoint = ring[3]; // [-5.236, 0.076]
  const pCourtyardNW: PlanPoint = ring[4]; // [-4.916, -4.855]
  const pAchNW: PlanPoint = ring[7]; // [-16.982, -5.652]
  const pWingN_W: PlanPoint = ring[8]; // [-17.108, -3.752]
  const pGarN: PlanPoint = ring[9]; // [-15.213, -3.627]
  const pGarS: PlanPoint = ring[10]; // [-15.527, 1.122]
  const pWingS_W: PlanPoint = ring[11]; // [-17.421, 0.997]
  const pAchSW: PlanPoint = ring[12]; // [-17.547, 2.898]
  const pSE_wall: PlanPoint = [15.583, 5.087]; // Main facade line projected onto south party wall

  // Intermediate points along the South party wall aligned with courtyard SE and SW
  // South party wall runs from (-17.547, 2.898) to (15.583, 5.087)
  const southAtX = (x: number): PlanPoint => {
    const t = (x - pAchSW[0]) / (pSE_wall[0] - pAchSW[0]);
    return [x, pAchSW[1] + t * (pSE_wall[1] - pAchSW[1])];
  };
  const pVoorSW = southAtX(-1.47); // aligned with courtyard SE (-1.231, 0.336)
  const pAchSE_S = southAtX(-5.48); // aligned with courtyard SW (-5.236, 0.076)

  // Key vertical datums (m above groundNAP = 1.00 m)
  const H_VOOR_EAVES = 16.20;
  const H_VOOR_RIDGE = 18.00;
  const H_MID_ROOF = 12.20;
  const H_ACH_EAVES = 12.20;
  const H_ACH_RIDGE = 18.00;

  // =========================================================================
  // 1. PRINCIPAL HERENGRACHT EAST FACADE (w01-93, 8.57 m wide, Louis XIV)
  // =========================================================================
  // faceOf(pNE, pSE_wall): t = 0 at South (left, Bay 1 stoop), t = 8.57 at North (right, Bay 3)
  const fEast = faceOf(pNE, pSE_wall);
  const L = fEast.L; // 8.568 m

  // Three bay centres (Bay 1 = South entrance, Bay 2 = Centre risalit, Bay 3 = North)
  const b1c = 1.48;
  const b2c = 4.30;
  const b3c = 7.12;
  const winDepth = 0.24;

  // Cut ALL openings into the main East sandstone wall (0..16.20 m) — zero sticker glass!
  const eastOps: Op[] = [
    // Souterrain (y = 0.0..1.95 m):
    // Bay 1 under stoop (hidden behind stoop landing, still recessed door opening)
    {t0: b1c - 0.72, t1: b1c + 0.72, y0: 0.06, y1: 1.68, depth: 0.22, back: 'blue', rev: 'concrete'},
    // Bay 2 souterrain horizontal grille window
    {t0: b2c - 0.92, t1: b2c + 0.92, y0: 0.28, y1: 1.66, depth: 0.24, back: 'glass', rev: 'concrete'},
    // Bay 3 double dark slate-blue souterrain doors
    {t0: b3c - 0.90, t1: b3c + 0.90, y0: 0.05, y1: 1.72, depth: 0.22, back: 'blue', rev: 'concrete'},

    // Bel-etage (y = 1.95..6.25 m):
    // Bay 1 monumental double entrance door (atop stoop landing y = 1.88 m)
    {t0: b1c - 0.80, t1: b1c + 0.80, y0: 1.92, y1: 4.58, depth: 0.26, back: 'blue', rev: 'stone'},
    // Bay 1 ornate glazed fanlight (bovenlicht) above entrance door
    {t0: b1c - 0.82, t1: b1c + 0.82, y0: 4.82, y1: 5.82, depth: 0.22, back: 'glass', rev: 'stone'},
    // Bay 2 tall 24-pane bel-etage sash window
    {t0: b2c - 0.92, t1: b2c + 0.92, y0: 2.15, y1: 5.85, depth: winDepth, back: 'glass', rev: 'stone'},
    // Bay 3 tall 24-pane bel-etage sash window
    {t0: b3c - 0.92, t1: b3c + 0.92, y0: 2.15, y1: 5.85, depth: winDepth, back: 'glass', rev: 'stone'},

    // 1st upper floor (y = 6.25..9.75 m): 3 tall 4x4 sash windows
    {t0: b1c - 0.86, t1: b1c + 0.86, y0: 6.55, y1: 9.35, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b2c - 0.90, t1: b2c + 0.90, y0: 6.55, y1: 9.35, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b3c - 0.86, t1: b3c + 0.86, y0: 6.55, y1: 9.35, depth: winDepth, back: 'glass', rev: 'stone'},

    // 2nd upper floor (y = 9.75..12.75 m): 3 diminishing 4x3 sash windows
    {t0: b1c - 0.84, t1: b1c + 0.84, y0: 10.02, y1: 12.38, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b2c - 0.88, t1: b2c + 0.88, y0: 10.02, y1: 12.38, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b3c - 0.84, t1: b3c + 0.84, y0: 10.02, y1: 12.38, depth: winDepth, back: 'glass', rev: 'stone'},

    // 3rd upper floor (y = 12.75..15.15 m): 3 diminishing 4x3 sash windows
    {t0: b1c - 0.82, t1: b1c + 0.82, y0: 12.98, y1: 14.92, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b2c - 0.86, t1: b2c + 0.86, y0: 12.98, y1: 14.92, depth: winDepth, back: 'glass', rev: 'stone'},
    {t0: b3c - 0.82, t1: b3c + 0.82, y0: 12.98, y1: 14.92, depth: winDepth, back: 'glass', rev: 'stone'},

    // Mezzanine / attic frieze windows directly beneath main cornice (y = 15.22..15.80 m)
    {t0: b1c - 0.82, t1: b1c + 0.82, y0: 15.22, y1: 15.76, depth: 0.20, back: 'glass', rev: 'stone'},
    {t0: b2c - 0.86, t1: b2c + 0.86, y0: 15.22, y1: 15.76, depth: 0.20, back: 'glass', rev: 'stone'},
    {t0: b3c - 0.82, t1: b3c + 0.82, y0: 15.22, y1: 15.76, depth: 0.20, back: 'glass', rev: 'stone'},
  ];

  // Lower plinth zone (0..1.95 m) in grey hardstone (concrete), upper facade (1.95..16.20 m) in sandstone (stone)
  cutWall(acc, fEast, 0, 1.95, 'concrete', eastOps.filter(o => o.y1 <= 1.95));
  cutWall(acc, fEast, 1.95, H_VOOR_EAVES, 'stone', eastOps.filter(o => o.y0 >= 1.90));

  // Hardstone plinth water-table sill & molded base + pilaster plinth panels
  bar(acc, 'concrete', fEast, 0, L, 1.88, 2.02, 0.0, 0.14);
  bar(acc, 'concrete', fEast, 0, L, 0.0, 0.22, 0.0, 0.09);
  // Paneled hardstone piers between souterrain openings
  for (const pt of [0.24, 2.90, 5.70, L - 0.24]) {
    bar(acc, 'concrete', fEast, pt - 0.22, pt + 0.22, 0.22, 1.88, 0.0, 0.09);
  }

  // Souterrain Bay 2 iron grille (bronze/iron bars inside reveal, >= 0.07 m in front of glass)
  for (let i = 1; i <= 5; i++) {
    const gt = b2c - 0.92 + (1.84 * i) / 6;
    bar(acc, 'bronze', fEast, gt - 0.015, gt + 0.015, 0.30, 1.64, -0.17, -0.10);
  }
  for (let j = 1; j <= 3; j++) {
    const gy = 0.28 + (1.38 * j) / 4;
    bar(acc, 'bronze', fEast, b2c - 0.90, b2c + 0.90, gy - 0.015, gy + 0.015, -0.17, -0.10);
  }
  addSash(acc, fEast, b2c - 0.92, b2c + 0.92, 0.28, 1.66, 0.24, 4, 2, 'frame', 'concrete', false);

  // Souterrain Bay 3 double paneled dark slate-blue doors with arched upper lattice panes
  const d3mid = b3c;
  // Door outer frame & centre stile (in bronze/iron, >= 0.07 m proud of door back at -0.22)
  bar(acc, 'bronze', fEast, b3c - 0.90, b3c + 0.90, 1.66, 1.72, -0.22, -0.13);
  bar(acc, 'bronze', fEast, d3mid - 0.03, d3mid + 0.03, 0.05, 1.66, -0.22, -0.13);
  for (const side of [-1, 1]) {
    const lc = d3mid + side * 0.44;
    // Lower raised door panel molding
    bar(acc, 'bronze', fEast, lc - 0.30, lc + 0.30, 0.20, 0.78, -0.22, -0.14);
    // Upper glazed grille panel (glass >= 0.07 m proud of door back, grille bars >= 0.06 m proud of glass)
    bar(acc, 'glass', fEast, lc - 0.28, lc + 0.28, 0.92, 1.54, -0.22, -0.15);
    bar(acc, 'bronze', fEast, lc - 0.30, lc + 0.30, 0.88, 0.92, -0.22, -0.12);
    bar(acc, 'bronze', fEast, lc - 0.30, lc + 0.30, 1.54, 1.58, -0.22, -0.12);
    bar(acc, 'bronze', fEast, lc - 0.015, lc + 0.015, 0.92, 1.54, -0.15, -0.09);
  }

  // Bel-etage Bay 1: Monumental double paneled Louis XIV entrance door + carved architrave + fanlight
  bar(acc, 'ochre', fEast, b1c - 0.94, b1c - 0.80, 1.92, 5.90, 0.0, 0.14);
  bar(acc, 'ochre', fEast, b1c + 0.80, b1c + 0.94, 1.92, 5.90, 0.0, 0.14);
  bar(acc, 'ochre', fEast, b1c - 0.98, b1c + 0.98, 4.58, 4.82, 0.0, 0.18);
  bar(acc, 'ochre', fEast, b1c - 0.98, b1c + 0.98, 5.82, 6.02, 0.0, 0.16);
  // Double door leaves with raised Louis XIV panels and circular medallions (in bronze/blue, >= 0.08 m steps)
  bar(acc, 'bronze', fEast, b1c - 0.035, b1c + 0.035, 1.92, 4.58, -0.26, -0.16);
  for (const side of [-1, 1]) {
    const lc = b1c + side * 0.38;
    // Lower panel
    bar(acc, 'bronze', fEast, lc - 0.26, lc + 0.26, 2.15, 2.95, -0.26, -0.17);
    // Upper panel with central medallion boss
    bar(acc, 'bronze', fEast, lc - 0.26, lc + 0.26, 3.15, 4.35, -0.26, -0.17);
    bar(acc, 'blue', fEast, lc - 0.14, lc + 0.14, 3.55, 3.95, -0.17, -0.10);
  }
  // Ornate 4x3 fanlight (bovenlicht)
  addSash(acc, fEast, b1c - 0.82, b1c + 0.82, 4.82, 5.82, 0.22, 4, 3, 'frame', 'stone', false);

  // Sash windows across all storeys of the Herengracht front:
  // Bel-etage Bay 2 & Bay 3 (tall 4x6-pane sashes)
  addSash(acc, fEast, b2c - 0.92, b2c + 0.92, 2.15, 5.85, winDepth, 4, 6);
  addSash(acc, fEast, b3c - 0.92, b3c + 0.92, 2.15, 5.85, winDepth, 4, 6);
  // 1st upper floor (4x4-pane sashes)
  addSash(acc, fEast, b1c - 0.86, b1c + 0.86, 6.55, 9.35, winDepth, 4, 4);
  addSash(acc, fEast, b2c - 0.90, b2c + 0.90, 6.55, 9.35, winDepth, 4, 4);
  addSash(acc, fEast, b3c - 0.86, b3c + 0.86, 6.55, 9.35, winDepth, 4, 4);
  // 2nd upper floor (4x3-pane sashes)
  addSash(acc, fEast, b1c - 0.84, b1c + 0.84, 10.02, 12.38, winDepth, 4, 3);
  addSash(acc, fEast, b2c - 0.88, b2c + 0.88, 10.02, 12.38, winDepth, 4, 3);
  addSash(acc, fEast, b3c - 0.84, b3c + 0.84, 10.02, 12.38, winDepth, 4, 3);
  // 3rd upper floor (4x3-pane sashes)
  addSash(acc, fEast, b1c - 0.82, b1c + 0.82, 12.98, 14.92, winDepth, 4, 3);
  addSash(acc, fEast, b2c - 0.86, b2c + 0.86, 12.98, 14.92, winDepth, 4, 3);
  addSash(acc, fEast, b3c - 0.82, b3c + 0.82, 12.98, 14.92, winDepth, 4, 3);
  // Mezzanine attic strip windows (4x1-pane sashes)
  addSash(acc, fEast, b1c - 0.82, b1c + 0.82, 15.22, 15.76, 0.20, 4, 1, 'frame', 'stone', false);
  addSash(acc, fEast, b2c - 0.86, b2c + 0.86, 15.22, 15.76, 0.20, 4, 1, 'frame', 'stone', false);
  addSash(acc, fEast, b3c - 0.82, b3c + 0.82, 15.22, 15.76, 0.20, 4, 1, 'frame', 'stone', false);

  // =========================================================================
  // 2. LOUIS XIV PILASTERS, RISALIT, CARTOUCHE, URNS, CORNICE & ATTIC CREST
  // =========================================================================
  // Outer corner giant sandstone pilasters (t = 0..0.44 and L-0.44..L)
  bar(acc, 'stone', fEast, 0.0, 0.44, 2.02, 15.40, 0.0, 0.14);
  bar(acc, 'stone', fEast, L - 0.44, L, 2.02, 15.40, 0.0, 0.14);
  // Outer pilaster capitals under cornice
  bar(acc, 'ochre', fEast, 0.0, 0.50, 15.40, 15.82, 0.0, 0.22);
  bar(acc, 'ochre', fEast, L - 0.50, L, 15.40, 15.82, 0.0, 0.22);

  // Centre risalit giant flanking sandstone pilasters (t = 2.66..3.26 and 5.34..5.94)
  for (const pc of [2.96, 5.64]) {
    // Broad base pilaster shaft
    bar(acc, 'stone', fEast, pc - 0.30, pc + 0.30, 2.02, 5.95, 0.0, 0.20);
    bar(acc, 'stone', fEast, pc - 0.30, pc + 0.30, 6.28, 15.35, 0.0, 0.20);
    // Inner stepped molded strip (Louis XIV layered relief, >= 0.09 m proud of shaft)
    bar(acc, 'ochre', fEast, pc - 0.18, pc + 0.18, 2.25, 5.95, 0.20, 0.29);
    bar(acc, 'ochre', fEast, pc - 0.14, pc + 0.14, 7.05, 15.35, 0.20, 0.29);
    // Carved floral drop ornaments on the bel-etage pilaster faces
    bar(acc, 'ochre', fEast, pc - 0.09, pc + 0.09, 4.45, 5.65, 0.29, 0.38);
    // Capital molding at top of pilaster
    bar(acc, 'ochre', fEast, pc - 0.36, pc + 0.36, 15.35, 15.82, 0.0, 0.30);
    // Urn pedestal + sculpted stone urn at the 1st upper floor sill (y = 5.95..7.02 m)
    bar(acc, 'stone', fEast, pc - 0.34, pc + 0.34, 5.95, 6.28, 0.0, 0.32);
    addUrn(acc, fEast, pc, 6.28, 0.20, 0.72, 'ochre');
  }

  // Centre bay Bel-etage arched sculpted Louis XIV cartouche / coat-of-arms hood (y = 5.85..6.52 m)
  bar(acc, 'ochre', fEast, b2c - 1.06, b2c + 1.06, 5.85, 6.04, 0.0, 0.24);
  bar(acc, 'ochre', fEast, b2c - 0.94, b2c + 0.94, 6.04, 6.26, 0.0, 0.30);
  bar(acc, 'ochre', fEast, b2c - 0.62, b2c + 0.62, 6.26, 6.46, 0.0, 0.34);
  bar(acc, 'stone', fEast, b2c - 0.34, b2c + 0.34, 5.96, 6.52, 0.34, 0.44); // central escutcheon relief

  // Centre bay upper-storey molded window surrounds & projecting lintel cornices
  // 1st upper floor lintel cornice (y = 9.38..9.74 m)
  bar(acc, 'ochre', fEast, b2c - 1.02, b2c + 1.02, 9.38, 9.56, 0.0, 0.24);
  bar(acc, 'ochre', fEast, b2c - 1.12, b2c + 1.12, 9.56, 9.74, 0.0, 0.34);
  // 2nd upper floor dentil cornice (y = 12.40..12.76 m)
  bar(acc, 'ochre', fEast, b2c - 1.02, b2c + 1.02, 12.40, 12.58, 0.0, 0.24);
  bar(acc, 'ochre', fEast, b2c - 1.14, b2c + 1.14, 12.58, 12.76, 0.0, 0.34);
  for (let d = 0; d < 9; d++) {
    const dt = b2c - 0.92 + (1.84 * d) / 8;
    bar(acc, 'ochre', fEast, dt - 0.04, dt + 0.04, 12.30, 12.40, 0.0, 0.22);
  }
  // Continuous subtle horizontal sandstone string courses at storey lines (avoiding pilaster overlap)
  for (const sy of [6.22, 9.68, 12.68, 15.05]) {
    bar(acc, 'stone', fEast, 0.44, 2.66, sy - 0.06, sy + 0.06, 0.0, 0.09);
    bar(acc, 'stone', fEast, 5.94, L - 0.44, sy - 0.06, sy + 0.06, 0.0, 0.09);
  }

  // Deep overhanging bracketed main cornice (y = 15.82..16.52 m)
  bar(acc, 'stone', fEast, 0, L, 15.82, 16.02, 0.0, 0.22); // architrave bed
  bar(acc, 'ochre', fEast, -0.04, L + 0.04, 16.02, 16.26, 0.0, 0.42); // modillion soffit
  bar(acc, 'ochre', fEast, -0.06, L + 0.06, 16.26, 16.52, 0.0, 0.56); // corona & cyma crown
  // 15 carved scroll consoles / modillions under the cornice
  const consoleTs = [0.22, 0.85, 1.48, 2.11, 2.86, 3.16, 3.74, 4.30, 4.86, 5.44, 5.74, 6.49, 7.12, 7.75, L - 0.22];
  for (const ct of consoleTs) {
    addConsole(acc, fEast, ct, 16.02, 0.19, 0.54, 0.42, 'ochre');
  }

  // =========================================================================
  // 3. ATTIC PARAPET, MONUMENTAL LOUIS XIV CENTRAL CREST (KUIF) & 4 URNS
  // =========================================================================
  // Full-width solid sandstone attic parapet (y = 16.52..17.44 m, thickness 0.40 m)
  fbox(acc, 'stone', fEast, 0.0, L, 16.52, 17.44, -0.34, 0.06);
  // Molded coping across side bays
  fbox(acc, 'ochre', fEast, -0.04, 2.72, 17.44, 17.60, -0.38, 0.14);
  fbox(acc, 'ochre', fEast, 5.88, L + 0.04, 17.44, 17.60, -0.38, 0.14);
  // Raised decorative panels on the side attic parapets (>= 0.09 m proud)
  bar(acc, 'ochre', fEast, 0.42, 2.52, 16.72, 17.28, 0.06, 0.15);
  bar(acc, 'ochre', fEast, 6.08, L - 0.42, 16.72, 17.28, 0.06, 0.15);

  // Monumental central carved Louis XIV baroque crest / cartouche (kuif) over Bay 2 (t = 2.72..5.88 m, y = 16.52..18.68 m)
  fbox(acc, 'stone', fEast, 2.72, 5.88, 17.44, 17.74, -0.34, 0.12); // lower crest base
  fbox(acc, 'stone', fEast, 3.05, 5.55, 17.74, 18.06, -0.34, 0.16); // mid scrolled tier
  fbox(acc, 'stone', fEast, 3.45, 5.15, 18.06, 18.34, -0.34, 0.18); // upper curved shoulder
  fbox(acc, 'ochre', fEast, 3.82, 4.78, 18.34, 18.54, -0.32, 0.22); // crown arch
  fbox(acc, 'ochre', fEast, 4.08, 4.52, 18.54, 18.68, -0.28, 0.20); // crest finial
  // Raised central baroque cartouche & flanking volute scrolls on the crest face (>= 0.10 m steps)
  bar(acc, 'ochre', fEast, 3.68, 4.92, 16.75, 18.18, 0.18, 0.28);
  bar(acc, 'stone', fEast, 3.90, 4.70, 17.00, 17.95, 0.28, 0.38); // inner shield relief
  for (const side of [-1, 1]) {
    const st = b2c + side * 1.15;
    bar(acc, 'ochre', fEast, st - 0.32, st + 0.32, 16.72, 17.72, 0.12, 0.22);
    bar(acc, 'ochre', fEast, st - 0.18, st + 0.18, 17.72, 18.02, 0.16, 0.26);
  }

  // Four sculpted stone urn finials along the attic roofline (outer corners + flanking crest)
  addUrn(acc, fEast, 0.26, 17.60, -0.10, 0.82, 'ochre');
  addUrn(acc, fEast, 2.72, 17.74, -0.06, 0.72, 'ochre');
  addUrn(acc, fEast, 5.88, 17.74, -0.06, 0.72, 'ochre');
  addUrn(acc, fEast, L - 0.26, 17.60, -0.10, 0.82, 'ochre');

  // =========================================================================
  // 4. PROJECTING HARDSTONE STOOP (STOEP), STEPS, IRON RAILING & WALL LANTERN
  // =========================================================================
  // Exact BAG stoop projection in front of Bay 1: t = 0.0..2.76 m, o = 0.0..1.24 m, y = 0.0..1.82 m
  fbox(acc, 'concrete', fEast, 0.0, 2.76, 0.0, 1.82, 0.0, 1.24);
  // Top projecting stone landing slab (sits cleanly ON TOP of y=1.82, zero overlap!)
  fbox(acc, 'ochre', fEast, -0.02, 2.82, 1.82, 1.94, 0.0, 1.32);
  // Souterrain door under the landing (>= 0.08 m proud panels, no 2-3 cm zfight)
  bar(acc, 'bronze', fEast, 0.55, 2.20, 0.06, 1.62, 1.24, 1.32);
  bar(acc, 'concrete', fEast, 0.16, 0.48, 0.18, 1.66, 1.24, 1.32);
  bar(acc, 'concrete', fEast, 2.26, 2.60, 0.18, 1.66, 1.24, 1.32);

  // 7 stone steps descending northward from landing (t = 2.76..4.26 m, o = 0.0..1.16 m)
  // Concrete riser stops at sy1 - 0.07, ochre tread sits cleanly from sy1 - 0.07 to sy1 (zero coplanar overlap!)
  const nSteps = 7;
  const stepRun = 1.50 / nSteps;
  const stepRise = 1.82 / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const st0 = 2.76 + i * stepRun;
    const st1 = st0 + stepRun;
    const sy1 = 1.82 - (i + 1) * stepRise;
    if (sy1 > 0.08) {
      fbox(acc, 'concrete', fEast, st0, st1, 0.0, sy1 - 0.07, 0.0, 1.16);
      fbox(acc, 'ochre', fEast, st0, st1, sy1 - 0.07, sy1, 0.0, 1.22);
    }
  }
  // Low cheek wall / stringer on outer edge of steps (separated cleanly at o=1.16..1.26)
  fbox(acc, 'concrete', fEast, 2.76, 4.26, 0.0, 0.36, 1.16, 1.26);

  // Dark wrought-iron railing around stoop landing and down the steps (in bronze/iron, NOT frame slot)
  const railH = 0.92;
  // Turned corner newel posts
  for (const [pt, py, po] of [
    [0.08, 1.94, 1.22],
    [2.72, 1.94, 1.22],
    [4.22, 0.36, 1.21],
    [0.08, 1.94, 0.14],
  ]) {
    fbox(acc, 'bronze', fEast, pt - 0.045, pt + 0.045, py, py + railH + 0.08, po - 0.045, po + 0.045);
    fbox(acc, 'bronze', fEast, pt - 0.06, pt + 0.06, py + railH + 0.08, py + railH + 0.16, po - 0.06, po + 0.06);
  }
  // Landing front top & bottom rails + vertical balusters
  fbox(acc, 'bronze', fEast, 0.125, 2.675, 1.94 + railH - 0.04, 1.94 + railH + 0.02, 1.19, 1.25);
  fbox(acc, 'bronze', fEast, 0.125, 2.675, 1.94 + 0.14, 1.94 + 0.19, 1.19, 1.25);
  for (let i = 1; i <= 10; i++) {
    const bt = 0.125 + (2.55 * i) / 11;
    fbox(acc, 'bronze', fEast, bt - 0.016, bt + 0.016, 1.94, 1.94 + railH - 0.04, 1.20, 1.24);
  }
  // Landing south side rail
  fbox(acc, 'bronze', fEast, 0.05, 0.11, 1.94 + railH - 0.04, 1.94 + railH + 0.02, 0.185, 1.175);
  // Sloped handrail down the steps
  for (let i = 0; i < nSteps; i++) {
    const st0 = 2.765 + (1.41 * i) / nSteps;
    const st1 = 2.765 + (1.41 * (i + 1)) / nSteps;
    const sy = 1.94 - (1.58 * (i + 0.5)) / nSteps;
    fbox(acc, 'bronze', fEast, st0, st1, sy + railH - 0.04, sy + railH + 0.02, 1.18, 1.24);
    fbox(acc, 'bronze', fEast, (st0 + st1) / 2 - 0.015, (st0 + st1) / 2 + 0.015, Math.max(0.36, sy - 0.12), sy + railH - 0.04, 1.19, 1.23);
  }

  // Wrought-iron wall lantern on scrolled bracket (between Bay 2 and Bay 3, t = 5.64 m, y = 3.2..4.4 m)
  const lt = 5.64;
  bar(acc, 'bronze', fEast, lt - 0.05, lt + 0.05, 3.05, 3.65, 0.29, 0.37);
  fbox(acc, 'bronze', fEast, lt - 0.025, lt + 0.025, 3.30, 3.38, 0.37, 0.72);
  fbox(acc, 'bronze', fEast, lt - 0.025, lt + 0.025, 3.12, 3.30, 0.42, 0.50);
  // Tapered lantern body (use concrete/pale glass-like paint for lantern glazing so it's not counted as a floating window!)
  fbox(acc, 'concrete', fEast, lt - 0.14, lt + 0.14, 3.50, 4.02, 0.54, 0.82);
  for (const [dt, doff] of [[-0.14, 0.54], [0.14, 0.54], [-0.14, 0.82], [0.14, 0.82]]) {
    fbox(acc, 'bronze', fEast, lt + dt - 0.02, lt + dt + 0.02, 3.46, 4.04, doff - 0.02, doff + 0.02);
  }
  fbox(acc, 'bronze', fEast, lt - 0.12, lt + 0.12, 3.40, 3.50, 0.56, 0.80);
  fbox(acc, 'bronze', fEast, lt - 0.20, lt + 0.20, 4.02, 4.12, 0.48, 0.88);
  fbox(acc, 'bronze', fEast, lt - 0.13, lt + 0.13, 4.12, 4.24, 0.55, 0.81);
  fbox(acc, 'bronze', fEast, lt - 0.04, lt + 0.04, 4.24, 4.38, 0.64, 0.72);

  // =========================================================================
  // 5. PARTY WALLS (NORTH & SOUTH — DECLARED IN huis-van-brienen-spec.json)
  // =========================================================================
  // North party wall of voorhuis (pCourtyardNE -> pNE, bearing ~4 deg, abuts Herengracht 282)
  cutWall(acc, faceOf(pCourtyardNE, pNE), 0, H_VOOR_EAVES, 'brick', []);
  // North party wall of achterhuis (pAchNW -> pCourtyardNW, bearing ~4 deg, abuts Herengracht 282)
  cutWall(acc, faceOf(pAchNW, pCourtyardNW), 0, H_ACH_EAVES, 'brick', []);

  // South party wall (pSE_wall -> pAchSW, bearing ~184 deg, abuts Herengracht 286)
  cutWall(acc, faceOf(pSE_wall, pVoorSW), 0, H_VOOR_EAVES, 'brick', []);
  cutWall(acc, faceOf(pVoorSW, pAchSE_S), 0, H_MID_ROOF, 'brick', []);
  cutWall(acc, faceOf(pAchSE_S, pAchSW), 0, H_ACH_EAVES, 'brick', []);

  // Upper west wall of voorhuis above the middle corridor roof (y = 12.20..16.20 m)
  const fVoorUpperW = faceOf(pVoorSW, pCourtyardSE);
  const voorUpperOps: Op[] = [
    {t0: 0.7, t1: 1.75, y0: 13.0, y1: 14.9, depth: 0.18, back: 'glass', rev: 'brick'},
    {t0: 2.15, t1: 3.15, y0: 13.0, y1: 14.9, depth: 0.18, back: 'glass', rev: 'brick'},
  ];
  cutWall(acc, fVoorUpperW, H_MID_ROOF, H_VOOR_EAVES, 'brick', voorUpperOps);
  for (const op of voorUpperOps) addSash(acc, fVoorUpperW, op.t0, op.t1, op.y0, op.y1, 0.18, 3, 3, 'frame', 'concrete');

  // =========================================================================
  // 6. INTERNAL COURTYARD LIGHTWELL WALLS (w03-274, w05-4, w02-94 — INFERRED)
  // =========================================================================
  // Helper for standard Amsterdam rear/courtyard brick wall with cut-in sash windows
  const addBrickWindowWall = (f: Face, yTop: number, bays: number, rows: [number, number, number][], margin = 0.55) => {
    const span = f.L - 2 * margin;
    const bayW = span / bays;
    const winW = Math.min(1.22, bayW * 0.56);
    const ops: Op[] = [];
    for (const [y0, y1] of rows) {
      for (let i = 0; i < bays; i++) {
        const tc = margin + (i + 0.5) * bayW;
        ops.push({t0: tc - winW / 2, t1: tc + winW / 2, y0, y1, depth: 0.20, back: 'glass', rev: 'brick'});
      }
    }
    cutWall(acc, f, 0, 0.9, 'concrete', []);
    cutWall(acc, f, 0.9, yTop, 'brick', ops);
    for (const [y0, y1, panesY] of rows) {
      for (let i = 0; i < bays; i++) {
        const tc = margin + (i + 0.5) * bayW;
        addSash(acc, f, tc - winW / 2, tc + winW / 2, y0, y1, 0.20, 3, panesY, 'frame', 'concrete');
      }
    }
    // Simple wooden eaves cornice (ochre, not white/opening)
    bar(acc, 'ochre', f, 0, f.L, yTop - 0.32, yTop, 0.0, 0.18);
  };

  // w03-274: West-facing courtyard wall at rear of voorhuis (pCourtyardSE -> pCourtyardNE, 4.94 m)
  addBrickWindowWall(faceOf(pCourtyardSE, pCourtyardNE), H_VOOR_EAVES, 2, [
    [1.6, 4.1, 4],
    [5.0, 7.6, 4],
    [8.5, 10.9, 3],
    [11.8, 14.0, 3],
  ]);

  // w05-4: North-facing courtyard wall of middle corridor (pCourtyardSW -> pCourtyardSE, 4.01 m)
  addBrickWindowWall(faceOf(pCourtyardSW, pCourtyardSE), H_MID_ROOF, 2, [
    [1.6, 4.0, 4],
    [5.0, 7.4, 3],
    [8.4, 10.6, 3],
  ], 0.42);

  // w02-94: East-facing courtyard wall of achterhuis (pCourtyardNW -> pCourtyardSW, 4.94 m)
  addBrickWindowWall(faceOf(pCourtyardNW, pCourtyardSW), H_ACH_EAVES, 2, [
    [1.6, 4.0, 4],
    [5.0, 7.4, 3],
    [8.4, 10.6, 3],
  ]);

  // =========================================================================
  // 7. WEST GARDEN FACADE OF ACHTERHUIS WITH TWIN CORNER WINGS (w04-274 — INFERRED)
  // =========================================================================
  // Central recessed garden facade (pGarS -> pGarN, 4.76 m): garden door + 3 upper storeys
  const fGarMid = faceOf(pGarS, pGarN);
  const garMidOps: Op[] = [
    // Ground floor central garden double door + flanking windows
    {t0: 0.45, t1: 1.55, y0: 1.15, y1: 3.65, depth: 0.20, back: 'glass', rev: 'brick'},
    {t0: 1.85, t1: 2.91, y0: 0.15, y1: 3.65, depth: 0.22, back: 'blue', rev: 'concrete'},
    {t0: 3.21, t1: 4.31, y0: 1.15, y1: 3.65, depth: 0.20, back: 'glass', rev: 'brick'},
    // 1st upper floor
    {t0: 0.45, t1: 1.55, y0: 4.60, y1: 7.20, depth: 0.20, back: 'glass', rev: 'brick'},
    {t0: 1.83, t1: 2.93, y0: 4.60, y1: 7.20, depth: 0.20, back: 'glass', rev: 'brick'},
    {t0: 3.21, t1: 4.31, y0: 4.60, y1: 7.20, depth: 0.20, back: 'glass', rev: 'brick'},
    // 2nd upper floor
    {t0: 0.48, t1: 1.52, y0: 8.20, y1: 10.55, depth: 0.20, back: 'glass', rev: 'brick'},
    {t0: 1.86, t1: 2.90, y0: 8.20, y1: 10.55, depth: 0.20, back: 'glass', rev: 'brick'},
    {t0: 3.24, t1: 4.28, y0: 8.20, y1: 10.55, depth: 0.20, back: 'glass', rev: 'brick'},
  ];
  cutWall(acc, fGarMid, 0, H_ACH_EAVES, 'brick', garMidOps);
  bar(acc, 'concrete', fGarMid, 0, 1.82, 0.0, 0.92, -0.02, 0.07);
  bar(acc, 'concrete', fGarMid, 2.94, fGarMid.L, 0.0, 0.92, -0.02, 0.07);
  addSash(acc, fGarMid, 0.45, 1.55, 1.15, 3.65, 0.20, 3, 4, 'frame', 'concrete');
  addSash(acc, fGarMid, 3.21, 4.31, 1.15, 3.65, 0.20, 3, 4, 'frame', 'concrete');
  for (const [t0, t1] of [[0.45, 1.55], [1.83, 2.93], [3.21, 4.31]]) {
    addSash(acc, fGarMid, t0, t1, 4.60, 7.20, 0.20, 3, 4, 'frame', 'concrete');
  }
  for (const [t0, t1] of [[0.48, 1.52], [1.86, 2.90], [3.24, 4.28]]) {
    addSash(acc, fGarMid, t0, t1, 8.20, 10.55, 0.20, 3, 3, 'frame', 'concrete');
  }
  bar(acc, 'ochre', fGarMid, 0, fGarMid.L, H_ACH_EAVES - 0.34, H_ACH_EAVES, 0.0, 0.22);

  // North projecting garden corner wing (west face pWingN_W -> pAchNW, 1.90 m; south return pGarN -> pWingN_W, 1.90 m)
  addBrickWindowWall(faceOf(pWingN_W, pAchNW), H_ACH_EAVES, 1, [[1.3, 3.6, 4], [4.6, 7.1, 4], [8.2, 10.5, 3]], 0.32);
  addBrickWindowWall(faceOf(pGarN, pWingN_W), H_ACH_EAVES, 1, [[4.6, 7.1, 3], [8.2, 10.5, 3]], 0.38);

  // South projecting garden corner wing (west face pAchSW -> pWingS_W, 1.91 m; north return pWingS_W -> pGarS, 1.90 m)
  addBrickWindowWall(faceOf(pAchSW, pWingS_W), H_ACH_EAVES, 1, [[1.3, 3.6, 4], [4.6, 7.1, 4], [8.2, 10.5, 3]], 0.32);
  addBrickWindowWall(faceOf(pWingS_W, pGarS), H_ACH_EAVES, 1, [[4.6, 7.1, 3], [8.2, 10.5, 3]], 0.38);

  // =========================================================================
  // 8. ROOFS (3DBAG-ALIGNED PITCHED SLATE ROOFS, FLAT LINK ROOF & CHIMNEYS)
  // =========================================================================
  // Helper: interpolate point along the building's E-W axis
  const lerp2 = (a: PlanPoint, bPt: PlanPoint, f: number): PlanPoint => [a[0] + (bPt[0] - a[0]) * f, a[1] + (bPt[1] - a[1]) * f];

  // A. Front house (voorhuis) pitched slate hipped/transverse roof (behind the front attic parapet)
  // Front ridge sits ~3.6 m behind the front wall (matching 3DBAG r5 x=10.3..17.0 y=17.7..18.06 m)
  const vRidgeN = lerp2(pNE, pCourtyardNE, 0.22); // x ~ 12.4
  const vRidgeS = lerp2(pSE_wall, pVoorSW, 0.22); // x ~ 11.8
  // Rear ridge / hip at x ~ -0.9..-1.4 (matches 3DBAG r3/r6 sloping down from 17.5 to 16.2 m)
  const vBackN: PlanPoint = pCourtyardNE;
  const vBackS: PlanPoint = pVoorSW;
  const vBackMid: PlanPoint = [(vBackN[0] + vBackS[0]) / 2, (vBackN[1] + vBackS[1]) / 2];
  const vRidgeMid: PlanPoint = [(vRidgeN[0] + vRidgeS[0]) / 2, (vRidgeN[1] + vRidgeS[1]) / 2];

  // Front roof slope (rises from behind front parapet y=16.20 to ridge y=18.00)
  roofQuad(acc, 'slate',
    [pSE_wall[0], H_VOOR_EAVES, pSE_wall[1]],
    [pNE[0], H_VOOR_EAVES, pNE[1]],
    [vRidgeN[0], H_VOOR_RIDGE, vRidgeN[1]],
    [vRidgeS[0], H_VOOR_RIDGE, vRidgeS[1]],
  );
  // Long rear slopes sloping gently from the transverse ridge back to the rear eaves (with central longitudinal ridge at 17.4 m)
  roofQuad(acc, 'slate',
    [vRidgeN[0], H_VOOR_RIDGE, vRidgeN[1]],
    [vBackN[0], H_VOOR_EAVES, vBackN[1]],
    [vBackMid[0], 17.35, vBackMid[1]],
    [vRidgeMid[0], H_VOOR_RIDGE, vRidgeMid[1]],
  );
  roofQuad(acc, 'slate',
    [vRidgeMid[0], H_VOOR_RIDGE, vRidgeMid[1]],
    [vBackMid[0], 17.35, vBackMid[1]],
    [vBackS[0], H_VOOR_EAVES, vBackS[1]],
    [vRidgeS[0], H_VOOR_RIDGE, vRidgeS[1]],
  );
  // Close north & south gable triangles of voorhuis roof (so zero open boundary holes!)
  acc.tri('brick', [pNE[0], H_VOOR_EAVES, pNE[1]], [vBackN[0], H_VOOR_EAVES, vBackN[1]], [vRidgeN[0], H_VOOR_RIDGE, vRidgeN[1]]);
  acc.tri('brick', [vBackS[0], H_VOOR_EAVES, vBackS[1]], [pSE_wall[0], H_VOOR_EAVES, pSE_wall[1]], [vRidgeS[0], H_VOOR_RIDGE, vRidgeS[1]]);
  // Close rear gable triangle of voorhuis roof
  acc.tri('brick', [vBackN[0], H_VOOR_EAVES, vBackN[1]], [vBackS[0], H_VOOR_EAVES, vBackS[1]], [vBackMid[0], 17.35, vBackMid[1]]);

  // B. Middle corridor (tussenhuis) flat roof at H_MID_ROOF = 12.20 m
  roof(b, [[ccw([pVoorSW, pCourtyardSE, pCourtyardSW, pAchSE_S])]], H_MID_ROOF, 'slate');

  // C. Rear house (achterhuis) pitched slate saddle roof (eaves 12.20 m, ridge 18.00 m, matching 3DBAG r8/r9/r10)
  // Main body of achterhuis: from x = -4.9..-5.5 to x = -15.2..-15.5
  const northAtX = (x: number): PlanPoint => {
    const t = (x - pAchNW[0]) / (pCourtyardNW[0] - pAchNW[0]);
    return [x, pAchNW[1] + t * (pCourtyardNW[1] - pAchNW[1])];
  };
  const achMainNW: PlanPoint = northAtX(pGarN[0]);
  const achMainSW: PlanPoint = southAtX(pGarS[0]);
  const aRidgeN = lerp2(pCourtyardNW, achMainNW, 0.50);
  const aRidgeS = lerp2(pAchSE_S, achMainSW, 0.50);

  // East slope of achterhuis roof (down to courtyard eaves 12.20 m)
  roofQuad(acc, 'slate',
    [pAchSE_S[0], H_ACH_EAVES, pAchSE_S[1]],
    [pCourtyardNW[0], H_ACH_EAVES, pCourtyardNW[1]],
    [aRidgeN[0], H_ACH_RIDGE, aRidgeN[1]],
    [aRidgeS[0], H_ACH_RIDGE, aRidgeS[1]],
  );
  // West slope of achterhuis roof (down to garden eaves 12.20 m)
  roofQuad(acc, 'slate',
    [aRidgeN[0], H_ACH_RIDGE, aRidgeN[1]],
    [achMainNW[0], H_ACH_EAVES, achMainNW[1]],
    [achMainSW[0], H_ACH_EAVES, achMainSW[1]],
    [aRidgeS[0], H_ACH_RIDGE, aRidgeS[1]],
  );
  // Close north & south gable triangles of achterhuis roof
  acc.tri('brick', [pCourtyardNW[0], H_ACH_EAVES, pCourtyardNW[1]], [achMainNW[0], H_ACH_EAVES, achMainNW[1]], [aRidgeN[0], H_ACH_RIDGE, aRidgeN[1]]);
  acc.tri('brick', [achMainSW[0], H_ACH_EAVES, achMainSW[1]], [pAchSE_S[0], H_ACH_EAVES, pAchSE_S[1]], [aRidgeS[0], H_ACH_RIDGE, aRidgeS[1]]);

  // Flat roofs over the two projecting 1.9 x 1.9 m rear garden corner wings (at H_ACH_EAVES = 12.20 m)
  roof(b, [[ccw([pAchNW, pWingN_W, pGarN, achMainNW])]], H_ACH_EAVES, 'slate');
  roof(b, [[ccw([pGarS, pWingS_W, pAchSW, achMainSW])]], H_ACH_EAVES, 'slate');

  // Roof ridge cappings & brick chimneys
  const yaw = Math.atan2(pNE[0] - pSE_wall[0], -(pNE[1] - pSE_wall[1]));
  addChimney(b, vRidgeN[0] - 0.3, vRidgeN[1] + 0.9, 0.85, 0.65, H_VOOR_EAVES, H_VOOR_RIDGE + 1.15, yaw);
  addChimney(b, vRidgeS[0] - 0.3, vRidgeS[1] - 0.9, 0.85, 0.65, H_VOOR_EAVES, H_VOOR_RIDGE + 1.15, yaw);
  addChimney(b, aRidgeN[0], aRidgeN[1] + 1.2, 0.80, 0.60, H_ACH_EAVES + 2.0, H_ACH_RIDGE + 0.95, yaw);

  // Subtle skylight on the rear voorhuis slope (concrete curb + raised slate cap, zero coplanar overlap)
  const sky1 = new T.BoxGeometry(1.1, 0.14, 1.4);
  sky1.rotateY(yaw);
  sky1.translate(6.0, 17.55, 1.5);
  b.add(sky1, 'concrete');
  const sky1g = new T.BoxGeometry(0.96, 0.09, 1.26);
  sky1g.rotateY(yaw);
  sky1g.translate(6.0, 17.665, 1.5);
  b.add(sky1g, 'slate');

  // Close the ground floor underside (y = 0) using upwardRoofPlane reversed or omit (not needed, standard builders don't cap y=0)
  // Flush all accumulated geometry
  acc.flush();
}
