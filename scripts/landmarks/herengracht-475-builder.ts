import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, poly, put, ringFrame, setSink, slab, disc, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {splitWallsAt, balustradeRun, cartouche, cornice, dropPlate, quoins, sash, scrollPlate, stoop, swagPlate, urn} from './canal-front-kit';
import source from './herengracht-475-footprints.json';

/**
 * HERENGRACHT 475 (with 473 in the same BAG pand 0363100012167962), the Gouden Bocht. 475 is the double house the
 * register describes as "Dubbel huis met zandstenen gevel met middenrisaliet en geblokte hoeklisenen, onder rechte lijst
 * met triglyfen, consoles en attiek. Gebeeldhouwde ingangstravee. Versierde stoep met fles- en s-vormige balusters
 * (alles XVIII a/b)" (rijksmonument 1651); 473 is "Pand met gevel onder rechte triglyfenlijst met rozetten en dakkapel
 * (plm 1800/XIXa)" (rijksmonument 1650).
 *
 * Massing: the 3DBAG LoD2.2 shell of the pand (footprints.json, bag-shell-prepare.ts). Its roofs agree with the photo: a
 * roof rising from 16.0 m behind the attic to a 20.9 m ridge, which a camera 42 m across the canal sees at 18.6-18.8 m
 * over the attic, as the rectified panorama shows. The front wall is capped at the cornice (the attic, balustrade and
 * crest are drawn here, not left to 3DBAG planes).
 *
 * Read from the Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the BAG front with a 1 m grid
 * (artifacts/famous-houses/herengracht-475/front/): TMX7316010203-002984_pano_0009_000146 (2023-02-27, sunlit, 473
 * free of scaffolding) and b_20241203_0939_Track01_Sphere_00895 (2024-12-03, 475 sharp, 473 under scaffolding), both
 * 41.6-42 m across the canal at 1 deg obliquity, 46.26 px/m with 5 m of neighbour each side: t = x / 46.26 - 5 from the
 * 471 / 473 party line, h = (1156 - y) / 46.26 - 0.58 above the pavement (the crop base is 0.58 m under the 3DBAG
 * ground). 475's bays are made symmetric about its centre (measured offsets -5.86 / -3.42 / -0.13 / +3.07 / +5.49).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FR = ringFrame(src.facadeRing, 0);
const F: Frame = FR.f;

/** 475: t from the 473 / 475 line to the 475 / 477 line, its centre and its bays. */
export const L0 = 8.19, L1 = FR.len, C = (L0 + L1) / 2;
export const BAYS = [C - 5.67, C - 3.25, C, C + 3.25, C + 5.67];
/** The middle risalit (projecting centre), t range. */
export const RIS: [number, number] = [C - 2.1, C + 2.1];
export const Y = {
  plinth: 2.45, landing: 2.25,
  cellar: [0.63, 1.82], bel: [2.9, 6.58], band1: 7.0, first: [8.09, 10.9], band2: 11.22, second: [12.2, 14.25],
  architrave: 14.6, friezeWin: [15.55, 15.98], cornice: 16.24, corniceTop: 16.84, attic: 18.4, pedestal: 18.8,
};
/** 473: three bays, brick, white cornice with a rosette frieze, a dormer. */
const B473 = [2.13, 4.42, 6.67];
const Y473 = {plinth: 2.6, bel: [2.68, 6.25], first: [7.87, 10.8], second: [11.87, 13.82], frieze: 15.3, cornice: 16.2, top: 16.6};

const ROUT = 0.2; // the risalit stands 20 cm proud
const outAt = (t: number) => (t > RIS[0] && t < RIS[1] ? ROUT : 0);

const along = (x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];
const depth = (x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];
const at = (t: number, d: number): [number, number] => [F.origin[0] + F.tangent[0] * t + F.n[0] * d, F.origin[1] + F.tangent[1] * t + F.n[1] * d];

