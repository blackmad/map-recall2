/**
 * The industrial kit (lane industrial-kit 2026-11-10): what a building the industrial table names (industrialClass.ts)
 * draws instead of the house grammar. Pure, no DOM; runs in the chunk worker.
 *
 *   tank    a windowless cylinder in painted or bare steel, a darker rim band, a thin handrail ring above the roof edge,
 *           a shallow cone roof and one caged ladder strip on the side facing the street.
 *   silo    a windowless concrete block with a rim band.
 *   shed    profiled metal cladding (the flat-roof surface cell's 2 m seams, laid at `SHED_SEAM_M` along the wall so
 *           they read as the ribs of trapezoidal sheet), a concrete plinth, a coping band, and on the street side
 *           roller doors or raised loading docks, a personnel door and, on some, a short ribbon window. No shopfront,
 *           no facade extras. A hall under `SMALL_HALL_M2` also has windows on every street wall (2026-12-22: 17 of
 *           18 such halls checked against street photos have them, none of the 4 large ones); big halls stay plain.
 *   utility a transformer, gas or pump house in public space: plain brick, a concrete roof slab that stands out over the
 *           walls, a pair of steel doors on the street side and vent slots under the slab.
 *   office  keeps the grammar's windows; only the guessed shopfront goes (meshBuildingFor).
 *
 * Colours are measured from data.amsterdam.nl panoramas of the classified buildings (docs/reports/industrial-kit-
 * 20261110.md): picked per building by hash from the kind's palette. `?industrialKit=0|1` (passed to the chunk
 * worker) decides; without the `industrial` stamp nothing here runs, so every other building is byte-identical.
 */
import { bandHeights, type HallLook } from './hallLook.js';
import type { IndustrialKind } from './industrialClass.js';

/** The kinds the kit draws ('office' keeps the grammar; 'works' is a shed with an office front). */
export type KitKind = Exclude<IndustrialKind, 'office'>;

/** Default for `?industrialKit` (the integrator flips it after the strips). */
export const INDUSTRIAL_KIT_DEFAULT = true;

export function industrialKitEnabled(): boolean {
  const g = globalThis as { __canalRecallIndustrialKit?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallIndustrialKit === 'boolean') return g.__canalRecallIndustrialKit;
  try {
    const v = new URLSearchParams(g.location?.search ?? '').get('industrialKit');
    return v === null ? INDUSTRIAL_KIT_DEFAULT : v !== '0';
  } catch { return INDUSTRIAL_KIT_DEFAULT; }
}

/**
 * Measured palettes (panorama medians of the wall in shade-corrected light, see the report). Tanks: bare aluminium and
 * stainless (Isarweg, Petroleumhaven), white and pale-grey paint. Sheds: blue-grey and anthracite trapezoidal sheet,
 * pale grey and white sandwich panels, a few in green or beige. Silos: concrete.
 */
export const INDUSTRIAL_PALETTES: Record<'tank' | 'silo' | 'shed' | 'greenhouse' | 'utility', readonly string[]> = {
  tank: ['#e2e4e0', '#d4d7d6', '#c6cbcd', '#e2e4e0', '#b9bec0'],
  silo: ['#a9a69e', '#b8b4aa', '#9d9a93'],
  // Weighted by what the strip panoramas show: mostly pale grey and white sandwich panels (Minervahaven 1978
  // #a3a4a0, Hornweg 1991 and Buiksloterham 1968 white/pale grey), some blue-grey trapezoidal sheet (Westpoort 1967
  // warehouse #30495d, Westpoort 2007 hall #445967), one anthracite and one green. 7 of 10 light: the first strips
  // drew 6 of 10 dark and read dour next to the photos (and the 2026-10-16 brighter-palette priority).
  shed: ['#a3a4a0', '#b4b6b3', '#c9cccb', '#d6d7d3', '#dfe0dc', '#bfc3c2', '#aeb3b4', '#3e5665', '#4d6575', '#6d7378', '#6f7f72'],
  /** The frame between the panes: white or bare aluminium. */
  greenhouse: ['#dfe3e0', '#d3d8d6', '#c9cfcd'],
  /** Of the 22 clear photos (2026-12-23): brown and grey-brown brick two in three, then pale concrete, then dark sheet. */
  utility: ['#7a685b', '#6b5a50', '#8a7668', '#75675d', '#83705f', '#6f6259', '#bdb9ae', '#cbc8be', '#5a5e61'],
};
/** Trim: the plinth (concrete), door leaves, dock shelters and glass. */
export const INDUSTRIAL_TRIM = { office: '#e3e3de', plinth: '#8f8c85', door: '#c3c5c4', doorDark: '#5c6266', dock: '#26292b', glass: '#3a4650', personnel: '#7a2e26', rail: '#b8473a', ladder: '#4a4f52' } as const;

