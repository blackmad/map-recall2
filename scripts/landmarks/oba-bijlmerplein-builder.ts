import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-bijlmerplein-footprints.json';
import {Acc} from './tier-kit';
import {bar, buildBlocks, quad, type Block, type Face, type Op} from './block-massing-kit';
import {raisedLettering} from './ornament-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Bijlmerplein / OBA Imagine and the blocks over it (Bijlmerplein 393, BAG 0363100012079410). Facade pass 2026-12-17
 * (lane lowpoly-libs-b): the massing now follows the 3DBAG LoD2.2 roof parts (the 34.1 m slab with its courtyards, the
 * 15.3 m cream block with its courtyard, the 8.6 m wing) on the BAG plinth, and every wall is cut with its openings.
 *
 * What the panoramas show (scripts/landmarks/oba-bijlmerplein-inventory.json):
 *  - a glazed shop plinth all round (OBA Imagine on the NW corner w09-331, Albert Heijn w04-61, Afro Beauty Plaza, Lucky
 *    Kong, Traffic): framed shop windows between dark piers under a fascia band; retail bays, handled by the live-retail plan;
 *  - the slab: a dark-glazed mezzanine band over the shops, five storeys of dark brown brick with a continuous ribbon of
 *    windows cut by grey panels into ~5 m cells in deep reveals, two glazed stair slots (w01-331, w09-331, w14-61), and three
 *    storeys of pale stacked glazed boxes on top, alternately framed out and set back as loggias (w01-331, w14-61);
 *  - the 1990s cream-tiled block over a deep arcade (w03-241, w05-196, w07-151): square windows in yellow frames and
 *    stacks of round yellow balconies;
 *  - the brick wing at 8.6 m with one row of windows.
 *
 * Audit notes: short 3DBAG steps are merged (mergeShort/straighten) so no 30 m blank sliver stands; glass depth steps per
 * cell so no coplanar glass sheet reads as a blank wall; plinth and mezzanine walls are 'slate' because 'dark' and 'white'
 * count as opening material to the openings gate.
 *
 * Frame: native east/south metres (oba-bijlmerplein-footprints.json), y above 3DBAG ground (-2.9 m NAP).
 */
type V = PlanPoint;
const PLINTH = 4.4, MEZZ = 7.4, BRICK_TOP = 22.9, SLAB_TOP = 34.1, CREAM_TOP = 15.3, WING_TOP = 8.6;
const hash = (...k: number[]) => { let h = 2166136261; for (const v of k) { h ^= Math.round(v * 17) & 0xffff; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h >>> 0) % 10007) / 10007; };
const clean = (raw: number[][], tol = 0.35): V[] => {
  const r: V[] = [];
  for (const p of raw) { const q = r[r.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= tol) r.push([p[0], p[1]]); }
  while (r.length > 2 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < tol) r.pop();
  return r;
};
/** Douglas-Peucker on a closed ring (keeps the two farthest-apart vertices). */
const simplify = (r: V[], tol: number): V[] => {
  if (r.length < 4) return r;
  const dp = (pts: V[]): V[] => {
    if (pts.length < 3) return pts;
    const [a, c] = [pts[0], pts.at(-1)!], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-9;
    let best = -1, bi = 0;
    for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((c[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (c[1] - a[1])) / L; if (d > best) { best = d; bi = i; } }
    return best > tol ? [...dp(pts.slice(0, bi + 1)).slice(0, -1), ...dp(pts.slice(bi))] : [a, c];
  };
  let i0 = 0, i1 = 0, far = -1;
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const d = Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]); if (d > far) { far = d; i0 = i; i1 = j; } }
  const A = dp(r.slice(i0, i1 + 1)), B = dp([...r.slice(i1), ...r.slice(0, i0 + 1)]);
  return [...A.slice(0, -1), ...B.slice(0, -1)];
};
/** Drop vertices where the ring turns less than 5 degrees: two faces 3 degrees apart read as one wall plane to the audits. */
const straighten = (r: V[]): V[] => {
  const q = [...r];
  for (let i = 0; i < q.length && q.length > 4;) {
    const a = q[(i + q.length - 1) % q.length], p = q[i], c = q[(i + 1) % q.length];
    const turn = Math.abs(Math.atan2((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]), (p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])));
    if (turn < 5 * Math.PI / 180) q.splice(i, 1); else i++;
  }
  return q;
};
/** Collapse edges shorter than `min` to their midpoints: 3DBAG steps of a metre would stand as blank slivers 30 m tall. */
const mergeShort = (r: V[], min: number): V[] => {
  const q = r.map(p => [p[0], p[1]] as V);
  for (;;) {
    let bi = -1, bl = min;
    for (let i = 0; i < q.length; i++) { const a = q[i], c = q[(i + 1) % q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < bl) { bl = l; bi = i; } }
    if (bi < 0 || q.length <= 4) return straighten(q);
    const a = q[bi], c = q[(bi + 1) % q.length];
    q[bi] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    q.splice((bi + 1) % q.length, 1);
  }
};
/** A free-standing bar (a mullion or rail in a reveal): the kit bar closed at its back too. */
const solidBar = (a: Acc, c: Parameters<typeof bar>[1], f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) => {
  bar(a, c, f, t0, t1, y0, y1, o0, o1);
  quad(a, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
};
const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const roofPart = (height: number, minArea: number) => {
  const s = (source.surfaces as {type: string; rings: number[][][]}[]).find(x => {
    if (x.type !== 'RoofSurface') return false;
    const r = x.rings[0]; let a = 0;
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[2] - q[0] * p[2]; }
    return Math.abs(a) / 2 > minArea && Math.abs(Math.max(...r.map(p => p[1])) - height) < 0.3;
  })!;
  const rings = s.rings.map(r => mergeShort(simplify(clean(r.map(p => [p[0], p[2]])), 0.5), 1.4));
  return {ring: rings[0], holes: rings.slice(1).filter(h => h.length >= 3)};
};

