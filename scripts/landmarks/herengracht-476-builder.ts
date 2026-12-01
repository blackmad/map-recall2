import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, poly, put, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {balustradeRun, cornice, festoon, lumps, pilaster, sash, stoop, urn} from './canal-front-kit';
import source from './herengracht-476-footprints.json';

/**
 * HERENGRACHT 476, the Gouden Bocht (BAG pand 0363100012167903, rijksmonument 1866): "Dubbel huis met gevel waarin
 * doorgaande Korinthische pilasters (1670); op de lijst gebeeldhouwde attiek (XVIIIb)". A sandstone front of five bays
 * between six giant Corinthian pilasters that run from the stoop landing to the entablature; the window bays are brick
 * panels with carved festoons between the storeys; a full entablature and cornice; over it the sculpted attic of the late
 * eighteenth century, relief panels and balustrade bays between pedestals, two urns and an eagle on the middle pedestal.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts): flat roofs at 15.7-16.7 m with a small dome
 * to 19.7 m, which the photo shows behind the attic. The front wall is cut at the attic coping, 15.24 m.
 *
 * Read from the Gemeente Amsterdam panorama b_20241203_0939_Track01_Sphere_00152 (2024-12-03, CC BY 4.0), rectified
 * onto the BAG front from across the canal at 50 px/m with 5 m of neighbour each side (artifacts/famous-houses/
 * herengracht-476/front/): t = x / 50 - 5 from the 474 / 476 party line, h = (1100 - y) / 50 - 0.36 above the pavement.
 * The 2023-02-27 view (sunlit) confirmed colours. Pilasters and bays are made symmetric about the centre (measured
 * offsets within 0.25 m).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FR = ringFrame(src.facadeRing, 1);
const F: Frame = FR.f;

export const W = FR.len, C = W / 2;
/** Pilaster centres, window-bay centres (the middle bay is the door). */
export const PIL = [-7.05, -4.2, -1.15, 1.15, 4.2, 7.05].map(k => C + k);
export const BAYS = [-5.65, -2.75, 0, 2.75, 5.65].map(k => C + k);
export const Y = {
  landing: 2.64, cellar: [0.84, 1.84], bel: [2.85, 6.6], festoon: 7.95, first: [8.3, 11.0],
  capital: 11.24, frieze: 11.6, cornice: 12.4, corniceTop: 13.24, attic: 15.24,
};
const PW = 0.62, PD = 0.16; // pilaster width and depth
const PANEL = 0.04; // brick bay panels stand 4 cm proud of the stone ashlar

const along = (x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];
const depth = (x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];
const at = (t: number, d: number): [number, number] => [F.origin[0] + F.tangent[0] * t + F.n[0] * d, F.origin[1] + F.tangent[1] * t + F.n[1] * d];

export function buildHerengracht476(_w: number, _d: number, b: BuildingTools) {
  // shell: the front stops at the attic coping within 1.2 m of the front; behind it, nothing of the 3DBAG roof (its dome
  // reached 19.7 m 8 m back and drew as a brick wedge over the balustrade from the opposite quay, 2026-12-01 in-game
  // frame) rises above 16.2 m within 15 m of the front: from the far quay only statues and urns show against the sky.
  const capped = reshapeShell(src.surfaces, {compress: [
    {inside: (x, z) => depth(x, z) > -1.2, y0: Y.attic, s: 0},
    {inside: (x, z) => depth(x, z) > -15, y0: 16.2, s: 0},
  ]});
  const toLine = (p: number[]) => { const o = depth(p[0], p[2]); return Math.abs(o) < 0.3 ? [p[0] - F.n[0] * o, p[1], p[2] - F.n[1] * o] : p; };
  const flat = capped.map(s => ({...s, rings: s.rings.map(r => r.map(toLine))}));
  const onFront = (s: Surface) => {
    const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    return depth(cx, cz) > -0.6;
  };
  addShell(b, {...src, surfaces: flat} as never, {
    wall: 'brick', roof: 'slate',
    wallFor: s => (onFront(s) ? 'stone' : 'brick'),
    roofFor: s => { const ys = s.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.15 ? 'concrete' : 'slate'; },
  });
  const sink0 = getSink();
  setSink(0.05, false);
  front(b);
  attic(b);
  chimneys(b);
  setSink(sink0);
}

