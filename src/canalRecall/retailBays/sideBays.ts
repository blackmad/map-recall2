import type { LngLat, RetailBay } from './types.ts';

/**
 * A corner shop in a custom model whose recipe opened its front street only (feedback 1965242d, "need to let retail wrap
 * around corners"). The side street's wall is whole, so its bay stands just out of that wall with no room behind it
 * (`clearM` 0: the glass shows the shop's pane, as where another model's wall stands behind a bay).
 */
export interface SideBay { pandId: string; /** Viewer's left and right end, on the wall. */ a: LngLat; b: LngLat; /** Outward normal, metres east and north. */ n: [number, number]; bearingDeg: number; /** How far the model's own wall stands out of a and b (m): a plinth, or a shell a little off the register's line. */ wallM?: number }

/** How far the shop front stands out of the wall: its panes lie behind its own line, and the wall's painted windows stand
 *  out a little themselves. */
export const SIDE_BAY_OUT_M = 0.14;

/** Where a wall stands, read at points over it (m out of the line, one a point): what nine points in ten stand behind. A
 *  lamp or a drainpipe does not count. Nothing read, or a wall more than 0.6 m off: 0. */
export function wallOutM(reads: readonly number[]): number {
  const near = reads.filter(r => Math.abs(r) <= 0.6).sort((a, b) => a - b);
  return near.length < 5 ? 0 : +near[Math.floor((near.length - 1) * 0.9)].toFixed(3);
}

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
  const m = SIDE_BAY_OUT_M + (side.wallM ?? 0), out = ([lng, lat]: LngLat): LngLat => [+(lng + side.n[0] * m / mPerLng).toFixed(8), +(lat + side.n[1] * m / mPerLat).toFixed(8)];
  const { signs: _signs, glass: _glass, door: _door, clearM: _clear, a: _a, b: _b, ...rest } = front;
  return { ...rest, a: out(side.a), b: out(side.b), door: false, clearM: 0, side: true };
}
