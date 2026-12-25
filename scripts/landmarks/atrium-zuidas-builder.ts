import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {roofPrism, gridFacade, type GridOptions} from './roof-prism-kit';
import {openTopPrism, upwardRoofPlane} from './house-geometry';
import {archSlab, letters, setSink, slab, type Frame} from './nearbar-kit';
import {arclengthNear, mullionStations, perimeter, roundedRectPlan, slabBandOutline, type PlanPt} from '../../src/canalRecall/landmarks/slabBandPlan';
import source from './atrium-zuidas-footprints.json';

/**
 * The Atrium complex, Strawinskylaan 3001-4129 (Zuidas): five BAG pands in one model, native east/south metres from the
 * Atrium Parkeergarage ring's vertex average (scripts/landmarks/atrium-zuidas-footprints.json, atrium-zuidas-prepare.ts),
 * y above each pand's 3DBAG ground.
 *
 *  - 0363100012074056, the former NMB hoofdkantoor (BAG 1972, opened 1974; called the Atrium since about 1990, nl.wikipedia
 *    "Zuidas"): the 3DBAG LoD2.2 massing, one closed prism per roof plane. Grid blocks (roofs 30-55 m) in light aluminium
 *    grid on blue-grey glass. The grid is measured on rectified panoramas (TMX7316010203-002228_pano_0002_000389 north,
 *    recording_2024-09-03_05-15-44_00034 west): storeys of 4.1 m with transoms at 0, 1.4, 2.0 and 3.4 m, a grey spandrel
 *    row at the foot, mullions every 1.45 m and a 0.35 m sliver after every sixth bay. The upper block oversails the four
 *    lower storeys behind a dark soffit, with a slot and a half-round glazed shaft in the middle of the north front.
 *    Granite cores (roofs >= 55 m) with large
 *    arched windows at the top and the emblem panel facing Parnassusweg (Commons Zuidas Strawinsky 04, panorama
 *    recording_2024-09-03_05-15-44_00043); the granite east wing (15-30 m) with ribbon windows (2016 panorama).
 *  - 0363100012246583, the Atrium Zuidtoren (2018 per nl.wikipedia "Lijst van hoogste gebouwen van Amsterdam": 68.0 m,
 *    16 storeys; BAG 2017): a rounded tower with a bronze slab edge at every floor; the slabs stop short of a corner on
 *    groups of storeys, so the curved glass corner shows (Commons Zuidas Strawinsky 02 and 11, panorama w02 2024).
 *  - 0363100012246582, the glazed entrance lobby on Strawinskylaan (BAG 2019, two storeys; 3DBAG 8.6 m): the ATRIUM
 *    letters stand on the canopy at the deck's north edge (panorama recording_2024-09-02_09-15-33_01297). The banded tower
 *    seen behind them from Strawinskylaan is the Zuidtoren (its 22-24 degree width and 32-39 degree height fit the 32 m
 *    north face 80-100 m away; no tower stands on this pand in the 2024 Parnassusweg panorama).
 *  - 0363100012246549, the north-east block on Strawinskylaan (BAG 2018): bronze slabs as on the Zuidtoren, ground storey
 *    6 m, nine floors of 3.75 m to the 39.7 m roof (3DBAG), a set-back top storey to 43.7 m.
 *  - 0363100012244160, the Atrium Parkeergarage (BAG 2018): only its exposed parts, the 8.7 m deck (a canopy on dark columns
 *    along Strawinskylaan and over the lobby), the 13 m entrance block and the low ramps; its 3DBAG roofs over the other pands are dropped.
 */
type P3 = number[];
type Surf = {type: string; rings: P3[][]};
type Pand = {bagId: string; nativeRing: number[][]; surfaces: Surf[]};
const SRC = source as unknown as {pands: Pand[]};
const pand = (id: string) => SRC.pands.find(p => p.bagId === id)!;
const GARAGE = pand('0363100012244160'), NMB = pand('0363100012074056'), ZUID = pand('0363100012246583'), NORTH = pand('0363100012246582'), NE = pand('0363100012246549');

