import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archSlab, disc, getSink, letters, patternPanel, put, ringFrame, ringSlab, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {turretFacets} from '../../src/canalRecall/landmarks/cornerTurret';
import {clockDome} from '../../src/canalRecall/landmarks/clockDome';
import {steppedGable} from '../../src/canalRecall/landmarks/steppedGable';
import {reshapeShell} from './shell-gable-fit';
import source from './weesperplein-4-footprints.json';

/**
 * WEESPERPLEIN 4, the former DIAMANTBEURS (BAG pand 0363100012170849, rijksmonument 518478): the diamond exchange on the
 * corner of the Weesperplein and the Nieuwe Achtergracht, G. van Arkel, 1910-11, art nouveau; rebuilt inside in 1990,
 * when the glazed roof storey with its two floating canopies was added (register).
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts), with the 1990 roof storey drawn as grey glass
 * and white canopies, the low 1910 wings to the south-west under red pantiles. The shell's stepped blocks of the tower
 * over the entrance bay are replaced by the octagonal drum and copper clock dome (clockDome.ts).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - Weesperplein front (facade ring edge 14, 30.55 m, t from the south end): b_20250109_1300_Track12_Sphere_00200
 *    (2024, w02-72.alt.jpg, 43.5 px/m, t = x / 43.5, h = (1356 - y) / 43.5) and recording_2025-06-19_03-28-47_03163
 *    (2025, w02-72.jpg, same scale) for the ground storey; the tower is set back, so its heights are scaled from the
 *    plane by (camera distance + setback) / camera distance and checked against the 3DBAG tower top (32.3 m).
 *  - Nieuwe Achtergracht front (edge 15, 52.87 m, t from the east end): TMX7316010203-000354_pano_0002_000262 (2017,
 *    w01-343.alt.jpg, 33.06 px/m across the canal; its ground datum is off, so the storey heights are the Weesperplein
 *    front's, which line up row for row: h = 19.45 + (300 - y) * 0.0303) and TMX7315120208-000070_pano_0019_000915 (2016).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EP = ringFrame(src.facadeRing, 14), EN = ringFrame(src.facadeRing, 15), EW = ringFrame(src.facadeRing, 0);
type Col = 'brick' | 'red' | 'stone' | 'greyBrick' | 'green' | 'copper' | 'glass' | 'frame' | 'bronze' | 'canopyGlass' | 'gold' | 'slate' | 'pink' | 'ochre' | 'concrete' | 'sandstone' | 'blue';

// storey levels (Weesperplein 2024 crop, h = (1356 - y) / 43.5), shared by both fronts
const ROOF = 21.3, PLINTH = 2.35, BEL: [number, number] = [2.95, 5.65], R2: [number, number] = [6.8, 8.9], R3: [number, number] = [9.8, 12.25];
const R4: [number, number] = [13.3, 15.8], R5: [number, number] = [16.8, 19.45], CORNICE = 20.4, TILE = 4.42;
const tP = (x: number) => +(x / 43.5).toFixed(2);
const tN = (x: number) => +(x / 33.06).toFixed(2);

/** A frame turned by `a` (radians, + towards +t) about the point (t, o) of F; slabs at t' = 0 centre on that point. */
function sub(F: Frame, t: number, o: number, a: number): Frame {
  const s = Math.sin(a), c = Math.cos(a);
  return {
    origin: [F.origin[0] + F.tangent[0] * t + F.n[0] * o, F.origin[1] + F.tangent[1] * t + F.n[1] * o],
    tangent: [F.tangent[0] * c - F.n[0] * s, F.tangent[1] * c - F.n[1] * s],
    n: [F.tangent[0] * s + F.n[0] * c, F.tangent[1] * s + F.n[1] * c],
  };
}

/** A window: frame, glass, bars and a stone sill; `grid` = the dark-framed bel-etage lights; `seg` = segmental brick head. */
function win(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, o: {dark?: boolean; seg?: boolean; sill?: boolean; out?: number} = {}) {
  const out = o.out ?? 0, h = y1 - y0, fr: Col = o.dark ? 'bronze' : 'frame';
  slab(b, F, t, y0 - 0.05, w + 0.1, h + 0.1, 0.06, fr, out);
  slab(b, F, t, y0, w, h, 0.12, 'glass', out);
  if (o.dark) {
    const nx = Math.max(1, Math.round(w / 0.75));
    for (let k = 1; k < nx; k++) slab(b, F, t - w / 2 + (w * k) / nx, y0, 0.07, h, 0.18, fr, out);
    for (const f of [0.36, 0.7]) slab(b, F, t, y0 + h * f, w, 0.07, 0.18, fr, out);
  } else {
    if (w > 0.8) slab(b, F, t, y0, 0.06, h, 0.18, fr, out);
    slab(b, F, t, y0 + h * 0.68, w, 0.06, 0.18, fr, out);
  }
  if (o.sill !== false) slab(b, F, t, y0 - 0.16, w + 0.26, 0.11, 0.17, 'stone', out);
  if (o.seg) segBand(b, F, t, y1 + 0.04, w + 0.34, 0.24, 0.2, 0.08, 'stone', out);
}

