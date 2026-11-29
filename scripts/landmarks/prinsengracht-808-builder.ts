import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archSlab, getSink, poly, put, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {archWin, pointedGable, railing, sub, win} from './r22c-bits';
import {storkFigure} from '../../src/canalRecall/landmarks/storkFigure';
import source from './prinsengracht-808-footprints.json';

/**
 * ONDER DE OOIEVAAR, Prinsengracht 808 / Utrechtsestraat 119 (BAG pand 0363100012182664, rijksmonument 518367): corner
 * building with shops and dwellings, Gebr. van Gendt 1906-07, on the corner of the Prinsengracht and the Utrechtsestraat by
 * the Utrechtsestraat bridge. Named for the stork standing on its Prinsengracht chimney.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts). Two edits: the 3DBAG front wall of the gable
 * bay runs flat to 19.4 m, so the front's top vertices there are brought down to the eaves (15.8 m) and the mansard slope
 * rises from them, with the pointed gable drawn over it; and the 3DBAG's polygonal corner tower is capped at its cornice
 * and drawn as the round oriel tower on its corbel with a slate cap.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified 50 px/m, h = (981 - y) / 50:
 *  - Prinsengracht front (ring edge 0, 18.5 m, t from the east end): the 2025-01-20 leaf-off view from across the street
 *    (artifacts/r22c/panos/prinsengracht-808/x01-345-4.jpg; the brief's own pick looked at the quay wall from a boat) and
 *    the 2023-01-30 aimed view of the corner (x01-345-2).
 *  - Utrechtsestraat front (ring edge 4, 3.8 m + the corner, t from the tower): the aimed views of 2021-03-15 (x02-257-0)
 *    and 2025-07-14 (x02-257-1).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EP = ringFrame(src.facadeRing, 0), EU = ringFrame(src.facadeRing, 4);
const px = (x: number) => +(x / 50).toFixed(2);
const hy = (y: number) => +((981 - y) / 50).toFixed(2);

const depthOf = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];
const along = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];

// the corner tower: a circle round the BAG corner chamfer (ring vertices 1-4) and inside the 3DBAG tower roof (x -8.1..-5.7, z 1.1..3.2)
// the round corner tower stands on the BAG corner chamfer (ring vertices 1-4, 0.8-1.1 m from this centre) and inside the 3DBAG
// tower roof; it bulges ~0.2 m past the Prinsengracht plane and ~0.7 m past the Utrechtsestraat plane (x01-345-4, x02-257-0)
const TR = 1.3;
const TC: [number, number] = [-7.3, 1.35];
const T_FOOT = 5.7, T_TOP = 18.6, T_CAP = 21.7;
const EAVES = 16.3;

export function buildPrinsengracht808(_w: number, _d: number, b: BuildingTools) {
  const nearTower = (x: number, z: number) => Math.hypot(x - TC[0], z - TC[1]) < TR + 1.0;
  const gableBay = (x: number, z: number) => depthOf(EP.f, x, z) > -0.6 && along(EP.f, x, z) > 8.0 && along(EP.f, x, z) < 16.1;
  const capped = reshapeShell(src.surfaces, {compress: [{inside: nearTower, y0: T_TOP, s: 0}, {inside: gableBay, y0: EAVES, s: 0}]});
  // the 3DBAG corner chamfer walls (every vertex inside the drum) stop at the corbel: above it the round drum is the wall
  const inDrum = (s: Surface) => s.type === 'WallSurface' && s.rings[0].every(p => Math.hypot(p[0] - TC[0], p[2] - TC[1]) < TR - 0.1);
  // the 3DBAG front stands up to 6 cm proud of the ring line between t 4.5 and 9: set those vertices back on the line so the
  // windows and bands (faces 7-8 cm out) do not tie with the wall
  const toLine = (p: number[]) => {
    const o = depthOf(EP.f, p[0], p[2]);
    return o > 0 && o < 0.08 ? [p[0] - EP.f.n[0] * o, p[1], p[2] - EP.f.n[1] * o] : p;
  };
  const surfaces = capped.map(s => (inDrum(s) ? {...s, rings: s.rings.map(r => r.map(p => [p[0], Math.min(p[1], T_FOOT), p[2]]))} : {...s, rings: s.rings.map(r => r.map(toLine))}));
  const flat = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {wall: 'brick', roof: 'slate', skip: s => flat(s)});
  const sink0 = getSink();
  setSink(0.06, true);
  prinsengracht(b);
  utrechtsestraat(b);
  tower(b);
  setSink(sink0);
}

/** Stone band across a run of wall. */
function band(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, h = 0.16, d = 0.08) { slab(b, F, (t0 + t1) / 2, y, t1 - t0, h, d, 'stone'); }

