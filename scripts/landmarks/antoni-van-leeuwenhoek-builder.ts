import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './antoni-van-leeuwenhoek-footprints.json';
import {Acc, flatLetters, type C} from './tier-kit';
import {bar, faceOf, frameOfFace, gridOpenings, roofLevelBlocks, type Block, type Face, type Op, type ShellSurface} from './block-massing-kit';
import {area, bbox, buildLevelFacades, clear, mergeSlivers, mullions, post, recessMullions, ribbons, seams, storeyRows} from './roof-level-facades';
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
let B: BuildingTools;

export function buildAntoniVanLeeuwenhoek(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  B = b;
  const blocks = mergeSouthBox(mergeSlivers(roofLevelBlocks(SURFACES, {snap: 0.35})));
  buildLevelFacades(b, acc, blocks, (bl, f) => design(bl, f, bl.top), 'concrete', 'concrete');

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
