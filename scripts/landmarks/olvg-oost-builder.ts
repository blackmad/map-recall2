/**
 * OLVG Oost, the hospital between Oosterpark, 's-Gravesandestraat, Eerste Oosterparkstraat and Ruyschstraat (BAG 0363100012124921 and the low
 * brick building 0363100012159066 in its yard). A small town of its own, so it is built part by part:
 *
 *   west     brown washed-concrete corner with long window bands, red panels, blue awnings and a steel sunshade
 *   tower    33.75 m wards in the same concrete round a glass stair tower with the olvg sign
 *   south    cream brick pavilions striped in dark brick, between them three glass halls with portholes and black wing roofs
 *   east     red brick wing: concrete columns and a sloping concrete hood, the glass entrance hall, two higher brick heads
 *   north    pale grey brick clinic, ivory boiler house with the chimney, the grey brick chapel, the garage ramp
 *
 * Plan: the 3DBAG LoD2.2 roof outlines (olvg-oost-footprints.json, CC BY 4.0) read in axes along the streets: `u` runs along Oosterpark
 * (22.6 degrees off east), `v` towards Eerste Oosterparkstraat. Every wing is square to those axes, so each block below is a rectangle or a
 * simple ring in (u, v); heights are the 3DBAG roof levels. Fronts are read from Gemeente Amsterdam panoramas (CC BY 4.0) of 2024-10-02
 * and 2025-06-20, listed per wall in olvg-oost-inventory.json.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front as KitFront, outline, rect, roof as sheet, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {buildBlocks, coveredBy, type Block, type Face, type FaceDesign, type Op} from './block-massing-kit';
import {Acc} from './tier-kit';

const COS = Math.cos(22.6 * Math.PI / 180), SIN = Math.sin(22.6 * Math.PI / 180);
/** Native [x, z] of a plan point. */
const at = (u: number, v: number): P2 => [u * COS + v * SIN, -u * SIN + v * COS];
const back = (p: readonly number[]): P2 => [p[0] * COS - p[1] * SIN, p[0] * SIN + p[1] * COS];
const box = (u0: number, u1: number, v0: number, v1: number): P2[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const poly = (...p: P2[]): P2[] => p.map(q => at(q[0], q[1]));

type Side = 'N' | 'E' | 'S' | 'W';
/**
 * Panes: `cols` equal lights (or cuts at the fractions `at`), `bars` transom heights, `rim` a frame round them, `tint` another colour for a row
 * of panes counted from below (a panel between two storeys), `posts` coloured panels between the lights of one long band (metres along the wall).
 */
interface Pane {cols?: number; light?: number; at?: number[]; bars?: number[]; frame?: Col; wide?: number; rim?: boolean; tint?: Record<number, Col>; posts?: {t0: number; t1: number; c: Col}[]}
type Win = Op & {g?: Pane; pane?: Col; /** Joins the next light of its band across a panel of this colour. */ join?: Col};
interface Wall {wall: Col; wins: Win[]; more?: (F: Front, kept: Win[]) => void}

const win = (t0: number, t1: number, y0: number, y1: number, g: Pane = {}, depth = 0.22, glass: Col = 'glass'): Win => ({t0, t1, y0, y1, depth, back: null, rev: depth > 0.2 ? undefined : 'dark', pane: glass, g});
/** A hole filled with something solid: doors, louvres, panels. */
const panel = (t0: number, t1: number, y0: number, y1: number, c: Col, depth = 0.12): Win => ({t0, t1, y0, y1, depth, back: c});

/** A Front whose boxes are closed at the back wherever that back does not stand on the wall face. */
class Front extends KitFront {
  override box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    super.box(t0, t1, y0, y1, o0, o1, c);
    const back = (a: number, e: number) => this.quad([e, y0, o0], [a, y0, o0], [a, y1, o0], [e, y1, o0], c);
    if (o0 < 0) back(t0, t1);
    else if (o0 === 0) { if (t0 < -0.001) back(t0, Math.min(t1, 0)); if (t1 > this.len + 0.001) back(Math.max(t0, this.len), t1); }
  }
}

/** Glass and frame as one closed sheet at the back of the reveal: panes and bars lie edge to edge in one plane. */
function glaze(F: Front, w: Win) {
  if (!w.g) return;
  const {cols = 1, bars = [], frame = 'dark', wide = 0.08, rim = true, tint = {}} = w.g, z = -w.depth, r = rim ? wide : 0, glass = w.pane ?? 'glass';
  const [a, e, lo, hi] = [w.t0 + r, w.t1 - r, w.y0 + r, w.y1 - r];
  if (rim) {
    F.patch(w.t0, w.t1, w.y0, lo, z, frame); F.patch(w.t0, w.t1, hi, w.y1, z, frame);
    F.patch(w.t0, a, lo, hi, z, frame); F.patch(e, w.t1, lo, hi, z, frame);
  }
  if (w.g.posts) {
    const cuts = [a, ...w.g.posts.flatMap(p => [p.t0, p.t1]), e];
    for (const p of w.g.posts) F.patch(p.t0, p.t1, lo, hi, z, p.c);
    for (let i = 0; i < cuts.length; i += 2) glaze(F, {...w, y0: lo, y1: hi, t0: cuts[i], t1: cuts[i + 1], g: {...w.g, posts: undefined, rim: false, cols: Math.max(1, Math.round((cuts[i + 1] - cuts[i]) / (w.g.light ?? 1.3)))}});
    return;
  }
  const mid = (w.g.at ?? Array.from({length: cols - 1}, (_, i) => (i + 1) / cols)).map(f => w.t0 + (w.t1 - w.t0) * f);
  const ys = bars.filter(y => y > lo + 0.2 && y < hi - 0.2), h = wide / 2;
  for (const t of mid) F.patch(t - h, t + h, lo, hi, z, frame);
  for (let i = 0; i <= mid.length; i++) {
    const p = i ? mid[i - 1] + h : a, q = i < mid.length ? mid[i] - h : e;
    for (const y of ys) F.patch(p, q, y - h, y + h, z, frame);
    for (let k = 0; k <= ys.length; k++) F.patch(p, q, k ? ys[k - 1] + h : lo, k < ys.length ? ys[k] - h : hi, z, tint[k] ?? glass);
  }
}

/** Evenly spread bays: [start, end] of the openings, `gap` apart. */
function bays(L: number, pitch: number, gap: number, margin: number): P2[] {
  const n = Math.max(1, Math.round((L - 2 * margin + gap) / pitch)), p = (L - 2 * margin + gap) / n;
  return Array.from({length: n}, (_, i) => [margin + i * p, margin + (i + 1) * p - gap] as P2);
}

/** Washed concrete with window bands: long strips of lights, a coloured panel between two strips, sometimes awnings. */
function bandWall(L: number, rows: P2[], o: {panel?: Col; awn?: number[]; pitch?: number; margin?: number; light?: number} = {}): Wall {
  const {panel: pc = 'red', awn = [], pitch = 7.2, margin = 0.5, light = 1.3} = o;
  const wins: Win[] = [], spans = L < 2.2 ? [] : bays(L, pitch, 0.7, margin);
  for (const [y0, y1] of rows) for (const [a, e] of spans) wins.push({...win(a, e, y0, y1, {cols: Math.max(1, Math.round((e - a) / light)), light, rim: false, wide: 0.12}), join: pc});
  return {wall: 'concrete', wins, more: (F, kept) => {
    for (const w of kept) {
      const next = kept.find(q => q.y0 === w.y0 && q.y1 === w.y1 && q.t0 > w.t1 && q.t0 - w.t1 < 0.8);
      if (next) F.box(w.t1, next.t0, w.y0, w.y1, 0, 0.05, pc);
      const r = rows.findIndex(q => q[1] === w.y1);
      if (awn.includes(r)) awning(F, w.t0, w.t1, w.y1 + 0.05, 1.0, 0.85);
    }
  }};
}
/** Neighbouring lights of one band that nothing stands against become one long opening with panels between them. */
function joinBands(wins: Win[], free: (w: Win) => boolean): Win[] {
  const out: Win[] = [];
  for (const w of [...wins].sort((p, q) => p.y0 - q.y0 || p.t0 - q.t0)) {
    const l = out.at(-1);
    if (w.join && l?.join && l.y0 === w.y0 && l.y1 === w.y1 && w.t0 - l.t1 < 2.6 && free(l) && free(w)) {
      out[out.length - 1] = {...l, t1: w.t1, g: {...l.g, posts: [...(l.g?.posts ?? []), {t0: l.t1, t1: w.t0, c: w.join}]}};
    } else out.push(w);
  }
  return out;
}
/** A blue drop awning over a strip of lights. */
function awning(F: Front, t0: number, t1: number, y: number, drop: number, out: number) {
  // a closed wedge: cloth, valance, underside, two ends
  const lo = y - drop - 0.14, hi = y - drop;
  F.quad([t0, hi, out], [t1, hi, out], [t1, y, 0], [t0, y, 0], 'blue'); F.quad([t0, lo, out], [t1, lo, out], [t1, hi, out], [t0, hi, out], 'blue');
  F.quad([t0, y, 0], [t1, y, 0], [t1, lo, out], [t0, lo, out], 'blue');
  F.tris([[t0, y, 0], [t0, lo, out], [t0, hi, out], [t1, y, 0], [t1, hi, out], [t1, lo, out]], 'blue');
}
/** Pieces of [0, L] at height y that no opening crosses. */
function clear(L: number, y0: number, y1: number, kept: Win[]): P2[] {
  const out: P2[] = []; let t = 0;
  for (const w of kept.filter(w => w.y0 < y1 && w.y1 > y0).sort((a, b) => a.t0 - b.t0)) { if (w.t0 - t > 0.15) out.push([t, w.t0]); t = Math.max(t, w.t1); }
  if (L - t > 0.15) out.push([t, L]); return out;
}

