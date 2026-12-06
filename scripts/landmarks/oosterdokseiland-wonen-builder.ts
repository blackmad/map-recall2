/**
 * Oosterdokseiland housing block, Oosterdokskade / Harry Banninkstraat / Simon Carmiggeltstraat (BAG pand 0363100012237413,
 * bouwjaar 2012, 15 storeys; 55 homes on the Harry Banninkstraat, 28 on the Oosterdokskade, offices and shops). The perimeter
 * block between the DoubleTree and the OBA on the Oosterdok island, a ring of 34-45 m wings round a courtyard deck at 8.7 m.
 * The backlog listed it under OSM way w1487606275 ("DoubleTree by Hilton", a name leaked from the neighbouring way): that way
 * is an untagged building:part of this pand. No architect is named in the open sources checked (BAG, Wikipedia); none is claimed.
 *
 * Bespoke model on the 3DBAG LoD2.2 shell with the IJdock kit (ijdock-builder.ts: every opening cut into the shell wall it sits
 * on, with reveals and the glass set back). Fronts (oosterdokseiland-wonen-inventory.json), read off Gemeente Amsterdam
 * panoramas (CC BY 4.0) rectified at 20 px/m on the facade-ring frames (artifacts/tall/oosterdokseiland-wonen) and the brief crops:
 *  - west (e6/e8/e10) and the south-west water front's west half (e11/e14/e15): dark grey brick with wide windows over beige
 *    panels on a 3 m storey grid (TMX7316010203-000354_pano_0001_000574 2017, recording_2025-06-17_09-10-34_00853 2025);
 *  - a two-storey shop plinth on the west and water fronts: tall glass bays between dark brick piers, a transom at 3.6 m
 *    (recording_2025-06-17_09-10-34_00838/00842/00846 2025: Albert Heijn, Mama Pancakes, TrainMore);
 *  - the water front's east half (e22/e23): a pale grey balcony block, storey-high glass behind slab balconies, thin dark posts
 *    (TMX7316010203-001982_pano_0000_000093 2021);
 *  - the east front on the Simon Carmiggeltstraat (e24/e0): a light grey-beige precast concrete grid, every other bay a deep
 *    loggia (b_20241211_1256_Track04_Sphere_00024 2024, TMX7316010203-002632_pano_0000_000328 2022);
 *  - north (e3) and the courtyard: no photo; the brick front's window system, sparser.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, weldTJunctions, type Surf} from './canal-front-kit';
import {letters, roofHeightAt, type Frame} from './nearbar-kit';
import {cut, faces, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import source from './oosterdokseiland-wonen-footprints.json';

const SRC = source as unknown as Src;

/** The west front's window pairs; the other brick walls carry the water front's window-over-panel. */
const WEST = new Set([6, 8, 10]);
const BALCONY = new Set([22, 23]);
const GRID = new Set([0, 24]);
/** Fronts with the shop plinth. */
const PLINTH = new Set([6, 10, 11, 15, 22, 23]);
const PLINTH_TOP = 5.4, TRANSOM = 3.6, STOREY = 3.0;
/** Shop lettering per edge: centre along the front and half width (TRAIN MORE on e15, Albert Heijn on e23). */
const SIGNS: Record<number, {t: (len: number) => number; half: number}> = {15: {t: len => len / 2, half: 1.3}, 23: {t: () => 5.5, half: 3.6}};

type Deco = {kind: 'slab' | 'post'; t0: number; t1: number; y0: number; y1: number};

const floors = (low: number, top: number, base: number) => {
  const out: number[] = [];
  for (let f = base; f + 2.7 <= top - 0.3; f += STOREY) if (f >= low + 0.2) out.push(f);
  return out;
};

