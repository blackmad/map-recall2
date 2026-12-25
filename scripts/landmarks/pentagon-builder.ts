import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, strokeLetters} from './masonry-front-kit';
import {type Frame} from './nearbar-kit';
import {upwardRoofPlane} from './house-geometry';
import source from './pentagon-footprints.json';

/**
 * HET PENTAGON (Theo Bosch, 1983; BAG panden 0363100012171628 and 0363100012178153, gemeentelijk monument 200980).
 *
 * Rebuilt 2026-12-22 from Gemeente Amsterdam panoramas (CC BY 4.0) unrolled along the BAG outline, so every window group, column
 * and balcony below is placed by its edge number and metre. The whole block is one system, and the builder follows it:
 *  - a round concrete column in the middle of every "outer" panel; between two columns (about 9.6 m) the wall steps at 45 degrees,
 *    out at the ground and first floor and in above, where the balconies hang;
 *  - every storey is a white frame with pale panels below and glass above, between concrete slab bands that follow the steps
 *    (pale on the outer panels, sky blue in the recesses, green on the stepped-out bays);
 *  - balconies alternate: one wide balcony over the whole recess on one floor, two small round ones at its corners on the next;
 *  - along the Sint Antoniesbreestraat a double-height arcade: shopfronts set back behind a hanging glass screen whose lower edge
 *    zigzags between the columns; the two passages to the courtyard are really open.
 * A storey is a closed ring (chain() walks the outline once per storey); the 4th and 5th floors are smaller zones of that walk.
 *
 * Heights: the real ground rises 1.5-2.4 m from the Raamgracht to the bridge, the game's street is flat. The slabs run through all
 * round, so LEVELS splits the difference (real: first slab 3.1 m over the Raamgracht, second 4.9 m over the Breestraat).
 */
type P2 = [number, number];
type Col = Parameters<BuildingTools['add']>[1];
type V3 = [number, number, number];
const R0 = source.facadeRings[0] as P2[], R1 = source.facadeRings[1] as P2[];

/** Slab tops: street, 1st ... 5th floor, highest roof. */
const LEVELS = [0, 2.65, 5.38, 8.1, 10.83, 13.55, 16.28];
const BAND = 0.3, BAND_OUT = 0.09;
/** 45-degree step of the wall at every recess. */
const J = 0.73;

/** What a stretch of wall is: pale / blue / green window panels, balcony step with its door, residential ground floor (plain, stepped
 * out, with a front door), white glazed box over the passage, courtyard windows, plain light brick, shopfront by frame colour. */
type Kind = 'pale' | 'blue' | 'green' | 'step' | 'home' | 'homeOut' | 'homeDoor' | 'box' | 'court' | 'plain' | 'shopRed' | 'shopWhite' | 'shopDark' | 'shopRedWindow' | 'shopWhiteWindow';
type Pt = {p: P2; kind: Kind; tag?: string};

/** Straight run along the outline: t metres from a, o metres out of the wall. */
class Run {
  readonly u: P2; readonly n: P2; readonly len: number;
  constructor(readonly a: P2, b: P2) {
    this.len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.u = [(b[0] - a[0]) / this.len, (b[1] - a[1]) / this.len]; this.n = [-this.u[1], this.u[0]];
  }
  at(t: number, o = 0): P2 { return [this.a[0] + this.u[0] * t + this.n[0] * o, this.a[1] + this.u[1] * t + this.n[1] * o]; }
}
const edge = (r: P2[], i: number) => new Run(r[i], r[(i + 1) % r.length]);
/** Moddermolenstraat, Raamgracht, the two halves of the canal corner, the bridge corner, the Breestraat, the Zuiderkerkhof arc. */
const W = edge(R1, 28), SW = edge(R1, 43), SE = edge(R0, 70), CR = edge(R0, 83), E = edge(R0, 88), E2 = edge(R0, 89), NE = edge(R0, 91), N0 = edge(R0, 2);
const N = [edge(R0, 4), edge(R0, 6), edge(R0, 8), edge(R0, 10), edge(R0, 12)];
/** The passages: t range on their run; they come out in the courtyard about 12 m further. */
const RAAM: P2 = [22.6, 26.6], BREE: P2 = [0.3, 4.55];

/** Quads and polygons gathered per colour. */
class Draw {
  private pos = new Map<Col, number[]>();
  constructor(readonly b: BuildingTools) {}
  tri(c: Col, ...v: V3[]) { const a = this.pos.get(c) ?? []; for (const p of v) a.push(...p); this.pos.set(c, a); }
  quad(c: Col, p: V3, q: V3, r: V3, s: V3) { this.tri(c, p, q, r, p, r, s); }
  cap(ring: P2[], y: number, c: Col, down = false) {
    const g = upwardRoofPlane(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1]))), y), at = g.getAttribute('position'), ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const v = [0, 1, 2].map(k => { const j = ix.getX(i + k); return [at.getX(j), at.getY(j), at.getZ(j)] as V3; });
      if (down) this.tri(c, v[0], v[2], v[1]); else this.tri(c, v[0], v[1], v[2]);
    }
  }
  flush() {
    for (const [c, a] of this.pos) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); this.b.add(g, c);
    }
  }
}
/** Drawing on one wall: (t, y, o) with o out of the wall. */
class Face {
  constructor(readonly d: Draw, readonly r: Run) {}
  v(t: number, y: number, o: number): V3 { const p = this.r.at(t, o); return [p[0], y, p[1]]; }
  rect(c: Col, t0: number, t1: number, y0: number, y1: number, o: number) { this.d.quad(c, this.v(t0, y0, o), this.v(t1, y0, o), this.v(t1, y1, o), this.v(t0, y1, o)); }
  /** Upright bar: front and two cheeks, back to `o0`; at the end of the wall the next wall stands against it, so no cheek there. */
  post(c: Col, t: number, w: number, y0: number, y1: number, o0: number, o1: number, flat = false) {
    const a = t - w / 2, z = t + w / 2;
    this.rect(c, a, z, y0, y1, o1);
    if (flat) return;
    if (a > 0.002) this.d.quad(c, this.v(a, y0, o0), this.v(a, y0, o1), this.v(a, y1, o1), this.v(a, y1, o0));
    if (z < this.r.len - 0.002) this.d.quad(c, this.v(z, y0, o1), this.v(z, y0, o0), this.v(z, y1, o0), this.v(z, y1, o1));
  }
  /** Level bar: front and underside, and its top where a rider can look down on it. */
  rail(c: Col, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
    this.rect(c, t0, t1, y0, y1, o1);
    if (y1 < 2) this.d.quad(c, this.v(t0, y1, o1), this.v(t1, y1, o1), this.v(t1, y1, o0), this.v(t0, y1, o0));
    if (y0 > 1) this.d.quad(c, this.v(t0, y0, o0), this.v(t1, y0, o0), this.v(t1, y0, o1), this.v(t0, y0, o1));
  }
}

