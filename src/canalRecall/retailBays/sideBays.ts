import type { LngLat, RetailBay } from './types.ts';

/**
 * A corner shop in a custom model whose recipe opened its front street only (feedback 1965242d, "need to let retail wrap
 * around corners"). The side street's wall is whole, so its bay stands just out of that wall with no room behind it
 * (`clearM` 0: the glass shows the shop's pane, as where another model's wall stands behind a bay).
 */
export interface SideBay { pandId: string; /** Viewer's left and right end, on the wall. */ a: LngLat; b: LngLat; /** Outward normal, metres east and north. */ n: [number, number]; bearingDeg: number; /** How far the model's own wall stands out of a and b (m): a plinth, or a shell a little off the register's line. Two numbers, at a and at b, for a wall that runs askew of it. */ wallM?: number | [number, number] }

/** How far the shop front stands out of the wall: its panes lie 0.14 m behind its own line, and the wall's painted windows
 *  stand out a little themselves. At 0.14 the last pane of Xenos lay in the brick, where the wall is 2 mm further out. */
export const SIDE_BAY_OUT_M = 0.17;

/** Where a wall stands, read at points over it (m out of the line, one a point): what nine points in ten stand behind. A
 *  lamp or a drainpipe does not count. Nothing read, or a wall more than 0.6 m off: 0. */
export function wallOutM(reads: readonly number[]): number {
  const near = reads.filter(r => Math.abs(r) <= 0.6).sort((a, b) => a - b);
  return near.length < 5 ? 0 : +near[Math.floor((near.length - 1) * 0.9)].toFixed(3);
}

/** A wall further askew than this over its length (m) is met at both ends. */
export const ASKEW_M = 0.05;
/** Where a wall stands at both ends of the line it was read along; reads are [part of the way from a to b, m out of the line].
 *  One number when it runs along the line. Xenos's side wall is 0.2 m askew: half its pane stood in the brick. */
export function wallLine(reads: readonly (readonly [number, number])[]): number | [number, number] {
  const near = reads.filter(r => Math.abs(r[1]) <= 0.6), flat = wallOutM(near.map(r => r[1])), slopes: number[] = [];
  for (const p of near) for (const q of near) if (q[0] - p[0] > 0.3) slopes.push((q[1] - p[1]) / (q[0] - p[0]));
  if (near.length < 20 || !slopes.length) return flat;
  const k = slopes.sort((a, b) => a - b)[slopes.length >> 1];
  if (Math.abs(k) < ASKEW_M) return flat;
  const c = wallOutM(near.map(r => r[1] - k * r[0]));
  return [+c.toFixed(3), +(c + k).toFixed(3)];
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
  const [ma, mb] = Array.isArray(side.wallM) ? side.wallM : [side.wallM ?? 0, side.wallM ?? 0], out = ([lng, lat]: LngLat, wall: number, m = SIDE_BAY_OUT_M + wall): LngLat => [+(lng + side.n[0] * m / mPerLng).toFixed(8), +(lat + side.n[1] * m / mPerLat).toFixed(8)];
  const { signs: _signs, glass: _glass, door: _door, clearM: _clear, a: _a, b: _b, ...rest } = front;
  return { ...rest, a: out(side.a, ma), b: out(side.b, mb), door: false, clearM: 0, side: true };
}

/** A model whose own builder opened the side wall (kinkerstraat-56-84, Xenos: ride note ee5ffaf3 "why blurry?") carries real
 *  bays with rooms there; the roomless side bay in front of them would stand over them as a flat picture. True when an open
 *  bay of the pand runs along the side: parallel to it, within `nearM` of its line and over it. */
export function sideAlreadyOpen(side: Pick<SideBay, 'a' | 'b' | 'n'>, bays: readonly Pick<RetailBay, 'a' | 'b'>[], mPerLng: number, mPerLat: number, nearM = 0.6): boolean {
  const xy = ([lng, lat]: LngLat): [number, number] => [(lng - side.a[0]) * mPerLng, (lat - side.a[1]) * mPerLat];
  const B = xy(side.b), len = Math.hypot(B[0], B[1]);
  if (len < 1e-6) return false;
  const u: [number, number] = [B[0] / len, B[1] / len];
  return bays.some(bay => {
    const p = xy(bay.a), q = xy(bay.b), d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(d[0], d[1]);
    if (l < 1e-6 || Math.abs((d[0] * side.n[0] + d[1] * side.n[1]) / l) > 0.2) return false;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], off = Math.abs(m[0] * side.n[0] + m[1] * side.n[1]), along = m[0] * u[0] + m[1] * u[1];
    return off <= nearM && along > 0 && along < len;
  });
}
