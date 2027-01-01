// No hole round a street under a raised deck (lane viaduct-soffit-20261219; David on the Westerdokskade, "path still looks
// broken", "even worse here"). levels/underDeckLand.ts cuts the land under a deck into 1 m pieces and drops every piece a
// lower street touches at all, so along each street, quay and water edge there a ragged strip up to 1 m wide was drawn by
// nothing and the sky showed through the ground. Here the pieces only partly covered come back, tucked under the surface
// that reaches them: a corner under it goes SINK_M below it, the rest stays on the relief.
//
// Three more faults of the same place, all where the survey has the deck's polygons and none for the street below:
//   dropCliffs  a street polygon with corners on the deck and corners under it hung between them as a pale spike or bar
//   dropSlots   a deck street's polygon showing on the ground in the slot between two decks (a red path fragment)
//   runOn       a path or road stopped at the deck's edge and went on past it: the panoramas show it running through
import type { MeshArrays } from './drape.js';

/** A land corner under a street lies this far below it, metres. */
export const SINK_M = 0.06;
const G = 2;
/** The surfaces that can hide land under a deck (levels/underDeckLand.ts LOW). Water hides it too but never lowers it: the land's own mask cuts it at the shore. */
const LOW = ['park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'garden', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'tram', 'kerb'] as const;

const key = (x: number, y: number): number => (Math.floor(x / G) + 32768) * 65536 + Math.floor(y / G) + 32768;

/**
 * `whole`: the land before dropCoveredLand; `noted(x, y)`: the land quad there lies under a deck; `isLow`: the surface there
 * is under the deck, not on it. Returns the number of pieces put back.
 */
export function sealUnderDeck(built: Record<string, MeshArrays | undefined>, whole: MeshArrays | undefined, noted: (x: number, y: number) => boolean, isLow: (x: number, y: number, z: number) => boolean): number {
  const land = built.land;
  if (!land || !whole || land === whole) return 0;
  const p = whole.positions, ix = whole.indices, mine: number[] = [], want = new Set<number>();
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    if (!noted((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3)) continue;
    mine.push(t);
    const x1 = Math.max(p[a], p[b], p[c]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]);
    for (let x = Math.floor(Math.min(p[a], p[b], p[c]) / G); x <= Math.floor(x1 / G); x++) for (let y = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / G); y <= Math.floor(y1 / G); y++) want.add(key(x * G, y * G));
  }
  if (!mine.length) return 0;
  const at = new Map<number, number[][]>();
  for (const l of LOW) {
    const m = built[l]; if (!m) continue;
    const q = m.positions, jx = m.indices;
    for (let t = 0; t < jx.length; t += 3) {
      const [a, b, c] = [jx[t] * 3, jx[t + 1] * 3, jx[t + 2] * 3];
      const x0 = Math.min(q[a], q[b], q[c]), x1 = Math.max(q[a], q[b], q[c]), y0 = Math.min(q[a + 1], q[b + 1], q[c + 1]), y1 = Math.max(q[a + 1], q[b + 1], q[c + 1]);
      let tri: number[] | null = null;
      for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) {
        const k = key(x * G, y * G);
        if (!want.has(k)) continue;
        tri ??= isLow((q[a] + q[b] + q[c]) / 3, (q[a + 1] + q[b + 1] + q[c + 1]) / 3, (q[a + 2] + q[b + 2] + q[c + 2]) / 3) ? [q[a], q[a + 1], q[a + 2], q[b], q[b + 1], q[b + 2], q[c], q[c + 1], q[c + 2]] : [];
        if (tri.length) (at.get(k) ?? at.set(k, []).get(k)!).push(tri);
      }
    }
  }
  /** The lowest surface over (x, y), or NaN. */
  const over = (x: number, y: number): number => {
    let z = NaN;
    for (const s of at.get(key(x, y)) ?? []) { const h = triHeight(s, x, y); if (h === h && !(h >= z)) z = h; }
    return z;
  };
  // The noted triangles once more, all of them, in pieces: a triangle no street reaches stays whole.
  const N = 5, base = p.length / 3, pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], skip = new Set<number>(mine), w = whole.colors ? whole.colors.length / base : 0;
  let back = 0;
  for (const t of mine) {
    const v = [ix[t], ix[t + 1], ix[t + 2]], mix = (arr: ArrayLike<number>, n: number, o: number, i: number, j: number) => arr[v[0] * n + o] * (1 - (i + j) / N) + arr[v[1] * n + o] * (i / N) + arr[v[2] * n + o] * (j / N);
    const z = new Map<number, number>(), street = (i: number, j: number) => { const k = i * 64 + j; let h = z.get(k); if (h === undefined) { h = over(mix(p, 3, 0, i, j), mix(p, 3, 1, i, j)); z.set(k, h); } return h; };
    const cells: [number, number][][] = [];
    for (let i = 0; i < N; i++) for (let j = 0; i + j < N; j++) { cells.push([[i, j], [i + 1, j], [i, j + 1]]); if (i + j < N - 1) cells.push([[i + 1, j], [i + 1, j + 1], [i, j + 1]]); }
    const mid = cells.map(c => over(c.reduce((s, q) => s + mix(p, 3, 0, q[0], q[1]), 0) / 3, c.reduce((s, q) => s + mix(p, 3, 1, q[0], q[1]), 0) / 3));
    let any = false;
    for (let i = 0; i <= N && !any; i++) for (let j = 0; i + j <= N; j++) if (street(i, j) === street(i, j)) { any = true; break; }
    if (!any && !mid.some(m => m === m)) { idx.push(v[0], v[1], v[2]); continue; }
    cells.forEach((c, n) => {
      // Wholly hidden pieces stay too: at a low angle the eye passes under a street's lifted edge and has to meet ground.
      if (mid[n] === mid[n] || c.some(([i, j]) => street(i, j) === street(i, j))) back++;
      for (const [i, j] of c) {
        const h = street(i, j), own = mix(p, 3, 2, i, j);
        idx.push(base + pos.length / 3);
        pos.push(mix(p, 3, 0, i, j), mix(p, 3, 1, i, j), h === h ? Math.min(own, h - SINK_M) : own);
        for (let o = 0; o < 2; o++) uv.push(mix(whole.uvs, 2, o, i, j));
        for (let o = 0; o < w; o++) col.push(mix(whole.colors!, w, o, i, j));
      }
    });
  }
  if (!back) return 0;
  const keep: number[] = [];
  for (let t = 0; t < ix.length; t += 3) if (!skip.has(t)) keep.push(ix[t], ix[t + 1], ix[t + 2]);
  for (const i of idx) keep.push(i);
  const join = (a: ArrayLike<number>, b: number[]) => { const r = Array.from(a); for (const n of b) r.push(n); return r; };
  built.land = { ...whole, positions: join(p, pos), indices: keep, uvs: join(whole.uvs, uv), ...(whole.colors ? { colors: join(whole.colors, col) } : {}) };
  return back;
}

