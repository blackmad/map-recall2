import * as T from 'three';
import type {FR} from './modern-front-kit';
import {storeSign, type Decal} from './store-sign-kit';

/** Lidl's own signs as flat geometry: the round mark and the prints of fruit that cover its windows. Used by soerabajastraat-4 and nobelweg-27. */

/** A flat disc on a wall frame, `out` off it. */
export function disc(decal: Decal, F: FR, t: number, y: number, r: number, out: number, hex: string, n = 24) {
  const g = new T.CircleGeometry(r, n); g.rotateY(Math.atan2(F.f.n[0], F.f.n[1])); g.translate(F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * out, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * out); decal(g, hex);
}
/** The mark on a blue board `w` wide, centred on (t, y): yellow disc, red ring and figure, blue letters. The board itself is the builder's. */
export function lidlMark(decal: Decal, F: FR, t: number, y: number, w: number, out: number) {
  disc(decal, F, t, y, w * 0.45, out + 0.036, '#f7e01c', 32); storeSign(decal, 'lidl-red', '#d8202a', F.f, t, y - w * 0.465, w * 0.93, out, 0.07); storeSign(decal, 'lidl', '#0b4ea2', F.f, t, y - w * 0.081, w * 0.772, out, 0.07);
}
const HUE = ['#8a9a3f', '#c9452f', '#e0b53a', '#5f7a35', '#d9772c', '#7a2f3a', '#b9c26a'];
/** Fruit and vegetables as discs of colour between t0 and t1, y0 and y1, the lowest `out` off the wall. */
export function fruitPrint(decal: Decal, F: FR, t0: number, t1: number, y0: number, y1: number, out: number) {
  const n = Math.round((t1 - t0) * 5.6);
  for (let k = 0; k < n; k++) disc(decal, F, t0 + 0.3 + (k + 0.5) / n * (t1 - t0 - 0.6), y0 + 0.37 + (y1 - y0 - 0.79) * ((k * 0.618) % 1), 0.17 + 0.13 * ((k * 0.377) % 1), out + 0.022 * (k % 4), HUE[(k * 3) % 7], 9);
}
