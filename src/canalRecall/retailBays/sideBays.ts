import type { LngLat, RetailBay } from './types.ts';

/**
 * A corner shop in a custom model whose recipe opened its front street only (feedback 1965242d, "need to let retail wrap
 * around corners"). The side street's wall is whole, so its bay stands just out of that wall with no room behind it
 * (`clearM` 0: the glass shows the shop's pane, as where another model's wall stands behind a bay).
 */
export interface SideBay { pandId: string; /** Viewer's left and right end, on the wall. */ a: LngLat; b: LngLat; /** Outward normal, metres east and north. */ n: [number, number]; bearingDeg: number }

/** How far the shop front stands out of the wall: its panes lie behind its own line, and the wall's painted windows stand
 *  out a little themselves. */
export const SIDE_BAY_OUT_M = 0.14;

/** Sides of one wall that touch are one bay; the shorter pieces of a wall with a step stay apart. */
export function joinSides<S extends { a: [number, number]; b: [number, number]; n: [number, number] }>(sides: readonly S[], gapM = 0.15): S[] {
  const out: S[] = [];
  for (const s0 of sides) {
    let s = { ...s0 };
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < out.length; i++) {
        const o = out[i], near = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= gapM;
        if (o.n[0] * s.n[0] + o.n[1] * s.n[1] < 0.999) continue;
        if (near(o.b, s.a)) s = { ...s, a: o.a }; else if (near(s.b, o.a)) s = { ...s, b: o.b }; else continue;
        out.splice(i, 1); again = true; break;
      }
    }
    out.push(s);
  }
  return out;
}

/** The side bay as the extract carries it: the heights, paint and model of the pand's own front bay. */
export function sideBayOf(side: SideBay, front: RetailBay, mPerLng: number, mPerLat: number): RetailBay {
  const out = ([lng, lat]: LngLat): LngLat => [+(lng + side.n[0] * SIDE_BAY_OUT_M / mPerLng).toFixed(8), +(lat + side.n[1] * SIDE_BAY_OUT_M / mPerLat).toFixed(8)];
  const { signs: _signs, glass: _glass, door: _door, clearM: _clear, a: _a, b: _b, ...rest } = front;
  return { ...rest, a: out(side.a), b: out(side.b), door: false, clearM: 0, side: true };
}