/** Glass and panels lie this deep behind the front of the white frame. */
const DEEP = 0.09;
/** The wall behind it all, one closed tube per storey in the colour of the panels, this deep: what shows under the glass. */
const WALL = 0.14;
/** Frames reach this far back, just past the glass that stands in them. */
const BACK = -DEEP - 0.03;
const panelOf = (k: Kind): Col => (k === 'plain' ? 'brick' : k === 'blue' ? 'blue' : k === 'green' || k === 'homeOut' ? 'green' : k.startsWith('shop') ? 'concrete' : 'pink');
/** One storey of framed wall: open to the panel below `sill`, glass above; `lamp`: some panes get the low extra bar of the opening lights. */
function windows(f: Face, len: number, y0: number, y1: number, o: {panel?: Col; sill?: number; pane?: number; lamp?: number; topPanel?: number; flat?: boolean; bare?: boolean} = {}) {
  const sill = o.sill ?? 0.86, n = Math.max(1, Math.round(len / (o.pane ?? 0.98))), top = y1 - (o.topPanel ?? 0), w = 0.075;
  // here and there a drawn curtain behind the glass, always the same ones
  const drawn = (i: number) => !o.flat && (Math.abs(Math.sin((f.r.a[0] * 3.1 + f.r.a[1] * 7.7 + i * 2.3 + y0) * 12.9)) * 97) % 1 < 0.27;
  // (panes are joined in pairs, a hair apart behind the mullion, so each group is one light on its own piece of wall)
  const apart = (i: number) => (i === 0 || i === n ? 0.09 : n > 3 && i % 2 === 0 && i < n - 1 ? 0.005 : 0);
  for (let i = 0, j: number; i < n; i = j) { for (j = i + 1; j < n && !apart(j) && drawn(j) === drawn(i); j++); f.rect(drawn(i) ? 'white' : 'glass', len * i / n + apart(i), len * j / n - apart(j), y0 + sill + (y0 + sill > 1.04 ? -0.03 : 0.04), top, -DEEP); }
  if (o.topPanel) { f.rail('stone', 0, len, top - 0.04, top + 0.04, BACK, -0.015); }
  const bar = (ya: number, yz: number, out: number) => { if (o.flat && ya < y0 + 0.01) f.rect('stone', 0, len, ya, yz, out); else f.rail('stone', 0, len, ya, yz, BACK, out); };
  // the panel over the windows is flush with the plinth: the glass stands back between the two
  bar(y0, y0 + 0.07, 0); if (o.panel) f.rect(o.panel, 0, len, top + 0.04, y1, 0); else f.rect('stone', 0, len, y1 - 0.08, y1, 0);
  if (sill > 0) bar(y0 + sill - 0.04, y0 + sill + 0.05, -0.015);
  for (let i = 0; i <= n; i++) {
    const t = Math.min(len - w / 2, Math.max(w / 2, len * i / n));
    f.post('stone', t, i === 0 || i === n ? w + 0.02 : w, y0, o.panel ? top : y1, BACK, 0, o.flat || (o.bare && i > 0 && i < n));
  }
  if (o.lamp !== undefined && n > 1) for (let i = 0; i < n; i++) if ((i + o.lamp) % 3 === 0) f.rect('stone', len * i / n, len * (i + 1) / n, y0 + sill + 0.36, y0 + sill + 0.42, -0.03);
}
/** A door with a glazed upper part in a white frame, from t0, w wide. */
function door(f: Face, t0: number, w: number, y0: number, h: number, leaf: Col) {
  const g0 = t0 + 0.16, g1 = t0 + w - 0.16, h0 = y0 + h * 0.42, h1 = y0 + h - 0.16;
  f.rect(leaf, t0, t0 + w, y0, h0, -DEEP); f.rect(leaf, t0, t0 + w, h1, y0 + h, -DEEP); f.rect(leaf, t0, g0, h0, h1, -DEEP); f.rect(leaf, g1, t0 + w, h0, h1, -DEEP);
  f.rect('glass', g0, g1, h0, h1, -DEEP);
  f.rail('stone', t0, t0 + w, y0 + h, y0 + h + 0.07, BACK, 0);
}
function wallOf(d: Draw, a: P2, c: P2, kind: Kind, k: number, seed: number) {
  const r = new Run(a, c), f = new Face(d, r), len = r.len, y0 = LEVELS[k], y1 = LEVELS[k + 1] - BAND;
  if (len < 0.05) return;
  if (kind === 'plain') { f.rect('brick', 0, len, y0, LEVELS[k + 1], 0); return; }
  if (kind.startsWith('shop')) { if (k === 0) shop(f, len, kind); return; }
  if (kind === 'home' || kind === 'homeOut' || kind === 'homeDoor') {
    // light brick plinth with a concrete sill, windows, a panel over them (green on the stepped-out bays)
    const dw = kind === 'homeDoor' && len > 2.2 ? 1.0 : 0, base = 0.58;
    const g = new Face(d, new Run(r.at(dw), c)), L = len - dw;
    g.rect('greyBrick', 0, L, 0, base, 0); g.rail('concrete', 0, L, base - 0.1, base, BACK, 0.05);
    windows(g, L, base, y1, {sill: 0, topPanel: 0.38, pane: 0.95, panel: panelOf(kind)});
    if (dw) { f.post('stone', 0.05, 0.1, 0, y1, BACK, 0); f.rail('stone', 0, dw, y1 - 0.08, y1, BACK, 0); door(f, 0.1, dw - 0.12, 0, 2.0, 'dark'); }
    return;
  }
  if (kind === 'box') { windows(f, len, y0, y1 + 0.02, {sill: 0.3, pane: 1.1}); return; }
  if (kind === 'court') { windows(f, len, y0, y1, {pane: 1.6, sill: k === 0 ? 0.6 : 0.86, flat: true}); return; }
  if (kind === 'step') { // the balcony door: glass nearly to the floor
    f.rect('glass', 0.085, len - 0.085, y0 + 0.14, y1 - 0.06, -DEEP); f.rail('stone', 0, len, y1 - 0.08, y1, BACK, 0); f.rail('stone', 0, len, y0, y0 + 0.16, BACK, 0);
    f.rail('stone', 0, len, y0 + 1.95, y0 + 2.02, BACK, 0);
    for (const t of [0.045, len - 0.045]) f.post('stone', t, 0.09, y0, y1, BACK, 0);
    return;
  }
  windows(f, len, y0, y1, {lamp: seed, bare: kind === 'blue' || k >= 3});
}
/** Shopfront behind the arcade screen: grey plinth, two windows with a transom and a door between them. */
function shop(f: Face, len: number, kind: Kind) {
  const c: Col = kind.startsWith('shopRed') ? 'red' : kind === 'shopDark' ? 'slate' : 'stone', D = -0.1;
  const dw = len > 3 && !kind.endsWith('Window') ? 1.0 : 0, dc = len * 0.56, base = 0.54;
  // one sheet of glass behind windows and door alike, set back behind the plinth and the lintel
  f.rect('glassShop', 0.04, len - 0.04, base - 0.02, 3.02, D);
  const parts: P2[] = dw ? [[0, dc - dw / 2], [dc + dw / 2, len]] : [[0, len]];
  for (const [a, z] of parts) {
    f.rect('greyBrick', a, z, 0, base, 0.02); f.rail(c, a, z, base, base + 0.12, D, 0.05); f.rail(c, a, z, 2.2, 2.32, D, 0.05);
    const n = Math.max(1, Math.round((z - a) / 1.45));
    for (let i = 0; i <= n; i++) f.post(c, Math.min(z - 0.07, Math.max(a + 0.07, a + (z - a) * i / n)), 0.14, base, 2.98, D, 0.06);
  }
  f.rail(c, 0, len, 2.86, 2.99, D, 0.05); f.rail('concrete', 0, len, 2.98, 3.82, D, 0.02); // frame head under a concrete lintel
  if (dw) {
    f.rail(c, dc - dw / 2, dc + dw / 2, 2.2, 2.36, D, 0.05);
    f.rect('greyBrick', dc - dw / 2, dc + dw / 2, 0, 0.14, 0.02); f.rect(c, dc - dw / 2, dc + dw / 2, 0.14, 0.75, D + 0.04);
    f.rail(c, dc - dw / 2, dc + dw / 2, 1.0, 1.12, D, D + 0.05);
  }
}

