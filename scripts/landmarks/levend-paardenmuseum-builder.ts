import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {edgesOf, lodSurfaces, ringPoints, type Edge, type LodSurface} from './civic-kit';
import source from './levend-paardenmuseum-footprints.json';

/**
 * Hollandsche Manege (1882, A.L. van Gendt), home of the Levend Paardenmuseum:
 * BAG pand 0363100012074454, rijksmonument 5908.
 *
 * The complex is "inpandig": the Vondelstraat 140 front is a house over the
 * passage (ring edge E13), the long courtyard wall E2 is the stable/balcony
 * range, and the riding hall's brick gable E3 faces the Overtoom court. Photo
 * evidence and the signature inventory are in
 * scripts/landmarks/levend-paardenmuseum-{brief.md,inventory.json}; the
 * elevation counts in -elevations.json.
 *
 * Massing is the exact BAG ring + 3DBAG LoD2.2 solid, except the north gable:
 * 3DBAG models E3 as a rectangle to the ridge (a wall-coloured cap standing
 * above the roof planes), while recording_2025-07-31_06-59-14_01643 shows a
 * shallow parapet gable with a white coping. That wall surface is dropped and
 * rebuilt as a symmetric triangular prism.
 *
 * Local metres: x east, z south, y up from maaiveld (pand anchor = ring bbox
 * centre). Wall detail is authored in a per-edge frame (t along the wall,
 * y up, off outward) so every number below is a facade measurement.
 */

/** BAG address point of Vondelstraat 140 in local metres; it sits on E13. */
export const MANEGE_ADDRESS_POINT = [26.2, 33.7];

type Col = Parameters<BuildingTools['add']>[1];

interface Frame {
  o: T.Vector2; u: T.Vector2; n: T.Vector2; L: number; angle: number;
}
const frameOf = (e: Edge): Frame => ({o: e.p, u: e.u, n: e.out, L: e.len, angle: e.angle});

/** Local (t, y, off) -> world: t east along the wall, y up, off outward. */
function matrixOf(f: Frame): T.Matrix4 {
  const m = new T.Matrix4().makeBasis(
    new T.Vector3(f.u.x, 0, f.u.y),
    new T.Vector3(0, 1, 0),
    new T.Vector3(f.n.x, 0, f.n.y),
  );
  m.setPosition(f.o.x, 0, f.o.y);
  return m;
}

/** Box centred at (t, yc, off) in the wall frame, optionally rotated about the wall normal. */
function fBox(b: BuildingTools, f: Frame, t: number, yc: number, w: number, h: number, d: number, off: number, c: Col, rot = 0) {
  const g = new T.BoxGeometry(w, h, d);
  if (rot) g.rotateZ(rot);
  g.translate(t, yc, off);
  g.applyMatrix4(matrixOf(f));
  b.add(g, c);
}

/** Extruded (closed) shape: shape x = along the wall, shape y = height, extruded `depth` from `off`. */
function fExtrude(b: BuildingTools, f: Frame, shape: T.Shape, off: number, depth: number, c: Col) {
  const g = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 12, steps: 1});
  g.translate(0, 0, off);
  g.applyMatrix4(matrixOf(f));
  b.add(g, c);
}

/** Flat shape on the wall plane at `off` (ShapeGeometry normals are +Z = outward). */
function fFlat(b: BuildingTools, f: Frame, shape: T.Shape, off: number, c: Col) {
  const g = new T.ShapeGeometry(shape, 12);
  g.translate(0, 0, off);
  g.applyMatrix4(matrixOf(f));
  b.add(g, c);
}

/** Arc band (closed solid) between radius r and r+band over a0..a1; a full turn becomes a ring with a hole. */
function arcBand(b: BuildingTools, f: Frame, cx: number, cy: number, r: number, band: number, a0: number, a1: number, off: number, depth: number, c: Col) {
  const shape = new T.Shape();
  if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6) {
    shape.absarc(cx, cy, r + band, 0, Math.PI * 2, false);
    const inner = new T.Path();
    inner.absarc(cx, cy, r, 0, Math.PI * 2, false);
    shape.holes.push(inner);
  } else {
    shape.absarc(cx, cy, r + band, a0, a1, false);
    shape.absarc(cx, cy, r, a1, a0, true);
    shape.closePath();
  }
  fExtrude(b, f, shape, off, depth, c);
}

