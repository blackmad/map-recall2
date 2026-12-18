import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, setSink, getSink, slab, type Frame} from './nearbar-kit';
import {arcPts, signText} from './wallen-more-kit';
import source from './food-center-gate-footprints.json';

/**
 * FOOD CENTER AMSTERDAM entrance gate, Jan van Galenstraat (feedback c2836fde "isn't there supposed to be a gate/arch here
 * entering the food centre?"; the game drew only the gatehouse pand 0363100012083882 as a small brown box). The gate is no BAG
 * pand: a 40 m brick portal beam on square brick piers across the market entrance, a white band on its street face lettered
 * GROOTHANDELSMARKT IN VERS EN DIVERS, a big white half-disc sign on top lettered FOOD CENTER AMSTERDAM, and under the beam a
 * flat canopy (white fascia, grey slatted soffit) on navy steel columns over the lanes, the barriers and the cream prefab
 * gatehouse (the BAG pand, drawn here and suppressed in the tiles).
 *
 * Plan (scripts/landmarks/food-center-gate-footprints.json): the beam line was triangulated from two world-aligned 2025
 * Gemeente Amsterdam panoramas, recording_2025-06-18_10-57-50_00970 and recording_2025-06-17_11-17-15_01601 (CC BY 4.0;
 * scripts/landmarks/pano-look.ts, north-centred, 90 deg): the sign's centre, the west end and the middle piers on both, the east
 * end on the first; bearing 80.2 deg, piers at s -16.9 / -6.2 / +6.6 / +22.3 from the sign's centre. The gatehouse's BAG ring
 * fixed the depth (its south face stands in line with the middle piers, as in both views): the triangulated line moved 2.0 m
 * south onto it, and the portal's centre line a further 1.25 m south (R0). Heights scaled at 17 px/m on the beam (camera 2.9 m over the gate ground from the pier and gatehouse feet):
 * canopy 5.4-5.95 m, beam 5.95-8.07 m, white band 6.43-7.72 m, half-disc radius 5.2 m (top 13.2 m). Detail and colour from the
 * 2022 close views TMX7316010203-002552_pano_0002_000973 and _000000 (white-balanced on the white fascia).
 * INFERRED: the canopy's depth north of the beam (12 m, past the gatehouse's north end in the 2022 view from inside) and the
 * column grid (navy columns at the lane islands as seen beside the gatehouse; the rest repeated).
 * The coloured triangles on the half-disc are plain flat triangles placed by eye (2026-12-18). Not drawn: the food photographs at the ends of the white band
 * (temporary advertising: plain white), the flags, barriers and bollards.
 */
type Src = {frame: {origin: [number, number]; tangent: [number, number]; n: [number, number]}; boothRing: number[][]};
const src = source as unknown as Src;
const BEAM: [number, number] = [-17.4, 22.8];
const PIERS = [-16.85, -6.24, 6.58, 22.25];
const CANOPY_R = 12;
/** The portal's centre line stands 1.25 m south of the frame origin (the gatehouse's south tip): in the 2025 front view the gatehouse front and the pier feet stand at about one depth; 1.25 m keeps the beam's back face clear of the gatehouse glass (openings audit host reach 0.8 m) within the triangulation's +-1 m. */
const R0 = 1.25;
const COLUMN_S = [-11.6, -2.6, 2.9, 11.6, 17.2];

export function buildFoodCenterGate(_w: number, _d: number, b: BuildingTools) {
  // f: origin on the beam line under the sign's centre, tangent along the beam (east-north-east), n towards the street (south)
  const f: Frame = src.frame;
  const sink0 = getSink();
  setSink(0);
  portal(b, f);
  sign(b, f);
  canopy(b, f);
  booth(b);
  setSink(sink0);
}

/** Brick piers (1.1 m square) from the ground to the beam, the brick beam 5.95-8.07 m, 1.0 m deep. */
function portal(b: BuildingTools, f: Frame) {
  for (const s of PIERS) slab(b, f, s, 0, 1.1, 5.95, 1.1, 'brick', R0 - 0.55);
  const len = BEAM[1] - BEAM[0], mid = (BEAM[0] + BEAM[1]) / 2;
  slab(b, f, mid, 5.95, len, 2.12, 1.0, 'brick', R0 - 0.5);
  // white lettered band on the street face, 10 cm proud
  slab(b, f, -0.2, 6.43, 18.6, 1.29, 0.1, 'stone', R0 + 0.5);
  signText(b, f, 'GROOTHANDELSMARKT IN VERS EN DIVERS', -0.2, 6.83, R0 + 0.6, {width: 14.5, height: 0.5, d: 0.05, colour: 'blue'});
}

