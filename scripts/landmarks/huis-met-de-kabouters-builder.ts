import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import f1 from './huis-met-de-kabouters-footprints.json';
import f2 from './huis-met-de-kabouters-251-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Huis met de Kabouters (Ceintuurbaan 251–255, A.C. Boerma, 1884–1885).
 * Unites BAG pand 0363100012236309 (253–255) and BAG pand 0363100012233516 (251) into one
 * symmetric 21.27 m wide ensemble in native east/south metres anchored on 0363100012236309.
 */
export function buildHuisMetDeKabouters(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;

  // Offset of pand 251 relative to pand 253-255 anchorRD
  const offX = f2.anchorRD[0] - f1.anchorRD[0];
  const offZ = -(f2.anchorRD[1] - f1.anchorRD[1]);

  // Combined seamless union polygon of 253-255 (f1) + 251 (f2) along their exact shared edge (8.707,-0.221)-(1.892,-13.523)
  const r1 = f1.rings[0] as [number, number][];
  const r2 = (f2.rings[0] as [number, number][]).map(([x, z]): [number, number] => [x + offX, z + offZ]);
  // Union outer ring: f1[0..5] -> f2[0..7] -> f1[6..13] (no duplicate vertex!)
  const unionRing: [number, number][] = [
    ...r1.slice(0, 6),
    ...r2.slice(0, 8),
    ...r1.slice(6),
  ];

  // Street front runs NE (left in photo) L = (8.213, -16.761) -> SW (right in photo) R = (-10.720, -7.062)
  const L: [number, number] = [8.213, -16.761];
  const R: [number, number] = [-10.720, -7.062];
  const dx = R[0] - L[0], dz = R[1] - L[1], W = Math.hypot(dx, dz); // 21.27 m
  const ux = dx / W, uz = dz / W; // along front NE -> SW
  const nx = uz, nz = -ux;        // outward normal NNW (bearing 332.9 deg): (-0.456, -0.890)
  // Wait: check sign! uz = +0.456 -> (+uz, -ux) = (+0.456, +0.890) = SSE (inward)!
  // So outward NNW is (-uz, +ux) = (-0.456, -0.890)!
  const outX = -uz, outZ = ux;
  const angF = Math.atan2(outX, outZ);

  const ptF = (u: number, out = 0): [number, number] => [L[0] + ux * u + outX * out, L[1] + uz * u + outZ * out];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.10) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptF(u, midOut);
    box(x, y, z, w, h, depth, c, angF);
  }

  // ---- 1. Exact Combined BAG Union Shell (y = 0 .. 15.8 m) ----
  const unionShape = makeShape(unionRing);
  add(openTopPrism(unionShape, 0, 0.85), 'concrete'); // pale bluestone plinth
  add(openTopPrism(unionShape, 0.85, 15.8), 'brick');
  add(upwardRoofPlane(unionShape, 15.8), 'slate');

  // Watertight main pitched slate roof (y = 15.8 .. 20.2 m, spanning u in [0.1, W-0.1], depth 0.5..14.0 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-6.8, 15.8);
    rs.lineTo(6.8, 15.8);
    rs.lineTo(1.8, 20.1);
    rs.lineTo(-1.8, 20.1);
    rs.closePath();
    // Extrude along front axis u (angle = Math.atan2(ux, uz))
    const rg = new T.ExtrudeGeometry(rs, {depth: W - 0.2, bevelEnabled: false});
    const angU = Math.atan2(ux, uz);
    const [rx, rz] = ptF(0.1, -7.4);
    add(rg, 'slate', rx, 0, rz, angU);
  }

  // ---- 2. Horizontal Pale Stone Speklagen (bands) & Eaves Cornice ----
  for (const y of [3.70, 7.55, 11.45, 15.45]) {
    wallBox(W / 2, y, W - 0.08, 0.22, 0.12, 'white', 0.08);
  }

  // ---- 3. Crisp Multi-Pane Windows (zero z-fight!) ----
  function dutchWindow(u: number, y: number, w: number, h: number, lights = 2) {
    const fw = 0.10;
    wallBox(u, y + fw * 0.5, w - fw, h - fw, 0.10, 'glass', 0.10);
    wallBox(u - w / 2 + fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u + w / 2 - fw / 2, y, fw, h, 0.18, 'white', 0.08);
    wallBox(u, y, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    wallBox(u, y + h - fw, w - fw * 2 - 0.04, fw, 0.18, 'white', 0.08);
    for (let i = 1; i < lights; i++) {
      const mu = u - w / 2 + (w * i) / lights;
      wallBox(mu, y + fw + 0.02, 0.09, h - fw * 2 - 0.04, 0.18, 'white', 0.08);
    }
    // Horizontal transom
    for (let i = 0; i < lights; i++) {
      const segW = w / lights - (i === 0 ? fw : 0.045) - (i === lights - 1 ? fw : 0.045) - 0.04;
      const segL = u - w / 2 + (w * i) / lights + (i === 0 ? fw : 0.045) + 0.02;
      if (segW > 0.08) wallBox(segL + segW / 2, y + h * 0.68, segW, 0.09, 0.18, 'white', 0.08);
    }
    // Stone sill & arch/lintel
    wallBox(u, y - 0.16, w + 0.24, 0.16, 0.22, 'white', 0.06);
    wallBox(u, y + h, w + 0.24, 0.20, 0.22, 'white', 0.06);
  }

  // Ground floor windows & 3 pointed Gothic dark recessed doors
  for (const wu of [1.90, 3.85, 8.6, 12.6, 17.4, 19.35]) {
    dutchWindow(wu, 1.05, 1.55, 2.35, 2);
  }
  for (const du of [6.25, 10.63, 15.0]) {
    wallBox(du, 0.05, 1.45, 3.30, 0.10, 'dark', 0.08);
    wallBox(du, 3.35, 1.80, 0.26, 0.22, 'white', 0.06);
  }

  // Flanking outer windows on 1st & 2nd floors (beside the twin erkers and central balcony)
  for (const fy of [4.20, 8.10]) {
    for (const wu of [1.40, 6.25, 15.0, 19.85]) {
      dutchWindow(wu, fy, 1.55, 2.85, 2);
    }
  }

  // Top full storey (3rd floor, y = 12.0 .. 14.9 m): 7 symmetric bays across the whole 21.3 m front!
  const topBays = [1.45, 3.85, 6.45, 10.63, 14.81, 17.41, 19.81];
  for (const wu of topBays) {
    dutchWindow(wu, 12.05, 1.65, 2.75, 2);
  }

  // ---- 4. Twin Two-Storey Golden-Ochre Timber Bay Windows (Erkers) + Sculpted White Gnomes (Kabouters) ----
  for (const eu of [3.85, 17.41]) {
    const ew = 3.25, ed = 1.05;
    // Main golden-ochre bay window body (y = 3.90 .. 11.70 m, embedded -0.15 into wall, front at out = +1.05)
    const [ex, ez] = ptF(eu, (ed - 0.15) / 2);
    box(ex, 3.90, ez, ew, 7.80, ed + 0.15, 'ochre', angF);
    // Carved corbel brackets below erker
    for (const du of [-1.25, 0, 1.25]) {
      const [cx, cz] = ptF(eu + du, 0.42);
      box(cx, 3.25, cz, 0.28, 0.65, 0.84, 'ochre', angF);
    }
    // Mid-level & top projecting cornice moldings on erker
    for (const cy of [3.88, 7.65, 11.65]) {
      const [mx, mz] = ptF(eu, ed / 2 + 0.04);
      box(mx, cy, mz, ew + 0.30, 0.26, ed + 0.22, 'ochre', angF);
    }
    // Glazed 3-light bay windows on both erker storeys (front at out = +1.13 -> 8 cm proud of erker!)
    for (const fy of [4.35, 8.15]) {
      const [gx, gz] = ptF(eu, ed + 0.02);
      box(gx, fy, gz, ew - 0.45, 2.85, 0.20, 'glass', angF);
      for (const mu of [-0.48, 0.48]) {
        const [mx, mz] = ptF(eu + mu, ed + 0.12);
        box(mx, fy, mz, 0.12, 2.85, 0.10, 'ochre', angF);
      }
      const [tx, tz] = ptF(eu, ed + 0.12);
      box(tx, fy + 1.95, tz, ew - 0.45, 0.12, 0.10, 'ochre', angF);
    }
    // Sculpted white gnomes (kabouters!) perched on the 2nd-floor corners of each erker (y = 7.90 .. 8.85 m)
    for (const side of [-1, 1]) {
      const [kx, kz] = ptF(eu + side * (ew / 2 + 0.16), ed - 0.12);
      // Rounded body + pointed hat in crisp white
      const body = new T.CylinderGeometry(0.16, 0.22, 0.58, 10);
      add(body, 'white', kx, 8.19, kz, angF);
      const head = new T.SphereGeometry(0.15, 10, 8);
      add(head, 'white', kx, 8.58, kz, angF);
      const hat = new T.ConeGeometry(0.16, 0.36, 10);
      add(hat, 'white', kx, 8.85, kz, angF);
    }
  }

  // ---- 5. Central Two-Storey Golden-Ochre Timber Balcony Loggia (u = 10.63 m, y = 3.85 .. 11.75 m) ----
  {
    const bu = 10.63, bw = 4.30, bd = 1.05;
    // Recessed 3-light balcony doors/windows on 1st & 2nd floors
    for (const fy of [4.20, 8.10]) {
      dutchWindow(bu, fy, 3.20, 2.95, 3);
    }
    // Two projecting balcony decks + roof cornice + corner posts + open timber balustrades
    for (const dy of [3.90, 7.75, 11.55]) {
      const [dx, dz] = ptF(bu, bd / 2);
      box(dx, dy, dz, bw, 0.26, bd + 0.15, 'ochre', angF);
    }
    for (const du of [-bw / 2 + 0.12, -bw / 6, bw / 6, bw / 2 - 0.12]) {
      const [px, pz] = ptF(bu + du, bd - 0.08);
      box(px, 3.90, pz, 0.18, 7.80, 0.18, 'ochre', angF);
    }
    for (const ry of [4.16, 8.01]) {
      const [rx, rz] = ptF(bu, bd - 0.08);
      box(rx, ry + 0.85, rz, bw, 0.12, 0.12, 'ochre', angF);
      for (let off = -bw / 2 + 0.45; off <= bw / 2 - 0.45; off += 0.45) {
        const [bx, bz] = ptF(bu + off, bd - 0.08);
        box(bx, ry, bz, 0.07, 0.85, 0.07, 'ochre', angF);
      }
    }
  }

  // ---- 6. Twin Towering Chalet Gables, Steep Slate Turret Roofs, Chimneys & Copper Dragons ----
  for (const gu of [3.85, 17.41]) {
    // Triangular brick gable rising y = 15.6 .. 21.8 m
    const gs = new T.Shape();
    gs.moveTo(-3.35, 0);
    gs.lineTo(3.35, 0);
    gs.lineTo(0, 6.2);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 1.4, bevelEnabled: false});
    const [gx, gz] = ptF(gu, -1.35);
    add(gg, 'brick', gx, 15.6, gz, angF);

    // Bold projecting golden-ochre timber chalet bargeboards + truss crossbeams
    const bs = new T.Shape();
    bs.moveTo(-3.65, -0.35);
    bs.lineTo(0, 6.55);
    bs.lineTo(3.65, -0.35);
    bs.lineTo(3.15, -0.35);
    bs.lineTo(0, 5.75);
    bs.lineTo(-3.15, -0.35);
    bs.closePath();
    const bg = new T.ExtrudeGeometry(bs, {depth: 0.45, bevelEnabled: false});
    const [bx, bz] = ptF(gu, -0.05);
    add(bg, 'ochre', bx, 15.6, bz, angF);
    // Horizontal chalet collar beam & vertical king post
    const [kx, kz] = ptF(gu, 0.25);
    box(kx, 18.6, kz, 3.8, 0.22, 0.22, 'ochre', angF);
    box(kx, 18.7, kz, 0.22, 2.8, 0.22, 'ochre', angF);

    // Steep dark-slate pyramidal turret roof behind each twin gable (y = 15.8 .. 21.8 m)
    const [tx, tz] = ptF(gu, -2.8);
    const turRoof = new T.CylinderGeometry(1.15, 3.35, 6.0, 4);
    turRoof.rotateY(Math.PI / 4);
    add(turRoof, 'slate', tx, 18.8, tz, angF);

    // Ornate brick chimney stack + wrought-iron cresting atop each turret (y = 21.8 .. 23.3 m)
    box(tx, 21.8, tz, 1.35, 0.95, 1.15, 'brick', angF);
    box(tx, 22.75, tz, 1.55, 0.18, 1.35, 'white', angF);
    box(tx, 22.93, tz, 0.08, 1.10, 0.08, 'dark', angF);
    box(tx, 23.45, tz, 0.95, 0.08, 0.08, 'dark', angF);
  }

  // Central smaller pointed chalet gable (u = 10.63, y = 15.6 .. 19.6 m)
  {
    const gs = new T.Shape();
    gs.moveTo(-2.35, 0);
    gs.lineTo(2.35, 0);
    gs.lineTo(0, 4.0);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 1.2, bevelEnabled: false});
    const [gx, gz] = ptF(10.63, -1.15);
    add(gg, 'brick', gx, 15.6, gz, angF);

    const bs = new T.Shape();
    bs.moveTo(-2.55, -0.2);
    bs.lineTo(0, 4.25);
    bs.lineTo(2.55, -0.2);
    bs.lineTo(2.15, -0.2);
    bs.lineTo(0, 3.65);
    bs.lineTo(-2.15, -0.2);
    bs.closePath();
    const bg = new T.ExtrudeGeometry(bs, {depth: 0.36, bevelEnabled: false});
    const [bx, bz] = ptF(10.63, -0.04);
    add(bg, 'ochre', bx, 15.6, bz, angF);
  }

  // Oxidized-green copper winged dragons perched on the outer gable shoulders (u = 0.45 and u = 20.82)
  for (const [du, side] of [[0.45, -1], [20.82, 1]] as [number, number][]) {
    const [dx, dz] = ptF(du, 0.15);
    box(dx, 15.8, dz, 0.65, 0.95, 0.65, 'copper', angF);
    // Swept copper wing
    const wing = new T.ConeGeometry(0.45, 1.35, 4);
    wing.rotateZ(side * -0.55);
    add(wing, 'copper', dx, 16.95, dz, angF);
  }
}
