import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, chevronOutline, mergeGableHalves, roofSlope, wallInfo, type WallGeom, type Zone} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import apolloSource from './gratama-apollolaan-footprints.json';
import mozartSource from './gratama-mozartkade-footprints.json';

/**
 * J. Gratama's 1926 villa park on the Apollolaan and the Mozartkade (Apollobuurt, Plan Zuid; ordekaart object 10365, orde 1,
 * 42 BAG panden, one or more per house number): short rows, pairs and detached villas of two brick storeys under steep
 * pantile roofs, eaves about 6.4 m, ridges 11.5-13.5 m (3DBAG). Two models on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - gratama-apollolaan: Apollolaan 20-50 (even) and Stadionweg 2 (19 panden, the Apollolaan 48 garage row included);
 *  - gratama-mozartkade: Mozartkade 1-17 (23 panden, the garage rows by Mozartkade 12 and 15 included).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/gratama-*-brief.md (50 px/m), heights
 * on gratama-apollolaan w02-231 (recording_2025-07-15_11-16-59_01719, Apollolaan 32-38) against 3DBAG's 6.4 m eaves:
 *  - one language on every front: dark purple-brown brick; ground windows of three lights under a band of small transom
 *    panes, white frames and a white lintel; a white sill course at 4.2 m; upper casements in pairs (1.4 m at a 2.42 m pitch)
 *    with small-paned top lights; a deep white boxed eaves at 6.4 m that runs round the rows' rounded corners;
 *  - over the eaves the steep pantile roof carries long white wall dormers with a dense row of small casements (3DBAG draws
 *    them as walls with their foot at the eaves; on the rounded three-storey corners they stand flush on the front);
 *  - bell gables at the row and villa ends: the brick gable under a broad white bargeboard, an elongated six-sided attic light;
 *  - one-storey garage rows under hipped pantile roofs: dark doors, each with a tall white diamond.
 * Walls with no panorama (the gardens) take the same storey style: the design is one language all round.
 */
const C = {brick: 'brick', sash: 'frame', white: 'concrete', door: 'green', tile: 'ochre', flat: 'slate', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; bagId: string; extraBagIds: string[]; nativeRings: number[][][]};
type Surf = {type: string; rings: number[][][]};
type V3 = [number, number, number];

/** Heights (m over the pavement). */
const EAVES = 6.4, SILL = 4.2;
const Y = {g: [0.85, 2.8] as [number, number], u: [4.3, 5.9] as [number, number], u2: [7.0, 8.2] as [number, number]};
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.15, edge: 0.07, bar: 0.05, frame: C.sash, ...o});
/** upper casement pair: two lights under a top light 0.45 m deep, three small panes in it (drawn as the transom bar) */
const UP = WIN({cols: 2, bars: [Y.u[1] - Y.u[0] - 0.45]});
const GROUND = WIN({cols: 3, bars: [Y.g[1] - Y.g[0] - 0.45]});
/** the wall dormers: a dense row of small casements */
const DORMER = WIN({depth: 0.1, edge: 0.05, cols: 1});

/** Wall pieces drawn plain (x, z in the complex frame), as Stuyt's PLAIN_HOLDOUTS: two 3DBAG pieces 0.1 m apart and partly
 * overlapping at Mozartkade 7 (a ground window on one stood behind the other: audit poke), and the short flush piece under the
 * Mozartkade 17 roof whose dormer row pierced 3DBAG's roof. */
const PLAIN_AT: Record<string, [number, number][]> = {'gratama-mozartkade': [[35.81, -2.85], [-61.98, -42.25]]};

/** BAG suffixes of the one-storey garage rows (5.5-5.9 m ridges). */
const GARAGES = new Set(['127416', '062183', '105814', '134083', '073138', '141643', '097867', '130046']);

const inRing = (r: number[][], x: number, z: number) => {
  let yes = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) yes = !yes;
  return yes;
};
/** Distance from (x, z) to a wall's foot segment. */
const segDist = (x: number, z: number, w: WallGeom) => {
  const tx = w.n[1], tz = -w.n[0], t = Math.max(-w.len / 2, Math.min(w.len / 2, (x - w.cx) * tx + (z - w.cz) * tz));
  return Math.hypot(x - w.cx - tx * t, z - w.cz - tz * t);
};
const both = (b: BuildingTools, F: FR, q: V3[], c: Col) => addPolys(b, F.f, [{pts: q}, {pts: [...q].reverse()}], c);
/** Opening centres a zoned row puts on a wall (the kit's even spacing). */
const centres = (len: number, pitch: number) => { const n = Math.max(1, Math.round(len / pitch)), p = len / n; return {p, at: Array.from({length: n}, (_, k) => (k + 0.5) * p)}; };

