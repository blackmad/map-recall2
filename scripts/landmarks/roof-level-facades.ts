import type {BuildingTools} from './cultural-builders';
import {Acc, type C} from './tier-kit';
import {blockFaces, buildBlocks, coveredBy, faceOf, gridOpenings, inBlock, quad, rect, type Block, type Face, type FaceDesign, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Facades on roof-level blocks (lane lowpoly-modern-20261217; first used by the Antoni van Leeuwenhoek campus, then the
 * Stadsloket Nieuw-West and the Wibauthuis).
 *
 * Why: roofLevelBlocks (block-massing-kit) turns a 3DBAG shell into a dozen to a hundred flat blocks. buildBlocks draws them,
 * but with many levels it loses openings and doubles walls: it lifts an opening to the highest block top of *any* block
 * inside the opening's height, a wall a few cm behind a taller block's wall z-fights it, and a strip block standing in front
 * of a wall culls all its windows. These helpers fix that per face, and carry the small facade vocabulary the modern
 * landmarks share (storey rows fitted to a level, ribbon windows with drawn mullions, cladding seams, recess mullions,
 * posts). buildLevelFacades wraps buildBlocks with all of it.
 */

export const area = (r: PlanPoint[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
export function bbox(r: PlanPoint[]) {
  const xs = r.map(p => p[0]), zs = r.map(p => p[1]);
  return {x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2};
}


/** Storey rows [sill, head] from a ground storey `g` tall, then `s` per storey, the window `sill`..`head` within each, up to `top`. */
export function storeyRows(top: number, g: number, s: number, sill: number, head: number): [number, number][] {
  // whole storeys between the ground storey and a 0.5 m parapet, stretched to fill it (the 3DBAG levels are not whole storeys)
  const n = Math.floor((top - 0.5 - g) / s + 0.35), S = n > 0 ? (top - 0.5 - g) / n : s, out: [number, number][] = [];
  for (let k = 0; k < n; k++) { const b = g + k * S; out.push([b + sill, Math.min(b + head, b + S - 0.2)]); }
  return out.filter(([a, c]) => c - a > 0.5);
}
/** A ribbon opening carries its pane width: mullions are drawn as flat quads inside it (cheap), not as separate openings. */
export type ROp = Op & {pane?: number; screen?: number};
/**
 * Ribbon windows: each row cut as segments of about `seg` m (so a lower neighbour culls only the segments it covers), each
 * divided into panes of about `pane` m by mullions drawn inside the reveal.
 */
export function ribbons(L: number, rows: [number, number][], seg: number, pane: number, depth: number, margin: number, back: C, rev: C, screen = 0): ROp[] {
  return gridOpenings(L, {bay: seg, pier: 0.16, rows, depth, margin, back, rev}).map(o => ({...o, pane, screen}));
}
/** Mullions (and, every few panes, a dark drawn blind) inside the kept ribbon openings: flat quads 8 cm in from the face. */
export function mullions(acc: Acc, f: Face, kept: Op[], c: C) {
  let k = 0;
  for (const o of kept as ROp[]) {
    if (!o.pane) continue;
    const n = Math.max(1, Math.round((o.t1 - o.t0) / o.pane)), w = (o.t1 - o.t0) / n;
    for (let i = 1; i < n; i++) { const t = o.t0 + i * w; rect(acc, c, f, t - 0.05, t + 0.05, o.y0, o.y1, -0.08); }
    // a ribbon whose back is the dark drawn blinds (w07-89, w10-89): every few panes one open, glazed
    if (o.screen) for (let i = 0; i < n; i++, k++) if (k % o.screen === 2) rect(acc, 'glass', f, o.t0 + i * w + 0.05, o.t0 + (i + 1) * w - 0.05, o.y0, o.y1, -o.depth + 0.1);
  }
}
/** Mullions and a transom on the glass at the back of a deep ground-storey recess, 10 cm in front of it (1.8 m panes). */
export function recessMullions(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) {
    if (o.depth < 2) continue;
    const n = Math.max(1, Math.round((o.t1 - o.t0) / 1.8)), w = (o.t1 - o.t0) / n, o2 = -o.depth + 0.1;
    for (let i = 1; i < n; i++) rect(acc, 'slate', f, o.t0 + i * w - 0.05, o.t0 + i * w + 0.05, o.y0, o.y1, o2);
    for (let i = 0; i < n; i++) rect(acc, 'slate', f, o.t0 + i * w + 0.05, o.t0 + (i + 1) * w - 0.05, o.y0 + 2.6, o.y0 + 2.72, o2);
  }
}
/** Drop openings that overlap any of `keep` (doors win over windows; holedWall refuses overlaps). */
export const clear = (ops: Op[], keep: Op[]) => ops.filter(o => !keep.some(k => o.t0 < k.t1 && k.t0 < o.t1 && o.y0 < k.y1 && k.y0 < o.y1));
/** Thin horizontal seams (cladding courses) as flat strips 6 cm proud, every `step` m from `y0` to the block top. */
export function seams(acc: Acc, c: C, f: Face, y0: number, top: number, step: number, kept: Op[]) {
  for (let y = y0; y < top - 0.3; y += step) {
    // break the seam round openings it would cross
    const cuts = kept.filter(o => y > o.y0 - 0.05 && y < o.y1 + 0.05).map(o => [o.t0 - 0.02, o.t1 + 0.02]).sort((a, b) => a[0] - b[0]);
    let t = 0.05;
    for (const [a, b] of [...cuts, [f.L - 0.05, f.L]]) {
      // front, top and bottom (the strip sits on the wall; its ends are 6 cm and not drawn)
      if (a - t > 0.3) { rect(acc, c, f, t, a, y, y + 0.05, 0.06); quad(acc, c, f.P(t, y + 0.05, 0.06), f.P(a, y + 0.05, 0.06), f.P(a, y + 0.05, 0), f.P(t, y + 0.05, 0)); quad(acc, c, f.P(t, y, 0), f.P(a, y, 0), f.P(a, y, 0.06), f.P(t, y, 0.06)); }
      t = Math.max(t, b);
    }
  }
}

/**
 * Keep every opening clear of the roof levels of the campus: an edge within a few cm of another block's top would leave a
 * sliver of open wall where that block's roof meets this wall (buildBlocks lifts only openings it finds covered, sampled
 * 5 cm in from their edges). Edges near a level move 0.3 m clear of it; openings left under 0.6 m tall are dropped.
 */
export function clearOfLevels(ops: Op[], tops: number[], own: number): Op[] {
  return ops.map(o => {
    let {y0, y1} = o;
    for (const T of tops) {
      if (Math.abs(T - own) < 0.01) continue;
      if (T > y0 - 0.1 && T < y0 + 0.3) y0 = T + 0.3;
      if (T > y1 - 0.3 && T < y1 + 0.1) y1 = T - 0.3;
    }
    return {...o, y0, y1};
  }).filter(o => o.y1 - o.y0 >= 0.6);
}
/** Tops of the blocks standing just in front of this face (sampled every 2 m along it, 10 cm out). */
export function neighbourTops(blocks: Block[], bl: Block, f: Face): number[] {
  const out = new Set<number>();
  for (let t = 0.1; t < f.L; t += Math.min(2, f.L / 2)) {
    const p = f.P(t, 0, 0.1);
    for (const o of blocks) if (o !== bl && inBlock(o, [p[0], p[2]])) out.add(o.top);
  }
  return [...out];
}
/**
 * buildBlocks lifts an opening whose foot a lower block covers to the highest block top (of any block) inside the opening:
 * on a campus with thirty levels that is often a block far away, and the opening is lost. Lift here first, to the top of
 * the block actually in front of it, so buildBlocks finds it clear.
 */
export function liftClear(blocks: Block[], bl: Block, f: Face, ops: Op[]): Op[] {
  const out = ops.map(o => {
    if (!coveredBy(blocks, bl, f, o)) return o;
    const tops = neighbourTops(blocks, bl, f).filter(T => T > o.y0 && T < o.y1);
    if (!tops.length) return null;
    const lifted = {...o, y0: Math.max(...tops) + 0.3};
    return lifted.y1 - lifted.y0 >= 0.8 && !coveredBy(blocks, bl, f, lifted) ? lifted : null;
  }).filter((o): o is Op => o !== null);
  if (out.length || f.L < 3) return out;
  // nothing left: the face shows only a band over the block in front of it, a plant storey; give it its louvres
  const below = neighbourTops(blocks, bl, f).filter(T => T < bl.top), under = Math.max(0, ...below);
  if (!below.length || bl.top - under < 1.0) return out;
  const louvres = gridOpenings(f.L, {bay: 3.0, pier: 0.4, rows: [[Math.max(under + 0.25, bl.top - 3.25), bl.top - 0.25]], depth: 0.15, margin: 0.3, back: 'dark', rev: 'frame'});
  return louvres.filter(o => !coveredBy(blocks, bl, f, o));
}

/**
 * 3DBAG splits a parapet or a cantilevered edge into its own roof surface: a strip under 1.2 m wide a level or two above
 * the block behind it. As its own block it stands in front of that block's wall and culls its windows, so it takes the
 * level of its closest neighbour and becomes part of that block.
 */
export function mergeSlivers(blocks: Block[], drop = 0): Block[] {
  return blocks.flatMap(bl => {
    const edges = bl.ring.map((p, i) => faceOf(p, bl.ring[(i + 1) % bl.ring.length]));
    const longest = Math.max(...edges.map(e => e.L));
    if (area(bl.ring) / longest > 1.2 || longest < 4) return [bl];
    // `drop`: a sliver thinner than this (area / longest edge, m) is left out: a 30 cm wedge along a wall cannot carry
    // a facade of its own, and its near-parallel faces are skipped as shadowed, which leaves its sides open (HvA L0-0)
    if (area(bl.ring) / longest <= drop) return [];
    const tops = new Set<number>();
    for (const e of edges) { const p = e.P(e.L / 2, 0, 0.3); for (const o of blocks) if (o !== bl && inBlock(o, [p[0], p[2]])) tops.add(o.top); }
    if (!tops.size) return [bl];
    const top = [...tops].sort((a, c) => Math.abs(a - bl.top) - Math.abs(c - bl.top))[0];
    return [{...bl, top}];
  });
}
/** A closed post (box) standing in front of or inside a face: t along it, o out of it (negative = into a recess). */
export function post(b: BuildingTools, f: Face, t: number, o: number, w: number, d: number, y0: number, y1: number, c: C) {
  const p = f.P(t, y0, o);
  b.box(p[0], y0, p[2], w, y1 - y0, d, c, Math.atan2(f.n[0], f.n[1]));
}
/**
 * Is this face a sliver of a lower block standing within 15 cm of a taller block's face that looks the same way and covers
 * it along its length (3DBAG roof outlines of neighbouring levels are sometimes a few cm apart, not shared)? Drawn, the two
 * would z-fight; the taller face is the wall.
 */
export function shadowed(bl: Block, f: Face, all: {bl: Block; face: Face}[]) {
  // covered when same-facing faces of taller blocks within 15 cm of its plane, or of blocks at least as tall standing up to
  // 0.8 m in front of it (a 3DBAG edge strip, mergeSlivers), cover at least 85 % of its length
  const spans: [number, number][] = [];
  for (const {bl: o, face: g} of all) {
    if (o === bl || o.top < bl.top - 0.01 || g.n[0] * f.n[0] + g.n[1] * f.n[1] < 0.995) continue;
    const off = (f.b[0] - g.b[0]) * g.n[0] + (f.b[1] - g.b[1]) * g.n[1];
    if (o.top > bl.top + 0.01 ? Math.abs(off) > 0.15 : off > 0.15 || off < -0.8) continue;
    const t0 = (g.b[0] - f.b[0]) * f.u[0] + (g.b[1] - f.b[1]) * f.u[1], t1 = (g.a[0] - f.b[0]) * f.u[0] + (g.a[1] - f.b[1]) * f.u[1];
    const a = Math.max(0, Math.min(t0, t1)), c = Math.min(f.L, Math.max(t0, t1));
    if (c > a) spans.push([a, c]);
  }
  spans.sort((x, y) => x[0] - y[0]);
  let covered = 0, end = 0;
  for (const [a, c] of spans) { const s0 = Math.max(a, end); if (c > s0) { covered += c - s0; end = c; } }
  return covered >= 0.85 * f.L;
}


/** A deep recess in a block thinner than the recess would open onto the wall of the block behind: keep it 0.4 m deep. */
export function clampRecesses(bl: Block, f: Face, ops: Op[]): Op[] {
  return ops.map(o => { if (o.depth <= 0.5) return o; const p = f.P((o.t0 + o.t1) / 2, 0, -o.depth - 0.1); return inBlock(bl, [p[0], p[2]]) ? o : {...o, depth: 0.4}; });
}
/** buildBlocks over roof-level blocks with shadowed faces skipped and every face's openings cleared of the levels round it. */
export function buildLevelFacades(b: BuildingTools, acc: Acc, blocks: Block[], design: (bl: Block, f: Face) => FaceDesign, roofColour: C, fallback: C) {
  const all = blocks.flatMap(bl => blockFaces(bl).map(({face}) => ({bl, face})));
  return buildBlocks(b, acc, blocks, (bl, f) => {
    if (shadowed(bl, f, all)) return {wall: fallback, ops: [], skip: true};
    const d = design(bl, f);
    const ops = liftClear(blocks, bl, f, clearOfLevels(clampRecesses(bl, f, d.ops), neighbourTops(blocks, bl, f), bl.top));
    return {...d, ops};
  }, roofColour, fallback);
}
