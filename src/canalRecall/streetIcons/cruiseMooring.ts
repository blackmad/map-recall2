// A canal cruise mooring: the glass-roofed boat, the jetty with its railings, flag and planters, and the ticket booth on
// the quay. Read off the 2026 aerial (PDOK) and the 2025-07-03 panoramas (Gemeente Amsterdam, CC BY 4.0) at Leidseplein.
// Local frame of every part: +x along the boat towards its bow, +y to port, z up. The quay is to starboard (-y).
import { IconSoup, offsetFrom, type IconArrays, type V } from './soup';

export interface CruiseMooring {
  id: string; operator: string;
  /** Middle of the boat, and the bearing its bow points. */ at: [number, number]; bearing: number;
  /** Metres in the boat's own frame: how far along, and how far to starboard. */
  jetty: { from: number; to: number; near: number; far: number; quay: number; gate: number };
  booth: [along: number, starboard: number];
}
export const CRUISE_MOORINGS: readonly CruiseMooring[] = [
  { id: 'cruise-leidseplein', operator: 'LOVERS', at: offsetFrom(52.36385, 4.8814, -35.3, -26.3), bearing: 316,
    jetty: { from: -9, to: 16, near: 2.1, far: 4.1, quay: 6.2, gate: 8.3 }, booth: [13.6, 8] },
];

const HULL = '#23262b', ORANGE = '#e8782f', DECK = '#8d8a80', SEAT = '#c8502c', WHITE = '#f1efe6', SLATE = '#38444b', STEEL = '#aab0b2', WOOD = '#9b9482', BEAM = '#5d5a45', DARK = '#1d2124';
export const BOAT = { length: 15.2, width: 3.7 };

/** A lettered rectangle: corners seen by its reader (bottom left, bottom right, top right, top left) and its sheet row. */
export interface Lettering { face: 'board' | 'poster' | 'side' | 'banner'; corners: [V, V, V, V] }
export interface MooringPart { solid: IconArrays; glass: IconArrays | null; lettering: Lettering[] }

/** How one company's glass-roofed boats look: hull, the band under the deck's edge, the cabin's ribs, the seats. */
export interface BoatLook { hull: string; band: string; frame: string; frameTop: string; seat: string; }
export const LOVERS_BOAT: BoatLook = { hull: HULL, band: ORANGE, frame: ORANGE, frameTop: '#f08a3e', seat: SEAT };

