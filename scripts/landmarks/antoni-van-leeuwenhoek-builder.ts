import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './antoni-van-leeuwenhoek-footprints.json';
import {Acc, flatLetters, type C} from './tier-kit';
import {bar, blockFaces, buildBlocks, coveredBy, faceOf, inBlock, quad, frameOfFace, gridOpenings, rect, roofLevelBlocks, type Block, type Face, type Op, type ShellSurface} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import pc, {type Polygon} from 'polygon-clipping';

/**
 * Antoni van Leeuwenhoek / NKI Cancer Institute (Plesmanlaan 121, Amsterdam Nieuw-West; BAG pand 0363100012149452, 1973).
 * Native east/south metres from the anchor in antoni-van-leeuwenhoek-footprints.json, y above the 3DBAG ground.
 *
 * Massing: one flat-topped block per 3DBAG LoD2.2 roof level (roofLevelBlocks: about thirty plateaus from 5 to 40 m over
 * the 178-vertex plan, its two courtyards kept open), so every wall the campus really has is drawn and none it lacks.
 *
 * Fronts (antoni-van-leeuwenhoek-inventory.json; Gemeente Amsterdam panoramas, CC BY 4.0), each a wall system cut into the
 * blocks with real reveals (block-massing-kit):
 *  - the Plesmanlaan front (w02-179): a cream limestone box floating on dark round columns over a fully glazed recessed
 *    ground storey, one long dark ribbon window, ANTONI VAN LEEUWENHOEK / NEDERLANDS KANKER INSTITUUT and the red
 *    Leeuwenhoek-head logo; its west end a dark ribbed metal box with one square window (w19-269);
 *  - the two ward towers (w06, w07, w10, w12): grey exposed-aggregate spandrel bands and dark window bands with white
 *    mullions on a 1.95 m bay, a blue-edged flat roof over the top floor, a teal stair tube on the end;
 *  - the west wings (w01-269 left, w11, w15, w25): cream stone panels with framed ribbon windows of staggered lengths;
 *  - the research wing on the west front (w01-269 right): a dark curtain wall, storey-high glazing on a 1.5 m grid;
 *  - the north lab volumes (w13, w14, w22): pale green-grey metal panels with a few staggered small windows over a glazed
 *    recessed ground storey; the stone block at the north-east corner (w09) on columns over a glazed ground storey;
 *  - the east wings (w06, w10): exposed-aggregate bands and ribbon windows; the modular two-storey units in front of the
 *    east tower (w07): dark frames with green spandrel panels;
 *  - the low south-east wings (w08, w20, w21): teal-blue clad walls with small strip windows, a dark glazed band on the
 *    east front (w08).
 */
const SURFACES = source.surfaces as ShellSurface[];
type Sys = 'south' | 'southEnd' | 'ward' | 'stone' | 'stoneNorth' | 'aggregate' | 'curtain' | 'green' | 'modular' | 'low' | 'lowGlass' | 'plant';

