import type {BuildingTools} from './cultural-builders';
import {beamLetters} from './arcade-kit';
import {Bow, Front, openShop, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {doorHole, drawCells, flat, rowPlan, sash, stairDoor, type Cell, type Door} from './shop-row-kit';

/**
 * Kinkerstraat 109-161 (13 BAG panden, 1989), between the Bilderdijkstraat side and the market square: brown brick on a two-storey arcade.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall: recording_2025-06-30_05-16-46_00422, _00421, _00418, _00414,
 * _00412, _00408, _00407, _00403, _00400 (Kinkerstraat, nine overlapping crops, and the same on the shops' own line 3 m back),
 * recording_2025-07-31_10-53-44_00439 (east side), b_20241129_0829_Track03_Sphere_00212 (east corner),
 * b_20241211_0838_Track43_Sphere_00042 and _00043 (west corner and side). Heights are above the pavement, half a metre over their zero.
 * The front is the same from both ends to its middle: blue-grey stone piers every 5.71 m through two storeys, shops 3 m back, a gallery with
 * concrete posts over them, then paired and wide white windows, three open stair slots and a middle one under a curved brick bay, concrete
 * hoods over the top windows, and a white glazed bay tower stepping back at each corner. Outline: BAG. Heights: 3DBAG.
 * The court has no public view: its steps are 3DBAG's, its plain windows inferred. On the west side the market stalls hide the ground floor.
 */
const C = {
  brick: 'brick', conc: 'concrete', white: 'stone', frame: 'frame', door: 'blue', ink: 'paintBlack', iron: 'bronze', roof: 'slate', paving: 'ochre', pier: 'copper', timber: 'red',
} as const satisfies Record<string, Col>;
/** t along the front from its left end, o out of it. */
const G = rowPlan([50.966, -30.297], [-60.258, 17.056]);
const L = 120.885, MID = L / 2, TOP = 14.55, TOWER = 14.0, SOFFIT = 3.15, STONE = 6.0, FOOT = 6.45, BACK = -3;
/** A place left of the middle and its mirror image. */
const both = (...ts: number[]) => ts.flatMap(t => [t, L - t]).sort((a, b) => a - b);
const PIERS = both(0.35, ...Array.from({length: 10}, (_, k) => MID - 1.3 - 5.71 * k)), POSTS = both(...Array.from({length: 9}, (_, k) => MID - 4.16 - 5.71 * k));
const PAIRS = both(...Array.from({length: 9}, (_, k) => MID - 9.85 - 5.735 * k)), SLOTS = both(26.05, 43.3), MIDDLE = MID;
const near = (t: number, ts: number[], d: number) => ts.some(x => Math.abs(x - t) < d);

export function buildKinkerstraat109(_w: number, _d: number, b: BuildingTools) {
  const F = new Front(b, G(0), G(L)); mass(b); front(F); drum(F); arcade(b, F); towers(b); east(b); west(b);
}

// ---- mass, court --------------------------------------------------------------------------------------------------------------------------------
function mass(b: BuildingTools) {
  const main: P2[] = [G(0), G(L), G(L, -3.02), G(123.76, -3.04), G(123.75, -13.99), G(111.65, -13.93), G(111.65, -7), G(9.63, -7), G(9.63, -20.98), G(-2.86, -20.98), G(-2.86, -2.98), G(0, -2.98)];
  const cells: Cell[] = [flat(main, TOP, C.roof, C.brick), flat([G(9.63, -7), G(111.65, -7), G(111.65, -9.7), G(9.63, -9.7)], 11.5, C.roof, C.brick),
    flat([G(9.63, -9.7), G(111.65, -9.7), G(111.65, -19.9), G(9.63, -20.98)], 3.6, C.roof, C.brick, true), flat([G(59.4, -9.72), G(62.4, -9.72), G(62.4, -13.6), G(59.4, -13.6)], 17.2, C.roof, C.brick, true),
    flat([G(-2.86, -20.98), G(7.75, -20.98), G(7.74, -27.1), G(4.83, -27.1), G(-2.85, -26.17), G(-2.0, -26.17), G(-2.0, -24.08), G(-2.85, -24.08)], TOP, C.roof, C.brick),
    flat([G(-2.85, -26.17), G(4.83, -27.1), G(4.83, -32.71), G(-2.87, -32.72)], TOP, C.roof, C.brick)];
  const streets: [P2, P2][] = [[G(0), G(L)], [G(0), G(0, -2.98)], [G(L), G(L, -3.02)], [G(-2.86, -2.98), G(0, -2.98)], [G(L, -3.02), G(123.76, -3.04)], [G(123.76, -3.04), G(123.75, -13.99)], [G(-2.86, -2.98), G(-2.86, -24.08)], [G(-2.85, -24.08), G(-2.0, -24.08)], [G(-2, -24.08), G(-2, -26.17)], [G(-2, -26.17), G(-2.85, -26.17)], [G(-2.85, -26.17), G(-2.87, -32.72)]];
  drawCells(b, cells, streets, {rows: [[1.2, 2.7], [4.1, 5.7], [6.95, 8.6], [9.75, 11.4], [12.4, 14.0]], frame: C.frame, w: 2.0, pitch: 3.4, above: true});
  // returns of the front over the arcade, and the coping along the streets
  for (const [a, e] of [[G(0, -2.98), G(0)], [G(L), G(L, -3.02)]]) { const f = new Front(b, a, e); f.wall(rect(0, f.len, SOFFIT, TOP), [], C.brick); }
  for (const [a, e, y] of [[G(-2.86, -2.98), G(0, -2.98), TOP], [G(L, -3.02), G(123.76, -3.04), TOP]] as [P2, P2, number][]) { const f = new Front(b, a, e), left = a[0] > 0; f.wall(rect(0, f.len, SOFFIT, y), [], C.brick); f.wall(left ? rect(0, 1.0, 0, SOFFIT) : rect(f.len - 1.0, f.len, 0, SOFFIT), [], C.brick); }
  const cope = (line: P2[]) => line.slice(1).forEach((q, i) => { const f = new Front(b, line[i], q); f.prism(rect(-0.05, f.len + 0.05, TOP - 0.06, TOP + 0.12), -0.3, 0.07, C.ink); });
  cope([G(-2.85, -24.08), G(-2.86, -2.98), G(0, -2.98), G(0), G(L), G(L, -3.02), G(123.76, -3.04), G(123.75, -13.99)]); cope([G(-2.87, -32.72), G(-2.85, -26.17)]);
}

// ---- windows ------------------------------------------------------------------------------------------------------------------------------------
type Win = [t: number, w: number, y0: number, y1: number, lights?: number];
const hole = ([t, w, y0, y1]: Win): Hole => ({t, w, y0, y1});
/** White window with small lights below, side by side sashes above and a roller box on its head. */
function win(F: Front, v: Win) {
  const [t, w, y0, y1, n = 2] = v; sash(F, hole(v), {split: 0.24, bars: [n - 1, n - 1], edge: 0.08}); F.box(t - w / 2, t + w / 2, y1 - 0.16, y1, -0.07, 0.03, C.frame); F.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y1, y1 + 0.1, 0, 0.07, C.conc);
}
const hood = (F: Front, t: number, w = 1.62, y = 14.2) => F.prism([[t - w / 2, y], [t + w / 2, y], [t + w / 2, y + 0.16], [t - w / 2, y + 0.16]], -0.05, 0.8, C.conc);

