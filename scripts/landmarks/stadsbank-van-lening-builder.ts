import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './stadsbank-van-lening-footprints.json';
import {Acc} from './tier-kit';
import {bar, buildBlocks, rect, type Block, type Face, type Op} from './block-massing-kit';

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
 *
 * Shell (lane lowpoly-modern facade pass): the BAG ring is one block-massing-kit block to the 13.2 m eaves, every window
 * and door cut into its wall with a reveal (no glass boxes on the wall): the canal fronts in the u frame below, the Nes
 * front (w03-281) and its north return (w05-269) in pale stone with iron bars on the ground windows, the inferred
 * Lombardsteeg flank and the two inferred courtyard walls (w04-279, the 7.7 m south return) with the wing's window rows.
 * The three south walls against Oudezijds Voorburgwal 302 (pand 0363100012168465, 15.8 m) and the pand 0363100012179124
 * (18.2 m) are party walls (fully covered by those taller neighbours; partyWallBearings in stadsbank-van-lening-spec.json).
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

  // ---- 1. The BAG ring as one walled block (y = 0 .. 13.2 m), windows cut per face (see SHELL below) ----
  const acc = new Acc(b);
  buildShell(b, acc, ring, S, N);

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
    // the glass is the back of the opening cut in the shell (canalOps)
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
  // Charcoal-black painted brick: the shell's warehouse faces are drawn in 'concrete' (overridden to #2c3034)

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
    // the attic window cut through the gable (0.85 .. 2.6 m above its foot), glazed 0.3 m in
    const gh = new T.Path();
    gh.moveTo(-0.72, 0.85); gh.lineTo(-0.72, 2.6); gh.lineTo(0.72, 2.6); gh.lineTo(0.72, 0.85); gh.closePath();
    gs.holes.push(gh);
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
    wallBox(gu, 2.55, 2.65, 0.24, 0.34, 'white', 0.04);
    for (const side of [-2.85, 2.85]) wallBox(gu + side, 2.32, 1.50, 0.22, 0.34, 'white', 0.04);

    // 1st & 2nd floor: tall white-framed multi-pane centre warehouse windows + flanking twin side windows
    for (const [fy, fh] of [[3.55, 2.50], [6.95, 2.45], [10.15, 2.20]] as [number, number][]) {
      // Centre warehouse window (cut in the shell), its white head, sill and centre bar
      wallBox(gu, fy + fh, 2.35, 0.24, 0.34, 'white', 0.04);
      wallBox(gu, fy - 0.14, 2.35, 0.14, 0.34, 'white', 0.04);
      wallBox(gu, fy, 0.10, fh, 0.34, 'white', 0.04);
      // Flanking side windows
      for (const side of [-2.85, 2.85]) {
        wallBox(gu + side, fy + fh - 0.10, 1.60, 0.20, 0.34, 'white', 0.04);
        wallBox(gu + side, fy - 0.04, 1.60, 0.14, 0.34, 'white', 0.04);
      }
    }
    // Attic gable window (y = 14.0 .. 15.75 m): glass 0.3 m inside the gable's front, white head
    {
      const [ax, az] = ptE(gu, -0.3);
      box(ax, 14.0, az, 1.44, 1.75, 0.06, 'glass', angE);
      wallBox(gu, 15.75, 1.75, 0.20, 0.34, 'white', 0.04);
    }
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

    // Pale sandstone walls and windows are the shell's (nesOps); the dark bluestone plinth below the ground windows
    const [mx, mz] = ptW(wLen / 2, 0.06);
    box(mx, 0, mz, wLen - 0.2, 1.25, 0.12, 'concrete', angW);
  }

  acc.flush();
}

