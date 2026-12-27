// The sandstone carving of old canal gables, for the roof builder: scroll pieces beside a neck or at the feet of a bell,
// the cap on top, a crest, and the attic light. gableTrim.ts draws the flat edging; these stand 6 to 25 cm off the wall.
//
// David, 25 December 2026, with a photo of Prinsengracht 128-116: "have we properly captured the very ornamented gables".
// A neck gable (halsgevel) is by definition a neck between two scroll pieces (klauwstukken) under a cap, so every gable the
// monuments register calls neck or bell gets those. A crest and vases stand only where the register names carving
// (`carved: 'rich'`), a carved attic over a straight cornice (`'crest'`) only where a photo showed it.
// `?carvedGables=0` draws the flat edging alone.

import type { GableShape } from './roofMesh.js';
import type { RoofSink, V2, V3 } from './roofSink.js';

/** `plain` the scrolls and cap, `rich` a crest and vases with them, `crest` a carved attic over a cornice. */
export type GableCarvingKind = 'plain' | 'rich' | 'crest';

type FlagGlobals = { __canalRecallCarvedGables?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function carvedGablesOn(search?: string): boolean {
  const g = globalThis as FlagGlobals, q = new URLSearchParams(search ?? g.location?.search ?? '').get('carvedGables');
  if (q) return q !== '0';
  if (typeof g.__canalRecallCarvedGables === 'boolean') return g.__canalRecallCarvedGables;
  return g.process?.env?.CARVED_GABLES !== '0';
}

/** What a building's own properties say its gable carries; undefined for a gable nobody described. */
export function carvingOf(p: Record<string, unknown>): GableCarvingKind | undefined {
  if (!carvedGablesOn()) return undefined;
  const g = p.monumentGable, read = p.readCarving;
  if (g === 'cornice') return read === 'crest' ? 'crest' : undefined;
  if (g !== 'neck' && g !== 'bell' && g !== 'raisedNeck') return undefined;
  return read === 'rich' || read === 'crest' ? 'rich' : 'plain';
}

export interface CarvingInput { shape: GableShape; prof: readonly V2[]; f: number; e: number; hex: string; kind: GableCarvingKind; dark?: string }

/** A flat piece standing `d` metres off the wall: its face, fanned from the first point of its convex rim or, where the rim
 *  has hollows, from the middle (`star`), and the sides that show. */
function relief(s: RoofSink, f: number, e: number, rim: readonly V2[], d: number, hex: string, from = 0, star = false): void {
  const u0 = f + e * from, u1 = f + e * (from + d), n = rim.length;
  const mx = rim.reduce((t, p) => t + p[0], 0) / n, my = rim.reduce((t, p) => t + p[1], 0) / n;
  const face = (a: V2, b: V2, c: V2) => s.tri([u1, ...a], [u1, ...b], [u1, ...c], [0, 0], [0, 0], [0, 0], 'trim', [e, 0, 0], hex);
  for (let i = 0; i < n; i++) {
    const p = rim[i], q = rim[(i + 1) % n];
    if (star) face([mx, my], p, q); else if (i && i + 1 < n) face(rim[0], p, q);
    // What stands up behind the wall's face is closed there too: from the street behind, the sky showed inside it.
    if (from < 0 && i && i + 1 < n) s.tri([u0, ...rim[0]], [u0, ...p], [u0, ...q], [0, 0], [0, 0], [0, 0], 'trim', [-e, 0, 0], hex);
    side(s, u0, u1, p, q, [(p[0] + q[0]) / 2 - mx, (p[1] + q[1]) / 2 - my], hex);
  }
}
function side(s: RoofSink, u0: number, u1: number, a: V2, b: V2, out: V2, hex: string): void {
  const P = (u: number, p: V2): V3 => [u, p[0], p[1]];
  s.quad(P(u0, a), P(u1, a), P(u1, b), P(u0, b), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [0, out[0], out[1]], hex);
}
/** A raised eye: a low cone, all face and no sides. */
function boss(s: RoofSink, f: number, e: number, cx: number, cy: number, r: number, hex: string): void {
  const rim = ngon(cx, cy, r, 6, 0.1);
  for (let i = 0; i < 6; i++) { const [a, b] = [rim[i], rim[(i + 1) % 6]]; s.tri([f + e * 0.08, cx, cy], [f, ...a], [f, ...b], [0, 0], [0, 0], [0, 0], 'trim', [e, 0, 0], hex); }
}
/** A band between two lines of equally many points, standing `d` off the wall. Its lower side shows from the street; the
 *  upper one only where no edging lies over it (`topped`). */
function band(s: RoofSink, f: number, e: number, upper: readonly V2[], lower: readonly V2[], d: number, hex: string, topped = false): void {
  const u1 = f + e * d;
  for (let i = 0; i + 1 < upper.length; i++) {
    const [a, b, c, g] = [upper[i], upper[i + 1], lower[i + 1], lower[i]];
    s.quad([u1, ...a], [u1, ...b], [u1, ...c], [u1, ...g], [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [e, 0, 0], hex);
    if (topped) side(s, f, u1, a, b, [a[0] - g[0], a[1] - g[1] + 1e-3], hex);
    else side(s, f, u1, g, c, [g[0] - a[0], g[1] - a[1] - 1e-3], hex);
  }
}
const ngon = (cx: number, cy: number, r: number, n: number, turn = 0): V2[] => Array.from({ length: n }, (_, i) => { const a = turn + 2 * Math.PI * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** The carved scroll at the foot of a gable: a round eye on a round leaf. */
function scroll(s: RoofSink, f: number, e: number, cx: number, cy: number, r: number, hex: string): void {
  relief(s, f, e, ngon(cx, cy, r, 8, 0.3), 0.12, hex);
  boss(s, f + e * 0.12, e, cx, cy, r * 0.5, hex);
}
/** A vase on a gable's shoulder. */
function vase(s: RoofSink, f: number, e: number, cx: number, y: number, h: number, hex: string): void {
  const w = h * 0.3;
  relief(s, f, e, [[cx - w * 0.55, y], [cx + w * 0.55, y], [cx + w, y + h * 0.42], [cx + w * 0.5, y + h * 0.68], [cx, y + h], [cx - w * 0.5, y + h * 0.68], [cx - w, y + h * 0.42]], 0.22, hex, -0.14, true);
}
/** The shell on top of a cap: lobes like an open hand. */
function shell(s: RoofSink, f: number, e: number, cx: number, y: number, r: number, hex: string): void {
  const rim: V2[] = [[cx - r * 0.5, y], [cx + r * 0.5, y]];
  for (let k = 0; k <= 6; k++) { const a = 0.12 + (Math.PI - 0.24) * k / 6, q = r * (k % 2 ? 0.86 : 1); rim.push([cx + q * Math.cos(a) * 0.85, y + 0.1 * r + q * Math.sin(a) * 1.1]); }
  relief(s, f, e, rim, 0.2, hex, -0.08, true);
}
/** The cap of a neck or bell: a moulded ledge and a round fronton over it; returns the height of its top. */
function cap(s: RoofSink, f: number, e: number, half: number, y: number, hex: string): number {
  const u0 = f - e * 0.3, u1 = f + e * 0.2, w = half + 0.13, rise = Math.min(0.6, half * 0.5);
  s.box(Math.min(u0, u1), Math.max(u0, u1), -w, w, y - 0.09, y + 0.09, 'trim', hex, ['top']);
  const arch: V2[] = Array.from({ length: 6 }, (_, i) => { const a = Math.PI - Math.PI * i / 5; return [w * 0.94 * Math.cos(a), y + 0.09 + rise * Math.sin(a)]; });
  relief(s, f, e, arch, 0.24, hex, -0.16);
  return y + 0.09 + rise;
}

/** The profile's half-width at height y. */
function halfAt(prof: readonly V2[], y: number): number {
  let w = 0;
  for (let i = 0; i + 1 < prof.length; i++) {
    const [x0, y0] = prof[i], [x1, y1] = prof[i + 1];
    if (Math.min(y0, y1) > y || Math.max(y0, y1) < y || Math.abs(y1 - y0) < 1e-9) continue;
    w = Math.max(w, Math.abs(x0 + (y - y0) / (y1 - y0) * (x1 - x0)));
  }
  return w;
}

/** The attic light of a neck or bell gable: a white frame, dark glass, one upright and one cross bar. */
function atticLight(s: RoofSink, f: number, e: number, prof: readonly V2[], top: number, hex: string, dark: string): void {
  const w = 0.42, h = Math.min(1.25, top * 0.36), y0 = Math.max(0.35, top * 0.2);
  if (h < 0.8 || halfAt(prof, y0 + h + 0.15) < w + 0.3) return;
  const flat = (v0: number, v1: number, z0: number, z1: number, colour: string, off: number) => { const u = f + e * off; s.quad([u, v0, z0], [u, v1, z0], [u, v1, z1], [u, v0, z1], [0, 0], [0, 0], [0, 0], [0, 0], 'decal', [e, 0, 0], colour); };
  flat(-w - 0.09, w + 0.09, y0 - 0.09, y0 + h + 0.09, hex, 0.03);
  flat(-w, w, y0, y0 + h, dark, 0.045);
  flat(-0.02, 0.02, y0, y0 + h, hex, 0.06);
  flat(-w, w, y0 + h * 0.58, y0 + h * 0.58 + 0.04, hex, 0.062);
}

/** A carved attic over a straight cornice: scrolls sweeping up to a round-topped middle with an oval light, a vase at each end. */
function crestFront(s: RoofSink, g: CarvingInput, half: number, y: number): void {
  const { f, e, hex } = g, w = half * 0.8, h = Math.min(2.4, half * 0.78), u = 0.16;
  const line: V2[] = [[1, 0.1], [0.92, 0.3], [0.74, 0.34], [0.6, 0.48], [0.5, 0.7], [0.36, 0.76], [0.22, 0.93], [0, 1]].map(([x, t]) => [-x * w, y + t * h]);
  const upper: V2[] = [...line, ...line.slice(0, -1).reverse().map(([x, t]): V2 => [-x, t])];
  band(s, f, e, upper, upper.map(([x]): V2 => [x, y]), u, hex, true);
  // Closed behind, so the sky does not show its hollow back from a side street.
  for (let i = 0; i + 1 < upper.length; i++) s.quad([f, ...upper[i]], [f, ...upper[i + 1]], [f, upper[i + 1][0], y], [f, upper[i][0], y], [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [-e, 0, 0], hex);
  for (const k of [-1, 1]) {
    scroll(s, f + e * u, e, k * w * 0.8, y + h * 0.2, Math.min(0.36, w * 0.13), hex);
    scroll(s, f + e * u, e, k * w * 0.46, y + h * 0.56, Math.min(0.26, w * 0.1), hex);
    vase(s, f, e, k * (half - 0.32), y, Math.min(1, h * 0.45), hex);
  }
  relief(s, f + e * u, e, ngon(0, y + h * 0.36, h * 0.24, 10), 0.07, hex);
  const oval = f + e * (u + 0.085), rim = ngon(0, y + h * 0.36, h * 0.17, 10);
  for (let i = 1; i < 9; i++) s.tri([oval, ...rim[0]], [oval, ...rim[i]], [oval, ...rim[i + 1]], [0, 0], [0, 0], [0, 0], 'decal', [e, 0, 0], g.dark ?? '#2c3338');
  shell(s, f + e * 0.08, e, 0, y + h * 0.96, Math.min(0.5, w * 0.18), hex);
}

/** The carving of one gable end, over the edging gableTrim.ts drew. `prof` is the gable's outline (x across, y up from the eaves). */
export function carveGable(s: RoofSink, g: CarvingInput): void {
  const { shape, prof, f, e, hex, kind } = g;
  const top = Math.max(...prof.map(p => p[1])), half = Math.max(...prof.map(p => Math.abs(p[0])));
  if (half < 1.5 || (shape !== 'cornice' && top < 1.2)) return;
  if (shape === 'cornice') { if (kind === 'crest') crestFront(s, g, half, top + 0.05); return; }
  if (shape !== 'neck' && shape !== 'bell' && shape !== 'raisedNeck') return;
  const rich = kind === 'rich', dark = g.dark ?? '#2c3338';
  if (shape !== 'raisedNeck') {
    // The scroll piece: a white band under the shoulder, deep at the foot and slender where it meets the neck.
    const left = prof.filter(p => p[0] < 0), neck = shape === 'neck' ? left.length - 1 : left.findIndex(p => p[1] > top * 0.72);
    const upper = left.slice(1, neck < 2 ? 3 : neck), n = upper.length;
    if (n >= 2) for (const k of [-1, 1]) {
      const up = upper.map(([x, y]): V2 => [k * -x, y]);
      band(s, f, e, up, up.map(([x, y], i): V2 => { const t = i / (n - 1), d = 0.5 - 0.28 * t; return [x - k * 0.12 * t, Math.max(0.02, y - d)]; }), 0.08, hex);
    }
    const r = Math.min(0.42, half * 0.15);
    for (const k of [-1, 1]) {
      scroll(s, f, e, k * (half - r - 0.05), r + 0.03, r, hex);
      if (rich) vase(s, f, e, k * (half - r - 0.02), 2 * r - 0.02, Math.min(0.8, r * 2), hex);
    }
    const w = shape === 'neck' ? half * 0.42 : Math.max(0.5, halfAt(prof, top - 0.35));
    const capTop = cap(s, f, e, w, top - (shape === 'neck' ? 0 : 0.35), hex);
    if (rich) shell(s, f, e, 0, capTop - 0.05, Math.min(0.55, w * 0.55), hex);
  } else if (rich) shell(s, f, e, 0, top - 0.12, Math.min(0.5, half * 0.2), hex);
  atticLight(s, f, e, prof, top, hex, dark);
}