const area = (r: PlanPoint[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
function bbox(r: PlanPoint[]) {
  const xs = r.map(p => p[0]), zs = r.map(p => p[1]);
  return {x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2};
}

/** The wall system of one face of a block, from where the face stands and how tall its block is. */
function systemOf(bl: Block, f: Face): Sys {
  const {cx, cz} = bbox(bl.ring), mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2;
  { const bb = bbox(bl.ring); if (area(bl.ring) < 30 && Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0) < 8) return 'plant'; }
  if (bl.top <= 10) return f.n[0] > 0.9 && mx > 58 ? 'lowGlass' : 'low';
  if (cz > 58 && cx < -5 && bl.top >= 16) return f.n[0] < -0.9 && mx < -84 ? 'southEnd' : 'south';
  if (bl.top >= 30) return 'ward';
  if (cx < -94 && cz > -8 && cz < 60) return 'curtain';
  if (cx > 8 && cx < 50 && cz < -44) return 'green';
  if (cx > -40 && cx <= 8 && cz < -45) return f.n[0] > 0.7 ? 'stone' : 'stoneNorth';
  if (f.n[0] > 0.9 && mx > 47 && mz > -15 && mz < 25 && bl.top <= 14) return 'modular';
  return cx < -27 ? 'stone' : 'aggregate';
}

/** Storey rows [sill, head] from a ground storey `g` tall, then `s` per storey, the window `sill`..`head` within each, up to `top`. */
function storeyRows(top: number, g: number, s: number, sill: number, head: number): [number, number][] {
  // whole storeys between the ground storey and a 0.5 m parapet, stretched to fill it (the 3DBAG levels are not whole storeys)
  const n = Math.floor((top - 0.5 - g) / s + 0.35), S = n > 0 ? (top - 0.5 - g) / n : s, out: [number, number][] = [];
  for (let k = 0; k < n; k++) { const b = g + k * S; out.push([b + sill, Math.min(b + head, b + S - 0.2)]); }
  return out.filter(([a, c]) => c - a > 0.5);
}
/** A ribbon opening carries its pane width: mullions are drawn as flat quads inside it (cheap), not as separate openings. */
type ROp = Op & {pane?: number; screen?: number};
/**
 * Ribbon windows: each row cut as segments of about `seg` m (so a lower neighbour culls only the segments it covers), each
 * divided into panes of about `pane` m by mullions drawn inside the reveal.
 */
function ribbons(L: number, rows: [number, number][], seg: number, pane: number, depth: number, margin: number, back: C, rev: C, screen = 0): ROp[] {
  return gridOpenings(L, {bay: seg, pier: 0.16, rows, depth, margin, back, rev}).map(o => ({...o, pane, screen}));
}
/** Mullions (and, every few panes, a dark drawn blind) inside the kept ribbon openings: flat quads 8 cm in from the face. */
function mullions(acc: Acc, f: Face, kept: Op[], c: C) {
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
function recessMullions(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) {
    if (o.depth < 2) continue;
    const n = Math.max(1, Math.round((o.t1 - o.t0) / 1.8)), w = (o.t1 - o.t0) / n, o2 = -o.depth + 0.1;
    for (let i = 1; i < n; i++) rect(acc, 'slate', f, o.t0 + i * w - 0.05, o.t0 + i * w + 0.05, o.y0, o.y1, o2);
    for (let i = 0; i < n; i++) rect(acc, 'slate', f, o.t0 + i * w + 0.05, o.t0 + (i + 1) * w - 0.05, o.y0 + 2.6, o.y0 + 2.72, o2);
  }
}
/** Drop openings that overlap any of `keep` (doors win over windows; holedWall refuses overlaps). */
const clear = (ops: Op[], keep: Op[]) => ops.filter(o => !keep.some(k => o.t0 < k.t1 && k.t0 < o.t1 && o.y0 < k.y1 && k.y0 < o.y1));
/** Thin horizontal seams (cladding courses) as flat strips 6 cm proud, every `step` m from `y0` to the block top. */
function seams(acc: Acc, c: C, f: Face, y0: number, top: number, step: number, kept: Op[]) {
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

function design(bl: Block, f: Face, top: number): {wall: C; ops: Op[]; extra?: (acc: Acc, f: Face, kept: Op[]) => void} {
  const sys = systemOf(bl, f), L = f.L;
  const door = (w = 1.8, h = 2.5, back: C = 'dark'): Op[] => L > 12 ? [{t0: L / 2 - w / 2, t1: L / 2 + w / 2, y0: 0.05, y1: h, depth: 0.3, back, rev: 'frame'}] : [];
  switch (sys) {
    case 'plant': return {wall: 'concrete', ops: []};
    case 'south': {
      const ground: Op[] = L > 3 ? [{t0: 0.4, t1: L - 0.4, y0: 0, y1: 5.4, depth: 3.0, back: 'glass', rev: 'stone'}] : [];
      // the long ribbon over 72 % of the Plesmanlaan front (w02-179); on the shorter faces it runs their length (inferred)
      const ribbon = L > 20 && f.n[1] > 0.95 ? gridOpenings(L * 0.72, {bay: 2.6, pier: 0.12, rows: [[8.3, 9.5]], depth: 0.25, back: 'glass', rev: 'dark'}).map(o => ({...o, t0: o.t0 + L * 0.06, t1: o.t1 + L * 0.06}))
        : gridOpenings(L, {bay: 2.6, pier: 0.12, rows: [[8.3, 9.5], [13.3, 14.5]], depth: 0.25, margin: 1.0, back: 'glass', rev: 'dark'});
      return {wall: 'stone', ops: [...ground, ...ribbon], extra: (acc, ff, kept) => {
        // the dark round columns standing in the recess, 7.5 m apart
        recessMullions(acc, ff, kept);
        if (!kept.some(o => o.y0 < 0.1 && o.depth > 2)) return;
        const n = Math.max(1, Math.round((ff.L - 2) / 7.5));
        for (let i = 0; i <= n; i++) post(B, ff, 1 + i * (ff.L - 2) / n, -1.4, 0.45, 0.45, 0, 5.4, 'slate');
      }};
    }
    case 'southEnd': {
      const win: Op[] = [{t0: L * 0.12, t1: L * 0.12 + 1.2, y0: 7.2, y1: 8.6, depth: 0.2, back: 'glass', rev: 'frame'}];
      return {wall: 'dark', ops: win, extra: (acc, ff, kept) => seams(acc, 'slate', ff, 0.6, top, 1.2, kept)};
    }
    case 'ward': {
      const ops = [
        ...gridOpenings(L, {bay: 3.6, pier: 0.4, rows: [[0.3, 3.7]], depth: 0.35, margin: 0.5, back: 'glass', rev: 'frame'}),
        ...ribbons(L, storeyRows(top, 4.2, 3.3, 1.45, 3.2), 11.7, 1.95, 0.25, 0.4, 'dark', 'white', 4),
      ];
      return {wall: 'concrete', ops, extra: (acc, ff, kept) => {
        mullions(acc, ff, kept, 'white');
      }};
    }
    case 'stone': case 'stoneNorth': {
      const wall: C = sys === 'stone' ? 'stone' : 'white';
      const recess = sys === 'stone' && bl.top < 22 && f.n[0] > 0.9 && L > 15;
      const ground: Op[] = recess ? [{t0: L * 0.18, t1: L - 0.5, y0: 0, y1: 3.6, depth: 2.5, back: 'glass', rev: 'slate'}] : gridOpenings(L, {bay: 4.5, pier: 0.5, rows: [[0.4, 3.3]], depth: 0.3, margin: 0.6, back: 'glass', rev: 'frame'});
      const d = door();
      const upper = gridOpenings(L, {bay: 6.2, pier: L < 7 ? 0.8 : 1.7, rows: storeyRows(top, 4.0, 3.6, 1.0, 2.3), depth: 0.3, margin: L < 7 ? 0.5 : 1.2, back: 'glass', rev: 'frame'});
      // stagger the ribbons: every other storey shifted by half a bay (w09-89: lengths and positions differ storey to storey)
      const shift = upper.map(o => { const row = Math.round((o.y0 - 5.0) / 3.6); return row % 2 ? {...o, t0: Math.max(0.6, o.t0 - 1.4), t1: Math.max(0.6, o.t1 - 1.4)} : o; });
      return {wall, ops: [...(recess ? ground : clear(ground, d)), ...(recess ? [] : d), ...shift], extra: recess ? (acc, ff, kept) => {
        recessMullions(acc, ff, kept);
        for (let t = ff.L * 0.18 + 3; t < ff.L - 1; t += 4.5) post(B, ff, t, -1.2, 0.36, 0.36, 0, 3.6, 'slate');
      } : undefined};
    }
    case 'aggregate': {
      const g = gridOpenings(L, {bay: 3.2, pier: 0.3, rows: [[0.5, 3.0]], depth: 0.3, margin: 0.6, back: 'glass', rev: 'white'}), d = door();
      const upper = ribbons(L, storeyRows(top, 3.8, 3.6, 1.15, 2.55), 8.0, 1.6, 0.25, 0.6, 'glass', 'white');
      return {wall: 'concrete', ops: [...clear(g, d), ...d, ...upper], extra: (acc, ff, kept) => mullions(acc, ff, kept, 'white')};
    }
    case 'curtain': {
      const ops = ribbons(L, storeyRows(top, 0, 3.7, 0.15, 3.5), 6.0, 1.5, 0.18, 0.3, 'glass', 'dark');
      return {wall: 'dark', ops, extra: (acc, ff, kept) => {
        mullions(acc, ff, kept, 'dark');
        // the vertical fins standing proud on the segment joints (w01-269 right): 30 cm deep, from storey 2 to the top
        const row = kept.filter(o => Math.abs(o.y0 - 3.85) < 0.01).sort((a, b) => a.t0 - b.t0);
        for (let i = 1; i < row.length; i++) { const t = (row[i - 1].t1 + row[i].t0) / 2; bar(acc, 'dark', ff, t - 0.06, t + 0.06, 3.7, top - 0.3, 0, 0.3); }
      }};
    }
    case 'green': {
      const ground = gridOpenings(L, {bay: 2.6, pier: 0.15, rows: [[0.1, 3.5]], depth: 0.5, margin: 0.5, back: 'glass', rev: 'dark'});
      const small: Op[] = L > 10 ? [[0.62, 7.4], [0.74, 8.4], [0.86, 9.4]].filter(([, y]) => y + 0.8 < top - 0.5).map(([u, y]) => ({t0: L * u, t1: L * u + 1.6, y0: y, y1: y + 0.8, depth: 0.25, back: 'glass' as C, rev: 'dark' as C})) : [];
      return {wall: 'frame', ops: [...ground, ...small], extra: (acc, ff, kept) => seams(acc, 'frame', ff, 4.6, top, 3.2, kept)};
    }
    case 'modular': {
      const rows = storeyRows(top, 0.4, 3.1, 1.25, 2.75), panels = storeyRows(top, 0.4, 3.1, 0.6, 1.2);
      const ops = [
        ...gridOpenings(L, {bay: 2.95, pier: 0.25, rows, depth: 0.15, margin: 0.3, back: 'glass', rev: 'dark'}),
        ...gridOpenings(L, {bay: 2.95, pier: 0.25, rows: panels, depth: 0.08, margin: 0.3, back: 'green', rev: 'dark'}),
      ];
      return {wall: 'dark', ops};
    }
    case 'low': {
      const d = door(1.8, 2.4, 'glass');
      const strips = gridOpenings(L, {bay: 6.0, pier: 4.6, rows: [[1.6, 2.2]], depth: 0.15, margin: 1.0, back: 'glass', rev: 'white'});
      return {wall: 'blue', ops: [...clear(strips, d), ...d], extra: (acc, ff, kept) => seams(acc, 'blue', ff, 1.2, top, 2.6, kept)};
    }
    case 'lowGlass': {
      const ops = gridOpenings(L, {bay: 2.7, pier: 0.14, rows: [[0.15, 2.0], [2.05, 2.9]], depth: 0.2, margin: 0.3, back: 'glass', rev: 'frame'});
      return {wall: 'slate', ops};
    }
  }
}

/**
 * Keep every opening clear of the roof levels of the campus: an edge within a few cm of another block's top would leave a
 * sliver of open wall where that block's roof meets this wall (buildBlocks lifts only openings it finds covered, sampled
 * 5 cm in from their edges). Edges near a level move 0.3 m clear of it; openings left under 0.6 m tall are dropped.
 */
function clearOfLevels(ops: Op[], tops: number[], own: number): Op[] {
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
function neighbourTops(blocks: Block[], bl: Block, f: Face): number[] {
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
function liftClear(blocks: Block[], bl: Block, f: Face, ops: Op[]): Op[] {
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
 * The Plesmanlaan box is one cream volume with one flat top (w02-179), but 3DBAG gives it as two roof levels (17.3 and
 * 18.3 m) whose outlines meet the front at a slight angle to each other, so each culls the other's ground-storey recess.
 * Union them into one block at the higher level.
 */
function mergeSouthBox(blocks: Block[]): Block[] {
  const inBox = (bl: Block) => { const {cx, cz} = bbox(bl.ring); return cz > 58 && cx < -5 && bl.top >= 16 && bl.top < 20; };
  const box = blocks.filter(inBox);
  if (box.length < 2) return blocks;
  const close = (r: PlanPoint[]) => [...r, r[0]].map(p => [p[0], p[1]] as [number, number]);
  const merged = pc.union(...box.map(bl => [close(bl.ring), ...(bl.holes ?? []).map(close)] as Polygon) as [Polygon, ...Polygon[]]);
  const big = merged.map(poly => poly.map(r => r.slice(0, -1) as PlanPoint[])).sort((a, c) => area(c[0]) - area(a[0]))[0];
  const top = Math.max(...box.map(bl => bl.top));
  return [...blocks.filter(bl => !inBox(bl)), {id: 'south-box', ring: big[0], base: 0, top, ...(big.length > 1 ? {holes: big.slice(1)} : {})}];
}
/**
 * 3DBAG splits a parapet or a cantilevered edge into its own roof surface: a strip under 1.2 m wide a level or two above
 * the block behind it. As its own block it stands in front of that block's wall and culls its windows, so it takes the
 * level of its closest neighbour and becomes part of that block.
 */
function mergeSlivers(blocks: Block[]): Block[] {
  return blocks.map(bl => {
    const edges = bl.ring.map((p, i) => faceOf(p, bl.ring[(i + 1) % bl.ring.length]));
    const longest = Math.max(...edges.map(e => e.L));
    if (area(bl.ring) / longest > 1.2 || longest < 4) return bl;
    const tops = new Set<number>();
    for (const e of edges) { const p = e.P(e.L / 2, 0, 0.3); for (const o of blocks) if (o !== bl && inBlock(o, [p[0], p[2]])) tops.add(o.top); }
    if (!tops.size) return bl;
    const top = [...tops].sort((a, c) => Math.abs(a - bl.top) - Math.abs(c - bl.top))[0];
    return {...bl, top};
  });
}
/** A closed post (box) standing in front of or inside a face: t along it, o out of it (negative = into a recess). */
function post(b: BuildingTools, f: Face, t: number, o: number, w: number, d: number, y0: number, y1: number, c: C) {
  const p = f.P(t, y0, o);
  b.box(p[0], y0, p[2], w, y1 - y0, d, c, Math.atan2(f.n[0], f.n[1]));
}
let B: BuildingTools;
/**
 * Is this face a sliver of a lower block standing within 15 cm of a taller block's face that looks the same way and covers
 * it along its length (3DBAG roof outlines of neighbouring levels are sometimes a few cm apart, not shared)? Drawn, the two
 * would z-fight; the taller face is the wall.
 */
function shadowed(bl: Block, f: Face, all: {bl: Block; face: Face}[]) {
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

export function buildAntoniVanLeeuwenhoek(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  B = b;
  const blocks = mergeSouthBox(mergeSlivers(roofLevelBlocks(SURFACES, {snap: 0.35})));
  const all = blocks.flatMap(bl => blockFaces(bl).map(({face}) => ({bl, face})));
  buildBlocks(b, acc, blocks, (bl, f) => {
    if (shadowed(bl, f, all)) return {wall: 'concrete', ops: [], skip: true};
    const d = design(bl, f, bl.top);
    // a deep recess in a block thinner than the recess would open onto the wall of the block behind: keep it shallow
    d.ops = d.ops.map(o => { if (o.depth <= 0.5) return o; const p = f.P((o.t0 + o.t1) / 2, 0, -o.depth - 0.1); return inBlock(bl, [p[0], p[2]]) ? o : {...o, depth: 0.4}; });
    return {...d, ops: liftClear(blocks, bl, f, clearOfLevels(d.ops, neighbourTops(blocks, bl, f), bl.top))};
  }, 'concrete', 'concrete');

  // ---- the Plesmanlaan front: lettering and the red Leeuwenhoek-head logo (w02-179), on the longest south face of the box
  const front = blocks.filter(bl => systemOf(bl, faceOf(bl.ring[0], bl.ring[1])) !== 'plant' && bbox(bl.ring).cz > 80 && bl.top >= 16)
    .flatMap(bl => bl.ring.map((p, i) => faceOf(p, bl.ring[(i + 1) % bl.ring.length])))
    .filter(f => f.n[1] > 0.95 && f.L > 30).sort((a, c) => c.L - a.L)[0];
  if (front) {
    const fr = frameOfFace(front), tAt = (x: number) => (x - front.b[0]) * front.u[0] + 0 * front.u[1];
    const tx = tAt(-31.5);
    flatLetters(acc, fr, 'ANTONI', tx + 1.2, 14.2, 0.06, 0.13, 'slate');
    flatLetters(acc, fr, 'VAN', tx + 2.4, 13.2, 0.06, 0.13, 'slate');
    flatLetters(acc, fr, 'LEEUWENHOEK', tx - 0.6, 12.2, 0.06, 0.13, 'slate');
    flatLetters(acc, fr, 'NEDERLANDS KANKER INSTITUUT', tx + 0.9, 11.25, 0.06, 0.055, 'slate');
    // the logo: a red outline of a long-haired head in profile, about 2.6 x 3.6 m (simplified to its outline strokes)
    const lt = tx + 6.2, ly = 11.6;
    const stroke = (t0: number, y0: number, t1: number, y1: number) => {
      const len = Math.hypot(t1 - t0, y1 - y0), ux = (t1 - t0) / len, uy = (y1 - y0) / len, w = 0.09;
      const P = (t: number, y: number) => front.P(t, y, 0.07);
      acc.tri('red', P(t0 + uy * w, y0 - ux * w), P(t1 + uy * w, y1 - ux * w), P(t1 - uy * w, y1 + ux * w));
      acc.tri('red', P(t0 + uy * w, y0 - ux * w), P(t1 - uy * w, y1 + ux * w), P(t0 - uy * w, y0 + ux * w));
    };
    const head: [number, number][] = [[0, 0], [0.2, 1.4], [-0.2, 2.6], [0.1, 3.5], [1.0, 3.7], [1.7, 3.3], [1.6, 2.7], [2.0, 2.2], [1.7, 1.9], [1.9, 1.5], [1.6, 1.0], [2.4, 0.2]];
    head.slice(1).forEach((p, i) => stroke(lt + head[i][0], ly + head[i][1], lt + p[0], ly + p[1]));
    stroke(lt + 0.9, ly + 2.4, lt + 1.25, ly + 2.4);                  // the eye
  }

  // ---- the ward towers: teal round stair tubes on the ends of the east tower (w06-89, w10-89)
  const east = blocks.filter(bl => bl.top >= 33 && bbox(bl.ring).cx > 0).sort((a, c) => area(c.ring) - area(a.ring))[0];
  if (east) {
    const {x1, z0, z1} = bbox(east.ring), top = east.top + 0.8;
    for (const z of [z0 + 1.6, z1 - 1.6]) b.add(new T.CylinderGeometry(1.1, 1.1, top - 12.2, 12, 1, false), 'blue', x1 + 0.9, (top + 12.2) / 2, z);
  }

  // ---- the blue-edged flat roof slab overhanging the top floor of both ward towers (w06-89, w12-271): a closed slab 0.8 m
  // out all round, its top 12 cm under the roof so the roof reads from above and the blue edge from the street
  for (const bl of blocks.filter(x => x.top >= 36 && area(x.ring) > 100)) {
    const {x0, x1, z0, z1} = bbox(bl.ring);
    b.box((x0 + x1) / 2, bl.top - 0.6, (z0 + z1) / 2, x1 - x0 + 1.6, 0.48, z1 - z0 + 1.6, 'blue');
  }

  // ---- the teal pergola frame along the low south-east wings (w20-179, w21-179): posts and a top rail 7.2 m up
  for (const [x0, x1, z] of [[7.2, 22.8, 106.2], [39.6, 55.2, 105.9]] as [number, number, number][]) {
    for (let i = 0; i <= 3; i++) b.box(x0 + (x1 - x0) * i / 3, 0, z, 0.24, 7.2, 0.24, 'blue');
    b.box((x0 + x1) / 2, 7.2, z, x1 - x0 + 0.24, 0.25, 0.24, 'blue');
  }
  acc.flush();
}
