/**
 * Housing blocks drawn from their BAG outline: every edge of the outline is a wall with its own list of windows, balconies, stairs and
 * doors, and a stretch of a wall can stand back between two heights (a roof terrace, a deep balcony, a recessed stair).
 *
 * Written for the Spaarndammerbuurt blocks of 1984 to 1991, where fifty buildings share five designs. A wall is a list of
 * [left, right, floors, kind] in metres read off the photo sheet; `o` and `k` turn those into metres along the wall.
 * Ring order and edge numbers are those of the outline: seen from outside, each edge runs left to right.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, pipe, slab, type Col, type FR, type P2} from './modern-front-kit';
import {frontFrame, span, tier, type Light} from './plain-front-kit';

export type Range = [number, number];
/**
 * What stands in a wall. Windows: `b` wide (three lights), `p` pair, `n` narrow, `f` glass doors behind a balcony. `S` stair glass over all
 * floors, `C` glass corner over the upper floors, `D` entrance in the door colour, `V` second door colour, `G` grey store door, `K` dark
 * recess or passage, `X` shop glass (`Xd` in the door colour), `L` sunken balcony (`Lp` with closed panels, `L-` without its own slab and rail), `T` open terrace window, `W` closed panel, `P` wide window with a panel under it, `h` high strip light, `s` small square, `M` stair window half a floor up. `E` white glazed bay
 * before the wall, one box over its floors. Balconies in front of the wall: `B`
 * square with closed panels, `R` round corners, `Q` cut corners (`<` or `>` cuts one side), `I` bar rail, `O` round corners and bar rail; with `-` it hangs
 * inside a notch 2.6 m deep.
 */
export type Item = [number, number, string, string];
export type Wall = {o?: number; k?: number; mid?: number; items: Item[]; pipes?: number[]};
/** Edge `e` stands back `d` metres over t0..t1 (metres along the wall), between heights y0 and y1. */
export type Notch = {e: number; t: Range; d: number; y: Range};
export type Look = {
  rows: Range[]; band: number; H: number; upper: Col; lower: Col; rail: Col; stairFrame: Col; door: Col; door2: Col;
  /** level of floor 1, where the change of brick is not */ first?: number;
  /** depth of the balconies, and the top of the stair glass and glass corners */ deep?: number; stair?: Range; /** false: no pale line over the ground floor */ line?: boolean; /** pale lintels over the windows */ lintel?: boolean; /** wide windows are one broad pane between two side lights this wide */ sideLight?: number; /** entrances `D` are glass in a frame of the door colour */ glassDoor?: boolean;
  /** flat roof standing out over the walls: how far, how thick */ eave?: Range; /** pale lines round the walls: lowest, step, number */ lines?: [number, number, number];
};
export type Block = {name?: string; ring: P2[]; walls: Record<number, Wall>; notches?: Notch[]; H?: number; /** edges against a neighbour: no windows */ party?: number[]; /** the block starts here instead of below the ground (over a passage) */ y0?: number; base?: Col};

const CELLAR = -9;
type Piece = {p: P2; e: number; from: number};
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]], len = (a: P2) => Math.hypot(a[0], a[1]);
const cross = (a: P2, b: P2) => a[0] * b[1] - a[1] * b[0];
/** Where the line through p along d meets the line through q along s. */
const meet = (p: P2, d: P2, q: P2, s: P2): P2 => { const t = cross(sub(q, p), s) / cross(d, s); return [p[0] + d[0] * t, p[1] + d[1] * t]; };

/** The outline with one notch cut in; pieces keep the number of their edge and how far along it they start. */
export function cutNotch(ps: Piece[], ring: P2[], n: Notch): Piece[] {
  let i = -1; ps.forEach((q, j) => { if (q.e === n.e && q.from <= Math.max(0, n.t[0]) + 0.05) i = j; }); if (i < 0) return ps;
  const N = ps.length, a = ring[n.e], c = ring[(n.e + 1) % ring.length], L = len(sub(c, a)), u: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], inn: P2 = [-u[1], u[0]];
  const at = (t: number, v = 0): P2 => [a[0] + u[0] * t + inn[0] * v, a[1] + u[1] * t + inn[1] * v], end = ps[(i + 1) % N], out = ps.map(q => ({...q}));
  const t0 = Math.max(0, n.t[0]), t1 = Math.min(L, n.t[1]), add: Piece[] = [];
  if (t0 > 0.05) add.push({p: at(ps[i].from), e: n.e, from: ps[i].from}, {p: at(t0), e: -1, from: 0}, {p: at(t0, n.d), e: n.e, from: t0});
  else { const pr = ps[(i - 1 + N) % N], dir = sub(ps[i].p, pr.p), m = meet(pr.p, dir, at(0, n.d), u); add.push({p: m, e: n.e, from: (m[0] - a[0]) * u[0] + (m[1] - a[1]) * u[1]}); }
  if (t1 < L - 0.05) add.push({p: at(t1, n.d), e: -1, from: 0}, {p: at(t1), e: n.e, from: t1});
  else { const nx = ps[(i + 2) % N], m = meet(end.p, sub(nx.p, end.p), at(0, n.d), u), j = (i + 1) % N; out[j] = {...out[j], p: m, from: out[j].from + len(sub(m, end.p))}; }
  out.splice(i, 1, ...add); return out;
}