/** olvg in round lower-case strokes: unit cell 1 wide, x-height 1, ascender 1.6. */
const LOWER: Record<string, P2[][]> = {
  o: [Array.from({length: 11}, (_, k) => [0.5 + 0.5 * Math.cos(k * Math.PI / 5), 0.5 + 0.5 * Math.sin(k * Math.PI / 5)] as P2)],
  l: [[[0.5, 0], [0.5, 1.6]]], v: [[[0, 1], [0.5, 0], [1, 1]]],
  g: [Array.from({length: 11}, (_, k) => [0.5 + 0.5 * Math.cos(k * Math.PI / 5), 0.5 + 0.5 * Math.sin(k * Math.PI / 5)] as P2), [[1, 1], [1, -0.25], [0.7, -0.55], [0.2, -0.5]]],
  P: [[[0.1, 0], [0.1, 1.6], [0.8, 1.6], [1, 1.35], [1, 1], [0.8, 0.75], [0.1, 0.75]]], x: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
};
function letters(F: Front, text: string, t: number, y: number, o: number, h: number, c: Col, th = 0.13) {
  let x = t;
  for (const ch of text) {
    const w = ch === 'l' ? 0.3 * h : h, off = ch === 'l' ? -0.35 * h : 0;
    for (const line of LOWER[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]].map(([a, e]) => [x + off + a * h, y + e * h]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th * h, dy = (q[1] - p[1]) / L * th * h, e = 0.5;
      F.face([[p[0] - dx * e + dy, p[1] - dy * e - dx], [q[0] + dx * e + dy, q[1] + dy * e - dx], [q[0] + dx * e - dy, q[1] + dy * e + dx], [p[0] - dx * e - dy, p[1] - dy * e + dx]], [], o, c);
    }
    x += w + 0.3 * h;
  }
  return x;
}
/** The logo: blue letters and an orange disc with a white cross. */
function logo(F: Front, t: number, y: number, o: number, h: number) {
  const e = letters(F, 'olvg', t, y, o, h, 'blue');
  F.disc(e + 0.05 * h, y + 1.45 * h, 0.42 * h, o, 'red', 16); letters(F, 'x', e - 0.15 * h, y + 1.25 * h, o + 0.05, 0.4 * h, 'pink', 0.16);
}

/** Low links and the raised forecourt between the wings: roof height and plan of the 3DBAG roof faces that no wing above stands on (they were left open). The 0.72 m one is the gravel roof with skylights of the half-sunk building in the yard (aerial photo). */
const LINKS: [number, P2[]][] = [
  [0.72, [[-68, 24.5], [-61, 17.5], [-58.5, 16.5], [-51.5, 29.5], [-47.5, 40.5], [-59, 45.5]]],
  [8.68, [[71.5, -37], [91.5, -45.5], [93.5, -40], [73.5, -32]]],
  [3.84, [[-72, 60.5], [-65, 46], [-64, 45.5], [-59, 58], [-70.5, 63]]],
  [8.94, [[-41, 9.5], [-35, 6.5], [-33.5, 6.5], [-31.5, 12], [-35, 13.5], [-39, 13.5]]],
  [5.08, [[-106.5, 1], [-106, 0], [-103, -1.5], [-100, 5.5], [-101, 10], [-103, 11.5]]],
  [4.89, [[66.5, -48.5], [69.5, -50], [71.5, -46], [71, -39.5], [70, -40]]],
  [5.5, [[36.5, -49], [38, -49.5], [42, -40.5], [38, -38.5], [36.5, -42.5]]],
  [4.01, [[-98, 67.5], [-86, 96], [-87, 95.5], [-98, 68.5]]],
  [8.06, [[-64.5, 33], [-63, 32.5], [-58, 43], [-60, 43.5]]],
  [6.97, [[-69.5, 60], [-62, 56.5], [-61, 57], [-60.5, 58.5], [-69, 62]]],
  [8.94, [[-51.5, 29], [-50, 28.5], [-46, 40], [-47, 40.5]]],
  [3.66, [[-30, -13], [-28, -14.5], [-24, -15.5], [-23.5, -14], [-29, -11.5]]],
  [5.5, [[24.5, -45], [25, -45], [29, -35], [28, -35.5]]],
  [3.7, [[-59.5, -8], [-54, -9.5], [-54, -8.5], [-59.5, -6]]],
  [3.78, [[-93.5, 37.5], [-88, 35], [-87.5, 36.5], [-93.5, 38.5]]],
  [4.87, [[-93, 34], [-90.5, 33], [-88.5, 34], [-89, 35], [-94, 37]]],
  [8.84, [[-58, 16.5], [-56.5, 15.5], [-55, 19], [-56.5, 20]]],
  [3.49, [[35, -53.5], [36.5, -54], [38, -50], [36.5, -49.5]]],
  [8.9, [[-103, 12], [-102, 11.5], [-100, 17], [-101, 17.5]]]];

