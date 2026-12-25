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
  /** What stands here once the photo has been read (`settleVolumes`): one floor, a steering house, or two floors. */
  role?: VolumeRole;
}
export type VolumeRole = 'cabin' | 'wheelhouse' | 'upper';
/** `heading`: compass bearing of +a, degrees, so a frame that comes out the other way round can turn the volumes. */
export interface BoatShape { heading: number; from: 'height' | 'like'; volumes: BoatVolume[] }
/** As stored: [heading, 1 when taken from a like boat, a0, a1, b0, b1, eaves, ridge, roof, …] in decimetres; `roof` carries the role as well, in threes. */
export type PackedShape = readonly number[];

const ROOFS: readonly RoofForm[] = ['flat', 'gable', 'lean'];
const ROLES: readonly (VolumeRole | undefined)[] = [undefined, 'cabin', 'wheelhouse', 'upper'];
const dm = (v: number) => Math.round(v * 10);
export const packShape = (s: BoatShape): number[] => [Math.round(s.heading), s.from === 'like' ? 1 : 0, ...s.volumes.flatMap(v => [dm(v.a0), dm(v.a1), dm(v.b0), dm(v.b1), dm(v.eaves), dm(v.ridge), ROOFS.indexOf(v.roof) + 3 * ROLES.indexOf(v.role)])];
export function unpackShape(p: PackedShape | undefined): BoatShape | null {
  if (!p || p.length < 9 || (p.length - 2) % 7) return null;
  const volumes: BoatVolume[] = [];
  for (let i = 2; i < p.length; i += 7) {
    const role = ROLES[Math.floor(p[i + 6] / 3)];
    volumes.push({ a0: p[i] / 10, a1: p[i + 1] / 10, b0: p[i + 2] / 10, b1: p[i + 3] / 10, eaves: p[i + 4] / 10, ridge: p[i + 5] / 10, roof: ROOFS[p[i + 6] % 3] ?? 'flat', ...(role ? { role } : {}) });
  }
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

/** What a photo from the water shows above the main roof (scripts/houseboat-kinds/water-read.json); `open`: a ship with a low hold only. */
export type BoatTop = 'none' | 'open' | 'wheelhouse' | 'upper';
export interface BoatReading {
  hull: 'flat' | 'ship';
  /** Null for a boat no photo shows: only the heights speak, and only when they are plain. */
  top: BoatTop | null;
  /** Which end the raised part stands at along +a: -1, 0 in the middle, 1; null over the whole boat or not known. */
  end: -1 | 0 | 1 | null;
  /** The height model's own storey verdict (scripts/houseboat-kinds/storeyLevels.ts). */
  levels?: number;
}
/**
 * One floor over the water, m, at most: a ship's cabin stands on its deck, an ark may have a cellar in its float.
 * Nine in ten photographed boats with one roof measure less; the rest had a tree over them.
 */
const ONE_FLOOR_M = { ship: 2.8, flat: 4.2 } as const;
const USUAL_M = { ship: 2.2, flat: 2.7 } as const;
/** Roofs closer in height than this are one roof. */
const STEP_M = 0.55;

/**
 * Settles the measured heights with what the photos show (David, 2026-12-25: "are there that many two-story/multi-level
 * houseboats?"). The height model sees branches and masts over a boat as roof, so by itself it put a raised part on one
 * in five boats that have none. Here a boat gets one roof, with lower stretches where they were measured, and a steering
 * house or a second floor only where the photo shows one.
 */
export function settleVolumes(measured: readonly BoatVolume[], length: number, width: number, read: BoatReading): BoatVolume[] {
  const ship = read.hull === 'ship', kind = ship ? 'ship' : 'flat', cap = ONE_FLOOR_M[kind], end = length / 2 - 0.4;
  const len = (v: BoatVolume) => v.a1 - v.a0, wall = (v: BoatVolume) => v.roof === 'gable' ? v.eaves : Math.max(v.eaves, v.ridge), mid = (v: BoatVolume) => (v.a0 + v.a1) / 2;
  // An ark with rooms in its float stands higher; one roof over most of the boat is that, and not a tree.
  const fits = (v: BoatVolume) => { const most = ship || len(v) < 0.55 * length ? cap : cap + 0.7; return wall(v) <= most && v.ridge <= most + (v.roof === 'gable' ? 1.6 : 0); };
  // The main roof: the height most of the boat has, among heights one floor can have.
  const low = measured.filter(v => fits(v) && wall(v) >= 1.6).sort((p, q) => wall(p) - wall(q)), half = low.reduce((s, v) => s + len(v), 0) / 2;
  let run = 0;
  const middle = low.find(v => (run += len(v)) >= half);
  let main = middle ? wall(middle) : USUAL_M[kind];
  if (ship) main = Math.max(read.top === 'open' ? 1.6 : 2.1, main);
  if (read.top === 'open') main = Math.min(main, 2.1);
  const twoFloors = read.top === 'upper' || (read.top === null && !ship && read.levels === 2);
  const flatAt = (v: BoatVolume, h: number): BoatVolume => ({ ...v, eaves: h, ridge: h, roof: 'flat' });
  const plain = (v: BoatVolume): BoatVolume => v.roof === 'lean' && Math.abs(v.ridge - v.eaves) > 0.9 ? flatAt(v, main) : v.roof === 'gable' && ship ? flatAt(v, wall(v)) : v;
  const body: BoatVolume[] = [];
  for (const v of measured) {
    if (wall(v) < 1.6 && !ship) continue; // an ark's open deck with things on it
    // A ship photographed under one roof line has one roof: a tree or a tarpaulin moved the height of a part of it.
    const tall = !fits(v) || wall(v) > main + STEP_M || (ship && read.top === 'none' && wall(v) >= 1.6), next: BoatVolume = { ...(tall ? flatAt(v, main) : plain(v)), role: 'cabin' }, last = body[body.length - 1];
    const same = last && next.a0 - last.a1 < 0.6 && (Math.abs(wall(next) - wall(last)) < STEP_M || len(next) < 2.5 || len(last) < 2.5);
    if (!same) { body.push(next); continue; }
    const lead = len(last) >= len(next) ? last : next;
    body[body.length - 1] = { ...lead, a0: last.a0, a1: next.a1, b0: Math.min(last.b0, next.b0), b1: Math.max(last.b1, next.b1) };
  }
  const covered = body.reduce((s, v) => s + len(v), 0);
  if (covered < 0.4 * length) body.splice(0, body.length, { a0: -length * 0.42, a1: length * 0.42, b0: -width / 2, b1: width / 2, eaves: main, ridge: main, roof: 'flat', role: 'cabin' });
  const from = body[0].a0, to = body[body.length - 1].a1;
  const atEnd = (a: number) => read.end === null || (read.end === 0 ? Math.abs(a) < 0.3 * length : a * read.end > 0);

  if (twoFloors) {
    const high = measured.filter(v => (wall(v) >= Math.max(3.6, main + 1.2) || (v.roof === 'gable' && v.ridge >= 4.2)) && v.ridge < 7.5 && len(v) >= 2.5 && atEnd(mid(v)));
    // Two floors over the whole boat: the stretches the model read lower had their roof hidden.
    const whole = high.length && read.end === null && read.top === 'upper' && high.reduce((s, v) => s + len(v), 0) < 0.8 * (to - from), tallest = whole ? high.reduce((m, v) => len(v) > len(m) ? v : m) : null;
    const spans = tallest ? [{ ...tallest, a0: from, a1: to }] : high.length ? high : [{ ...body.reduce((m, v) => len(v) > len(m) ? v : m), ...(read.end === null ? { a0: from, a1: to } : read.end === 0 ? { a0: Math.max(from, -0.22 * length), a1: Math.min(to, 0.22 * length) } : read.end > 0 ? { a0: Math.max(from, to - 0.45 * length), a1: to } : { a0: from, a1: Math.min(to, from + 0.45 * length) }) }];
    const uppers = spans.map((v): BoatVolume => {
      // Rooms under a pitched roof: as measured.
      if (high.length && v.roof === 'gable' && !ship) return { ...v, role: 'upper' };
      const h = Math.max(ship ? 4 : 4.4, Math.min(high.length ? wall(v) : ship ? 4.3 : 4.9, 6));
      return { ...v, eaves: h, ridge: h, roof: 'flat', role: 'upper' };
    });
    // What is left of the one-floor part beside them.
    const rest = uppers.reduce<BoatVolume[]>((parts, u) => parts.flatMap(p => [{ ...p, a1: Math.min(p.a1, u.a0) }, { ...p, a0: Math.max(p.a0, u.a1) }].filter(q => len(q) > 0)), body).filter(q => len(q) >= 1.2);
    return [...rest, ...uppers].sort((p, q) => p.a0 - q.a0);
  }

  const raised = ship && (read.top === 'wheelhouse' || read.top === null)
    ? measured.filter(v => len(v) <= 6.2 && wall(v) >= main + (read.top ? 0.45 : 0.65) && wall(v) <= main + (read.top ? 2.6 : 1.5) && (!read.top || atEnd(mid(v)))).sort((p, q) => Math.abs(wall(p) - main - 1.1) - Math.abs(wall(q) - main - 1.1))[0]
    : undefined;
  if (!raised && read.top !== 'wheelhouse') return body;
  // It stands on the main roof line, about a man's chest over it: the glass, not another floor.
  const l = Math.max(2.2, Math.min(raised ? len(raised) : 3, 0.2 * length, 4.4)), at = Math.max(-end + l / 2 + 0.6, Math.min(end - l / 2 - 0.6, raised ? mid(raised) : (read.end ?? 1) * 0.3 * length));
  const under = (p: number, q: number) => body.reduce((h, v) => v.a0 < q && v.a1 > p ? Math.max(h, v.ridge) : h, 1.5), here = under(at - 0.3, at + 0.3), beside = under(at - l / 2, at + l / 2);
  const top = Math.max(beside + 0.6, here + 0.95, Math.min(here + 1.25, raised ? wall(raised) : here + 1.1));
  return [...body, { a0: at - l / 2, a1: at + l / 2, b0: -width / 2, b1: width / 2, eaves: top, ridge: top, roof: 'flat', role: 'wheelhouse' }];
}