function front(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  // ---- souterrain: stone base, cellar windows in the outer bays, the landing course ----
  S(C, 0, W - 0.08, Y.landing - 0.2, 0.06, 'stone');
  S(C, Y.landing - 0.2, W - 0.08, 0.2, 0.18, 'stone');
  for (const t of [BAYS[0], BAYS[4]]) {
    S(t, Y.cellar[0], 1.3, Y.cellar[1] - Y.cellar[0], 0.12, 'glass');
    for (let k = -2; k <= 2; k++) S(t + k * 0.24, Y.cellar[0], 0.035, Y.cellar[1] - Y.cellar[0], 0.16, 'bronze');
    S(t, Y.cellar[1], 1.5, 0.12, 0.16, 'stone');
  }
  S(C, 0.1, 1.0, 1.9, 0.11, 'dark'); // cellar door under the landing
  // ---- the brick bay panels between the pilasters, with their carved festoons between the storeys ----
  for (let i = 0; i < 5; i++) {
    const t0 = PIL[i] + PW / 2 + 0.04, t1 = PIL[i + 1] - PW / 2 - 0.04, t = (t0 + t1) / 2, w = t1 - t0;
    S(t, Y.landing, w, Y.capital - Y.landing - 0.05, PANEL, 'brick');
    if (i === 2) continue;
    festoon(b, F, t - 0.75, t + 0.75, Y.festoon + 0.2, 0.28, 'stone', PANEL, 7);
    lumps(b, F, t, Y.festoon + 0.18, PANEL, [[0, 0, 0.13, 1.3, 1, 0.5]], 'stone'); // the bow the swag hangs from
  }
  // ---- the giant Corinthian order ----
  for (const t of PIL) pilaster(b, F, t, Y.landing, Y.capital, {w: PW, d: PD, col: 'stone', cap: 'corinthian'});
  // ---- windows: tall sashes in white frames, the bel-etage taller ----
  const win = {frame: 'white', sill: 'stone', out: PANEL, surround: 'white', surW: 0.09, surD: 0.13} as const;
  BAYS.forEach((t, i) => {
    if (i !== 2) sash(b, F, t, Y.bel[0], Y.bel[1], 1.45, {...win, cols: 2, rows: 4, meeting: 2, bar: 0.04});
    sash(b, F, t, Y.first[0], Y.first[1], i === 2 ? 1.3 : 1.45, {...win, cols: 2, rows: 3, meeting: 2, bar: 0.04});
  });
  // ---- the door: round-headed fanlight in a white moulded surround with a keystone ----
  const DW = 1.05, spring = 5.6, r = DW / 2;
  S(C, Y.landing + 0.03, DW, 4.75 - Y.landing - 0.03, 0.1, 'dark', PANEL);
  for (const y of [2.9, 3.85]) S(C, y, DW - 0.25, 0.75, 0.13, 'dark', PANEL);
  S(C, 4.75, DW + 0.1, 0.12, 0.14, 'white', PANEL); // transom
  S(C, 4.87, DW, spring - 4.87, 0.06, 'glass', PANEL);
  const fan = new T.Shape(); fan.absarc(0, 0, r, 0, Math.PI, false); fan.lineTo(r, 0);
  put(b, F, new T.ExtrudeGeometry(fan, {depth: 0.06, bevelEnabled: false, curveSegments: 10}), C, spring, PANEL, 'glass');
  for (let k = 1; k < 5; k++) put(b, F, new T.BoxGeometry(r, 0.035, 0.04).translate(r / 2, 0, 0.08).rotateZ(Math.PI * k / 5), C, spring, PANEL, 'white');
  const arch = new T.Shape(); arch.absarc(0, 0, r + 0.16, 0, Math.PI, false); arch.lineTo(-r, 0); arch.absarc(0, 0, r, Math.PI, 0, true); arch.lineTo(r + 0.16, 0);
  put(b, F, new T.ExtrudeGeometry(arch, {depth: 0.12, bevelEnabled: false, curveSegments: 10}), C, spring, PANEL, 'white');
  for (const s of [-1, 1]) S(C + s * (r + 0.08), Y.landing, 0.16, spring - Y.landing, 0.12, 'white', PANEL);
  poly(b, F, C, spring + r - 0.05, [[-0.14, 0], [0.14, 0], [0.2, 0.36], [-0.2, 0.36]], 0.18, 'white', PANEL); // keystone
  // ---- the stoop: a landing on the door, two flights down to the sides along the front ----
  stoop(b, F, {t0: C - 1.0, t1: C + 1.0, top: Y.landing, depth: 1.6, flights: [{t: C - 1.0, dir: -1, n: 8}, {t: C + 1.0, dir: 1, n: 8}], stone: 'stone', rail: 'bronze'});
  // lantern on the landing railing
  put(b, F, new T.CylinderGeometry(0.04, 0.05, 1.5, 6), C - 0.95, Y.landing + 0.75, 1.5, 'bronze');
  put(b, F, new T.BoxGeometry(0.28, 0.4, 0.28), C - 0.95, Y.landing + 1.7, 1.5, 'glass');
  put(b, F, new T.ConeGeometry(0.22, 0.2, 4).rotateY(Math.PI / 4), C - 0.95, Y.landing + 2.0, 1.5, 'bronze');
  // ---- entablature: architrave, plain frieze, the crowning cornice on a dentil bed ----
  S(C, Y.capital, W - 0.08, Y.frieze - Y.capital, PD + 0.06, 'stone');
  S(C, Y.frieze, W - 0.08, Y.cornice - Y.frieze, PD - 0.02, 'stone');
  for (let t = 0.35; t < W - 0.3; t += 0.3) S(t, Y.cornice - 0.14, 0.13, 0.14, PD + 0.16, 'stone');
  cornice(b, F, 0.04, W - 0.04, Y.cornice, {h: Y.corniceTop - Y.cornice, proj: 0.7, col: 'stone'});
}

