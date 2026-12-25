/**
 * The shape of a houseboat above its deck, measured: which stretches carry a cabin, how high each is, how far it
 * reaches across, and whether its roof is flat, pitched or sloping (thread houseboats, 2026-12-24).
 *
 * David: "a better more realistic / varied houseboat generator". Beside photos of 64 boats the generated ones were one
 * box with one height each. The national height model (AHN4, half-metre cells) has every roof: `readShape` turns the
 * heights over one outline into volumes (scripts/houseboat-kinds/shapes.ts runs it over the city). A boat the model
 * could not read takes the shape of a read boat of its kind and size, so an unread row is as varied as a read one.
 */
export type RoofForm = 'flat' | 'gable' | 'lean';
export interface BoatVolume {
  /** Along the boat and across it, metres from the centre of its rectangle. */
  a0: number; a1: number; b0: number; b1: number;
  /** Top of the lower long wall over the water, m; for `lean` the wall at b0 stands `eaves` high and the one at b1 `ridge`. */
  eaves: number; ridge: number;
  roof: RoofForm;
}
/** `heading`: compass bearing of +a, degrees, so a frame that comes out the other way round can turn the volumes. */
export interface BoatShape { heading: number; from: 'height' | 'like'; volumes: BoatVolume[] }
/** As stored: [heading, 1 when taken from a like boat, a0, a1, b0, b1, eaves, ridge, roof, …] in decimetres. */
export type PackedShape = readonly number[];

const ROOFS: readonly RoofForm[] = ['flat', 'gable', 'lean'];
const dm = (v: number) => Math.round(v * 10);
export const packShape = (s: BoatShape): number[] => [Math.round(s.heading), s.from === 'like' ? 1 : 0, ...s.volumes.flatMap(v => [dm(v.a0), dm(v.a1), dm(v.b0), dm(v.b1), dm(v.eaves), dm(v.ridge), ROOFS.indexOf(v.roof)])];
export function unpackShape(p: PackedShape | undefined): BoatShape | null {
  if (!p || p.length < 9 || (p.length - 2) % 7) return null;
  const volumes: BoatVolume[] = [];
  for (let i = 2; i < p.length; i += 7) volumes.push({ a0: p[i] / 10, a1: p[i + 1] / 10, b0: p[i + 2] / 10, b1: p[i + 3] / 10, eaves: p[i + 4] / 10, ridge: p[i + 5] / 10, roof: ROOFS[p[i + 6]] ?? 'flat' });
  return { heading: p[0], from: p[1] ? 'like' : 'height', volumes };
}
/** The volumes in a frame whose +a points along (ux, uy), east and north. */
export function volumesIn(shape: BoatShape, ux: number, uy: number): BoatVolume[] {
  const t = shape.heading * Math.PI / 180;
  if (Math.sin(t) * ux + Math.cos(t) * uy >= 0) return shape.volumes;
  return shape.volumes.map(v => ({ ...v, a0: -v.a1, a1: -v.a0, b0: -v.b1, b1: -v.b0, ...(v.roof === 'lean' ? { eaves: v.ridge, ridge: v.eaves } : {}) })).reverse();
}