/** Stone balustrade: plinth, posts and coping between t0 and t1. */
function balustrade(b: BuildingTools, F: Frame, t0: number, t1: number, y0: number, y1: number, out = 0) {
  slab(b, F, (t0 + t1) / 2, y0, t1 - t0, 0.22, 0.4, 'stone', out);
  slab(b, F, (t0 + t1) / 2, y1 - 0.18, t1 - t0, 0.18, 0.44, 'stone', out);
  const n = Math.round((t1 - t0) / 0.34);
  for (let k = 0; k < n; k++) slab(b, F, t0 + (t1 - t0) * (k + 0.5) / n, y0 + 0.22, 0.13, y1 - y0 - 0.4, 0.26, 'stone', out + 0.06);
}

/** Iron railing: top and bottom rails and bars, `w` wide at t. */
function railing(b: BuildingTools, F: Frame, t: number, w: number, y0: number, h: number, out: number) {
  slab(b, F, t, y0 + h - 0.05, w, 0.05, 0.05, 'canopyGlass', out);
  slab(b, F, t, y0 + 0.08, w, 0.04, 0.04, 'canopyGlass', out);
  const n = Math.max(2, Math.round(w / 0.16));
  for (let k = 0; k <= n; k++) slab(b, F, t - w / 2 + (w * k) / n, y0, 0.025, h, 0.025, 'canopyGlass', out);
}

/** Plinth of natural stone with a coping, the red brick of the bel-etage and the two turquoise tile courses. */
function base(b: BuildingTools, F: Frame, t0: number, t1: number) {
  const tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, 0, w, PLINTH - 0.14, 0.14, 'greyBrick');
  slab(b, F, tc, PLINTH - 0.14, w + 0.04, 0.18, 0.2, 'stone');
  slab(b, F, tc, PLINTH, w, TILE - PLINTH, 0.1, 'red');
  for (const y of [TILE, TILE + 0.2]) slab(b, F, tc, y, w, 0.1, 0.12, 'green');
  slab(b, F, tc, CORNICE, w, 0.2, 0.24, 'stone');
}

/** Round (here ten-sided) oriel on a stepped console from y0 to y1, glazed on its street facets per storey. */
function oriel(b: BuildingTools, F: Frame, t: number, apothem: number, sides: number, y0: number, y1: number, storeys: [number, number][], railingTop: boolean, minOut = 0.3) {
  const rc = apothem / Math.cos(Math.PI / sides);
  const body = new T.CylinderGeometry(rc, rc, y1 - y0, sides, 1).rotateY(-Math.PI / sides).translate(0, (y1 - y0) / 2, 0);
  put(b, F, body, t, y0, 0, 'brick');
  const cons = new T.CylinderGeometry(rc, rc * 0.3, 0.5, sides, 1).rotateY(-Math.PI / sides).translate(0, -0.25, 0);
  put(b, F, cons, t, y0, 0, 'stone');
  put(b, F, new T.CylinderGeometry(rc + 0.12, rc + 0.12, 0.22, sides, 1).rotateY(-Math.PI / sides).translate(0, 0.11, 0), t, y1, 0, 'stone');
  put(b, F, new T.CylinderGeometry(rc + 0.06, rc + 0.06, 0.18, sides, 1).rotateY(-Math.PI / sides).translate(0, 0.09, 0), t, y0 - 0.05, 0, 'stone');
  for (const f of turretFacets({sides, apothem, centre: [t, 0], minOut})) {
    if (!f.exposed) continue;
    const S = sub(F, f.centre[0], f.centre[1], f.angle);
    for (const [a, c] of storeys) win(b, S, 0, f.width * 0.6, a, c, {sill: false});
    for (const [a] of storeys) slab(b, S, 0, a - 0.2, f.width, 0.14, 0.08, 'stone');
    if (railingTop) railing(b, S, 0, f.width, y1 + 0.22, 0.85, 0.02);
  }
}