/** Round-arched opening outline, sill at `sill`, `h` tall including the semicircular head of radius w/2. */
function archOutline(cx: number, sill: number, w: number, h: number, path: T.Shape | T.Path) {
  const r = w / 2, spring = sill + h - r;
  path.moveTo(cx - r, sill);
  path.lineTo(cx + r, sill);
  path.lineTo(cx + r, spring);
  path.absarc(cx, spring, r, 0, Math.PI, false);
  path.lineTo(cx - r, sill);
  return path;
}

/** Segmental arch head: the caller has drawn up the left jamb to (cx-half, spring). */
function segmental(path: T.Shape | T.Path, cx: number, half: number, spring: number, rise: number) {
  const R = (half * half + rise * rise) / (2 * rise), cy = spring - (R - rise);
  const a = Math.atan2(R - rise, half), b = Math.atan2(R - rise, -half);
  path.absarc(cx, cy, R, b, a, true);
  path.lineTo(cx + half, spring);
}

/**
 * One tall round-arched two-light window: white ring + sill, dark glass, a
 * centre mullion, a transom at the springing and three fanlight bars.
 * `sill` is the bottom edge, `w`/`h` the opening. Glass sits 6 cm behind the
 * ring's face so the pane reads as recessed.
 */
function archWindow(b: BuildingTools, f: Frame, cx: number, sill: number, w: number, h: number, opts: {frame?: Col; glass?: Col} = {}) {
  const frame = opts.frame ?? 'white', glass = opts.glass ?? 'glass';
  const r = w / 2, spring = sill + h - r, band = 0.09;
  const glassShape = new T.Shape();
  archOutline(cx, sill, w, h, glassShape);
  fFlat(b, f, glassShape, 0.09, glass);
  for (const s of [-1, 1]) fBox(b, f, cx + s * (r + band / 2), (sill + spring) / 2, band, spring - sill, 0.15, 0.075, frame);
  arcBand(b, f, cx, spring, r, band, 0, Math.PI, 0, 0.15, frame);
  fBox(b, f, cx, sill - 0.07, w + 2 * band + 0.16, 0.14, 0.2, 0.07, 'stone');
  // Mullion + transom, and the fanlight bars, stand proud of the pane and stop clear of the ring.
  fBox(b, f, cx, (sill + spring) / 2, 0.06, spring - sill - 0.04, 0.06, 0.17, frame);
  fBox(b, f, cx, spring, w - 0.04, 0.06, 0.06, 0.17, frame);
  for (const a of [Math.PI / 3, Math.PI / 2, (2 * Math.PI) / 3]) {
    const len = r - band - 0.04;
    fBox(b, f, cx + Math.cos(a) * len / 2, spring + Math.sin(a) * len / 2, 0.05, len, 0.06, 0.17, frame, a - Math.PI / 2);
  }
}

/** Round oculus with a white radial surround and four key blocks, on a wall face at `face`. */
function oculus(b: BuildingTools, f: Frame, cx: number, cy: number, r: number, face: number) {
  const shape = new T.Shape();
  shape.absarc(cx, cy, r, 0, Math.PI * 2, false);
  fFlat(b, f, shape, face + 0.06, 'glass');
  arcBand(b, f, cx, cy, r, 0.12, 0, Math.PI * 2, face, 0.12, 'white');
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    fBox(b, f, cx + Math.cos(a) * (r + 0.12), cy + Math.sin(a) * (r + 0.12), 0.2, 0.28, 0.12, face + 0.06, 'white', a - Math.PI / 2);
  }
  // Glazing bars flush with the ring's face (nothing recessed behind a parallel plane).
  fBox(b, f, cx, cy, 0.05, r * 1.8, 0.06, face + 0.09, 'white');
  fBox(b, f, cx, cy, r * 1.8, 0.05, 0.06, face + 0.09, 'white');
}

