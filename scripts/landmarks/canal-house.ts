import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import {ringSlab, slab} from './nearbar-kit';
import {buildHandBlock, drawHoistBeam, longBand, type Front, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {along, front, gableEndsOn, nearestRing, onFront, type Line} from './canal-monument-row-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import type {NeckGableSpec} from './neck-gable';

/**
 * A row of canal houses, one entry a house: the numbers read off its street photo (`front-photo.ts --street`, one grid per front)
 * and the finished parts it wears. The row does what every builder did by hand: the shell of each house, the seat a gable stands
 * on, windows whole across a neighbour's roof corner, party walls plain. Metres from the front's left end (seen from the street)
 * and from the pavement. Written for the Singel flower-market row (2026-12-22); no Node imports.
 */
export type HouseGable = Omit<NeckGableSpec, 'x0' | 'x1' | 'thick'> & {
  /** the brick of the wall below ends here, under the sill of the lowest light (default 5 cm under the shoulder) */ footY?: number;
  /** a hoist beam at this height */ hoist?: number;
} & ({bell: Omit<Parameters<typeof bellGable>[4], 'brick' | 'stone' | 'flush' | 'footY'>} | {neck: Omit<Parameters<typeof scrollNeckGable>[4], 'brick' | 'stone' | 'flush' | 'footY'>});
export type CanalHouse = {
  /** index of the house's outline in the footprints file; a second front of one outline names it again, with `shell: null` */ k: number;
  tag: string; at: Line; wall: Col;
  /** what the ground storey is made of, up to this height */ pui?: [number, Col];
  wins: Win[];
  shell: Partial<HouseShell> & {ridge: number; eaves?: number; depth?: number} | null;
  /** a gabled house; without it `cornice` */ gable?: HouseGable;
  cornice?: CorniceSpec;
  extra?: (b: BuildingTools, F: FR) => void;
};
export type CorniceSpec = {
  /** foot of the frieze, foot of the crown, top */ y: [number, number, number]; proj?: number; colour?: Col; t?: [number, number];
  /** a dentil course under the crown, one tooth every so many metres */ dentils?: number;
  /** brackets from the frieze's foot to the crown, at these places */ consoles?: number[];
};
/** A canal house's lijst: architrave, frieze, dentils or brackets, and a crown in two steps. */
export function lijst(b: BuildingTools, F: FR, c: CorniceSpec, stone: Col) {
  const [y0, y1, y2] = c.y, col = c.colour ?? stone, proj = c.proj ?? 0.5, [t0, t1] = c.t ?? [0, F.len], h = y2 - y1;
  longBand(b, F, t0, t1, y0, y0 + 0.14, 0.12, col);
  longBand(b, F, t0, t1, y0 + 0.14, y1, 0.06, col);
  if (c.dentils) { const n = Math.max(2, Math.round((t1 - t0) / c.dentils)), p = (t1 - t0) / n; for (let k = 0; k < n; k++) slab(b, F.f, t0 + p * (k + 0.5), y1 - 0.17, p * 0.55, 0.17, 0.2, col, 0); }
  for (const s of c.consoles ?? []) { slab(b, F.f, s, y0 + 0.18, 0.17, y1 - y0 - 0.18, 0.2, col, 0); slab(b, F.f, s, y1 - 0.3, 0.17, 0.3, proj * 0.6, col, 0); }
  longBand(b, F, t0, t1, y1, y1 + h * 0.4, proj * 0.66, col);
  longBand(b, F, t0, t1, y1 + h * 0.4, y2, proj, col);
}
/** Two or more classical posts of a pui with their little capitals, from the pavement to `top`. */
export function puiPosts(b: BuildingTools, F: FR, at: [number, number][], y0: number, top: number, col: Col, d = 0.14) {
  for (const [s, w] of at) { slab(b, F.f, s, y0, w, top - y0, d, col, 0); slab(b, F.f, s, top - 0.16, w + 0.08, 0.16, d + 0.05, col, 0); slab(b, F.f, s, y0, w + 0.05, 0.22, d + 0.03, col, 0); }
}
/** Curled wall anchors (sierankers), small dark crosses on the piers. */
export function anchors(b: BuildingTools, F: FR, at: [number, number][], col: Col) {
  for (const [s, y] of at) { slab(b, F.f, s, y - 0.2, 0.05, 0.4, 0.05, col, 0); slab(b, F.f, s, y - 0.03, 0.2, 0.05, 0.06, col, 0); }
}
/** A low iron rail before a window: top and bottom bar and uprights; `rings` puts a row of circles under the top bar. */
export function windowRail(b: BuildingTools, F: FR, s: number, w: number, y0: number, h: number, col: Col, o: {out?: number; bars?: number; rings?: boolean} = {}) {
  const out = o.out ?? 0.16, n = o.bars ?? Math.round(w / 0.16);
  for (const y of [y0, y0 + h]) slab(b, F.f, s, y, w, 0.035, 0.035, col, out);
  for (const e of [-1, 1]) for (const y of [y0, y0 + h]) slab(b, F.f, s + e * (w / 2 - 0.02), y, 0.035, 0.035, out, col, 0);
  for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + 0.02 + (w - 0.04) * k / n, y0, 0.022, h, 0.022, col, out + 0.006);
  if (o.rings) for (let k = 0; k < Math.round(w / 0.2); k++) ringSlab(b, F.f, s - w / 2 + 0.1 + 0.2 * k, y0 + 0.12, 0.05, 0.075, 0.02, col, out + 0.01, 8);
}