/** Rib spacing of the cladding: the surface cell's seam every 2 m of a 4 m cell, laid so one seam falls every this many metres. */
export const SHED_SEAM_M = 0.6;
/** The tank's wall cell (m): a bare-steel tank wall reads as plates, not ribs. */
export const TANK_CELL_M = 5;
/** A greenhouse's glass, clear to whitewashed (growers paint the glass against the sun). */
export const GREENHOUSE_GLASS = ['#93aaa4', '#9fb3ad', '#a9bab8', '#c3cecb', '#d6ddda'] as const;
/** A utility house's steel doors: the network company's green most, blue, anthracite and grey. */
export const UTILITY_DOORS = ['#2f6b3f', '#2f6b3f', '#36604a', '#2f6379', '#43494c', '#7d8588'] as const;
/** The roof slab (m): how deep its edge is and how far it stands out; one door leaf; the slab and the slots under it. */
export const UTILITY = { slabM: 0.26, outM: 0.16, leafM: 0.95, doorM: 2.3, slab: '#c4c1b8', under: '#77746d', slot: '#2f3133' } as const;
/** One roof span (m), the rise of its ridge and the width of a wall pane. */
export const GREENHOUSE_SPAN_M = 6.4, GREENHOUSE_RISE_M = 1.5, GREENHOUSE_PANE_M = 3.2;

function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export const industrialWallHex = (id: string, kind: KitKind): string => {
  const p = INDUSTRIAL_PALETTES[kind === 'works' ? 'shed' : kind];
  return p[Math.floor(hash01(`${id}:industrial-wall`) * p.length)];
};

export const greenhouseGlassHex = (id: string): string => GREENHOUSE_GLASS[Math.floor(hash01(`${id}:greenhouse-glass`) * GREENHOUSE_GLASS.length)];

/** What the mesh builder needs for a kit building (threeBuildingMesh.ts MeshBuilding.industrial). */
/** A hall under this footprint is a workshop or business unit with windows; above it a distribution hall, plain metal. */
export const SMALL_HALL_M2 = 2500;
/** Lowest hall with room for a storey of windows over its roller doors (m). */
export const UPPER_WINDOWS_FROM_M = 5.6;

export interface IndustrialMeshSpec {
  kind: 'tank' | 'silo' | 'shed' | 'greenhouse' | 'utility';
  /** A utility house's door colour. */
  door?: string;
  /** A greenhouse's glass colour. */
  glass?: string;
  /** Metres of wall one texture cell spans along the wall (bare quads; the default bare wall is 5). */
  wallCellM: number;
  /** Shed street fronts: roller doors at grade, or loading docks raised to truck-bed height. */
  doors?: 'roller' | 'dock';
  /** A short ribbon window on the street front. */
  ribbon?: boolean;
  /** A 'works' hall: an office block with ribbon windows at one end of the street front. */
  officeFront?: boolean;
  /** Windows on the street walls: separate wide windows, or one long strip (`SMALL_HALL_M2`). */
  windows?: 'units' | 'strip';
  /** The bands a street photo shows; they take the place of the guessed doors, ribbon, plinth and coping. */
  look?: HallLook;
  /** The trim colours in the building's look (INDUSTRIAL_TRIM through the look's tone). */
  trim: Record<keyof typeof INDUSTRIAL_TRIM, string>;
}

