/**
 * De Hallen's entrance on the Ten Katestraat (lane markets-always-20261222), Ten Katestraat 73-99. The 2018-07-29 09:01
 * panorama (Gemeente Amsterdam, CC BY 4.0) stands square on it: a bay of dark metal mesh in the dark-brick front, the open
 * passage (Hannie Dankbaarpassage, OSM way 449011924) at its left, a lit board DE HALLEN AMSTERDAM / ENTREE over it, a
 * balcony above, a steel panel with the flats' door and bells at its right, and the yellow bicycle-parking sign.
 *
 * The house itself and the opening through it are the building tiles'. This is the dressing on the opening: it stands
 * whether or not the market does. Local frame as a stall's: +y to the street, so the photo's right is -x. Pure.
 */
import { MARKET_TONES, Soup, shadeOf, type MarketMesh } from './stallKit.js';
import type { MarketInstance } from './placer.js';

/** Where the passage's centre line meets the house front (BGT pand fronts x OSM way 449011924), facing the street. */
export const HALLEN_ENTRANCE = { at: [4.867381, 52.366361] as [number, number], facingDeg: 247.5 } as const;
/** Half the opening: the tiles cut a 3.5 m strip under a 3.5 m deck (buildingPassages.ts passageWidthM). */
export const OPENING = { half: 1.72, h: 2.95 } as const;

export function hallenGateModel(): MarketMesh {
  const b = new Soup(), mesh = '#4b4947', rib = '#625f5b', steel = '#b9b1a0', frame = '#c9c9c4', glass = '#5f7f92', O = OPENING;
  const x0 = -4.65, x1 = 2.25, y0 = -0.35, y1 = 0.18, top = 9.4, foot = -0.4;
  // Jambs and the mesh field over the opening.
  b.box(O.half, y0, foot, x1, y1, O.h, mesh, false);
  b.box(x0, y0, foot, -O.half, y1, O.h, steel, false);
  b.box(x0, y0, O.h, x1, y1, top, mesh, true, true);
  for (let x = x0 + 0.23; x < x1; x += 0.46) if (x < -O.half || x > O.half + 0.05) b.quad([x + 0.02, y1 + 0.012, O.h + 0.1], [x - 0.02, y1 + 0.012, O.h + 0.1], [x - 0.02, y1 + 0.012, top], [x + 0.02, y1 + 0.012, top], rib);
  // Light edge round the opening and the bay.
  for (const [a, c, za, zc] of [[-O.half - 0.06, -O.half, 0, O.h], [O.half, O.half + 0.06, 0, O.h], [-O.half - 0.06, O.half + 0.06, O.h, O.h + 0.09], [x0, x0 + 0.05, O.h, top], [x1 - 0.05, x1, 0, top], [x0, x1, top - 0.05, top]] as const) b.box(a, y1, za, c, y1 + 0.05, zc, frame);
  // The board's case, proud of the mesh; hallenSignModel's face lies on it.
  b.box(-1.55, y1, 3.25, 1.55, 0.46, 5.315, '#33302e', true, true);
  for (const [a, c, za, zc] of [[-1.6, 1.6, 5.315, 5.37], [-1.6, 1.6, 3.195, 3.25], [-1.6, -1.55, 3.195, 5.37], [1.55, 1.6, 3.195, 5.37]] as const) b.box(a, y1, za, c, 0.48, zc, frame, true, true);
  const win = (a: number, c: number, za: number, zc: number): void => {
    b.box(a - 0.07, y1, za - 0.07, c + 0.07, y1 + 0.04, zc + 0.07, frame, true, true);
    b.quad([c, y1 + 0.045, za], [a, y1 + 0.045, za], [a, y1 + 0.045, zc], [c, y1 + 0.045, zc], glass);
    b.quad([c - 0.12, y1 + 0.048, za + (zc - za) * 0.55], [a + (c - a) * 0.35, y1 + 0.048, za + (zc - za) * 0.9], [a + (c - a) * 0.2, y1 + 0.048, za + (zc - za) * 0.9], [c - 0.3, y1 + 0.048, za + (zc - za) * 0.55], shadeOf(glass, 1.35));
  };
  win(-3.85, -2.95, O.h + 0.1, 5.1); win(-3.05, -2.0, 6.35, 8.5); win(-4.45, -3.4, 6.35, 8.5);
  // Balcony over the board: two pairs of doors, a slab, a barred rail with a plant or two.
  win(-1.35, 0.1, 6.0, 8.5); win(0.4, 1.85, 6.0, 8.5);
  b.box(-1.5, y1, 5.68, 2.0, 1.0, 5.84, '#8b8883', true, true);
  b.box(-1.5, 0.95, 6.78, 2.0, 0.99, 6.82, frame, true, true);
  for (let i = 0; i <= 22; i++) b.box(-1.5 + i * 0.158, 0.96, 5.84, -1.48 + i * 0.158, 0.98, 6.78, '#77797a', false);
  for (const x of [-1.2, 1.5]) { b.box(x, 0.6, 5.84, x + 0.24, 0.84, 6.1, '#b0623c'); b.box(x - 0.08, 0.52, 6.1, x + 0.32, 0.9, 6.55, '#4f8f45'); }
  // The flats' door, bells and letterboxes in the steel panel.
  b.box(-3.62, y1, 0, -2.5, y1 + 0.05, 2.62, '#23211f');
  b.quad([-2.72, y1 + 0.055, 0.7], [-3.0, y1 + 0.055, 0.7], [-3.0, y1 + 0.055, 2.3], [-2.72, y1 + 0.055, 2.3], glass);
  for (let i = 0; i < 7; i++) for (const x of [-1.95, -3.82]) b.box(x - 0.42 * (x > -3 ? 1 : 0.6), y1, 1.1 + i * 0.13, x, y1 + 0.02, 1.17 + i * 0.13, '#7d776b');
  b.box(-2.32, y1, 2.25, -2.08, y1 + 0.09, 2.45, '#eef0ee');
  // Inside: lined walls, the pale runner in the paving, strip lights.
  for (const [x, s] of [[-O.half + 0.03, 1], [O.half - 0.03, -1]] as const) for (let i = 0; i < 5; i++) { const ya = y0 - i * 2, yb = ya - 1.9; const q: [number, number, number][] = [[x, ya, 0], [x, yb, 0], [x, yb, O.h], [x, ya, O.h]]; if (s > 0) b.quad(q[1], q[0], q[3], q[2], i % 2 ? '#8f8a82' : '#a09a90'); else b.quad(q[0], q[1], q[2], q[3], i % 2 ? '#8f8a82' : '#a09a90'); }
  b.quad([-0.6, -10, 0.02], [0.6, -10, 0.02], [0.6, 0.6, 0.02], [-0.6, 0.6, 0.02], '#cfccc4');
  for (let i = 0; i < 4; i++) b.box(-0.9, -1.6 - i * 2.4, O.h - 0.12, 0.9, -1.4 - i * 2.4, O.h - 0.04, '#fff6d8', false, true);
  // Post of the yellow sign, and its back plate.
  b.box(2.36, 0.1, 3.09, 3.48, 0.19, 4.21, MARKET_TONES.steelDark, true, true);
  return b.done('hallen-gate');
}

export function hallenInstances(): MarketInstance[] {
  const [lng, lat] = HALLEN_ENTRANCE.at, yaw = -HALLEN_ENTRANCE.facingDeg * Math.PI / 180;
  return (['hallen-gate', 'hallen-sign'] as const).map(part => ({ part, lng, lat, yaw, colour: null, stall: 'ten-kate/de-hallen' }));
}
