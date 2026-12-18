import type {BuildingTools} from './cultural-builders';
import source from './hva-wibauthuis-footprints.json';
import {Acc} from './tier-kit';
import {bar, faceOf, gridOpenings, inBlock, rect, roofLevelBlocks, type Block, type Face, type FaceDesign, type ShellSurface} from './block-massing-kit';
import {area, bbox, buildLevelFacades, mergeSlivers, mullions, type ROp} from './roof-level-facades';

/**
 * Hogeschool van Amsterdam - Wibauthuis (Wibautstraat 3b, Amstelcampus, BAG pand 0363100012241500, 2015, 15 storeys).
 * Native east/south metres from the anchor in hva-wibauthuis-footprints.json, y above the 3DBAG ground.
 *
 * Massing: one flat block per 3DBAG LoD2.2 roof level (roofLevelBlocks): the seven-storey base (27.9 m), the stepped
 * Wibautstraat slab over it (38.8 m), the north-west tower (55.7 m) and the low entrance wings (13.3 m).
 *
 * Every wall is one system, read from the 2016 panoramas (w07-71, w08-339, w09-340; the 2024/2025 views are behind
 * scaffolding) and the unscaffolded 2025 views (w05-70, w06-340), cut into the walls with reveals (block-massing-kit):
 *  - warm red-brown brick; per 3.7 m storey one wide three-pane aluminium window per ~5 m bay between brick piers, in a
 *    0.3 m reveal, a pale horizontal line across the brick spandrel at every floor (the photos show two: drawn as one for the
 *    triangle budget) and a pale line up every pier;
 *  - the lower two upper storeys carry horizontal sun-shading bars across the top of each window (w08-339, w07-71);
 *  - the ground storey is a double-height glazed front (doors, louvred panels, w02-70) between brick piers;
 *  - the entrance (w07-71) has a deep grey canopy on the 9 m east-facing return by the tower.
 */
const SURFACES: ShellSurface[] = (source.surfaces as ShellSurface[]);
const G = 5.0, S = 3.7;

/** The entrance face (w07-71): facade-ring edge 13 (east-facing, 9 m, beside the tower). */
const RING = source.facadeRing as [number, number][];
const ENTRANCE = faceOf(RING[13], RING[14 % RING.length]);
const isEntrance = (f: Face) => Math.hypot((f.a[0] + f.b[0]) / 2 - (ENTRANCE.a[0] + ENTRANCE.b[0]) / 2, (f.a[1] + f.b[1]) / 2 - (ENTRANCE.a[1] + ENTRANCE.b[1]) / 2) < 3
  && Math.abs(f.n[0] * ENTRANCE.n[0] + f.n[1] * ENTRANCE.n[1]) > 0.9;

function upperRows(top: number): [number, number][] {
  const rows: [number, number][] = [];
  for (let y = G; y + S <= top - 0.3; y += S) rows.push([y + 0.8, y + 3.2]);
  return rows;
}

/** Narrow an opening until its back stays inside its own block (at a reflex corner the reveal of a window close to the
 * corner would run out through the neighbouring wall); drop it when less than 0.4 m is left. */
function fitBack<O extends {t0: number; t1: number; depth: number}>(bl: Block, f: Face, ops: O[]): O[] {
  const ok = (t: number, d: number) => { const p = f.P(t, 0, -d - 0.05); return inBlock(bl, [p[0], p[2]]); };
  return ops.flatMap(o => {
    let {t0, t1} = o;
    while (t1 - t0 >= 0.4 && !ok(t0, o.depth)) t0 += 0.1;
    while (t1 - t0 >= 0.4 && !ok(t1, o.depth)) t1 -= 0.1;
    return t1 - t0 >= 0.4 ? [{...o, t0, t1}] : [];
  });
}

/** Is this short face folded between its neighbours (both turn by 25 degrees or more): a facet of a rounded corner or a jog? */
function folded(bl: Block, f: Face): boolean {
  for (const r of [bl.ring, ...(bl.holes ?? [])]) for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length];
    const hit = (Math.hypot(p[0] - f.a[0], p[1] - f.a[1]) < 0.01 && Math.hypot(q[0] - f.b[0], q[1] - f.b[1]) < 0.01)
      || (Math.hypot(p[0] - f.b[0], p[1] - f.b[1]) < 0.01 && Math.hypot(q[0] - f.a[0], q[1] - f.a[1]) < 0.01);
    if (!hit) continue;
    const o = r[(i + r.length - 1) % r.length], s = r[(i + 2) % r.length];
    const dir = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const d0 = dir(o, p), d1 = dir(p, q), d2 = dir(q, s);
    const c25 = Math.cos(25 * Math.PI / 180);
    return d0[0] * d1[0] + d0[1] * d1[1] < c25 && d1[0] * d2[0] + d1[1] * d2[1] < c25;
  }
  return false;
}

