import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Win} from './hand-block-kit';
import {eaves, healShell, outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {nudgeColumns, runTop} from './harmoniehof-flats-builder';
import source from './cooperatiehof-footprints.json';

/**
 * The Coöperatiehof (P.L. Kramer, 1925-28; ordekaart 10760, rijksmonument 527805), De Pijp: the ensemble of two-storey
 * workers' houses round the oval garden off the Burgemeester Tellegenstraat, a merged 3DBAG LoD2.2 shell of its 15 BAG panden
 * (multi-pand-shell-prepare.ts, healed as the Harmoniehof blocks). Register 527805: saddle roofs with a steeper slope on the
 * garden side in bright red tiles, quarter-turned brick chimneys on the ridge, a projecting boarded gutter over a plastered
 * band that takes the heads of the first-floor windows, brick rounded off at the corners. Read from the rectified Gemeente
 * Amsterdam panoramas (CC BY 4.0, 50 px/m): co19 w03-348 (recording_2025-09-29_07-24-00_00025) for the front module, co19
 * w04..w13 for the doors and windows. The surrounding 3-4 storey block with shops and the gate buildings (527804, the other 39
 * panden of 10760) are not in this model.
 */
const C = {brick: 'brick', white: 'stone', frame: 'frame', tile: 'red', door: 'dark'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.09, bar: 0.07, frame: C.frame, ...o});
/** Heights (m above the 3DBAG ground) read off co19 w03-348 and set on its camera-matched sheet: ground windows and doors
 * (heads level), the first-floor windows 1.5 m tall under the plastered eaves band. */
const GROUND: [number, number] = [1.0, 2.55], DOOR: [number, number] = [0.05, 2.55], FIRST_H = 1.5;
const BAND = 0.66;   // the white plastered band under the gutter (5.2 to 5.86 m in the crop)
/** The front module: a wide three-light window, a door pair under a two-light window, a wide window, on a 2.8 m pitch. */
const PITCH = 2.8, WIDE = 2.2, NARROW = 1.3, DOORS = 1.66;

/** The kinds of the columns along a run: door bays at every third column from the second, wide windows elsewhere. */
export function moduleKinds(n: number): ('wide' | 'door')[] {
  return Array.from({length: n}, (_, k) => (n >= 3 && k % 3 === 1 ? 'door' : 'wide'));
}

function front(i: number, e: Run, top: number): Front {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const spans = (e.pieces ?? []).map(([p, q, h]) => [...[p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y), h]);
  const fits = (s: number, w: number, y: [number, number]) => spans.some(([p, q, h]) => s - w / 2 >= p + 0.12 && s + w / 2 <= q - 0.12 && y[1] <= h - 0.25);
  const bandY = top - BAND, first: [number, number] = [bandY - 0.06 - FIRST_H, bandY - 0.06];
  const n = e.len < WIDE + 1.2 ? (e.len >= 2.0 ? 1 : 0) : Math.max(1, Math.floor((e.len - 0.6 - WIDE) / PITCH) + 1);
  const s0 = (e.len - (n - 1) * PITCH) / 2, kinds = moduleKinds(n);
  const cols = nudgeColumns(Array.from({length: n}, (_, k) => s0 + k * PITCH), WIDE, 0.6, s => fits(s, WIDE, first), 0.4);
  const wins: Win[] = [], doors: number[] = [];
  // a short return or corner facet takes one narrower window with 0.6 m of brick each side (a 0.3 m pier leaves the openings
  // gate no wall plane to host it on)
  const facetW = Math.min(WIDE, e.len - 1.2);
  cols.forEach((c, k) => {
    if (kinds[k] === 'door') {
      doors.push(c);
      wins.push({s: c, w: DOORS, y: DOOR, o: {depth: 0.2, frame: C.white, edge: 0.1, back: C.door, cols: 2, bar: 0.1}});
      wins.push({s: c, w: NARROW, y: first, o: WIN({cols: 2})});
      return;
    }
    const w = n === 1 ? facetW : WIDE, cl = w > 1.8 ? 3 : w > 1.1 ? 2 : 1;
    wins.push({s: c, w, y: GROUND, o: WIN({cols: cl})});
    wins.push({s: c, w, y: first, o: WIN({cols: cl, bars: [0.72 * (first[1] - first[0])]})});
  });
  for (let k = wins.length - 1; k >= 0; k--) if (!fits(wins[k].s, wins[k].w, wins[k].y) || wins[k].y[1] > bandY - 0.05) wins.splice(k, 1);
  return {
    tag: `c${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true,
    segs: [{s: [0, e.len], bands: [[bandY, C.brick], [top + 0.02, C.white], [99, C.brick]], wins}],   // a gable above the eaves stays brick
    extra: (b: BuildingTools, F: FR) => {
      if (F.len < 0.5) return;
      // the projecting gutter with its boarded soffit, closed boxes in pieces of at most 12 m
      longBand(b, F, 0.05, F.len - 0.05, top - 0.12, top + 0.06, 0.38, C.white);
    },
  };
}

/** Quarter-turned square brick chimney on each pand's ridge (register 527805), at the middle of its highest roof edge. */
function chimneys(b: BuildingTools, src: Shell) {
  src.nativeRings.forEach((_, k) => {
    const pts = src.surfaces.filter((s, i) => src.surfacePand[i] === k && s.type === 'RoofSurface').flatMap(s => s.rings[0]);
    if (!pts.length) return;
    const top = Math.max(...pts.map(p => p[1])), ridge = pts.filter(p => p[1] > top - 0.05);
    const lo = Math.min(...pts.map(p => p[1]));
    if (top - lo < 2) return;   // flat or nearly flat: no ridge
    const x = ridge.reduce((a, p) => a + p[0], 0) / ridge.length, z = ridge.reduce((a, p) => a + p[2], 0) / ridge.length;
    const F: Frame = {origin: [x, z], tangent: [Math.SQRT1_2, Math.SQRT1_2], n: [-Math.SQRT1_2, Math.SQRT1_2]};
    put(b, F, new T.BoxGeometry(0.62, 1.3, 0.62).translate(0, 0.65, 0), 0, top - 0.35, 0, C.brick);
    put(b, F, new T.BoxGeometry(0.76, 0.1, 0.76).translate(0, 0.05, 0), 0, top + 0.95, 0, C.white);
  });
}

export function buildCooperatiehof(_w: number, _d: number, b: BuildingTools) {
  const src = healShell(source as unknown as Shell);
  const runs = outerRuns(src);
  // fronts only on the two-storey walls (eaves under 8 m) standing at least 2 m long; taller walls take the kit grid
  const fronts = runs.map((e, i) => ({e, i, top: runTop(e) ?? eaves(src, e)})).filter(r => r.top < 8 && r.top > 4 && r.e.len >= 1.6).map(r => front(r.i, r.e, r.top));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    // walls over 8.5 m are the taller ends against the gate buildings: blank brick in co19 w01-168, no inferred grid
    plain: w => w.yt - w.yb < 4 || w.len < 2.2 || w.yt > 8.5,
  });
  chimneys(b, src);
}
