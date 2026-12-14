import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {poly, put, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {profiledRibs, type RibOpening} from '../../src/canalRecall/landmarks/profiledCladding';
import source from './squash-city-footprints.json';
import lettering from './squash-city-lettering.json';

/**
 * Squash City (SportCity Squash City), Ketelmakerstraat 6 (with historic boilerhouse front at Ketelmakerstraat 4),
 * BAG pand 0363100012175054 (1998 conversion/hall + 19th-century industrial boilerhouse along Bickersgracht).
 *
 * Built on the exact 25-vertex BAG footprint and 159-surface 3DBAG LoD2.2 shell (CC0 / CC BY 4.0), dressed from
 * Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - w06-94 (recording_2025-06-17_10-48-55_01016): stepped dark-charcoal mansard crown with 3D white SquashCity
 *    channel lettering + lunging squash-player and racket-swoop emblem + 4 gooseneck spotlight arms, 3+3 shoulder
 *    corbel blocks, profiled vertical white corrugated facade, braced 2-bay upper gallery window, ribbed charcoal
 *    mid-band with 8 steel cross-tie anchors, and 6-bay white-framed hipped-roof café conservatory.
 *  - w04-97 (recording_2025-06-17_10-48-55_01013): WELKOM recessed glazed entrance and 15.33 m white corrugated
 *    north-east pitched gable wing with deep recessed glass-railed upper loggia balcony, paired dark louvres, and
 *    angled dark-charcoal ground bike/service screen.
 *  - w02-185 (TMX7316010203-002938_pano_0011_000151): 33.6 m south railway-facing hall wall with 14 steel-framed
 *    lower bays, vertical corrugated upper cladding, 16 overhanging dark cantilever eaves corbels, and projecting
 *    white/red/charcoal SquashCity lightbox sign.
 *  - w05-281 (recording_2025-06-17_11-17-15_00108): historic 19th-century brick boilerhouse west gable along
 *    Bickersgracht with 3 crenellated brick turrets + inlaid stone crosses, stepped stone rake blocks, horizontal
 *    buff speklagen bands, 3 segmental-arched multi-pane steel industrial windows, vandebron lettering, and dark
 *    double boilerhouse portal.
 */

type Cmd = {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number};
type Colour = Parameters<BuildingTools['add']>[1];

const MIN_PT = 0.005;

function cmdShapes(cmds: Cmd[]): T.Shape[] {
  const p = new T.ShapePath();
  for (const c of cmds) {
    if (c.type === 'M') p.moveTo(c.x!, c.y!);
    else if (c.type === 'L') p.lineTo(c.x!, c.y!);
    else if (c.type === 'Q') p.quadraticCurveTo(c.x1!, c.y1!, c.x!, c.y!);
    else if (c.type === 'C') p.bezierCurveTo(c.x1!, c.y1!, c.x2!, c.y2!, c.x!, c.y!);
    else if (c.type === 'Z') p.currentPath?.closePath();
  }
  return p.toShapes(false);
}

/**
 * Extrude the 4 groups of the SquashCity wordmark + lunging squash-player + diagonal racket-swoop in 3D relief,
 * sharing a single bounding box so all parts align seamlessly across color combinations.
 */
function addSquashCityLogo(
  b: BuildingTools,
  f: Frame,
  tCenter: number,
  yBottom: number,
  out: number,
  targetWidth: number,
  depth: number,
  colours: {squash: Colour; cAndTy: Colour; player: Colour; swoop: Colour},
) {
  const groups = lettering.groups as Record<'squash' | 'cAndTy' | 'player' | 'swoop', Cmd[]>;
  const extracted = (['squash', 'cAndTy', 'player', 'swoop'] as const).map(key => ({
    key,
    outlines: cmdShapes(groups[key]).map(s => s.extractPoints(5)),
  }));

  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const g of extracted) {
    for (const o of g.outlines) {
      for (const pt of o.shape) {
        x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x);
        y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y);
      }
    }
  }
  const scale = targetWidth / (x1 - x0);
  const cx = (x0 + x1) / 2;

  const clean = (pts: T.Vector2[]) => {
    const res: T.Vector2[] = [];
    for (const pt of pts) {
      const q = new T.Vector2((pt.x - cx) * scale, (pt.y - y0) * scale);
      if (!res.length || q.distanceTo(res[res.length - 1]) >= MIN_PT) res.push(q);
    }
    while (res.length > 2 && res[0].distanceTo(res[res.length - 1]) < MIN_PT) res.pop();
    return res.length >= 3 ? res : null;
  };

  for (const g of extracted) {
    const shapes: T.Shape[] = [];
    for (const o of g.outlines) {
      const pts = clean(o.shape);
      if (!pts) continue;
      const sh = new T.Shape(pts);
      for (const h of o.holes) {
        const hp = clean(h);
        if (hp) sh.holes.push(new T.Path(hp));
      }
      shapes.push(sh);
    }
    if (!shapes.length) continue;
    // Step the racket swoop 1.5 cm prouder so crossing triangles never share a plane with C's lower jaw
    const extraDepth = g.key === 'swoop' ? 0.018 : g.key === 'player' ? 0.008 : 0;
    const geom = new T.ExtrudeGeometry(shapes, {
      depth: depth + extraDepth,
      bevelEnabled: false,
      curveSegments: 2,
    });
    put(b, f, geom, tCenter, yBottom, out, colours[g.key]);
  }
}

/** Build an outward-facing wall frame from viewer-left point A to viewer-right point B (native east/south metres). */
function wallFrame(a: [number, number], c: [number, number], outSign = 1): {f: Frame; len: number} {
  const dx = c[0] - a[0], dz = c[1] - a[1];
  const len = Math.hypot(dx, dz);
  const tx = dx / len, tz = dz / len;
  // When facing the wall from outside, tangent (+x) goes viewer-left -> viewer-right, so outward normal (+z) is (tz, -tx) * outSign
  // Check: if A=(13.79, 19.30) [South] -> C=(15.55, 1.02) [North], tx=+0.096, tz=-0.995; (-tz, tx) = (+0.995, +0.096) [East!]
  const nx = -tz * outSign, nz = tx * outSign;
  return {f: {origin: a, tangent: [tx, tz], n: [nx, nz]}, len};
}

