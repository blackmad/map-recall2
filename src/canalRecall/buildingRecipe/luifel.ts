/**
 * The deep shop canopy of the 1925-27 Jan Evertsenstraat rows (`awning.luifel` on a rigid canopy, 2026-12-21; David: "failing
 * to capture the vibe of the overhangs and the glass blocks especially due to where the signs should sit"). The plain rigid
 * canopy is a 1.2 m slab with a thin nose in one colour. Read on the September 2025 panoramas, the real one is
 *
 *  - `gutter` (43-142): a deep pale slab with a tall pale fascia under a dark steel gutter, a glass-block band standing on it
 *    under a pale cap, and the shop's sign on legs near the front edge;
 *  - `nose` (7-41): a deep concrete slab with a tall rounded edge beam, a strip of sloped rooflight glass between the slab and
 *    the wall, and a row of small frosted panes between the shop window's head and the soffit.
 *
 * It also says where the tenant's signs go (`signSlots`): the sign bay the live shop layer fills (retailBays/signBay.ts).
 * Facade frame: x along the front, y up, z outward. Absent `luifel`: nothing here runs (byte-identical).
 */
import type {SignSlots} from '../retailBays/types.ts';

export const LUIFEL_EDGES = ['gutter', 'nose'] as const;
export interface LuifelIntent {
  edge: typeof LUIFEL_EDGES[number];
  /** The joints of the glass-block band over it: `dark` (steel lattice, 43-73) or `light` (mortar, 68-142). Default light. */
  joints?: 'dark' | 'light';
  /** The shop also hangs a small name sign under the edge, seen on a photo. Absent: its name stands on the roof only, as almost every
   *  shop of the street has it (panoramas September 2025; David 2026-12-22, every name twice). */
  under?: true;
}

/** Metres. Heights off the 2025 panoramas (wall-plane scale checked on the known sill lines); the projection off sign and
 *  fascia parallax between captures at 9-20 m, which reads 2-3 m: 2.2 is the careful end. */
export const LUIFEL = {
  projectM: 2.2, thicknessM: 0.16,
  gutter: {fasciaM: 0.42, railM: 0.12, railOutM: 0.05},
  nose: {fasciaM: 0.46, lipM: 0.09, lipOutM: 0.04, chamferM: 0.07},
  /** Rooflight strip behind a `nose`: its foot out from the wall, its rise, pane pitch and bar width. */
  roof: {outM: 1.0, riseM: 0.52, paneM: 0.62, barM: 0.05, kerbM: 0.24},
  /** Frosted panes between the shop head and the soffit (`nose`). */
  strip: {heightM: 0.42, paneM: 0.72, barM: 0.06},
  /** Pale cap over the glass-block band. */
  capM: 0.09, capOutM: 0.12,
  /** The sign bays: the main board on legs over the slab, the small one hung under it near the edge. */
  sign: {inM: 0.3, gutter: {liftM: 0.2, heightM: 0.66}, nose: {liftM: 0.16, heightM: 0.52}, underHeightM: 0.2},
} as const;
export const LUIFEL_COLOURS = {rail: '#5f6664', soffit: '#d6d2c8', bar: '#d3d1c8', roofGlass: '#93a8a6', stripGlass: '#a9aca4', jointsDark: '#525a55', jointsLight: '#cfd0c6', cap: '#b9bab2', seam: '#b4b3a9'} as const;

export function luifelProblems(l: unknown, at: string): string[] {
  const o = l as Partial<LuifelIntent> | null;
  const ok = !!o && typeof o === 'object' && Object.keys(o).every(k => k === 'edge' || k === 'joints' || k === 'under') && (o.under === undefined || o.under === true) && (LUIFEL_EDGES as readonly unknown[]).includes(o.edge) && (o.joints === undefined || o.joints === 'dark' || o.joints === 'light');
  return ok ? [] : [`${at}.awning.luifel: {edge: ${LUIFEL_EDGES.join('|')}, joints?: dark|light, under?: true}`];
}

/** Where the tenant's signs stand on a canopy whose slab's underside is at `bottomM` (heights over the facade's ground). */
export function luifelSignSlots({edge, under}: Pick<LuifelIntent, 'edge' | 'under'>, bottomM: number): SignSlots {
  const top = bottomM + LUIFEL.thicknessM, s = LUIFEL.sign, m = s[edge], fascia = LUIFEL[edge].fasciaM, r = (v: number) => Math.round(v * 1000) / 1000;
  return {
    main: {y0: r(top + m.liftM), y1: r(top + m.liftM + m.heightM), outM: r(LUIFEL.projectM - s.inM), footM: r(top)},
    ...(under ? {under: {y0: r(top - fascia - s.underHeightM + 0.02), y1: r(top - fascia + 0.02), outM: r(LUIFEL.projectM - 0.12)}} : {}),
  };
}