/** The white half-disc sign on the beam (radius 5.2 m, 0.5 m thick) with FOOD CENTER AMSTERDAM in navy capitals along its foot. */
function sign(b: BuildingTools, f: Frame) {
  poly(b, f, 0, 8.15, arcPts(0, 0, 5.2, 0, Math.PI, 28), 0.5, 'stone', R0 - 0.25);
  // a white foot strip, then the lettering on the south face
  slab(b, f, 0, 8.07, 10.6, 0.08, 0.5, 'stone', R0 - 0.25);
  signText(b, f, 'FOOD CENTER AMSTERDAM', 0, 8.3, R0 + 0.25, {width: 8.6, height: 0.62, d: 0.06, colour: 'blue'});
  // the ring of coloured triangles over the lettering (David 2026-12-18, photo of the gate): green at the feet, orange and
  // teal over the top, the two middle ones pointing down; plain flat triangles placed by eye, not the logo artwork
  for (const [u, v, a, c] of TRIANGLES) {
    const r = 0.85, pts = [0, 1, 2].map(k => [u * 5.2 + r * Math.cos(a + (k * 2 * Math.PI) / 3), v * 5.2 + r * Math.sin(a + (k * 2 * Math.PI) / 3)] as [number, number]);
    poly(b, f, 0, 8.15, pts, 0.04, c, R0 + 0.25);
  }
}
/** Triangles on the half-disc: centre (u, v) in disc radii, apex angle (rad, 0 = along the beam), palette name. */
const UP = Math.PI / 2, DOWN = -Math.PI / 2;
const TRIANGLES: [number, number, number, string][] = [
  [-0.7, 0.3, UP + 0.35, 'green'], [0.7, 0.3, UP - 0.35, 'green'],
  [-0.5, 0.55, DOWN + 0.3, 'red'], [0.5, 0.55, DOWN - 0.3, 'red'],
  [-0.36, 0.76, DOWN + 0.9, 'copper'], [0.36, 0.76, DOWN - 0.9, 'copper'],
  [0, 0.68, UP, 'red'],
];

/** The flat canopy 5.4-5.95 m north of the beam: grey slatted soffit, white fascia on the open sides, navy columns with braces. */
function canopy(b: BuildingTools, f: Frame) {
  const s0 = PIERS[0] + 0.55, s1 = PIERS[3] - 0.55, mid = (s0 + s1) / 2, len = s1 - s0;
  // its south edge runs 0.4 m in under the beam so the two share a face
  slab(b, f, mid, 5.4, len, 0.55, CANOPY_R + R0 - 0.1, 'slate', -CANOPY_R);
  // white fascia: north edge and the two ends
  slab(b, f, mid, 5.38, len + 0.1, 0.5, 0.08, 'stone', -CANOPY_R - 0.08);
  for (const s of [s0, s1]) slab(b, f, s, 5.38, 0.08, 0.5, CANOPY_R + R0 - 0.5, 'stone', -CANOPY_R);
  slab(b, f, mid, 5.3, len, 0.1, 0.12, 'stone', R0 - 0.62);
  // soffit slats (thin dark strips across the underside)
  for (let r = 1.2; r < CANOPY_R - 0.4; r += 0.9) slab(b, f, mid, 5.34, len - 0.2, 0.06, 0.08, 'dark', -r);
  for (const s of COLUMN_S) for (const r of [2.2, CANOPY_R - 1]) {
    slab(b, f, s, 0, 0.2, 5.4, 0.2, 'blue', -r - 0.1);
    brace(b, f, s, r);
  }
}

/** A navy diagonal brace from a column (at 3.6 m) up to the canopy soffit 1.4 m along the beam. */
function brace(b: BuildingTools, f: Frame, s: number, r: number) {
  const L = Math.hypot(1.4, 1.7), a = Math.atan2(1.7, 1.4);
  const g = new T.BoxGeometry(L, 0.12, 0.12).rotateZ(a).translate(0.7, 0.85, 0);
  // into world: x along tangent, z along -n * r
  const m = new T.Matrix4().makeBasis(new T.Vector3(f.tangent[0], 0, f.tangent[1]), new T.Vector3(0, 1, 0), new T.Vector3(f.n[0], 0, f.n[1]));
  g.applyMatrix4(m);
  g.translate(f.origin[0] + f.tangent[0] * (s + 0.1) - f.n[0] * r, 3.6, f.origin[1] + f.tangent[1] * (s + 0.1) - f.n[1] * r);
  b.add(g, 'blue' as never);
}

/**
 * The gatehouse (BAG 0363100012083882, 32 m2): cream prefab panels on its BAG ring to 3.3 m, a glazed band 1.1-2.4 m on every
 * face, a dark roof edge and the air-conditioning box on top.
 */
function booth(b: BuildingTools) {
  const ring = src.boothRing;
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
  const body = new T.ExtrudeGeometry(shape, {depth: 3.3, bevelEnabled: false}).rotateX(-Math.PI / 2);
  b.add(body, 'ochre' as never);
  const roof = new T.ExtrudeGeometry(shape, {depth: 0.12, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, 3.3, 0);
  b.add(roof, 'dark' as never);
  // glazed band on each face: a frame per edge whose n points out of the ring
  const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.8) continue;
    const t: [number, number] = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    let n: [number, number] = [-t[1], t[0]];
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if ((mx - cx) * n[0] + (mz - cz) * n[1] < 0) n = [t[1], -t[0]];
    const fr: Frame = {origin: a as [number, number], tangent: t, n};
    // tangent sign does not matter for centred slabs
    // the glass stays under a third of its face (the openings audit only hosts a pane on a wall three times its size)
    slab(b, fr, len / 2, 1.1, len - 0.5, 1.3, 0.05, 'glass');
    for (let k = 1; k < Math.round(len / 1.1); k++) slab(b, fr, (len * k) / Math.round(len / 1.1), 1.1, 0.06, 1.3, 0.09, 'ochre');
  }
  // air-conditioning box on the roof
  const ac = new T.BoxGeometry(0.9, 0.55, 0.7).translate(cx, 3.42 + 0.275, cz);
  b.add(ac, 'concrete' as never);
}
