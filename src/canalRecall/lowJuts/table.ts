/**
 * The juts of `outline.ts` that the laser found low (scripts/low-juts/build-low-juts.ts): the table `low-juts.json`, the
 * `lowJuts` property the enricher stamps from it, and the cut. A jut taken off leaves the flat front behind it; it is drawn
 * again at its own height (lowJuts/draw.ts), or not at all where the laser saw steps or the pavement.
 */
export const LOW_JUTS_FILE = 'low-juts.json';
/** `heightM` 0: leave it off. `outline` in degrees: on the wall, the outline's own corners, on the wall. */
export interface LowJut { heightM: number; outline: number[][] }
/** Pand (its 16 digits) -> packLowJuts. */
export type LowJutTable = { version: 1; source: string; buildings: Record<string, string> };

const unit = (v: number) => Math.round(v * 1e6);

/** Whole numbers, comma separated, as roofParts.ts packs its pieces: height in cm, corner count, then steps from the corner
 *  before, the first from `origin` (the building's first corner), in millionths of a degree. */
export function packLowJuts(juts: readonly LowJut[], origin: readonly number[]): string {
  const out: number[] = [];
  let x = unit(origin[0]), y = unit(origin[1]);
  for (const j of juts) {
    out.push(Math.round(j.heightM * 100), j.outline.length);
    for (const p of j.outline) { const px = unit(p[0]), py = unit(p[1]); out.push(px - x, py - y); x = px; y = py; }
  }
  return out.join(',');
}
export function unpackLowJuts(packed: unknown, origin: readonly number[] | undefined): LowJut[] {
  if (typeof packed !== 'string' || !packed || !origin) return [];
  const n = packed.split(',').map(Number), out: LowJut[] = [];
  if (!n.every(Number.isInteger)) return [];
  let x = unit(origin[0]), y = unit(origin[1]);
  for (let at = 0; at < n.length;) {
    const heightM = n[at++] / 100, outline: number[][] = [];
    for (let k = n[at++]; k > 0; k--) { x += n[at++]; y += n[at++]; outline.push([x / 1e6, y / 1e6]); }
    if (outline.length < 3 || at > n.length) return [];
    out.push({ heightM, outline });
  }
  return out;
}

const same = (a: readonly number[], b: readonly number[]) => unit(a[0]) === unit(b[0]) && unit(a[1]) === unit(b[1]);
/** A corner this near the wall's end point is that end point. */
const NEAR_M = 0.15, LAT_M = 111_320;

/**
 * Without the corners the ring goes out to and straight back from: a jut that began a few centimetres past the house's corner
 * leaves one, and its neighbour took that stub for a party wall and drew none (0363100012178989, a 13 cm slit).
 */
function withoutSpikes(open: number[][], kx: number): number[][] {
  const out = [...open];
  for (let i = 0; i < out.length && out.length > 3;) {
    const a = out[(i + out.length - 1) % out.length], c = out[i], b = out[(i + 1) % out.length];
    const ax = (a[0] - c[0]) * kx, ay = (a[1] - c[1]) * LAT_M, bx = (b[0] - c[0]) * kx, by = (b[1] - c[1]) * LAT_M, long = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
    if (ax * bx + ay * by > 0 && Math.abs(ax * by - ay * bx) / (long || 1) < 0.03) out.splice(i, 1); else i++;
  }
  return out;
}
/** A closed ring without the jut, or null when its corners are not on it one after the other. */
export function cutJut(ring: readonly number[][], outline: readonly number[][]): number[][] | null {
  const open = ring.slice(0, -1), n = open.length, corners = outline.slice(1, -1), kx = LAT_M * Math.cos(outline[0][1] * Math.PI / 180);
  const near = (a: readonly number[], b: readonly number[]) => Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * LAT_M) < NEAR_M;
  for (const way of [corners, [...corners].reverse()]) {
    const from = open.findIndex((_, i) => way.every((c, k) => same(open[(i + k) % n], c)));
    if (from < 0) continue;
    const rest = Array.from({ length: n - way.length }, (_, k) => open[(from + way.length + k) % n]);
    const ends = way === corners ? [outline[0], outline[outline.length - 1]] : [outline[outline.length - 1], outline[0]];
    // The rest runs from after the jut round to before it: its first corner meets the jut's far end.
    const out = [...(near(rest[0], ends[1]) ? [] : [ends[1]]), ...rest, ...(near(rest[rest.length - 1], ends[0]) ? [] : [ends[0]])];
    const flat = withoutSpikes(out, kx);
    return flat.length >= 3 ? [...flat, flat[0]] : null;
  }
  return null;
}
/** The polygons without these juts; the same array when none of them is on it. */
export function cutLowJuts(polygons: number[][][][], juts: readonly LowJut[]): number[][][][] {
  let out = polygons;
  for (const j of juts) for (let i = 0; i < out.length; i++) {
    const cut = cutJut(out[i][0], j.outline);
    if (!cut) continue;
    out = out.map((p, k) => k === i ? [cut, ...p.slice(1)] : p);
    break;
  }
  return out;
}

type Feature = { properties?: Record<string, unknown> | null };
type Enricher = (tile: { z: number; x: number; y: number }, signal: AbortSignal) => Promise<((features: Feature[]) => void) | undefined | void>;
const isTable = (t: unknown): t is LowJutTable => !!t && typeof t === 'object' && (t as LowJutTable).version === 1 && !!(t as LowJutTable).buildings;
export function applyLowJuts(features: Feature[], table: LowJutTable): void {
  for (const f of features) { const packed = f.properties && table.buildings[String(f.properties.id ?? '').replace('NL.IMBAG.Pand.', '')]; if (packed) f.properties!.lowJuts = packed; }
}
/** The table, fetched once per extract path. */
export function lowJutsEnricher(extractPath: string, fetchJson: (url: string) => Promise<unknown> = url => fetch(url).then(r => (r.ok ? r.json() : null))): Enricher {
  let table: Promise<LowJutTable | null> | null = null;
  return async () => {
    table ??= fetchJson(`${extractPath.replace(/\/$/, '')}/${LOW_JUTS_FILE}`).then(t => (isTable(t) ? t : null)).catch(() => null);
    const t = await table;
    return t ? features => applyLowJuts(features, t) : undefined;
  };
}

let cached: boolean | undefined;
/** On by default; `?lowJuts=0` (LOW_JUTS=0 in Node) raises every jut to the roof, as before. */
export function lowJutsOn(): boolean {
  const g = globalThis as { __canalRecallLowJuts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallLowJuts === 'boolean') return g.__canalRecallLowJuts;
  return (cached ??= (/[?&]lowJuts=([01])\b/.exec(g.location?.search ?? '')?.[1] ?? g.process?.env?.LOW_JUTS) !== '0');
}
