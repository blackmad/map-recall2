import type {BuildingTools} from './cultural-builders';
import {boxBand, buildHandBlock, longBand, type FR, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, OpenOpts} from './modern-front-kit';

/**
 * The Wilhelmina Gasthuis hoofdgebouw style (lane models-kinker-wg-20261211, feedback 70948387 "as much of WG as possible"):
 * H. Leguyt's 1891-93 neo-Renaissance main building for Publieke Werken, rijksmonument 524814. Register text (RCE, CC0):
 * "bakstenen gevels ... in neo-renaissance stijl ... begane grond, verdieping en kapverdieping ... In de gevels speklagen van
 * gele baksteen en twaalf-ruits ramen ... De vier vensterassen diepe zijvleugels zijn een verdieping hoger ... Aan de west- en
 * oostzijde bevindt zich een gaanderij met halfronde scheibogen, voorzien van gietijzeren kolommen".
 * Storeys and bands measured on the 2019 square-on crop of the east wing's west end (wg-bastiaansestraat-2-10 w05-249,
 * TMX7316060226-000477_pano_0001_000336, 50 px/m, bottom = street): ground windows 2.0-4.5 m, first floor 6.4-9.3, second floor
 * 11.3-13.3, 1.36 m wide on a ~2.3 m pitch with brick segmental heads; grey stone strings at 5.6 and 10.9 m; yellow brick bands
 * (speklagen) about every 0.65 m; a grey stone plinth; white twelve-light sashes.
 * One style for every wall of both wings (each wing its own model id), so the pair reads as one building; a measured `Front`
 * per wing adds the photographed iron gallery.
 */
export const WG = {brick: 'brick', band: 'ochre', stone: 'concrete', frame: 'frame', roof: 'slate', iron: 'stone'} as const satisfies Record<string, Col>;
export const WG_STOREYS: [number, number][] = [[2.0, 4.5], [6.4, 9.3], [11.3, 13.3]];
const SASH: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.045, frame: WG.frame, cols: 2, rows: 3, bars: []};
const PITCH = 2.3, WIDTH = 1.36;

/** Wall bands: the grey stone plinth and the grey stone strings at 5.6 and 10.9 m (between the storeys, clear of the windows). */
export function wgBands(top: number): [number, Col][] {
  const out: [number, Col][] = [[1.0, WG.stone]];
  for (const y of [5.6, 10.9]) if (y < top - 0.5) out.push([y, WG.brick], [y + 0.18, WG.stone]);
  out.push([99, WG.brick]);
  return out;
}
/** Speklagen: a 0.12 m yellow course every 0.65 m from 1.6 m to the cornice, 5 cm proud, broken round the windows (a hole must
 *  lie inside one wall face, so the courses cannot be face bands). */
export function wgSpek(len: number, top: number, wins: Win[]) {
  return (b: BuildingTools, F: FR) => {
    for (let y = 1.6; y < top - 0.5; y += 0.65) {
      if (Math.abs(y - 5.65) < 0.35 || Math.abs(y - 10.95) < 0.35) continue;
      const cuts = wins.filter(w => w.y[0] - 0.05 < y + 0.12 && w.y[1] + 0.3 > y).map(w => [w.s - w.w / 2 - 0.08, w.s + w.w / 2 + 0.08]).sort((a, c) => a[0] - c[0]);
      let t = 0.05;
      for (const [a, c] of [...cuts, [len - 0.05, len]]) { if (a - t > 0.2) longBand(b, F, t, a, y, y + 0.12, 0.05, WG.band); t = Math.max(t, c); }
    }
  };
}
/** The wings' windows on a wall `len` long reaching `yt`: the storeys that fit, evenly on the measured pitch, segmental heads. */
export function wgWins(len: number, yb: number, yt: number): Win[] {
  const rows = WG_STOREYS.filter(y => y[0] > yb + 0.3 && y[1] < yt - 0.5);
  const n = Math.floor((len - 0.8) / PITCH);
  if (n < 1 || !rows.length) return [];
  const s0 = len / 2 - (n - 1) * PITCH / 2;
  return Array.from({length: n}, (_, k) => s0 + k * PITCH).flatMap(s => rows.map(y => ({s, w: WIDTH, y, o: SASH, head: {spring: y[1] - 0.22, segmental: true}})));
}
export function wgZone(g: {len: number; yb: number; yt: number}): Zone {
  if (g.len < 2.0 || g.yt - g.yb < 3) return {bands: [[99, WG.brick]], rows: []};
  const wins = wgWins(g.len, g.yb, g.yt);
  return {bands: g.yb < 0.3 ? wgBands(g.yt) : [[99, WG.brick]], rows: [], wins, extra: g.yb < 0.3 ? wgSpek(g.len, g.yt, wins) : undefined};
}
/**
 * The cast-iron gallery (gaanderij) along a wing's side: a white deck at 4.6-4.95 m standing `depth` out on slender columns,
 * an arched valance under the deck between the columns (drawn as a band), a rail on the deck. `s0..s1` along the front;
 * `floor` is the height of the tiled floor under it (absent: columns from the ground, no floor).
 */