// ---- plan helpers -----------------------------------------------------------------------------------------------------
/** The Zuidas grid here runs 3.3 degrees off RD north (the BAG edges of all five pands): u east along the fronts, v south. */
const TH = -3.3 * Math.PI / 180, U: PlanPt = [Math.cos(TH), Math.sin(TH)], V: PlanPt = [-Math.sin(TH), Math.cos(TH)];
const toXZ = (p: PlanPt): PlanPt => [p[0] * U[0] + p[1] * V[0], p[0] * U[1] + p[1] * V[1]];
const toUV = (x: number, z: number): PlanPt => [x * U[0] + z * U[1], x * V[0] + z * V[1]];
function inPoly(x: number, z: number, r: number[][]) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], zi = r[i].length > 2 ? r[i][2] : r[i][1], xj = r[j][0], zj = r[j].length > 2 ? r[j][2] : r[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
/** Local rectangle (u0, u1, v0, v1) spanned by the ring points that pass `keep`. */
function uvBox(ring: number[][], keep: (x: number, z: number) => boolean = () => true) {
  const uv = ring.filter(p => keep(p[0], p[1])).map(p => toUV(p[0], p[1]));
  return {u0: Math.min(...uv.map(p => p[0])), u1: Math.max(...uv.map(p => p[0])), v0: Math.min(...uv.map(p => p[1])), v1: Math.max(...uv.map(p => p[1]))};
}
const shapeOf = (outer: PlanPt[], hole?: PlanPt[]) => {
  const s = new T.Shape(outer.map(([x, z]) => new T.Vector2(x, z)));
  if (hole) s.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, z))));
  return s;
};
const extrude = (s: T.Shape, y: number, h: number, steps = 6) => {
  const g = new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: steps});
  g.rotateX(Math.PI / 2); g.translate(0, y + h, 0);
  return g;
};
const area = (r: P3[]) => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[2] - q[0] * p[2]; }, 0) / 2);
const roofsOf = (p: Pand) => p.surfaces.filter(s => s.type === 'RoofSurface').map(s => ({rings: s.rings, h: s.rings[0].reduce((a, q) => a + q[1], 0) / s.rings[0].length, c: [s.rings[0].reduce((a, q) => a + q[0], 0) / s.rings[0].length, s.rings[0].reduce((a, q) => a + q[2], 0) / s.rings[0].length] as PlanPt}));

// ---- banded towers ----------------------------------------------------------------------------------------------------
type Corner = 'NE' | 'SE' | 'SW' | 'NW';
type Tower = {
  box: {u0: number; u1: number; v0: number; v1: number}; r: number; base: number; top: number;
  slabs: {y: number; h: number; out: number; open?: Corner[]}[]; gap: number; inset: number;
  module: number; glass: string; band: string; fin: string;
};
/** roundedRectPlan's corners in ring order (it starts at the north face's east end and runs NE, SE, SW, NW). */
const CORNERS: Corner[] = ['NE', 'SE', 'SW', 'NW'];
function towerRing(t: Tower, grow = 0): PlanPt[] {
  return roundedRectPlan(t.box.u0 - grow, t.box.u1 + grow, t.box.v0 - grow, t.box.v1 + grow, t.r + grow, 8).map(toXZ);
}
function bandedTower(b: BuildingTools, t: Tower) {
  const ring = towerRing(t);
  b.add(openTopPrism(shapeOf(ring), t.base, t.top), t.glass as never);
  b.add(upwardRoofPlane(shapeOf(ring), t.top), 'slate' as never);
  const {total} = perimeter(ring);
  const cornerAt = (c: Corner) => {
    const {u0, u1, v0, v1} = t.box, k = t.r * (1 - Math.SQRT1_2);
    const uv: PlanPt = c === 'NE' ? [u1 - k, v0 + k] : c === 'SE' ? [u1 - k, v1 - k] : c === 'SW' ? [u0 + k, v1 - k] : [u0 + k, v0 + k];
    return arclengthNear(ring, toXZ(uv));
  };
  const half = Math.PI * t.r / 4 + t.gap;
  for (const s of t.slabs) {
    const gaps = (s.open ?? []).map(c => cornerAt(c)).sort((a, b) => a - b);
    if (!gaps.length) {
      const o = slabBandOutline(ring, {out: s.out, inset: t.inset});
      b.add(extrude(shapeOf(o.outer, o.hole), s.y, s.h), t.band as never);
      continue;
    }
    for (let i = 0; i < gaps.length; i++) {
      const from = gaps[i] + half, to = (i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + total) - half;
      if (to - from < 1) continue;
      const o = slabBandOutline(ring, {out: s.out, inset: t.inset, from, to, tipSteps: 6});
      b.add(extrude(shapeOf(o.outer), s.y, s.h), t.band as never);
    }
  }
  // mullion fins on the straight faces, full height behind the slabs
  for (const m of mullionStations(ring, t.module, 2, 0.6)) {
    const H = t.top - t.base - 0.3, g = new T.BoxGeometry(0.09, H, 0.2).translate(0, H / 2, 0.12);
    g.rotateY(Math.atan2(m.n[0], m.n[1])); g.translate(m.p[0], t.base + 0.15, m.p[1]);
    b.add(g, t.fin as never);
  }
  return ring;
}
/** Frame along a -> b with the normal on the side `put` rotates local +z to when the tangent is local +x (viewer's right). */
const frameOn = (a: PlanPt, b: PlanPt): Frame => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tg: PlanPt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  return {origin: a, tangent: tg, n: [-tg[1], tg[0]]};
};