/** Walks the outline of storey k once: courtyard of the west pand, the street fronts, courtyard of the east pand. */
function chain(k: number): Pt[] {
  const out: Pt[] = [];
  const add = (p: P2, kind: Kind, tag?: string) => { out.push({p, kind, tag}); };
  const home = k === 0, panel = (up: Kind): Kind => (home ? 'home' : up);
  /** Recess or bay between two outer panels, ending where the next panel starts. */
  const bay = (r: Run, t0: number, t1: number, state: 'out' | 'in' | 'deep' | 'box', tag?: string, end?: string) => {
    if (state === 'deep') { add(r.at(t0), 'plain', tag); add(r.at(t0, -2.2), 'blue'); add(r.at(t1, -2.2), 'plain', end); return; }
    const o = state === 'in' ? -J : J;
    add(r.at(t0), state === 'box' ? 'box' : home ? 'homeOut' : 'step', tag);
    add(r.at(t0 + J, o), state === 'box' ? 'box' : state === 'out' ? (home ? 'homeOut' : 'green') : 'blue');
    add(r.at(t1 - J, o), home ? 'homeOut' : 'step', end);
  };
  /** Outer panel; the ground floor has a front door beside the column. */
  const outer = (r: Run, t0: number, t1: number, kind: Kind = 'pale') => { add(r.at(t0), home ? 'homeDoor' : kind); void t1; };
  // --- courtyard of the west pand (R1 8 .. 25), the stair towers drawn apart
  add(R1[8], 'court', 'y8');
  add(SW.at(RAAM[1], -11.8), home ? 'plain' : 'court', 'exitB'); add(SW.at(RAAM[0], -11.85), 'court', 'exitA');
  add(R1[14], 'court'); add(R1[15], 'court', 'y15'); add(R1[17], 'court'); add(R1[18], 'court'); add(R1[19], 'court'); add(R1[24], 'court'); add(R1[25], 'court', 'alley');
  // --- Moddermolenstraat (four storeys)
  const st = k < 2 ? 'out' : 'in';
  if (st === 'out') { add(W.at(-3.18, J), home ? 'homeOut' : 'green'); add(W.at(-0.7, J), home ? 'homeOut' : 'step'); }
  else { add(W.at(-3.18, -J), 'blue'); add(W.at(-J, -J), 'step'); }
  outer(W, 0, 3.48); bay(W, 3.48, 9.59, st); outer(W, 9.59, 13.09); bay(W, 13.09, 18.58, st);
  add(W.at(18.58), panel('pale'));
  // the low wing on the corner of the Raamgracht: its second floor stands back behind a terrace
  if (k < 2) { add(R1[37], panel('pale')); for (const i of [38, 39, 40, 41]) add(R1[i], panel('pale')); }
  else if (k === 2) { add(R1[37], 'pale'); add(W.at(19.7, 1.7), 'blue'); add(edge(R1, 41).at(1.5), 'pale'); }
  else add(R1[37], 'pale');
  add(R1[42], panel('pale'));
  // --- Raamgracht
  add(SW.at(0), panel('pale')); bay(SW, 5.7, 11.08, home ? 'out' : 'in', 'a4');
  add(SW.at(11.08), home ? 'homeDoor' : 'pale'); bay(SW, 14.43, 20.67, st, undefined, 'dropA');
  if (k !== 5) add(SW.at(20.67), panel('pale')); else out[out.length - 1].kind = 'blue';
  if (home) { add(SW.at(RAAM[0]), 'plain', 'passA'); add(SW.at(RAAM[1], J), 'homeOut', 'passB'); add(SW.at(30.23 - J, J), 'homeOut'); }
  else if (k === 5) add(SW.at(30.23 - J, -J), 'step');
  else bay(SW, 24.14, 30.23, k === 1 ? 'box' : 'in');
  outer(SW, 30.23, 33.58); bay(SW, 33.58, 39.16, home ? 'out' : 'in', undefined, 'a5');
  add(SW.at(39.16, 0.1), panel('pale'));
  // --- canal corner and Zwanenburgwal
  add(R0[65], panel('pale')); add(R0[66], panel('pale'));
  bay(SE, -5.6, 0, home ? 'out' : k >= 4 ? 'deep' : 'in', undefined, 'b5');
  if (k === 5) out[out.length - 1].kind = 'pale';
  outer(SE, 0, 3.36); bay(SE, 3.36, 9.6, st); add(SE.at(9.6), home ? 'homeDoor' : 'pale', 'b5c');
  if (k < 2) {
    // the arcade: shopfronts 0.75 m behind the glass screen
    add(SE.at(12.9), 'shopWhite'); add(SE.at(18.3, -0.7), 'shopWhite');
    add(shopLine(3), 'shopWhiteWindow'); add(shopLine(4), 'shopWhiteWindow'); add(shopLine(6), 'shopWhite'); add(shopLine(7), 'shopWhiteWindow');
    add(E.at(0, -0.75), 'plain'); add(E.at(BREE[0], -0.75), 'plain', 'breeA'); add(E.at(BREE[1], -0.75), 'shopDark', 'breeB');
    add(E.at(9.6, -0.75), 'shopRed'); add(E.at(14.4, -0.75), 'shopWhite'); add(shopLine(9), 'shopRed'); add(shopLine(10), 'shopRed');
    add(shopLine(12), 'shopRedWindow'); add(shopLine(13), 'shopRedWindow'); add(N[0].at(0.3, -0.75), 'shopRed'); add(N[0].at(3.7, -0.75), 'plain');
    add(N[0].at(3.7), home ? 'homeDoor' : 'pale');
  } else {
    add(SE.at(12.9), 'step'); add(SE.at(12.9 + J, -J), 'blue'); add(SE.at(18.6 - J, -J), 'step'); add(SE.at(18.6, 0.05), 'pale');
    add(R0[81], 'pale'); add(R0[82], 'pale'); add(R0[83], 'green'); add(CR.at(3.3), 'step'); add(CR.at(3.95, -0.75), 'blue'); add(CR.at(5.3, -1.45), 'step', 'c5');
    add(R0[87], 'pale');
    // the Sint Antoniesbreestraat front: two recesses, the middle panel dropped to a roof terrace on the top floor
    add(E.at(0), 'pale'); bay(E, 2, 7.9, 'in');
    if (k === 5) { out.pop(); add(E.at(8, -J), 'pale'); add(E.at(8.5, -2.4), 'blue'); add(E.at(10.7, -2.4), 'pale'); add(E.at(11.2, -J), 'blue'); add(E.at(17.2 - J, -J), 'step'); }
    else { add(E.at(7.9), 'pale'); bay(E, 11.3, 17.2, 'in'); }
    add(E.at(17.2), 'pale'); add(E2.at(0), 'pale'); add(E2.at(2.7), 'step', 'c5e'); add(E2.at(3.4, -0.75), 'blue'); add(NE.at(-0.65, -0.9), 'step');
    add(NE.at(0), 'green'); add(R0[0], 'green'); add(R0[2], 'pale'); add(N0.at(2.68), 'step'); add(N0.at(3.5, -0.75), 'blue'); add(N[0].at(0.15, -0.75), 'step');
    add(N[0].at(0.95), 'pale');
  }
  // --- the arc round the Zuiderkerkhof
  N.forEach((r, i) => {
    if (i) {
      if (home) { add(r.at(0), 'home'); add(r.at(3.7), i < 4 ? 'homeDoor' : 'home'); }
      else { add(r.at(0.2, -J), 'step', i === 1 ? 'd5' : i === 4 ? 'd5e' : undefined); add(r.at(1.05), 'pale'); }
    }
    if (i === 4) return;
    if (home) add(r.at(r.len), 'homeOut'); else { add(r.at(r.len === N[0].len ? 4.4 : 4.66), 'step'); add(r.at(r.len === N[0].len ? 4.9 : 5.45, -J), 'blue'); }
  });
  // --- alley and courtyard of the east pand
  add(R0[13], 'court'); add(R0[14], home ? 'plain' : 'court');
  if (home) { add(R0[15], 'court'); add(R0[16], 'plain'); add(R0[17], 'plain'); }
  for (const i of [18, 19, 20, 21, 22, 24, 25]) add(R0[i], 'court');
  add(R0[30], 'court', 'c5b'); add(R0[31], 'court');
  add(E.at(BREE[1], -12.05), 'court', 'exitD'); add(E.at(BREE[0], -12.05), 'court', 'exitC');
  add(R0[37], 'court'); add(R0[38], 'court'); add(R0[39], 'court'); add(R0[40], 'court'); add(R0[41], 'court'); add(R0[46], 'court', 'y46'); add(R0[47], 'court', 'y47');
  if (home) { add(R0[48], 'court'); add(R0[49], 'court'); }
  else for (const p of [[-4.6, 19.3], [-6.7, 19.9]] as P2[]) add(p, 'court');
  add(R0[50], 'court', 'y50');
  return out;
}
/** The arcade's screen line on the outline, from the bridge side to the Zuiderkerkhof corner. */
const SCREEN: P2[] = [SE.at(12.95, 0.05), SE.at(13.6, 0.72), SE.at(18, 0.72), R0[81], R0[82], edge(R0, 81).at(3.9, 0.66), R0[84], R0[87], R0[88], R0[89], R0[91], R0[0], R0[2], R0[3], N[0].at(0), N[0].at(3.7)];
/** Mitred offset of an open or closed line (positive: out of the building). */
function offset(line: P2[], o: number, closed = true): P2[] {
  const n = line.length;
  return line.map((p, i) => {
    const a = closed || i > 0 ? line[(i - 1 + n) % n] : null, c = closed || i < n - 1 ? line[(i + 1) % n] : null;
    const r1 = a && Math.hypot(p[0] - a[0], p[1] - a[1]) > 1e-6 ? new Run(a, p) : new Run(p, c!), r2 = c && Math.hypot(p[0] - c[0], p[1] - c[1]) > 1e-6 ? new Run(p, c) : r1;
    const k = Math.max(0.35, 1 + r1.n[0] * r2.n[0] + r1.n[1] * r2.n[1]);
    return [p[0] + (r1.n[0] + r2.n[0]) / k * o, p[1] + (r1.n[1] + r2.n[1]) / k * o];
  });
}
const SHOP = offset(SCREEN, -0.75, false);
function shopLine(i: number): P2 { return SHOP[i]; }

