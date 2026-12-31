import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {at} from './quay-row-kit';
import {prisms, raiseBoxes} from './hip-block-kit';
import source from './kattenburgerstraat-206-266-footprints.json';

/**
 * Gallery flats on the Kattenburgerstraat (1976): long bars of brown gravel concrete with arched balcony undersides, the top storey standing out over open galleries with
 * dark rails, white round-ended stair towers between the bars, a glazed stairwell at the north-east end, raised gardens behind, and one taller bar with a street running under it.
 * Outline from the register, heights and gardens from the national height scan, the galleries from straightened municipal panoramas of
 * 2020 and 2021. The court sides are drawn like the street sides; the way through under the tall bar is seen from the street.
 */
const C = {gravel: 'brick', base: 'red', roof: 'slate', deck: 'concrete', white: 'white', frame: 'frame', dark: 'dark', rail: 'bronze', door: 'green', lawn: 'green'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
type Body = {ring: P2[]; y: number; y0?: number};
const IN = 1.35, GARDEN = 3.05, SOFFIT = 5.1, BAY = 5.3;
const LOW = {top: 13.85, rows: [[3.4, 4.7], [6.2, 7.6], [9.3, 10.4], [11.8, 13.0]] as V2[], bands: [[1.9, 2.7], [4.8, 6.1], [7.85, 8.6]] as V2[], lift: 10.5};
const STAIR: V2[] = [[0.25, 2.6], [2.8, 5.4], [5.6, 8.2], [8.4, 11.0], [11.2, 13.8]];
const TALL = {top: 19.25, rows: [[3.4, 4.7], [6.2, 7.6], [9.4, 10.4], [11.9, 13.4], [14.9, 16.0], [17.1, 18.4]] as V2[], bands: [[1.9, 2.7], [4.8, 6.1], [7.9, 8.7], [10.5, 11.8], [13.5, 14.4]] as V2[], lift: 16.1};
type Bar = {L: Line; deep: number; kind: typeof LOW; tag: string; /** the open stretch along the front */ open?: V2};
const BARS: Bar[] = [
  {tag: 'ka', L: line([112.42, -122.77], [58.7, -68.4]), deep: 9.1, kind: LOW}, {tag: 'kb', L: line([53.89, -66.33], [-3.63, -8.09]), deep: 9.1, kind: LOW},
  {tag: 'kc', L: line([-7.16, -7.42], [-66.1, 52.3]), deep: 9.4, kind: TALL, open: [43, 69.5]}, {tag: 'kd', L: line([-68.1, 57.17], [-118.24, 107.98]), deep: 9.4, kind: LOW},
  {tag: 'ke', L: line([-123.08, 109.99], [-173.43, 161.0]), deep: 10.2, kind: LOW}, {tag: 'kf', L: line([-70.89, 133.59], [-27.55, 89.7]), deep: 9.2, kind: LOW},
];
const on = (L: Line, s: number, d: number): P2 => [L.A[0] + L.U[0] * s + L.N[0] * d, L.A[1] + L.U[1] * s + L.N[1] * d];
const box = (L: Line, [s0, s1]: V2, [d0, d1]: V2, y: number, y0 = 0): Body => ({ring: [on(L, s0, d0), on(L, s1, d0), on(L, s1, d1), on(L, s0, d1)], y, y0});
/** Bodies that may start above the ground. */
function bodies(list: Body[]) {
  const shell = prisms(list); let k = 0;
  for (const {ring, y0 = 0} of list) { for (let i = 0; i < ring.length; i++) { const r = shell.surfaces[k + i].rings[0]; r[0][1] = y0; r[1][1] = y0; } k += ring.length + 1; }
  return shell;
}
/** Windows two bays at a time: a wide light, a door and a wide light again, cut as one opening. */
const lights = (len: number, y: V2): Win[] => { const n = Math.max(1, Math.round(len / BAY / 2)), w = len / n; return Array.from({length: n}, (_, k) => at((k + 0.5) * w, w - 0.9, y, SASH(4, 1, {edge: 0.09, bar: 0.16, sill: false}))); };
const frameOf = (L: Line): FR => ({f: {origin: L.A, tangent: L.U, n: L.N}, len: L.L}) as unknown as FR;
/** The arched underside of a balcony band: every bay hangs lowest at its supports. */
function scallops(t: BuildingTools, f: FR['f'], a: number, z: number, y: number) {
  const n = Math.max(1, Math.round((z - a) / BAY)), w = (z - a) / n, drop = 0.42, steps = 6, deep = 0.3, pos: number[] = [], uv: number[] = [];
  const tri = (...q: number[][]) => { for (const v of q) { pos.push(...v); uv.push(v[0], v[1] + v[2]); } };
  const arch = Array.from({length: steps + 1}, (_, k) => [(k / steps - 0.5) * w, -drop + (drop - 0.05) * Math.sin(Math.PI * k / steps), deep]);
  const [A, B, Ab, Bb] = [[-w / 2, 0.02, deep], [w / 2, 0.02, deep], [-w / 2, 0.02, 0], [w / 2, 0.02, 0]], mid = steps / 2;
  for (let k = 0; k < steps; k++) { tri(arch[k], arch[k + 1], k < mid ? A : B); tri(arch[k + 1], arch[k], k < mid ? Ab : Bb); }
  tri(A, arch[mid], B); tri(Bb, arch[mid], Ab); tri(A, B, Bb); tri(A, Bb, Ab); tri(A, Ab, arch[0]); tri(B, arch[steps], Bb); // face, underside, top and ends
  for (let k = 0; k < n; k++) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    put(t, f, g, a + (k + 0.5) * w, y, IN - 0.33, C.gravel);
  }
}
/** Both long sides of a bar: the walls behind the galleries and the storey that stands out above them. */
function sidesOf({L, deep, kind, tag, open}: Bar): Front[] {
  const top = kind.rows[kind.rows.length - 1], inner = kind.rows.slice(0, -1), out: Front[] = [];
  for (const [side, G] of [['f', L], ['b', line(on(L, L.L, -deep), on(L, 0, -deep))]] as [string, Line][]) {
    const hole: V2 | undefined = open && (side === 'f' ? open : [L.L - open[1], L.L - open[0]]), wall = line(on(G, 0, -IN), on(G, G.L, -IN));
    const clear = (w: Win) => !hole || w.y[0] > SOFFIT || w.s + w.w / 2 < hole[0] || w.s - w.w / 2 > hole[1];
    out.push(front(`${tag}${side}`, wall, [[1.9, C.base], [99, C.gravel]], inner.flatMap(y => lights(G.L, y)).filter(clear), (t, F) => {
      const runs: V2[] = hole ? [[0, hole[0]], [hole[1], F.len]] : [[0, F.len]];
      kind.bands.forEach(([y0, y1], k) => { for (const [a, z] of y1 < SOFFIT ? runs : [[0, F.len] as V2]) {
        longBand(t, F, a, z, y0, y1, IN, C.gravel);
        if (k > 0 && k % 2 === 0 && side === 'f') scallops(t, F.f, a, z, y0);
        if (k % 2 === 0) { longBand(t, F, a, z, y1 + 0.12, y1 + 0.45, IN - 0.02, C.rail); longBand(t, F, a, z, y1 + 0.58, y1 + 0.82, IN - 0.02, C.rail); }
      } });
      for (const [y0, y1] of inner.filter((_, k) => k % 2 === 0)) for (let s = 0.8; s < F.len; s += BAY) if (!hole || y0 > SOFFIT || s < hole[0] || s > hole[1]) slab(t, F.f, s, y0 - 0.06, 0.4, y1 - y0 + 0.12, 0.1, C.white, -0.05);
      // partitions between the flats' galleries carry the bands and rails
      for (let s = 0.12; s < F.len; s += BAY * 4) { const y = hole && s > hole[0] && s < hole[1] ? SOFFIT : 1.95; slab(t, F.f, s, y, 0.16, kind.lift - y, IN - 0.06, C.gravel, 0); }
      if (side === 'f') for (let s = 4; s < F.len - 2; s += BAY * 2) if (!hole || s < hole[0] - 1 || s > hole[1] + 1) slab(t, F.f, s, 0.02, 1.0, 1.85, 0.06, C.door, 0);
    }));
    out.push(front(`${tag}${side}t`, G, [[99, C.gravel]], lights(G.L, top), (t, F) => {
      longBand(t, F, 0, F.len, kind.top - 0.75, kind.top + 0.05, 0.14, C.rail);
      for (let s = BAY; s < F.len - 2; s += BAY) { slab(t, F.f, s - 0.45, top[0], 0.3, top[1] - top[0], 0.1, C.white, 0); slab(t, F.f, s + 0.45, top[0], 0.3, top[1] - top[0], 0.1, C.white, 0); }
    }));
  }
  return out;
}
/** A white stair tower: straight sides, a round end towards the street, a glazed top under a dark lid. `L` is the bar it stands beside, `s` its middle along that bar's line. */
function tower(b: BuildingTools, L: Line, s: number, top: number) {
  const r = 1.75, out = 1.6, ring: V2[] = [[-r, -1.5], ...Array.from({length: 9}, (_, k): V2 => { const a = Math.PI * (1 - k / 8); return [r * Math.cos(a), out + r * Math.sin(a)]; }), [r, -1.5]];
  const solid = (y0: number, y1: number, k: number, c: Col) => put(b, {origin: L.A, tangent: L.U, n: L.N}, new T.ExtrudeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x * k, out + (z - out) * k))), {depth: y1 - y0, bevelEnabled: false}).rotateX(Math.PI / 2), s, y1, 0, c);
  solid(0, top - 2.1, 1, C.white); solid(top - 2.1, top - 0.3, 0.94, C.rail); solid(top - 0.3, top, 1.05, C.rail);
  for (let y = 2.2; y < top - 4; y += 2.9) slab(b, {origin: L.A, tangent: L.U, n: L.N}, s, y, 0.4, 1.4, 0.05, C.rail, out + r - 0.02);
}

