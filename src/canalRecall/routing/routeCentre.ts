/**
 * The drawn route line keeps to the middle of the surveyed street.
 *
 * A route runs along OpenStreetMap's middle line of a street, and that can lie a metre or more beside the real middle: on the
 * Quellijnstraat (52.35690, 4.88768) the edge of the blue line went under the kerb and the planted beds, and where the lanes
 * part round an island the line ran over it. Riding is not changed, only the line on the ground.
 *
 * Offline (scripts/own-ground/build-route-centre.ts) `sideSteps` says how far to the side the line has to go along a
 * street, and the places where that is not nothing go into route-centre-v1, a file per square kilometre. In the game `RouteCentre.line` moves
 * a route by them, once the files near it are there; until then, and where a file is missing, the line is drawn as it came.
 * Local metres (ownGround/gameFrame.ts).
 */
export type Vec2 = [number, number];

/** Room the line needs on each side (m): half its casing, and what the kerb and the plants of a bed take. */
export const LINE_ROOM_M = 1.75;
/** The furthest the line may step aside (m), how finely it is looked for, and the step not worth making. */
export const SIDE_MAX_M = 4, SIDE_STEP_M = 0.25, SIDE_MIN_M = 0.2;
/** Samples along a street, and how far a route's point may lie from the sample that it takes its step from (m). */
export const ALONG_M = 4, REACH_M = 3;

/** The places looked at across the street: -SIDE_MAX_M … SIDE_MAX_M. */
const HALF = SIDE_MAX_M / SIDE_STEP_M, PLACES = 2 * HALF + 1;
/** Beside the street costs as much as this lack of room (m). Lack of room, against stepping aside further, per metre; and lying aside, per sample. */
const OFF_M = 2.5, NARROW = 4, ASIDE = 0.15;

/**
 * How much room (m, at most LINE_ROOM_M) the line lacks on its tighter side at each place across the street through a point
 * of its middle line, going in the direction `u`; from the right to the left. In a street or path too narrow for it the
 * middle lacks nothing, else the line would leave a cycle path for the road beside it.
 */
export function lackOfRoom(ride: (x: number, y: number) => boolean, [x, y]: Vec2, [u, v]: Vec2): Float32Array {
  const out = new Float32Array(PLACES).fill(OFF_M), n = HALF + Math.ceil(LINE_ROOM_M / SIDE_STEP_M), on = (i: number) => ride(x - v * i * SIDE_STEP_M, y + u * i * SIDE_STEP_M);
  for (let i = -n; i <= n; i++) {
    if (!on(i)) continue;
    let j = i; while (j < n && on(j + 1)) j++;
    if (j - i >= 1 / SIDE_STEP_M) for (let k = Math.max(i, -HALF); k <= Math.min(j, HALF); k++) out[k + HALF] = Math.max(0, Math.min(LINE_ROOM_M, Math.floor((j - i) / 2) * SIDE_STEP_M) - Math.min(k - i, j - k) * SIDE_STEP_M);
    i = j;
  }
  return out;
}

/**
 * Metres to the left (negative: right) that the line steps aside at each sample along one street, from the room at each. It
 * takes the middle of the whole street into account: it does not swing back at every crossing, nor jump from one lane to the
 * other where an island lies on the middle line. Nothing where that is under SIDE_MIN_M, or where
 * no street is in reach.
 */
export function sideSteps(lacks: readonly Float32Array[]): number[] {
  const from: Uint8Array[] = [];
  let cost = new Float64Array(PLACES);
  for (const lack of lacks) {
    const back = new Uint8Array(PLACES).map((_, k) => k), next = cost.slice();
    for (let k = 1; k < PLACES; k++) if (next[k - 1] + SIDE_STEP_M < next[k]) { next[k] = next[k - 1] + SIDE_STEP_M; back[k] = back[k - 1]; }
    for (let k = PLACES - 2; k >= 0; k--) if (next[k + 1] + SIDE_STEP_M < next[k]) { next[k] = next[k + 1] + SIDE_STEP_M; back[k] = back[k + 1]; }
    for (let k = 0; k < PLACES; k++) next[k] += NARROW * lack[k] + ASIDE * Math.abs(k - HALF) * SIDE_STEP_M;
    from.push(back); cost = next;
  }
  let at = HALF;
  for (let k = 0; k < PLACES; k++) if (cost[k] < cost[at]) at = k;
  const out = new Array<number>(lacks.length);
  for (let i = lacks.length - 1; i >= 0; i--) { out[i] = lacks[i][at] < OFF_M ? (at - HALF) * SIDE_STEP_M : 0; at = from[i][at]; }
  return out.map(s => (Math.abs(s) < SIDE_MIN_M ? 0 : s));
}