/** The closed rings of storey k, cut out of the walk: passages on the ground, setbacks on the top two floors. */
function rings(k: number): Pt[][] {
  const c = chain(k), at = (tag: string) => { const i = c.findIndex(p => p.tag === tag); if (i < 0) throw Error(`pentagon: no ${tag} on storey ${k}`); return i; };
  const cut = (a: number, z: number) => (a <= z ? c.slice(a, z + 1) : [...c.slice(a), ...c.slice(0, z + 1)]);
  const kindOf = (ps: Pt[], last: Kind) => [...ps.slice(0, -1), {...ps[ps.length - 1], kind: last}];
  const B = (...ps: P2[]): Pt[] => ps.map(p => ({p, kind: 'court' as Kind}));
  if (k === 0) return [kindOf(cut(at('exitA'), at('passA')), 'plain'), kindOf(cut(at('passB'), at('breeA')), 'plain').concat([]), kindOf(cut(at('breeB'), at('exitD')), 'plain')]
    .map((r, i) => (i === 1 ? [...r, ...kindOf(cut(at('exitC'), at('exitB')), 'plain')] : r));
  if (k === 1) return [[...kindOf(cut(at('exitC'), at('breeA')), 'plain')], kindOf(cut(at('breeB'), at('exitD')), 'plain')];
  if (k < 4) return [c];
  if (k === 4) return [[...cut(at('a4') + 1, at('y15')), ...B([-31.9, 1.5], [-34, 0.5], [-36.5, 1.25])]];
  const plain = (r: Pt[]) => r;
  return [
    plain([...kindOf(cut(at('a4') + 2, at('a5') - 1), 'plain'), ...B([-13.4, 27.3], [-9.75, 21.1], [-11.65, 19]), ...cut(at('y50'), at('y15')), ...B([-28.5, 7.3])]),
    [...kindOf(cut(at('b5'), at('b5c') + 1), 'court'), ...B([12.4, 17.2]), {p: R0[46], kind: 'court'}, {p: R0[47], kind: 'court'}, ...B([-1.1, 20.3])],
    [...kindOf(cut(at('c5'), at('c5e')), 'court'), ...B([5, -19.4], [1.3, -22.6], [-1.1, -17.9]), ...kindOf(cut(at('c5b'), at('exitD')), 'court'), ...B([1.5, 3.5], [7.8, 5.3], [10.4, 7.6])],
    [...kindOf(cut(at('d5'), at('d5e')), 'court'), ...B([-22.6, -26.4], [-18.5, -22.1], [-5, -26.1])],
  ];
}