type Surface = {type: string; rings: number[][][]};
export type RowSource = {surfaces: Surface[]; nativeRings: number[][][]; surfacePand: number[]};
/** The gable that stands on a house's cut-down front. */
function standGable(b: BuildingTools, F: FR, h: CanalHouse, g: HouseGable, c: {stone: Col; dark: Col}) {
  const spec = {x0: 0.02, x1: F.len - 0.02, thick: 0.45, axis: g.axis, neckHalf: g.neckHalf, shoulderY: g.shoulderY, clawTopY: g.clawTopY, corniceY: g.corniceY, corniceH: g.corniceH, corniceHalf: g.corniceHalf, apexY: g.apexY, crown: g.crown};
  const dress = {flush: true, brick: h.wall, stone: c.stone, footY: g.footY ?? g.shoulderY - 0.05};
  if ('bell' in g) bellGable(b, F.f, spec, {...dress, ...g.bell}); else scrollNeckGable(b, F.f, spec, {...dress, ...g.neck});
  if (g.hoist !== undefined) drawHoistBeam(b, F, g.axis, g.hoist, {c: c.stone, hookC: c.dark, hood: {}, hook: {}});
}
/** Builds the row. `street`: the line most fronts share. */
export function canalRow(b: BuildingTools, source: RowSource, houses: CanalHouse[], c: {stone: Col; frame: Col; dark: Col; roof: Col}) {
  const rings = source.nativeRings;
  const feet = source.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const shell: Record<number, HouseShell> = {};
  houses.forEach((h, i) => {
    if (!h.shell) return;
    const g = h.gable, foot = g ? g.footY ?? g.shoulderY - 0.05 : 0;
    // neighbours' depths differ by a few centimetres: two party walls of one length would lie in one plane
    shell[h.k] = {depth: 11 + (i % 3) * 0.2, eaves: g ? g.shoulderY : h.cornice!.y[2], street: {a: h.at.A, n: h.at.N}, jog: {a: h.at.A, n: h.at.N},
      ...(g ? {across: true, acrossOnFront: true, steps: [gableSeat(along(h.at, -0.3), along(h.at, h.at.L + 0.3), foot)]} : {}), ...h.shell};
  });
  const shells = houseShells(feet, source.surfacePand, rings, {a: houses[0].at.A, n: houses[0].at.N}, shell), partyWall = isParty(shells.party);
  const fronts: Front[] = houses.map(h => ({...front(h.tag, h.at, h.pui ? [h.pui, [99, h.wall]] : [[99, h.wall]], h.wins.map(w => ({...w, across: true})), (t, F) => {
    if (h.cornice) lijst(t, F, h.cornice, c.stone);
    if (h.gable) standGable(t, F, h, h.gable, c);
    h.extra?.(t, F);
  }), joinSplit: true}));
  const lines = houses.map(h => h.at), exposed = onFront(lines), wall = (k: number) => houses.find(h => h.k === k)!.wall;
  buildHandBlock(b, {
    src: {...source, surfacePand: shells.pands, surfaces: shells.surfaces} as never, fronts, wall: houses[0].wall, roof: c.roof, ledge: c.stone,
    setbackAbove: 99, setbackColour: houses[0].wall, gridDefaults: {depth: 0.15, edge: 0.07, frame: c.frame},
    wallFor: w => wall(nearestRing(rings, w.cx, w.cz)), shellWallFor: gableEndsOn(lines, c.roof),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
