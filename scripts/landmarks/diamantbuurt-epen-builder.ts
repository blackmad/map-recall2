import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, put, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {hexOutline, type Win} from './hand-block-kit';
import {mansardShell, type MansardOpts} from './mansard-roof';
import {levelToCommonGround, snapAcrossPands} from './multi-pand-shell-prepare';
import {build, columns, type Row, type Style} from './harmoniehof-flats-builder';
import type {Shell} from './harmoniehof-builder';
import amsteldijkSource from './diamantbuurt-amsteldijk-footprints.json';
import smaragdSource from './diamantbuurt-smaragdstraat-footprints.json';
import granaatSource from './diamantbuurt-granaatstraat-footprints.json';
import israelsSource from './diamantbuurt-israelskade-footprints.json';

/**
 * J.C. van Epen's housing blocks in the Diamantbuurt (Amsterdam-Zuid, 1922-25, for the Algemene Bouwvereniging and Stichting
 * Amsterdam; ordekaart orde 1), each a merged 3DBAG LoD2.2 shell of its ordekaart object's BAG panden, drawn by the Harmoniehof
 * flats builder (the same architect's language: storey rows on a measured pitch, set-in windows, door columns with stair bays):
 *  - diamantbuurt-amsteldijk (ordekaart 10788, Amsteldijk / Smaragdstraat / Saffierstraat, 24 panden) and
 *    diamantbuurt-smaragdstraat (10787, Smaragdstraat / Topaasstraat / Saffierstraat, 27 panden): four and five storeys of
 *    brown brick under red tiled roofs (as the 3DBAG roof planes have them); wide three-light cream windows on a 4.6 m pitch; every third column a stair bay of twin
 *    slender lights with pointed ends over paired green doors in a dark-brick porch; over each stair the "parabolic" crown
 *    (municipal register 200016: "paraboolvormige accenten boven de ingangen als accentuering van het trappenhuis"), two drums
 *    corbelled out under the eaves and rising above the roof, their tops falling back to it in a curve; rust-red hoist beams.
 *  - diamantbuurt-granaatstraat (10789, Granaatstraat / Diamantstraat, 19 panden, with the gateway pand over the
 *    Diamantstraat) and diamantbuurt-israelskade (10790, Topaasstraat / Jozef Israelskade, 18 panden): three storeys of brown
 *    brick over a darker plinth under a red tiled roof with dormers; cream windows on a 2.9 m pitch; every fourth column a
 *    single green door under stacked elongated hexagon landing lights. The two share one complex frame
 *    (block-complex-prepare --complex), and the walls where they meet are drawn plain.
 * Heights read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, recordings of 2025-07-14 and later, ids in the specs).
 * Not modelled: the bowed ends' own stair bays (each facet takes one window), the oval and six-sided attic windows of the
 * rounded corners, the half-round stair towers rising above some corners, the brick surrounds of the ground windows,
 * downpipes, ivy.
 */

const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.06, ...o});

/** The cream hexagon surround (6 cm proud) and its dark infill (4.5 cm) round a rectangular landing light, both solid to the wall. */
function hexPlate(b: BuildingTools, F: Frame, s: number, yc: number, W: number, H: number, hole: [number, number], ring: Col, fill: Col) {
  const sh = (pts: [number, number][]) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const path = (pts: [number, number][]) => new T.Path(pts.map(([x, y]) => new T.Vector2(x, y)).reverse());
  const outer = hexOutline(W, H), inner = hexOutline(W - 0.16, H - 0.12), [hw, hh] = [hole[0] / 2, hole[1] / 2];
  const ringShape = sh(outer); ringShape.holes.push(path(inner));
  const fillShape = sh(inner); fillShape.holes.push(path([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]));
  put(b, F, new T.ExtrudeGeometry(ringShape, {depth: 0.06, bevelEnabled: false}), s, yc, 0, ring);
  put(b, F, new T.ExtrudeGeometry(fillShape, {depth: 0.045, bevelEnabled: false}), s, yc, 0, fill);
}

/**
 * Van Epen's stair crown: two drums of radius r side by side, corbelled out from the wall at y0 and rising `rise` over the
 * eaves; behind the drums the pair's roof falls back to the eaves in a curve over `back` m (the "parabolic" accent).
 */
