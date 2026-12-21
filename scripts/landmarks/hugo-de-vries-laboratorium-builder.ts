import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {holedWall, type HoledOpening} from '../../src/canalRecall/landmarks/holedWall';

type C = Parameters<BuildingTools['add']>[1];

interface FootprintData {
  facadeRing: [number, number][];
  nativeRing: [number, number][];
}

const fpData: FootprintData = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'hugo-de-vries-laboratorium-footprints.json'), 'utf8'),
);

/**
 * Hugo de Vries-laboratorium (J.M. van der Mey, 1910-1915, Plantage Middenlaan 2a, Amsterdam;
 * BAG pand 0363100012170497) and its connected Hortus Botanicus wings within the same BAG pand.
 *
 * Read from Gemeente Amsterdam 2024 leaf-off & 2025 sunlit panoramas (CC BY 4.0):
 * - Central Entrance Pavilion (w13-345, w18-345, w19-346): recording_2025-06-19_06-21-49_00679,
 *   _02102, _02104; b_20241218_1119_Track06_Sphere_00235, _00234, _00236.
 * - Flanking Amsterdam School Brick Lab Wings (w06-346, w07-346, w10-255, w11-75):
 *   recording_2025-06-19_04-38-42_02100, _02105, _02093, _02114; b_20241218_1119_Track06_Sphere_00232, _00238.
 * - Symmetrical Pale-Stucco 5-Bay Wings with Crimson Tile Spandrels & Far-West Cottage / Far-East
 *   Octagonal Conservatory (w01-345, w02-346, w04-166, w14-165, w17-75):
 *   recording_2025-06-19_04-38-42_02096, _02109, _02128; b_20241218_1119_Track06_Sphere_00228, _00241;
 *   b_20241210_1246_Track24_Sphere_00158.
 *
 * Native coordinates: +X east, +Z south, +Y up from 3DBAG ground (+1.237 m NAP).
 */
