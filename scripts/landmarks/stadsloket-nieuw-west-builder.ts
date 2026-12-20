import type {BuildingTools} from './cultural-builders';
import source from './stadsloket-nieuw-west-footprints.json';
import {Acc, type C} from './tier-kit';
import {bar, faceOf, gridOpenings, inBlock, rect, roofLevelBlocks, type Block, type Face, type FaceDesign, type Op, type ShellSurface} from './block-massing-kit';
import {area, bbox, buildLevelFacades, clear, mergeSlivers, storeyRows} from './roof-level-facades';

/**
 * Stadsloket Nieuw-West and the homes over it (Osdorpplein 946, BAG pand 0363100012253671, 2022, 7 storeys).
 * Native east/south metres from the anchor in stadsloket-nieuw-west-footprints.json, y above the 3DBAG ground.
 *
 * Massing: one flat block per 3DBAG LoD2.2 roof level (roofLevelBlocks): the three-storey civic wings round the block
 * (12.2 m, 14.7 m on the west), the single-storey hall under the court (4.3 m), the brick residential towers on the east
 * (23.4-25 m) and the south-west corner (20.7 m).
 *
 * Fronts (stadsloket-nieuw-west-inventory.json; Gemeente Amsterdam panoramas, CC BY 4.0), cut into the walls with reveals
 * (block-massing-kit, roof-level-facades):
 *  - the civic wings (w04-342): pale buff brick, brick pilasters standing proud between the bays, two storeys of tall
 *    French windows with Juliet rails in deep reveals on a 2.65 m bay (16 over the 43 m Osdorpplein front), a lintel band at
 *    every storey; the ground storey a run of glazed bays between brick piers under a dark fascia (retail bays, handled by
 *    the live-retail plan, and the stadsloket entrance);
 *  - the lower south wing (w02-162, 10.45 m): white render, eleven window axes with a rail across each window;
 *  - the residential towers (w02-162 right, w14-341): brown brick, a tall window and a deep loggia with a rail on every
 *    5 m bay, a brick band at every floor, a glazed shop storey;
 *  - the single-storey parts: glazed bays between brick piers.
 * The 3DBAG leaves a 25 m wedge a few dm wide on the south-west tower's outline along the 14.7 m wing: shave: 1 cuts it.
 */
const SURFACES: ShellSurface[] = (source.roofs as number[][][][]).map(rings => ({type: 'RoofSurface', rings}));
type Sys = 'civic' | 'tower' | 'buffTower' | 'low' | 'plant';

function systemOf(bl: Block): Sys {
  const bb = bbox(bl.ring);
  if (area(bl.ring) < 30 && Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0) < 8) return 'plant';
  if (bl.top < 8) return 'low';
  if (bl.top >= 19) return bb.cx < 0 ? 'buffTower' : 'tower';
  return 'civic';
}

/** Glazed ground-storey bays between brick piers under a dark fascia (w04-342: 6 m bays, 1.2 m piers). */
function groundBays(L: number, bay = 6.0, pier = 1.2): Op[] {
  return gridOpenings(L, {bay, pier, rows: [[0.3, 3.0]], depth: 0.45, margin: 0.6, back: 'glass', rev: 'concrete'});
}
/** The dark fascia over every ground-storey bay, set into the top of its opening (w04-342). */
function fascia(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept) if (o.y0 < 0.5 && o.y1 <= 3.05) bar(acc, 'concrete', f, o.t0, o.t1, o.y1, o.y1 + 0.6, -0.12, 0.08, {top: true, bottom: true});
}

