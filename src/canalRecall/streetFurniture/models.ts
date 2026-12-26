/**
 * Street-furniture models (lane #170, 2026-11-01): flat-shaded procedural meshes, one per kind, measured from
 * Gemeente Amsterdam panoramas (scripts/street-furniture/measure.ts; crops in staging/street-furniture/measure-*.jpg).
 * Every model is non-indexed triangles with per-vertex colours from look/palette.ts STREET_FURNITURE_TONES, so every
 * kind shares one material (vertex colours) and the ride draws one instanced mesh per kind.
 *
 * Local frame: metres, +x along the kerb, +y the object's front (the container's insert, the abri's open side, the
 * lamp's arm), +z up, origin on the ground at the registered point. The magenta SLOT colour marks faces the ride paints
 * with the instance colour (the container's fraction lid, the column's poster): `isSlot` / the shader in
 * street-furniture-source.js.
 *
 * Measurements (panorama, distance; heights calibrated against the rig's implied camera height 2.0-2.5 m):
 *   container column (#212 re-measure 2026-11-05, heights normalised to a 2.20 m camera from each crop's implied
 *     camera height; staging/street-furniture/container-measurements.md): body 1.19 m (1.22 rest 102570 pano
 *     recording_2025-06-18_08-56-14_01425 6.74 m; 1.17 papier 57671 recording_2025-07-31_07-49-05_00984 7.96 m; 1.16
 *     papier 121395 recording_2025-06-18_08-56-14_00581 6.46 m; 1.19 glas 191647 recording_2025-06-16_06-42-40_00170
 *     6.03 m), front 0.63 m (0.61 / 0.67 / back 0.66 215814 recording_2025-06-16_06-42-40_01252 6.16 m / back 0.55),
 *     2026-11-07 correction: those "front" reads are the flat panel between the angled corner strips (0.50 m); the
 *     whole width is 0.86 m and the depth 0.80 m (width/height 0.72-0.78, side view 0.69; staging/street-furniture/
 *     faceon-*: papier 72443, glas 262754, rest 131173, rest 78788 side-on; the user's two photos). Plain front 0.55 m
 *     to the drum, drum 0.44 m, front chamfer from 0.80 m, lip 0.07 m, fraction band 0.15 m (57671 papier), back chamfer 0.16-0.21 m (191647,
 *     215814), lift mushroom 0.24-0.45 m (four reads; 0.35 m), floor plate 1.56 m edge (102570 ground plane);
 *   canal lantern 4.09 m to the finial, lantern 0.70 x 0.45 m, its bottom at 3.16 m, shaft 0.11 m (332362);
 *   hooked pole 7.6 m to the curl (residential, Pijp 3976ec), arm reach 1.0 m, bowl 0.36 m;
 *   abri 2.47 m high, 4.11 m long (two bays), ad panel 1.27 x 1.78 m (1a551a; the JCDecaux mupi is 1.20 x 1.76);
 *   litter bin by that abri 1.11 x 0.57 m;
 *   reclamezuil 4.6-4.8 m to the finial, body 1.9-2.0 m across (6f6d95, 36dae2; cornice band 0.87 m with the roof).
 * Priors (no measurement): abri depth 1.4 m; bike hoop 0.75 x 0.70 m, five hoops 0.9 m apart per BGT rack point;
 * container column 0.15 m behind the plate centre, chamfer run 0.30 m (side-view slope ~50 deg).
 */
import { STREET_FURNITURE_TONES as T, hexToRgb } from '../look/palette.js';

export type FurnitureModelId = 'container' | 'container-rest' | 'container-bg' | 'container-glas' | 'container-papier' | 'lamp-lantern' | 'lamp-pole' | 'bin' | 'bike-rack' | 'abri' | 'ad-column' | 'urinal-krul';
export const FURNITURE_MODEL_IDS: readonly FurnitureModelId[] = ['container', 'container-rest', 'container-bg', 'container-glas', 'container-papier', 'lamp-lantern', 'lamp-pole', 'bin', 'bike-rack', 'abri', 'ad-column', 'urinal-krul'];
/** Per-model triangle cap (the brief's budget). */
export const FURNITURE_TRI_CAP = 160;
/**
 * Raised caps, with the measured reason. The krul (2026-11-12, user: "can you model this as curves?"): its shell is one
 * bent sheet and at 160 triangles it read as a faceted box at gallery size. 48 segments along the spiral (7 deg on the
 * loop) keep the silhouette round from 2 m; 38 instances city-wide, so ~1,450 triangles cost ~55 k in the whole city
 * and a few thousand in any one view, under the street-furniture-shots 40 k on-screen budget.
 */
export const FURNITURE_TRI_CAPS: Partial<Readonly<Record<FurnitureModelId, number>>> = { 'urinal-krul': 1500 };
export const triCapOf = (id: FurnitureModelId): number => FURNITURE_TRI_CAPS[id] ?? FURNITURE_TRI_CAP;
/** Faces in this colour take the instance colour. */
export const SLOT = '#ff00ff';

/** `normals` only on models with curved (smooth-shaded) surfaces; the rest stay flat-shaded from their positions. */
export type FurnitureMesh = { id: FurnitureModelId; positions: Float32Array; colours: Float32Array; triangles: number; heightM: number; normals?: Float32Array };

export const DIMENSIONS = {
  /** Above-ground box, register containertype "3,5m3 KHC … BG 2100*1470*1778 (Engels)": width × depth × height. */
  containerBg: { width: 2.10, depth: 1.47, height: 1.78, baseH: 0.10, baseOut: 0.03, chamferH: 0.16, chamferIn: 0.14, post: 0.08, openW: 0.58, openH: 0.30, openX: 0, openTop: 0.06, openSet: 0.10, frame: 0.04 },
  container: {
    plate: 1.55, plateH: 0.04, colW: 0.86, frontW: 0.50, cornerRun: 0.13, colD: 0.80, colH: 1.19, colBack: 0.15,
    chamferZ: 0.80, chamferRun: 0.30, backChamferH: 0.18, backChamferRun: 0.12,
    drumD: 0.58, drumBottom: 0.55, lipH: 0.07, lipProud: 0.03,
    panelSet: 0.07, bandRun: 0.13, lidDrop: 0.05, holeD: 0.20, slotW: 0.38, labelW: 0.13, labelD: 0.09,
    handleH: 0.36, handleShaftR: 0.03, handleDiscR: 0.09,
  },
  lantern: { height: 4.09, baseR: 0.13, baseH: 0.55, shaftR: 0.055, lanternBottom: 3.16, lanternH: 0.45, lanternBot: 0.30, lanternTop: 0.42, roofW: 0.50, roofH: 0.18, finialH: 0.10 },
  pole: { height: 7.6, baseR: 0.11, topR: 0.06, reach: 1.0, bowlR: 0.18, bowlH: 0.16 },
  abri: { length: 4.11, depth: 1.4, height: 2.47, post: 0.08, roofT: 0.10, panelW: 1.27, panelH: 1.78, panelT: 0.14, panelBase: 0.35 },
  bin: { height: 1.05, width: 0.50, depth: 0.42, corner: 0.13, hoodH: 0.24, rimH: 0.05, mouthSet: 0.11, dome: 0.03 },
  hoop: { height: 0.75, width: 0.70, tube: 0.05 },
  column: { radius: 0.92, baseR: 0.98, baseH: 0.30, bodyH: 3.40, corniceR: 1.0, corniceH: 0.22, roofH: 0.72, finialH: 0.16 },
  krul: {
    sheetBottom: 0.50, seam: 1.27, latticeBottom: 1.42, latticeTop: 1.98, sheetTop: 2.03, loopR: 0.43, arcR: 0.74, arcFlare: 0.115,
    loopSegments: 28, arcSegments: 20, ribProud: 0.018, ribH: 0.05, lip: 0.015,
    post: 0.05, knob: 0.22, padH: 0.10, padX: 1.05, padY: 0.80, kerb: 0.08,
    stoneR: 0.23, stoneOffset: 0.13, stoneH: 0.60, capOver: 0.04, capGap: 0.01, capRim: 0.025, capRise: 0.05, finialR: 0.03,
  },
} as const;

