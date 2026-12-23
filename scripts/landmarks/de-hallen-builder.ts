/**
 * De Hallen (the 1902-1910 tram depot between the Bellamyplein, the Hannie Dankbaarpassage and the Ten Katestraat).
 *
 * Fronts from Gemeente Amsterdam panoramas (CC BY 4.0), rectified onto the pand's own walls (0.02 m a pixel, 2.05 m camera height):
 * the long passage side from TMX7316010203-001631_pano_0000_000423 to _000451 (2020), the castle front, the depot gables and the
 * Bellamystraat house from recording_2025-07-31_10-03-10_00822 to _00837 and recording_2025-07-31_12-19-21_00062 to _00075.
 * Roof planes from 3DBAG 0363100012236693. The walls against the houses of the Kinkerstraat and the Ten Katestraat are plain: no photo shows them.
 *
 * Local metres: x runs along the passage side to the north-west, -z into the block (`q` = depth behind the passage wall). `t` runs from the
 * viewer's left on every front.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

const RED: Col = 'red', BROWN: Col = 'brick', TRIM: Col = 'ochre', STONE: Col = 'stone', RENDER: Col = 'concrete', FLAT: Col = 'slate', TILE: Col = 'copper', ZINC: Col = 'green';
/** The pavement over the ground the game sets the model on, and how far the walls run down where the ground falls to the west. */
const PAVEMENT = 0.18, FOOT = -0.2, DEEP = -1.55;
const flat = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});
const north = (b: BuildingTools, s: number, q0: number, q1: number) => new Front(b, [s, -q0], [s, -q1]);
const south = (b: BuildingTools, s: number, q0: number, q1: number) => new Front(b, [s, -q1], [s, -q0]);
const east = (b: BuildingTools, q: number, s0: number, s1: number) => new Front(b, [s0, -q], [s1, -q]);
const west = (b: BuildingTools, q: number, s0: number, s1: number) => new Front(b, [s1, -q], [s0, -q]);

/** Native metres of this file to the model's frame: the pand's north-east wall starts at `origin` and runs along `along`. */
export function deHallenFrame(origin: P2, along: P2, inward: P2): T.Matrix4 {
  return new T.Matrix4().makeBasis(new T.Vector3(along[0], 0, along[1]), new T.Vector3(0, 1, 0), new T.Vector3(-inward[0], 0, -inward[1])).setPosition(origin[0], PAVEMENT, origin[1]);
}

export function buildDeHallen(tools: BuildingTools, frame: T.Matrix4) {
  const turn = Math.atan2(-frame.elements[2], frame.elements[0]);
  const b: BuildingTools = {...tools,
    add: (g, c) => { const n = g.clone(); n.applyMatrix4(frame); tools.add(n, c); },
    sign: (text, x, y, z, pixel, c, max, angle = 0) => { const p = new T.Vector3(x, y, z).applyMatrix4(frame); tools.sign(text, p.x, p.y, p.z, pixel, c, max, angle + turn); }};
  passageSide(b); castle(b); gables(b); courtyard(b); bellamystraat(b); roofs(b); hiddenWalls(b);
}

// --- shared pieces -------------------------------------------------------------------------------------------------------------------------

/** A wall that stands free above the roof behind it: front with openings, its edges and its back. `top` is its upper outline from left to right. */
function screen(f: Front, top: P2[], holes: Hole[], c: Col, o = 0, foot = FOOT, thick = 0.36, coping: Col | null = STONE) {
  const ring: P2[] = [[top[0][0], foot], [top[top.length - 1][0], foot], ...[...top].reverse()];
  f.wall(ring, holes, c, o, 0.26); f.rim(ring, o - thick, o, c, false, (p, q) => p[1] === foot && q[1] === foot);
  const cut = holes.map(h => outline(h).map(p => [p[0], Math.max(p[1], foot + 0.01)] as P2)), all = [ring, ...cut].flat();
  for (const k of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), cut.map(h => h.map(p => new T.Vector2(...p))))) f.tris([k[2], k[1], k[0]].map(i => [all[i][0], all[i][1], o - thick] as [number, number, number]), c);
  if (coping) for (let i = 0; i + 1 < top.length; i++) {
    const [p, q] = [top[i], top[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.25) continue;
    const n: P2 = [-(q[1] - p[1]) / l * 0.14, (q[0] - p[0]) / l * 0.14];
    f.slab([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], o - thick - 0.05, o + 0.08, coping);
  }
}
/** A sash of one pane under small panes. */
function sash(f: Front, h: Hole, split: number, o = 0, cols = 3, rows = 2) {
  f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, transoms: [split], rail: true}, o);
  const x0 = h.t - h.w / 2 + 0.08, w = h.w - 0.16, top = h.y1 - (h.rise ?? 0) * 0.5 - 0.08, z = o - 0.15;
  for (let i = 1; i < cols; i++) f.face(rect(x0 + w * i / cols - 0.015, x0 + w * i / cols + 0.015, split + 0.04, top), [], z, 'white');
  for (let i = 1; i < rows; i++) { const y = split + (top - split) * i / rows; f.face(rect(x0, x0 + w, y - 0.015, y + 0.015), [], z + 0.005, 'white'); }
}
/** Dressed stone over and under a group of windows, and the orange brick between and beside them. */
function dress(f: Front, hs: Hole[], o = 0, piers = true, head = 0.26, sill = 0.14) {
  const l = Math.min(...hs.map(h => h.t - h.w / 2)), r = Math.max(...hs.map(h => h.t + h.w / 2));
  if (sill) f.box(l - 0.2, r + 0.2, hs[0].y0 - sill, hs[0].y0, o, o + 0.1, STONE);
  if (head) for (const h of hs) f.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y1, h.y1 + head, o, o + 0.08, STONE);
  if (piers) for (const t of [...new Set(hs.flatMap(h => [+(h.t - h.w / 2 - 0.08).toFixed(2), +(h.t + h.w / 2 + 0.08).toFixed(2)]))]) f.box(t - 0.08, t + 0.08, hs[0].y0, Math.min(...hs.map(h => h.y1)), o, o + 0.035, TRIM);
}
/** The sunken panel over the first floor of the end bays: an orange brick frame with stone shoulders. */
function panel(f: Front, l: number, r: number, y0: number, y1: number, o = 0) {
  for (const t of [l, r]) f.box(t - 0.08, t + 0.08, y0, y1 - 0.4, o, o + 0.05, TRIM);
  f.box(l + 0.35, r - 0.35, y1 - 0.14, y1, o, o + 0.05, TRIM);
  for (const [a, e] of [[l - 0.1, l + 0.35], [r - 0.35, r + 0.1]]) f.box(a, e, y1 - 0.4, y1 + 0.03, o, o + 0.08, STONE);
}
/** Tall depot doors: four leaves of small panes under a row of short lights, below a steel beam on stone blocks. */
function depotDoors(f: Front, h: Hole, o = 0) {
  f.glaze(h, {frame: 'white', depth: 0.3, bar: 0.13, lights: 4, transoms: [h.y0 + 0.9, h.y0 + 1.5, h.y1 - 0.72], rail: true}, o);
  f.box(h.t - 0.15, h.t + 0.15, h.y0, h.y1 - 0.1, o - 0.24, o - 0.16, 'white');
  const w = h.w / 4, y0 = h.y0 + 1.56, y1 = h.y1 - 0.79, z = o - 0.23;
  for (let i = 0; i < 4; i++) { const t = h.t - h.w / 2 + (i + 0.5) * w; f.face(rect(t - 0.02, t + 0.02, y0, h.y1 - 0.13), [], z, 'white'); }
  for (let i = 1; i < 4; i++) { const y = y0 + (y1 - y0) * i / 4; f.face(rect(h.t - h.w / 2 + 0.13, h.t + h.w / 2 - 0.13, y - 0.02, y + 0.02), [], z + 0.005, 'white'); }
  f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y0 + 0.86, o - 0.24, o - 0.2, 'white');
  for (let i = 0; i < 4; i++) f.face(rect(h.t - h.w / 2 + i * w + 0.16, h.t - h.w / 2 + (i + 1) * w - 0.16, h.y0 + 0.15, h.y0 + 0.72), [], o - 0.165, 'frame');
  f.box(h.t - h.w / 2 - 0.35, h.t + h.w / 2 + 0.35, h.y1, h.y1 + 0.38, o, o + 0.12, ZINC);
  for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.1) - 0.1, h.t + s * (h.w / 2 + 0.1) + 0.1, h.y0, h.y1, o, o + 0.035, TRIM);
}
const pipe = (f: Front, t: number, y1: number, o = 0) => { f.column(t, o + 0.12, 0, y1, 0.07, ZINC, 6); f.box(t - 0.2, t + 0.2, y1, y1 + 0.45, o, o + 0.32, ZINC); };

