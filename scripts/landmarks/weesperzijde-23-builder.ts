import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, disc, getSink, letters, patternPanel, poly, ringFrame, ringSlab, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {archWin, dormer, gableRoof, hipRoof, pediment, pointedGable, railing, win} from './r22c-bits';
import source from './weesperzijde-23-footprints.json';

/**
 * CAFE DE IJSBREKER, Weesperzijde 23 (BAG pand 0363100012127170, rijksmonument 526992): café-restaurant with dwellings
 * above, A.L. van Gendt 1884-85, neo-renaissance with the decoration in plaster (register). The pand also holds the
 * back wings and Swammerdamstraat 40.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts). The main block's 3DBAG top (a flat 19 m scan
 * over the low hipped roof) is capped at the cornice and the roof is drawn as the register describes it: a low,
 * shallow broken hipped roof, two steekkappen with pointed gables (tuitgevels) over the outer bays breaking the cornice,
 * and two small dormers with pediments between them.
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0), 50 px/m, h = (940 - y) / 50:
 *  - Weesperzijde front (facade ring edge 6, 16.5 m, t from the north end): TMX7316010203-002910_pano_0005_000073
 *    (2023, w01-255.jpg) and TMX7316010203-000720_pano_0002_000642 (2018, w01-255.alt.jpg). Six window axes: an outer
 *    bay at each end (portal, balcony, ANNO / 1885 plaques, gable with oculus) and four axes over the three arched café
 *    windows; red/grey brick with white plaster bands, pediments over the first floor, segmental heads over the second,
 *    iron S-anchors between them, small arched attic lights under a frieze and the bracketed cornice.
 *  - Swammerdamstraat 40 (ring edge 12, 6.65 m, t from the south end): recording_2025-06-20_12-01-53_00556 (2025,
 *    w07-69.jpg, h = (925 - y) / 50): three axes, four storeys of orange brick with buff bands, an arched shopfront.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EF = ringFrame(src.facadeRing, 6), ES = ringFrame(src.facadeRing, 12);
const px = (x: number) => +(x / 50).toFixed(2);
const hy = (y: number) => +((940 - y) / 50).toFixed(2);

// front levels (w01-255, h = (940 - y) / 50)
const CORNICE = 16.75, DEPTH = 13.2;
const AX = [1.75, 4.8, 7.2, 9.6, 12.0, 14.75];
const R1: [number, number] = [hy(588), hy(472)], R2: [number, number] = [hy(386), hy(286)], R3: [number, number] = [hy(214), hy(168)];

const depthOf = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];

export function buildWeesperzijde23(_w: number, _d: number, b: BuildingTools) {
  // Main block (within DEPTH of the Weesperplein front): its 3DBAG top is capped at the cornice; the roof is drawn below.
  const inMain = (x: number, z: number) => depthOf(EF.f, x, z) > -DEPTH - 0.6;
  const surfaces = reshapeShell(src.surfaces, {compress: [{inside: inMain, y0: CORNICE, s: 0}]});
  const flat = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {
    wall: 'brick', roof: 'slate', skip: s => flat(s),
    // Swammerdamstraat 40 (the east block, x > 15) is orange brick; the low back wings are rendered brick too
    wallFor: s => (s.rings[0].every(p => p[0] > 15) ? 'red' : 'brick'),
    roofFor: s => (s.rings[0].every(p => inMain(p[0], p[2])) ? 'slate' : 'concrete'),
  });
  const sink0 = getSink();
  setSink(0.04, true);
  front(b);
  roof(b);
  swammerdam40(b);
  setSink(sink0);
}

/** Plaster quoin blocks up a pier: alternating long and short white blocks from y0 to y1. */
function quoins(b: BuildingTools, F: Frame, t: number, y0: number, y1: number, w: number) {
  let k = 0;
  for (let y = y0; y < y1 - 0.2; y += 0.5, k++) slab(b, F, t, y, k % 2 ? w * 0.7 : w, 0.32, 0.05, 'stone');
}

