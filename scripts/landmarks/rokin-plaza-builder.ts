import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './rokin-plaza-footprints.json';
import {Acc, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op, type V3} from './block-massing-kit';
import {upwardRoofPlane} from './house-geometry';
import {declareRetailBay} from './hand-block-kit';
import {raisedLettering} from './ornament-kit';
import {uniqloSquare, uniqloSquares} from './uniqlo-logo';

type P2 = [number, number];

/**
 * Rokin Plaza (Rokin 2-24 / Kalverstraat 11-17, BAG pand 0363100012165126, bouwjaar 1982, renovated 2017-2018).
 *
 * Native east/south metres from BAG outer ring vertex average (rokin-plaza-footprints.json).
 * Every street-visible, alley-visible, and interior-courtyard wall is built with real cut-in recessed openings
 * (`cutWall` / `holedWall`, 0 flat sticker windows) and zero coplanar z-fighting.
 *
 * Architectural composition from 2025 Gemeente Amsterdam panoramas:
 * - Rokin South Wing (Pull&Bear / Effectory, z=1.28..23.82): dark charcoal-bronze curtain-wall grid with 6 double-height
 *   retail bays on ground/mezzanine, 18 tall narrow vertical fin bays across two upper storeys (y=6.7..17.5 m), and an
 *   18-bay angled sawtooth glazed roof clerestory (y=17.5..19.3 m).
 * - Papenbroekssteeg Alley Slot (z=-1.19..1.28, x=7.3..15.4): open street-level passage with glazed shopfront returns,
 *   recessed upper glazed skybridge (y=7.0..17.6 m), and stacked red UNIQLO projecting cube signs on the granite pier.
 * - Rokin North Wing (Uniqlo, z=-9.21..-1.13): pale cool-grey flamed granite facade with double-height glazed entrance,
 *   6 tall vertical bays separated by 5 projecting granite fins across floors 2-3 (y=6.7..17.6 m), and stepped penthouse.
 * - Kalverstraat North Wing (Uniqlo, z=-17.47..-1.68): pale granite facade stepping back at y=12.9 m and y=17.6 m, with
 *   10 tall granite-fin bays on floor 2 and a recessed 10-bay glazed penthouse tier above.
 * - Kalverstraat South Wing (Pull&Bear, z=8.25..13.15): dark charcoal-bronze 4-pane shopfront, 5 upper vertical fin bays
 *   (y=6.7..12.9 m), and recessed 5-bay glazed penthouse tier (y=12.9..17.6 m).
 * - Central/Rear Office Core (y=20.8..27.1 m) + semicircular north stair rotunda + enclosed interior courtyard facades.
 */