export function buildHerengracht475(_w: number, _d: number, b: BuildingTools) {
  // shell: the front wall stops at the cornice foot (475) and the cornice top (473) within 1.2 m of the front
  const capped = reshapeShell(src.surfaces, {snap: [{inside: (x, z) => depth(x, z) > -1.2 && along(x, z) > L0 - 0.05, lo: 14.5, hi: Y.cornice, to: Y.cornice}], compress: [
    {inside: (x, z) => depth(x, z) > -1.2 && along(x, z) > L0 - 0.05, y0: Y.cornice, s: 0},
    {inside: (x, z) => depth(x, z) > -2.1 && along(x, z) <= L0 - 0.05, y0: Y473.top, s: 0},
  ]});
  // the 3DBAG front is not one plane (up to 12 cm proud of the BAG line near t 19): set its vertices on the line
  const toLine = (p: number[]) => { const o = depth(p[0], p[2]); return Math.abs(o) < 0.3 ? [p[0] - F.n[0] * o, p[1], p[2] - F.n[1] * o] : p; };
  const flat = splitWallsAt(capped.map(s => ({...s, rings: s.rings.map(r => r.map(toLine))})), F, L0);
  const onFront = (s: Surface) => {
    const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    return {t: along(cx, cz), d: depth(cx, cz)};
  };
  addShell(b, {...src, surfaces: flat} as never, {
    wall: 'brick', roof: 'slate',
    wallFor: s => { const a = onFront(s); return a.d > -0.6 && a.t > L0 ? 'stone' : 'brick'; },
    roofFor: s => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.15 ? 'concrete' : 'slate'; },
  });
  const sink0 = getSink();
  setSink(0.05, false);
  front475(b);
  front473(b);
  chimneys(b);
  setSink(sink0);
}

