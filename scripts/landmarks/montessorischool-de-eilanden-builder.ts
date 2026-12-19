/**
 * Montessorischool de Eilanden (Grote Bickersstraat 102, 1013 KS Amsterdam; BAG pand 0363100012167589, built 2002,
 * OSM w269303550), at the Westerdok bridge on Bickerseiland.
 *
 * Surveyed on the exact BAG polygon and 3DBAG LoD2.2 roof elevations (scripts/landmarks/montessorischool-de-eilanden-footprints.json,
 * anchor [4.89007987, 52.38675518], native x east, z south, y up from 3DBAG ground 1.18 m NAP).
 *
 * Every elevation is modelled from Gemeente Amsterdam panoramas (CC BY 4.0; see montessorischool-de-eilanden-inventory.json):
 *  - North-west street front (recording_2025-06-17_11-17-15_00363, _00365, _00359): cantilevered 2-storey red-brown
 *    horizontal-slatted wing on 3 tall blue-grey round pilotis columns with cylindrical concrete plinths over a dark
 *    charcoal brick ground core and recessed glazed 1st-floor band, culminating in a bowed 2-storey pale-grey-framed
 *    glazed west conservatory backed by a 17.36 m dark charcoal stair core.
 *  - North-east canal front (TMX7316010203-001973_pano_0000_000280, _000282): 4-storey cantilevered red-brown slatted
 *    block (1+3 window bays with vertical shutter fins on storeys 2-3, 3 hooded clerestory openings on storey 4) over
 *    a recessed glazed 1st-floor band, 3 blue-grey round columns, and a 4.2 m dark charcoal podium terrace with pale
 *    metal balustrade.
 *  - East Westerdok waterfront (TMX7316010203-001973_pano_0000_000285, _000289): twin 3-storey pale-grey-framed glazed
 *    end conservatories separated by a vertical light slot, with a projecting white stucco mid-level box cantilevered
 *    between them above a recessed glazed ground bay.
 *  - South elevation (TMX7316010203-001973_pano_0000_000291, recording_2025-06-17_11-17-15_00338): mirrored 4-storey
 *    east red-brown slatted block over pilotis and diagonal SE exterior stair, and 3-storey west red-brown slatted
 *    block (5 shuttered window bays) over continuous glazed classroom ribbons and pale-grey spandrel bands.
 *  - West entrance & SW wing (recording_2025-06-17_11-17-15_00355, _00357, _00359, _00361): all-glass ground entrance
 *    pavilion with dark fascia, exterior glazed diagonal stair bridge above it, 2-storey SW charcoal brick wing with
 *    cantilevered white stucco NW upper box (wrap-around strip & corner window), 2-storey SW glazed corner bay, and
 *    diagonal perforated-metal exterior stair enclosure.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc, ccw, roof, soffit, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op, type V3} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

type V2 = PlanPoint;

/** Add a vertical cylinder to BuildingTools. */
function addCylinder(b: BuildingTools, x: number, z: number, r: number, y0: number, y1: number, c: C, seg = 14) {
  const g = new T.CylinderGeometry(r, r, y1 - y0, seg, 1, false).toNonIndexed();
  b.add(g, c, x, (y0 + y1) / 2, z);
}

/** Add recessed window frame (perimeter + vertical mullions + optional transom) strictly inside a cut opening. */
function addWindowFrame(
  acc: Acc,
  f: Face,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  depth: number,
  frameC: C,
  panesX: number,
  transomFrac?: number,
) {
  const fw = 0.055;
  const o0 = -depth + 0.015;
  const o1 = Math.min(-0.02, -depth + 0.085);
  const it0 = t0 + 0.01, it1 = t1 - 0.01, iy0 = y0 + 0.01, iy1 = y1 - 0.01;
  bar(acc, frameC, f, it0, it1, iy0, iy0 + fw, o0, o1);
  bar(acc, frameC, f, it0, it1, iy1 - fw, iy1, o0, o1);
  bar(acc, frameC, f, it0, it0 + fw, iy0 + fw, iy1 - fw, o0, o1);
  bar(acc, frameC, f, it1 - fw, it1, iy0 + fw, iy1 - fw, o0, o1);
  for (let i = 1; i < panesX; i++) {
    const tm = it0 + ((it1 - it0) * i) / panesX;
    bar(acc, frameC, f, tm - 0.028, tm + 0.028, iy0 + fw, iy1 - fw, o0, o1);
  }
  if (transomFrac !== undefined) {
    const ym = iy0 + (iy1 - iy0) * transomFrac;
    bar(acc, frameC, f, it0 + fw, it1 - fw, ym - 0.028, ym + 0.028, o0, o1);
  }
}

/**
 * Add horizontal timber cladding ribs across a wall face, clipped around openings.
 * Projects 8.5 cm proud (o1 = 0.085) to stay clear of both tight (2-3 cm) and near (2-8 cm) z-fight thresholds.
 */
function addHorizontalRibs(
  acc: Acc,
  f: Face,
  y0: number,
  y1: number,
  ops: Op[],
  ribC: C,
  step = 0.44,
  ribH = 0.08,
  out = 0.085,
  tStart = 0.1,
  tEnd?: number,
) {
  const maxT = tEnd ?? f.L - 0.1;
  for (let y = y0 + 0.24; y < y1 - 0.18; y += step) {
    const ry0 = y;
    const ry1 = y + ribH;
    const blocked: [number, number][] = [];
    for (const o of ops) {
      if (ry1 > o.y0 - 0.06 && ry0 < o.y1 + 0.06) {
        blocked.push([o.t0 - 0.1, o.t1 + 0.1]);
      }
    }
    blocked.sort((a, b) => a[0] - b[0]);
    let cur = tStart;
    for (const [b0, b1] of blocked) {
      if (b0 > cur + 0.14) {
        bar(acc, ribC, f, cur, Math.min(b0, maxT), ry0, ry1, 0.005, out);
      }
      cur = Math.max(cur, b1);
    }
    if (maxT > cur + 0.14) {
      bar(acc, ribC, f, cur, maxT, ry0, ry1, 0.005, out);
    }
  }
}