// ---- the models -------------------------------------------------------------------------------------------------------
export function buildAtriumZuidas(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  // Volumes already placed, for the exposure test of the dressed walls: [ring (x,z), top].
  const vols: {ring: number[][]; h: number}[] = [];
  const heightAt = (x: number, z: number) => vols.reduce((m, v) => (inPoly(x, z, v.ring) ? Math.max(m, v.h) : m), 0);

  // ---- towers (clean volumes over the 3DBAG) ----
  const zBox = uvBox(ZUID.nativeRing, (x, z) => x < -20.1 && z > 30.5);
  const zuid: Tower = {
    box: zBox, r: 3.3, base: 0, top: 66.1, gap: 3.5, inset: 0.35, module: 1.5, glass: 'glass', band: 'bronze', fin: 'dark',
    // ground storey to 7.0 m, 15 floors of 3.9 m, the roof band; short floors read off Commons Strawinsky 02/11 and w02
    slabs: [
      {y: 6.6, h: 0.8, out: 1.1},
      ...Array.from({length: 14}, (_, k) => ({y: 10.9 + k * 3.9 - 0.75, h: 0.75, out: 0.9, open: ([
        [], [], [], ['NW'], ['NW'], ['NW'], [], ['SE'], ['SE'], ['NW', 'NE'], ['NE'], [], ['SW'], ['SW'],
      ] as Corner[][])[k]})),
      {y: 64.9, h: 1.5, out: 0.9},
    ],
  };
  // shrink the box to the glass line: the BAG ring is the slab edge
  for (const k of ['u0', 'v0'] as const) zuid.box[k] += 0.6;
  for (const k of ['u1', 'v1'] as const) zuid.box[k] -= 0.6;
  const zRing = bandedTower(b, zuid);
  vols.push({ring: zRing, h: 66.1});
  // the plant screen on the roof (3DBAG 68.1 m over the middle)
  {
    const pr = roundedRectPlan(zuid.box.u0 + 7.5, zuid.box.u1 - 5.5, zuid.box.v0 + 6.5, zuid.box.v1 - 6.5, 1.0, 3).map(toXZ);
    b.add(openTopPrism(shapeOf(pr), 65.9, 68.1), 'bronze' as never);
    b.add(upwardRoofPlane(shapeOf(pr), 68.1), 'slate' as never);
  }

  const eBox = uvBox(NE.nativeRing);
  const ne: Tower = {
    box: {u0: eBox.u0 + 0.6, u1: eBox.u1 - 0.6, v0: eBox.v0 + 0.6, v1: eBox.v1 - 0.6}, r: 3.0, base: 0, top: 39.7, gap: 4.0, inset: 0.35, module: 1.5,
    glass: 'glass', band: 'bronze', fin: 'dark',
    slabs: [
      {y: 5.6, h: 0.8, out: 1.0},
      ...Array.from({length: 8}, (_, k) => ({y: 9.75 + k * 3.75 - 0.75, h: 0.75, out: 0.9, open: ([[], ['NW'], [], [], ['NE'], [], ['NW'], []] as Corner[][])[k]})),
      {y: 38.9, h: 1.1, out: 0.9},
    ],
  };
  const eRing = bandedTower(b, ne);
  vols.push({ring: eRing, h: 39.7});
  {
    // set-back top storey (3DBAG 43.7 m over the middle)
    const top = roundedRectPlan(ne.box.u0 + 6.5, ne.box.u1 - 3.0, ne.box.v0 + 3.6, ne.box.v1 - 3.6, 2.0, 4).map(toXZ);
    b.add(openTopPrism(shapeOf(top), 39.5, 43.7), 'glass' as never);
    b.add(upwardRoofPlane(shapeOf(top), 43.7), 'slate' as never);
    const o = slabBandOutline(top, {out: 0.5, inset: 0.3});
    b.add(extrude(shapeOf(o.outer, o.hole), 43.3, 0.6), 'bronze' as never);
  }
  b.mark?.('towers');

  // ---- 3DBAG massing: NMB, Zuidtoren plinth, garage deck ----
  type Block = {rings: P3[][]; h: number; kind: 'grid' | 'core' | 'wing' | 'plinth' | 'deck' | 'lobby'};
  const blocks: Block[] = [];
  const inside = (c: PlanPt, ...rs: number[][][]) => rs.some(r => inPoly(c[0], c[1], r));
  for (const r of roofsOf(NMB)) {
    if (area(r.rings[0]) < 1.5) continue;
    const shaft = r.c[0] < -26 && r.h > 40;
    // the granite shaft on Parnassusweg stands about 4 m above the grid block's parapet in panorama w02 (2024), where
    // 3DBAG has it 0.6 m below: the photo decides the crown
    const lift = shaft && r.h < 50 ? 4 : 0;
    const rings = lift ? r.rings.map(g => g.map(q => [q[0], q[1] + lift, q[2]] as P3)) : r.rings;
    blocks.push({rings, h: r.h + lift, kind: r.h >= 55 || shaft ? 'core' : r.h >= 30 ? 'grid' : r.h >= 15 ? 'wing' : 'plinth'});
  }
  // (planes above 12 m on the lobby and garage pands are 3DBAG slivers of the NMB block's west wall, drawn there already)
  // the lobby roof sits 3DBAG-flush with the deck that wraps it; lift its planes 0.2 m so the two never share a plane
  for (const r of roofsOf(NORTH)) if (area(r.rings[0]) > 100 && r.h < 12) blocks.push({rings: r.rings.map(g => g.map(q => [q[0], q[1] + 0.2, q[2]] as P3)), h: r.h + 0.2, kind: 'lobby'});
  for (const r of roofsOf(ZUID)) if (r.h < 20 && !inPoly(r.c[0], r.c[1], zRing) && area(r.rings[0]) > 1.5) blocks.push({rings: r.rings, h: r.h, kind: 'plinth'});
  for (const r of roofsOf(GARAGE)) {
    if (r.h > 12 || area(r.rings[0]) < 1.5) continue;
    if (inside(r.c, NMB.nativeRing, ZUID.nativeRing, NE.nativeRing)) continue;
    // small 3DBAG deck patches over the lobby duplicate the lobby's own roof planes (z-fight); the lobby keeps its roofs
    if (area(r.rings[0]) < 100 && inside(r.c, NORTH.nativeRing)) continue;
    blocks.push({rings: r.rings, h: r.h, kind: r.h > 8 && r.h < 9.5 ? 'deck' : 'plinth'});
  }
  const WALL: Record<Block['kind'], string> = {grid: 'canopyGlass', core: 'stone', wing: 'stone', plinth: 'glass', deck: 'glass', lobby: 'glass'};
  const deckOf = blocks.filter(k => k.kind === 'deck').sort((a, c) => area(c.rings[0]) - area(a.rings[0]))[0];
  const main = blocks.filter(k => k.kind === 'grid' && k.h > 45).sort((a, c) => area(c.rings[0]) - area(a.rings[0]))[0];
  for (const k of blocks) {
    if (k === main || k === deckOf || k.kind === 'lobby') continue;
    roofPrism(b, k.rings, WALL[k.kind], k.kind === 'deck' ? 'concrete' : 'slate');
    vols.push({ring: k.rings[0], h: k.h});
  }
  // the lobby stands under the deck's roof slab
  const DECK_LOW = 7.6;
  for (const k of blocks) if (k.kind === 'lobby') {
    b.add(extrude(shapeOf(k.rings[0].map(q => [q[0], q[2]] as PlanPt)), 0, DECK_LOW), 'glass' as never);
    vols.push({ring: k.rings[0], h: DECK_LOW});
  }
  // the big glass block: the upper storeys oversail the lower ones by 2 m to the north and west
  const BREAK = 20.3, SETBACK = 2;
  const nw: PlanPt = [-29.25, -10.67], ne2: PlanPt = [13.9, -13.04];
  // (the 3 m jog at the south-west corner belongs to the granite shaft beside it)
  const plan = main.rings[0].map(q => [q[0], q[2]] as PlanPt).filter(([x, z]) => z > -9.8 && x > -30);
  // the ring runs on from the north-east corner to the north-west one
  const iE = plan.findIndex((q, i) => q[0] > 13 && plan[(i + 1) % plan.length][0] < -27);
  const upTo = (mid: PlanPt[]) => { const o = plan.slice(); o.splice(iE + 1, 0, ...mid); return o; };
  const nf = frameOn(ne2, nw), nL = Math.hypot(nw[0] - ne2[0], nw[1] - ne2[1]);
  const nAt = (t: number, back: number): PlanPt => [ne2[0] + nf.tangent[0] * t - nf.n[0] * back, ne2[1] + nf.tangent[1] * t - nf.n[1] * back];
  const SLOT = [18.6, 20.0, 22.6, 24.0], DEEP = 2.3;
  const north = [nAt(0, 0), nAt(SLOT[0], 0), nAt(SLOT[1], DEEP), nAt(SLOT[2], DEEP), nAt(SLOT[3], 0), nAt(nL, 0)];
  const upper = upTo(north);
  const lowNW: PlanPt = [nw[0] + SETBACK, nw[1] + SETBACK], lowNE: PlanPt = nAt(0, SETBACK);
  const lower = upTo([lowNE, lowNW]).map(q => (q[0] < -27.5 && q[1] > 14 && q[1] < 15 && q[0] > -29 ? [q[0] + SETBACK, q[1] + 0.55] as PlanPt : q));
  b.add(openTopPrism(shapeOf(upper), BREAK, main.h), 'canopyGlass' as never);
  b.add(upwardRoofPlane(shapeOf(upper), main.h), 'slate' as never);
  b.add(extrude(shapeOf(upper), BREAK - 0.12, 0.12), 'concrete' as never);
  b.add(extrude(shapeOf(lower), 0, BREAK - 0.12), 'canopyGlass' as never);
  vols.push({ring: upper, h: main.h});
  b.mark?.('massing');

  // ---- dress the exposed walls of the 3DBAG blocks ----
  // Each roof-polygon edge is split into runs of equal exposure (the height of whatever stands 0.8 m in front of it,
  // sampled every metre), and each run of at least 3 m is dressed from just above that height to under the roof edge.
  const STOREY = 4.1, BAY = 1.45, SLIVER = 0.35;
  /** The unbroken aluminium grid of one glass wall: full-height mullions, full-length transoms, the spandrel rows behind. */
  const glassGrid = (f: Frame, L: number, y0: number, y1: number, full = true) => {
    for (let k = Math.floor((y0 - BREAK) / STOREY); BREAK + k * STOREY < y1; k++) {
      const y = BREAK + k * STOREY, lo = Math.max(y0, y), hi = Math.min(y1, y + 1.4);
      if (hi - lo > 0.3) slab(b, f, L / 2, lo, L - 0.08, hi - lo, 0.05, 'greyBrick');
      for (const d of full ? [0, 1.4, 2.0, 3.4] : [0, 1.4]) if (y + d > y0 - 0.01 && y + d < y1 - 0.15) slab(b, f, L / 2, y + d, L - 0.16, 0.09, 0.1, 'frame');
    }
    for (let t = 0.05, k = 0; t < L; t += full && k % 7 === 6 ? SLIVER : BAY, k++) slab(b, f, t, y0, 0.09, y1 - y0, 0.14, 'frame');
    if (full) slab(b, f, L - 0.05, y0, 0.09, y1 - y0, 0.145, 'frame');
  };
  const sub = (f: Frame, t0: number): Frame => ({origin: [f.origin[0] + f.tangent[0] * t0, f.origin[1] + f.tangent[1] * t0], tangent: f.tangent, n: f.n});
  const runsOf = (f: Frame, L: number) => {
    const n = Math.max(2, Math.ceil(L)), hs: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * L / n;
      hs.push(heightAt(f.origin[0] + f.tangent[0] * t + f.n[0] * 0.8, f.origin[1] + f.tangent[1] * t + f.n[1] * 0.8));
    }
    const runs: {t0: number; t1: number; h: number}[] = [];
    for (let i = 0; i < n; i++) {
      const last = runs[runs.length - 1];
      if (last && Math.abs(hs[i] - last.h) < 0.5) last.t1 = (i + 1) * L / n; else runs.push({t0: i * L / n, t1: (i + 1) * L / n, h: hs[i]});
    }
    return runs.map(r => ({...r, h: Math.max(r.h, ...hs.slice(Math.floor(r.t0 / L * n), Math.ceil(r.t1 / L * n)))}));
  };
  /** Outward frame of edge i of ring r (tangent to the viewer's right, as `put` and `letters` expect). */
  const edgeFrame = (r: P3[], i: number) => {
    const p = r[i], q = r[(i + 1) % r.length];
    let f = frameOn([p[0], p[2]], [q[0], q[2]]);
    const m: PlanPt = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
    if (inPoly(m[0] + f.n[0] * 0.6, m[1] + f.n[1] * 0.6, r)) f = frameOn([q[0], q[2]], [p[0], p[2]]);
    return {f, L: Math.hypot(q[0] - p[0], q[2] - p[2]), top: Math.min(p[1], q[1]), m};
  };
  setSink(0.05);
  const ribbon: GridOptions = {y0: 4.4, pitch: 3.5, colPitch: 1.8, pierW: 0.16, pierD: 0.12, winBottom: 1.0, winH: 1.6, pier: 'stone', glass: 'canopyGlass', margin: 0.5};
  for (const k of blocks) {
    if (k === main || k === deckOf) continue;
    const r = k.rings[0];
    for (let i = 0; i < r.length; i++) {
      const e0 = edgeFrame(r, i);
      if (e0.L < 4) continue;
      const top = k.kind === 'lobby' ? DECK_LOW : e0.top - 0.4;
      for (const run of runsOf(e0.f, e0.L)) {
        const L = run.t1 - run.t0 - 0.3, y0 = Math.max(0.3, run.h + 0.3);
        if (L < 3 || top - y0 < (k.kind === 'plinth' ? 2 : 3)) continue;
        const f = sub(e0.f, run.t0 + 0.15);
        // what stands right against the wall anywhere along the run (a neighbour running into it at an angle)
        const near = Math.max(...Array.from({length: 13}, (_, j) => heightAt(f.origin[0] + f.tangent[0] * L * j / 12 + f.n[0] * 0.25, f.origin[1] + f.tangent[1] * L * j / 12 + f.n[1] * 0.25)));
        const underTower = [-1.5, L / 2, L + 1.5].some(t => inPoly(f.origin[0] + f.tangent[0] * t, f.origin[1] + f.tangent[1] * t, zRing));
        if (k.kind === 'plinth' && (near > y0 + 0.5 || underTower)) continue;
        if (k.kind === 'grid') {
          glassGrid(f, L, y0, top - 0.5, false);
          if (y0 < BREAK - 2.2 && near < BREAK - 1) slab(b, f, L / 2, BREAK - 0.9, L - 0.24, 0.85, 0.19, 'dark');
          slab(b, f, L / 2, top - 0.5, L, 0.7, 0.2, 'concrete');
        } else if (k.kind === 'lobby' || k.kind === 'plinth') {
          // the glazed podium (recording_2025-07-15_13-02-15_00831): dark slim mullions at mixed widths on a grey foot, one
          // high transom, and on the free-standing parts the bronze roof edge
          const foot = y0 < 1 ? 0.9 : 0, rail = top - 1.0;
          if (foot) slab(b, f, L / 2, 0, L, y0 + foot - 0.3, 0.16, 'concrete');
          const w = [2.4, 1.5, 1.5, 1.9, 1.5];
          for (let t = 0.05, j = 0; t < L - 0.6; t += w[j++ % w.length]) slab(b, f, t, y0 + foot - 0.35, 0.1, top - y0 - foot + 0.35, 0.12, 'dark');
          slab(b, f, L - 0.05, y0 + foot - 0.35, 0.1, top - y0 - foot + 0.35, 0.12, 'dark');
          if (top - y0 > 4) slab(b, f, L / 2, rail, L, 0.1, 0.08, 'dark');
          if (top - y0 > 9) slab(b, f, L / 2, y0 + (top - y0) / 2, L, 0.6, 0.18, 'bronze');
          if (k.kind === 'plinth') slab(b, f, L / 2, top - 0.3, L, 0.92, 0.3, 'bronze');
        } else if (k.kind === 'wing') {
          gridFacade(b, {origin: f.origin, tangent: f.tangent, n: f.n, length: L, base: y0, poly: [[0, y0], [L, y0], [L, top + 0.4], [0, top + 0.4]], index: 0}, ribbon);
        } else if (k.kind === 'core' && L > 4 && top - y0 > 8 && !r.every(p => p[0] < -24)) {
          // large arched windows under the parapet (Commons Strawinsky 04), one per 6.5 m of exposed face
          const n = Math.max(1, Math.floor(L / 6.5)), pitch = L / n, w = Math.min(4.6, pitch - 1.4);
          if (w > 1.5) for (let j = 0; j < n; j++) archSlab(b, f, pitch * (j + 0.5), top - 6.4, w, 5.0, 0.08, 'canopyGlass', 0, 6);
        }
      }
    }
  }
  // the big block: both street fronts and the free east side
  {
    const roofY = main.h, gTop = BREAK + 6 * STOREY + 2.0;
    const face = (a: PlanPt, c: PlanPt, y0: number, y1: number, edge: boolean) => {
      const f = frameOn(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      glassGrid(f, L, y0, y1);
      if (!edge) return;
      slab(b, f, L / 2, y1, L, roofY - 0.9 - y1, 0.05, 'dark');
      slab(b, f, L / 2, roofY - 0.9, L, 0.95, 0.3, 'concrete');
    };
    for (let i = 0; i < 5; i++) face(north[i], north[i + 1], BREAK, gTop, i !== 2);
    const sw = main.rings[0].map(q => [q[0], q[2]] as PlanPt).filter(q => q[0] < -27 && q[1] > 14 && q[1] < 15 && q[0] > -29)[0];
    const se = plan[iE];
    face(nw, sw, BREAK, gTop, true);
    face(se, ne2, BREAK, gTop, true);
    const low: [PlanPt, PlanPt][] = [[lowNE, lowNW], [lowNW, [sw[0] + SETBACK, sw[1] + 0.55]], [se, lowNE]];
    for (const [a, c] of low) {
      face(a, c, 8.8, BREAK - 0.95, false);
      const f = frameOn(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      slab(b, f, L / 2, BREAK - 0.95, L - 0.24, 0.8, 0.18, 'dark');
    }
    // the half-round glazed shaft in the slot: a fine grid of its own, a white foot at the soffit, a rounded head
    const [cx, cz] = nAt((SLOT[1] + SLOT[2]) / 2, 0.35), R = 1.3, N = 6, foot = BREAK - 1.6;
    const along = Math.atan2(nf.tangent[1], nf.tangent[0]), out = Math.atan2(nf.n[1], nf.n[0]);
    const sweep = Math.sign(Math.sin(out - along)) || 1;
    const on = (r: number, i: number): PlanPt => { const a = along + sweep * Math.PI * (1 - i / N); return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; };
    const arc = (r: number): PlanPt[] => Array.from({length: N + 1}, (_, i) => on(r, i));
    const plug = (r: number): PlanPt[] => { const q = arc(r); return [...q, [q[N][0] - nf.n[0] * 2.2, q[N][1] - nf.n[1] * 2.2], [q[0][0] - nf.n[0] * 2.2, q[0][1] - nf.n[1] * 2.2]]; };
    b.add(extrude(shapeOf(plug(R)), foot + 0.5, roofY + 0.6 - foot - 0.5), 'canopyGlass' as never);
    b.add(extrude(shapeOf(plug(R + 0.12)), foot, 0.55), 'concrete' as never);
    b.add(extrude(shapeOf(plug(R - 0.35)), roofY + 0.55, 0.5), 'canopyGlass' as never);
    for (let i = 0; i < N; i++) {
      const f = frameOn(on(R, i), on(R, i + 1)), L = 2 * R * Math.sin(Math.PI / N / 2);
      slab(b, f, 0, foot + 0.55, 0.08, roofY + 0.5 - foot - 0.55, 0.09, 'concrete');
      for (let k = 0; k < 7; k++) for (const d of [0, 1.4, 2.0, 3.4]) if (BREAK + k * STOREY + d < roofY) slab(b, f, L / 2, BREAK + k * STOREY + d, L, 0.07, 0.06, 'concrete');
      slab(b, f, L / 2, roofY + 0.45, L, 0.18, 0.12, 'concrete');
    }
  }
  // the T window near the top of the granite shaft facing Parnassusweg and the small window at mid-height (panorama w02,
  // 2024): a fanlight over a narrow three-pane stem, white frames, centred on the face; a four-pane window 1.3 x 2.5 m
  {
    const shaft = blocks.filter(k => k.kind === 'core' && k.rings[0].every(p => p[0] < -24)).sort((a, c) => c.h - a.h)[0];
    if (shaft) {
      const r = shaft.rings[0];
      const ws = r.map((_, i) => edgeFrame(r, i)).filter(e => e.f.n[0] < -0.9 && e.L > 3).sort((a, c) => c.L - a.L)[0];
      if (ws && heightAt(ws.m[0] - 1, ws.m[1]) < shaft.h - 8) {
        // centred on the shaft's exposed west edge (the stone face left of the grid block in the w02 elevation)
        const f = ws.f, t = ws.L / 2, H = shaft.h, yf = H - 2.6, ys = yf - 1.8;
        const bar = (dt: number, y: number, w: number, h: number) => slab(b, f, t + dt, y, w, h, 0.14, 'white');
        archSlab(b, f, t, yf, 3.2, 0.02, 0.08, 'canopyGlass', 0, 10);   // the fanlight (a half disc; the photo's is flatter)
        slab(b, f, t, ys, 1.0, 1.8, 0.08, 'canopyGlass');
        bar(0, yf - 0.04, 3.1, 0.1);
        for (const dt of [-0.5, -0.17, 0.17, 0.5]) bar(dt, ys + 0.01, 0.08, dt * dt > 0.2 ? 1.78 : 3.2);
        for (const dt of [-1.05, 1.05]) bar(dt, yf + 0.04, 0.08, 1.0);
        const yw = Math.max(heightAt(ws.m[0] - 1, ws.m[1]) + 1.5, H - 28.8);
        slab(b, f, t, yw, 1.24, 2.5, 0.08, 'canopyGlass');
        bar(0, yw + 0.01, 0.08, 2.48);
        bar(0, yw + 1.2, 1.28, 0.08);
        for (const dt of [-0.62, 0.62]) bar(dt, yw + 0.01, 0.06, 2.48);
      }
    }
  }
  b.mark?.('facades');

  // ---- the deck canopy along Strawinskylaan, the ground floor under it and the ATRIUM letters (w01 2021, panorama w04 2024) ----
  {
    const r = deckOf.rings[0], top = deckOf.h;
    const sh = shapeOf(r.map(q => [q[0], q[2]] as PlanPt));
    for (const h of deckOf.rings.slice(1)) sh.holes.push(new T.Path(h.map(q => new T.Vector2(q[0], q[2]))));
    b.add(extrude(sh, DECK_LOW, top - DECK_LOW), 'bronze' as never);
    const col = (x: number, z: number) => b.add(new T.CylinderGeometry(0.32, 0.32, DECK_LOW, 10).translate(x, DECK_LOW / 2, z), 'blue' as never);
    const fe = r.map((_, i) => edgeFrame(r, i)).filter(e => e.f.n[1] < -0.9 && e.L > 40 && e.m[1] < -20)[0];
    if (fe) {
      for (let t = 2.2; t < fe.L - 0.8; t += 8.6) col(fe.f.origin[0] + fe.f.tangent[0] * t - fe.f.n[0] * 1.1, fe.f.origin[1] + fe.f.tangent[1] * t - fe.f.n[1] * 1.1);
      const t = (-47 - fe.f.origin[0]) / fe.f.tangent[0];
      if (t > 4.5 && t < fe.L - 4.5) letters(b, fe.f, 'ATRIUM', t, top - 0.03, -0.6, 0.2, 0.14, 'blue', 0.13);
    }
    col(-51.4, 24.5); col(-51.6, 30.8);
    // the ground floor behind the canopy (TMX7316010203-002228_pano_0002_000389): brown stone with rows of white-framed
    // windows, a strip of toplights under the canopy, glazed ends and a dark double door
    const a: PlanPt = [15.9, -19.0], c: PlanPt = [-29.2, -16.45], f = frameOn(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const gH = 8.45, box: PlanPt[] = [a, c, [-29.2, -5], [13.8, -5]];
    b.add(extrude(shapeOf(box), 0, gH), 'stone' as never);
    const pitch = L / 8;
    for (let i = 0; i < 8; i++) {
      const t = pitch * (i + 0.5), end = i === 0 || i === 7, door = i === 5, w = end ? pitch - 0.5 : pitch - 1.3, y0 = end || door ? 0.35 : 1.5;
      slab(b, f, t, y0 + 0.04, w - 0.08, 6.2 - y0 - 0.08, 0.06, 'canopyGlass');
      const paint = end || door ? 'dark' : 'frame', n = end ? 3 : 4;
      for (let j = 0; j <= n; j++) slab(b, f, t - w / 2 + 0.05 + (w - 0.1) * j / n, y0, 0.1, 6.2 - y0, 0.14, paint);
      for (const y of [y0, door ? 2.7 : 3.9, 6.1]) slab(b, f, t, y, w, 0.1, 0.11, paint);
      slab(b, f, t, 6.58, w - 0.08, 0.69, 0.06, 'canopyGlass');
      for (let j = 0; j <= 4; j++) slab(b, f, t - w / 2 + 0.05 + (w - 0.1) * j / 4, 6.55, 0.09, 0.75, 0.12, 'frame');
      if (door) for (const s of [-1, 1]) slab(b, f, t + s * 0.16, 1.1, 0.05, 1.1, 0.2, 'frame');
    }
    for (const [p, q] of [[c, [-29.2, -10] as PlanPt], [[13.98, -8] as PlanPt, a]] as [PlanPt, PlanPt][]) {
      const g = frameOn(p, q), M = Math.hypot(q[0] - p[0], q[1] - p[1]);
      slab(b, g, M / 2, 1.54, M - 1.48, 4.62, 0.06, 'canopyGlass');
      for (let j = 0; j <= 3; j++) slab(b, g, 0.75 + (M - 1.5) * j / 3, 1.5, 0.1, 4.7, 0.14, 'frame');
      for (const y of [1.5, 3.9, 6.1]) slab(b, g, M / 2, y, M - 1.4, 0.1, 0.11, 'frame');
    }
  }
  setSink(0);
}