/** Origin on the water line. */
export function cruiseBoat(look: BoatLook = LOVERS_BOAT, dims: { length: number; width: number } = BOAT): MooringPart {
  const s = new IconSoup(), g = new IconSoup(), L = dims.length / 2, W = dims.width / 2;
  // Hull: rings from stern to bow. [x, half width at the deck, at the water, deck height]
  const rings = [[-L, W * 0.72, W * 0.6, 0.72], [-L + 0.9, W * 0.95, W * 0.85, 0.66], [-L + 2.2, W, W * 0.92, 0.62], [L - 4, W, W * 0.92, 0.62], [L - 1.9, W * 0.84, W * 0.66, 0.72], [L - 0.7, W * 0.46, W * 0.26, 0.86], [L, 0.05, 0.03, 0.98]];
  const side = (r: number[], y: 1 | -1, k: 0 | 1 | 2): V => [k === 2 ? r[0] : r[0] * (k ? 0.99 : 0.97), y * (k === 2 ? r[1] : k ? r[1] * 0.99 : r[2]), k === 2 ? r[3] : k ? r[3] - 0.14 : -0.5];
  rings.forEach((r, i) => {
    const n = rings[i + 1]; if (!n) return;
    for (const k of [0, 1] as const) {
      const hex = k ? look.band : look.hull, up = (k + 1) as 1 | 2;
      s.quad(side(r, -1, k), side(n, -1, k), side(n, -1, up), side(r, -1, up), hex);
      s.quad(side(n, 1, k), side(r, 1, k), side(r, 1, up), side(n, 1, up), hex);
    }
    s.quad(side(r, -1, 2), side(n, -1, 2), side(n, 1, 2), side(r, 1, 2), DECK);
  });
  // The stem closes the bow.
  const stem = rings[rings.length - 1]; for (const k of [0, 1] as const) s.quad(side(stem, -1, k), side(stem, 1, k), side(stem, 1, (k + 1) as 1 | 2), side(stem, -1, (k + 1) as 1 | 2), k ? look.band : look.hull);
  s.quad(side(rings[0], 1, 0), side(rings[0], -1, 0), side(rings[0], -1, 2), side(rings[0], 1, 2), look.hull);
  // Cabin: orange ribs over a glass skin, the roof folded once each side.
  const x0 = -L + 1.5, x1 = L - 2.9, front = x1 + 0.75, sill = 0.92, eave = 1.52, top = 1.98, wy = W - 0.22, sy = 0.95;
  for (const y of [-1, 1]) {
    s.box(x0, y * wy - 0.04, 0.6, x1, y * wy + 0.04, sill, look.frame);
    s.bar([x0, y * wy, eave], [x1, y * wy, eave], 0.09, look.frame); s.bar([x0, y * sy, top], [x1, y * sy, top], 0.08, look.frame);
  }
  const N = Math.round(9 * dims.length / BOAT.length), mid = Math.floor(N / 2);
  for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N;
    for (const y of [-1, 1]) { s.bar([x, y * wy, sill], [x, y * wy, eave], 0.08, look.frame); s.bar([x, y * wy, eave], [x, y * sy, top], 0.08, look.frame); }
    s.bar([x, -sy, top], [x, sy, top], 0.08, look.frame);
  }
  // Closed roof over the middle and the skipper, glass elsewhere.
  for (const [a, b] of [[0, 1], [mid, mid + 1], [N - 1, N]]) { const p = x0 + (x1 - x0) * a / N, q = x0 + (x1 - x0) * b / N; s.box(p, -sy, top - 0.03, q, sy, top + 0.05, look.frame, look.frameTop); }
  g.sheet([x0, -sy, top], [x1, -sy, top], [x1, sy, top], [x0, sy, top], '#cfe6ee');
  for (const y of [-1, 1]) {
    g.sheet([x0, y * wy, sill], [x1, y * wy, sill], [x1, y * wy, eave], [x0, y * wy, eave], '#a9ccd8');
    g.sheet([x0, y * wy, eave], [x1, y * wy, eave], [x1, y * sy, top], [x0, y * sy, top], '#cfe6ee');
    s.bar([front, y * (wy - 0.2), 0.66], [x1, y * sy, top], 0.09, look.frame); s.bar([front, y * (wy - 0.2), 0.66], [x1, y * wy, sill], 0.09, look.frame);
    g.sheet([front, y * (wy - 0.2), 0.7], [x1, y * wy, sill], [x1, y * wy, eave], [x1, y * sy, top], '#a9ccd8');
  }
  g.sheet([front, -wy + 0.2, 0.7], [front, wy - 0.2, 0.7], [x1, sy, top], [x1, -sy, top], '#a9ccd8');
  s.box(front - 0.06, -wy + 0.2, 0.6, front + 0.06, wy - 0.2, 0.74, look.frame);
  s.quad([x0, wy, 0.6], [x0, -wy, 0.6], [x0, -wy, eave], [x0, wy, eave], look.frame); s.quad([x0, wy, eave], [x0, -wy, eave], [x0, -sy, top], [x0, sy, top], look.frame);
  // Benches with a table between them, both sides of the aisle, and the skipper's desk.
  for (let i = 0, n = Math.floor((x1 - x0 - 2.2) / 1.42); i < n; i++) for (const y of [-1, 1]) {
    const x = x0 + 0.75 + i * 1.42, a = y > 0 ? 0.4 : -1.45, b = y > 0 ? 1.45 : -0.4;
    for (const dx of [0, 1]) s.box(x + dx, a, 0.62, x + dx + 0.16, b, 1.22, look.seat);
    s.box(x + 0.42, a, 0.98, x + 0.86, b, 1.03, WHITE);
  }
  s.box(x1 - 0.5, 0.1, 0.62, x1 - 0.15, 1.1, 1.2, SLATE);
  // Bow and stern gear, fenders on the quay side.
  s.bar([L - 0.9, 0, 0.8], [L - 0.9, 0, 1.15], 0.12, WHITE, 6); s.bar([-L + 0.3, 0, 0.7], [-L + 0.3, 0, 1.75], 0.05, WHITE);
  s.sheet([-L + 0.3, 0, 1.3], [-L - 0.4, 0.1, 1.25], [-L - 0.4, 0.1, 1.7], [-L + 0.3, 0, 1.74], look.frame);
  for (const x of [-4.5, 0, 3]) s.bar([x, -W - 0.08, 0.05], [x, -W - 0.08, 0.6], 0.18, WHITE, 6);
  const lettering = [-1, 1].map((y): Lettering => {
    // On the straight middle of the hull, which leans in towards the water. The reader's left is the stern from starboard, the bow from port.
    const h = 0.36, m = 0.09, left = 2.6 * y, out = (z: number) => y * (W * (0.99 - 0.07 * (0.48 - z) / 0.98) + 0.015);
    return { face: 'side', corners: [[left, out(m), m], [-left, out(m), m], [-left, out(m + h), m + h], [left, out(m + h), m + h]] };
  });
  return { solid: s.done(), glass: g.done(), lettering };
}