// --- the Hannie Dankbaarpassage ----------------------------------------------------------------------------------------------------------------

const BAYS = Array.from({length: 16}, (_, k) => 36.95 + k * 5.49);

function passageSide(b: BuildingTools) {
  const f = east(b, 0, 0, 130.2);
  // the house at the south end, under its own tiled mansard
  const upper = [flat(2.08, 1.3, 5.45, 8.0), flat(4.32, 1.3, 5.45, 8.0)], shop = flat(3.97, 2.45, 1.3, 4.1), door = flat(1.3, 0.85, 0.35, 3.8), attic = flat(3.25, 0.8, 9.2, 10.35);
  screen(f, [[0, 9.45], [2.4, 9.45], [2.4, 11.3], [4.1, 11.3], [4.1, 9.45], [6.1, 9.45]], [...upper, shop, door, attic], RED, 0, FOOT, 0.36, null);
  for (const h of upper) sash(f, h, 7.05, 0, 5, 3); dress(f, upper, 0, false);
  f.glaze(shop, {frame: 'white', depth: 0.22, bar: 0.1, lights: 3, transoms: [3.2], rail: true}); dress(f, [shop], 0, false);
  f.glaze(door, {frame: 'frame', depth: 0.24, bar: 0.1, lights: 1, transoms: [1.9, 3.05], rail: true}); f.box(0.88, 1.72, 0.35, 1.85, -0.18, -0.12, 'frame'); f.box(0.7, 1.9, 3.8, 4.05, 0, 0.08, STONE); f.box(0.75, 1.85, FOOT, 0.35, 0, 0.35, STONE);
  sash(f, attic, 9.95); f.box(2.6, 3.9, 10.35, 10.55, 0, 0.08, STONE); f.box(2.2, 4.3, 11.3, 11.48, -1.6, 0.25, ZINC);
  for (const [l, r] of [[0, 2.3], [4.2, 5.75]]) { f.box(l, r, 9.55, 9.82, 0, 0.42, 'white'); f.quad([l, 9.82, 0.3], [r, 9.82, 0.3], [r, 11.2, -0.75], [l, 11.2, -0.75], TILE); }
  f.box(5.75, 6.1, 9.45, 11.7, -1.6, 0.1, RED); f.box(0, 6.1, FOOT, 0.62, 0, 0.06, STONE);

  // the two gateways: a stepped gable over the passage, a shoulder gable over the library's arch
  const gate = round(11.7, 2.8, FOOT, 4.15), trio = [round(10.25, 1.1, 6.5, 8.6), round(12.02, 1.1, 6.5, 9.05), round(13.5, 1.05, 6.5, 8.5)], pairs = [flat(7.1, 0.65, 1.35, 2.8), flat(8.05, 0.65, 1.35, 2.8), flat(7.1, 0.65, 3.15, 4.05), flat(8.05, 0.65, 3.15, 4.05)];
  const side = flat(16.0, 1.9, 0, 2.65), lights = [flat(15.45, 0.75, 3.05, 3.95), flat(16.6, 0.75, 3.05, 3.95)];
  screen(f, [[6.1, 8.4], [7.0, 8.4], [7.0, 9.05], [8.45, 9.05], [8.45, 10.75], [9.5, 10.75], [12.15, 12.3], [14.05, 10.6], [15.2, 10.6], [15.2, 9.85], [16.85, 9.85], [16.85, 9.1], [17.9, 9.1]], [gate, ...trio, ...pairs, side, ...lights], RED);
  f.box(6.1, 8.3, FOOT, 0.62, 0, 0.06, STONE);
  for (const h of pairs.slice(0, 2)) f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, rail: true}); for (const h of pairs.slice(2)) sash(f, h, h.y0 + 0.1); dress(f, pairs.slice(0, 2), 0, false, 0.3); dress(f, pairs.slice(2), 0, false, 0.26, 0);
  for (const h of trio) { sash(f, h, 7.75, 0, 4, 3); f.surround({...h, y0: 7.9}, STONE, 0.3, 0.16); f.box(h.t - 0.75, h.t + 0.75, 6.36, 6.5, 0, 0.1, STONE); }
  // the way in: stone arch, a lit hall behind it and the name on its board
  f.surround(gate, STONE, 0.72, 0.16); for (const s of [-1, 1]) f.box(11.7 + s * 1.78 - 0.42, 11.7 + s * 1.78 + 0.42, FOOT, 1.8, 0, 0.22, STONE);
  f.rim(outline(gate), -3.2, -0.26, RENDER, true); f.face(outline(gate), [], -3.2, FLAT); f.box(10.3, 13.1, 2.62, 4.0, -0.9, -0.8, RENDER);
  f.glaze(flat(11.7, 2.5, 0, 2.5), {frame: 'white', depth: 0.17, bar: 0.1, lights: 4, transoms: [2.0], rail: true}, -3.0);
  const name = (text: string, t: number, y: number, o: number, px: number, c: Col) => { const p = f.at(t, o); b.sign(text, p[0], y, p[1], px, c, undefined, 0); };
  name('DE HALLEN', 11.7, 3.05, -0.76, 0.045, 'slate'); name('AMSTERDAM', 11.7, 2.75, -0.76, 0.03, 'slate');
  f.glaze(side, {frame: 'white', depth: 0.22, bar: 0.14, lights: 2, transoms: [0.5, 0.95, 1.45, 1.95], rail: true}); for (const h of lights) sash(f, h, h.y0 + 0.1); dress(f, lights); f.box(14.95, 17.05, 2.65, 2.9, 0, 0.1, STONE);
  pipe(f, 6.35, 7.3); pipe(f, 17.6, 7.7);

  const arch = round(22.35, 4.3, 0, 5.2), slits = [flat(18.5, 0.6, 3.05, 4.3), flat(26.2, 0.62, 2.75, 4.1)], lib: P2[] = [[17.9, 9.35], [18.35, 9.45], [18.9, 9.75], [19.4, 10.35], [21.8, 10.5], [22.0, 11.2], [22.3, 11.65], [22.8, 11.85], [27.2, 11.95]];
  screen(f, lib, [arch, ...slits], RED);
  f.surround(arch, STONE, 1.05, 0.2); f.surround(arch, STONE, 0.45, 0.32); f.box(22.05, 22.65, 5.65, 6.75, 0, 0.4, STONE);
  for (const s of [-1, 1]) { f.box(22.35 + s * 2.72 - 0.62, 22.35 + s * 2.72 + 0.62, FOOT, 2.0, 0, 0.36, STONE); f.box(22.35 + s * 3.2 - 0.28, 22.35 + s * 3.2 + 0.28, 2.75, 3.1, 0, 0.42, STONE); }
  f.glaze(arch, {frame: 'white', depth: 0.34, bar: 0.1, lights: 3, transoms: [2.05, 2.75], rail: true}); f.box(22.32, 22.38, 0, 2.0, -0.28, -0.23, 'white'); f.rim(outline(arch), -0.36, -0.26, STONE, true);
  for (const h of slits) { sash(f, h, h.y0 + 0.5, 0, 2, 2); dress(f, [h], 0, false, 0.3); }
  f.box(19.9, 24.75, 7.75, 8.65, 0, 0.08, STONE); name('GEMEENTETRAM', 22.33, 8.0, 0.1, 0.075, 'gold');
  // the turret between arch and offices, carried on stone corbels over a deep niche
  { const niche = round(28.55, 1.5, 4.45, 6.75), low = flat(28.65, 0.55, 2.8, 4.15), high = [flat(28.45, 0.6, 7.45, 8.6), flat(28.5, 0.4, 10.35, 11.0)];
    screen(f, [[27.2, 11.95], [27.2, 12.6], [29.95, 12.6], [29.95, 11.4]], [low], RED, 0, FOOT, 0.36, null);
    const front: P2[] = [[27.2, 5.35], [27.8, 5.35], [27.8, 6.0], ...Array.from({length: 7}, (_, i) => { const a = Math.PI * (1 - i / 6); return [28.55 + 0.75 * Math.cos(a), 6.0 + 0.75 * Math.sin(a)] as P2; }), [29.3, 5.35], [29.95, 5.35], [29.95, 13.0], [27.2, 13.0]];
    const holes = high.map(h => outline(h)); f.face(front, holes, 0.45, RED); f.rim(front, 0, 0.45, RED); for (const h of holes) f.rim(h, 0.2, 0.45, RED, true); f.box(27.1, 30.05, 13.0, 13.18, -0.4, 0.55, STONE);
    sash(f, high[0], 8.05, 0.42); f.glaze(high[1], {frame: 'white', depth: 0.2, bar: 0.06, lights: 1, rail: true}, 0.45); for (const h of high) dress(f, [h], 0.45, false, 0.24);
    sash(f, low, 3.35, 0, 2, 2); dress(f, [low], 0, false, 0.26);
    for (const t of [27.5, 29.6]) for (let k = 0; k < 4; k++) f.box(t - 0.34, t + 0.34, 4.15 + k * 0.3, 4.45 + k * 0.3, 0, 0.14 + k * 0.11, STONE);
    void niche; }

  // the offices beside it: rendered below, brick above
  const T5 = [31.1, 32.15, 33.05, 33.95, 34.9], lowW = T5.map(t => flat(t, 0.65, 0.35, 2.95, 0.08)), highW = T5.map(t => flat(t, 0.65, 5.25, 8.1, 0.08));
  screen(f, [[29.95, 11.4], [35.9, 11.4], [35.9, 11.85], [36.75, 11.85]], [...lowW, ...highW], RED);
  f.wall(rect(29.95, 36.75, FOOT, 5.05), lowW, RENDER, 0.05, 0.05); f.rim(rect(29.95, 36.75, FOOT, 5.05), 0, 0.05, RENDER);
  for (const h of lowW) f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, transoms: [2.35], rail: true}); for (const h of highW) sash(f, h, 7.2, 0, 3, 3);
  f.box(30.65, 35.4, 2.95, 3.2, 0.05, 0.12, STONE); f.box(30.65, 35.4, 0.21, 0.35, 0.05, 0.16, STONE); dress(f, highW, 0, true, 0.45); panel(f, 30.4, 35.45, 8.7, 10.25);

  // the long hall: sixteen bays of four tall lights between slim piers
  const bays = BAYS.map(t => flat(t + 2.1, 4.2, 0.55, 5.35)), l0 = 36.75, l1 = 123.7;
  f.wall(rect(l0, l1, FOOT, 7.35), bays, RENDER, 0, 0.4);
  bays.forEach((h, k) => {
    f.glaze(h, {frame: 'white', depth: 0.4, bar: 0.06, lights: 1, transoms: [1.7, 2.8, 3.95], rail: true});
    for (let i = 1; i < 4; i++) f.box(h.t - 2.1 + i * 1.05 - 0.12, h.t - 2.1 + i * 1.05 + 0.12, 0.55, 5.35, -0.34, -0.06, RENDER);
    for (let i = 0; i < 4; i++) { const m = flat(h.t - 1.575 + i * 1.05, 0.95, 5.1, 5.32, 0.2), a = outline(m, 0, 6).slice(2); f.face([[m.t - 0.52, 5.35], [m.t - 0.52, 5.12], ...a.reverse(), [m.t + 0.52, 5.12], [m.t + 0.52, 5.35]], [], -0.05, RENDER); }
    f.box(h.t - 2.2, h.t + 2.2, 5.35, 5.6, 0, 0.09, STONE); f.box(h.t - 2.2, h.t + 2.2, 0.4, 0.55, 0, 0.14, STONE);
    if (k < 6) f.box(h.t - 2.1, h.t + 2.1, 5.95, 7.0, 0, 0.03, RED);
    if (k < 15) f.box(h.t + 2.2, h.t + 3.29, 0, 5.95, 0, 0.07, RENDER);
  });
  f.run([[0, 7.0], [0.18, 7.08], [0.3, 7.25], [0.3, 7.42], [0, 7.35]], l0, l1, 'white'); for (const t of [36.85, 58.35, 80.3, 101.9, 123.6]) f.column(t, 0.13, 0, 7.0, 0.07, ZINC, 6);

  // the castle's end on the passage
  const end = [125.85, 127.15, 128.45], e0 = end.map((t, i) => flat(t, 0.9, 6.8, i === 1 ? 8.85 : 8.45)), e1 = end.map(t => flat(t, 0.9, 3.2, 5.05));
  screen(f, [[123.7, 12.25], [124.45, 12.25], [124.45, 11.75], [129.6, 11.75], [129.6, 12.25], [130.2, 12.25]], [...e0, ...e1], BROWN);
  f.wall(rect(123.7, 130.2, FOOT, 6.55), e1, RENDER, 0.05, 0.05); f.rim(rect(123.7, 130.2, FOOT, 6.55), 0, 0.05, RENDER);
  for (const h of e0) sash(f, h, 7.75); for (const h of e1) sash(f, h, 4.2); dress(f, e0, 0, true, 0.3); f.box(125.2, 129.1, 5.05, 5.3, 0.05, 0.12, STONE); f.box(125.2, 129.1, 3.06, 3.2, 0.05, 0.15, STONE); panel(f, 124.55, 129.6, 6.9, 10.65);
}