function front(b: BuildingTools) {
  const F0 = EF.f, L = EF.len;
  // the middle of the 3DBAG front (t 3.19-13.30) stands 0.1 m behind the outer bays: its openings sit on that plane
  const FM: Frame = {...F0, origin: [F0.origin[0] - F0.n[0] * 0.1, F0.origin[1] - F0.n[1] * 0.1]};
  let F = F0;
  // plinth and ground-storey plaster: the outer bays are plaster up to the first-floor cornice
  slab(b, F, L / 2, 0, L, 0.8, 0.12, 'greyBrick');
  for (const [a, c] of [[-0.05, 3.25], [L - 2.85, L + 0.05]] as const) slab(b, F, (a + c) / 2, 0.8, c - a, 3.45, 0.08, 'stone');
  // --- the outer bays: portals with double doors between columns, round-arched light over, balcony on consoles ---
  for (const [tc, w] of [[1.75, 3.2], [L - 1.42, 2.75]] as const) {
    for (const s of [-1, 1]) slab(b, F, tc + s * 0.28 * w, 0.8, 0.85, 3.0, 0.2, 'dark', 0.02);
    for (const s of [-1, 1]) { slab(b, F, tc + s * (w / 2 - 0.22), 0.8, 0.3, 3.4, 0.36, 'stone'); slab(b, F, tc + s * (w / 2 - 0.22), 4.2, 0.42, 0.18, 0.42, 'stone'); }
    slab(b, F, tc, 3.85, w - 0.2, 0.35, 0.3, 'stone');
    archWin(b, F, tc, 0.85, 4.65, 5.75, {sill: false, out: 0.1});
    archBand(b, F, tc, 4.6, 1.3, 1.5, 0.16, 0.14, 'stone', 0.06);
    // balcony: slab on two scroll consoles, iron railing
    for (const s of [-1, 1]) { slab(b, F, tc + s * (w / 2 - 0.4), hy(650), 0.3, hy(600) - hy(650), 0.55, 'stone'); slab(b, F, tc + s * (w / 2 - 0.4), hy(625), 0.3, 0.3, 0.75, 'stone'); }
    slab(b, F, tc, hy(600), w, 0.22, 0.95, 'stone');
    railing(b, F, tc, w - 0.15, hy(600) + 0.22, 0.95, 0.82);
    // white plaster pilaster strips at the bay edges, full height
    for (const s of [-1, 1]) quoins(b, F, tc + s * (w / 2 - 0.12), hy(615), CORNICE - 0.2, 0.32);
  }
  F = FM;
  // --- the café: three arched windows in plaster arches over rusticated brick piers ---
  const arches = [px(250), px(420), px(590)];
  const piers = [px(170), px(337), px(505), px(677)];
  for (const t of piers) { slab(b, F, t, 0.8, 0.55, 3.45, 0.14, 'brick'); for (let y = 1.0; y < 4.0; y += 0.55) slab(b, F, t, y, 0.62, 0.22, 0.18, 'stone'); }
  for (const [k, t] of arches.entries()) {
    const w = k === 0 ? 2.6 : 2.35;
    // lower café glazing with the iron railing panels, and the door in the first bay
    slab(b, F, t, 1.55, w, 2.5, 0.12, 'glass');
    slab(b, F, t, 1.5, w + 0.08, 0.08, 0.15, 'frame');
    for (const f of [0.33, 0.67]) slab(b, F, t - w / 2 + w * f, 1.55, 0.07, 2.5, 0.16, 'frame');
    if (k === 0) { slab(b, F, t - 0.7, 0.8, 1.0, 2.6, 0.16, 'frame'); slab(b, F, t - 0.7, 0.85, 0.8, 2.45, 0.21, 'glass'); }
    else railing(b, F, t, w - 0.1, 0.8, 0.7, 0.05);
    // fanlight: half round glass with radial bars, plaster archivolt with keystone
    archSlab(b, F, t, 4.55, 3.0, 1.5, 0.1, 'glass', 0, 12);
    for (const a of [-1.1, -0.75, -0.38, 0, 0.38, 0.75, 1.1]) slab(b, F, t + Math.sin(a) * 0.75, 4.6, 0.05, 1.3 * Math.cos(a), 0.04, 'stone', 0.1);
    slab(b, F, t, 5.05, 2.3, 0.05, 0.04, 'stone', 0.1);
    archBand(b, F, t, 4.45, 3.62, 1.81, 0.28, 0.16, 'stone', 0, 12);
    slab(b, F, t, 6.06, 0.36, 0.42, 0.22, 'stone');
  }
  F = F0;
  // fascia band with the café name over the lower glazing (dark sign band, white letters)
  slab(b, F, (piers[0] + piers[3]) / 2, 4.05, piers[3] - piers[0], 0.42, 0.22, 'dark', 0.05);
  letters(b, F, 'DE YSBREEKER', px(505), 4.13, 0.27, 0.035, 0.02, 'stone');
  // first-floor cornice
  slab(b, F, L / 2, hy(615), L, 0.35, 0.3, 'stone');
  // --- upper storeys of the four middle axes and the outer bays ---
  for (const [i, t] of AX.entries()) {
    const outer = i === 0 || i === 5;
    F = outer ? F0 : FM;
    win(b, F, t, 1.2, R1[0], R1[1], {surround: 'stone', surroundW: 0.12, out: 0.05});
    if (!outer) pediment(b, F, t, hy(432), 1.65, 0.55, 0.14, 'stone');
    else { slab(b, F, t, hy(432), 1.6, 0.18, 0.2, 'stone'); segBand(b, F, t, hy(432) + 0.18, 1.6, 0.35, 0.22, 0.14, 'stone'); }
    win(b, F, t, 1.2, R2[0], R2[1], {surround: 'stone', surroundW: 0.12, out: 0.05});
    segBand(b, F, t, R2[1] + 0.12, 1.55, 0.3, 0.22, 0.14, 'stone');
    if (outer) continue; // the outer bays carry the ANNO / 1885 plaques at the attic storey
    win(b, F, t, 1.05, R3[0], R3[1], {surround: 'stone', surroundW: 0.12, transom: 0, out: 0.05});
    segBand(b, F, t, R3[1] + 0.05, 1.3, 0.25, 0.18, 0.12, 'stone');
  }
  F = F0;
  // the outer bays' second-floor balconet on the south bay
  railing(b, F, AX[5], 1.4, R2[0] - 0.05, 0.55, 0.2);
  // iron S-anchors (krulankers) between the axes at the floor levels
  for (const y of [hy(232), hy(428)]) for (const t of [px(180), px(300), px(422), px(545), px(665)]) {
    slab(b, F, t, y - 0.4, 0.07, 0.8, 0.06, 'bronze');
    slab(b, F, t, y - 0.05, 0.36, 0.1, 0.06, 'bronze');
  }
  // belts: white plaster courses at the sill and lintel lines (speklagen)
  for (const y of [hy(400), hy(395), hy(275), hy(222)]) slab(b, F, L / 2, y, L - 0.04, 0.12, 0.08, 'stone');
  // attic frieze with small diamonds, and the bracketed cornice
  const DIA = ['010', '111', '010'];
  slab(b, F, L / 2, hy(162), L, 0.28, 0.1, 'stone');
  for (const t of [3.0, 4.2, 6.0, 8.4, 10.8, 12.6, 13.5]) patternPanel(b, F, t, hy(160) + 0.02, 0.3, 0.24, DIA, 'stone', 'brick', 0.12, 0.03);
  slab(b, F, L / 2, CORNICE - 0.35, L + 0.1, 0.18, 0.35, 'stone');
  slab(b, F, L / 2, CORNICE - 0.17, L + 0.2, 0.22, 0.55, 'stone');
  for (let t = 0.45; t < L; t += 0.82) slab(b, F, t, CORNICE - 0.6, 0.16, 0.3, 0.42, 'stone');
}