type Box = [number, number, number, number];
/** The height of these meshes' triangles at a point of `box` (`pick`: of several, the highest or the lowest), or NaN. */
function heightIn(meshes: readonly (MeshArrays | undefined)[], box: Box, keep: (x: number, y: number, z: number) => boolean, pick: (a: number, b: number) => number): (x: number, y: number) => number {
  const near = new Map<number, number[][]>();
  for (const m of meshes) {
    if (!m) continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]);
      if (x1 < box[0] || x0 > box[2] || y1 < box[1] || y0 > box[3] || !keep((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)) continue;
      const tri = [p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]];
      for (let x = Math.floor(Math.max(x0, box[0]) / G); x <= Math.floor(Math.min(x1, box[2]) / G); x++) for (let y = Math.floor(Math.max(y0, box[1]) / G); y <= Math.floor(Math.min(y1, box[3]) / G); y++) { const k = key(x * G, y * G); (near.get(k) ?? near.set(k, []).get(k)!).push(tri); }
    }
  }
  return (x, y) => {
    let z = NaN;
    for (const s of near.get(key(x, y)) ?? []) { const h = triHeight(s, x, y); if (h === h) z = z === z ? pick(z, h) : h; }
    return z;
  };
}
/** The height of a triangle (x, y, z three times) at a point, NaN outside it. */
function triHeight(s: readonly number[], x: number, y: number): number {
  const d = (s[4] - s[7]) * (s[0] - s[6]) + (s[6] - s[3]) * (s[1] - s[7]);
  if (Math.abs(d) < 1e-9) return NaN;
  const u = ((s[4] - s[7]) * (x - s[6]) + (s[6] - s[3]) * (y - s[7])) / d, v = ((s[7] - s[1]) * (x - s[6]) + (s[0] - s[6]) * (y - s[7])) / d;
  return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? NaN : s[2] * u + s[5] * v + s[8] * (1 - u - v);
}

