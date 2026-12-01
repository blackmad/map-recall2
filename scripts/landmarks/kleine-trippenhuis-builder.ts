import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, poly, put, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {cornice, dropPlate, oculus, sash, scrollPlate, swagPlate} from './canal-front-kit';
import source from './kleine-trippenhuis-footprints.json';

/**
 * THE KLEINE TRIPPENHUIS, Kloveniersburgwal 26 (BAG pand 0363100012171633, rijksmonument 3026): "Pand met zeer smalle
 * zandstenen lisenengevel onder gebeeldhouwde gebogen beëindiging (1696)". The famously narrow front (2.4 m on the BAG
 * line) facing the Trippenhuis across the canal: two pilaster strips (lisenen) from the shop entablature to a ledge,
 * acanthus drops for capitals, between them two tall sash windows of small panes; over the ledge a round arch with the
 * year 1696 framing an oculus with radial bars over a carved garland, two crouching sphinxes on the shoulders and a
 * sculpted group on the crown. Carving is drawn as shaped low-relief plates (canal-front-kit scrollPlate / swagPlate /
 * dropPlate), not clusters of ellipsoids. Painted white; a shop front below.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json); the pand runs back behind its neighbours under a ridge at right angles
 * to the canal (11.95 m at the front, 12.1 m behind). The crown is drawn in front of the shell's gable, which it hides.
 *
 * Read from the Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the BAG front (artifacts/famous-houses/
 * kleine-trippenhuis/): TMX7316010203-002973_pano_0000_000115 (2023-02-20, across the canal, 50 px/m: h = (900 - y) / 50
 * - 0.5 above the pavement) for heights; TMX7316010203-002987_pano_0001_000081 (2023-03-06, near) for the crown's
 * sculpture. Symmetric about the centre.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FR = ringFrame(src.facadeRing, 5);
const F: Frame = FR.f;

export const W = FR.len, C = W / 2;
export const Y = {shop: 3.1, shopTop: 3.4, win1: [4.06, 6.1], win2: [6.9, 8.6], cap: 9.4, ledge: 10.4, ledgeTop: 10.62, crown: 11.45};
const LW = 0.34; // pilaster strip width
const LD = 0.1;

const along = (x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];
const depth = (x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];

export function buildKleineTrippenhuis(_w: number, _d: number, b: BuildingTools) {
  // the 3DBAG front gable (eaves 9.4-9.7 m, apex 11.95 m) stays: it lies wholly behind the crown's arch and plate
  const capped = src.surfaces;
  const toLine = (p: number[]) => { const o = depth(p[0], p[2]); return Math.abs(o) < 0.3 && along(p[0], p[2]) > -0.3 && along(p[0], p[2]) < W + 0.3 ? [p[0] - F.n[0] * o, p[1], p[2] - F.n[1] * o] : p; };
  const flat = capped.map(s => ({...s, rings: s.rings.map(r => r.map(toLine))}));
  const onFront = (s: Surface) => {
    const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    return depth(cx, cz) > -0.5 && along(cx, cz) > -0.2 && along(cx, cz) < W + 0.2;
  };
  addShell(b, {...src, surfaces: flat} as never, {
    wall: 'brick', roof: 'slate',
    wallFor: s => (onFront(s) ? 'stone' : 'brick'),
    roofFor: s => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.15 ? 'concrete' : 'slate'; },
  });
  const sink0 = getSink();
  setSink(0.05, false);
  front(b);
  crown(b);
  setSink(sink0);
}

function front(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  // ---- the shop front: white piers, a glazed window on the left, the shop door on the right, a fascia over ----
  for (const t of [0.18, W - 0.18]) S(t, 0, 0.24, Y.shop, 0.12, 'stone');
  S(0.95, 0, 1.3, 0.55, 0.08, 'stone'); // stall riser
  S(0.95, 0.55, 1.3, Y.shop - 0.85, 0.06, 'glass');
  S(0.95, Y.shop - 0.3, 1.3, 0.06, 0.1, 'stone');
  S(1.6, 0.55, 0.08, Y.shop - 0.55, 0.11, 'stone');
  S(1.97, 0.02, 0.66, Y.shop - 0.32, 0.06, 'dark'); // shop door
  S(1.97, Y.shop - 0.3, 0.66, 0.26, 0.06, 'glass');
  S(C, Y.shop, W - 0.04, Y.shopTop - Y.shop, 0.2, 'stone'); // fascia / entablature
  S(C, Y.shopTop, W + 0.02, 0.1, 0.3, 'stone');
  // ---- the pilaster strips (lisenen) with acanthus drops for capitals ----
  for (const t of [LW / 2 + 0.07, W - LW / 2 - 0.07]) {
    S(t, Y.shopTop + 0.1, LW, Y.ledge - Y.shopTop - 0.1, LD, 'stone');
    // the acanthus drop hanging from the pilaster head, as a carved plate with a raised inner leaf
    dropPlate(b, F, t, Y.ledge - 0.02, 0.3, 1.0, 0.09, 'stone', LD);
  }
  // ---- the two windows: sashes of small panes, a moulded lintel over each ----
  const o = {frame: 'white', sill: 'stone', surround: 'stone', surW: 0.08, surD: 0.07, bar: 0.045} as const;
  sash(b, F, C, Y.win1[0], Y.win1[1], 1.18, {...o, cols: 4, rows: 6, meeting: 3});
  sash(b, F, C, Y.win2[0], Y.win2[1], 1.18, {...o, cols: 4, rows: 5, meeting: 3});
  for (const y of [Y.win1[1] + 0.08, Y.win2[1] + 0.08]) S(C, y, 1.5, 0.16, 0.16, 'stone');
  // the painted front continues square up to the ledge (the 3DBAG gable drops to 9.4 m at the party walls)
  S(C, 9.2, W - 0.06, Y.ledge - 9.2, 0.03, 'stone');
  // ---- the ledge: the entablature block the crown stands on, broken forward over the pilasters ----
  S(C, Y.ledge, W - 0.04, Y.ledgeTop - Y.ledge, 0.18, 'stone');
  for (const t of [LW / 2 + 0.07, W - LW / 2 - 0.07]) cornice(b, F, t - LW / 2 - 0.04, t + LW / 2 + 0.04, Y.ledge - 0.05, {h: 0.27, proj: 0.3, col: 'stone'});
}

/** The curved crown: the arch with the year, the oculus, the garland, the sphinxes, the crowning group. */
function crown(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  const R = 0.88;
  // the niche plate filling the arch, standing on the ledge
  const plate = new T.Shape(); plate.absarc(0, 0, R, 0, Math.PI, false); plate.lineTo(R, 0);
  put(b, F, new T.ExtrudeGeometry(plate, {depth: 0.16, bevelEnabled: false, curveSegments: 14}), C, Y.ledgeTop, -0.05, 'stone');
  // the arch moulding round it, with the year in the keystone field
  const ring = new T.Shape(); ring.absarc(0, 0, R + 0.12, 0, Math.PI, false); ring.lineTo(-R + 0.12, 0); ring.absarc(0, 0, R - 0.12, Math.PI, 0, true); ring.lineTo(R + 0.12, 0);
  put(b, F, new T.ExtrudeGeometry(ring, {depth: 0.24, bevelEnabled: false, curveSegments: 14}), C, Y.ledgeTop, 0, 'stone');
  S(C, Y.ledgeTop + R - 0.08, 0.5, 0.12, 0.27, 'stone'); // year tablet ("1696"; lettering not drawn)
  // the round recess with the oculus, under the arch in the wall plane
  const rec = new T.Shape(); rec.absarc(0, 0, 0.55, 0, Math.PI * 2, false);
  const hole = new T.Path(); hole.absarc(0, 0, 0.44, 0, Math.PI * 2, true); rec.holes.push(hole);
  put(b, F, new T.ExtrudeGeometry(rec, {depth: 0.1, bevelEnabled: false, curveSegments: 14}), C, 10.1, 0, 'stone');
  oculus(b, F, C, 10.1, 0.28, {ring: 'stone', frame: 'white', out: 0.02, spokes: 8});
  // the garland hanging under the oculus, with its ribbon ends
  swagPlate(b, F, C - 0.78, C + 0.78, 9.8, 0.22, 0.13, 0.08, 'stone', 0.04);
  // the shoulders: the crouching sphinxes read from the street as claw scrolls rising from the ledge ends to the arch;
  // drawn as S-scroll plates with the paw block they rest on
  for (const s of [1, -1] as const) {
    const t = s > 0 ? 0.04 : W - 0.04;
    S(t + s * 0.17, Y.ledgeTop, 0.34, 0.16, 0.36, 'stone', -0.1);
    scrollPlate(b, F, t + s * 0.1, Y.ledgeTop + 0.16, 0.36, 0.78, 0.24, s, 0.22, 'stone', -0.02);
  }
  // the crowning group over the arch: one shaped silhouette (two seated figures about a shield) with a raised inner plate
  const top = Y.ledgeTop + R + 0.1;
  poly(b, F, C, top, [[-0.55, 0], [0.55, 0], [0.5, 0.18], [0.3, 0.26], [0.24, 0.42], [0.08, 0.46], [0, 0.55], [-0.08, 0.46], [-0.24, 0.42], [-0.3, 0.26], [-0.5, 0.18]], 0.3, 'stone', -0.12);
  poly(b, F, C, top + 0.08, [[-0.22, 0], [0.22, 0], [0.18, 0.25], [0, 0.32], [-0.18, 0.25]], 0.08, 'stone', 0.17);
}