// ---- Kinkerstraat ----------------------------------------------------------------------------------------------------------------------------------
function front(F: Front) {
  const wins: Win[] = [];
  for (const c of PAIRS) {
    const slot = near(c, SLOTS, 2.4), out = c < MID ? 1 : -1; // beside a stair slot a single window stands on the side of the middle
    for (const k of [-1, 1]) wins.push([c + k * 1.23, 1.32, 12.35, 14.05]);
    if (slot) wins.push([c + out * 1.55, 1.35, 9.72, 11.5], [c + out * 1.55, 1.35, 6.98, 8.85]); else { wins.push([c, 2.72, 9.72, 11.5, 4]); for (const k of [-1, 1]) wins.push([c + k * 1.15, 1.8, 6.98, 8.85]); }
  }
  for (const c of both(MID - 4.18)) { wins.push([c, 2.72, 9.72, 11.45, 4]); for (const k of [-1, 1]) wins.push([c + k * 1.15, 1.8, 6.98, 8.85]); }
  const slots = [...SLOTS, MIDDLE].map((t): Hole => ({t, w: 1.45, y0: FOOT + 0.05, y1: 11.7}));
  F.wall(rect(0, L, FOOT, TOP), [...wins.map(hole), ...slots], C.brick, 0, 0.17); wins.forEach(v => { win(F, v); if (v[2] > 12) hood(F, v[0]); });
  for (const h of slots) { // the open stair, glazed at the back
    F.rim(outline(h), -1.5, -0.17, C.brick, true); F.face(outline(h), [rect(h.t - 0.5, h.t + 0.5, h.y0 + 0.1, 11.2)], -1.5, C.conc); F.patch(h.t - 0.5, h.t + 0.5, h.y0 + 0.1, 11.2, -1.56, 'glass'); for (const y of [7.3, 8.6, 9.9]) F.box(h.t - 0.5, h.t + 0.5, y, y + 0.09, -1.55, -1.47, C.frame); F.box(h.t - 0.04, h.t + 0.04, h.y0 + 0.1, 11.2, -1.55, -1.47, C.frame);
  }
  for (const t of both(0.55)) for (const y of [8.7, 11.4, 14.1]) F.box(t - 0.14, t + 0.14, y - 0.12, y + 0.12, 0, 0.09, C.conc); // wall lamps
}
/** The curved brick bay over the middle, six windows on a concrete edge. */
function drum(F: Front) {
  const B = new Bow(F, MID - 7.1, MID + 7.1, 2.15), n = 6, w = 1.5, y0 = 12.35, y1 = 14.05, holes = Array.from({length: n}, (_, k): Hole => ({t: B.len * (k + 0.5) / n, w, y0, y1}));
  B.wall(11.75, TOP, holes, C.brick, 0.17); B.plate(11.5, 0.05, false, C.conc); B.box(0, B.len, 11.5, 11.78, -0.02, 0.06, C.conc); B.box(0, B.len, TOP - 0.06, TOP + 0.12, -0.25, 0.07, C.ink); B.plate(TOP + 0.02, -0.02, true, C.roof);
  for (const h of holes) {
    const [a, e] = [h.t - w / 2, h.t + w / 2]; B.patch(a, e, y0, y1, -0.14, 'glass');
    for (const [p, q] of [[a, a + 0.08], [h.t - 0.035, h.t + 0.035], [e - 0.08, e]]) B.box(p, q, y0, y1, -0.14, -0.06, C.frame); for (const [p, q] of [[y0, y0 + 0.08], [y0 + 0.4, y0 + 0.47], [y1 - 0.18, y1]]) B.box(a, e, p, q, -0.14, -0.055, C.frame);
    B.box(a - 0.05, e + 0.05, y1, y1 + 0.1, 0, 0.07, C.conc);
  }
}