/** The canal front's openings in its u frame (metres from S towards N), as cut into the shell. */
function canalOps(): (Op & {u0: number; u1: number})[] {
  const out: (Op & {u0: number; u1: number})[] = [];
  const add = (u: number, w: number, y0: number, y1: number, back: Op['back'] = 'glass', depth = 0.25) =>
    out.push({u0: u - w / 2, u1: u + w / 2, t0: 0, t1: 0, y0, y1, depth, back, rev: 'white'});
  const wingBays = [2.0, 5.4, 8.8, 12.2, 15.6, 19.0, 22.4];
  wingBays.forEach((bu, i) => {
    if (i === 3) add(bu, 1.72, 0.05, 3.7, 'dark', 0.3);
    else { add(bu, 1.45, 0.65, 2.5); add(bu, 1.55, 4.05, 6.6); }
    add(bu, 1.55, 7.55, 9.7);
    add(bu, 1.55, 10.45, 12.2);
  });
  for (const gu of [28.85, 37.65]) {
    add(gu, 2.35, 0.05, 2.55, 'dark', 0.3);
    for (const side of [-2.85, 2.85]) add(gu + side, 1.25, 0.65, 2.3);
    for (const [fy, fh] of [[3.55, 2.50], [6.95, 2.45], [10.15, 2.20]] as [number, number][]) {
      add(gu, 2.05, fy, fy + fh);
      for (const side of [-2.85, 2.85]) add(gu + side, 1.35, fy + 0.1, fy + fh - 0.1);
    }
  }
  return out;
}

/**
 * The shell: the BAG ring split at the wing / warehouse joint (u = 24.4 on the canal front), one block to the eaves,
 * openings cut per face. Faces are told apart by their outward normal and position.
 */