function plinth(len: number, low: number, pier: number, bayW: number): Win[] {
  if (low > 0.5) return [];
  const n = Math.max(1, Math.round(len / bayW)), bay = len / n, out: Win[] = [];
  for (let k = 0; k < n; k++) {
    const t0 = k * bay + pier / 2, t1 = (k + 1) * bay - pier / 2;
    if (t1 - t0 < 1.2) continue;
    out.push({t0, t1, y0: 0.15, y1: TRANSOM - 0.1, depth: 0.3, frame: true});
    out.push({t0, t1, y0: TRANSOM + 0.12, y1: PLINTH_TOP - 0.3, depth: 0.3, frame: true});
  }
  return out;
}

/** Dark brick, per 3.2 m column: on the west front a pair of narrow windows (2025 crops), on the water front and the unphotographed
 *  north and courtyard walls a wide window over a beige panel (2017 crop). Glass and panel keep 0.25 m apart: holeShellWalls
 *  wants 0.1 m of wall round each opening. */
function brickFront(len: number, low: number, top: number, hasPlinth: boolean, pairs: boolean): Win[] {
  const out: Win[] = hasPlinth ? plinth(len, low, 0.9, 4.6) : [];
  const pitch = 3.2, n = Math.floor((len - 0.8) / pitch);
  if (n < 1) return out;
  const c0 = (len - (n - 1) * pitch) / 2;
  for (const f of floors(low, top, hasPlinth || low > 0.5 ? PLINTH_TOP : 0.6)) for (let k = 0; k < n; k++) {
    const tc = c0 + pitch * k;
    if (pairs) {
      out.push({t0: tc - 1.35, t1: tc - 0.2, y0: f + 0.45, y1: f + 2.55, frame: true});
      out.push({t0: tc + 0.2, t1: tc + 1.35, y0: f + 0.45, y1: f + 2.55, frame: true});
    } else {
      out.push({t0: tc - 1.2, t1: tc + 1.2, y0: f + 0.15, y1: f + 0.8, depth: 0.12, back: 'sandstone', frame: false});
      out.push({t0: tc - 1.2, t1: tc + 1.2, y0: f + 1.05, y1: f + 2.6, frame: true});
    }
  }
  return out;
}

/** The pale balcony block: storey-high glass between slab balconies, a thin dark post at every bay edge. */
function balconyFront(len: number, low: number, top: number, hasPlinth: boolean): {wins: Win[]; deco: Deco[]} {
  const wins: Win[] = hasPlinth ? plinth(len, low, 0.6, 4.2) : [], deco: Deco[] = [];
  const n = Math.max(1, Math.round(len / 3.5)), bay = len / n;
  for (const f of floors(low, top, hasPlinth ? PLINTH_TOP : 0.6)) {
    for (let k = 0; k < n; k++) wins.push({t0: k * bay + 0.25, t1: (k + 1) * bay - 0.25, y0: f + 0.12, y1: f + 2.7, frame: true});
    if (f > PLINTH_TOP + 0.1 || !hasPlinth) {
      deco.push({kind: 'slab', t0: 0.1, t1: len - 0.1, y0: f - 0.12, y1: f + 0.12});
      for (let k = 0; k <= n; k++) { const t = Math.min(len - 0.15, Math.max(0.15, k * bay)); deco.push({kind: 'post', t0: t - 0.05, t1: t + 0.05, y0: f + 0.12, y1: f + STOREY - 0.12}); }
    }
  }
  // the top slab over the last storey
  const fs = floors(low, top, hasPlinth ? PLINTH_TOP : 0.6);
  if (fs.length) deco.push({kind: 'slab', t0: 0.1, t1: len - 0.1, y0: fs[fs.length - 1] + STOREY - 0.12, y1: fs[fs.length - 1] + STOREY + 0.12});
  return {wins, deco};
}

