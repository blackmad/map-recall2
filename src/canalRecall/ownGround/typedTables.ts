/** Small tables of numbers for the passes that go over every triangle of a cell (groundResolver.ts, groundValidator.ts): a Map or an array per triangle costs those seconds. Pure. */

/** Whole numbers from 0 to 2^53 to numbers of 32 bits. */
export class Keys {
  private keys: Float64Array; private vals: Int32Array; private mask: number; size = 0;
  constructor(expected = 1024) { let c = 16; while (c < expected * 2) c *= 2; this.keys = new Float64Array(c).fill(-1); this.vals = new Int32Array(c); this.mask = c - 1; }
  private slot(k: number): number {
    let h = Math.imul(k ^ Math.imul(Math.floor(k / 4294967296), 0x9e3779b1), 0x85ebca6b); h = Math.imul(h ^ h >>> 15, 0xc2b2ae35); h ^= h >>> 13;
    let i = h & this.mask; while (this.keys[i] !== k && this.keys[i] !== -1) i = i + 1 & this.mask; return i;
  }
  /** The value under k, or `none`. */
  get(k: number, none = -1): number { const i = this.slot(k); return this.keys[i] === k ? this.vals[i] : none; }
  set(k: number, v: number): void {
    const i = this.slot(k); if (this.keys[i] === k) { this.vals[i] = v; return; }
    this.keys[i] = k; this.vals[i] = v; if (++this.size * 2 > this.mask) this.grow();
  }
  /** The number of this key: its value when known, else the next one from 0 up (for a table filled by `id` alone). */
  id(k: number): number { const i = this.slot(k); if (this.keys[i] === k) return this.vals[i]; const v = this.size; this.keys[i] = k; this.vals[i] = v; if (++this.size * 2 > this.mask) this.grow(); return v; }
  /** One more under k; the new count. */
  add(k: number): number { const i = this.slot(k); if (this.keys[i] === k) return ++this.vals[i]; this.keys[i] = k; this.vals[i] = 1; if (++this.size * 2 > this.mask) this.grow(); return 1; }
  private grow(): void {
    const k = this.keys, v = this.vals; this.keys = new Float64Array(k.length * 2).fill(-1); this.vals = new Int32Array(k.length * 2); this.mask = k.length * 2 - 1;
    for (let i = 0; i < k.length; i++) if (k[i] !== -1) { const s = this.slot(k[i]); this.keys[s] = k[i]; this.vals[s] = v[i]; }
  }
}

/** A list that grows, of floats or (Ints) of whole numbers. */
export class Floats { a: Float64Array; n = 0; constructor(room = 4096) { this.a = new Float64Array(room); } push(v: number): void { if (this.n === this.a.length) { const b = new Float64Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }
export class Singles { a: Float32Array; n = 0; constructor(room = 4096) { this.a = new Float32Array(room); } push(v: number): void { if (this.n === this.a.length) { const b = new Float32Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }
export class Ints { a: Int32Array; n = 0; constructor(room = 4096) { this.a = new Int32Array(room); } push(v: number): void { if (this.n === this.a.length) { const b = new Int32Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }

/** Pairs of numbers (an edge's two points) to a value, filed by the first: neighbours in a mesh lie near each other in memory, which a hash throws away. */
export class Pairs {
  private readonly head: Int32Array; private readonly next: Int32Array; private readonly second: Int32Array; readonly value: Int32Array; size = 0;
  /** First numbers under n, at most `room` pairs. */
  constructor(n: number, room: number) { this.head = new Int32Array(n).fill(-1); this.next = new Int32Array(room); this.second = new Int32Array(room); this.value = new Int32Array(room); }
  /** Where the pair's value is, or -1. */
  find(a: number, b: number): number { let i = this.head[a]; while (i >= 0 && this.second[i] !== b) i = this.next[i]; return i; }
  /** The same, made with value 0 when it is new. */
  at(a: number, b: number): number { let i = this.find(a, b); if (i < 0) { i = this.size++; this.second[i] = b; this.next[i] = this.head[a]; this.head[a] = i; } return i; }
}

/** Boxes filed by square of a grid. Which ones touch a point's square: `items[start[k]]` up to `items[start[k + 1]]` with k = square(x, y). */
export class BoxGrid {
  readonly start: Int32Array; readonly items: Int32Array;
  /** `boxes`: x0, y0, x1, y1 per box. Everything outside the rectangle is filed in its outer squares. */
  constructor(readonly x0: number, readonly y0: number, readonly w: number, readonly h: number, readonly side: number, boxes: ArrayLike<number>, n = boxes.length / 4) {
    const count = new Int32Array(w * h + 1);
    for (let i = 0; i < n; i++) for (let y = this.row(boxes[i * 4 + 1]), y1 = this.row(boxes[i * 4 + 3]), xa = this.col(boxes[i * 4]), xb = this.col(boxes[i * 4 + 2]); y <= y1; y++) for (let x = xa; x <= xb; x++) count[y * w + x + 1]++;
    for (let k = 0; k < w * h; k++) count[k + 1] += count[k];
    this.start = count.slice(); this.items = new Int32Array(count[w * h]);
    for (let i = 0; i < n; i++) for (let y = this.row(boxes[i * 4 + 1]), y1 = this.row(boxes[i * 4 + 3]), xa = this.col(boxes[i * 4]), xb = this.col(boxes[i * 4 + 2]); y <= y1; y++) for (let x = xa; x <= xb; x++) this.items[count[y * w + x]++] = i;
  }
  static over(boxes: ArrayLike<number>, side: number, n = boxes.length / 4): BoxGrid {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { x0 = Math.min(x0, boxes[i * 4]); y0 = Math.min(y0, boxes[i * 4 + 1]); x1 = Math.max(x1, boxes[i * 4 + 2]); y1 = Math.max(y1, boxes[i * 4 + 3]); }
    if (!n) x0 = y0 = x1 = y1 = 0;
    return new BoxGrid(x0, y0, Math.floor((x1 - x0) / side) + 1, Math.floor((y1 - y0) / side) + 1, side, boxes, n);
  }
  col(x: number): number { const c = Math.floor((x - this.x0) / this.side); return c < 0 ? 0 : c >= this.w ? this.w - 1 : c; }
  row(y: number): number { const r = Math.floor((y - this.y0) / this.side); return r < 0 ? 0 : r >= this.h ? this.h - 1 : r; }
  square(x: number, y: number): number { return this.row(y) * this.w + this.col(x); }
}
