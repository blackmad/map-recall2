import type {BuildingTools} from './cultural-builders';
import {slab, roofHeightAt, type Frame} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './transvaal-kraaipan-noord-footprints.json';

/**
 *Kraaipanstraat / Schalk Burgerstraat 1921 Transvaalbuurt housing ensemble (Oud-Oost; 9 contiguous BAG panden starting
 * from 0363100012061216, merged via block-complex-prepare.ts --surface-pand --party=shell --foot-to-ground).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/transvaal-kraaipan-noord-brief.md:
 *  - dark red-brown Transvaalbuurt brick (#6d4b3f) under warm terracotta clay pan-tile roofs (#8d4838) and dark flat
 *    terraces (#4f4e4c);
 *  - long street & garden wings (w01-324, w10-54, w12-234, w14-55, court returns): 2 storeys under a deep cantilevered
 *    cream wooden eaves overhang (overstek) above an alternating terracotta-and-buff vertical dentil brick header frieze;
 *    grouped triple navy-blue front doors inside shared cream wooden transom surrounds; wide three-part living-room
 *    casement windows (wide center pane + narrow sidelights) and small square upper stair/landing windows; flush dark
 *    skylights on the street roof slopes;
 *  - six curving cantilevered first-floor timber bay windows (erkers, horizontally clad cream wood #e4dec9) sitting on the
 *    faceted NE & SW bays;
 *  - four paired 5-stepped brick gables (trapgevels) rising behind 1-storey flat-roofed garden extensions that carry a white
 *    fascia coping and black vertical-slat first-floor balcony balustrade, with twin small square white attic windows, iron
 *    wall anchors, dark step copings and a vertical buff sandstone top rib.
 */
const C = {
  brick: 'brick',
  white: 'stone',
  sash: 'frame',
  door: 'blue',
  iron: 'bronze',
  tile: 'red',
  flat: 'slate',
  glass: 'glass',
  dentil: 'concrete',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const GROUND_WIN: [number, number] = [0.82, 2.24];
const FIRST_WIN: [number, number] = [3.68, 5.10];
const SMALL_WIN: [number, number] = [4.25, 4.97];
const DOOR_OPEN: [number, number] = [0.05, 2.55];

const CASEMENT3 = (h: number): OpenOpts => ({
  depth: 0.18,
  edge: 0.08,
  bar: 0.05,
  frame: C.sash,
  cols: 3,
  bars: [h - 0.42],
});

const SMALL_LIGHT = (): OpenOpts => ({
  depth: 0.16,
  edge: 0.08,
  bar: 0.05,
  frame: C.sash,
});

const TRIPLE_DOOR = (): OpenOpts => ({
  depth: 0.24,
  edge: 0.08,
  bar: 0.06,
  frame: C.sash,
  cols: 3,
  bars: [2.04],
  back: C.door,
});

const norm2 = (x: number, z: number): P2 => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};

function makeLine(a: P2, b: P2): {a: P2; b: P2; u: P2; n: P2; len: number} {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  // Outer normal for clockwise ground-plan winding or explicitly verified side (-u[1], u[0]) matches hand-block-walls
  const n: P2 = [-u[1], u[0]];
  return {a, b, u, n, len};
}

/** Add overhanging cream eaves and alternating buff/brick dentil frieze along a low-eaves front. */
function drawEavesAndDentils(b: BuildingTools, F: FR, len: number, eavesY = 6.08) {
  if (len < 1.2) return;
  // Cream cantilevered boxed eaves (overstek)
  slab(b, F.f, len / 2, eavesY - 0.18, len + 0.55, 0.24, 0.72, C.white, -0.04);
  // Dark shadowed soffit lip + alternating buff/terracotta dentil tooth blocks
  for (let t = 0.2; t < len - 0.15; t += 0.32) {
    slab(b, F.f, t, eavesY - 0.42, 0.14, 0.20, 0.06, C.dentil, 0.01);
  }
}

/** Draw black vertical-slat balcony balustrade along top of a 1-storey garden extension. */
function drawExtensionTerrace(b: BuildingTools, F: FR, len: number, topY = 3.22) {
  // White fascia coping
  longBand(b, F, -0.06, len + 0.06, topY - 0.20, topY + 0.02, 0.12, C.white);
  // Black top rail & bottom bar
  slab(b, F.f, len / 2, topY + 0.84, len - 0.08, 0.07, 0.07, C.iron, 0.04);
  slab(b, F.f, len / 2, topY + 0.10, len - 0.08, 0.05, 0.05, C.iron, 0.04);
  // Vertical iron pickets + end posts
  for (let t = 0.08; t <= len - 0.06; t += 0.22) {
    slab(b, F.f, t, topY + 0.08, 0.035, 0.80, 0.04, C.iron, 0.04);
  }
}