/** Add projecting vertical shutter fins flanking a window opening (signature feature of the red-brown upper blocks). */
function addShutterFins(acc: Acc, f: Face, t0: number, t1: number, y0: number, y1: number, finC: C, edgeC: C) {
  const fw = 0.07;
  const proj = 0.36;
  bar(acc, finC, f, t0 - fw - 0.03, t0 - 0.03, y0 - 0.04, y1 + 0.04, 0.01, proj);
  bar(acc, finC, f, t1 + 0.03, t1 + fw + 0.03, y0 - 0.04, y1 + 0.04, 0.01, proj);
  bar(acc, edgeC, f, t0 - fw - 0.03, t0 - 0.03, y0 - 0.04, y1 + 0.04, proj, proj + 0.045);
  bar(acc, edgeC, f, t1 + 0.03, t1 + fw + 0.03, y0 - 0.04, y1 + 0.04, proj, proj + 0.045);
}

/** Add a projecting sun-hood/eyebrow over a top-floor clerestory opening. */
function addClerestoryHood(acc: Acc, f: Face, t0: number, t1: number, y1: number, hoodC: C) {
  bar(acc, hoodC, f, t0 - 0.14, t1 + 0.14, y1 + 0.02, y1 + 0.18, 0.01, 0.52);
}

/** Add a 3-storey or 2-storey pale-grey-framed glazed conservatory end wall with deeply recessed bands & white interior railings. */
function addConservatoryFace(
  acc: Acc,
  f: Face,
  y0: number,
  y1: number,
  storeys: [number, number][],
  frameC: C,
  mullionC: C,
  railC: C,
  depth = 0.52,
  marginL = 0.32,
  marginR = 0.32,
) {
  const ops: Op[] = storeys.map(([sy0, sy1]) => ({
    t0: marginL,
    t1: f.L - marginR,
    y0: sy0,
    y1: sy1,
    depth,
    back: 'glass',
    rev: frameC,
  }));
  cutWall(acc, f, y0, y1, frameC, ops);

  const panes = Math.max(2, Math.round((f.L - marginL - marginR) / 1.3));
  for (const [sy0, sy1] of storeys) {
    addWindowFrame(acc, f, marginL, f.L - marginR, sy0, sy1, depth, mullionC, panes, 0.78);
    // Slim white balcony railing inside the conservatory loggia
    const railY = sy0 + 0.96;
    const rt0 = marginL + 0.04, rt1 = f.L - marginR - 0.04;
    bar(acc, railC, f, rt0, rt1, railY - 0.04, railY + 0.02, -0.22, -0.16);
    bar(acc, railC, f, rt0, rt1, sy0 + 0.18, sy0 + 0.22, -0.22, -0.16);
    const posts = Math.max(3, Math.round((rt1 - rt0) / 0.85));
    for (let k = 1; k < posts; k++) {
      const tp = rt0 + ((rt1 - rt0) * k) / posts;
      bar(acc, railC, f, tp - 0.018, tp + 0.018, sy0 + 0.02, railY - 0.04, -0.21, -0.17);
    }
  }
}

/** Add a metal terrace balustrade along segment a -> b at base height y0, height h. */
function addBalustrade(acc: Acc, a: V2, b: V2, y0: number, h: number, c: C, postStep = 1.6) {
  const f = faceOf(a, b);
  bar(acc, c, f, 0, f.L, y0 + h - 0.06, y0 + h, -0.03, 0.03);
  bar(acc, c, f, 0, f.L, y0 + 0.14, y0 + 0.19, -0.025, 0.025);
  bar(acc, c, f, 0, f.L, y0 + h * 0.52, y0 + h * 0.52 + 0.04, -0.02, 0.02);
  const n = Math.max(2, Math.round(f.L / postStep));
  for (let i = 0; i <= n; i++) {
    const t = Math.min(f.L - 0.03, Math.max(0.03, (f.L * i) / n));
    bar(acc, c, f, t - 0.025, t + 0.025, y0, y0 + h - 0.06, -0.025, 0.025);
  }
}

/** Add a recessed continuous glazed curtain-wall ribbon on a face. */
function addGlazedRibbonWall(
  acc: Acc,
  f: Face,
  y0: number,
  y1: number,
  wallC: C,
  mullionC: C,
  bands: [number, number][],
  depth = 0.18,
  margin = 0.25,
  paneW = 1.35,
  transomFrac?: number,
) {
  const ops: Op[] = [];
  const span = f.L - 2 * margin;
  // Split long ribbons (> 7 m) into structural bays with 0.55 m masonry piers so wall silhouette stays solid
  const nSeg = span > 7.5 ? Math.max(2, Math.round(span / 6.2)) : 1;
  const pier = 0.52;
  const segW = (span - (nSeg - 1) * pier) / nSeg;
  for (const [by0, by1] of bands) {
    for (let s = 0; s < nSeg; s++) {
      const t0 = margin + s * (segW + pier);
      const t1 = t0 + segW;
      ops.push({t0, t1, y0: by0, y1: by1, depth, back: 'glass', rev: wallC});
    }
  }
  cutWall(acc, f, y0, y1, wallC, ops);
  for (const o of ops) {
    const panes = Math.max(2, Math.round((o.t1 - o.t0) / paneW));
    addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, depth, mullionC, panes, transomFrac);
  }
}

/**
 * Add a flat roof deck at roofTopY with clean perimeter coping strictly ABOVE roofTopY
 * (zero vertical overlap with outer wall -> zero z-fighting).
 */
function addParapetRoof(acc: Acc, b: BuildingTools, ringIn: V2[], roofTopY: number, parapetC: C, deckC: C) {
  const r = ccw(ringIn);
  roof(b, [[r]], roofTopY, deckC);
  for (let i = 0; i < r.length; i++) {
    const f = faceOf(r[i], r[(i + 1) % r.length]);
    bar(acc, parapetC, f, 0, f.L, roofTopY + 0.005, roofTopY + 0.16, -0.22, 0.01);
  }
}