function prinsengracht(b: BuildingTools) {
  const F = EP.f, L = EP.len;
  // --- ground storey: the east shop, the arched entrance of the dwellings with its two doors, the corner shop ---
  slab(b, F, px(105), 0, px(210), 0.35, 0.1, 'greyBrick');
  slab(b, F, px(105), 0.35, px(200), 2.55, 0.12, 'glass');
  slab(b, F, px(110), 2.9, px(200), 0.5, 0.35, 'stone');
  archSlab(b, F, px(370), 0, px(165), hy(745), 0.12, 'stone');
  archSlab(b, F, px(370), 2.3, px(130), hy(760) - 2.3, 0.17, 'brick');
  win(b, F, px(370), px(90), hy(805), hy(760) - 0.25, {sill: false, out: 0.16});
  for (const x of [315, 420]) slab(b, F, px(x), 0, px(42), 2.15, 0.16, 'dark');
  slab(b, F, px(368), 0.6, 0.45, 1.2, 0.17, 'ochre'); // the name plaque between the doors
  // corner shop under its red awning (t 10.3 to the tower)
  slab(b, F, (px(515) + L) / 2, 0, L - px(515), 0.4, 0.1, 'greyBrick');
  slab(b, F, (px(515) + L) / 2, 0.4, L - px(515) - 0.1, 2.1, 0.12, 'glass');
  for (let t = px(560); t < L - 0.2; t += 1.1) slab(b, F, t, 0.4, 0.07, 2.1, 0.17, 'frame');
  slab(b, F, (px(515) + px(900)) / 2, 2.5, px(900) - px(515), 0.55, 1.1, 'red', 0.05);
  slab(b, F, (px(515) + L) / 2, 3.05, L - px(515), 0.3, 0.14, 'stone');
  // --- first floor: the east arcade of four arched lights, the triple arched window under its brick hood, the white box oriel ---
  for (const x of [40, 75, 110, 145]) archWin(b, F, px(x), 0.55, hy(805), hy(722), {sill: false});
  slab(b, F, px(90), hy(720), px(160), 0.45, 0.25, 'brick');
  for (const x of [545, 595, 645]) archWin(b, F, px(x), 0.75, hy(805), hy(718), {sill: false});
  slab(b, F, px(595), hy(812), px(150), 0.14, 0.2, 'stone');
  segBand(b, F, px(595), hy(712), px(160), 0.35, 0.45, 0.32, 'brick');
  for (const x of [530, 660]) slab(b, F, px(x), hy(715), 0.28, 0.5, 0.4, 'stone');
  // the white box oriel on the corner shop (t 14.1-17.3, 2.9-5.8 m)
  const oc = px(785), ow = px(160);
  slab(b, F, oc, hy(835), ow, hy(690) - hy(835), 0.6, 'white');
  slab(b, F, oc, hy(825), ow - 0.2, hy(700) - hy(825), 0.08, 'glass', 0.6);
  for (const f of [-0.33, 0, 0.33]) slab(b, F, oc + f * ow, hy(825), 0.06, hy(700) - hy(825), 0.06, 'frame', 0.66);
  slab(b, F, oc, hy(752), ow - 0.2, 0.06, 0.06, 'frame', 0.66);
  slab(b, F, oc, hy(690), ow + 0.15, 0.14, 0.72, 'white');
  // the lettered tile panel over the entrance arch (t 5.5-8.9, 5.3-6.0 m)
  slab(b, F, px(360), hy(715), px(170), hy(680) - hy(715), 0.12, 'ochre');
  for (let k = 0; k < 2; k++) for (let x = 285; x < 435; x += 11) slab(b, F, px(x + 4), hy(712) + 0.1 + k * 0.33, px(7), 0.14, 0.04, 'dark', 0.12);
  band(b, F, 0, px(270), hy(690));
  band(b, F, px(270), L, hy(668));
  // --- second floor (6.4-9.1 m): windows with transoms under stone lintels ---
  const R2: [number, number] = [hy(660), hy(525)];
  for (const [x, w] of [[50, 55], [112, 45], [320, 50], [400, 50], [547, 55], [630, 50], [792, 55]] as const) {
    win(b, F, px(x), px(w), R2[0], R2[1], {transom: 0.62});
    slab(b, F, px(x), R2[1] + 0.03, px(w) + 0.35, 0.2, 0.12, 'stone');
  }
  // --- third floor (9.8-11.6 m) ---
  const R3: [number, number] = [hy(490), hy(400)];
  for (const [x, w] of [[55, 40], [105, 40], [400, 45], [792, 55]] as const) { win(b, F, px(x), px(w), R3[0], R3[1]); slab(b, F, px(x), R3[1] + 0.03, px(w) + 0.3, 0.18, 0.12, 'stone'); }
  // the balcony group under the gable: a wide door with side lights behind an iron railing on a stone slab
  win(b, F, px(595), px(130), R3[0] - 0.4, R3[1], {panes: 3});
  slab(b, F, px(595), R3[0] - 0.55, px(150), 0.15, 0.55, 'stone');
  railing(b, F, px(595), px(145), R3[0] - 0.4, 0.85, 0.45);
  band(b, F, 0, L, R3[1] + 0.35, 0.14);
  // --- fourth floor and roof: the east part's windows, the pointed gable with the white oriel ---
  for (const x of [55, 105]) win(b, F, px(x), px(40), hy(300), hy(215));
  win(b, F, px(792), px(55), hy(330), hy(258));
  pointedGable(b, F, px(600), px(180), EAVES - 2.0, hy(165), hy(75), 0.4, 'brick', 'stone', -0.32);
  // white timber oriel in the gable (t 10.5-13.3, 12.7-16.2 m) on a panelled base
  const gc = px(595), gw = px(140), sk = getSink();
  setSink(0);
  slab(b, F, gc, hy(345), gw, hy(300) - hy(345), 0.75, 'white');
  slab(b, F, gc, hy(300), gw, 15.75 - hy(300), 0.7, 'white');
  for (const f of [-0.36, -0.12, 0.12, 0.36]) slab(b, F, gc + f * gw, hy(290), 0.28 * gw / 1.2, 15.6 - hy(290), 0.06, 'glass', 0.7);
  slab(b, F, gc, 15.75, gw + 0.3, 0.16, 0.85, 'stone');
  setSink(sk, true);
  // the chimney beside the gable and the stork standing on it, beak to the canal
  slab(b, F, px(690), EAVES - 0.5, px(50), hy(80) - EAVES + 0.5, 0.9, 'brick', -0.95);
  slab(b, F, px(690), hy(80), px(60), 0.15, 1.0, 'stone', -1.0);
  stork(b, sub(F, px(690), -0.5, 0), hy(80) + 0.15);
}