export function buildWeesperplein4(_w: number, _d: number, b: BuildingTools) {
  const tower = clockDome({sides: 8, apothem: 2.8, centre: [2.85, -3.1], drum: [20.9, 28.9], cornice: {h: 0.35, out: 0.22}, dome: {rise: 3.0, finial: 0.7}, dials: {count: 4, y: 30.25, r: 0.9}});
  // The shell's tower (its stepped blocks in a plan box round the south bay, the bay front and south return running from the
  // ground up the facade plane to 29-31 m) is flattened to the main roof at 21.25 m (reshapeShell's compress with s = 0, a
  // vertex edit that keeps the shell closed); walls left with no height drop out. The drum and copper dome stand on that cap.
  const CAP = 21.25, inBox = (x: number, z: number) => x > 25.3 && x < 32.8 && z > -4.9 && z < 1.7;
  // The 1990 roof storey and atrium vault come out of the 3DBAG scan as a heap of planes from 24 to 31 m; the whole shell is
  // capped at the main roof (21.3 m) and the roof storey is drawn on top as one deliberate mass (roofStorey below).
  const surfaces = reshapeShell(src.surfaces, {compress: [{inside: inBox, y0: CAP, s: 0}, {inside: () => true, y0: ROOF, s: 0}]});
  const flat = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {
    wall: 'brick', roof: 'slate', skip: s => flat(s),
    wallFor: s => {
      const r = s.rings[0], ys = r.map(p => p[1]);
      if (Math.min(...ys) > 21.55) return 'ochre';
      // the low rendered 1990 entrance block in the courtyard notch (x 0-12, z -5..7.5, roofs 3-8.6 m): white (w05-160)
      return Math.max(...ys) < 8.7 && r.every(p => p[0] > -0.5 && p[0] < 12.5 && p[2] > -5 && p[2] < 7.6) ? 'concrete' : 'brick';
    },
    roofFor: s => {
      const ys = s.rings[0].map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      return hi < 13 && hi - lo > 0.6 ? 'pink' : 'slate';
    },
  });
  const sink0 = getSink();
  setSink(0.04, true);
  weesperpleinFront(b, tower);
  canalFront(b);
  westSide(b);
  southSide(b);
  roofStorey(b);
  setSink(sink0);
}

/** Pixel tile tableaux beside the entrance (register: a winged Mercury staff with two snakes; a grinding mill with two arms and two diamonds). */
const CADUCEUS = ['0001000', '1101011', '0111110', '0001000', '0011100', '0101010', '0011100', '0101010', '0011100', '0001000', '0001000'];
const MILL = ['0011100', '0100010', '1001001', '1011101', '1001001', '0100010', '0011100', '1000001', '0100010', '0010100', '0001000'];
const DIAMONDS = ['0001000100010001000100010001000', '0010101010101010101010101010100', '0001000100010001000100010001000'];