function crown(b: BuildingTools, F: Frame, s: number, y0: number, top: number, rise: number, r: number, brick: Col, cap: Col, win: Col, frame: Col) {
  const H = top + rise - y0, back = 4.5;
  for (const x of [s - r, s + r]) {
    // closed solids centred on the wall line: the back halves stand inside the wall and the curved roof behind
    put(b, F, new T.CylinderGeometry(r, r, H, 16).translate(0, H / 2, 0), x, y0, 0, brick);
    // the corbel: a cone under the drum, and the rounded cap that meets the curved roof behind
    put(b, F, new T.CylinderGeometry(r, 0.15, 0.9, 16).translate(0, -0.45, 0), x, y0, 0, brick);
    put(b, F, new T.SphereGeometry(r, 16, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(0, H, 0), x, y0, 0, cap);
    // a small light in each drum, over the eaves: cream frame, the dark pane 4 cm proud of it
    slab(b, F, x, top + 0.6, 0.42, 0.75, 0.06, frame, r - 0.04);
    slab(b, F, x, top + 0.68, 0.28, 0.6, 0.12, win, r - 0.06);
  }
  // the pair's roof behind the drums: a profile falling from the crown's top to the eaves over `back` m, 4r wide
  const prof = new T.Shape([new T.Vector2(0, top - y0 - 0.3), new T.Vector2(0, H)]
    .concat(Array.from({length: 6}, (_, k) => { const u = (k + 1) / 6; return new T.Vector2(-u * back, H - (H - (top - y0)) * u * u); }))
    .concat([new T.Vector2(-back, top - y0 - 0.3)]));
  const g = new T.ExtrudeGeometry(prof, {depth: 4 * r, bevelEnabled: false}).translate(0, 0, -2 * r).rotateY(-Math.PI / 2);
  put(b, F, g, s, y0, 0, brick);
}

/** Twin slender stair lights over a door column (Amsteldijk / Smaragdstraat): 0.36 m wide, 0.64 m apart, storey bars. */
const twinLights = (frame: Col) => (c: number, _top: number, rows: Row[]): Win[] => {
  if (rows.length < 3) return [];
  const y: Row = [rows[1][0], rows[Math.min(3, rows.length - 1)][1]];
  return [-0.32, 0.32].map(dx => ({s: c + dx, w: 0.36, y, o: WIN({frame, rows: Math.max(2, Math.round((y[1] - y[0]) / 1.3)), edge: 0.06, depth: 0.15})}));
};

/** The hexagon landing lights over a single door (Granaatstraat / Israelskade): between the storey rows and over the top row. */
const HEX = [[0.7, 0.38], [0.95, 0.45], [1.4, 0.58]] as const;
function hexCentres(rows: Row[], top: number): number[] {
  const ys = rows.slice(0, -1).map((r, k) => (r[1] + rows[k + 1][0]) / 2);
  const last = rows[rows.length - 1][1] + 0.55;
  return last + HEX[2][1] / 2 < top - 0.35 ? [...ys, last] : ys;
}
const hexHole = (W: number, H: number): [number, number] => [W - 0.16 - 0.6 * (H - 0.12), 0.62 * (H - 0.12)];
const hexLights = (frame: Col) => (c: number, top: number, rows: Row[]): Win[] => hexCentres(rows, top).map((yc, k) => {
  const [W, H] = HEX[Math.min(k, 2)], [w, h] = hexHole(W, H);
  return {s: c, w, y: [yc - h / 2, yc + h / 2] as Row, o: WIN({frame, edge: 0.04, depth: 0.13})};
});

type Kind = {
  stair: 'twin' | 'hex' | 'single'; brick: Col; porch: Col; frame: Col; beam: Col;
  /** crown over each stair bay: drum radius, rise over the eaves, foot below the eaves (absent: none) */ crown?: {r: number; rise: number; foot: number};
};
const decor = (k: Kind) => (b: BuildingTools, F: FR, at: {len: number; top: number; rows: Row[]; doors: number[]; cols: number[]; kept: Set<number>}) => {
  const {top, rows} = at, has = (s: number) => at.kept.has(Math.round(s * 100));
  for (const d of at.doors) {
    if (!has(d)) continue;
    if (k.stair === 'single') continue;
    if (k.stair === 'twin') {
      // the dark-brick porch round the paired doors, 0.35 m proud, and the twin lights' pointed cream feet
      for (const x of [-1.35, 1.35]) slab(b, F.f, d + x, 0, 0.5, 2.85, 0.35, k.porch);
      slab(b, F.f, d, 2.45, 3.2, 0.5, 0.35, k.porch);
      for (const dx of [-0.32, 0.32]) put(b, F.f, new T.BoxGeometry(0.26, 0.26, 0.05).rotateZ(Math.PI / 4).translate(0, 0, 0.025), d + dx, rows[1][0] - 0.2, 0, 'frame');
      // crowns stand on the long street fronts only (the 25 m Smaragdstraat court-end front has the twin lights, no crown)
      if (k.crown && at.len > 40 && top > 10 && d > k.crown.r * 2 + 0.3 && d < at.len - k.crown.r * 2 - 0.3) crown(b, F.f, d, top - k.crown.foot, top, k.crown.rise, k.crown.r, k.brick, k.brick, 'dark', 'frame');
    } else {
      hexCentres(rows, top).forEach((yc, j) => { const [W, H] = HEX[Math.min(j, 2)]; if (has(d)) hexPlate(b, F.f, d, yc, W, H, hexHole(W, H), 'frame', 'dark'); });
      slab(b, F.f, d, 2.3, 1.5, 0.12, 0.1, k.frame);   // the cream door head
    }
  }
  // the dark-brick piers at the ends of a front (Granaatstraat / Israelskade), stopped under the roof edge: carried over it, a
  // pier met a taller neighbouring piece in its plane and z-fought it
  if (k.stair === 'hex' && at.len > 5) for (const x of [0.33, at.len - 0.33]) slab(b, F.f, x, 0.1, 0.46, top - 0.5, 0.22, k.porch);
  // rust-red hoist beams at the eaves, over every other window column, tilted up and out
  at.cols.forEach((c, j) => {
    if (j % 2 || at.doors.includes(c)) return;
    put(b, F.f, new T.BoxGeometry(0.12, 0.12, 1.1).translate(0, 0, 0.45).rotateX(-0.45), c, top - 0.55, 0, k.beam);
  });
};

/**
 * The tall blocks' module from the pand seams: the paired-mirrored houses share a staircase on every other party line and a
 * downpipe on the others (Amsteldijk crop w01-258: stairs 13.9 m apart, pipes midway, each 6.9 m pand one window column
 * 2.2 m from its pipe line). `flip` lists the runs (front tag numbers) whose stairs stand on the odd seams. A run with fewer
 * than two seams keeps the grid.
 */
export function seamLayout(len: number, seams: number[], odd: boolean, pipeOff = 2.2, pitch = 4.6): {cols: number[]; doors: number[]} | null {
  seams = seams.filter(v => v > 2.6 && v < len - 2.6);   // a corner piece's seam is no party line of the module
  if (seams.length < 2) return null;
  const doors = seams.filter((_, k) => k % 2 === (odd ? 1 : 0)), edges = [0, ...seams, len], cols: number[] = [...doors];
  for (let k = 0; k + 1 < edges.length; k++) {
    const p = edges[k], q = edges[k + 1], w = q - p;
    if (w < 2.6) continue;
    const ps = doors.includes(p), qs = doors.includes(q);
    if (ps !== qs && w > pipeOff + 1.5) cols.push(ps ? q - pipeOff : p + pipeOff);
    else if (!ps && !qs) { const n = Math.max(1, Math.round((w - 0.6) / pitch)); for (let j = 0; j < n; j++) cols.push(p + w * (j + 0.5) / n); }
    else cols.push((p + q) / 2);
  }
  return {cols: cols.sort((x, y) => x - y), doors};
}

const TALL: Kind = {stair: 'twin', brick: 'brick', porch: 'greyBrick', frame: 'frame', beam: 'copper', crown: {r: 1.15, rise: 3.2, foot: 2.4}};
const SINGLE: Kind = {stair: 'single', brick: 'brick', porch: 'greyBrick', frame: 'frame', beam: 'copper'};
const LOW: Kind = {stair: 'hex', brick: 'brick', porch: 'greyBrick', frame: 'frame', beam: 'copper'};

const style = (tag: string, k: Kind, o: Partial<Style>): Style => ({
  tag, brick: 'brick', plinth: 'greyBrick', frame: 'frame', groundFrame: 'frame', trim: 'frame', roof: 'red',
  pitch: 4.6, winW: 1.9, cols: 3, groundW: 1.9, rows: [], towers: [], doorEvery: 3, lean: true, winDepth: 0.15, winEdge: 0.08,
  stairBay: k.stair === 'twin' ? twinLights('frame') : hexLights('frame'), door: k.stair === 'twin' ? {w: 2.0, cols: 2, back: 'green', y: [0.18, 2.35]} : {w: 1.1, cols: 1, back: 'green', y: [0.18, 2.3]},
  decor: decor(k), straddle: true, roofFor: roofByTilt, ...o,
});

// Amsteldijk crop w01-258 (recording_2025-07-14, 34.6 px/m): rows 0.9-2.3, 3.8-5.3, 6.8-8.4, 9.8-11.4 m, eaves 12.8 m
/** The quieter fronts (Amsteldijk crops w73/w168): one slender stair light with pointed ends (the Harmoniehof light) over a
 * single green door, no porch or crown, narrow two-light windows on a 2.6 m pitch, every fourth column the stair. */
const quiet = (bearings: number[], maxLen = Infinity) => ({n, len}: {n: [number, number]; len: number}): Partial<Style> | null => {
  if (len > maxLen) return null;
  const br = (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
  if (!bearings.some(b => Math.abs(((br - b + 540) % 360) - 180) < 20)) return null;
  return {stairBay: undefined, layout: undefined, decor: decor(SINGLE), pitch: 2.6, winW: 1.2, groundW: 1.2, cols: 2, doorEvery: 4, door: {w: 1.1, cols: 1, back: 'green', y: [0.18, 2.3]}};
};
/**
 * The low blocks: the centred grid, the door on one of the two middle columns, the more southerly one (eastward on a tie): the
 * mirrored houses put their stairs south of the front's middle on both the 258 and the 78 deg fronts (Israelskade crop
 * w03-257, Granaatstraat w07-257). Runs under three columns keep no door.
 */
export function middleDoor(e: {a: [number, number]; b: [number, number]; len: number}, pitch = 2.9, w = 1.55): {cols: number[]; doors: number[]} {
  const cols = columns(e.len, pitch, w);
  if (cols.length < 3) return {cols, doors: []};
  const m = e.len / 2, [c0, c1] = [...cols].sort((x, y) => Math.abs(x - m) - Math.abs(y - m));
  if (Math.abs(c0 - m) < 0.3) return {cols, doors: [c0]};
  const at = (v: number) => [e.a[0] + (e.b[0] - e.a[0]) * v / e.len, e.a[1] + (e.b[1] - e.a[1]) * v / e.len];
  const [p, q] = [at(c0), at(c1)];
  return {cols, doors: [q[1] - p[1] > 0.3 || (Math.abs(q[1] - p[1]) <= 0.3 && q[0] > p[0]) ? c1 : c0]};
}

const flipped = (odd: number[]) => (e: {len: number}, seams: number[], i: number) => seamLayout(e.len, seams, odd.includes(i + 1));
const AMSTELDIJK = style('a', TALL, {layout: flipped([4]), variant: quiet([73, 168]), absRows: {ground: [0.9, 2.3], first: [3.8, 5.3], pitch: 3.0, clear: 1.2}});
// holdOn: three columns of run 4 where two panden's 3DBAG outlines overlap (x -78.2..-76.1, -64.7..-62.1) and the audit
// finds no wall behind the opening
const SMARAGD = style('m', TALL, {holdOn: [[[-76.3, -22.43], [-75.7, -22.57]], [[-62.8, -25.33], [-62.2, -25.47]], [[-72.0, -23.43], [-71.4, -23.57]]], layout: flipped([4, 9]), variant: quiet([78, 168], 20), absRows: {ground: [0.9, 2.3], first: [3.8, 5.3], pitch: 3.0, clear: 1.2}});
// Israelskade crop w03-257 (50 px/m): rows 1.1-2.8, 4.2-5.8, 7.3-9.0 m, eaves 10.7 m; Granaatstraat w07-257 alike
const LOWROWS = {absRows: {ground: [1.1, 2.75] as Row, first: [4.2, 5.8] as Row, pitch: 3.1, clear: 1.2}, layout: (e: {a: [number, number]; b: [number, number]; len: number}) => middleDoor(e), pitch: 2.9, winW: 1.55, groundW: 1.55, doorEvery: 4, plinthBand: 1.0};

/** Tiled slopes red, the flat decks bitumen grey (by the roof plane's tilt). */
function roofByTilt(s: {rings: number[][][]}): Col {
  const r = s.rings[0];
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1) > 0.97 ? 'slate' : 'red';
};

/** A complex part's shell: already on the complex's common ground (block-complex-prepare), so not levelled again. */
const part = (src: unknown): Shell => ({...(src as Shell), groundsNAP: undefined});
const seams = (src: unknown): number[][][] => {
  const s = src as {complexRings?: number[][][]; nativeRings: number[][][]};
  const own = new Set(s.nativeRings.map(r => JSON.stringify(r)));
  return (s.complexRings ?? []).filter(r => !own.has(JSON.stringify(r)));
};

/**
 * The roofs, drawn whole (mansard-roof.ts) in place of the 3DBAG shards, which read from above as notched grey slabs (the
 * 2026-12-07 What's New capture). Heights from the 3DBAG roofs per pand (median eaves and deck of the ordinary panden; the
 * corner panden's taller shards go): the tall blocks a red-tiled mansard from 12.3-12.5 m to a flat deck at 15.2-15.4 m
 * (2.2 m run, about 53 degrees); the low blocks a pitched tiled roof behind the parapet from 9.2 m rising 4.8 m (3DBAG
 * crests 14.0-14.2 m) over a 3.6 m run, the crest a narrow tiled strip. The deck is closed by 1.6 m, so the court-side stair jogs widen the slope instead of
 * notching the deck. Granaat- and Israelskade share one roof line, and
 * their shared wall takes no slope (a gable instead).
 */
const TALL_ROOF = {depth: 2.2, smooth: 1.6}, LOW_ROOF = {eaves: 9.2, top: 14.0, depth: 3.6, smooth: 1.6};
function roofed(src: Shell, o: Omit<MansardOpts, 'isSeam'>, seamRings: number[][][] = []): Shell {
  const pands = src.surfacePand ?? src.surfaces.map(() => 0);
  const lev = src.groundsNAP ? levelToCommonGround(src.surfaces, pands, src.groundsNAP) : src.surfaces;
  const snapped = snapAcrossPands(lev as never, pands) as Shell['surfaces'];
  const segs = seamRings.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  const near = (x: number, z: number, a: number[], b: number[]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  };
  const isSeam = (a: number[], b: number[]) => segs.some(([p, q]) => near(a[0], a[2], p, q) < 0.3 && near(b[0], b[2], p, q) < 0.3);
  const r = mansardShell(snapped as never, pands, {...o, isSeam});
  return {...src, surfaces: r.surfaces as never, surfacePand: r.pands, groundsNAP: undefined};
}

export const buildDiamantbuurtAmsteldijk = (_w: number, _d: number, b: BuildingTools) => build(b, roofed(amsteldijkSource as unknown as Shell, {eaves: 12.5, top: 15.4, ...TALL_ROOF}), AMSTELDIJK);
export const buildDiamantbuurtSmaragdstraat = (_w: number, _d: number, b: BuildingTools) => build(b, roofed(smaragdSource as unknown as Shell, {eaves: 12.3, top: 15.2, ...TALL_ROOF}), SMARAGD);
export const buildDiamantbuurtGranaatstraat = (_w: number, _d: number, b: BuildingTools) => build(b, roofed(part(granaatSource), LOW_ROOF, seams(granaatSource)), style('g', LOW, {...LOWROWS, seam: seams(granaatSource), roofFor: () => 'red'}));
export const buildDiamantbuurtIsraelskade = (_w: number, _d: number, b: BuildingTools) => build(b, roofed(part(israelsSource), LOW_ROOF, seams(israelsSource)), style('i', LOW, {...LOWROWS, seam: seams(israelsSource), roofFor: () => 'red'}));