/** Add stepped masonry brick parapet piers, coping caps, twin square attic lights & wall anchors to a high gable wall. */
function dressSteppedGable(b: BuildingTools, F: FR, len: number, topY: number) {
  const f = F.f;
  // Stepped brick parapet crown rising to ~12.8 m even where 3DBAG bevels the slope corners
  const cx = len / 2;
  const tiers: [number, number, number][] = [
    [len * 0.92, 9.2, 10.1],
    [len * 0.72, 10.0, 10.9],
    [len * 0.52, 10.8, 11.7],
    [len * 0.34, 11.6, 12.6],
  ];
  for (const [w, y0, y1] of tiers) {
    slab(b, f, cx, y0, w, y1 - y0, 0.32, C.brick, -0.14);
    // Dark rollaag step cap on each shoulder
    slab(b, f, cx, y1 - 0.04, w + 0.08, 0.08, 0.38, C.iron, -0.14);
  }
  // Vertical sandstone vent rib at the center crown (w08-234 / w09-54)
  slab(b, f, cx, 10.9, 0.18, 1.45, 0.08, C.dentil, 0.05);
  // Twin small square white attic windows at y ~ 6.4..7.1 m
  if (len >= 2.2) {
    const dx = Math.min(0.85, len * 0.24);
    for (const s of [cx - dx, cx + dx]) {
      const y0 = 6.35, h = 0.72, w = 0.72;
      slab(b, f, s, y0, w - 0.12, h - 0.12, 0.04, C.glass, 0.04);
      for (const side of [-1, 1]) slab(b, f, s + side * (w / 2 - 0.04), y0, 0.08, h, 0.08, C.sash, 0.04);
      for (const yBar of [y0, y0 + h - 0.08]) slab(b, f, s, yBar, w, 0.08, 0.08, C.sash, 0.04);
    }
    // First-floor balcony door opening onto the flat terrace
    if (topY > 6.5) {
      slab(b, f, cx, 3.35, 0.90, 2.05, 0.04, C.door, 0.03);
      for (const side of [-1, 1]) slab(b, f, cx + side * 0.45, 3.35, 0.08, 2.12, 0.08, C.sash, 0.04);
      slab(b, f, cx, 5.40, 0.98, 0.09, 0.08, C.sash, 0.04);
      slab(b, f, cx, 4.75, 0.86, 0.55, 0.05, C.glass, 0.04);
    }
  }
  // Black iron wall anchors (muurankers)
  for (const rowY of [5.8, 7.7, 9.6]) {
    for (let t = 0.55; t < len - 0.45; t += 1.05) {
      slab(b, f, t, rowY, 0.06, 0.36, 0.05, C.iron, 0.04);
    }
  }
}