/**
 * The thin slab over one shop with the tenant's board standing on its edge, flat to the wall (`awning.ledge: true`; Jan Evertsenstraat 66,
 * which has no deep canopy beside its neighbours' long one). Rigid canopy only, not with a luifel or a glass-block band.
 */
export const LEDGE = {projectM: 0.45, thicknessM: 0.14, signLiftM: 0.02, signHeightM: 0.66, signInM: 0.14, maxWallCourses: 64} as const;

/** The one board over a ledge whose underside is at `bottomM`: standing on the slab, just inside its edge. */
export function ledgeSignSlots(bottomM: number): SignSlots {
  const y0 = bottomM + LEDGE.thicknessM + LEDGE.signLiftM, r = (v: number) => Math.round(v * 1000) / 1000;
  return {main: {y0: r(y0), y1: r(y0 + LEDGE.signHeightM), outM: r(LEDGE.projectM - LEDGE.signInM)}};
}

type V3 = [number, number, number];
export interface LuifelPart {name: string; colour: string; surface: 'awning' | 'trim' | 'glass' | 'wall'; values: number[]}
export interface LuifelInput {
  edge: LuifelIntent['edge'];
  /** Front ends at depth z (a joined end follows the party plane). */
  x0: (z: number) => number; x1: (z: number) => number;
  bottomM: number; colour: string; fasciaColour: string;
  /** The shop openings (facade x) that take the frosted strip over their heads (`nose`). */
  voids?: readonly {leftM: number; widthM: number; topM: number}[];
  /** The band over the canopy: its cap, and (a clad band) its seams. */
  band?: {leftM: number; widthM: number; bottomM: number; topM: number; clad: boolean; proudM: number};
}

function quad(v: number[], a: V3, b: V3, c: V3, d: V3, out: V3): void {
  const tri = (p: V3, q: V3, r: V3) => {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    v.push(...(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? [...p, ...q, ...r] : [...p, ...r, ...q]));
  };
  tri(a, b, c); tri(a, c, d);
}
/** A convex profile ([z, y] points in order) run along the front, with both ends closed. `skip`: edges not drawn. */
function run(v: number[], pts: readonly (readonly [number, number])[], x0: (z: number) => number, x1: (z: number) => number, skip: readonly number[] = []): void {
  const cz = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  pts.forEach((p, k) => {
    if (skip.includes(k)) return;
    const q = pts[(k + 1) % pts.length], dz = q[0] - p[0], dy = q[1] - p[1], mz = (p[0] + q[0]) / 2 - cz, my = (p[1] + q[1]) / 2 - cy;
    const s = -dz * my + dy * mz >= 0 ? 1 : -1;
    quad(v, [x0(p[0]), p[1], p[0]], [x1(p[0]), p[1], p[0]], [x1(q[0]), q[1], q[0]], [x0(q[0]), q[1], q[0]], [0, -dz * s, dy * s]);
  });
  for (let i = 1; i + 1 < pts.length; i++) for (const [x, n] of [[x0, -1], [x1, 1]] as const) {
    const at = (p: readonly [number, number]): V3 => [x(p[0]), p[1], p[0]];
    const a = at(pts[0]), b = at(pts[i]), c = at(pts[i + 1]);
    quad(v, a, b, c, c, [n, 0, 0]);
    v.length -= 9; // the fan's triangle only
  }
}
const box = (v: number[], xa: number, xb: number, y0: number, y1: number, z0: number, z1: number) => run(v, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], () => xa, () => xb);

