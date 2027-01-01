import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {frameAt, type Chord, type Col, type FrontKit, type Sec} from './street-front-kit';

/**
 * Street doors, basement lights and stoeps for fronts made with street-front-kit.ts. Written after David's note of 25 December
 * 2026 ("something looks wrong with this door"): an opening with only a dark back reads as a black hole from the bike. Every
 * door here has leaves with raised panels or glass, a frame and hardware; every basement light has glass, bars or a lattice.
 */
export type DoorLook = {leaf: Col; panel: Col; frame: Col; metal: Col; glass?: Col};
export type DoorOpts = {
  leaves?: 1 | 2 | 4;
  /** Panel heights from the bottom as shares of the leaf; `glazed` turns the topmost into glass. */
  panels?: number[];
  glazed?: boolean;
  /** Fanlight over the door: its height, the bar pattern, and the arch rise when its head is round. */
  light?: {h: number; pattern?: 'plain' | 'cross' | 'fan'; rise?: number};
  /** Arched head of the leaves themselves (basement hatches). */
  rise?: number;
  depth?: number;
};

/** Panel rectangles (centre s, bottom y, width, height) of a door w x h whose leaves stand between frame strips `fw` wide. */
export function panelRects(s: number, y: number, w: number, h: number, leaves: number, shares: number[], fw = 0.08): Array<[number, number, number, number]> {
  const lw = (w - 2 * fw) / leaves, rail = 0.12, stile = Math.min(0.11, lw * 0.16), room = h - fw - rail * (shares.length + 1), sum = shares.reduce((a, v) => a + v, 0);
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < leaves; i++) {
    let at = y + rail;
    for (const share of shares) { const ph = room * share / sum; out.push([s - w / 2 + fw + lw * (i + 0.5), at, lw - 2 * stile, ph]); at += ph + rail; }
  }
  return out;
}

/** A panelled door in a cut opening, foot at y, leaves w x h, with its fanlight above in an opening of its own. */
export function streetDoor(K: FrontKit, b: BuildingTools, S: Sec, s: number, y: number, w: number, h: number, look: DoorLook, o: DoorOpts = {}) {
  if (look.leaf === S.F.c) throw Error('streetDoor: the leaf has the colour of the wall round it');
  const depth = o.depth ?? 0.24, n = o.leaves ?? 1, fw = 0.08, f = K.faceFrame(S, -depth), glass = look.glass ?? 'glass';
  K.opening(S, s, y, w, h, {back: o.glazed ? glass : look.leaf, frame: look.frame, depth, edge: 0, ...(o.rise ? {rise: o.rise} : {})});
  const hr = h - (o.rise ?? 0);
  for (const sd of [-1, 1]) ledgeStrip(b, f, s + sd * (w - fw) / 2, y, fw, hr, 0.1, look.frame);
  if (!o.rise) ledgeStrip(b, f, s, y + h - fw, w - 2 * fw, fw, 0.1, look.frame);
  const shares = o.panels ?? [0.3, 0.7], rects = panelRects(s, y, w, hr, n, shares, fw);
  // a glazed door is glass behind its rails: the pane is the back of the opening, the leaf stands 5 cm in front of it
  const pane = o.glazed ? rects[shares.length - 1] : null, lead = pane ? 0.05 : 0;
  if (pane) {
    const [, py, pw, ph] = pane, solid = py - y, stile = (w - 2 * fw) / n - pw;
    ledgeStrip(b, f, s, y, w - 2 * fw, solid, lead, look.leaf);
    ledgeStrip(b, f, s, py + ph, w - 2 * fw, y + hr - fw - py - ph, lead, look.leaf);
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) ledgeStrip(b, f, rects[i * shares.length][0] + sd * (pw + stile / 2) / 2, py, stile / 2, ph, lead, look.leaf);
  }
  rects.forEach(([t, py, pw, ph], i) => { if (!pane || i % shares.length < shares.length - 1) ledgeStrip(b, f, t, py, pw, ph, 0.045 + lead, look.panel); });
  const lw = (w - 2 * fw) / n;
  for (let i = 1; i < n; i++) ledgeStrip(b, f, s - w / 2 + fw + lw * i, y + 0.02, 0.05, hr - fw - 0.02, 0.07 + lead, look.leaf);       // the cover strip where two leaves meet
  const hs = n === 1 ? s + w / 2 - fw - 0.07 : s + 0.08;
  slab(b, f, hs, y + Math.min(1.0, hr * 0.5), 0.05, 0.16, 0.12 + lead, look.metal);
  if (!o.light) return;
  const {h: lh, pattern = 'plain', rise} = o.light, ly = y + h + 0.08, lr = lh - (rise ?? 0);
  K.opening(S, s, ly, w, lh, {frame: look.frame, back: glass, depth, edge: 0.07, ...(rise ? {rise} : {})});
  slab(b, f, s, y + h - 0.02, w, 0.17, depth - 0.04, look.frame);                                                  // the transom between door and light
  if (pattern === 'cross') for (const sd of [-1, 1]) {
    const a = Math.atan2(lh - 0.14, w - 0.14), L = Math.hypot(lh - 0.14, w - 0.14) / 2 - 0.03, u = Math.cos(a) * sd, v = Math.sin(a), k = 0.025;
    poly(b, f, s, ly + lh / 2, [[-u * L + v * k, -v * L - u * k], [u * L + v * k, v * L - u * k], [u * L - v * k, v * L + u * k], [-u * L - v * k, -v * L + u * k]].map(p => p as [number, number]), 0.06, look.frame);
  }
  if (pattern === 'fan') {
    const r = rise ? Math.min(w / 2, rise) - 0.05 : Math.min(w / 2, lh - 0.1) - 0.06, foot = rise ? ly + lr : ly + 0.1;
    for (const deg of [45, 90, 135]) {
      const a = deg * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), k = 0.025, i = r * 0.5;
      poly(b, f, s, foot, [[c * i + q * k, q * i - c * k], [c * r + q * k, q * r - c * k], [c * r - q * k, q * r + c * k], [c * i - q * k, q * i + c * k]], 0.06, look.frame);
    }
    const ring = (rr: number) => Array.from({length: 9}, (_, j) => [rr * Math.cos(j * Math.PI / 8), rr * Math.sin(j * Math.PI / 8)] as [number, number]);
    poly(b, f, s, foot, [...ring(r * 0.55), ...ring(r * 0.45).reverse()], 0.06, look.frame);
  }
}