// ---- arcade and gallery --------------------------------------------------------------------------------------------------------------------------------
/** Shops along the set-back line, from jamb to jamb: letters on the gallery beam for the two that carry them there. */
const SHOPS: [number, number, boolean?][] = [[1.35, 7.35], [7.95, 18.75], [19.45, 28.2, true], [28.5, 35.7, true], [36.35, 41.55], [42.4, 50.3], [50.6, 56.55], [63.1, 72.4], [73.1, 78.4], [79.0, 84.3, true], [84.75, 90.0], [90.65, 95.55], [96.2, 101.6], [102.1, 118.6]];
function arcade(b: BuildingTools, F: Front) {
  const S = new Front(b, G(-1.86, BACK), G(122.78, BACK)), k = 1.86, wall = -1.5, end = 7.72 - 0.3, H = 3.02; // S counts from the glazed corner
  // piers through both storeys, the stone beam over them, concrete posts on the gallery
  for (const t of PIERS) { F.prism(rect(t - 0.3, t + 0.3, 0, STONE), -0.62, 0.03, C.pier); }
  F.prism(rect(-0.06, L + 0.06, STONE, FOOT + 0.02), -0.4, 0.05, C.pier); for (const t of POSTS) F.prism(rect(t - 0.2, t + 0.2, 3.75, STONE), -0.42, -0.02, C.conc);
  const slab = (y: number, up: boolean, o0: number, o1: number, c: Col) => F.tris(up ? [[0, y, o1], [L, y, o1], [L, y, o0], [0, y, o1], [L, y, o0], [0, y, o0]] : [[0, y, o0], [L, y, o0], [L, y, o1], [0, y, o0], [L, y, o1], [0, y, o1]], c);
  slab(SOFFIT, false, BACK, 0, C.conc); slab(3.72, true, wall, 0, C.conc); slab(STONE, false, wall, 0, C.conc);
  roof(b, [[...G(-1.86, BACK)], [...G(122.78, BACK)], [...G(122.78, 0)], [...G(-1.86, 0)]].map(([x, z]) => [x, 0.05, z] as [number, number, number]), C.paving);
  const gates = PIERS.slice(1).map((e, i): P2 => [PIERS[i] + 0.3, e - 0.3]);
  // gallery: its back wall with doors and windows, edge beam and railing in every bay; the end bays are closed with light panels
  const wins = [...POSTS.slice(1, -1), ...both(...POSTS.filter(t => t < MID).map(t => t + 2.75))].filter(t => t > 9 && t < L - 9 && !near(t, [MID], 2)).flatMap((t): Win[] => near(t, POSTS, 0.1) ? [] : [[t, 1.6, 4.55, 5.75]]), doors = POSTS.map((t): Door => ({t: t - 0.95, w: 0.85, c: C.door}));
  const rear = new Front(b, F.at(0, wall), F.at(L, wall)), cut = [...wins.map(hole), ...doors.map((d): Hole => ({t: d.t, w: 0.85, y0: 3.75, y1: 5.75})), {t: MID, w: 1.0, y0: 3.75, y1: 5.75}];
  rear.wall(rect(0, L, 3.7, STONE), cut, C.brick, 0, 0.15); wins.forEach(v => sash(rear, hole(v), {split: 0.24, bars: [1, 1], edge: 0.08}));
  for (const h of cut.slice(wins.length)) { rear.patch(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.14, C.door); rear.box(h.t - h.w / 2 + 0.12, h.t + h.w / 2 - 0.12, 4.7, 5.5, -0.14, -0.08, C.frame); }
  gates.forEach(([a, e], i) => {
    if (i === 0 || i === gates.length - 1) {
      const m = (a + e) / 2, ts = i ? [m - 1.4, m + 1.4] : [m - 1.4, m + 1.4], v = ts.map((t): Win => [t, 1.5, 4.35, 5.6]); F.wall(rect(a, e, 3.0, STONE), v.map(hole), C.white, -0.18, 0.15);
      for (const x of v) sash(F, hole(x), {split: 0.24, bars: [1, 1], edge: 0.08, o: -0.18}); F.box(a, e, 2.98, 3.14, -0.5, -0.12, C.conc); for (const t of [a + 0.6, m, e - 0.6]) F.box(t - 0.02, t + 0.02, 3.15, STONE, -0.18, -0.14, C.conc); return;
    }
    if (Math.abs((a + e) / 2 - MID) < 0.5) return;
    F.box(a, e, SOFFIT, 3.75, -0.25, 0, C.conc); F.box(a, e, 4.76, 4.83, -0.14, -0.06, C.frame); for (const y of [3.95, 4.15, 4.35, 4.55]) F.box(a, e, y, y + 0.03, -0.115, -0.085, C.frame);
    const n = Math.round((e - a) / 1.3); for (let q = 0; q <= n; q++) { const t = a + 0.04 + (e - a - 0.08) * q / n; F.box(t - 0.03, t + 0.03, 3.75, 4.76, -0.13, -0.07, C.frame); }
  });
  { // the rounded balcony between the two middle piers
    const B = new Bow(F, MID - 0.98, MID + 0.98, 0.8, -0.1); B.box(0, B.len, SOFFIT, 3.75, -0.05, 0, C.conc); B.plate(SOFFIT, 0, false, C.conc); B.plate(3.75, 0, true, C.conc); B.box(0, B.len, 4.78, 4.84, -0.07, 0, C.frame); for (let i = 0; i <= 16; i++) { const s = 0.02 + (B.len - 0.04) * i / 16; B.box(s - 0.015, s + 0.015, 3.75, 4.78, -0.05, -0.02, C.frame); }
  }
  // the shops' line: open bays between concrete jambs under a dark fascia, the flats' entrance in the middle, fixed glass round the corners
  const entry: Door[] = [{t: MID + k, w: 1.05, y: 2.2, top: 2.75, c: C.door, frame: C.frame, glass: true}], side = both(MID - 1.75).map((t): Hole => ({t: t + k, w: 1.7, y0: 0.6, y1: 2.6})), corner = [pane(-1.78, 1.05), pane(118.95, 122.7)].map(([a, e]): Hole => ({t: (a + e) / 2 + k, w: e - a, y0: 0.35, y1: 2.9}));
  const open = SHOPS.map(([a, e]) => rect(a + k, e + k, 0.1, H)), fixed = [...entry.map(doorHole), ...side, ...corner].map(h => outline(h));
  S.face(rect(0, S.len, 0, SOFFIT), [...open, ...fixed], 0, C.conc); for (const r of fixed) S.rim(r, -0.24, 0, C.conc, true); stairDoor(S, entry[0]);
  for (const h of side) { S.face(outline(h), [], -0.12, C.timber); for (let y = 0.9; y < 2.5; y += 0.4) S.box(h.t - 0.85, h.t + 0.85, y, y + 0.05, -0.12, -0.08, C.conc); }
  for (const h of corner) { S.face(outline(h), [], -0.12, 'glass'); for (const t of [h.t - h.w / 2, h.t - 0.05, h.t + h.w / 2 - 0.08]) S.box(t, t + 0.08, h.y0, h.y1, -0.12, -0.04, C.ink); }
  SHOPS.forEach(([a, e, beam]) => openShop(S, a + k, e + k, [0.1, H], C.conc, undefined, {setbackM: 3, ...(beam ? {signs: beamLetters(3.22, 3.68, 0.02, 3, '#aba99f')} : {})}));
  for (const [a, e] of gates) for (const t of [a + (e - a) / 4, a + 3 * (e - a) / 4]) F.box(t - 0.1, t + 0.1, SOFFIT - 0.05, SOFFIT, -1.6, -1.4, C.frame);
}
const pane = (a: number, e: number): P2 => [a, e];