/** Origin at the boat's middle, z 0 on the quay's paving. */
export function cruiseJetty(m: CruiseMooring): MooringPart {
  const s = new IconSoup(), j = m.jetty, a = -j.far, b = -j.near, z = -0.12, end = Math.min(j.gate + 1.2, j.to);
  // Deck boards in alternating tone, a beam under both edges, piles.
  for (let x = j.from, k = 0; x < j.to - 1e-6; x += 0.5, k++) s.box(x, a, z - 0.08, Math.min(x + 0.48, j.to), b, z, WOOD, k % 3 ? WOOD : '#a8a290');
  for (const y of [a, b]) s.box(j.from, y - 0.07, z - 0.4, j.to, y + 0.07, z - 0.08, BEAM);
  for (let x = j.from + 0.4; x < j.to; x += 4.8) for (const y of [a + 0.15, b - 0.15]) s.bar([x, y, -3], [x, y, z - 0.08], 0.26, BEAM, 6);
  // The gangway from the quay with its gate.
  s.box(j.gate - 0.8, -j.quay - 0.3, z - 0.02, j.gate + 0.8, a, z + 0.06, WOOD);
  for (const dx of [-0.85, 0.85]) {
    const x = j.gate + dx;
    for (const y of [-j.quay, a]) s.bar([x, y, z], [x, y, z + 1.05], 0.05, STEEL);
    for (const h of [0.55, 1.05]) s.bar([x, -j.quay, z + h], [x, a, z + h], 0.045, STEEL);
    s.box(x - 0.06, a - 0.06, z, x + 0.06, a + 0.06, z + 2.35, DARK);
  }
  s.box(j.gate - 0.9, a - 0.05, z + 2.25, j.gate + 0.9, a + 0.05, z + 2.37, DARK);
  // Railing on the quay side, open at the gate; the boat side stays free.
  for (const [p, q] of [[j.from, j.gate - 0.85], [j.gate + 0.85, j.to]]) {
    const n = Math.max(1, Math.round((q - p) / 1.9));
    for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; s.bar([x, a + 0.05, z], [x, a + 0.05, z + 1], 0.05, STEEL); }
    for (const h of [0.5, 1]) s.bar([p, a + 0.05, z + h], [q, a + 0.05, z + h], 0.045, STEEL);
  }
  // Planters with an orange foot and white flowers, the feather flag.
  for (const x of [j.from + 3, 1.5, 6, end + 1.6]) {
    s.box(x - 0.22, a + 0.3, z, x + 0.22, a + 0.74, z + 0.2, ORANGE); s.box(x - 0.22, a + 0.3, z + 0.2, x + 0.22, a + 0.74, z + 0.95, SLATE);
    for (let i = 0; i < 7; i++) {
      const t = i / 7 * Math.PI * 2, r = i ? 0.2 : 0, cx = x + Math.cos(t) * r, cy = a + 0.52 + Math.sin(t) * r, top = z + 1.18 + (i % 3) * 0.08;
      s.bar([cx, cy, z + 0.93], [cx, cy, top], 0.16, '#5f8a4c', 5, 0.2); s.drum(cx, cy, top, top + 0.07, 0.09, i % 2 ? '#fbf7ea' : '#f3d87c', 5);
    }
  }
  const fx = 4, fy = a + 0.5;
  s.bar([fx, fy, z], [fx, fy, z + 4.7], 0.07, WHITE, 6);
  const banner: V[] = [[fx + 0.05, fy, z + 1.7], [fx + 0.8, fy, z + 1.7], [fx + 0.8, fy, z + 4.65], [fx + 0.05, fy, z + 4.65]];
  const other: V[] = [1, 0, 3, 2].map(i => banner[i]);
  return { solid: s.done(), glass: null, lettering: [{ face: 'banner', corners: banner as [V, V, V, V] }, { face: 'banner', corners: other as [V, V, V, V] }] };
}