export function wgGallery(s0: number, s1: number, depth = 2.2, pitch = 3.6, floor = 0) {
  return (b: BuildingTools, F: FR) => {
    // the deck runs 1.5 m into the wall so it stays seated where the wall bows off the measured line
    for (let t = s0; t < s1 - 1e-6; t += 12) boxBandOut(b, F, t, Math.min(s1, t + 12), 4.6, 4.95, -1.5, depth);
    longBand(b, F, s0, s1, 5.6, 5.68, depth - 0.05, WG.iron);
    const n = Math.max(1, Math.round((s1 - s0) / pitch)), p = (s1 - s0) / n;
    // the tiled floor the ground-storey doors open on, in 12 m lengths as the deck
    if (floor > 0) for (let t = s0; t < s1 - 1e-6; t += 12) boxBandOut(b, F, t, Math.min(s1, t + 12), 0, floor, -0.3, depth, WG.stone);
    for (let k = 0; k <= n; k++) {
      const s = s0 + k * p;
      // the column standing at the deck's outer edge: a box from depth-0.2 to depth out
      boxBandOut(b, F, s - 0.09, s + 0.09, floor, 4.6, depth - 0.2, depth - 0.02);
      boxBandOut(b, F, s - 0.06, s + 0.06, 4.95, 5.6, depth - 0.15, depth - 0.05);
    }
  };
}
/** A box from `o0` to `o1` out of the wall (boxBand starts at the wall). */
function boxBandOut(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, col: Col = WG.iron) {
  const f = F.f, shift = {f: {...f, origin: [f.origin[0] + f.n[0] * o0, f.origin[1] + f.n[1] * o0] as P2}, len: F.len};
  boxBand(b, shift, t0, t1, y0, y1, o1 - o0, col);
}

/**
 * The pavilion style of the later WG wards (Pesthuislaan; measured on wg-pesthuislaan-2-88 w04-67, TMX7316010203-002060 2021,
 * 50 px/m, bottom = street): a ground and a first storey of segmental-headed sashes (1.36-4.66 and 6.36-9.56 m, 1.45 m on a
 * 3.8 m pitch, white keystoned arches) with narrow lights (0.8 m, 1.56-3.56 m) between the ground-floor ones, a second storey
 * of wide flat-headed windows (11.26-13.6 m, 1.8 m on a 2.8 m pitch), cream courses at the sill and head lines, a white
 * cornice at 14.4 m and a white rendered attic storey set back above it. `pav*` leave the hoofdgebouw style above untouched.
 */
export const PAV_COURSES = [1.25, 3.55, 4.7, 6.25, 8.6, 9.65, 11.15, 13.7];
const PAV_SASH: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.045, frame: WG.frame, cols: 2, rows: 3};
const PAV_WIDE: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.045, frame: WG.frame, cols: 2, rows: 2};
const evenly = (len: number, pitch: number) => { const n = Math.floor((len - 0.8) / pitch); return n < 1 ? [] : Array.from({length: n}, (_, k) => len / 2 - (n - 1) * pitch / 2 + k * pitch); };
export function pavWins(len: number, yb: number, yt: number): Win[] {
  const fits = (y: [number, number]) => y[0] > yb + 0.3 && y[1] < yt - 0.4;
  const out: Win[] = [];
  const main = evenly(len, 3.8);
  for (const y of [[1.36, 4.66], [6.36, 9.56]] as [number, number][]) if (fits(y)) for (const s of main) out.push({s, w: 1.45, y, o: PAV_SASH, head: {spring: y[1] - 0.25, segmental: true}});
  if (fits([1.56, 3.56])) for (let k = 0; k + 1 < main.length; k++) out.push({s: (main[k] + main[k + 1]) / 2, w: 0.8, y: [1.56, 3.56], o: {...PAV_SASH, cols: 1}});
  if (fits([11.26, 13.6])) for (const s of evenly(len, 2.8)) out.push({s, w: 1.8, y: [11.26, 13.6], o: PAV_WIDE});
  return out;
}
/** Cream courses at the sill and head lines, 5 cm proud, broken round the windows; the white cornice when the wall reaches it. */
export function pavCourses(len: number, top: number, wins: Win[]) {
  return (b: BuildingTools, F: FR) => {
    for (const y of PAV_COURSES) {
      if (y > top - 0.4) continue;
      const cuts = wins.filter(w => w.y[0] - 0.05 < y + 0.12 && w.y[1] + 0.3 > y).map(w => [w.s - w.w / 2 - 0.08, w.s + w.w / 2 + 0.08]).sort((a, c) => a[0] - c[0]);
      let t = 0.05;
      for (const [a, c] of [...cuts, [len - 0.05, len]]) { if (a - t > 0.2) longBand(b, F, t, a, y, y + 0.12, 0.05, WG.band); t = Math.max(t, c); }
    }
    if (top > 14.9) longBand(b, F, 0, len, 14.4, 14.7, 0.3, WG.iron);
  };
}
export function pavZone(g: {len: number; yb: number; yt: number}): Zone {
  if (g.len < 2.0 || g.yt - g.yb < 2) return {bands: [[99, g.yb > 13 ? WG.iron : WG.brick]], rows: []};
  // the white attic storey behind the cornice: a band of windows
  if (g.yb > 13) return {bands: [[99, WG.iron]], rows: [{y: [g.yb + 0.35, Math.min(g.yt - 0.3, g.yb + 1.9)], pitch: 1.4, w: 1.1, o: {...PAV_WIDE, rows: 1}}]};
  const wins = pavWins(g.len, g.yb, g.yt);
  return {bands: g.yb < 0.3 ? [[1.0, WG.stone], [99, WG.brick]] : [[99, WG.brick]], rows: [], wins, extra: g.yb < 0.3 ? pavCourses(g.len, g.yt, wins) : undefined};
}

export function buildWgWing(b: BuildingTools, src: Src, fronts: Front[]) {
  buildHandBlock(b, {
    src, fronts, wall: WG.brick, roof: WG.roof, ledge: WG.stone, setbackAbove: 99,
    defaults: {edge: 0.07}, gridDefaults: {edge: 0.07},
    zoned: g => wgZone(g),
  });
}
