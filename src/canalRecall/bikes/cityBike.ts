// One Dutch city bike for everywhere a bike is parked: the racks in the street (streetIcons/parkedBikes.ts), in front of
// and inside bike shops (shopProps/props.ts) and on houseboat decks (houseboatParts.ts). Pure triangles in metres,
// wound counter-clockwise from outside: x along the bike with the front wheel at +x, z up, origin on the ground between
// the wheels. Its tyres are as wide as they are deep, so a bike seen from the front still stands on two wheels
// (David 2026-12-23: "bike wheels too thin"; every parked bike's wheel was a flat ring then).

export type BikeV = [number, number, number];
export type BikePart = 'frame' | 'dark' | 'saddle' | 'tyre' | 'chrome' | 'crate';
export interface BikeTri { part: BikePart; p: [BikeV, BikeV, BikeV] }
/** `near` has round tubes, rims and spokes; `far` flat tubes and plain tyres. `show` is `near` with wheels too round to
 *  see a corner in (David 2026-12-23: "can we really not model circles"), for the one or two bikes before a shop; `window`, behind
 *  its glass, is `far` with round wheels. */
export type BikeLevel = 'show' | 'near' | 'window' | 'far';

/** Wheel radius, half the wheelbase, the tyre's width and depth, the bars' width across. */
export const CITY_BIKE = { r: 0.36, axle: 0.58, tyreW: 0.07, tyreD: 0.055, bars: 0.56 } as const;

const sub = (a: BikeV, b: BikeV): BikeV => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: BikeV, b: BikeV): BikeV => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: BikeV): BikeV => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

class Parts {
  readonly tris: BikeTri[] = [];
  quad(a: BikeV, b: BikeV, c: BikeV, d: BikeV, part: BikePart): void { this.tris.push({ part, p: [a, b, c] }, { part, p: [a, c, d] }); }
  sheet(a: BikeV, b: BikeV, c: BikeV, d: BikeV, part: BikePart): void { this.quad(a, b, c, d, part); this.quad(a, d, c, b, part); }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, part: BikePart): void {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], part); this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], part);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], part); this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], part);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], part); this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], part);
  }
  /** A three-sided tube, open at its ends. */
  tube(a: BikeV, b: BikeV, w: number, part: BikePart): void {
    const n = unit(sub(b, a)), u = unit(cross(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n)), v = cross(n, u), r = w / 2 / Math.cos(Math.PI / 3) * 0.62;
    const at = (o: BikeV, k: number): BikeV => { const t = (k + 0.25) / 3 * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [o[0] + u[0] * c + v[0] * s, o[1] + u[1] * c + v[1] * s, o[2] + u[2] * c + v[2] * s]; };
    for (let k = 0; k < 3; k++) this.quad(at(a, k), at(a, k + 1), at(b, k + 1), at(b, k), part);
  }
  /** A strip in the bike's own plane, seen from both sides. */
  flat(a: BikeV, b: BikeV, w: number, part: BikePart): void {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), x = -(b[2] - a[2]) / l * w / 2, z = (b[0] - a[0]) / l * w / 2;
    this.sheet([a[0] - x, a[1], a[2] - z], [b[0] - x, b[1], b[2] - z], [b[0] + x, b[1], b[2] + z], [a[0] + x, a[1], a[2] + z], part);
  }
  /** A solid of revolution about the axle at (cx, cz): its section as [radius, y] points, in order round the section. */
  turned(cx: number, cz: number, section: readonly (readonly [number, number, BikePart])[], sides: number, from = 0, to = Math.PI * 2): void {
    const at = (k: number, i: number): BikeV => { const a = from + (to - from) * k / sides, [r, y] = section[i % section.length]; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
    for (let k = 0; k < sides; k++) for (let i = 0; i < section.length; i++) this.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), section[i][2]);
  }
}

/** A wheel standing in the x-z plane at (cx, cz): a tyre `w` wide and `d` deep; `near` adds a rim inside it. */
export function wheel(out: Parts, cx: number, cz: number, r: number, sides: number, near: boolean, w: number = CITY_BIKE.tyreW, d: number = CITY_BIKE.tyreD): void {
  const h = w / 2;
  out.turned(cx, cz, near
    ? [[r, -h * 0.85, 'tyre'], [r, h * 0.85, 'tyre'], [r - d, h * 0.75, 'chrome'], [r - d - 0.022, 0, 'chrome'], [r - d, -h * 0.75, 'tyre']]
    : [[r, -h, 'tyre'], [r, h, 'tyre'], [r - d, 0, 'tyre']], sides);
}
/** Triangles of one wheel on its own (a cargo bike's small front wheel). */
export function wheelTris(cx: number, r: number, sides: number): BikeTri[] { const out = new Parts(); wheel(out, cx, r, r, sides, false); return out.tris; }