export function buildRokinPlaza(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const ring = source.rings[0] as P2[];

  // Key datum heights (m above 3DBAG groundNAP 0.806 m)
  const Y_SHOP_TOP = 6.65;      // top of double-height ground + mezzanine retail zone
  const Y_KALVER_MAIN = 12.90;  // Kalverstraat main street-line cornice (3DBAG roof polys 1, 3)
  const Y_ROKIN_MAIN = 17.60;   // Rokin main street-line cornice & Kalverstraat setback 1 (3DBAG roof polys 2, 9, 10, 21)
  const Y_SAWTOOTH_TOP = 19.35; // Rokin South Wing sawtooth glazed roof clerestory peak
  const Y_COURT_MID = 20.85;    // Mid-block courtyard & rear wings (3DBAG roof polys 0, 11, 16, 20)
  const Y_CORE_TOP = 24.00;     // Main central/rear office core (3DBAG roof polys 4, 14, 19)
  const Y_PENT_TOP = 27.15;     // Central rooftop mechanical penthouse (3DBAG roof poly 17)

  // ---- Geometry helpers ----
  // Outward-facing wall from viewer-left (t=0) to viewer-right (t=L) when looking at the wall from outside.
  const outFace = (left: P2, right: P2): Face => faceOf(right, left);

  function solidBar(f: Face, c: C, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
    bar(acc, c, f, t0, t1, y0, y1, o0, o1);
    quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
  }

  function addFlatRoof(pts: P2[], y: number, c: C = 'slate') {
    if (pts.length < 3) return;
    const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)));
    b.add(upwardRoofPlane(s, y), c);
  }

  function addBoxWorld(c: C, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const g = new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    b.add(g, c);
  }


  /** Cuts an open retail bay's lined void (the live shop layer draws the tenant's glass, door and room in it) and declares it. */
  const BAY_DEPTH = 4;
  const bayOp = (t0: number, t1: number, y1: number): Op => ({t0, t1, y0: 0.05, y1, depth: BAY_DEPTH, back: 'voidLining', rev: 'voidLining'});
  function declareBay(f: Face, t0: number, t1: number, y1: number, wallCol: C, paint: string) {
    const a = f.P(t0, 0, 0), c = f.P(t1, 0, 0);
    declareRetailBay({front: null, s: [t0, t1], a: [a[0], a[2]], b: [c[0], c[2]], n: [f.n[0], f.n[1]], y0: 0.05, y1, depthM: BAY_DEPTH, askedDepthM: BAY_DEPTH, wallCol, paint, signs: {}});
  }
  /** The lit shop floor behind the tall upper lights (2025 photos: pale ceiling with lamp rows, clothes rails), `MEZZ` deep behind clear glass. */
  const MEZZ = 2.6;
  const mezzOp = (t0: number, t1: number, y0: number, y1: number): Op => ({t0, t1, y0, y1, depth: MEZZ, back: 'white', rev: 'white'});
  function dressMezzanine(f: Face, t0: number, t1: number, y0: number, y1: number) {
    const L = t1 - t0, n = Math.max(1, Math.round(L / 1.6)), step = L / n;
    for (let i = 0; i < n; i++) {
      const tc = t0 + (i + 0.5) * step;
      for (const o of [-0.9, -1.8]) solidBar(f, 'white', tc - 0.09, tc + 0.09, y1 - 0.12, y1 - 0.05, o - 0.09, o + 0.09);
      // a rail of clothes against the back wall
      bar(acc, 'dark', f, tc - step * 0.38, tc + step * 0.38, y0 + 1.32, y0 + 1.36, -MEZZ + 0.28, -MEZZ + 0.32);
      const k = Math.max(3, Math.floor(step * 0.7 / 0.17)), cols: C[] = ['blue', 'stone', 'red', 'dark', 'concrete', 'white'];
      for (let j = 0; j < k; j++) { const u = tc - step * 0.35 + (j + 0.5) * step * 0.7 / k; bar(acc, cols[(j + i * 2) % cols.length], f, u - 0.055, u + 0.055, y0 + 0.42 + (j % 3) * 0.08, y0 + 1.31, -MEZZ + 0.14, -MEZZ + 0.44); }
    }
  }
  /** Raised white lettering centred on `tc`, its foot at `y`, standing on the plane `o` metres out. */
  function letters(f: Face, text: string, tc: number, y: number, heightM: number, maxWidthM: number, o: number) {
    const l = raisedLettering({text, heightM, maxWidthM, depthM: 0.05}), g = l.geometry, p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const q = f.P(tc + p.getX(i), y + p.getY(i), o + p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); }
    g.computeVertexNormals();
    b.add(g, 'white');
  }

  /**
   * Build a clean cut-in glazed curtain-wall opening grid on a Face, with optional projecting vertical fins,
   * horizontal mullions/spandrels, and deep recessed glass (`depth >= 0.18 m`, zero z-fighting).
   */
  function buildCutGridWall(
    f: Face,
    y0: number,
    y1: number,
    wallC: C,
    ops: Op[],
    opts: {
      frameC?: C;
      finC?: C;
      depth?: number;
      spandrelH?: number;
      spandrelC?: C;
      midTransomFrac?: number;
      midMullion?: boolean;
      tRange?: [number, number];
    } = {}
  ) {
    const depth = opts.depth ?? 0.24;
    const frameC = opts.frameC ?? wallC;
    const fullOps: Op[] = ops.map(o => ({...o, depth: o.depth ?? depth, back: o.back ?? 'glass', rev: o.rev ?? wallC}));

    cutWall(acc, f, y0, y1, wallC, fullOps);

    for (const op of fullOps) {
      const ow = op.t1 - op.t0;
      const oh = op.y1 - op.y0;
      const d = op.depth;
      const mullO0 = -d + 0.06; // >= 6 cm proud of glass at -d to guarantee 0.0 m2 z-fighting
      const mullO1 = -0.04;

      // Perimeter slim aluminum frame inside reveal
      const fw = Math.min(0.06, ow * 0.08);
      bar(acc, frameC, f, op.t0, op.t0 + fw, op.y0, op.y1, mullO0, mullO1);
      bar(acc, frameC, f, op.t1 - fw, op.t1, op.y0, op.y1, mullO0, mullO1);
      bar(acc, frameC, f, op.t0 + fw, op.t1 - fw, op.y0, op.y0 + fw, mullO0, mullO1);
      bar(acc, frameC, f, op.t0 + fw, op.t1 - fw, op.y1 - fw, op.y1, mullO0, mullO1);

      // Optional bottom spandrel panel (e.g. blue-grey spandrel on Uniqlo granite wings)
      if (opts.spandrelH && opts.spandrelH > 0.1 && oh > opts.spandrelH + 0.4) {
        const sy1 = op.y0 + opts.spandrelH;
        bar(acc, opts.spandrelC ?? 'blue', f, op.t0 + fw, op.t1 - fw, op.y0 + fw, sy1, mullO0, mullO1 - 0.02);
        bar(acc, frameC, f, op.t0 + fw, op.t1 - fw, sy1, sy1 + 0.06, mullO0, mullO1);
      }

      // Optional horizontal transom bar
      if (opts.midTransomFrac && oh > 1.4) {
        const ty = op.y0 + oh * opts.midTransomFrac;
        bar(acc, frameC, f, op.t0 + fw, op.t1 - fw, ty - 0.035, ty + 0.035, mullO0, mullO1);
      }

      // Optional vertical center mullion
      if (opts.midMullion && ow > 1.3) {
        const tm = (op.t0 + op.t1) / 2;
        bar(acc, frameC, f, tm - 0.03, tm + 0.03, op.y0 + fw, op.y1 - fw, mullO0, mullO1);
      }
    }
  }

  /**
   * Build a standard multi-storey inferred courtyard/rear office wall with cut-in recessed window bands.
   */
  function buildCourtyardOfficeWall(f: Face, yBot: number, yTop: number, bays: number, wallC: C = 'concrete') {
    if (yTop - yBot < 2.5 || f.L < 1.8) return;
    const ops: Op[] = [];
    const margin = Math.min(0.65, f.L * 0.1);
    const usable = f.L - margin * 2;
    const pitch = usable / bays;
    const gap = Math.min(0.32, pitch * 0.2);

    // Office floor bands between yBot and yTop
    const floorH = 3.5;
    for (let y = Math.max(yBot + 0.8, 3.6); y + 2.2 <= yTop - 0.5; y += floorH) {
      for (let i = 0; i < bays; i++) {
        const t0 = margin + i * pitch + gap / 2;
        const t1 = margin + (i + 1) * pitch - gap / 2;
        if (t1 - t0 > 0.45) {
          ops.push({t0, t1, y0: y, y1: y + 2.15, depth: 0.22});
        }
      }
    }
    // Ground floor openings if yBot < 1.0
    if (yBot < 1.0 && yTop > 4.0) {
      for (let i = 0; i < bays; i++) {
        const t0 = margin + i * pitch + gap / 2;
        const t1 = margin + (i + 1) * pitch - gap / 2;
        if (t1 - t0 > 0.45) {
          ops.push({t0, t1, y0: 0.4, y1: 3.1, depth: 0.22});
        }
      }
    }
    buildCutGridWall(f, yBot, yTop, wallC, ops, {
      frameC: 'bronze',
      depth: 0.2,
      midMullion: pitch > 1.8,
    });
    // Crisp parapet coping flush with top edge (does not pierce roof plane)
    bar(acc, 'concrete', f, 0, f.L, yTop - 0.20, yTop, 0.0, 0.08);
  }

  // =========================================================================
  // 1. EAST ROKIN SOUTH WING — PULL&BEAR / EFFECTORY (z = 1.28 .. 23.82)
  // =========================================================================
  // Exact BAG south-east corner [14.544, 23.822] to north-east corner at Papenbroekssteeg [15.10, 1.283]
  const ROK_S_SE: P2 = [14.544, 23.822];
  const ROK_S_NE: P2 = [15.08, 1.283];
  const fRokinSouth = outFace(ROK_S_SE, ROK_S_NE); // faces E ~91.4 deg, L = 22.545 m

  // 1A. Double-height ground + mezzanine retail shopfront (y = 0 .. 6.65 m): 6 structural bays
  const rokinSouthOps: Op[] = [];
  const rsMarginS = 0.65; // south solid pier abutting Dilbar
  const rsMarginN = 0.72; // north solid pier at Papenbroekssteeg corner
  const rsShopUsable = fRokinSouth.L - rsMarginS - rsMarginN;
  const rsBayW = rsShopUsable / 6;
  const rsPierW = 0.36;
  // The live shop fills the door storey; the dark band and the lit upper lights over it stay the building's.
  const RS_BAY_Y1 = 3.45, RS_MEZZ_Y0 = 4.42;

  for (let i = 0; i < 6; i++) {
    const t0 = rsMarginS + i * rsBayW + rsPierW / 2;
    const t1 = rsMarginS + (i + 1) * rsBayW - rsPierW / 2;
    if (i === 0) {
      // Bay 1 (southmost): Effectory office lobby entrance (lower door opening + upper opaque white panel)
      rokinSouthOps.push({t0, t1, y0: 0.05, y1: 3.45, depth: 0.28, back: 'glass'});
    } else {
      // Bays 2-6: Pull&Bear double-height glazed retail bays
      rokinSouthOps.push(bayOp(t0, t1, RS_BAY_Y1), mezzOp(t0, t1, RS_MEZZ_Y0, 6.32));
      declareBay(fRokinSouth, t0, t1, RS_BAY_Y1, 'bronze', '#2f3133');
    }
  }

  // 1B. Two tall upper office/retail curtain-wall storeys (y = 6.75 .. 17.50 m): 18 narrow vertical bays per floor!
  const rsUpperMarginS = 0.55;
  const rsUpperMarginN = 0.62;
  const rsUpperUsable = fRokinSouth.L - rsUpperMarginS - rsUpperMarginN;
  const rsFinPitch = rsUpperUsable / 18;
  const rsFinW = 0.35;
  const upperFloors: [number, number][] = [
    [6.85, 11.82],
    [12.26, 17.20],
  ];
  for (const [fy0, fy1] of upperFloors) {
    for (let i = 0; i < 18; i++) {
      const t0 = rsUpperMarginS + i * rsFinPitch + rsFinW / 2;
      const t1 = rsUpperMarginS + (i + 1) * rsFinPitch - rsFinW / 2;
      rokinSouthOps.push({t0, t1, y0: fy0, y1: fy1, depth: 0.28, back: 'glass'});
    }
  }

  // Cut all openings cleanly into the dark charcoal-bronze wall
  cutWall(acc, fRokinSouth, 0, Y_ROKIN_MAIN, 'bronze', rokinSouthOps);

  // Fill ground-floor bay details (doors, Effectory yellow lobby, Pull&Bear fascia & entrance; glass is at -0.28)
  for (let i = 0; i < 6; i++) {
    const t0 = rsMarginS + i * rsBayW + rsPierW / 2;
    const t1 = rsMarginS + (i + 1) * rsBayW - rsPierW / 2;
    const tm = (t0 + t1) / 2;

    if (i === 0) {
      // Effectory entrance bay: yellow lower lobby doors + dark header + white upper panel
      bar(acc, 'gold', fRokinSouth, t0 + 0.06, t1 - 0.06, 0.08, 0.85, -0.20, -0.10);
      bar(acc, 'bronze', fRokinSouth, t0 + 0.02, t1 - 0.02, 2.75, 3.45, -0.18, -0.05);
      bar(acc, 'gold', fRokinSouth, t0 + 0.45, t1 - 0.45, 3.02, 3.20, -0.05, 0.02);
      bar(acc, 'copper', fRokinSouth, tm - 0.04, tm + 0.04, 0.08, 2.75, -0.18, -0.06);
      // Upper white signage panel above Effectory lobby (y=3.9..6.15 m, proud 0.10 m)
      bar(acc, 'white', fRokinSouth, t0 + 0.06, t1 - 0.06, 3.92, 6.18, 0.0, 0.10);
    } else {
      // Upper lights: slim frame, centre mullion, the lit floor behind; the entrance bay carries the name on a dark board.
      dressMezzanine(fRokinSouth, t0, t1, RS_MEZZ_Y0, 6.32);
      for (const t of [t0 + 0.03, tm, t1 - 0.03]) bar(acc, 'copper', fRokinSouth, t - 0.03, t + 0.03, RS_MEZZ_Y0, 6.32, -0.18, -0.05);
      bar(acc, 'copper', fRokinSouth, t0, t1, 6.24, 6.32, -0.18, -0.05);
      if (i === 4) {
        bar(acc, 'dark', fRokinSouth, t0 + 0.04, t1 - 0.04, 3.50, 4.38, 0.0, 0.06);
        letters(fRokinSouth, 'PULL&BEAR', tm, 3.72, 0.46, t1 - t0 - 0.4, 0.06);
      }
    }
  }

  // Fill upper 18-bay curtain-wall slim mullions (glass already cut at -0.28)
  for (const [fy0, fy1] of upperFloors) {
    for (let i = 0; i < 18; i++) {
      const t0 = rsUpperMarginS + i * rsFinPitch + rsFinW / 2;
      const t1 = rsUpperMarginS + (i + 1) * rsFinPitch - rsFinW / 2;
      bar(acc, 'copper', fRokinSouth, t0 + 0.02, t1 - 0.02, fy0 + 0.72, fy0 + 0.78, -0.18, -0.08);
    }
  }

  // Prominent projecting dark charcoal-bronze vertical fins (19 fins across the 18 upper bays!)
  for (let i = 0; i <= 18; i++) {
    const tc = rsUpperMarginS + i * rsFinPitch;
    // Fins project 0.26 m proud of wall plane from y=6.60 to y=17.60
    bar(acc, 'copper', fRokinSouth, tc - 0.075, tc + 0.075, 6.58, Y_ROKIN_MAIN, 0.0, 0.26);
  }
  // Major ground-floor structural piers projecting 0.16 m proud (7 piers)
  for (let i = 0; i <= 6; i++) {
    const tc = rsMarginS + i * rsBayW;
    bar(acc, 'copper', fRokinSouth, tc - 0.15, tc + 0.15, 0.0, 6.65, 0.0, 0.16);
  }
  // Horizontal spandrel & cornice beams (projecting 0.20 m proud)
  bar(acc, 'copper', fRokinSouth, 0, fRokinSouth.L, 6.45, 6.75, 0.0, 0.20);
  bar(acc, 'copper', fRokinSouth, 0, fRokinSouth.L, 11.82, 12.26, 0.0, 0.20);
  bar(acc, 'copper', fRokinSouth, 0, fRokinSouth.L, 17.24, Y_ROKIN_MAIN + 0.06, 0.0, 0.24);

  // 1C. SIGNATURE SAWTOOTH GLAZED ROOF CLERESTORY (18 angled glass prisms along y = 17.60 .. 19.35 m!)
  for (let i = 0; i < 18; i++) {
    const t0 = rsUpperMarginS + i * rsFinPitch + 0.04;
    const t1 = rsUpperMarginS + (i + 1) * rsFinPitch - 0.04;
    const yBase = Y_ROKIN_MAIN;
    const yTop = Y_SAWTOOTH_TOP;
    // Angled sawtooth geometry: each prism projects forward on its north edge (o=-0.20) and recesses on its south edge (o=-0.75)
    const oA = -0.78;
    const oB = -0.22;
    const oBack = -1.45;
    // Angled east-facing glazed facet
    quad(acc, 'glass', fRokinSouth.P(t0, yBase, oA), fRokinSouth.P(t1, yBase, oB), fRokinSouth.P(t1, yTop, oB), fRokinSouth.P(t0, yTop, oA));
    // Short north-facing return facet (glazed)
    quad(acc, 'glass', fRokinSouth.P(t1, yBase, oB), fRokinSouth.P(t1, yBase, oA), fRokinSouth.P(t1, yTop, oA), fRokinSouth.P(t1, yTop, oB));
    // Top roof cap of sawtooth prism (slate)
    quad(acc, 'slate', fRokinSouth.P(t0, yTop, oA), fRokinSouth.P(t1, yTop, oB), fRokinSouth.P(t1, yTop, oBack), fRokinSouth.P(t0, yTop, oBack));
    // Crisp dark bronze mullions at leading edge & top cap
    solidBar(fRokinSouth, 'bronze', t1 - 0.05, t1 + 0.03, yBase, yTop + 0.06, oB - 0.04, oB + 0.06);
    solidBar(fRokinSouth, 'bronze', t0, t1, yTop - 0.05, yTop + 0.06, oB - 0.04, oB + 0.04);
  }
  // Rear closing wall behind sawtooth clerestory so no hollow gap from behind
  rect(acc, 'dark', fRokinSouth, rsUpperMarginS, fRokinSouth.L - rsUpperMarginN, Y_ROKIN_MAIN, Y_SAWTOOTH_TOP, -1.45);

  // =========================================================================
  // 2. PAPENBROEKSSTEEG ALLEY SLOT (z = -1.19 .. +1.28, x = 7.31 .. 15.43)
  // =========================================================================
  const ALLEY_SE: P2 = ROK_S_NE;          // [15.08, 1.283]
  const ALLEY_SW: P2 = [7.306, 1.163];
  const ALLEY_NW: P2 = [7.342, -1.234];
  const ALLEY_NE: P2 = [15.434, -1.127];

  // 2A. South wall of alley (w07-0, faces N ~1 deg, Pull&Bear dark bronze corner + glazed alley return)
  const fAlleySouth = outFace(ALLEY_SE, ALLEY_SW); // viewer-left=east, viewer-right=west, L=7.78 m
  const alleySOps: Op[] = [
    // Ground floor glazed alley bays (behind solid 1.5 m east corner pier)
    {t0: 1.55, t1: 4.35, y0: 0.05, y1: 6.25, depth: 0.22},
    {t0: 4.65, t1: 7.35, y0: 0.05, y1: 6.25, depth: 0.22},
    // Upper floor alley return windows (east of the skybridge, t=1.4..3.2 m)
    {t0: 1.45, t1: 3.10, y0: 6.90, y1: 11.85, depth: 0.22},
    {t0: 1.45, t1: 3.10, y0: 12.20, y1: 17.20, depth: 0.22},
  ];
  buildCutGridWall(fAlleySouth, 0, Y_ROKIN_MAIN, 'dark', alleySOps, {
    frameC: 'bronze',
    depth: 0.22,
    midTransomFrac: 0.65,
    midMullion: true,
  });
  bar(acc, 'bronze', fAlleySouth, 0, fAlleySouth.L, 17.30, Y_ROKIN_MAIN + 0.06, 0.0, 0.14);

  // 2B. North wall of alley (w06-181, faces S ~181 deg, Uniqlo pale granite corner pier + glazed alley return + red cubes!)
  const fAlleyNorth = outFace(ALLEY_NW, ALLEY_NE); // viewer-left=west, viewer-right=east, L=8.09 m
  const alleyNOps: Op[] = [
    // Ground floor glazed gallery along alley (west of the 2.2 m solid pale granite corner pier)
    {t0: 0.35, t1: 2.90, y0: 0.05, y1: 6.25, depth: 0.22},
    {t0: 3.15, t1: 5.75, y0: 0.05, y1: 6.25, depth: 0.22},
    // Upper recessed window next to skybridge (t=4.4..5.9 m)
    {t0: 4.45, t1: 5.85, y0: 6.95, y1: 11.85, depth: 0.22},
    {t0: 4.45, t1: 5.85, y0: 12.20, y1: 17.15, depth: 0.22},
  ];
  buildCutGridWall(fAlleyNorth, 0, Y_ROKIN_MAIN, 'stone', alleyNOps, {
    frameC: 'concrete',
    depth: 0.22,
    midTransomFrac: 0.62,
    midMullion: true,
  });
  // Stone cornice along north alley wall
  bar(acc, 'stone', fAlleyNorth, 0, fAlleyNorth.L, 17.30, Y_ROKIN_MAIN + 0.06, 0.0, 0.12);

  // SIGNATURE: Two stacked projecting red-orange UNIQLO lightboxes on the pale granite pier (y=8.2..12.2 m)
  // Seen clearly in w06-181, w09-97, w10-90, w14-92!
  const cubeT0 = fAlleyNorth.L - 1.70;
  const cubeT1 = fAlleyNorth.L - 0.35;
  // Upper cube (anchored flush at o0=0.0 so zero detached-part gap)
  solidBar(fAlleyNorth, 'red', cubeT0, cubeT1, 10.35, 11.75, 0.0, 1.15);
  // Lower cube (anchored flush at o0=0.0)
  solidBar(fAlleyNorth, 'red', cubeT0, cubeT1, 8.65, 10.05, 0.0, 1.15);
  // The logo on the cubes' street side (east) and the side facing the alley mouth (south)
  const cubeEast = outFace([fAlleyNorth.P(cubeT1, 0, 1.15)[0], fAlleyNorth.P(cubeT1, 0, 1.15)[2]], [fAlleyNorth.P(cubeT1, 0, 0)[0], fAlleyNorth.P(cubeT1, 0, 0)[2]]);
  for (const [yc, kind] of [[11.05, 'kana'], [9.35, 'latin']] as const) {
    uniqloSquare(acc, fAlleyNorth, (cubeT0 + cubeT1) / 2, yc, 1.35, 1.15, kind, true);
    uniqloSquare(acc, cubeEast, cubeEast.L / 2, yc, 1.1, 0, kind, true);
  }
  // Lower smaller red UNIQLO blade sign near ground entrance (y=4.1..5.1 m, anchored at o0=0.0)
  solidBar(fAlleyNorth, 'red', fAlleyNorth.L - 0.90, fAlleyNorth.L - 0.15, 4.15, 5.10, 0.0, 0.65);

  // 2C. Recessed back wall of alley slot (x = 7.3, faces E) + Upper Glazed Skybridge (y = 7.0 .. 17.6 m, x = 7.3 .. 12.2)
  const fAlleyBack = outFace(ALLEY_SW, ALLEY_NW); // L = 2.40 m, faces E
  buildCutGridWall(fAlleyBack, 0, 7.0, 'dark', [{t0: 0.2, t1: fAlleyBack.L - 0.2, y0: 0.05, y1: 6.5, depth: 0.20}], {
    frameC: 'bronze',
    depth: 0.20,
    midTransomFrac: 0.55,
  });
  // Glazed upper skybridge spanning the alley slot at x=12.2 m (recessed ~3 m back from Rokin street line!)
  const BRIDGE_S: P2 = [12.15, 1.22];
  const BRIDGE_N: P2 = [12.18, -1.17];
  const fBridge = outFace(BRIDGE_S, BRIDGE_N); // faces E, L = 2.39 m
  buildCutGridWall(fBridge, 7.0, Y_ROKIN_MAIN, 'bronze', [
    {t0: 0.18, t1: fBridge.L - 0.18, y0: 7.25, y1: 11.85, depth: 0.20},
    {t0: 0.18, t1: fBridge.L - 0.18, y0: 12.25, y1: 17.20, depth: 0.20},
  ], {frameC: 'bronze', depth: 0.20, midMullion: true});
  // Soffit underside of skybridge (y = 7.0 m) + flat roof of skybridge (y = 17.6 m)
  quad(acc, 'concrete', [ALLEY_SW[0], 7.0, ALLEY_SW[1]], [ALLEY_NW[0], 7.0, ALLEY_NW[1]], [BRIDGE_N[0], 7.0, BRIDGE_N[1]], [BRIDGE_S[0], 7.0, BRIDGE_S[1]]);
  addFlatRoof([ALLEY_SW, BRIDGE_S, BRIDGE_N, ALLEY_NW], Y_ROKIN_MAIN, 'slate');

  // =========================================================================
  // 3. EAST ROKIN NORTH WING — UNIQLO GRANITE FACADE (z = -9.21 .. -1.13)
  // =========================================================================
  const ROK_N_SE: P2 = ALLEY_NE;          // [15.434, -1.127]
  const ROK_N_NE: P2 = [16.324, -9.213];
  const fRokinNorth = outFace(ROK_N_SE, ROK_N_NE); // faces E ~96.3 deg, L = 8.135 m

  const rnOps: Op[] = [];
  // Double-height glazed Uniqlo entrance shopfront (y = 0.05 .. 6.42 m)
  const rnSidePier = 0.62;
  rnOps.push(bayOp(rnSidePier, fRokinNorth.L - rnSidePier, 3.45), mezzOp(rnSidePier, fRokinNorth.L - rnSidePier, 4.55, 6.42));
  declareBay(fRokinNorth, rnSidePier, fRokinNorth.L - rnSidePier, 3.45, 'stone', '#8f979b');

  // Two tall upper storeys: 6 narrow vertical glazed bays separated by 5 projecting granite fins!
  const rnUsable = fRokinNorth.L - rnSidePier * 2;
  const rnBayW = rnUsable / 6;
  const rnFinW = 0.36;
  const rnUpperFloors: [number, number][] = [
    [6.88, 11.82],
    [12.28, 17.18],
  ];
  for (const [fy0, fy1] of rnUpperFloors) {
    for (let i = 0; i < 6; i++) {
      const t0 = rnSidePier + i * rnBayW + rnFinW / 2;
      const t1 = rnSidePier + (i + 1) * rnBayW - rnFinW / 2;
      rnOps.push({t0, t1, y0: fy0, y1: fy1, depth: 0.16, back: 'glass'});
    }
  }

  cutWall(acc, fRokinNorth, 0, Y_ROKIN_MAIN, 'stone', rnOps);

  // Ground-floor Uniqlo entrance silver aluminum mullions, double doors, twin red UNIQLO squares (glass at -0.28)
  {
    const t0 = rnSidePier;
    const t1 = fRokinNorth.L - rnSidePier;
    const tm = (t0 + t1) / 2;
    dressMezzanine(fRokinNorth, t0, t1, 4.55, 6.42);
    bar(acc, 'blue', fRokinNorth, t0, t1, 3.45, 4.55, 0.0, 0.05);
    for (let k = 0; k <= 4; k++) {
      const tk = t0 + (t1 - t0) * (k / 4);
      bar(acc, 'concrete', fRokinNorth, tk - 0.045, tk + 0.045, 4.55, 6.40, -0.18, -0.05);
    }
    uniqloSquares(acc, fRokinNorth, tm, 4.0, 0.92, 0.05);
  }

  // Upper 6-bay granite-fin blue-grey spandrels at base of floor 2 (glass at -0.16)
  for (let fi = 0; fi < rnUpperFloors.length; fi++) {
    const [fy0] = rnUpperFloors[fi];
    if (fi === 0) {
      for (let i = 0; i < 6; i++) {
        const t0 = rnSidePier + i * rnBayW + rnFinW / 2;
        const t1 = rnSidePier + (i + 1) * rnBayW - rnFinW / 2;
        bar(acc, 'blue', fRokinNorth, t0 + 0.03, t1 - 0.03, fy0 + 0.03, fy0 + 1.05, -0.10, -0.02);
      }
    }
  }
  // 5 projecting pale cool-grey granite vertical fins + 2 wider outer piers (proud 0.12 m, sleek profile matching w07-0/w09-97)
  for (let i = 1; i < 6; i++) {
    const tc = rnSidePier + i * rnBayW;
    bar(acc, 'stone', fRokinNorth, tc - 0.09, tc + 0.09, 6.65, Y_ROKIN_MAIN, 0.0, 0.12);
  }
  bar(acc, 'stone', fRokinNorth, 0, rnSidePier, 0, Y_ROKIN_MAIN, 0.0, 0.10);
  bar(acc, 'stone', fRokinNorth, fRokinNorth.L - rnSidePier, fRokinNorth.L, 0, Y_ROKIN_MAIN, 0.0, 0.10);
  // Granite horizontal floor bands & parapet coping
  bar(acc, 'stone', fRokinNorth, 0, fRokinNorth.L, 6.45, 6.88, 0.0, 0.12);
  bar(acc, 'stone', fRokinNorth, 0, fRokinNorth.L, 11.82, 12.28, 0.0, 0.12);
  bar(acc, 'stone', fRokinNorth, 0, fRokinNorth.L, 17.18, Y_ROKIN_MAIN + 0.06, 0.0, 0.14);

  // Recessed penthouse tier behind Rokin North Wing + bridge span across Papenbroekssteeg (z = -9.35..+1.22)
  // so it meets the Rokin South Wing cleanly with no sky notch over the alley (matching w10-90 / w14-92 panoramas)
  const RN_PENT_MID: P2 = [13.5, -1.15];
  const RN_PENT_SE: P2 = [13.5, 1.22];
  const RN_PENT_NE: P2 = [14.2, -9.35];
  const fRokinNorthPent = outFace(RN_PENT_MID, RN_PENT_NE);
  const rnPentOps: Op[] = [];
  for (let i = 0; i < 5; i++) {
    const pw = (fRokinNorthPent.L - 0.8) / 5;
    rnPentOps.push({t0: 0.4 + i * pw + 0.10, t1: 0.4 + (i + 1) * pw - 0.10, y0: Y_ROKIN_MAIN + 0.25, y1: Y_COURT_MID - 0.35, depth: 0.20});
  }
  buildCutGridWall(fRokinNorthPent, Y_ROKIN_MAIN, Y_COURT_MID, 'stone', rnPentOps, {frameC: 'concrete', depth: 0.20});
  // Bridge span closing the sky notch over Papenbroekssteeg (z = -1.15..+1.22, y = 17.6..20.85 m)
  const fAlleyPent = outFace(RN_PENT_SE, RN_PENT_MID);
  buildCutGridWall(fAlleyPent, Y_ROKIN_MAIN, Y_COURT_MID, 'stone', [
    {t0: 0.45, t1: fAlleyPent.L - 0.45, y0: Y_ROKIN_MAIN + 0.35, y1: Y_COURT_MID - 0.40, depth: 0.16},
  ], {frameC: 'concrete', depth: 0.16});
  // South return closing the penthouse at the Rokin South Wing junction (z = 1.22, x = 11.2..13.5)
  const fRNPentS = outFace([11.2, 1.22], RN_PENT_SE);
  rect(acc, 'stone', fRNPentS, 0, fRNPentS.L, Y_ROKIN_MAIN, Y_COURT_MID, 0);
  // Underside soffit of the overhanging bridge penthouse at y = 17.60 m (x = 12.15..13.5, z = -1.15..1.22)
  quad(acc, 'concrete', [BRIDGE_S[0], Y_ROKIN_MAIN, BRIDGE_S[1]], [BRIDGE_N[0], Y_ROKIN_MAIN, BRIDGE_N[1]], [RN_PENT_MID[0], Y_ROKIN_MAIN, RN_PENT_MID[1]], [RN_PENT_SE[0], Y_ROKIN_MAIN, RN_PENT_SE[1]]);

  // =========================================================================
  // 4. WEST KALVERSTRAAT NORTH WING — UNIQLO GRANITE FACADE (z = -17.47 .. -1.68)
  // =========================================================================
  const KAL_N_NW: P2 = [-25.266, -17.467];
  const KAL_N_SW: P2 = [-25.455, -1.677];
  const fKalverNorth = outFace(KAL_N_NW, KAL_N_SW); // faces W ~270.7 deg, L = 15.791 m

  const knOps: Op[] = [];
  const knSidePier = 0.55;
  // Double-height glazed shopfront (y = 0.05 .. 6.30 m)
  knOps.push(bayOp(knSidePier, fKalverNorth.L - knSidePier, 3.30), mezzOp(knSidePier, fKalverNorth.L - knSidePier, 4.32, 6.30));
  declareBay(fKalverNorth, knSidePier, fKalverNorth.L - knSidePier, 3.30, 'stone', '#8f979b');
  // Floor 2: 10 tall vertical glazed bays separated by 9 projecting pale granite piers!
  const knUsable = fKalverNorth.L - knSidePier * 2;
  const knBayW = knUsable / 10;
  const knPierW = 0.38;
  for (let i = 0; i < 10; i++) {
    const t0 = knSidePier + i * knBayW + knPierW / 2;
    const t1 = knSidePier + (i + 1) * knBayW - knPierW / 2;
    knOps.push({t0, t1, y0: 6.72, y1: 12.48, depth: 0.28, back: 'glass'});
  }

  cutWall(acc, fKalverNorth, 0, Y_KALVER_MAIN, 'stone', knOps);

  // Kalverstraat Uniqlo ground-floor blue-grey fascia band, entrance doors & twin red UNIQLO squares (glass at -0.28)
  {
    const t0 = knSidePier;
    const t1 = fKalverNorth.L - knSidePier;
    const tm = (t0 + t1) / 2;
    dressMezzanine(fKalverNorth, t0, t1, 4.32, 6.30);
    bar(acc, 'blue', fKalverNorth, t0, t1, 3.30, 4.32, 0.0, 0.05);
    for (const y of [3.30, 4.28]) bar(acc, 'concrete', fKalverNorth, t0, t1, y, y + 0.05, 0.05, 0.08);
    for (let k = 0; k <= 5; k++) {
      const tk = t0 + (t1 - t0) * (k / 5);
      bar(acc, 'concrete', fKalverNorth, tk - 0.045, tk + 0.045, 4.32, 6.28, -0.18, -0.05);
    }
    uniqloSquares(acc, fKalverNorth, tm, 3.82, 0.9, 0.05);
  }
  // Floor 2 dark lower spandrel panels + 9 projecting pale granite piers (proud 0.28 m)
  for (let i = 0; i < 10; i++) {
    const t0 = knSidePier + i * knBayW + knPierW / 2;
    const t1 = knSidePier + (i + 1) * knBayW - knPierW / 2;
    bar(acc, 'dark', fKalverNorth, t0 + 0.03, t1 - 0.03, 6.75, 7.65, -0.18, -0.08);
  }
  for (let i = 1; i < 10; i++) {
    const tc = knSidePier + i * knBayW;
    bar(acc, 'stone', fKalverNorth, tc - 0.14, tc + 0.14, 6.65, Y_KALVER_MAIN, 0.0, 0.28);
  }
  bar(acc, 'stone', fKalverNorth, 0, fKalverNorth.L, 6.32, 6.72, 0.0, 0.24);
  bar(acc, 'stone', fKalverNorth, 0, fKalverNorth.L, 12.50, Y_KALVER_MAIN + 0.06, 0.0, 0.26);

  // Kalverstraat North Wing Setback Tier 1 (x = -24.25, recessed 1.1 m, y = 12.90 .. 17.60 m, 10 glazed bays!)
  const KAL_N_S1_NW: P2 = [-24.15, -17.42];
  const KAL_N_S1_SW: P2 = [-24.34, -1.66];
  const fKalverNorthS1 = outFace(KAL_N_S1_NW, KAL_N_S1_SW);
  const knS1Ops: Op[] = [];
  for (let i = 0; i < 10; i++) {
    const t0 = knSidePier + i * knBayW + knPierW / 2;
    const t1 = knSidePier + (i + 1) * knBayW - knPierW / 2;
    knS1Ops.push({t0, t1, y0: Y_KALVER_MAIN + 0.22, y1: Y_ROKIN_MAIN - 0.35, depth: 0.22});
  }
  buildCutGridWall(fKalverNorthS1, Y_KALVER_MAIN, Y_ROKIN_MAIN, 'stone', knS1Ops, {frameC: 'concrete', depth: 0.22});
  bar(acc, 'stone', fKalverNorthS1, 0, fKalverNorthS1.L, Y_ROKIN_MAIN - 0.32, Y_ROKIN_MAIN + 0.06, 0.0, 0.18);
  // Roof ledge between main cornice and setback 1
  addFlatRoof([KAL_N_NW, KAL_N_SW, KAL_N_S1_SW, KAL_N_S1_NW], Y_KALVER_MAIN, 'slate');

  // Kalverstraat North Wing Deep Core Step (x = -21.5, y = 17.60 .. 24.00 m, matching 3DBAG roof poly 14)
  const KAL_N_CORE_NW: P2 = [-21.5, -17.30];
  const KAL_N_CORE_SW: P2 = [-21.5, -1.62];
  const fKalverNorthCore = outFace(KAL_N_CORE_NW, KAL_N_CORE_SW);
  buildCourtyardOfficeWall(fKalverNorthCore, Y_ROKIN_MAIN, Y_CORE_TOP, 8, 'concrete');
  addFlatRoof([KAL_N_S1_NW, KAL_N_S1_SW, KAL_N_CORE_SW, KAL_N_CORE_NW], Y_ROKIN_MAIN, 'slate');

  // =========================================================================
  // 5. WEST KALVERSTRAAT SOUTH WING — PULL&BEAR (z = 8.25 .. 13.15)
  // =========================================================================
  const KAL_S_NW: P2 = [-25.886, 8.250];
  const KAL_S_SW: P2 = [-26.120, 13.147];
  const fKalverSouth = outFace(KAL_S_NW, KAL_S_SW); // faces W ~272.7 deg, L = 4.903 m

  const ksOps: Op[] = [];
  const ksSide = 0.28;
  // Double-height 4-pane Pull&Bear shopfront (y = 0.05 .. 6.32 m)
  ksOps.push(bayOp(ksSide, fKalverSouth.L - ksSide, 3.25), mezzOp(ksSide, fKalverSouth.L - ksSide, 4.05, 6.32));
  declareBay(fKalverSouth, ksSide, fKalverSouth.L - ksSide, 3.25, 'bronze', '#2f3133');
  // Floor 2: 5 tall narrow glazed bays with dark charcoal-bronze fins
  const ksUsable = fKalverSouth.L - ksSide * 2;
  const ksBayW = ksUsable / 5;
  for (let i = 0; i < 5; i++) {
    const t0 = ksSide + i * ksBayW + 0.17;
    const t1 = ksSide + (i + 1) * ksBayW - 0.17;
    ksOps.push({t0, t1, y0: 6.68, y1: 12.50, depth: 0.24, back: 'glass'});
  }

  cutWall(acc, fKalverSouth, 0, Y_KALVER_MAIN, 'bronze', ksOps);
  // Ground shopfront 4 vertical panes + Pull&Bear dark fascia + white blade sign (glass at -0.24)
  {
    const t0 = ksSide;
    const t1 = fKalverSouth.L - ksSide;
    dressMezzanine(fKalverSouth, t0, t1, 4.05, 6.32);
    for (let k = 0; k <= 4; k++) {
      const tk = t0 + (t1 - t0) * (k / 4);
      bar(acc, 'copper', fKalverSouth, tk - 0.035, tk + 0.035, 4.05, 6.30, -0.16, -0.04);
    }
    bar(acc, 'dark', fKalverSouth, t0, t0 + 2.6, 3.28, 4.02, 0.0, 0.06);
    letters(fKalverSouth, 'PULL&BEAR', t0 + 1.3, 3.47, 0.38, 2.3, 0.06);
    // Projecting pale PULL&BEAR blade sign at south corner pier (y=5.6..6.1 m, anchored flush at o0=0.0)
    solidBar(fKalverSouth, 'stone', fKalverSouth.L - 0.24, fKalverSouth.L - 0.08, 5.55, 6.08, 0.0, 0.72);
  }
  for (let i = 0; i < 5; i++) {
    const t0 = ksSide + i * ksBayW + 0.17;
    const t1 = ksSide + (i + 1) * ksBayW - 0.17;
    bar(acc, 'copper', fKalverSouth, t0 + 0.02, t1 - 0.02, 7.55, 7.62, -0.15, -0.06);
  }
  for (let i = 0; i <= 5; i++) {
    const tc = ksSide + i * ksBayW;
    bar(acc, 'copper', fKalverSouth, tc - 0.065, tc + 0.065, 6.55, Y_KALVER_MAIN, 0.0, 0.22);
  }
  bar(acc, 'copper', fKalverSouth, 0, fKalverSouth.L, 6.35, 6.68, 0.0, 0.18);
  bar(acc, 'copper', fKalverSouth, 0, fKalverSouth.L, 12.52, Y_KALVER_MAIN + 0.06, 0.0, 0.20);

  // Kalverstraat South Wing Setback Tier 1 (recessed 1.2 m, y = 12.90 .. 17.60 m, 5 glazed bays)
  const KAL_S_S1_NW: P2 = [-24.65, 8.26];
  const KAL_S_S1_SW: P2 = [-24.85, 13.15];
  const fKalverSouthS1 = outFace(KAL_S_S1_NW, KAL_S_S1_SW);
  const ksS1Ops: Op[] = [];
  for (let i = 0; i < 5; i++) {
    const t0 = ksSide + i * ksBayW + 0.13;
    const t1 = ksSide + (i + 1) * ksBayW - 0.13;
    ksS1Ops.push({t0, t1, y0: Y_KALVER_MAIN + 0.20, y1: Y_ROKIN_MAIN - 0.35, depth: 0.20});
  }
  buildCutGridWall(fKalverSouthS1, Y_KALVER_MAIN, Y_ROKIN_MAIN, 'bronze', ksS1Ops, {frameC: 'copper', depth: 0.20});
  addFlatRoof([KAL_S_NW, KAL_S_SW, KAL_S_S1_SW, KAL_S_S1_NW], Y_KALVER_MAIN, 'slate');

  // Kalverstraat South Wing Rear Step (x = -21.5, y = 17.60 .. 20.85 m)
  const KAL_S_CORE_NW: P2 = [-21.5, 8.30];
  const KAL_S_CORE_SW: P2 = [-21.5, 13.18];
  const fKalverSouthCore = outFace(KAL_S_CORE_NW, KAL_S_CORE_SW);
  buildCourtyardOfficeWall(fKalverSouthCore, Y_ROKIN_MAIN, Y_COURT_MID, 3, 'concrete');
  addFlatRoof([KAL_S_S1_NW, KAL_S_S1_SW, KAL_S_CORE_SW, KAL_S_CORE_NW], Y_ROKIN_MAIN, 'slate');

  // =========================================================================
  // 6. INTERIOR COURTYARD & REAR EXPOSED WALLS (all cut-in openings, marked inferred)
  // =========================================================================
  // Exact BAG coordinates around the enclosed western courtyard and rear lightwells:
  const CW_N_W: P2 = [-9.746, -1.457];
  const CW_N_IN: P2 = [-9.728, -2.717];
  const CW_NE: P2 = [-1.405, -2.605];
  const CW_SE: P2 = [-1.467, 9.436];
  const CW_S_IN: P2 = [-9.850, 9.361];
  const CW_S_W: P2 = [-9.841, 8.379];

  // w05-181: Courtyard north wall facing S (CW_N_IN -> CW_NE, L=8.32 m)
  buildCourtyardOfficeWall(outFace(CW_N_IN, CW_NE), 0, Y_COURT_MID, 4, 'concrete');
  // w02-270: Courtyard main east wall facing W (CW_NE -> CW_SE, L=12.04 m)
  buildCourtyardOfficeWall(outFace(CW_NE, CW_SE), 0, Y_COURT_MID, 6, 'concrete');
  // w04-0: Courtyard south wall facing N (CW_SE -> CW_S_IN, L=8.38 m)
  buildCourtyardOfficeWall(outFace(CW_SE, CW_S_IN), 0, Y_COURT_MID, 4, 'concrete');
  // Short return segments closing courtyard corners
  rect(acc, 'concrete', outFace(CW_N_W, CW_N_IN), 0, outFace(CW_N_W, CW_N_IN).L, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace(CW_S_IN, CW_S_W), 0, outFace(CW_S_IN, CW_S_W).L, 0, Y_COURT_MID, 0);

  // w03-270: Rear south-west wall facing W ([-0.843, 12.305] -> [-0.901, 23.721], L=11.42 m)
  const SW_REAR_N: P2 = [-0.843, 12.305];
  const SW_REAR_S: P2 = [-0.903, 23.721];
  buildCourtyardOfficeWall(outFace(SW_REAR_N, SW_REAR_S), 0, Y_CORE_TOP, 5, 'concrete');

  // w13-180: Rear south lightwell wall facing S ([-9.871, 11.74] -> [-5.517, 11.779], L=4.35 m)
  const RL_SW: P2 = [-9.871, 11.740];
  const RL_SE: P2 = [-5.517, 11.779];
  buildCourtyardOfficeWall(outFace(RL_SW, RL_SE), 0, Y_COURT_MID, 2, 'concrete');

  // w08-90: Rear north lightwell east-facing wall ([-9.644, -8.978] -> [-9.538, -16.801], L=7.82 m)
  const NL_SE: P2 = [-9.644, -8.978];
  const NL_NE: P2 = [-9.538, -16.801];
  buildCourtyardOfficeWall(outFace(NL_SE, NL_NE), 0, Y_COURT_MID, 4, 'concrete');

  // Semicircular north staircase rotunda (exact BAG arc: ring[22] [-4.963, -12.033] around to ring[54] [-8.06, -12.117])
  // Built cleanly from the exact BAG arc vertices!
  {
    const rotPts: P2[] = [];
    // Include straight side arms [-5.004, -8.915] -> arc -> [-8.104, -8.957]
    rotPts.push([-5.004, -8.915]);
    for (let i = 23; i <= 54; i += 2) {
      rotPts.push(ring[i]);
    }
    rotPts.push([-8.104, -8.957]);
    // Outer wall of rotunda (y = 0 .. 12.80 m matching 3DBAG roof poly 22)
    for (let i = 0; i < rotPts.length - 1; i++) {
      const fSeg = outFace(rotPts[i], rotPts[i + 1]);
      if (fSeg.L > 0.05) {
        // Vertical staircase glazing strips on the central arc facets
        if (i >= 4 && i <= rotPts.length - 6 && i % 2 === 0 && fSeg.L > 0.35) {
          buildCutGridWall(fSeg, 0, 12.80, 'concrete', [
            {t0: 0.08, t1: fSeg.L - 0.08, y0: 2.5, y1: 11.6, depth: 0.14},
          ], {frameC: 'bronze', depth: 0.14});
        } else {
          rect(acc, 'concrete', fSeg, 0, fSeg.L, 0, 12.80, 0);
        }
      }
    }
    addFlatRoof(rotPts, 12.80, 'slate');
    // Upper stair core behind the semicircular arc (x = -8.1..-5.0, z = -12.0..-8.9, y = 12.80..20.85 m)
    const fRotN = outFace([-5.00, -11.95], [-8.06, -11.95]);
    buildCourtyardOfficeWall(fRotN, 12.80, Y_COURT_MID, 2, 'concrete');
    rect(acc, 'concrete', outFace([-5.00, -8.92], [-5.00, -11.95]), 0, 3.03, 12.80, Y_COURT_MID, 0);
    rect(acc, 'concrete', outFace([-8.06, -11.95], [-8.10, -8.96]), 0, 2.99, 12.80, Y_COURT_MID, 0);
    addFlatRoof([[-5.00, -8.92], [-5.00, -11.95], [-8.06, -11.95], [-8.10, -8.96]], Y_COURT_MID, 'slate');
  }

  // Short north rear walls flanking the rotunda
  rect(acc, 'concrete', outFace([-1.933, -8.874], [-5.004, -8.915]), 0, 3.07, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-8.104, -8.957], [-9.644, -8.978]), 0, 1.54, 0, Y_COURT_MID, 0);

  // =========================================================================
  // 7. PARTY WALLS (abutting neighbouring BAG pands — declared in rokin-plaza-spec.json)
  // =========================================================================
  // 7A. South party wall on Rokin (abuts Dilbar 0363100012175344, h=14.58 m)
  // Visible above Dilbar on Rokin as dark charcoal flank (y=0..17.6 front, y=17.6..24.0 core behind x=11.0)
  const ROK_S_CORE_S: P2 = [11.0, 23.80];
  rect(acc, 'dark', outFace(ROK_S_CORE_S, ROK_S_SE), 0, outFace(ROK_S_CORE_S, ROK_S_SE).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'concrete', outFace(SW_REAR_S, ROK_S_CORE_S), 0, outFace(SW_REAR_S, ROK_S_CORE_S).L, 0, Y_CORE_TOP, 0);

  // 7B. North party wall on Rokin (abuts Rokin 8 0363100012175381, h=17.54 m)
  const ROK_N_CORE_N: P2 = [10.3, -9.47];
  const ROK_N_NW: P2 = [-1.886, -9.985];
  rect(acc, 'stone', outFace(ROK_N_NE, ROK_N_CORE_N), 0, outFace(ROK_N_NE, ROK_N_CORE_N).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'stone', outFace(RN_PENT_NE, ROK_N_CORE_N), 0, outFace(RN_PENT_NE, ROK_N_CORE_N).L, Y_ROKIN_MAIN, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace(ROK_N_CORE_N, ROK_N_NW), 0, outFace(ROK_N_CORE_N, ROK_N_NW).L, 0, Y_CORE_TOP, 0);
  rect(acc, 'concrete', outFace(ROK_N_NW, [-1.933, -8.874]), 0, 1.11, 0, Y_COURT_MID, 0);

  // 7C. North party wall on Kalverstraat (abuts 0363100012175385, h=15.52 m)
  rect(acc, 'stone', outFace(KAL_N_S1_NW, KAL_N_NW), 0, outFace(KAL_N_S1_NW, KAL_N_NW).L, 0, Y_KALVER_MAIN, 0);
  rect(acc, 'stone', outFace(KAL_N_CORE_NW, KAL_N_S1_NW), 0, outFace(KAL_N_CORE_NW, KAL_N_S1_NW).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'concrete', outFace(NL_NE, KAL_N_CORE_NW), 0, outFace(NL_NE, KAL_N_CORE_NW).L, 0, Y_CORE_TOP, 0);

  // 7D. South party wall of Kalverstraat North Wing (abuts 0363100012175386, h=20.35 m)
  rect(acc, 'stone', outFace(KAL_N_SW, KAL_N_S1_SW), 0, outFace(KAL_N_SW, KAL_N_S1_SW).L, 0, Y_KALVER_MAIN, 0);
  rect(acc, 'stone', outFace(KAL_N_S1_SW, KAL_N_CORE_SW), 0, outFace(KAL_N_S1_SW, KAL_N_CORE_SW).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'concrete', outFace(KAL_N_CORE_SW, CW_N_W), 0, outFace(KAL_N_CORE_SW, CW_N_W).L, 0, Y_CORE_TOP, 0);

  // 7E. North party wall of Kalverstraat South Wing (abuts 0363100012167575, h=21.76 m)
  rect(acc, 'dark', outFace(KAL_S_S1_NW, KAL_S_NW), 0, outFace(KAL_S_S1_NW, KAL_S_NW).L, 0, Y_KALVER_MAIN, 0);
  rect(acc, 'dark', outFace(KAL_S_CORE_NW, KAL_S_S1_NW), 0, outFace(KAL_S_CORE_NW, KAL_S_S1_NW).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'concrete', outFace(CW_S_W, KAL_S_CORE_NW), 0, outFace(CW_S_W, KAL_S_CORE_NW).L, 0, Y_COURT_MID, 0);

  // 7F. South party wall of Kalverstraat South Wing (abuts 0363100012175342 h=10.04 m & 0363100012175310 h=23.65 m)
  const KS_SOUTH_END: P2 = [-6.933, 13.247];
  rect(acc, 'dark', outFace(KAL_S_SW, KAL_S_S1_SW), 0, outFace(KAL_S_SW, KAL_S_S1_SW).L, 0, Y_KALVER_MAIN, 0);
  rect(acc, 'dark', outFace(KAL_S_S1_SW, KAL_S_CORE_SW), 0, outFace(KAL_S_S1_SW, KAL_S_CORE_SW).L, 0, Y_ROKIN_MAIN, 0);
  rect(acc, 'concrete', outFace(KAL_S_CORE_SW, KS_SOUTH_END), 0, outFace(KAL_S_CORE_SW, KS_SOUTH_END).L, 0, Y_COURT_MID, 0);
  // Short rear jog connecting Kalverstraat south wing to main south-west rear wall
  rect(acc, 'concrete', outFace(KS_SOUTH_END, [-6.947, 12.249]), 0, 1.00, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-6.947, 12.249], [-9.875, 12.222]), 0, 2.93, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-9.875, 12.222], RL_SW), 0, 0.48, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace(RL_SE, [-5.508, 10.796]), 0, 0.98, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-5.508, 10.796], [-2.408, 10.825]), 0, 3.10, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-2.408, 10.825], [-2.416, 11.807]), 0, 0.98, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-2.416, 11.807], [-0.841, 11.821]), 0, 1.58, 0, Y_COURT_MID, 0);
  rect(acc, 'concrete', outFace([-0.841, 11.821], SW_REAR_N), 0, 0.48, 0, Y_COURT_MID, 0);

  // =========================================================================
  // 8. UPPER STEPPED CORE WALLS & FLAT ROOFS (matching 3DBAG LoD2.2 roof levels)
  // =========================================================================
  // 8A. Rokin South Wing front terrace roof (x = 11.0 .. 15.1, z = 1.28 .. 23.82, y = 17.60 m)
  const RS_CORE_NE: P2 = [11.2, 1.22];
  addFlatRoof([ROK_S_SE, ROK_S_NE, RS_CORE_NE, ROK_S_CORE_S], Y_ROKIN_MAIN, 'slate');

  // East face of the 24.0 m South-Central Core rising behind the Rokin South Wing sawtooth (pale cool-grey concrete matching panoramas)
  const fSouthCoreE = outFace(ROK_S_CORE_S, RS_CORE_NE);
  buildCourtyardOfficeWall(fSouthCoreE, Y_ROKIN_MAIN, Y_CORE_TOP, 10, 'concrete');
  // North face of the 24.0 m South-Central Core facing the alley slot above the skybridge (z=1.22, x=7.3..11.2, y=17.6..24.0 m)
  const fSouthCoreN = outFace(RS_CORE_NE, ALLEY_SW);
  buildCourtyardOfficeWall(fSouthCoreN, Y_ROKIN_MAIN, Y_CORE_TOP, 2, 'concrete');

  // 8B. Rokin North Wing front terrace roof (x = 13.5..16.3, z = -9.2..-1.1, y = 17.60 m)
  addFlatRoof([ROK_N_SE, ROK_N_NE, RN_PENT_NE, RN_PENT_MID], Y_ROKIN_MAIN, 'slate');
  // Rokin North Wing + Papenbroekssteeg bridge penthouse roof (x = 10.3..14.2, z = -9.5..+1.22, y = 20.85 m)
  addFlatRoof([RN_PENT_MID, RN_PENT_NE, ROK_N_CORE_N, [10.3, -1.18]], Y_COURT_MID, 'slate');
  addFlatRoof([RN_PENT_SE, RN_PENT_MID, [10.3, -1.18], [11.2, 1.22]], Y_COURT_MID, 'slate');
  // East face of 24.0 m North-Central Core rising at x = 10.3 (y = 20.85 .. 24.00 m)
  const fNorthCoreE = outFace([10.3, -1.18], ROK_N_CORE_N);
  buildCourtyardOfficeWall(fNorthCoreE, Y_COURT_MID, Y_CORE_TOP, 4, 'concrete');

  // 8C. Main 24.0 m Core Roofs (South-Central + North-Central + Kalverstraat North Deep Core)
  // South-Central Core roof (x = -0.9..11.2, z = -1.2..23.8, y = 24.0 m)
  addFlatRoof([SW_REAR_S, ROK_S_CORE_S, RS_CORE_NE, [7.31, 1.16], [7.34, -1.23], [-1.41, -2.60], [-1.47, 9.44], [-0.84, 12.30]], Y_CORE_TOP, 'slate');
  // Step wall on West side of South-Central Core above the 20.85 m courtyard wings (y = 20.85 .. 24.0 m)
  buildCourtyardOfficeWall(outFace([-1.41, -2.60], [-1.47, 9.44]), Y_COURT_MID, Y_CORE_TOP, 6, 'concrete');

  // North-Central Core roof (x = -1.9..10.3, z = -9.9..-1.2, y = 24.0 m)
  addFlatRoof([[10.3, -1.18], ROK_N_CORE_N, ROK_N_NW, [-1.41, -2.60]], Y_CORE_TOP, 'slate');
  // West face of North-Central Core above 20.85 m (x ≈ -1.6, z = -9.9..-2.6, y = 20.85..24.0 m)
  buildCourtyardOfficeWall(outFace(ROK_N_NW, [-1.41, -2.60]), Y_COURT_MID, Y_CORE_TOP, 3, 'concrete');

  // Kalverstraat North Deep Core roof (x = -21.5..-9.6, z = -17.3..-1.5, y = 24.0 m)
  addFlatRoof([KAL_N_CORE_NW, KAL_N_CORE_SW, CW_N_W, NL_SE, NL_NE], Y_CORE_TOP, 'slate');
  // East step wall of Kalverstraat North Deep Core above 20.85 m (x = -9.6, z = -16.8..-1.5)
  buildCourtyardOfficeWall(outFace(CW_N_W, NL_NE), Y_COURT_MID, Y_CORE_TOP, 6, 'concrete');

  // Mid-height 20.85 m courtyard wing roofs (north arm & south arm)
  addFlatRoof([CW_N_W, CW_N_IN, CW_NE, ROK_N_NW, [-1.933, -8.874], [-9.644, -8.978]], Y_COURT_MID, 'slate');
  addFlatRoof([KAL_S_CORE_NW, KAL_S_CORE_SW, KS_SOUTH_END, [-6.947, 12.249], RL_SW, RL_SE, [-5.508, 10.796], [-2.408, 10.825], [-2.416, 11.807], [-0.841, 11.821], CW_SE, CW_S_IN, CW_S_W], Y_COURT_MID, 'slate');

  // 8D. Central Rooftop Mechanical Penthouse / Plant Screen (3DBAG roof poly 17: y = 24.0 .. 27.15 m)
  // Grounded cleanly to Y_COURT_MID (20.85 m) so its west end sits solidly on the courtyard roof with zero floating gap!
  addBoxWorld('concrete', -11.5, 8.2, Y_COURT_MID, Y_PENT_TOP, -8.4, -2.0);
  addBoxWorld('slate', -11.6, 8.3, Y_PENT_TOP, Y_PENT_TOP + 0.18, -8.5, -1.9);
  // Secondary rooftop lift overrun / plant enclosure on south-central core (3DBAG roof poly 6: x=0.7..3.9, z=15.6..19.7, y=25.05 m)
  addBoxWorld('concrete', 0.8, 4.0, Y_CORE_TOP, 25.05, 15.6, 19.7);
  addBoxWorld('slate', 0.7, 4.1, 25.05, 25.20, 15.5, 19.8);

  acc.flush();
}