/** Rectangular two-light sash with surround, sill, optional hood and garland panel. */
function sash(b: BuildingTools, f: Frame, cx: number, sill: number, w: number, h: number, opts: {frame?: Col; hood?: boolean; swag?: boolean} = {}) {
  const frame = opts.frame ?? 'white';
  fBox(b, f, cx, sill + h / 2, w, h, 0.06, 0.03, 'glass');
  for (const s of [-1, 1]) fBox(b, f, cx + s * (w / 2 + 0.07), sill + h / 2, 0.14, h + 0.14, 0.12, 0.05, frame);
  fBox(b, f, cx, sill + h + 0.07, w + 0.28, 0.14, 0.12, 0.05, frame);
  fBox(b, f, cx, sill - 0.06, w + 0.3, 0.12, 0.2, 0.06, 'stone');
  fBox(b, f, cx, sill + h / 2, 0.06, h, 0.1, 0.09, frame);
  fBox(b, f, cx, sill + h * 0.62, w, 0.05, 0.1, 0.09, frame);
  if (opts.hood) fBox(b, f, cx, sill + h + 0.24, w + 0.5, 0.16, 0.24, 0.1, 'stone');
  // Garland under the sill, embedded in the brick so it reads as carved relief.
  if (opts.swag) {
    fBox(b, f, cx, sill - 0.34, 0.94, 0.32, 0.14, 0.03, 'white');
    fBox(b, f, cx, sill - 0.34, 0.32, 0.14, 0.06, 0.09, 'stone');
  }
}

export function buildLevendPaardenmuseum(_w: number, _d: number, b: BuildingTools) {
  const pand = source.pands[0];
  const surfaces = pand.lod22 as LodSurface[];
  const pts = ringPoints(pand.localRing);
  const es = edgesOf(pts);
  // Ring order from the footprint file: E1 3.2 m, E2 44.7 m courtyard wall, E3 19.4 m gable,
  // E4 7.2, E5 9.5, E6 21.2, E7 18.6, E8 16.6, E9 15.7, E10 6.4, E11 22.3, E12 25.2,
  // E13 6.6 Vondelstraat portal, E14 12.0, E15 0.1, E16 13.2, E17 6.1, E18 6.6.
  const E3 = frameOf(es[2]);
  const E13 = frameOf(es[12]);

  /** True 3D area of a 3DBAG polygon (Newell); slivers are dropped so the shell has no stray trim parts. */
function surfaceArea(s: LodSurface) {
  const r = s.rings[0];
  const n = [0, 0, 0];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]);
    n[1] += (a[2] - b[2]) * (a[0] + b[0]);
    n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return Math.hypot(n[0], n[1], n[2]) / 2;
}