/** What a dropped cliff leaves of its edge goes with it up to this area (plan), m2; not what lies on the ground, within CRUMB_LIES_M of it,
 * and is flat: steeper than CRUMB_DEG (the survey's own limit for a street, groundSurvey.ts STEEP_DEG) it is the cliff's own foot. */
const CRUMB_M2 = 4;
export const CRUMB_LIES_M = 0.3, CRUMB_DEG = 12;
/** A street triangle rising more than this, metres, and steeper than CLIFF_NZ (its normal's vertical part: 60 degrees) is no street. */
export const CLIFF_M = 1.2, CLIFF_NZ = 0.5;
/** A kerb face no taller than this, metres, up on a deck is that deck's kerb, also where its line runs on down a cliff. */
export const DECK_KERB_M = 0.3;
const STREET = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'tram', 'kerb', 'parking', 'square'] as const;
/** Street triangles hanging between a deck and the ground under it; `noted`: land is drawn there; `ground`: its height. Returns how many went. */
export function dropCliffs(built: Record<string, MeshArrays | undefined>, noted: (x: number, y: number) => boolean, isLow?: (x: number, y: number, z: number) => boolean, ground?: (x: number, y: number) => number): number {
  let gone = 0;
  for (const l of STREET) {
    const m = built[l]; if (!m) continue;
    const p = m.positions, ix = m.indices, n = ix.length / 3, steep = new Uint8Array(n), at = new Map<string, number[]>(), seeds: number[] = [];
    const corner = (i: number) => `${Math.round(p[i * 3] * 100)},${Math.round(p[i * 3 + 1] * 100)},${Math.round(p[i * 3 + 2] * 100)}`;
    for (let t = 0; t < n; t++) {
      const [a, b, c] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3], za = p[a + 2], zb = p[b + 2], zc = p[c + 2];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = zb - za, vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = zc - za;
      const nz = ux * vy - uy * vx, nl = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz);
      if (!(Math.abs(nz) <= CLIFF_NZ * nl)) continue;
      const top = Math.max(za, zb, zc);
      if (l === 'kerb' && isLow && top - Math.min(za, zb, zc) <= DECK_KERB_M && !isLow((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, top)) { steep[t] = 3; continue; }
      steep[t] = 1;
      for (let k = 0; k < 3; k++) { const q = corner(ix[t * 3 + k]); (at.get(q) ?? at.set(q, []).get(q)!).push(t); }
      if (Math.max(za, zb, zc) - Math.min(za, zb, zc) > CLIFF_M && noted((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3)) seeds.push(t);
    }
    // The whole of it: the steep pieces joined to a tall one go too, or the wall is left as a row of teeth.
    for (const t of seeds) steep[t] = 2;
    while (seeds.length) { const t = seeds.pop()!; for (let k = 0; k < 3; k++) for (const o of at.get(corner(ix[t * 3 + k]))!) if (steep[o] === 1) { steep[o] = 2; seeds.push(o); } }
    // And the crumbs: what is left of its edge, joined to nothing else, would float.
    if (steep.includes(2)) {
      const all = new Map<string, number[]>(), seen = new Uint8Array(n), torn = new Set<string>();
      for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const q = corner(ix[t * 3 + k]); if (steep[t] === 2) torn.add(q); else if (steep[t] !== 3) (all.get(q) ?? all.set(q, []).get(q)!).push(t); }
      for (const q of torn) for (const first of all.get(q) ?? []) {
        if (seen[first]) continue;
        const part = [first]; seen[first] = 1; let area = 0;
        for (let i = 0; i < part.length; i++) {
          const t = part[i], [a, b, c] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3];
          area += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
          for (let k = 0; k < 3; k++) for (const o of all.get(corner(ix[t * 3 + k]))!) if (!seen[o]) { seen[o] = 1; part.push(o); }
        }
        // 3 m2 of footway beside a bridge's end lay on the street and went with the cliff behind it (52.350662, 4.766659).
        const flat = (t: number) => { const [a, b, c] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz) < Math.tan(CRUMB_DEG * Math.PI / 180) * Math.abs(ux * vy - uy * vx); };
        const lies = (t: number) => !!ground && flat(t) && [0, 1, 2].every(k => { const q = ix[t * 3 + k] * 3; return Math.abs(p[q + 2] - ground(p[q], p[q + 1])) <= CRUMB_LIES_M; });
        if (area < CRUMB_M2) for (const t of part) if (!lies(t)) steep[t] = 2;
      }
    }
    const keep: number[] = [];
    for (let t = 0; t < n; t++) if (steep[t] === 2) gone++; else keep.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]);
    if (keep.length < ix.length) built[l] = { ...m, indices: keep };
  }
  return gone;
}