function roof(b: BuildingTools) {
  const F = EF.f, L = EF.len;
  // low broken hipped roof over the main block (3DBAG 18.9-19.0 m top), slate
  hipRoof(b, F, 0, L, DEPTH, CORNICE, 18.95, 2.4, 'slate', 0.1);
  // the two steekkappen with tuitgevels over the outer bays: gable walls rising through the cornice, oculus and plaque
  for (const [tc, w, txt] of [[1.75, 3.1, 'ANNO'], [L - 1.42, 2.75, '1885']] as const) {
    pointedGable(b, F, tc, w, CORNICE - 0.4, CORNICE + 0.9, 19.85, 0.45, 'brick', 'stone', -0.33);
    gableRoof(b, F, tc, w + 0.3, CORNICE + 0.85, 19.95, 0.4, 3.6, 'slate');
    ringSlab(b, F, tc, 17.8, 0.4, 0.58, 0.1, 'stone', 0.12);
    disc(b, F, tc, 17.8, 0.42, 0.04, 'glass', 0.12);
    // the plaque under the oculus breaks the cornice
    slab(b, F, tc, hy(190) - 0.05, 1.45, 0.95, 0.12, 'stone');
    letters(b, F, txt, tc, hy(190) + 0.22, 0.12, 0.055, 0.03, 'bronze');
    pediment(b, F, tc, hy(245), 1.4, 0.4, 0.14, 'stone');
  }
  // two small dormers with pediments between the gables
  // two small dormers with pediments between the gables; the face 0.25 m behind the front, the window clear of the slope
  for (const t of [px(296), px(522)]) {
    slab(b, F, t, CORNICE, 1.3, 1.55, 1.8, 'stone', -1.8);
    win(b, F, t, 0.8, 17.3, 18.05, {sill: false});
    pediment(b, F, t, CORNICE + 1.55, 1.45, 0.5, 0.2, 'stone', -0.05);
  }
}

