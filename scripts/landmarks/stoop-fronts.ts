import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, slab, type Frame} from './nearbar-kit';
import {STOOP_FRONTS} from './stoop-fronts-data';

/**
 * The stone front under a raised stoop (David, 2 January 2027, on Herengracht 458: "gap here looks weird, is it right?"). The
 * landing stood on two cheeks with nothing between them, so the street saw a dark hole with the ground running in. In the
 * panoramas nearly every one of the 287 stoops is closed by stone, with a cellar door or a barred light in it, or nothing.
 */
type Col = Parameters<BuildingTools['add']>[1];
export type StoopOpening = {
  /** One or two panelled leaves; one or two leaves of glass behind scrolled iron; a door between two narrow lights; a dark
   * light behind iron bars; a window of small panes. */
  kind: 'door' | 'doors' | 'iron' | 'iron1' | 'lights' | 'bars' | 'panes';
  w: number; h: number;
  /** Middle of the opening from the middle of the landing. */
  t?: number;
  /** Foot of a window over the pavement (doors stand on it). */
  y?: number;
  /** Paint of the leaves; near black when left out. */
  leaf?: string;
};
export type FrontHole = {t0: number; t1: number; y0: number; y1: number; o: StoopOpening};
export type Plate = {t0: number; t1: number; y0: number; y1: number};

const CHEEK = 0.12, SIDE = 0.08, LINTEL = 0.1, LIGHT = 0.34;
/** The openings as they fit in a front from t0 to t1 and `top` high, left to right: kept inside its side posts and lintel. Pure. */
export function frontHoles(t0: number, t1: number, top: number, openings: readonly StoopOpening[]): FrontHole[] {
  const a = t0 + CHEEK + SIDE, e = t1 - CHEEK - SIDE, room = (e - a) / openings.length - (openings.length - 1) * 0.06;
  return openings.map(o => {
    const w = Math.min(o.w + (o.kind === 'lights' ? 2 * LIGHT : 0), room), y1 = Math.min((o.y ?? 0) + o.h, top - LINTEL), y0 = Math.min(o.y ?? 0, Math.max(0, y1 - o.h));
    const mid = Math.min(e - w / 2, Math.max(a + w / 2, (t0 + t1) / 2 + (o.t ?? 0)));
    return {t0: mid - w / 2, t1: mid + w / 2, y0, y1, o};
  }).sort((p, q) => p.t0 - q.t0);
}
/** The stone round the openings: a post on each side of every hole, a lintel over it and a sill wall under a window. Pure. */
export function frontPlates(t0: number, t1: number, top: number, holes: readonly FrontHole[]): Plate[] {
  const out: Plate[] = [];
  let at = t0 + CHEEK;
  for (const h of holes) {
    out.push({t0: at, t1: h.t0, y0: 0, y1: top}, {t0: h.t0, t1: h.t1, y0: h.y1, y1: top});
    if (h.y0 > 0) out.push({t0: h.t0, t1: h.t1, y0: 0, y1: h.y0});
    at = h.t1;
  }
  out.push({t0: at, t1: t1 - CHEEK, y0: 0, y1: top});
  return out.filter(p => p.t1 - p.t0 > 1e-6 && p.y1 - p.y0 > 1e-6);
}

let model = '', drawn = 0;
/** Called by the exporter before each model: whose stoops follow. */
export function beginStoops(id: string) { model = id; drawn = 0; }
/** Called after it: the list must name every stoop the builder drew, or the doors would move to the wrong house. */
export function endStoops() {
  const want = STOOP_FRONTS[model]?.length;
  if (want !== undefined && want !== drawn) throw Error(`${model}: ${drawn} stoops drawn, ${want} described in stoop-fronts-data.ts`);
  model = '';
}
/** What the photos show under the next stoop; a stoop nobody described is closed with plain stone. */
export function nextStoopFront(): readonly StoopOpening[] { return STOOP_FRONTS[model]?.[drawn++] ?? []; }

const LEAF = '#1d2224', GLASS = '#465155', IRON = '#15181a', BAR = '#5d6467', DARK = '#23292c', PAINT = '#d8d4c6', METAL = '#b7b2a4';
/** A shade of `hex` lighter, for the raised panels of a leaf. */
export function lighter(hex: string): string {
  return '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * 1.35 + 19)).toString(16).padStart(2, '0')).join('');
}
/** Tools whose pieces carry a paint of their own instead of a palette colour (the exporter reads `userData.paint`). */
const painted = (b: BuildingTools, paint: string): BuildingTools => ({...b, add: (g, c, ...at) => { g.userData.paint = paint; b.add(g, c, ...at); }});