// ---- corner towers ---------------------------------------------------------------------------------------------------------------------------------------
function towers(b: BuildingTools) {
  for (const right of [false, true]) {
    const ring: P2[] = right ? [G(L, -1.05), G(122.77, -1.05), G(122.78, -3.03)] : [G(-1.86, -2.97), G(-1.8, -1.1), G(0, -1.1)], back = right ? G(L, -3.03) : G(0, -2.97), y3 = (p: P2, y: number) => [p[0], y, p[1]] as [number, number, number];
    roof(b, [...ring, back].map(p => y3(p, TOWER - 0.02)), C.roof);
    { const q = [...ring, back].map(p => y3(p, 3.02)), f = new Front(b, ring[0], ring[1]); const inv = (v: [number, number, number]): [number, number, number] => { const [ux, uz] = [(f.e[0] - f.a[0]) / f.len, (f.e[1] - f.a[1]) / f.len], x = v[0] - f.a[0], z = v[2] - f.a[1]; return [x * ux + z * uz, v[1], -x * uz + z * ux]; }; const p = q.map(inv); f.tris([p[0], p[2], p[1], p[0], p[3], p[2]], C.conc); }
    ring.slice(1).forEach((q, i) => {
      const f = new Front(b, ring[i], q), l = f.len, glass: Hole[] = [0, 1, 2, 3].map(k => ({t: l / 2, w: l - 0.16, y0: 4.02 + k * 2.68, y1: 5.55 + k * 2.68})); f.wall(rect(0, l, 3.02, TOWER), glass, C.white, 0, 0.12);
      glass.forEach((h, k) => { sash(f, h, {split: 0.27, bars: [1, 1], edge: 0.07}); f.box(-0.03, l + 0.03, h.y1 + 0.12, h.y1 + 0.2, 0, 0.05, C.ink); if (k < 3) f.box(l / 2 - 0.015, l / 2 + 0.015, h.y1 + 0.2, h.y1 + 1.15, 0, 0.03, C.conc); });
      f.box(l / 2 - 0.015, l / 2 + 0.015, 3.04, 4.0, 0, 0.03, C.conc); f.box(-0.05, l + 0.05, TOWER - 0.1, TOWER + 0.06, -0.2, 0.08, C.white);
    });
  }
}