function weesperpleinFront(b: BuildingTools, tower: ReturnType<typeof clockDome>) {
  const F = EP.f, L = EP.len;
  base(b, F, 0.06, L - 0.06);
  // --- tower bay (t 0-6.3): portal with side lights and the two tile tableaux, round oriel, the tower ---
  const door = tP(75);
  slab(b, F, door, 0, 1.75, 4.95, 0.22, 'stone');
  slab(b, F, door, 0, 1.25, 3.1, 0.28, 'sandstone');
  slab(b, F, door, 3.25, 1.25, 1.35, 0.28, 'glass');
  segBand(b, F, door, 4.55, 1.85, 0.3, 0.28, 0.3, 'stone');
  for (const t of [0.55, 2.95]) {
    win(b, F, t, 0.42, 0.9, 2.95, {sill: false, out: 0.14});
    slab(b, F, t, 3.1, 0.9, 1.3, 0.2, 'stone');
    patternPanel(b, F, t, 3.17, 0.74, 1.16, t < 1 ? CADUCEUS : MILL, 'stone', 'green', 0.06, 0.05, 0.2);
  }
  win(b, F, 4.75, 1.5, BEL[0], BEL[1], {dark: true, out: 0.1});
  slab(b, F, 4.75, PLINTH - 1.7, 1.2, 1.45, 0.05, 'glass', 0.14);
  for (const t of [tP(95), tP(175)]) win(b, F, t, 0.95, R2[0], R2[1] - 0.2);
  oriel(b, F, tP(140), 1.65, 8, 9.45, 16.2, [R3, [13.3, 15.6]], false);
  railing(b, F, tP(140), 2.2, 16.42, 0.85, 1.4);
  for (const t of [tP(70), tP(140), tP(210)]) win(b, F, t, 0.9, R5[0], R5[1], {seg: true});
  balustrade(b, F, 0.05, 6.25, CORNICE + 0.2, 21.6);
  for (const t of [0.3, 6.1]) { slab(b, F, t, CORNICE, 0.55, 23.0 - CORNICE, 0.5, 'brick'); slab(b, F, t, 23.0, 0.7, 0.2, 0.6, 'stone'); }
  clockTower(b, F, tower);
  // --- middle bay (t 6.3-13.2): bel-etage pui under a balcony on five consoles, four axes above ---
  const mid = [tP(337), tP(398), tP(458), tP(518)];
  for (const t of mid) { win(b, F, t, 1.1, BEL[0], 5.3, {dark: true, sill: false, out: 0.1}); slab(b, F, t, PLINTH - 1.75, 0.9, 1.4, 0.05, 'glass', 0.14); }
  for (const t of [tP(300), tP(367), tP(428), tP(488), tP(548)]) { slab(b, F, t, 5.25, 0.26, 0.75, 0.5, 'stone'); slab(b, F, t, 5.55, 0.2, 0.3, 0.7, 'stone'); }
  slab(b, F, (tP(290) + tP(560)) / 2, 6.0, tP(560) - tP(290), 0.2, 0.85, 'stone');
  railing(b, F, (tP(290) + tP(560)) / 2, tP(560) - tP(290) - 0.1, 6.2, 0.95, 0.78);
  for (const r of [R3, R4]) for (const t of mid) win(b, F, t, 1.05, r[0], r[1]);
  // R2 over the balcony: two lights and a wide round-headed one between them (2025 x 390-470)
  for (const t of [tP(337), tP(520)]) win(b, F, t, 1.0, R2[0], R2[1]);
  archSlab(b, F, tP(430), R2[0] - 0.05, 1.95, R2[1] - R2[0] + 0.35, 0.06, 'frame');
  archSlab(b, F, tP(430), R2[0], 1.85, R2[1] - R2[0] + 0.25, 0.12, 'glass');
  slab(b, F, tP(430), R2[0], 0.06, R2[1] - R2[0] - 0.6, 0.18, 'frame');
  for (const t of [tP(340), tP(428), tP(512)]) win(b, F, t, 1.05, R5[0], R5[1]);
  balustrade(b, F, 6.3, 13.2, CORNICE + 0.2, 21.6);
  // --- right block (t 13.2-30.55): pairs and fours, big bel-etage lights, the lettered parapet ---
  const cols = [tP(655), tP(730), tP(850), tP(910), tP(975), tP(1040), tP(1155), tP(1230)];
  for (const r of [R2, R3, R4]) for (const t of cols) win(b, F, t, 1.15, r[0], r[1]);
  for (const t of cols) win(b, F, t, 1.15, R5[0], R5[1], {seg: true});
  const bel: [number, number][] = [[tP(630), tP(750)], [tP(830), tP(875)], [tP(890), tP(995)], [tP(1015), tP(1055)], [tP(1130), tP(1255)]];
  for (const [a, c] of bel) { win(b, F, (a + c) / 2, c - a, BEL[0], BEL[1], {dark: true, out: 0.1}); if (Math.abs((a + c) / 2 - tP(1195)) > 1.5) slab(b, F, (a + c) / 2, 0.5, (c - a) * 0.8, 1.4, 0.05, 'glass', 0.14); }
  // INCASSO-BANK on the plinth over the corner door
  const ib = tP(1195);
  slab(b, F, ib, 0, 1.4, 1.95, 0.2, 'sandstone');
  letters(b, F, 'INCASSO-BANK', ib, 1.98, 0.14, 0.028, 0.06, 'blue', 0.042);
  // parapet: brick attic with coping, piers at the ends, the raised lettered panel and the two diamond friezes
  slab(b, F, (13.2 + L) / 2, CORNICE + 0.2, L - 0.02 - 13.2, 22.7 - CORNICE - 0.2, 0.32, 'brick');
  slab(b, F, (13.2 + L) / 2, 22.7, L - 0.02 - 13.2, 0.2, 0.42, 'stone');
  for (const t of [13.45, L - 0.35]) { slab(b, F, t, CORNICE, 0.65, 23.35 - CORNICE, 0.5, 'brick'); slab(b, F, t, 23.35, 0.8, 0.22, 0.6, 'stone'); }
  const pc = (tP(820) + tP(1070)) / 2, pw = tP(1070) - tP(820);
  slab(b, F, pc, 22.7, pw, 0.75, 0.5, 'brick');
  slab(b, F, pc, 23.45, pw + 0.15, 0.2, 0.6, 'stone');
  slab(b, F, pc, 20.75, pw - 0.3, 1.35, 0.46, 'stone');
  letters(b, F, 'DIAMANTHANDEL', pc, 20.8, 0.46, 0.068, 0.06, 'blue', 0.1);
  slab(b, F, pc, 22.2, 3.3, 0.85, 0.58, 'stone');
  letters(b, F, 'BEURS VOOR DEN', pc, 22.22, 0.58, 0.036, 0.06, 'blue', 0.08);
  for (const [a, c] of [[tP(615), tP(800)], [tP(1115), tP(1275)]]) patternPanel(b, F, (a + c) / 2, 21.75, c - a, 0.6, DIAMONDS, 'brick', 'stone', 0.32, 0.04);
}