/** Add an angled exterior stair flight (solid raked prism + side rail) along a wall face. */
function addDiagonalStair(
  acc: Acc,
  f: Face,
  tBot: number,
  tTop: number,
  yBot: number,
  yTop: number,
  widthOut: number,
  bodyC: C,
  railC: C,
  stairH = 1.15,
) {
  const o0 = 0.06;
  const o1 = o0 + widthOut;
  const dir = tTop > tBot ? 1 : -1;
  const p = (t: number, y: number, o: number): V3 => f.P(t, y, o);

  const b0 = p(tBot, yBot, o1), b1 = p(tTop, yTop, o1);
  const u1 = p(tTop, yTop + stairH, o1), u0 = p(tBot, yBot + stairH, o1);
  if (dir > 0) quad(acc, bodyC, b0, b1, u1, u0);
  else quad(acc, bodyC, b1, b0, u0, u1);

  const ib0 = p(tBot, yBot, o0), ib1 = p(tTop, yTop, o0);
  const iu1 = p(tTop, yTop + stairH, o0), iu0 = p(tBot, yBot + stairH, o0);
  if (dir > 0) quad(acc, bodyC, ib1, ib0, iu0, iu1);
  else quad(acc, bodyC, ib0, ib1, iu1, iu0);

  if (dir > 0) quad(acc, railC, u0, u1, iu1, iu0);
  else quad(acc, railC, u1, u0, iu0, iu1);

  if (dir > 0) quad(acc, bodyC, b1, b0, ib0, ib1);
  else quad(acc, bodyC, b0, b1, ib1, ib0);

  if (dir > 0) {
    quad(acc, bodyC, ib0, b0, u0, iu0);
    quad(acc, bodyC, b1, ib1, iu1, u1);
  } else {
    quad(acc, bodyC, b0, ib0, iu0, u0);
    quad(acc, bodyC, ib1, b1, u1, iu1);
  }
}

