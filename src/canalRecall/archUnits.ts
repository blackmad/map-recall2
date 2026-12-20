// Units inside a brick-arch rail viaduct's bays (David, 2026-12-19, Haarlemmer Houttuinen: "buildings not fitting in
// arches"). Pure, no DOM.
//
// BAG draws De Bogen's shops up to the viaduct's street side, so each was a 3.45 m flat-roofed box standing up to 0.9 m
// in front of the arches with the dark vault over it. Panoramas (recording_2025-07-03_04-36-25_01829) show one glazed
// front filling each arch up to its curve: slim pale frames, double doors in the middle, a low dark plinth, no fascia.
// A listed unit (archUnits.json, from the drawn vaults: scripts/own-ground/build-arch-units.ts) draws that: a brick bay
// on the viaduct's face with the vault's own rise (railBridge.ts archRise), glazed inside; its box steps back behind it.
import { glyphLayout } from './retailLogos.js';
import { wordColours } from './signFlush.js';
import { archRise } from './ownGround/railBridge.js';
import rows from './archUnits.json' with { type: 'json' };

type V2 = [number, number];
type V3 = [number, number, number];
/** A unit's bay: `a`–`b` the opening's width on the viaduct's face (local metres, left to right from the street); the brick runs on `left`/`right` metres to the next bay (null: a row's end beside a passage). `proudM`: how far BAG's front stood out. */
export interface ArchUnitRow { a: V2; b: V2; left: number | null; right: number | null; proudM: number; /** The shop's name, lettered on the glass over the doors (setInArch, from its POI). */ name?: string; /** The logo layer its letters come from (retailLogos.ts): none, no letters. */ letters?: number; /** `?archRooms=0` off (archRoom.ts): the shop's room stands behind the glass, so the glass draws as an opening. */ room?: { template: string; word?: string; chain?: string } }
export interface ArchTri { p: V3[]; hex: string; n: V3; layer?: number; uv?: V2[]; accentHex?: string }

/** A unit front this wide (metres) is one bay of the row. */
export const ARCH_UNIT_SPAN_M: readonly [number, number] = [4.5, 8.5];
export const ARCH_UNIT = {
  /** The opening's crown over the ground (the drawn vaults'), the brick's top (past the viaduct's vault where the street lies lower) and its foot. */
  crownM: 4.5, topM: 5.1, footM: 0.4,
  /** Brick between the bay's side and the opening. */
  jambM: 0.3, endM: 0.35,
  /** Neighbouring bays lap this much: no slit of light between them. */
  lapM: 0.04,
  /** Outward from the viaduct's face: the brick and the glass (the piers stand 0.4 m out, so nothing is proud of them). */
  brickOutM: 0.2, glassOutM: 0.05, frameM: 0.06,
  /** The unit's own box and a row end's return stand back this far behind the face. */
  backM: 0.6,
  plinthM: 0.35, transomM: 2.35, barM: 0.08, curveBarM: 0.1, doorHalfM: 0.95, /** The name: its letter quads' height at most (the caps are 0.725 of it), the clear glass round them, the least height still worth drawing. */ nameM: 0.5, namePadM: 0.06, nameMinM: 0.24, ringM: 0.3, segments: 16,
} as const;
/** Brick and trim as the viaduct's own (RAIL_BRIDGE_COLOURS.brick and archTrim), the rest from the panorama. */
export const ARCH_UNIT_HEX = { brick: '#64362b', ring: '#764639', coping: '#ada696', plinth: '#34302e', glass: '#36434c', frame: '#d5d8d4', kick: '#5b6468', name: '#f6f4ea' } as const;

const ROWS = rows as unknown as Record<string, ArchUnitRow>;
export { archRoomsOn } from './archRoomSpots.js';
/** How high an arch shop's room reaches (m over its ground): the transom, or the springing on a low arch. */
export const archRoomHead = (r: ArchUnitRow): number => { const { spring, rise } = archUnitShape(r); return Math.min(ARCH_UNIT.transomM, spring + rise - 0.3); };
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

/** The bay's frame: origin `a`, `u` along the wall, `n` to the street, the opening's half width, springing and rise. */
export function archUnitShape(r: ArchUnitRow) {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), u: V2 = [(r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len], n: V2 = [u[1], -u[0]];
  const half = len / 2 - ARCH_UNIT.jambM, crown = ARCH_UNIT.crownM, rise = archRise(2 * half, crown, 0);
  return { len, u, n, half, crown, rise, spring: crown - rise };
}