/** The octagonal brick drum with its triple lights, the cornice, the copper dome, four dial gablets and the finial. */
function clockTower(b: BuildingTools, F: Frame, p: ReturnType<typeof clockDome>) {
  const [tc, oc] = [2.85, -3.1], a = 2.8, sides = 8, rc = a / Math.cos(Math.PI / sides);
  const drumH = 28.9 - 20.9;
  put(b, F, new T.CylinderGeometry(rc, rc, drumH, sides, 1).rotateY(-Math.PI / sides).translate(0, drumH / 2, 0), tc, 20.9, oc, 'brick');
  for (const [y, h, grow] of [[23.4, 0.18, 0.06], [28.9, 0.35, 0.22], [26.1, 0.12, 0.05]] as const)
    put(b, F, new T.CylinderGeometry(rc + grow, rc + grow, h, sides, 1).rotateY(-Math.PI / sides).translate(0, h / 2, 0), tc, y, oc, 'stone');
  for (const f of p.facets) {
    if (f.normal[1] < -0.2) continue; // the rear facets face the roof storey
    const S = sub(F, f.centre[0], f.centre[1], f.angle);
    if (Math.abs(f.angle) < 0.01) for (const dt of [-0.55, 0, 0.55]) win(b, S, dt, 0.36, 26.45, 27.95, {sill: false});
    else win(b, S, 0, 0.5, 26.45, 27.95, {sill: false});
  }
  // dome: a stilted copper hemisphere springing from the cornice
  const r = a + 0.05, dome = new T.SphereGeometry(r, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, (p.crown - p.spring) / r, 1);
  put(b, F, dome, tc, p.spring, oc, 'copper');
  // four dial gablets breaking the dome's foot
  for (const i of p.dialFacets) {
    const f = p.facets[i], S = sub(F, f.centre[0], f.centre[1], f.angle);
    slab(b, S, 0, p.spring, 2.0, p.gabletTop - p.spring, 1.3, 'brick', -1.15);
    segBand(b, S, 0, p.gabletTop - 0.12, 2.3, 0.35, 0.3, 1.45, 'copper', -1.2);
    ringSlab(b, S, 0, p.dialY, 0.76, 0.88, 0.08, 'stone', 0.15);
    disc(b, S, 0, p.dialY, 0.78, 0.06, 'canopyGlass', 0.15);
    ringSlab(b, S, 0, p.dialY, 0.62, 0.7, 0.03, 'gold', 0.21);
    slab(b, S, 0, p.dialY - 0.03, 0.07, 0.6, 0.04, 'gold', 0.22);
    slab(b, S, 0.18, p.dialY - 0.03, 0.42, 0.07, 0.04, 'gold', 0.22);
  }
  // finial: ball and spike
  put(b, F, new T.CylinderGeometry(0.28, 0.4, 0.3, 8).translate(0, 0.15, 0), tc, p.crown - 0.05, oc, 'copper');
  put(b, F, new T.SphereGeometry(0.2, 8, 6).translate(0, 0.45, 0), tc, p.crown, oc, 'gold');
  put(b, F, new T.ConeGeometry(0.06, p.top - p.crown - 0.6, 6).translate(0, (p.top - p.crown - 0.6) / 2 + 0.6, 0), tc, p.crown, oc, 'gold');
}