function front475(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  const W = L1 - L0;
  // ---- base: the stone souterrain (cellar windows with iron bars), its top course ----
  S(C, 0, W - 0.08, Y.plinth, 0.06, 'stone');
  S(C, Y.plinth, W - 0.08, 0.2, 0.2, 'stone');
  for (const t of BAYS) {
    if (t === C) { // the cellar door under the landing
      S(t, 0.1, 1.0, 1.85, 0.12, 'dark');
      continue;
    }
    S(t, Y.cellar[0], 1.2, Y.cellar[1] - Y.cellar[0], 0.13, 'glass');
    for (let k = -2; k <= 2; k++) S(t + k * 0.22, Y.cellar[0], 0.035, Y.cellar[1] - Y.cellar[0], 0.17, 'bronze');
    S(t, Y.cellar[1], 1.4, 0.12, 0.17, 'stone');
  }
  // ---- the risalit, its edge strips, the rusticated corner strips ----
  S(C, Y.plinth + 0.2, RIS[1] - RIS[0], Y.architrave - Y.plinth - 0.2, ROUT, 'stone');
  for (const t of [RIS[0] + 0.17, RIS[1] - 0.17]) S(t, Y.plinth + 0.2, 0.34, Y.architrave - Y.plinth - 0.2, 0.06, 'stone', ROUT);
  quoins(b, F, L0, Y.plinth + 0.2, Y.architrave, {side: -1, long: 0.9, short: 0.62, course: 0.56, d: 0.08, col: 'stone'});
  quoins(b, F, L1, Y.plinth + 0.2, Y.architrave, {side: 1, long: 0.9, short: 0.62, course: 0.56, d: 0.08, col: 'stone'});
  // ---- string courses over the bel-etage and the first floor; sunk panels under the first- and second-floor windows ----
  for (const y of [Y.band1, Y.band2]) S(C, y, W - 0.08, 0.22, 0.24, 'stone');
  for (const t of BAYS) {
    S(t, 7.4, 1.5, 0.55, 0.04, 'stone', outAt(t));
    S(t, 11.55, 1.5, 0.45, 0.04, 'stone', outAt(t));
  }
  // ---- windows: tall sashes of small panes, diminishing upward ----
  for (const t of BAYS) {
    const o = outAt(t), opt = {frame: 'white', surround: 'stone', surW: 0.14, surD: 0.07, out: o, bar: 0.045} as const;
    if (t !== C) sash(b, F, t, Y.bel[0], Y.bel[1], 1.45, {...opt, cols: 3, rows: 7, meeting: 4});
    sash(b, F, t, Y.first[0], Y.first[1], 1.45, t === C ? {...opt, surW: 0.22, surD: 0.1, ears: true, cols: 3, rows: 6, meeting: 3} : {...opt, cols: 3, rows: 6, meeting: 3});
    sash(b, F, t, Y.second[0], Y.second[1], 1.45, {...opt, cols: 3, rows: 4, ears: t === C, sill: t === C ? 'stone' : false});
    if (t !== C) S(t, Y.second[0] - 0.12, 1.75, 0.12, 0.16, 'stone', o);
    if (t !== C) sash(b, F, t, Y.friezeWin[0], Y.friezeWin[1], 0.8, {frame: 'white', cols: 3, rows: 1, sill: false, surround: 'stone', surW: 0.08, surD: 0.05});
  }
  // ---- the sculpted entrance bay ----
  const DOOR_W = 1.65;
  S(C, Y.landing + 0.03, DOOR_W, 3.12, 0.08, 'dark', ROUT); // double door leaves
  for (const s of [-1, 1]) for (const y of [2.55, 3.95]) S(C + s * DOOR_W / 4, y, DOOR_W / 2 - 0.22, 1.15, 0.11, 'dark', ROUT);
  S(C, 5.4, DOOR_W, 0.12, 0.14, 'white', ROUT);
  sash(b, F, C, 5.52, Y.bel[1], DOOR_W, {frame: 'white', cols: 4, rows: 2, sill: false, out: ROUT}); // transom light
  for (const s of [-1, 1]) {
    // door pilasters on pedestals, a scroll console for a capital
    S(C + s * 1.2, Y.landing, 0.5, 4.05, 0.18, 'stone', ROUT);
    S(C + s * 1.2, Y.landing, 0.62, 0.45, 0.24, 'stone', ROUT);
    // scroll console carrying the door hood
    S(C + s * 1.2, 6.0, 0.4, 0.82, 0.2, 'stone', ROUT);
    scrollPlate(b, F, C + s * 1.32, 6.05, 0.24, 0.72, 0.16, -s as -1 | 1, 0.1, 'stone', ROUT + 0.2);
    // hanging trophies flanking the first-floor middle window: a mask-and-ribbon drop from the window head, a second
    // smaller drop under it, on a sunk panel (photo: 8.1-10.8 m)
    S(C + s * 1.2, Y.first[0] + 0.1, 0.46, 2.75, 0.06, 'stone', ROUT);
    dropPlate(b, F, C + s * 1.2, 10.8, 0.5, 1.75, 0.09, 'stone', ROUT + 0.06);
    dropPlate(b, F, C + s * 1.2, 8.95, 0.36, 0.8, 0.08, 'stone', ROUT + 0.06);
  }
  // hood over the door: a cornice on the consoles, a scrolled cartouche over it, under the first-floor window
  S(C, 6.82, 3.1, 0.24, 0.42, 'stone', ROUT);
  cartouche(b, F, C, 7.55, 1.5, 0.75, 'stone', ROUT + 0.05);
  swagPlate(b, F, C - 0.9, C + 0.9, 7.2, 0.18, 0.12, 0.07, 'stone', ROUT + 0.05);
  // the moulded hood over the first-floor middle window
  S(C, Y.first[1] + 0.22, 2.0, 0.2, 0.3, 'stone', ROUT);
  // the second-floor middle window's head: a small cartouche in the frieze
  cartouche(b, F, C, Y.architrave + 0.45, 1.0, 0.62, 'stone', 0.05);
  // ---- entablature: architrave, triglyph frieze with consoles, the crowning cornice ----
  S(C, Y.architrave, W - 0.08, 0.3, 0.14, 'stone');
  const tri = [L0 + 0.42, ...BAYS.slice(0, -1).map((t, i) => (t + BAYS[i + 1]) / 2), L1 - 0.42];
  for (const t of tri) {
    S(t, Y.architrave + 0.3, 0.42, Y.cornice - Y.architrave - 0.3, 0.12, 'stone');
    for (const k of [-0.1, 0.1]) S(t + k, Y.architrave + 0.42, 0.05, Y.cornice - Y.architrave - 0.55, 0.15, 'stone');
    S(t, Y.cornice - 0.35, 0.5, 0.35, 0.3, 'stone'); // console under the corona
  }
  cornice(b, F, L0 + 0.04, L1 - 0.04, Y.cornice, {h: Y.corniceTop - Y.cornice, proj: 0.62, col: 'stone'});
  // ---- the attic: a stone wall behind, balustrades between the end and middle pedestals, urns, and the crest ----
  // Drawn in `sandstone` (the weathered darker attic stone, material-slot-tags.ts herengracht-475), not the front `stone`.
  S(C, Y.cornice - 0.3, W - 0.08, Y.corniceTop - Y.cornice + 0.3, 0.5, 'stone', -0.5); // behind the cornice: front stone
  S(C, Y.corniceTop, W - 0.08, Y.attic - Y.corniceTop, 0.5, 'sandstone', -0.5);
  for (const [t0, t1] of [[L0 + 0.95, RIS[0] - 0.35], [RIS[1] + 0.35, L1 - 0.95]] as const) {
    balustradeRun(b, F, t0, t1, Y.corniceTop, {h: Y.attic - Y.corniceTop, col: 'sandstone', out: -0.05, depth: 0.3, bays: 2, pitch: 0.28});
  }
  for (const t of [L0 + 0.47, L1 - 0.47]) {
    S(t, Y.corniceTop, 0.92, Y.pedestal - Y.corniceTop, 0.42, 'sandstone', -0.1);
    S(t, Y.pedestal, 1.0, 0.12, 0.5, 'sandstone', -0.14);
    urn(b, F, t, Y.pedestal + 0.12, 0.95, 'sandstone', -0.05, true);
  }
  crest(b);
  // wall lanterns beside the stoop
  for (const t of [L0 + 0.45, L1 - 0.45]) {
    put(b, F, new T.BoxGeometry(0.05, 0.05, 0.45).translate(0, 0, 0.22), t, 3.75, 0.08, 'bronze');
    put(b, F, new T.BoxGeometry(0.26, 0.42, 0.26), t, 3.45, 0.6, 'glass');
    put(b, F, new T.ConeGeometry(0.21, 0.2, 4).rotateY(Math.PI / 4), t, 3.76, 0.6, 'bronze');
  }
  // ---- the double stoop ----
  stoop(b, F, {t0: C - 1.6, t1: C + 1.6, top: Y.landing, depth: 1.55, flights: [{t: C - 1.6, dir: -1, n: 7}, {t: C + 1.6, dir: 1, n: 7}], stone: 'stone', rail: 'bronze'});
}