// --- the castle: the depot's offices on the Bellamyplein -----------------------------------------------------------------------------------------

function castle(b: BuildingTools) {
  const f = north(b, 130.2, 0, 21.1);
  const a1 = [1.85, 3.15, 4.45].map((t, i) => flat(t, 0.9, 6.8, i === 1 ? 9.2 : 8.9)), a0 = [1.85, 3.15, 4.45].map(t => flat(t, 0.9, 4.2, 5.55)), shop = flat(3.15, 4.3, 0, 2.45);
  const b1 = [7.2, 8.52, 9.85].flatMap(t => [flat(t, 0.9, 6.8, 8.25), flat(t, 0.9, 8.6, 9.6)]), b0 = [7.2, 8.52, 9.85].map(t => flat(t, 0.9, 4.0, 5.55)), shopB = flat(8.5, 3.6, 0, 2.45);
  screen(f, [[0, 12.35], [0.5, 12.35], [0.5, 11.85], [5.3, 11.85], [5.3, 12.4], [5.95, 12.4], [5.95, 11.3], [10.95, 11.3]], [...a1, ...a0, shop, ...b1, ...b0, shopB], BROWN);
  const low = [...a0, shop, ...b0, shopB]; f.wall(rect(0, 10.95, FOOT, 3.75), low.filter(h => h.y1 < 3.75), RENDER, 0.05, 0.05); f.rim(rect(0, 10.95, FOOT, 3.75), 0, 0.05, RENDER);
  for (const h of a1) sash(f, h, 8.05); for (const h of [...a0, ...b0]) f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, transoms: [h.y0 + 0.75], rail: true});
  for (const h of b1) if (h.y0 > 8.3) sash(f, h, 8.68, 0, 4, 3); else f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, rail: true});
  for (const h of [shop, shopB]) { f.glaze(h, {frame: 'frame', depth: 0.3, bar: 0.1, lights: 4, transoms: [2.0], rail: true}); for (const s of [-1, 1]) f.box(h.t + s * h.w / 6 - 0.14, h.t + s * h.w / 6 + 0.14, 0, 2.45, -0.2, 0.05, RENDER); }
  dress(f, a1, 0, true, 0.28); dress(f, a0, 0, true, 0.26, 0.12); dress(f, b1.filter(h => h.y0 < 8), 0, true, 0.34); dress(f, b1.filter(h => h.y0 > 8), 0, true, 0.28, 0); dress(f, b0, 0, true, 0.26, 0.12);
  panel(f, 0.65, 5.2, 5.9, 10.95); f.box(1.35, 4.75, 9.85, 10.3, 0, 0.06, STONE);
  // the stair bay stands a metre forward between two piers
  const c1 = [12.15, 13.45].map(t => flat(t, 0.68, 7.6, 8.85, 0.12)), c0 = [12.15, 13.45].map(t => flat(t, 0.7, 5.0, 5.65, 0.1));
  screen(f, [[10.95, 12.1], [11.65, 12.1], [11.65, 11.65], [13.75, 11.65], [13.75, 12.1], [14.15, 12.1]], [...c1, ...c0], BROWN, 1.0, FOOT, 1.0);
  f.box(10.95, 14.15, FOOT, 4.35, 1.0, 1.05, RENDER); for (const h of c1) { sash(f, h, 8.25, 1.0, 4, 3); f.hood(h, STONE, 0.18, 0.07, 0, 1.0); } for (const h of c0) { sash(f, h, h.y0 + 0.09, 1.0, 4, 3); f.hood(h, STONE, 0.18, 0.07, 0, 1.0); }
  dress(f, c1, 1.0, false, 0); dress(f, c0, 1.0, false, 0); panel(f, 11.75, 13.85, 9.95, 10.9, 1.0); pipe(f, 10.7, 10.2);
  // the tower bay: depot doors under a steel beam, three windows of two lights, a shouldered gable running into the round turret
  const door = flat(16.85, 3.55, 0, 5.4), d1 = [15.5, 16.7, 17.92].flatMap(t => [flat(t, 0.8, 7.0, 8.45), flat(t, 0.8, 8.85, 9.8)]);
  screen(f, [[14.15, 11.3], [16.9, 11.55], [17.55, 11.95], [17.85, 12.5], [17.95, 13.0], [20.1, 13.1]], [door, ...d1], BROWN);
  depotDoors(f, door); for (const s of [-1, 1]) f.box(16.85 + s * 1.95 - 0.35, 16.85 + s * 1.95 + 0.35, 5.0, 5.75, 0, 0.3, STONE);
  for (const h of d1) if (h.y0 > 8.5) sash(f, h, 8.93, 0, 4, 3); else f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, rail: true}); dress(f, d1.filter(h => h.y0 < 8), 0, true, 0.4); dress(f, d1.filter(h => h.y0 > 8), 0, true, 0.28, 0);
  // round corner turret, corbelled out at the top under its merlons
  const c = f.at(20.1, -1.0), tube = (r: number, y0: number, y1: number, col: Col, seg = 16, open = true) => b.add(new T.CylinderGeometry(r, r, y1 - y0, seg, 1, open).translate(c[0], (y0 + y1) / 2, c[1]), col);
  tube(1.0, FOOT, 11.9, BROWN); tube(1.16, 11.9, 12.2, STONE, 16, false); tube(1.08, 12.2, 13.6, BROWN, 16, false);
  for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7; b.add(new T.BoxGeometry(0.42, 0.75, 0.3).rotateY(a).translate(c[0] + Math.sin(a) * 0.9, 13.97, c[1] + Math.cos(a) * 0.9), k % 2 ? BROWN : BROWN); }
  // its other face looks over the first depot roof
  const g = west(b, 21.1, 123.7, 129.2), w1 = [1.7, 2.55, 3.4].flatMap(t => [flat(t, 0.6, 7.0, 8.45), flat(t, 0.6, 8.85, 9.8)]), small = flat(0.75, 0.75, 0, 2.6);
  screen(g, [[0, 13.1], [2.5, 13.05], [2.7, 12.3], [3.1, 11.7], [3.7, 11.45], [5.5, 11.3]], [...w1, small], BROWN);
  for (const h of w1) if (h.y0 > 8.5) sash(g, h, 8.93, 0, 3, 3); else g.glaze(h, {frame: 'white', depth: 0.22, bar: 0.07, lights: 1, rail: true}); dress(g, w1.filter(h => h.y0 < 8), 0, false, 0.4); dress(g, w1.filter(h => h.y0 > 8), 0, false, 0.28, 0);
  g.glaze(small, {frame: 'frame', depth: 0.22, bar: 0.1, lights: 2, transoms: [1.3], rail: true}); g.box(0.4, 1.1, 0, 1.2, -0.18, -0.12, 'frame'); g.disc(1.35, 12.2, 0.42, 0.06, 'white'); g.disc(1.35, 12.2, 0.52, 0.03, STONE);
}