const median = (list: readonly number[]): number => { const s = [...list].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
/** Heights over this above the boat's usual roof are a tree, a mast or a crane, m. */
const OVER_ROOF_M = 3.6;
/** A cabin stands at least this far over the water; lower is deck, m. */
export const DECK_MAX_M = 1.35;
/** Two stretches this close in height are one roof, m. */
const SAME_ROOF_M = 0.45;
/** Cost of one more stretch, against squared metres of misfit over the half-metre stations. */
const NEW_STRETCH = 1.1, SHORTEST = 3;

/**
 * The volumes over one outline. `grid[j][i]` is the height over the water in the cell j across and i along the boat
 * (from -width/2 and -length/2), null where the model has no return (open water). Null when it cannot be read.
 */
export function readShape(grid: readonly (readonly (number | null)[])[], length: number, width: number): BoatVolume[] | null {
  const nv = grid.length, nu = grid[0]?.length ?? 0;
  if (nv < 4 || nu < 6) return null;
  const roofs = grid.flat().filter((h): h is number => h !== null && h > DECK_MAX_M && h < 9);
  if (roofs.length < 0.2 * nv * nu) return null;
  const usual = median(roofs), cell = (j: number, i: number) => { const h = grid[j][i]; return h === null ? 0 : h > Math.min(9, usual + OVER_ROOF_M) ? null : Math.max(0, h); };
  const hidden = grid.flat().filter(h => h !== null && h > Math.min(9, usual + OVER_ROOF_M)).length;
  if (hidden > 0.2 * nv * nu) return null;
  // Along the boat: the middle half of the beam at every station.
  const along: number[] = [];
  for (let i = 0; i < nu; i++) {
    const hs: number[] = [];
    for (let j = Math.floor(nv * 0.25); j < Math.ceil(nv * 0.75); j++) { const h = cell(j, i); if (h !== null) hs.push(h); }
    along.push(hs.length ? median(hs) : along[i - 1] ?? usual);
  }
  // Best cut into stretches of one height.
  const best = [0], from = [0], cost = (p: number, q: number) => { const s = along.slice(p, q), m = median(s); return s.reduce((t, h) => t + Math.min(1, (h - m) ** 2), 0); };
  for (let q = 1; q <= nu; q++) {
    best[q] = Infinity;
    for (let p = Math.max(0, q - 120); p <= q - Math.min(SHORTEST, q); p++) { const c = best[p] + cost(p, q) + NEW_STRETCH; if (c < best[q]) { best[q] = c; from[q] = p; } }
  }
  let cuts: { p: number; q: number; h: number }[] = [];
  for (let q = nu; q > 0; q = from[q]) cuts.unshift({ p: from[q], q, h: median(along.slice(from[q], q)) });
  for (let k = 1; k < cuts.length; k++) if (Math.abs(cuts[k].h - cuts[k - 1].h) < SAME_ROOF_M) {
    const p = cuts[k - 1].p, q = cuts[k].q; cuts.splice(k - 1, 2, { p, q, h: median(along.slice(p, q)) }); k--;
  }
  cuts = cuts.filter(c => c.h > DECK_MAX_M);
  if (!cuts.length || cuts.length > 5) return null;
  const du = length / nu, dv = width / nv, out: BoatVolume[] = [];
  for (const { p, q, h } of cuts) {
    const across = Array.from({ length: nv }, (_, j) => { const hs: number[] = []; for (let i = p; i < q; i++) { const c = cell(j, i); if (c !== null) hs.push(c); } return hs.length ? median(hs) : h; });
    // From the middle out to where the wall drops.
    const floor = Math.max(DECK_MAX_M - 0.1, h * 0.55), mid = nv / 2;
    let j0 = Math.floor(mid - 0.5), j1 = Math.ceil(mid - 0.5);
    while (j0 > 0 && across[j0 - 1] >= floor) j0--;
    while (j1 < nv - 1 && across[j1 + 1] >= floor) j1++;
    if (j1 - j0 < 2) continue;
    // The outermost cells are half wall, half water: the roof is read inside them.
    const js: number[] = []; for (let j = j0 + 1; j < j1; j++) js.push(j);
    const v = js.map(j => (j + 0.5) * dv - width / 2), hs = js.map(j => across[j]), b0 = j0 * dv - width / 2, b1 = (j1 + 1) * dv - width / 2, c = (b0 + b1) / 2;
    const fit = (x: number[]) => { const n = x.length, mx = x.reduce((s, t) => s + t, 0) / n, my = hs.reduce((s, t) => s + t, 0) / n; let xx = 0, xy = 0; x.forEach((t, k) => { xx += (t - mx) ** 2; xy += (t - mx) * (hs[k] - my); }); const k = xx ? xy / xx : 0, at0 = my - k * mx; return { k, at0, miss: hs.reduce((s, t, i) => s + (t - at0 - k * x[i]) ** 2, 0) / n }; };
    const flatMiss = fit(v.map(() => 0)).miss, pitched = fit(v.map(t => Math.abs(t - c))), sloped = fit(v), half = (b1 - b0) / 2;
    let volume: BoatVolume = { a0: p * du - length / 2, a1: q * du - length / 2, b0, b1, eaves: h, ridge: h, roof: 'flat' };
    if (js.length >= 4 && -pitched.k * half >= 0.4 && pitched.k > -1.6 && pitched.miss < 0.45 * flatMiss) volume = { ...volume, roof: 'gable', eaves: Math.max(1.2, pitched.at0 + pitched.k * half), ridge: pitched.at0 };
    else if (js.length >= 4 && Math.abs(sloped.k) * half * 2 >= 0.4 && Math.abs(sloped.k) < 0.5 && sloped.miss < 0.35 * flatMiss) volume = { ...volume, roof: 'lean', eaves: sloped.at0 + sloped.k * b0, ridge: sloped.at0 + sloped.k * b1 };
    out.push(volume);
  }
  const area = out.reduce((s, v) => s + (v.a1 - v.a0) * (v.b1 - v.b0), 0);
  return out.length && area > 0.22 * length * width ? out : null;
}
