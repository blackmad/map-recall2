// The list of closed alleys, and which walls of the city's base map close one. build-alley-gates.ts writes the list;
// build-ground-extras.ts puts it into the cells.
import { readFileSync } from 'node:fs';
import { ALLEY_GATE_WIDTH, type AlleyGateKind } from '../../src/canalRecall/ownGround/alleyGates.ts';

type P = readonly [number, number];
export interface AlleyGate { id: string; k: AlleyGateKind; line: [[number, number], [number, number]] }
export const ALLEY_GATES_FILE = 'scripts/own-ground/alley-gates.json';
export const readAlleyGates = (): AlleyGate[] => (JSON.parse(readFileSync(ALLEY_GATES_FILE, 'utf8')) as { gates: AlleyGate[] }).gates;

/** Segments in 10 m squares, each with the thing it belongs to. */
export class Segments {
  private cells = new Map<string, { a: P; b: P; id: string }[]>();
  add(a: P, b: P, id: string): void {
    const s = { a, b, id };
    for (let x = Math.floor(Math.min(a[0], b[0]) / 10); x <= Math.floor(Math.max(a[0], b[0]) / 10); x++)
      for (let y = Math.floor(Math.min(a[1], b[1]) / 10); y <= Math.floor(Math.max(a[1], b[1]) / 10); y++) {
        const k = `${x},${y}`, c = this.cells.get(k); if (c) c.push(s); else this.cells.set(k, [s]);
      }
  }
  private in(a: P, b: P, r: number) {
    const out = new Set<{ a: P; b: P; id: string }>();
    for (let x = Math.floor((Math.min(a[0], b[0]) - r) / 10); x <= Math.floor((Math.max(a[0], b[0]) + r) / 10); x++)
      for (let y = Math.floor((Math.min(a[1], b[1]) - r) / 10); y <= Math.floor((Math.max(a[1], b[1]) + r) / 10); y++) for (const s of this.cells.get(`${x},${y}`) ?? []) out.add(s);
    return out;
  }
  /** The things with a segment within `r` metres of the point. */
  near(p: P, r: number): Set<string> {
    const out = new Set<string>();
    for (const { a, b, id } of this.in(p, p, r)) {
      const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0;
      if (Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy) <= r) out.add(id);
    }
    return out;
  }
  /** Metres from `p` towards `q` to the first segment crossed, or null. */
  first(p: P, q: P): number | null {
    let best: number | null = null;
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    for (const { a, b } of this.in(p, q, 0)) {
      const ex = b[0] - a[0], ey = b[1] - a[1], d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-9) continue;
      const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / d, s = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / d;
      if (t >= 0 && t <= 1 && s >= 0 && s <= 1 && (best === null || t * len < best)) best = t * len;
    }
    return best;
  }
}

/** The survey's line ends this close to the house it meets, metres. */
const AT_HOUSE_M = 0.4;
/** A street this close, with no house between, is the one the mouth opens on, metres. */
const STREET_M = 18;

export type Refusal = 'width' | 'not between two houses' | 'along a wall' | 'a way runs through' | 'no street in sight' | 'street on both sides';
/** Whether a wall (local metres) closes an alley mouth on a street, or why not. */
export function closesAlley(line: readonly P[], houses: Segments, ways: Segments): Refusal | null {
  const a = line[0], b = line[line.length - 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let len = 0; for (let i = 1; i < line.length; i++) len += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  if (w < ALLEY_GATE_WIDTH.min || w > ALLEY_GATE_WIDTH.max || len > w * 1.1) return 'width';
  const na = houses.near(a, AT_HOUSE_M), nb = houses.near(b, AT_HOUSE_M);
  if (!na.size || !nb.size || new Set([...na, ...nb]).size < 2) return 'not between two houses';
  const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (houses.near(m, Math.min(0.25, w / 5)).size) return 'along a wall';
  if (ways.first(a, b) !== null) return 'a way runs through';
  const n: P = [(b[1] - a[1]) / w, (a[0] - b[0]) / w];
  const open = [1, -1].filter(s => {
    const from: P = [m[0] + n[0] * s * 0.4, m[1] + n[1] * s * 0.4], to: P = [m[0] + n[0] * s * STREET_M, m[1] + n[1] * s * STREET_M];
    const street = ways.first(from, to), house = houses.first(from, to);
    return street !== null && (house === null || house > street);
  });
  return open.length === 1 ? null : open.length ? 'street on both sides' : 'no street in sight';
}
