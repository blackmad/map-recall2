import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {awning, getSink, letters, poly, put, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import source from './amstel-179-footprints.json';

/**
 * AMSTEL 179 / SARPHATISTRAAT 23 (BAG pand 0363100012170755, rijksmonument 527698): brick house of 1872 on the corner of
 * the Amstel and the Sarphatistraat at the foot of the Hogesluis, its souterrain and bel-etage turned into a cafe in 1927
 * with a two-storey extension along the Sarphatistraat (register text in amstel-179-brief.md). Today Bar Lempicka.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts). Read from the rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0), 50.1 px/m:
 *  - Sarphatistraat side (ring edge 3, 24.0 m, t from the west corner): recording_2025-06-19_04-38-42_03048 (2025,
 *    w01-162.alt.jpg), h = (895 - y) / 50.1 from the pavement; 20241203_0939_Track10-1_Sphere_00277 (2024, w01-162.jpg)
 *    for the extension windows behind the 2025 tree (its rows sit 17 px lower).
 *  - Amstel front (ring edge 2, 6.8 m, t from the north party wall): TMX7316010203-001181_pano_0000_004946 (2019,
 *    w02-252.jpg), h = (885 - y) / 50 (its cornice put on the side front's 14.6 m), and TMX7316010203-001984_pano_0000_000366
 *    (2021, w02-252.alt.jpg) for the cafe storey the 2019 truck hides.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EW = ringFrame(src.facadeRing, 2), ES = ringFrame(src.facadeRing, 3);
const FW = EW.f, FS = ES.f;

const hS = (y: number) => +((895 - y) / 50.1).toFixed(3);
/** Cafe storey, house storeys and cornice, shared by both fronts. */
const G = {
  top: hS(600), // 5.89: top of the grey cafe fascia
  panel: [hS(725), hS(630)] as [number, number], // 3.39-5.29 black fascia panels
  awning: [2.7, 3.4] as [number, number],
  win1: [hS(570), hS(425)] as [number, number], // 6.49-9.38 first-floor glass
  hood: [hS(410), hS(375)] as [number, number], // 9.68-10.38 segmental hood
  win2: [hS(365), hS(255)] as [number, number], // 10.58-12.77 second-floor glass
  cornice: [hS(185), 14.6] as [number, number], // 14.17-14.6
  houseEnd: 9.88, stripEnd: 12.7,
};
// the 1927 extension (2024 crop rows shifted by 17 px onto the 2025 frame)
const X = {
  win: [hS(585 - 17), hS(445 - 17)] as [number, number], // 6.53-9.32
  frieze: [hS(430 - 17), hS(395 - 17)] as [number, number],
  cornice: [hS(365), hS(340)] as [number, number], // 10.58-11.08
  axes: [10.92, 13.06, 14.9, 16.77, 18.62, 20.48, 22.36],
  pilasters: [12.2, 15.85, 19.55, 23.3],
};

export function buildAmstel179(_w: number, _d: number, b: BuildingTools) {
  // the shell: brick house, cream-painted 1927 parts on the Sarphatistraat side east of the house, slate on the house roof
  const along = (s: Surface) => {
    const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    return {t: (cx - FS.origin[0]) * FS.tangent[0] + (cz - FS.origin[1]) * FS.tangent[1], d: (cx - FS.origin[0]) * FS.n[0] + (cz - FS.origin[1]) * FS.n[1]};
  };
  addShell(b, src as never, {
    wall: 'brick', roof: 'slate',
    wallFor: s => { const a = along(s); return a.d > -0.6 && a.t > G.houseEnd ? 'sandstone' : 'brick'; },
    roofFor: s => (Math.max(...s.rings[0].map(p => p[1])) < 12 ? 'concrete' : 'slate'),
  });
  const sink0 = getSink();
  setSink(0.04, true);
  sideFront(b);
  amstelFront(b);
  setSink(sink0);
}

/** A T-window: dark glass in a cream frame, a mullion below the transom and the transom bar with its upper lights. */
function tWindow(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, transom = 0.72) {
  slab(b, F, t, y0 - 0.05, w + 0.12, y1 - y0 + 0.1, 0.08, 'frame');
  slab(b, F, t, y0, w, y1 - y0, 0.13, 'glass');
  const yt = y0 + (y1 - y0) * transom;
  slab(b, F, t, yt, w, 0.08, 0.18, 'frame');
  slab(b, F, t, y0, 0.07, yt - y0, 0.18, 'frame');
  slab(b, F, t, y0 - 0.16, w + 0.3, 0.12, 0.2, 'stone');
}

/** The accented axis: lugged stucco surrounds, flared feet and a sill block under the first floor, a segmental hood, a keystone. */
function stuccoAxis(b: BuildingTools, F: Frame, t: number, w: number, balcony = false) {
  const [a0, a1] = G.win1, [c0, c1] = G.win2;
  // first floor: jambs 0.26 wide with flared feet, a head band and the sill block
  for (const s of [-1, 1]) {
    slab(b, F, t + s * (w / 2 + 0.2), a0, 0.3, a1 - a0 + 0.2, 0.14, 'stone');
    poly(b, F, t + s * (w / 2 + 0.35), G.top + 0.5, s < 0 ? [[-0.35, 0], [0.1, 0], [0.1, 1.6], [-0.05, 1.6]] : [[-0.1, 0], [0.35, 0], [0.05, 1.6], [-0.1, 1.6]], 0.14, 'stone');
  }
  slab(b, F, t, a1, w + 0.7, 0.22, 0.14, 'stone');
  slab(b, F, t, G.top, w + 1.6, 0.5, 0.18, 'stone'); // sill block over the cafe fascia (2025 y 575-600)
  // segmental hood with its cornice
  slab(b, F, t, G.hood[0], w + 1.5, 0.18, 0.34, 'stone');
  segBand(b, F, t, G.hood[0] + 0.16, w + 1.4, 0.42, 0.22, 0.3, 'stone');
  slab(b, F, t, G.hood[0] + 0.14, w + 1.0, 0.3, 0.12, 'stone');
  tWindow(b, F, t, w, a0, a1 - 0.02);
  if (balcony) {
    slab(b, F, t, a0 - 0.2, w + 0.5, 0.12, 0.55, 'stone');
    slab(b, F, t, a0 + 0.78, w + 0.4, 0.05, 0.55, 'bronze', 0.0);
    for (const k of [-1, -0.5, 0, 0.5, 1]) slab(b, F, t + k * (w / 2 + 0.17), a0 - 0.08, 0.04, 0.86, 0.04, 'bronze', 0.49);
  }
  // second floor: lugged surround with ears at the head and a keystone
  for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 + 0.16), c0 - 0.1, 0.22, c1 - c0 + 0.2, 0.14, 'stone');
  slab(b, F, t, c1 + 0.08, w + 0.75, 0.22, 0.14, 'stone');
  for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 + 0.33), c1 - 0.25, 0.12, 0.4, 0.14, 'stone');
  slab(b, F, t, c1 + 0.1, 0.3, 0.42, 0.22, 'stone');
  slab(b, F, t, c0 - 0.2, w + 0.6, 0.12, 0.2, 'stone');
  tWindow(b, F, t, w, c0, c1);
}