const same = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02;
function storeys(d: Draw) {
  const all = LEVELS.slice(0, -1).map((_, k) => rings(k));
  const segs = (rs: Pt[][]) => rs.flatMap(r => r.map((p, i) => ({a: p.p, c: r[(i + 1) % r.length].p, kind: p.kind})));
  all.forEach((rs, k) => {
    const above = k < all.length - 1 ? segs(all[k + 1]) : [], y = LEVELS[k + 1];
    for (const r of rs) {
      const line = r.map(p => p.p), off = offset(line, BAND_OUT), inn = offset(line, -0.28), core = offset(line, -WALL);
      r.forEach((p, i) => {
        const j = (i + 1) % r.length, a = p.p, c = line[j];
        wallOf(d, a, c, p.kind, k, i);
        // (behind a shop the wall runs through both storeys of the arcade at once)
        const shopWall = p.kind.startsWith('shop'), yw = shopWall ? LEVELS[2] : y;
        if (!shopWall || k === 0) d.quad(panelOf(p.kind), [core[i][0], LEVELS[k], core[i][1]], [core[j][0], LEVELS[k], core[j][1]], [core[j][0], yw, core[j][1]], [core[i][0], yw, core[i][1]]);
        if (p.kind === 'plain' || (k === 0 && p.kind.startsWith('shop'))) return;
        // slab band; at a roof edge it stands up as a coping
        const roof = k >= 2 && !above.some(s => same(s.a, a) && same(s.c, c)), up = roof ? 0.14 : 0, v = (q: P2, yy: number): V3 => [q[0], yy, q[1]];
        d.quad('concrete', v(off[i], y - BAND), v(off[j], y - BAND), v(off[j], y + up), v(off[i], y + up));
        d.quad('concrete', v(core[i], y - BAND), v(core[j], y - BAND), v(off[j], y - BAND), v(off[i], y - BAND));
        if (roof) d.quad('concrete', v(off[i], y + up), v(off[j], y + up), v(inn[j], y + 0.01), v(inn[i], y + 0.01)); // sloping back to the roof
      });
      // the slab over the storey; on the ground floor it stops behind the double-height shopfronts
      const slab = k ? off : r.flatMap((p, i) => { const e = p.kind.startsWith('shop') || p.kind === 'plain' ? core : off; return [e[i], e[(i + 1) % r.length]]; }).filter((p, i, a) => !same(p, a[(i + 1) % a.length]));
      d.cap(slab, y, k >= 3 ? 'slate' : 'concrete');
    }
    // the first floor over the passage and the second over the arcade: their own slab edge and a light soffit
    if (k < 2) for (const r of all[k + 1]) {
      const line = r.map(p => p.p), off = offset(line, BAND_OUT);
      d.cap(k ? off : [SW.at(RAAM[0], BAND_OUT), SW.at(24.14, BAND_OUT), SW.at(24.14 + J, J + BAND_OUT), SW.at(RAAM[1], J + BAND_OUT), SW.at(RAAM[1], -11.8), SW.at(RAAM[0], -11.85)], y - BAND + 0.01, 'ochre', true);
      if (k === 0 && r !== all[1][0]) continue;
      r.forEach((p, i) => {
        const j = (i + 1) % r.length;
        if (segs(rs).some(s => same(s.a, line[i]) && same(s.c, line[j])) || p.kind === 'plain' || p.kind.startsWith('shop')) return;
        d.quad('concrete', [off[i][0], y - BAND, off[i][1]], [off[j][0], y - BAND, off[j][1]], [off[j][0], y, off[j][1]], [off[i][0], y, off[i][1]]);
      });
    }
  });
}