/** A basement light: glass set back behind upright bars and cross bars (`bars`), or a lattice of slanting strips (`lattice`). */
export function cellarLight(K: FrontKit, b: BuildingTools, S: Sec, s: number, y: number, w: number, h: number, o: {bar: Col; back?: Col; frame?: Col; rise?: number; kind?: 'bars' | 'lattice' | 'plain'; depth?: number}) {
  const depth = o.depth ?? 0.2, f = K.faceFrame(S, -depth), hr = h - (o.rise ?? 0);
  K.opening(S, s, y, w, h, {back: o.back ?? 'glass', frame: o.frame ?? o.bar, depth, edge: o.frame ? 0.07 : 0, ...(o.rise ? {rise: o.rise} : {})});
  if (o.kind === 'plain') return;
  if (o.kind !== 'lattice') {
    const n = Math.max(2, Math.round(w / 0.16));
    for (let k = 1; k < n; k++) ledgeStrip(b, f, s - w / 2 + w * k / n, y, 0.028, hr, 0.12, o.bar);
    for (const at of [0.3, 0.72]) ledgeStrip(b, f, s, y + hr * at, w, 0.04, 0.13, o.bar);
    return;
  }
  const n = Math.max(2, Math.round((w + h) / 0.3)), k = 0.02;
  for (const sd of [-1, 1]) for (let i = 1; i < n; i++) {
    const c = -(w + h) / 2 + (w + h) * i / n;                                            // the strip runs along x - sd * y = c inside the light
    const lo = Math.max(-w / 2, c - h / 2), hi = Math.min(w / 2, c + h / 2);
    if (hi - lo < 0.1) continue;
    const P = (x: number): [number, number] => [x, sd * (x - c)], [p, q] = [P(lo + k), P(hi - k)], d = k * 0.7;
    const quad: Array<[number, number]> = [[p[0] + sd * d, p[1] - d], [q[0] + sd * d, q[1] - d], [q[0] - sd * d, q[1] + d], [p[0] - sd * d, p[1] + d]];
    poly(b, f, s, y + h / 2, sd > 0 ? quad : quad.reverse(), 0.05 + 0.01 * sd, o.bar);
  }
}

export type Flight = {side: -1 | 1; steps: number; run: number};
/** A stone stoep along a front: a landing from s0 to s1 at height y, flights down along the wall, and an iron railing on its outer edge. */
export function stoep(b: BuildingTools, c: Chord, off: number, s0: number, s1: number, y: number, depth: number, flights: Flight[], stone: Col, iron: Col) {
  const f = frameAt(c, 0, off), out = depth - 0.12;
  slab(b, f, (s0 + s1) / 2, 0, s1 - s0, y - 0.1, depth - 0.05, stone);
  slab(b, f, (s0 + s1) / 2, y - 0.1, s1 - s0, 0.1, depth, stone);
  const post = (s: number, foot: number) => { slab(b, f, s, foot, 0.13, 0.95, 0.13, iron, out - 0.065); slab(b, f, s, foot + 0.95, 0.18, 0.12, 0.18, iron, out - 0.09); };
  for (const at of [0.45, 0.85]) slab(b, f, (s0 + s1) / 2, y + at, s1 - s0, 0.045, 0.045, iron, out);
  post(s0 + 0.08, y); post(s1 - 0.08, y);
  for (const {side, steps, run} of flights) {
    const from = side > 0 ? s1 : s0, r = y / (steps + 1);
    for (let k = 0; k < steps; k++) slab(b, f, from + side * run * (k + 0.5) / 1, 0, run, y - r * (k + 1), depth, stone);
    const far = from + side * run * steps, foot = r;
    post(far - side * 0.1, foot * 0.6);
    for (const at of [0.45, 0.85]) {
      const q: Array<[number, number]> = [[from, y + at], [far, foot + at], [far, foot + at + 0.05], [from, y + at + 0.05]];
      poly(b, frameAt(c, 0, off + out), 0, 0, side > 0 ? q : q.reverse(), 0.045, iron);
    }
  }
}