/** Stucco cornice on scrolled consoles: frieze band, bed, corona. */
function cornice(b: BuildingTools, F: Frame, t0: number, t1: number, consoles: number[]) {
  const [y0, y1] = G.cornice, tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, y0 - 0.12, w, 0.14, 0.12, 'stone');
  for (const c of consoles) { slab(b, F, c, y0 - 0.85, 0.16, 0.85, 0.3, 'stone'); slab(b, F, c, y0 - 0.85, 0.12, 0.2, 0.38, 'stone'); }
  slab(b, F, tc, y0, w, 0.16, 0.38, 'stone');
  slab(b, F, tc, y0 + 0.16, w + 0.1, y1 - y0 - 0.16, 0.55, 'stone');
}

/** Slate mansard skin leaning from the cornice crown (o = out0, y0) back to the wall plane (o = 0.02, y1). */
function mansardSkin(b: BuildingTools, F: Frame, t0: number, t1: number, y0: number, y1: number, out0: number) {
  const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(out0, 0), new T.Vector2(0.02, y1 - y0), new T.Vector2(-0.3, y1 - y0), new T.Vector2(-0.3, 0)]);
  const g = new T.ExtrudeGeometry(s, {depth: t1 - t0, bevelEnabled: false});
  g.rotateY(-Math.PI / 2).translate(t1, 0, 0);
  put(b, F, g, 0, y0, 0, 'slate');
}