/** Origin in the middle of the booth's floor; its window looks astern (-x). */
export function cruiseBooth(): MooringPart {
  const s = new IconSoup(), w = 0.85, h = 2.85, glass = '#5f757d';
  s.box(-w, -w, 0, w, w, 1.05, SLATE); s.box(-w, -w, 2.45, w, w, h, SLATE);
  for (const x of [-1, 1]) for (const y of [-1, 1]) s.box(x * w - (x > 0 ? 0.12 : 0), y * w - (y > 0 ? 0.12 : 0), 1.05, x * w + (x > 0 ? 0 : 0.12), y * w + (y > 0 ? 0 : 0.12), 2.45, SLATE);
  s.box(-w + 0.05, -w + 0.05, 1.05, w - 0.05, w - 0.05, 2.45, glass);
  s.box(-w - 0.32, -w, 1.02, -w, w, 1.09, STEEL);
  s.box(-w - 0.2, -w - 0.2, h, w + 0.2, w + 0.2, h + 0.12, '#59666c');
  // A door on the street side.
  s.box(-0.42, -w - 0.03, 0.05, 0.42, -w, 2.2, DARK); s.box(-0.32, -w - 0.05, 1.05, 0.32, -w - 0.03, 2.1, glass); s.box(0.25, -w - 0.08, 0.95, 0.31, -w - 0.03, 1.15, STEEL);
  // The board over it, on two posts.
  const bw = 1.5, z0 = h + 0.3, z1 = z0 + 1.7;
  for (const y of [-0.7, 0.7]) s.bar([-0.45, y, h], [-0.45, y, z0], 0.09, DARK);
  s.box(-0.53, -bw, z0, -0.37, bw, z1, ORANGE);
  const m = 0.05, f = -0.545, r = -0.355;
  return { solid: s.done(), glass: null, lettering: [
    { face: 'board', corners: [[f, bw - m, z0 + m], [f, -bw + m, z0 + m], [f, -bw + m, z1 - m], [f, bw - m, z1 - m]] },
    { face: 'board', corners: [[r, -bw + m, z0 + m], [r, bw - m, z0 + m], [r, bw - m, z1 - m], [r, -bw + m, z1 - m]] },
    { face: 'poster', corners: [[-w + 0.03, 0.7, 1.75], [-w + 0.03, -0.7, 1.75], [-w + 0.03, -0.7, 2.4], [-w + 0.03, 0.7, 2.4]] },
  ] };
}