/** Places with a step: x, y, the step's x and y, in decimetres, each less the one before; `n` of them. */
export interface RouteCentreFile { version: 1; steps: number[] }
export interface CentreStep { at: Vec2; by: Vec2 }
export function encodeSteps(steps: readonly CentreStep[]): RouteCentreFile {
  const out: number[] = []; let px = 0, py = 0;
  for (const { at, by } of steps) { const x = Math.round(at[0] * 10), y = Math.round(at[1] * 10); out.push(x - px, y - py, Math.round(by[0] * 10), Math.round(by[1] * 10)); px = x; py = y; }
  return { version: 1, steps: out };
}

/** Side of a file's square (m). */
export const CENTRE_CELL_M = 1000;
export const ROUTE_CENTRE_EXTRACT = 'route-centre-v1';
export const centreCell = ([x, y]: Vec2): string => `${Math.floor(x / CENTRE_CELL_M)}_${Math.floor(y / CENTRE_CELL_M)}`;

export class RouteCentre {
  private readonly grid = new Map<number, CentreStep[]>();
  private readonly asked = new Set<string>();
  private index: Promise<ReadonlySet<string>> | null = null;
  /** `read`: a file of the extract, null when there is none to read. `onMore`: a file came in, so draw the line again. */
  constructor(private readonly read: (path: string) => Promise<unknown> = () => Promise.resolve(null), private readonly onMore: () => void = () => {}) {}
  private key(x: number, y: number) { return (Math.floor(x / REACH_M) + 50000) * 100000 + Math.floor(y / REACH_M) + 50000; }
  add(file: RouteCentreFile): void {
    let x = 0, y = 0;
    for (let i = 0; i + 3 < file.steps.length; i += 4) {
      x += file.steps[i]; y += file.steps[i + 1];
      const s: CentreStep = { at: [x / 10, y / 10], by: [file.steps[i + 2] / 10, file.steps[i + 3] / 10] }, k = this.key(s.at[0], s.at[1]), l = this.grid.get(k);
      if (l) l.push(s); else this.grid.set(k, [s]);
    }
  }
  /** Fetches the files that these points lie in. A failed one is asked for again next time. */
  private ask(points: readonly Vec2[]): void {
    for (const key of new Set(points.map(centreCell))) {
      if (this.asked.has(key)) continue;
      this.asked.add(key);
      this.index ??= this.read(`${ROUTE_CENTRE_EXTRACT}/index.json`).then(q => new Set((q as { cells?: string[] } | null)?.cells ?? []));
      this.index.then(async have => {
        if (!have.has(key)) return;
        this.add(await this.read(`${ROUTE_CENTRE_EXTRACT}/cells/${key}.json.gz`) as RouteCentreFile); this.onMore();
      }).catch(() => { this.asked.delete(key); this.index = null; });
    }
  }
  /** The step of the nearest sample, of those that go across `u`: a crossing street has its own. */
  private stepAt([x, y]: Vec2, [u, v]: Vec2): Vec2 {
    let best = REACH_M, by: Vec2 = [0, 0];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of this.grid.get(this.key(x + i * REACH_M, y + j * REACH_M)) ?? []) {
      const d = Math.hypot(s.at[0] - x, s.at[1] - y), l = Math.hypot(s.by[0], s.by[1]);
      if (d < best && Math.abs(s.by[0] * u + s.by[1] * v) < 0.5 * l) { best = d; by = s.by; }
    }
    return by;
  }
  /** The line along the middle of the streets it follows. Where nothing has to move, its own points come back. */
  line(points: readonly Vec2[]): Vec2[] {
    this.ask(points);
    const at: Vec2[] = [], by: Vec2[] = [], own: boolean[] = [];
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[i + 1] ?? points[i - 1], l = b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0, u: Vec2 = l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [1, 0];
      const n = points[i + 1] ? Math.max(1, Math.ceil(l / ALONG_M)) : 1;
      for (let k = 0; k < n; k++) {
        const p: Vec2 = k ? [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] : a, s = this.stepAt(p, u);
        if (s[0] || s[1]) moved = true;
        at.push(p); by.push(s); own.push(k === 0);
      }
    }
    if (!moved) return points.slice();
    // Three neighbours together, so that the line slides over and does not jump.
    const mean = (i: number, c: 0 | 1) => { let s = 0, n = 0; for (let k = Math.max(0, i - 1); k <= Math.min(by.length - 1, i + 1); k++) { s += by[k][c]; n++; } return s / n; };
    return at.flatMap((p, i): Vec2[] => { const x = mean(i, 0), y = mean(i, 1); return x || y || own[i] ? [[p[0] + x, p[1] + y]] : []; });
  }
}