/** Dormer on the mansard: stucco cheeks with scroll feet, pilasters, a glazed pair and a triangular pediment. */
function pedimentDormer(b: BuildingTools, F: Frame, t: number, w: number, y0: number, out: number) {
  const h = 1.75, glassW = w - 0.9;
  slab(b, F, t, y0, w - 0.3, h, 1.0, 'stone', out - 0.6);
  slab(b, F, t, y0 + 0.25, glassW, h - 0.5, 0.06, 'glass', out + 0.4);
  slab(b, F, t, y0 + 0.25, 0.06, h - 0.5, 0.09, 'frame', out + 0.4);
  slab(b, F, t, y0 + 0.25 + (h - 0.5) * 0.7, glassW, 0.06, 0.09, 'frame', out + 0.4);
  for (const s of [-1, 1]) {
    slab(b, F, t + s * (w / 2 - 0.3), y0, 0.26, h, 0.14, 'stone', out + 0.4); // pilasters
    poly(b, F, t + s * (w / 2 - 0.1), y0, s < 0 ? [[-0.25, 0], [0.1, 0], [0.1, 0.7], [-0.05, 0.4]] : [[-0.1, 0], [0.25, 0], [0.05, 0.4], [-0.1, 0.7]], 0.3, 'stone', out + 0.1);
  }
  slab(b, F, t, y0 + h, w, 0.14, 1.1, 'stone', out - 0.55);
  poly(b, F, t, y0 + h + 0.14, [[-w / 2, 0], [w / 2, 0], [0, 0.65]], 0.25, 'stone', out + 0.3);
  // the pediment's roof running back into the mansard
  const ridge = new T.Shape([new T.Vector2(-w / 2 + 0.12, 0), new T.Vector2(w / 2 - 0.12, 0), new T.Vector2(0, 0.5)]);
  put(b, F, new T.ExtrudeGeometry(ridge, {depth: 1.2, bevelEnabled: false}).translate(0, 0, -1.2), t, y0 + h + 0.17, out + 0.36, 'slate');
}

/** Grey cafe storey: fascia band, pilasters, black panels with the awnings below them, dark glazing behind. */
function cafeStorey(b: BuildingTools, F: Frame, t0: number, t1: number, pilasters: number[], awnings: boolean) {
  const tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, G.panel[1], w, G.top - G.panel[1], 0.16, 'greyBrick'); // fascia band
  slab(b, F, tc, G.top - 0.12, w - 0.08, 0.14, 0.26, 'greyBrick');
  slab(b, F, tc, 0, w - 0.06, 0.3, 0.12, 'greyBrick');
  for (const p of pilasters) slab(b, F, p, 0, 0.45, G.top, 0.22, 'greyBrick');
  // per bay between the pilasters: dark glazing, a grey rail over it, the black panel above
  const cuts = [t0, ...pilasters.filter(p => p > t0 + 0.3 && p < t1 - 0.3), t1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i] + (i ? 0.23 : 0.05), c = cuts[i + 1] - (i + 2 < cuts.length ? 0.23 : 0.05), m = (a + c) / 2, bw = c - a;
    if (bw < 0.3) continue;
    slab(b, F, m, 0.3, bw - 0.04, G.awning[0] - 0.3, 0.06, 'glass');
    slab(b, F, m, G.awning[0], bw - 0.02, G.panel[0] - G.awning[0], 0.12, 'greyBrick');
    slab(b, F, m, G.panel[0], bw, G.panel[1] - G.panel[0], 0.1, 'bronze');
    if (awnings && bw > 0.8) awning(b, F, m, G.awning[0], bw - 0.04, G.awning[1] - G.awning[0], 1.25, 'bronze');
  }
}

/** A cafe flag on a short pole off a pilaster. */
function flag(b: BuildingTools, F: Frame, t: number, y: number) {
  slab(b, F, t, y, 0.04, 0.04, 0.9, 'bronze', 0.2);
  slab(b, F, t, y - 1.35, 0.04, 1.35, 0.4, 'red', 0.55);
}