/** The precast grid: a 2.9 m bay, every other bay a deep loggia, the rest a window pair; a glazed lobby base. */
function gridFront(len: number, low: number, top: number): Win[] {
  const out: Win[] = [];
  const pitch = 2.9, n = Math.floor((len - 0.6) / pitch);
  if (n < 1) return out;
  const c0 = (len - (n - 1) * pitch) / 2;
  if (low < 0.5) for (let k = 0; k < n; k++) {
    const tc = c0 + pitch * k;
    if (k % 3 === 1) continue;  // blank precast piers and the garage doors between the lobby glass
    out.push({t0: tc - 1.05, t1: tc + 1.05, y0: k % 3 === 2 ? 0.15 : 1.2, y1: 4.6, depth: 0.3, frame: true});
  }
  for (const f of floors(low, top, PLINTH_TOP)) for (let k = 0; k < n; k++) {
    const tc = c0 + pitch * k, loggia = k % 2 === 1;
    out.push(loggia
      ? {t0: tc - 1.15, t1: tc + 1.15, y0: f + 0.2, y1: f + 2.6, depth: 1.2, frame: false}
      : {t0: tc - 0.95, t1: tc + 0.95, y0: f + 0.45, y1: f + 2.45, frame: true});
  }
  return out;
}

function box(s: Soup, c: Col, F: Frame, d: Deco, o0: number, o1: number) {
  const {t0, t1, y0, y1} = d;
  s.local(c, F, 0, [
    [[t0, y0, o1], [t1, y0, o1], [t1, y1, o1]], [[t0, y0, o1], [t1, y1, o1], [t0, y1, o1]],
    [[t0, y0, o0], [t0, y0, o1], [t0, y1, o1]], [[t0, y0, o0], [t0, y1, o1], [t0, y1, o0]],
    [[t1, y0, o1], [t1, y0, o0], [t1, y1, o0]], [[t1, y0, o1], [t1, y1, o0], [t1, y1, o1]],
    [[t0, y1, o1], [t1, y1, o1], [t1, y1, o0]], [[t0, y1, o1], [t1, y1, o0], [t0, y1, o0]],
    [[t0, y0, o0], [t1, y0, o0], [t1, y0, o1]], [[t0, y0, o0], [t1, y0, o1], [t0, y0, o1]],
  ]);
}

