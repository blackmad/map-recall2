import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import f1 from './huis-met-de-kabouters-footprints.json';
import f2 from './huis-met-de-kabouters-251-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {makeFrontKit, type Sec} from './street-front-kit';
import {slab as slabK} from './nearbar-kit';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Huis met de Kabouters (Ceintuurbaan 251–255, A.C. Boerma, 1884–1885).
 * Unites BAG pand 0363100012236309 (253–255) and BAG pand 0363100012233516 (251) into one
 * 21.27 m wide ensemble in native east/south metres anchored on 0363100012236309. The street front faces SSE (153 deg):
 * the 2025 street panorama at 19 m (review sheet, wall 153) shows the erkers, gables and arched doors on that side, and
 * the BAG ring carries the three bays there (2.6, 3.85 and 2.6 m wide, 1.22 m deep). Before 2026-12-17 the front was
 * dressed on the 333 deg (garden) side.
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


  // Street front (SSE 153 deg) along the BAG ring's recessed line, viewer-left L = west end (253-255) -> R = east end (251)
  const L: [number, number] = r1[10];
  const R: [number, number] = r2[4];
  const dx = R[0] - L[0], dz = R[1] - L[1], W = Math.hypot(dx, dz); // 21.27 m
  const ux = dx / W, uz = dz / W;  // along the front, west -> east
  const outX = -uz, outZ = ux;     // outward SSE
  const angF = Math.atan2(outX, outZ);

  const ptF = (u: number, out = 0): [number, number] => [L[0] + ux * u + outX * out, L[1] + uz * u + outZ * out];
  const uOf = (p: [number, number]) => (p[0] - L[0]) * ux + (p[1] - L[1]) * uz;
  const outOf = (p: [number, number]) => (p[0] - L[0]) * outX + (p[1] - L[1]) * outZ;

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.10) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptF(u, midOut);
    box(x, y, z, w, h, depth, c, angF);
  }

  // ---- 1. Massing: the BAG union without its three street bays; the bays are the erkers and the balcony stack ----
  // BAG draws the outline seen from above, so the three 1.22 m bays of the ring are the cantilevered erkers (west
  // r1[11..13, 0], east r2[0..3]) and the central balcony stack (r1[1..4]); the 2025 panorama shows the ground storey
  // running straight behind them, with the erkers on corbels from the first floor.
  type Bay = {P: [number, number][]; u: number; w: number; d: number; top: number};
  const bayOf = (P: [number, number][], top: number): Bay => {
    const u0 = uOf(P[0]), u1 = uOf(P[P.length - 1]);
    return {P, u: (u0 + u1) / 2, w: Math.abs(u1 - u0), d: Math.max(...P.map(outOf)), top};
  };
  const ERK_BOT = 3.95, ERK_TOP = 11.6, CEN_TOP = 3.92;
  const erkW = bayOf([r1[11], r1[12], r1[13], r1[0]], ERK_TOP);
  const cen = bayOf([r1[1], r1[2], r1[3], r1[4]], CEN_TOP);
  const erkE = bayOf([r2[0], r2[1], r2[2], r2[3]], ERK_TOP);
  const bays = [erkW, cen, erkE];
  const proudPts = new Set(bays.flatMap(B => B.P.slice(1, 3)));
  const main = unionRing.filter(p => !proudPts.has(p));
  const unionShape = makeShape(main);
  // Walls as kit sections so every exposed face can carry real openings. Party walls (declared in
  // huis-met-de-kabouters-spec.json): the east side of 251 on BAG 0363100012167153 and the west side of 255 on BAG
  // 0363100012163780. The garden front (333 deg) and the 5.5 m east return of 251 beside the set-back garden of 249
  // carry sash windows (inferred: no panorama reaches the gardens).
  {
    const K = makeFrontKit(b, 0);
    const area = (r: [number, number][]) => r.reduce((acc, p, i) => { const q = r[(i + 1) % r.length]; return acc + p[0] * q[1] - q[0] * p[1]; }, 0);
    const party = new Set([r2[4], r1[9]]);
    const win = (S: Sec, s: number, y: number, w: number, h: number, rows: number, cols = 2) => {
      K.opening(S, s, y, w, h, {depth: 0.16, cols, rows, frame: 'white', sash: 'white', barW: 0.05});
      slabK(b, K.faceFrame(S), s, y - 0.14, w + 0.2, 0.14, 0.08, 'white');
    };
    const chord = (P: [number, number][], p: [number, number], q: [number, number]) => (area(P) > 0 ? {a: q, b: p} : {a: p, b: q});
    // main house
    for (let i = 0; i < main.length; i++) {
      const p = main[i], q = main[(i + 1) % main.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.03) continue;
      const ch = chord(main, p, q);
      K.sec(ch, 0, l, 0, 0.85, 'concrete');
      const hi = K.sec(ch, 0, l, 0.85, 15.8, 'brick');
      const onFront = Math.abs(outOf(p)) < 0.05 && Math.abs(outOf(q)) < 0.05;   // dressed below
      if (onFront || party.has(p) || l < 3) continue;
      const n = Math.max(1, Math.floor(l / 2.3)), pitch = l / n;
      for (let k = 0; k < n; k++) {
        const s = pitch * (k + 0.5);
        win(hi, s, 1.05, 1.2, 2.3, 3);
        win(hi, s, 4.3, 1.2, 2.7, 3);
        win(hi, s, 8.2, 1.2, 2.7, 3);
        win(hi, s, 12.0, 1.2, 2.4, 3);
      }
    }
    // erkers: ochre timber walls on two storeys with three-light windows (one light on each side), closed by a soffit
    for (const B of [erkW, erkE]) {
      for (let i = 0; i < B.P.length - 1; i++) {
        const p = B.P[i], q = B.P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const hi = K.sec(chord(B.P, p, q), 0, l, ERK_BOT, B.top, 'ochre');
        for (const fy of [4.35, 8.15]) {
          if (i === 1) K.opening(hi, l / 2, fy, Math.min(2.2, l - 0.4), 2.85, {depth: 0.14, cols: 3, rows: 3, frame: 'white', sash: 'white', barW: 0.05});
          else K.opening(hi, l / 2, fy, 0.6, 2.6, {depth: 0.14, cols: 1, rows: 3, frame: 'white', sash: 'white', barW: 0.05});
        }
      }
      add(upwardRoofPlane(makeShape(B.P), B.top), 'slate');
      const soffit = new T.ShapeGeometry(makeShape(B.P)); soffit.rotateX(Math.PI / 2); soffit.translate(0, ERK_BOT, 0);
      add(soffit, 'ochre');
    }
    K.flush();
  }
  add(upwardRoofPlane(unionShape, 15.8), 'slate');

  // Watertight main pitched slate roof (y = 15.8 .. 20.1 m, spanning u in [0.1, W-0.1], depth 0.6..14.2 m)
  {
    const rs = new T.Shape();
    rs.moveTo(-6.8, 15.8);
    rs.lineTo(6.8, 15.8);
    rs.lineTo(1.8, 20.1);
    rs.lineTo(-1.8, 20.1);
    rs.closePath();
    const rg = new T.ExtrudeGeometry(rs, {depth: W - 0.2, bevelEnabled: false});
    const angU = Math.atan2(ux, uz);
    const [rx, rz] = ptF(0.1, -7.4);
    add(rg, 'slate', rx, 0, rz, angU);
  }

  // ---- 2. Horizontal pale stone speklagen (bands), broken by the bays they meet ----
  const bandAt = (y: number, skip: Bay[]) => {
    const cuts = skip.map(B => [B.u - B.w / 2, B.u + B.w / 2]).sort((p, q) => p[0] - q[0]);
    let u0 = 0.04;
    for (const [c0, c1] of [...cuts, [W - 0.04, W]]) {
      if (c0 - u0 > 0.1) wallBox((u0 + c0) / 2, y, c0 - u0, 0.22, 0.12, 'white', 0.08);
      u0 = c1;
    }
  };
  bandAt(3.70, []);
  bandAt(7.55, [erkW, erkE]);
  bandAt(11.45, [erkW, erkE]);
  bandAt(15.45, []);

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

  // Ground floor (2025 panorama): windows under and beside the erkers, a three-light window under the balcony stack, and
  // three arched doors (left of the balconies, right of them, and right of the east erker). Outer columns 1.2 m wide at
  // 1.6 m from the party walls.
  const OUT_U = 1.6;
  const midW = (erkW.u + erkW.w / 2 + cen.u - cen.w / 2) / 2, midE = (cen.u + cen.w / 2 + erkE.u - erkE.w / 2) / 2;
  for (const [wu, w] of [[OUT_U, 1.2], [erkW.u - 0.65, 1.0], [erkW.u + 0.65, 1.0], [midE - 1.1, 1.2], [erkE.u - 0.65, 1.0], [erkE.u + 0.65, 1.0]] as [number, number][]) {
    dutchWindow(wu, 1.05, w, 2.35, 2);
  }
  dutchWindow(cen.u, 1.05, Math.min(3.0, cen.w - 0.6), 2.35, 3);
  // Pointed-arch (spitsboog) entrance portals matching Rijksmonument 851 & 2025 street panorama
  function archArcPoints(halfW: number, ySpring: number, yApex: number, steps = 8): [number, number][] {
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = halfW * Math.cos(t * Math.PI / 2) * (1 - 0.22 * t);
      const y = ySpring + (yApex - ySpring) * Math.sin(t * Math.PI / 2);
      pts.push([x, y]);
    }
    for (let i = steps - 1; i >= 0; i--) {
      const t = i / steps;
      const x = halfW * Math.cos(t * Math.PI / 2) * (1 - 0.22 * t);
      const y = ySpring + (yApex - ySpring) * Math.sin(t * Math.PI / 2);
      pts.push([-x, y]);
    }
    return pts;
  }
  function pointedArchPortal(du: number) {
    const hw = 0.72, yBot = 0.05, ySpring = 2.45, yApex = 3.50;
    // Recessed dark pointed-arch door leaf + tympanum (proud 0.10 m)
    const doorShape = new T.Shape();
    doorShape.moveTo(-hw - 0.02, yBot);
    doorShape.lineTo(hw + 0.02, yBot);
    for (const [x, y] of archArcPoints(hw + 0.02, ySpring, yApex)) doorShape.lineTo(x, y);
    doorShape.closePath();
    const doorGeo = new T.ExtrudeGeometry(doorShape, {depth: 0.18, bevelEnabled: false});
    const [dx, dz] = ptF(du, -0.08);
    add(doorGeo, 'dark', dx, 0, dz, angF);
    // Projecting pale-stone pointed-arch surround / archivolt (single simple polygon, proud 0.22 m)
    const frameShape = new T.Shape();
    const outer = archArcPoints(hw + 0.22, ySpring, yApex + 0.26);
    const inner = archArcPoints(hw, ySpring, yApex).reverse();
    frameShape.moveTo(hw, yBot);
    frameShape.lineTo(hw + 0.22, yBot);
    for (const [x, y] of outer) frameShape.lineTo(x, y);
    frameShape.lineTo(-hw - 0.22, yBot);
    frameShape.lineTo(-hw, yBot);
    for (const [x, y] of inner) frameShape.lineTo(x, y);
    frameShape.closePath();
    const frameGeo = new T.ExtrudeGeometry(frameShape, {depth: 0.28, bevelEnabled: false});
    const [fx, fz] = ptF(du, -0.06);
    add(frameGeo, 'white', fx, 0, fz, angF);
    // Horizontal stone transom at spring height + central door stile + threshold step
    wallBox(du, ySpring - 0.07, hw * 2 + 0.04, 0.14, 0.16, 'white', 0.06);
    wallBox(du, yBot, 0.07, ySpring - yBot - 0.07, 0.13, 'ochre', 0.06);
    wallBox(du, 0, hw * 2 + 0.50, 0.14, 0.26, 'concrete', 0.06);
  }
  for (const du of [midW, midE + 0.9, W - 1.72]) pointedArchPortal(du);

  // Flanking windows on 1st & 2nd floors (beside the twin erkers and central balcony)
  for (const fy of [4.20, 8.10]) {
    for (const wu of [OUT_U, W - OUT_U]) dutchWindow(wu, fy, 1.2, 2.85, 2);
    dutchWindow(midW, fy, 1.55, 2.85, 2);
    for (const sd of [-1, 1]) dutchWindow(midE + sd * 1.1, fy, 1.55, 2.85, 2);
  }

  // Top full storey (3rd floor, y = 12.05 .. 14.8 m), across the whole front above the bays
  const topBays = [1.82, erkW.u, midW, cen.u, midE, erkE.u, W - 1.82];
  for (const wu of topBays) {
    dutchWindow(wu, 12.05, wu === 1.82 || wu === W - 1.82 ? 1.65 : 1.45, 2.75, 2);
  }

  // ---- 4. Twin golden-ochre timber erkers (the bays above the ground storey) + sculpted white gnomes (kabouters) ----
  for (const B of [erkW, erkE]) {
    const eu = B.u, ew = B.w, ed = B.d;
    // storey and crowning cornices round the bay (the top one caps its walls and roof)
    for (const cy of [ERK_BOT - 0.05, 7.62, B.top - 0.1]) {
      const [mx, mz] = ptF(eu, ed / 2 + 0.04);
      box(mx, cy, mz, ew + 0.30, 0.26, ed + 0.22, 'ochre', angF);
    }
    // Sculpted white gnomes (kabouters!) perched on the front corners of the first-floor cornice (y = 7.90 .. 9.0 m)
    for (const side of [-1, 1]) {
      const [kx, kz] = ptF(eu + side * (ew / 2 - 0.2), ed + 0.05);   // on the first-floor cornice, at its front corners
      const body = new T.CylinderGeometry(0.16, 0.22, 0.58, 10);
      add(body, 'white', kx, 8.19, kz, angF);
      const head = new T.SphereGeometry(0.15, 10, 8);
      add(head, 'white', kx, 8.58, kz, angF);
      const hat = new T.ConeGeometry(0.16, 0.36, 10);
      add(hat, 'white', kx, 8.85, kz, angF);
    }
    // carved corbels carrying the erker over the ground storey
    for (const du of [-ew / 2 + 0.25, 0, ew / 2 - 0.25]) {
      const [cx, cz] = ptF(eu + du, 0.5);
      box(cx, ERK_BOT - 0.75, cz, 0.28, 0.75, 1.0, 'ochre', angF);
    }
  }

  // ---- 5. Central two-storey golden-ochre timber balcony loggia over the central bay ----
  {
    const bu = cen.u, bw = cen.w + 0.1, bd = cen.d;
    for (const fy of [4.20, 8.10]) dutchWindow(bu, fy, Math.min(3.2, bw - 0.5), 2.95, 3);
    // decks on corbels over the ground storey + roof cornice + corner posts + open timber balustrades
    for (const dy of [CEN_TOP, 7.75, 11.55]) {
      const [dx, dz] = ptF(bu, bd / 2);
      box(dx, dy, dz, bw, 0.26, bd + 0.15, 'ochre', angF);
    }
    for (const du of [-bw / 2 + 0.12, -bw / 6, bw / 6, bw / 2 - 0.12]) {
      const [px, pz] = ptF(bu + du, bd - 0.08);
      box(px, CEN_TOP, pz, 0.18, 7.80, 0.18, 'ochre', angF);
    }
    for (const du of [-bw / 2 + 0.3, bw / 2 - 0.3]) {
      const [cx, cz] = ptF(bu + du, bd / 2);
      box(cx, CEN_TOP - 0.6, cz, 0.28, 0.6, bd, 'ochre', angF);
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
  for (const gu of [erkW.u, erkE.u]) {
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

  // Central smaller pointed chalet gable (over the central bay, y = 15.6 .. 19.6 m)
  {
    const gs = new T.Shape();
    gs.moveTo(-2.35, 0);
    gs.lineTo(2.35, 0);
    gs.lineTo(0, 4.0);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 1.2, bevelEnabled: false});
    const [gx, gz] = ptF(cen.u, -1.15);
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
    const [bx, bz] = ptF(cen.u, -0.04);
    add(bg, 'ochre', bx, 15.6, bz, angF);
  }

  // Oxidized-green copper winged dragons perched on the outer gable shoulders (u = 0.45 and u = 20.82)
  for (const [du, side] of [[0.45, -1], [W - 0.45, 1]] as [number, number][]) {
    const [dx, dz] = ptF(du, 0.15);
    box(dx, 15.8, dz, 0.65, 0.95, 0.65, 'copper', angF);
    // Swept copper wing
    const wing = new T.ConeGeometry(0.45, 1.35, 4);
    wing.rotateZ(side * -0.55);
    add(wing, 'copper', dx, 16.95, dz, angF);
  }
}
