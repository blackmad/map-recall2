import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './maranathakerk-footprints.json';

/**
 * Maranathakerk (1955), Rivierenbuurt: an eight-sided hall of red brick between concrete corner piers under a low tent roof, with tall steel
 * windows on three sides, a scratched picture in grey tones on the north-east side, a gabled canopy on brick piers at the entrance and a flat
 * wing of rooms behind. Seven sides of the hall and the street fronts of the wing are measured on panoramas of 2024 and 2025 laid flat, plan on
 * the register, heights on the national height scan. The court and south walls of the wing stand close to flats; their windows are inferred.
 *
 * Axes: the hall's own, `u` towards the east-north-east, `v` towards the north-north-west, y = 0 is the pavement (0.5 m above NAP).
 */
const C = {brick: 'brick', pier: 'concrete', white: 'white', glass: 'glass', roof: 'copper', flat: 'pink', dark: 'dark', ink: 'greyBrick', chalk: 'stone', zinc: 'ochre', door: 'bronze'} as const;
const A = 11.25, H = 11.55, CROWN = 12.05, APEX = 16, h0 = A * Math.tan(Math.PI / 8);
/** Corner k of the hall, counter-clockwise from the south end of the east side. */
const RING: P2[] = [[A, -h0], [A, h0], [h0, A], [-h0, A], [-A, h0], [-A, -h0], [-h0, -A], [h0, -A]];