export function buildHugoDeVriesLaboratorium(b: BuildingTools) {
  const {add} = b;
  const ring = fpData.facadeRing;

  const v2sub = (a: [number, number], c: [number, number]): [number, number] => [a[0] - c[0], a[1] - c[1]];
  const v2len = (v: [number, number]) => Math.hypot(v[0], v[1]);
  const v2norm = (v: [number, number]): [number, number] => {
    const l = v2len(v) || 1;
    return [v[0] / l, v[1] / l];
  };

  interface WallFrame {
    origin: [number, number];
    tangent: [number, number];
    normal: [number, number];
    len: number;
  }

  const makeWall = (a: [number, number], end: [number, number]): WallFrame => {
    const d = v2sub(end, a);
    const len = v2len(d);
    const tangent = v2norm(d);
    const normal: [number, number] = [-tangent[1], tangent[0]];
    return {origin: a, tangent, normal, len};
  };

  const edgeWall = (idx: number): WallFrame =>
    makeWall(ring[idx], ring[(idx + 1) % ring.length]);

  const subWall = (w: WallFrame, t0: number, t1: number): WallFrame => ({
    origin: [w.origin[0] + t0 * w.tangent[0], w.origin[1] + t0 * w.tangent[1]],
    tangent: w.tangent,
    normal: w.normal,
    len: t1 - t0,
  });

  const toWorld = (w: WallFrame, t: number, y: number, o: number): [number, number, number] => [
    w.origin[0] + t * w.tangent[0] + o * w.normal[0],
    y,
    w.origin[1] + t * w.tangent[1] + o * w.normal[1],
  ];

  // Building-aligned (u, v) frame: origin at center of front entrance (e32), +u East (75°), +v South (165°)
  const p32a = ring[32];
  const p32b = ring[33];
  const uLen = Math.hypot(p32a[0] - p32b[0], p32a[1] - p32b[1]);
  const ux = (p32a[0] - p32b[0]) / uLen;
  const uz = (p32a[1] - p32b[1]) / uLen;
  const vx = -uz;
  const vz = ux;
  const ox = (p32a[0] + p32b[0]) / 2;
  const oz = (p32a[1] + p32b[1]) / 2;

  const uvToXZ = (u: number, v: number): [number, number] => [
    ox + u * ux + v * vx,
    oz + u * uz + v * vz,
  ];

  const uvToWorld = (u: number, y: number, v: number): [number, number, number] => [
    ox + u * ux + v * vx,
    y,
    oz + u * uz + v * vz,
  ];

  const addQuads = (quads: [number, number, number][][], c: C) => {
    if (!quads.length) return;
    const pos: number[] = [];
    for (const q of quads) {
      for (const idx of [0, 1, 2, 0, 2, 3]) {
        pos.push(q[idx][0], q[idx][1], q[idx][2]);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, c);
  };

  const addTris = (tris: [number, number, number][][], c: C) => {
    if (!tris.length) return;
    const pos: number[] = [];
    for (const tri of tris) {
      for (const p of tri) pos.push(p[0], p[1], p[2]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, c);
  };

  const wallBox = (
    w: WallFrame,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    o0: number,
    o1: number,
    c: C,
  ) => {
    if (t1 - t0 < 1e-4 || y1 - y0 < 1e-4 || o1 - o0 < 1e-4) return;
    const p = (t: number, y: number, o: number) => toWorld(w, t, y, o);
    addQuads(
      [
        [p(t0, y0, o1), p(t1, y0, o1), p(t1, y1, o1), p(t0, y1, o1)],
        [p(t1, y0, o0), p(t0, y0, o0), p(t0, y1, o0), p(t1, y1, o0)],
        [p(t0, y1, o1), p(t1, y1, o1), p(t1, y1, o0), p(t0, y1, o0)],
        [p(t0, y0, o0), p(t1, y0, o0), p(t1, y0, o1), p(t0, y0, o1)],
        [p(t1, y0, o1), p(t1, y0, o0), p(t1, y1, o0), p(t1, y1, o1)],
        [p(t0, y0, o0), p(t0, y0, o1), p(t0, y1, o1), p(t0, y1, o0)],
      ],
      c,
    );
  };

  const uvBox = (
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    v0: number,
    v1: number,
    c: C,
    skipBottom = false,
  ) => {
    if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4 || v1 - v0 < 1e-4) return;
    const p = (u: number, y: number, v: number) => uvToWorld(u, y, v);
    const quads: [number, number, number][][] = [
      [p(u1, y0, v0), p(u0, y0, v0), p(u0, y1, v0), p(u1, y1, v0)],
      [p(u0, y0, v1), p(u1, y0, v1), p(u1, y1, v1), p(u0, y1, v1)],
      [p(u0, y1, v1), p(u1, y1, v1), p(u1, y1, v0), p(u0, y1, v0)],
      [p(u1, y0, v1), p(u1, y0, v0), p(u1, y1, v0), p(u1, y1, v1)],
      [p(u0, y0, v0), p(u0, y0, v1), p(u0, y1, v1), p(u0, y1, v0)],
    ];
    if (!skipBottom) {
      quads.push([p(u0, y0, v0), p(u1, y0, v0), p(u1, y0, v1), p(u0, y0, v1)]);
    }
    addQuads(quads, c);
  };

  /** Closed flat roof slab: top face in roof material, sides + bottom in greyBrick (0 holes, 0 inverted roof). */
  const flatRoofCap = (u0: number, u1: number, y: number, v0: number, v1: number, c: C) => {
    const p = (u: number, yy: number, v: number) => uvToWorld(u, yy, v);
    const y0 = y - 0.35;
    addQuads([[p(u0, y, v1), p(u1, y, v1), p(u1, y, v0), p(u0, y, v0)]], c);
    addQuads(
      [
        [p(u1, y0, v0), p(u0, y0, v0), p(u0, y, v0), p(u1, y, v0)],
        [p(u0, y0, v1), p(u1, y0, v1), p(u1, y, v1), p(u0, y, v1)],
        [p(u1, y0, v1), p(u1, y0, v0), p(u1, y, v0), p(u1, y, v1)],
        [p(u0, y0, v0), p(u0, y0, v1), p(u0, y, v1), p(u0, y, v0)],
        [p(u0, y0, v0), p(u1, y0, v0), p(u1, y0, v1), p(u0, y0, v1)],
      ],
      'greyBrick',
    );
  };

  const solidPrism = (pts: [number, number][], y0: number, y1: number, c: C) => {
    const sh = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)));
    const g = new T.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false});
    g.rotateX(Math.PI / 2);
    g.translate(0, y1, 0);
    add(g, c);
  };

  /**
   * Emit a holedWall in wall-local coordinates.
   * For long walls (len > 9 m), pass splitTs (safe t values between openings) to emit
   * adjacent sub-walls so no single open boundary loop exceeds the 30 m audit threshold.
   */
  const emitHoledWall = (
    w: WallFrame,
    y0: number,
    y1: number,
    openings: (HoledOpening & {backMat?: C; revealMat?: C})[],
    wallMat: C,
    defaultRevealMat: C = wallMat,
    defaultBackMat: C = 'glass',
    splitTs: number[] = [],
  ) => {
    const cuts = [0, ...splitTs.filter(t => t > 0.2 && t < w.len - 0.2), w.len].sort((a, b) => a - b);
    for (let s = 0; s + 1 < cuts.length; s++) {
      const tA = cuts[s];
      const tB = s + 1 < cuts.length - 1 ? cuts[s + 1] - 0.004 : cuts[s + 1];
      const sw = subWall(w, tA, tB);
      const subOps = openings
        .filter(op => op.t1 > tA + 1e-4 && op.t0 < tB - 1e-4)
        .map(op => ({...op, t0: op.t0 - tA, t1: op.t1 - tA}));
      // Also split horizontally at a safe y-cut when perimeter 2*(len + H) > 26 m so no open boundary loop > 30 m
      const yBands: [number, number][] = [];
      if (2 * (sw.len + (y1 - y0)) > 26 && y1 - y0 > 8.0) {
        // Find a safe y cut not intersecting any opening (prefer ~5.2 m)
        const candidates = [5.2, 5.5, 4.9, 6.0, 4.6, 5.8, 10.1];
        const yCut = candidates.find(yc => yc > y0 + 2.0 && yc < y1 - 2.0 && !subOps.some(op => op.y0 < yc && op.y1 > yc));
        if (yCut !== undefined) {
          yBands.push([y0, yCut - 0.004], [yCut, y1]);
        } else {
          yBands.push([y0, y1]);
        }
      } else {
        yBands.push([y0, y1]);
      }
      for (const [by0, by1] of yBands) {
        const bandOps = subOps.filter(op => op.y1 > by0 + 1e-4 && op.y0 < by1 - 1e-4);
        const hw = holedWall(sw.len, by0, by1, bandOps);
        const mapQ = (q: {pts: [number, number, number][]}) =>
          q.pts.map(([t, y, o]) => toWorld(sw, t, y, o));
        addQuads(hw.face.map(mapQ), wallMat);
        for (let i = 0; i < bandOps.length; i++) {
          const op = bandOps[i];
          if (hw.reveals[i].length) addQuads(hw.reveals[i].map(mapQ), op.revealMat ?? defaultRevealMat);
          addQuads([mapQ(hw.backs[i])], op.backMat ?? defaultBackMat);
        }
      }
    }
  };

  /**
   * Add a 3D wooden/stone window frame + mullions inside a cut-in opening.
   * Placed at -depth + 0.055 .. -depth + 0.125 so zero z-fighting with glass (-depth) or wall (0).
   */
  const addWindowFrame = (
    w: WallFrame,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    depth: number,
    opts: {
      cols?: number;
      rows?: number;
      frameMat?: C;
      mullionMat?: C;
      fT?: number;
    } = {},
  ) => {
    const fT = opts.fT ?? 0.065;
    const frameMat = opts.frameMat ?? 'frame';
    const mullionMat = opts.mullionMat ?? frameMat;
    const oBack = -depth + 0.055;
    const oFront = Math.min(-0.045, oBack + 0.075);
    const oBarFront = oBack + 0.045;

    wallBox(w, t0, t1, y0, y0 + fT, oBack, oFront, frameMat);
    wallBox(w, t0, t1, y1 - fT, y1, oBack, oFront, frameMat);
    wallBox(w, t0, t0 + fT, y0 + fT, y1 - fT, oBack, oFront, frameMat);
    wallBox(w, t1 - fT, t1, y0 + fT, y1 - fT, oBack, oFront, frameMat);

    const iw0 = t0 + fT;
    const iw1 = t1 - fT;
    const iy0 = y0 + fT;
    const iy1 = y1 - fT;
    const cols = opts.cols ?? 2;
    const rows = opts.rows ?? 2;
    const mW = 0.042;

    if (cols > 1) {
      for (let c = 1; c < cols; c++) {
        const tm = iw0 + ((iw1 - iw0) * c) / cols;
        wallBox(w, tm - mW / 2, tm + mW / 2, iy0, iy1, oBack, oBarFront, mullionMat);
      }
    }
    if (rows > 1) {
      for (let r = 1; r < rows; r++) {
        const ym = iy0 + ((iy1 - iy0) * r) / rows;
        for (let c = 0; c < cols; c++) {
          const seg0 = c === 0 ? iw0 : iw0 + ((iw1 - iw0) * c) / cols + mW / 2 + 0.002;
          const seg1 = c === cols - 1 ? iw1 : iw0 + ((iw1 - iw0) * (c + 1)) / cols - mW / 2 - 0.002;
          if (seg1 - seg0 > 0.02) {
            wallBox(w, seg0, seg1, ym - 0.026, ym + 0.026, oBack, oBarFront, mullionMat);
          }
        }
      }
    }
  };

  /** Add Amsterdam School dentil brick frieze proud of baseO by >= 0.06 m (zero z-fight). */
  const addDentilFrieze = (w: WallFrame, t0: number, t1: number, y0: number, y1: number, baseO = 0) => {
    const pitch = 0.64;
    if (baseO === 0) {
      // Backing darker frieze band on brick walls (0.06 m proud of wall)
      wallBox(w, t0, t1, y0, y1, 0.06, 0.11, 'greyBrick');
    }
    const toothO0 = baseO === 0 ? 0.11 : baseO;
    const toothO1 = toothO0 + 0.06;
    for (let row = 0; row < 2; row++) {
      const ry0 = y0 + 0.18 + row * 0.44;
      const ry1 = ry0 + 0.18;
      if (ry1 > y1 - 0.08) break;
      const offset = row === 0 ? 0.12 : 0.34;
      for (let t = t0 + offset; t + 0.14 < t1 - 0.08; t += pitch) {
        wallBox(w, t, t + 0.14, ry0, ry1, toothO0, toothO1, baseO === 0 ? 'brick' : 'greyBrick');
      }
    }
  };

  const addLabWindowBay = (
    w: WallFrame,
    tCenter: number,
    bayW: number,
    ops: (HoledOpening & {backMat?: C; revealMat?: C})[],
    opts: {continuous?: boolean; includeBasement?: boolean; spandrelY0?: number; spandrelY1?: number} = {},
  ) => {
    const t0 = tCenter - bayW / 2;
    const t1 = tCenter + bayW / 2;
    const depth = 0.24;

    if (opts.includeBasement) {
      ops.push({t0: t0 + 0.12, t1: t1 - 0.12, y0: 0.08, y1: 0.72, depth: 0.20, backMat: 'dark', revealMat: 'stone'});
    }

    if (opts.continuous) {
      ops.push({t0, t1, y0: 1.15, y1: 9.85, depth, revealMat: 'brick'});
    } else {
      const sy0 = opts.spandrelY0 ?? 4.75;
      const sy1 = opts.spandrelY1 ?? 6.25;
      ops.push({t0, t1, y0: 1.15, y1: sy0, depth, revealMat: 'brick'});
      ops.push({t0, t1, y0: sy1, y1: 9.85, depth, revealMat: 'brick'});
    }
  };

  const dressLabWindowBay = (
    w: WallFrame,
    tCenter: number,
    bayW: number,
    opts: {continuous?: boolean; spandrelY0?: number; spandrelY1?: number} = {},
  ) => {
    const t0 = tCenter - bayW / 2;
    const t1 = tCenter + bayW / 2;
    const depth = 0.24;
    const sy0 = opts.spandrelY0 ?? 4.75;
    const sy1 = opts.spandrelY1 ?? 6.25;

    // Stone sill at bottom of bay (proud of wall, never coplanar with reveal)
    wallBox(w, t0 - 0.08, t1 + 0.08, 1.00, 1.14, 0.02, 0.13, 'stone');
    // Continuous central limestone mullion
    wallBox(w, tCenter - 0.08, tCenter + 0.08, 1.15, 9.85, -depth + 0.06, 0.06, 'stone');

    if (opts.continuous) {
      const tiers = [1.15, 2.55, 4.45, 6.05, 7.65, 9.85];
      for (let i = 1; i < tiers.length - 1; i++) {
        // Split transoms left & right of central mullion to eliminate coplanar overlap
        wallBox(w, t0 - 0.04, tCenter - 0.085, tiers[i] - 0.065, tiers[i] + 0.065, -depth + 0.06, 0.08, 'stone');
        wallBox(w, tCenter + 0.085, t1 + 0.04, tiers[i] - 0.065, tiers[i] + 0.065, -depth + 0.06, 0.08, 'stone');
      }
      for (let i = 0; i < tiers.length - 1; i++) {
        addWindowFrame(w, t0 + 0.02, tCenter - 0.09, tiers[i] + 0.07, tiers[i + 1] - 0.07, depth, {
          cols: 2,
          rows: 2,
          fT: 0.055,
        });
        addWindowFrame(w, tCenter + 0.09, t1 - 0.02, tiers[i] + 0.07, tiers[i + 1] - 0.07, depth, {
          cols: 2,
          rows: 2,
          fT: 0.055,
        });
      }
    } else {
      // Ground floor transom split around central mullion
      wallBox(w, t0 - 0.04, tCenter - 0.085, 2.48, 2.62, -depth + 0.06, 0.08, 'stone');
      wallBox(w, tCenter + 0.085, t1 + 0.04, 2.48, 2.62, -depth + 0.06, 0.08, 'stone');
      addWindowFrame(w, t0 + 0.02, tCenter - 0.09, 1.16, 2.47, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, tCenter + 0.09, t1 - 0.02, 1.16, 2.47, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, t0 + 0.02, tCenter - 0.09, 2.63, sy0 - 0.02, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, tCenter + 0.09, t1 - 0.02, 2.63, sy0 - 0.02, depth, {cols: 2, rows: 2, fT: 0.055});

      // Spandrel stone bands (split around mullion, proud of wall) + slotted darker brick panels
      wallBox(w, t0 - 0.04, tCenter - 0.085, sy0 + 0.01, sy0 + 0.13, 0.02, 0.11, 'stone');
      wallBox(w, tCenter + 0.085, t1 + 0.04, sy0 + 0.01, sy0 + 0.13, 0.02, 0.11, 'stone');
      wallBox(w, t0 - 0.04, tCenter - 0.085, sy1 - 0.13, sy1 - 0.01, 0.02, 0.11, 'stone');
      wallBox(w, tCenter + 0.085, t1 + 0.04, sy1 - 0.13, sy1 - 0.01, 0.02, 0.11, 'stone');
      wallBox(w, t0 + 0.04, tCenter - 0.09, sy0 + 0.14, sy1 - 0.14, 0.06, 0.12, 'greyBrick');
      wallBox(w, tCenter + 0.09, t1 - 0.04, sy0 + 0.14, sy1 - 0.14, 0.06, 0.12, 'greyBrick');

      // First floor transom split around central mullion
      wallBox(w, t0 - 0.04, tCenter - 0.085, 7.68, 7.82, -depth + 0.06, 0.08, 'stone');
      wallBox(w, tCenter + 0.085, t1 + 0.04, 7.68, 7.82, -depth + 0.06, 0.08, 'stone');
      addWindowFrame(w, t0 + 0.02, tCenter - 0.09, sy1 + 0.02, 7.67, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, tCenter + 0.09, t1 - 0.02, sy1 + 0.02, 7.67, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, t0 + 0.02, tCenter - 0.09, 7.83, 9.83, depth, {cols: 2, rows: 2, fT: 0.055});
      addWindowFrame(w, tCenter + 0.09, t1 - 0.02, 7.83, 9.83, depth, {cols: 2, rows: 2, fT: 0.055});
    }

    // Segmental brick arch brow & 3 limestone springer/keystone blocks above y = 9.85 m
    wallBox(w, t0 - 0.06, t0 + 0.24, 9.85, 10.16, 0.06, 0.13, 'stone');
    wallBox(w, tCenter - 0.12, tCenter + 0.12, 9.85, 10.22, 0.06, 0.13, 'stone');
    wallBox(w, t1 - 0.24, t1 + 0.06, 9.85, 10.16, 0.06, 0.13, 'stone');
    wallBox(w, t0 + 0.25, tCenter - 0.13, 9.88, 10.20, 0.06, 0.11, 'greyBrick');
    wallBox(w, tCenter + 0.13, t1 - 0.25, 9.88, 10.20, 0.06, 0.11, 'greyBrick');
  };

  /** Build one of the two symmetrical 5-bay pale-stucco & dark-brick-framed wings. */
  const buildStuccoFiveBayWall = (w: WallFrame, H: number) => {
    const borderW = 1.65;
    const innerW = w.len - 2 * borderW;
    const bayStep = innerW / 5;
    const winW = 1.62;
    const depth = 0.22;

    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const bayCenters: number[] = [];
    for (let i = 0; i < 5; i++) {
      const tc = borderW + (i + 0.5) * bayStep;
      bayCenters.push(tc);
      const t0 = tc - winW / 2;
      const t1 = tc + winW / 2;
      if (i === 2) {
        ops.push({t0, t1, y0: 0.20, y1: 3.15, depth: 0.34, backMat: 'dark', revealMat: 'concrete'});
        ops.push({t0, t1, y0: 3.25, y1: 4.15, depth: 0.22, backMat: 'glass', revealMat: 'concrete'});
      } else {
        ops.push({t0, t1, y0: 0.55, y1: 4.15, depth, backMat: 'glass', revealMat: 'concrete'});
      }
      ops.push({t0, t1, y0: 6.55, y1: 9.05, depth, backMat: 'glass', revealMat: 'concrete'});
    }

    // Split wall into 3 clean sections between bays so max open boundary loop < 20 m
    const split1 = (bayCenters[1] + bayCenters[2]) / 2;
    const split2 = (bayCenters[3] + bayCenters[4]) / 2;
    emitHoledWall(w, 0, H, ops, 'concrete', 'concrete', 'glass', [split1, split2]);

    // Stone plinth at base (0.06 m proud)
    wallBox(w, 0, w.len, 0.0, 0.45, 0.06, 0.12, 'stone');

    // Wide dark-brick framing piers left & right + deep brick attic frieze (0.06..0.13 m proud)
    wallBox(w, 0, borderW - 0.12, 0.46, 9.24, 0.06, 0.13, 'brick');
    wallBox(w, w.len - borderW + 0.12, w.len, 0.46, 9.24, 0.06, 0.13, 'brick');
    wallBox(w, 0, w.len, 9.25, H - 0.18, 0.06, 0.13, 'brick');
    addDentilFrieze(w, 0.25, w.len - 0.25, 9.55, H - 0.35, 0.13);
    // Stone coping along top
    wallBox(w, -0.04, w.len + 0.04, H - 0.18, H + 0.04, -0.15, 0.17, 'stone');

    for (let i = 0; i < 5; i++) {
      const tc = bayCenters[i];
      const t0 = tc - winW / 2;
      const t1 = tc + winW / 2;

      if (i === 2) {
        addWindowFrame(w, t0, t1, 0.20, 3.15, 0.34, {cols: 2, rows: 1, frameMat: 'dark', fT: 0.07});
        addWindowFrame(w, t0, t1, 3.25, 4.15, 0.22, {cols: 2, rows: 1, frameMat: 'frame', fT: 0.06});
      } else {
        wallBox(w, t0 - 0.06, t1 + 0.06, 0.46, 0.54, 0.02, 0.12, 'stone');
        addWindowFrame(w, t0, t1, 0.55, 4.15, depth, {cols: 2, rows: 2, frameMat: 'frame', fT: 0.065});
      }

      // Pedimented triangular brick lintel over ground-floor opening
      wallBox(w, t0 - 0.10, t1 + 0.10, 4.18, 4.38, 0.06, 0.13, 'brick');
      wallBox(w, t0 + 0.18, t1 - 0.18, 4.39, 4.54, 0.06, 0.13, 'brick');
      wallBox(w, tc - 0.30, tc + 0.30, 4.55, 4.66, 0.06, 0.13, 'brick');

      // Deep crimson-red glazed tile spandrel panels in odd bays (i = 0, 2, 4)
      if (i % 2 === 0) {
        wallBox(w, t0 + 0.02, tc - 0.035, 4.68, 6.44, 0.06, 0.11, 'red');
        wallBox(w, tc + 0.035, t1 - 0.02, 4.68, 6.44, 0.06, 0.11, 'red');
        wallBox(w, tc - 0.035, tc + 0.035, 4.68, 6.44, 0.06, 0.14, 'copper');
      }

      wallBox(w, t0 - 0.06, t1 + 0.06, 6.46, 6.54, 0.02, 0.11, 'stone');
      addWindowFrame(w, t0, t1, 6.55, 9.05, depth, {cols: 2, rows: 2, frameMat: 'frame', fT: 0.065});
    }
  };

  /** Build the 7-bay pale-stucco South Hortus elevation (w04-166.alt.jpg & symmetric w03-166). */
  const buildHortusSevenBayStucco = (w: WallFrame, H: number) => {
    const margin = 1.05;
    const bayStep = (w.len - 2 * margin) / 7;
    const winW = 1.38;
    const depth = 0.20;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const centers: number[] = [];

    for (let i = 0; i < 7; i++) {
      const tc = margin + (i + 0.5) * bayStep;
      centers.push(tc);
      const t0 = tc - winW / 2;
      const t1 = tc + winW / 2;
      const gY0 = i === 3 ? 2.10 : 0.70;
      ops.push({t0, t1, y0: gY0, y1: 4.40, depth, revealMat: 'concrete'});
      ops.push({t0, t1, y0: 5.55, y1: 9.05, depth, revealMat: 'concrete'});
    }

    const s1 = (centers[1] + centers[2]) / 2;
    const s2 = (centers[4] + centers[5]) / 2;
    emitHoledWall(w, 0, H, ops, 'concrete', 'concrete', 'glass', [s1, s2]);
    // Dark plinth, mid-floor pale stone string course, pale stone cornice (not 'frame')
    wallBox(w, 0, w.len, 0.0, 0.45, 0.06, 0.11, 'greyBrick');
    wallBox(w, -0.04, w.len + 0.04, 4.85, 5.10, 0.06, 0.15, 'stone');
    wallBox(w, -0.06, w.len + 0.06, H - 0.35, H + 0.04, -0.10, 0.22, 'stone');

    for (let i = 0; i < 7; i++) {
      const tc = centers[i];
      const t0 = tc - winW / 2;
      const t1 = tc + winW / 2;
      const gY0 = i === 3 ? 2.10 : 0.70;
      wallBox(w, t0 - 0.05, t1 + 0.05, gY0 - 0.10, gY0 - 0.01, 0.02, 0.11, 'stone');
      addWindowFrame(w, t0, t1, gY0, 4.40, depth, {cols: 2, rows: 2, frameMat: 'frame', fT: 0.06});
      wallBox(w, t0 - 0.05, t1 + 0.05, 5.45, 5.54, 0.02, 0.11, 'stone');
      addWindowFrame(w, t0, t1, 5.55, 9.05, depth, {cols: 2, rows: 2, frameMat: 'frame', fT: 0.06});
    }
  };

  /** Build a brick flank wall with 1 upper 2-column window + 3 square stone vent blocks (w10-255, w11-75). */
  const buildBrickWingFlank = (w: WallFrame, H: number) => {
    const tc = w.len * 0.5;
    const winW = Math.min(2.15, w.len - 1.6);
    const t0 = tc - winW / 2;
    const t1 = tc + winW / 2;
    const depth = 0.24;

    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0, t1, y0: 5.95, y1: 9.75, depth, revealMat: 'brick'},
    ];
    const flankSplits = w.len > 7.5 ? [t0 - 0.25, t1 + 0.25] : [];
    emitHoledWall(w, 0, H, ops, 'brick', 'brick', 'glass', flankSplits);

    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');
    wallBox(w, t0 - 0.08, t1 + 0.08, 5.82, 5.94, 0.02, 0.12, 'stone');
    wallBox(w, tc - 0.07, tc + 0.07, 5.95, 9.75, -depth + 0.06, 0.06, 'stone');
    wallBox(w, t0 - 0.04, tc - 0.075, 7.45, 7.59, -depth + 0.06, 0.08, 'stone');
    wallBox(w, tc + 0.075, t1 + 0.04, 7.45, 7.59, -depth + 0.06, 0.08, 'stone');
    addWindowFrame(w, t0 + 0.02, tc - 0.08, 5.96, 7.44, depth, {cols: 2, rows: 2, fT: 0.055});
    addWindowFrame(w, tc + 0.08, t1 - 0.02, 5.96, 7.44, depth, {cols: 2, rows: 2, fT: 0.055});
    addWindowFrame(w, t0 + 0.02, tc - 0.08, 7.60, 9.74, depth, {cols: 2, rows: 2, fT: 0.055});
    addWindowFrame(w, tc + 0.08, t1 - 0.02, 7.60, 9.74, depth, {cols: 2, rows: 2, fT: 0.055});
    wallBox(w, t0 - 0.08, t1 + 0.08, 9.75, 10.05, 0.06, 0.12, 'stone');

    for (const dx of [-0.65, 0, 0.65]) {
      wallBox(w, tc + dx - 0.14, tc + dx + 0.14, 3.85, 4.13, 0.06, 0.11, 'stone');
    }

    addDentilFrieze(w, 0.20, w.len - 0.20, 10.25, H - 0.28, 0);
    wallBox(w, -0.04, w.len + 0.04, H - 0.20, H + 0.04, -0.15, 0.15, 'stone');
  };

  /** Add ornate wrought-iron floral/monogram grille on flanking pavilion bays ('copper' metal slot). */
  const addWroughtIronMonogram = (w: WallFrame, tc: number, y0: number, y1: number) => {
    const hw = 1.05;
    const ym = (y0 + y1) / 2;
    wallBox(w, tc - hw, tc + hw, y0, y0 + 0.06, 0.06, 0.11, 'copper');
    wallBox(w, tc - hw, tc + hw, y1 - 0.06, y1, 0.06, 0.11, 'copper');
    wallBox(w, tc - hw, tc - hw + 0.06, y0 + 0.06, y1 - 0.06, 0.06, 0.11, 'copper');
    wallBox(w, tc + hw - 0.06, tc + hw, y0 + 0.06, y1 - 0.06, 0.06, 0.11, 'copper');
    wallBox(w, tc - hw * 0.72, tc + hw * 0.72, ym - 0.035, ym + 0.035, 0.06, 0.11, 'copper');
    for (const dx of [-0.55, 0, 0.55]) {
      wallBox(w, tc + dx - 0.035, tc + dx + 0.035, y0 + 0.18, y1 - 0.18, 0.06, 0.11, 'copper');
    }
  };

  // ============================================================================
  // 1. FOUNDATION SKIRT (-0.45..0.00 m) & WATERTIGHT INNER BACKING CORES
  // ============================================================================
  solidPrism(ring, -0.45, 0.0, 'greyBrick');
  // Recessed inner structural cores (closed boxes reaching up into flatRoofCap -> 0 detached, 0 see-through)
  uvBox(-2.20, 2.20, 0.0, 11.50, 0.75, 3.00, 'greyBrick');
  uvBox(-6.50, 6.50, 0.0, 11.95, 2.95, 21.10, 'greyBrick');
  uvBox(-18.30, -8.10, 0.0, 11.30, 3.00, 17.60, 'greyBrick');
  uvBox(8.05, 18.25, 0.0, 11.30, 6.50, 17.60, 'greyBrick');
  uvBox(-36.05, -19.85, 0.0, 11.00, 12.80, 20.70, 'greyBrick');
  uvBox(19.80, 35.45, 0.0, 11.00, 12.80, 20.75, 'greyBrick');
  uvBox(-46.00, -37.55, 0.0, 5.95, 12.80, 17.40, 'greyBrick');
  uvBox(-51.00, -47.00, 0.0, 3.45, 12.80, 17.40, 'greyBrick');
  uvBox(37.00, 40.20, 0.0, 5.55, 13.00, 16.00, 'greyBrick');

  // ============================================================================
  // 2. ZONE A: CENTRAL ENTRANCE PAVILION (e29..e34 North, e09..e17 South)
  // ============================================================================
  const H_CENTER_FRONT = 11.65;
  const H_PAVILION = 12.60;

  // --- e32: Central projecting entrance front (5.40 m, w13-345.jpg) ---
  {
    const w = edgeWall(32);
    const tc = w.len / 2;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: tc - 1.38, t1: tc + 1.38, y0: 0.15, y1: 5.05, depth: 0.55, backMat: 'bronze', revealMat: 'brick'},
      {t0: tc - 1.24, t1: tc + 1.24, y0: 6.45, y1: 10.45, depth: 0.26, backMat: 'glass', revealMat: 'stone'},
    ];
    emitHoledWall(w, 0, H_CENTER_FRONT, ops, 'brick', 'brick', 'glass');

    wallBox(w, 0, tc - 1.38, 0.0, 0.85, 0.06, 0.12, 'stone');
    wallBox(w, tc + 1.38, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');

    wallBox(w, 0.05, 1.05, 0.86, 11.34, 0.06, 0.16, 'brick');
    wallBox(w, w.len - 1.05, w.len - 0.05, 0.86, 11.34, 0.06, 0.16, 'brick');
    wallBox(w, 0.28, 0.82, 9.65, 10.95, 0.16, 0.22, 'greyBrick');
    wallBox(w, w.len - 0.82, w.len - 0.28, 9.65, 10.95, 0.16, 0.22, 'greyBrick');
    wallBox(w, 0.0, 1.15, 11.35, 11.65, 0.0, 0.22, 'stone');
    wallBox(w, w.len - 1.15, w.len, 11.35, 11.65, 0.0, 0.22, 'stone');

    addWindowFrame(w, tc - 1.38, tc + 1.38, 0.15, 2.75, 0.55, {cols: 4, rows: 1, frameMat: 'dark', fT: 0.07});
    wallBox(w, tc - 1.36, tc + 1.36, 2.78, 5.02, -0.44, -0.38, 'glass');
    addWindowFrame(w, tc - 1.38, tc + 1.38, 2.75, 5.05, 0.38, {cols: 5, rows: 3, frameMat: 'dark', fT: 0.06});

    wallBox(w, tc - 1.42, tc + 1.42, 5.05, 5.38, 0.06, 0.14, 'greyBrick');
    wallBox(w, tc - 1.52, tc + 1.52, 5.38, 5.56, 0.0, 0.24, 'stone');
    wallBox(w, tc - 1.24, tc + 1.24, 5.56, 6.32, 0.06, 0.16, 'ochre');
    wallBox(w, tc - 1.36, tc + 1.36, 6.32, 6.45, 0.0, 0.18, 'stone');

    wallBox(w, tc - 0.09, tc + 0.09, 6.45, 10.45, -0.20, 0.08, 'stone');
    wallBox(w, tc - 1.24, tc - 0.095, 7.98, 8.14, -0.20, 0.09, 'stone');
    wallBox(w, tc + 0.095, tc + 1.24, 7.98, 8.14, -0.20, 0.09, 'stone');
    addWindowFrame(w, tc - 1.22, tc - 0.10, 6.47, 7.97, 0.26, {cols: 2, rows: 2, fT: 0.06});
    addWindowFrame(w, tc + 0.10, tc + 1.22, 6.47, 7.97, 0.26, {cols: 2, rows: 2, fT: 0.06});
    addWindowFrame(w, tc - 1.22, tc - 0.10, 8.15, 10.43, 0.26, {cols: 2, rows: 2, fT: 0.06});
    addWindowFrame(w, tc + 0.10, tc + 1.22, 8.15, 10.43, 0.26, {cols: 2, rows: 2, fT: 0.06});

    wallBox(w, tc - 1.44, tc + 1.44, 10.45, 10.82, 0.06, 0.14, 'greyBrick');
    wallBox(w, tc - 1.48, tc + 1.48, 10.82, 11.02, 0.06, 0.20, 'stone');
    wallBox(w, tc - 1.40, tc + 1.40, 11.02, 11.72, 0.06, 0.18, 'ochre');
    wallBox(w, tc - 1.05, tc + 1.05, 11.72, 11.94, 0.06, 0.20, 'stone');
    wallBox(w, tc - 0.55, tc + 0.55, 11.94, 12.10, 0.06, 0.20, 'stone');

    for (let s = 0; s < 4; s++) {
      wallBox(w, tc - 1.45, tc + 1.45, 0.0, 0.16 + (3 - s) * 0.08, 0.06 + s * 0.24, 0.06 + (s + 1) * 0.24, 'stone');
    }
    wallBox(w, tc - 1.72, tc - 1.46, 0.0, 0.55, 0.06, 1.05, 'brick');
    wallBox(w, tc + 1.46, tc + 1.72, 0.0, 0.55, 0.06, 1.05, 'brick');
  }

  for (const idx of [31, 33]) {
    const w = edgeWall(idx);
    emitHoledWall(w, 0, H_CENTER_FRONT, [], 'brick');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.11, 'stone');
    wallBox(w, -0.04, w.len + 0.04, H_CENTER_FRONT - 0.20, H_CENTER_FRONT + 0.04, -0.10, 0.14, 'stone');
  }

  for (const [idx, isEast] of [
    [30, true],
    [34, false],
  ] as [number, boolean][]) {
    const w = edgeWall(idx);
    const tc = w.len * 0.5;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    addLabWindowBay(w, tc, 2.35, ops, {spandrelY0: 4.75, spandrelY1: 6.25});
    emitHoledWall(w, 0, H_PAVILION, ops, 'brick', 'brick', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');
    dressLabWindowBay(w, tc, 2.35, {spandrelY0: 4.75, spandrelY1: 6.25});
    addWroughtIronMonogram(w, tc, 10.35, 11.95);
    const qT0 = isEast ? 0.0 : w.len - 0.52;
    const qT1 = isEast ? 0.52 : w.len;
    wallBox(w, qT0, qT1, 11.45, H_PAVILION - 0.18, 0.06, 0.13, 'stone');
    wallBox(w, -0.04, w.len + 0.04, H_PAVILION - 0.18, H_PAVILION + 0.04, -0.15, 0.15, 'stone');
  }

  {
    const w = edgeWall(29);
    const tc = w.len * 0.5;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: tc - 0.72, t1: tc + 0.72, y0: 1.30, y1: 4.45, depth: 0.22, revealMat: 'brick'},
      {t0: tc - 0.72, t1: tc + 0.72, y0: 6.30, y1: 9.65, depth: 0.22, revealMat: 'brick'},
    ];
    emitHoledWall(w, 0, H_PAVILION, ops, 'brick', 'brick', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.11, 'stone');
    addWindowFrame(w, tc - 0.72, tc + 0.72, 1.30, 4.45, 0.22, {cols: 2, rows: 2});
    addWindowFrame(w, tc - 0.72, tc + 0.72, 6.30, 9.65, 0.22, {cols: 2, rows: 2});
    wallBox(w, -0.04, w.len + 0.04, H_PAVILION - 0.18, H_PAVILION + 0.04, -0.15, 0.14, 'stone');
  }

  for (const idx of [9, 17]) {
    const w = edgeWall(idx);
    const tc = w.len * 0.5;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: tc - 0.70, t1: tc + 0.70, y0: 1.30, y1: 4.45, depth: 0.22, revealMat: 'brick'},
      {t0: tc - 0.70, t1: tc + 0.70, y0: 6.30, y1: 9.65, depth: 0.22, revealMat: 'brick'},
    ];
    emitHoledWall(w, 0, H_PAVILION, ops, 'brick', 'brick', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.11, 'stone');
    addWindowFrame(w, tc - 0.70, tc + 0.70, 1.30, 4.45, 0.22, {cols: 2, rows: 2});
    addWindowFrame(w, tc - 0.70, tc + 0.70, 6.30, 9.65, 0.22, {cols: 2, rows: 2});
    wallBox(w, -0.04, w.len + 0.04, H_PAVILION - 0.18, H_PAVILION + 0.04, -0.15, 0.14, 'stone');
  }
  for (const idx of [10, 16]) {
    const w = edgeWall(idx);
    const tc = w.len * 0.5;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    addLabWindowBay(w, tc, 2.25, ops);
    emitHoledWall(w, 0, H_PAVILION, ops, 'brick', 'brick', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');
    dressLabWindowBay(w, tc, 2.25);
    addDentilFrieze(w, 0.20, w.len - 0.20, 10.45, H_PAVILION - 0.35, 0);
    wallBox(w, -0.04, w.len + 0.04, H_PAVILION - 0.18, H_PAVILION + 0.04, -0.15, 0.15, 'stone');
  }
  for (const idx of [11, 12, 13, 14, 15]) {
    const w = edgeWall(idx);
    const hApse = idx === 13 || idx === 12 || idx === 14 ? 11.65 : H_PAVILION;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    if (w.len > 1.5) {
      const m = 0.28;
      ops.push({t0: m, t1: w.len - m, y0: 1.40, y1: 4.55, depth: 0.22, revealMat: 'brick'});
      ops.push({t0: m, t1: w.len - m, y0: 6.10, y1: 9.75, depth: 0.22, revealMat: 'brick'});
    }
    emitHoledWall(w, 0, hApse, ops, 'brick', 'brick', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.11, 'stone');
    if (w.len > 1.5) {
      const m = 0.28;
      addWindowFrame(w, m, w.len - m, 1.40, 4.55, 0.22, {cols: 2, rows: 2});
      addWindowFrame(w, m, w.len - m, 6.10, 9.75, 0.22, {cols: 2, rows: 2});
    }
    wallBox(w, -0.04, w.len + 0.04, hApse - 0.18, hApse + 0.04, -0.12, 0.14, 'stone');
  }

  // Closed flat roof decks on Central Pavilion (inset >= 0.22 m from all exterior walls -> 0 zfight-tight)
  flatRoofCap(-2.45, 2.45, 11.55, 0.25, 2.25, 'slate');
  flatRoofCap(-7.05, 7.00, 12.12, 2.48, 21.55, 'slate');
  flatRoofCap(-2.35, 2.12, 11.55, 21.80, 22.85, 'slate');

  // Steep 4-sided hipped/pyramidal dark-grey pantile roof (R01/R14/R38/R39 -> 19.90 m)
  {
    const uL = -7.05;
    const uR = 7.05;
    const vN = 2.30;
    const vS = 21.60;
    const yBase = 12.15;
    const yPeak = 19.90;
    const rU0 = -0.95;
    const rU1 = 0.95;
    const rV0 = 9.50;
    const rV1 = 12.80;

    const bNW = uvToWorld(uL, yBase, vN);
    const bNE = uvToWorld(uR, yBase, vN);
    const bSE = uvToWorld(uR, yBase, vS);
    const bSW = uvToWorld(uL, yBase, vS);
    const tNW = uvToWorld(rU0, yPeak, rV0);
    const tNE = uvToWorld(rU1, yPeak, rV0);
    const tSE = uvToWorld(rU1, yPeak, rV1);
    const tSW = uvToWorld(rU0, yPeak, rV1);

    addQuads(
      [
        [bNE, bNW, tNW, tNE],
        [bSW, bSE, tSE, tSW],
        [bSE, bNE, tNE, tSE],
        [bNW, bSW, tSW, tNW],
        [tSW, tSE, tNE, tNW],
      ],
      'slate',
    );
    // Close bottom of pyramidal roof in greyBrick so it is a 100% watertight solid (0 open boundary loops)
    addQuads([[bNW, bNE, bSE, bSW]], 'greyBrick');

    // 4 skylight curbs along the lower North slope (solid copper/stone trim, sitting cleanly above the slope)
    for (const su of [-1.85, -0.62, 0.62, 1.85]) {
      // Slope height at v = 3.0 is y = 12.15 + (3.0 - 2.3)/(9.5 - 2.3) * 7.75 = 12.90 m
      const s0 = uvToWorld(su - 0.44, 12.75, 2.75);
      const s1 = uvToWorld(su + 0.44, 12.75, 2.75);
      const s2 = uvToWorld(su + 0.44, 13.85, 3.75);
      const s3 = uvToWorld(su - 0.44, 13.85, 3.75);
      addQuads([[s1, s0, s3, s2]], 'stone');
      const g0 = uvToWorld(su - 0.34, 12.92, 2.84);
      const g1 = uvToWorld(su + 0.34, 12.92, 2.84);
      const g2 = uvToWorld(su + 0.34, 13.76, 3.62);
      const g3 = uvToWorld(su - 0.34, 13.76, 3.62);
      addQuads([[g1, g0, g3, g2]], 'copper');
    }

    // Slender metal finial / lightning spire at apex (w13-345.thumb.jpg)
    uvBox(-0.14, 0.14, yPeak, yPeak + 0.25, 10.95, 11.35, 'copper', true);
    uvBox(-0.05, 0.05, yPeak + 0.25, yPeak + 1.55, 11.10, 11.20, 'copper', true);
    uvBox(-0.22, 0.22, yPeak + 1.05, yPeak + 1.12, 11.10, 11.20, 'copper', true);
  }

  // ============================================================================
  // 3. ZONE B1 & B2: FLANKING AMSTERDAM SCHOOL BRICK LAB WINGS
  // ============================================================================
  const H_LAB_WING = 11.75;

  // --- e00: West Brick Lab Wing North Front (11.77 m, w06-346.alt.jpg) ---
  {
    const w = edgeWall(0);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const bays = [w.len * 0.20, w.len * 0.50, w.len * 0.80];
    for (const tc of bays) {
      addLabWindowBay(w, tc, 2.35, ops, {continuous: true, includeBasement: true});
    }
    emitHoledWall(w, 0, H_LAB_WING, ops, 'brick', 'brick', 'glass', [w.len * 0.35, w.len * 0.65]);
    wallBox(w, 0, w.len, 0.74, 0.92, 0.06, 0.12, 'stone');
    for (const tc of bays) {
      dressLabWindowBay(w, tc, 2.35, {continuous: true});
    }
    addDentilFrieze(w, 0.25, w.len - 0.25, 10.30, H_LAB_WING - 0.26, 0);
    wallBox(w, -0.04, w.len + 0.04, H_LAB_WING - 0.20, H_LAB_WING + 0.04, -0.15, 0.15, 'stone');
    // NW corner stone turret bracket & flagpole ('stone', not 'frame')
    wallBox(w, w.len - 0.55, w.len + 0.08, 10.75, H_LAB_WING + 0.22, -0.05, 0.20, 'stone');
    wallBox(w, w.len - 0.22, w.len - 0.12, H_LAB_WING + 0.22, H_LAB_WING + 3.40, 0.02, 0.12, 'stone');
  }

  // --- e28: East Brick Lab Wing North Front (11.75 m, w07-346.alt.jpg) ---
  {
    const w = edgeWall(28);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const bays = [w.len * 0.20, w.len * 0.50, w.len * 0.80];
    for (const tc of bays) {
      addLabWindowBay(w, tc, 2.35, ops, {continuous: false});
    }
    emitHoledWall(w, 0, H_LAB_WING, ops, 'brick', 'brick', 'glass', [w.len * 0.35, w.len * 0.65]);
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');
    for (const tc of bays) {
      dressLabWindowBay(w, tc, 2.35, {continuous: false});
    }
    addDentilFrieze(w, 0.25, w.len - 0.25, 10.30, H_LAB_WING - 0.26, 0);
    wallBox(w, -0.04, w.len + 0.04, H_LAB_WING - 0.20, H_LAB_WING + 0.04, -0.15, 0.15, 'stone');
    // NE corner stone turret bracket & flagpole ('stone', not 'frame')
    wallBox(w, -0.08, 0.55, 10.75, H_LAB_WING + 0.22, -0.05, 0.20, 'stone');
    wallBox(w, 0.12, 0.22, H_LAB_WING + 0.22, H_LAB_WING + 3.40, 0.02, 0.12, 'stone');
  }

  buildBrickWingFlank(edgeWall(1), H_LAB_WING);
  buildBrickWingFlank(edgeWall(27), H_LAB_WING);

  for (const idx of [8, 18]) {
    const w = edgeWall(idx);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const bays = [w.len * 0.20, w.len * 0.50, w.len * 0.80];
    for (const tc of bays) addLabWindowBay(w, tc, 2.25, ops);
    emitHoledWall(w, 0, H_LAB_WING, ops, 'brick', 'brick', 'glass', [w.len * 0.35, w.len * 0.65]);
    wallBox(w, 0, w.len, 0.0, 0.85, 0.06, 0.12, 'stone');
    for (const tc of bays) dressLabWindowBay(w, tc, 2.25);
    addDentilFrieze(w, 0.25, w.len - 0.25, 10.30, H_LAB_WING - 0.26, 0);
    wallBox(w, -0.04, w.len + 0.04, H_LAB_WING - 0.20, H_LAB_WING + 0.04, -0.15, 0.15, 'stone');
  }

  // Closed flat roofs on West & East Brick Lab Wings (inset >= 0.22 m from exterior walls)
  flatRoofCap(-18.85, -7.55, 11.48, 2.45, 18.10, 'slate');
  flatRoofCap(7.52, 18.78, 11.48, 6.02, 18.12, 'slate');

  // ============================================================================
  // 4. ZONE C1 & C2: SYMMETRICAL 5-BAY PALE-STUCCO & CRIMSON-SPANDREL WINGS
  // ============================================================================
  const H_STUCCO = 11.45;
  const wE02 = edgeWall(2);
  const wE26 = edgeWall(26);

  buildStuccoFiveBayWall(subWall(wE02, 0, 17.72), H_STUCCO);
  buildStuccoFiveBayWall(subWall(wE26, 5.32, wE26.len), H_STUCCO);
  buildHortusSevenBayStucco(edgeWall(20), H_STUCCO);
  buildHortusSevenBayStucco(edgeWall(6), H_STUCCO);

  for (const idx of [5, 7, 19, 21]) {
    const w = edgeWall(idx);
    const tc = w.len * 0.5;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: tc - 0.65, t1: tc + 0.65, y0: 5.55, y1: 8.95, depth: 0.20, revealMat: 'concrete'},
    ];
    if (w.len > 4.0) {
      ops.push({t0: tc - 0.65, t1: tc + 0.65, y0: 1.05, y1: 4.35, depth: 0.20, revealMat: 'concrete'});
    }
    emitHoledWall(w, 0, H_STUCCO, ops, 'concrete', 'concrete', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.45, 0.06, 0.11, 'stone');
    addWindowFrame(w, tc - 0.65, tc + 0.65, 5.55, 8.95, 0.20, {cols: 2, rows: 2});
    if (w.len > 4.0) {
      addWindowFrame(w, tc - 0.65, tc + 0.65, 1.05, 4.35, 0.20, {cols: 2, rows: 2});
    }
    wallBox(w, -0.04, w.len + 0.04, H_STUCCO - 0.20, H_STUCCO + 0.04, -0.14, 0.15, 'stone');
  }

  // Closed flat roofs + step closure walls (inset >= 0.22 m from exterior walls)
  flatRoofCap(-36.58, -19.32, 11.18, 12.28, 21.20, 'slate');
  flatRoofCap(19.26, 35.98, 11.18, 12.30, 21.28, 'slate');
  uvBox(-36.82, -36.55, 5.95, H_STUCCO - 0.05, 12.35, 17.95, 'brick', true);
  uvBox(35.95, 36.22, 5.65, H_STUCCO - 0.05, 12.35, 16.60, 'brick', true);

  // 3 raised clerestory skylight monitors on both East & West stucco wings (solid concrete + cut-in glass!)
  for (const side of [-1, 1]) {
    for (const du of [22.8, 27.6, 32.4]) {
      const uc = side * du;
      const u0 = uc - 1.50;
      const u1 = uc + 1.50;
      const v0 = 14.30;
      const v1 = 18.70;
      const y0 = 11.18;
      const y1 = 12.48;
      // North & South walls with cut-in clerestory windows
      const wN = makeWall(uvToXZ(u1, v0), uvToXZ(u0, v0));
      const wS = makeWall(uvToXZ(u0, v1), uvToXZ(u1, v1));
      for (const wm of [wN, wS]) {
        const mOps: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
          {t0: 0.22, t1: wm.len - 0.22, y0: y0 + 0.22, y1: y1 - 0.16, depth: 0.16, revealMat: 'concrete'},
        ];
        emitHoledWall(wm, y0, y1, mOps, 'concrete', 'concrete', 'glass');
        addWindowFrame(wm, 0.22, wm.len - 0.22, y0 + 0.22, y1 - 0.16, 0.16, {cols: 2, rows: 1, frameMat: 'stone', fT: 0.045});
      }
      // East & West solid concrete ends + upward-only slate cap
      const wE = makeWall(uvToXZ(u1, v1), uvToXZ(u1, v0));
      const wW = makeWall(uvToXZ(u0, v0), uvToXZ(u0, v1));
      emitHoledWall(wE, y0, y1, [], 'concrete');
      emitHoledWall(wW, y0, y1, [], 'concrete');
      flatRoofCap(u0 - 0.08, u1 + 0.08, y1 + 0.02, v0 - 0.08, v1 + 0.08, 'slate');
    }
  }

  // ============================================================================
  // 5. ZONE D: FAR-WEST HISTORIC COTTAGE ANNEX (right half of e02, e03, e04)
  // ============================================================================
  const H_COTTAGE_EAVES = 6.00;
  const H_COTTAGE_RIDGE = 8.40;
  const H_WEST_FLAT = 3.55;

  {
    const w = subWall(wE02, 17.72, 27.70);
    const depth = 0.20;
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    const gCenters = [1.10, 3.05, 5.00, 6.95, 8.90];
    for (const tc of gCenters) {
      ops.push({t0: tc - 0.56, t1: tc + 0.56, y0: 0.75, y1: 2.85, depth, revealMat: 'concrete'});
    }
    const uCenters = [3.05, 5.00, 6.95];
    for (const tc of uCenters) {
      ops.push({t0: tc - 0.56, t1: tc + 0.56, y0: 3.70, y1: 5.55, depth, revealMat: 'concrete'});
    }
    emitHoledWall(w, 0, H_COTTAGE_EAVES, ops, 'concrete', 'concrete', 'glass', [4.0, 7.9]);
    wallBox(w, 0, w.len, 0.0, 0.45, 0.06, 0.11, 'greyBrick');

    for (const tc of gCenters) {
      wallBox(w, tc - 0.62, tc + 0.62, 0.65, 0.74, 0.02, 0.11, 'stone');
      addWindowFrame(w, tc - 0.56, tc + 0.56, 0.75, 2.85, depth, {cols: 2, rows: 2});
    }
    for (const tc of uCenters) {
      wallBox(w, tc - 0.62, tc + 0.62, 3.60, 3.69, 0.02, 0.11, 'stone');
      addWindowFrame(w, tc - 0.56, tc + 0.56, 3.70, 5.55, depth, {cols: 2, rows: 2});
      wallBox(w, tc - 0.65, tc + 0.65, 5.56, 5.72, 0.06, 0.14, 'stone');
    }

    // Flanking white wooden picket balcony balustrades ('stone', not 'frame')
    for (const [bt0, bt1] of [
      [0.05, 1.95],
      [8.05, 9.90],
    ] as [number, number][]) {
      wallBox(w, bt0, bt1, 3.55, 3.68, 0.06, 0.24, 'stone');
      wallBox(w, bt0, bt1, 4.42, 4.54, 0.06, 0.22, 'stone');
      for (let pt = bt0 + 0.12; pt < bt1 - 0.08; pt += 0.24) {
        wallBox(w, pt, pt + 0.07, 3.68, 4.42, 0.08, 0.18, 'stone');
      }
    }

    // Central cross-gable triangle + scalloped white bargeboards ('stone', not 'frame')
    const gL = toWorld(w, 1.95, H_COTTAGE_EAVES, 0.0);
    const gR = toWorld(w, 8.05, H_COTTAGE_EAVES, 0.0);
    const gTop = toWorld(w, 5.00, H_COTTAGE_RIDGE, 0.0);
    addTris([[gL, gR, gTop]], 'concrete');
    const bargeSteps = 7;
    for (let s = 0; s < bargeSteps; s++) {
      const f = s / bargeSteps;
      const yt = H_COTTAGE_EAVES + (H_COTTAGE_RIDGE - H_COTTAGE_EAVES) * f;
      const tl = 1.85 + (5.00 - 1.85) * f;
      const tr = 8.15 - (8.15 - 5.00) * f;
      wallBox(w, tl - 0.06, tl + 0.44, yt - 0.12, yt + 0.20, 0.06, 0.22, 'stone');
      wallBox(w, tr - 0.44, tr + 0.06, yt - 0.12, yt + 0.20, 0.06, 0.22, 'stone');
    }
    wallBox(w, 4.82, 5.18, H_COTTAGE_RIDGE - 0.18, H_COTTAGE_RIDGE + 0.16, 0.06, 0.24, 'stone');
  }

  {
    const w = subWall(wE02, 27.70, wE02.len);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: 0.70, t1: 1.95, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
      {t0: 2.85, t1: 4.10, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
    ];
    emitHoledWall(w, 0, H_WEST_FLAT, ops, 'concrete', 'concrete', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.40, 0.06, 0.11, 'greyBrick');
    addWindowFrame(w, 0.70, 1.95, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    addWindowFrame(w, 2.85, 4.10, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    wallBox(w, -0.04, w.len + 0.04, H_WEST_FLAT - 0.18, H_WEST_FLAT + 0.04, -0.10, 0.16, 'stone');
  }

  {
    const w = edgeWall(3);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: 1.15, t1: 2.45, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
      {t0: 3.65, t1: 4.95, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
    ];
    emitHoledWall(w, 0, H_WEST_FLAT, ops, 'concrete', 'concrete', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.40, 0.06, 0.11, 'greyBrick');
    addWindowFrame(w, 1.15, 2.45, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    addWindowFrame(w, 3.65, 4.95, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    wallBox(w, -0.04, w.len + 0.04, H_WEST_FLAT - 0.18, H_WEST_FLAT + 0.04, -0.10, 0.16, 'stone');
  }

  {
    const wE04 = edgeWall(4);
    const w1 = subWall(wE04, 0, 4.78);
    const ops1: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: 0.80, t1: 2.00, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
      {t0: 2.80, t1: 4.00, y0: 0.65, y1: 2.70, depth: 0.20, revealMat: 'concrete'},
    ];
    emitHoledWall(w1, 0, H_WEST_FLAT, ops1, 'concrete', 'concrete', 'glass');
    wallBox(w1, 0, w1.len, 0.0, 0.40, 0.06, 0.11, 'greyBrick');
    addWindowFrame(w1, 0.80, 2.00, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    addWindowFrame(w1, 2.80, 4.00, 0.65, 2.70, 0.20, {cols: 2, rows: 2});
    wallBox(w1, -0.04, w1.len + 0.04, H_WEST_FLAT - 0.18, H_WEST_FLAT + 0.04, -0.10, 0.16, 'stone');

    const w2 = subWall(wE04, 4.78, wE04.len);
    const ops2: (HoledOpening & {backMat?: C; revealMat?: C})[] = [];
    for (const tc of [1.4, 3.8, 6.2, 8.6]) {
      ops2.push({t0: tc - 0.56, t1: tc + 0.56, y0: 0.75, y1: 2.85, depth: 0.20, revealMat: 'concrete'});
      ops2.push({t0: tc - 0.56, t1: tc + 0.56, y0: 3.65, y1: 5.45, depth: 0.20, revealMat: 'concrete'});
    }
    emitHoledWall(w2, 0, H_COTTAGE_EAVES, ops2, 'concrete', 'concrete', 'glass', [5.0]);
    wallBox(w2, 0, w2.len, 0.0, 0.45, 0.06, 0.11, 'greyBrick');
    for (const tc of [1.4, 3.8, 6.2, 8.6]) {
      addWindowFrame(w2, tc - 0.56, tc + 0.56, 0.75, 2.85, 0.20, {cols: 2, rows: 2});
      addWindowFrame(w2, tc - 0.56, tc + 0.56, 3.65, 5.45, 0.20, {cols: 2, rows: 2});
    }
    wallBox(w2, -0.04, w2.len + 0.04, H_COTTAGE_EAVES - 0.18, H_COTTAGE_EAVES + 0.04, -0.10, 0.16, 'stone');
  }

  flatRoofCap(-51.35, -46.85, H_WEST_FLAT - 0.02, 12.32, 17.92, 'slate');
  uvBox(-46.82, -46.60, H_WEST_FLAT - 0.02, H_COTTAGE_EAVES, 12.35, 17.90, 'concrete', true);
  {
    const u0 = -46.80;
    const u1 = -36.83;
    const vN = 12.07;
    const vS = 18.18;
    const vM = (vN + vS) / 2;
    const nw = uvToWorld(u0, H_COTTAGE_EAVES, vN);
    const ne = uvToWorld(u1, H_COTTAGE_EAVES, vN);
    const sw = uvToWorld(u0, H_COTTAGE_EAVES, vS);
    const se = uvToWorld(u1, H_COTTAGE_EAVES, vS);
    const rw = uvToWorld(u0, H_COTTAGE_RIDGE, vM);
    const re = uvToWorld(u1, H_COTTAGE_RIDGE, vM);
    addQuads(
      [
        [ne, nw, rw, re],
        [sw, se, re, rw],
      ],
      'slate',
    );
    // Close both gable ends & bottom of cottage saddle roof (100% watertight, 0 open boundary loops)
    addTris([[nw, sw, rw], [se, ne, re]], 'concrete');
    addQuads([[nw, ne, se, sw]], 'greyBrick');
    const cL = uvToWorld(-44.85, H_COTTAGE_EAVES, vN);
    const cR = uvToWorld(-38.75, H_COTTAGE_EAVES, vN);
    const cFrontPeak = uvToWorld(-41.80, H_COTTAGE_RIDGE, vN);
    const cMidPeak = uvToWorld(-41.80, H_COTTAGE_RIDGE, vM);
    addTris(
      [
        [cFrontPeak, cL, cMidPeak],
        [cR, cFrontPeak, cMidPeak],
      ],
      'slate',
    );
  }

  // ============================================================================
  // 6. ZONE E: FAR-EAST NEOCLASSICAL BASE + OCTAGONAL GLAZED CONSERVATORY LANTERN
  // ============================================================================
  const H_EAST_BASE = 5.70;

  {
    const w = subWall(wE26, 0, 5.32);
    emitHoledWall(w, 0, H_EAST_BASE, [], 'concrete');
    wallBox(w, 0, w.len, 0.0, 0.75, 0.06, 0.12, 'stone');
    wallBox(w, 0, w.len, 2.75, 2.95, 0.06, 0.13, 'stone');
    wallBox(w, 0.35, w.len - 0.35, 3.25, 3.35, 0.06, 0.11, 'stone');
    wallBox(w, 0.35, w.len - 0.35, 4.95, 5.05, 0.06, 0.11, 'stone');
    wallBox(w, -0.06, w.len + 0.06, H_EAST_BASE - 0.32, H_EAST_BASE + 0.05, -0.10, 0.26, 'stone');
  }

  {
    const w = edgeWall(22);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: 0.90, t1: 2.35, y0: 1.05, y1: 4.55, depth: 0.20, revealMat: 'concrete'},
      {t0: 2.95, t1: 4.40, y0: 1.05, y1: 4.55, depth: 0.20, revealMat: 'concrete'},
    ];
    emitHoledWall(w, 0, H_EAST_BASE, ops, 'concrete', 'concrete', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.75, 0.06, 0.11, 'stone');
    addWindowFrame(w, 0.90, 2.35, 1.05, 4.55, 0.20, {cols: 2, rows: 3});
    addWindowFrame(w, 2.95, 4.40, 1.05, 4.55, 0.20, {cols: 2, rows: 3});
    wallBox(w, -0.06, w.len + 0.06, H_EAST_BASE - 0.32, H_EAST_BASE + 0.05, -0.10, 0.24, 'stone');
  }
  for (const idx of [23, 24, 25]) {
    const w = edgeWall(idx);
    const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
      {t0: 0.28, t1: w.len - 0.28, y0: 1.05, y1: 4.55, depth: 0.20, revealMat: 'concrete'},
    ];
    emitHoledWall(w, 0, H_EAST_BASE, ops, 'concrete', 'concrete', 'glass');
    wallBox(w, 0, w.len, 0.0, 0.75, 0.06, 0.11, 'stone');
    addWindowFrame(w, 0.28, w.len - 0.28, 1.05, 4.55, 0.20, {cols: 2, rows: 3});
    wallBox(w, -0.06, w.len + 0.06, H_EAST_BASE - 0.32, H_EAST_BASE + 0.05, -0.10, 0.24, 'stone');
  }

  // Upward-only polygonal roof cap on East neoclassical base (inset cleanly inside walls)
  {
    const cPt = uvToWorld(39.6, H_EAST_BASE - 0.02, 14.5);
    const polyPts: [number, number][] = [
      uvToXZ(36.30, 12.22),
      ring[26],
      ring[25],
      ring[24],
      ring[23],
      uvToXZ(36.30, 16.76),
    ];
    // Upward-only polygonal roof cap + bottom closure on East neoclassical base (watertight)
    const cPtBot = uvToWorld(39.6, H_EAST_BASE - 0.30, 14.5);
    const trisTop: [number, number, number][][] = [];
    const trisBot: [number, number, number][][] = [];
    for (let i = 0; i < polyPts.length; i++) {
      const a = polyPts[i];
      const c = polyPts[(i + 1) % polyPts.length];
      trisTop.push([cPt, [c[0], H_EAST_BASE - 0.02, c[1]], [a[0], H_EAST_BASE - 0.02, a[1]]]);
      trisBot.push([cPtBot, [a[0], H_EAST_BASE - 0.30, a[1]], [c[0], H_EAST_BASE - 0.30, c[1]]]);
    }
    addTris(trisTop, 'slate');
    addTris(trisBot, 'greyBrick');
  }

  // Octagonal glazed conservatory lantern drum (solid 'concrete' wall with cut-in 'glass' & 'frame' mullions!)
  {
    const cu = 40.65;
    const cv = 14.50;
    const rad = 2.02;
    const y0 = H_EAST_BASE;
    const y1 = 7.75;
    const yPeak = 9.25;
    const sides = 8;
    const octPts: [number, number][] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides + Math.PI / 8;
      octPts.push(uvToXZ(cu + rad * Math.cos(a), cv + rad * Math.sin(a)));
    }
    const apex = uvToWorld(cu, yPeak, cv);

    for (let i = 0; i < sides; i++) {
      const a = octPts[(i + 1) % sides];
      const c = octPts[i];
      const w = makeWall(a, c);
      const ops: (HoledOpening & {backMat?: C; revealMat?: C})[] = [
        {t0: 0.16, t1: w.len - 0.16, y0: y0 + 0.18, y1: y1 - 0.18, depth: 0.16, revealMat: 'concrete'},
      ];
      emitHoledWall(w, y0, y1, ops, 'concrete', 'concrete', 'glass');
      addWindowFrame(w, 0.16, w.len - 0.16, y0 + 0.18, y1 - 0.18, 0.16, {cols: 2, rows: 2, fT: 0.045});
      addTris(
        [
          [
            [a[0], y1, a[1]],
            [c[0], y1, c[1]],
            apex,
          ],
        ],
        'copper',
      );
    }
    uvBox(cu - 0.08, cu + 0.08, yPeak - 0.05, yPeak + 0.25, cv - 0.08, cv + 0.08, 'copper', true);
    uvBox(cu - 0.035, cu + 0.035, yPeak + 0.25, yPeak + 0.85, cv - 0.035, cv + 0.035, 'copper', true);
  }
}