function buildShell(b: BuildingTools, acc: Acc, ring: [number, number][], S: [number, number], N: [number, number]) {
  const L = Math.hypot(N[0] - S[0], N[1] - S[1]), ux = (N[0] - S[0]) / L, uz = (N[1] - S[1]) / L;
  const uOf = (p: number[]) => (p[0] - S[0]) * ux + (p[1] - S[1]) * uz;
  // the canal front as one straight line S -> N: the BAG ring's 0.1 m jogs along it (four vertices within 0.3 m of the
  // line) would split it into faces whose joints fall through window bays
  const off = (p: number[]) => Math.abs((p[0] - S[0]) * -uz + (p[1] - S[1]) * ux);
  const pts = ring.map(p => [p[0], p[1]] as [number, number]).filter(p => {
    const u = uOf(p);
    return !(u > 0.5 && u < L - 0.5 && off(p) < 0.3);
  });
  // insert the wing / warehouse joint into the canal-front edge it falls on
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length], ua = uOf(a), uc = uOf(c);
    if (ua < 24.4 && uc > 24.4 && Math.abs((a[0] - S[0]) * -uz + (a[1] - S[1]) * ux) < 1) {
      const k = (24.4 - ua) / (uc - ua);
      pts.splice(i + 1, 0, [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]);
      break;
    }
  }
  const block: Block = {id: 'shell', ring: pts, base: 0, top: 13.2};
  const nE: [number, number] = [-uz, ux];
  const canal = canalOps();
  // the Nes front (w03-281): five bays of three storeys between a = (-28.914, -14.778) and c = (-32.415, 3.478)
  const wa: [number, number] = [-28.914, -14.778], wc: [number, number] = [-32.415, 3.478];
  const wL = Math.hypot(wc[0] - wa[0], wc[1] - wa[1]), wux = (wc[0] - wa[0]) / wL, wuz = (wc[1] - wa[1]) / wL;
  const nes: {u0: number; u1: number; y0: number; y1: number}[] = [];
  for (let k = 0; k < 5; k++) for (const [wy, wh] of [[1.4, 2.6], [5.2, 2.6], [9.0, 2.4]]) nes.push({u0: 2.0 + k * 3.6 - 0.83, u1: 2.0 + k * 3.6 + 0.83, y0: wy, y1: wy + wh});
  const toT = (f: Face, p: [number, number]) => (p[0] - f.b[0]) * f.u[0] + (p[1] - f.b[1]) * f.u[1];
  /** Openings given along a frame line (origin o, direction d) mapped onto the face, kept only when wholly on it. */
  const mapOps = (f: Face, o: [number, number], d: [number, number], list: {u0: number; u1: number; y0: number; y1: number}[], extra: Partial<Op>): Op[] =>
    list.flatMap(x => {
      const t0 = toT(f, [o[0] + d[0] * x.u0, o[1] + d[1] * x.u0]), t1 = toT(f, [o[0] + d[0] * x.u1, o[1] + d[1] * x.u1]);
      const lo = Math.min(t0, t1), hi = Math.max(t0, t1);
      return lo >= 0.1 && hi <= f.L - 0.1 ? [{depth: 0.3, back: 'glass', rev: 'stone', ...extra, t0: lo, t1: hi, y0: x.y0, y1: x.y1} as Op] : [];
    });
  /** Window rows of the wing (ground, three upper storeys) on a ~3.4 m bay, for the inferred flank and courtyard walls. */
  const wingRows = (f: Face, ground: boolean): Op[] => {
    const n = Math.max(1, Math.round((f.L - 1.2) / 3.4)), bay = (f.L - 1.2) / n, out: Op[] = [];
    for (let i = 0; i < n; i++) {
      const tm = 0.6 + (i + 0.5) * bay;
      for (const [y0, y1] of [...(ground ? [[0.65, 2.5]] : []), [4.05, 6.3], [7.55, 9.6], [10.45, 12.1]]) out.push({t0: tm - 0.72, t1: tm + 0.72, y0, y1, depth: 0.25, back: 'glass', rev: 'white'});
    }
    return out;
  };
  const brg = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
  const sills = (ac: Acc, f: Face, kept: Op[], c: 'white' | 'stone') => { for (const o of kept) if (o.back === 'glass') bar(ac, c, f, o.t0 - 0.08, o.t1 + 0.08, o.y0 - 0.12, o.y0, 0, 0.12, {top: true, bottom: true}); };
  buildBlocks(b, acc, [block], (_bl, f) => {
    const mid: [number, number] = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
    const bearing = brg(f);
    if (f.L < 3) return {wall: 'brick', ops: []};
    // canal front: brown-brick wing (u < 24.4) and black warehouses
    if (f.n[0] * nE[0] + f.n[1] * nE[1] > 0.97) {
      const wing = uOf(mid) < 24.4;
      return {wall: wing ? 'brick' : 'concrete', ops: mapOps(f, S, [ux, uz], canal, {rev: 'white'}).map(o => ({...o, depth: (o as Op).depth}))};
    }
    // the Lombardsteeg flank (inferred): the wing's rows, the ground storey blind behind the 1669 storage floors
    if (bearing > 350 || bearing < 15) return {wall: 'brick', ops: wingRows(f, false), extra: (ac, ff, kept) => sills(ac, ff, kept, 'white')};
    // the Nes front (w03-281) and its north return (w05-269): pale stone, deep reveals, iron bars on the ground windows
    if (bearing > 260 && bearing < 290 && mid[0] < -20) {
      const ops = bearing > 275 ? mapOps(f, wa, [wux, wuz], nes, {depth: 0.35}) : [1.4, 5.2, 9.0].flatMap((wy, r) => {
        const n = Math.max(1, Math.round((f.L - 1.0) / 3.6)), bay = (f.L - 1.0) / n;
        return Array.from({length: n}, (_, i) => ({t0: 0.5 + (i + 0.5) * bay - 0.83, t1: 0.5 + (i + 0.5) * bay + 0.83, y0: wy, y1: wy + (r === 2 ? 2.4 : 2.6), depth: 0.35, back: 'glass', rev: 'stone'} as Op));
      });
      return {wall: 'stone', ops, extra: (ac, ff, kept) => {
        sills(ac, ff, kept, 'stone');
        for (const o of kept) {
          // a white sash bar across each window, iron bars before the ground windows (w03-281, w05-269)
          rect(ac, 'white', ff, o.t0, o.t1, (o.y0 + o.y1) / 2 - 0.05, (o.y0 + o.y1) / 2 + 0.05, -0.12);
          if (o.y0 < 2) for (let t = o.t0 + 0.2; t < o.t1 - 0.1; t += 0.22) bar(ac, 'dark', ff, t - 0.015, t + 0.015, o.y0, o.y1, -0.06, -0.03, {top: false, bottom: false});
        }
      }};
    }
    // party walls against the taller neighbours on the south (bearing ~188)
    if (bearing > 183 && bearing < 195) return {wall: 'brick', ops: []};
    // the two courtyard walls (inferred: w04-279, the 7.7 m south return): the wing's rows
    return {wall: 'brick', ops: wingRows(f, true), extra: (ac, ff, kept) => sills(ac, ff, kept, 'white')};
  }, 'slate', 'brick');
}
