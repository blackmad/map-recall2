import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './sportcity-haarlemmer-houttuinen-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Haarlemmer Houttuinen 39-43 (SportCity Boutique Gym, by Posthoornkerk / Prinseneiland, Amsterdam).
 * BAG pand 0363100012167534 (1793; Rijksmonument 1287 "Pand met houten gevel onder rechte lijst met dakkapel"
 * & Rijksmonument 1288 "Pand met gevel onder gesneden rechte lijst"):
 * Twin historic canal-district houses — 3-storey pale off-white horizontal timber-clad left house (#39) with
 * roof dormer (dakkapel) and black iron Juliet balconies, paired with 4-storey warm brown brick right house (#43)
 * with carved console cornice — over a continuous white-corniced dark SportCity storefront, backed by a deep
 * 7.65 m brick gym hall with roof skylights.
 */
export function buildSportcityHaarlemmerHouttuinen(_w: number, _d: number, b: BuildingTools) {
  const {add, box, sign} = b;
  const ring = source.nativeRing as [number, number][];

  // ---- 1. Rear Gym Hall & Full Exact BAG Footprint Base (0..7.65 m, 3DBAG idx 11: 7.61..8.01 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 7.65), 'brick');
  add(upwardRoofPlane(baseShape, 7.65), 'concrete');

  // Streetfront orientation along Haarlemmer Houttuinen (e0 + e1, brg 43.5 deg)
  const pLeft = ring[0];  // [20.1, -14.3]
  const pMid = ring[1];   // [14.9, -19.1]
  const pRight = ring[2]; // [9.7, -24.0]
  const dx = pRight[0] - pLeft[0], dz = pRight[1] - pLeft[1];
  const fullLen = Math.hypot(dx, dz);
  const ux = dx / fullLen, uz = dz / fullLen;
  const nx = -uz, nz = ux;
  const frontAng = Math.atan2(nx, nz);

  const pt = (u: number, out = 0): [number, number] => [
    pLeft[0] + ux * u + nx * out,
    pLeft[1] + uz * u + nz * out,
  ];

  function addPitchedRoof(u0: number, u1: number, depth: number, yEaves: number, yRidge: number) {
    const shape = new T.Shape([
      new T.Vector2(0, yEaves),
      new T.Vector2(depth, yEaves),
      new T.Vector2(depth / 2, yRidge),
    ]);
    const g = new T.ExtrudeGeometry(shape, {depth: u1 - u0, bevelEnabled: false});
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

  // Crisp multi-pane sash window helper with back faces sunk into host wall (zero float gap!) and >=5 cm layer steps
  function addSashWindow(
    u: number,
    y0: number,
    w: number,
    h: number,
    outBase: number,
    opts: {outerFrame: 'white' | 'dark'; innerBars: 'white' | 'dark'; cols: number; rows: number; sill?: boolean},
  ) {
    const [fx, fz] = pt(u, outBase - 0.02);
    box(fx, y0 - 0.05, fz, w + 0.16, h + 0.10, 0.24, opts.outerFrame, frontAng);
    const [gx, gz] = pt(u, outBase + 0.04);
    box(gx, y0, gz, w, h, 0.24, 'glass', frontAng);
    for (let c = 1; c < opts.cols; c++) {
      const du = -w / 2 + (w * c) / opts.cols;
      const [mx, mz] = pt(u + du, outBase + 0.10);
      box(mx, y0, mz, 0.045, h, 0.22, opts.innerBars, frontAng);
    }
    for (let r = 1; r < opts.rows; r++) {
      const [tx, tz] = pt(u, outBase + 0.10);
      box(tx, y0 + (h * r) / opts.rows - 0.02, tz, w, 0.05, 0.22, opts.innerBars, frontAng);
    }
    if (opts.sill) {
      const [sx, sz] = pt(u, outBase + 0.08);
      box(sx, y0 - 0.16, sz, w + 0.28, 0.11, 0.34, 'white', frontAng);
    }
  }

  const leftLen = Math.hypot(pMid[0] - pLeft[0], pMid[1] - pLeft[1]);
  const rightLen = fullLen - leftLen;
  const frontDepth = 11.2;

  // ---- 2. Left Twin House (#39, Rijksmonument 1287: Timber Clapboard Front + Cornice + Roof Dormer, 0..14.10 m) ----
  const [lx, lz] = pt(leftLen / 2, -frontDepth / 2);
  const [lfx, lfz] = pt(leftLen / 2, 0.04);
  box(lfx, 3.65, lfz, leftLen - 0.08, 7.35, 0.24, 'stone', frontAng);
  box(lx, 7.65, lz, leftLen - 0.10, 3.35, frontDepth, 'stone', frontAng);

  // Horizontal wooden clapboard weatherboarding courses across #39 (houten gevel, w02-43.jpg)
  for (let yCourse = 3.85; yCourse <= 10.25; yCourse += 0.34) {
    const [cx, cz] = pt(leftLen / 2, 0.19);
    box(cx, yCourse, cz, leftLen - 0.24, 0.06, 0.06, 'stone', frontAng);
  }

  // Moulded straight eaves cornice with console brackets (10.55..10.98 m, strictly within wall width)
  const [lcx, lcz] = pt(leftLen / 2, 0.18);
  box(lcx, 10.55, lcz, leftLen - 0.20, 0.18, 0.28, 'white', frontAng);
  const [lcx2, lcz2] = pt(leftLen / 2, 0.24);
  box(lcx2, 10.73, lcz2, leftLen - 0.16, 0.22, 0.38, 'white', frontAng);
  for (let k = 0; k < 7; k++) {
    const [bx, bz] = pt(0.65 + (k * (leftLen - 1.30)) / 6, 0.22);
    box(bx, 10.36, bz, 0.12, 0.19, 0.24, 'white', frontAng);
  }
  addPitchedRoof(0.05, leftLen - 0.05, frontDepth, 11.00, 14.10);

  // Rijksmonument 1287 roof dormer (dakkapel) centered on the front roof slope of #39 (host body in 'stone')
  const [dmx, dmz] = pt(leftLen / 2, -2.05);
  box(dmx, 11.35, dmz, 1.68, 1.78, 1.85, 'stone', frontAng);
  const [dmcx, dmcz] = pt(leftLen / 2, -2.00);
  box(dmcx, 13.13, dmcz, 1.84, 0.16, 2.02, 'slate', frontAng);
  addSashWindow(leftLen / 2, 11.72, 0.96, 1.05, -1.12, {outerFrame: 'white', innerBars: 'dark', cols: 2, rows: 2});

  // ---- 3. Right Twin House (#43, Rijksmonument 1288: Warm Brown Brick + Carved Straight Cornice, 0..17.40 m) ----
  const [rx, rz] = pt(leftLen + rightLen / 2, -frontDepth / 2);
  box(rx, 7.65, rz, rightLen - 0.10, 6.25, frontDepth, 'brick', frontAng);
  const [rcx, rcz] = pt(leftLen + rightLen / 2, 0.16);
  box(rcx, 13.44, rcz, rightLen - 0.22, 0.18, 0.28, 'white', frontAng);
  const [rcx2, rcz2] = pt(leftLen + rightLen / 2, 0.22);
  box(rcx2, 13.62, rcz2, rightLen - 0.18, 0.24, 0.38, 'white', frontAng);
  for (let k = 0; k < 8; k++) {
    const [bx, bz] = pt(leftLen + 0.65 + (k * (rightLen - 1.30)) / 7, 0.20);
    box(bx, 13.24, bz, 0.13, 0.20, 0.24, 'white', frontAng);
  }
  addPitchedRoof(leftLen + 0.05, fullLen - 0.05, frontDepth, 13.90, 17.40);

  // ---- 4. Continuous White-Corniced Dark SportCity Gym Storefront & Historic Panelled Doors (0..3.68 m) ----
  const [scx, scz] = pt(fullLen / 2, 0.18);
  box(scx, 3.34, scz, fullLen - 0.16, 0.18, 0.34, 'white', frontAng);
  const [scx2, scz2] = pt(fullLen / 2, 0.24);
  box(scx2, 3.52, scz2, fullLen - 0.12, 0.20, 0.42, 'white', frontAng);
  // Low stone plinth sill across streetfront
  const [plx, plz] = pt(fullLen / 2, 0.08);
  box(plx, 0.0, plz, fullLen, 0.22, 0.22, 'concrete', frontAng);

  // Seven crisp white storefront pilasters framing the twin gym windows and recessed panelled doors (w02-43.jpg)
  for (const uPil of [0.22, 3.85, 5.45, 7.15, 8.55, 10.45, fullLen - 0.22]) {
    const [px, pz] = pt(uPil, 0.14);
    box(px, 0.0, pz, 0.32, 3.36, 0.28, 'white', frontAng);
    const [capX, capZ] = pt(uPil, 0.18);
    box(capX, 3.16, capZ, 0.40, 0.18, 0.34, 'white', frontAng);
  }

  // Left big dark SportCity gym window (u: 0.42..3.66) with dark mullions & transom
  addSashWindow(2.04, 0.24, 3.10, 2.98, 0.0, {outerFrame: 'dark', innerBars: 'dark', cols: 3, rows: 2});
  // Historic panelled doors & transoms in central bays (u = 4.65, 6.30, 7.85) + window bay (u = 9.50)
  for (const uDoor of [4.65, 6.30, 7.85]) {
    const [dx2, dz2] = pt(uDoor, 0.06);
    box(dx2, 0.20, dz2, 1.12, 2.25, 0.18, 'dark', frontAng);
    addSashWindow(uDoor, 2.55, 1.04, 0.66, 0.0, {outerFrame: 'dark', innerBars: 'dark', cols: 2, rows: 1});
  }
  addSashWindow(9.50, 0.72, 1.42, 2.48, 0.0, {outerFrame: 'white', innerBars: 'dark', cols: 2, rows: 2, sill: true});
  // Right big dark SportCity gym window (u: 10.65..14.05)
  addSashWindow(12.35, 0.24, 3.15, 2.98, 0.0, {outerFrame: 'dark', innerBars: 'dark', cols: 3, rows: 2});

  // Crisp white SPORTCITY. signs on the dark storefront headers
  const [sg1x, sg1z] = pt(2.04, 0.26);
  sign('SPORTCITY.', sg1x, 2.76, sg1z, 0.052, 'white', 2.7, frontAng);
  const [sg2x, sg2z] = pt(12.35, 0.26);
  sign('SPORTCITY', sg2x, 2.80, sg2z, 0.040, 'white', 2.3, frontAng);

  // ---- 5. Upper Sash Windows & Black Iron Juliet Balconies (w02-43.jpg: 3+3 bays) ----
  // Left pale-white house (#39): 3 bays × 2 upper storeys (1st floor tall casements with black Juliet balconies + 2nd floor)
  for (let k = 0; k < 3; k++) {
    const u = 1.25 + k * 2.30;
    addSashWindow(u, 4.35, 1.46, 2.70, 0.14, {outerFrame: 'dark', innerBars: 'dark', cols: 2, rows: 3, sill: true});
    // Black iron Juliet balcony railing (4.35..5.28 m, protruding cleanly to out = 0.42 m)
    const [bx, bz] = pt(u, 0.40);
    box(bx, 5.22, bz, 1.68, 0.06, 0.08, 'dark', frontAng);
    box(bx, 4.40, bz, 1.68, 0.06, 0.08, 'dark', frontAng);
    for (let bar = -4; bar <= 4; bar++) {
      const [barx, barz] = pt(u + bar * 0.19, 0.40);
      box(barx, 4.40, barz, 0.04, 0.84, 0.04, 'dark', frontAng);
    }
    addSashWindow(u, 8.00, 1.44, 1.88, 0.14, {outerFrame: 'dark', innerBars: 'dark', cols: 2, rows: 2, sill: true});
  }

  // Right brown-brick house (#43): 3 bays × 3 upper storeys with crisp white sash frames, dark inner bars & white sills
  for (let k = 0; k < 3; k++) {
    const u = leftLen + 1.25 + k * 2.30;
    addSashWindow(u, 4.35, 1.54, 2.70, 0.02, {outerFrame: 'white', innerBars: 'white', cols: 2, rows: 2, sill: true});
    addSashWindow(u, 8.00, 1.54, 2.18, 0.02, {outerFrame: 'white', innerBars: 'white', cols: 2, rows: 2, sill: true});
    addSashWindow(u, 11.05, 1.54, 1.62, 0.02, {outerFrame: 'white', innerBars: 'white', cols: 2, rows: 1, sill: true});
  }

  // ---- 6. Rear Courtyard Gym Hall Windows, Brick Pilasters & Flat-Roof Skylights (w01-313) ----
  for (const idx of [2, 3, 13, 15]) {
    const a = ring[idx], c = ring[(idx + 1) % ring.length];
    const edx = c[0] - a[0], edz = c[1] - a[1], len = Math.hypot(edx, edz);
    if (len < 6.0) continue;
    const eux = edx / len, euz = edz / len;
    const enx = -euz, enz = eux;
    const eAng = Math.atan2(enx, enz);
    const bays = Math.max(2, Math.round((len - 2.4) / 4.2));
    const bayW = (len - 2.4) / bays;
    // Parapet coping along rear brick hall wall
    box(a[0] + (eux * len) / 2 + enx * 0.08, 7.50, a[1] + (euz * len) / 2 + enz * 0.08, len, 0.22, 0.28, 'concrete', eAng);
    for (let k = 0; k <= bays; k++) {
      const up = 1.2 + k * bayW;
      box(a[0] + eux * up + enx * 0.08, 0.0, a[1] + euz * up + enz * 0.08, 0.36, 7.50, 0.18, 'brick', eAng);
    }
    for (const [y0, h] of [[0.70, 2.40], [4.15, 2.35]] as [number, number][]) {
      for (let k = 0; k < bays; k++) {
        const u = 1.2 + (k + 0.5) * bayW;
        const ww = Math.max(1.2, bayW - 0.92);
        const wx = a[0] + eux * u, wz = a[1] + euz * u;
        box(wx + enx * 0.06, y0 - 0.05, wz + enz * 0.06, ww + 0.14, h + 0.10, 0.12, 'dark', eAng);
        box(wx + enx * 0.12, y0, wz + enz * 0.12, ww, h, 0.12, 'glass', eAng);
        box(wx + enx * 0.18, y0 + h * 0.5, wz + enz * 0.18, ww, 0.05, 0.10, 'dark', eAng);
        box(wx + enx * 0.18, y0, wz + enz * 0.18, 0.05, h, 0.10, 'dark', eAng);
        box(wx + enx * 0.14, y0 - 0.14, wz + enz * 0.14, ww + 0.24, 0.10, 0.20, 'concrete', eAng);
      }
    }
  }

  // Three glazed roof-lantern skylights on the deep 7.65 m rear gym hall roof
  for (const [sx, sz] of [[-4.5, 0.5], [-8.0, 3.8], [-1.0, -2.8]] as [number, number][]) {
    box(sx, 7.65, sz, 3.4, 0.32, 2.2, 'concrete', frontAng);
    box(sx, 7.97, sz, 3.1, 0.36, 1.9, 'glass', frontAng);
    box(sx, 8.33, sz, 3.3, 0.08, 2.1, 'dark', frontAng);
  }
}
