/**
 * A word set upright on a wall in the game's sign face (letter-outlines.ts), for banners and blade signs. `verticalLettering` in venue-kit
 * draws the same words from the 5x7 dot font; Arti et Amicitiae still uses that one.
 */
import * as T from 'three';
import type {BuildingTools, Colour} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import type {Frame} from './nearbar-kit';

/**
 * `text` with capitals `height` metres tall, at most `length` metres long, centred on `t` along the wall and starting at `y0`.
 * 'up' reads bottom to top from y0, 'down' reads top to bottom. The letters stand `d` metres proud of a face `out` metres before the wall.
 * Returns the length the word takes.
 */
export function uprightLetters(b: BuildingTools, f: Frame, text: string, t: number, y0: number, height: number, length: number, d: number, c: Colour, out = 0, dir: 'up' | 'down' = 'up'): number {
  const w = wordOutlines(text, height, length), v: number[] = [], up = dir === 'up';
  const put = ([u, h]: readonly number[], o: number) => {
    const s = t + (up ? w.height / 2 - h : h - w.height / 2), y = y0 + (up ? 1 : -1) * (u + w.width / 2);
    v.push(f.origin[0] + f.tangent[0] * s + f.n[0] * o, y, f.origin[1] + f.tangent[1] * s + f.n[1] * o);
  };
  for (const part of w.parts) {
    for (const tri of part.tris) for (const p of tri) put(p, out + d);
    for (const ring of part.rings) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; put(p, out + d); put(p, out); put(q, out); put(p, out + d); put(q, out); put(q, out + d); });
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, c);
  return w.width;
}
