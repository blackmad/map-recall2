/**
 * What the page's small objects cost on a real phone (`?ballast=1`, `?ballastFlat=1`; only the phone test's ride reads them).
 *
 * The page keeps some 2.35 million arrays and objects for the whole ride, and in Safari's engine a full clean-up walks each
 * of them: about 25 ms a million on a cloud machine (2 Jan 2027). Before any table of the city is rewritten, this asks the
 * phone what a million costs there. `ballast=1` keeps a million more, half coordinate pairs and half {x, y} like the city's own.
 * `ballastFlat=1` keeps as many bytes in one flat array, which nothing walks: the same memory without the objects.
 */
export interface BallastAsked { cells: number; flatMB: number }
const MAX_MILLIONS = 3;
/** Memory of one such object in Safari's engine, measured in Bun (pair 75, object 58 bytes). */
const BYTES_A_CELL = 66;

export function ballastAsked(search: string): BallastAsked | null {
  const q = new URLSearchParams(search), n = (k: string) => { const v = Number(q.get(k)); return v > 0 && v <= MAX_MILLIONS ? v : 0; };
  const cells = Math.round(n('ballast') * 1e6), flatMB = Math.round(n('ballastFlat') * BYTES_A_CELL);
  return cells || flatMB ? { cells, flatMB } : null;
}

/** Grows in slices while the game loads, so that its objects lie between the game's own, as the city's do. */
export class Ballast {
  readonly cells: unknown[] = [];
  flat: Float64Array | null = null;
  constructor(private readonly asked: BallastAsked) {}
  add(count: number): void {
    const end = Math.min(this.asked.cells, this.cells.length + count);
    for (let i = this.cells.length; i < end; i++) { const x = 4.9 + i * 1e-7, y = 52.3 + i * 1e-7; this.cells.push(i & 1 ? { x, y } : [x, y]); }
    // Written to, or the phone would not count it.
    if (this.asked.flatMB && !this.flat) this.flat = new Float64Array(this.asked.flatMB * 131072).fill(4.9);
  }
  finish(): void { this.add(this.asked.cells); }
}