function canalFront(b: BuildingTools) {
  const F = EN.f, L = EN.len;
  base(b, F, 0.06, L - 0.06);
  const pairs = [93, 221, 350, 479, 732, 859, 1113, 1240, 1367, 1493, 1655].map(tN), oriels = [603, 988].map(tN), half = 0.86;
  for (const p of pairs) {
    win(b, F, p, 2.9, BEL[0], BEL[1], {dark: true, out: 0.1});
    slab(b, F, p, 0.5, 2.3, 1.4, 0.05, 'glass', 0.14);
    for (const r of [R2, R3, R4]) for (const s of [-1, 1]) win(b, F, p + s * half, 1.2, r[0], r[1]);
    for (const s of [-1, 1]) win(b, F, p + s * half, 1.2, R5[0], R5[1], {seg: true});
  }
  for (const o of oriels) {
    for (const s of [-1, 1]) { win(b, F, o + s * 0.85, 1.05, BEL[0], BEL[1], {dark: true, out: 0.1}); win(b, F, o + s * 0.85, 1.05, R2[0], R2[1]); }
    slab(b, F, o, 0.5, 2.0, 1.4, 0.05, 'glass', 0.14);
    oriel(b, F, o, 1.1, 6, 9.45, 16.2, [R3, R4], false);
    // the balcony on the oriel: a low brick parapet with a stone coping, and the balcony door with its two side lights
    slab(b, F, o, 16.4, 2.9, 0.85, 1.15, 'brick');
    slab(b, F, o, 17.25, 3.0, 0.14, 1.25, 'stone');
    win(b, F, o, 1.0, R5[0], R5[1], {seg: true, sill: false});
    for (const s of [-1, 1]) win(b, F, o + s * 1.05, 0.45, R5[0], R5[1], {sill: false});
  }
  // the plain cornice band and low parapet the 1990 roof storey stands behind
  slab(b, F, L / 2, CORNICE + 0.2, L - 0.04, 0.6, 0.3, 'brick');
  slab(b, F, L / 2, CORNICE + 0.8, L - 0.04, 0.16, 0.38, 'stone');
}

/** Round-headed window: stone surround, glass, a transom at the springing and a centre mullion. */
function archWin(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, out = 0) {
  archSlab(b, F, t, y0 - 0.08, w + 0.24, y1 - y0 + 0.2, 0.06, 'stone', out);
  archSlab(b, F, t, y0, w, y1 - y0, 0.12, 'glass', out);
  slab(b, F, t, y1 - w / 2 - 0.04, w, 0.07, 0.18, 'frame', out);
  if (w >= 1.6) slab(b, F, t, y0, 0.07, y1 - y0 - w / 2, 0.18, 'frame', out);
  slab(b, F, t, y0 - 0.2, w + 0.3, 0.12, 0.2, 'stone', out);
}

/**
 * The side street (edge 0, 20.25 m, t from the canal end; 3DBAG sections: canal block to t 7.5 at 21.3 m, a low link to
 * t 10.5 at 10.2 m, the stepped-gable wing to t 15.1 at 21.3 m, the gateway block to the south end at 28.1 m). Read from
 * TMX7316010203-002544_pano_0000_002309 (2022, w03-251.jpg, 43 deg oblique) and the 2025 crop w03-251.alt.jpg; the
 * oblique crops disagree on positions by metres, so the bays are laid out in the 3DBAG sections, +-0.7 m.
 */
