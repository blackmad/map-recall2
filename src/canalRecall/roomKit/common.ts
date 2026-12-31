/** What every trade's modules share: the module type, the palette's columns, and the plain carpentry. */
import { KitMesh, paint, type Lod, type Paint } from './mesh.js';
import { BLACK, CHROME, DARK } from './pieces.js';

/** Palette columns every module paints with; a shop's recipe says what they are. */
export const COL = { wall: 1, fixture: 2, accent: 3, accent2: 4, floor: 5, goods: 6, goodsCount: 8, soft: 14, dark: 15 } as const;
export type Trade = 'shoes' | 'sports' | 'candy' | 'cafe' | 'restaurant' | 'cuisine' | 'bar' | 'fashion' | 'wear' | 'salon' | 'office' | 'food' | 'grocer' | 'super' | 'takeaway' | 'gifts' | 'home' | 'show' | 'wheels' | 'care' | 'dept' | 'brew' | 'larder' | 'nuts' | 'smoke' | 'craft' | 'sun' | 'warung' | 'sound' | 'synth' | 'play' | 'weed' | 'telco' | 'posters' | 'white' | 'rugs' | 'yoga' | 'duck' | 'burger' | 'turkish' | 'diy' | 'lamps' | 'pets' | 'club';
export type Module = { id: string; trade: Trade | 'any'; /** Footprint and height (m). */ w: number; d: number; h: number; at: 'wall' | 'floor' | 'window' | 'hang'; build: (lod: Lod) => KitMesh };

export const g = (i: number, o?: Parameters<typeof paint>[1]): Paint => paint(COL.goods + (i % COL.goodsCount), o);
export const ACC = paint(COL.accent), ACC2 = paint(COL.accent2), FIX = paint(COL.fixture), SOFT = paint(COL.soft);
export const GLOW = paint('#fff3d8', { glow: true });
/** Every goods column in turn, for scatter. */
export const ALL = Array.from({ length: COL.goodsCount }, (_, i) => g(i));
export const GLOSSY = Array.from({ length: COL.goodsCount }, (_, i) => g(i, { gloss: true }));

export function backPanel(m: KitMesh, w: number, h: number, c: Paint, z0 = 0): void {
  m.rect([w / 2, 0.012, z0], [-w, 0, 0], [0, 0, h - z0], c, [0.2, 0.6, 9][m.lod]);
  if (m.lod === 0) for (const s of [-1, 1]) m.box(s * w / 2 - 0.018, s * w / 2 + 0.018, 0, 0.05, 0, h, FIX, { r: 0.004, skip: '-y-z' });
}
export function drawers(m: KitMesh, w: number, h: number, d: number, n: number, c: Paint): void {
  m.box(-w / 2, w / 2, 0, d, 0.06, h, c, { r: 0.008, skip: '-y-z' }); m.box(-w / 2 + 0.03, w / 2 - 0.03, 0, d - 0.04, 0, 0.06, DARK, { skip: '-y-z' });
  if (m.lod === 0) for (let i = 0; i < n; i++) { const x0 = -w / 2 + w * i / n + 0.012, x1 = -w / 2 + w * (i + 1) / n - 0.012; m.box(x0, x1, d, d + 0.012, 0.085, h - 0.03, c, { r: 0.005, skip: '-y' }); m.box((x0 + x1) / 2 - 0.045, (x0 + x1) / 2 + 0.045, d + 0.012, d + 0.026, h - 0.085, h - 0.072, CHROME, { r: 0.004 }); }
}
/** A shop counter with a till; `top` its worktop. */
export function counter(m: KitMesh, w: number, d: number, front: Paint, top: Paint, slats: boolean): void {
  m.box(-w / 2, w / 2, 0, d, 0.08, 0.98, front, { skip: '-z-y', step: 0.25 }); m.box(-w / 2 + 0.04, w / 2 - 0.04, 0.02, d - 0.05, 0, 0.08, DARK, { skip: '-z-y' });
  if (slats && m.lod === 0) for (let i = 0, n = Math.round(w / 0.075); i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; m.box(x - 0.024, x + 0.024, d, d + 0.016, 0.1, 0.96, front, { r: 0.006, skip: '-y-z+z' }); }
  m.box(-w / 2 - 0.03, w / 2 + 0.03, -0.01, d + 0.04, 0.98, 1.02, top, { r: 0.01, step: 0.25 });
}
export function till(m: KitMesh, x: number, y: number): void {
  // Seen from the street: the back of a slim screen on a foot.
  m.box(x - 0.07, x + 0.07, y - 0.06, y + 0.06, 1.02, 1.035, BLACK, { r: 0.004 }); m.box(x - 0.015, x + 0.015, y - 0.01, y + 0.01, 1.035, 1.14, CHROME); m.box(x - 0.15, x + 0.15, y - 0.012, y + 0.012, 1.12, 1.34, BLACK, { r: 0.008 });
}