export function luifelParts(c: LuifelInput): LuifelPart[] {
  const L = LUIFEL, P = L.projectM, top = c.bottomM + L.thicknessM, out: LuifelPart[] = [];
  const part = (name: string, colour: string, surface: LuifelPart['surface']) => { const p: LuifelPart = {name, colour, surface, values: []}; out.push(p); return p.values; };
  const edge = L[c.edge], foot = top - edge.fasciaM, back = P - 0.14;
  // The slab: a pale soffit, the roof felt on top.
  run(part('soffit', LUIFEL_COLOURS.soffit, 'awning'), [[-0.005, c.bottomM], [back, c.bottomM], [back, top], [-0.005, top]], c.x0, c.x1, [1]);
  if (c.edge === 'gutter') {
    const g = L.gutter;
    run(part('fascia', c.fasciaColour, 'awning'), [[back, foot], [P, foot], [P, top - g.railM + 0.04], [back, top - g.railM + 0.04]], c.x0, c.x1);
    run(part('gutter', LUIFEL_COLOURS.rail, 'awning'), [[back - 0.05, top - g.railM + 0.04], [P + g.railOutM, top - g.railM + 0.04], [P + g.railOutM, top + 0.05], [back - 0.05, top + 0.05]], c.x0, c.x1);
  } else {
    const n = L.nose, h = n.chamferM;
    run(part('fascia', c.fasciaColour, 'awning'), [[back, foot], [P - h, foot], [P, foot + h], [P, top - n.lipM], [back, top - n.lipM]], c.x0, c.x1);
    run(part('lip', c.fasciaColour, 'awning'), [[back - 0.04, top - n.lipM], [P + n.lipOutM, top - n.lipM], [P + n.lipOutM, top + 0.03], [back - 0.04, top + 0.03]], c.x0, c.x1);
    // The rooflight: sloped panes from a kerb on the slab up to the wall, bars between them, a low kerb at each end.
    const r = L.roof, a = Math.max(c.x0(0), c.x0(r.outM)) + r.kerbM, b = Math.min(c.x1(0), c.x1(r.outM)) - r.kerbM;
    if (b - a > 1) {
      const y0 = top + 0.06, y1 = top + r.riseM, glass = part('rooflight', LUIFEL_COLOURS.roofGlass, 'trim'), bars = part('rooflight-bars', LUIFEL_COLOURS.bar, 'trim');
      run(glass, [[0.05, top], [r.outM, top], [r.outM, y0], [0.05, y1]], () => a, () => b, [0, 3]);
      const count = Math.max(2, Math.round((b - a) / r.paneM));
      for (let k = 0; k <= count; k++) {
        const x = a + (b - a) * k / count, w = r.barM / 2;
        run(bars, [[0.05, y1 - 0.02], [r.outM, y0 - 0.02], [r.outM + 0.02, y0 + 0.05], [0.05, y1 + 0.05]], () => x - w, () => x + w, [3]);
      }
      box(bars, a - 0.02, b + 0.02, y1 - 0.02, y1 + 0.09, 0.045, 0.14);
      const kerb = part('rooflight-kerb', c.colour, 'awning');
      for (const [p, q] of [[c.x0(0) + 0.02, a - 0.04], [b + 0.04, c.x1(0) - 0.02]]) if (q - p > 0.08) box(kerb, p, q, top, y1 + 0.02, 0.045, 0.3);
    }
    // The frosted panes over each shop window, up to the soffit.
    if (c.voids?.length) {
      const panes = part('soffit-strip', LUIFEL_COLOURS.stripGlass, 'trim'), bars = part('soffit-strip-bars', LUIFEL_COLOURS.bar, 'trim'), s = L.strip;
      for (const v of c.voids) {
        const x0 = v.leftM - 0.02, x1 = v.leftM + v.widthM + 0.02, y0 = v.topM, y1 = c.bottomM;
        if (y1 - y0 < 0.15) continue;
        quad(panes, [x0, y0, 0.1], [x1, y0, 0.1], [x1, y1, 0.1], [x0, y1, 0.1], [0, 0, 1]);
        const n = Math.max(1, Math.round((x1 - x0) / s.paneM)), w = s.barM / 2;
        for (let k = 0; k <= n; k++) { const x = x0 + w + (x1 - x0 - 2 * w) * k / n; box(bars, x - w, x + w, y0 + 0.05, y1, 0.09, 0.15); }
        box(bars, x0, x1, y0 - 0.02, y0 + 0.05, 0.0, 0.16);
      }
    }
  }
  if (c.band) {
    const b = c.band, x0 = b.leftM - 0.03, x1 = b.leftM + b.widthM + 0.03;
    box(part('band-cap', LUIFEL_COLOURS.cap, 'trim'), x0, x1, b.topM - 0.02, b.topM + L.capM - 0.02, 0, b.proudM + L.capOutM);
    // A band clad in white sheet (75-87): the sheet's upright seams.
    if (b.clad) {
      const seams = part('band-seams', LUIFEL_COLOURS.seam, 'trim'), n = Math.max(2, Math.round(b.widthM / 0.42));
      for (let k = 1; k < n; k++) { const x = b.leftM + b.widthM * k / n; quad(seams, [x - 0.012, b.bottomM, b.proudM + 0.045], [x + 0.012, b.bottomM, b.proudM + 0.045], [x + 0.012, b.topM - 0.03, b.proudM + 0.045], [x - 0.012, b.topM - 0.03, b.proudM + 0.045], [0, 0, 1]); }
    }
  }
  return out.filter(p => p.values.length);
}