/** Lamp-pole height by the road it lights (prior; the hooked pole measured 7.6 m on a residential Pijp street). */
export const LAMP_HEIGHT_BY_ROAD: Readonly<Record<string, number>> = {
  trunk: 10, primary: 10, primary_link: 9, secondary: 9, secondary_link: 8.5, tertiary: 8, tertiary_link: 8, busway: 8,
  unclassified: 7.6, residential: 7.6, living_street: 6, service: 6, pedestrian: 6, cycleway: 5, footway: 5, path: 5, track: 5,
};
export const lampHeight = (road: string | undefined): number => LAMP_HEIGHT_BY_ROAD[road ?? ''] ?? 7.6;

const srgbToLinear = (c: number): number => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
/** Linear RGB 0-1 of an sRGB hex (three.js vertex colours are linear). SLOT stays exactly (1, 0, 1). */
export const linearOf = (hex: string): [number, number, number] => hexToRgb(hex).map(v => srgbToLinear(v / 255)) as [number, number, number];
export const isSlot = (r: number, g: number, b: number): boolean => r > 0.98 && g < 0.02 && b > 0.98;

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: V, v: V): V => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const unit = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
class Builder {
  readonly p: number[] = []; readonly c: number[] = []; readonly n: number[] = [];
  /** Set once a smooth face is added: `done` then returns per-vertex normals for the whole mesh. */
  smooth = false;
  tri(a: V, b: V, d: V, hex: string): void { const f = unit(cross(sub(b, a), sub(d, a))); this.triN(a, b, d, f, f, f, hex, false); }
  /** A triangle with its own vertex normals (smooth shading); turned to face the normals when its winding disagrees. */
  triN(a: V, b: V, d: V, na: V, nb: V, nd: V, hex: string, smooth = true): void {
    const col = linearOf(hex), f = cross(sub(b, a), sub(d, a));
    if (smooth) { this.smooth = true; if (f[0] * (na[0] + nb[0] + nd[0]) + f[1] * (na[1] + nb[1] + nd[1]) + f[2] * (na[2] + nb[2] + nd[2]) < 0) { [b, d] = [d, b]; [nb, nd] = [nd, nb]; } }
    for (const v of [a, b, d]) { this.p.push(...v); this.c.push(...col); }
    for (const v of [na, nb, nd]) this.n.push(...v);
  }
  quadN(a: V, b: V, d: V, e: V, na: V, nb: V, nd: V, ne: V, hex: string): void { this.triN(a, b, d, na, nb, nd, hex); this.triN(a, d, e, na, nd, ne, hex); }
  /**
   * A body of revolution about a vertical axis at (cx, cy): `profile` is [radius, z] from bottom to top, `n` sides,
   * smooth round the axis and creased at every profile point. A profile point at radius 0 closes the body there.
   */
  lathe(cx: number, cy: number, profile: readonly (readonly [number, number])[], n: number, hex: string): void {
    const at = (r: number, z: number, k: number): V => [cx + r * Math.cos(k * 2 * Math.PI / n), cy + r * Math.sin(k * 2 * Math.PI / n), z];
    for (let j = 0; j + 1 < profile.length; j++) {
      const [r0, z0] = profile[j], [r1, z1] = profile[j + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l;
      const nrm = (k: number): V => [nr * Math.cos(k * 2 * Math.PI / n), nr * Math.sin(k * 2 * Math.PI / n), nz];
      for (let k = 0; k < n; k++) {
        if (r0 < 1e-6) this.triN(at(0, z0, k), at(r1, z1, k + 1), at(r1, z1, k), nrm(k + 0.5), nrm(k + 1), nrm(k), hex);
        else if (r1 < 1e-6) this.triN(at(r0, z0, k), at(r0, z0, k + 1), at(0, z1, k), nrm(k), nrm(k + 1), nrm(k + 0.5), hex);
        else this.quadN(at(r0, z0, k), at(r0, z0, k + 1), at(r1, z1, k + 1), at(r1, z1, k), nrm(k), nrm(k + 1), nrm(k + 1), nrm(k), hex);
      }
    }
  }
  quad(a: V, b: V, d: V, e: V, hex: string): void { this.tri(a, b, d, hex); this.tri(a, d, e, hex); }
  /** Both windings (thin panels seen from either side). */
  quad2(a: V, b: V, d: V, e: V, hex: string): void { this.quad(a, b, d, e, hex); this.quad(a, e, d, b, hex); }
  /** Axis-aligned box; `bottom` false drops the base (it stands on the ground). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, bottom = false, top = true): void {
    const P = (x: number, y: number, z: number): V => [x, y, z];
    if (top) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), hex);
    if (bottom) this.quad(P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), hex);
    this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), hex);
    this.quad(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), hex);
    this.quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), hex);
    this.quad(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), hex);
  }
  /** n-sided frustum about a vertical axis at (cx, cy); caps optional. */
  prism(cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, n: number, hex: string, top = true, bottom = false, topHex = hex): void {
    const ring = (r: number, z: number) => Array.from({ length: n }, (_, i): V => [cx + r * Math.cos((i + 0.5) * 2 * Math.PI / n), cy + r * Math.sin((i + 0.5) * 2 * Math.PI / n), z]);
    const a = ring(r0, z0), b = ring(r1, z1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (r1 > 1e-6) this.quad(a[i], a[j], b[j], b[i], hex); else this.tri(a[i], a[j], b[i], hex); }
    if (top && r1 > 1e-6) for (let i = 1; i < n - 1; i++) this.tri(b[0], b[i], b[i + 1], topHex);
    if (bottom) for (let i = 1; i < n - 1; i++) this.tri(a[0], a[i + 1], a[i], hex);
  }
  /** A square tube between two points (no end caps), side `w`. */
  tube(a: V, b: V, w: number, hex: string): void {
    const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d) || 1, t: V = [d[0] / len, d[1] / len, d[2] / len];
    const ref: V = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const cr = (u: V, v: V): V => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const n1 = cr(t, ref), l1 = Math.hypot(...n1), u: V = [n1[0] / l1 * w / 2, n1[1] / l1 * w / 2, n1[2] / l1 * w / 2], v = cr(t, u);
    const corner = (p: V, s: number, q: number): V => [p[0] + s * u[0] + q * v[0], p[1] + s * u[1] + q * v[1], p[2] + s * u[2] + q * v[2]];
    const sq: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) { const [s0, q0] = sq[i], [s1, q1] = sq[(i + 1) % 4]; this.quad(corner(a, s0, q0), corner(a, s1, q1), corner(b, s1, q1), corner(b, s0, q0), hex); }
  }
  done(id: FurnitureModelId): FurnitureMesh {
    let h = 0; for (let i = 2; i < this.p.length; i += 3) h = Math.max(h, this.p[i]);
    return { id, positions: Float32Array.from(this.p), colours: Float32Array.from(this.c), triangles: this.p.length / 9, heightM: h, ...(this.smooth ? { normals: Float32Array.from(this.n) } : {}) };
  }
}

