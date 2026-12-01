/** Spatial lookup for neighboring footprints; preserves resident source order. */
export type FootprintBox = readonly [number, number, number, number];
const CELL_LNG = .001, CELL_LAT = .0006;
const PAD = .00000005;
const overlaps = (a: FootprintBox, b: FootprintBox) =>
  a[2] >= b[0] - PAD && a[0] <= b[2] + PAD && a[3] >= b[1] - PAD && a[1] <= b[3] + PAD;
// A grid cell as one number (|x|, |y| < 2^20 cells, ±1000° of longitude): no key strings while riding.
const OFFSET = 2 ** 20, cellKey = (x: number, y: number) => (x + OFFSET) * 2 ** 21 + (y + OFFSET);

/**
 * Features are held by their position in the resident list (the last one, should a feature repeat), with the box read
 * once at build: `setFeatures` asks for every group's neighbours on a tile flush (#129, 4x profile: the string cell keys,
 * their generator and the per-candidate box lookups were most of `neighbors`). Same cells, same test, same order.
 */
export class BuildingContextIndex<T> {
  private readonly cells = new Map<number, number[]>();
  private readonly features: T[] = [];
  private readonly boxes: FootprintBox[] = [];
  /** Per feature slot: the stamp of the query that last met it, and whether it was a candidate (1) or rejected (2). */
  private seenAt = new Uint32Array(0);
  private seenAs = new Uint8Array(0);
  private stamp = 0;
  /** Build state: the resident list, the last slot of each feature (phase 1), the next slot to insert (phase 2). */
  private source: readonly T[] | null;
  private last: Map<T, number> | null = new Map();
  private at = 0;
  /**
   * `sliced` (`?loadSlice=regroup`, lane regroup-slice 2026-12-01): build nothing yet; `fill(deadline)` builds it a slice
   * at a time (the whole resident set, ~41k buildings, was 5-7 ms in one frame). The same cells, buckets and order.
   */
  constructor(features: readonly T[], private readonly bounds: (feature: T) => FootprintBox, sliced = false) {
    this.source = features;
    if (!sliced) this.fill(Infinity);
  }
  /** Whether the index is built (`neighbors` may be asked). */
  get complete(): boolean { return this.source === null; }
  /** Build until `deadline` (performance.now() ms); true once complete. */
  fill(deadline: number, now: () => number = () => performance.now()): boolean {
    const features = this.source;
    if (!features) return true;
    const n = features.length;
    if (this.last) {
      const last = this.last;
      for (; this.at < n; this.at++) {
        last.set(features[this.at], this.at);
        if ((this.at & 1023) === 1023 && now() > deadline) { this.at++; return false; }
      }
      this.at = 0;
    }
    const last = this.last ?? this.kept ?? new Map<T, number>();
    this.last = null;
    for (; this.at < n; this.at++) {
      const index = this.at, feature = features[index];
      if (last.get(feature) !== index) continue;
      const box = this.bounds(feature);
      this.features[index] = feature; this.boxes[index] = box;
      this.eachCell(box, key => {
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(index); else this.cells.set(key, [index]);
      });
      if ((index & 255) === 255 && now() > deadline) { this.at++; this.kept = last; return false; }
    }
    this.kept = null;
    this.source = null;
    this.seenAt = new Uint32Array(n);
    this.seenAs = new Uint8Array(n);
    return true;
  }
  /** Phase 1's map, held while phase 2 is part done. */
  private kept: Map<T, number> | null = null;
  private eachCell(box: FootprintBox, visit: (key: number) => void): void {
    if (!(Number.isFinite(box[0]) && Number.isFinite(box[1]) && Number.isFinite(box[2]) && Number.isFinite(box[3]))) return;
    const xb = Math.floor((box[2] + PAD) / CELL_LNG), yb = Math.floor((box[3] + PAD) / CELL_LAT), y0 = Math.floor((box[1] - PAD) / CELL_LAT);
    for (let x = Math.floor((box[0] - PAD) / CELL_LNG); x <= xb; x++)
      for (let y = y0; y <= yb; y++) visit(cellKey(x, y));
  }
  neighbors(source: readonly T[], excluded: (feature: T) => boolean): T[] {
    if (!source.length) return [];
    if (this.source) this.fill(Infinity);
    if (++this.stamp === 0xffffffff) { this.seenAt.fill(0); this.stamp = 1; }
    const stamp = this.stamp, seenAt = this.seenAt, seenAs = this.seenAs, found: number[] = [];
    for (const own of source) {
      const box = this.bounds(own);
      this.eachCell(box, key => {
        const bucket = this.cells.get(key);
        if (!bucket) return;
        for (const i of bucket) {
          if (seenAt[i] === stamp && seenAs[i]) continue;
          const feature = this.features[i];
          if (excluded(feature)) { seenAt[i] = stamp; seenAs[i] = 2; continue; }
          if (overlaps(this.boxes[i], box)) { seenAt[i] = stamp; seenAs[i] = 1; found.push(i); }
        }
      });
    }
    found.sort((a, b) => a - b);
    return found.map(i => this.features[i]);
  }
}
