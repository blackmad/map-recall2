/**
 * Big-store signs as solid letters: the chain's own logo drawing (chain-logo-outlines.ts) extruded and set on a wall frame.
 * For the building-scale signs of a shopping centre (over its entrance, high on an end wall); a shopfront's own sign is the
 * live tenant's (retail bays), never this kit's.
 */
import * as T from 'three';
import type {Frame} from './nearbar-kit';
import type {LogoOutline} from './chain-logo-outlines';
import OUTLINES from './chain-logo-outlines.json';

export type StoreSign = keyof typeof OUTLINES;
export type Decal = (g: T.BufferGeometry, hex: string) => void;
const logo = (k: StoreSign) => OUTLINES[k] as unknown as LogoOutline;
/** Height of a logo drawn `w` metres wide. */
export const signHeight = (k: StoreSign, w: number) => logo(k).aspect * w;

/** The logo `w` metres wide, centred on `t`, its ink standing on height `y`, from `out` to `out + d` off the wall plane. */
export function logoGeometry(k: StoreSign, f: Frame, t: number, y: number, w: number, out: number, d = 0.12): T.BufferGeometry {
  const V = (p: number[]) => new T.Vector2((p[0] - 0.5) * w, p[1] * w);
  const shapes = logo(k).shapes.map(s => { const sh = new T.Shape(s.rings[0].map(V)); sh.holes = s.rings.slice(1).map(r => new T.Path(r.map(V))); return sh; });
  const g = new T.ExtrudeGeometry(shapes, {depth: d, bevelEnabled: false});
  g.rotateY(Math.atan2(f.n[0], f.n[1]));
  g.translate(f.origin[0] + f.tangent[0] * t + f.n[0] * out, y, f.origin[1] + f.tangent[1] * t + f.n[1] * out);
  return g;
}
export function storeSign(decal: Decal, k: StoreSign, hex: string, f: Frame, t: number, y: number, w: number, out: number, d = 0.12) {
  decal(logoGeometry(k, f, t, y, w, out, d), hex);
}