/** Rounds the inner corners of an open line. */
function rounded(line: P2[], r: number, seg = 3): P2[] {
  const out: P2[] = [line[0]];
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i], a = new Run(p, line[i - 1]), c = new Run(p, line[i + 1]), m = Math.min(r, a.len * (i === 1 ? 0.98 : 0.49), c.len * (i === line.length - 2 ? 0.98 : 0.49)), s = a.at(m), e = c.at(m);
    for (let j = 0; j <= seg; j++) { const u = j / seg, w = 1 - u; out.push([w * w * s[0] + 2 * w * u * p[0] + u * u * e[0], w * w * s[1] + 2 * w * u * p[1] + u * u * e[1]]); }
  }
  out.push(line[line.length - 1]);
  return out;
}
/** Railing along a line at floor height y: hand rail and slim bars. */
function railing(d: Draw, line: P2[], y: number, c: Col = 'bronze', gap = 0.26) {
  const path = line, H = 1.0;
  let carry = gap / 2;
  for (let i = 0; i + 1 < path.length; i++) {
    const r = new Run(path[i], path[i + 1]); if (r.len < 0.01) continue;
    const f = new Face(d, r);
    f.rect(c, 0, r.len, y + H - 0.07, y + H, 0);
    let t = carry;
    for (; t < r.len; t += gap) f.rect(c, t - 0.018, t + 0.018, y, y + H - 0.05, 0);
    carry = t - r.len;
  }
}
/** Balcony: concrete edge, light underside, blue railing; `front` runs from wall to wall, `back` closes it inside the wall. */
function balcony(d: Draw, front: P2[], back: P2[], k: number, rail: Col = 'bronze') {
  // both ends run a hand into the wall
  const m = front.length - 1, sunk = [new Run(front[0], front[1]).at(-0.13), ...front.slice(1, m), new Run(front[m], front[m - 1]).at(-0.13)];
  const y = LEVELS[k] + 0.05, line = rounded(sunk, 0.95), ring = [...line, ...back], th = 0.34;
  d.cap(ring, y, 'concrete'); d.cap(offset(ring, -0.1), y - th, 'ochre', true);
  const low = offset(ring, -0.1);
  for (let i = 0; i + 1 < line.length; i++) {
    const v = (q: P2, yy: number): V3 => [q[0], yy, q[1]];
    d.quad('concrete', v(line[i], y - 0.22), v(line[i + 1], y - 0.22), v(line[i + 1], y), v(line[i], y));
    d.quad('concrete', v(low[i], y - th), v(low[i + 1], y - th), v(line[i + 1], y - 0.22), v(line[i], y - 0.22));
  }
  railing(d, offset(line, -0.07, false), y, rail);
}
const FRONT = 0.82;
/** Over the whole recess t0..t1. */
function wide(d: Draw, r: Run, t0: number, t1: number, ks: number[], rail: Col = 'bronze') {
  for (const k of ks) balcony(d, [r.at(t0 - 0.3), r.at(t0 - 0.3, FRONT), r.at(t1 + 0.3, FRONT), r.at(t1 + 0.3)], [r.at(t1), r.at(t1 - J, -J), r.at(t0 + J, -J), r.at(t0)], k, rail);
}
/** Small round balcony at the step where a recess begins (side 1) or ends (side -1). */
function small(d: Draw, r: Run, t: number, side: 1 | -1, ks: number[]) {
  for (const k of ks) {
    const f: P2[] = [r.at(t - side * 0.35), r.at(t - side * 0.35, FRONT), r.at(t + side * 1.85, FRONT), r.at(t + side * 1.85, -J)], g: P2[] = [r.at(t + side * J, -J), r.at(t)];
    balcony(d, side > 0 ? f : [...f].reverse(), side > 0 ? g : [...g].reverse(), k);
  }
}
/** Small round balcony on the first floor, where the bay steps out instead of in. */
function smallOut(d: Draw, r: Run, t: number, side: 1 | -1) {
  const f: P2[] = [r.at(t - side * 1.35), r.at(t - side * 1.35, 1.25), r.at(t + side * 0.95, 1.25), r.at(t + side * 0.95, J)], g: P2[] = [r.at(t + side * J, J), r.at(t)];
  balcony(d, side > 0 ? f : [...f].reverse(), side > 0 ? g : [...g].reverse(), 1);
}
function balconies(d: Draw) {
  // Moddermolenstraat
  for (const [a, z] of [[3.48, 9.59], [13.09, 18.58]]) { smallOut(d, W, a, 1); smallOut(d, W, z, -1); wide(d, W, a, z, [2]); small(d, W, a, 1, [3]); small(d, W, z, -1, [3]); }
  small(d, W, 0, -1, [2, 3]);
  const wing = edge(R1, 41);
  balcony(d, [W.at(19.7, 1.8), W.at(19.4, 3.9), R1[40], wing.at(1.4, 0.35), wing.at(1.4)], [W.at(19.7, 1.7)], 2);
  // Raamgracht
  wide(d, SW, 5.7, 11.08, [1, 2, 3]); small(d, SW, 11.08, -1, [4]);
  smallOut(d, SW, 14.43, 1); smallOut(d, SW, 20.67, -1); wide(d, SW, 14.43, 20.67, [2, 4]); small(d, SW, 14.43, 1, [3, 5]); small(d, SW, 20.67, -1, [3]);
  smallOut(d, SW, 30.23, -1); wide(d, SW, 24.14, 30.23, [2, 4]); small(d, SW, 24.14, 1, [3]); small(d, SW, 30.23, -1, [3, 5]);
  balcony(d, [SW.at(19.9, -J), SW.at(20.3, 0.5), SW.at(24.5, 0.5), SW.at(24.9, -J)], [], 5);
  wide(d, SW, 33.58, 39.16, [1, 2, 3, 4]);
  // Zwanenburgwal
  wide(d, SE, -5.6, 0, [1, 2, 3, 4]);
  smallOut(d, SE, 3.36, 1); smallOut(d, SE, 9.6, -1); wide(d, SE, 3.36, 9.6, [2, 4]); small(d, SE, 3.36, 1, [3, 5]); small(d, SE, 9.6, -1, [3, 5]);
  wide(d, SE, 12.9, 18.3, [2, 3, 4]);
  // corner of the bridge, Sint Antoniesbreestraat
  for (const k of [2, 3, 4]) {
    balcony(d, [CR.at(3.05), CR.at(3.3, 0.75), CR.at(5.0, 0.6), CR.at(6.05, -0.4)], [CR.at(5.3, -1.45), CR.at(3.95, -0.75), CR.at(3.3)], k);
    balcony(d, [E2.at(2.4), E2.at(2.5, 0.95), NE.at(0.2, 0.75), NE.at(0.3)], [NE.at(0), NE.at(-0.65, -0.9), E2.at(3.4, -0.75), E2.at(2.7)], k);
    balcony(d, [N0.at(2.5), N0.at(3.1, 0.9), N[0].at(0.5, 0.9), N[0].at(1.15)], [N[0].at(0.85), N[0].at(0.15, -0.75), N0.at(3.5, -0.75), N0.at(2.8)], k);
  }
  wide(d, E, 2, 7.9, [2, 4]); wide(d, E, 11.3, 17.2, [2, 4]);
  for (const [t, s] of [[2, 1], [7.9, -1], [11.3, 1], [17.2, -1]] as [number, 1 | -1][]) small(d, E, t, s, t === 2 || t === 17.2 ? [3, 5] : [3]);
  balcony(d, [E.at(7.2, -J), E.at(7.4, 0.25), E.at(11.8, 0.25), E.at(12, -J)], [E.at(11.2, -J), E.at(10.7, -2.4), E.at(8.5, -2.4), E.at(8, -J)], 5);
  // Zuiderkerkhof corners: a round balcony on every floor
  for (let i = 0; i < 4; i++) {
    const r = N[i], q = N[i + 1], e = i ? 4.75 : 4.4;
    for (const k of i === 1 || i === 2 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]) balcony(d, [r.at(e - 0.3), r.at(e + 0.05, 0.75), q.at(0.7, 0.75), q.at(1.2)], [q.at(0.95), q.at(0.2, -J), r.at(i ? 5.45 : 4.9, -J), r.at(e)], k);
  }
  // roof terraces: the low wing and the bridge corner
  railing(d, [W.at(19.75, 0.3), W.at(19.75, 1.6), wing.at(1.55, -0.1), wing.at(3.1, -0.1)], LEVELS[3] + 0.12, 'bronze', 0.3);
  railing(d, offset([R0[80], R0[81], R0[82], R0[83], CR.at(3.3), CR.at(3.95, -0.75)], -0.4, false), LEVELS[5] + 0.12, 'stone', 0.24);
  railing(d, offset([E2.at(3.4, -0.75), NE.at(-0.65, -0.9), NE.at(0), R0[0]], -0.4, false), LEVELS[5] + 0.12, 'stone', 0.24);
}