/** Swammerdamstraat 40: three axes of four storeys in orange brick with buff bands, a dormer, the arched shopfront. */
function swammerdam40(b: BuildingTools) {
  const F = ES.f, L = ES.len, h = (y: number) => +((925 - y) / 50).toFixed(2);
  const ax = [1.15, 3.1, 5.05].map(t => t * L / 6.7);
  for (const [y0, y1] of [[h(705), h(600)], [h(550), h(445)], [h(395), h(290)]] as const) {
    for (const t of ax) { win(b, F, t, 1.15, y0, y1, {sill: 'ochre'}); segBand(b, F, t, y1 + 0.05, 1.45, 0.25, 0.22, 0.1, 'dark'); }
    slab(b, F, L / 2, y0 - 0.05, L, 0.12, 0.035, 'ochre');
    slab(b, F, L / 2, (y0 + y1) / 2, L, 0.12, 0.035, 'ochre');
  }
  slab(b, F, L / 2, h(235), L, 0.3, 0.3, 'stone');
  slab(b, F, L / 2, h(210), L + 0.1, 0.12, 0.45, 'stone');
  // ground storey: arched shopfront and the side door
  const sc = (1.6 + 4.7) / 2 * L / 6.7;
  archSlab(b, F, sc, 0.15, 3.3, 3.4, 0.08, 'ochre');
  archSlab(b, F, sc, 0.2, 3.0, 3.25, 0.12, 'glass');
  slab(b, F, sc, h(800), 3.0, 0.08, 0.16, 'frame');
  for (const f of [-0.5, 0, 0.5]) slab(b, F, sc + f * 1.5, 0.2, 0.08, 3.25 - 1.5, 0.16, 'frame');
  slab(b, F, 0.75, 0, 0.8, 3.2, 0.1, 'dark');
  dormer(b, F, L / 2, 1.5, h(205), 1.8, -0.1, 1.4, 'stone', 'slate');
}