function brickZone(w: WallGeom, gable = false): Zone {
  const top = w.yt, gw = Math.min(2.9, centres(w.len, 4.85).p - 1.0), uw = Math.min(1.4, centres(w.len, 2.42).p - 0.9);
  const dormerFlush = !gable && top > EAVES + 1.0, dy: [number, number] = [EAVES + 0.75, Math.min(top - 0.35, EAVES + 2.0)];
  return {
    bands: [[dormerFlush ? EAVES + 0.3 : 99, C.brick], [99, C.white]],
    // the openings keep 0.5 m of brick to each end of a short wall piece (rounded corners, bays): the audit's silhouette
    rows: [
      ...(gw >= 0.9 ? [{y: Y.g, pitch: 4.85, w: gw, o: GROUND}] : []),
      ...(uw >= 0.7 ? [{y: Y.u, pitch: 2.42, w: uw, o: UP}] : []),
      ...(dormerFlush && dy[1] - dy[0] > 0.5 ? [{y: dy, pitch: 0.95, gap: 0.3, o: DORMER}] : []),
    ],
    extra: (b, F) => {
      const len = F.len;
      // white lintel over every ground light, the sill course, the boxed eaves
      if (gw >= 0.9) for (const s of centres(len, 4.85).at) slab(b, F.f, s, Y.g[1] + 0.02, gw + 0.3, 0.2, 0.12, C.white, 0);
      if (top > SILL + 0.5) ledgeStrip(b, F.f, len / 2, SILL - 0.08, len + 0.02, 0.12, 0.07, C.white, 0);
      if (top > EAVES - 0.4) {
        const y = gable ? EAVES + 0.05 : Math.min(top, EAVES + 0.05);
        boxBand(b, F, -0.02, len + 0.02, y - 0.32, y, dormerFlush ? 0.25 : 0.55, C.white);
        if (dormerFlush) boxBand(b, F, 0, len, top - 0.18, top + 0.02, 0.2, C.white);
      }
    },
  };
}
function dormerZone(w: WallGeom): Zone {
  const y0 = w.yb + 0.3, y1 = Math.min(w.yt - 0.3, w.yb + 1.6);
  return {bands: [[99, C.white]], rows: y1 - y0 > 0.5 ? [{y: [y0, y1], pitch: 0.95, gap: 0.3, o: DORMER}] : [],
    extra: (b, F) => { if (w.yt - w.yb > 0.8) boxBand(b, F, 0, F.len, w.yt - 0.16, w.yt + 0.02, 0.18, C.white); }};
}
function garageZone(w: WallGeom): Zone {
  return {bands: [[99, C.brick]], rows: w.len >= 2.6 && w.yt > 2.6 ? [{y: [0.05, 2.25], pitch: 2.9, w: 2.25, o: {depth: 0.12, edge: 0.06, frame: C.white, back: C.door}}] : [],
    extra: (b, F) => {
      if (w.len < 2.6 || w.yt <= 2.6) return;
      // the tall white diamond on each door
      for (const s of centres(F.len, 2.9).at) both(b, F, [[s, 0.35, -0.07], [s + 0.32, 1.15, -0.07], [s, 2.0, -0.07], [s - 0.32, 1.15, -0.07]], C.white);
      // its top 5 cm under the roof edge (flush with 3DBAG's flat garage roofs it z-fought)
      boxBand(b, F, 0, F.len, w.yt - 0.27, w.yt - 0.05, 0.35, C.white);
    }};
}

/** The bell gables: a broad white bargeboard along every sloping top edge of a wall standing over the eaves, and the
 * elongated six-sided attic light under the apex. */
