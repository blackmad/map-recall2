// Pale floor bands that stop or step at a party wall inside one terrace (David's note 85ec8220 "are the lines supposed to
// be continuous now?"; seen again on IJburg, 2026-12-22). Pure: check-band-steps.ts feeds it the walls the game dresses.
export interface BandWall {
  /** `run` is '' for a house in no terrace. */
  pand: string; run: string;
  /** Wall ends in metres, the way it faces, its top. */
  x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; top: number;
  /** The band parts drawn on it, by component id: the heights of their lower edges. */
  bands: Readonly<Record<string, readonly number[]>>;
}
export interface BandStep { a: string; b: string; band: string; at: readonly [number, number]; detail: string }
/** Wall ends this close meet; walls whose fronts differ by more than this cosine turn a corner. */
export const MEET_M = 0.35, SAME_FACING = 0.97;
/** Heights this close are one line. */
export const LINE_M = 0.03;

/** `<pand>:<n>` is a piece of a building stored in pieces: a wall that starts over a passage is no party wall. */
const ownerOf = (pand: string) => pand.replace(/:.*$/, '');

/** Bands a house in no terrace may not have to itself (LONE_BAND_IDS, facadeExtras.ts). */
const LONE = ['floor-slab-edges', 'ribbon-bands'];

/**
 * Every pair of neighbours in one run whose bands differ under the lower wall's top, and every house in no run whose slab
 * bands stop at the neighbour's wall. `pairs`: neighbours compared.
 */
export function bandSteps(walls: readonly BandWall[]): { pairs: number; steps: BandStep[] } {
  const steps: BandStep[] = [], cells = new Map<string, Array<{ w: BandWall; x: number; y: number }>>();
  const ends = walls.flatMap(w => [{ w, x: w.x0, y: w.y0 }, { w, x: w.x1, y: w.y1 }]), size = 2;
  for (const e of ends) { const k = `${Math.floor(e.x / size)},${Math.floor(e.y / size)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(e); }
  const seen = new Set<string>();
  for (const e of ends) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of cells.get(`${Math.floor(e.x / size) + i},${Math.floor(e.y / size) + j}`) ?? []) {
    const a = e.w, b = o.w;
    if (a.pand >= b.pand || ownerOf(a.pand) === ownerOf(b.pand) || (a.run !== b.run && a.run && b.run) || Math.hypot(e.x - o.x, e.y - o.y) > MEET_M || a.nx * b.nx + a.ny * b.ny < SAME_FACING) continue;
    const key = `${a.pand}|${b.pand}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const terrace = !!a.run && a.run === b.run;
    const lid = Math.min(a.top, b.top) - 0.5;
    for (const band of new Set([...Object.keys(a.bands), ...Object.keys(b.bands)])) {
      if (!terrace && !LONE.includes(band)) continue;
      const za = lines(a.bands[band], lid), zb = lines(b.bands[band], lid);
      // A terrace may end its bands at another building; a single house may not start and stop its own.
      if (!terrace && !(!a.run && za.length) && !(!b.run && zb.length)) continue;
      const lone = [...za.filter(z => !zb.some(y => Math.abs(y - z) <= LINE_M)), ...zb.filter(z => !za.some(y => Math.abs(y - z) <= LINE_M))];
      if (lone.length) steps.push({ a: a.pand, b: b.pand, band, at: [e.x, e.y], detail: `${za.join(' ') || 'none'} beside ${zb.join(' ') || 'none'}` });
    }
  }
  return { pairs: seen.size, steps };
}
const lines = (zs: readonly number[] | undefined, lid: number) => [...new Set((zs ?? []).filter(z => z < lid).map(z => Math.round(z * 100) / 100))].sort((p, q) => p - q);