export function industrialMeshSpec(id: string, kind: KitKind, heightM: number, areaM2: number, tone: (hex: string) => string = h => h, brick = false): IndustrialMeshSpec {
  const trim = Object.fromEntries(Object.entries(INDUSTRIAL_TRIM).map(([k, v]) => [k, tone(v)])) as IndustrialMeshSpec['trim'];
  if (kind === 'tank') return { kind, wallCellM: TANK_CELL_M, trim };
  if (kind === 'greenhouse') return { kind, wallCellM: 5, glass: tone(greenhouseGlassHex(id)), trim };
  if (kind === 'utility') return { kind, wallCellM: 5, door: tone(UTILITY_DOORS[Math.floor(hash01(`${id}:utility-door`) * UTILITY_DOORS.length)]), trim };
  if (kind === 'silo') return { kind, wallCellM: 5, trim };
  // Distribution halls (large footprints) have dock doors; smaller workshops roller doors at grade.
  const doors = areaM2 >= 2500 ? (hash01(`${id}:doors`) < 0.75 ? 'dock' : 'roller') : hash01(`${id}:doors`) < 0.2 ? 'dock' : 'roller';
  const small = areaM2 < SMALL_HALL_M2;
  return { kind: 'shed', wallCellM: brick ? 5 : SHED_SEAM_M * 2, doors, ribbon: !small && heightM >= 6 && hash01(`${id}:ribbon`) < 0.3, ...(small ? { windows: hash01(`${id}:windows`) < 0.75 ? 'units' as const : 'strip' as const } : {}), ...(kind === 'works' ? { officeFront: true } : {}), trim };
}

// ---------------------------------------------------------------------------------------------- geometry

type V3 = [number, number, number];
/** A flat-colour triangle as the chunk builder's sign list takes it. */
export type KitTri = { p: V3[]; hex: string; n: V3 };
/** A wall edge in chunk metres, outward normal on the right of travel (threeBuildingMesh.ts ringEdges). */
export type KitEdge = { x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number; hole: boolean };

function face(q: V3[], n: V3, hex: string, out: KitTri[]) {
  const [A, B, C, D] = q;
  const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const flip = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0;
  out.push({ p: flip ? [A, C, B] : [A, B, C], hex, n }, { p: flip ? [A, D, C] : [A, C, D], hex, n });
}

/** A panel on the wall: `a0..a1` along the edge, `z0..z1`, standing `off` metres proud. */
function panel(e: KitEdge, a0: number, a1: number, z0: number, z1: number, off: number, hex: string, out: KitTri[]) {
  const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
  const P = (a: number, z: number): V3 => [e.x0 + ux * a + e.nx * off, e.y0 + uy * a + e.ny * off, z];
  face([P(a0, z0), P(a1, z0), P(a1, z1), P(a0, z1)], [e.nx, e.ny, 0], hex, out);
}

const scaleHex = (hex: string, k: number) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

/**
 * A greenhouse: panes between white bars on every wall, and one glass ridge per span over the lid. A ridge covers only
 * the length its whole span has a building under it, so none hangs over a wall where the outline steps or slants; the
 * lid, in the same glass, closes what is left.
 */