/**
 * Underground container top (#212, re-shaped 2026-11-07 against the user's two photos and face-on panoramas): the
 * Amsterdam inwerpzuil. Plan: a flat front panel between two angled corner strips, then straight sides. Side profile a
 * long hexagon: vertical front, a steep slope, short flat top with the lift post, a small back chamfer. Between the
 * strips the slope is recessed: rest has the convex stainless drum over a light lip and a lid above it, glass a round
 * hole in the slope, paper a dark slot over a light flap. The fraction band (SLOT, the instance colour) runs the recess
 * width at the top of the slope. Rest comes in two tops the register cannot tell apart (2026-11-07, 30 random rest
 * panoramas: 6 drum, 14 flat-front, the rest unreadable; every type, 1338 / 1380 / 1340 >2022 / Sidcon press alike):
 * the drum (`container`) and the plain throw-in flap with a pull bar (`container-rest`; 85362, 15070, 107568, 217065).
 * Below: the darker pictogram panel (bag, sheet, bottle), side doors, the XXX on the
 * left strip. Grey galvanised floor plate with a darker edge.
 */
export type ContainerInsert = 'drum' | 'flap' | 'hole' | 'slot';
export type ContainerModelId = 'container' | 'container-rest' | 'container-glas' | 'container-papier';
/** The insert under the fraction band: rest's drum or flap, glass's round hole, paper's wide slot over a flap (193394, 57671). */
export const CONTAINER_INSERT: Readonly<Record<ContainerModelId, ContainerInsert>> = { container: 'drum', 'container-rest': 'flap', 'container-glas': 'hole', 'container-papier': 'slot' };

/** Pictogram outlines on the front panel, unit box (x -1..1, z 0..1), convex pieces fanned from their first point. */
const PICTOGRAM: Readonly<Record<ContainerInsert, readonly (readonly (readonly [number, number])[])[]>> = {
  drum: [[[-0.85, 0], [0.85, 0], [1, 0.3], [0.45, 0.72], [-0.45, 0.72], [-1, 0.3]], [[-0.3, 0.72], [0.3, 0.72], [0.55, 1], [-0.55, 1]]],
  flap: [[[-0.85, 0], [0.85, 0], [1, 0.3], [0.45, 0.72], [-0.45, 0.72], [-1, 0.3]], [[-0.3, 0.72], [0.3, 0.72], [0.55, 1], [-0.55, 1]]],
  hole: [[[-0.45, 0], [0.45, 0], [0.45, 0.55], [0.15, 0.72], [-0.15, 0.72], [-0.45, 0.55]], [[-0.15, 0.72], [0.15, 0.72], [0.15, 1], [-0.15, 1]]],
  slot: [[[-0.7, 0], [0.7, 0], [0.7, 0.72], [0.35, 1], [-0.7, 1]]],
};