function westSide(b: BuildingTools) {
  const F = EW.f;
  // the low link: small round-headed lights at the ground, two storeys of paired sashes, a cornice
  for (const t of [8.35, 9.65]) {
    archWin(b, F, t, 0.6, 0.9, 2.7);
    win(b, F, t, 0.6, 3.9, 6.3, {sill: true});
    win(b, F, t, 0.6, 7.0, 8.9, {sill: true});
  }
  slab(b, F, 9.0, 9.55, 3.0, 0.22, 0.22, 'stone');
  // the stepped-gable wing at the canal end (t 0-7.5, 21.3 m; it lines up with the 3DBAG block on the camera-matched
  // overlay of the 2022 crop): a narrow and a wide round-arched window at the ground, a stone console carrying an iron
  // balcony under the first-floor pair, three storeys of stone-framed sashes on its left half (the right half is blank
  // brick with a downpipe), and the crow-stepped crown over the 21.3 m wall
  archWin(b, F, 1.4, 1.0, 0.9, 3.4);
  archWin(b, F, 3.6, 2.0, 0.9, 4.0);
  for (const [y, w, o] of [[4.35, 2.4, 0.3], [4.6, 2.2, 0.55], [4.85, 2.4, 0.75]] as const) slab(b, F, 2.7, y, w, 0.25, o, 'stone');
  railing(b, F, 2.7, 2.3, 5.1, 0.95, 0.4);
  for (const [t, w] of [[1.4, 0.7], [2.3, 0.7], [3.1, 0.7], [4.3, 1.0]] as const) win(b, F, t, w, 5.4, 8.3, {seg: true});
  for (const [t, w] of [[1.4, 0.7], [4.3, 1.0]] as const) win(b, F, t, w, 9.6, 12.4, {seg: true});
  for (const [t, w] of [[2.3, 0.9], [4.3, 1.2]] as const) win(b, F, t, w, 13.5, 17.6, {seg: true});
  slab(b, F, 3.75, 20.3, 7.3, 0.2, 0.24, 'stone');
  const g = steppedGable({width: 7.3, y0: 21.3, stepsPerSide: 3, rise: 1.1, run: 0.8, coping: 0.14, overhang: 0.05});
  for (const r of g.tiers) slab(b, F, 3.75 + (r.t0 + r.t1) / 2, r.y0, r.t1 - r.t0, r.y1 - r.y0, 0.45, 'brick');
  for (const c of g.copings) slab(b, F, 3.75 + (c.t0 + c.t1) / 2, c.y, c.t1 - c.t0, c.h, 0.5, 'stone', 0.06);
  // the middle block (t 10.5-15.1, 21.3 m): arched door and a wide arched window at the ground, three storeys of sashes
  archSlab(b, F, 11.45, 0, 1.6, 3.6, 0.1, 'stone');
  slab(b, F, 11.45, 0, 1.2, 2.6, 0.2, 'sandstone');
  archSlab(b, F, 11.45, 2.6, 1.2, 0.8, 0.16, 'glass');
  archWin(b, F, 13.6, 2.0, 0.9, 4.0);
  for (const [a0, a1] of [[5.4, 8.3], [9.6, 12.4], [13.5, 17.0]] as const) for (const [t, w] of [[11.45, 0.9], [13.6, 1.4]] as const) win(b, F, t, w, a0, a1, {seg: true});
  // the gateway block: the arched gateway with the Amsterdam arms panel and four storeys of tall windows above
  const gt = 17.6;
  archSlab(b, F, gt, 0, 4.3, 5.7, 0.12, 'stone');
  slab(b, F, gt, 0, 3.5, 3.4, 0.18, 'sandstone');
  archSlab(b, F, gt, 3.4, 3.5, 1.75, 0.18, 'glass');
  // Amsterdam arms panel beside the gateway: red field, black pale, three white saltires drawn as squares
  slab(b, F, gt - 1.95, 5.9, 0.6, 1.1, 0.06, 'red');
  slab(b, F, gt - 1.95, 5.9, 0.22, 1.1, 0.12, 'canopyGlass');
  for (const y of [6.08, 6.4, 6.72]) slab(b, F, gt - 1.95, y, 0.15, 0.15, 0.18, 'frame');
  for (const [a, c] of [[7.3, 10.2], [11.2, 14.2], [15.2, 18.4]] as const) for (const t of [16.6, 18.8]) win(b, F, t, 1.3, a, c, {seg: true});
}

/**
 * The courtyard (south) walls, read through the gate of the Weesperstraat side on recording_2025-06-19_04-38-42_00590
 * (2025, w05-160.alt.jpg: the facade stands ~6 m behind the rectified plane, so 38 px/m, h = 20.5 - (y - 700) / 38) and
 * over the neighbouring 1803 hall on TMX7315120208-000070_pano_0019_000715 (2016, w04-163.alt.jpg): a brick wall with two-
 * storey round-headed windows (2.6 m wide, 9.0-14.3 m, 3.8 m pitch) and smaller round-headed lights above (1.6 m wide,
 * 16.3-18.9 m, 2.55 m pitch), under the 1990 glazed roof storey on a white overhang at 20.5 m. Edge 13 is the party wall
 * with the 1971 office (BAG 0363100012182921) and stays blank; below 8.6 m edge 3 is hidden by the 1803 hall (BAG
 * 0363100012165756), which is not this pand and is not drawn.
 */
