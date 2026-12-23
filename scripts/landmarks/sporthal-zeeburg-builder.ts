/**
 * Sporthal Zeeburg, Insulindeweg 1001 (pand 0363100012133694, BAG 1997): a grey block plinth with the changing rooms round a hall clad in
 * white steel sheets, and the courses of bouncing balls painted across both in blue, yellow and red.
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0) of June 2021 (south and
 * north), May 2018 (east) and September 2021 (west).
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {addPolys, face, flushFaces, opening, pipe, planFrame, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';

type XZ = [number, number];
const LOW = 3.9, HALL = 8.95;

/** A painted stripe along points (t, y), `w` wide, just off the wall. */
function stripe(b: BuildingTools, F: Face, pts: [number, number][], w: number, c: Col, o = 0.05) {
  const side = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], z = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
    return [-(z[1] - a[1]) / L * w / 2, (z[0] - a[0]) / L * w / 2];
  });
  addPolys(b, F.f, pts.slice(1).map((q, i) => {
    const p = pts[i], [a, c2] = [side[i], side[i + 1]], quad = [[p[0] - a[0], p[1] - a[1], o], [q[0] - c2[0], q[1] - c2[1], o], [q[0] + c2[0], q[1] + c2[1], o], [p[0] + a[0], p[1] + a[1], o]] as [number, number, number][];
    return {pts: q[0] >= p[0] ? quad : quad.reverse()};
  }), c);
}
/** Parabola through its top (tm, ym) with fall `k`, from t0 to t1. */
const bounce = (tm: number, ym: number, k: number, t0: number, t1: number, n = 10): [number, number][] => Array.from({length: n + 1}, (_, i) => { const t = t0 + (t1 - t0) * i / n; return [t, ym - k * (t - tm) ** 2]; });

