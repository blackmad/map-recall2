/**
 * One finished house for a whole group of sister houses (scripts/twins/README.md).
 *
 * A design is drawn once, in the metres of its straightened photo (photos.ts: 0 at the photo's foot, 0.5 m of neighbour left of the
 * front), and `base` and `left` say where the pavement and the house's own left edge lie on it. The pieces are those of
 * scripts/landmarks/amsterdam-1900/pieces.ts. `unitOf` turns it into one mesh, centred on the house as building types want it
 * (src/canalRecall/buildingTypes/runtime.ts): the front at +z, the pavement at 0.
 */
import {FLUSH} from './flush.ts';
import * as T from 'three';
import type {BuildingTools} from '../landmarks/cultural-builders';
import {archedLight, archPoints, archRing, dormer, downpipe, hoistBeam, mansard, Pen, railing, rect, sashWindow, type Col, type Look, type Pt} from '../landmarks/amsterdam-1900/pieces';
import {stripes, cornice, course, type Piece} from '../landmarks/amsterdam-1870-row';
import {MeshBuilder, type Slot, type V3} from '../../src/canalRecall/buildingTypes/mesh.ts';

export type {Col, Pt, Look};
export const WALL: Col = 'brick', ARCH: Col = 'greyBrick', WHITE: Col = 'ochre', PUI: Col = 'white', FRAME: Col = 'frame', IRON: Col = 'dark', LEAF: Col = 'bronze', SILL: Col = 'stone', PLINTH: Col = 'concrete', SLATE: Col = 'slate', FLAT: Col = 'copper', SASH: Col = 'green', CURTAIN: Col = 'canopyGlass';
const SLOTS: Partial<Record<Col, Slot>> = {brick: 'brick', greyBrick: 'brick', red: 'brick', gold: 'brick', blue: 'brick', ochre: 'paint', white: 'paint', concrete: 'paint', dark: 'paint', green: 'paint', frame: 'frame', bronze: 'door', stone: 'stone', slate: 'slate', copper: 'bitumen', pink: 'paint', canopyGlass: 'paint', glass: 'glass'};
const TINTS: Partial<Record<Col, string>> = {brick: '#7d5548', greyBrick: '#654a42', red: '#85543f', gold: '#b39c70', blue: '#454c4c', ochre: '#dfdbcd', white: '#d5cfbf', concrete: '#6d7478', dark: '#1f2422', green: '#2b2f2e', frame: '#e2dfd4', bronze: '#33302d', stone: '#a5a49c', slate: '#53565a', copper: '#5d5d5e', pink: '#8f8b80', canopyGlass: '#aab0ae', glass: '#46545c'};

/** From, to, foot, top. */
export type Box = [number, number, number, number];
/** How a window is finished: its head and the marks round it. */
export interface Win {rise?: number; /** thickness of the arch */ th?: number; /** a white keystone */ key?: boolean; /** white blocks at both ends of the arch */ blocks?: boolean; /** one post below the transom */ post?: boolean; /** brick between the frame and the arch */ gap?: number; fill?: Col; /** a dark sash in the light frame */ dark?: boolean; /** a low rail before it */ rail?: boolean; /** no arch, a flat brick course */ flat?: boolean; bare?: boolean}
export interface Design {
  id: string; /** where it was first drawn from */ from: string;
  /** width of the house, and its left edge and the pavement on the photo */
  W: number; left?: number; base?: number; /** the roof edge on the photo */ e: number; /** how far the house runs back */ deep?: number; /** roof: how much it rises and leans */ roof?: Pt;
  /** house fronts side by side in one building, where its width doesn't tell */ fronts?: number;
  tints?: Partial<Record<Col, string>>; /** another material behind a colour, such as tiles for `slate` */ slots?: Partial<Record<Col, Slot>>;
  draw: (h: House) => void;
  /** the pavement storey, by name; a house picks one */
  grounds: Record<string, (h: House) => void>;
  /** a house on a corner, by its outline: [x, z] from the front's left end, to its right end, and round the back (z below 0). `draw` holds the
   *  other street walls by edge number (the front is 0), each drawn from its own left end at 0 with the heights of the front; an edge without one is plain */ outline?: {ring: Pt[]; draw: Record<number, (h: House) => void>; /** walls of `draw` that are blank in the photo too */ plain?: number[]};
}
/** What one house paints otherwise than its design: wall, ironwork, front doors. */
export type Paint = Pick<Twin, 'tint' | 'iron' | 'leaf'>;
/** One house that takes a design. */
export interface Twin {/** a corner house whose front is another wall than the one picked: its length in the register */ front?: number; /** the wall goes on past the one the register gives, by so many metres at the viewer's left and right */ grow?: [number, number]; pand: string; no?: string; ground?: string; mirror?: boolean; /** pieces the tiles cut from this pand (`tower:` ids, in full) that the model stands in for too: check:osm-under-models names them */ hides?: string[]; /** another wall colour on this house */ tint?: string; /** the colour its balcony rails and other ironwork are painted */ iron?: string; /** the colour of its front doors */ leaf?: string}

