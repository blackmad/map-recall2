/**
 * Theater De Krakeling in the eastern Zuiveringshal of the Westergas works, Pazzanistraat 15 (I. Gosschalk, 1885).
 *
 * A high hall between two low street wings. The wings carry the theatre gable (entrance on the Pazzanistraat, the pretzel on the canal
 * side), and end in the east in corner blocks with a wide stepped gable on the square and a narrow one on each street; the hall's own
 * gable rises between them over a low annex. Outline and roof heights: BAG and 3DBAG (zuiveringshallen-footprints.json). Fronts measured
 * on rectified Gemeente Amsterdam panoramas (CC BY 4.0): 2025_09_29_05_45_16_00275-_00286 (north), _00312-_00324 (south),
 * recording_2025-06-18_07-44-47_03332-_03338 (canal, stacks and roof pattern), TMX7316010203-001594_pano_0001_000077 (2020-01-27) and
 * -002056_pano_0000_000683 (2021-03-22) for the east gables, which stood in scaffolding in 2025.
 *
 * Native metres from the anchor, x along the Pazzanistraat to the east, z to the canal.
 */
import type {BuildingTools} from './cultural-builders';
import {C1, EAVE, gasworks, HE, HR, S, seg, VALLEY, WING, WR, wingY, hallY, type P3} from './gasworks-kit';
import {Front, rect, roof, strokeLetters, type Col, type P2} from './masonry-front-kit';

const E = 21.65, W = -22.49, NW = -13.5;