export function buildOlvgOost(_w: number, _d: number, b: BuildingTools) {
  for (const [y, ring] of LINKS) {
    const slab = (y0: number, y1: number, c: Col) => b.add(new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(...p))), {depth: y1 - y0, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1, 0), c);
    const glazed = y === 6.97 || y === 8.06; // the glass link at the back of the ambulance yard (panorama 2024-10-02, Eerste Oosterparkstraat)
    slab(0, glazed ? y - 0.4 : y, glazed ? 'canopyGlass' : 'copper');
    if (glazed) slab(y - 0.4, y, 'copper');
  }
  const acc = new Acc(b), blocks: Block[] = [], designs = new Map<string, (F: Front, side: Side, mid: P2) => Wall | null>();
  const plain = new Map<string, Col>();
  const add = (id: string, ring: P2[], top: number, c: Col, d: (F: Front, side: Side, mid: P2) => Wall | null = () => null, o: {base?: number; roof?: Col | false} = {}) => {
    blocks.push({id, ring, base: o.base ?? 0, top, roof: o.roof ?? 'slate'}); designs.set(id, d); plain.set(id, c);
  };
  /** A front from plan point p to q, p on the viewer's left. */
  const front = (p: P2, q: P2) => new Front(b, at(p[0], p[1]), at(q[0], q[1]));
  const slabUV = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col) => front([u0, v1], [u1, v1]).box(0, u1 - u0, y0, y1, v0 - v1, 0, c);
  const coping = (F: Front, y: number, c: Col, h = 0.25, out = 0.1) => F.box(-out, F.len + out, y - h, y - 0.04, 0, out, c);

  // ---- west corner: concrete, bands, red panels, awnings, steel sunshade
  const G: P2 = [2.0, 4.2], H: P2 = [6.1, 8.0], K: P2 = [9.75, 11.5];
  add('west', poly([-117.2, -50.3], [-96, -50.3], [-96, -43.3], [-99.5, -43.3], [-100.4, -22], [-100.4, -5.1], [-117.2, -5.1]), 12.2, 'concrete', (F, s) => {
    if (F.len < 3) return null;
    const w = bandWall(F.len, [G, H, K], {awn: s === 'E' ? [] : s === 'N' ? [1] : [0, 1], margin: 0.35}), more = w.more!;
    if (s === 'E') return w;
    return {...w, more: (f, k) => {
      more(f, k);
      for (const o of [0.55, 0.95, 1.35, 1.75, 2.15]) f.box(-1.2, f.len + 1.2, 11.98, 12.04, o, o + 0.16, 'stone');
      for (let t = 0.4; t < f.len; t += 2.7) f.box(t, t + 0.08, 11.86, 11.98, 0, 2.3, 'stone');
      if (s === 'N') logo(f, 16.0, 8.45, 0.1, 0.62); else logo(f, 1.2, 8.45, 0.1, 0.62);
    }};
  });
  add('west-yard', box(-96, -81.9, -50.3, -42.7), 9.3, 'concrete', (F, s) => s === 'N'
    ? {wall: 'concrete', wins: [win(5.0, 13.6, 6.1, 8.0, {cols: 7}), panel(4.0, 5.1, 0.1, 2.5, 'blue'), panel(9.2, 10.3, 0.1, 2.5, 'blue')]}
    : s === 'E' ? {wall: 'concrete', wins: [panel(2.6, 5.2, 0.1, 4.0, 'dark', 0.4)], more: f => { f.box(2.65, 5.15, 0.1, 2.5, -0.35, -0.3, 'blue'); f.box(3.86, 3.94, 0.1, 2.5, -0.3, -0.25, 'dark'); }} : null);

  // ---- the ward tower
  const floors: P2[] = Array.from({length: 7}, (_, k) => [11.3 + 3.2 * k, 12.95 + 3.2 * k] as P2), low: P2[] = [G, H];
  /** The east ward has a wider storey: 3.5 m. */
  const eastFloors: P2[] = Array.from({length: 5}, (_, k) => [16.6 + 3.5 * k, 18.3 + 3.5 * k] as P2), eastAll: P2[] = [[13.5, 14.8], ...eastFloors];
  const ward = (awn: boolean) => (F: Front): Wall => bandWall(F.len, [...low, ...floors], {awn: awn ? [3, 5, 6, 8] : [], pitch: 7.4, light: 2.3});
  add('tower-w', box(-103.2, -55.5, -22, -7.6), 33.75, 'concrete', (F, s) => ward(s === 'S')(F));
  // stair core: slits, and a loggia a storey cut through its west corner (panoramas 00716 and 00724)
  const lifts = Array.from({length: 9}, (_, k) => 5.0 + 3.45 * k);
  add('tower-core', poly([-55.5, -27.7], [-42, -27.7], [-42, -7.6], [-55.5, -7.6]), 36.6, 'concrete', (F, s) => s === 'N'
    ? {wall: 'concrete', wins: [...lifts.map(y => win(4.0, 9.6, y, y + 0.6, {cols: 4, rim: false})), ...lifts.slice(1).map(y => panel(9.9, 13.2, y - 1.25, y + 0.6, 'stone', 0.9)), panel(1.2, 3.4, 0.1, 2.9, 'dark', 0.4), panel(8.0, 12.6, 0.1, 3.4, 'blue', 0.4)]}
    : s === 'W' ? {wall: 'concrete', wins: lifts.slice(1).flatMap(y => [panel(0.3, 2.4, y - 1.25, y + 0.6, 'stone', 0.9), win(4.5, 5.4, y - 1.0, y + 0.6, {rim: false})])} : null);
  add('shaft', box(-13.6, -9.8, -24.2, -21.2), 37.4, 'green');
  // wall of the south ward beside the glass stair tower: one band a storey north of it, then the bays
  const wardW = (F: Front): Wall => { const w = ward(true)(F), low5 = [...low, ...floors].map(([y0, y1]) => win(0.4, 4.6, y0, y1, {cols: 2, rim: false, wide: 0.12})); return {...w, wins: [...low5, ...w.wins.filter(q => q.t0 > 14.1)]}; };
  /** Oosterpark side of the east ward: small, wide, small lights over three glazed bands; storeys measured on panorama 00732. */
  const eastWard = (F: Front): Wall => {
    const wins: Win[] = [];
    for (const [y0, y1] of eastFloors) for (const [a, e] of bays(F.len, 8.4, 1.0, 0.8)) { const w = e - a; if (w < 5) { wins.push(win(a, e, y0, y1, {cols: 3, rim: false})); continue; } wins.push(win(a, a + 0.9, y0, y1, {rim: false}), win(a + 1.6, e - 1.6, y0, y1, {cols: 4, rim: false}), win(e - 0.9, e, y0, y1, {rim: false})); }
    for (const [y0, y1] of [[1.5, 3.4], [5.8, 7.4], [9.6, 11.2], [13.0, 14.7]] as P2[]) for (const [a, e] of bays(F.len, 8.4, 0.35, 0.4)) wins.push(win(a, e, y0, y1, {cols: 6, rim: false}));
    return {wall: 'concrete', wins};
  };
  add('tower-e', poly([-42, -21.2], [-6, -21.2], [1, -14.2], [1, -0.4], [-33, -0.4], [-33, -7.6], [-42, -7.6]), 33.75, 'concrete', (F, s) => {
    if (F.len > 9.5 && F.len < 10.2) return {wall: 'bronze', wins: eastAll.map(([y0, y1]) => win(0.3, F.len - 0.3, y0 - 0.1, y1 + 0.1, {cols: 7, rim: false}))};
    if (F.len < 10 && s !== 'E') return null;
    if (s === 'E') return {wall: 'canopyGlass', wins: eastAll.map(([y0, y1]) => win(0.8, F.len - 0.8, y0, y1, {cols: 9, frame: 'stone', rim: false}))};
    return s === 'N' ? eastWard(F) : ward(true)(F);
  });
  add('tower-s', box(-56.5, -42, -7.6, 47.2), 33.75, 'concrete', (F, s) => s === 'W' ? wardW(F) : ward(s !== 'E')(F));
  // turquoise top storey, set back
  const crown = (F: Front): Wall => ({wall: 'canopyGlass', wins: bays(F.len, 8, 0.3, 0.3).map(([a, e]) => win(a, e, 34.3, 36.2, {cols: 3, frame: 'stone'}, 0.12, 'canopyGlass'))});
  for (const [id, r] of [['crown-w', box(-98.7, -55.5, -19.9, -10.5)], ['crown-e', box(-42, -8.6, -18.5, -8.6)], ['crown-s', box(-53.6, -45.4, -7.6, 42.5)]] as const) add(id, r, 36.6, 'canopyGlass', F => crown(F));
  for (const bl of blocks) if (bl.id.startsWith('crown')) bl.base = 33.75;
  // glass stair tower with the sign
  add('stair', box(-64.2, -56.5, -2.6, 6.4), 37.4, 'glass', F => ({wall: 'dark', wins: Array.from({length: 9}, (_, k) => win(0.15, F.len - 0.15, 1.0 + 3.8 * k, 4.62 + 3.8 * k, {cols: 5, bars: [2.8 + 3.8 * k]}, 0.12)), more: f => { f.box(-0.12, f.len + 0.12, 35.3, 37.5, 0, 0.12, 'pink'); if (f.len > 8) logo(f, 1.6, 35.85, 0.18, 0.75); }}));
  add('foot-s', box(-98.7, -64.2, -7.6, -4.6), 8.75, 'concrete', F => bandWall(F.len, low));
  add('foot-n', box(-95.3, -55.5, -29.3, -22), 8.75, 'concrete', F => bandWall(F.len, low));
  add('foot-n2', box(-94, -63.1, -26.4, -22), 11.0, 'concrete', (F, s) => ({wall: 'dark', wins: [], more: f => f.box(s === 'N' ? -1.1 : 0, f.len + (s === 'N' ? 1.1 : 0), 10.75, 11.0, 0, 1.1, 'stone')}));

  // ---- Eerste Oosterparkstraat, west half: concrete storey over glass and pillars
  add('south-up', box(-76.1, -35.2, 19.9, 59.1), 8.75, 'concrete', (F, s) => { const w = bandWall(F.len, [[5.5, 7.4]], {panel: 'dark', pitch: 9.4, light: 1.1, margin: 0.4}), m = w.more!; return {...w, more: (f, k) => { m(f, k); if (s === 'S') logo(f, 0.8, 7.62, 0.12, 0.45); }}; }, {base: 3.9});
  b.add(soffitGeo(box(-76.1, -35.2, 19.9, 59.1), 3.9), 'stone');
  { const f = front([-76.1, 59.1], [-35.2, 59.1]); for (let i = 0; i < 6; i++) { const t = 0.9 + 7.8 * i; f.box(t - 0.3, t + 0.3, 0, 3.9, -1.0, -0.4, 'concrete'); } }
  add('south-low', box(-74.3, -36.9, 21, 57.3), 3.9, 'bronze', F => ({wall: 'dark', wins: bays(F.len, 5.4, 0.35, 0.4).map(([a, e]) => win(a, e, 1.5, 3.7, {cols: 4})), more: f => { for (const y of [0.35, 0.75, 1.15]) f.box(0, f.len, y, y + 0.1, 0, 0.05, 'concrete'); }}), {roof: false});
  add('plant-s', box(-65.3, -59, 32, 50.6), 10.2, 'pink');

  // ---- the cream pavilions and the glass halls between them
  const V = 58.5, PAV = 8.75;
  const pavilion = (up: P2[], down: P2[], pipes: number[]) => (F: Front, s: Side): Wall => {
    const wins = s === 'S' ? [...up.map(([a, e]) => win(a, e, 6.2, 7.9, {cols: Math.max(2, Math.round((e - a) / 1.3))})), ...down.map(([a, e]) => win(a, e, 1.7, 3.55, {cols: 2}))]
      : F.len > 9 && s !== 'N' ? bays(F.len, 6, 2.6, 1.6).flatMap(([a, e]) => [win(a, e, 6.2, 7.9, {cols: 2}), win(a, e, 1.7, 3.55, {cols: 2})]) : [];
    return {wall: 'gold', wins, more: (f, k) => {
      if (s !== 'N') for (const y of [0.55, 1.5, 2.6, 3.65, 4.85, 6.05, 7.05, 8.05]) for (const [a, e] of clear(f.len, y, y + 0.13, k)) if (e - a > 0.45) f.box(a, e, y, y + 0.13, 0, 0.05, 'dark');
      if (s === 'S') for (const t of pipes) f.box(t - 0.14, t + 0.14, 0, 7.8, 0.02, 0.16, 'blue');
      coping(f, PAV, 'stone', 0.2, 0.12);
      for (const w of k) if (w.y0 > 5) f.box(w.t0 - 0.05, w.t1 + 0.05, w.y1, w.y1 + 0.14, 0, 0.1, 'stone');
    }};
  };
  const even = (L: number, n: number, w: number): P2[] => Array.from({length: n}, (_, i) => { const t = L * (i + 0.5) / n; return [t - w / 2, t + w / 2] as P2; });
  add('pav-1', box(-19.5, 6, 40, V), PAV, 'gold', (F, s) => pavilion(even(F.len, 7, 1.7), even(F.len, 7, 1.7), [7.3, 14.6, 21.8])(F, s));
  add('pav-2', box(20.5, 45.6, 40, V), PAV, 'gold', pavilion([[2.5, 4.5], [7.3, 12], [14.2, 19.4], [21.8, 23.8]], [[2.5, 4.5], [7.3, 9], [10.3, 12], [14.2, 16.1], [17.6, 19.4], [21.8, 23.8]], [5.9, 13.1, 20.6]));
  add('pav-3', box(59.9, 78.7, 40, V), PAV, 'gold', pavilion([[2.2, 6.9], [9.0, 10.7], [12.8, 17.3]], [[2.2, 3.9], [5.2, 6.9], [9.0, 10.7], [12.8, 14.5], [15.6, 17.3]], [7.95, 11.75]));
  add('pav-4', box(92.6, 102.4, 40, V), PAV, 'gold', pavilion([[1.6, 6.2], [8.0, 9.4]], [[1.6, 3.2], [4.6, 6.2]], [7.1]));
  add('link', box(-35.2, -19.5, 30, 54.5), 8.75, 'pink', (F, s) => s === 'S' ? {wall: 'pink', wins: [win(0.6, F.len - 0.6, 5.2, 7.6, {cols: 9}), win(0.6, F.len - 0.6, 0.3, 3.4, {cols: 7, bars: [2.4]}, 1.2)], more: f => { for (const t of [3, 8, 12.6]) f.column(t, 1.4, 0, 3.9, 0.18, 'pink'); f.box(0, f.len, 3.9, 4.2, 0, 2.4, 'pink'); }} : null);
  add('deck-w', box(-42, 102.4, -0.4, 40), PAV, 'gold');
  const hall = (n: number, u0: number, u1: number) => {
    const vf = 56.6, L = u1 - u0, top = 11.1;
    add(`hall-${n}`, box(u0, u1, 40, vf), top, 'dark', (F, s) => ({wall: 'dark', wins: s === 'S' ? [win(0.12, F.len - 0.12, 5.15, 7.8, {cols: 5, wide: 0.1}, 0.1), win(0.12, F.len - 0.12, 8.2, 11.0, {cols: 5, wide: 0.1}, 0.1), win(0.15, 2.2, 0.1, 4.9, {bars: [3.05]}, 0.1), win(F.len - 2.2, F.len - 0.15, 0.1, 4.9, {bars: [3.05]}, 0.1)] : []}), {roof: 'dark'});
    const f = front([u0, vf], [u1, vf]), a = 2.3, e = L - 2.3;
    // the low cream wall with its portholes, one door slot at each side
    const mid = (a + e) / 2, holes = [-1.95, 1.95].map(d => ({t: mid + d, w: 2.3, y0: 1.25, y1: 3.55} as Hole)), ring = (h: Hole, r: number): P2[] => Array.from({length: 20}, (_, k) => [h.t + r * Math.cos(k * Math.PI / 10), 2.4 + r * Math.sin(k * Math.PI / 10)] as P2);
    const w = 0.95; // the wall stands in front of the hall
    f.face(rect(a, e, 0, 4.9), holes.map(h => ring(h, 1.15)), w, 'gold'); f.rim(rect(a, e, 0, 4.9), 0, w, 'gold', false, (p, q) => p[1] === 0 && q[1] === 0);
    for (const h of holes) {
      f.rim(ring(h, 1.15), w - 0.3, w, 'blue', true); f.face(ring(h, 1.15), [], w - 0.3, 'glass'); f.face(ring(h, 1.3), [ring(h, 1.02)], w + 0.05, 'blue'); f.rim(ring(h, 1.3), w, w + 0.05, 'blue');
      for (const d of [-0.36, 0.36]) f.patch(h.t + d - 0.05, h.t + d + 0.05, 1.35, 3.45, w - 0.22, 'blue'); f.patch(h.t - 1.05, h.t + 1.05, 2.75, 2.85, w - 0.2, 'blue');
    }
    f.box(a - 0.05, e + 0.05, 4.9, 5.1, 0, w + 0.08, 'dark');
    // door slots
    for (const [p, q] of [[0.15, a], [e, L - 0.15]] as P2[]) { const m = (p + q) / 2; f.box(m - 0.62, m - 0.5, 0.1, 3.0, 0, 0.1, 'blue'); f.box(m + 0.5, m + 0.62, 0.1, 3.0, 0, 0.1, 'blue'); f.box(m - 0.62, m + 0.62, 2.55, 2.68, 0, 0.1, 'blue'); }
    f.box(0, L, 7.8, 8.2, 0, 0.35, 'dark'); f.box(1.6, L - 1.6, 7.25, 7.8, 0.3, 0.42, 'stone');
    // the black wing roof: thin tips, light trussed underside
    const x0 = u0 - 1.7, x1 = u1 + 1.7, W = x1 - x0, g = front([x0, 59.9], [x1, 59.9]), wing: P2[] = [[0, 12.05], [3.2, 11.25], [W - 3.2, 11.25], [W, 12.05], [W, 12.2], [0, 12.2]];
    g.face(wing, [], 0, 'bronze'); g.quad([W, 12.2, -11.6], [0, 12.2, -11.6], [0, 12.2, 0], [W, 12.2, 0], 'bronze');
    g.face(wing.map(p => p).reverse(), [], -11.6, 'bronze');
    for (let i = 0; i < 3; i++) { const [p, q] = [wing[i], wing[i + 1]]; g.quad([p[0], p[1], -11.6], [q[0], q[1], -11.6], [q[0], q[1], 0], [p[0], p[1], 0], 'pink'); }
    g.quad([0, 12.05, -11.6], [0, 12.05, 0], [0, 12.2, 0], [0, 12.2, -11.6], 'bronze'); g.quad([W, 12.05, 0], [W, 12.05, -11.6], [W, 12.2, -11.6], [W, 12.2, 0], 'bronze');
    for (const t of [3.6, W / 2, W - 3.6]) { g.box(t - 0.09, t + 0.09, 11.0, 11.25, -3.3, -0.4, 'pink'); }
    for (const t of [1.75, W - 1.75]) g.box(t - 0.07, t + 0.07, 8.8, 11.6, -1.6, -1.46, 'dark');
  };
  hall(1, 6, 20.5); hall(2, 45.6, 59.9); hall(3, 78.7, 92.6);
  // roof storeys behind them
  const plant = (F: Front): Wall => ({wall: 'pink', wins: F.len > 6 ? [win(F.len * 0.2, F.len * 0.8, 10.9, 12.2, {cols: Math.round(F.len * 0.6 / 1.2)})] : []});
  add('roof-1', box(-14.2, 1.7, 15.5, 51.5), 13.05, 'pink', plant);
  add('roof-2', box(25.1, 41, 15.3, 51), 11.2, 'gold');
  add('roof-3', box(63.5, 73.5, 9, 52), 12.6, 'pink', plant);

  // ---- north: the pale grey clinic along Oosterpark
  const C0: P2 = [2.35, 3.75], C1: P2 = [6.05, 7.6], C2: P2 = [9.6, 11.2];
  add('clinic', poly([-6.8, -50.4], [27, -50.4], [27, -20.4], [79.5, -20.4], [79.5, -0.4], [1.02, -0.4], [1.02, -14.6], [-6.8, -14.6]), 13.05, 'copper', (F, s) => {
    if (s !== 'N' && s !== 'W' && s !== 'E') return null;
    const street = s === 'N' && F.len < 40, spans: P2[] = s === 'E' && F.len > 25 ? [] : Array.from({length: Math.floor((F.len - 0.6) / 7.6)}, (_, k) => [1.6 + 7.6 * k, 6.9 + 7.6 * k] as P2), wins: Win[] = [];
    spans.forEach(([a, e], i) => { wins.push({...win(a, e, C1[0], C1[1], {cols: 4}), join: 'dark'}, street && i === 0 ? panel(a, e, C2[0], C2[1], 'dark') : win(a, e, C2[0], C2[1], {cols: 4})); if (s !== 'E') wins.push(win(a, e, C0[0], C0[1], {cols: 4})); });
    // one row of lights and a red door towards the chapel; the rest of that wall is plain brick (panorama 00791)
    if (s === 'E' && F.len > 25) wins.push(win(18.9, 21.5, 6.1, 7.35, {cols: 2}), win(23.4, 28.0, 6.1, 7.35, {cols: 4}), panel(20.5, 22.3, 0.1, 2.7, 'red'));
    return {wall: 'copper', wins, more: (f, k) => {
      coping(f, 13.05, 'stone', 0.15, 0.08);
      if (s === 'E') return;
      if (street) for (const w of k.filter(w => w.y0 === C0[0])) f.box(w.t0, w.t1, 0, 2.2, 0, 0.05, 'dark');
      f.box(0, f.len, 3.95, 4.15, 0, 0.06, 'concrete');
      for (let i = 1; i <= spans.length; i++) { const t = 0.45 + 7.6 * i; if (t < f.len - 0.3) f.box(t - 0.17, t + 0.17, 0, 3.95, 0, 0.09, 'blue'); }
    }};
  });
  add('clinic-stair', box(27, 34, -32.5, -20.4), 13.05, 'copper', (F, s) => s === 'N' ? {wall: 'copper', wins: [C0, C1, C2].map(([y0, y1]) => win(3.4, 6.4, y0 - 0.8, y1 + 0.3, {cols: 2})), more: f => { for (const y of [4.6, 8.1]) f.box(3.4, 6.4, y, y + 0.55, 0, 0.06, 'ochre'); }} : null);
  add('louvre', box(34.7, 39, -48, -20.4), 6.4, 'dark', F => ({wall: 'dark', wins: F.len > 6 ? bays(F.len, 4.2, 0.3, 0.3).map(([a, e]) => win(a, e, 0.5, 5.9, {cols: 2, bars: [3.2]}, 0.15)) : [win(0.3, F.len - 0.3, 0.3, 5.9, {cols: 2, bars: [3.2]}, 0.15)], more: f => { for (let y = 3.6; y < 6; y += 0.45) f.box(-0.02, f.len + 0.02, y, y + 0.07, 0.02, 0.14, 'stone'); }}));
  add('plant-n', box(1.5, 46.8, -13.5, -1.4), 16, 'pink', F => F.len > 20 ? {wall: 'pink', wins: bays(F.len, 9, 3, 1.5).map(([a, e]) => panel(a, e, 13.6, 15.2, 'bronze'))} : null, {base: 13.05});
  // round glass pavilion in the garden
  const drum: P2[] = Array.from({length: 15}, (_, k) => { const g = Math.PI * (1 + k / 14); return at(73 + 10.8 * Math.cos(g), -19.8 + 9.2 * Math.sin(g)); });
  add('drum', drum, 5.1, 'concrete', F => F.len > 5 ? null : {wall: 'concrete', wins: [win(0.12, F.len - 0.12, 0.6, 4.4, {cols: 2, bars: [3.2]})]});
  // ivory boiler house and its chimney