export function buildTransvaalKraaipanNoord(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const w01L = makeLine([-0.48, -16.33], [-15.13, -5.75]);
  // Verify normal directions from hand-block-walls: w01 n = [-0.5855, -0.8107]
  const frontW01: Front = {
    tag: 'w01-324',
    a: w01L.a,
    b: w01L.b,
    n: norm2(-0.5855, -0.8107),
    ownEdge: true,
    segs: [{
      s: [0, w01L.len],
      bands: [[99, C.brick]],
      wins: [
        // Left triple navy door + square window over it (s ~ 3.1)
        {s: 3.10, w: 2.35, y: DOOR_OPEN, o: TRIPLE_DOOR()},
        {s: 3.10, w: 0.72, y: SMALL_WIN, o: SMALL_LIGHT()},
        {s: 5.45, w: 0.72, y: SMALL_WIN, o: SMALL_LIGHT()},
        // Center three-part living windows (s ~ 7.7)
        {s: 7.70, w: 2.10, y: GROUND_WIN, o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])},
        {s: 7.70, w: 2.10, y: FIRST_WIN, o: CASEMENT3(FIRST_WIN[1] - FIRST_WIN[0])},
        // Right triple navy door + square windows (s ~ 12.1)
        {s: 12.10, w: 2.35, y: DOOR_OPEN, o: TRIPLE_DOOR()},
        {s: 12.10, w: 0.72, y: SMALL_WIN, o: SMALL_LIGHT()},
        {s: 14.35, w: 0.72, y: SMALL_WIN, o: SMALL_LIGHT()},
        // Rightmost three-part living windows (s ~ 16.35)
        {s: 16.35, w: 2.10, y: GROUND_WIN, o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])},
        {s: 16.35, w: 2.10, y: FIRST_WIN, o: CASEMENT3(FIRST_WIN[1] - FIRST_WIN[0])},
      ],
    }],
    extra: (tools, F) => {
      drawEavesAndDentils(tools, F, w01L.len, 6.08);
      // Brick sills beneath main windows
      for (const s of [7.70, 16.35]) {
        for (const y of [GROUND_WIN[0] - 0.08, FIRST_WIN[0] - 0.08]) slab(tools, F.f, s, y, 2.24, 0.09, 0.12, C.dentil, 0.02);
      }
      // Small black porch lanterns flanking door groups
      for (const s of [1.75, 4.45, 10.75, 13.45]) slab(tools, F.f, s, 2.48, 0.16, 0.24, 0.16, C.iron, 0.05);
      // Flush dark skylights on terracotta slope above
      for (const s of [4.6, 9.8, 14.9]) {
        const yS = roofHeightAt(src.surfaces as never, F.f.origin[0] + F.f.tangent[0] * s - F.f.n[0] * 2.2, F.f.origin[1] + F.f.tangent[1] * s - F.f.n[1] * 2.2);
        if (yS !== null) slab(tools, F.f, s, yS + 0.04, 1.35, 0.14, 1.05, C.iron, -2.2);
      }
    },
  };

  // Entrance bays between projecting cream erkers (w10-54, w14-55, w12-234, plus SW siblings)
  const bayFront = (tag: string, a: P2, b: P2, nx: number, nz: number): Front => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return {
      tag,
      a,
      b,
      n: norm2(nx, nz),
      ownEdge: true,
      segs: [{
        s: [0, len],
        bands: [[99, C.brick]],
        wins: [
          {s: len * 0.5, w: 2.30, y: DOOR_OPEN, o: TRIPLE_DOOR()},
          {s: len * 0.5, w: 0.72, y: SMALL_WIN, o: SMALL_LIGHT()},
        ],
      }],
      extra: (tools, F) => {
        drawEavesAndDentils(tools, F, len, 6.08);
        slab(tools, F.f, len * 0.5, SMALL_WIN[0] - 0.07, 0.84, 0.08, 0.10, C.dentil, 0.02);
      },
    };
  };

  // 1-storey courtyard extensions (w08-234, w09-54, w11-324, w13-325)
  const extFront = (tag: string, a: P2, b: P2, nx: number, nz: number): Front => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return {
      tag,
      a,
      b,
      n: norm2(nx, nz),
      ownEdge: true,
      segs: [{
        s: [0, len],
        bands: [[3.25, C.brick], [99, C.brick]],
        wins: [{s: len * 0.5, w: 2.15, y: GROUND_WIN, o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])}],
      }],
      extra: (tools, F) => {
        drawExtensionTerrace(tools, F, len, 3.22);
      },
    };
  };

  const fronts: Front[] = [
    frontW01,
    bayFront('w10-54', [20.49, -2.51], [17.99, -5.98], 0.8114, -0.5846),
    bayFront('w14-55', [16.37, -8.10], [13.94, -11.57], 0.8191, -0.5736),
    bayFront('w12-234', [-10.90, 14.98], [-8.40, 18.44], -0.8106, 0.5857),
    bayFront('w07b-234', [-15.23, 9.54], [-12.67, 13.03], -0.8090, 0.5878),
    extFront('w08-234', [-15.69, -2.63], [-13.14, 0.95], -0.8136, 0.5814),
    extFront('w09-54', [5.26, -12.43], [2.72, -15.87], 0.8048, -0.5935),
    extFront('w11-324', [8.71, -14.94], [5.26, -12.43], -0.5884, -0.8085),
    extFront('w13-325', [-13.14, 0.95], [-16.62, 3.37], -0.5703, -0.8214),
  ];

  // Track tall stepped-gable backing walls so we can dress them with stepped crowns, coping & attic windows
  const gableFrames: {F: FR; topY: number}[] = [];

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    // Projecting cream-timber bay window fronts (len ~1.5-1.65 m, yt ~5.8-8.1 m)
    if (w.len >= 1.35 && w.len <= 1.75 && w.yb < 0.8 && w.yt >= 5.5 && w.yt <= 8.5) {
      return {
        bands: [[3.25, C.brick], [99, C.white]],
        rows: [
          {y: GROUND_WIN, pitch: 2.0, w: Math.min(1.25, w.len - 0.25), o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])},
          {y: FIRST_WIN, pitch: 2.0, w: Math.min(1.28, w.len - 0.22), o: CASEMENT3(FIRST_WIN[1] - FIRST_WIN[0])},
        ],
        extra: (tools, F) => drawEavesAndDentils(tools, F, w.len, 6.08),
      };
    }
    // Side walls of the 1-storey courtyard extensions (len ~2.1-2.4 m, yt ~3.1-3.4 m)
    if (w.yb < 0.8 && w.yt >= 2.9 && w.yt <= 3.6 && w.len >= 1.8) {
      return {
        bands: [[99, C.brick]],
        rows: [],
        extra: (tools, F) => drawExtensionTerrace(tools, F, w.len, Math.min(3.25, w.yt)),
      };
    }
    // Tall stepped-gable garden walls rising behind the terraces (yt > 9.5 m)
    if (w.yt > 9.5 && w.len >= 2.2) {
      return {
        bands: [[99, C.brick]],
        rows: w.yb < 0.8 ? [{y: GROUND_WIN, pitch: 3.5, w: Math.min(2.0, w.len - 0.6), o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])}] : [],
        extra: (_tools, F) => {
          gableFrames.push({F, topY: w.yt});
        },
      };
    }
    // Long garden & courtyard wings (w02-54, w03-234, w04-144, w05-144, w06-144, w07-237)
    if (w.yb < 0.8 && w.len >= 2.6 && w.yt >= 5.3) {
      return {
        bands: [[99, C.brick]],
        rows: [
          {y: GROUND_WIN, pitch: 3.8, w: 1.95, o: CASEMENT3(GROUND_WIN[1] - GROUND_WIN[0])},
          {y: FIRST_WIN, pitch: 3.8, w: 1.95, o: CASEMENT3(FIRST_WIN[1] - FIRST_WIN[0])},
        ],
        extra: (tools, F) => drawEavesAndDentils(tools, F, w.len, Math.min(6.1, w.yt)),
      };
    }
    return null;
  };

  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brick,
    roof: C.tile,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    shellWallFor: s => (Math.min(...s.rings[0].map(p => p[1])) > 6.5 ? C.brick : undefined),
    zoned: zoneForWall,
    plain: w => w.len < 0.5 || w.yt - w.yb < 1.8,
  });

  // Apply post-pass details on gable walls & horizontal cream bay cheeks
  resetFaces();
  for (const gf of gableFrames) {
    dressSteppedGable(b, gf.F, gf.F.len, gf.topY);
  }
  // Cream upper bands on angled erker cheek facets (0.58-0.75 m wide around the 6 projecting bays)
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ys = r.map(p => p[1]), yb = Math.min(...ys), yt = Math.max(...ys);
    const xs = r.map(p => p[0]), zs = r.map(p => p[2]);
    const len = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    if (yb < 0.8 && yt >= 5.5 && yt <= 8.5 && len >= 0.55 && len <= 0.78) {
      // Check midpoint against known bay regions (x > 10 or x < -6, z > 5)
      const cx = xs.reduce((s, v) => s + v, 0) / xs.length, cz = zs.reduce((s, v) => s + v, 0) / zs.length;
      if ((cx > 11 && cz < 2) || (cx < -6 && cz > 6)) {
        // Vertical cheek panel is already covered cleanly; skip if inward normal
        const a = r[0], c = r[1];
        const dx = c[0] - a[0], dz = c[2] - a[2], L = Math.hypot(dx, dz) || 1;
        const t: P2 = [dx / L, dz / L], n: P2 = [-t[1], t[0]];
        const f: Frame = {origin: [a[0], a[2]], tangent: t, n};
        slab(b, f, L * 0.5, 3.25, L + 0.04, 2.75, 0.04, C.white, 0.01);
        slab(b, f, L * 0.5, 3.70, L * 0.58, 1.38, 0.06, C.glass, 0.03);
      }
    }
  }
  flushFaces(b);
}
