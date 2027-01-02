/**
 * The street network's corners as plain numbers once a ride's network stands (`?flatTables=0` keeps the objects).
 *
 * The page holds 73,000 street pieces all ride and looks at the few around the rider. Their corners were some 250,000 `{x, y}`
 * objects, and a full memory clean-up in Safari walks every one (HISTORY.md, 2027-01-02). Afterwards all corners lie in one list
 * of numbers and a piece's `points` are made when somebody reads them, the last few hundred pieces kept as they were made.
 *
 * `points` stays an own property that is listed, so `{ ...segment }` and a worker message carry the corners as before. Nobody
 * writes to a built network's corners; what `points` hands out is a copy.
 */
export interface Corner { x: number; y: number }
export interface StreetPiece { points: readonly Corner[] }

const RECENT = 512;
/** Not listed, so a copy of a piece does not carry it (its `points` are plain by then). */
const NUMBER = Symbol('number in the packed network');
const plain = (p: Corner): boolean => { let n = 0; for (const k in p) { if (k !== 'x' && k !== 'y') return false; n++; } return n === 2 && typeof p.x === 'number' && typeof p.y === 'number'; };

/** Packs the pieces in place; those whose corners say more than x and y, or that are packed already, stay. Returns how many it packed. */
export function packStreetPoints(segments: readonly StreetPiece[]): number {
  const todo: StreetPiece[] = [];
  let corners = 0;
  for (const s of segments) {
    const own = Object.getOwnPropertyDescriptor(s, 'points');
    if (!own?.configurable || !Array.isArray(own.value) || !own.value.length || !own.value.every(plain)) continue;
    todo.push(s); corners += own.value.length;
  }
  const numbers = new Float64Array(corners * 2), from = new Uint32Array(todo.length + 1);
  const recentOf = new Int32Array(RECENT).fill(-1), recentIs: (Corner[] | null)[] = new Array(RECENT).fill(null);
  // One function for all pieces, the piece's number beside it: a function of its own for each would be walked like the corners.
  const points: PropertyDescriptor = {
    configurable: true, enumerable: true,
    get(this: { [NUMBER]: number }): Corner[] {
      const i = this[NUMBER], place = i % RECENT;
      if (recentOf[place] === i) return recentIs[place]!;
      const out: Corner[] = [];
      for (let k = from[i]; k < from[i + 1]; k += 2) out.push({ x: numbers[k], y: numbers[k + 1] });
      recentOf[place] = i; recentIs[place] = out;
      return out;
    },
  };
  let at = 0;
  todo.forEach((s, i) => {
    for (const p of s.points) { numbers[at++] = p.x; numbers[at++] = p.y; }
    from[i + 1] = at;
    Object.defineProperty(s, NUMBER, { value: i });
    Object.defineProperty(s, 'points', points);
  });
  return todo.length;
}