export function buildDeKrakeling(b: BuildingTools) {
  const {stripes, arch, eaves, doors, wing, entranceGable, corner, square, hallGable, longWall, lantern} = gasworks(b);
  // --- theatre gable (entrance on the street, pretzel on the canal) ---------------------------------------------------------------------------
  const theatre = (f: Front, c: number, F: number, entrance: boolean) => {
    const door = entranceGable(f, c, F);
    if (entrance) {
      doors(f, door, 8, F, 2.75);
      for (const s of [-1, 1]) f.box(c + s * 1.3 - 0.05, c + s * 1.3 + 0.05, 0, 3.6, F - 0.02, F + 0.08, 'concrete');
      for (let i = 0; i < 6; i++) pretzel(f, c - 2.62 + i * 1.05 + (i % 2) * 0.02, 1.25, 0.27, 0.07, F - 0.07);
      for (const s of [-1, 1]) {
        const t = c + s * 4.18; f.box(t - 0.62, t + 0.62, 1.95, 2.3, F, F + 0.1, 'blue'); f.patch(t - 0.6, t - 0.32, 1.97, 2.28, F + 0.13, 'green'); pretzel(f, t - 0.46, 2.12, 0.1, 0.03, F + 0.16, 'white');
        strokeLetters(f, 'THEATER DE KRAKELING', t + 0.14, 2.12, F + 0.13, 0.1, 'white', 0.8);
        banner(f, c + s * 5.7, F);
      }
    } else {
      // the wall of glass: a white panel with the red pretzel, then dark doors
      f.glaze({t: c - 1.15, w: 3.8, y0: 0.06, y1: 3.58}, {lights: 4, transoms: [2.8, 0.85], depth: 0.24, bar: 0.08, glass: 'white'}, F);
      f.glaze({t: c + 1.9, w: 2.3, y0: 0.06, y1: 3.58}, {lights: 2, transoms: [2.8, 0.32], depth: 0.2, bar: 0.1}, F);
      pretzel(f, c - 1.15, 2.1, 1.16, 0.26, F - 0.2);
      strokeLetters(f, 'KRAKELING', c - 1.15, 0.5, F - 0.2, 0.36, 'dark', 3.1);
    }
  };
  /** The theatre's pretzel: an open ring whose ends curl into two loops. */
  const pretzel = (f: Front, t: number, y: number, r: number, w: number, o: number, c: Col = 'copper') => {
    const arc = (x: number, v: number, q: number, a0: number, a1: number, n: number) => {
      const p = (a: number, k: number): P2 => [x + (q + k) * Math.cos(a), v + (q + k) * Math.sin(a)], s = Array.from({length: n + 1}, (_, i) => a0 + (a1 - a0) * i / n);
      f.face([...s.map(a => p(a, w / 2)), ...[...s].reverse().map(a => p(a, -w / 2))], [], o, c);
    };
    const R = r - w / 2, q = R * 0.3, d = w / 2; arc(t, y, R, 0, 2 * Math.PI, 22);
    for (const k of [-1, 1]) {
      arc(t + k * q, y - R * 0.08, q, Math.PI, 2 * Math.PI, 8);
      const out = t + k * 2 * q, mid = R * 0.72; f.face([[out - d, y - R * 0.08], [out + d, y - R * 0.08], [out - k * q * 0.45 + d, y + mid], [out - k * q * 0.45 - d, y + mid]], [], o, c);
    }
    f.patch(t - d, t + d, y - R * 0.1, y + R - d, o, c);
  };
  /** Theatre banner square to the wall on its pole at the foot of a pier, held by two brackets. */
  const banner = (f: Front, t: number, F: number) => {
    const o = F + 0.42; f.column(t, o, 0, 7.6, 0.05, 'concrete', 8); for (const y of [2.4, 6.2]) f.prism(rect(t - 0.03, t + 0.03, y, y + 0.06), F + 0.1, o, 'dark');
    f.prism(rect(t - 0.02, t + 0.02, 2.8, 7.4), o + 0.04, o + 1.04, 'pink');
    for (const k of [-1, 1]) {
      const g = k > 0 ? new Front(b, f.at(t, o + 1.04), f.at(t, o + 0.04)) : new Front(b, f.at(t, o + 0.04), f.at(t, o + 1.04)), pole = k > 0 ? 1 : 0, z = 0.06;
      for (const [i, c] of (['copper', 'ochre', 'green', 'blue', 'white'] as Col[]).entries()) { const q = 0.84 - i * 0.16, p = Array.from({length: 13}, (_, n) => { const a = -Math.PI / 2 + Math.PI * n / 12; return [pole - k * q * Math.cos(a), 4.2 + q * 1.15 * Math.sin(a)] as P2; }); g.face(k > 0 ? [...p].reverse() : p, [], z + i * 0.035, c); }
      g.face([[0.12, 6.3], [0.47, 6.0], [0.9, 6.25], [0.7, 6.5], [0.86, 7.0], [0.52, 6.65], [0.27, 6.95], [0.37, 6.5]], [], z, 'copper'); strokeLetters(g, 'KRAKELING', 0.5, 5.62, z, 0.17, 'dark', 0.9);
    }
  };

  // --- fronts ----------------------------------------------------------------------------------------------------------------------------------
  const south = new Front(b, [W, S], [E, S]), north = new Front(b, [E, -S], [-18.2, -S]);
  const X0 = -W; // south: t = x + X0, north: t = E - x
  wing(south, 0, 4.6, [[2.3, 'ww']], []); theatre(south, 10.2, 0.12, false);
  wing(south, 15.8, X0 + E - C1, [[18.1, 'ww'], [22.65, 'dw'], [27.4, 'ww'], [32.1, 'portal'], [36.7, 'ww']], [20.35, 25.05, 29.75, 34.4]); corner(south, X0 + E - C1, X0 + E, true);
  corner(north, 0, C1, false); wing(north, C1, 28.3, [[7.4, 'low'], [12.1, 'low'], [16.85, 'low'], [21.4, 'low'], [26.05, 'ww']], [9.75, 14.5, 19.2, 23.7]); theatre(north, 33.9, 0.3, true);
  const seG = new Front(b, [E, S], [E, VALLEY]), neG = new Front(b, [E, -VALLEY], [E, -S]);
  square(seG, S - WING); square(neG, WING - VALLEY);
  // the corner blocks rise above the wings: their inner sides
  for (const s of [-1, 1]) { const x = E - C1, a: P2 = [x, s * 17.6], c: P2 = [x, s * S], f = s > 0 ? new Front(b, a, c) : new Front(b, c, a); f.face(rect(0, f.len, 4.6, 7.75), [], 0, 'brick'); f.prism(rect(0, f.len, 7.73, 7.92), -0.3, 0.1, 'stone'); }

  // --- hall gable --------------------------------------------------------------------------------------------------------------------------------
  hallGable(new Front(b, [E, VALLEY], [E, -VALLEY]), VALLEY);
  // long walls of the hall above the wing roofs
  longWall(new Front(b, [E, -VALLEY], [NW, -VALLEY])); longWall(new Front(b, [W, VALLEY], [E, VALLEY]));

  // --- annex on the square (its other half is the neighbour's) ------------------------------------------------------------------------------------
  const AX = 29.62, AZ = -10.5, annex = new Front(b, [AX, AZ], [E, AZ]);
  {
    const f = annex, L = f.len, shop = seg(2.5, 2.5, 0.06, 3.35, 0.4), win = seg(6.1, 1.55, 0.95, 3.45, 0.28);
    f.wall(rect(0, L, 0, 5.1), [shop, win], 'brick'); f.glaze(shop, {lights: 4, transoms: [2.5, 0.32], depth: 0.2, bar: 0.09}); f.glaze(win, {frame: 'frame', lights: 2, transoms: [2.6], depth: 0.16, bar: 0.11}); f.box(win.t - 0.9, win.t + 0.9, 0.82, 0.95, 0, 0.13, 'white');
    [shop, win].forEach(h => arch(f, h)); for (const t of [0.35, 4.55, L - 0.3]) f.box(t - 0.28, t + 0.28, 0, 4.9, 0, 0.12, 'brick');
    f.corbelArches(0.63, 4.27, 4.42, 4.82, 0.52, 'brick', null, 0.1); f.corbelArches(4.83, L - 0.58, 4.42, 4.82, 0.52, 'brick', null, 0.1);
    stripes(f, 0.63, 4.27, [0.75, 1.35, 1.95, 2.65, 4.0], [shop]); stripes(f, 4.83, L - 0.58, [0.75, 1.35, 1.95, 2.65, 4.0], [win]); eaves(f, 0, L);
    const e = new Front(b, [AX, 0], [AX, AZ]); e.face([[0, 0], [-AZ, 0], [-AZ, 5.4], [0, 9.95]], [], 0, 'brick'); new Front(b, [E, 0], [AX, 0]).face(rect(0, AX - E, 0, 9.95), [], 0, 'brick');
    roof(b, [[AX, EAVE, AZ - 0.54], [E, EAVE, AZ - 0.54], [E, 10, 0], [AX, 10, 0]], 'slate');
  }

  // --- roofs ---------------------------------------------------------------------------------------------------------------------------------------
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? W : NW, x1 = E - C1, q = (x: number, z: number, y = wingY(z)): P3 => [x, y, s * z], B = E - 0.35;
    const R = S - 0.3; roof(b, [q(x0, R), q(x1, R), q(x1, WING), q(x0, WING)], 'slate');
    for (const [l, r] of s > 0 ? [[x0, W + 4.6], [W + 15.8, x1]] : [[E - 28.3, x1]]) roof(b, [q(l, S + 0.54, EAVE), q(r, S + 0.54, EAVE), q(r, R), q(l, R)], 'slate'); roof(b, [q(x1, 17.9), q(B, 17.9), q(B, WING), q(x1, WING)], 'slate');
    roof(b, [q(x0, WING), q(B, WING), q(B, VALLEY), q(x0, VALLEY)], 'slate'); roof(b, [q(x0, WING - 0.12, WR + 0.02), q(B, WING - 0.12, WR + 0.02), q(B, WING, WR + 0.09), q(x0, WING, WR + 0.09)], 'red'); roof(b, [q(x0, WING + 0.12, WR + 0.02), q(B, WING + 0.12, WR + 0.02), q(B, WING, WR + 0.09), q(x0, WING, WR + 0.09)], 'red');
    // saddle roofs behind the theatre gable and the corner gable
    const c = s > 0 ? W + 10.2 : E - 33.9, z = S - 0.2;
    for (const k of [-1, 1]) roof(b, [q(c, z, 10.0), q(c, 15.4, 10.0), q(c + k * 5.0, 15.4, 5.35), q(c + k * 5.0, z, 5.35)], 'slate');
    for (const y of [z, 15.4]) roof(b, [q(c - 5, y, 5.35), q(c + 5, y, 5.35), q(c, y, 10.0)], 'brick'); roof(b, [q(c - 5, z, 5.35), q(c + 5, z, 5.35), q(c + 5, 15.4, 5.35), q(c - 5, 15.4, 5.35)], 'brick');
    const g = E - C1 / 2; for (const k of [-1, 1]) { roof(b, [q(g, z, 9.25), q(g, 15.8, 9.25), q(g + k * 1.8, 15.8, 7.55), q(g + k * 1.8, z, 7.55)], 'slate'); const far = g + k * (C1 / 2 - 0.05); roof(b, [q(g + k * 1.8, z, 7.55), q(far, z, 7.55), q(far, 17.2, 7.55), q(g + k * 1.8, 17.2, 7.55)], 'slate'); }
    // party walls towards the western half of the building
    const f = s > 0 ? new Front(b, [x0, VALLEY], [x0, S]) : new Front(b, [x0, -S], [x0, -VALLEY]), at = (z: number): P2 => [s > 0 ? z - VALLEY : S - z, wingY(z) - 0.03], line = [at(VALLEY), at(WING), at(S)]; f.face([[0, 0], [f.len, 0], ...(s > 0 ? line.reverse() : line)], [], 0, 'brick');
  }
  const RX = E - 0.35, mx = (z: number) => NW - (z + 8.5) / 17.08 * 8.99, V = 10.02;
  roof(b, [[mx(0), HR, 0], [RX, HR, 0], [RX, hallY(V), V], [W, hallY(V), V], [W, hallY(8.58), 8.58]], 'slate'); roof(b, [[mx(0), HR, 0], [RX, HR, 0], [RX, hallY(V), -V], [NW, hallY(V), -V], [NW, hallY(8.5), -8.5]], 'slate');
  { const f = new Front(b, [NW, -8.5], [W, 8.58]); f.face([[0, 0], [f.len, 0], [f.len, hallY(8.58) - 0.03], [f.len * 0.4977, HR - 0.03], [0, hallY(8.5) - 0.03]], [], 0, 'brick'); }
  for (const s of [-1, 1]) { const z = s > 0 ? 8.58 : 8.5, x = s > 0 ? W : NW, f = s > 0 ? new Front(b, [x, z], [x, VALLEY]) : new Front(b, [x, -VALLEY], [x, -z]); f.face([[0, 0], [f.len, 0], [f.len, hallY(s > 0 ? VALLEY : z) - 0.03], [0, hallY(s > 0 ? z : VALLEY) - 0.03]], [], 0, 'brick'); }
  // lattice of red tiles on the canal side
  {
    const n = Math.hypot(1, (HR - HE) / 9.75), pt = (x: number, z: number): P3 => [x, hallY(z) + 0.05 * n, z];
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.3) => { const l = Math.hypot(x1 - x0, z1 - z0), dx = -(z1 - z0) / l * w / 2, dz = (x1 - x0) / l * w / 2; roof(b, [pt(x0 + dx, z0 + dz), pt(x1 + dx, z1 + dz), pt(x1 - dx, z1 - dz), pt(x0 - dx, z0 - dz)], 'gold'); };
    const P = 6.05, m = 3.0;
    for (let i = 0; i < 6; i++) { const c = -14.6 + i * P; for (const [r, k] of [[2.45, 1.95], [1.2, 0.95]]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(c + (u === v ? u * r : 0), m + (u === v ? 0 : v * k), c + (u === v ? 0 : u * r), m + (u === v ? v * k : 0)); if (i < 5) line(c + 2.45, m, c + P - 2.45, m); line(c, m + 1.95, c, m + 3.3); if (i < 5) { line(c, m + 3.3, c + P / 2, m + 2.4); line(c + P / 2, m + 2.4, c + P, m + 3.3); } }
  }
  // glazed lanterns on the ridge
  lantern(-17.2, -8.7); lantern(0.8, 9.3);
}