function gables(b: BuildingTools, src: Shell) {
  src.surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface') return;
    const w = wallInfo(src as never, s as never, i);
    if (!w || w.len < 3.5) return;
    const r = s.rings[0], ys = r.map(p => p[1]), apex = Math.max(...ys);
    if (apex < EAVES + 2.5 || w.stepTop === undefined) return;
    const F: FR = {f: w.f, len: w.len};
    const loc = r.map(p => { const dx = p[0] - w.f.origin[0], dz = p[2] - w.f.origin[1]; return [dx * w.f.tangent[0] + dz * w.f.tangent[1], p[1]] as [number, number]; });
    for (let k = 0; k < loc.length; k++) {
      let a = loc[k], c = loc[(k + 1) % loc.length];
      // a half gable (3DBAG split at the apex): stop the board 0.3 m short of the apex at the wall's end, where the other
      // half's board meets it in nearly the same plane
      const atEnd = (p: [number, number]) => p[1] > apex - 0.05 && (p[0] < 0.3 || p[0] > w.len - 0.3);
      const short = (p: [number, number], q: [number, number]): [number, number] => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k2 = Math.min(0.3, L / 3) / L; return [p[0] + (q[0] - p[0]) * k2, p[1] + (q[1] - p[1]) * k2]; };
      if (atEnd(a)) a = short(a, c);
      if (atEnd(c)) c = short(c, a);
      // sloping edges only: not the flat ones, not the vertical steps 3DBAG leaves in a gable's outline
      if (Math.min(a[1], c[1]) < w.stepTop - 0.05 || Math.abs(c[1] - a[1]) < 0.25 || Math.abs(c[0] - a[0]) < 0.35 * Math.abs(c[1] - a[1])) continue;
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L, sgn = ny > 0 ? -1 : 1, th = 0.45;
      // the board hangs down from the edge (inward, into the wall), 0.12 m proud, its top edge a little over the roof line
      const ox = nx * sgn * th, oy = ny * sgn * th, up = 0.06;
      const q: V3[] = [[a[0] - nx * sgn * up, a[1] - ny * sgn * up, 0.12], [c[0] - nx * sgn * up, c[1] - ny * sgn * up, 0.12], [c[0] + ox, c[1] + oy, 0.12], [a[0] + ox, a[1] + oy, 0.12]];
      both(b, F, q, C.white);
      both(b, F, [[q[0][0], q[0][1], 0], [q[1][0], q[1][1], 0], [q[1][0], q[1][1], 0.12], [q[0][0], q[0][1], 0.12]], C.white);
      both(b, F, [[q[3][0], q[3][1], 0], [q[2][0], q[2][1], 0], [q[2][0], q[2][1], 0.12], [q[3][0], q[3][1], 0.12]], C.white);
    }
    const top = loc.reduce((m, p) => (p[1] > m[1] ? p : m), loc[0]);
    // only on a whole gable (apex inside the wall): a half that 3DBAG split at the apex would hang it over the other half
    if (apex - w.stepTop > 3.2 && top[0] > 1.2 && top[0] < w.len - 1.2) {
      const y = Math.min(apex - 1.9, w.stepTop + 2.6), outer = chevronOutline(1.9, 0.62, 0.32), inner = chevronOutline(1.7, 0.44, 0.24);
      // a white frame ring 6 cm out, closed to the wall, round the dark light 4.5 cm out (the ring leaves the light uncovered: no doubled face)
      const P = ([x, h]: [number, number], o: number): V3 => [top[0] + x, y + h, o];
      for (let k = 0; k < outer.length; k++) {
        const k1 = (k + 1) % outer.length;
        addPolys(b, F.f, [{pts: [P(outer[k], 0.06), P(outer[k1], 0.06), P(inner[k1], 0.06), P(inner[k], 0.06)]}], C.white);
        both(b, F, [P(outer[k], 0), P(outer[k1], 0), P(outer[k1], 0.06), P(outer[k], 0.06)], C.white);
      }
      addPolys(b, F.f, [{pts: inner.map(q => P(q, 0.045))}], C.glass);
    }
  });
}

/** Lean of the mansard's steep lower slope (deg from horizontal). */
const LEAN = 72, FLUSH_TOP = 10.0;
/**
 * 3DBAG draws the steep lower slope of the rows' roofs as the front wall carried up from the 6.4 m eaves to 7.6-9 m (the panoramas:
 * pantiles from the eaves box up to the set-back wall dormers, gratama-apollolaan w02-231). A ground-standing wall quad whose
 * flat top lies between eaves + 1 m and 9 m is cut at the eaves; the part above becomes a pantile slope leaning back at 72 deg
 * to the old top line, under 3DBAG's roof edge. Higher walls are the flush three-storey corner fronts and stay walls.
 */
