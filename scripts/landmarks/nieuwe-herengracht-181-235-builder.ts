import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './nieuwe-herengracht-181-235-footprints.json';

/**
 * Nieuwe Herengracht 181-235 canal ensemble (7 contiguous panden anchored at Rijksmonument 1944 /
 * BAG 0363100012170616).
 *
 * Architectural reading from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/nieuwe-herengracht-181-235-brief.md:
 *  - Main SE Nieuwe Herengracht quay w01-133 (38.0 m):
 *     * Left erker wing s 0..6.33: warm brown brick + 3-storey projecting white timber bay window;
 *     * Four 17c/18c brick neck gables s 6.33..21.99 & 26.70..31.48 with scrolled white sandstone volutes,
 *       hoist beams, raised stone stoeps and slim charcoal iron handrails;
 *     * Pale tan/stone center townhouse s 21.98..26.70 with 3 regular bays + carved white bracketed cornice;
 *     * Right straight-cornice narrow house s 31.48..34.78 + far-right red brick white timber erker wing s 34.78..38.04.
 *  - SW modern wing w03-225 & w04-224: brown brick with continuous white string course & stacked windows.
 */
const C = {
  brick: 'brick',
  red: 'red',
  tan: 'sandstone',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [4.25, 6.95];
const R2: [number, number] = [7.60, 9.60];
const RG: [number, number] = [1.20, 3.55];
const DG: [number, number] = [1.25, 3.70];
const SOU: [number, number] = [0.20, 0.90];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

function neckGableScrolls(b: BuildingTools, F: Front, sL: number, sR: number, yb = 10.9, yt = 15.2) {
  const sC = (sL + sR) / 2;
  const f = (b2: BuildingTools, F2: {f: Parameters<typeof slab>[1]}, s: number, y: number, w: number, h: number) =>
    slab(b2, F2.f, s, y, w, h, 0.16, C.stone, 0.02);
  void b; void F; void f; void sC; void yb; void yt;
}

export function buildNieuweHerengracht181235(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  // Ground pand[2] (s -18.7..-12.4) whose ground surface sits at y=0.8 so facades meet the sidewalk cleanly
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.95 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-133',
    a: [-6.91, 19.13],
    b: [19.03, -8.67],
    n: norm2(0.731, 0.682),
    ownEdge: true,
    segs: [
      // House 0 (s 0..6.33): brown brick left wing + 3-storey white erker bay (drawn in extra)
      {
        s: [0, 6.33],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.15, w: 1.55, y: [1.10, 2.55], o: SASH(2)},
          {s: 3.15, w: 1.35, y: [12.50, 13.95], o: SASH(2)},
        ],
      },
      // House 1 (s 6.33..11.65): brown brick neck gable #1 (stepTop 10.9)
      {
        s: [6.33, 11.65],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.45, w: 1.00, y: RG, o: SASH(2)},
          {s: 9.00, w: 1.15, y: RG, o: SASH(2)},
          {s: 10.65, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 7.35, w: 0.80, y: R1, o: SASH(1)},
          {s: 9.00, w: 1.30, y: R1, o: SASH(2)},
          {s: 10.65, w: 0.80, y: R1, o: SASH(1)},
          {s: 7.35, w: 0.78, y: R2, o: SASH(1)},
          {s: 9.00, w: 1.20, y: R2, o: SASH(2)},
          {s: 10.65, w: 0.78, y: R2, o: SASH(1)},
        ],
      },
      // House 2 (s 11.65..16.83): brown brick neck gable #2 (stepTop 11.1)
      {
        s: [11.65, 16.83],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.15, w: 1.40, y: SOU, o: SASH(2)},
          {s: 13.15, w: 1.90, y: RG, o: SASH(2)},
          {s: 15.55, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 13.15, w: 1.50, y: R1, o: SASH(2)},
          {s: 15.55, w: 1.45, y: R1, o: SASH(2)},
          {s: 13.15, w: 1.40, y: R2, o: SASH(2)},
          {s: 15.55, w: 1.35, y: R2, o: SASH(2)},
        ],
      },
      // House 3 (s 16.83..21.99): warm tan-brown neck gable #3 (split at 20.86, stepTop 11.4)
      {
        s: [16.83, 21.99],
        bands: [[1.10, C.plinth], [99, C.tan]],
        wins: [
          {s: 17.55, w: 0.85, y: RG, o: SASH(1)},
          {s: 18.85, w: 1.25, y: RG, o: SASH(2)},
          {s: 20.15, w: 0.95, y: DG, o: DOOR(C.dark)},
          {s: 17.55, w: 0.78, y: R1, o: SASH(1)},
          {s: 18.85, w: 1.25, y: R1, o: SASH(2)},
          {s: 20.15, w: 0.78, y: R1, o: SASH(1)},
          {s: 17.55, w: 0.75, y: R2, o: SASH(1)},
          {s: 18.85, w: 1.15, y: R2, o: SASH(2)},
          {s: 20.15, w: 0.75, y: R2, o: SASH(1)},
        ],
      },
      // House 4 (s 21.99..26.70): pale stone/sand 3-bay townhouse + classical cornice (split at 24.51, stepTop 11.4 on right)
      {
        s: [21.99, 26.70],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 23.10, w: 1.35, y: DG, o: DOOR(C.dark)},
          {s: 25.10, w: 0.95, y: RG, o: SASH(1)},
          {s: 26.18, w: 0.90, y: RG, o: SASH(1)},
          ...[22.75, 23.90].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(1)}))),
          ...[25.10, 26.18].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(1)}))),
        ],
      },
      // House 5 (s 26.70..31.48): brown brick neck gable #5 (stepTop 11.4)
      {
        s: [26.70, 31.48],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 28.20, w: 1.30, y: SOU, o: SASH(2)},
          {s: 28.20, w: 1.95, y: RG, o: SASH(2)},
          {s: 30.50, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 28.15, w: 1.40, y: R1, o: SASH(2)},
          {s: 30.35, w: 1.35, y: R1, o: SASH(2)},
          {s: 28.15, w: 1.30, y: R2, o: SASH(2)},
          {s: 30.35, w: 1.25, y: R2, o: SASH(2)},
        ],
      },
      // House 6 (s 31.48..38.04): straight white cornice brown house (31.48..34.78) + red/white erker right (34.78..38.04)
      {
        s: [31.48, 34.78],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.25, w: 0.98, y: DG, o: DOOR(C.dark)},
          {s: 33.80, w: 1.20, y: RG, o: SASH(2)},
          ...[32.25, 33.80].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
          ...[32.05, 33.15, 34.25].map(s => ({s, w: 0.68, y: [10.35, 11.95] as [number, number], o: SASH(1)})),
        ],
      },
      {
        s: [34.78, 38.04],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 36.40, w: 1.75, y: [1.05, 2.55], o: SASH(2)},
          {s: 36.40, w: 1.40, y: [11.50, 12.80], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      void neckGableScrolls;
      // 1. White sandstone scrolled neck gables + stepped pediments & loft frames (Houses #1, #2, #3, #5)
      for (const [sL, sR] of [[6.45, 11.55], [11.75, 16.72], [16.95, 21.85], [26.82, 31.35]] as const) {
        const sC = (sL + sR) / 2;
        const neckW = Math.min(2.35, (sR - sL) * 0.46);
        // Side sandstone volute scroll cheeks stepping up along the neck gable
        slab(tools, F.f, sC - neckW / 2 - 0.55, 11.0, 0.95, 0.75, 0.16, C.stone, 0);
        slab(tools, F.f, sC + neckW / 2 + 0.55, 11.0, 0.95, 0.75, 0.16, C.stone, 0);
        slab(tools, F.f, sC - neckW / 2 - 0.18, 12.1, 0.36, 2.20, 0.16, C.stone, 0);
        slab(tools, F.f, sC + neckW / 2 + 0.18, 12.1, 0.36, 2.20, 0.16, C.stone, 0);
        // Top sandstone triangular crest & hoist beam
        slab(tools, F.f, sC, 14.55, neckW + 0.35, 0.55, 0.22, C.stone, 0);
        slab(tools, F.f, sC, 14.85, 0.16, 0.16, 0.85, C.walnut, 0);
        // Attic & loft dark window panes framed in crisp white stone (since shell owns wall above stepTop)
        slab(tools, F.f, sC, 10.65, 1.38, 1.65, 0.14, C.stone, 0);
        slab(tools, F.f, sC, 10.82, 1.05, 1.30, 0.11, C.charcoal, 0.13);
        slab(tools, F.f, sC, 12.85, 0.92, 1.05, 0.14, C.stone, 0);
        slab(tools, F.f, sC, 12.98, 0.65, 0.78, 0.11, C.charcoal, 0.13);
      }

      // 2. Monumental white bracketed console cornice on center stone house #4 & right cornice house #6
      longBand(tools, F, 21.99, 26.70, 12.35, 13.15, 0.34, C.stone);
      for (const sx of [22.15, 23.60, 25.05, 26.52]) slab(tools, F.f, sx, 11.95, 0.24, 0.55, 0.28, C.stone, 0);
      longBand(tools, F, 31.48, 34.78, 12.45, 13.15, 0.30, C.stone);
      slab(tools, F.f, 33.15, 13.18, 0.16, 0.16, 0.90, C.walnut, 0);

      // 3. Left (s 3.15) and far-right (s 36.4) 3-storey white projecting timber erker bays
      for (const [sE, wE, y0, y1] of [[3.15, 4.10, 2.75, 11.45], [36.40, 2.65, 2.85, 11.20]] as const) {
        slab(tools, F.f, sE - wE / 2 + 0.16, y0, 0.30, y1 - y0, 0.68, C.stone, 0);
        slab(tools, F.f, sE + wE / 2 - 0.16, y0, 0.30, y1 - y0, 0.68, C.stone, 0);
        slab(tools, F.f, sE, y0, 0.22, y1 - y0, 0.68, C.stone, 0);
        for (const yBand of [y0, y0 + 2.75, y0 + 5.55, y1 - 0.35]) {
          slab(tools, F.f, sE, yBand, wE + 0.16, 0.34, 0.74, C.stone, 0);
        }
        // Dark glazed window recess backing anchored at wall plane (0.50m vs 0.68m = 18cm depth separation)
        slab(tools, F.f, sE - wE * 0.25, y0 + 0.35, wE * 0.40, y1 - y0 - 0.70, 0.50, C.charcoal, 0);
        slab(tools, F.f, sE + wE * 0.25, y0 + 0.35, wE * 0.40, y1 - y0 - 0.70, 0.50, C.charcoal, 0);
      }

      // 4. Raised stone stoep landings + crisp dark iron railings along canal entries
      for (const [sS, wS] of [[10.65, 1.85], [15.55, 1.80], [21.65, 3.30], [31.35, 2.75]] as const) {
        slab(tools, F.f, sS, 0, wS, 1.12, 1.25, C.plinth, 0);
        slab(tools, F.f, sS, 1.12, wS, 0.08, 1.32, C.stone, 0);
        slab(tools, F.f, sS - wS / 2 + 0.06, 1.20, 0.06, 0.72, 1.20, C.charcoal, 0);
        slab(tools, F.f, sS + wS / 2 - 0.06, 1.20, 0.06, 0.72, 1.20, C.charcoal, 0);
        slab(tools, F.f, sS, 1.88, wS, 0.06, 1.20, C.charcoal, 0);
      }
    },
  };

  // SW brick rear residential wing (w04-224, 10.32 m)
  const fSW10: Front = {
    tag: 'w04-224',
    a: [-14.47, 11.99],
    b: [-6.97, 19.08],
    n: norm2(-0.682, 0.731),
    ownEdge: true,
    segs: [{
      s: [0, 10.32],
      bands: [[99, C.brick]],
      wins: [
        {s: 4.5, w: 1.55, y: [0.25, 2.85], o: DOOR(C.dark)},
        ...[3.1, 3.1, 3.1].map((s, k) => ({s, w: 1.45, y: [[4.05, 6.25], [7.25, 9.45], [10.45, 12.40]][k] as [number, number], o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 10.32, 3.05, 3.32, 0.14, C.stone),
  };

  // SW furthest apartment block wing (w03-225, 9.55 m)
  const fSW12: Front = {
    tag: 'w03-225',
    a: [-25.40, 5.40],
    b: [-18.50, 12.00],
    n: norm2(-0.682, 0.731),
    ownEdge: true,
    segs: [{
      s: [0, 9.55],
      bands: [[99, C.brick]],
      wins: [
        {s: 6.2, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
        ...[1.3, 6.8].flatMap(s => [[4.05, 6.25], [7.25, 9.45], [10.40, 12.20]].map(y => ({s, w: 1.35, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 9.55, 3.05, 3.30, 0.14, C.stone),
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4
    || (w.cz < -10 && w.yt < 8.5)
    || (w.cx > -10 && w.cx < 12 && w.cz > -11 && w.cz < 7 && Math.abs(w.cx * 0.731 + w.cz * 0.682) < 6.5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    // White plastered NE/NW courtyard walls (w02-43, w07-313) vs charcoal band wall (w09-312)
    const isRearPlaster = w.n[0] < -0.5 && w.n[1] < -0.5 && w.cx > -9 && w.cz > -9;
    const isCharcoalBand = w.n[0] < -0.5 && w.n[1] < -0.5 && w.cx <= -9;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.22, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.16}});
    return {
      bands: isCharcoalBand ? [[3.2, C.charcoal], [3.5, C.stone], [99, C.brick]] : [[99, isRearPlaster ? C.stone : C.brick]],
      rows,
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSW10, fSW12],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 16.5 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