/** A piece of street under this area, m2, all of it within SLOT_M of a deck's edge, lies in a slot between two decks. */
export const SLOT_M2 = 12, SLOT_M = 1.2;
/** The decks beside such a slot stand at least this far over it, metres: less is a deck's own end coming down to the street (Jan van Galenstraat, 52.372473, 4.841700). */
export const SLOT_RISE_M = 1;
export function dropSlots(built: Record<string, MeshArrays | undefined>, noted: (x: number, y: number) => boolean, isLow: (x: number, y: number, z: number) => boolean, onDeck: (x: number, y: number, z: number) => boolean): number {
  let gone = 0;
  const beside = (x: number, y: number, z: number) => { let n = 0; for (let k = 0; k < 8; k++) if (onDeck(x + SLOT_M * Math.cos(k * Math.PI / 4), y + SLOT_M * Math.sin(k * Math.PI / 4), z)) n |= 1 << k; return [0, 1, 2, 3].some(k => (n >> k & 1) && (n >> (k + 4) & 1)); };
  for (const l of ['cycle', 'asphalt', 'klinker', 'brick', 'tram'] as const) {
    const m = built[l]; if (!m) continue;
    const p = m.positions, ix = m.indices, id = new Map<string, number>(), up: number[] = [], tris: [number, number][] = [];
    const find = (a: number): number => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], x = (p[a] + p[b] + p[c]) / 3, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      if (!noted(x, y) || !isLow(x, y, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)) continue;
      const v = [a, b, c].map(q => { const k = `${Math.round(p[q] * 50)},${Math.round(p[q + 1] * 50)}`; let n = id.get(k); if (n === undefined) { n = up.length; up.push(n); id.set(k, n); } return find(n); });
      up[v[1]] = v[0]; up[find(v[2])] = find(v[0]);
      tris.push([t, v[0]]);
    }
    const area = new Map<number, number>(), open = new Set<number>();
    for (const [t, n] of tris) {
      const r = find(n), [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
      area.set(r, (area.get(r) ?? 0) + Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2);
      if (area.get(r)! > SLOT_M2 || open.has(r)) open.add(r); else if (!beside((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)) open.add(r);
    }
    const drop = new Set(tris.filter(([, n]) => !open.has(find(n))).map(([t]) => t));
    if (!drop.size) continue;
    gone += drop.size;
    const keep: number[] = []; for (let t = 0; t < ix.length; t += 3) if (!drop.has(t)) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    built[l] = { ...m, indices: keep };
  }
  return gone;
}

/**
 * Streets drawn on under the decks that cut them, in the surface they have before it, each with the panorama that shows it:
 * the Westerdokskade's red cycle path and its road run through under the Haarlemmer Houttuinen's decks to the Korte Prinsengracht.
 */
