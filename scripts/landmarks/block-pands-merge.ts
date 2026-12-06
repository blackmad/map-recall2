import {roofHeightAt} from './nearbar-kit';

/**
 * Merge the 3DBAG LoD2.2 shells of many BAG panden into one shell for a whole-block landmark (lane blocks-west-20261206:
 * the Amsterdamse School rows on the Hoofdweg, 38-50 panden each). Pure; block-pands-prepare.ts does the I/O.
 *
 * Earlier multi-pand models (burgerziekenhuis, pentagon) merged two panden and kept each surface on its own pand's 3DBAG
 * ground. A row of fifty houses cannot: the 3DBAG `b3_h_maaiveld` of neighbouring panden on the flat Hoofdweg differs by up
 * to 0.6 m, so per-pand heights would step every eaves line and cornice by that much. Here every pand's roofs and wall tops
 * keep their NAP height over one common datum (the median ground), and every wall foot (y < 5 cm over its own ground) is
 * set to the datum, so no pand floats or sinks.
 *
 * Party walls: a wall lying on another member's outline (every vertex within `partyTol` of it) is inside the block up to
 * that neighbour's roof. It is dropped when the neighbour's roof (sampled 0.5 m across at three points) reaches its top;
 * otherwise only the part above the neighbour's lowest sampled roof is kept, so the step between a 13 m house and the 19 m
 * corner block stays closed.
 */
export type Surf = {type: string; rings: number[][][]};
export type PandShell = {bagId: string; anchorRD: number[]; groundNAP: number; nativeRing: number[][]; surfaces: Surf[]};

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Distance from (x, z) to a closed ring's outline. */
export function toRing(ring: number[][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz));
  }
  return best;
}

/** The part of a vertical ring at or above height y (Sutherland-Hodgman against one horizontal plane). */
export function clipRingAbove(ring: number[][], y: number): number[][] {
  const out: number[][] = [];
  for (let k = 0; k < ring.length; k++) {
    const p = ring[k], q = ring[(k + 1) % ring.length], pin = p[1] >= y - 1e-9, qin = q[1] >= y - 1e-9;
    if (pin) out.push(p);
    if (pin !== qin) { const t = (y - p[1]) / (q[1] - p[1]); out.push([r3(p[0] + (q[0] - p[0]) * t), r3(y), r3(p[2] + (q[2] - p[2]) * t)]); }
  }
  return out;
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export type MergedBlock = {anchorRD: number[]; groundNAP: number; nativeRings: number[][][]; surfaces: Surf[]; surfacePand: number[];
  stats: {partyDropped: number; partyClipped: number}};

/**
 * Re-express every pand in one frame (x east, z south, metres from `anchorRD`, default the mean of the pand anchors), heights
 * over the median ground, party walls dropped or clipped. `surfacePand[i]` is the member index each surface came from.
 */
export function mergePandShells(parts: PandShell[], o: {anchorRD?: number[]; partyTol?: number} = {}): MergedBlock {
  const tol = o.partyTol ?? 0.3;
  const anchorRD = o.anchorRD ?? [r3(parts.reduce((s, p) => s + p.anchorRD[0], 0) / parts.length), r3(parts.reduce((s, p) => s + p.anchorRD[1], 0) / parts.length)];
  const ground = median(parts.map(p => p.groundNAP));
  const moved = parts.map(s => {
    const dx = s.anchorRD[0] - anchorRD[0], dz = -(s.anchorRD[1] - anchorRD[1]), lift = s.groundNAP - ground;
    const y = (t: string, v: number) => (t === 'GroundSurface' || (t === 'WallSurface' && v < 0.05) ? 0 : r3(v + lift));
    return {
      ring: s.nativeRing.map(p => [r3(p[0] + dx), r3(p[1] + dz)]),
      surfaces: s.surfaces.map(f => ({type: f.type, rings: f.rings.map(r => r.map(p => [r3(p[0] + dx), y(f.type, p[1]), r3(p[2] + dz)]))})),
    };
  });
  let partyDropped = 0, partyClipped = 0;
  const surfaces: Surf[] = [], surfacePand: number[] = [];
  moved.forEach((m, k) => {
    for (const f of m.surfaces) {
      if (f.type !== 'WallSurface' || f.rings.length !== 1) { surfaces.push(f); surfacePand.push(k); continue; }
      const r = f.rings[0];
      const j = moved.findIndex((n, jj) => jj !== k && r.every(p => toRing(n.ring, p[0], p[2]) < tol));
      if (j < 0) { surfaces.push(f); surfacePand.push(k); continue; }
      // the neighbour's roof just across the wall, at a quarter, half and three quarters of its length
      const ends = [...r].sort((a, b) => a[0] - b[0] || a[2] - b[2]), a = ends[0], c = ends[ends.length - 1];
      const L = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1e-9, nx = -(c[2] - a[2]) / L, nz = (c[0] - a[0]) / L;
      const hs: number[] = [];
      for (const t of [0.25, 0.5, 0.75]) {
        const px = a[0] + (c[0] - a[0]) * t, pz = a[2] + (c[2] - a[2]) * t;
        for (const sd of [-1, 1]) {
          const h = roofHeightAt(moved[j].surfaces, px + sd * nx * 0.5, pz + sd * nz * 0.5);
          if (h !== null) { hs.push(h); break; }
        }
      }
      const hN = hs.length ? Math.min(...hs) : 0, top = Math.max(...r.map(p => p[1]));
      if (top <= hN + 0.1) { partyDropped++; continue; }
      const kept = hN > 0.05 ? clipRingAbove(r, hN) : r;
      if (kept.length < 3) { partyDropped++; continue; }
      if (kept !== r) partyClipped++;
      surfaces.push({type: f.type, rings: [kept]}); surfacePand.push(k);
    }
  });
  return {anchorRD, groundNAP: r3(ground), nativeRings: moved.map(m => m.ring), surfaces, surfacePand, stats: {partyDropped, partyClipped}};
}