export function buildSporthalZeeburg(b: BuildingTools) {
  const G = planFrame([0, 0], [1, 0], [0, -1]), P = ([x, z]: XZ): P2 => [x, -z];
  const win = (f: Face, t: number, y: number, w: number, h: number, cols: number) => opening(b, f, t, y, w, h, {depth: 0.14, frame: 'frame', edge: 0.09, bar: 0.09, cols});

  // plinth: the whole plan, grey blockwork
  const plan: XZ[] = [[-24.49, 17.38], [40.14, 19.09], [40.76, -4.79], [32.83, -5.0], [33.19, -19.8], [-15.52, -21.11], [-15.93, -6.31], [-23.85, -6.52]], ring = plan.map(P);
  resetFaces();
  const [S, E, , , N, , , W] = ring.map((p, i) => face(G.fr(p, ring[(i + 1) % ring.length]), 0, LOW, 'greyBrick'));
  // entrance: dark glass between blue and pale blue panels, a deep porch
  opening(b, S, 31.95, 0.05, 9.8, 2.35, {depth: 0.9, frame: 'bronze', edge: 0.07, bar: 0.07, cols: 14, reveal: 'greyBrick'});
  opening(b, S, 52.5, 0.05, 1.15, 2.4, {depth: 0.1, frame: 'frame', back: 'frame', edge: 0.06});
  win(S, 60.9, 1.15, 1.95, 1.25, 3);
  [6.95, 9.95, 13, 16, 19.05].forEach(t => win(E, t, 1.1, 1.95, 1.25, 3));
  flushFaces(b);
  // panels in the porch, white boards under the windows
  ([[27.45, 0.62, 'blue'], [28.75, 0.35, 'pink'], [31.05, 0.3, 'pink'], [32.35, 0.62, 'blue'], [33.5, 0.55, 'pink'], [35.1, 0.45, 'pink'], [36.5, 0.6, 'blue']] as [number, number, Col][]).forEach(([t, w, c]) => slab(b, S.f, t, 0.12, w, 2.2, 0.06, c, -0.7));
  slab(b, S.f, 60.9, 0.45, 1.95, 0.66, 0.05, 'stone');
  [6.95, 9.95, 13, 16, 19.05].forEach(t => slab(b, E.f, t, 0.45, 1.95, 0.6, 0.05, 'stone'));
  G.capUp(b, ring, LOW, 'slate'); G.capDown(b, ring, 0, 'greyBrick');
  const rim = (F: Face, c: Col, h: number) => slab(b, F.f, F.len / 2, F.y1 - h + 0.08, F.len + 0.04, h, 0.1, c, -0.02);
  for (let i = 0; i < ring.length; i++) if (![3, 4, 5].includes(i)) rim({...S, ...G.fr(ring[i], ring[(i + 1) % ring.length])}, 'concrete', 0.2);

  // hall in white sheets; its middle comes forward over the entrance with the logo
  const hall = ([[-15.98, 8.95], [2.62, 9.75], [2.62, 13.45], [12.6, 13.62], [12.6, 10.0], [32.6, 10.4], [33.27, -19.87], [-15.6, -21.19]] as XZ[]).map(P);
  resetFaces();
  const H = hall.map((p, i) => face(G.fr(p, hall[(i + 1) % hall.length]), LOW - 0.12, HALL, 'sandstone')), box = H[2];
  // seams between the wide sheets, so the big faces do not read as one plate
  for (const F of H) for (let t = 5.8; t < F.len - 1; t += 5.8) slab(b, F.f, t, LOW, 0.1, HALL - LOW - 0.1, 0.035, 'concrete');
  flushFaces(b);
  G.capUp(b, hall, HALL, 'slate'); G.capDown(b, hall, LOW - 0.12, 'sandstone');
  H.forEach(F => rim(F, 'concrete', 0.22));

  // courses of the balls: t from the viewer's left of each wall
  stripe(b, S, bounce(12.6, 1.5, 0.085, 10.8, 15.9), 0.2, 'blue');
  stripe(b, S, bounce(21.9, 1.75, 0.045, 16.1, 26.9), 0.2, 'blue');
  stripe(b, S, bounce(36.4, 3.3, 0.0425, 32.3, 44.2), 0.2, 'blue');
  stripe(b, S, bounce(52.5, 4.0, 0.054, 44.7, 50.6, 6), 0.2, 'blue');
  stripe(b, S, [[17.35, 3.78], [18.35, 0.55]], 0.24, 'gold'); stripe(b, S, bounce(23.2, 4.7, 0.18, 18.5, 20.9, 6), 0.24, 'gold');
  stripe(b, S, [[27.65, 3.78], [28.8, 2.5]], 0.26, 'gold');
  stripe(b, S, [[36.95, 1.75], [38.1, 0.6]], 0.26, 'gold'); stripe(b, S, [[39.1, 0.5], [40.05, 1.1], [41.05, 0.5]], 0.22, 'gold');
  stripe(b, E, bounce(16.2, 4.0, 0.075, 18.1, 22.6, 6), 0.2, 'blue'); stripe(b, E, [[22.9, 0.5], [23.5, 1.7]], 0.2, 'blue');
  stripe(b, W, bounce(14, 4.1, 0.13, 15.4, 19.2, 6), 0.2, 'red');
  // on the hall: south, the logo box, north
  stripe(b, H[0], bounce(6.4, 7.3, 0.19, 2.6, 5.4, 6), 0.24, 'gold'); stripe(b, H[0], bounce(6.4, 7.3, 0.19, 6.4, 10.4, 8), 0.24, 'gold');
  stripe(b, H[4], bounce(19.2, 5.6, 0.03, 12.5, 18.6, 6), 0.2, 'blue');
  stripe(b, box, [[0.15, 5.6], [1.6, 4.4]], 0.26, 'gold');
  stripe(b, H[6], bounce(28.4, 9.3, 0.19, 30.2, 33.4, 6), 0.24, 'blue'); stripe(b, H[6], bounce(42.4, 9.3, 0.125, 36.2, 38.5, 6), 0.24, 'blue', 0.09);
  stripe(b, H[6], bounce(32.0, 9.3, 0.21, 33.7, 36.4, 6), 0.24, 'red', 0.05); stripe(b, H[6], [[37.4, 5.0], [38.5, 8.6]], 0.24, 'red', 0.13);
  stripe(b, H[6], [[36.4, 5.0], [37.6, 6.9], [39.3, 8.6]], 0.24, 'gold');
  stripe(b, N, bounce(28.4, 9.3, 0.14, 34.9, 36.0, 4), 0.24, 'blue', 0.05); stripe(b, N, [[37.0, 3.6], [37.2, 0.9]], 0.24, 'red');

  // logo: a red ball with white seams
  const cx = 5.0, cy = 6.9, R = 1.15, disc = (r: number, o: number, c: Col) => addPolys(b, box.f, [{pts: Array.from({length: 24}, (_, i) => { const a = 2 * Math.PI * i / 24; return [cx + r * Math.cos(a), cy + r * Math.sin(a), o] as [number, number, number]; })}], c);
  disc(R, 0.08, 'red');
  stripe(b, box, [[cx - 1.0, cy + 0.42], [cx - 0.3, cy + 0.24], [cx + 0.4, cy + 0.26], [cx + 1.0, cy + 0.42]], 0.07, 'stone', 0.12);
  stripe(b, box, [[cx - 0.25, cy + 1.05], [cx + 0.05, cy + 0.7], [cx + 0.2, cy + 0.3]], 0.07, 'stone', 0.12);
  stripe(b, box, [[cx + 0.15, cy + 1.08], [cx + 0.4, cy + 0.75], [cx + 0.5, cy + 0.32]], 0.07, 'stone', 0.12);
  wallLetters(b, box.f, 'sporthal', cx, cy - 0.22, 0.4, 1.95, 'stone', 0.08, 0.04); wallLetters(b, box.f, 'zeeburg', cx, cy - 0.68, 0.4, 1.75, 'stone', 0.08, 0.04);

  // rain pipes and dark expansion joints on the plinth, plant room and flues on the roof
  for (const t of [1.0, 25.3, 38.1]) pipe(b, S, t, 0.1, 3.75, 'concrete');
  for (const t of [50.85, 54.3]) slab(b, S.f, t, 0, 0.26, 3.7, 0.06, 'bronze');
  for (const t of [4, 17.4]) pipe(b, E, t, 0.1, 3.75, 'concrete');
  G.prism(b, ([[2.9, -4.4], [8.0, -4.4], [8.0, -6.5], [2.9, -6.5]] as XZ[]).map(P), HALL, 10.6, 'concrete', 'slate');
  G.prism(b, ([[6.9, 8.2], [7.2, 8.2], [7.2, 7.9], [6.9, 7.9]] as XZ[]).map(P), HALL, 10.6, 'concrete', 'concrete');
}
