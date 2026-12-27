// The units under De Bogen's rail viaduct that fill no single brick arch (archUnits.ts draws those). Pure, no DOM.
//
// They were brown brick boxes with house windows. City panoramas show two designs, both of pale grey: on the Haarlemmer
// Houttuinen west of the road through the viaduct (recording_2025-07-03_04-36-25_01870, _01874) concrete frames stand
// before glass and metal panels, with a broad poster pier between every two units and three stepped beams over them;
// every other side (recording_2025-06-17_11-17-15_00754, TMX7316010203-001973_pano_0000_000225 from the water) is a wall
// of pale perforated panels with one long window of five panes, a door in its middle, and thin dark rails across.
// Beside the passages (recording_2025-06-17_10-48-55_00983) the window is a high frosted ribbon;
// beside the road (recording_2025-07-03_04-36-25_01843) the wall is plain with one door and lamps under the deck.
// Sides no panorama sees (the alley between the two rows) take that ribbon wall too.
import { glyphLayout } from './retailLogos.js';
import { wordColours } from './signFlush.js';
import { nameLines, type ArchTri } from './archUnits.js';
import rows from './viaductFronts.json' with { type: 'json' };

type V2 = [number, number];
type V3 = [number, number, number];
/** One side of a unit: `a` to `b` left to right seen from outside (local metres), run on `left`/`right` metres over the
 *  gap to the next unit. `low`: its long window starts at the pavement (west of the road). */
export interface ViaductFront { a: V2; b: V2; kind: 'portal' | 'panel' | 'ribbon' | 'side'; left: number; right: number; low?: boolean }
/** What stands behind the glass, and the name on it. */
export interface ViaductTenant { template: string; word?: string; letters?: number }

export const VIADUCT_FRONT = {
  /** The front stands this far before the outline; the concrete frames and piers this far. */
  outM: 0.05, proudM: 0.65, footM: 0.4, topM: 4.25,
  portal: { pierHalfM: 0.95, frameInM: 1.25, doorHalfM: 1.95, postM: 0.34, headM: 2.25, beamM: 0.26, bandTopM: 2.75 },
  panel: { glassM: 9.4, sideM: 1.3, headM: 2.9, sillM: 0.8, bandTopM: 3.45, rails: [0.8, 1.6, 2.4], panes: 5 },
  ribbon: { sillM: 1.15, headM: 2.5, paneM: 3, rails: [0.45, 1.15, 1.8, 2.5, 3.1] },
  mullionM: 0.09, railM: 0.06, nameM: 0.24,
} as const;
export const VIADUCT_FRONT_HEX = {
  panel: '#c4c7c5', panelJoint: '#a3a7a5', band: '#b4b7b4', concrete: '#9d9c97', concreteDark: '#7e7d79', shade: '#63625e', rail: '#66594d', frame: '#e4e6e2',
  door: '#4b5257', glass: '#36434c', frosted: '#a3b1ab', lamp: '#fff3cf', poster: ['#c9742c', '#2f5f73', '#a33a3a', '#d9b23c'], posterInk: '#f1ebdc', name: '#f4f3ee',
} as const;

const ROWS = rows as unknown as Record<string, ViaductFront[]>;
export const viaductFrontIds = (): string[] => Object.keys(ROWS);
export const viaductFrontsOf = (id: string): ViaductFront[] | undefined => ROWS[id];

/** A front's frame: along `u`, out `n`, its middle, half its own length. */
export function viaductFrame(f: ViaductFront) {
  const len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), u: V2 = [(f.b[0] - f.a[0]) / len, (f.b[1] - f.a[1]) / len], n: V2 = [u[1], -u[0]];
  return { len, half: len / 2, u, n, mid: [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2] as V2 };
}

/** Half the width and the height of the glass a room shows through; none on a side without a clear window. */
export function viaductRoomOpening(f: ViaductFront): { half: number; head: number } | null {
  const { half } = viaductFrame(f), V = VIADUCT_FRONT;
  if (f.kind === 'portal') return { half: Math.min(4, half - 1.6), head: V.portal.headM };
  return f.kind === 'panel' ? { half: Math.min(V.panel.glassM / 2, half - V.panel.sideM), head: V.panel.headM } : null;
}