function design(bl: Block, f: Face): FaceDesign {
  const sys = systemOf(bl), L = f.L, top = bl.top;
  switch (sys) {
    case 'plant': return {wall: 'slate', ops: []};
    case 'low': {
      const ops = L > 4 ? groundBays(L) : [];
      const brg = (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
      const onCurvedW05 = bl.id === 'L1-0' && brg > 315 || (bl.id === 'L1-0' && brg < 15);
      return {wall: 'stone', ops, extra: (acc, ff, kept) => {
        fascia(acc, ff, kept);
        if (onCurvedW05 && ff.L > 3) bar(acc, 'white', ff, 0, ff.L, top - 0.14, top + 0.04, 0, 0.10, {top: true, bottom: true});
      }};
    }
    case 'civic': {
      const rows = storeyRows(top, 4.4, 3.8, 0.35, 3.0);
      const brg = (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
      if (brg > 120 && brg < 210 && L > 20) {
        // the south front is white render, not buff brick: eleven window axes at ~4.6 m, rail across each window, no
        // pilasters, a thin band at every storey (w02-162)
        // a lower wing (10.45 m roof): ground storey ~3.8 m, then two ~3 m storeys (photo proportions)
        const wrows = storeyRows(top, 3.8, 2.9, 0.3, 2.4);
        const n = Math.max(1, Math.round((L - 1.0) / 4.6)), bay = (L - 1.0) / n, ups: Op[] = [];
        for (const [y0, y1] of wrows) for (let i = 0; i < n; i++) {
          const tm = 0.5 + (i + 0.5) * bay;
          ups.push({t0: tm - 0.8, t1: tm + 0.8, y0, y1, depth: 0.3, back: 'glass', rev: 'frame'});
        }
        return {wall: 'white', ops: [...groundBays(L), ...ups], extra: (acc, ff, kept) => {
          fascia(acc, ff, kept);
          for (const [y0] of wrows) bar(acc, 'white', ff, 0, ff.L, y0 - 0.5, y0 - 0.35, 0, 0.06, {top: true, bottom: true});
          for (const o of kept) if (o.y0 > 4) rect(acc, 'bronze', ff, o.t0, o.t1, o.y0 + 0.75, o.y0 + 0.82, -0.1);
        }};
      }
      const ups = gridOpenings(L, {bay: 2.65, pier: 1.25, rows, depth: 0.35, margin: 0.4, back: 'glass', rev: 'stone'});
      return {wall: 'stone', ops: [...(L > 4 ? groundBays(L) : []), ...ups], extra: (acc, ff, kept) => {
        fascia(acc, ff, kept);
        // brick pilasters proud between the window bays and a lintel band at every storey (w04-342)
        const first = kept.filter(o => rows.length && Math.abs(o.y0 - rows[0][0]) < 0.01).sort((a, c) => a.t0 - c.t0);
        for (let i = 1; i < first.length; i++) { const t = (first[i - 1].t1 + first[i].t0) / 2; bar(acc, 'stone', ff, t - 0.32, t + 0.32, 4.0, top - 0.6, 0, 0.22, {top: true, bottom: true}); }
        for (const [y0] of rows) bar(acc, 'stone', ff, 0, ff.L, y0 - 0.75, y0 - 0.45, 0, 0.12, {top: true, bottom: true});
        // Juliet rails across the lower part of every French window, in the reveal
        for (const o of kept) if (o.y0 > 4) rect(acc, 'bronze', ff, o.t0, o.t1, o.y0 + 0.85, o.y0 + 0.92, -0.1);
      }};
    }
    case 'tower': case 'buffTower': {
      const wall: C = sys === 'tower' ? 'brick' : 'stone';
      const rows = storeyRows(top, 4.2, 3.0, 0.3, 2.65);
      // per 5 m bay: a tall window and a deep loggia (w14-341, w02-162 right)
      const n = Math.max(1, Math.round((L - 1.0) / 5.0)), bay = (L - 1.0) / n, ops: Op[] = [];
      // a narrow return (a 2 m jamb face of a set-back) gets one window per storey
      if (L > 1.4 && L <= 3) for (const [y0, y1] of rows) ops.push({t0: 0.35, t1: L - 0.35, y0, y1, depth: 0.3, back: 'glass', rev: 'frame'});
      if (L > 3) for (const [y0, y1] of rows) for (let i = 0; i < n; i++) {
        const t = 0.5 + i * bay;
        // a loggia only where its whole floor lies inside this block (not over a lower neighbour's roof)
        const deepOk = [t + 2.2, t + bay - 0.4].every(tt => { const p = f.P(tt, 0, -1.6); return inBlock(bl, [p[0], p[2]]); });
        if (bay >= 4.4) {
          ops.push({t0: t + 0.4, t1: t + 1.7, y0, y1, depth: 0.3, back: 'glass', rev: 'frame'});
          ops.push({t0: t + 2.2, t1: t + bay - 0.4, y0: y0 - 0.25, y1, depth: deepOk ? 1.4 : 0.3, back: 'glass', rev: wall});
        } else ops.push({t0: t + 0.4, t1: t + bay - 0.4, y0, y1, depth: 0.3, back: 'glass', rev: 'frame'});
      }
      const ground = L > 4 ? groundBays(L, 5.0, 0.9) : [];
      return {wall, ops: [...ground, ...clear(ops, ground)], extra: (acc, ff, kept) => {
        fascia(acc, ff, kept);
        for (const [y0] of rows) bar(acc, wall, ff, 0, ff.L, y0 - 0.45, y0 - 0.3, 0, 0.08, {top: true, bottom: true});
        // loggia rails at the front of every loggia; the glazed door and window at its back in a frame (mullion, head)
        for (const o of kept) if (o.depth > 1) {
          rect(acc, 'dark', ff, o.t0, o.t1, o.y0 + 0.95, o.y0 + 1.05, -0.12);
          const tm = (o.t0 + o.t1) / 2, ob = -o.depth + 0.08;
          rect(acc, 'frame', ff, tm - 0.05, tm + 0.05, o.y0, o.y1, ob);
          rect(acc, 'frame', ff, o.t0, o.t1, o.y1 - 0.12, o.y1, ob);
        }
      }};
    }
  }
}

/** Subdivide the straight 3DBAG north wall w05-342 of L1-0 into a smooth outward-bowing curve (2025 photo w05-342). */
function curveW05Wall(blocks: Block[]): Block[] {
  const N_SEG = 6, BOW = 1.85;
  return blocks.map(bl => {
    if (bl.id !== 'L1-0') return bl;
    const out: [number, number][] = [];
    for (let i = 0; i < bl.ring.length; i++) {
      const a = bl.ring[i], c = bl.ring[(i + 1) % bl.ring.length];
      const f = faceOf(a, c);
      const brg = (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
      out.push(a);
      if (f.L > 24 && f.L < 32 && Math.abs(brg - 342) < 5) {
        for (let k = 1; k < N_SEG; k++) {
          const u = k / N_SEG;
          const bow = BOW * Math.sin(Math.PI * u);
          out.push([a[0] + (c[0] - a[0]) * u + f.n[0] * bow, a[1] + (c[1] - a[1]) * u + f.n[1] * bow]);
        }
      }
    }
    return {...bl, ring: out};
  });
}

export function buildStadsloketNieuwWest(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const blocks = curveW05Wall(mergeSlivers(roofLevelBlocks(SURFACES, {shave: 1})));
  buildLevelFacades(b, acc, blocks, design, 'slate', 'stone');
  acc.flush();
}