/** A dark opening with louvre blades, drawn as one sheet. */
  const louvre = (a: number, e: number, y0: number, y1: number): Win => win(a, e, y0, y1, {bars: Array.from({length: Math.floor((y1 - y0 - 0.5) / 0.5) + 1}, (_, k) => y0 + 0.3 + 0.5 * k), frame: 'bronze', wide: 0.1, rim: false}, 0.12, 'dark');
  add('boiler', box(-42.6, -15.7, -50.5, -33.1), 4.5, 'gold', (F, s) => ({wall: 'gold', wins: s === 'N' ? [louvre(1.6, 3.2, 0.2, 3.1), louvre(5.6, 9.0, 0.6, 4.0), louvre(10.3, 13.9, 0.6, 4.2), louvre(14.7, 18.3, 0.6, 4.2), panel(19.6, 20.9, 0.1, 2.5, 'bronze'), panel(21.3, 22.6, 0.1, 2.5, 'bronze')]
    : F.len > 9 ? [louvre(2, 3.6, 0.1, 3.6), louvre(5, 6.6, 0.1, 3.6), louvre(8, 9.4, 0.1, 3.6)] : []}), {roof: false});
  add('boiler-box', box(-42.6, -15.7, -50.5, -33.1), 10.85, 'stone', (F, s) => ({wall: 'stone', wins: s === 'N' ? [louvre(1.8, 3.9, 6.3, 8.5), louvre(7.0, 8.0, 4.8, 6.1), louvre(9.1, 10.1, 4.8, 6.1), louvre(23.9, 25.2, 5.9, 6.8)] : s === 'W' ? [louvre(4, 7, 6.0, 7.6)] : [], more: (f, k) => {
    f.box(-0.1, f.len + 0.1, 4.5, 4.68, 0, 0.12, 'bronze');
    for (const [a, e] of clear(f.len, 6.85, 6.97, k)) f.box(a, e, 6.85, 6.97, 0, 0.09, 'stone');
    // ribbed cladding: a rib every 1.5 m stands for the finer profile
    for (let t = 0.6; t < f.len - 0.3; t += 1.5) for (const [y0, y1] of [[4.7, 6.85], [6.97, 10.6]]) if (!k.some(w => w.t0 < t + 0.1 && w.t1 > t - 0.1 && w.y0 < y1 && w.y1 > y0)) f.box(t - 0.04, t + 0.04, y0, y1, 0, 0.06, 'stone');
    coping(f, 10.85, 'stone', 0.2, 0.1);
  }}), {base: 4.5});
  add('yard-link', box(-42, -24, -33.1, -21.2), 5.1, 'copper', F => F.len > 6 ? {wall: 'copper', wins: bays(F.len, 4, 1.4, 1).map(([a, e]) => win(a, e, 1.6, 3.4, {cols: 2}))} : null);
  { const [x, z] = at(-19.6, -43), seg = 12;
    for (const [y0, y1, r, c] of [[10.85, 38.2, 1.25, 'bronze'], [37.9, 38.7, 0.85, 'dark']] as [number, number, number, Col][]) b.add(new T.CylinderGeometry(r, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), c);
    // orange leaves painted up the shaft
    const f = front([-17, -44.35], [-22.2, -44.35]);
    for (const [t, y, r] of [[2.3, 35.6, 0.5], [3.0, 34.2, 0.45], [2.4, 32.6, 0.55], [2.9, 30.9, 0.45]] as const) f.slab([[t - r, y - r * 0.3], [t + r * 0.2, y - r * 0.6], [t + r, y + r * 0.4], [t - r * 0.2, y + r * 0.7]], -0.4, 0.02, 'red'); }
  // low cream brick building beside the ambulance gate (BAG 0363100012159066)
  add('gate', [[-81.1, -20.9], [-65, -27.5], [-61.9, -20.2], [-78, -13.5]] as P2[], 5.7, 'gold', F => ({wall: 'gold', wins: F.len > 10 ? [panel(5.2, 5.5, 0.1, 4.2, 'blue', 0.1), panel(11.6, 11.9, 0.1, 4.2, 'blue', 0.1)] : [], more: f => { coping(f, 5.7, 'dark', 0.4, 0.12); for (const t of [2.4, 5.35, 8.5, 11.75, 14.6]) if (t < f.len) f.box(t - 0.13, t + 0.13, 4.55, 4.81, 0, 0.05, 'stone'); }}));

  // ---- the chapel: grey brick, glass porch, round apse, arched lights
  add('aisle-n', box(55.2, 76.2, -49.8, -46.8), 5.4, 'greyBrick', (F, s) => s === 'N' ? {wall: 'greyBrick', wins: [], more: f => { for (let t = 0.9; t < f.len; t += 2.6) { f.slab([[t - 0.55, 0], [t + 0.55, 0], [t + 0.3, 4.4], [t - 0.3, 4.4]], 0, 0.24, 'greyBrick'); f.box(t - 0.3, t + 0.3, 4.4, 4.5, 0, 0.24, 'concrete'); } coping(f, 5.4, 'dark', 0.12, 0.08); }} : null);
  add('aisle-s', box(55.2, 76.2, -40.5, -36.4), 5.4, 'greyBrick', F => F.len > 9 ? {wall: 'greyBrick', wins: bays(F.len, 3.5, 2.6, 1.6).map(([a, e]) => win(a, e, 2.2, 4.2))} : null);
  add('chapel-w', box(46.4, 55.2, -47.4, -36.2), 6.2, 'greyBrick', (F, s) => ({wall: 'greyBrick', wins: s === 'W' ? [win(1.4, 3.2, 1.1, 2.9, {cols: 2}), win(6.4, 8.2, 1.1, 2.9, {cols: 2})] : []}));
  add('porch', box(46.4, 55.2, -49.8, -47.4), 6.4, 'bronze', F => ({wall: 'bronze', wins: F.len > 5 ? [win(0.2, 2.9, 0.7, 5.8, {bars: [3.5], frame: 'dark'}, 0.1, 'canopyGlass'), win(3.1, 5.75, 0.7, 5.8, {bars: [3.5], frame: 'dark'}, 0.1, 'canopyGlass'), win(5.95, 8.6, 0.7, 5.8, {bars: [3.5], frame: 'dark'}, 0.1, 'canopyGlass')] : [win(0.3, F.len - 0.3, 0.7, 5.8, {bars: [3.5]}, 0.1, 'canopyGlass')], more: f => { f.box(0, f.len, 0, 0.55, 0, 0.1, 'greyBrick'); f.box(0, f.len, 7.1, 7.16, -0.06, 0, 'stone'); for (let t = 0.05; t < f.len; t += 2.4) f.box(t, t + 0.05, 6.4, 7.1, -0.06, 0, 'stone'); }}));
  const nave = (side: Side): void => {
    const f = side === 'N' ? front([76.2, -46.8], [55.2, -46.8]) : front([55.2, -40.5], [76.2, -40.5]), hs = Array.from({length: 7}, (_, i) => round(1.6 + 3.0 * i, 0.62, 6.5, 8.1));
    f.wall(rect(0, f.len, 5.2, 10.0), hs, 'greyBrick', 0, 0.3); for (const h of hs) f.face(outline(h), [], -0.3, 'glass'); f.box(0, f.len, 9.8, 10.0, 0, 0.12, 'dark');
  };
  nave('N'); nave('S');
  for (const [p, q] of [[[55.2, -46.8], [55.2, -40.5]], [[76.2, -40.5], [76.2, -46.8]]] as [P2, P2][]) { const f = front(p, q); f.face([[0, 0], [f.len, 0], [f.len, 10.15], [f.len / 2, 11.2], [0, 10.15]], [], 0, 'greyBrick'); f.rim([[0, 10.15], [f.len, 10.15], [f.len / 2, 11.2]], -0.35, 0, 'greyBrick'); f.face([[f.len, 9.8], [0, 9.8], [0, 10.15], [f.len / 2, 11.2], [f.len, 10.15]], [], -0.35, 'greyBrick'); }
  for (const s of [-1, 1]) { const e = at(55.3, -43.65 + s * 3.25), g = at(76.1, -43.65 + s * 3.25), m = at(76.1, -43.65), n = at(55.3, -43.65); sheet(b, [[e[0], 9.95, e[1]], [g[0], 9.95, g[1]], [m[0], 10.95, m[1]], [n[0], 10.95, n[1]]], 'slate'); }
  { // cross on the west gable, apse at the east end
    const f = front([55.2, -46.8], [55.2, -40.5]), t = f.len / 2; f.box(t - 0.11, t + 0.11, 11.1, 12.9, -0.25, -0.05, 'bronze'); f.box(t - 0.55, t + 0.55, 12.05, 12.3, -0.25, -0.05, 'bronze');
    const apse = Array.from({length: 13}, (_, k) => { const g = -Math.PI / 2 + Math.PI * k / 12; return [76.2 + 3.1 * Math.cos(g), -43.65 + 3.1 * Math.sin(g)] as P2; });
    for (let i = 1; i < apse.length; i++) { const q = front(apse[i], apse[i - 1]); q.patch(0, q.len, 0, 8.7, 0, 'greyBrick'); q.box(-0.02, q.len + 0.02, 8.6, 8.78, 0, 0.1, 'bronze'); if (i === 4 || i === 9) q.box(0.2, 0.5, 5.2, 6.8, 0, 0.05, 'glass'); }
    for (let i = 1; i < apse.length; i++) { const p = at(...apse[i - 1]), q = at(...apse[i]), m = at(76.2, -43.65); sheet(b, [[p[0], 8.7, p[1]], [q[0], 8.7, q[1]], [m[0], 9.7, m[1]]], 'slate'); }
  }

  // ---- the red brick wing on 's-Gravesandestraat
  const R0: P2 = [1.85, 4.05], R1: P2 = [6.55, 8.55], sash: Pane = {frame: 'white', wide: 0.1};
  const U0 = 102.4, U1 = 114.3, UC = 115.9, VN = -31.8, VS = 41.7;
  const rows = (a: number, e: number, pitch: number, w: number, ys: P2[]): Win[] => { const n = Math.round((e - a) / pitch), p = (e - a) / n; return ys.flatMap(([y0, y1]) => Array.from({length: n}, (_, i) => win(a + (i + 0.5) * p - w / 2, a + (i + 0.5) * p + w / 2, y0, y1, sash))); };
  /** Yard side of the wing: pairs of small lights over tall glazed bays. */
  const yard = (F: Front, ys: P2[], from = 0.6): Wall => ({wall: 'brick', wins: [...rows(from, F.len - 0.6, 1.95, 1.25, ys), ...bays(F.len, 5.5, 1.4, 0.8).map(([a, e]) => win(a, e, 0.4, 7.3, {cols: 2, bars: [3.8, 5.6], tint: {1: 'stone'}, frame: 'white', wide: 0.1}))]});
  const YARD: P2[] = [[9.55, 11.3]];
  // runs on under the hood to the glazed corner; plain brick below the splayed sills (panoramas 00400, 00401, 2024: 02485)
  const VH = -43.5, VC = 54.4;
  add('east-n', box(U0, U1, VH, -13.4), 12.2, 'brick', (F, s) => s === 'E' ? {wall: 'brick', wins: rows(0.4, 25.8, 1.95, 1.4, [[6.2, 7.9], [9.35, 10.95]]), more: (f, k) => {
    // brick piers run between the lights, with a splayed sill course under them
    const lights = k.filter(w => w.y0 === 6.2).sort((p, q) => p.t0 - q.t0);
    lights.forEach((w, i) => { const n = lights[i + 1]; if (n) f.box((w.t1 + n.t0) / 2 - 0.2, (w.t1 + n.t0) / 2 + 0.2, 4.9, 11.4, 0, 0.28, 'brick'); f.slab([[w.t0 - 0.08, 4.9], [w.t1 + 0.08, 4.9], [w.t1, 6.1], [w.t0, 6.1]], 0, 0.07, 'brick'); f.box(w.t0 + 0.2, w.t1 - 0.2, 8.2, 9.05, 0, 0.05, 'brick'); });
  }} : s === 'W' ? yard(F, YARD, 4.6) : null);
  add('hall-e', box(U0, 112.2, -13.4, -0.6), 12.2, 'dark', (F, s) => s === 'E' ? {wall: 'dark', wins: Array.from({length: 4}, (_, i) => win(0.1 + i * F.len / 4, (i + 1) * F.len / 4 - 0.1, 0.25, 11.6, {bars: [3.2, 6.0, 8.8], wide: 0.09}, 0.12)), more: f => {
    // blue revolving-door porch
    const t = f.len / 2; f.box(t - 2.1, t + 2.1, 2.7, 3.35, 0, 2.2, 'blue'); for (const s2 of [-1, 1]) for (const o of [0.1, 1.1, 2.1]) f.box(t + s2 * 2.0 - 0.06, t + s2 * 2.0 + 0.06, 0, 2.7, o - 0.05, o + 0.05, 'blue'); for (const d of [-1.9, -0.65, 0.65, 1.9]) f.box(t + d - 0.05, t + d + 0.05, 0.05, 2.7, 0.9, 1.0, 'blue');
  }} : yard(F, YARD));
  add('east-s', box(U0, U1, -0.6, VS), 12.2, 'brick', (F, s) => {
    if (s !== 'E') return s === 'W' ? yard(F, YARD) : null;
    return {wall: 'brick', wins: [...rows(0.4, F.len - 0.6, 2.35, 1.65, [R0, R1]), ...bays(F.len, 7.05, 0.5, 0.4).map(([a, e]) => win(a, e, 9.35, 10.9, {...sash, cols: 4}))]};
  });
  // sloping concrete hood on round columns
  const hood = (v0: number, v1: number) => { const f = front([UC + 0.4, v1], [UC + 0.4, v0]);     // a closed beam: sloping front, underside back to the wall, flat top to the set-back storey
    const prof: P2[] = [[0.25, 10.95], [-0.35, 12.75], [111.6 - UC - 0.4, 12.75], [111.6 - UC - 0.4, 12.15], [U1 - UC - 0.4, 11.2]], cols: Col[] = ['concrete', 'slate', 'slate', 'slate', 'stone'];
    prof.forEach((p, k) => { const q = prof[(k + 1) % prof.length]; f.quad([0, p[1], p[0]], [f.len, p[1], p[0]], [f.len, q[1], q[0]], [0, q[1], q[0]], cols[k]); });
    for (let k = 1; k < 4; k++) { const [p, q, r] = [prof[0], prof[k], prof[k + 1]]; f.tris([[0, p[1], p[0]], [0, q[1], q[0]], [0, r[1], r[0]], [f.len, p[1], p[0]], [f.len, r[1], r[0]], [f.len, q[1], q[0]]], 'concrete'); }
    f.dentils(0.1, f.len - 0.1, 10.78, 10.95, 1.2, 0.5, 0.21, 'stone', 0.02);
  };
  hood(VH + 0.2, VC);
  { const f = front([UC + 0.4, VC], [UC + 0.4, VN]); for (let v = VC - 0.6; v > -13.5; v -= v > VS + 1 ? 5.5 : 6.883) { const t = VC - v; f.column(t, -0.2, 0, 11.2, 0.3, 'stone', 10); f.column(t, -0.2, 7.0, 7.08, 0.33, 'concrete', 10); } }
  // set-back glazed top storey
  add('east-top', box(104.2, 111.6, VN, VS), 16, 'canopyGlass', F => ({wall: 'canopyGlass', wins: F.len > 12 ? bays(F.len, 5.6, 0.5, 0.4).map(([a, e]) => win(a, e, 13.0, 14.7, {...sash, cols: 4})) : [], more: f => { f.box(-0.3, f.len + 0.3, 15.75, 16, 0, 0.3, 'stone'); }}));
  blocks.at(-1)!.base = 12.2;
  add('east-lift', box(107.8, 112.5, -7, -0.5), 18.6, 'brick', undefined, {base: 16});

  // south head: brick block over the crossing
  add('head-s', box(U0, UC, VS, 63.5), 19.4, 'brick', (F, s) => {
    // storeys, bays and the blind south wall measured on panoramas 02190, 02193 and 02275
    if (s === 'E') return {wall: 'brick', wins: [win(0.3, 2.6, 0.3, 17.6, {bars: [2.8, 4.3, 7.4, 9.0, 11.6, 14.2, 16.4], frame: 'white', wide: 0.1}, 0.5), ...rows(5.6, 21.6, 1.8, 1.35, [[1.9, 3.65], [5.75, 7.4], [12.9, 14.5], [16.0, 17.7]]), win(7.6, 21.5, 8.9, 10.6, {cols: 10, frame: 'white', wide: 0.1})]};
    if (s === 'S') return {wall: 'brick', wins: [win(1.1, 5.5, 1.1, 11.1, {cols: 2, bars: [3.85, 5.65, 7.35, 8.4], tint: {1: 'canopyGlass', 3: 'canopyGlass'}, frame: 'white', wide: 0.12}), win(9.1, 12.9, 0.35, 5.8, {at: [0.32], bars: [2.8, 3.2], tint: {1: 'canopyGlass'}, frame: 'white', wide: 0.12})],
      more: f => { f.disc(7.1, 4.0, 0.5, 0.12, 'pink', 14); letters(f, 'olvg', 6.75, 3.93, 0.18, 0.14, 'blue', 0.16); }};
    return s === 'W' ? yard(F, [[9.55, 11.3], [12.9, 14.6], [16.2, 17.9]]) : F.len > 6 ? {wall: 'brick', wins: rows(1, F.len - 1, 2.6, 1.3, [[16.4, 17.9]])} : null;
  });
  // north head: two glazed storeys, a brick box jutting out over the corner (panoramas 00401, 00403, 00783, 02167)
  const LOW = 8.0;
  add('head-n-low', box(U0, U1, -49, VH), LOW, 'brick', (F, s) => {
    const big = (at: number[]): Pane => ({at, bars: [1.75, 3.7, 5.6], tint: {2: 'stone'}, frame: 'white', wide: 0.1});
    if (s === 'N') return {wall: 'brick', wins: [win(0.15, 3.2, 0.35, 7.5, big([0.35, 0.55])), win(4.4, 10.9, 0.35, 7.5, big([0.28, 0.38, 0.68, 0.78]))]};
    if (s === 'E') return {wall: 'brick', wins: [win(0.35, F.len - 0.35, 0.35, 7.4, big([0.2, 0.52, 0.62]))]};
    return {wall: 'brick', wins: bays(F.len, 5.5, 1.3, 0.9).map(([a, e]) => win(a, e, 0.4, 7.4, big([0.5, 0.65])))};
  }, {roof: 'stone'});
  // recessed dark slots under the roof run round the open corner, shallow brick ribs along the street
  const slots = (a: number, e: number): Win[] => { const n = Math.round((e - a) / 1.19); return Array.from({length: n}, (_, i) => panel(a + 1.19 * i, a + 1.19 * i + 0.55, 17.75, 18.7, 'dark', 0.2)); };
  const ribs = (f: Front) => { for (let t = 0.6; t < f.len - 0.2; t += 1.2) f.box(t - 0.05, t + 0.05, 18.1, 19.2, 0, 0.06, 'brick'); };
  add('head-n', box(U0, UC, -50.5, VH), 19.4, 'brick', (F, s) => {
    if (s === 'E') return {wall: 'brick', wins: rows(1.5, F.len - 0.3, 1.9, 1.45, [[9.7, 11.5], [13.2, 14.95]]), more: ribs};
    if (s === 'W') return {wall: 'brick', wins: slots(0.6, 5.4)};
    return {wall: 'brick', wins: s === 'N' ? slots(0.7, F.len - 0.3) : []};
  }, {base: LOW});
  add('head-n-up', box(U0, UC, VH, VN), 19.4, 'brick', (F, s) => s === 'E' ? {wall: 'brick', wins: [], more: ribs} : s === 'W' ? {wall: 'brick', wins: rows(2.6, 10.0, 1.85, 1.3, [[13.0, 14.75]])} : null, {base: 12.75});
  add('head-n-pad', box(U0, U1 - 1.2, VH, VN), 12.75, 'brick', undefined, {base: 12.2, roof: false});
  // white framed glass bay round the north-west corner
  { const y0 = 8.45, y1 = 16.3, um = 109.8, vm = -41.9, o = 0.9;
    add('bay', poly([U0 - o, -50.5 - o], [um, -50.5 - o], [um, -50.5], [U0, -50.5], [U0, vm], [U0 - o, vm]), y1, 'pink', F => F.len > 7 ? {wall: 'pink', wins: ([[9.0, 12.05], [12.7, 15.75]] as P2[]).flatMap(([a0, a1], r) => bays(F.len, 2.8, 0.16, 0.2).map(([p, q]) => win(p, q, a0, a1, {at: [r ? 0.28 : 0.72], frame: 'white', rim: false}, 0.1)))} : null, {base: y0, roof: 'pink'});
    for (const r of [box(U0 - o, um, -50.5 - o, -50.5), box(U0 - o, U0, -50.5, vm)]) b.add(soffitGeo(r, y0), 'pink');
    // underside of the jutting storey, outside the glazed corner
    b.add(soffitGeo(box(U0, UC, -50.5, -49), LOW), 'pink'); b.add(soffitGeo(box(U1, UC, -49, VH), LOW), 'pink');
  }

  // ---- garage ramp under its sign
  { const u0 = 90.6, u1 = 101.6, v0 = -44.4, v1 = -24, f = front([u1, v0], [u0, v0]), L = u1 - u0;
    slabUV(u0, u1, v0 + 0.25, v1, 2.75, 3.15, 'concrete'); f.box(-0.1, L + 0.1, 2.75, 4.05, -0.3, 0, 'concrete'); f.box(0.05, L - 0.05, 2.95, 3.95, 0, 0.06, 'pink');
    logo(f, 0.45, 3.28, 0.11, 0.34); f.box(3.6, 8.4, 3.3, 3.62, 0.06, 0.11, 'blue');
    for (const t of [9.1, 9.7, 10.3]) { f.disc(t, 3.45, 0.2, 0.11, 'red', 12); f.disc(t, 3.45, 0.13, 0.16, 'pink', 12); }
    for (const [a, e] of [[0, 0.3], [L - 0.3, L]]) f.box(a, e, 0, 2.9, -(v1 - v0), -0.3, 'concrete'); f.box(L / 2 - 0.3, L / 2 + 0.3, 0, 2.75, -2.2, -1.6, 'concrete');
    f.patch(0.3, L - 0.3, 0, 2.75, -9, 'dark'); f.box(L / 2 + 0.6, L - 0.6, 2.45, 2.57, -0.5, -0.4, 'red'); }

  // ---- Camperstraat corner: buff brick flats and the navy ward beside them
  const flat = (F: Front, s: Side): Wall => {
    if (F.len < 6) return {wall: 'ochre', wins: []};
    const wins: Win[] = [], street = s === 'S' || s === 'W', sp = bays(F.len, street ? 3.5 : 4.2, street ? 0.75 : 1.6, street ? 0.9 : 1.2);
    for (let k = s === 'E' ? 3 : 0; k < 5; k++) for (const [a, e] of sp) { const y = 1.7 + 3.15 * k; wins.push(k ? win(a, e, y - 0.55, y + 1.85, {cols: 2, bars: [y + 0.1], tint: {0: 'dark'}, rim: street, frame: 'white', wide: 0.12}) : win(a, e, y, y + 1.75, {cols: 2, frame: 'white', wide: 0.12})); }
    return {wall: 'ochre', wins, more: f => { for (let k = s === 'E' ? 4 : 1; k < 5; k++) { const y = 0.75 + 3.15 * k; f.box(0, f.len, y - 0.05, y + 0.3, 0, 0.12, 'pink'); } coping(f, 17.45, 'pink', 0.35, 0.15); }};
  };
  add('flats', box(-115.5, -103.3, 24.6, 61.9), 17.45, 'ochre', flat);
  add('flats-stair', box(-111.3, -103.5, 27, 35), 20, 'ochre', undefined, {base: 17.45});
  add('navy', box(-102.3, -90, 24.8, 58.4), 10.85, 'green', (F, s) => ({wall: 'green', wins: s === 'E' ? [2.0, 5.2, 8.2].flatMap(y => bays(F.len, 3.6, 2.2, 1.4).map(([a, e]) => win(a, e, y, y + 1.3))) : s === 'S' ? [panel(4.5, 5.5, 3.65, 5.7, 'bronze'), panel(8.7, 9.7, 7.05, 9.1, 'bronze')] : [], more: f => { for (let t = 3.07; t < f.len - 1; t += 3.07) f.box(t - 0.03, t + 0.03, 0, 10.8, 0, 0.05, 'dark'); for (const y of [3.4, 6.8]) f.box(0, f.len, y, y + 0.07, 0, 0.05, 'dark'); }}));
  { // galvanised escape stair on the street end
    const f = front([-102.3, 58.4], [-90, 58.4]), c: Col = 'stone';
    for (const t of [0.4, 3.9, 8.4, 11.9]) for (const o of [0.5, 2.1]) f.box(t - 0.06, t + 0.06, 0, 11.4, o, o + 0.12, c);
    for (const y of [3.55, 6.95]) { f.box(0.4, 11.9, y - 0.12, y, 0.02, 2.2, c); f.box(0.4, 11.9, y + 0.95, y + 1.02, 2.12, 2.2, c); }
    f.box(0.4, 11.9, 11.2, 11.35, 0.5, 0.62, c); f.box(0.4, 11.9, 11.2, 11.35, 2.1, 2.22, c);
    const flight = (t0: number, y0: number, t1: number, y1: number) => { for (const o of [1.1, 2.0]) f.slab(t1 > t0 ? [[t0, y0 - 0.25], [t1, y1 - 0.25], [t1, y1], [t0, y0]] : [[t1, y1 - 0.25], [t0, y0 - 0.25], [t0, y0], [t1, y1]], o, o + 0.07, c); const n = 6; for (let i = 1; i < n; i++) { const t = t0 + (t1 - t0) * i / n, y = y0 + (y1 - y0) * i / n; f.box(t - 0.13, t + 0.13, y - 0.08, y - 0.03, 1.12, 2.02, c); } };
    flight(3.9, 0.1, 8.4, 3.5); flight(8.4, 3.55, 3.9, 6.9);
  }

  const design = (bl: Block, f: Face): FaceDesign | null => {
    const F = new Front(b, [f.b[0], f.b[1]], [f.a[0], f.a[1]]), nu = f.n[0] * COS - f.n[1] * SIN, nv = f.n[0] * SIN + f.n[1] * COS, m = back([(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]);
    const side: Side = Math.abs(nu) > Math.abs(nv) ? (nu > 0 ? 'E' : 'W') : nv > 0 ? 'S' : 'N', d = designs.get(bl.id)!(F, side, m);
    if (!d) return {wall: plain.get(bl.id)!, ops: []};
    const wins = d.wins.filter(w => w.t0 > 0.04 && w.t1 < F.len - 0.04 && w.y0 > bl.base && w.y1 < bl.top), ops = joinBands(wins, w => !coveredBy(blocks, bl, f, w));
    return {wall: d.wall, ops, extra: (_a, _f, kept) => { for (const w of kept as Win[]) glaze(F, w); d.more?.(F, kept as Win[]); }};
  };
  buildBlocks(b, acc, blocks, design, 'slate', 'concrete');
  acc.flush();
}

function soffitGeo(ring: P2[], y: number): T.BufferGeometry {
  const g = new T.BufferGeometry(), p = [0, 1, 2, 0, 2, 3].flatMap(i => [ring[i][0], y, ring[i][1]]);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