function greenhouseTris(i: KitTriInput, exposed: readonly KitEdge[], out: KitTri[]): void {
  // Seen from the street the walls show the dark inside, the roof the sky.
  const glass = i.spec.glass ?? GREENHOUSE_GLASS[0], pane = scaleHex(glass, 0.68), h = i.top - i.base, foot = i.base + Math.min(0.5, h * 0.15);
  for (const e of exposed) {
    if (e.len < 1) continue;
    const n = Math.max(1, Math.round(e.len / GREENHOUSE_PANE_M)), w = e.len / n, bar = Math.min(0.09, w * 0.1);
    for (let k = 0; k < n; k++) panel(e, k * w + bar, (k + 1) * w - bar, foot, i.top - 0.25, 0.02, pane, out);
  }
  const ring = i.edges, main = ring.filter(e => !e.hole).reduce((a, b) => (b.len > a.len ? b : a));
  const ax = (main.x1 - main.x0) / main.len, ay = (main.y1 - main.y0) / main.len, X = main.x0, Y = main.y0;
  const local = ring.map(e => ({ a0: (e.x0 - X) * ax + (e.y0 - Y) * ay, s0: (e.y0 - Y) * ax - (e.x0 - X) * ay, a1: (e.x1 - X) * ax + (e.y1 - Y) * ay, s1: (e.y1 - Y) * ax - (e.x1 - X) * ay }));
  /** Where the line `s` runs over the building: pairs of positions along the ridge. */
  const over = (s: number): [number, number][] => {
    const cuts = local.filter(l => (l.s0 > s) !== (l.s1 > s)).map(l => l.a0 + ((s - l.s0) / (l.s1 - l.s0)) * (l.a1 - l.a0)).sort((a, b) => a - b);
    return Array.from({ length: cuts.length >> 1 }, (_, k) => [cuts[2 * k], cuts[2 * k + 1]] as [number, number]);
  };
  const both = (p: [number, number][], q: [number, number][]) => p.flatMap(a => q.map(b => [Math.max(a[0], b[0]), Math.min(a[1], b[1])] as [number, number])).filter(([a, b]) => b - a > 1);
  const lo = Math.min(...local.map(l => l.s0)), hi = Math.max(...local.map(l => l.s0)), spans = Math.max(1, Math.round((hi - lo) / GREENHOUSE_SPAN_M)), w = (hi - lo) / spans;
  const rise = Math.min(GREENHOUSE_RISE_M, w * 0.24), P = (a: number, s: number, z: number): V3 => [X + ax * a - ay * s, Y + ay * a + ax * s, z];
  const l = Math.hypot(w / 2, rise), up = w / 2 / l, out2 = rise / l, side: V3 = [-ay * out2, ax * out2, up], back: V3 = [ay * out2, -ax * out2, up];
  for (let k = 0; k < spans; k++) {
    const s0 = lo + k * w, s1 = s0 + w, mid = s0 + w / 2;
    for (const [a, b] of both(both(over(s0 + 0.02), over(mid)), over(s1 - 0.02))) {
      const z = i.top + 0.02, r = z + rise;
      face([P(a, s0, z), P(b, s0, z), P(b, mid, r), P(a, mid, r)], back, glass, out);
      face([P(a, mid, r), P(b, mid, r), P(b, s1, z), P(a, s1, z)], side, glass, out);
      out.push({ p: [P(a, s0, z), P(a, mid, r), P(a, s1, z)], hex: i.wallHex, n: [-ax, -ay, 0] }, { p: [P(b, s0, z), P(b, s1, z), P(b, mid, r)], hex: i.wallHex, n: [ax, ay, 0] });
    }
  }
}

/**
 * A utility house (random ride, 2026-12-23: a blank brick cube on the Mariotteplein). The slab runs round every wall, met
 * at the corners, with a face below so it reads from the saddle. The doors stand off the middle of the longest wall on the
 * street, as on most photos; a wall too short for two leaves takes one.
 */
function utilityTris(i: KitTriInput, exposed: readonly KitEdge[], out: KitTri[]): void {
  const { slabM, outM, leafM, doorM, slab, under, slot } = UTILITY, z0 = i.top - slabM, h = i.top - i.base;
  for (const e of exposed) {
    if (e.len < 0.3) continue;
    const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len, P = (a: number, off: number, z: number): V3 => [e.x0 + ux * a + e.nx * off, e.y0 + uy * a + e.ny * off, z];
    panel(e, -outM, e.len + outM, z0, i.top + 0.03, outM, slab, out);
    face([P(-outM, 0, i.top + 0.03), P(e.len + outM, 0, i.top + 0.03), P(e.len + outM, outM, i.top + 0.03), P(-outM, outM, i.top + 0.03)], [0, 0, 1], slab, out);
    face([P(-outM, 0, z0), P(e.len + outM, 0, z0), P(e.len + outM, outM, z0), P(-outM, outM, z0)], [0, 0, -1], under, out);
  }
  const street = exposed.filter(e => i.street.has(e) && e.len >= leafM + 0.5), pool = street.length ? street : exposed;
  const e = pool.reduce((a, b) => (b.len > a.len ? b : a)), leaves = e.len >= 2 * leafM + 0.6 ? 2 : 1, w = leaves * leafM;
  const door = i.spec.door ?? UTILITY_DOORS[0], dark = scaleHex(door, 0.62), dh = Math.min(doorM, z0 - i.base - 0.3);
  if (e.len < leafM + 0.3 || dh < 1.5) return;
  const spare = e.len - w - 0.5, a = 0.25 + spare * (spare < 0.8 ? 0.5 : hash01(`${i.id}:door-at`) < 0.5 ? 0.22 : 0.78), foot = i.base + 0.08;
  panel(e, a - 0.06, a + w + 0.06, i.base, foot + dh + 0.06, 0.02, dark, out);
  for (let k = 0; k < leaves; k++) {
    const l = a + k * leafM + 0.02, r = a + (k + 1) * leafM - 0.02;
    panel(e, l, r, foot, foot + dh, 0.04, door, out);
    // Louvres in the head and the foot of each leaf: the transformer's cooling air.
    for (const [z, n] of [[foot + dh - 0.55, 4], [foot + 0.2, 3]] as const) for (let s = 0; s < n; s++) panel(e, l + 0.14, r - 0.14, z + s * 0.1, z + s * 0.1 + 0.045, 0.05, dark, out);
  }
  if (h < 2.9) return;
  for (const v of exposed) {
    const n = Math.floor((v.len - 0.6) / 1.1);
    for (let k = 0; k < n; k++) { const m = v.len * (k + 0.5) / n; panel(v, m - 0.22, m + 0.22, z0 - 0.24, z0 - 0.12, 0.02, slot, out); }
  }
}