/** The stork figure (storkFigure.ts) at height y on frame G, facing out of the wall. */
function stork(b: BuildingTools, G: Frame, y: number) {
  const s = storkFigure(0.85), turn = Math.atan2(G.n[0], G.n[1]);
  for (const p of s.parts) {
    let g: T.BufferGeometry;
    if (p.kind === 'ellipsoid') {
      g = new T.SphereGeometry(1, 8, 6).scale(...p.radii!);
      if (p.tiltX) g.rotateX(-p.tiltX);
      g.translate(...p.centre!);
    } else {
      const a = new T.Vector3(...p.from!), c = new T.Vector3(...p.to!), v = c.clone().sub(a);
      g = new T.CylinderGeometry(p.r1!, p.r0!, v.length(), 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()));
      const m = a.clone().add(c).multiplyScalar(0.5);
      g.translate(m.x, m.y, m.z);
    }
    g.rotateY(turn).translate(G.origin[0], y, G.origin[1]);
    b.add(g, (p.tone === 'white' ? 'white' : p.tone === 'black' ? 'dark' : 'red') as never);
  }
}

function utrechtsestraat(b: BuildingTools) {
  const F = EU.f, L = EU.len;
  // ground: the corner shop window under the red awning
  slab(b, F, L / 2 + 0.3, 0, L - 0.4, 0.4, 0.1, 'greyBrick');
  slab(b, F, L / 2 + 0.3, 0.4, L - 0.6, 2.1, 0.12, 'glass');
  slab(b, F, L / 2 + 0.3, 2.5, L - 0.3, 0.55, 1.1, 'red', 0.05);
  slab(b, F, L / 2 + 0.3, 3.05, L - 0.4, 0.3, 0.14, 'stone');
  // first floor: the wide flat white-framed bay window (2021: from the tower to the downpipe)
  slab(b, F, L / 2 + 0.35, 3.45, L - 0.5, 2.25, 0.35, 'white');
  slab(b, F, L / 2 + 0.35, 3.6, L - 0.8, 1.95, 0.06, 'glass', 0.35);
  slab(b, F, L / 2 + 0.35, 4.95, L - 0.8, 0.06, 0.05, 'frame', 0.41);
  // three storeys of two windows under stone lintels, stone bands, the small top storey
  for (const [y0, y1] of [[6.6, 8.6], [9.5, 11.4], [12.4, 13.9]] as const) {
    for (const t of [1.35, 3.05]) { win(b, F, t, 1.0, y0, y1); slab(b, F, t, y1 + 0.03, 1.3, 0.2, 0.12, 'stone'); }
    band(b, F, 0.1, L, y0 - 0.45, 0.14);
  }
  for (const t of [1.35, 3.05]) win(b, F, t, 0.85, 14.7, 15.5, {sill: false});
}