/** The crest on the attic: pedestal, the oval arms cartouche in scrolled leafwork, trophy groups, the top finial. */
function crest(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  const y0 = Y.corniceTop;
  S(C, y0, 4.6, 0.9, 0.5, 'sandstone', -0.1);
  // the crest's outline as one carved slab (photo: a broad pyramid of leafwork, side peaks at 19.8 m, top at 20.8 m)
  poly(b, F, C, y0 + 0.9, [[-2.8, 0], [2.8, 0], [2.6, 0.55], [2.05, 0.75], [1.75, 2.0], [1.35, 2.15], [1.1, 2.75], [0.55, 3.05], [0.3, 3.95], [-0.3, 3.95], [-0.55, 3.05], [-1.1, 2.75], [-1.35, 2.15], [-1.75, 2.0], [-2.05, 0.75], [-2.6, 0.55]], 0.32, 'sandstone', -0.05);
  // relief layer: the arms cartouche and its frame
  cartouche(b, F, C, y0 + 2.0, 1.7, 2.1, 'sandstone', 0.27);
  for (const s of [-1, 1] as const) {
    // C-scrolls rolling out from the cartouche foot, as flat plates
    scrollPlate(b, F, C + s * 0.85, y0 + 1.0, 0.95, 0.9, 0.3, s, 0.12, 'sandstone', 0.27);
    poly(b, F, C + s * 1.9, y0 + 0.9, [[-0.7, 0], [0.7, 0], [0.45, 0.9], [0.1, 1.15], [-0.35, 0.8]].map(([x, y]) => [s * x, y]) as [number, number][], 0.22, 'sandstone', 0.27);
    // side peaks: a trophy of flags and a shield as one shaped plate, and a small urn
    poly(b, F, C + s * 1.45, y0 + 2.1, ([[-0.35, 0], [0.35, 0], [0.42, 0.35], [0.25, 0.55], [0.3, 0.85], [0.05, 0.95], [-0.15, 0.8], [-0.4, 0.6], [-0.3, 0.3]] as [number, number][]).map(([x, y]) => [s * x, y] as [number, number]), 0.12, 'sandstone', 0.27);
    urn(b, F, C + s * 1.45, y0 + 3.0, 0.55, 'sandstone', 0.1);
  }
  // top: a leafwork crown plate and the flame finial
  poly(b, F, C, y0 + 3.35, [[-0.5, 0], [0.5, 0], [0.42, 0.25], [0.22, 0.4], [0.28, 0.6], [0, 0.7], [-0.28, 0.6], [-0.22, 0.4], [-0.42, 0.25]], 0.14, 'sandstone', 0.27);
  urn(b, F, C, y0 + 4.0, 0.9, 'sandstone', 0.0, true);
}