/** A wall of an outline as a frame: `at(t, v)` is t metres along edge `e` and v metres into the building. */
export function edgeFrame(ring: P2[], e: number) {
  const a = ring[e], c = ring[(e + 1) % ring.length], L = len(sub(c, a)), u: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], {G} = frontFrame([0, 0], [1, 0]);
  return {G, L, F: G.fr(a, c), at: (t: number, v: number): P2 => [a[0] + u[0] * t - u[1] * v, a[1] + u[1] * t + u[0] * v]};
}

/** One building. Heights count from the pavement; `ring` is already in model metres (x, z). */
export function outlineBlock(b: BuildingTools, o: Block, look: Look) {
  const H = o.H ?? look.H, {rows, band, rail} = look, deep = look.deep ?? 1.3, stair = look.stair ?? [1.0, rows[3][1] + 0.1], {ring} = o, M = ring.length;
  const {G} = frontFrame([0, 0], [1, 0]), floor = (r: number) => (look.first ?? band) + (r - 1) * (rows[2][0] - rows[1][0]);
  const lights = new Map<number, Light[]>(), later: (() => void)[] = [];
  const fr = (e: number): FR => G.fr(ring[e], ring[(e + 1) % M]);
  const S = {sill: 'stone', edge: 0.08, frame: 'stone'} as const;
  for (let e = 0; e < M; e++) {
    const F = fr(e), L = F.len, w = o.walls[e], ls: Light[] = []; lights.set(e, ls);
    if (!w) { // a yard side no street sees: plain pairs on every floor
      if (o.party?.includes(e) || L < 2.4) continue;
      const n = Math.max(1, Math.floor(L / 3.1)); for (let i = 0; i < n; i++) for (const [r, [y0, y1]] of rows.entries()) if (r || L > 5) ls.push(span((i + 0.5) * L / n - 0.75, (i + 0.5) * L / n + 0.75, y0, y1 - y0, {cols: 2, sill: false, edge: 0.08, frame: 'stone'}));
      continue;
    }
    const k = w.k ?? 1, mid = w.mid ?? L / 2, X = (x: number) => (x - (w.o ?? 0.5) - mid) * k + mid, bands: Range[] = [];
    /** How far the wall stands back at `t` metres along and `y` up: a lintel goes on that wall, not on the front line. */
    const back = (t: number, y: number) => Math.max(0, ...(o.notches ?? []).filter(n => n.e === e && t > n.t[0] && t < n.t[1] && y > n.y[0] && y < n.y[1]).map(n => n.d));
    for (const [x0, x1, floors, kind] of w.items) {
      const t0 = Math.max(0.12, X(x0)), t1 = Math.min(L - 0.12, X(x1)); if (t1 - t0 < 0.25) continue;
      const put = (y0: number, y1: number, l: Partial<Light>) => ls.push(span(t0, t1, y0, y1 - y0, l)), K = kind[0];
      if (K === 'S') { const y = kind[1] === '^' ? H - 0.35 : stair[1], y0 = kind[1] === '^' ? band + 0.1 : stair[0], n = Math.round((y - y0) / 0.92); put(y0, y, {frame: look.stairFrame, cols: 3, bars: Array.from({length: n - 1}, (_, i) => (i + 1) * (y - y0) / n), sill: false, depth: 0.22}); if (y0 < band) bands.push([t0, t1]); continue; }
      if (K === 'C') { put(band + 0.15, stair[1], {frame: 'greyBrick', cols: 1, bars: [1.4, 2.75, 4.1, 5.5, 6.9].filter(y => y < stair[1] - band - 0.6), sill: false, depth: 0.12}); continue; }
      if (K === 'D' || K === 'V' || K === 'G' || K === 'K') { const door = K === 'D' && t1 - t0 > 1.6; put(0.08, K === 'K' ? band - 0.2 : 2.35, {frame: K === 'K' ? 'bronze' : K === 'D' && look.glassDoor ? look.door : 'greyBrick', ...(K === 'D' && look.glassDoor ? {edge: 0.14, bar: 0.14} : {}), back: K === 'D' ? (look.glassDoor ? undefined : look.door) : K === 'V' ? look.door2 : K === 'G' ? 'greyBrick' : 'bronze', depth: K === 'D' || K === 'K' ? 0.6 : 0.15, sill: false, cols: door ? 2 : 1, ...(K === 'D' ? {bars: [2.0]} : {})}); continue; }
      if (K === 'X') { put(0.45, Math.min(band, 5) - 0.55, {frame: kind === 'Xd' ? look.door : 'bronze', cols: Math.max(2, Math.round((t1 - t0) / 1.2)), bars: [Math.min(band, 5) - 1.7], shop: true, sill: false}); continue; }
      if (K === 'E') {
        const r0 = Number(floors[0]), r1 = Number(floors[floors.length - 1]), {G: g, at} = edgeFrame(ring, e), w1 = t1 - t0, box: Light[] = [...floors].map(Number).map(r => span(0.1, w1 - 0.1, rows[r][0] - 0.15, rows[r][1] - rows[r][0] + 0.25, {cols: 3, bars: [rows[r][1] - rows[r][0] - 0.25], sill: false, edge: 0.08, frame: 'stone'}));
        later.push(() => tier(b, g, [at(t0, 0.02), at(t0, -0.55), at(t1, -0.55), at(t1, 0.02)], floor(r0) - 0.05, rows[r1][1] + 0.35, 'stone', {1: box})); continue;
      }
      for (const r of [...floors].map(Number)) {
        const [y0, y1] = rows[r], fl = floor(r);
        if (look.lintel && 'bpn'.includes(K)) later.push(() => slab(b, F.f, (t0 + t1) / 2, y1 + 0.04, t1 - t0 + 0.3, 0.2, 0.05, 'concrete', -0.005 - back((t0 + t1) / 2, y1)));
        if (K === 'b') put(y0, y1, {...S, ...(look.sideLight ? {at: [look.sideLight, t1 - t0 - look.sideLight]} : {cols: 3, bars: [0.4]})}); else if (K === 'p') put(y0, y1, {...S, cols: 2, bars: [0.4]}); else if (K === 'n') put(y0, y1, {...S, bars: [0.4]});
        else if (K === 'P') { put(y0, y1, {...S, ...(look.sideLight ? {at: [look.sideLight, t1 - t0 - look.sideLight]} : {cols: 3}), sill: false}); later.push(() => slab(b, F.f, (t0 + t1) / 2, y0 - 0.95, t1 - t0, 0.87, 0.06, rail, -0.01)); }
        else if (K === 'h') put(y1 - 0.42, y1, {...S, cols: 2, sill: false}); else if (K === 's') put(y0, y0 + 1.2, S);
        else if (K === 'M') put(y0 + 1.5, y0 + 2.8, {...S, cols: Math.max(1, Math.round((t1 - t0) / 1.2)), sill: false});
        else if (K === 'f') put(r ? fl + 0.12 : y0, y1, {cols: Math.max(2, Math.round((t1 - t0) / 1.1)), sill: false, edge: 0.08, frame: 'stone'});
        else if (K === 'T') put(y0 - 0.2, y1, {frame: 'greyBrick', sill: false, depth: 0.9});
        else if (K === 'W') later.push(() => slab(b, F.f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, 0.06, rail, -0.01));
        else if (K === 'L') { const y = r ? fl + 0.1 : y0; put(y, y1 + 0.15, {frame: 'bronze', cols: Math.max(2, Math.round((t1 - t0) / 1.6)), depth: 1.1, sill: false}); if (r && kind !== 'L-') later.push(() => { slab(b, F.f, (t0 + t1) / 2, fl - 0.16, t1 - t0 + 0.1, 0.24, 0.5, 'stone', 0.004); balcony(b, F, t0, t1 - t0, 0.42, fl + 0.09, {slab: 'stone', slabT: 0.05, railH: 0.95, ...(kind === 'Lp' ? {parapet: rail} : {rail: 'greyBrick'})}); }); }
        else { // balconies in front of the wall
          const cut = K === 'Q' ? {steps: 1, rLeft: kind.includes('>') ? 0 : 1.0, rRight: kind.includes('<') ? 0 : 1.0} : K === 'R' || K === 'O' ? {steps: 4, rLeft: 0.9, rRight: 0.9} : {}, back = kind.includes('-');
          later.push(() => balcony(b, F, t0, t1 - t0, back ? 2.9 : deep, fl, {slab: 'stone', slabT: 0.26, railH: 1.0, ...cut, ...(back ? {o0: -2.55} : {}), ...(K === 'I' || K === 'O' ? {rail: 'greyBrick'} : {parapet: rail})}));
          if (r === 1) bands.push([t0, t1]);
        }
      }
    }
    for (let i = 0; i < ls.length; i++) for (let j = 0; j < i; j++) { const p = ls[i], q = ls[j]; if (Math.abs(p.t - q.t) < (p.w + q.w) / 2 && p.y < q.y + q.h && q.y < p.y + p.h) throw Error(`edge ${e} of ${o.name}: opening at ${p.t.toFixed(1)} m, ${p.y.toFixed(1)} up overlaps the one at ${q.t.toFixed(1)} m`); }
    if (!o.party?.includes(e) && L > 2) {
      // the eave turns each free corner once: every edge carries its own right-hand corner
      if (look.eave) { const d = look.eave[0], x = o.party?.includes((e + 1) % M) ? 0 : d; later.push(() => slab(b, F.f, (L + x) / 2, H - look.eave![1] + 0.06, L + x, look.eave![1], d, 'stone', -0.02)); }
      for (let i = 0; i < (look.lines?.[2] ?? 0); i++) later.push(() => slab(b, F.f, L / 2, look.lines![0] + i * look.lines![1], L - 0.04, 0.2, 0.055, 'stone', -0.01));
    }
    // the pale line over the ground floor, between stairs and balconies, and the thin edge of the roof
    later.push(() => {
      let at = 0.02; if (look.line !== false) for (const [q, r] of [...bands.sort((x, y) => x[0] - y[0]), [L - 0.02, L] as Range]) { if (q - at > 0.3) slab(b, F.f, (at + q) / 2, band - 0.09, q - at - 0.02, 0.18, 0.06, 'stone', -0.01); at = Math.max(at, r); }
      for (const x of w.pipes ?? []) { const t = X(x), top = Math.min(H - 0.3, ...(o.notches ?? []).filter(n => n.e === e && t > n.t[0] - 0.1 && t < n.t[1] + 0.1).map(n => n.y[0] - 0.12)); if (top > 3) pipe(b, F, t, 0.3, top, 'greyBrick'); }
    });
  }
  const ys = [...new Set([o.y0 ?? CELLAR, Math.max(band, o.y0 ?? 0), H, ...(o.notches ?? []).flatMap(n => n.y).map(y => Math.min(y, H))])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i], ys[i + 1]]; let ps: Piece[] = ring.map((p, e) => ({p, e, from: 0}));
    for (const n of o.notches ?? []) if (n.y[0] < y1 - 0.01 && n.y[1] > y0 + 0.01) ps = cutNotch(ps, ring, n);
    const per: Record<number, Light[]> = {};
    ps.forEach((q, j) => {
      if (q.e < 0) return; const l = len(sub(ps[(j + 1) % ps.length].p, q.p));
      per[j] = (lights.get(q.e) ?? []).filter(x => x.y >= y0 - 0.001 && x.y + x.h <= y1 + 0.001).map(x => ({...x, t: x.t - q.from})).filter(x => x.t - x.w / 2 > 0.05 && x.t + x.w / 2 < l - 0.05);
    });
    // a stair or glass corner that passes the pale line is cut there
    ps.forEach((q, j) => { if (q.e < 0) return; const l = len(sub(ps[(j + 1) % ps.length].p, q.p)); for (const x of lights.get(q.e) ?? []) { const lo = Math.max(x.y, y0 + (x.y < y0 ? 0.05 : 0)), hi = Math.min(x.y + x.h, y1 - (x.y + x.h > y1 ? 0.05 : 0)), t = x.t - q.from; if ((x.y < y0 - 0.001 || x.y + x.h > y1 + 0.001) && hi - lo > 0.35 && t - x.w / 2 > 0.05 && t + x.w / 2 < l - 0.05) per[j].push({...x, t, y: lo, h: hi - lo, bars: (x.bars ?? []).map(v => v + x.y - lo).filter(v => v > 0.2 && v < hi - lo - 0.2)}); } });
    tier(b, G, ps.map(q => q.p), y0, y1, y1 <= band + 0.001 ? o.base ?? look.lower : look.upper, per, 'slate');
  }
  for (const f of later) f();
}