/** A free round stair tower of the north-west bar: white plaster with small windows to one side, under a brown top storey. */
function drum(b: BuildingTools, [x, z]: P2, r: number, top: number, face: Line) {
  const F = {origin: [x, z] as P2, tangent: face.U, n: face.N};
  put(b, F, new T.CylinderGeometry(r, r, top - 2.7, 20), 0, (top - 2.7) / 2, 0, C.white); put(b, F, new T.CylinderGeometry(r + 0.12, r + 0.12, 2.7, 20), 0, top - 1.35, 0, C.gravel);
  for (let y = 1.6; y < top - 4; y += 2.85) slab(b, F, 0, y, 0.95, 1.3, 0.12, C.rail, r - 0.08);
}

export function buildKattenburgerstraat206(b: BuildingTools) {
  const list: Body[] = [];
  for (const {L, deep, kind, open} of BARS) {
    const d: V2 = [-IN, IN - deep];
    if (open) list.push(box(L, [0, open[0]], d, SOFFIT + 0.35), box(L, [open[1], L.L], d, SOFFIT + 0.35), box(L, [0, L.L], d, kind.lift + 0.35, SOFFIT)); else list.push(box(L, [0, L.L], d, kind.lift + 0.35));
    list.push(box(L, [0, L.L], [0, -deep], kind.top, kind.lift));
  }
  const [ka, kb, kc, kd, ke, kf] = BARS.map(v => v.L);
  list.push({ring: [on(kf, 61.6, -5.6), on(kf, 66.35, -5.6), on(kf, 66.35, -11), on(kf, 61.6, -11)], y: 2.65}); // the low entrance between the bar and its tower
  // the raised gardens behind the bars, on the parking floor
  list.push({y: GARDEN, ring: [on(ka, 6, -7.9), on(ka, ka.L + 6, -7.9), on(kb, kb.L + 4, -7.9), on(kc, 31, -8.2), [-28.28, 32.23], [-19.73, 40.71], [-12.6, 44.1], [-8.74, 47.9], [0.33, 39.05], [5.65, 44.3], [12.8, 37.08], [67, -18.5], [74.69, -23.48], [132.43, -81.93], [144.53, -84.17]]});
  list.push({y: GARDEN, ring: [on(kc, 72, -8.2), on(kd, 0, -8.3), on(kd, kd.L + 5, -8.3), on(ke, 28, -9), [-137.05, 139.89], [-114.38, 162.26], [-81.99, 129.45], [-29.63, 73.33], [-50.73, 52.51]]});
  // a glazed stairwell in dark steel fills the gap to the neighbour at the north-east end
  const stair: [V2, V2] = [[-4, 0.05], [-1.2, -7.2]]; list.push(box(ka, ...stair, 14.1));
  const well = (tag: string, L: Line) => { const n = Math.max(2, Math.round(L.L / 1.25)), w = L.L / n; return front(tag, L, [[99, C.rail]], Array.from({length: n}, (_, k) => STAIR.map(y => at((k + 0.5) * w, w - 0.14, y, SASH(1, 1, {edge: 0.05, sill: false})))).flat(), () => {}); };
  const well3 = [well('kga', line(on(ka, -4, -1.2), on(ka, 0, -1.2))), well('kgb', line(on(ka, -4, -7.2), on(ka, -4, -1.2))), well('kgc', line(on(ka, 0, -7.2), on(ka, -4, -7.2)))];
  const ends = BARS.flatMap(({L, deep, kind, tag}) => [front(`${tag}r`, line(on(L, L.L, 0), on(L, L.L, -deep)), [[99, C.gravel]], [], () => {}), front(`${tag}l`, line(on(L, 0, -deep), L.A), [[99, C.gravel]], [], () => {})].filter(() => kind.top > 0));
  raiseBoxes(b, source, bodies(list), [...BARS.flatMap(sidesOf), ...well3, ...ends], {wall: C.base, roof: C.roof, ledge: C.deck, frame: C.frame}, () => true);
  // ceilings of the storeys that stand out, and of the way through
  for (const {L, deep, kind, open} of BARS) for (const [s, d, y] of [[[0, L.L], [0, -deep], kind.lift], ...(open ? [[open, [-IN, IN - deep], SOFFIT]] : [])] as [V2, V2, number][]) {
    const F = frameOf(L); put(b, F.f, new T.BoxGeometry(s[1] - s[0], 0.16, d[0] - d[1]), (s[0] + s[1]) / 2, y + 0.02, (d[0] + d[1]) / 2, C.deck);
  }
  for (const s of [43.4, 48.6, 58.9, 69.1]) for (const d of [-0.6, -8.7]) slab(b, frameOf(kc).f, s, 0, 0.6, SOFFIT, 0.6, C.rail, d - 0.3);
  // stair towers and the landings between the bars
  tower(b, kb, -2.6, 14.6); tower(b, kb, kb.L + 3, 14.6); tower(b, kc, kc.L + 3.4, 17.9); tower(b, kd, kd.L + 3.1, 14.6);
  drum(b, on(kf, -2.45, -8.35), 2.45, 17.1, kf); drum(b, on(kf, 69.1, -10.1), 2.9, 15.15, kf);
  for (const [L, gap] of [[ka, 4.6], [kb, 4.6], [kc, 4.4], [kd, 4.6]] as [Line, number][]) for (const y of [2.7, 5.5, 8.4, 11.2]) { slab(b, frameOf(L).f, L.L + gap / 2, y, gap + 0.6, 0.22, 4.2, C.deck, -6); slab(b, frameOf(L).f, L.L + gap / 2, y, gap + 0.4, 1.1, 0.1, C.rail, -1.8); }
}