/** The front's triangles, local metres, z over the unit's ground. With `tenant` the clear glass stays open to its room. */
export function viaductFrontTris(f: ViaductFront, tenant?: ViaductTenant): ArchTri[] {
  const V = VIADUCT_FRONT, H = VIADUCT_FRONT_HEX, { half, u, n, mid } = viaductFrame(f), out: ArchTri[] = [], O = V.outM, x0 = -half - f.left, x1 = half + f.right;
  const P = (x: number, o: number, z: number): V3 => [mid[0] + u[0] * x + n[0] * o, mid[1] + u[1] * x + n[1] * o, z];
  const N = (x: number, o: number, z: number): V3 => [u[0] * x + n[0] * o, u[1] * x + n[1] * o, z];
  const quad = (q: V3[], nn: V3, hex: string) => {
    const e = [0, 1, 2].map(k => q[1][k] - q[0][k]), g = [0, 1, 2].map(k => q[2][k] - q[0][k]);
    const turn = (e[1] * g[2] - e[2] * g[1]) * nn[0] + (e[2] * g[0] - e[0] * g[2]) * nn[1] + (e[0] * g[1] - e[1] * g[0]) * nn[2], p = turn < 0 ? [q[0], q[3], q[2], q[1]] : q;
    out.push({ p: [p[0], p[1], p[2]], hex, n: nn }, { p: [p[0], p[2], p[3]], hex, n: nn });
  };
  const face = (a: number, b: number, z0: number, z1: number, o: number, hex: string) => { if (b - a > 0.01 && z1 - z0 > 0.01) quad([P(a, o, z0), P(b, o, z0), P(b, o, z1), P(a, o, z1)], N(0, 1, 0), hex); };
  /** A solid standing on the wall: its front, sides, underside and top. */
  const box = (a: number, b: number, z0: number, z1: number, o0: number, o1: number, hex: string, under: string = hex) => {
    face(a, b, z0, z1, o1, hex);
    for (const [x, s] of [[a, -1], [b, 1]] as const) quad([P(x, o0, z0), P(x, o1, z0), P(x, o1, z1), P(x, o0, z1)], N(s, 0, 0), hex);
    if (z0 > 0) quad([P(a, o0, z0), P(b, o0, z0), P(b, o1, z0), P(a, o1, z0)], [0, 0, -1], under);
    quad([P(a, o0, z1), P(b, o0, z1), P(b, o1, z1), P(a, o1, z1)], [0, 0, 1], hex);
  };
  const glass = (a: number, b: number, z0: number, z1: number) => { if (!tenant) face(a, b, z0, z1, O, H.glass); };
  /** Metal panels about 1.4 m wide with their joints. */
  const panels = (a: number, b: number, z0: number, z1: number, hex: string = H.panel) => {
    face(a, b, z0, z1, O, hex);
    const k = Math.round((b - a) / 1.45); for (let i = 1; i < k; i++) { const x = a + (b - a) * i / k; face(x - 0.012, x + 0.012, z0, z1, O + 0.006, H.panelJoint); }
  };
  const rail = (a: number, b: number, z: number) => { if (b - a > 0.05) box(a, b, z - V.railM / 2, z + V.railM / 2, O, O + 0.1, H.rail); };
  /** A double or single door in its frame, glazed over a kick plate. */
  const door = (a: number, b: number, head: number) => {
    const o = O + 0.03, w = 0.09, leaves = b - a > 1.4 ? 2 : 1;
    face(a, b, -V.footM, 0.28, o, H.door); face(a, b, head - w, head, o, H.door); if (head > 2.45) face(a, b, 2.1, 2.1 + w, o, H.door);
    for (let i = 0; i <= leaves; i++) { const x = a + (b - a) * i / leaves, c = i === 0 ? x + w / 2 : i === leaves ? x - w / 2 : x; face(c - w / 2 - (i % leaves ? 0.05 : 0), c + w / 2 + (i % leaves ? 0.05 : 0), 0.28, Math.min(head, 2.1), o + 0.002, H.door); }
  };
  /** The name on the glass over [a, b]; `down` letters it from the top of the pane to its foot, as the sport studio's is. */
  const name = (a: number, b: number, foot: number, down = 0) => {
    if (!tenant?.word || tenant.letters === undefined) return;
    const lines = nameLines(tenant.word).map(l => glyphLayout(l)).filter(l => l.quads.length); if (!lines.length) return;
    const along = down || b - a - 0.2, across = down ? b - a - 0.2 : Infinity, h = Math.min(down ? 0.34 : V.nameM, along / Math.max(...lines.map(l => l.width)), across / lines.length); if (h < 0.07) return;
    const ink = wordColours(H.name, H.glass);
    lines.forEach((l, k) => {
      const z0 = down ? (a + b) / 2 + (lines.length / 2 - 1 - k) * h : foot + (lines.length - 1 - k) * h, from = down ? (down - l.width * h) / 2 : (a + b - l.width * h) / 2;
      const Q = (x: number, o: number, z: number) => down ? P(z, o, foot + down - x) : P(x, o, z);
      for (const q of l.quads) {
        const [m0, m1] = q.z ?? [0, 1], [u0, v0, u1, v1] = q.rect, o = O + (q.z ? 0.015 : 0.012), first = out.length;
        const at: V3[] = [Q(from + q.a0 * h, o, z0 + m0 * h), Q(from + q.a1 * h, o, z0 + m0 * h), Q(from + q.a1 * h, o, z0 + m1 * h), Q(from + q.a0 * h, o, z0 + m1 * h)], uv: V2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        quad(at, N(0, 1, 0), ink.hex);
        for (const t of out.slice(first)) { t.layer = tenant.letters! + q.page; t.accentHex = ink.accentHex; t.uv = t.p.map(p => uv[at.indexOf(p)]); }
      }
    });
  };
  /** Stepped concrete beams from `z` up to the deck, each further out than the one under it. */
  const beams = (z: number, out1: number) => {
    const h = (V.topM - z) / 3;
    for (let i = 0; i < 3; i++) box(x0, x1, z + i * h, z + (i + 1) * h - (i < 2 ? 0.07 : 0), 0, O + out1 * (i + 1) / 3, H.concrete, H.shade);
    for (let i = 0; i < 2; i++) face(x0, x1, z + (i + 1) * h - 0.07, z + (i + 1) * h, O + out1 * i / 3 + 0.01, H.shade);
  };

  if (f.kind === 'portal') {
    const p = V.portal, W = V.proudM, open = viaductRoomOpening(f)!.half, d = 0.98;
    for (const s of [-1, 1] as const) {
      const span = (a: number, b: number): [number, number] => s < 0 ? [-b, -a] : [a, b], end = s < 0 ? -x0 : x1;
      panels(...span(open, end), -V.footM, p.headM);
      glass(...span(d, open), 0.06, p.headM); face(...span(d, open), -V.footM, 0.06, O + 0.01, H.door);
      for (const x of [d, p.doorHalfM, (p.doorHalfM + open) / 2, open]) face(...span(x - V.mullionM / 2, x + V.mullionM / 2), 0.06, p.headM, O + 0.02, H.frame);
      // The concrete frame: three posts and a lintel, clear of the wall behind it.
      const a = p.doorHalfM + 0.05, b = end - (end > half ? p.frameInM - 0.2 : 0.1);
      for (const x of [a, (a + b - p.postM) / 2, b - p.postM]) box(...span(x, x + p.postM), -V.footM, p.headM - p.beamM, O, W, H.concrete);
      box(...span(a, b), p.headM - p.beamM, p.headM, O, W, H.concrete, H.shade);
      // The poster pier over the gap, whole on the unit left of it.
      if (s > 0 && f.right) {
        const c = end, slab = (w: number, z0: number, z1: number, o: number, hex: string) => face(c - w, c + w, z0, z1, W + 0.05 + o, hex);
        box(c - p.pierHalfM, c + p.pierHalfM, -V.footM, p.bandTopM, 0, W + 0.05, H.concrete);
        slab(0.62, 0.12, 2.32, 0.006, H.concreteDark); slab(0.5, 0.24, 2.2, 0.012, H.concrete); slab(0.42, 0.5, 1.95, 0.018, H.poster[Math.abs(Math.round(mid[0] / 7)) % H.poster.length]);
        slab(0.32, 1.55, 1.78, 0.024, H.posterInk); slab(0.26, 0.66, 1.2, 0.024, H.posterInk);
      }
    }
    glass(-d, d, 0.06, p.headM); door(-d, d, p.headM); panels(x0, x1, p.headM, p.bandTopM, H.band); for (const x of [-d - 0.97, d]) name(x, x + 0.97, 0.2, 1.9); beams(p.bandTopM, W + 0.15);
  } else if (f.kind === 'panel') {
    const p = V.panel, g = viaductRoomOpening(f)!.half, d = g / p.panes, sill = f.low ? 0.08 : p.sillM;
    panels(x0, -g, -V.footM, p.bandTopM); panels(g, x1, -V.footM, p.bandTopM); panels(-g, g, p.headM, p.bandTopM, H.band);
    for (const s of [-1, 1] as const) { const [a, b] = s < 0 ? [-g, -d] : [d, g]; glass(a, b, sill, p.headM); face(a, b, -V.footM, sill, O + 0.01, H.panel); }
    glass(-d, d, 0.06, p.headM); door(-d + 0.1, d - 0.1, p.headM);
    for (let i = 0; i <= p.panes; i++) { const x = -g + 2 * g * i / p.panes; face(x - V.mullionM / 2, x + V.mullionM / 2, sill, p.headM, O + 0.02, H.frame); }
    // The service doors beside the window, on the water side.
    if (!f.low) for (const s of [-1, 1]) { const x = s * (g + 0.55); face(x - 0.42, x + 0.42, -V.footM, p.headM, O + 0.012, H.door); }
    for (const z of p.rails) { rail(x0, -d, z); rail(d, x1, z); }
    name(d + 0.1, d + 2 * g / p.panes - 0.1, 1.85); beams(p.bandTopM, 0.35);
  } else if (f.kind === 'side') {
    // The wall beside the road through the viaduct: plain and pale, one dark service door, lamps under the deck.
    const c = half > 4 ? -half * 0.4 : x1 - 0.3, w = 1.2;
    face(x0, c - w, -V.footM, V.topM - 0.4, O, H.concrete); face(c, x1, -V.footM, V.topM - 0.4, O, H.concrete); face(c - w, c, 2.9, V.topM - 0.4, O, H.concrete);
    face(c - w, c, -V.footM, 2.9, O, H.door); face(c - w, c, 2.05, 2.12, O + 0.01, H.panelJoint);
    for (let x = x0 + 1; x + 1.4 < x1; x += 3.4) box(x, x + 1.4, V.topM - 0.62, V.topM - 0.54, O, O + 0.1, H.lamp);
    box(x0, x1, V.topM - 0.4, V.topM, 0, O + 0.15, H.concrete, H.shade);
  } else {
    const r = V.ribbon, a = -half + 0.6, b = half - 0.6;
    panels(x0, x1, -V.footM, V.topM - 0.4);
    if (b - a > 2) {
      face(a, b, r.sillM, r.headM, O + 0.008, H.frosted);
      const k = Math.max(1, Math.round((b - a) / r.paneM)); for (let i = 0; i <= k; i++) { const x = a + (b - a) * i / k; face(x - V.mullionM, x + V.mullionM, r.sillM, r.headM, O + 0.02, H.frame); }
    }
    for (const z of r.rails) rail(x0, x1, z);
    box(x0, x1, V.topM - 0.4, V.topM, 0, O + 0.15, H.concrete, H.shade);
  }
  return out;
}