const cache = new Map<string, readonly BikeTri[]>();
export function cityBike(level: BikeLevel, crate = false): readonly BikeTri[] {
  const key = level + crate, had = cache.get(key); if (had) return had;
  const s = new Parts(), near = level === 'show' || level === 'near', show = level === 'show', { r: R, axle: A, bars } = CITY_BIKE;
  for (const x of [-A, A]) {
    wheel(s, x, R, R, show ? 24 : level === 'window' ? 20 : near ? 14 : 9, near);
    if (near) for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * Math.PI, c = Math.cos(a) * 0.29, z = Math.sin(a) * 0.29; s.flat([x - c, 0, R - z], [x + c, 0, R + z], 0.007, 'chrome'); }
  }
  const tube = (a: BikeV, b: BikeV, w: number, part: BikePart) => near ? s.tube(a, b, w, part) : s.flat(a, b, w, part);
  /** The fork and the stays run past the tyre, one leg either side; from afar one flat leg a side of the bike. */
  const legs = (a: BikeV, b: BikeV, w: number, part: BikePart) => { for (const y of [-1, 1]) tube([a[0], y * 0.05, a[2]], [b[0], y * 0.055, b[2]], w, part); };
  const crank: BikeV = [-0.1, 0, 0.31], seat: BikeV = [-0.29, 0, 0.84], head: BikeV = [0.35, 0, 0.97], neck: BikeV = [0.425, 0, 0.77];
  tube(crank, seat, 0.045, 'frame'); tube(crank, neck, 0.052, 'frame'); tube([-0.21, 0, 0.62], [0.4, 0, 0.85], 0.045, 'frame'); tube(neck, head, 0.055, 'frame');
  legs(neck, [A, 0, R], 0.034, 'frame'); legs([-0.26, 0, 0.76], [-A, 0, R], 0.028, 'frame');
  if (near) legs(crank, [-A, 0, R], 0.03, 'dark');
  // The chain case on the right, mudguards round the tyres, the carrier with its struts.
  if (near) s.box(-0.62, -0.04, -0.085, -0.06, 0.26, 0.4, 'dark'); else s.flat([-0.62, -0.06, 0.33], [-0.04, -0.06, 0.33], 0.14, 'dark');
  const guard = (x: number, from: number, to: number, n: number) => s.turned(x, R, [[R + 0.025, -0.036, 'dark'], [R + 0.025, 0.036, 'dark']], n, from, to);
  guard(-A, 0.15, 2.95, show ? 14 : near ? 6 : 3); guard(A, 0.75, 2.55, show ? 9 : near ? 4 : 2);
  if (near) { s.box(-0.9, -0.36, -0.065, 0.065, 0.775, 0.795, 'dark'); legs([-0.8, 0, 0.775], [-A, 0, R], 0.02, 'dark'); }
  else s.sheet([-0.9, -0.065, 0.785], [-0.36, -0.065, 0.785], [-0.36, 0.065, 0.785], [-0.9, 0.065, 0.785], 'dark');
  // Saddle, upright bars with their grips swept back, lamp.
  tube(seat, [-0.32, 0, 0.94], 0.03, 'chrome'); s.box(-0.46, -0.19, -0.08, 0.08, 0.93, 0.985, 'saddle');
  tube(head, [0.32, 0, 1.1], 0.032, 'chrome'); s.box(0.305, 0.335, -bars / 2, bars / 2, 1.09, 1.12, 'dark');
  if (near) { for (const y of [-1, 1]) s.tube([0.32, y * bars / 2, 1.105], [0.13, y * (bars / 2 + 0.01), 1.07], 0.036, 'dark'); s.box(0.42, 0.49, -0.035, 0.035, 0.89, 0.96, 'chrome'); }
  if (crate) {
    const [x0, x1, y, z0, z1] = [0.44, 0.82, 0.2, 0.82, 1.06];
    s.sheet([x0, -y, z0], [x1, -y, z0], [x1, y, z0], [x0, y, z0], 'crate');
    s.sheet([x0, -y, z0], [x1, -y, z0], [x1, -y, z1], [x0, -y, z1], 'crate'); s.sheet([x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1], 'crate');
    s.sheet([x1, -y, z0], [x1, y, z0], [x1, y, z1], [x1, -y, z1], 'crate'); s.sheet([x0, y, z0], [x0, -y, z0], [x0, -y, z1], [x0, y, z1], 'crate');
  }
  cache.set(key, s.tris);
  return s.tris;
}