export function containerModel(id: ContainerModelId = 'container'): FurnitureMesh {
  const D = DIMENSIONS.container, b = new Builder(), insert = CONTAINER_INSERT[id], body = T.containerBody;
  const h = D.plate / 2, pz = D.plateH;
  // Floor plate: lighter steel top, darker visible edge.
  b.quad([-h, -h, pz], [h, -h, pz], [h, h, pz], [-h, h, pz], T.containerPlate);
  b.box(-h, -h, 0, h, h, pz, T.containerPlateEdge, false, false);
  const W = D.colW / 2, Wf = D.frontW / 2;
  const yb = -D.colD / 2 - D.colBack, yf = D.colD / 2 - D.colBack, yc = yf - D.cornerRun;
  const top = pz + D.colH, zc = pz + D.chamferZ, yt = yf - D.chamferRun, zbk = top - D.backChamferH, ybt = yb + D.backChamferRun;
  const slopeZ = (y: number) => zc + (yf - y) * (top - zc) / (yf - yt);
  const zs = slopeZ(yc);
  // Sides, the door on each, the angled corner strips and the cheeks of the slope, mirrored. Winding flips with the side.
  for (const sx of [-1, 1] as const) {
    const q = (p: V, r: V, t: V, u: V, hex: string) => sx < 0 ? b.quad(p, r, t, u, hex) : b.quad(u, t, r, p, hex);
    const P = (x: number, y: number, z: number): V => [sx * x, y, z];
    const side: [number, number][] = [[yb, pz], [yc, pz], [yc, zs], [yt, top], [ybt, top], [yb, zbk]];
    const pts = side.map(([y, z]) => P(W, y, z));
    for (let i = 1; i < pts.length - 1; i++) sx > 0 ? b.tri(pts[0], pts[i], pts[i + 1], body) : b.tri(pts[0], pts[i + 1], pts[i], body);
    // The access door: a darker panel with its top-back corner cut parallel to the back chamfer (every side view,
    // 2026-11-07: 202523, 191178, 120284, 188634; the front corner is square under the slope).
    const dy0 = yb + 0.13, dy1 = yc - 0.07, dz0 = pz + 0.16, dz1 = Math.min(top - 0.19, slopeZ(dy1) - 0.06), cut = 0.2;
    const door = ([[dy0, dz0], [dy1, dz0], [dy1, dz1], [dy0 + cut * D.backChamferRun / D.backChamferH, dz1], [dy0, dz1 - cut]] as const).map(([y, z]) => P(W + 0.003, y, z));
    for (let i = 1; i < door.length - 1; i++) sx > 0 ? b.tri(door[0], door[i], door[i + 1], T.containerDoor) : b.tri(door[0], door[i + 1], door[i], T.containerDoor);
    q(P(Wf, yf, pz), P(W, yc, pz), P(W, yc, zs), P(Wf, yf, zc), body); // corner strip
    q(P(Wf, yf, zc), P(W, yc, zs), P(W, yt, top), P(Wf, yt, top), body); // cheek on the slope
  }
  // The recess between the cheeks and its floor at the bottom of the insert.
  // The drum shows only its upper part: it leaves the lip at -35 deg, so no dark mouth opens under it (the user's photo).
  const xi = Wf, drum = insert === 'drum', zm = drum ? pz + D.drumBottom : zc, r = D.drumD / 2, a0 = -35 * Math.PI / 180;
  const ya = drum ? yf - 0.02 - r * Math.cos(a0) : yf - D.panelSet, za = zm - r * Math.sin(a0), zTop = za + r;
  const yBand = drum ? yt : yt + D.bandRun, zBand = drum ? top : top - D.lidDrop;
  // Vertical front up to the recess, the darker pictogram panel on it.
  b.quad([xi, yf, pz], [-xi, yf, pz], [-xi, yf, zm], [xi, yf, zm], body);
  const m = 0.035, panelTop = zm - (drum ? D.lipH + 0.02 : 0.04), panelBottom = pz + 0.07, e = yf + 0.003;
  b.quad([xi - m, e, panelBottom], [-xi + m, e, panelBottom], [-xi + m, e, panelTop], [xi - m, e, panelTop], T.containerPanel);
  const ph = (panelTop - panelBottom) * 0.46, pw = ph * 0.42, pc = panelBottom + (panelTop - panelBottom) * 0.27, e2 = e + 0.002;
  for (const piece of PICTOGRAM[insert]) {
    const ring = piece.map(([x, z]): V => [-x * pw, e2, pc + z * ph]);
    for (let i = 1; i < ring.length - 1; i++) b.tri(ring[0], ring[i], ring[i + 1], T.containerLabel);
  }
  // The recess floor and cheek walls, from the slope back to the insert.
  const sill = drum ? (T.containerSlot) : T.containerLip;
  b.quad([xi, yf, zm], [-xi, yf, zm], [-xi, ya, zm], [xi, ya, zm], sill);
  b.quad([-xi, ya, zm], [-xi, yf, zm], [-xi, yf, zc], [-xi, ya, slopeZ(ya)], T.containerRecess);
  b.quad([xi, yf, zm], [xi, ya, zm], [xi, ya, slopeZ(ya)], [xi, yf, zc], T.containerRecess);
  if (drum) {
    // Lip: the light bar under the drum, proud of the front.
    const lz0 = zm - D.lipH, ly = yf + D.lipProud;
    b.quad([xi, ly, lz0], [-xi, ly, lz0], [-xi, ly, zm], [xi, ly, zm], T.containerLip);
    b.quad([xi, ly, zm], [-xi, ly, zm], [-xi, yf, zm], [xi, yf, zm], T.containerLip);
    b.quad([xi, yf, lz0], [-xi, yf, lz0], [-xi, ly, lz0], [xi, ly, lz0], T.containerLip);
    // The drum: 6 facets from the lip over the front to its crown.
    const n = 6, arc = Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (Math.PI / 2 - a0) * i / n; return [ya + r * Math.cos(t), za + r * Math.sin(t)] as const; });
    for (let i = 0; i < n; i++) { const [y0, z0] = arc[i], [y1, z1] = arc[i + 1]; b.quad([-xi, y0, z0], [-xi, y1, z1], [xi, y1, z1], [xi, y0, z0], T.containerDrum); }
    // Lid from the drum's crown back to the band, with the cheek walls down to it.
    b.quad([-xi, ya, zTop], [-xi, yBand, zBand], [xi, yBand, zBand], [xi, ya, zTop], T.containerTop);
  } else {
    // The insert slope: a plane set in from the cheeks, carrying the throw-in, up to the band.
    const yi = (t: number) => ya + (yBand - ya) * t, zi = (t: number) => zm + (zBand - zm) * t;
    b.quad([-xi, ya, zm], [-xi, yBand, zBand], [xi, yBand, zBand], [xi, ya, zm], T.containerInsert);
    const nrm = Math.hypot(ya - yBand, zBand - zm), ny = 0.004 * (zBand - zm) / nrm, nz = 0.004 * (ya - yBand) / nrm;
    const on = (x: number, t: number): V => [x, yi(t) + ny, zi(t) + nz];
    if (insert === 'hole') {
      // Glass: one round throw-in hole on the slope, dark.
      const tc = 0.5, len = Math.hypot(yBand - ya, zBand - zm), hr = D.holeD / 2;
      const ring = Array.from({ length: 10 }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / 10; return on(hr * Math.cos(a), tc + hr * Math.sin(a) / len); });
      for (let i = 1; i < 9; i++) b.tri(ring[0], ring[i + 1], ring[i], T.containerSlot);
    } else if (insert === 'flap') {
      // Rest without the drum: the whole slope is the hinged throw-in flap, a dark seam along its foot and a light
      // pull bar across its lower third.
      const fw = xi - 0.03, bw = D.slotW / 2;
      b.quad(on(-fw, 0.02), on(-fw, 0.06), on(fw, 0.06), on(fw, 0.02), T.containerSlot);
      b.quad(on(-bw, 0.2), on(-bw, 0.27), on(bw, 0.27), on(bw, 0.2), T.containerLip);
    } else {
      // Paper: the wide letterbox slot high on the slope, the light flap below it.
      const sw = D.slotW / 2;
      b.quad(on(-sw, 0.62), on(-sw, 0.84), on(sw, 0.84), on(sw, 0.62), T.containerSlot);
      b.quad(on(-sw, 0.14), on(-sw, 0.56), on(sw, 0.56), on(sw, 0.14), T.containerLip);
    }
  }
  // Cheek walls above the insert, then the fraction band up to the top edge (SLOT, the instance colour).
  const wallY = ya;
  b.tri([-xi, wallY, drum ? zTop : zm], [-xi, wallY, slopeZ(wallY)], [-xi, yBand, zBand], T.containerRecess);
  b.tri([-xi, wallY, slopeZ(wallY)], [-xi, yt, top], [-xi, yBand, zBand], T.containerRecess);
  b.tri([xi, wallY, drum ? zTop : zm], [xi, yBand, zBand], [xi, wallY, slopeZ(wallY)], T.containerRecess);
  b.tri([xi, wallY, slopeZ(wallY)], [xi, yBand, zBand], [xi, yt, top], T.containerRecess);
  // Rest's band lies on the flat top behind the lid; glass and paper's closes the slope.
  if (drum) b.quad([-xi, yt, top + 0.002], [-xi, yt - D.bandRun, top + 0.002], [xi, yt - D.bandRun, top + 0.002], [xi, yt, top + 0.002], SLOT);
  else b.quad([-xi, yBand, zBand], [-xi, yt, top], [xi, yt, top], [xi, yBand, zBand], SLOT);
  // Flat top, back chamfer, back.
  b.quad([-W, yt, top], [-W, ybt, top], [W, ybt, top], [W, yt, top], T.containerTop);
  // The small instruction sticker on the flat top, inside its front left corner.
  const lx = -W + 0.02, ly = yt - 0.05;
  b.quad([lx, ly, top + 0.003], [lx, ly - D.labelD, top + 0.003], [lx + D.labelW, ly - D.labelD, top + 0.003], [lx + D.labelW, ly, top + 0.003], T.containerLabel);
  b.quad([-W, ybt, top], [-W, yb, zbk], [W, yb, zbk], [W, ybt, top], body);
  b.quad([-W, yb, pz], [W, yb, pz], [W, yb, zbk], [-W, yb, zbk], body);
  // The three Amsterdam crosses, stacked on the left corner strip.
  const sy = (t: number) => yf + (yc - yf) * t, sxx = (t: number) => -(Wf + (W - Wf) * t), o = 0.004;
  const sn = Math.hypot(W - Wf, D.cornerRun), onx = -o * D.cornerRun / sn, ony = o * (W - Wf) / sn;
  for (let i = 0; i < 3; i++) {
    const zc0 = zc - 0.13 - i * 0.10, s = 0.035, w = 0.012, c = 0.5, dt = s / sn;
    const pt = (t: number, z: number): V => [sxx(t) + onx, sy(t) + ony, z];
    b.quad(pt(c - dt, zc0 - s + w), pt(c - dt, zc0 - s - w), pt(c + dt, zc0 + s - w), pt(c + dt, zc0 + s + w), T.containerCross);
    b.quad(pt(c + dt, zc0 - s + w), pt(c - dt, zc0 + s + w), pt(c - dt, zc0 + s - w), pt(c + dt, zc0 - s - w), T.containerCross);
  }
  // Lift post: galvanised discs on a shaft in the fraction colour (yellow glass shafts 47128 / 215814, blue paper
  // 57671, grey rest), so the shaft is SLOT too. Back third of the flat top (the user's photos).
  const hy = (yt + ybt) / 2 - 0.04, H = D.handleH;
  b.prism(0, hy, top, top + H - 0.02, D.handleShaftR, D.handleShaftR, 6, SLOT, false);
  for (const z of [top + H * 0.5, top + H - 0.03]) b.prism(0, hy, z, z + 0.03, D.handleDiscR, D.handleDiscR, 8, T.containerHandle, true, false);
  return b.done(id);
}