export interface KitTriInput {
  id: string;
  spec: IndustrialMeshSpec;
  wallHex: string;
  /** Every outer wall edge of the building, and the ones the builder found facing a street (door walls). */
  edges: readonly KitEdge[];
  street: ReadonlySet<KitEdge>;
  /** Edges hidden by a neighbour (party walls): no trim. */
  hidden: (e: KitEdge) => boolean;
  base: number;
  top: number;
}

type Span = readonly [number, number];

/** A framed window of about `PANE_M` wide panes: one frame panel, the glass standing just proud of it. */
const PANE_M = 1.2, FRAME_M = 0.08;
function hallWindow(e: KitEdge, a0: number, a1: number, z0: number, z1: number, frame: string, glass: string, out: KitTri[]) {
  const n = Math.max(1, Math.round((a1 - a0) / PANE_M)), w = (a1 - a0 - FRAME_M) / n;
  panel(e, a0, a1, z0, z1, 0.07, frame, out);
  for (let i = 0; i < n; i++) panel(e, a0 + FRAME_M + i * w, a0 + (i + 1) * w, z0 + FRAME_M, z1 - FRAME_M, 0.1, glass, out);
}

/**
 * The windows of a small hall on one street wall: a row over the doors where the hall is tall enough, else beside the
 * doors at grade. A wall without doors in a tall hall may have both rows. `taken` is what already stands on the wall:
 * `ground` along the foot (doors, dock shelters), `all` over the full height (an office front).
 */
function hallWindows(i: KitTriInput, e: KitEdge, taken: { ground: readonly Span[]; all: readonly Span[]; doorTop: number }, out: KitTri[]) {
  const h = i.top - i.base, frame = hash01(`${i.id}:frame`) < 0.5 ? i.spec.trim.office : i.spec.trim.doorDark, glass = i.spec.trim.glass;
  /** The stretches of wall between what stands on it, each filled with evenly spaced windows (or one strip). */
  const row = (z0: number, z1: number, spans: readonly Span[], strip: boolean) => {
    let from = 0.6;
    for (const [b0, b1] of [...spans].sort((p, q) => p[0] - q[0]).concat([[e.len - 0.3, e.len]])) {
      const room = b0 - 0.3 - from;
      if (room >= 1.1) {
        const n = strip ? 1 : Math.max(1, Math.floor(room / 5)), step = room / n, w = strip ? room : Math.min(room, 2.6, Math.max(1.1, step * 0.7));
        for (let k = 0; k < n; k++) { const c = from + (k + 0.5) * step; hallWindow(e, c - w / 2, c + w / 2, z0, z1, frame, glass, out); }
      }
      from = Math.max(from, b1 + 0.3);
    }
  };
  const sill = Math.max(3.6, taken.doorTop + 0.5), upper = h >= UPPER_WINDOWS_FROM_M && sill + 1.1 <= h - 0.6;
  if (upper) row(i.base + sill, i.base + Math.min(sill + 1.3, h - 0.6), taken.all, i.spec.windows === 'strip');
  if (!upper || (!taken.ground.length && hash01(`${i.id}:lower`) < 0.5)) row(i.base + 1, i.base + Math.min(2.4, h - 0.7), [...taken.ground, ...taken.all], false);
}