function leanMansards(src: Shell): Shell {
  const out: Surf[] = [], pands: number[] = [];
  src.surfaces.forEach((s, i) => {
    const r = s.rings[0], keep = () => { out.push(s as Surf); pands.push(src.surfacePand![i]); };
    if (s.type !== 'WallSurface') return keep();
    const ys = r.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), tops = r.filter(p => p[1] > lo + 0.5);
    if (lo > 0.35 || hi <= EAVES + 1.0 || hi > FLUSH_TOP || tops.length < 2 || hi - Math.min(...tops.map(p => p[1])) > 0.15) return keep();
    const w = wallInfo(src as never, s as never, i);
    if (!w || !w.rect || w.len < 1.0) return keep();
    const d = (hi - EAVES) / Math.tan(LEAN * Math.PI / 180), cut = (p: number[]) => (p[1] > lo + 0.5 ? [p[0], EAVES, p[2]] : p);
    out.push({type: 'WallSurface', rings: [r.map(cut)]}); pands.push(src.surfacePand![i]);
    out.push({type: 'RoofSurface', rings: [r.map(p => (p[1] > lo + 0.5 ? [p[0] - w.f.n[0] * d, p[1], p[2] - w.f.n[1] * d] : [p[0], EAVES, p[2]]))]}); pands.push(src.surfacePand![i]);
  });
  return {...src, surfaces: out as never, surfacePand: pands};
}

function build(b: BuildingTools, raw: Src, id: string) {
  const ids = [raw.bagId, ...raw.extraBagIds];
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const mg = mergeGableHalves(split.flat() as never, pandOf);
  const pands = mg.pands ?? pandOf;
  const welded: Shell = {...raw, surfacePand: pands, surfaces: weldTJunctions(snapAcrossPands(mg.surfaces as never, pands) as never) as never};
  const src = leanMansards(welded);
  // the gables' rebuilt rectangles (brick to their stepped top, the eaves box across them at 6.4 m)
  const key = (x: number, z: number) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const gableKeys = new Set(src.surfaces.flatMap((s, i) => {
    if (s.type !== 'WallSurface') return [];
    const w = wallInfo(src as never, s as never, i);
    return w && w.stepTop !== undefined && Math.max(...s.rings[0].map(p => p[1])) > w.stepTop + 1.5 ? [key(w.cx, w.cz)] : [];
  }));
  const garageAt = (x: number, z: number) => raw.nativeRings.some((r, k) => GARAGES.has(ids[k].slice(-6)) && inRing(r, x, z));
  buildHandBlock(b, {
    src, fronts: [], wall: C.brick, roof: C.tile, ledge: C.white, setbackAbove: 99, setbackColour: C.white,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    // the walls over the eaves (dormer fronts and cheeks) are white boarding
    // (a gable's triangle over its rebuilt rectangle also starts at the eaves, but rises more than 2.6 m: brick)
    shellWallFor: s => { const ys = s.rings[0].map(p => p[1]), lo = Math.min(...ys); return lo > EAVES - 0.3 && Math.max(...ys) - lo < 2.6 ? C.white : undefined; },
    plain: w => w.len < 0.9 || (PLAIN_AT[id] ?? []).some(([x, z]) => segDist(x, z, w) < 0.3),
    zoned: w => {
      if (garageAt(w.cx - w.n[0] * 0.4, w.cz - w.n[1] * 0.4)) return garageZone(w);
      if (w.yb > EAVES - 0.3) return dormerZone(w);
      if (w.yb > 1.5) { const uw = Math.min(1.4, centres(w.len, 2.42).p - 0.9); return {bands: [[99, C.brick]], rows: uw >= 0.7 ? [{y: Y.u, pitch: 2.42, w: uw, o: UP}] : []}; }
      return brickZone(w, gableKeys.has(key(w.cx, w.cz)));
    },
  });
  flushFaces(b);
  gables(b, src);
}

export const GRATAMA_APOLLO_IDS = ['gratama-apollolaan', 'gratama-mozartkade'] as const;
const SOURCES: Record<(typeof GRATAMA_APOLLO_IDS)[number], unknown> = {'gratama-apollolaan': apolloSource, 'gratama-mozartkade': mozartSource};
export const buildGratamaApollo = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, SOURCES[id as (typeof GRATAMA_APOLLO_IDS)[number]] as Src, id);