/** Draws the stone front between the cheeks of a landing, its face `face` in front of the wall, with its doors and lights. */
export function stoopFrontWall(b: BuildingTools, F: Frame, o: {t0: number; t1: number; top: number; face: number; stone: Col}, openings: readonly StoopOpening[]) {
  const {t0, t1, top, face} = o, holes = frontHoles(t0, t1, top, openings), rect = (c: BuildingTools, a: number, e: number, y0: number, y1: number, from: number, d: number, col: Col) => { if (e - a > 0.005 && y1 - y0 > 0.005) put(c, F, new T.BoxGeometry(e - a, y1 - y0, d).translate(0, (y1 - y0) / 2, d / 2), (a + e) / 2, y0, from, col); };
  // `slab` for these two and no other: it counts its calls, and the depth of every later piece of the model hangs on that count
  for (const t of [t0 + CHEEK / 2, t1 - CHEEK / 2]) slab(b, F, t, 0, CHEEK, top, face, o.stone, 0);
  for (const p of frontPlates(t0, t1, top, holes)) rect(b, p.t0, p.t1, p.y0, p.y1, face - 0.2, 0.2, o.stone);
  const piece = (paint: string, a: number, e: number, y0: number, y1: number, d: number) => rect(painted(b, paint), a, e, y0, y1, face - 0.2, d, 'dark' as Col);
  for (const h of holes) {
    const {o: {kind, leaf = LEAF}, y0, y1} = h, H = y1 - y0;
    const lit = (a: number, e: number, bars: number, paint: string) => { for (let i = 1; i <= bars; i++) { const t = a + (e - a) * i / (bars + 1); piece(paint, t - 0.0125, t + 0.0125, y0, y1, 0.07); } };
    if (kind === 'bars') { piece(DARK, h.t0, h.t1, y0, y1, 0.02); lit(h.t0, h.t1, Math.max(2, Math.round((h.t1 - h.t0) / 0.13) - 1), BAR); continue; }
    if (kind === 'panes') {
      piece(GLASS, h.t0, h.t1, y0, y1, 0.02); lit(h.t0, h.t1, Math.max(1, Math.round((h.t1 - h.t0) / 0.3) - 1), PAINT);
      piece(PAINT, h.t0, h.t1, y0 + H / 2 - 0.0125, y0 + H / 2 + 0.0125, 0.065);
      for (const [a, e] of [[y0, y0 + 0.05], [y1 - 0.05, y1]]) piece(PAINT, h.t0, h.t1, a, e, 0.085);
      for (const [a, e] of [[h.t0, h.t0 + 0.05], [h.t1 - 0.05, h.t1]]) piece(PAINT, a, e, y0 + 0.05, y1 - 0.05, 0.085);
      continue;
    }
    let a = h.t0, e = h.t1;
    if (kind === 'lights') {
      const side = Math.min(LIGHT, (e - a) * 0.22);
      for (const [p, q] of [[a, a + side], [e - side, e]] as const) { piece(GLASS, p, q, y0 + 0.35, y1, 0.02); piece(PAINT, p, q, y0, y0 + 0.35, 0.09); }
      for (const t of [a + side - 0.04, e - side + 0.04]) piece(PAINT, t - 0.04, t + 0.04, y0, y1, 0.12);
      a += side; e -= side;
    }
    const iron = kind === 'iron' || kind === 'iron1', n = kind === 'doors' || kind === 'iron' ? 2 : 1, lw = (e - a) / n, stile = Math.min(0.1, lw * 0.16), rail = Math.min(0.11, H * 0.1), low = y0 + H * (iron ? 0.3 : 0.36);
    piece(leaf, a, e, y0, y1, 0.03);
    for (let i = 0; i < n; i++) {
      const p = a + lw * i + stile, q = a + lw * (i + 1) - stile;
      piece(lighter(leaf), p, q, y0 + rail, low, 0.075);
      if (!iron) { piece(lighter(leaf), p, q, low + rail, y1 - rail, 0.075); continue; }
      piece(GLASS, p, q, low + rail, y1 - rail, 0.07);
      // the ironwork: a middle bar with pairs of C-scrolls turned to and from it
      const mid = (p + q) / 2, y = low + rail, hh = y1 - rail - y, rows = Math.max(1, Math.round(hh / 0.36)), r = Math.min((q - p) * 0.2, hh / rows * 0.34);
      piece(IRON, mid - 0.01, mid + 0.01, y, y1 - rail, 0.1);
      for (let k = 0; k < rows; k++) for (const s of [-1, 1]) {
        const flip = (k % 2 ? -1 : 1) * s, ring = new T.RingGeometry(r * 0.72, r, 8, 1, flip > 0 ? -Math.PI * 0.75 : Math.PI * 0.25, Math.PI * 1.5);
        put(painted(b, IRON), F, ring, mid + s * (r + 0.015), y + hh * (k + 0.5) / rows, face - 0.2 + 0.1, 'dark' as Col);
      }
    }
    if (n === 2) piece(leaf, (a + e) / 2 - 0.02, (a + e) / 2 + 0.02, y0, y1, 0.09);
    const hs = n === 2 ? (a + e) / 2 + 0.06 : e - stile / 2;
    piece(METAL, hs - 0.02, hs + 0.02, y0 + H * 0.5, y0 + H * 0.5 + 0.12, 0.11);
  }
}