/**
 * The above-ground box (bovengronds, "BG", by Engels; 930 active in the register, mostly in the 19th-century ring
 * where there is no room underground): photos of 189468 and 203765 at Nassaukade / Da Costakade (the user's photo,
 * 2026-11-07) and 216117 (graffitied, pano 2025). A graphite box 2.10 x 1.47 x 1.78 m on a galvanised base frame,
 * galvanised posts at the four corners, the top chamfered all round, the lift mushroom on top. The throw-in hatch is a
 * dark recess high in the middle of the long face, framed in the fraction colour (SLOT); a sticker and the
 * fraction's pictogram under it, the pictogram again on the end to the right of the hatch.
 */
export function containerBgModel(): FurnitureMesh {
  const D = DIMENSIONS.containerBg, C = DIMENSIONS.container, b = new Builder();
  const W = D.width / 2, H = D.depth / 2, z0 = D.baseH, zc = D.height - D.chamferH, top = D.height, o = D.baseOut;
  b.box(-W - o, -H - o, 0, W + o, H + o, z0, T.containerPlate);
  // Body: back and ends whole, the front built around the hatch opening.
  const B = T.containerBgBody;
  b.quad([-W, -H, z0], [W, -H, z0], [W, -H, zc], [-W, -H, zc], B);
  b.quad([W, -H, z0], [W, H, z0], [W, H, zc], [W, -H, zc], B);
  b.quad([-W, H, z0], [-W, -H, z0], [-W, -H, zc], [-W, H, zc], B);
  // Chamfered lid: four sloped faces up to the inset top.
  const i = D.chamferIn, R: V[] = [[W, -H, zc], [W, H, zc], [-W, H, zc], [-W, -H, zc]], Q: V[] = [[W - i, -H + i, top], [W - i, H - i, top], [-W + i, H - i, top], [-W + i, -H + i, top]];
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.quad(R[k], R[j], Q[j], Q[k], T.containerBgBody); }
  b.quad(Q[0], Q[1], Q[2], Q[3], T.containerTop);
  // Galvanised corner posts, slightly proud of both faces.
  const p = D.post, e = 0.012;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x0 = sx > 0 ? W - p : -W - e, x1 = sx > 0 ? W + e : -W + p, y0 = sy > 0 ? H - p : -H - e, y1 = sy > 0 ? H + e : -H + p;
    b.box(x0, y0, z0, x1, y1, zc, T.containerBgPost, false, false);
  }
  // The hatch: a dark recess (back, floor, cheeks, head) inside a frame in the fraction colour.
  const hx0 = D.openX - D.openW / 2, hx1 = D.openX + D.openW / 2, hz1 = zc - D.openTop, hz0 = hz1 - D.openH, s = H - D.openSet, f = D.frame, ef = H + 0.004;
  b.quad([hx1, s, hz0], [hx0, s, hz0], [hx0, s, hz1], [hx1, s, hz1], T.containerSlot);
  b.quad([hx0, H, hz0], [hx0, s, hz0], [hx1, s, hz0], [hx1, H, hz0], T.containerRecess);
  b.quad([hx1, s, hz1], [hx0, s, hz1], [hx0, H, hz1], [hx1, H, hz1], T.containerRecess);
  b.quad([hx0, s, hz0], [hx0, H, hz0], [hx0, H, hz1], [hx0, s, hz1], T.containerRecess);
  b.quad([hx1, H, hz0], [hx1, s, hz0], [hx1, s, hz1], [hx1, H, hz1], T.containerRecess);
  b.quad([W, H, z0], [-W, H, z0], [-W, H, hz0], [W, H, hz0], B);
  b.quad([W, H, hz1], [-W, H, hz1], [-W, H, zc], [W, H, zc], B);
  b.quad([hx0, H, hz0], [-W, H, hz0], [-W, H, hz1], [hx0, H, hz1], B);
  b.quad([W, H, hz0], [hx1, H, hz0], [hx1, H, hz1], [W, H, hz1], B);
  const frame = (a0: number, a1: number, c0: number, c1: number) => b.quad([a1, ef, c0], [a0, ef, c0], [a0, ef, c1], [a1, ef, c1], SLOT);
  frame(hx0 - f, hx1 + f, hz1, hz1 + f); frame(hx0 - f, hx1 + f, hz0 - f, hz0); frame(hx0 - f, hx0, hz0, hz1); frame(hx1, hx1 + f, hz0, hz1);
  // Sticker and pictogram under the hatch; the pictogram again on the -x end (+x is the viewer's left facing the front).
  b.quad([D.openX + 0.12, ef, hz0 - 0.24], [D.openX - 0.12, ef, hz0 - 0.24], [D.openX - 0.12, ef, hz0 - 0.08], [D.openX + 0.12, ef, hz0 - 0.08], T.containerLabel);
  const ph = 0.40, pw = ph * 0.42, pc = hz0 - 0.74;
  for (const piece of PICTOGRAM.drum) {
    const front = piece.map(([x, z]): V => [D.openX - x * pw, ef + 0.001, pc + z * ph]);
    for (let k = 1; k < front.length - 1; k++) b.tri(front[0], front[k], front[k + 1], T.containerLabel);
    const end = piece.map(([x, z]): V => [-W - 0.004, -x * pw, pc + 0.25 + z * ph]);
    for (let k = 1; k < end.length - 1; k++) b.tri(end[0], end[k], end[k + 1], T.containerLabel);
  }
  // Lift mushroom on top, shaft in the fraction colour, as on the columns.
  b.prism(0, 0, top, top + C.handleH - 0.02, C.handleShaftR, C.handleShaftR, 6, SLOT, false);
  for (const z of [top + C.handleH * 0.5, top + C.handleH - 0.03]) b.prism(0, 0, z, z + 0.03, C.handleDiscR, C.handleDiscR, 8, T.containerHandle, true, false);
  return b.done('container-bg');
}

/** The canal lantern: maroon cast-iron post on a fluted base, a four-sided lantern that widens upward, roof and finial. */
export function lanternModel(): FurnitureMesh {
  const D = DIMENSIONS.lantern, b = new Builder();
  b.prism(0, 0, 0, D.baseH, D.baseR, D.baseR * 0.7, 6, T.lanternPost, false);
  b.prism(0, 0, D.baseH, D.lanternBottom - 0.12, D.shaftR, D.shaftR * 0.85, 6, T.lanternPost, false);
  b.prism(0, 0, D.lanternBottom - 0.12, D.lanternBottom, D.shaftR, D.lanternBot * 0.45, 4, T.lanternPost, false);
  // Ladder rest: the cross-bar under the lantern.
  b.tube([-0.26, 0, D.lanternBottom - 0.24], [0.26, 0, D.lanternBottom - 0.24], 0.035, T.lanternPost);
  const z0 = D.lanternBottom, z1 = z0 + D.lanternH;
  b.prism(0, 0, z0, z1, D.lanternBot / Math.SQRT2, D.lanternTop / Math.SQRT2, 4, T.lanternGlass, false, true);
  b.prism(0, 0, z1, z1 + 0.03, D.roofW / Math.SQRT2, D.roofW / Math.SQRT2, 4, T.lanternRoof, false, true);
  b.prism(0, 0, z1 + 0.03, z1 + 0.03 + D.roofH, D.roofW / Math.SQRT2, 0.04, 4, T.lanternRoof, true);
  b.prism(0, 0, z1 + 0.03 + D.roofH, D.height, 0.04, 0, 4, T.lanternRoof, false);
  return b.done('lamp-lantern');
}

/** Where a lamp model's light sits: up from the ground and out along its arm (+y), metres; null for anything else. */
export function lampHead(model: string, scale = 1): { up: number; out: number } | null {
  const L = DIMENSIONS.lantern, P = DIMENSIONS.pole;
  if (model === 'lamp-lantern') return { up: (L.lanternBottom + L.lanternH / 2) * scale, out: 0 };
  return model === 'lamp-pole' ? { up: (P.height - 0.8 - P.bowlH) * scale, out: P.reach * scale } : null;
}