function southSide(b: BuildingTools) {
  const inner = {f: {origin: [0.74, -1.92] as [number, number], tangent: [0.9586, -0.2849] as [number, number], n: [0.2849, 0.9586] as [number, number]}, len: 8.0};
  const walls: {F: Frame; len: number; big: number[]; small: number[]}[] = [
    {F: ringFrame(src.facadeRing, 3).f, len: 11.4, big: [1.9, 5.7, 9.5], small: [1.6, 4.15, 6.7, 9.25]},
    {F: ringFrame(src.facadeRing, 7).f, len: 4.4, big: [2.2], small: [1.0, 3.4]},
    {F: inner.f, len: inner.len, big: [2.1, 5.9], small: [1.3, 3.85, 6.4]},
  ];
  for (const w of walls) {
    for (const t of w.big) archWin(b, w.F, t, 2.6, 9.0, 14.3);
    for (const t of w.small) archWin(b, w.F, t, 1.5, 16.3, 18.9);
    slab(b, w.F, w.len / 2, 15.3, w.len - 0.1, 0.18, 0.16, 'stone');
    // the white overhang the 1990 roof storey stands behind
    slab(b, w.F, w.len / 2, 20.4, w.len - 0.04, 0.3, 0.7, 'concrete');
  }
}

/**
 * The 1990 roof storey (register: "glazed roof storey with two floating canopies"), drawn as one mass instead of the
 * 3DBAG heap: a dark zinc box set back 3 m from the canal front and 0.8 m behind the courtyard walls' white overhang,
 * between the east and west wings (whose roofs stay flat at 21.3 m, 3DBAG 21.1-21.4), 21.3-26.8 m, with a band of dark
 * glazing and fins (w05-160.alt.jpg, w04-163.alt.jpg: dark louvred glazing over the white overhang), the atrium's
 * shallow pitched roof over it to 28.2 m (3DBAG atrium 28-31 m, the orthophoto's glazed barrel vault), and the two white
 * canopies seen floating over the canal front at its ends on the 2016 canal pano (w01-343, top corners).
 * Frame: the canal front (EN, t from the east end, out = north); the box spans t 12-38 (x 11.6 to -13.2) and 3-17.5 m in.
 */
function roofStorey(b: BuildingTools) {
  const F = EN.f, t0 = 12, t1 = 38, d0 = 3, d1 = 17.5, top = 26.8, L = t1 - t0, tc = (t0 + t1) / 2;
  // the box without the sink stagger, so its four faces sit exactly where the glazing below measures from
  const sink0 = getSink();
  setSink(0);
  slab(b, F, tc, ROOF, L, top - ROOF, d1 - d0, 'ochre', -d1);
  setSink(sink0, true);
  // glazed bands with fins on the canal and courtyard faces and on the two ends
  const fins = (G: Frame, len: number) => {
    slab(b, G, len / 2, 22.1, len - 2, 3.9, 0.12, 'glass');
    const n = Math.round((len - 2) / 2.4);
    for (let k = 0; k <= n; k++) slab(b, G, 1 + ((len - 2) * k) / n, 22.1, 0.12, 3.9, 0.2, 'ochre');
  };
  fins(sub(F, t0, -d0, 0), L);
  fins(sub(F, t1, -d1, Math.PI), L);
  fins(sub(F, t0, -d1, -Math.PI / 2), d1 - d0);
  fins(sub(F, t1, -d0, Math.PI / 2), d1 - d0);
  // shallow pitched atrium roof (11 deg) along the block, and a thin coping round the box top
  const half = (d1 - d0) / 2 + 0.25, rise = 1.4, shape = new T.Shape([new T.Vector2(-half, 0), new T.Vector2(half, 0), new T.Vector2(0, rise)]);
  put(b, F, new T.ExtrudeGeometry(shape, {depth: L + 0.5, bevelEnabled: false}).translate(0, 0, -(L + 0.5) / 2).rotateY(-Math.PI / 2), tc, top, -(d0 + d1) / 2, 'slate');
  // the two floating white canopies over the ends of the canal front
  for (const [a, c] of [[12.5, 21], [29, 37.5]] as const) {
    slab(b, F, (a + c) / 2, 27.5, c - a, 0.28, 9.5, 'concrete', -d0 - 7.0);
    for (const t of [a + 1, c - 1]) slab(b, F, t, top, 0.2, 27.5 - top, 0.2, 'ochre', -d0 - 0.6);
  }
}