/** The late-18th-century attic: pedestals over the pilasters, relief panels, balustrade bays, urns, the eagle. Drawn in
 * `sandstone`, the darker weathered attic stone of the photos (material-slot-tags.ts herengracht-476). */
function attic(b: BuildingTools) {
  const S = (t: number, y: number, w: number, h: number, d: number, c: string, out = 0) => slab(b, F, t, y, w, h, d, c, out);
  const y0 = Y.corniceTop, y1 = Y.attic;
  S(C, y0, W - 0.08, 0.2, 0.12, 'sandstone'); // plinth course
  for (const t of PIL) S(t, y0, PW + 0.1, y1 - y0, 0.16, 'sandstone');
  for (let i = 0; i < 5; i++) {
    const t0 = PIL[i] + PW / 2 + 0.05, t1 = PIL[i + 1] - PW / 2 - 0.05, t = (t0 + t1) / 2;
    if (i === 1 || i === 3) {
      balustradeRun(b, F, t0, t1, y0 + 0.2, {h: 1.25, col: 'sandstone', out: 0.0, depth: 0.2, pitch: 0.28});
      continue;
    }
    // carved relief panel: a sunk frame with reclining figures / trophies drawn as low masses
    S(t, y0 + 0.35, t1 - t0 - 0.2, 1.3, 0.05, 'sandstone');
    const k = (t1 - t0) / 2 - 0.35;
    lumps(b, F, t, y0 + 0.95, 0.05, [[-k * 0.55, 0, 0.32, 1.9, 0.8, 0.35], [k * 0.55, 0, 0.32, 1.9, 0.8, 0.35], [0, 0.12, 0.3, 1.1, 1.3, 0.4]], 'sandstone', 7);
  }
  S(C, y1 - 0.18, W - 0.08, 0.18, 0.22, 'sandstone'); // coping
  // the middle pedestal and its eagle
  S(C, y1, 1.2, 0.75, 0.6, 'sandstone', -0.2);
  S(C, y1 + 0.75, 1.3, 0.1, 0.68, 'sandstone', -0.24);
  const ey = y1 + 0.85;
  lumps(b, F, C, ey, -0.05, [[0, 0.35, 0.2, 1, 1.6, 1], [0, 0.85, 0.12, 1, 1.1, 1.2]], 'dark', 7); // body and head
  for (const s of [-1, 1]) poly(b, F, C + s * 0.15, ey + 0.35, ([[0, 0], [0.55, 0.2], [0.65, 0.75], [0.45, 0.6], [0.3, 0.75], [0.12, 0.55]] as [number, number][]).map(([x, y]) => [s * x, y] as [number, number]), 0.06, 'dark', 0.1);
  // urns on the pedestals over the second and fifth pilasters
  for (const t of [PIL[1], PIL[4]]) urn(b, F, t, y1, 0.9, 'sandstone', -0.05, true);
}

function chimneys(b: BuildingTools) {
  for (const t of [1.2, W - 1.0]) {
    const ring = [at(t - 0.35, -1.1), at(t + 0.35, -1.1), at(t + 0.35, -1.9), at(t - 0.35, -1.9)];
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(shape, {depth: 20.0 - 15.0, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, 15.0, 0);
    b.add(g, 'brick' as never);
    const cap = [at(t - 0.43, -1.02), at(t + 0.43, -1.02), at(t + 0.43, -1.98), at(t - 0.43, -1.98)];
    const cs = new T.Shape(cap.map(([x, z]) => new T.Vector2(x, -z)));
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.2, bevelEnabled: false}); cg.rotateX(-Math.PI / 2); cg.translate(0, 20.0, 0);
    b.add(cg, 'brick' as never);
  }
}
