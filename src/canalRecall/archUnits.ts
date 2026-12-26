// Units inside a brick-arch rail viaduct's bays (David, 2026-12-19, Haarlemmer Houttuinen: "buildings not fitting in
// arches"). Pure, no DOM.
//
// BAG draws De Bogen's shops up to the viaduct's street side, so each was a 3.45 m flat-roofed box standing up to 0.9 m
// in front of the arches with the dark vault over it. Panoramas (recording_2025-07-03_04-36-25_01829) show one glazed
// front filling each arch up to its curve: slim pale frames, double doors in the middle, a low dark plinth, no fascia.
// A listed unit (archUnits.json, from the drawn vaults: scripts/own-ground/build-arch-units.ts) draws that front.
//
// The photographs of eight bays along the whole row (recording_2025-07-03_04-36-25_01788, _01808, _01823, _01834 and
// recording_2025-06-16_03-46-32_02343, David's picture review 2026-12-22) agree on one design, so the measures below are
// the same for all of them: a low, wide arch springing from the pavement (6 m wide, its crown 2.2 m up) in grey-brown
// brick with pale joints, four rings of the same brick on edge round it, a corbel table, the concrete edge beam over it, a gilded figure between every
// two arches, and no name board: the shops letter their glass. The drawn viaduct's higher vault and its piers stand
// behind this face.
import { glyphLayout } from './retailLogos.js';
import { wordColours } from './signFlush.js';
import rows from './archUnits.json' with { type: 'json' };

type V2 = [number, number];
type V3 = [number, number, number];
/** A unit's bay: `a`–`b` the opening's width on the viaduct's face (local metres, left to right from the street); the brick runs on `left`/`right` metres to the next bay (null: a row's end beside a passage). `proudM`: how far BAG's front stood out. */
export interface ArchUnitRow { a: V2; b: V2; left: number | null; right: number | null; proudM: number; /** The shop's name, lettered on the glass over the doors (setInArch, from its POI). */ name?: string; /** The logo layer its letters come from (retailLogos.ts): none, no letters. */ letters?: number; /** The bond's texture layer (bayLook.ts, the plain 1890s brick) for the wall and the arch rings; none: flat colour. */ brick?: number; /** `?archRooms=0` off (archRoom.ts): the shop's room stands behind the glass, so the glass draws as an opening. */ room?: { template: string; word?: string; chain?: string } }
export interface ArchTri { p: V3[]; hex: string; n: V3; layer?: number; uv?: V2[]; accentHex?: string }

/** A unit front this wide (metres) is one bay of the row. */
export const ARCH_UNIT_SPAN_M: readonly [number, number] = [4.5, 8.5];
export const ARCH_UNIT = {
  /** The opening's crown over the ground, the brick's top, the beam's top (the drawn deck's underside) and the bay's foot. */
  crownM: 2.25, brickTopM: 3.6, topM: 5.1, footM: 0.4,
  /** Brick between the bay's side and the opening. */
  jambM: 0.05, endM: 0.35,
  /** Neighbouring bays lap this much: no slit of light between them. */
  lapM: 0.04,
  /** Outward from the viaduct's face: the brick (past the drawn piers and their imposts, which the real wall does not have), the beam over it, the glass. */
  brickOutM: 0.47, beamOutM: 0.56, glassOutM: 0.2, frameM: 0.06,
  /** The unit's own box and a row end's return stand back this far behind the face. */
  backM: 0.6,
  plinthM: 0.32, barAtM: 0.85, barM: 0.08, curveBarM: 0.09, doorHalfM: 0.95,
  /** The name on the side pane: its letter quads' height at most and at least, the clear glass round them. */
  nameM: 0.26, nameMinM: 0.07, namePadM: 0.08,
  ringM: 0.55, corbelM: 0.8, segments: 14,
  /** What one repeat of the bond's texture covers, its course and its brick (facadeCells.ts, the 1890s cell). */
  bondM: [4.4, 3], courseM: 0.075, brickM: 0.21,
  /** The arch is four rings of bricks on edge: the bond's courses run along the curve, drawn a ring thick, its bricks this narrow. */
  rings: 4, edgeBrickM: 0.07,
} as const;
/** From the panoramas above. */
export const ARCH_UNIT_HEX = {
  brick: '#6b6561', ring: '#655d58', ringDark: '#544d49', corbel: '#5d5550', niche: '#4b413c', sill: '#544c48', beam: '#97968f', beamJoint: '#6f6e69', coping: '#ada696',
  plinth: '#34302e', glass: '#36434c', frame: '#e6e8e4', door: '#59626a', name: '#f6f4ea', gold: '#c8922b', goldLight: '#e2b04a', goldDark: '#8f6418',
} as const;