// --- the stepped row of depot halls ----------------------------------------------------------------------------------------------------------------

const EAVE = 6.25, RIDGE = 9.25;
/** Halls: from and to in depth, where the gable stands, and the depth of the ridge. */
const HALLS: [number, number, number, number][] = [[21.1, 32.05, 127.5, 26.95], [32.05, 41.7, 121.4, 36.87], [41.7, 51.35, 115.3, 46.52], [51.35, 61.0, 109.15, 56.17], [61.0, 70.6, 84.8, 65.8], [70.6, 80.2, 84.8, 75.4], [80.2, 89.8, 77.9, 85.0], [89.8, 97.6, 84.8, 93.7]];

/** A depot gable: brown brick, tall doors between two windows, a ring of brick in the point, white barge boards. */
function gable(b: BuildingTools, [q0, q1, s, ridge]: [number, number, number, number], doors = true) {
  const f = north(b, s, q0, q1), c = ridge - q0, L = f.len, l = c - 4.83;
  const door = flat(c, 4.35, 0, 5.0), wins = [flat(c - 3.5, 0.98, 2.4, 4.65), flat(c + 3.5, 0.98, 2.4, 4.65)].filter(h => h.t - h.w / 2 > 0.15 && h.t + h.w / 2 < L - 0.15), holes = doors ? [door, ...wins] : wins;
  const top: P2[] = [[0, EAVE], ...(l > 0.05 ? [[l, EAVE] as P2] : []), [c, RIDGE], [L, EAVE]], ring: P2[] = [[0, FOOT], [L, FOOT], ...[...top].reverse()];
  f.wall(ring, holes, BROWN, 0, 0.3); f.rim([[0, FOOT], [L, FOOT], ...[...top].reverse()], -0.3, 0, BROWN, false, (p, q) => p[1] < 0 && q[1] < 0);
  if (doors) depotDoors(f, door);
  for (const h of wins) { f.glaze(h, {frame: 'white', depth: 0.24, bar: 0.07, lights: 2, transoms: [3.15, 3.9], rail: true}); f.box(h.t - 0.6, h.t + 0.6, 2.26, 2.4, 0, 0.09, STONE); for (const d of [-0.57, 0.57]) f.box(h.t + d - 0.08, h.t + d + 0.08, 2.4, 4.65, 0, 0.035, TRIM); f.box(h.t - 0.65, h.t + 0.65, 4.65, 4.87, 0, 0.035, RED); }
  for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; f.put(new T.PlaneGeometry(0.13, 0.13).rotateZ(a).translate(c + 0.4 * Math.sin(a), 6.95 + 0.4 * Math.cos(a), 0.035), TRIM); }
  for (let i = 0; i + 1 < top.length; i++) { const [p, q] = [top[i], top[i + 1]]; f.slab([[p[0], p[1] - 0.2], [q[0], q[1] - 0.2], [q[0], q[1] + 0.12], [p[0], p[1] + 0.12]], -0.1, 0.22, 'white'); }
}
function gables(b: BuildingTools) {
  for (const h of HALLS.slice(0, 4)) gable(b, h);
  // where the next hall starts further back, the side of this one shows: a sunken brick field, a white gutter, a low door
  for (let k = 0; k < 3; k++) {
    const f = west(b, HALLS[k][1], HALLS[k + 1][2], HALLS[k][2]), L = f.len, door = flat(3.3, 1.5, 0, 2.7, 0.2);
    f.wall(rect(0, L, FOOT, EAVE), [door], BROWN, 0, 0.24); f.glaze(door, {frame: 'white', depth: 0.24, bar: 0.1, lights: 2, transoms: [1.0, 1.9], rail: true}); f.hood(door, TRIM, 0.18, 0.04);
    f.box(0, L, 5.75, EAVE - 0.05, 0, 0.06, BROWN); f.box(0, L, EAVE, EAVE + 0.28, 0, 0.32, 'white'); f.column(L - 0.15, 0.12, 0, EAVE, 0.07, ZINC, 6);
  }
}