function front473(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  const W = L0;
  S(W / 2, 0, W - 0.1, Y473.plinth, 0.08, 'stone');
  S(W / 2, Y473.plinth - 0.12, W, 0.14, 0.16, 'stone');
  B473.forEach((t, i) => {
    if (i === 0) { S(t, 0, 1.0, 2.1, 0.12, 'dark'); S(t, 2.1, 1.2, 0.14, 0.16, 'stone'); }
    else { S(t, 0.65, 1.1, 1.15, 0.12, 'glass'); for (let k = -1; k <= 1; k++) S(t + k * 0.3, 0.65, 0.035, 1.15, 0.15, 'bronze'); }
    const o = {frame: 'white', sill: 'stone', surround: 'ochre', surW: 0.1, surD: 0.06} as const;
    sash(b, F, t, Y473.bel[0], Y473.bel[1], 1.35, {...o, cols: 2, rows: 6, meeting: 3});
    sash(b, F, t, Y473.first[0], Y473.first[1], 1.35, {...o, cols: 2, rows: 5, meeting: 3});
    sash(b, F, t, Y473.second[0], Y473.second[1], 1.3, {...o, cols: 2, rows: 4, meeting: 2});
  });
  // white entablature: architrave, a frieze of triglyphs with rosettes between, the cornice
  S(W / 2, Y473.frieze - 0.25, W - 0.1, 0.25, 0.08, 'ochre');
  S(W / 2, Y473.frieze, W - 0.1, Y473.cornice - Y473.frieze, 0.05, 'ochre');
  for (let t = 0.6; t < W - 0.4; t += 1.25) {
    S(t, Y473.frieze + 0.08, 0.3, Y473.cornice - Y473.frieze - 0.16, 0.11, 'ochre');
    if (t + 0.62 < W - 0.4) disc(b, F, t + 0.62, (Y473.frieze + Y473.cornice) / 2, 0.2, 0.1, 'ochre', 0.04);
  }
  cornice(b, F, 0.05, W - 0.05, Y473.cornice, {h: Y473.top - Y473.cornice, proj: 0.45, col: 'ochre'});
  // the steep front slope of the roof (mansard) from the cornice to the flat 3DBAG top behind it
  {
    const e = Y473.top, r = 18.45, back = -2.2, [ax, az] = at(0.05, -0.3), [bx, bz] = at(W - 0.05, -0.3), [cx, cz] = at(W - 0.05, back), [dx, dz] = at(0.05, back);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([ax, e, az, bx, e, bz, cx, r, cz, ax, e, az, cx, r, cz, dx, r, dz], 3));
    const n = new T.Vector3(bx - ax, 0, bz - az).cross(new T.Vector3(cx - ax, r - e, cz - az));
    if (n.y < 0) g.setAttribute('position', new T.Float32BufferAttribute([ax, e, az, cx, r, cz, bx, e, bz, ax, e, az, dx, r, dz, cx, r, cz], 3));
    g.computeVertexNormals();
    b.add(g, 'slate' as never);
  }
  // the dormer over the middle bay: a glazed front under a segmental white pediment, cheeks to the roof
  const t = B473[1], back = -0.35, yb = Y473.top + 0.2;
  const [x0, z0] = at(t - 0.8, back), [x1, z1] = at(t + 0.8, back), [x2, z2] = at(t + 0.8, back - 1.6), [x3, z3] = at(t - 0.8, back - 1.6);
  const ring = [[x0, z0], [x1, z1], [x2, z2], [x3, z3]];
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ExtrudeGeometry(shape, {depth: 2.0, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, yb - 0.6, 0);
  b.add(g, 'brick' as never);
  sash(b, F, t, yb + 0.15, yb + 1.25, 0.95, {frame: 'white', cols: 2, rows: 3, sill: false, out: back});
  poly(b, F, t, yb + 1.4, [[-0.95, 0], [0.95, 0], [0.7, 0.32], [0, 0.48], [-0.7, 0.32]], 0.2, 'ochre', back);
}

function chimneys(b: BuildingTools) {
  for (const t of [L0 + 1.55, L1 - 1.55]) {
    const ring = [at(t - 0.4, -1.3), at(t + 0.4, -1.3), at(t + 0.4, -2.3), at(t - 0.4, -2.3)];
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(shape, {depth: 20.6 - 16.5, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, 16.5, 0);
    b.add(g, 'stone' as never);
    const cap = [at(t - 0.5, -1.2), at(t + 0.5, -1.2), at(t + 0.5, -2.4), at(t - 0.5, -2.4)];
    const cs = new T.Shape(cap.map(([x, z]) => new T.Vector2(x, -z)));
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.25, bevelEnabled: false}); cg.rotateX(-Math.PI / 2); cg.translate(0, 20.6, 0);
    b.add(cg, 'stone' as never);
  }
}