const ROWS = rows as unknown as Record<string, ArchUnitRow>;
export { archRoomsOn } from './archRoomSpots.js';
/** How high an arch shop's room reaches (m over its ground): the arch's crown, the brick hides the corners. */
export const archRoomHead = (r: ArchUnitRow): number => archUnitShape(r).crown;
export const archUnitIds = (): string[] => Object.keys(ROWS);
export const archUnitOf = (id: string): ArchUnitRow | undefined => ROWS[id];

/** A name as one line or, when long, two of about the same length. */
export function nameLines(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean), all = words.join(' ');
  if (all.length <= 14 || words.length < 2) return all ? [all] : [];
  let best = [all], least = Infinity;
  for (let i = 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(l[0].length, l[1].length); if (m < least) { least = m; best = l; } }
  return best;
}

/** The bay's frame: origin `a`, `u` along the wall, `n` to the street, the opening's half width, and its arch: a circle's
 *  segment from the pavement (`radius` round `centre` metres over the ground) to the crown. */
export function archUnitShape(r: ArchUnitRow) {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), u: V2 = [(r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len], n: V2 = [u[1], -u[0]];
  const half = len / 2 - ARCH_UNIT.jambM, crown = ARCH_UNIT.crownM, radius = (half * half + crown * crown) / (2 * crown), centre = crown - radius;
  /** The opening's half width at a height, and its height at a distance from the middle. */
  const chord = (z: number) => Math.min(half, Math.sqrt(Math.max(0, radius * radius - (Math.max(0, z) - centre) ** 2)));
  const headAt = (x: number) => Math.max(0, centre + Math.sqrt(Math.max(0, radius * radius - x * x)));
  return { len, u, n, half, crown, radius, centre, chord, headAt };
}

/** The outline stepped back behind the face (its street corners pulled in), local metres. */
export function archUnitRing(r: ArchUnitRow, ring: readonly V2[]): V2[] {
  const { n } = archUnitShape(r), at = r.a[0] * n[0] + r.a[1] * n[1] - ARCH_UNIT.backM;
  return ring.map(p => { const over = Math.max(0, p[0] * n[0] + p[1] * n[1] - at); return [p[0] - n[0] * over, p[1] - n[1] * over]; });
}