// --- round the yard behind the Bellamystraat ----------------------------------------------------------------------------------------------------------

function courtyard(b: BuildingTools) {
  // the low wing along the fourth hall, under a flat roof with wide eaves; the hall's own wall and gutter show above it
  const wing = west(b, 64.2, 84.8, 107.8), doors = [2.2, 6.6, 11.0, 15.4, 19.8].map((t, i) => flat(t, i % 2 ? 1.5 : 2.2, i % 2 ? 0 : 0.9, 3.4, 0.25));
  wing.wall(rect(0, wing.len, FOOT, 4.9), doors, BROWN, 0, 0.24); for (const h of doors) { wing.glaze(h, {frame: 'white', depth: 0.24, bar: 0.09, lights: h.w > 2 ? 3 : 2, transoms: [2.5], rail: true}); wing.hood(h, TRIM, 0.2, 0.04); if (h.y0) wing.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 0.76, 0.9, 0, 0.09, STONE); }
  const wn = north(b, 107.8, 61.0, 64.2), wd = flat(1.6, 1.3, 0, 2.6); wn.wall(rect(0, 3.2, FOOT, 4.9), [wd], RENDER, 0, 0.2); wn.glaze(wd, {frame: 'frame', depth: 0.2, bar: 0.1, lights: 2, transoms: [1.2, 2.0], rail: true});
  b.add(new T.BoxGeometry(23.6, 0.22, 3.9).translate(96.3, 5.01, -62.75), 'white');
  const over = west(b, 61.0, 84.8, 109.15); over.face(rect(0, over.len, FOOT, EAVE), [], 0, BROWN); over.box(0, over.len, EAVE, EAVE + 0.28, 0, 0.32, 'white');
  // three gables at the back of the yard and the white-corniced workshop between them
  const back = north(b, 84.8, 61.0, 64.2); void back;
  gable(b, HALLS[4]); gable(b, HALLS[5]); gable(b, [89.8, 97.6, 84.8, 93.7], false);
  const f = north(b, 84.8, 80.2, 89.8), wins = [2.2, 4.85, 7.5].map(t => flat(t, 1.35, 6.9, 8.9)), low = flat(4.8, 7.6, 0, 5.0);
  screen(f, [[0, 10.2], [0.85, 10.2], [0.85, 9.7], [8.75, 9.7], [8.75, 10.2], [9.6, 10.2]], [...wins, low], BROWN);
  for (const h of wins) f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.09, lights: 2, transoms: [8.05], rail: true}); dress(f, wins, 0, false, 0.18); f.box(0.85, 8.75, 9.55, 9.95, 0, 0.35, 'white');
  f.glaze(low, {frame: 'white', depth: 0.3, bar: 0.13, lights: 8, transoms: [0.6, 1.3, 2.3, 3.3, 4.25], rail: true}); f.box(0.7, 8.9, 5.0, 5.35, 0, 0.12, ZINC);
}