function column(d: Draw, p: P2, y0: number, y1: number, r = 0.2, c: Col = 'concrete') {
  const g = new T.CylinderGeometry(r, r, y1 - y0, 8, 1, true).toNonIndexed(); g.translate(p[0], (y0 + y1) / 2, p[1]); g.computeVertexNormals(); d.b.add(g, c);
  d.cap(Array.from({length: 8}, (_, i): P2 => [p[0] + Math.sin(i * Math.PI / 4) * r, p[1] + Math.cos(i * Math.PI / 4) * r]), y1, c);
}
function columns(d: Draw) {
  const L = LEVELS, out = 0.07;
  const full: [Run, number, number][] = [[W, 1.74, 4], [W, 11.34, 4], [SW, 4.2, 4], [SW, 12.75, 6], [SW, 22.4, 5], [SW, 31.85, 6], [SW, 40.3, 5], [edge(R0, 65), 2.75, 5],
    [SE, -7.1, 5], [SE, 1.5, 6], [SE, 11.1, 6], [SE, 19.4, 5], [N[0], 3.7, 5], [N[1], 3.8, 6], [N[2], 3.7, 6], [N[3], 3.75, 6], [N[4], 4.6, 5]];
  for (const [r, t, k] of full) column(d, r.at(t, out), 0, L[k] + 0.2);
  column(d, W.at(19.5, 0.1), 0, L[4] + 0.2); column(d, edge(R1, 41).at(0.2, 0.05), 0, L[2] - 0.32); column(d, edge(R1, 42).at(0.9, 0.05), 0, L[4] + 0.2);
  // the free columns that carry the wide balconies, and the ones standing in the recesses
  const free: [Run, number, number, number][] = [[W, 6.5, 2, 1.0], [W, 15.8, 2, 1.0], [SW, 8.4, 3, 1.0], [SW, 17.5, 4, 1.0], [SW, 27, 4, 1.0], [SW, 36.4, 4, 1.0], [SE, -4.1, 4, 1.0], [SE, 6.48, 4, 1.0]];
  for (const [r, t, k, o] of free) column(d, r.at(t, o), 0, L[k] - 0.32);
  column(d, E.at(4.8, 0.12), 0, L[4] - 0.32); column(d, E.at(14.4, 0.12), 0, L[4] - 0.32); column(d, SE.at(16.2, 0.45), 0, L[4] - 0.32);
  for (const [r, t, a, z] of [[SW, 8.4, 1, 5], [SW, 17.5, 2, 6], [SW, 27, 2, 6], [SW, 36.4, 1, 5], [SE, -2.8, 1, 4], [SE, 6.48, 2, 6], [SE, 15.9, 2, 5], [E, 5.2, 2, 6], [E, 14, 2, 6]] as [Run, number, number, number][]) column(d, r.at(t, -J + 0.1), L[a], L[z] + (z >= 5 ? 0.2 : 0), 0.17);
  // the round corners of the arcade and the Zuiderkerkhof balconies
  const tall: [P2, number][] = [[R0[82], 5], [CR.at(4.25, 0.3), 4], [E.at(0, 0.05), 6], [E.at(9.6, out), 5], [E2.at(0.05, 0.05), 6], [NE.at(-0.35, 0.05), 4], [R0[0], 5], [mid(R0[3], N[0].at(0)), 4]];
  for (const [p, k] of tall) column(d, p, 0, k === 4 ? L[4] - 0.32 : L[k] + 0.2, 0.21);
  for (let i = 1; i < 4; i++) column(d, mid(N[i].at(5.7, 0.3), N[i + 1].at(0, 0.3)), 0, L[i === 3 ? 4 : 5] - 0.32, 0.18);
  // blue paint on the feet of the shopping-street columns
  for (const p of [...tall.slice(3).map(t => t[0]), E.at(4.8, 0.12), E.at(14.4, 0.12)]) column(d, p, 0, 2.1, 0.26, 'copper');
}
const mid = (a: P2, c: P2): P2 => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];

/** The hanging glass screen of the arcade; `peaks`: column positions along it, the lower edge rises between them. */
function screen(d: Draw) {
  const top = LEVELS[2] - BAND, low = 2.62, high = 3.55;
  const S = [0]; for (let i = 1; i < SCREEN.length; i++) S.push(S[i - 1] + Math.hypot(SCREEN[i][0] - SCREEN[i - 1][0], SCREEN[i][1] - SCREEN[i - 1][1]));
  const e0 = S[8], cols = [0, 3.6, S[2], S[4], S[6] + 0.7, e0, e0 + 4.8, e0 + 9.6, e0 + 14.4, S[9], S[10] - 0.3, S[11], (S[13] + S[14]) / 2, S[15]];
  // the bridge corner and the two bays round the bookshop corner hang level
  const shape = ['flat', 'flat', 'flat', 'fall', 'peak', 'peak', 'peak', 'peak', 'peak', 'peak', 'peak', 'rise', 'flat'];
  const bottom = (s: number) => {
    let i = cols.findIndex((_, j) => j + 1 < cols.length && s <= cols[j + 1] + 1e-6); if (i < 0) i = cols.length - 2;
    const a = cols[i], z = cols[i + 1], u = (s - a) / (z - a), flat = 0.4;
    const up = Math.min(1, u / flat), dn = Math.min(1, (1 - u) / flat), h = high - low;
    return shape[i] === 'flat' ? high : shape[i] === 'peak' ? low + h * Math.min(up, dn) : shape[i] === 'rise' ? low + h * up : low + h * dn;
  };
  for (let e = 0; e + 1 < SCREEN.length; e++) {
    const r = new Run(SCREEN[e], SCREEN[e + 1]), f = new Face(d, r), s0 = S[e];
    const marks = [0, r.len];
    cols.forEach((c, i) => { if (i + 1 < cols.length) for (const u of [0, 0.4, 0.6]) marks.push(c + (cols[i + 1] - c) * u - s0); });
    const ts = [...new Set(marks.filter(t => t >= 0 && t <= r.len).map(t => +t.toFixed(3)))].sort((a, z) => a - z);
    for (let i = 0; i + 1 < ts.length; i++) {
      const a = ts[i], z = ts[i + 1], ya = bottom(s0 + a + 1e-4), yz = bottom(s0 + z - 1e-4); if (z - a < 0.02) continue;
      d.quad('ochre', f.v(a, ya - 0.1, -0.16), f.v(z, yz - 0.1, -0.16), f.v(z, top, -0.16), f.v(a, top, -0.16));
      // the raking white beam: front, underside, top, back
      const B = 0.17, o0 = -0.17, o1 = 0.08;
      d.quad('stone', f.v(a, ya - B, o1), f.v(z, yz - B, o1), f.v(z, yz, o1), f.v(a, ya, o1));
      d.quad('stone', f.v(a, ya - B, o0), f.v(z, yz - B, o0), f.v(z, yz - B, o1), f.v(a, ya - B, o1));
      d.quad('stone', f.v(a, ya, o1), f.v(z, yz, o1), f.v(z, yz, o0), f.v(a, ya, o0));
      d.quad('stone', f.v(z, yz - B, o0), f.v(a, ya - B, o0), f.v(a, ya, o0), f.v(z, yz, o0));
    }
    const n = Math.max(1, Math.round(r.len / 0.6)), g = r.len < 2.2 ? 2 : 4;
    for (let i = 0; i < n; i++) { // one pane between two bars, cut where the lower edge bends
      const a = r.len * i / n + (i % g ? 0 : 0.03), z = r.len * (i + 1) / n - (i % g === g - 1 || i === n - 1 ? 0.03 : 0), cutAt = ts.filter(t => t > a + 0.02 && t < z - 0.02), line = [a, ...cutAt, z], lower = line.map(t => f.v(t, bottom(s0 + t), -0.06));
      for (let j = 1; j < lower.length; j++) d.tri('glass', f.v(z, top - 0.32, -0.06), lower[j - 1], lower[j]);
      d.tri('glass', f.v(z, top - 0.32, -0.06), f.v(a, top - 0.32, -0.06), lower[0]);
    }
    f.rect('ochre', 0, r.len, top - 0.32, top, -0.05); f.rail('stone', 0, r.len, top - 0.36, top - 0.28, -0.08, 0.02);
    for (let i = 0; i <= n; i++) { const t = Math.min(r.len - 0.045, Math.max(0.045, r.len * i / n)); f.post('stone', t, 0.09, bottom(s0 + t) - 0.02, top, -0.08, 0.03); }
  }
}