/** Light-grey pole with a hooked arm and a hanging bowl (scaled per instance by `lampHeight`). */
export function poleModel(): FurnitureMesh {
  const D = DIMENSIONS.pole, b = new Builder(), H = D.height;
  b.prism(0, 0, 0, 0.9, D.baseR * 1.35, D.baseR, 6, T.pole, false);
  b.prism(0, 0, 0.9, H - 0.55, D.baseR, D.topR, 6, T.pole, false);
  // The hook: up and over toward +y, then down to the bowl.
  const arc: V[] = [];
  for (let i = 0; i <= 5; i++) { const a = Math.PI * i / 5; arc.push([0, D.reach / 2 - Math.cos(a) * D.reach / 2, H - 0.55 + Math.sin(a) * 0.55]); }
  for (let i = 1; i < arc.length; i++) b.tube(arc[i - 1], arc[i], 0.07, T.pole);
  const by = D.reach, bz = H - 0.55;
  b.tube([0, by, bz], [0, by, bz - 0.25], 0.05, T.pole);
  b.prism(0, by, bz - 0.25 - D.bowlH, bz - 0.25, D.bowlR, 0.06, 6, T.luminaire, true, true);
  return b.done('lamp-pole');
}

/**
 * The grey Amsterdam litter bin (Nassaukade abri, pano 2025_10_02_06_52_49_00943, 2026-11-07 re-model): a rounded
 * rectangle in plan, straight sides, a full-height front door with its seam on the left, and a hood whose front is cut
 * back into a wide dark mouth under a thin rim. The mouth is a real recess in the hood (floor, back wall, cheeks), so it
 * sits in the body, not on it. A small sticker under the mouth. No open register places these bins.
 */