// --- the house on the Bellamystraat ----------------------------------------------------------------------------------------------------------------------

function bellamystraat(b: BuildingTools) {
  const f = north(b, 112.5, 89.3, 97.8);
  const big = [flat(3.05, 2.45, 6.1, 8.45, 0.35), flat(3.05, 2.45, 9.7, 12.0, 0.35), flat(3.05, 2.1, 13.25, 15.0, 0.35)], slim = [flat(6.85, 1.5, 6.1, 8.35, 0.25), flat(6.85, 1.5, 9.7, 11.9, 0.25)];
  const ground = [1.85, 3.05, 4.2].flatMap((t, i) => { const w = i === 1 ? 0.95 : 0.7; return [flat(t, w, 1.7, 3.3), flat(t, w, 3.6, 4.65)]; }), door = flat(6.85, 1.5, 0.35, 3.3), fan = [6.45, 7.0, 7.55].map(t => flat(t, 0.4, 3.6, 4.7, 0.18));
  screen(f, [[0, 16.55], [1.2, 16.55], [1.2, 16.2], [4.75, 16.2], [4.75, 16.5], [5.55, 16.5], [5.55, 13.3], [8.5, 13.3]], [...big, ...slim, ...ground, door, ...fan], RED, 0, FOOT);
  for (const h of [...big, ...slim]) { const n = h.w > 1.8 ? 3 : 2; f.glaze(h, {frame: 'white', depth: 0.2, bar: 0.1, lights: n, transoms: [h.y0 + (h.y1 - h.y0) * 0.5], rail: true}); for (let i = 0; i < n * 3; i++) if (i % 3) { const t = h.t - h.w / 2 + h.w * i / (n * 3); f.face(rect(t - 0.015, t + 0.015, h.y0 + (h.y1 - h.y0) * 0.5 + 0.05, h.y1 - (h.rise ?? 0) - 0.05), [], -0.13, 'white'); } f.hood(h, TRIM, 0.24, 0.04); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.13, h.y0, 0, 0.09, FLAT); }
  for (const h of ground) if (h.y0 > 3) sash(f, h, h.y0 + 0.09, 0, 3, 2); else f.glaze(h, {frame: 'white', depth: 0.22, bar: 0.08, lights: 1, transoms: [2.55], rail: true});
  f.box(1.15, 4.75, 4.65, 4.95, 0, 0.08, STONE); f.box(1.15, 4.75, 3.3, 3.6, 0, 0.08, STONE); f.box(1.2, 4.7, 1.55, 1.7, 0, 0.1, STONE); f.box(6.0, 7.95, 4.7, 4.95, 0, 0.08, STONE); f.box(6.0, 7.95, 3.3, 3.6, 0, 0.08, STONE);
  f.glaze(door, {frame: 'frame', depth: 0.26, bar: 0.1, lights: 2, transoms: [2.75], rail: true}); f.box(6.12, 6.82, 0.35, 2.65, -0.2, -0.14, 'frame'); f.box(6.88, 7.58, 0.35, 2.65, -0.2, -0.14, 'frame'); f.box(6.0, 7.7, FOOT, 0.35, 0, 0.3, STONE);
  for (const h of fan) f.face(outline(h), [], -0.2, 'dark'); f.box(0, 6.0, FOOT, 0.7, 0, 0.05, BROWN); f.box(7.7, 8.5, FOOT, 0.7, 0, 0.05, BROWN);
  for (const t of [0.95, 5.1]) f.box(t - 0.3, t + 0.3, 12.8, 13.0, 0, 0.16, STONE);
  // attic over the door: a white cornice, tiles and one dormer
  f.box(5.55, 8.5, 13.35, 13.65, 0, 0.45, 'white'); f.quad([5.55, 13.65, 0.3], [8.5, 13.65, 0.3], [8.5, 14.7, -0.8], [5.55, 14.7, -0.8], TILE); f.box(6.45, 7.65, 13.65, 14.75, -1.2, 0.02, RENDER); f.box(6.6, 7.05, 13.85, 14.55, 0.02, 0.05, 'dark'); f.box(7.1, 7.5, 13.85, 14.55, 0.02, 0.05, 'dark'); f.box(6.3, 7.8, 14.75, 14.9, -1.2, 0.25, 'white');
  // body behind the front, and its lower parts along the yard
  const side = east(b, 89.3, 99.6, 112.5), hs = [3.0, 6.4, 9.8].flatMap(t => [flat(t, 1.1, 6.4, 8.2), flat(t, 1.1, 10.0, 11.8)]); side.wall(rect(0, 12.9, FOOT, 13.3), hs, RED, 0, 0.2); for (const h of hs) { f.len; side.glaze(h, {frame: 'white', depth: 0.2, bar: 0.08, lights: 2, transoms: [h.y0 + 1.1], rail: true}); side.box(h.t - 0.65, h.t + 0.65, h.y0 - 0.12, h.y0, 0, 0.08, STONE); }
  const wall = west(b, 97.8, 99.6, 112.5); wall.face(rect(0, 12.9, DEEP, 13.3), [], 0, RED); south(b, 99.6, 89.3, 97.8).face(rect(0, 8.5, FOOT, 13.3), [], 0, RED);
  for (const [q0, q1, y] of [[89.3, 95.0, 15.9]] as const) { east(b, q0, 101, 112.14).face(rect(0, 11.14, 13.3, y), [], 0, RED); west(b, q1, 101, 112.14).face(rect(0, 11.14, 13.3, y), [], 0, RED); south(b, 101, q0, q1).face(rect(0, q1 - q0, 13.3, y), [], 0, RED); roof(b, [[101, y, -q0], [112.14, y, -q0], [112.14, y, -q1], [101, y, -q1]], FLAT); }
  roof(b, [[99.6, 13.3, -89.3], [112.14, 13.3, -89.3], [112.14, 13.3, -97.8], [99.6, 13.3, -97.8]], FLAT);
  const low = east(b, 91.1, 84.8, 99.6); low.face(rect(0, 14.8, FOOT, 5.1), [], 0, BROWN); west(b, 97.7, 84.8, 99.6).face(rect(0, 14.8, DEEP, 5.1), [], 0, BROWN); roof(b, [[84.8, 5.1, -91.1], [99.6, 5.1, -91.1], [99.6, 5.1, -97.7], [84.8, 5.1, -97.7]], FLAT);
}