/** Highest 3DBAG vertex of a wall surface (metres above maaiveld). */
  const topOf = (s: LodSurface) => {
    let top = 0;
    for (const q of s.rings[0]) top = Math.max(top, q[1]);
    return top;
  };
  /** Ring edge carrying this wall surface: every vertex within 0.25 m of the plane. */
  const edgeOf = (s: LodSurface) => {
    for (let i = 0; i < es.length; i++) {
      if (es[i].len < 1) continue;
      let on = true;
      for (const q of s.rings[0]) {
        const dx = q[0] - es[i].p.x, dz = q[2] - es[i].p.y;
        if (Math.abs(dx * es[i].out.x + dz * es[i].out.y) > 0.25) { on = false; break; }
      }
      if (on) return i;
    }
    return -1;
  };

  /** Massing walls. The gable plane is rebuilt below, so its 3DBAG rectangles are dropped. */
  const onE3 = (s: LodSurface) => {
    let tmin = Infinity, tmax = -Infinity;
    for (const q of s.rings[0]) {
      const dx = q[0] - E3.o.x, dz = q[2] - E3.o.y;
      if (Math.abs(dx * E3.n.x + dz * E3.n.y) > 0.25) return false;
      const t = dx * E3.u.x + dz * E3.u.y;
      tmin = Math.min(tmin, t); tmax = Math.max(tmax, t);
    }
    return tmax > -0.5 && tmin < E3.L + 0.5;
  };
  const walls = surfaces.filter((s) => s.type === 'WallSurface' && !onE3(s) && surfaceArea(s) > 0.2);
  const roofs = surfaces.filter((s) => s.type === 'RoofSurface' && surfaceArea(s) > 1.5);
  // Finish split, read from the three photographed walls: the courtyard and
  // yard ranges are cream lime render (E2's own crop is cream to the full
  // height); the riding hall and the street house are brick above a rendered
  // base. Only tall ranges on the hall/wing planes go brick; the low ranges on
  // the same planes (E11, E12, E16) stay cream.
  const BRICK_EDGES = new Set([3, 4, 10, 11, 12, 13, 15, 16, 17]); // E4 E5 E11 E12 E13 E14 E16 E17 E18
  const isBrick = (s: LodSurface) => {
    const i = edgeOf(s);
    if (i < 0) return true;                        // internal 3DBAG plane: brick, like the volume it belongs to
    return BRICK_EDGES.has(i) && topOf(s) >= 10;
  };
  lodSurfaces(b, walls.filter((s) => !isBrick(s)), ['WallSurface'], 'white');
  lodSurfaces(b, walls.filter(isBrick), ['WallSurface'], 'brick');
  lodSurfaces(b, roofs, ['RoofSurface'], 'slate');

  // ---------------------------------------------------------------- E2: long courtyard wall
  const E2 = frameOf(es[1]);
  const L2 = E2.L;                                  // t from the south corner; north corner at t = L
  fBox(b, E2, L2 / 2, 4.55, L2, 0.16, 0.14, 0.05, 'stone');
  fBox(b, E2, L2 / 2, 10.11, L2, 0.16, 0.18, 0.06, 'white');
  fBox(b, E2, L2 / 2, 10.27, L2, 0.16, 0.28, 0.12, 'white');
  // Fifteen windows, 2.95 m centres, 1.7 m margins (elevations spec).
  const bay = 2.95, margin = (L2 - 14 * bay) / 2;
  for (let i = 0; i < 15; i++) {
    const t = margin + i * bay;
    const narrow = L2 - t < 3.2;                    // narrower first window beside the north corner
    archWindow(b, E2, t, 6.2, narrow ? 0.85 : 1.15, 2.55);
  }
  // One light bracket per bay boundary, under the cornice.
  for (let i = 0; i < 14; i++) {
    const t = margin + (i + 0.5) * bay;
    fBox(b, E2, t, 9.62, 0.3, 0.44, 0.12, 0.06, 'dark');
    fBox(b, E2, t, 9.3, 0.05, 0.55, 0.12, 0.06, 'dark');
  }
  // Stable door in the north bay, under the first window (photo 0006_000590); the plinth stops at it.
  const doorT = L2 - margin, doorHalf = 0.85;   // same axis as the first window, as in the photo
  for (const [a, c] of [[0, doorT - doorHalf], [doorT + doorHalf, L2]]) fBox(b, E2, (a + c) / 2, 0.27, c - a, 0.54, 0.14, 0.05, 'slate');
  fBox(b, E2, doorT, 0.09, 1.6, 0.18, 0.2, 0.07, 'stone');
  fBox(b, E2, doorT, 1.35, 1.3, 2.3, 0.1, 0.09, 'ochre');
  fBox(b, E2, doorT, 2.56, 1.52, 0.14, 0.16, 0.06, 'stone');
  // Two rainwater pipes with hopper heads.
  for (const t of [12.35, 25.2]) {
    fBox(b, E2, t, 4.7, 0.13, 9.2, 0.18, 0.07, 'dark');
    fBox(b, E2, t, 9.05, 0.26, 0.36, 0.2, 0.08, 'dark');
  }

  // ---------------------------------------------------------------- E3: north gable of the riding hall
  const L3 = E3.L, eave = 12.9, apex = 15.3, cap = 0.34;
  // Brick gable up to the coping, then a white coping band along both rakes
  // (inside the silhouette: the earlier proud boxes overhung the wall edge).
  const brickHead = new T.Shape();
  brickHead.moveTo(0, 0); brickHead.lineTo(L3, 0); brickHead.lineTo(L3, eave - cap);
  brickHead.lineTo(L3 / 2, apex - cap); brickHead.lineTo(0, eave - cap); brickHead.closePath();
  fExtrude(b, E3, brickHead, 0, 0.3, 'brick');
  const coping = new T.Shape();
  coping.moveTo(0, eave); coping.lineTo(L3 / 2, apex); coping.lineTo(L3, eave);
  coping.lineTo(L3, eave - cap); coping.lineTo(L3 / 2, apex - cap); coping.lineTo(0, eave - cap); coping.closePath();
  fExtrude(b, E3, coping, 0, 0.34, 'white');
  // Rendered base to the frieze, with the carriage door cut out of it.
  const baseH = 6.6, doorW = 3.1, doorH = 4.4, doorX = L3 / 2, dh = doorW / 2, dSpring = 0.4 + doorH - 0.45;
  const base = new T.Shape();
  base.moveTo(0, 0); base.lineTo(L3, 0); base.lineTo(L3, baseH); base.lineTo(0, baseH); base.closePath();
  const hole = new T.Path();
  hole.moveTo(doorX - dh, 0.4); hole.lineTo(doorX - dh, dSpring);
  segmental(hole, doorX, dh, dSpring, 0.45);
  hole.lineTo(doorX + dh, 0.4); hole.closePath();
  base.holes.push(hole);
  fExtrude(b, E3, base, 0.3, 0.12, 'white');
  // Frieze: two stone courses with a recessed name band between them, then the cornice.
  fBox(b, E3, L3 / 2, 6.67, L3, 0.14, 0.16, 0.36, 'stone');
  fBox(b, E3, L3 / 2, 6.89, L3, 0.08, 0.16, 0.36, 'stone');
  fBox(b, E3, L3 / 2, 6.795, 10.4, 0.09, 0.04, 0.44, 'sandstone');
  fBox(b, E3, L3 / 2, 7.06, L3, 0.14, 0.24, 0.4, 'white');
  // Carriage door: timber leaves in the hole, 12 cm behind the rendered face,
  // with the segmental head over them as a dark timber infill.
  fBox(b, E3, doorX, (0.42 + dSpring) / 2, doorW - 0.1, dSpring - 0.42, 0.04, 0.38, 'ochre');
  const head = new T.Shape();
  head.moveTo(doorX - dh + 0.05, dSpring);
  segmental(head, doorX, dh - 0.05, dSpring, 0.42);
  head.lineTo(doorX + dh - 0.05, dSpring);
  head.closePath();
  fExtrude(b, E3, head, 0.36, 0.04, 'dark');
  // Five oculi at 3.1 m centres, centred on the gable axis, on the brick face.
  for (let i = 0; i < 5; i++) oculus(b, E3, L3 / 2 + (i - 2) * 3.1, 10.2, 0.5, 0.3);
  // Brass plaque and the door lamp.
  fBox(b, E3, 6.6, 2.85, 0.36, 0.46, 0.06, 0.39, 'ochre');
  fBox(b, E3, 6.6, 2.85, 0.26, 0.36, 0.04, 0.44, 'dark');
  fBox(b, E3, doorX, 5.05, 0.22, 0.1, 0.16, 0.38, 'dark');
  fBox(b, E3, doorX, 4.83, 0.16, 0.26, 0.16, 0.44, 'white');

  // ---------------------------------------------------------------- E13: Vondelstraat 140 portal
  const L13 = E13.L;
  const archW = 2.6, archH = 3.7, stoneH = 6.9;
  const portal = new T.Shape();
  portal.moveTo(0, 0); portal.lineTo(L13, 0); portal.lineTo(L13, stoneH); portal.lineTo(0, stoneH); portal.closePath();
  const arch = new T.Path();
  arch.moveTo(L13 / 2 - archW / 2, 0);
  arch.lineTo(L13 / 2 - archW / 2, archH - archW / 2);
  arch.absarc(L13 / 2, archH - archW / 2, archW / 2, Math.PI, 0, true);
  arch.lineTo(L13 / 2 + archW / 2, 0);
  arch.closePath();
  portal.holes.push(arch);
  fExtrude(b, E13, portal, 0.02, 0.14, 'stone');
  const stoneFace = 0.16;
  // Rusticated arch ring, pilasters, lanterns.
  arcBand(b, E13, L13 / 2, archH - archW / 2, archW / 2, 0.3, 0, Math.PI, 0.1, 0.14, 'stone');
  for (const s of [-1, 1]) {
    fBox(b, E13, L13 / 2 + s * (archW / 2 + 0.42), 3.2, 0.5, 4.8, 0.12, stoneFace + 0.04, 'stone');
    fBox(b, E13, L13 / 2 + s * (archW / 2 + 0.42), 5.75, 0.66, 0.22, 0.2, stoneFace + 0.06, 'stone');
    fBox(b, E13, L13 / 2 + s * (archW / 2 + 0.42), 0.55, 0.6, 0.5, 0.18, stoneFace + 0.04, 'dark');
    // Lantern on a scroll bracket.
    fBox(b, E13, L13 / 2 + s * 1.95, 3.82, 0.09, 0.1, 0.5, stoneFace + 0.18, 'dark');
    fBox(b, E13, L13 / 2 + s * 1.95, 3.38, 0.1, 0.72, 0.1, stoneFace + 0.4, 'dark');
    fBox(b, E13, L13 / 2 + s * 1.95, 3.18, 0.26, 0.46, 0.26, stoneFace + 0.4, 'glass');
    fBox(b, E13, L13 / 2 + s * 1.95, 3.03, 0.36, 0.1, 0.36, stoneFace + 0.4, 'dark');
    fBox(b, E13, L13 / 2 + s * 1.95, 3.47, 0.34, 0.12, 0.34, stoneFace + 0.4, 'dark');
  }
  fBox(b, E13, L13 / 2, archH - 0.02, 0.34, 0.5, 0.14, stoneFace + 0.1, 'stone');
  fBox(b, E13, L13 / 2, archH - 0.02, 0.2, 0.3, 0.06, stoneFace + 0.2, 'dark');
  // Passage: the timber leaf stands in the arch, the brick massing shows as the deep reveal around it.
  fBox(b, E13, L13 / 2, 1.52, 1.9, 3.0, 0.1, stoneFace + 0.05, 'ochre');
  fBox(b, E13, L13 / 2, 0.08, archW + 0.6, 0.16, 0.5, stoneFace + 0.06, 'stone');
  // Entablature: frieze with the recessed name band, cornice; the 3DBAG wall carries the top 1.8 m of brick.
  fBox(b, E13, L13 / 2, 6.76, L13, 0.14, 0.12, stoneFace + 0.04, 'stone');
  fBox(b, E13, L13 / 2, 6.98, L13, 0.16, 0.12, stoneFace + 0.04, 'stone');
  fBox(b, E13, L13 / 2, 6.87, 3.2, 0.1, 0.04, stoneFace + 0.08, 'sandstone');
  fBox(b, E13, L13 / 2, 7.12, L13 - 0.06, 0.2, 0.24, stoneFace + 0.07, 'stone');
  // Brick storeys: three bays, two rows, swags and hoods.
  for (const y of [8.4, 12.4]) {
    for (let i = 0; i < 3; i++) sash(b, E13, 1.1 + i * 2.2, y, 1.35, 2.6, {hood: true, swag: true});
    fBox(b, E13, L13 / 2, y - 1.0, L13, 0.12, 0.12, 0.05, 'stone');
  }

  // ---------------------------------------------------------------- rendered base wraps the hall corners (E4, E5)
  // The w04 crop shows the cream band continuing past both gable corners; the
  // two short jogs beside it are carried the same way (inferred continuity).
  for (const i of [3, 4]) {
    const f = frameOf(es[i]);
    fBox(b, f, f.L / 2, baseH / 2, f.L, baseH, 0.14, 0.06, 'white');
  }
}