/** Add proud vertical corrugated cladding ribs inside a rectangular/gable wall zone, clipped to a roof profile yMax(t). */
function addCorrugatedField(
  b: BuildingTools,
  f: Frame,
  tStart: number,
  tEnd: number,
  y0: number,
  y1: number,
  openings: RibOpening[],
  opts: {pitch?: number; rib?: number; out?: number; depth?: number; colour?: Colour; yTopAt?: (t: number) => number} = {},
) {
  const span = tEnd - tStart;
  if (span <= 0.4) return;
  const localOps = openings.map(o => ({t0: o.t0 - tStart, t1: o.t1 - tStart, y0: o.y0, y1: o.y1}));
  const ribs = profiledRibs({
    length: span,
    y0,
    y1,
    pitch: opts.pitch ?? 0.36,
    rib: opts.rib ?? 0.08,
    openings: localOps,
    margin: 0.06,
    endMargin: 0.12,
  });
  const out = opts.out ?? 0.06;
  const depth = opts.depth ?? 0.055;
  const colour = opts.colour ?? 'concrete';
  for (const r of ribs) {
    const tc = tStart + (r.t0 + r.t1) / 2;
    const topCap = opts.yTopAt ? Math.min(r.y1, opts.yTopAt(tc)) : r.y1;
    if (topCap - r.y0 < 0.18) continue;
    const g = new T.BoxGeometry(r.t1 - r.t0, topCap - r.y0, depth).translate(0, (topCap - r.y0) / 2, depth / 2);
    put(b, f, g, tc, r.y0, out, colour);
  }
}

/** Multi-pane steel-framed industrial rectangular window with proud frame, recessed glass, mullions/transoms, sill & lintel. */
function addIndustrialWindow(
  b: BuildingTools,
  f: Frame,
  t: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  opts: {frame?: Colour; sill?: Colour; lintel?: Colour; out?: number} = {},
) {
  const o = opts.out ?? 0;
  const frameCol = opts.frame ?? 'dark';
  // Frame surround at o + 0.07, glass at o + 0.12, glazing bars at o + 0.175 (>= 5 cm steps -> zero z-fight)
  slab(b, f, t, y - 0.06, w + 0.18, h + 0.12, 0.07, frameCol, o);
  slab(b, f, t, y, w, h, 0.12, 'glass', o);
  for (let c = 1; c < cols; c++) {
    slab(b, f, t - w / 2 + (w * c) / cols, y, 0.055, h, 0.175, frameCol, o);
  }
  for (let r = 1; r < rows; r++) {
    slab(b, f, t, y + (h * r) / rows - 0.025, w, 0.055, 0.175, frameCol, o);
  }
  if (opts.sill) {
    slab(b, f, t, y - 0.20, w + 0.36, 0.14, 0.23, opts.sill, o);
  }
  if (opts.lintel) {
    slab(b, f, t, y + h + 0.06, w + 0.42, 0.22, 0.23, opts.lintel, o);
  }
}

/** Segmental-arched historic boilerhouse steel window with cream-brick voussoir arch ring, stone imposts, and multi-pane grid. */
function addSegmentalArchWindow(
  b: BuildingTools,
  f: Frame,
  t: number,
  y: number,
  w: number,
  rectH: number,
  rise: number,
  cols: number,
  rows: number,
) {
  const R = (w * w / 4 + rise * rise) / (2 * rise);
  const archY = (dx: number) => rectH + rise - R + Math.sqrt(Math.max(0, R * R - dx * dx));
  const segs = 14;

  // Outer dark steel frame polygon
  const fw = w + 0.18, fRise = rise + 0.05, fR = (fw * fw / 4 + fRise * fRise) / (2 * fRise);
  const fPts: [number, number][] = [[-fw / 2, -0.06], [fw / 2, -0.06]];
  for (let i = segs; i >= 0; i--) {
    const dx = -fw / 2 + (fw * i) / segs;
    const ay = rectH + fRise - fR + Math.sqrt(Math.max(0, fR * fR - dx * dx));
    fPts.push([dx, ay + 0.06]);
  }
  poly(b, f, t, y, fPts, 0.07, 'dark', 0);

  // Glass polygon at 0.12 m proud
  const gPts: [number, number][] = [[-w / 2, 0], [w / 2, 0]];
  for (let i = segs; i >= 0; i--) {
    const dx = -w / 2 + (w * i) / segs;
    gPts.push([dx, archY(dx)]);
  }
  poly(b, f, t, y, gPts, 0.12, 'glass', 0);

  // Vertical mullions clipped cleanly to the segmental arch curve
  for (let c = 1; c < cols; c++) {
    const dx = -w / 2 + (w * c) / cols;
    slab(b, f, t + dx, y, 0.055, archY(dx), 0.175, 'dark', 0);
  }
  // Horizontal transoms across the rectangular & lower arch zone
  for (let r = 1; r <= rows; r++) {
    const ty = ((rectH + rise * 0.45) * r) / (rows + 1);
    slab(b, f, t, y + ty, w, 0.055, 0.175, 'dark', 0);
  }

  // Stone sill + proud cream-buff segmental voussoir arch ring + grey stone impost springer blocks (w05-281.jpg)
  slab(b, f, t, y - 0.20, w + 0.36, 0.14, 0.23, 'stone', 0);
  segBand(b, f, t, y + rectH + 0.26, w + 0.48, rise + 0.08, 0.26, 0.22, 'stone', 0);
  for (const s of [-1, 1]) {
    slab(b, f, t + s * (w / 2 + 0.20), y + rectH - 0.10, 0.28, 0.24, 0.24, 'concrete', 0);
  }
}