export function buildMaranathakerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [122160.2, 483943.7], -13);
  const poly = (p: [number, number, number][], c: Col) => { const s = p.map(([u, v, y]) => { const g = at(u, v); return [g[0], y, g[1]]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.slice(2).flatMap((q, i) => [s[0], s[i + 1], q]).flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  const flat = (r: P2[], y: number, c: Col = C.flat) => deck(b, r.map(p => at(...p)), y, c);
  const pane = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights, transoms, bar: 0.05, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0 + 0.04, -0.05, 0.08, C.pier); };
  const M = h0;

  // ==== Hall: eight equal sides
  RING.forEach((p, k) => {
    const f = wall(p, RING[(k + 1) % 8]), L = f.len, glassy = k === 7 || k === 5 || k === 3, big = opening(M - 3.12, M + 3.12, 3.62, 11), vents = k === 6 ? [opening(1.7, 2.4, 9.3, 10.3), opening(5.6, 6.2, 7.6, 8.4)] : [];
    f.wall(rect(0, L, 0, H), glassy ? [big] : vents, C.brick, 0, 0.3); vents.forEach(h => { f.blind(h, C.dark, 0.12); for (const q of [0.25, 0.5, 0.75]) f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + q * (h.y1 - h.y0) - 0.03, h.y0 + q * (h.y1 - h.y0) + 0.03, -0.13, -0.05, C.white); });
    if (glassy) {
      f.blind(big, C.glass, 0.26); const bar = (a: number, z: number, y0: number, y1: number, o = -0.12) => f.box(a, z, y0, y1, -0.27, o, C.white);
      for (const s of [-1, 1]) { const a = s < 0 ? big.t - 3.12 : big.t + 0.1, z = s < 0 ? big.t - 0.1 : big.t + 3.12, m = (a + z) / 2; bar(a, a + 0.09, big.y0, big.y1); bar(z - 0.09, z, big.y0, big.y1); bar(m - 0.03, m + 0.03, big.y0 + 0.09, big.y1 - 0.09, -0.16); bar(a + 0.09, z - 0.09, big.y1 - 0.09, big.y1); bar(a + 0.09, z - 0.09, big.y0, big.y0 + 0.09); for (let r = 1; r < 12; r++) { const y = big.y0 + r * (big.y1 - big.y0) / 12; bar(a + 0.09, z - 0.09, y - 0.03, y + 0.03, -0.14); } }
      f.box(big.t - 0.1, big.t + 0.1, big.y0, big.y1, -0.27, -0.05, C.dark); f.box(big.t - 3.2, big.t + 3.2, big.y0 - 0.12, big.y0 + 0.04, -0.05, 0.1, C.pier);
    }
    // corner piers, cornice and the tent roof
    for (const [a, z] of [[0, 0.42], [L - 0.42, L]]) solidBox(f, a, z, 0, H + 0.02, -0.05, 0.3, C.pier);
    f.box(-0.12, L + 0.12, H, CROWN, -0.1, 0.42, C.pier); const o = 0.42 * Math.tan(Math.PI / 8); const q = [f.at(-o, 0.42), f.at(L + o, 0.42)], c = at(0, 0); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([q[0][0], CROWN, q[0][1], q[1][0], CROWN, q[1][1], c[0], APEX, c[1]], 3)); g.computeVertexNormals(); b.add(g, C.roof);
    if (k !== 6) for (const t of k === 0 ? [L - 1.1] : k === 7 ? [1, L - 1] : []) solidBox(f, t - 0.32, t + 0.32, 10.6, 11.4, 0.02, 0.35, C.dark);
    if (k === 1 || k === 7) f.box(0.5, 0.62, 0.1, H, 0.06, 0.18, C.zinc);
    // the scratched picture
    if (k === 1) {
      const P = (s: number[][]): P2[] => s.map(([x, y]): P2 => [(x - 647) / 30.8, (430 - y) / 30.8]), area = (r: P2[]) => r.reduce((n, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return n + x * y2 - x2 * y; }, 0), draw = (s: number[][], c: Col, d: number) => { const r = P(s); f.slab(area(r) > 0 ? r : r.reverse(), 0, d, c); };
      const shadow = [[[681, 163], [700, 198], [722, 183], [714, 215], [722, 238], [734, 276], [689, 273], [697, 225]], [[720, 180], [743, 128], [772, 116], [800, 130], [842, 122], [860, 134], [833, 163], [871, 170], [867, 184], [832, 190], [856, 216], [886, 290], [866, 292], [842, 243], [764, 208], [735, 198]], [[732, 319], [772, 292], [830, 282], [837, 262], [866, 288], [886, 304], [876, 318]]];
      const light = [[[688, 172], [702, 205], [712, 195], [708, 222], [716, 262], [700, 264], [703, 222]], [[728, 182], [748, 134], [788, 134], [796, 165], [784, 190], [760, 198], [738, 192]], [[806, 160], [846, 130], [852, 137], [826, 164]], [[776, 208], [812, 214], [842, 206], [846, 216], [816, 230]], [[790, 291], [838, 288], [841, 272], [862, 293]]];
      shadow.forEach(s => draw(s, C.ink, 0.05)); light.forEach(s => draw(s, C.chalk, 0.1)); for (const [x, y] of [[688, 157], [709, 142], [814, 122]]) draw(Array.from({length: 8}, (_, i) => [x + 8 * Math.cos(i * Math.PI / 4), y + 8 * Math.sin(i * Math.PI / 4)]), C.ink, 0.05);
    }
  });
  { const c = at(0, 0), f = wall([-0.8, 0], [0.8, 0]); b.add(new T.CylinderGeometry(0.05, 0.08, 1.7, 6), C.zinc, c[0], APEX + 0.6, c[1]); f.box(0.75, 0.85, APEX + 1.3, APEX + 3, -0.05, 0.05, C.zinc); f.prism([[0.85, APEX + 2.9], [1.25, APEX + 2.75], [1.25, APEX + 2.4], [0.85, APEX + 2.25], [0.85, APEX + 2.35], [1.15, APEX + 2.47], [1.15, APEX + 2.68], [0.85, APEX + 2.8]].reverse() as P2[], -0.04, 0.04, C.zinc); for (const s of [-1, 1]) f.prism(([[0.8 - 0.42, APEX + 1.85 - s * 0.32], [0.8 - 0.36, APEX + 1.78 - s * 0.32], [0.8 + 0.42, APEX + 1.78 + s * 0.32], [0.8 + 0.36, APEX + 1.85 + s * 0.32]] as P2[]), -0.03, 0.03, C.zinc); }

  // ==== Low block before the south-east window
  {
    const f = wall(RING[7], RING[0]), a = 0.55, z = 7.9, D = 2.7, Y = 3, g = f.sub([a, D], [z, D]), L = g.len, bay = opening(0.25, 1.95, 0.25, 2.75); g.wall(rect(0, L, 0, Y), [bay], C.pier, 0, 0.6); g.blind(bay, C.dark, 0.6); g.box(5.6, L - 0.3, 0.25, 2.75, -0.01, 0.05, C.brick); for (const x of [2.05, 3.8, 5.5]) g.box(x - 0.05, x + 0.05, 0.1, 2.85, -0.01, 0.06, C.pier); for (const x of [2.4, 2.85, 3.3, 4.2, 4.65, 5.1]) g.box(x - 0.08, x + 0.08, 2.02, 2.18, -0.01, 0.05, C.dark);
    for (const s of [f.sub([a, 0], [a, D]), f.sub([z, D], [z, 0])]) { s.wall(rect(0, D, 0, Y), [], C.brick); s.box(0, D, 2.75, Y, -0.01, 0.06, C.pier); s.box(0, 0.25, 0, 2.75, -0.01, 0.06, C.pier); } const r = [[a, 0], [a, D], [z, D], [z, 0]].map(([t, d]) => f.at(t, d)); deck(b, r, Y, C.flat);
  }

  // ==== Entrance: porch with glass slats, two brick piers, canopy with open joists
  {
    const X = -14.2, V = 1.85, Y = 4.4, FL = 0.6, f = wall([X, V], [X, -V]), L = f.len, d = opening(0.2, L - 0.2, FL, 4.1); f.wall(rect(0, L, 0, Y), [d], C.pier, 0, 0.16); f.blind(d, C.door, 0.16); for (let k = 0; k < 4; k++) { const a = 0.24 + k * (L - 0.48) / 4, w = (L - 0.48) / 4; f.box(a + w - 0.02, a + w + 0.02, FL + 0.03, 4.07, -0.17, -0.1, C.dark); for (const q of [0.33, 0.7]) for (const y of [1.6, 2.35, 3.1]) f.box(a + q * w - 0.1, a + q * w + 0.1, y, y + 0.55, -0.17, -0.11, C.glass); }
    for (const s of [wall([-A, V], [X, V]), wall([X, -V], [-A, -V])]) { const W = s.len, h = opening(0.15, W - 0.15, FL, 4.1); s.wall(rect(0, W, 0, Y), [h], C.pier, 0, 0.16); s.blind(h, C.glass, 0.16); for (let k = 1; k < 7; k++) s.box(0.15 + k * (W - 0.3) / 7 - 0.05, 0.15 + k * (W - 0.3) / 7 + 0.05, FL + 0.02, 4.08, -0.17, -0.02, C.white); } flat([[X, -V], [-A, -V], [-A, V], [X, V]], Y);
    const E = -16.6, R = 5.75, O = 4.95, B = 3.3; for (const s of [-1, 1]) { const e: [number, number, number][] = [[E, s * B, O], [E, 0, R], [-A, 0, R], [-A, s * B, O]]; const up = s > 0 ? [...e].reverse() : e; poly(up, C.roof); poly([...up].reverse().map(([u, v, y]): [number, number, number] => [u, v, y - 0.09]), C.dark); }
    const g = wall([E, B], [E, -B]); for (const [p, q] of [[[0, O], [B, R]], [[B, R], [2 * B, O]]] as [P2, P2][]) { g.prism([[p[0], p[1] - 0.1], [q[0], q[1] - 0.1], [q[0], q[1] + 0.02], [p[0], p[1] + 0.02]], -0.02, 0.05, C.white); for (const d0 of [0.5, 1.4, 2.3, 3.2, 4.1, 5]) g.prism([[p[0], p[1] - 0.3], [q[0], q[1] - 0.3], [q[0], q[1] - 0.1], [p[0], p[1] - 0.1]], -d0 - 0.12, -d0, C.dark); }
    for (const s of [-1, 1]) { const p = wall([-15.6, s * 2.55 + 0.33], [-15.6, s * 2.55 - 0.33]); solidBox(p, 0, 0.66, 0, O + 0.05, -0.75, 0, C.brick); }
    const st = wall([X, 2.2], [X, -2.2]); for (const [k, y] of [FL - 0.02, 0.4, 0.2].entries()) solidBox(st, 0, 4.4, 0, y, k ? 1.6 + (k - 1) * 0.35 : 0.02, 1.95 + k * 0.35 - 0.35, C.pier);
  }

  // ==== Link to the rooms, then the wing itself
  {
    const HL = 6, HW = 7.4, l0: P2 = [-4.45, -A + 0.01], l1: P2 = [-9.1, -25.7], r1: P2 = [-1.3, -28.2], r0: P2 = [4.1, -A + 0.01];
    const w = wall(l0, l1), L = w.len, band = opening(1.4, L - 0.5, 1.35, 3.35), e = wall(r1, r0), hs = [3.4, 6.5, 9.4, 12.6].map(t => opening(t, t + 0.95, 2.3, 3.4)), gate = opening(15.7, 16.7, 0.08, 2.3); w.wall(rect(0, L, 0, HL), [band], C.brick, 0, 0.16); pane(w, band, 9, [2.75]); w.box(1.4, L - 0.5, 3.5, 4.6, -0.01, 0.06, C.white);
    e.wall(rect(0, e.len, 0, HL), [...hs, gate], C.brick, 0, 0.16); hs.forEach(h => pane(e, h)); e.blind(gate, C.door, 0.14); for (const t of [2.4, 6.8]) e.box(t, t + 0.9, 5.2, 5.45, -0.01, 0.05, C.dark); for (const f of [w, e]) solidBox(f, 0, f.len, HL - 0.1, HL + 0.12, -0.1, 0.4, C.zinc); flat([l0, l1, r1, r0], HL); e.box(0.1, 0.22, 0.1, HL - 0.1, 0.06, 0.18, C.zinc);
    const o: P2[] = [[-27.9, -19.8], [-31.3, -30.3], [-23.4, -32.8], [-21.9, -28.1], [-4.9, -33.5], [-4.9, -36.1], [-0.2, -36.2], [-0.1, -30.3], [-1.3, -28.2], [-9.1, -25.7], [-11.2, -25.1], [-11.3, -23], [-13.4, -22.8], [-13.9, -24.2]];
    o.forEach((p, k) => {
      const f = wall(p, o[(k + 1) % o.length]), l = f.len, strips: Hole[] = [], small: Hole[] = []; if (k === 0) strips.push(opening(1, 10.1, 1.4, 3.5), opening(1, 10.1, 4.9, 6.95)); if (k === 13) { strips.push(opening(7.3, 9.5, 1.4, 3.5), opening(7.3, 9.5, 4.9, 6.95)); for (const a of [2.1, 4.8, 11.6]) small.push(opening(a, a + 1.05, 1.9, 3), opening(a, a + 1.05, 4.9, 6)); }
      if (k > 0 && k < 8 && l > 3) { const n = Math.floor(l / 2.6); for (let i = 0; i < n; i++) { const a = (i + 0.5) * l / n; small.push(opening(a - 0.6, a + 0.6, 1.5, 2.9), opening(a - 0.6, a + 0.6, 4.9, 6.3)); } }
      const top = k === 8 ? HL : 0; f.wall(rect(0, l, top, HW), [...strips, ...small], C.brick, 0, 0.16); strips.forEach(h => { pane(f, h, Math.round(h.w / 1.15), [h.y0 + 0.6]); if (h.y0 > 4) f.box(h.t - h.w / 2, h.t + h.w / 2, 3.7, 4.75, -0.01, 0.06, C.white); }); small.forEach(h => pane(f, h)); solidBox(f, -0.02, l + 0.02, HW - 0.12, HW + 0.12, -0.1, 0.45, C.zinc);
    });
    flat(o, HW);
  }
}