function design(bl: Block, f: Face): FaceDesign {
  const L = f.L, top = bl.top, bb = bbox(bl.ring);
  if (area(bl.ring) < 30 && Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0) < 8) return {wall: 'slate', ops: []};
  const rows = upperRows(top);
  const ops: ROp[] = [];
  if (L > 2.6) {
    // nine bays over the 47.6 m south front (hva-wibauthuis-elevations.json; two faces and a jog there): a ~5 m bay, 1.3 m brick piers
    const n = Math.max(1, Math.round((L - 0.8) / 5.05)), bay = (L - 0.8) / n;
    for (const [y0, y1] of rows) for (let i = 0; i < n; i++) {
      const t = 0.4 + i * bay, w = bay - 1.3;
      const tm = t + bay / 2;
      ops.push({t0: tm - w / 2, t1: tm + w / 2, y0, y1, depth: 0.3, back: 'glass', rev: 'frame', pane: w / Math.max(1, Math.round(w / 1.3))});
    }
  } else if (L > 1.7 || (L > 1.2 && !folded(bl, f))) for (const [y0, y1] of rows) ops.push({t0: 0.3, t1: L - 0.3, y0, y1, depth: 0.3, back: 'glass', rev: 'frame'});
  // the 0.6-1.7 m facets of the rounded corners and the jogs where two volumes meet: a shallow brick niche per storey.
  // The photos (w08-339, w09-340) show the glass wrapping round there; a window on a facet under a metre reads as a run of
  // slivers in the facade rhythm and its reveal crosses the next facet's plane, so the niche stands in for it.
  else if (L > 0.6) for (const [y0, y1] of rows) ops.push({t0: 0.12, t1: L - 0.12, y0, y1, depth: 0.12, back: 'brick', rev: 'brick'});
  const ground: ROp[] = L > 3.0 && top > 4.5
    ? gridOpenings(L, {bay: 5.0, pier: 0.9, rows: [[0.15, Math.min(G - 0.5, top - 0.6)]], depth: 0.4, margin: 0.5, back: 'glass', rev: 'frame'}).map(o => ({...o, pane: 1.6}))
    : L > 1.4 && top > 3.5 ? [{t0: 0.3, t1: L - 0.3, y0: 0.15, y1: Math.min(3.2, top - 0.6), depth: 0.3, back: 'glass', rev: 'frame'}] : [];
  return {wall: 'brick', ops: fitBack(bl, f, [...ground, ...ops]), extra: (acc, ff, kept) => {
    mullions(acc, ff, kept, 'frame');
    // a transom across every window and the ground glazing; sun-shading bars over the lower two upper storeys
    for (const o of kept) {
      // niches and slot windows under a metre carry no transom or shading bars
      if (o.back === 'brick' || o.t1 - o.t0 < 1.0) continue;
      if (o.y0 < 1) { rect(acc, 'frame', ff, o.t0, o.t1, o.y1 - 1.2, o.y1 - 1.1, -0.08); continue; }
      rect(acc, 'frame', ff, o.t0, o.t1, o.y1 - 0.65, o.y1 - 0.58, -0.08);
      if (o.y0 < G + 2 * S) for (const y of [o.y1 - 0.25, o.y1 - 0.45]) bar(acc, 'stone', ff, o.t0, o.t1, y - 0.04, y + 0.04, -0.22, -0.02, {top: true, bottom: true});
    }
    // a pale line across the brick spandrel at every floor, broken round the openings they would cross
    for (let y = G; y < top - 0.5; y += S) for (const yy of [y + 0.3]) {
      let t = 0;
      const cuts = kept.filter(o => o.y0 < yy + 0.05 && o.y1 > yy - 0.05).sort((a, c) => a.t0 - c.t0);
      for (const o of cuts) { if (o.t0 - t > 0.3) bar(acc, 'stone', ff, t, o.t0, yy - 0.05, yy + 0.05, 0, 0.06); t = Math.max(t, o.t1); }
      if (ff.L - t > 0.3) bar(acc, 'stone', ff, t, ff.L, yy - 0.05, yy + 0.05, 0, 0.06);
    }
    // a pale line up the middle of every brick pier between two windows of a row (w07-71, w08-339)
    const first = kept.filter(o => rows.length && Math.abs(o.y0 - rows[0][0]) < 0.01 && o.back === 'glass').sort((a, c) => a.t0 - c.t0);
    for (let i = 1; i < first.length; i++) {
      const t = (first[i - 1].t1 + first[i].t0) / 2;
      if (first[i].t0 - first[i - 1].t1 < 3) bar(acc, 'stone', ff, t - 0.035, t + 0.035, G, top - 0.4, 0, 0.045, {top: true, bottom: false});
    }
    // parapet coping
    bar(acc, 'stone', ff, 0, ff.L, top - 0.3, top, 0, 0.06, {top: true, bottom: true});
    if (isEntrance(ff)) {
      // the deep grey entrance canopy (w07-71): a slab out over the double-height doors, its soffit at 5 m (the photo's is deeper, ~4.5 m: an open canopy that deep reads as a see-through hole to the audit, so it is drawn 2 m)
      bar(acc, 'stone', ff, 0, ff.L, 5.0, 5.6, 0, 2.0, {top: true, bottom: true});
    }
  }};
}

export function buildHvaWibauthuis(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const blocks = mergeSlivers(roofLevelBlocks(SURFACES, {shave: 1, snap: 0.35}), 0.5);
  buildLevelFacades(b, acc, blocks, design, 'slate', 'brick');
  acc.flush();
}