function sideFront(b: BuildingTools) {
  const F = FS, L = ES.len - 0.12; // stop 12 cm short of the east party wall so no end face lies in its plane
  // cafe storey over the full length, with Bar Lempicka on the black panel at t 9.3-12.4 (2025 x 465-620)
  cafeStorey(b, F, 0.12, L, [0.3, 3.6, 5.8, 9.5, 12.15, 15.9, 19.6, 23.3], true);
  // the name board runs across the pilaster at t 9.5 (2025 x 465-620), so it stands on a black board in front of it
  slab(b, F, 10.85, 3.7, 3.4, 1.35, 0.06, 'bronze', 0.2);
  letters(b, F, 'LEMPICKA', 10.85, 3.86, 0.26, 0.064, 0.04, 'gold', 0.07);
  letters(b, F, 'BAR', 10.85, 4.5, 0.26, 0.034, 0.04, 'gold', 0.034);
  for (const t of [5.1, 7.5, 16.2, 20.1]) flag(b, F, t, 5.3);
  // brick house side: the accented axis, cornice on consoles, mansard skin and dormer
  stuccoAxis(b, F, 4.73, 1.2);
  cornice(b, F, 0.12, G.houseEnd, [3.4, 4.25, 5.05, 5.9, 9.35, 9.7]);
  slab(b, F, 0.25, G.top, 0.26, G.cornice[0] - G.top, 0.12, 'stone'); // corner quoin strip
  mansardSkin(b, F, 0.12, G.houseEnd, G.cornice[1], 15.7, 0.45);
  pedimentDormer(b, F, 4.75, 2.3, G.cornice[1] - 0.05, 0.25);
  slab(b, F, 10.0, 14.4, 1.0, 0.4, 0.55, 'stone', -0.75); // the white-framed roof light behind the strip (2025 x 475-525); its glass faces the sky
  // the cream strip that rises to the house cornice (t 9.9-12.7) with its corner pilasters
  slab(b, F, (G.houseEnd + G.stripEnd) / 2, G.top, G.stripEnd - G.houseEnd, hS(175) - G.top, 0.03, 'sandstone');
  slab(b, F, G.houseEnd + 0.18, G.top, 0.4, hS(175) - G.top, 0.2, 'sandstone'); // the strip's west pilaster; X.pilasters[0] is its east one
  slab(b, F, (G.houseEnd + G.stripEnd) / 2, hS(175) - 0.3, G.stripEnd - G.houseEnd + 0.1, 0.3, 0.35, 'sandstone');
  // the 1927 extension: cream skin, pilasters, the window row, a frieze of sunk panels, cornice and parapet
  slab(b, F, (G.stripEnd + L) / 2, G.top, L - G.stripEnd, X.cornice[1] - G.top, 0.03, 'sandstone');
  for (const p of X.pilasters) slab(b, F, p, G.top, 0.5, X.cornice[0] - G.top, 0.18, 'sandstone');
  slab(b, F, (G.houseEnd + L) / 2, G.top, L - G.houseEnd, 0.5, 0.16, 'sandstone'); // plinth band over the fascia
  for (const t of X.axes) tWindow(b, F, t, 1.16, X.win[0], X.win[1], 0.74);
  slab(b, F, (G.stripEnd + L) / 2, X.frieze[0] - 0.08, L - G.stripEnd, 0.1, 0.16, 'sandstone');
  slab(b, F, (G.stripEnd + L) / 2, X.cornice[0], L - G.stripEnd, 0.14, 0.34, 'sandstone');
  slab(b, F, (G.stripEnd + L) / 2, X.cornice[0] + 0.14, L - G.stripEnd, X.cornice[1] - X.cornice[0] - 0.14, 0.2, 'sandstone');
}

function amstelFront(b: BuildingTools) {
  const F = FW, L = EW.len;
  const hW = (y: number) => +((885 - y) / 50).toFixed(3);
  cafeStorey(b, F, 0.12, L - 0.12, [0.36, 2.25, 4.45, 6.45], false);
  // the house door under its long transom light at the north end (register), the cafe window to the south
  slab(b, F, 1.2, 0, 1.0, 2.6, 0.16, 'dark');
  slab(b, F, 1.2, 2.7, 1.0, 0.6, 0.16, 'glass');
  // three axes of T-windows; the centre in the stucco surround with the balconette
  for (const t of [1.06, 5.35]) {
    tWindow(b, F, t, 1.15, G.win1[0], G.win1[1]);
    tWindow(b, F, t, 1.15, G.win2[0], G.win2[1]);
    segBand(b, F, t, G.win1[1] + 0.06, 1.45, 0.2, 0.2, 0.06, 'brick');
    segBand(b, F, t, G.win2[1] + 0.06, 1.45, 0.2, 0.2, 0.06, 'brick');
  }
  stuccoAxis(b, F, 3.2, 1.2, true);
  cornice(b, F, 0.12, L - 0.12, [0.5, 1.7, 2.75, 3.65, 4.7, 5.9]);
  slab(b, F, L - 0.25, G.top, 0.26, G.cornice[0] - G.top, 0.12, 'stone'); // corner quoin strip
  mansardSkin(b, F, 0.12, L - 0.12, G.cornice[1], 15.7, 0.45);
  pedimentDormer(b, F, 3.2, 2.3, hW(150), 0.25);
}
