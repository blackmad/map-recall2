// Sparse integer grids over typed 64 x 64 chunks (levels build cost, lane levels-ready-20261219). Pure, DOM-free.
// A Map keyed by one number per node hashed a heap number on every read: most of the level model's extra build time.

const SIDE = 64, AREA = SIDE * SIDE;
const chunkKey = (i: number, j: number): number => ((i >> 6) + 32768) * 65536 + ((j >> 6) + 32768);
const cellIn = (i: number, j: number): number => (j & 63) * SIDE + (i & 63);

/** `width` numbers per node (i, j), made on first use. */
export class ChunkNodes {
  private readonly chunks = new Map<number, { v: Float64Array; on: Uint8Array }>();
  private lastKey = NaN;
  private last: { v: Float64Array; on: Uint8Array } | undefined;
  /** The chunk and offset of the last `find`. */
  v!: Float64Array; o = 0;
  constructor(private readonly width: number) {}
  /** Points `v` and `o` at the node; true when it was there already, false when the caller must fill it. */
  find(i: number, j: number): boolean {
    const k = chunkKey(i, j);
    if (k !== this.lastKey) {
      this.last = this.chunks.get(k);
      if (!this.last) this.chunks.set(k, this.last = { v: new Float64Array(AREA * this.width), on: new Uint8Array(AREA) });
      this.lastKey = k;
    }
    const c = this.last!, n = cellIn(i, j);
    this.v = c.v; this.o = n * this.width;
    if (c.on[n]) return true;
    c.on[n] = 1;
    return false;
  }
}

/** A set of integer cells (i, j). */
export class ChunkSet {
  private readonly chunks = new Map<number, Uint8Array>();
  private lastKey = NaN;
  private last: Uint8Array | undefined;
  size = 0;
  /** Adds the cell; false when it was there. */
  add(i: number, j: number): boolean {
    const k = chunkKey(i, j);
    if (k !== this.lastKey || !this.last) { this.last = this.chunks.get(k); if (!this.last) this.chunks.set(k, this.last = new Uint8Array(AREA)); this.lastKey = k; }
    const n = cellIn(i, j);
    if (this.last[n]) return false;
    this.last[n] = 1; this.size++;
    return true;
  }
  has(i: number, j: number): boolean {
    const k = chunkKey(i, j);
    if (k !== this.lastKey) { this.last = this.chunks.get(k); this.lastKey = k; }
    return this.last !== undefined && this.last[cellIn(i, j)] === 1;
  }
}