/** The outline stepped back behind the face (its street corners pulled in), local metres. */
export function archUnitRing(r: ArchUnitRow, ring: readonly V2[]): V2[] {
  const { n } = archUnitShape(r), at = r.a[0] * n[0] + r.a[1] * n[1] - ARCH_UNIT.backM;
  return ring.map(p => { const over = Math.max(0, p[0] * n[0] + p[1] * n[1] - at); return [p[0] - n[0] * over, p[1] - n[1] * over]; });
}

/** The bay's triangles, local metres, z over the unit's ground. */
export function archUnitTris(r: ArchUnitRow): ArchTri[] {
  const A = ARCH_UNIT, H = ARCH_UNIT_HEX, { len, u, n, half, rise, spring } = archUnitShape(r), c = len / 2, out: ArchTri[] = [];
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
  const face = (x0: number, x1: number, z0: number, z1: number, o: number, hex: string) => poly([P(x0, o, z0), P(x1, o, z0), P(x1, o, z1), P(x0, o, z1)], N(0, 1, 0), hex);
  // The curve over the springing, left to right, and the height of the opening at x.
  const curve = (grow = 0): V2[] => Array.from({ length: A.segments + 1 }, (_, i) => { const t = Math.PI * (1 - i / A.segments); return [(half + grow) * Math.cos(t), spring + (rise + grow) * Math.sin(t)]; });
  const headAt = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
  const K = curve(), B = A.brickOutM, G = A.glassOutM;
  const x0 = -c - (r.left === null ? A.endM : r.left + A.lapM), x1 = c + (r.right === null ? A.endM : r.right + A.lapM);
  // Brick: the jambs, the spandrel over the curve, the coping on its ledge, a row end's return.
  face(x0, -half, -A.footM, A.topM, B, H.brick); face(half, x1, -A.footM, A.topM, B, H.brick);
  for (let i = 0; i < A.segments; i++) poly([P(K[i][0], B, K[i][1]), P(K[i + 1][0], B, K[i + 1][1]), P(K[i + 1][0], B, A.topM), P(K[i][0], B, A.topM)], N(0, 1, 0), H.brick);
  poly([P(x0, 0, A.topM), P(x1, 0, A.topM), P(x1, B, A.topM), P(x0, B, A.topM)], [0, 0, 1], H.coping);
  for (const [x, open] of [[x0, r.left === null], [x1, r.right === null]] as const) if (open) poly([P(x, -A.backM, -A.footM), P(x, B, -A.footM), P(x, B, A.topM), P(x, -A.backM, A.topM)], N(Math.sign(x), 0, 0), H.brick);
  // The arch ring's brick, 1 cm out, cut at the bay's top.
  const R = curve(A.ringM).map(([x, z]) => [Math.max(x0, Math.min(x1, x)), Math.min(A.topM, z)] as V2);
  for (let i = 0; i < A.segments; i++) poly([P(K[i][0], B + 0.01, K[i][1]), P(K[i + 1][0], B + 0.01, K[i + 1][1]), P(R[i + 1][0], B + 0.01, R[i + 1][1]), P(R[i][0], B + 0.01, R[i][1])], N(0, 1, 0), H.ring);
  // The reveal: the jambs' and the curve's returns to the glass.
  for (const s of [-1, 1] as const) poly([P(s * half, G, -A.footM), P(s * half, B, -A.footM), P(s * half, B, spring), P(s * half, G, spring)], N(-s, 0, 0), H.brick);
  for (let i = 0; i < A.segments; i++) { const m = (K[i][0] + K[i + 1][0]) / 2, z = (K[i][1] + K[i + 1][1]) / 2 - spring, l = Math.hypot(m, z) || 1; poly([P(K[i][0], G, K[i][1]), P(K[i + 1][0], G, K[i + 1][1]), P(K[i + 1][0], B, K[i + 1][1]), P(K[i][0], B, K[i][1])], N(-m / l, 0, -z / l), H.brick); }
  // Glass to the curve: a fan from the opening's middle, since the mesh fades thin slivers (threeBuildingMesh.ts `thin`).
  const T = A.transomM, xT = half * Math.sqrt(Math.max(0, 1 - ((T - spring) / rise) ** 2));
  // A shop with its room (retailFront.ts archRoomTris) is seen through the opening up to the transom; the lights over it
  // stay dark glass, the name on them.
  if (!r.room) {
    face(-half, half, 0, spring, G, H.glass);
    for (let i = 0; i < A.segments; i++) poly([P(0, G, spring), P(K[i + 1][0], G, K[i + 1][1]), P(K[i][0], G, K[i][1])], N(0, 1, 0), H.glass);
  } else {
    const h = archRoomHead(r), xh = half * Math.sqrt(Math.max(0, 1 - ((h - spring) / rise) ** 2));
    if (h < spring) face(-half, half, h, spring, G, H.glass);
    const top = [[-Math.min(half, xh), Math.max(h, spring)] as V2, ...K.filter(([, z]) => z > h + 1e-3), [Math.min(half, xh), Math.max(h, spring)] as V2];
    for (let i = 0; i + 1 < top.length; i++) poly([P(0, G, Math.max(h, spring)), P(top[i + 1][0], G, top[i + 1][1]), P(top[i][0], G, top[i][1])], N(0, 1, 0), H.glass);
  }
  // Plinth (the doors' is their kick plate), frames: the curve's, the transom, the mullions, the doors' stiles.
  const F = G + A.frameM, d = A.doorHalfM, w = A.barM;
  face(-half, -d, -A.footM, A.plinthM, F, H.plinth); face(d, half, -A.footM, A.plinthM, F, H.plinth); face(-d, d, -A.footM, 0.04, F, H.plinth); face(-d, d, 0.04, 0.28, F - 0.01, H.kick);
  const inner = curve(-A.curveBarM);
  for (let i = 0; i < A.segments; i++) poly([P(inner[i][0], F, inner[i][1]), P(inner[i + 1][0], F, inner[i + 1][1]), P(K[i + 1][0], F, K[i + 1][1]), P(K[i][0], F, K[i][1])], N(0, 1, 0), H.frame);
  for (const s of [-1, 1]) face(Math.min(s * half, s * (half - A.curveBarM)), Math.max(s * half, s * (half - A.curveBarM)), A.plinthM, spring, F, H.frame);
  face(-xT, xT, T - w / 2, T + w / 2, F, H.frame);
  // The name stands on clear glass over the transom: the mullions stop under it and go on over a second bar.
  const lines = r.name && r.letters !== undefined ? nameLines(r.name).map(glyphLayout).filter(l => l.quads.length) : [], z0 = T + w / 2 + A.namePadM;
  const chord = (z: number) => half * Math.sqrt(Math.max(0, 1 - (Math.max(0, z - spring) / rise) ** 2));
  let h = lines.length ? A.nameM : 0;
  // The letters' size and the arch's width at their top settle in a few rounds.
  for (let k = 0; k < 6 && h; k++) h = Math.min(h, 2 * (chord(z0 + lines.length * h + A.namePadM) - A.curveBarM - A.namePadM) / Math.max(...lines.map(l => l.width)));
  if (h < A.nameMinM) h = 0;
  const z1 = z0 + lines.length * h, over = h ? z1 + A.namePadM : T;
  if (h) {
    const ink = wordColours(H.name, H.glass);
    lines.forEach((l, k) => {
      const foot = z1 - (k + 1) * h, left = -l.width * h / 2;
      for (const q of l.quads) {
        const [m0, m1] = q.z ?? [0, 1], x0 = left + q.a0 * h, x1 = left + q.a1 * h, y0 = foot + m0 * h, y1 = foot + m1 * h, o = F + (q.z ? 0.007 : 0.004), [u0, v0, u1, v1] = q.rect;
        const at: V3[] = [P(x0, o, y0), P(x1, o, y0), P(x1, o, y1), P(x0, o, y1)], uv: V2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], first = out.length;
        poly(at, N(0, 1, 0), ink.hex);
        for (const t of out.slice(first)) { t.layer = r.letters; t.accentHex = ink.accentHex; t.uv = t.p.map(p => uv[at.indexOf(p)]); }
      }
    });
    face(-chord(over), chord(over), over, over + w, F, H.frame);
  }
  const side = (half + d) / 2;
  for (const x of [-side, -d, d, side]) {
    const top = headAt(Math.abs(x) + w / 2), foot = Math.abs(x) === d ? 0.04 : A.plinthM;
    if (!h) face(x - w / 2, x + w / 2, foot, top, F + 0.002, H.frame);
    else { face(x - w / 2, x + w / 2, foot, T, F + 0.002, H.frame); if (top > over + w) face(x - w / 2, x + w / 2, over, top, F + 0.002, H.frame); }
  }
  face(-w / 2, w / 2, 0.04, T, F + 0.002, H.frame);
  return out;
}