// --- roofs, and the plain walls nobody sees --------------------------------------------------------------------------------------------------------------------

/** A saddle roof whose ridge runs along the passage (`along`) or into the block, with glass beside the ridge. */
function saddle(b: BuildingTools, along: boolean, u0: number, u1: number, v0: number, v1: number, ridge: number, eave: number, top: number, glass?: [number, number]) {
  const p = (u: number, y: number, v: number): [number, number, number] => along ? [u, y, -v] : [v, y, -u];
  for (const v of [v0, v1]) {
    roof(b, [p(u0, eave, v), p(u1, eave, v), p(u1, top, ridge), p(u0, top, ridge)], TILE);
    if (!glass) continue;
    // separate panes, each a shallow box on the tiles in a white frame
    const n = Math.max(1, Math.round((glass[1] - glass[0]) / 6)), w = (glass[1] - glass[0]) / n, lift = 0.1;
    const at = (k: number) => [top + (eave - top) * k, ridge + (v - ridge) * k] as const, [y0, w0] = at(0.05), [y1, w1] = at(0.5);
    for (let i = 0; i < n; i++) {
      const a = glass[0] + i * w + 0.08, e = glass[0] + (i + 1) * w - 0.08, hi = [p(a, y0 + lift, w0), p(e, y0 + lift, w0), p(e, y1 + lift, w1), p(a, y1 + lift, w1)], lo = [p(a, y0, w0), p(e, y0, w0), p(e, y1, w1), p(a, y1, w1)];
      roof(b, hi, 'glass');
      const m = [0, 1, 2].map(x => hi.reduce((q, r) => q + r[x], 0) / 4), f: number[] = [];
      for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, A = new T.Vector3(...hi[k]), B = new T.Vector3(...hi[q]), C = new T.Vector3(...lo[q]), D = new T.Vector3(...lo[k]), out = B.clone().sub(A).cross(D.clone().sub(A)).dot(A.clone().sub(new T.Vector3(m[0], m[1], m[2]))) > 0; for (const V of out ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) f.push(V.x, V.y, V.z); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, 'white');
    }
  }
}
/** A plain closed block standing on or among the roofs. */
function block(b: BuildingTools, s0: number, s1: number, q0: number, q1: number, y0: number, y1: number, c: Col) {
  for (const f of [north(b, s1, q0, q1), south(b, s0, q0, q1), east(b, q0, s0, s1), west(b, q1, s0, s1)]) f.face(rect(0, f.len, y0, y1), [], 0, c);
  roof(b, [[s0, y1, -q0], [s1, y1, -q0], [s1, y1, -q1], [s0, y1, -q1]], FLAT);
}
const level = (b: BuildingTools, s0: number, s1: number, q0: number, q1: number, y: number) => roof(b, [[s0, y, -q0], [s1, y, -q0], [s1, y, -q1], [s0, y, -q1]], FLAT);

