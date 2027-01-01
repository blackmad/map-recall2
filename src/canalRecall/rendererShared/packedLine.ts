/**
 * Lines and rings that only wait to be read: two numbers a point in one flat array instead of a small array per point.
 * The browser visits every object the page keeps on each full memory clean-up, and the ride stands still for the end of
 * it (phone rides, 31 Dec 2026); a flat array is one object however long the line is.
 */
export type PackedLine = Float64Array;

export function packLine(line: readonly (readonly [number, number] | readonly number[])[]): PackedLine {
  const out = new Float64Array(line.length * 2);
  for (let i = 0; i < line.length; i++) { out[2 * i] = line[i][0]; out[2 * i + 1] = line[i][1]; }
  return out;
}

/** The same points, made afresh: to the bit what was packed. */
export function unpackLine(packed: PackedLine): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < packed.length; i += 2) out.push([packed[i], packed[i + 1]]);
  return out;
}

/** Many short lines in one array: `first[i]` is where line `i` begins, in points. */
export interface PackedLineSet { xy: PackedLine; first: Int32Array }

export function packLines(lines: readonly (readonly (readonly number[])[])[]): PackedLineSet {
  const first = new Int32Array(lines.length + 1);
  lines.forEach((l, i) => { first[i + 1] = first[i] + l.length; });
  return { xy: packLine(lines.flat()), first };
}

export const unpackLines = ({ xy, first }: PackedLineSet): [number, number][][] =>
  Array.from({ length: first.length - 1 }, (_, i) => unpackLine(xy.subarray(2 * first[i], 2 * first[i + 1])));

/** What a list that is read now and then has to do; an array does it too. */
export interface Listed<T> extends Iterable<T> {
  readonly length: number;
  at(i: number): T | undefined;
  map<U>(f: (item: T, i: number) => U): U[];
  filter(f: (item: T, i: number) => boolean): T[];
  flatMap<U>(f: (item: T, i: number) => readonly U[]): U[];
  forEach(f: (item: T, i: number) => void): void;
}

/** A list whose items are made when they are read and not kept: item `i` is `make(i)`. */
export class MadeOnRead<T> implements Listed<T> {
  constructor(readonly length: number, private readonly make: (i: number) => T) {}
  at(i: number): T | undefined { const k = i < 0 ? i + this.length : i; return k >= 0 && k < this.length ? this.make(k) : undefined; }
  *[Symbol.iterator](): Iterator<T> { for (let i = 0; i < this.length; i++) yield this.make(i); }
  map<U>(f: (item: T, i: number) => U): U[] { const out: U[] = []; this.forEach((t, i) => out.push(f(t, i))); return out; }
  filter(f: (item: T, i: number) => boolean): T[] { const out: T[] = []; this.forEach((t, i) => { if (f(t, i)) out.push(t); }); return out; }
  flatMap<U>(f: (item: T, i: number) => readonly U[]): U[] { const out: U[] = []; this.forEach((t, i) => { for (const u of f(t, i)) out.push(u); }); return out; }
  forEach(f: (item: T, i: number) => void): void { for (let i = 0; i < this.length; i++) f(this.make(i), i); }
}