export function buildMontessorischoolDeEilanden(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);

  const Y_UPPER_BOT = 6.8;
  const Y_EAST_TOP = 16.15;
  const Y_WEST_TOP = 13.28;

  // =========================================================================
  // 1. EAST MAIN BLOCK — UPPER 3-STOREY CANTILEVERED RED-BROWN SLATTED BARS
  //    y = 6.80 .. 16.15 m (storeys 2, 3, 4), split into NE & SE bars at east end
  // =========================================================================
  const neBarRing: V2[] = ccw([
    [2.4, -7.9],
    [20.25, -7.45],
    [19.95, -1.25],
    [2.4, -1.45],
  ]);
  const seBarRing: V2[] = ccw([
    [2.0, 0.2],
    [19.45, 0.35],
    [18.75, 9.95],
    [1.75, 10.75],
  ]);
  // Inner East Connector closing the gap behind x = 14.8 (strictly between z=-1.45 and z=+0.20, no coplanar overlap)
  const eastCoreRing: V2[] = ccw([
    [2.4, -1.45],
    [14.8, -1.35],
    [14.8, 0.3],
    [2.4, 0.2],
  ]);

  // --- NE Bar walls
  {
    const r = neBarRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        // NORTH FACE of East Block (w02-5, ~17.85 m): 1 east bay + 3 west bays on storeys 2-3, 3 hooded clerestory on storey 4
        const bays23: [number, number][] = [
          [1.4, 4.1],
          [7.4, 9.9],
          [10.7, 13.2],
          [14.0, 16.5],
        ];
        const bays4: [number, number][] = [
          [1.4, 3.8],
          [4.2, 6.6],
          [8.4, 10.9],
          [12.7, 15.2],
        ];
        const ops: Op[] = [];
        for (const [sy0, sy1] of [[7.55, 9.65], [10.65, 12.75]] as [number, number][]) {
          for (const [t0, t1] of bays23) ops.push({t0, t1, y0: sy0, y1: sy1, depth: 0.22, back: 'glass', rev: 'red'});
        }
        for (const [t0, t1] of bays4) {
          ops.push({t0, t1, y0: 13.85, y1: 15.5, depth: 0.24, back: 'glass', rev: 'red'});
        }
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const [sy0, sy1] of [[7.55, 9.65], [10.65, 12.75]] as [number, number][]) {
          for (const [t0, t1] of bays23) {
            addWindowFrame(acc, f, t0, t1, sy0, sy1, 0.22, 'frame', 3, 0.78);
            addShutterFins(acc, f, t0, t1, sy0, sy1, 'red', 'stone');
          }
        }
        for (const [t0, t1] of bays4) {
          addWindowFrame(acc, f, t0, t1, 13.85, 15.5, 0.24, 'frame', 3);
        }
        addClerestoryHood(acc, f, 1.4, 6.6, 15.5, 'red');
        addClerestoryHood(acc, f, 8.4, 10.9, 15.5, 'red');
        addClerestoryHood(acc, f, 12.7, 15.2, 15.5, 'red');
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_EAST_TOP, ops, 'red');
      } else if (f.n[0] > 0.7) {
        // EAST CONSERVATORY of NE Bar (w12-95)
        addConservatoryFace(
          acc,
          f,
          Y_UPPER_BOT,
          Y_EAST_TOP,
          [[7.2, 9.65], [10.2, 12.65], [13.2, 15.65]],
          'concrete',
          'frame',
          'white',
        );
      } else if (f.n[0] < -0.7) {
        // WEST end of NE Bar (upper storeys above atrium roof y=10.35 are completely exposed)
        const ops: Op[] = [
          {t0: 1.2, t1: f.L - 1.2, y0: 10.9, y1: 12.6, depth: 0.16, back: 'glass', rev: 'red'},
          {t0: 1.2, t1: f.L - 1.2, y0: 13.8, y1: 15.3, depth: 0.16, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.16, 'frame', 2);
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_EAST_TOP, ops, 'red');
      } else {
        // Inner south face of NE bar: only put openings in the exposed east slot (x = 15.2 .. 19.6 -> t = 12.8 .. 17.2)
        const ops: Op[] = [
          {t0: f.L - 4.4, t1: f.L - 0.6, y0: 7.6, y1: 9.6, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: f.L - 4.4, t1: f.L - 0.6, y0: 10.7, y1: 12.7, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: f.L - 4.4, t1: f.L - 0.6, y0: 13.8, y1: 15.4, depth: 0.2, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.2, 'frame', 2);
      }
    }
    addParapetRoof(acc, b, neBarRing, Y_EAST_TOP, 'red', 'slate');
    soffit(b, [[neBarRing]], Y_UPPER_BOT, 'red');
  }

  // --- SE Bar walls
  {
    const r = seBarRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] > 0.7) {
        // SOUTH FACE of East Block (w03-177, ~17.0 m): 3 west bays + 1 east bay on storeys 2-3, 3 hooded clerestory on storey 4
        const bays23: [number, number][] = [
          [1.2, 3.7],
          [4.5, 7.0],
          [7.8, 10.3],
          [13.4, 16.0],
        ];
        const bays4: [number, number][] = [
          [1.4, 3.9],
          [5.6, 8.1],
          [10.2, 12.6],
          [13.0, 15.4],
        ];
        const ops: Op[] = [];
        for (const [sy0, sy1] of [[7.55, 9.65], [10.65, 12.75]] as [number, number][]) {
          for (const [t0, t1] of bays23) ops.push({t0, t1, y0: sy0, y1: sy1, depth: 0.22, back: 'glass', rev: 'red'});
        }
        for (const [t0, t1] of bays4) {
          ops.push({t0, t1, y0: 13.85, y1: 15.5, depth: 0.24, back: 'glass', rev: 'red'});
        }
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const [sy0, sy1] of [[7.55, 9.65], [10.65, 12.75]] as [number, number][]) {
          for (const [t0, t1] of bays23) {
            addWindowFrame(acc, f, t0, t1, sy0, sy1, 0.22, 'frame', 3, 0.78);
            addShutterFins(acc, f, t0, t1, sy0, sy1, 'red', 'stone');
          }
        }
        for (const [t0, t1] of bays4) {
          addWindowFrame(acc, f, t0, t1, 13.85, 15.5, 0.24, 'frame', 3);
        }
        addClerestoryHood(acc, f, 1.4, 3.9, 15.5, 'red');
        addClerestoryHood(acc, f, 5.6, 8.1, 15.5, 'red');
        addClerestoryHood(acc, f, 10.2, 15.4, 15.5, 'red');
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_EAST_TOP, ops, 'red');
      } else if (f.n[0] > 0.7) {
        // EAST CONSERVATORY of SE Bar (w05-95)
        addConservatoryFace(
          acc,
          f,
          Y_UPPER_BOT,
          Y_EAST_TOP,
          [[7.2, 9.65], [10.2, 12.65], [13.2, 15.65]],
          'concrete',
          'frame',
          'white',
        );
      } else if (f.n[0] < -0.7) {
        // WEST end of SE Bar (upper storeys above atrium roof y=10.35 are completely exposed)
        const ops: Op[] = [
          {t0: 1.4, t1: 4.4, y0: 10.9, y1: 12.6, depth: 0.16, back: 'glass', rev: 'red'},
          {t0: 5.4, t1: f.L - 1.4, y0: 10.9, y1: 12.6, depth: 0.16, back: 'glass', rev: 'red'},
          {t0: 1.4, t1: 4.4, y0: 13.8, y1: 15.3, depth: 0.16, back: 'glass', rev: 'red'},
          {t0: 5.4, t1: f.L - 1.4, y0: 13.8, y1: 15.3, depth: 0.16, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.16, 'frame', 2);
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_EAST_TOP, ops, 'red');
      } else {
        // Inner north face of SE bar: exposed only in the east slot (t = 0.6 .. 4.4)
        const ops: Op[] = [
          {t0: 0.6, t1: 4.4, y0: 7.6, y1: 9.6, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 0.6, t1: 4.4, y0: 10.7, y1: 12.7, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 0.6, t1: 4.4, y0: 13.8, y1: 15.4, depth: 0.2, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_EAST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.2, 'frame', 2);
      }
    }
    addParapetRoof(acc, b, seBarRing, Y_EAST_TOP, 'red', 'slate');
    soffit(b, [[seBarRing]], Y_UPPER_BOT, 'red');
  }

  // East inner connector core between NE and SE bars (draw ONLY exposed east & west end walls + roof + soffit -> zero overlap!)
  {
    const r = eastCoreRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (Math.abs(f.n[0]) > 0.7) {
        rect(acc, 'brick', f, 0, f.L, Y_UPPER_BOT, Y_EAST_TOP - 0.15, 0);
      }
    }
    roof(b, [[eastCoreRing]], Y_EAST_TOP - 0.15, 'slate');
    soffit(b, [[eastCoreRing]], Y_UPPER_BOT, 'red');
  }

  // =========================================================================
  // 2. EAST BLOCK BASE: NORTH PODIUM TERRACE, RECESSED GLAZED 1ST FLOOR,
  //    PILOTIS COLUMNS, PROJECTING EAST WHITE BOX, SOUTH BASE & SE STAIR
  // =========================================================================
  const northPodiumRing: V2[] = ccw([
    [0.35, -11.72],
    [17.82, -10.22],
    [17.6, -6.52],
    [0.55, -6.55],
  ]);
  {
    const r = northPodiumRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        const ops: Op[] = [
          {t0: 1.2, t1: 5.8, y0: 0.6, y1: 2.0, depth: 0.18, back: 'glass', rev: 'greyBrick'},
          {t0: 7.0, t1: 11.5, y0: 0.6, y1: 2.0, depth: 0.18, back: 'glass', rev: 'greyBrick'},
        ];
        cutWall(acc, f, 0, 4.2, 'greyBrick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.18, 'frame', 3);
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, 4.2, 0);
      }
    }
    roof(b, [[northPodiumRing]], 4.2, 'slate');
    addBalustrade(acc, [17.72, -10.18], [0.45, -11.64], 4.2, 1.1, 'stone', 1.6);
    addBalustrade(acc, [17.4, -7.45], [17.72, -10.18], 4.2, 1.1, 'stone', 1.4);
    addBalustrade(acc, [0.45, -11.64], [0.55, -7.95], 4.2, 1.1, 'stone', 1.4);
  }

  // East Block Recessed Base & Glazed 1st Floor (y = 0 .. 6.80 m)
  const eastBaseRing: V2[] = ccw([
    [2.45, -6.5],
    [19.25, -6.4],
    [18.6, 8.9],
    [2.3, 9.5],
  ]);
  {
    const r = eastBaseRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        addGlazedRibbonWall(acc, f, 0, Y_UPPER_BOT, 'greyBrick', 'frame', [[4.3, 6.65]], 0.18, 0.4, 1.4, 0.78);
      } else if (f.n[1] > 0.7) {
        addGlazedRibbonWall(
          acc,
          f,
          0,
          Y_UPPER_BOT,
          'greyBrick',
          'frame',
          [[0.55, 3.05], [4.25, 6.65]],
          0.18,
          0.5,
          1.35,
          0.75,
        );
        // Pale grey spandrel band (0.09 m proud -> clear of zfight-near)
        bar(acc, 'pink', f, 0.3, f.L - 4.2, 3.1, 4.2, 0.005, 0.11);
        // Diagonal SE exterior stair descending toward the east corner (se-289.jpg, se-291.jpg)
        addDiagonalStair(acc, f, f.L - 0.35, f.L - 4.9, 0.0, 3.85, 1.0, 'concrete', 'stone', 1.1);
      } else if (f.n[0] > 0.7) {
        const ops: Op[] = [
          {t0: f.L - 4.4, t1: f.L - 1.1, y0: 4.35, y1: 6.55, depth: 0.2, back: 'glass', rev: 'greyBrick'},
          {t0: 5.5, t1: 10.0, y0: 0.45, y1: 3.15, depth: 0.2, back: 'glass', rev: 'greyBrick'},
        ];
        cutWall(acc, f, 0, Y_UPPER_BOT, 'greyBrick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.2, 'frame', 3);
      } else {
        // West wall faces atrium (closed cleanly)
        rect(acc, 'greyBrick', f, 0, f.L, 0, Y_UPPER_BOT, 0);
      }
    }
    roof(b, [[eastBaseRing]], Y_UPPER_BOT, 'slate');
  }

  // Projecting East-Center White/Pale-Grey Stucco Box (R02: y = 3.55 .. 6.92 m)
  const eastWhiteBoxRing: V2[] = ccw([
    [19.26, -3.12],
    [20.98, -3.12],
    [20.58, 1.52],
    [19.1, 1.52],
  ]);
  {
    const r = eastWhiteBoxRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        const ops: Op[] = [{t0: 0.35, t1: 1.25, y0: 4.5, y1: 6.3, depth: 0.1, back: 'glass', rev: 'pink'}];
        cutWall(acc, f, 3.55, 6.92, 'pink', ops);
        // Thin stone surround inside shallow reveal (zero opening-buried)
        bar(acc, 'stone', f, 0.35, 1.25, 4.5, 4.56, -0.09, -0.01);
        bar(acc, 'stone', f, 0.35, 1.25, 6.24, 6.3, -0.09, -0.01);
      } else if (f.n[0] > -0.5) {
        rect(acc, 'pink', f, 0, f.L, 3.55, 6.92, 0);
      }
    }
    addParapetRoof(acc, b, eastWhiteBoxRing, 6.92, 'pink', 'slate');
    soffit(b, [[eastWhiteBoxRing]], 3.55, 'pink');
  }

  // Round Blue-Grey Pilotis Columns under East Block
  for (const [cx, cz] of [
    [4.4, -7.45],
    [11.6, -7.2],
    [18.9, -7.05],
    [4.2, 9.95],
    [9.2, 9.7],
    [13.4, 9.5],
  ] as V2[]) {
    addCylinder(b, cx, cz, 0.26, 0.35, Y_UPPER_BOT, 'blue', 14);
    addCylinder(b, cx, cz, 0.42, 0, 0.35, 'concrete', 14);
  }

  // =========================================================================
  // 3. WEST-NORTH BLOCK — CANTILEVERED 2-STOREY CURVED WING + BOWED WEST
  //    GLAZED CONSERVATORY + 3 TALL PILOTIS + 17.36 m CHARCOAL STAIR CORE
  // =========================================================================
  const nwUpperRing: V2[] = ccw([
    [0.2, -11.45],
    [-14.2, -10.55],
    [-14.85, -8.3],
    [-15.1, -5.9],
    [-14.95, -3.55],
    [0.2, -3.8],
  ]);
  {
    const r = nwUpperRing;
    const westFacets: Face[] = [];
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        // NORTH-WEST STREET FACE (w04-356, nw-363.jpg): 3 wide shuttered window bays + horizontal louvres
        const bays: [number, number][] = [
          [0.9, 3.2],
          [3.9, 6.2],
          [6.9, 9.2],
        ];
        const ops: Op[] = [];
        for (const [sy0, sy1] of [[7.55, 9.65], [10.45, 12.55]] as [number, number][]) {
          for (const [t0, t1] of bays) ops.push({t0, t1, y0: sy0, y1: sy1, depth: 0.22, back: 'glass', rev: 'red'});
        }
        cutWall(acc, f, Y_UPPER_BOT, Y_WEST_TOP, 'brick', ops);
        for (const [sy0, sy1] of [[7.55, 9.65], [10.45, 12.55]] as [number, number][]) {
          for (const [t0, t1] of bays) {
            addWindowFrame(acc, f, t0, t1, sy0, sy1, 0.22, 'frame', 2, 0.78);
            addShutterFins(acc, f, t0, t1, sy0, sy1, 'red', 'stone');
          }
        }
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_WEST_TOP, ops, 'red', 0.38, 0.08, 0.085);
      } else if (f.n[0] < -0.7) {
        westFacets.push(f);
      } else if (f.n[0] > 0.7) {
        // East return facing central atrium slot: solid red-brown slatted cladding (per w02-5.thumb.jpg)
        rect(acc, 'brick', f, 0, f.L, Y_UPPER_BOT, Y_WEST_TOP, 0);
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_WEST_TOP, [], 'red');
      } else {
        // South return towards inner courtyard (east of stair core x > -10.0 -> t = 6.5 .. 13.5)
        const ops: Op[] = [
          {t0: 7.0, t1: 12.2, y0: 7.6, y1: 9.6, depth: 0.16, back: 'glass', rev: 'red'},
          {t0: 7.0, t1: 12.2, y0: 10.5, y1: 12.5, depth: 0.16, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_WEST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.16, 'frame', 3);
      }
    }
    // BOWED WEST GLAZED CONSERVATORY (3 curved facets with continuous slim mullions between facets!)
    westFacets.forEach((f, idx) => {
      const mL = idx === 0 ? 0.3 : 0.07;
      const mR = idx === westFacets.length - 1 ? 0.3 : 0.07;
      addConservatoryFace(
        acc,
        f,
        Y_UPPER_BOT,
        Y_WEST_TOP,
        [[7.25, 9.75], [10.25, 12.75]],
        'concrete',
        'frame',
        'white',
        0.48,
        mL,
        mR,
      );
    });
    addParapetRoof(acc, b, nwUpperRing, Y_WEST_TOP, 'red', 'slate');
    soffit(b, [[nwUpperRing]], Y_UPPER_BOT, 'red');
  }

  // Recessed NW Ground Core (y = 0 .. 6.80 m, extending south to z = +1.34 so no internal ground-level rays leak)
  const nwBaseRing: V2[] = ccw([
    [-1.85, -8.5],
    [-12.6, -7.7],
    [-13.34, 1.34],
    [-1.85, 1.34],
  ]);
  {
    const r = nwBaseRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        // North wall under the 3 pilotis: grey double service doors, low horizontal slit window, continuous glazed 1st floor
        const ops: Op[] = [
          {t0: 0.35, t1: f.L - 0.35, y0: 4.35, y1: 6.65, depth: 0.2, back: 'glass', rev: 'greyBrick'},
          {t0: 1.0, t1: 3.0, y0: 1.15, y1: 1.95, depth: 0.16, back: 'glass', rev: 'greyBrick'},
          {t0: 4.5, t1: 7.1, y0: 0.05, y1: 2.85, depth: 0.18, back: 'concrete', rev: 'greyBrick'},
        ];
        cutWall(acc, f, 0, Y_UPPER_BOT, 'greyBrick', ops);
        addWindowFrame(acc, f, 0.35, f.L - 0.35, 4.35, 6.65, 0.2, 'frame', 8, 0.72);
        addWindowFrame(acc, f, 1.0, 3.0, 1.15, 1.95, 0.16, 'frame', 2);
        bar(acc, 'greyBrick', f, 5.76, 5.84, 0.08, 2.82, -0.16, -0.1);
      } else if (f.n[0] < -0.7) {
        const ops: Op[] = [{t0: f.L - 2.3, t1: f.L - 0.4, y0: 4.35, y1: 6.55, depth: 0.22, back: 'glass', rev: 'greyBrick'}];
        cutWall(acc, f, 0, Y_UPPER_BOT, 'greyBrick', ops);
        addWindowFrame(acc, f, f.L - 2.3, f.L - 0.4, 4.35, 6.55, 0.22, 'frame', 1, 0.52);
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, Y_UPPER_BOT, 0);
      }
    }
    roof(b, [[nwBaseRing]], Y_UPPER_BOT, 'slate');
  }

  // 3 Tall Blue-Grey Pilotis Columns on Cylindrical Concrete Plinths along NW street front
  for (const [cx, cz] of [
    [-2.0, -10.55],
    [-7.4, -10.15],
    [-12.8, -9.75],
  ] as V2[]) {
    addCylinder(b, cx, cz, 0.28, 0.42, Y_UPPER_BOT, 'blue', 16);
    addCylinder(b, cx, cz, 0.52, 0, 0.42, 'concrete', 16);
  }

  // Tall Dark-Charcoal Brick Stair/Elevator Core (R00: y = 0 .. 17.36 m, strictly south of nwUpperRing z >= -3.54)
  const stairCoreRing: V2[] = ccw([
    [-13.3, -3.52],
    [-10.35, -3.52],
    [-10.45, -1.25],
    [-13.35, -1.45],
  ]);
  {
    const r = stairCoreRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[0] < -0.7) {
        const ops: Op[] = [{t0: 0.55, t1: f.L - 0.55, y0: 14.2, y1: 15.8, depth: 0.14, back: 'glass', rev: 'greyBrick'}];
        cutWall(acc, f, 0, 17.36, 'greyBrick', ops);
        addWindowFrame(acc, f, 0.55, f.L - 0.55, 14.2, 15.8, 0.14, 'frame', 2);
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, 17.36, 0);
      }
    }
    addParapetRoof(acc, b, stairCoreRing, 17.36, 'greyBrick', 'slate');
  }

  // =========================================================================
  // 4. CENTRAL ALL-GLASS ENTRANCE PAVILION & DIAGONAL GLAZED STAIR BRIDGE
  //    (R03: y = 0 .. 3.45 m, R12: diagonal stair y = 3.45 .. 7.5 m)
  // =========================================================================
  const pavilionRing: V2[] = ccw([
    [-20.55, -3.95],
    [-13.36, -3.55],
    [-13.45, 1.25],
    [-21.1, 1.15],
  ]);
  {
    const r = pavilionRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7 || f.n[0] < -0.7) {
        // Split curtain wall into 2 recessed bays with solid 0.45 m corner piers and 0.25 m plinth so wall silhouette is solid
        const mid = f.L / 2;
        const ops: Op[] = [
          {t0: 0.45, t1: mid - 0.22, y0: 0.24, y1: 2.98, depth: 0.15, back: 'glass', rev: 'greyBrick'},
          {t0: mid + 0.22, t1: f.L - 0.45, y0: 0.24, y1: 2.98, depth: 0.15, back: 'glass', rev: 'greyBrick'},
        ];
        cutWall(acc, f, 0, 3.45, 'greyBrick', ops);
        for (const o of ops) {
          const panes = Math.max(2, Math.round((o.t1 - o.t0) / 1.15));
          addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.15, 'frame', panes);
          if (f.n[1] < -0.7) {
            bar(acc, 'stone', f, o.t0 + 0.05, o.t1 - 0.05, 1.1, 1.38, -0.08, -0.03);
          }
        }
        bar(acc, 'greyBrick', f, -0.04, f.L + 0.04, 3.16, 3.46, 0.01, 0.16);
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, 3.45, 0);
      }
    }
    roof(b, [[pavilionRing]], 3.45, 'slate');
  }

  // Exterior Diagonal Stair Bridge rising cleanly on top of the entrance pavilion (concrete + stone trim, zero opening-overhang)
  {
    const f = faceOf([-13.4, -0.5], [-20.0, -0.8]); // faces North
    addDiagonalStair(acc, f, 0.3, 5.2, 7.0, 3.45, 1.4, 'concrete', 'stone', 1.95);
    // Upper stair landing box joining the stair core (greyBrick + slate roof)
    const landRing: V2[] = ccw([[-14.1, -1.5], [-13.36, -1.5], [-13.36, 0.45], [-14.1, 0.45]]);
    for (let i = 0; i < landRing.length; i++) {
      const lf = faceOf(landRing[i], landRing[(i + 1) % landRing.length]);
      rect(acc, 'concrete', lf, 0, lf.L, 6.8, 9.0, 0);
    }
    roof(b, [[landRing]], 9.0, 'slate');
  }

  // =========================================================================
  // 5. WEST-SOUTH MAIN BLOCK (y = 0 .. 13.28 m)
  // =========================================================================
  const wsUpperRing: V2[] = ccw([
    [-21.38, 1.35],
    [-1.85, 1.45],
    [-1.8, 10.55],
    [-21.45, 11.35],
  ]);
  {
    const r = wsUpperRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] > 0.7) {
        // SOUTH FACE of West Main Block (w01-178, sw-338.jpg, se-291.jpg, ~19.7 m)
        addGlazedRibbonWall(
          acc,
          f,
          0,
          Y_UPPER_BOT,
          'pink',
          'frame',
          [[0.6, 3.05], [4.15, 6.55]],
          0.18,
          0.3,
          1.35,
          0.74,
        );
        const bays: [number, number][] = [
          [1.1, 3.5],
          [4.6, 7.0],
          [8.1, 10.5],
          [11.6, 14.0],
          [15.1, 17.5],
        ];
        const ops: Op[] = [];
        for (const [sy0, sy1] of [[7.55, 9.65], [10.45, 12.55]] as [number, number][]) {
          for (const [t0, t1] of bays) ops.push({t0, t1, y0: sy0, y1: sy1, depth: 0.22, back: 'glass', rev: 'red'});
        }
        cutWall(acc, f, Y_UPPER_BOT, Y_WEST_TOP, 'brick', ops);
        for (const [sy0, sy1] of [[7.55, 9.65], [10.45, 12.55]] as [number, number][]) {
          for (const [t0, t1] of bays) {
            addWindowFrame(acc, f, t0, t1, sy0, sy1, 0.22, 'frame', 2, 0.78);
            addShutterFins(acc, f, t0, t1, sy0, sy1, 'red', 'stone');
          }
        }
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_WEST_TOP, ops, 'red');
      } else if (f.n[0] < -0.7) {
        // West wall above the 7.66 m SW wing
        const ops: Op[] = [
          {t0: 1.2, t1: 4.5, y0: 8.2, y1: 10.1, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 5.5, t1: 8.6, y0: 8.2, y1: 10.1, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 1.2, t1: 4.5, y0: 10.8, y1: 12.6, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 5.5, t1: 8.6, y0: 10.8, y1: 12.6, depth: 0.2, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, 7.66, Y_WEST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.2, 'frame', 2);
        addHorizontalRibs(acc, f, 7.66, Y_WEST_TOP, ops, 'red');
      } else if (f.n[0] > 0.7) {
        // East face toward central atrium: solid slatted brick upper + charcoal base
        rect(acc, 'brick', f, 0, f.L, Y_UPPER_BOT, Y_WEST_TOP, 0);
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_WEST_TOP, [], 'red');
        rect(acc, 'greyBrick', f, 0, f.L, 0, Y_UPPER_BOT, 0);
      } else {
        // North wall (visible behind entrance pavilion & white box)
        const ops: Op[] = [
          {t0: 1.5, t1: 5.5, y0: 7.8, y1: 9.8, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 7.0, t1: 11.5, y0: 7.8, y1: 9.8, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 1.5, t1: 5.5, y0: 10.6, y1: 12.5, depth: 0.2, back: 'glass', rev: 'red'},
          {t0: 7.0, t1: 11.5, y0: 10.6, y1: 12.5, depth: 0.2, back: 'glass', rev: 'red'},
        ];
        cutWall(acc, f, Y_UPPER_BOT, Y_WEST_TOP, 'brick', ops);
        for (const o of ops) addWindowFrame(acc, f, o.t0, o.t1, o.y0, o.y1, 0.2, 'frame', 3);
        addHorizontalRibs(acc, f, Y_UPPER_BOT, Y_WEST_TOP, ops, 'red');
        rect(acc, 'greyBrick', f, 0, f.L, 0, Y_UPPER_BOT, 0);
      }
    }
    addParapetRoof(acc, b, wsUpperRing, Y_WEST_TOP, 'red', 'slate');
  }

  // =========================================================================
  // 6. SOUTH-WEST TWO-STOREY WING (split cleanly with zero overlap!)
  //    6a. South 2-storey charcoal brick wing (z = 4.66 .. 11.55, y = 0 .. 7.66)
  //    6b. North 1-storey charcoal brick ground room (z = 1.60 .. 4.66, y = 0 .. 3.80)
  //    6c. Cantilevered white smooth-stucco NW upper box (z = 1.18 .. 4.66, y = 3.80 .. 7.66)
  // =========================================================================
  // 6a. South 2-storey charcoal brick wing
  const swSouthRing: V2[] = ccw([
    [-26.7, 4.66],
    [-21.42, 4.66],
    [-21.48, 11.35],
    [-27.28, 11.55],
  ]);
  {
    const r = swSouthRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[0] < -0.7) {
        // WEST FACE of SW Charcoal Wing (w07-275.thumb.jpg, ~6.9 m)
        const ops: Op[] = [
          {t0: f.L - 1.85, t1: f.L - 0.15, y0: 0.75, y1: 3.1, depth: 0.22, back: 'glass', rev: 'greyBrick'},
          {t0: f.L - 1.85, t1: f.L - 0.15, y0: 4.35, y1: 7.25, depth: 0.22, back: 'glass', rev: 'greyBrick'},
          {t0: 0.25, t1: 1.25, y0: 4.4, y1: 6.9, depth: 0.2, back: 'glass', rev: 'greyBrick'},
        ];
        cutWall(acc, f, 0, 7.66, 'greyBrick', ops);
        addWindowFrame(acc, f, f.L - 1.85, f.L - 0.15, 0.75, 3.1, 0.22, 'frame', 2);
        addWindowFrame(acc, f, f.L - 1.85, f.L - 0.15, 4.35, 7.25, 0.22, 'frame', 2, 0.55);
        addWindowFrame(acc, f, 0.25, 1.25, 4.4, 6.9, 0.2, 'frame', 1);
        bar(acc, 'stone', f, f.L - 1.85, f.L - 0.15, 3.14, 4.3, 0.005, 0.09);
        addDiagonalStair(acc, f, 0.2, f.L - 2.1, 4.1, 0.0, 0.92, 'stone', 'concrete', 1.65);
      } else if (f.n[1] > 0.7) {
        addGlazedRibbonWall(acc, f, 0, 7.66, 'pink', 'frame', [[0.6, 3.05], [4.15, 6.55]], 0.16, 0.55, 1.35, 0.74);
      } else {
        // Close east and north internal walls cleanly so no rays pass through
        rect(acc, 'greyBrick', f, 0, f.L, 0, 7.66, 0);
      }
    }
    addParapetRoof(acc, b, swSouthRing, 7.66, 'greyBrick', 'slate');
    addBalustrade(acc, [-27.1, 11.2], [-26.6, 4.9], 7.66, 1.05, 'stone', 1.4);
  }

  // 6b. North 1-storey charcoal brick ground room directly beneath the cantilevered white box (y = 0 .. 3.80 m)
  const swNorthBaseRing: V2[] = ccw([
    [-26.65, 1.6],
    [-21.42, 1.35],
    [-21.42, 4.66],
    [-26.7, 4.66],
  ]);
  {
    const r = swNorthBaseRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[0] < -0.7) {
        const ops: Op[] = [{t0: 0.35, t1: f.L - 0.35, y0: 0.55, y1: 3.35, depth: 0.16, back: 'glass', rev: 'greyBrick'}];
        cutWall(acc, f, 0, 3.8, 'greyBrick', ops);
        addWindowFrame(acc, f, 0.35, f.L - 0.35, 0.55, 3.35, 0.16, 'frame', 3, 0.75);
      } else if (f.n[1] < -0.7) {
        const ops: Op[] = [{t0: f.L - 1.85, t1: f.L - 0.25, y0: 0.6, y1: 3.4, depth: 0.16, back: 'glass', rev: 'greyBrick'}];
        cutWall(acc, f, 0, 3.8, 'greyBrick', ops);
        addWindowFrame(acc, f, f.L - 1.85, f.L - 0.25, 0.6, 3.4, 0.16, 'frame', 2, 0.55);
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, 3.8, 0);
      }
    }
    roof(b, [[swNorthBaseRing]], 3.8, 'slate');
  }

  // 6c. Cantilevered White Smooth-Stucco NW Upper Box (y = 3.80 .. 7.66 m)
  const swWhiteBoxRing: V2[] = ccw([
    [-27.78, 4.65],
    [-27.5, 1.56],
    [-21.39, 1.2],
    [-21.41, 4.65],
  ]);
  {
    const r = swWhiteBoxRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        const ops: Op[] = [
          {t0: 2.3, t1: f.L - 1.1, y0: 4.85, y1: 5.95, depth: 0.18, back: 'glass', rev: 'pink'},
          {t0: f.L - 1.02, t1: f.L - 0.18, y0: 4.85, y1: 7.38, depth: 0.18, back: 'glass', rev: 'pink'},
        ];
        cutWall(acc, f, 3.8, 7.66, 'pink', ops);
        addWindowFrame(acc, f, 2.3, f.L - 1.1, 4.85, 5.95, 0.18, 'frame', 3);
        addWindowFrame(acc, f, f.L - 1.02, f.L - 0.18, 4.85, 7.38, 0.18, 'frame', 1, 0.45);
      } else if (f.n[0] < -0.7) {
        const ops: Op[] = [{t0: 0.18, t1: 0.72, y0: 4.85, y1: 7.38, depth: 0.18, back: 'glass', rev: 'pink'}];
        cutWall(acc, f, 3.8, 7.66, 'pink', ops);
        addWindowFrame(acc, f, 0.18, 0.72, 4.85, 7.38, 0.18, 'frame', 1);
      } else if (f.n[1] > 0.7) {
        // South face only sticks out on the west cantilever (-27.78 .. -26.70)
        rect(acc, 'pink', f, 0, 1.08, 3.8, 7.66, 0);
      } else {
        rect(acc, 'pink', f, 0, f.L, 3.8, 7.66, 0);
      }
    }
    addParapetRoof(acc, b, swWhiteBoxRing, 7.66, 'pink', 'slate');
    soffit(b, [[swWhiteBoxRing]], 3.8, 'pink');
  }

  // =========================================================================
  // 7. CENTRAL ATRIUM / LINK BRIDGE BETWEEN EAST AND WEST HALVES
  //    (x = -1.84 .. +2.38, z = -5.8 .. +7.0, y = 0 .. 10.35 m)
  // =========================================================================
  const atriumRing: V2[] = ccw([
    [-1.92, -6.55],
    [2.52, -6.55],
    [2.38, 7.0],
    [-1.92, 7.05],
  ]);
  {
    const r = atriumRing;
    for (let i = 0; i < r.length; i++) {
      const f = faceOf(r[i], r[(i + 1) % r.length]);
      if (f.n[1] < -0.7) {
        // North atrium wall tucked behind north podium terrace: solid charcoal brick above terrace
        rect(acc, 'greyBrick', f, 0, f.L, 0, 10.35, 0);
      } else if (f.n[1] > 0.7) {
        addGlazedRibbonWall(
          acc,
          f,
          0,
          10.35,
          'greyBrick',
          'frame',
          [[0.55, 3.1], [4.25, 6.65], [7.45, 9.75]],
          0.14,
          0.95,
          1.2,
          0.75,
        );
      } else {
        rect(acc, 'greyBrick', f, 0, f.L, 0, 10.35, 0);
      }
    }
    addParapetRoof(acc, b, atriumRing, 10.35, 'greyBrick', 'slate');
  }

  acc.flush();
}