function roofs(b: BuildingTools) {
  level(b, 17.3, 127.2, 21.1, 22.12, EAVE);
  for (const [q, q1, s, ridge] of HALLS) saddle(b, true, q === 89.8 ? 47.9 : 17.3, s - 0.3, Math.max(q, 22.12), q1, ridge, EAVE, RIDGE, [s < 100 ? 50 : 56, s - 5]);
  level(b, 77.6, 84.44, 80.2, 89.8, 9.5); for (const [q, f] of [[80.2, east(b, 80.2, 77.6, 84.8)], [89.8, west(b, 89.8, 77.6, 84.8)]] as const) { void q; f.face(rect(0, f.len, EAVE - 0.6, 9.7), [], 0, BROWN); } south(b, 77.6, 80.2, 89.8).face(rect(0, 9.6, EAVE - 0.6, 9.7), [], 0, BROWN);
  // the passage hall, with its two glazed lanterns
  level(b, 36.75, 123.7, 0, 21.1, 7.35); saddle(b, true, 38, 122, 4, 8, 6, 7.4, 9.6, [39, 121]); saddle(b, true, 38, 122, 14, 18, 16, 7.4, 9.6, [39, 121]);
  for (const [q0, q1, c] of [[4, 8, 6], [14, 18, 16]]) for (const f of [north(b, 122, q0, q1), south(b, 38, q0, q1)]) f.tris([[0, 7.35, 0], [f.len, 7.35, 0], [c - q0, 9.6, 0]], RENDER);
  west(b, 21.1, 36.75, 123.7).face(rect(0, 86.95, EAVE - 0.4, 7.35), [], 0, BROWN);
  // the castle, the offices and the two halls behind the gateways
  level(b, 123.7, 129.84, 0.36, 21.1, 11.0); south(b, 123.7, 0, 21.1).face(rect(0, 21.1, 7, 11.0), [], 0, BROWN);
  level(b, 29.5, 36.75, 0.36, 21.1, 9.2); north(b, 36.75, 0, 21.1).face(rect(0, 21.1, 7, 11.4), [], 0, RED); west(b, 21.1, 29.5, 36.75).face(rect(0, 7.25, EAVE - 0.4, 9.2), [], 0, BROWN); south(b, 29.5, 0.36, 21.1).face(rect(0, 20.74, 7, 9.2), [], 0, BROWN);
  saddle(b, false, 0.36, 21.6, 17.3, 29.5, 23.4, 7.0, 10.6, [3, 20]); west(b, 21.6, 17.3, 29.5).face([[0, 5.8], [12.2, 5.8], [12.2, 7.0], [6.1, 10.6], [0, 7.0]], [], 0, BROWN);
  saddle(b, false, 0.36, 95.5, 6.0, 17.3, 11.65, 7.0, 10.6, [4, 60]); west(b, 95.5, 6.0, 17.3).face([[0, DEEP], [11.3, DEEP], [11.3, 7.0], [5.65, 10.6], [0, 7.0]], [], 0, BROWN);
  level(b, 0, 6.0, 1.6, 13.4, 11.2); east(b, 1.6, 0, 6.0).face(rect(0, 6, 9, 11.2), [], 0, RED); west(b, 13.4, 0, 6.0).face(rect(0, 6, 4, 11.2), [], 0, RED); level(b, 0, 6.0, 0.36, 1.6, 9.45); level(b, 0, 6.0, 13.4, 23.3, 5.0);
  block(b, -7.6, 6.0, 23.3, 51.1, DEEP, 9.4, RED); saddle(b, false, 51.1, 102.0, -7.1, 6.0, -0.7, 6.2, 9.8, [56, 98]);
  south(b, -7.1, 51.1, 102.0).face(rect(0, 50.9, DEEP, 6.2), [], 0, BROWN); west(b, 102.0, -7.1, 6.0).face([[0, DEEP], [13.1, DEEP], [13.1, 6.2], [6.7, 9.8], [0, 6.2]], [], 0, BROWN);
  // cinema boxes and plant on the southern halls
  block(b, 17.3, 54, 24, 40.5, 6, 11.9, RENDER); block(b, 30.2, 48, 62.5, 79, 6, 11.8, RENDER); block(b, 17.3, 29.8, 42, 80, 6, 11.6, RENDER);
}
function hiddenWalls(b: BuildingTools) {
  // the last hall is wider at its south end, and a flat block closes the corner (3DBAG)
  saddle(b, true, 17.32, 47.9, 89.8, 101.6, 95.5, EAVE, 9.8); west(b, 101.6, 17.32, 47.9).face(rect(0, 30.58, DEEP, EAVE), [], 0, BROWN);
  north(b, 47.9, 89.8, 101.6).face([[0, EAVE], [7.8, EAVE], [7.8, DEEP], [11.8, DEEP], [11.8, EAVE], [5.7, 9.8]], [], 0, BROWN);
  south(b, 17.32, 89.8, 101.6).face([[0, EAVE], [11.8, EAVE], [6.1, 9.8]], [], 0, BROWN);
  block(b, 5.9, 17.35, 95.3, 101.9, DEEP, 8.7, RED);
  north(b, 6, 51.1, 102).face(rect(0, 50.9, DEEP, 6.2), [], 0, BROWN); north(b, 6, 1.6, 13.4).face(rect(0, 11.8, 4, 11.2), [], 0, RED);
  south(b, 0, 0, 23.3).face(rect(0, 23.3, FOOT - 0.6, 5.0), [], 0, RED); south(b, 0, 0, 13.4).face(rect(0, 13.4, 5.0, 11.2), [], 0, RED);
 west(b, 97.6, 47.9, 84.8).face(rect(0, 36.9, DEEP, EAVE), [], 0, BROWN);
}