export const RUN_ON: ReadonlyMap<number, { layer: 'cycle' | 'klinker'; half: number; pano: string }> = new Map([
  [388105845, { layer: 'cycle', half: 2.1, pano: 'b_20241211_1256_Track14_Sphere_00119' }],
  [738234410, { layer: 'klinker', half: 1.8, pano: 'TMX7316010203-002924_pano_0001_000041' }],
  [7376066, { layer: 'klinker', half: 1.8, pano: 'TMX7316010203-002924_pano_0001_000041' }],
]);
/** Over the land it lies on, metres: under the surveyed polygons' own lift, so where they overlap the polygon shows. */
const RUN_LIFT_M = 0.045;
export function runOn(built: Record<string, MeshArrays | undefined>, ways: readonly { id: number; points: readonly (readonly [number, number])[] }[], own: (x: number, y: number) => boolean, noted: (x: number, y: number) => boolean, isLow: (x: number, y: number, z: number) => boolean): number {
  let tiles = 0;
  for (const w of ways) {
    const r = RUN_ON.get(w.id), land = built.land; if (!r || !land) continue;
    const st: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
    let s = 0;
    for (let i = 0; i + 1 < w.points.length; i++) {
      const [ax, ay] = w.points[i], [bx, by] = w.points[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 0.5));
      if (len > 0) for (let k = 0; k < n + (i + 2 === w.points.length ? 1 : 0); k++) st.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n, nx: -(by - ay) / len, ny: (bx - ax) / len, s: s + len * k / n });
      s += len;
    }
    const xs = st.map(q => q.x), ys = st.map(q => q.y), box: Box = [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4];
    const ground = heightIn([land], box, () => true, Math.max), street = heightIn(LOW.map(l => built[l]), box, isLow, Math.min);
    /** A surveyed street covers the point: the strip ends under it. */
    const hid = new Map<[number, number, number], boolean>();
    const A = 6, m = built[r.layer], pos: number[] = [], uv: number[] = [], idx: number[] = [], base = m ? m.positions.length / 3 : 0;
    const row = st.map(q => {
      const at: [number, number, number][] = [];
      for (let k = 0; k <= A; k++) { const o = -r.half + 2 * r.half * k / A, x = q.x + q.nx * o, y = q.y + q.ny * o; const g = ground(x, y) + RUN_LIFT_M, h = street(x, y), q3: [number, number, number] = [x, y, h === h ? Math.min(g, h - SINK_M / 2) : g]; hid.set(q3, h === h); at.push(q3); }
      return at;
    });
    const vid = new Map<string, number>(), vert = (i: number, k: number) => { const n = `${i},${k}`; let v = vid.get(n); if (v === undefined) { v = base + pos.length / 3; pos.push(row[i][k][0], row[i][k][1], row[i][k][2]); uv.push(row[i][k][0], row[i][k][1]); vid.set(n, v); } return v; };
    for (let i = 0; i + 1 < row.length; i++) {
      const mx = (st[i].x + st[i + 1].x) / 2, my = (st[i].y + st[i + 1].y) / 2;
      if (!own(mx, my) || !noted(mx, my)) continue;
      for (let k = 0; k < A; k++) {
        const q4 = [row[i][k], row[i][k + 1], row[i + 1][k], row[i + 1][k + 1]];
        if (!q4.every(q => q[2] === q[2]) || q4.every(q => hid.get(q))) continue;
        const [a, b, c, d] = [vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1)];
        idx.push(a, b, c, a, c, d); tiles++;
      }
    }
    if (!idx.length) continue;
    const white = m?.colors ? new Array(pos.length).fill(1) : null;
    built[r.layer] = m ? { ...m, positions: [...Array.from(m.positions), ...pos], uvs: [...Array.from(m.uvs), ...uv], indices: [...Array.from(m.indices), ...idx], ...(white ? { colors: [...Array.from(m.colors!), ...white] } : {}) } : { positions: pos, uvs: uv, indices: idx };
  }
  return tiles;
}