/** The round corner oriel tower: stone corbel at the first floor, brick drum with stone bands and windows, slate cap. */
function tower(b: BuildingTools) {
  const H = T_TOP - T_FOOT, seg = 12, step = (2 * Math.PI) / seg, AP = TR * Math.cos(Math.PI / seg);
  const cyl = (r0: number, r1: number, h: number, y: number, col: string) => {
    b.add(new T.CylinderGeometry(r1, r0, h, seg, 1).translate(TC[0], y + h / 2, TC[1]), col as never);
  };
  cyl(TR * 0.35, TR, 1.3, T_FOOT - 1.3, 'stone');          // corbel
  cyl(TR, TR, H, T_FOOT, 'brick');                           // drum
  for (const y of [T_FOOT + 0.05, 9.25, 12.1, 15.1]) cyl(TR + 0.06, TR + 0.06, 0.3, y, 'stone');
  cyl(TR + 0.14, TR + 0.14, 0.35, T_TOP - 0.1, 'stone');    // cornice
  // slate cap: a low drum and a cone to the 3DBAG top, finial
  cyl(TR + 0.05, TR - 0.1, 0.9, T_TOP + 0.25, 'slate');
  cyl(TR - 0.1, 0.12, T_CAP - T_TOP - 1.35, T_TOP + 1.15, 'slate');
  cyl(0.06, 0.06, 0.6, T_CAP - 0.2, 'dark');
  // windows round the street-facing half of the turret, four storeys
  const F = EP.f, a0 = Math.atan2(F.n[0], F.n[1]);
  let da = Math.atan2(EU.f.n[0], EU.f.n[1]) - a0;
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  // windows on the drum facets standing clear (> 0.3 m) in front of the street plane they face
  const facets: Frame[] = [];
  for (let i = 0; i < seg; i++) {
    const ang = i * step, nx = Math.sin(ang), nz = Math.cos(ang), c: [number, number] = [TC[0] + nx * AP, TC[1] + nz * AP];
    // facets turned > 20 deg from both street planes (a facet nearly parallel to a 3DBAG wall it overlaps reads as that wall),
    // facing out of the corner quadrant and standing in front of a street plane
    const dots = [EP.f, EU.f].map(P => nx * P.n[0] + nz * P.n[1]);
    const clear = dots.every(d => d < Math.cos(20 * Math.PI / 180) && d > -0.35) && [EP.f, EU.f].some(P => depthOf(P, c[0], c[1]) > 0.1);
    if (clear) facets.push({origin: c, n: [nx, nz], tangent: [nz, -nx]});
  }
  for (const [y0, y1] of [[6.5, 8.6], [9.8, 11.6], [12.6, 14.6], [15.6, 17.4]] as const) for (const G of facets) win(b, G, 0, 0.42, y0, y1, {mullion: false, sill: false});
  void da;
  // the carved head on the corbel facing the corner (x02-257, 2021)
  const ah = a0 + da * 0.5;
  const G: Frame = {origin: [TC[0] + Math.sin(ah) * TR * 0.75, TC[1] + Math.cos(ah) * TR * 0.75], n: [Math.sin(ah), Math.cos(ah)], tangent: [Math.cos(ah), -Math.sin(ah)]};
  put(b, G, new T.SphereGeometry(0.25, 8, 6).scale(1, 1.2, 0.8), 0, T_FOOT - 0.55, 0.18, 'stone');
  poly(b, G, 0, T_FOOT - 1.0, [[-0.3, 0], [0.3, 0], [0.18, 0.35], [-0.18, 0.35]], 0.25, 'stone', 0.05);
}