export function binModel(): FurnitureMesh {
  const D = DIMENSIONS.bin, b = new Builder(), W = D.width / 2, Dp = D.depth / 2, r = D.corner, n = 3;
  // Plan, counter-clockwise from the front-right end of the straight front (+y) edge.
  const plan: [number, number][] = [];
  const corner = (cx: number, cy: number, a0: number) => { for (let k = 0; k <= n; k++) { const a = a0 + (Math.PI / 2) * k / n; plan.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  corner(W - r, Dp - r, 0); corner(-W + r, Dp - r, Math.PI / 2); corner(-W + r, -Dp + r, Math.PI); corner(W - r, -Dp + r, 1.5 * Math.PI);
  // plan[n] .. plan[n + 1] is the straight front edge, from x = W - r to x = -(W - r).
  const front = n, zm = D.height - D.hoodH, top = D.height, rimZ = top - D.rimH, xf = W - r, yf = Dp, set = D.mouthSet;
  const side = (i: number, z0: number, z1: number, hex: string) => { const [x0, y0] = plan[i], [x1, y1] = plan[(i + 1) % plan.length]; b.quad([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], hex); };
  for (let i = 0; i < plan.length; i++) {
    side(i, 0, zm, T.bin);
    if (i !== front) side(i, zm, top, T.binLid);
  }
  // The mouth: dark back wall, floor and cheeks set into the hood behind the front edge, the rim over it.
  const yb = yf - set;
  b.quad([xf, yb, zm], [-xf, yb, zm], [-xf, yb, rimZ], [xf, yb, rimZ], T.containerSlot);
  b.quad([-xf, yf, zm], [-xf, yb, zm], [xf, yb, zm], [xf, yf, zm], T.binLid);
  b.quad([-xf, yb, zm], [-xf, yf, zm], [-xf, yf, rimZ], [-xf, yb, rimZ], T.containerSlot);
  b.quad([xf, yf, zm], [xf, yb, zm], [xf, yb, rimZ], [xf, yf, rimZ], T.containerSlot);
  b.quad([xf, yb, rimZ], [-xf, yb, rimZ], [-xf, yf, rimZ], [xf, yf, rimZ], T.containerSlot);
  side(front, rimZ, top, T.binLid);
  // Domed cap over the whole plan: the centre 3 cm above the rim line.
  const c: V = [0, 0, top + D.dome];
  for (let i = 0; i < plan.length; i++) { const [x0, y0] = plan[i], [x1, y1] = plan[(i + 1) % plan.length]; b.tri([x0, y0, top], [x1, y1, top], c, T.binLid); }
  // Door on the front: seam on the left, sticker under the mouth.
  const e = yf + 0.003;
  // +x is the viewer's left when facing the front.
  b.quad([xf - 0.02, e, 0.06], [xf - 0.035, e, 0.06], [xf - 0.035, e, zm - 0.03], [xf - 0.02, e, zm - 0.03], T.containerSlot);
  b.quad([xf - 0.08, e, zm - 0.12], [-xf + 0.02, e, zm - 0.12], [-xf + 0.02, e, zm - 0.04], [xf - 0.08, e, zm - 0.04], T.containerLabel);
  return b.done('bin');
}

/** One "nietje" hoop (a rack point draws a row of them along the kerb). */
export function hoopModel(): FurnitureMesh {
  const D = DIMENSIONS.hoop, b = new Builder(), w = D.width / 2, r = 0.12, h = D.height;
  const pts: V[] = [[0, -w, 0], [0, -w, h - r], [0, -w + r, h], [0, w - r, h], [0, w, h - r], [0, w, 0]];
  for (let i = 1; i < pts.length; i++) b.tube(pts[i - 1], pts[i], D.tube, T.hoop);
  return b.done('bike-rack');
}

/** Tram/bus shelter: four posts, a thin flat roof, glass framed by rails (left open), the lit ad panel at one end, a bench. */
/** How far the abri's two posters stand off its ad panel (m). */
export const ABRI_POSTER_PROUD = 0.02;
export function abriModel(): FurnitureMesh {
  const D = DIMENSIONS.abri, b = new Builder(), L = D.length / 2, d = D.depth / 2, p = D.post / 2;
  for (const x of [-L + p, L - p]) for (const y of [-d + p, d - p * 6]) b.box(x - p, y - p, 0, x + p, y + p, D.height - D.roofT, T.abriFrame, false, false);
  b.box(-L - 0.05, -d - 0.05, D.height - D.roofT, L + 0.05, d + 0.15, D.height, T.abriFrame, true);
  // Back wall: glass between a low and a high rail (the rails read; the glass stays see-through).
  for (const z of [0.12, D.height - D.roofT - 0.12]) b.tube([-L + p, -d + p, z], [L - p, -d + p, z], 0.06, T.abriFrame);
  // Ad panel (mupi) closing the -x end, its two faces lit (the SLOT carries the poster tone on the open side).
  // The posters stand ABRI_POSTER_PROUD off the panel: at 5 mm the two flickered against the panel face from a block
  // away (feedback 35fab1ea, Marnixstraat, "texture fighting on both bus shelters in view").
  const x0 = -L + p, z0 = D.panelBase, z1 = z0 + D.panelH, o = ABRI_POSTER_PROUD;
  b.box(x0 - D.panelT / 2, -d + 0.05, z0 - D.panelBase, x0 + D.panelT / 2, -d + 0.05 + D.panelW, z1 + 0.08, T.abriFrame);
  b.quad([x0 + D.panelT / 2 + o, -d + 0.12, z0], [x0 + D.panelT / 2 + o, -d + D.panelW - 0.02, z0], [x0 + D.panelT / 2 + o, -d + D.panelW - 0.02, z1], [x0 + D.panelT / 2 + o, -d + 0.12, z1], T.abriPanel);
  b.quad([x0 - D.panelT / 2 - o, -d + D.panelW - 0.02, z0], [x0 - D.panelT / 2 - o, -d + 0.12, z0], [x0 - D.panelT / 2 - o, -d + 0.12, z1], [x0 - D.panelT / 2 - o, -d + D.panelW - 0.02, z1], SLOT);
  // Bench along the back.
  b.box(-L + 0.6, -d + 0.1, 0.42, L - 0.3, -d + 0.45, 0.48, T.abriBench, true);
  return b.done('abri');
}

/** Reclamezuil: base ring, the poster drum (SLOT: a poster tone per column), cornice, conical roof, finial. */
export function columnModel(): FurnitureMesh {
  const D = DIMENSIONS.column, b = new Builder(), n = 10;
  b.prism(0, 0, 0, D.baseH, D.baseR, D.baseR, n, T.columnBase, true);
  b.prism(0, 0, D.baseH, D.baseH + D.bodyH, D.radius, D.radius, n, SLOT, false);
  const c0 = D.baseH + D.bodyH;
  b.prism(0, 0, c0, c0 + D.corniceH, D.corniceR, D.corniceR, n, T.columnCornice, false, true);
  b.prism(0, 0, c0 + D.corniceH, c0 + D.corniceH + D.roofH, D.corniceR * 0.97, 0, n, T.columnCornice, false);
  b.prism(0, 0, c0 + D.corniceH + D.roofH - 0.05, c0 + D.corniceH + D.roofH + D.finialH, 0.05, 0, 4, T.columnCornice, false);
  return b.done('ad-column');
}

/**
 * The Amsterdamse krul (plaskrul, 2026-11-12): one iron sheet bent into a spiral on four posts, its bottom half a metre
 * off the floor, the upper half perforated, painted dark green; a tiled floor on a kerbed pad and a natural-stone
 * drain pedestal inside (nlwiki Plaskrul). Plan from the city's drawing "Plattegrond van een ijzeren urinoir
 * boven bestaande riolen" (Commons, public domain, scale 1:10): a small loop r 0.42 m round the stand, then a wide arc
 * (r 0.74 m at the end, flaring to 0.85 m where it leaves the loop) that screens the entry; posts at both ends and two
 * on the arc. Heights measured on panoramas (scripts/street-furniture/measure.ts): Amstelveld
 * recording_2025-06-19_03-28-47_02005 at 7.3 m (camera 2.51 m, normalised to 2.20 m): sheet 0.45-1.94 m, 1.02 m
 * across; Singel by the Bloemenmarkt recording_2025-06-19_03-28-47_01544 at 6.48 m: sheet 0.57-2.22 m over its pad,
 * 1.13 m across, pad 0.19 m. The end posts stand 0.22 m proud with a knob (Commons 2022 Corsgenbrug photo).
 * Front (+y) is the entry, between the two end posts.
 *
 * Curves (2026-11-12, user: "can you model this as curves?" and "the urinal part is a block sticking through the
 * wall"): the sheet follows the drawing's two circles in 28 + 20 segments with smooth normals, the posts, pedestal and
 * roof cap are bodies of revolution. Proportions read off the user's photo of a krul on a canal quay, scaled to the
 * measured 0.50-2.03 m sheet: the raised rib at 1.27 m (where the panoramas put the plain/perforated change), a plain
 * strip above it, the lattice 1.42-1.98 m, a plain top band; a shallow round cap (dakje) over the loop with a finial.
 * The lattice is drawn as a darker, greyer band (the shared vertex-colour material has no texture or alpha); its inner
 * face darker still. The drain pedestal is round (r 0.23 m, the photo's 0.45 m across) and set 0.13 m from the loop
 * centre toward the drawing's stand, so it stays 0.07 m inside the sheet: the old square stone reached 0.46 m from the
 * centre of a 0.43 m loop and poked through the sheet. Pinned in streetFurniture.test.ts.
 * The dakje is on every krul here, as in the user's photo; 1 of 13 panoramas showed one and no register field says which.
 */
export const KRUL_PLAN = (() => {
  const D = DIMENSIONS.krul, RAD = Math.PI / 180;
  // Drawing coordinates (u right, v up, metres, origin the inner end post) → model: rotated half a turn about the
  // footprint centre, so the entry (the drawing's -v side) faces +y.
  const cu = -0.04, cv = 0.16, M = (u: number, v: number): [number, number] => [-(u - cu), -(v - cv)];
  const plan: [number, number][] = [];
  // The small loop round the stand (centre (-0.43, 0.05)), clockwise from the inner end post.
  const a0 = Math.atan2(-0.05, 0.43) / RAD, sweep = 211.5;
  for (let k = 0; k <= D.loopSegments; k++) { const a = (a0 - sweep * k / D.loopSegments) * RAD; plan.push(M(-0.43 + D.loopR * Math.cos(a), 0.05 + D.loopR * Math.sin(a))); }
  // The wide arc (centre (0, -0.05)) from where it leaves the loop over the top to the outer end post. Its start
  // (k = 0) is the loop's end, already in `plan`.
  const b0 = 154.3, b1 = 3.9;
  for (let k = 1; k <= D.arcSegments; k++) {
    const t = b0 + (b1 - b0) * k / D.arcSegments, r = D.arcR + D.arcFlare * Math.max(0, (t - 90) / (b0 - 90));
    plan.push(M(r * Math.cos(t * RAD), -0.05 + r * Math.sin(t * RAD)));
  }
  // Outward normals: the spiral turns one way throughout, so one side of the tangent is out (checked on the loop).
  const loop = M(-0.43, 0.05), normals = plan.map((_, i) => {
    const [x0, y0] = plan[Math.max(0, i - 1)], [x1, y1] = plan[Math.min(plan.length - 1, i + 1)], l = Math.hypot(x1 - x0, y1 - y0);
    return [(y1 - y0) / l, -(x1 - x0) / l] as [number, number];
  });
  const [px, py] = plan[1], [nx, ny] = normals[1];
  if (nx * (px - loop[0]) + ny * (py - loop[1]) < 0) for (const n of normals) { n[0] = -n[0]; n[1] = -n[1]; }
  const [su, sv] = [-0.55 - -0.43, -0.12 - 0.05], sl = Math.hypot(su, sv);
  const stone = M(-0.43 + D.stoneOffset * su / sl, 0.05 + D.stoneOffset * sv / sl);
  return { plan, normals, loop, stone, mids: [M(-0.6, 0.49), M(0.22, 0.67)] };
})();

export function krulModel(): FurnitureMesh {
  const D = DIMENSIONS.krul, b = new Builder(), { plan, normals, loop, stone, mids } = KRUL_PLAN;
  const P = (i: number, z: number, out = 0): V => [plan[i][0] + out * normals[i][0], plan[i][1] + out * normals[i][1], z];
  const N = (i: number, s = 1, up = 0): V => unit([s * normals[i][0], s * normals[i][1], up]);
  // The sheet in bands, both faces: plain to the lattice, the lattice (darker outside, darkest inside), the top band.
  const bands: [number, number, string, string][] = [[D.sheetBottom, D.latticeBottom, T.krulSheet, T.krulSheet], [D.latticeBottom, D.latticeTop, T.krulLattice, T.krulLatticeInner], [D.latticeTop, D.sheetTop, T.krulSheet, T.krulSheet]];
  for (let i = 0; i + 1 < plan.length; i++) {
    for (const [z0, z1, out, inn] of bands) {
      b.quadN(P(i, z0), P(i + 1, z0), P(i + 1, z1), P(i, z1), N(i), N(i + 1), N(i + 1), N(i), out);
      b.quadN(P(i, z0), P(i + 1, z0), P(i + 1, z1), P(i, z1), N(i, -1), N(i + 1, -1), N(i + 1, -1), N(i, -1), inn);
    }
    // The raised rib round the outside, a low ridge (two slopes).
    const r0 = D.seam - D.ribH / 2, r1 = D.seam + D.ribH / 2, k = D.ribProud / (D.ribH / 2);
    b.quadN(P(i, r0), P(i + 1, r0), P(i + 1, D.seam, D.ribProud), P(i, D.seam, D.ribProud), N(i, 1, -k), N(i + 1, 1, -k), N(i + 1, 1, -k), N(i, 1, -k), T.krulSheet);
    b.quadN(P(i, D.seam, D.ribProud), P(i + 1, D.seam, D.ribProud), P(i + 1, r1), P(i, r1), N(i, 1, k), N(i + 1, 1, k), N(i + 1, 1, k), N(i, 1, k), T.krulSheet);
    // The rolled top edge, so the sheet has a thickness seen from above.
    b.quadN(P(i, D.sheetTop, -D.lip / 2), P(i + 1, D.sheetTop, -D.lip / 2), P(i + 1, D.sheetTop, D.lip), P(i, D.sheetTop, D.lip), [0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1], T.krulSheet);
  }
  // Round posts: both sheet ends (standing proud with a knob) and two on the arc, just outside the sheet.
  const r = D.post / 2, knob = D.sheetTop + D.knob;
  const post = (x: number, y: number, top: number) => b.lathe(x, y, [[r, D.padH], [r, top]], 8, T.krulSheet);
  for (const i of [0, plan.length - 1]) {
    const [x, y] = plan[i];
    post(x, y, knob - 0.08);
    b.lathe(x, y, [[r, knob - 0.08], [0.04, knob - 0.06], [0.04, knob - 0.03], [0.02, knob - 0.005], [0, knob]], 8, T.krulSheet);
  }
  for (const [mx, my] of mids) {
    let best = 0; for (let i = 0; i < plan.length; i++) if (Math.hypot(plan[i][0] - mx, plan[i][1] - my) < Math.hypot(plan[best][0] - mx, plan[best][1] - my)) best = i;
    const [x, y] = P(best, 0, r + 0.005); post(x, y, D.sheetTop);
  }
  // The dakje: a shallow round cap over the loop, its rim just proud of the sheet, and a finial.
  const cz = D.sheetTop + D.capGap, cr = D.loopR + D.capOver;
  b.lathe(loop[0], loop[1], [[0, cz], [cr, cz], [cr, cz + D.capRim], [0.08, cz + D.capRim + D.capRise], [0, cz + D.capRim + D.capRise]], 32, T.krulSheet);
  const fz = cz + D.capRim + D.capRise;
  b.lathe(loop[0], loop[1], [[0.012, fz], [0.012, knob - 2 * D.finialR], [D.finialR, knob - D.finialR * 1.3], [D.finialR * 0.8, knob - D.finialR * 0.4], [0, knob]], 8, T.krulSheet);
  // The drain pedestal: a round natural-stone drum inside the loop, under the raised edge of the sheet.
  b.lathe(stone[0], stone[1], [[D.stoneR, D.padH], [D.stoneR, D.stoneH], [0, D.stoneH]], 20, T.krulStone);
  // Pad: an octagon round the footprint, a kerb ring of stone round a tiled floor.
  const oct = (s: number) => Array.from({ length: 8 }, (_, k): [number, number] => { const a = (k + 0.5) * Math.PI / 4; return [s * D.padX * Math.cos(a) / Math.cos(Math.PI / 8), s * D.padY * Math.sin(a) / Math.cos(Math.PI / 8)]; });
  const o = oct(1), inner = oct(1 - D.kerb / D.padY);
  for (let k = 0; k < 8; k++) {
    const [x0, y0] = o[k], [x1, y1] = o[(k + 1) % 8], [u0, v0] = inner[k], [u1, v1] = inner[(k + 1) % 8];
    b.quad([x0, y0, 0], [x1, y1, 0], [x1, y1, D.padH], [x0, y0, D.padH], T.krulKerb);
    b.quad([x0, y0, D.padH], [x1, y1, D.padH], [u1, v1, D.padH], [u0, v0, D.padH], T.krulKerb);
  }
  for (let k = 1; k < 7; k++) b.tri([...inner[0], D.padH], [...inner[k], D.padH], [...inner[k + 1], D.padH], T.krulTile);
  return b.done('urinal-krul');
}

/**
 * The ride's base lift over the bare relief (user 2026-11-07, "still sunk a bit?"): the pavement planes are drawn at
 * roadSurfaces SIDEWALK_TOP (LIFT.raisedBase 0.03 + kerb 0.11 = 0.14 m) and drape up to DRAPE_TOL float 0.03 m over
 * hollows, so furniture placed on the relief lost its plate and lowest 0.14-0.17 m under the paving. 0.15 m puts the
 * 0.04 m plate's top at 0.19 m, over the highest pavement plane. Pinned against SIDEWALK_TOP in streetFurniture.test.ts.
 */
export const RIDE_BASE_LIFT_M = 0.15;
/** Container plates in the ride carry a skirt this far below their base, so a plate on a lower carriageway-level spot (a parking strip at 0.03 m) shows a plinth edge, not a gap. */
export const RIDE_PLATE_SKIRT_M = 0.2;

/**
 * Everything else in the ride reaches this far below its base: a lamp post on a flush grass verge (roadVerges.ts), a lawn
 * or a parking strip stands in the ground, not 12 cm over it. On a pavement the foot is under the paving.
 */
export const RIDE_FOOT_M = 0.14;

/** The ride's mesh: the gallery model with its foot in the ground, plus the plate skirt on containers. */
export function rideModel(id: FurnitureModelId): FurnitureMesh {
  const m = FURNITURE_MODELS[id]();
  if (!id.startsWith('container')) {
    const positions = Float32Array.from(m.positions);
    for (let k = 2; k < positions.length; k += 3) if (Math.abs(positions[k]) < 0.003) positions[k] = -RIDE_FOOT_M;
    return { ...m, positions };
  }
  const b = new Builder(), G = DIMENSIONS.containerBg;
  const hx = id === 'container-bg' ? G.width / 2 + G.baseOut : DIMENSIONS.container.plate / 2, hy = id === 'container-bg' ? G.depth / 2 + G.baseOut : hx;
  b.box(-hx, -hy, -RIDE_PLATE_SKIRT_M, hx, hy, 0, T.containerPlateEdge, false, false);
  const positions = new Float32Array(m.positions.length + b.p.length), colours = new Float32Array(m.colours.length + b.c.length);
  positions.set(m.positions); positions.set(b.p, m.positions.length); colours.set(m.colours); colours.set(b.c, m.colours.length);
  const normals = m.normals ? Float32Array.from([...m.normals, ...b.n]) : undefined;
  return { ...m, positions, colours, triangles: positions.length / 9, ...(normals ? { normals } : {}) };
}

export const FURNITURE_MODELS: Readonly<Record<FurnitureModelId, () => FurnitureMesh>> = {
  container: () => containerModel('container'), 'container-rest': () => containerModel('container-rest'), 'container-bg': containerBgModel, 'container-glas': () => containerModel('container-glas'), 'container-papier': () => containerModel('container-papier'), 'urinal-krul': krulModel, 'lamp-lantern': lanternModel, 'lamp-pole': poleModel, bin: binModel, 'bike-rack': hoopModel, abri: abriModel, 'ad-column': columnModel,
};
