// How red a street's brick is, from the city's street panoramas (scripts/street-life/read-ground-photos.ts).
//
// The aerial photo hardly knows (rank agreement 0.26 with 22 roads read by eye, 2026-12-23): shade and blur eat the hue.
// A panorama does (0.73, grey never taken for red), once its light is taken out: open shade moves every colour along one
// line, from red-yellow to blue, and each drive has its own white balance. So a tone is measured across that line and
// against the asphalt and grey tiles of the same drive: grey brick is 0, the usual brick 0.05, red brick 0.1.

/** One surface as one panorama saw it: see SeenSurface in read-ground-photos.ts. */
export interface Sight { key: number; use: 'road' | 'bay' | 'pavement'; /** What the register says lies there: the grey ground sets the drive's white. */ is: 'grey' | 'brick'; drive: string; at: readonly [number, number]; rgb: readonly [number, number, number]; samples: number; /** Percent of samples as light as the median: low where cars or shadows cut it up. */ even: number }

/** The usual brick, where nothing else is known. */
export const USUAL_TONE = 0.05;
/** How far r - g moves with g - b as grey ground goes from sun to shade (fitted on 43,000 sights of asphalt and tiles). */
export const SHADE_SLOPE = 0.65;
const MIN_SAMPLES = 150, MIN_EVEN = { road: 55, bay: 65, pavement: 55 }, MIN_GREY = 20, STREET_M = 60, MIN_STREET = 3;
/** One reading is worth this little: a street's tone counts n / (n + 2), a surface's own difference from its street n / (n + 4). */
const STREET_DOUBT = 2, OWN_DOUBT = 4;
const median = (v: readonly number[]): number => [...v].sort((a, b) => a - b)[v.length >> 1];
const lightOf = (c: readonly number[]) => (c[0] + c[1] + c[2]) / 3;
/** Redness with the light's own colour taken out. */
export const acrossShade = (c: readonly [number, number, number]): number => { const l = Math.max(1, lightOf(c)); return (c[0] - c[1]) / l - SHADE_SLOPE * (c[1] - c[2]) / l; };

/** The tone of every brick surface with enough sights in its street (its use within STREET_M), by surface key. */
export function brickTones(sights: readonly Sight[]): Map<number, number> {
  const good = sights.filter(s => s.samples >= MIN_SAMPLES && s.even >= MIN_EVEN[s.use]), grey = new Map<string, Sight[]>();
  for (const s of good) if (s.is === 'grey') { const l = grey.get(s.drive); if (l) l.push(s); else grey.set(s.drive, [s]); }
  const white = new Map([...grey].filter(([, l]) => l.length >= MIN_GREY).map(([d, l]) => [d, { tone: median(l.map(s => acrossShade(s.rgb))), light: median(l.map(s => lightOf(s.rgb))) }]));
  interface Read { key: number; use: Sight['use']; at: readonly [number, number]; tone: number }
  const reads: Read[] = [], bins = new Map<string, Read[]>(), own = new Map<number, Read[]>();
  for (const s of good) {
    const w = s.is === 'brick' ? white.get(s.drive) : undefined;
    // A dark or shining bay is a car's roof.
    if (!w || (s.use === 'bay' && Math.abs(lightOf(s.rgb) / w.light - 0.94) > 0.3)) continue;
    const r: Read = { key: s.key, use: s.use, at: s.at, tone: acrossShade(s.rgb) - w.tone }, k = `${s.use},${Math.floor(s.at[0] / STREET_M)},${Math.floor(s.at[1] / STREET_M)}`;
    reads.push(r); const b = bins.get(k), o = own.get(s.key); if (b) b.push(r); else bins.set(k, [r]); if (o) o.push(r); else own.set(s.key, [r]);
  }
  const out = new Map<number, number>();
  for (const [key, mine] of own) {
    const x = mine.reduce((a, r) => a + r.at[0], 0) / mine.length, y = mine.reduce((a, r) => a + r.at[1], 0) / mine.length, street: number[] = [];
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const r of bins.get(`${mine[0].use},${Math.floor(x / STREET_M) + u},${Math.floor(y / STREET_M) + v}`) ?? []) if (Math.hypot(r.at[0] - x, r.at[1] - y) <= STREET_M) street.push(r.tone);
    if (street.length < MIN_STREET) continue;
    const m = median(street), t = USUAL_TONE + (m - USUAL_TONE) * street.length / (street.length + STREET_DOUBT);
    out.set(key, t + (median(mine.map(r => r.tone)) - m) * mine.length / (mine.length + OWN_DOUBT));
  }
  return out;
}
