/**
 * Packs on a shelf as a shop stocks them: a whole block of one product side by side, all one height, its label to the
 * street, then the next product. Each pack had its own colour, height and shape before, which read as confetti through the
 * glass (David 2026-12-25). What goes where is written down, not diced.
 */
import { COL, g } from './common.js';
import { LABEL, type Label } from './labels.js';
import { paint, type KitMesh, type Paint } from './mesh.js';

export type Product = { label: Label; /** Palette goods column (0-7) of its colour; OWN: the shop's own brand, in its accent colour. */ col: number; /** One pack (m). */ w: number; h: number };
export const OWN = -1;
const GROUND = paint('#f1eee5'), CAP = paint('#f4f1ea', { gloss: true });
const SIZE: Record<Label['art'], [number, number]> = { box: [0.115, 0.24], bag: [0.12, 0.235], carton: [0.09, 0.26], bottle: [0.078, 0.28], can: [0.08, 0.12], tube: [0.13, 0.06], pack: [0.14, 0.17], jar: [0.085, 0.13], crate: [0.15, 0.27] };
export const product = (name: keyof typeof LABEL, col: number, k = 1): Product => { const label: Label = LABEL[name], [w, h] = SIZE[label.art]; return { label, col, w, h: h * k }; };

/** One product over [x0, x1], its packs' front at y1, the shelf `room` metres high: cans and tubes are stacked to fill it. */
export function block(m: KitMesh, x0: number, x1: number, y1: number, z: number, room: number, p: Product, glow = false): void {
  const tint = p.col === OWN ? paint(COL.accent, { gloss: true, glow }) : g(p.col, { gloss: true, glow }), body: Paint = p.label.white ? GROUND : tint, n = Math.max(1, Math.round((x1 - x0) / p.w)), w = (x1 - x0) / n, high = Math.min(p.h, room - 0.02), art = p.label.art, back = Math.max(0.09, w * 0.9);
  const tall = art === 'can' || art === 'tube' ? Math.max(1, Math.floor(room * 0.86 / high)) : 1, cell = p.label.cell;
  if (m.lod === 2) { m.box(x0, x1, y1 - back, y1, z, z + high * tall, body, { skip: '-y-z', step: 9 }); return; }
  if (art === 'bottle' || art === 'can') {
    const r = w * 0.45, seg = m.lod ? 5 : 9, cy = y1 - r;
    for (let i = 0; i < n; i++) for (let k = 0; k < tall; k++) {
      const x = x0 + (i + 0.5) * w, zz = z + k * high;
      if (art === 'can') m.lathe(x, cy, [[r, zz], [r, zz + high - 0.003]], CAP, { seg });
      else m.lathe(x, cy, [[r, zz], [r, zz + high * 0.66], [r * 0.4, zz + high * 0.82], [r * 0.4, zz + high]], (j: number) => (j >= 2 ? CAP : body), { seg });
      // The label is a flat card a hair before the round of the pack: at a shop window's distance the curve does not show.
      const top = art === 'can' ? high * 0.96 : high * 0.62, foot = art === 'can' ? high * 0.03 : high * 0.04;
      m.label([x + r * 0.86, y1 + 0.001, zz + foot], [-r * 1.72, 0, 0], [0, 0, top - foot], cell, tint);
    }
    return;
  }
  for (let k = 0; k < tall; k++) {
    m.box(x0, x1, y1 - back, y1, z + k * high, z + (k + 1) * high, body, { skip: k < tall - 1 ? '-y-z+y+z' : '-y-z+y', step: 9 });
    for (let i = 0; i < n; i++) m.label([x1 - i * w, y1, z + k * high], [-w, 0, 0], [0, 0, high], cell, tint);
  }
}
/** A shelf of products from left to right as the customer sees them, each `share` of its length. */
export function stock(m: KitMesh, x0: number, x1: number, y1: number, z: number, room: number, row: ReadonlyArray<readonly [Product, number]>, glow = false): void {
  const total = row.reduce((s, r) => s + r[1], 0); let x = x1;
  for (const [p, share] of row) { const w = (x1 - x0) * share / total; block(m, x - w + 0.004, x - 0.004, y1, z, room, p, glow); x -= w; }
}