export function buildObaBijlmerplein(_w: number, _d: number, b: BuildingTools) {
  const plinth = simplify(clean(source.nativeRing as number[][]), 0.5);
  const slab = roofPart(34.1, 2000), cream = roofPart(15.35, 1500), wing = roofPart(8.5, 600);
  const blocks: Block[] = [
    {id: 'plinth', ring: plinth, base: 0, top: PLINTH, roof: 'concrete'},
    {id: 'mezz', ring: slab.ring, holes: slab.holes, base: PLINTH, top: MEZZ, roof: false},
    {id: 'brick', ring: slab.ring, holes: slab.holes, base: MEZZ, top: BRICK_TOP, roof: false},
    {id: 'top', ring: slab.ring, holes: slab.holes, base: BRICK_TOP, top: SLAB_TOP, roof: 'slate'},
    {id: 'cream', ring: cream.ring, holes: cream.holes, base: PLINTH, top: CREAM_TOP, roof: 'slate'},
    {id: 'wing', ring: wing.ring, holes: wing.holes, base: PLINTH, top: WING_TOP, roof: 'concrete'},
  ];
  const balconies: {f: Face; t: number}[] = [];
  let seed = 0;
  const acc = new Acc(b);
  buildBlocks(b, acc, blocks, (bl, f, hole) => {
    const d = design(bl, f, hole);
    // keep every opening 0.6 m clear of the face ends: reveals at a re-entrant corner would cut into the next face
    // (on a long face an opening the clip cut below 70% of its width is dropped: a stub reads as a stray window)
    d.ops = d.ops.map(o => ({...o, t0: Math.max(o.t0, 0.6), t1: Math.min(o.t1, f.L - 0.6), w0: o.t1 - o.t0}))
      .filter(o => o.t1 - o.t0 > 0.5 && f.L >= (hole ? 4 : 1.9) && (f.L < 6 || o.t1 - o.t0 >= 0.7 * o.w0)).map(({w0: _w, ...o}) => o);
    return d;
  }, 'slate', 'brick');
  acc.flush();
  function design(bl: Block, f: Face, hole: boolean): {wall: Parameters<BuildingTools['add']>[1]; ops: Op[]; extra?: (a: Acc, ff: Face, kept: Op[]) => void} {
    seed++;
    const ops: Op[] = [];
    const bays = (pitch: number) => { const n = Math.max(1, Math.round(f.L / pitch)); return {n, p: f.L / n}; };
    if (f.L < 1.6) return {wall: bl.id === 'cream' ? 'stone' : bl.id === 'top' ? 'white' : 'brick', ops};
    if (bl.id === 'plinth') {
      // shop windows between dark piers, a fascia band over them (retail bays, handled by the live-retail plan)
      // short returns get door-sized openings: a full shop pane would outweigh the bit of wall that hosts it
      const short = f.L < 12, {n, p} = bays(short ? 3.2 : 5.4);
      for (let i = 0; i < n; i++) if (p > 1.4) {
        const w = short ? Math.min(1.8, p - 1.2) : p - 0.7, t0 = i * p + (p - w) / 2;
        ops.push({t0, t1: t0 + w, y0: 0.08, y1: short ? 2.7 : 3.3, depth: 0.35 + 0.06 * (i % 2), back: 'glass', rev: 'dark'});
      }
      const obaFace = Math.abs(bearing(f) - 331) < 6 && f.L > 18 && f.L < 23;
      return {wall: 'slate', ops, extra: (a, ff, kept) => {
        for (const k of kept) { const m = Math.max(1, Math.round((k.t1 - k.t0) / 2.4)); for (let j = 1; j < m; j++) { const t = k.t0 + j * (k.t1 - k.t0) / m; solidBar(a, 'frame', ff, t - 0.04, t + 0.04, k.y0 + 0.005, k.y1 - 0.005, -k.depth + 0.1, -k.depth + 0.17); } }
        bar(a, 'concrete', ff, 0, ff.L, obaFace ? 3.55 : 3.95, 4.25, 0, 0.12);
        if (obaFace) {
          const L = raisedLettering({text: 'OBA IMAGINE', heightM: 0.5, maxWidthM: 5, depthM: 0.05});
          const p = ff.P(ff.L * 0.55, 3.9, 0.14);
          b.add(L.geometry, 'white', p[0], p[1], p[2], Math.atan2(ff.n[0], ff.n[1]));
        }
      }};
    }
    if (bl.id === 'mezz') {
      // dark mezzanine band: a ribbon of windows divided by slim mullions
      const {n, p} = bays(2.7);
      for (let i = 0; i < n; i++) if (p > 1) ops.push({t0: i * p + 0.12, t1: (i + 1) * p - 0.12, y0: PLINTH + 0.7, y1: MEZZ - 0.55, depth: 0.2, back: 'glass', rev: 'dark'});
      return {wall: 'slate', ops};
    }
    if (bl.id === 'brick' || bl.id === 'wing') {
      // wide windows beside grey panels in deep reveals; a glazed stair slot on long street faces
      const floors = bl.id === 'wing' ? [PLINTH + 0.6] : [0, 1, 2, 3, 4].map(i => MEZZ + i * 3.1);
      const {n, p} = bays(bl.id === 'wing' ? 3.0 : 5.0);
      const slot = !hole && f.L > 40 ? Math.round(n * 0.37) : -1;
      for (const fl of floors) for (let i = 0; i < n; i++) {
        if (p < 1.6) continue;
        if (i === slot) {
          // the stair slot: a pane a storey over a dark spandrel, so it reads as one tall glazed strip
          ops.push({t0: i * p + 0.5, t1: (i + 1) * p - 0.5, y0: fl + 0.75, y1: fl + 2.55, depth: 0.3, back: 'glass', rev: 'dark'});
          ops.push({t0: i * p + 0.5, t1: (i + 1) * p - 0.5, y0: fl + 2.65, y1: Math.min(fl + 3.75, BRICK_TOP - 0.25), depth: 0.3, back: 'slate', rev: 'slate'});
          continue;
        }
        // the ribbon (w01-331, w14-61): each 5 m cell is a grey panel and a pair of windows in one deep dark-framed reveal
        // returns under 3.2 m carry only the grey panel, recessed (a 1 m pane there reads as a stray window on the crescent)
        const w = Math.min(4.5, p - 0.5), t0 = i * p + (p - w) / 2, panelOnly = f.L < 3.2;
        // glass depth steps 3.5 cm by bay parity and storey: a 30 m2 sheet of coplanar glass reads as a blank wall to the audit
        ops.push({t0, t1: t0 + w, y0: fl + 0.95, y1: fl + 2.55, depth: 0.28 + 0.035 * ((i % 2) * 5 + Math.round((fl - MEZZ) / 3.1)), back: panelOnly ? 'slate' : 'glass', rev: panelOnly ? 'slate' : 'dark'});
      }
      return {wall: 'brick', ops, extra: (a, ff, kept) => {
        for (const k of kept) if (k.back === 'glass' && k.y1 - k.y0 < 2) {
          const panel = k.t1 - k.t0 > 3 ? 0.9 : 0;
          if (panel) solidBar(a, 'slate', ff, k.t0 + 0.005, k.t0 + panel, k.y0 + 0.005, k.y1 - 0.005, -k.depth + 0.1, -k.depth + 0.17);
        }
        if (bl.id === 'wing') bar(a, 'concrete', ff, 0, ff.L, WING_TOP - 0.2, WING_TOP, 0, 0.12);
      }};
    }
    if (bl.id === 'top') {
      // pale stacked glass boxes: big glazing, every second or third bay framed out as a box, others set back
      const {n, p} = bays(3.2);
      for (let s = 0; s < 3; s++) for (let i = 0; i < n; i++) if (p > 1.4) {
        const fl = BRICK_TOP + s * 3.73;
        ops.push({t0: i * p + 0.25, t1: (i + 1) * p - 0.25, y0: fl + 0.35, y1: fl + 3.2, depth: (i + s + seed) % 3 === 0 ? 1.1 : 0.3, back: 'glass', rev: 'white'});
      }
      return {wall: 'white', ops, extra: (a, ff, kept) => {
        for (const k of kept) {
          if (k.depth > 0.5) solidBar(a, 'frame', ff, k.t0 + 0.005, k.t1 - 0.005, k.y0 + 1.0, k.y0 + 1.06, -0.5, -0.44); // balustrade rail across the loggia
          if (k.depth < 0.5 && hash(seed, k.t0, k.y0, 9) < 0.35) {
            // a box framed out of the face: a white frame 0.7 m proud round the window
            bar(a, 'white', ff, k.t0 - 0.2, k.t1 + 0.2, k.y1, k.y1 + 0.25, 0, 0.7);
            bar(a, 'white', ff, k.t0 - 0.2, k.t1 + 0.2, k.y0 - 0.25, k.y0, 0, 0.7);
            bar(a, 'white', ff, k.t0 - 0.2, k.t0, k.y0, k.y1, 0, 0.7, {top: false, bottom: false});
            bar(a, 'white', ff, k.t1, k.t1 + 0.2, k.y0, k.y1, 0, 0.7, {top: false, bottom: false});
          }
        }
        bar(a, 'white', ff, 0, ff.L, SLAB_TOP - 0.3, SLAB_TOP, 0, 0.15);
      }};
    }
    // cream block: square windows in yellow frames, three storeys; balcony stacks on the long faces
    const {n, p} = bays(2.6);
    const floors = [0, 1, 2].map(i => PLINTH + 0.3 + i * 3.6);
    const stacks = f.L > 24 ? [Math.round(n * 0.33), Math.round(n * 0.62)] : [];
    for (const fl of floors) for (let i = 0; i < n; i++) if (p > 1.6) {
      const balcony = stacks.includes(i);
      const w = balcony ? Math.min(p - 0.6, 1.8) : Math.min(p - 0.9, 1.5), t0 = i * p + (p - w) / 2;
      ops.push({t0, t1: t0 + w, y0: fl + (balcony ? 0.05 : 0.8), y1: fl + 2.9, depth: 0.2, back: 'glass', rev: 'gold'});
    }
    for (const i of stacks) balconies.push({f, t: (i + 0.5) * p});
    return {wall: 'stone', ops, extra: (a, ff, kept) => {
      bar(a, 'stone', ff, 0, ff.L, CREAM_TOP - 0.3, CREAM_TOP, 0, 0.15);
    }};
  }

  // ---- round yellow balconies (w03-241, w05-196): a half-disc slab and a yellow balustrade drum per storey
  for (const {f, t} of balconies) for (let s = 0; s < 3; s++) {
    const y = PLINTH + 0.3 + s * 3.6, p = f.P(t, y, 0.03), yaw = Math.atan2(f.n[0], f.n[1]);
    b.add(new T.CylinderGeometry(1.5, 1.5, 0.2, 8, 1, false, -Math.PI / 2, Math.PI), 'stone', p[0], y - 0.1 + 0.0, p[2], yaw);
    b.add(new T.CylinderGeometry(1.5, 1.5, 1.0, 8, 1, false, -Math.PI / 2, Math.PI), 'gold', p[0], y + 0.5, p[2], yaw);
  }
}