export class House {
  readonly p: Pen;
  readonly k: Look = {wall: WALL, arch: ARCH, frame: FRAME, sash: FRAME, sill: SILL, iron: IRON, trim: WHITE, roof: SLATE, glass: 'glass'};
  readonly holes: Pt[][] = [];
  /** its front doors and porches, [from, to, foot, top]: a course stops beside them, and frontFaults.ts measures them */
  readonly entrances: [number, number, number, number][] = [];
  /** the wall from the pavement up, in strips of one material: [top, colour] */
  zones: [number, Col][] = [];
  /** a wall in two bricks beside each other: from here to the right edge it is this colour (a list for more than two, from left to right) */
  second?: [number, Col] | [number, Col][];
  /** where a porch runs on into the house next door */
  shared: {x: number; y0: number; y1: number; depth: number}[] = [];
  constructor(b: BuildingTools, readonly l: number, readonly r: number, readonly e: number) { this.p = new Pen(b, {a: [0, 0], b: [1, 0]}); }
  get W() { return this.r - this.l; }
  /** Windows of one size at these middles. */
  win(ts: number[], w: number, sill: number, head: number, o: Win = {}) {
    const {p} = this, k = o.dark ? {...this.k, sash: SASH} : this.k, rise = o.flat || o.bare ? 0 : o.rise ?? 0.2;
    for (const t of ts) {
      const top = head + (rise ? (o.gap ?? 0.04) + rise : 0), a = t - w / 2, z = t + w / 2, th = o.th ?? 0.26;
      sashWindow(p, this.holes, k, {t, w, sill, head, rise, gap: o.gap, fill: o.fill, ring: {th}});
      if (o.flat) p.face(rect(a - 0.06, z + 0.06, head + 0.03, head + 0.27), [], 0.014, ARCH);
      if (o.post) p.box(t - 0.025, t + 0.025, sill + 0.1, head - (head - sill) * 0.315 - 0.05, -0.2, -0.16, k.sash);
      if (o.key) p.slab([[t - 0.09, top - 0.02], [t + 0.09, top - 0.02], [t + 0.15, top + th + 0.16], [t - 0.15, top + th + 0.16]], 0, 0.07, WHITE);
      if (o.blocks) for (const s of [-1, 1]) { const x = t + s * w / 2, q: Pt[] = [[x - s * 0.08, head + 0.02], [x + s * 0.13, head - 0.08], [x + s * 0.24, head + 0.36], [x + s * 0.04, head + 0.42]]; p.slab(s > 0 ? q : q.reverse(), 0, FLUSH, WHITE); }
      if (o.rail) this.rail(t, w, sill);
      this.curtains(t, w, sill, head);
    }
  }
  /** Curtains against the glass, another way from window to window: drawn aside, half drawn, or none. */
  private curtains(t: number, w: number, sill: number, head: number, o = -0.208) {
    const kind = Math.abs(Math.round(t * 7 + sill * 3)) % 5, a = t - w / 2 + 0.13, z = t + w / 2 - 0.13, y0 = sill + 0.14, y1 = head - 0.13, d = (z - a) * (kind === 1 ? 0.42 : 0.2);
    if (kind > 2) return;
    if (kind < 2) { this.p.face(rect(a, a + d, y0, y1), [], o, CURTAIN); this.p.face(rect(z - (kind === 1 ? d / 2 : d), z, y0, y1), [], o, CURTAIN); }
    else this.p.face(rect(a, z, y1 - (y1 - y0) * 0.24, y1), [], o, CURTAIN);
  }
  /** The thin bar before a window's foot. */
  rail(t: number, w: number, sill: number) { for (const y of [0.12, 0.27]) this.p.box(t - w / 2, t + w / 2, sill + y, sill + y + 0.035, -0.06, -0.02, IRON); }
  /** A low iron balcony before a door. */
  juliet(t: number, w: number, y: number, h = 0.95) { this.p.box(t - w / 2, t + w / 2, y - 0.1, y, 0, 0.3, SILL); railing(this.p, this.k, t - w / 2, t + w / 2, y, h, 0.28, 0.13); }
  /** A front door; `light` the pane over it, `arch` a round head to it. */
  door(t0: number, t1: number, foot: number, top: number, o: {light?: number; arch?: boolean; leaf?: Col; frame?: Col; panes?: boolean} = {}) {
    const {p} = this, leaf = o.leaf ?? LEAF, fr = o.frame ?? FRAME, w = t1 - t0, t = (t0 + t1) / 2, spring = top - w * 0.42, head = o.light ? top - o.light : top - 0.06;
    this.entrances.push([t0, t1, foot, top]);
    this.holes.push(o.arch ? [[t0, foot], [t1, foot], ...archPoints(t, w, spring, top).reverse()] : rect(t0, t1, foot, top));
    p.face(rect(t0, t1, foot, top), [], -0.22, fr);
    p.slab(rect(t0 + 0.05, t1 - 0.05, foot + 0.03, head - 0.03), -0.22, -0.17, leaf, o.panes ? [rect(t0 + 0.2, t1 - 0.2, foot + (head - foot) * 0.5, head - 0.18)] : [], {rim: false});
    if (o.panes) p.face(rect(t0 + 0.18, t1 - 0.18, foot + (head - foot) * 0.48, head - 0.16), [], -0.205, 'glass');
    else for (const [u, v] of [[0.1, 0.42], [0.5, 0.9]] as Pt[]) p.box(t0 + 0.2, t1 - 0.2, foot + (head - foot) * u, foot + (head - foot) * v, -0.17, -0.15, leaf);
    if (o.light) p.face(o.arch ? [[t0 + 0.06, head + 0.04], [t1 - 0.06, head + 0.04], ...archPoints(t, w - 0.12, spring, top - 0.05).reverse()] : rect(t0 + 0.06, t1 - 0.06, head + 0.04, top - 0.06), [], -0.2, 'glass');
    p.box(t0, t1, foot - 0.14, foot, -0.24, 0.12, SILL);
  }
  /** A dark recess with a stair up to a door. */
  porch(t0: number, t1: number, foot: number, top: number, floor: number, o: {arch?: boolean; col?: Col; leaf?: Col; /** the stone of its stairs */ step?: Col; half?: boolean} = {}) {
    const {p} = this, w = t1 - t0, t = (t0 + t1) / 2, B = 1.5, ring: Pt[] = o.arch ? [[t0, foot], [t1, foot], ...archPoints(t, w, top - w / 2 + 0.02, top).reverse()] : rect(t0, t1, foot, top);
    this.entrances.push([t0, t1, foot, top]);
    this.holes.push(ring); if (o.half) this.share(ring, B);
    this.cheeks(ring, 0.2, B, o.col ?? WALL);
    p.face(rect(t0, t1, floor, top), [], -B, o.leaf ?? LEAF); p.face(rect(t0 + 0.1, t1 - 0.1, floor + 2.15, Math.min(top - 0.1, floor + 2.7)), [], -B + 0.02, 'glass');
    const n = Math.max(1, Math.round((floor - foot) / 0.19));
    for (let i = 0; i < n; i++) p.box(t0, t1, foot, foot + (floor - foot) * (i + 1) / n, -B, 0.05 - (B - 0.3) * i / n, o.step ?? SILL);
  }
  /** A shop window or any other pane in a timber front: `cols` lights under a row of upper lights from `bar` up. */
  pane(t0: number, t1: number, y0: number, y1: number, o: {cols?: number; bar?: number; tops?: number; frame?: Col; arch?: number} = {}) {
    const {p} = this, fr = o.frame ?? WHITE, t = (t0 + t1) / 2, ring: Pt[] = o.arch ? [[t0, y0], [t1, y0], ...archPoints(t, t1 - t0, y1 - o.arch, y1).reverse()] : rect(t0, t1, y0, y1), bar = o.bar ?? y1, f = 0.07;
    this.holes.push(ring);
    p.face(ring, [], -0.2, 'glass');
    p.box(t0, t1, y0 - 0.09, y0, -0.1, 0.08, fr);
    for (const x of [t0, t1 - f]) p.box(x, x + f, y0, o.arch ? y1 - o.arch : y1, -0.19, -0.09, fr);
    if (!o.arch) p.box(t0, t1, y1 - f, y1, -0.19, -0.09, fr);
    if (o.bar) p.box(t0, t1, bar - f / 2, bar + f / 2, -0.19, -0.08, fr);
    for (const [n, a, z] of [[o.cols ?? 1, y0, bar], [o.tops ?? 1, bar, y1 - (o.arch ? o.arch * 0.35 : 0)]]) for (let i = 1; i < n; i++) { const x = t0 + (t1 - t0) * i / n; p.box(x - 0.03, x + 0.03, a, z, -0.19, -0.1, fr); }
  }
  /** A white timber window of the 1920s, nearly flush: uprights at `posts`, a bar at `bar`, and `small` lights over it in every part. */
  casement(t0: number, t1: number, y0: number, y1: number, o: {posts?: number[]; bar?: number; /** uprights that stop at the bar */ low?: number[]; small?: number; frame?: Col; sill?: Col; f?: number} = {}) {
    const {p} = this, fr = o.frame ?? FRAME, f = o.f ?? 0.09, D = -0.06, B = -0.16, cuts = [t0, ...(o.posts ?? []), t1], top = o.bar ?? y1;
    this.holes.push(rect(t0, t1, y0, y1));
    p.face(rect(t0, t1, y0, y1), [], B, 'glass');
    const lights: Pt[][] = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i] + (i ? f / 2 : f), z = cuts[i + 1] - (i + 2 < cuts.length ? f / 2 : f), low = [a - f / 2, ...(o.low ?? []).filter(t => t > a && t < z), z + f / 2];
      for (let k = 0; k + 1 < low.length; k++) lights.push(rect(low[k] + f / 2, low[k + 1] - f / 2, y0 + f, o.bar ? top - f / 2 : y1 - f));
      if (o.bar) { lights.push(rect(a, z, top + f / 2, y1 - f)); for (let k = 1; k < (o.small ?? 1); k++) { const t = a + (z - a) * k / o.small!; p.box(t - 0.018, t + 0.018, top, y1 - f, B, D - 0.03, fr); } }
    }
    p.slab(rect(t0, t1, y0, y1), B, D, fr, lights, {rim: false});
    p.box(t0 - 0.05, t1 + 0.05, y0 - 0.09, y0, -0.1, 0.06, o.sill ?? SILL);
    this.curtains((t0 + t1) / 2, t1 - t0, y0, o.bar ?? y1, B + 0.01);
  }
  /** A bay on canted sides: its plan as [along, out] from left to right, white boards below each window. */
  bay(plan: Pt[], floors: {sill: number; head: number; bar?: number}[], o: {foot: number; top: number; boards?: Col; wall?: Col; between?: Col; /** below its first window; else its boards */ apron?: Col; posts?: number}) {
    const {p} = this, boards = o.boards ?? FRAME;
    const strip = (y0: number, y1: number, c: Col, d = 0) => { for (let i = 0; i + 1 < plan.length; i++) p.quad([plan[i][0], y0, plan[i][1] - d], [plan[i + 1][0], y0, plan[i + 1][1] - d], [plan[i + 1][0], y1, plan[i + 1][1] - d], [plan[i][0], y1, plan[i][1] - d], c); };
    const cap = (y: number, up: boolean, c: Col, d = 0) => { for (let i = 1; i + 1 < plan.length; i++) { const q = [plan[0], plan[i], plan[i + 1]].map(([t, u]): [number, number, number] => [t, y, u + d]); p.tris(up ? q : [q[0], q[2], q[1]], c); } };
    let y = o.foot;
    for (const v of floors) {
      if (v.sill - y > 0.02) strip(y, v.sill, y === o.foot ? o.apron ?? boards : o.between ?? o.wall ?? boards);
      strip(v.sill, v.head, 'glass', 0.05);
      for (let i = 0; i + 1 < plan.length; i++) {
        const [a, b] = [plan[i], plan[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = l > 1.4 ? o.posts ?? 3 : 1, at = (u: number): Pt => [a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l];
        const bar = (u0: number, u1: number, y0: number, y1: number) => { const [q, r] = [at(u0), at(u1)]; p.quad([q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y1, q[1]], boards); };
        for (let k = 0; k <= n; k++) bar(Math.max(0, l * k / n - 0.06), Math.min(l, l * k / n + 0.06), v.sill, v.head);
        for (const h of [v.sill, v.head - 0.1, ...(v.bar ? [v.bar] : [])]) bar(0, l, h, h + 0.1);
      }
      y = v.head;
    }
    strip(y, o.top, o.wall ?? boards); cap(o.top, true, FLAT); cap(o.foot, false, boards);
  }
  /** An opening's sides, facing into it (building types draw one side of a triangle only). */
  private cheeks(ring: Pt[], from: number, to: number, c: Col, /** heights where the opening runs on into the next strip of wall */ cut?: number[]) {
    const turn = ring.reduce((v, q, i) => { const n = ring[(i + 1) % ring.length]; return v + q[0] * n[1] - n[0] * q[1]; }, 0) > 0;
    ring.forEach((u, i) => { const v = ring[(i + 1) % ring.length], [q, n] = turn ? [v, u] : [u, v]; if (Math.hypot(q[0] - n[0], q[1] - n[1]) > 1e-3 && !this.shared.some(w => Math.abs(q[0] - w.x) < 0.02 && Math.abs(n[0] - w.x) < 0.02) && !(cut && [q, n].every(w => cut.includes(w[1])))) this.p.quad([q[0], q[1], -from], [q[0], q[1], -to], [n[0], n[1], -to], [n[0], n[1], -from], c); });
  }
  /** Half a porch: the house next door has the other half, so the party wall is open there. */
  private share(ring: Pt[], depth: number) { const right = ring.some(q => q[0] > this.r - 0.02), e = right ? this.r : this.l, ys = ring.filter(q => Math.abs(q[0] - e) < 0.02).map(q => q[1]); this.shared.push({x: e, y0: Math.min(...ys), y1: Math.max(...ys), depth}); }
  /** A deep hole with a back wall, such as an open balcony. */
  recess(ring: Pt[], depth: number, c: Col, half = false) { this.holes.push(ring); if (half) this.share(ring, depth); this.cheeks(ring, 0.2, depth, c); this.p.face(ring, [], -depth, c); }
  /** Something the design cuts and fills itself. */
  hole(ring: Pt[]) { this.holes.push(ring); }
  box(t0: number, t1: number, y0: number, y1: number, out: number, c: Col = WHITE, from = 0) { this.p.box(t0, t1, y0, y1, from, out, c); }
  /** A course over the whole width, but for the doors and porches drawn before it. */
  course(y: number, h = 0.16, out = 0.05, c: Col = WHITE) { let a = this.l; for (const [q, n] of [...this.entrances.filter(([, , foot, top]) => y > foot + 0.05 && y + h < top - 0.05), [this.r, Infinity]].sort((u, v) => u[0] - v[0])) { if (q - a > 0.02) this.box(a, q, y, y + h, out, c); a = Math.max(a, n); } }
  /** Courses that stop at the windows, and at every door, porch and other opening drawn before them. */
  stripes(ts: number[], w: number, ys: number[], h = 0.16, c: Col = WHITE) {
    const clear = (y: number): Pt[] => this.holes.filter(q => q.some(v => v[1] > y + 0.01) && q.some(v => v[1] < y + h - 0.01)).map(q => q.map(v => v[0])).map((t): Pt => [Math.min(...t), Math.max(...t)]).filter(([q, r]) => !ts.some(t => t > q - 0.05 && t < r + 0.05));
    for (const y of ys) { let a = this.l; for (const [q, n] of [...ts.map((t): Pt => [t - w / 2, t + w / 2]), ...clear(y), [Infinity, Infinity] as Pt].sort((u, v) => u[0] - v[0])) { const z = Math.min(this.r, q); if (z - a > 0.08) this.box(a, z, y, y + h, 0.035, c); a = Math.max(a, n); } }
  }
  /** The wooden cornice: its board from `foot` up to the roof edge, blocks under the gutter at these places. */
  cornice(foot: number, o: {blocks?: number[]; every?: number; out?: number; l?: number; r?: number; e?: number; dentils?: number} = {}) {
    const {p} = this, e = o.e ?? this.e, l = o.l ?? this.l, r = o.r ?? this.r, out = o.out ?? 0.5, h = e - foot;
    p.box(l, r, foot, e - 0.22, 0, 0.07, WHITE); p.box(l, r, foot, foot + 0.12, 0, 0.14, WHITE);
    p.run([[0.05, e - 0.3], [out * 0.7, e - 0.26], [out * 0.95, e - 0.08], [out, e], [0, e]], l, r, WHITE);
    const n = o.every ? Math.max(2, Math.round((r - l) / o.every)) : 0, at = o.blocks ?? Array.from({length: n}, (_, i) => l + (r - l) * (i + 0.5) / n);
    for (const t of at) p.run([[0.05, foot + 0.12], [0.16, foot + 0.12], [0.2, foot + 0.12 + h * 0.3], [out * 0.62, e - 0.28], [0.05, e - 0.28]], t - 0.08, t + 0.08, WHITE);
    if (o.dentils) for (let i = 0, m = Math.round((r - l) / o.dentils); i < m; i++) { const t = l + (r - l) * (i + 0.5) / m; p.box(t - 0.04, t + 0.04, e - 0.42, e - 0.3, 0.05, 0.16, WHITE); }
  }
  /** The white hoist dormer over the cornice, under a pointed or a round roof. */
  dormer(t: number, w: number, y1: number, o: {round?: boolean; wings?: number; out?: number} = {}) {
    const {p} = this, y0 = this.e, a = t - w / 2, z = t + w / 2, f = 0.12, back = -2.6, o0 = o.out ?? 0.06, c = w * 0.17;
    p.slab(rect(a, z, y0, y1), f - 0.1, f, WHITE, [rect(a + c, z - c, y0 + 0.12, y1 - 0.12)]);
    p.face(rect(a + c - 0.02, z - c + 0.02, y0 + 0.1, y1 - 0.1), [], f - 0.08, 'glass'); p.box(t - 0.04, t + 0.04, y0 + 0.1, y1 - 0.1, f - 0.07, f - 0.01, FRAME);
    p.quad([a, y0, back], [a, y0, f], [a, y1, f], [a, y1, back], WHITE); p.quad([z, y0, f], [z, y0, back], [z, y1, back], [z, y1, f], WHITE);
    const v = 0.22, rise = o.round ? w * 0.42 : w * 0.3, top: Pt[] = o.round ? archPoints(t, w + 0.1, y1 + 0.2, y1 + 0.2 + rise) : [[a - v, y1 + 0.16], [t, y1 + 0.16 + rise], [z + v, y1 + 0.16]];
    p.box(a - v, z + v, y1, y1 + 0.2, back, f + 0.3 + o0, WHITE);
    p.slab([...top].reverse(), f, f + 0.22 + o0, WHITE);
    for (let i = 0; i + 1 < top.length; i++) p.quad([top[i][0], top[i][1], f + 0.24 + o0], [top[i + 1][0], top[i + 1][1], f + 0.24 + o0], [top[i + 1][0], top[i + 1][1], back], [top[i][0], top[i][1], back], SLATE);
    hoistBeam(p, this.k, t, y1 + 0.16 + rise * 0.35);
  }
  pipe(t: number) { downpipe(this.p, {...this.k, sill: 'pink'}, t, 0.6, this.e - 0.4); }
  arch(t: number, w: number, spring: number, crown: number, c: Col = ARCH, th = 0.2) { archRing(this.p, {t, w, sill: spring - 1, spring, crown}, c, {th}); }
  /** The wall itself, last of all: its strips, each with its own openings. */
  wall() {
    let y = -1;
    const more = (!this.second ? [] : typeof this.second[0] === 'number' ? [this.second] : this.second) as [number, Col][];
    const parts = [[this.l, WALL] as [number, Col], ...more].map(([l, c], i): [number, number, Col] => [l, more[i]?.[0] ?? this.r, c]);
    for (const [top, zone] of [...this.zones, [this.e, WALL] as [number, Col]]) {
      if (top - y < 0.01) continue;
      for (const [l, r, own] of parts) {
        const c = zone === WALL ? own : zone;
        // an opening may run through two strips (a porch from the pavement up): each strip gets its own part of it
        const mine = this.holes.filter(h => Math.max(...h.map(q => q[1])) > y + 0.01 && Math.min(...h.map(q => q[1])) < top - 0.01 && (parts.length < 2 || (h[0][0] > l && h[0][0] < r))).map(h => h.map(([t, v]): Pt => [t, Math.max(y + 0.0004, Math.min(top - 0.0004, v))]));
        this.p.face(rect(l, r, y, top), mine, 0, c);
        for (const h of mine) this.cheeks(h, 0, 0.24, c, [y + 0.0004, top - 0.0004]);
      }
      y = top;
    }
  }
  piece(f: Piece) { f(this.p, this.r); }
}
export {archedLight, archPoints, dormer, stripes, cornice, course, rect};

/** `blue` is a brick for dark bands until a design tints it blue: then it is painted wood, and bricks would show on a door frame. Blue brick says so in `slots`. */
const bluish = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return b > r * 1.12 && b >= g; };