export function buildOosterdokseilandWonen(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = SRC.surfaces;
  const fs: Face[] = faces(SRC);
  // merged at 8 cm, not the kit's 15: at 15 the 0.16 m return wall by e22 joined e22's union and vanished, a 32 m crack
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: 0.08});
  // the merged walls meet their neighbours at T-junctions (a 32 m crack by e22); weld them shut
  surfaces = weldTJunctions(surfaces);
  const merged = surfaces;
  // wall colour by the front it stands on
  const tone = new Map<Surf, Col>();
  // on the plane and within the edge's own run: e11/e15 lie on e23's line but are brick
  const onFront = (x: Surf, f: Face) => x.type === 'WallSurface' && x.rings[0].every(p => {
    const F = f.F, dx = p[0] - F.origin[0], dz = p[2] - F.origin[1], t = dx * F.tangent[0] + dz * F.tangent[1];
    return Math.abs(dx * F.n[0] + dz * F.n[1]) < 0.4 && t > -0.5 && t < f.len + 0.5;
  });
  const markTone = () => { for (const f of fs) if (f.edge !== null && (BALCONY.has(f.edge) || GRID.has(f.edge))) for (const x of surfaces) if (!tone.has(x) && onFront(x, f)) tone.set(x, BALCONY.has(f.edge) ? 'white' : 'stone'); };
  markTone();
  const col = (w: Surf): Col => tone.get(w) ?? 'greyBrick';
  const frames: Record<number, Face> = {};
  let dropped = 0;
  for (const f of fs) {
    if (f.top - f.low < 3 || f.len < 2.5) continue;
    if (f.edge !== null) frames[f.edge] = f;
    const e = f.edge;
    let wins: Win[], deco: Deco[] = [];
    if (e !== null && GRID.has(e)) wins = gridFront(f.len, f.low, f.top);
    else if (e !== null && BALCONY.has(e)) ({wins, deco} = balconyFront(f.len, f.low, f.top, PLINTH.has(e)));
    else wins = brickFront(f.len, f.low, f.top, e !== null && PLINTH.has(e), e !== null && WEST.has(e));
    // a lower roof in front of any part of the window (courtyard steps) drops it, not only one in front of its centre
    const roofIn = (t: number, y: number) => [0.3, 0.8].some(o => { const h = roofHeightAt(SRC.surfaces, f.F.origin[0] + f.F.tangent[0] * t + f.F.n[0] * o, f.F.origin[1] + f.F.tangent[1] * t + f.F.n[1] * o); return h !== null && h > y - 0.2; });
    // and a roof just behind the wall inside the window's height (a step of the shell) would show through the set-back glass
    const roofBehind = (w: Win) => [w.t0 + 0.05, (w.t0 + w.t1) / 2, w.t1 - 0.05].some(t => [-0.3, -0.6].some(o => { const h = roofHeightAt(SRC.surfaces, f.F.origin[0] + f.F.tangent[0] * t + f.F.n[0] * o, f.F.origin[1] + f.F.tangent[1] * t + f.F.n[1] * o); return h !== null && h > w.y0 - 0.1 && h < w.y1 + 0.1; }));
    wins = wins.filter(w => !roofBehind(w) && w.t0 > 0.15 && w.t1 < f.len - 0.15 && inOneWall(surfaces, f.F, w) && ![w.t0 + 0.05, w.t1 - 0.05].some(t => roofIn(t, w.y0)));
    // the sign fascias: the upper plinth glass under the shop lettering is solid wall (the letters stand on it)
    const sign = e !== null ? SIGNS[e] : undefined;
    if (sign) wins = wins.filter(w => !(Math.abs(w.y0 - (TRANSOM + 0.12)) < 0.01 && w.t1 > sign.t(f.len) - sign.half && w.t0 < sign.t(f.len) + sign.half));
    const r = cut(s, surfaces, f.F, wins, col);
    surfaces = r.rest; dropped += r.dropped;
    markTone();
    for (const d of deco) {
      if (!inOneWall(merged, f.F, {...d, t0: d.t0 - 0.1, t1: d.t1 + 0.1, y0: d.y0 - 0.2, y1: d.y1 + 0.2}, true)) continue;
      // nothing over a lower roof in front of the wall (the e19 shop roof at 10.1 m beside e22)
      const out = d.kind === 'slab' ? 1.3 : 1.2;
      if ([d.t0, d.t1].some(t => [0.3, out].some(o => { const h = roofHeightAt(SRC.surfaces, f.F.origin[0] + f.F.tangent[0] * t + f.F.n[0] * o, f.F.origin[1] + f.F.tangent[1] * t + f.F.n[1] * o); return h !== null && h > d.y0 - 0.3; }))) continue;
      if (d.kind === 'slab') box(s, 'white', f.F, d, -0.05, 1.3);
      else box(s, 'dark', f.F, d, 1.12, 1.24);   // a thin post at the balcony's front edge
    }
    if (process.env.OOSTERDOK_DEBUG) console.log('face', e, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped);
  }
  if (process.env.OOSTERDOK_DEBUG) console.log('oosterdokseiland-wonen openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: SRC.nativeRing}, {
    wall: 'greyBrick', roof: 'concrete',
    wallFor: w => col(w as Surf),
    roofFor: () => 'concrete',
  });
  s.flush(b);
  // shop signs on the solid fascia over the shop glass (2025 crops): TRAIN MORE on the water-front corner, Albert Heijn on the balcony block
  if (frames[15]) for (const [word, y] of [['TRAIN', TRANSOM + 0.95], ['MORE', TRANSOM + 0.3]] as const) letters(b, frames[15].F, word, SIGNS[15].t(frames[15].len), y, -0.1, 0.085, 0.22, 'white');
  if (frames[23]) letters(b, frames[23].F, 'ALBERT HEIJN', SIGNS[23].t(0), TRANSOM + 0.45, -0.1, 0.1, 0.22, 'blue');
}