export function buildSquashCity(_w: number, _d: number, b: BuildingTools) {
  // ---- 1. Exact 159-Surface 3DBAG LoD2.2 Multi-Volume Shell ----
  // Historic west boilerhouse walls (x < -21.0) in warm brick; modern Squash City hall & east wing in crisp white;
  // mansard slopes & conservatory lean-to roof in dark charcoal slate; flat upper & gabled roofs in light zinc/concrete.
  const mansardRoofSet = new Set([136, 138, 141, 142, 143, 145, 150, 151, 157]);
  addShell(b, source as never, {
    wall: 'concrete',
    roof: 'greyBrick',
    wallFor: (s: Surface) => {
      const xs = s.rings[0].map(p => p[0]);
      const maxX = Math.max(...xs);
      return maxX < -21.0 ? 'brick' : 'concrete';
    },
    roofFor: (_s: Surface, idx: number) => (mansardRoofSet.has(idx) ? 'slate' : 'greyBrick'),
  });

  setSink(0.14, true);

  // ====================================================================================================
  // 2. EAST MAIN FRONT (w06-94): Stepped Mansard Crown, 3D SquashCity Logo, Braced Gallery, Conservatory
  // ====================================================================================================
  // Upper hall front plane behind conservatory: South (13.79, 19.30) -> North (15.55, 1.02), length 18.36 m
  const eastHall = wallFrame([13.79, 19.30], [15.55, 1.02]);
  const eh = eastHall.f;
  // Note: Wall #40 steps ~20 cm east of the south corner pier; place upper cladding/crown relative to proud plane outBase = 0.20
  const outE = 0.20;

  // 2a. Stepped Dark-Charcoal Mansard Crown Fascia (y = 15.65..19.08 m, spanning t = 0.1..18.25 m)
  // Left shoulder slopes 16.0 -> 17.85 (t: 0.1..4.0), steps up to central crown 18.78 -> 19.12 -> 18.78 (t: 4.0..14.4),
  // steps down to right shoulder 17.85 -> 16.20 (t: 14.4..18.25) — matching w06-94.jpg!
  const crownPts: [number, number][] = [
    [0.10, 14.95],
    [2.15, 14.95],
    [2.15, 15.65],
    [4.05, 15.65],
    [4.05, 16.30],
    [14.35, 16.30],
    [14.35, 15.65],
    [16.25, 15.65],
    [16.25, 14.95],
    [18.25, 14.95],
    [18.25, 16.25],
    [16.45, 17.78],
    [14.35, 18.02],
    [14.35, 18.84],
    [9.20, 19.14],
    [4.05, 18.84],
    [4.05, 18.02],
    [1.95, 17.78],
    [0.10, 16.10],
  ];
  poly(b, eh, 0, 0, crownPts, 0.24, 'slate', outE + 0.04);

  // Crisp protruding top coping trim tracing the stepped mansard crown skyline (w06-94.jpg)
  const copingTop: [number, number][] = [
    [0.05, 16.10],
    [1.95, 17.80],
    [4.05, 18.04],
    [4.05, 18.86],
    [9.20, 19.16],
    [14.35, 18.86],
    [14.35, 18.04],
    [16.45, 17.80],
    [18.30, 16.25],
  ];
  const copingPoly: [number, number][] = [
    ...copingTop.map(([t, y]) => [t, y + 0.16] as [number, number]),
    ...[...copingTop].reverse().map(([t, y]) => [t, y - 0.04] as [number, number]),
  ];
  poly(b, eh, 0, 0, copingPoly, 0.34, 'slate', outE + 0.04);

  // 3 + 3 heavy dark concrete/steel shoulder corbel dentil blocks under left & right mansard shoulders (w06-94.jpg)
  for (const tCorb of [0.55, 1.25, 1.95, 16.45, 17.15, 17.85]) {
    slab(b, eh, tCorb, 14.35, 0.36, 0.88, 0.32, 'slate', outE + 0.04);
  }

  // 2b. ICONIC 3D WHITE "SquashCity" CHANNEL-LETTER LOGO + LUNGING SQUASH PLAYER & RACKET SWOOP ON TOP!
  addSquashCityLogo(b, eh, 9.20, 16.68, outE + 0.29, 8.45, 0.20, {
    squash: 'white',
    cAndTy: 'white',
    player: 'white',
    swoop: 'white',
  });

  // Four slender projecting gooseneck spotlight arms & floodlight heads illuminating SquashCity from below (w06-94.jpg)
  for (const tLamp of [5.45, 7.95, 10.45, 12.95]) {
    slab(b, eh, tLamp, 15.20, 0.10, 0.42, 0.10, 'greyBrick', outE + 0.14);
    slab(b, eh, tLamp, 15.58, 0.07, 0.72, 0.08, 'greyBrick', outE + 0.18);
    const boom = new T.BoxGeometry(0.07, 0.07, 0.72).translate(0, 0, 0.36);
    put(b, eh, boom, tLamp, 16.28, outE + 0.20, 'greyBrick');
    const head = new T.BoxGeometry(0.28, 0.16, 0.22).translate(0, 0, 0.11);
    put(b, eh, head, tLamp, 16.22, outE + 0.78, 'slate');
  }

  // 2c. Stepped Central White Vertical-Corrugated Cladding Panel (t: 2.25..16.15, y: 7.35..16.25 m)
  // Solid backing plane ('concrete' host wall slot, tinted sunlit off-white) so openings & ribs have one unified wall plane
  const whiteCladPts: [number, number][] = [
    [2.25, 7.30],
    [16.15, 7.30],
    [16.15, 15.65],
    [14.35, 15.65],
    [14.35, 16.30],
    [4.05, 16.30],
    [4.05, 15.65],
    [2.25, 15.65],
  ];
  poly(b, eh, 0, 0, whiteCladPts, 0.10, 'concrete', outE);

  // Recessed 2-bay upper squash/fitness gallery window with diagonal steel cross-bracing & glass balustrade (w06-94.jpg)
  // Located on the right-of-centre of the white corrugated field: t = 10.15..13.95, y = 8.45..11.75 m
  const gwT0 = 10.15, gwT1 = 13.95, gwMid = (gwT0 + gwT1) / 2, gwW = gwT1 - gwT0;
  const gwY0 = 8.45, gwY1 = 11.75, gwH = gwY1 - gwY0;
  // Dark recessed gallery interior + upper soffit ceiling + glazed inner wall
  slab(b, eh, gwMid, gwY0, gwW, gwH, 0.14, 'dark', outE);
  slab(b, eh, gwMid, gwY0 + 0.12, gwW - 0.24, gwH - 0.30, 0.20, 'glass', outE);
  // Crisp white outer reveal frame, central structural pier mullion, and horizontal transom beam
  slab(b, eh, gwMid, gwY0 - 0.10, gwW + 0.24, 0.14, 0.32, 'white', outE);
  slab(b, eh, gwMid, gwY1 - 0.04, gwW + 0.24, 0.14, 0.32, 'white', outE);
  for (const tCol of [gwT0, gwMid, gwT1]) {
    slab(b, eh, tCol, gwY0, 0.22, gwH, 0.32, 'white', outE);
  }
  slab(b, eh, gwMid, gwY0 + 1.95, gwW, 0.20, 0.30, 'white', outE);
  // Glass safety balustrade rail across lower half + diagonal steel bracing struts in both bays (w06-94.jpg!)
  slab(b, eh, gwMid, gwY0 + 1.10, gwW - 0.22, 0.07, 0.34, 'frame', outE);
  for (const bayCenter of [(gwT0 + gwMid) / 2, (gwMid + gwT1) / 2]) {
    const diag1 = new T.BoxGeometry(0.07, 2.25, 0.07).rotateZ(-0.66).translate(0, 0, 0.035);
    put(b, eh, diag1, bayCenter, gwY0 + 0.98, outE + 0.25, 'dark');
    const diag2 = new T.BoxGeometry(0.07, 2.25, 0.07).rotateZ(0.66).translate(0, 0, 0.035);
    put(b, eh, diag2, bayCenter, gwY0 + 0.98, outE + 0.25, 'dark');
  }

  // Two small dark square ventilation louvres under the SquashCity sign (t = 5.25 and 12.55, y = 15.62..16.06)
  for (const tVent of [5.25, 12.55]) {
    slab(b, eh, tVent, 15.62, 0.48, 0.44, 0.18, 'dark', outE);
  }

  // 3D vertical corrugated ribs across the stepped white panel, cleanly cut around the gallery window & vents
  addCorrugatedField(
    b,
    eh,
    2.25,
    16.15,
    7.35,
    16.25,
    [
      {t0: gwT0 - 0.12, t1: gwT1 + 0.12, y0: gwY0 - 0.12, y1: gwY1 + 0.12},
      {t0: 4.95, t1: 5.55, y0: 15.55, y1: 16.15},
      {t0: 12.25, t1: 12.85, y0: 15.55, y1: 16.15},
    ],
    {
      pitch: 0.34,
      rib: 0.075,
      out: outE + 0.11,
      depth: 0.055,
      colour: 'concrete',
      yTopAt: t => (t >= 4.05 && t <= 14.35 ? 16.26 : 15.60),
    },
  );

  // Exposed dark-steel structural H-columns & knee-braces on the left & right painted-brick corner piers (w06-94.jpg & w04-97.jpg)
  for (const tPier of [0.45, 2.12, 16.28, 17.95]) {
    slab(b, eh, tPier, 5.50, 0.14, 9.45, 0.14, 'slate', outE + 0.02);
  }
  for (const yBeam of [7.30, 11.45, 14.30]) {
    slab(b, eh, 1.28, yBeam, 1.80, 0.14, 0.14, 'slate', outE + 0.02);
    slab(b, eh, 17.12, yBeam, 1.80, 0.14, 0.14, 'slate', outE + 0.02);
  }

  // 2d. Dark-Charcoal Vertically-Ribbed Mid-Fascia Band (y = 5.46..7.18 m, cleanly below its 7.20..7.34 m cap!)
  slab(b, eh, 10.0, 5.46, 15.60, 1.72, 0.24, 'slate', outE);
  slab(b, eh, 10.0, 7.20, 15.70, 0.14, 0.34, 'greyBrick', outE);
  slab(b, eh, 10.0, 5.32, 15.70, 0.13, 0.34, 'slate', outE);
  addCorrugatedField(b, eh, 2.30, 17.70, 5.50, 7.15, [], {
    pitch: 0.38,
    rib: 0.08,
    out: outE + 0.25,
    depth: 0.05,
    colour: 'slate',
  });
  // 8 distinctive dark steel anchor-cross wall-tie brackets along the top of the charcoal band (w06-94.jpg!)
  for (let k = 0; k < 8; k++) {
    const tTie = 3.05 + k * 1.98;
    slab(b, eh, tTie, 5.58, 0.09, 1.88, 0.40, 'slate', outE);
    slab(b, eh, tTie, 7.35, 0.44, 0.12, 0.44, 'slate', outE);
  }

  // 2e. Ground-Floor Projecting 6-Bay Glazed Café Conservatory (Wall #9: (17.62, 16.81) -> (18.54, 5.10), 11.75 m)
  const consFront = wallFrame([17.62, 16.81], [18.54, 5.10]);
  const cf = consFront.f;
  const consBays = 6;
  const consBayW = consFront.len / consBays;
  // Crisp white eaves fascia, base kick-board, and 7 structural mullions strictly inside Wall #9's 11.75 m width
  slab(b, cf, consFront.len / 2, 0.06, consFront.len - 0.16, 0.62, 0.08, 'concrete', 0);
  slab(b, cf, consFront.len / 2, 3.12, consFront.len - 0.16, 0.22, 0.18, 'concrete', 0);
  for (let k = 0; k < consBays; k++) {
    const tc = (k + 0.5) * consBayW;
    slab(b, cf, tc, 0.14, consBayW - 0.36, 0.44, 0.14, 'stone', 0);
    slab(b, cf, tc, 0.72, consBayW - 0.36, 2.34, 0.12, 'glass', 0);
  }
  for (let k = 0; k <= consBays; k++) {
    const tm = Math.min(consFront.len - 0.18, Math.max(0.18, k * consBayW));
    const col: Colour = k === 0 || k === consBays ? 'concrete' : 'white';
    slab(b, cf, tm, 0.06, 0.24, 3.08, 0.20, col, 0);
  }
  // Glazed side returns of the conservatory (Wall #38 south return & Wall #50 north return)
  for (const [ra, rc] of [
    [[14.03, 16.73], [17.30, 17.04]] as [[number, number], [number, number]],
    [[18.54, 5.10], [15.40, 4.80]] as [[number, number], [number, number]],
  ]) {
    const ret = wallFrame(ra, rc);
    slab(b, ret.f, ret.len / 2, 0.06, ret.len - 0.36, 0.62, 0.08, 'concrete', 0);
    slab(b, ret.f, ret.len / 2, 0.72, ret.len - 0.64, 2.32, 0.12, 'glass', 0);
    slab(b, ret.f, ret.len / 2, 0.72, 0.14, 2.34, 0.18, 'concrete', 0);
    slab(b, ret.f, ret.len / 2, 3.12, ret.len - 0.36, 0.20, 0.18, 'concrete', 0);
  }

  // 2f. Recessed "WELKOM" Main Entrance Bay directly on Wall #8 (15.29, 3.76) -> (15.55, 1.02) (2.75 m span, y = 0..17.5 m)
  const welkomWall = wallFrame([15.29, 3.76], [15.55, 1.02]);
  const wf = welkomWall.f;
  const entMid = welkomWall.len / 2, entW = welkomWall.len - 0.36;
  slab(b, wf, entMid, 0.0, entW + 0.16, 0.22, 0.26, 'greyBrick', 0);
  slab(b, wf, entMid, 0.22, entW, 4.10, 0.08, 'white', 0);
  slab(b, wf, entMid, 0.28, entW - 0.28, 3.85, 0.14, 'glass', 0);
  for (const dt of [-0.78, 0.0, 0.78]) {
    slab(b, wf, entMid + dt, 0.24, 0.09, 2.40, 0.20, 'white', 0);
  }
  slab(b, wf, entMid, 2.64, entW - 0.14, 0.11, 0.20, 'white', 0);
  slab(b, wf, entMid, 3.50, entW - 0.14, 0.09, 0.20, 'white', 0);
  slab(b, wf, entMid, 4.32, entW + 0.10, 0.68, 0.22, 'greyBrick', 0);
  const entAngle = Math.atan2(wf.n[0], wf.n[1]);
  b.sign(
    'WELKOM',
    wf.origin[0] + wf.tangent[0] * entMid + wf.n[0] * 0.22,
    2.92,
    wf.origin[1] + wf.tangent[1] * entMid + wf.n[1] * 0.22,
    0.044,
    'white',
    1.65,
    entAngle,
  );

  // ====================================================================================================
  // 3. NORTH-EAST GABLED WHITE CORRUGATED SQUASH WING (w04-97: z = -2.21 -> -15.05, 15.33 m ridge)
  // ====================================================================================================
  const neGable = wallFrame([15.51, -2.21], [16.64, -15.05]);
  const ng = neGable.f;
  const ngApexT = 6.22; // (16.06, -8.41) ridge apex at y = 15.33 m
  const ngRoofY = (t: number) =>
    t <= ngApexT
      ? 11.76 + ((15.33 - 11.76) * Math.max(0, t)) / ngApexT
      : 15.33 - ((15.33 - 11.46) * Math.min(neGable.len - ngApexT, t - ngApexT)) / (neGable.len - ngApexT);

  // Unified gable backing plate ('concrete' host wall slot) flush in front of Wall #14/#51/#15 so loggia & louvres sit on one plane
  const ngWallPts: [number, number][] = [
    [0.08, 4.55],
    [neGable.len - 0.08, 4.55],
    [neGable.len - 0.08, 11.42],
    [ngApexT, 15.28],
    [0.08, 11.72],
  ];
  poly(b, ng, 0, 0, ngWallPts, 0.36, 'concrete', 0.02);
  const outNG = 0.38;

  // Crisp overhanging gable bargeboard / verge trim along both roof slopes
  const vergePts: [number, number][] = [
    [-0.08, 11.72],
    [ngApexT, 15.38],
    [neGable.len + 0.08, 11.42],
    [neGable.len + 0.08, 11.18],
    [ngApexT, 15.12],
    [-0.08, 11.48],
  ];
  poly(b, ng, 0, 0, vergePts, 0.22, 'greyBrick', outNG);

  // Deep recessed upper balcony / loggia (t = 4.25..11.45, y = 8.05..10.55 m, w04-97.jpg!)
  const logT0 = 4.25, logT1 = 11.45, logMid = (logT0 + logT1) / 2, logW = logT1 - logT0;
  const logY0 = 8.05, logY1 = 10.55, logH = logY1 - logY0;
  slab(b, ng, logMid, logY0, logW, logH, 0.08, 'dark', outNG);
  slab(b, ng, logMid, logY0 + 0.10, logW - 0.30, logH - 0.35, 0.14, 'glass', outNG);
  slab(b, ng, logMid, logY0 - 0.08, logW + 0.20, 0.12, 0.24, 'greyBrick', outNG);
  slab(b, ng, logMid, logY1 - 0.04, logW + 0.20, 0.12, 0.24, 'white', outNG);
  slab(b, ng, logMid, logY0 + 1.08, logW - 0.06, 0.08, 0.26, 'frame', outNG);
  for (let k = 0; k <= 4; k++) {
    const tp = logT0 + 0.12 + ((logW - 0.24) * k) / 4;
    slab(b, ng, tp, logY0, 0.07, 1.14, 0.26, 'frame', outNG);
  }

  // Paired stacked dark horizontal ventilation louvres to the left of the loggia + two smaller vents below (w04-97.jpg!)
  slab(b, ng, 1.85, 8.35, 1.55, 0.72, 0.12, 'dark', outNG);
  slab(b, ng, 1.85, 9.20, 1.55, 0.72, 0.12, 'dark', outNG);
  slab(b, ng, 1.85, 6.45, 0.44, 0.44, 0.12, 'greyBrick', outNG);
  slab(b, ng, 1.85, 4.95, 0.56, 0.56, 0.12, 'greyBrick', outNG);

  // 3D vertical corrugated white ribs across the entire gable (y = 4.60..15.25 m), cut cleanly around loggia & louvres
  addCorrugatedField(
    b,
    ng,
    0.15,
    neGable.len - 0.15,
    4.65,
    15.24,
    [
      {t0: logT0 - 0.12, t1: logT1 + 0.12, y0: logY0 - 0.12, y1: logY1 + 0.12},
      {t0: 0.98, t1: 2.72, y0: 8.25, y1: 10.02},
      {t0: 1.55, t1: 2.15, y0: 6.35, y1: 6.98},
      {t0: 1.50, t1: 2.20, y0: 4.85, y1: 5.60},
    ],
    {
      pitch: 0.34,
      rib: 0.075,
      out: outNG + 0.02,
      depth: 0.055,
      colour: 'concrete',
      yTopAt: t => ngRoofY(t) - 0.18,
    },
  );

  // Angled dark-charcoal vertical-boarded ground bike/service screen wall in front of the gable base (w04-97.jpg!)
  const bikeScreen = wallFrame([15.86, -2.19], [17.02, -14.30]);
  const bs = bikeScreen.f;
  const screenPts: [number, number][] = [
    [0.10, 0.0],
    [11.30, 0.0],
    [11.30, 4.45],
    [4.15, 4.45],
    [0.10, 0.42],
  ];
  poly(b, bs, 0, 0, screenPts, 0.22, 'slate', 0.38);
  const screenCap: [number, number][] = [
    [0.06, 0.42],
    [4.15, 4.48],
    [11.34, 4.48],
    [11.34, 4.62],
    [4.10, 4.62],
    [0.06, 0.58],
  ];
  poly(b, bs, 0, 0, screenCap, 0.30, 'slate', 0.38);
  addCorrugatedField(b, bs, 0.30, 11.20, 0.08, 4.40, [], {
    pitch: 0.42,
    rib: 0.07,
    out: 0.61,
    depth: 0.045,
    colour: 'slate',
    yTopAt: t => (t < 4.15 ? 0.35 + ((t - 0.10) / 4.05) * 4.05 : 4.40),
  });

  // ====================================================================================================
  // 4. SOUTH 33.6 m RAILWAY-FACING HALL WALL (w02-185: (-20.25, 16.49) -> (13.21, 19.25))
  // ====================================================================================================
  const southWall = wallFrame([-20.25, 16.49], [13.21, 19.25]);
  const sw = southWall.f;

  // Lower zone (y = 0..6.20 m): 14 dark-steel structural H-beam bay frames with mid-height rail & top ring beam (w02-185.jpg)
  const sBays = 14;
  const sBayW = southWall.len / sBays;
  for (let k = 0; k <= sBays; k++) {
    const tk = Math.min(southWall.len - 0.16, Math.max(0.16, k * sBayW));
    slab(b, sw, tk, 0.0, 0.14, 6.25, 0.12, 'slate', 0);
  }
  slab(b, sw, southWall.len / 2, 3.10, southWall.len - 0.24, 0.12, 0.12, 'slate', 0);
  slab(b, sw, southWall.len / 2, 6.20, southWall.len - 0.12, 0.18, 0.18, 'slate', 0);
  for (let k = 1; k < sBays - 1; k++) {
    const tc = (k + 0.5) * sBayW;
    slab(b, sw, tc, 0.15, sBayW - 0.28, 2.85, 0.06, 'stone', 0);
    slab(b, sw, tc, 3.30, sBayW - 0.28, 2.75, 0.06, 'stone', 0);
  }

  // Projecting off-white rectangular "SquashCity" lightbox sign on upper-right of south wall (t = 28.15 m, y = 10.45..12.60 m, w02-185.jpg!)
  const sSignT = 28.15, sSignY = 10.45, sSignW = 5.35, sSignH = 2.12;
  slab(b, sw, sSignT, sSignY - 0.08, sSignW + 0.16, sSignH + 0.16, 0.24, 'slate', 0);
  slab(b, sw, sSignT, sSignY, sSignW, sSignH, 0.32, 'concrete', 0);
  // 3D extruded red "Squash" + red racket swoop + dark-slate "City" & lunging player on the lightbox!
  addSquashCityLogo(b, sw, sSignT, sSignY + 0.68, 0.33, 4.70, 0.09, {
    squash: 'red',
    cAndTy: 'slate',
    player: 'slate',
    swoop: 'red',
  });
  slab(b, sw, sSignT, sSignY + 0.24, 4.55, 0.14, 0.38, 'slate', 0);

  // Small paired ventilation louvres & vertical rainwater downpipes along the upper corrugated south wall (w02-185.jpg)
  const southVents: [number, number][] = [
    [9.2, 8.25], [9.2, 8.95],
    [16.5, 8.25],
    [22.8, 8.25], [22.8, 8.95],
  ];
  for (const [vt, vy] of southVents) {
    slab(b, sw, vt, vy, 0.65, 0.42, 0.14, 'greyBrick', 0);
  }
  for (const tPipe of [8.65, 32.15]) {
    slab(b, sw, tPipe, 0.0, 0.12, 14.90, 0.18, 'greyBrick', 0);
  }

  // Upper zone (y = 6.42..14.92 m): crisp vertical white corrugated cladding ribs cut around the lightbox sign & vents
  addCorrugatedField(
    b,
    sw,
    0.20,
    southWall.len - 0.20,
    6.42,
    14.92,
    [
      {t0: sSignT - sSignW / 2 - 0.16, t1: sSignT + sSignW / 2 + 0.16, y0: sSignY - 0.16, y1: sSignY + sSignH + 0.16},
      ...southVents.map(([vt, vy]) => ({t0: vt - 0.42, t1: vt + 0.42, y0: vy - 0.08, y1: vy + 0.50})),
      {t0: 8.48, t1: 8.82, y0: 6.4, y1: 15.0},
      {t0: 31.98, t1: 32.32, y0: 6.4, y1: 15.0},
    ],
    {pitch: 0.42, rib: 0.085, out: 0.06, depth: 0.055, colour: 'concrete'},
  );

  // 16 heavy dark-charcoal diagonal cantilever roof corbels under the overhanging south mansard eaves (w02-185.jpg!)
  const corbelCount = 16;
  for (let k = 0; k < corbelCount; k++) {
    const tc = 0.85 + ((southWall.len - 1.70) * k) / (corbelCount - 1);
    const brk = new T.Shape([
      new T.Vector2(-0.18, 13.75),
      new T.Vector2(0.18, 13.75),
      new T.Vector2(0.82, 14.88),
      new T.Vector2(0.82, 15.16),
      new T.Vector2(-0.18, 15.16),
    ]);
    const g = new T.ExtrudeGeometry(brk, {depth: 0.34, bevelEnabled: false});
    g.rotateY(Math.PI / 2);
    g.translate(-0.17, 0, 0);
    put(b, sw, g, tc, 0, 0, 'slate');
  }
  // Overhanging eaves fascia beam directly joining the wall top & all 16 cantilever corbels (zero detached gap, < 1.0 m proud)
  slab(b, sw, southWall.len / 2, 14.88, southWall.len, 0.30, 0.86, 'slate', 0);

  // ====================================================================================================
  // 5. HISTORIC 19th-CENTURY BRICK BOILERHOUSE WEST GABLE (w05-281: Ketelmakerstraat 4 / vandebron)
  // ====================================================================================================
  const westGable = wallFrame([-41.48, -20.04], [-44.33, -5.66]);
  const wg = westGable.f;
  const wgLen = westGable.len; // 14.66 m
  const wgMid = 7.33;
  // Unified brick gable backing plane (6 cm proud of Wall #114/#80) so the central portal & arched window sit on one plane
  const wgBrickPts: [number, number][] = [
    [0.06, 0.0],
    [wgLen - 0.06, 0.0],
    [wgLen - 0.06, 10.90],
    [7.14, 15.30],
    [0.06, 11.20],
  ];
  poly(b, wg, 0, 0, wgBrickPts, 0.08, 'brick', 0);
  const outW = 0.08;

  // Low stone plinth along street edge + corner brick pilasters
  slab(b, wg, wgMid, 0.0, wgLen - 0.12, 0.52, 0.10, 'greyBrick', outW);
  for (const tPil of [0.55, 4.35, wgLen - 4.35, wgLen - 0.55]) {
    const pilH = tPil < 2 || tPil > wgLen - 2 ? 10.85 : 13.10;
    slab(b, wg, tPil, 0.52, 0.72, pilH - 0.52, 0.08, 'brick', outW);
  }

  // Horizontal cream/buff limestone speklagen banding courses across piers (w05-281.jpg!)
  for (const yBand of [1.45, 4.65, 6.45, 8.85]) {
    for (const [b0, b1] of [[0.14, 1.35], [3.55, 5.15], [9.50, 11.10], [13.30, wgLen - 0.14]]) {
      slab(b, wg, (b0 + b1) / 2, yBand, b1 - b0, 0.14, 0.13, 'stone', outW);
    }
  }

  // Central Crenellated 3-Merlon Brick Crown Turret (y = 13.85..16.35 m) + 2-Merlon Left & Right Corner Turrets!
  slab(b, wg, wgMid, 13.85, 2.95, 1.70, 0.24, 'brick', outW - 0.04);
  slab(b, wg, wgMid, 13.80, 2.25, 0.14, 0.28, 'stone', outW);
  for (const [dm, mh] of [[-1.08, 0.62], [-0.36, 0.88], [0.36, 0.88], [1.08, 0.62]] as [number, number][]) {
    slab(b, wg, wgMid + dm, 15.55, 0.52, mh, 0.24, 'brick', outW - 0.04);
    slab(b, wg, wgMid + dm, 15.55 + mh, 0.58, 0.10, 0.28, 'stone', outW - 0.04);
  }
  slab(b, wg, wgMid, 14.48, 0.14, 0.54, 0.26, 'stone', outW);
  slab(b, wg, wgMid, 14.68, 0.54, 0.14, 0.26, 'stone', outW);

  // Left & Right 2-Merlon Corner Turrets + inlaid cream-stone crosses (+)
  for (const tTur of [0.72, wgLen - 0.72]) {
    slab(b, wg, tTur, 10.65, 1.28, 1.30, 0.22, 'brick', outW - 0.04);
    for (const dm of [-0.40, 0.40]) {
      slab(b, wg, tTur + dm, 11.95, 0.44, 0.48, 0.22, 'brick', outW - 0.04);
      slab(b, wg, tTur + dm, 12.43, 0.50, 0.09, 0.26, 'stone', outW - 0.04);
    }
    slab(b, wg, tTur, 10.92, 0.12, 0.44, 0.24, 'stone', outW);
    slab(b, wg, tTur, 11.08, 0.44, 0.12, 0.24, 'stone', outW);
  }

  // Stepped cream-stone corbelled gable rake blocks climbing both slopes + sloped stone coping (w05-281.jpg!)
  for (const side of [-1, 1]) {
    for (let step = 0; step < 9; step++) {
      const frac = (step + 0.5) / 9.5;
      const ts = wgMid + side * (1.55 + (1 - frac) * 5.35);
      const ys = 10.95 + frac * 3.25;
      slab(b, wg, ts, ys, 0.68, 0.13, 0.20, 'stone', outW);
    }
  }
  const wgCoping: [number, number][] = [
    [1.25, 11.15],
    [wgMid - 1.45, 14.80],
    [wgMid - 1.45, 15.02],
    [1.25, 11.37],
  ];
  poly(b, wg, 0, 0, wgCoping, 0.24, 'stone', outW - 0.02);
  const wgCopingR: [number, number][] = [
    [wgMid + 1.45, 14.80],
    [wgLen - 1.25, 11.15],
    [wgLen - 1.25, 11.37],
    [wgMid + 1.45, 15.02],
  ];
  poly(b, wg, 0, 0, wgCopingR, 0.24, 'stone', outW - 0.02);

  // Ground-Floor Central Dark Charcoal Industrial Double Boilerhouse Portal (t = 7.33 m, 4.10 m x 4.55 m, w05-281.jpg)
  const portW = 4.10, portH = 4.50;
  slab(b, wg, wgMid, 0.56, portW + 0.24, portH, 0.08, 'dark', outW);
  // Symmetric double portal leaves: lower dark steel kick-panels (0.60..1.85 m) + upper glazed panels (1.85..3.46 m)
  for (const side of [-1, 1]) {
    const lc = wgMid + (side * portW) / 4;
    slab(b, wg, lc, 0.60, portW / 2 - 0.12, 1.25, 0.13, 'dark', outW);
    slab(b, wg, lc, 1.85, portW / 2 - 0.12, 1.61, 0.13, 'glass', outW);
  }
  slab(b, wg, wgMid, 0.58, 0.14, portH - 0.08, 0.19, 'dark', outW);
  slab(b, wg, wgMid, 3.46, portW, 0.16, 0.19, 'dark', outW);
  for (const side of [-1, 1]) {
    const hc = wgMid + (side * portW) / 4;
    const hw = portW / 2 - 0.16;
    slab(b, wg, hc, 3.62, hw, 1.32, 0.13, 'glass', outW);
    for (let c = 1; c < 3; c++) slab(b, wg, hc - hw / 2 + (hw * c) / 3, 3.62, 0.045, 1.32, 0.185, 'dark', outW);
    slab(b, wg, hc, 3.62 + 0.66, hw, 0.045, 0.185, 'dark', outW);
  }
  slab(b, wg, wgMid, 5.12, portW + 0.68, 0.28, 0.24, 'greyBrick', outW);
  for (const side of [-1, 1]) {
    slab(b, wg, wgMid + side * (portW / 2 + 0.34), 4.92, 0.28, 0.24, 0.22, 'greyBrick', outW);
  }

  // Ground-Floor Left & Right 3x4 Multi-Pane Industrial Windows (t = 2.45 m and 12.21 m)
  for (const tWin of [2.45, wgLen - 2.45]) {
    addIndustrialWindow(b, wg, tWin, 1.52, 2.06, 3.35, 3, 4, {
      frame: 'dark',
      sill: 'greyBrick',
      lintel: 'slate',
      out: outW,
    });
  }

  // Crisp White "vandebron" Lettering Centered Above the Portal Lintel (y = 5.58 m, w05-281.jpg!)
  const wgAngle = Math.atan2(wg.n[0], wg.n[1]);
  b.sign(
    'vandebron',
    wg.origin[0] + wg.tangent[0] * wgMid + wg.n[0] * (outW + 0.20),
    5.58,
    wg.origin[1] + wg.tangent[1] * wgMid + wg.n[1] * (outW + 0.20),
    0.068,
    'white',
    3.10,
    wgAngle,
  );

  // Upper-Floor Segmental-Arched Multi-Pane Steel Windows: Central 6x3 (4.10 m) + Left & Right 3x3 (2.06 m)
  const wgShifted: Frame = {origin: [wg.origin[0] + wg.n[0] * outW, wg.origin[1] + wg.n[1] * outW], tangent: wg.tangent, n: wg.n};
  addSegmentalArchWindow(b, wgShifted, wgMid, 6.62, 4.10, 2.75, 0.62, 6, 3);
  for (const tWin of [2.45, wgLen - 2.45]) {
    addSegmentalArchWindow(b, wgShifted, tWin, 6.62, 2.06, 2.35, 0.42, 3, 3);
  }

  // South-West Historic Brick Flank along Railway Approach (Wall #126: (-44.59, -4.34) -> (-35.33, 2.34), 11.42 m)
  const swFlank = wallFrame([-44.59, -4.34], [-35.33, 2.34]);
  const sf = swFlank.f;
  slab(b, sf, swFlank.len / 2, 0.0, swFlank.len - 0.16, 0.48, 0.10, 'slate', 0);
  slab(b, sf, swFlank.len / 2, 10.42, swFlank.len - 0.20, 0.34, 0.24, 'stone', 0);
  slab(b, sf, 1.95, 0.52, 1.48, 3.30, 0.12, 'dark', 0);
  slab(b, sf, 1.95, 3.84, 1.72, 0.20, 0.20, 'greyBrick', 0);
  for (const tSide of [1.95, 5.70, 9.20]) {
    addIndustrialWindow(b, sf, tSide, 5.65, 1.75, 2.65, 3, 3, {
      frame: 'dark',
      sill: 'greyBrick',
      lintel: 'stone',
    });
  }
  for (const tSide of [5.70, 9.20]) {
    addIndustrialWindow(b, sf, tSide, 1.52, 1.75, 2.85, 3, 3, {
      frame: 'dark',
      sill: 'greyBrick',
      lintel: 'slate',
    });
  }

  setSink(0);
}