/** Projecting shop sign square to the wall: a board on a bracket, the same lettering on both faces. */
function hangingSign(d: Draw, r: Run, t: number, y: number, w: number, h: number, board: Col, lines: string[], px: number, glasses = false) {
  const p = r.at(t, 0.35 + w / 2), th = 0.07;
  for (const s of [1, -1]) {
    const f: Frame = {origin: p, tangent: [r.n[0] * s, r.n[1] * s], n: [-r.n[1] * s, r.n[0] * s]};
    const g = new Run([p[0], p[1]], [p[0] + f.tangent[0], p[1] + f.tangent[1]]), k = new Face(d, g);
    k.rect(board, -w / 2, w / 2, y, y + h, th); k.d.quad(board, k.v(-w / 2, y + h, th), k.v(w / 2, y + h, th), k.v(w / 2, y + h, 0), k.v(-w / 2, y + h, 0));
    k.d.quad(board, k.v(s > 0 ? w / 2 : -w / 2, y, -th), k.v(s > 0 ? w / 2 : -w / 2, y, th), k.v(s > 0 ? w / 2 : -w / 2, y + h, th), k.v(s > 0 ? w / 2 : -w / 2, y + h, -th));
    const plate = new Front(d.b, p, [p[0] + f.tangent[0], p[1] + f.tangent[1]]), cap = 6.4 * px;
    lines.forEach((text, i) => strokeLetters(plate, text, 0, y + (glasses ? 0.12 : h - 0.12 - (i + 1) * px * 8.2) + 3.5 * px, th + 0.03, cap, 'stone', w - 0.1));
    if (glasses) for (const q of [-0.25, 0.25]) for (let i = 0; i < 12; i++) { // the optician's round spectacles
      const a = i * Math.PI / 6, z = a + Math.PI / 6, v = (an: number, rr: number) => k.v(q + Math.cos(an) * rr, y + h * 0.66 + Math.sin(an) * rr, th + 0.02);
      d.quad('stone', v(a, 0.16), v(a, 0.22), v(z, 0.22), v(z, 0.16));
    }
  }
  new Face(d, r).post('slate', t, 0.05, y + h, y + h + 0.05, 0, 0.35 + w);
}

/** Closed box on a plan outline; `open`: its last side stands against the building, whose own ground-floor wall closes it. */
function tower(d: Draw, ring: P2[], y0: number, y1: number, c: Col, open = false) {
  ring.forEach((p, i) => {
    const r = new Run(p, ring[(i + 1) % ring.length]), f = new Face(d, r);
    f.rect(c, 0, r.len, open && i === ring.length - 1 ? LEVELS[1] - BAND : y0, y1 - 0.2, 0);
    f.rail('concrete', 0, r.len, y1 - 0.2, y1, 0, 0.05);
  });
  d.cap(ring, y1, 'slate');
}
const ringOf = (r: P2[], a: number, z: number) => r.slice(a, z + 1);

export function buildPentagon(_w: number, _d: number, b: BuildingTools) {
  const d = new Draw(b);
  storeys(d); screen(d); balconies(d); columns(d);
  // stair towers in the courtyard (heights: 3DBAG)
  tower(d, ringOf(R1, 9, 14), 0, 4, 'concrete', true); tower(d, ringOf(R1, 19, 24), 0, 4, 'concrete', true);
  tower(d, ringOf(R0, 25, 30), 0, 4, 'concrete', true); tower(d, ringOf(R0, 31, 36), 0, 8.4, 'concrete', true); tower(d, ringOf(R0, 41, 46), 0, 4, 'concrete', true);
  // light brick chimneys and lift housings over the roofs (3DBAG 19.4 m block; seen from the bridge)
  const stack = (x: number, z: number, w: number, l: number, y0: number, y1: number) => {
    const u = SE.u, n = SE.n, q = (a: number, o: number): P2 => [x + u[0] * a + n[0] * o, z + u[1] * a + n[1] * o];
    tower(d, [q(-w / 2, l / 2), q(w / 2, l / 2), q(w / 2, -l / 2), q(-w / 2, -l / 2)], y0, y1, 'brick');
  };
  stack(6.3, 13.9, 1.7, 2.1, LEVELS[5], LEVELS[6] + 1.7); stack(13.2, 11, 1, 1.4, LEVELS[5], LEVELS[5] + 1.5);
  stack(-2, 21.8, 1.2, 1.6, LEVELS[5], LEVELS[5] + 1.6); stack(6, -5, 1.2, 1.8, LEVELS[6], LEVELS[6] + 1.2); stack(-26, 10.5, 1.2, 1.8, LEVELS[6], LEVELS[6] + 1.2);
  // rainwater pipes, white
  for (const [run, t] of [[SW, 1.4], [edge(R0, 65), 0.25], [edge(R0, 65), 5.3]] as [Run, number][]) new Face(d, run).post('stone', t, 0.1, 0, LEVELS[run === SW ? 4 : 5], BAND_OUT, 0.2);
  hangingSign(d, E, 7.9, 3.75, 1.05, 0.95, 'red', ['AZIJNMAN'], 0.02, true);
  hangingSign(d, NE, 1.5, 3.7, 1.15, 0.9, 'gold', ['BOEKEN', 'PANTHEON'], 0.021);
  d.flush();
}