/** The kit's extra triangles: bands, doors, docks, ribbon, tank rail, ladder and cone. */
export function industrialTris(i: KitTriInput): KitTri[] {
  const out: KitTri[] = [], t = i.spec.trim, h = i.top - i.base;
  const exposed = i.edges.filter(e => !e.hole && !i.hidden(e));
  if (!exposed.length || h < 2) return out;
  if (i.spec.kind === 'greenhouse') { greenhouseTris(i, exposed, out); return out; }
  if (i.spec.kind === 'utility') { utilityTris(i, exposed, out); return out; }
  if (i.spec.kind === 'tank') {
    const rim = scaleHex(i.wallHex, 0.82), rail = t.rail;
    for (const e of exposed) {
      panel(e, 0, e.len, i.top - Math.min(0.45, h * 0.05), i.top, 0.04, rim, out);
      // The roof gallery's handrail: a thin band a metre above the rim, read as a rail from the street.
      panel(e, 0, e.len, i.top + 0.95, i.top + 1.05, 0.0, rail, out);
    }
    // One caged ladder on the side facing the street (else the first exposed wall).
    const s = exposed.filter(e => i.street.has(e)), lad = (s.length ? s : exposed).reduce((a, b) => (b.len > a.len ? b : a));
    const mid = lad.len / 2;
    panel(lad, mid - 0.35, mid + 0.35, i.base + 2.2, i.top + 1.05, 0.25, t.ladder, out);
    // A shallow cone over the lid: apex at the outline's mean, a tenth of the radius high.
    const pts = exposed.length === i.edges.filter(e => !e.hole).length ? i.edges.filter(e => !e.hole) : exposed;
    const cx = pts.reduce((s, e) => s + e.x0, 0) / pts.length, cy = pts.reduce((s, e) => s + e.y0, 0) / pts.length;
    const r = pts.reduce((s, e) => s + Math.hypot(e.x0 - cx, e.y0 - cy), 0) / pts.length, apex: V3 = [cx, cy, i.top + Math.max(0.3, r * 0.13)];
    const roof = scaleHex(i.wallHex, 0.95);
    for (const e of i.edges.filter(e => !e.hole)) {
      const A: V3 = [e.x0, e.y0, i.top], B: V3 = [e.x1, e.y1, i.top];
      const u = [B[0] - A[0], B[1] - A[1], 0], w = [apex[0] - A[0], apex[1] - A[1], apex[2] - A[2]];
      const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n) || 1, nn: V3 = [n[0] / l, n[1] / l, n[2] / l];
      out.push(nn[2] >= 0 ? { p: [A, B, apex], hex: roof, n: nn } : { p: [A, apex, B], hex: roof, n: [-nn[0], -nn[1], -nn[2]] });
    }
    return out;
  }
  if (i.spec.look) {
    for (const e of exposed) {
      if (e.len < 0.5) continue;
      for (const b of i.spec.look.bands) {
        const z = bandHeights(b, i.base, i.top), off = b.proud ?? 0.05;
        if (!z) continue;
        panel(e, 0, e.len, z[0], z[1], off, b.hex, out);
        if (!b.posts) continue;
        const n = Math.round(e.len / b.posts.every), w = b.posts.width / 2;
        for (let k = 1; k < n; k++) panel(e, e.len * k / n - w, e.len * k / n + w, z[0], z[1], off + 0.04, b.posts.hex, out);
      }
    }
    return out;
  }
  // Silo and shed: a concrete plinth and a coping band on every exposed wall.
  const coping = i.spec.kind === 'silo' ? scaleHex(i.wallHex, 0.85) : scaleHex(i.wallHex, 0.72), plinth = t.plinth;
  for (const e of exposed) {
    if (e.len < 1) continue;
    panel(e, 0, e.len, i.top - 0.5, i.top, 0.05, coping, out);
    if (i.spec.kind === 'shed') panel(e, 0, e.len, i.base, i.base + Math.min(0.6, h * 0.1), 0.03, plinth, out);
  }
  if (i.spec.kind !== 'shed') return out;
  // The street front: the longest street-facing walls (else the longest exposed wall), doors spaced along them.
  const fronts = (exposed.some(e => i.street.has(e)) ? exposed.filter(e => i.street.has(e)) : exposed).filter(e => e.len >= 8).sort((a, b) => b.len - a.len).slice(0, 2);
  const stands = new Map<KitEdge, { ground: Span[]; all: Span[]; doorTop: number }>();
  const door = hash01(`${i.id}:door`) < 0.5 ? t.door : t.doorDark, dock = t.dock;
  fronts.forEach((e, k) => {
    // An office front (a 'works' hall: the office and canteen along the street) takes one end of the main front: a
    // lighter panel block with a ribbon window per storey and a glazed entrance; the doors take the rest.
    let free0 = 0;
    const taken = { ground: [] as Span[], all: [] as Span[], doorTop: 0 };
    stands.set(e, taken);
    if (k === 0 && i.spec.officeFront && h >= 5) {
      const len = Math.max(8, Math.min(40, e.len * 0.4)), storeys = Math.max(1, Math.min(3, Math.floor((h - 0.8) / 3.3)));
      panel(e, 0.2, len, i.base + 0.6, i.base + Math.min(h - 0.6, storeys * 3.3 + 0.6), 0.05, t.office, out);
      for (let s = 0; s < storeys; s++) panel(e, 0.8, len - 0.6, i.base + 1.4 + s * 3.3, i.base + 2.8 + s * 3.3, 0.08, t.glass, out);
      panel(e, len - 3.2, len - 1.0, i.base, i.base + 2.6, 0.09, t.glass, out);
      free0 = len + 1;
      taken.all.push([0, len]);
    }
    // A raised dock needs its shelter under the coping: a low hall gets doors at grade.
    const dock2 = i.spec.doors === 'dock' && h >= 4.6, w = dock2 ? 3.0 : 4.0, over = i.spec.windows && h >= UPPER_WINDOWS_FROM_M;
    // A door under a row of windows leaves the row its height.
    const dh = Math.min(dock2 ? 3.2 : 4.5, h - (dock2 ? 2 : 1.4), over ? Math.max(2.6, h - 2.3 - (dock2 ? 1.1 : 0)) : Infinity), step = dock2 ? 4.5 : 9;
    if (dh < 2.2 || e.len - free0 < 7) return;
    const room = e.len - free0, n = Math.max(1, Math.min(dock2 ? 10 : 5, Math.floor((room - 4) / step)));
    const start = free0 + (room - (n - 1) * step) / 2;
    for (let d = 0; d < n; d++) {
      const c = start + d * step, z0 = i.base + (dock2 ? 1.1 : 0);
      if (dock2) panel(e, c - w / 2 - 0.35, c + w / 2 + 0.35, z0 - 0.1, z0 + dh + 0.4, 0.06, dock, out);
      panel(e, c - w / 2, c + w / 2, z0, z0 + dh, 0.1, door, out);
      taken.ground.push([c - w / 2 - (dock2 ? 0.35 : 0), c + w / 2 + (dock2 ? 0.35 : 0)]);
      taken.doorTop = z0 + dh - i.base;
    }
    if (k === 0) {
      // A personnel door beside the first door.
      const a = start - Math.min(step / 2, 3) - 0.5;
      if (a - 0.5 > free0 && a + 0.5 < e.len - 0.5) {
        panel(e, a - 0.5, a + 0.5, i.base, i.base + 2.2, 0.06, t.personnel, out);
        taken.ground.push([a - 0.5, a + 0.5]);
      }
      if (i.spec.ribbon && !i.spec.officeFront && h >= 6) {
        const r0 = free0 + room * 0.15, r1 = free0 + room * (0.45 + hash01(`${i.id}:ribbon-len`) * 0.3), z = i.base + Math.max(dh + 1.6, h * 0.62);
        if (z + 0.9 < i.top - 0.6) panel(e, r0, r1, z, z + 0.9, 0.04, t.glass, out);
      }
    }
  });
  if (i.spec.windows) {
    const seen = exposed.filter(e => i.street.has(e) && e.len >= 4);
    for (const e of seen.length ? seen : fronts) hallWindows(i, e, stands.get(e) ?? { ground: [], all: [], doorTop: 0 }, out);
  }
  return out;
}