/** The bay's triangles, local metres, z over the unit's ground. */
export function archUnitTris(r: ArchUnitRow): ArchTri[] {
  const A = ARCH_UNIT, H = ARCH_UNIT_HEX, { len, u, n, half, crown, radius, centre, chord, headAt } = archUnitShape(r), c = len / 2, out: ArchTri[] = [];
  // x from the bay's middle, o outward from the viaduct's face, z up.
  const P = (x: number, o: number, z: number): V3 => [r.a[0] + u[0] * (c + x) + n[0] * o, r.a[1] + u[1] * (c + x) + n[1] * o, z];
  const N = (x: number, o: number, z: number): V3 => [u[0] * x + n[0] * o, u[1] * x + n[1] * o, z];
  const poly = (q: V3[], nn: V3, hex: string) => {
    for (let i = 1; i + 1 < q.length; i++) {
      const [a, b, d] = [q[0], q[i], q[i + 1]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(...x) < 1e-6) continue;
      out.push({ p: x[0] * nn[0] + x[1] * nn[1] + x[2] * nn[2] < 0 ? [a, d, b] : [a, b, d], hex, n: nn });
    }
  };
  /** Lays the bond over the triangles since `from`; `at` gives a point's metres along and across the courses. */
  const bond = (from: number, at: (x: number, z: number, o: number) => V2) => {
    if (r.brick === undefined) return;
    for (const t of out.slice(from)) {
      t.layer = r.brick;
      t.uv = t.p.map(q => { const dx = q[0] - r.a[0], dy = q[1] - r.a[1], [e, f] = at(dx * u[0] + dy * u[1] - c, q[2], dx * n[0] + dy * n[1]); return [e / A.bondM[0], f / A.bondM[1]]; });
    }
  };
  // The courses run on from bay to bay.
  const run = (r.a[0] * u[0] + r.a[1] * u[1] + c) % A.bondM[0], level = (x: number, z: number): V2 => [run + x, z];
  const OUT = N(0, 1, 0), DOWN: V3 = [0, 0, -1];
  const face = (x0: number, x1: number, z0: number, z1: number, o: number, hex: string) => poly([P(x0, o, z0), P(x1, o, z0), P(x1, o, z1), P(x0, o, z1)], OUT, hex);
  // The arch grown by `grow`, left to right.
  const sweep = Math.atan2(half, -centre), curve = (grow = 0): V2[] => Array.from({ length: A.segments + 1 }, (_, i) => { const t = sweep * (2 * i / A.segments - 1); return [(radius + grow) * Math.sin(t), centre + (radius + grow) * Math.cos(t)]; });
  const K = curve(), B = A.brickOutM, G = A.glassOutM, F = G + A.frameM, W = A.beamOutM, d = A.doorHalfM, w = A.barM;
  const x0 = -c - (r.left === null ? A.endM : r.left + A.lapM), x1 = c + (r.right === null ? A.endM : r.right + A.lapM), T = A.brickTopM;
  // Brick: beside the opening, the spandrel over the curve, a row end's return.
  face(x0, -half, -A.footM, T, B, H.brick); face(half, x1, -A.footM, T, B, H.brick);
  for (let i = 0; i < A.segments; i++) poly([P(K[i][0], B, K[i][1]), P(K[i + 1][0], B, K[i + 1][1]), P(K[i + 1][0], B, T), P(K[i][0], B, T)], OUT, H.brick);
  for (const [x, open] of [[x0, r.left === null], [x1, r.right === null]] as const) if (open) {
    poly([P(x, -A.backM, -A.footM), P(x, B, -A.footM), P(x, B, T), P(x, -A.backM, T)], N(Math.sign(x), 0, 0), H.brick);
    poly([P(x, -A.backM, T), P(x, W, T), P(x, W, A.topM), P(x, -A.backM, A.topM)], N(Math.sign(x), 0, 0), H.beam);
  }
  bond(0, (x, z, o) => [run + x + B - o, z]);
  // The arch rings, 1 cm out, kept to the bay and over the pavement: the courses stand along the curve.
  const over = (grow: number) => curve(grow).map(([x, z]) => [Math.max(x0, Math.min(x1, x)), Math.max(0, z)] as V2);
  const strip = (p: V2[], q: V2[], o: number, hex: string) => { for (let i = 0; i < A.segments; i++) poly([P(p[i][0], o, p[i][1]), P(p[i + 1][0], o, p[i + 1][1]), P(q[i + 1][0], o, q[i + 1][1]), P(q[i][0], o, q[i][1])], OUT, hex); };
  const ringFrom = out.length, squeeze = A.brickM / A.edgeBrickM * (radius + A.ringM / 2), stretch = A.rings * A.courseM / A.ringM;
  strip(K, over(A.ringM), B + 0.01, H.ring);
  bond(ringFrom, (x, z) => [Math.atan2(x, z - centre) * squeeze, (Math.hypot(x, z - centre) - radius) * stretch]);
  const tableFrom = out.length;
  // The corbel table: a band with stepped pendants, the sill over it, then the concrete beam and its joint.
  const table = T - 0.22, bays = Math.max(1, Math.round((x1 - x0) / A.corbelM)), step = (x1 - x0) / bays;
  face(x0, x1, table, T - 0.1, B + 0.05, H.corbel); face(x0, x1, T - 0.1, T, B + 0.07, H.sill);
  for (let i = 0; i < bays; i++) { const x = x0 + (i + 0.5) * step; poly([P(x - 0.27, B + 0.05, table), P(x, B + 0.05, table - 0.24), P(x + 0.27, B + 0.05, table)], OUT, H.corbel); }
  bond(tableFrom, level);
  poly([P(x0, B, T), P(x1, B, T), P(x1, W, T), P(x0, W, T)], DOWN, H.beamJoint);
  face(x0, x1, T, A.topM, W, H.beam); face(x1 - A.lapM - 0.03, x1 - A.lapM + 0.03, T, A.topM, W + 0.012, H.beamJoint);
  poly([P(x0, 0, A.topM), P(x1, 0, A.topM), P(x1, W, A.topM), P(x0, W, A.topM)], [0, 0, 1], H.coping);
  // The reveal: the curve's return to the glass.
  for (let i = 0; i < A.segments; i++) {
    const m = (K[i][0] + K[i + 1][0]) / 2, z = (K[i][1] + K[i + 1][1]) / 2 - centre, l = Math.hypot(m, z);
    poly([P(K[i][0], G, K[i][1]), P(K[i + 1][0], G, K[i + 1][1]), P(K[i + 1][0], B, K[i + 1][1]), P(K[i][0], B, K[i][1])], N(-m / l, 0, -z / l), H.ringDark);
  }
  // Glass to the curve: a fan from the opening's middle, since the mesh fades thin slivers (threeBuildingMesh.ts `thin`).
  // A shop with its room (retailFront.ts archRoomTris) is seen through the whole opening.
  if (!r.room) for (let i = 0; i < A.segments; i++) poly([P(0, G, 0), P(K[i + 1][0], G, K[i + 1][1]), P(K[i][0], G, K[i][1])], OUT, H.glass);
  // Under the side panes a dark brick plinth and a bench-high bar; the pale frame along the curve and beside the doors.
  for (const s of [-1, 1] as const) {
    const pane = (za: number, zb: number, o: number, hex: string) => poly([P(s * d, o, za), P(s * chord(za), o, za), P(s * chord(zb), o, zb), P(s * d, o, zb)], OUT, hex);
    pane(-A.footM, A.plinthM, F, H.plinth); pane(A.barAtM - 0.06, A.barAtM + 0.06, F, H.door);
    const x = s * (half + d) / 2; face(x - w / 2, x + w / 2, A.plinthM, A.barAtM, F + 0.002, H.door);
    face(s * d - w / 2, s * d + w / 2, 0, headAt(d + w / 2), F + 0.004, H.frame);
  }
  const I = curve(-A.curveBarM).map(([x, z]) => [x, Math.max(0, z)] as V2);
  for (let i = 0; i < A.segments; i++) poly([P(I[i][0], F, I[i][1]), P(I[i + 1][0], F, I[i + 1][1]), P(K[i + 1][0], F, K[i + 1][1]), P(K[i][0], F, K[i][1])], OUT, H.frame);
  // The double doors: kick plates, the stiles and the head in the doors' grey.
  face(-d, d, -A.footM, 0.04, F, H.plinth); face(-d, d, 0.04, 0.3, F - 0.01, H.door);
  face(-0.1, 0.1, 0.3, crown - A.curveBarM, F + 0.002, H.door);
  for (const s of [-1, 1]) face(s * (d - 0.1) - 0.06, s * (d - 0.1) + 0.06, 0.3, headAt(d) - A.curveBarM, F + 0.002, H.door);
  // The name, small on the right-hand pane over its bar.
  const lines = r.name && r.letters !== undefined ? nameLines(r.name).map(l => glyphLayout(l)).filter(l => l.quads.length) : [], from = d + w / 2 + A.namePadM, z0 = A.barAtM + 0.06 + A.namePadM;
  let h = lines.length ? A.nameM : 0;
  // The letters' size and the arch's width at their top settle in a few rounds.
  for (let k = 0; k < 12 && h; k++) h = Math.min(h, (chord(z0 + lines.length * h) - A.curveBarM - A.namePadM - from) / Math.max(...lines.map(l => l.width)));
  if (h >= A.nameMinM) {
    const ink = wordColours(H.name, H.glass), z1 = z0 + lines.length * h;
    lines.forEach((l, k) => {
      const foot = z1 - (k + 1) * h;
      for (const q of l.quads) {
        const [m0, m1] = q.z ?? [0, 1], a0 = from + q.a0 * h, a1 = from + q.a1 * h, y0 = foot + m0 * h, y1 = foot + m1 * h, o = F + (q.z ? 0.007 : 0.004), [u0, v0, u1, v1] = q.rect;
        const at: V3[] = [P(a0, o, y0), P(a1, o, y0), P(a1, o, y1), P(a0, o, y1)], uv: V2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], first = out.length;
        poly(at, OUT, ink.hex);
        for (const t of out.slice(first)) { t.layer = r.letters! + q.page; t.accentHex = ink.accentHex; t.uv = t.p.map(p => uv[at.indexOf(p)]); }
      }
    });
  }
  // The gilded figure between this arch and the next, about 0.8 m tall: turned rings stacked on a leaning spine. Every
  // other one sits in a niche, the rest on the wall; no two next to each other are alike (the real ones all differ).
  if (r.right !== null && r.right > 0.3) {
    const x = c + r.right, v = Math.abs(Math.round(r.a[0] * 0.7)) % 4, z = 2.5, tall = [0.78, 0.66, 0.84, 0.72][v], lean = [-0.1, 0.05, 0.12, -0.04][v];
    if (v % 2) poly([P(x - 0.24, B + 0.012, z - 0.06), P(x + 0.24, B + 0.012, z - 0.06), P(x + 0.24, B + 0.012, z + 0.5), P(x + 0.13, B + 0.012, z + 0.72), P(x - 0.13, B + 0.012, z + 0.72), P(x - 0.24, B + 0.012, z + 0.5)], OUT, H.niche);
    /** The body's half width from foot to head. */
    const body = [[0.05, 0.1, 0.055, 0.12, 0.15, 0.06, 0.09, 0], [0.09, 0.05, 0.13, 0.14, 0.05, 0.08, 0.07, 0], [0.04, 0.12, 0.16, 0.1, 0.045, 0.1, 0.08, 0], [0.11, 0.06, 0.09, 0.13, 0.12, 0.05, 0.09, 0]][v];
    const at = (i: number, k: number): V3 => {
      const f = i / (body.length - 1), t = Math.PI * k / 4;
      return P(x + lean * Math.sin(f * Math.PI) * (v % 2 ? 1 : -1) - Math.cos(t) * body[i], B + 0.05 + 0.1 * f + Math.sin(t) * body[i], z + tall * f);
    };
    for (let i = 0; i + 1 < body.length; i++) for (let k = 0; k < 4; k++) {
      const t = Math.PI * (k + 0.5) / 4, up = (body[i] - body[i + 1]) / (tall / (body.length - 1)), l = Math.hypot(1, up);
      poly([at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], N(-Math.cos(t) / l, Math.sin(t) / l, up / l), up < -0.2 ? H.goldDark : k === 1 ? H.goldLight : H.gold);
    }
  }
  return out;
}