// ---- sides --------------------------------------------------------------------------------------------------------------------------------------------------
/** Concrete balcony on corbels with an upright-barred railing. */
function deck(F: Front, a: number, e: number, y: number, out: number) {
  F.prism(rect(a, e, y - 0.24, y), 0, out, C.conc); F.box(a, e, y + 0.94, y + 1.02, out - 0.1, out - 0.02, C.conc);
  for (const t of [a + 0.03, e - 0.03]) { F.box(t - 0.03, t + 0.03, y + 0.94, y + 1.02, 0, out - 0.1, C.conc); const n = Math.round(out / 0.2); for (let i = 1; i < n; i++) F.box(t - 0.015, t + 0.015, y, y + 0.94, out * i / n - 0.015, out * i / n + 0.015, C.conc); }
  const n = Math.round((e - a) / 0.17); for (let i = 0; i <= n; i++) { const t = a + 0.03 + (e - a - 0.06) * i / n; F.box(t - 0.018, t + 0.018, y, y + 0.94, out - 0.08, out - 0.045, C.conc); }
  for (const t of [a + 0.3, e - 0.3]) F.run([[0, y - 0.75], [0.12, y - 0.72], [Math.min(0.9, out * 0.6), y - 0.24], [0, y - 0.24]], t - 0.12, t + 0.12, C.conc);
}
const plain = (F: Front, v: Win[], extra: Hole[] = [], y0 = 0) => { F.wall(rect(0, F.len, y0, TOP), [...v.map(hole), ...extra], C.brick, 0, 0.17); v.forEach(x => win(F, x)); };
const LEVELS: P2[] = [[3.95, 5.7], [6.72, 8.5], [9.42, 11.1], [12.3, 13.95]];
function east(b: BuildingTools) {
  { // the wing at the back, two hoods on its roof line
    const F = new Front(b, G(-2.87, -32.72), G(-2.85, -26.17)), l = [1.45, 3.2, 5.05];
    plain(F, [...l.map((t): Win => [t, 1.25, 1.35, 3.0]), [1.7, 1.35, 3.95, 5.6], [3.2, 0.75, 3.5, 5.6, 1], [4.85, 1.35, 3.95, 5.6], [2.15, 1.7, 6.72, 8.5], [4.4, 1.7, 6.72, 8.5], [3.25, 2.65, 9.42, 11.1, 4], [2.1, 1.3, 12.3, 13.95], [4.5, 1.3, 12.3, 13.95]]); hood(F, 2.1); hood(F, 4.5);
  }
  { // glazed stair in the slot between wing and block
    const F = new Front(b, G(-2, -26.17), G(-2, -24.08)), g: Hole = {t: 1.05, w: 1.3, y0: 2.75, y1: 13.6}, d: Door = {t: 1.05, w: 1.0, y: 2.2, top: 2.6, c: C.door}; F.wall(rect(0, F.len, 0, TOP), [g, doorHole(d)], C.brick, 0, 0.22); F.face(outline(g), [], -0.135, 'glass'); stairDoor(F, d);
    for (let y = 2.75; y < 13.7; y += 1.35) F.box(0.4, 1.7, y, y + 0.08, -0.135, -0.05, C.frame); for (const t of [0.44, 1.05, 1.66]) F.box(t - 0.04, t + 0.04, 2.75, 13.6, -0.135, -0.05, C.frame);
    for (const [a, e] of [[G(-2.85, -26.17), G(-2, -26.17)], [G(-2, -24.08), G(-2.85, -24.08)]]) { const f = new Front(b, a, e); f.wall(rect(0, f.len, 0, TOP), [], C.brick); }
  }
  // the long side: garages, two blue doors, the corner shop; balconies in three lengths
  const F = new Front(b, G(-2.85, -24.08), G(-2.86, -2.98)), at: [number, number, number?][] = [[1.75, 1.35], [4.95, 1.7], [7.2, 1.75], [11.3, 2.5, 3], [14.1, 1.35], [16.3, 1.3]], top = [1.75, 4.95, 7.2, 10.05, 12.1, 14.05, 16.35], low: [number, number][] = [[2.0, 2.25], [5.05, 2.6]], open: P2 = [15.75, 19.45];
  const doors: Door[] = [8.3, 10.05].map(t => ({t, w: 0.95, y: 2.1, top: 2.55, c: C.door, frame: C.frame})), grey: Hole = {t: 13.0, w: 3.1, y0: 0.08, y1: 2.55};
  plain(F, [...LEVELS.slice(0, 3).flatMap(([a, e]) => at.map(([t, w, n]): Win => [t, w, a, e, n])), ...top.map((t): Win => [t, 1.35, 12.3, 13.95])], [...low.map(([t, w]): Hole => ({t, w, y0: 0.08, y1: 2.55})), grey, ...doors.map(doorHole), {t: (open[0] + open[1]) / 2, w: open[1] - open[0], y0: 0.1, y1: 2.72}]); hood(F, 4.95);
  for (const [t, w] of low) { F.patch(t - w / 2, t + w / 2, 0.08, 2.55, -0.16, C.ink); for (let k = 1; k < 9; k++) F.box(t - w / 2 + w * k / 9 - 0.015, t - w / 2 + w * k / 9 + 0.015, 0.08, 2.55, -0.16, -0.12, C.iron); for (const y of [0.8, 1.6]) F.box(t - w / 2, t + w / 2, y, y + 0.05, -0.16, -0.115, C.iron); }
  F.patch(grey.t - 1.55, grey.t + 1.55, 0.08, 2.55, -0.16, C.ink); F.box(12.0, 13.1, 0.95, 2.1, -0.16, -0.1, C.frame); F.patch(12.08, 13.02, 1.03, 2.02, -0.055, 'glass'); F.box(13.45, 14.35, 0.1, 2.4, -0.16, -0.11, C.iron);
  doors.forEach(d => stairDoor(F, d)); openShop(F, ...open, [0.1, 2.72], C.brick, 3.5); F.box(open[0] - 0.05, open[1] + 0.05, 2.72, 3.05, 0, 0.1, C.ink); F.box(9.17, 9.27, 0, TOP, 0, 0.09, C.conc);
  for (const y of [6.28, 9.0]) { deck(F, 6.1, 9.0, y, 1.3); deck(F, 9.35, 14.6, y, 1.9); deck(F, 14.95, 18.1, y, 1.55); } deck(F, 14.95, 18.1, 3.6, 1.4);
}
function west(b: BuildingTools) {
  const F = new Front(b, G(123.76, -3.04), G(123.75, -13.99)), at = [3.95, 6.6, 9.3], d: Door = {t: 9.6, w: 1.0, y: 2.1, top: 2.55, c: C.door};
  plain(F, [...LEVELS.flatMap(([a, e]) => at.map((t): Win => [t, 1.5, a, e])), [3.6, 1.7, 1.0, 2.6], [6.4, 1.7, 1.0, 2.6]], [doorHole(d)]); stairDoor(F, d);
  for (const y of [3.6, 6.28, 9.0]) deck(F, 2.9, 5.4, y, 1.5); for (const y of [6.28, 9.0]) deck(F, 5.75, 10.4, y, 1.75);
}
