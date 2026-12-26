/** Framed posters: one on an open place of a wall, or among a bench's prints. The pictures are invented ones (shopArt.ts). */
import { FIX, g, type Module } from '../common.js';
import { KitMesh, type Paint } from '../mesh.js';
import { DARK, WHITE } from '../pieces.js';
import { POSTER, type PosterName } from '../shopArt.js';

/** A poster `w` wide (2:3), its foot at `z`, in a thin frame. The picture is the front itself: the frame's own face behind it is left out. */
export function poster(m: KitMesh, x: number, z: number, w: number, cell: number, plain: Paint, frame: Paint = FIX): void {
  const h = w * 1.5, y = 0.034, e = 0.022;
  m.box(x - w / 2, x + w / 2, 0.012, y, z, z + h, frame, { skip: '-y+y' });
  for (const [x0, x1, z0, z1] of [[-w / 2, w / 2, 0, e], [-w / 2, w / 2, h - e, h], [-w / 2, e - w / 2, e, h - e], [w / 2 - e, w / 2, e, h - e]]) m.rect([x + x1, y, z + z0], [x0 - x1, 0, 0], [0, 0, z1 - z0], frame, 9);
  m.art([x + w / 2 - e, y - 0.002, z + e], [2 * e - w, 0, 0], [0, 0, h - 2 * e], cell, plain);
}
/** A bare wall with one poster at eye height, and its skirting. */
export const POSTERS: Module[] = (Object.keys(POSTER) as PosterName[]).map((name, i): Module => ({ id: `posters-${name}`, trade: 'posters', w: 1.2, d: 0.06, h: 2.1, at: 'wall', build: lod => {
  const m = new KitMesh(lod); m.box(-0.6, 0.6, 0.004, 0.022, 0, 0.09, WHITE, { skip: '-y-z' }); poster(m, 0, 1.05, 0.66, POSTER[name], g(i), i % 2 ? DARK : FIX); return m;
} }));
