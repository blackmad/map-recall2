import * as T from 'three';
import type {Frame} from './nearbar-kit';
import type {Decal} from './store-sign-kit';
import {wordOutlines} from './letter-outlines';

/** A word in solid letters on a wall frame, centred on `t`, its foot at `y`: `h` high, at most `w` wide, `d` thick from `out` metres off the wall. */
export function solidWord(decal: Decal, f: Frame, text: string, t: number, y: number, h: number, w: number, out: number, d: number, hex: string) {
  const V = (p: [number, number]) => new T.Vector2(p[0], p[1]);
  const shapes = wordOutlines(text, h, w).parts.map(p => { const s = new T.Shape(p.rings[0].map(V)); s.holes = p.rings.slice(1).map(r => new T.Path(r.map(V))); return s; });
  const g = new T.ExtrudeGeometry(shapes, {depth: d, bevelEnabled: false}), {origin, tangent, n} = f;
  g.rotateY(Math.atan2(n[0], n[1])); g.translate(origin[0] + tangent[0] * t + n[0] * out, y, origin[1] + tangent[1] * t + n[1] * out); decal(g, hex);
}