/** The design as one mesh: the front at +z, its middle at x 0, the pavement at y 0. */
export function unitOf(d: Design, ground: string, mirror = false, {tint, iron, leaf}: Paint = {}): {mesh: MeshBuilder; nominal: {L0: number; W0: number; E0: number}; /** the side where its porch runs on into the house next door: 1 is right, seen from the street */ half?: 1 | -1; /** for frontFaults.ts: every opening and every front door as [from, to, foot, top], from its middle and the pavement */ openings: Box[]; entrances: Box[]} {
  const D = d.deep ?? 11, l = d.left ?? 0, r = l + d.W, base = d.base ?? 0, mesh = new MeshBuilder(), v = new T.Vector3(), s = mirror ? -1 : 1;
  const colour = (c: Col) => (c === WALL && tint) || (c === IRON && iron) || (c === LEAF && leaf) || d.tints?.[c] || TINTS[c];
  const add = (g0: T.BufferGeometry, c: Col) => {
    const g = g0.index ? g0.toNonIndexed() : g0, at = g.getAttribute('position'), hex = colour(c), slot = d.slots?.[c] ?? (c === 'blue' && hex && bluish(hex) ? 'paint' : SLOTS[c]);
    if (!slot || !hex) throw new Error(`${d.id}: no material for ${c}`);
    const pt = (i: number): V3 => { v.fromBufferAttribute(at, i); return [s * (v.x - (l + r) / 2), v.y - base, v.z + D / 2]; };
    for (let i = 0; i < at.count; i += 3) { const [a, b, q] = [pt(i), pt(i + 1), pt(i + 2)]; if (mirror) mesh.tri({slot, tint: hex, measured: true}, a, q, b); else mesh.tri({slot, tint: hex, measured: true}, a, b, q); }
  };
  const tools = {add} as unknown as BuildingTools, h = new House(tools, l, r, d.e), draw = d.grounds[ground];
  if (!draw) throw new Error(`${d.id}: no ground storey ${ground}`);
  d.draw(h); draw(h); h.wall();
  if (d.outline) { // the same pen, turned to each street wall
    const {ring} = d.outline;
    for (const [n, draw] of Object.entries(d.outline.draw)) {
      const [a, b] = [ring[+n], ring[(+n + 1) % ring.length]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, w] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const turn = new T.Matrix4().set(u, 0, -w, a[0], 0, 1, 0, 0, w, 0, u, a[1], 0, 0, 0, 1);
      const wall = new House({add: (g: T.BufferGeometry, c: Col) => add(g.clone().applyMatrix4(turn), c)} as unknown as BuildingTools, 0, len, d.e); draw(wall); wall.wall();
    }
  }
  // the sides, the back and the flat roof behind the slope
  const [up, lean] = d.roof ?? [0.5, 1.8], top = d.e + up, foot = base - 1.3;
  const q = (a: V3, b: V3, c: V3, e: V3, m: Col) => h.p.quad(a, b, c, e, m);
  if (d.outline) { // plain walls on the other edges, and a roof that rises behind every gutter
    const {ring, draw} = d.outline, N = ring.length, mid = ring.reduce((m, p): Pt => [m[0] + p[0] / N, m[1] + p[1] / N], [0, 0] as Pt), street = (i: number) => !i || !!draw[i];
    // a slope only behind a street wall; a party wall or the back runs up to the flat roof, so it closes against the house next door
    const line = (i: number): [Pt, Pt] => { const a = ring[i], b = ring[(i + 1) % N], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], o = street(i) ? lean : 0; return [[a[0] + u[1] * o, a[1] - u[0] * o], u]; };
    const up = ring.map((_, i): Pt => { const [p, u] = line((i + N - 1) % N), [r, v] = line(i), x = u[0] * v[1] - u[1] * v[0]; if (Math.abs(x) < 0.05) return r; const t = ((r[0] - p[0]) * v[1] - (r[1] - p[1]) * v[0]) / x; return [p[0] + u[0] * t, p[1] + u[1] * t]; });
    ring.forEach((a, i) => { const j = (i + 1) % N, b = ring[j]; if (i && !draw[i]) q([a[0], foot, a[1]], [b[0], foot, b[1]], [b[0], d.e, b[1]], [a[0], d.e, a[1]], WALL); q([a[0], d.e, a[1]], [b[0], d.e, b[1]], [up[j][0], top, up[j][1]], [up[i][0], top, up[i][1]], street(i) ? h.k.roof : WALL); h.p.tris([[up[i][0], top, up[i][1]], [up[j][0], top, up[j][1]], [mid[0], top, mid[1]]], FLAT); });
  } else {
  mansard(h.p, h.k, {eaves: d.e, roof: top, lean}, [[l, r]]);
  q([r, foot, -D], [l, foot, -D], [l, top, -D], [r, top, -D], WALL);
  for (const x of [l, r]) {
    const w = h.shared.find(v => v.x === x), fan = (o: V3[]) => { for (let i = 1; i + 1 < o.length; i++) h.p.tris(x === l ? [o[0], o[i], o[i + 1]] : [o[0], o[i + 1], o[i]], WALL); };
    fan([[x, w ? w.y1 : foot, -D], [x, w ? w.y1 : foot, 0], [x, d.e, 0], [x, top, -lean], [x, top, -D]]);
    // a storey in another colour turns the corner: two houses never stand quite level, and the next one's brick side showed as a red line beside white plaster
    let y0 = foot; for (const [y1, c] of h.zones) { const e = x + (x === l ? -0.004 : 0.004), [n, f] = x === l ? [-0.3, 0] : [0, -0.3]; if (c !== WALL && y1 > y0 && !w) q([e, y0, n], [e, y0, f], [e, y1, f], [e, y1, n], c); y0 = y1; }
    if (w) { fan([[x, foot, -D], [x, foot, 0], [x, w.y0, 0], [x, w.y0, -D]]); fan([[x, w.y0, -D], [x, w.y0, -w.depth], [x, w.y1, -w.depth], [x, w.y1, -D]]); }
  }
  q([l, top, -lean], [r, top, -lean], [r, top, -D], [l, top, -D], FLAT);
  }
  const flip = ([a, z, y0, y1]: Box): Box => { const [q, n] = [s * (a - (l + r) / 2), s * (z - (l + r) / 2)]; return [Math.min(q, n), Math.max(q, n), y0 - base, y1 - base]; }, round = (h: Pt[]): Box => { const t = h.map(v => v[0]), y = h.map(v => v[1]); return [Math.min(...t), Math.max(...t), Math.min(...y), Math.max(...y)]; };
  return {mesh, openings: h.holes.map(q => flip(round(q))), entrances: h.entrances.map(flip), nominal: {L0: d.W, W0: D, E0: +(d.e - base).toFixed(2)}, ...(h.shared.length ? {half: ((h.shared[0].x === r) !== mirror ? 1 : -1) as 1 | -1} : {})};
}
