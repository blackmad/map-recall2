/**
 * The fixed sample of street views: points spread evenly along everything one can ride, the same ones for the same seed.
 * Every metre of the network has the same chance, so a share of the views is a share of what a rider passes. Pure.
 */
export interface Way { name?: string; highway?: string; bridge?: unknown; tunnel?: unknown; path?: [number, number][]; paths?: [number, number][][] }
export interface ViewPose { name: string; lat: number; lng: number; heading: number; street: string; bridge: boolean }

/** Ridden in the game: every way of its routing file except motor roads closed to bikes, bus lanes and tunnels. */
export const RIDDEN = /^(residential|living_street|tertiary|secondary|primary|unclassified|pedestrian|cycleway|service|path|tertiary_link|secondary_link|primary_link)$/;
/** Views are taken in this order of cells (1.1 km), so neighbours in the list are neighbours in the city. */
const CELL_LAT = 0.01, CELL_LNG = 0.016;

const metres = (a: readonly number[], b: readonly number[]): [number, number] => [(b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180)];

/** `inCity` leaves out what the game does not draw. Systematic sampling: one random start, then equal steps along the network. */
export function sampleViews(ways: readonly Way[], count: number, seed: number, inCity: (lat: number, lng: number) => boolean = () => true): ViewPose[] {
  let s = seed >>> 0;
  const rnd = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let i = 0; i < 4; i++) rnd();
  const parts: { a: [number, number]; b: [number, number]; m: number; key: string; w: Way }[] = [];
  for (const w of ways) {
    if (!RIDDEN.test(w.highway ?? '') || w.tunnel) continue;
    for (const line of w.paths?.length ? w.paths : [w.path ?? []]) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], m = Math.hypot(...metres(a, b));
      if (m < 0.5 || !inCity(a[0], a[1]) || !inCity(b[0], b[1])) continue;
      const row = Math.floor(a[0] / CELL_LAT), col = Math.floor(a[1] / CELL_LNG);
      // A row one way, the next one back: consecutive cells touch.
      parts.push({ a, b, m, w, key: `${String(row).padStart(6, '0')}/${String(row % 2 ? 99999 - col : col).padStart(6, '0')}` });
    }
  }
  parts.sort((p, q) => (p.key < q.key ? -1 : p.key > q.key ? 1 : 0));
  const total = parts.reduce((t, p) => t + p.m, 0), step = total / count, out: ViewPose[] = [];
  let next = rnd() * step, gone = 0;
  for (const p of parts) {
    while (next < gone + p.m && out.length < count) {
      const t = (next - gone) / p.m, [north, east] = metres(p.a, p.b), back = rnd() < 0.5 ? 180 : 0;
      out.push({ name: `v${String(out.length).padStart(4, '0')}`, lat: +(p.a[0] + (p.b[0] - p.a[0]) * t).toFixed(6), lng: +(p.a[1] + (p.b[1] - p.a[1]) * t).toFixed(6), heading: Math.round((Math.atan2(east, north) * 180 / Math.PI + back + 360) % 360), street: p.w.name ?? '', bridge: !!p.w.bridge });
      next += step;
    }
    gone += p.m;
  }
  return out;
}
