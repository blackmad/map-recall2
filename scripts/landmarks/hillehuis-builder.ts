import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {holedWall, type HoledOpening} from '../../src/canalRecall/landmarks/holedWall';

type C = Parameters<BuildingTools['add']>[1];

interface FootprintData {
  facadeRing: [number, number][];
  nativeRing: [number, number][];
}

const fpData: FootprintData = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'hillehuis-footprints.json'), 'utf8'),
);

/**
 * Hillehuis (Michel de Klerk, 1911-1912, Rijksmonument, BAG pand 0363100012109321).
 * Corner residential block at Johannes Vermeerplein / Nicolaas Maesstraat 32, Amsterdam-Zuid.
 *
 * Geometry read from Gemeente Amsterdam panoramas:
 * - East front (Johannes Vermeerplein, w01-70, 14.96 m, bearing 70 deg):
 *   recording_2025-07-30_09-59-09_00137 (sunlit 2025) & b_20241211_0838_Track27_Sphere_00127 (winter 2024).
 * - South front (Nicolaas Maesstraat 32, w02-160, 6.19 m, bearing 160 deg):
 *   recording_2025-07-30_09-59-09_00179 (sunlit 2025) & b_20241211_0838_Track27_Sphere_00022 (winter 2024).
 * - West (250 deg) and North (340 deg) walls are solid party walls abutting BAG 0363100012113999 & 0363100012087993.
 *
 * Native coordinates: +X east, +Z south, +Y up from 3DBAG ground (+0.453 m NAP).
 */
export function buildHillehuis(b: BuildingTools) {
  const {add} = b;
  const ring = fpData.facadeRing;
  // facadeRing corners in native (x=East, z=South):
  // 0: NE (-0.643, -7.702)
  // 1: NW (-6.403, -5.570)
  // 2: SW (-1.384, +8.466)
  // 3: SE (+4.438, +6.364)
  const NE = ring[0];
  const NW = ring[1];
  const SW = ring[2];
  const SE = ring[3];

  const v2sub = (a: [number, number], c: [number, number]): [number, number] => [a[0] - c[0], a[1] - c[1]];
  const v2len = (v: [number, number]) => Math.hypot(v[0], v[1]);
  const v2norm = (v: [number, number]): [number, number] => {
    const l = v2len(v) || 1;
    return [v[0] / l, v[1] / l];
  };

  // Wall local frame: origin = left end (facing wall from outside), tangent = left->right, normal = outward (-tz, tx)
  interface WallFrame {
    origin: [number, number];
    tangent: [number, number];
    normal: [number, number];
    len: number;
  }

  const makeWall = (a: [number, number], end: [number, number]): WallFrame => {
    const d = v2sub(end, a);
    const len = v2len(d);
    const tangent = v2norm(d);
    const normal: [number, number] = [-tangent[1], tangent[0]];
    return {origin: a, tangent, normal, len};
  };

  const wNorth = makeWall(NE, NW); // 6.142 m, party wall (340 deg)
  const wWest = makeWall(NW, SW);  // 14.906 m, party wall (250 deg)
  const wSouth = makeWall(SW, SE); // 6.190 m, Nicolaas Maesstraat (160 deg)
  const wEast = makeWall(SE, NE);  // 14.956 m, Johannes Vermeerplein (70 deg)

  const toWorld = (w: WallFrame, t: number, y: number, o: number): [number, number, number] => [
    w.origin[0] + t * w.tangent[0] + o * w.normal[0],
    y,
    w.origin[1] + t * w.tangent[1] + o * w.normal[1],
  ];

  const addQuads = (quads: [number, number, number][][], c: C) => {
    if (!quads.length) return;
    const pos: number[] = [];
    for (const q of quads) {
      for (const idx of [0, 1, 2, 0, 2, 3]) {
        pos.push(q[idx][0], q[idx][1], q[idx][2]);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, c);
  };

  const addTris = (tris: [number, number, number][][], c: C) => {
    if (!tris.length) return;
    const pos: number[] = [];
    for (const tri of tris) {
      for (const p of tri) pos.push(p[0], p[1], p[2]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, c);
  };

  /** Add a closed watertight box in wall-local (t, y, o) coordinates. */
  const wallBox = (
    w: WallFrame,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    o0: number,
    o1: number,
    c: C,
  ) => {
    if (t1 - t0 < 1e-4 || y1 - y0 < 1e-4 || o1 - o0 < 1e-4) return;
    const p = (t: number, y: number, o: number) => toWorld(w, t, y, o);
    const quads: [number, number, number][][] = [
      // +o front
      [p(t0, y0, o1), p(t1, y0, o1), p(t1, y1, o1), p(t0, y1, o1)],
      // -o back
      [p(t1, y0, o0), p(t0, y0, o0), p(t0, y1, o0), p(t1, y1, o0)],
      // +y top
      [p(t0, y1, o1), p(t1, y1, o1), p(t1, y1, o0), p(t0, y1, o0)],
      // -y bottom
      [p(t0, y0, o0), p(t1, y0, o0), p(t1, y0, o1), p(t0, y0, o1)],
      // +t right
      [p(t1, y0, o1), p(t1, y0, o0), p(t1, y1, o0), p(t1, y1, o1)],
      // -t left
      [p(t0, y0, o0), p(t0, y0, o1), p(t0, y1, o1), p(t0, y1, o0)],
    ];
    addQuads(quads, c);
  };

  /** Add a solid closed polygonal prism from y0 to y1 in world (x, z) coordinates. */
  const solidPrism = (pts: [number, number][], y0: number, y1: number, c: C) => {
    const sh = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z)));
    const g = new T.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false});
    g.rotateX(Math.PI / 2);
    g.translate(0, y1, 0);
    add(g, c);
  };

  /** Emit a holedWall in wall-local coordinates with custom back material per opening. */
  const emitHoledWall = (
    w: WallFrame,
    y0: number,
    y1: number,
    openings: (HoledOpening & {backMat?: C; revealMat?: C})[],
    wallMat: C,
    defaultRevealMat: C = wallMat,
    defaultBackMat: C = 'glass',
    oOffset = 0,
  ) => {
    const hw = holedWall(w.len, y0, y1, openings);
    const mapQ = (q: {pts: [number, number, number][]}) =>
      q.pts.map(([t, y, o]) => toWorld(w, t, y, o + oOffset));

    addQuads(hw.face.map(mapQ), wallMat);
    for (let i = 0; i < openings.length; i++) {
      const op = openings[i];
      const rMat = op.revealMat ?? defaultRevealMat;
      const bMat = op.backMat ?? defaultBackMat;
      if (hw.reveals[i].length) addQuads(hw.reveals[i].map(mapQ), rMat);
      addQuads([mapQ(hw.backs[i])], bMat);
    }
  };

  /**
   * Add a crisp white wooden window frame + mullions/sash bars inside a cut-in reveal.
   * Placed cleanly in front of the recessed glass plane (-depth + 0.05.. -depth + 0.11) so 0 z-fighting.
   */
  const addWindowFrame = (
    w: WallFrame,
    t0: number,
    t1: number,
    y0: number,
    y1: number,
    depth: number,
    style: 'sash3' | 'sash4' | 'casement6' | 'casement2' | 'attic',
    frameMat: C = 'frame',
  ) => {
    const fT = style === 'attic' ? 0.055 : 0.068;
    const oBack = -depth + 0.05; // 5 cm in front of glass back => zero z-fight
    const oFront = Math.min(-0.04, oBack + 0.075);
    const oBarBack = oBack;
    const oBarFront = oBack + 0.045;

    // Outer 4-sided frame (avoiding overlap at corners)
    wallBox(w, t0, t1, y0, y0 + fT, oBack, oFront, frameMat); // bottom rail
    wallBox(w, t0, t1, y1 - fT, y1, oBack, oFront, frameMat); // top rail
    wallBox(w, t0, t0 + fT, y0 + fT, y1 - fT, oBack, oFront, frameMat); // left jamb
    wallBox(w, t1 - fT, t1, y0 + fT, y1 - fT, oBack, oFront, frameMat); // right jamb

    const iw0 = t0 + fT;
    const iw1 = t1 - fT;
    const iy0 = y0 + fT;
    const iy1 = y1 - fT;
    const iw = iw1 - iw0;
    const ih = iy1 - iy0;

    if (style === 'sash3' || style === 'sash4') {
      // Upper transom bar at ~56% height (classic Amsterdam 1912 sash proportion)
      const yMid = iy0 + ih * 0.54;
      const barH = 0.055;
      wallBox(w, iw0, iw1, yMid - barH / 2, yMid + barH / 2, oBarBack, oBarFront, frameMat);
      // Vertical glazing bars in upper sash (3 or 4 panes)
      const panes = style === 'sash4' ? 4 : 3;
      const mW = 0.028;
      for (let k = 1; k < panes; k++) {
        const tm = iw0 + (iw * k) / panes;
        wallBox(w, tm - mW / 2, tm + mW / 2, yMid + barH / 2, iy1, oBarBack, oBarFront, frameMat);
      }
    } else if (style === 'casement6') {
      // 2 casements, each divided 3x2 panes
      const tMid = (iw0 + iw1) / 2;
      const mThick = 0.055;
      wallBox(w, tMid - mThick / 2, tMid + mThick / 2, iy0, iy1, oBarBack, oFront, frameMat);
      const yBar = iy0 + ih * 0.50;
      const barW = 0.026;
      // Horizontal glazing bars on both casements
      wallBox(w, iw0, tMid - mThick / 2, yBar - barW / 2, yBar + barW / 2, oBarBack, oBarFront, frameMat);
      wallBox(w, tMid + mThick / 2, iw1, yBar - barW / 2, yBar + barW / 2, oBarBack, oBarFront, frameMat);
      // 2 vertical muntins per casement (making 3 vertical lights each side)
      for (const [c0, c1] of [
        [iw0, tMid - mThick / 2],
        [tMid + mThick / 2, iw1],
      ] as [number, number][]) {
        for (const frac of [1 / 3, 2 / 3]) {
          const tx = c0 + (c1 - c0) * frac;
          wallBox(w, tx - barW / 2, tx + barW / 2, iy0, yBar - barW / 2, oBarBack, oBarFront, frameMat);
          wallBox(w, tx - barW / 2, tx + barW / 2, yBar + barW / 2, iy1, oBarBack, oBarFront, frameMat);
        }
      }
    } else if (style === 'casement2') {
      // Tall 2-casement window with central vertical mullion + high transom
      const tMid = (iw0 + iw1) / 2;
      const mThick = 0.055;
      wallBox(w, tMid - mThick / 2, tMid + mThick / 2, iy0, iy1, oBarBack, oFront, frameMat);
    }
  };

  // ============================================================================
  // 1. FOUNDATION SKIRT (-0.80..0.00 m) & INNER STRUCTURAL CORE (watertight)
  // ============================================================================
  // Exact BAG polygon foundation skirt below ground (prevents floating on any relief)
  solidPrism(ring, -0.80, 0.0, 'greyBrick');

  // Inner watertight backing core inset 0.65 m from exposed East/South walls so it never
  // interferes with cut-in window reveals (0.20 m) or the recessed entrance porch (0.55 m),
  // while keeping party walls flush on the exact BAG line.
  const insetEastSouth = (p: [number, number], eIn: number, sIn: number): [number, number] => [
    p[0] - eIn * wEast.normal[0] - sIn * wSouth.normal[0],
    p[1] - eIn * wEast.normal[1] - sIn * wSouth.normal[1],
  ];
  const coreRing: [number, number][] = [
    insetEastSouth(NE, 0.65, 0.0),
    NW,
    insetEastSouth(SW, 0.0, 0.65),
    insetEastSouth(SE, 0.65, 0.65),
  ];
  solidPrism(coreRing, 0.0, 16.95, 'brick');

  // Close the 0.65 m outer party-wall return strips at NE (North wall) and SW (West wall)
  // as single outward-facing quads stopped cleanly between plinth (0.55) and coping (17.44 / 16.96)
  // so there is 0.0 m2 coplanar overlap with coreRing, plinth, or parapet coping.
  {
    const pN = (t: number, y: number) => toWorld(wNorth, t, y, 0.0);
    addQuads([[pN(0.0, 0.55), pN(0.65, 0.55), pN(0.65, 17.44), pN(0.0, 17.44)]], 'brick');
    const pW = (t: number, y: number) => toWorld(wWest, t, y, 0.0);
    addQuads([[pW(wWest.len - 0.65, 0.44), pW(wWest.len, 0.44), pW(wWest.len, 16.96), pW(wWest.len - 0.65, 16.96)]], 'brick');
  }

  // ============================================================================
  // 2. EAST FRONT (Johannes Vermeerplein, w01-70, 14.956 m, bearing 70 deg)
  // ============================================================================
  // Ground plinth strip (y = 0.00..0.55 m) in darker plinth brick
  wallBox(wEast, 0.0, wEast.len, 0.0, 0.55, -0.24, 0.04, 'greyBrick');

  // Define all cut-in openings on East front (y = 0.55..17.55 m)
  // Note: Bay 1 left (t=0.0..3.30 m) parapet steps down at y=15.80 m, so we build
  // the East wall in two clean non-overlapping vertical/horizontal zones or one wall
  // with the top-left notch cut cleanly!
  // Actually, splitting East wall at t = 3.30 m is SUPER clean:
  //   - Left corner section: t = 0.00..3.30 m, y = 0.55..15.80 m
  //   - Main East section:   t = 3.30..14.956 m, y = 0.55..17.55 m
  const eastCornerOrigin = [
    SE[0],
    SE[1],
  ] as [number, number];
  const eastSplitPt: [number, number] = [
    SE[0] + 3.30 * wEast.tangent[0],
    SE[1] + 3.30 * wEast.tangent[1],
  ];
  const wEastLeft: WallFrame = {
    origin: eastCornerOrigin,
    tangent: wEast.tangent,
    normal: wEast.normal,
    len: 3.30,
  };
  const wEastMain: WallFrame = {
    origin: eastSplitPt,
    tangent: wEast.tangent,
    normal: wEast.normal,
    len: wEast.len - 3.30,
  };

  // --- East Left (Corner Bay 1: twin windows on 4 floors, y=0.55..15.80 m) ---
  const eastLeftOpenings: (HoledOpening & {style: 'sash3' | 'sash4'})[] = [];
  const bay1Cols: [number, number][] = [
    [0.72, 1.54],
    [1.82, 2.64],
  ];
  const eastFloors: [number, number][] = [
    [0.78, 3.05],   // Ground floor
    [4.95, 7.08],   // 1st floor
    [8.35, 10.48],  // 2nd floor
    [11.82, 13.95], // 3rd floor
  ];
  for (const [y0, y1] of eastFloors) {
    for (const [t0, t1] of bay1Cols) {
      eastLeftOpenings.push({t0, t1, y0, y1, depth: 0.22, style: 'sash3'});
    }
  }
  emitHoledWall(wEastLeft, 0.55, 15.80, eastLeftOpenings, 'brick', 'brick', 'glass');
  for (const op of eastLeftOpenings) {
    addWindowFrame(wEastLeft, op.t0, op.t1, op.y0, op.y1, op.depth, op.style);
  }
  // Close top thickness of East Left parapet (y=15.80 m, inset 0.04 m from South face to avoid SE corner z-fight)
  wallBox(wEastLeft, 0.04, 3.30, 15.72, 15.84, -0.65, 0.06, 'stone');

  // 3-storey cream-stone vertical bay frame on East Left (t=0.46..2.90 m, y=0.55..14.05 m)
  // Three continuous vertical stone piers framing the twin windows
  for (const [p0, p1] of [
    [0.46, 0.70],
    [1.56, 1.80],
    [2.66, 2.90],
  ] as [number, number][]) {
    // Ground floor piers (under balcony)
    wallBox(wEastLeft, p0, p1, 0.55, 3.12, 0.05, 0.20, 'stone');
    // Upper 3-storey continuous piers (above balcony to stone hood)
    wallBox(wEastLeft, p0, p1, 4.92, 14.08, 0.05, 0.22, 'stone');
  }
  // Horizontal stone lintels/sills and decorative textured brick spandrel panels in Bay 1
  for (const ySp of [7.12, 10.52]) {
    // Textured darker brick spandrel panel between 1st-2nd and 2nd-3rd floors
    wallBox(wEastLeft, 0.70, 1.56, ySp + 0.08, ySp + 1.18, 0.05, 0.14, 'greyBrick');
    wallBox(wEastLeft, 1.80, 2.66, ySp + 0.08, ySp + 1.18, 0.05, 0.14, 'greyBrick');
    // Subtle stone sill courses
    wallBox(wEastLeft, 0.70, 1.56, ySp + 1.18, ySp + 1.28, 0.05, 0.19, 'stone');
    wallBox(wEastLeft, 1.80, 2.66, ySp + 1.18, ySp + 1.28, 0.05, 0.19, 'stone');
  }

  // ICONIC CREAM-STONE SLOPED HOOD / CANTILEVERED GABLET OVER BAY 1 (y = 14.02..15.32 m)
  // Main horizontal soffit cornice band + row of carved dentil brackets underneath
  wallBox(wEastLeft, 0.26, 3.10, 14.02, 14.18, 0.05, 0.44, 'stone');
  for (let tD = 0.36; tD <= 2.98; tD += 0.22) {
    wallBox(wEastLeft, tD, tD + 0.10, 13.86, 14.02, 0.18, 0.38, 'stone');
  }
  // Sloped trapezoidal stone hood body (stepped/sloped prism from o=0.44 at y=14.18 back to o=0.10 at y=15.22)
  {
    const hT0 = 0.26, hT1 = 3.10, hTmid = 1.68;
    const yBot = 14.18, yTop = 15.16, yPeak = 15.34;
    const oBot = 0.44, oTop = 0.14;
    const p = (t: number, y: number, o: number) => toWorld(wEastLeft, t, y, o);
    // Front sloped trapezoidal face (2 quads meeting at subtle central ridge)
    addQuads(
      [
        [p(hT0, yBot, oBot), p(hTmid, yBot, oBot), p(hTmid, yPeak, oTop), p(hT0 + 0.22, yTop, oTop)],
        [p(hTmid, yBot, oBot), p(hT1, yBot, oBot), p(hT1 - 0.22, yTop, oTop), p(hTmid, yPeak, oTop)],
        // Top cap back to wall
        [p(hT0 + 0.22, yTop, oTop), p(hTmid, yPeak, oTop), p(hTmid, yPeak, 0.0), p(hT0 + 0.22, yTop, 0.0)],
        [p(hTmid, yPeak, oTop), p(hT1 - 0.22, yTop, oTop), p(hT1 - 0.22, yTop, 0.0), p(hTmid, yPeak, 0.0)],
        // Left & right cheek returns
        [p(hT0, yBot, 0.0), p(hT0, yBot, oBot), p(hT0 + 0.22, yTop, oTop), p(hT0 + 0.22, yTop, 0.0)],
        [p(hT1, yBot, oBot), p(hT1, yBot, 0.0), p(hT1 - 0.22, yTop, 0.0), p(hT1 - 0.22, yTop, oTop)],
      ],
      'stone',
    );
  }

  // --- East Main (Bays 2, 3, 4, 5: y = 0.55..17.55 m) ---
  // Coordinates relative to wEastMain (t_main = t_east - 3.30)
  const mainCols: [number, number][] = [
    [1.45, 2.65],  // Bay 2 (t_east = 4.75..5.95)
    [4.95, 6.15],  // Bay 3 (t_east = 8.25..9.45)
    [7.15, 8.35],  // Bay 4 (t_east = 10.45..11.65)
    [9.35, 10.55], // Bay 5 (t_east = 12.65..13.85)
  ];
  const eastMainOpenings: (HoledOpening & {style: 'sash3' | 'attic'})[] = [];
  for (const [y0, y1] of eastFloors) {
    for (const [t0, t1] of mainCols) {
      eastMainOpenings.push({t0, t1, y0, y1, depth: 0.20, style: 'sash3'});
    }
  }
  // 3 small square attic windows above Bays 3, 4, 5 (y = 15.62..16.12 m)
  const atticBays = mainCols.slice(1); // Bays 3, 4, 5
  for (const [t0, t1] of atticBays) {
    const tc = (t0 + t1) / 2;
    eastMainOpenings.push({
      t0: tc - 0.26,
      t1: tc + 0.26,
      y0: 15.62,
      y1: 16.12,
      depth: 0.18,
      style: 'attic',
    });
  }

  emitHoledWall(wEastMain, 0.55, 17.55, eastMainOpenings, 'brick', 'brick', 'glass');
  for (const op of eastMainOpenings) {
    addWindowFrame(wEastMain, op.t0, op.t1, op.y0, op.y1, op.depth, op.style);
    if (op.style === 'sash3') {
      // Crisp stone window sill under every main East window
      wallBox(wEastMain, op.t0 - 0.04, op.t1 + 0.04, op.y0 - 0.09, op.y0, 0.0, 0.08, 'stone');
    }
  }

  // Vertical decorative fluted brick relief aprons under 2nd and 3rd floor windows on Bays 2-5
  for (const [t0, t1] of mainCols) {
    for (const [yA0, yA1] of [
      [7.16, 8.22],
      [10.56, 11.70],
    ] as [number, number][]) {
      // 3 vertical projecting brick strips per apron
      for (const frac of [0.16, 0.50, 0.84]) {
        const tx = t0 + (t1 - t0) * frac;
        wallBox(wEastMain, tx - 0.07, tx + 0.07, yA0, yA1, 0.05, 0.11, 'greyBrick');
      }
    }
  }

  // Expressive Amsterdam School V-shaped diamond corbel brick aprons + curved brow hoods on Attic Bays 3, 4, 5
  for (const [t0, t1] of atticBays) {
    const tc = (t0 + t1) / 2;
    // Stepped V-chevron / diamond corbel below each attic window (5 descending steps)
    for (let s = 0; s < 5; s++) {
      const halfW = 0.62 - s * 0.11;
      const yTop = 15.56 - s * 0.13;
      const yBot = yTop - 0.13;
      const proj = 0.13 - s * 0.015;
      wallBox(wEastMain, tc - halfW, tc + halfW, yBot, yTop, 0.05, proj, 'greyBrick');
    }
    // Sculpted arched/stepped dark brick & stone brow hood above each attic window (y=16.24..16.72 m)
    wallBox(wEastMain, tc - 0.72, tc + 0.72, 16.24, 16.46, 0.05, 0.18, 'greyBrick');
    wallBox(wEastMain, tc - 0.54, tc + 0.54, 16.46, 16.64, 0.05, 0.22, 'greyBrick');
    wallBox(wEastMain, tc - 0.30, tc + 0.30, 16.64, 16.76, 0.05, 0.24, 'stone');
    // Flanking vertical brick pilasters framing each attic bay
    wallBox(wEastMain, tc - 0.74, tc - 0.58, 14.10, 16.24, 0.05, 0.11, 'greyBrick');
    wallBox(wEastMain, tc + 0.58, tc + 0.74, 14.10, 16.24, 0.05, 0.11, 'greyBrick');
  }

  // Stepped dentilled brick cornice & parapet coping along top of East Main (y=17.12..17.65 m)
  wallBox(wEastMain, 0.0, wEastMain.len, 17.12, 17.30, 0.05, 0.12, 'greyBrick');
  for (let tD = 0.10; tD < wEastMain.len - 0.15; tD += 0.32) {
    wallBox(wEastMain, tD, tD + 0.14, 17.30, 17.44, 0.05, 0.15, 'greyBrick');
  }
  wallBox(wEastMain, 0.0, wEastMain.len, 17.44, 17.62, -0.65, 0.16, 'greyBrick');

  // ============================================================================
  // 3. SOUTH FRONT (Nicolaas Maesstraat 32, w02-160, 6.190 m, bearing 160 deg)
  // ============================================================================
  // Ground plinth strip (right of entrance portico)
  wallBox(wSouth, 2.34, wSouth.len, 0.0, 0.55, -0.24, 0.04, 'greyBrick');

  const southOpenings: (HoledOpening & {
    kind: 'portico' | 'sash4' | 'casement6' | 'casement2' | 'attic';
    backMat?: C;
    revealMat?: C;
  })[] = [
    // Ground floor left: deeply recessed twin-door residential entrance portico (0.55 m deep)
    {t0: 0.24, t1: 2.12, y0: 0.44, y1: 2.92, depth: 0.55, kind: 'portico', backMat: 'red', revealMat: 'stone'},
    // Ground floor right: large tall sash window
    {t0: 3.30, t1: 4.68, y0: 0.85, y1: 3.05, depth: 0.22, kind: 'sash4'},
    // 1st floor: 2 shorter wide 6-pane casement windows above the balcony
    {t0: 0.50, t1: 1.88, y0: 4.95, y1: 6.45, depth: 0.20, kind: 'casement6'},
    {t0: 3.30, t1: 4.68, y0: 4.95, y1: 6.45, depth: 0.20, kind: 'casement6'},
    // 2nd floor: 2 medium-tall 2-casement windows
    {t0: 0.50, t1: 1.88, y0: 8.35, y1: 10.40, depth: 0.20, kind: 'casement2'},
    {t0: 3.30, t1: 4.68, y0: 8.35, y1: 10.40, depth: 0.20, kind: 'casement2'},
    // 3rd floor: 2 medium-tall 2-casement windows
    {t0: 0.50, t1: 1.88, y0: 11.82, y1: 13.92, depth: 0.20, kind: 'casement2'},
    {t0: 3.30, t1: 4.68, y0: 11.82, y1: 13.92, depth: 0.20, kind: 'casement2'},
    // Attic: 3 small horizontal white windows
    {t0: 0.78, t1: 1.54, y0: 15.55, y1: 16.10, depth: 0.18, kind: 'attic'},
    {t0: 2.34, t1: 3.10, y0: 15.55, y1: 16.10, depth: 0.18, kind: 'attic'},
    {t0: 3.90, t1: 4.66, y0: 15.55, y1: 16.10, depth: 0.18, kind: 'attic'},
  ];

  emitHoledWall(wSouth, 0.44, 17.10, southOpenings, 'brick', 'brick', 'glass');
  // Fill wall below y=0.44 under the portico threshold
  wallBox(wSouth, 0.0, 2.34, 0.0, 0.44, -0.55, 0.0, 'stone');

  for (const op of southOpenings) {
    if (op.kind === 'portico') continue;
    addWindowFrame(wSouth, op.t0, op.t1, op.y0, op.y1, op.depth, op.kind);
    if (op.kind !== 'attic') {
      wallBox(wSouth, op.t0 - 0.04, op.t1 + 0.04, op.y0 - 0.09, op.y0, 0.0, 0.08, 'stone');
    }
  }

  // --- Nicolaas Maesstraat 32 Entrance Portico details ---
  // 3 stone entrance steps descending from y=0.44 m
  wallBox(wSouth, 0.04, 2.34, 0.00, 0.15, 0.0, 0.56, 'concrete');
  wallBox(wSouth, 0.04, 2.34, 0.15, 0.30, 0.0, 0.38, 'concrete');
  wallBox(wSouth, 0.04, 2.34, 0.30, 0.44, 0.0, 0.20, 'concrete');
  // Bold cream-stone pilaster surround + ribbed capitals + entablature lintel
  wallBox(wSouth, 0.04, 0.24, 0.44, 2.92, 0.05, 0.16, 'stone');
  wallBox(wSouth, 2.12, 2.34, 0.44, 2.92, 0.05, 0.16, 'stone');
  // Carved horizontal ribbed capitals at top of pilasters
  for (const yCap of [2.66, 2.78, 2.88]) {
    wallBox(wSouth, 0.02, 0.28, yCap, yCap + 0.06, 0.05, 0.20, 'stone');
    wallBox(wSouth, 2.08, 2.36, yCap, yCap + 0.06, 0.05, 0.20, 'stone');
  }
  // Thick cream-stone entablature lintel spanning the portico
  wallBox(wSouth, 0.02, 2.36, 2.92, 3.20, 0.05, 0.18, 'stone');
  // Central cream-stone pier dividing the twin recessed wooden doors
  wallBox(wSouth, 1.12, 1.24, 0.44, 2.92, -0.50, -0.10, 'stone');
  // Door jambs, dark glazed upper lites, and brass-toned handles on both wooden doors
  // Mounted flush against the recessed door plane (-0.55..-0.47) using non-opening trim slots
  for (const [d0, d1] of [
    [0.26, 1.10],
    [1.26, 2.10],
  ] as [number, number][]) {
    const dc = (d0 + d1) / 2;
    // Cream-stone door transom bar inside recess
    wallBox(wSouth, d0, d1, 2.74, 2.88, -0.55, -0.47, 'stone');
    // Dark recessed glazed upper panel on each wooden door (slate slot, flush to door back)
    wallBox(wSouth, dc - 0.13, dc + 0.13, 1.62, 2.38, -0.55, -0.48, 'slate');
    // Door threshold kickplate
    wallBox(wSouth, d0 + 0.04, d1 - 0.04, 0.46, 0.62, -0.55, -0.48, 'bronze');
  }

  // Tall vertical 3-column fluted header-brick relief panels between 1st-2nd and 2nd-3rd floors on South front
  for (const [t0, t1] of [
    [0.50, 1.88],
    [3.30, 4.68],
  ] as [number, number][]) {
    for (const [yA0, yA1] of [
      [6.54, 8.24],
      [10.48, 11.72],
    ] as [number, number][]) {
      for (const frac of [0.18, 0.50, 0.82]) {
        const tx = t0 + (t1 - t0) * frac;
        wallBox(wSouth, tx - 0.075, tx + 0.075, yA0, yA1, 0.05, 0.11, 'greyBrick');
      }
    }
    // Flanking vertical brick framing ribs running up the bay edges
    wallBox(wSouth, t0 - 0.14, t0 - 0.04, 4.95, 14.00, 0.05, 0.10, 'greyBrick');
    wallBox(wSouth, t1 + 0.04, t1 + 0.14, 4.95, 14.00, 0.05, 0.10, 'greyBrick');
  }

  // South stepped brick parapet cornice (y=16.78..17.16 m) + raised SE corner brick pier (y=17.10..17.75 m)
  wallBox(wSouth, 0.0, wSouth.len, 16.78, 16.96, 0.05, 0.12, 'greyBrick');
  wallBox(wSouth, 0.0, wSouth.len, 16.96, 17.16, -0.65, 0.15, 'greyBrick');
  // Raised SE corner pier stepping up cleanly (visible in w02-160.alt.jpg)
  wallBox(wSouth, 5.45, wSouth.len, 17.16, 17.75, -0.65, 0.15, 'brick');
  wallBox(wSouth, 5.42, wSouth.len + 0.04, 17.75, 17.85, -0.68, 0.18, 'stone');

  // ============================================================================
  // 4. CONTINUOUS 1ST-FLOOR BALCONY (wrapping SE corner from South onto East!)
  // ============================================================================
  const balProj = 0.72;
  // Sculpted cream-stone corbel brackets (2-tier stepped consoles) along East front
  for (let i = 0; i < 11; i++) {
    const tc = 0.45 + i * 1.40;
    wallBox(wEast, tc - 0.12, tc + 0.12, 3.36, 3.68, 0.05, 0.58, 'stone');
    wallBox(wEast, tc - 0.10, tc + 0.10, 3.12, 3.36, 0.05, 0.34, 'stone');
  }
  // Sculpted cream-stone corbel brackets along South front
  for (const tc of [0.55, 1.90, 3.25, 4.60, 5.75]) {
    wallBox(wSouth, tc - 0.12, tc + 0.12, 3.36, 3.68, 0.05, 0.58, 'stone');
    wallBox(wSouth, tc - 0.10, tc + 0.10, 3.12, 3.36, 0.05, 0.34, 'stone');
  }

  // Balcony floor slab (stone/concrete, y=3.68..3.98 m) wrapping cleanly around SE corner!
  // East run (starts at t = -balProj to include the corner square)
  wallBox(wEast, -balProj, wEast.len, 3.68, 3.98, 0.0, balProj, 'concrete');
  // South run (stops at t = wSouth.len so zero overlap with the East corner square)
  wallBox(wSouth, 0.0, wSouth.len, 3.68, 3.98, 0.0, balProj, 'concrete');

  // Continuous patterned dark-brick balcony parapet (y=3.98..4.86 m, 0.20 m thick) + 10 cm stone coping
  // East parapet wall (t = -balProj .. wEast.len, o = balProj-0.20 .. balProj)
  wallBox(wEast, -balProj, wEast.len, 3.98, 4.86, balProj - 0.20, balProj, 'greyBrick');
  wallBox(wEast, -balProj - 0.03, wEast.len, 4.86, 4.96, balProj - 0.23, balProj + 0.03, 'stone');
  // South parapet wall (t = 0 .. wSouth.len + balProj - 0.20 so clean butt joint with East parapet, 0 overlap!)
  wallBox(wSouth, 0.0, wSouth.len + balProj - 0.20, 3.98, 4.86, balProj - 0.20, balProj, 'greyBrick');
  wallBox(wSouth, 0.0, wSouth.len + balProj - 0.20, 4.86, 4.96, balProj - 0.23, balProj + 0.03, 'stone');

  // Iconic Amsterdam School checkerboard projecting brick relief blocks on the balcony parapet!
  for (let row = 0; row < 3; row++) {
    const yB0 = 4.06 + row * 0.26;
    const yB1 = yB0 + 0.18;
    const shift = (row % 2) * 0.22;
    // East parapet relief blocks
    for (let tb = -0.50 + shift; tb < wEast.len - 0.22; tb += 0.44) {
      wallBox(wEast, tb, tb + 0.20, yB0, yB1, balProj, balProj + 0.06, 'brick');
    }
    // South parapet relief blocks
    for (let tb = 0.10 + shift; tb < wSouth.len + 0.30; tb += 0.44) {
      wallBox(wSouth, tb, tb + 0.20, yB0, yB1, balProj, balProj + 0.06, 'brick');
    }
  }

  // ============================================================================
  // 5. TERRACOTTA PANTILE MANSARD ROOF, RIDGE CAP, SKYLIGHTS & BRICK CHIMNEY
  // ============================================================================
  // Main roof rises behind the East (y=17.40 m; stepped down to 15.80 m on SE Bay 1)
  // and South (y=17.00 m) parapets up to the ridge deck at y = 19.65 m (3DBAG nok = 19.51 m).
  const yRidge = 19.65;
  const yEaveMain = 17.35;
  const yEaveSouth = 16.95;

  // Inner flat bitumen deck inset 1.85 m from East and South walls (watertight solid slab)
  const deckRing: [number, number][] = [
    insetEastSouth(NE, 1.85, 0.0),
    NW,
    insetEastSouth(SW, 0.0, 1.85),
    insetEastSouth(SE, 1.85, 1.85),
  ];
  // Solid brick attic volume from 16.95 up to yRidge - 0.14 so West/North party walls stay uniform brick,
  // topped by a 0.14 m flat bitumen deck ('slate')
  solidPrism(deckRing, 16.95, yRidge - 0.14, 'brick');
  solidPrism(deckRing, yRidge - 0.14, yRidge, 'slate');

  // Sloped terracotta pantile roof faces (East slope, South slope, and corner hip)
  // Build as closed sloped prisms/wedges with pantile rib strips!
  {
    const eTop0 = insetEastSouth(NE, 1.85, 0.0);
    const eTop1 = insetEastSouth(SE, 1.85, 1.85);
    const sTop0 = insetEastSouth(SW, 0.0, 1.85);

    const eBot0 = insetEastSouth(NE, 0.20, 0.0);
    const eBot1 = insetEastSouth(SE, 0.20, 0.20);
    const sBot0 = insetEastSouth(SW, 0.0, 0.20);

    const p3 = (xy: [number, number], y: number): [number, number, number] => [xy[0], y, xy[1]];

    // East terracotta roof slope (from SE corner to NE party wall)
    addQuads(
      [
        // Outer sloped pantile face (East)
        [p3(eBot1, yEaveMain), p3(eBot0, yEaveMain), p3(eTop0, yRidge), p3(eTop1, yRidge)],
        // Outer sloped pantile face (South)
        [p3(sBot0, yEaveSouth), p3(eBot1, yEaveMain), p3(eTop1, yRidge), p3(sTop0, yRidge)],
      ],
      'ochre',
    );
    // Close the North & West triangular gable cheeks under the roof slopes (inset 0.03 m inside party-wall plane? No, flush and starting strictly above coreRing y=16.95!)
    addTris(
      [
        [p3(eBot0, yEaveMain), p3(eTop0, yEaveMain), p3(eTop0, yRidge)],
        [p3(sBot0, yEaveSouth), p3(sTop0, yRidge), p3(sTop0, yEaveSouth)],
      ],
      'brick',
    );
    // Close the strip on North party wall between coreRing (16.95) and East eave (17.35)
    addQuads(
      [
        [p3(eBot0, 16.95), p3(eTop0, 16.95), p3(eTop0, yEaveMain), p3(eBot0, yEaveMain)],
      ],
      'brick',
    );

    // Stepped-down terracotta roof slope directly over the SE corner bay (t_east = 0.0..3.30, y = 15.80..17.45 m)
    const bayBot0 = toWorld(wEastLeft, 0.15, 15.80, -0.20);
    const bayBot1 = toWorld(wEastLeft, 3.28, 15.80, -0.20);
    const bayTop0 = toWorld(wEastLeft, 0.15, 17.45, -1.05);
    const bayTop1 = toWorld(wEastLeft, 3.28, 17.45, -1.05);
    addQuads([[bayBot0, bayBot1, bayTop1, bayTop0]], 'ochre');
    addTris([[bayBot1, toWorld(wEastLeft, 3.28, 15.80, -1.05), bayTop1]], 'ochre');

    // Pantile rib strips along East & South roof slopes (adds crisp Dutch pantile texture!)
    const nEastRibs = 28;
    for (let i = 1; i < nEastRibs; i++) {
      const f = i / nEastRibs;
      const bPt: [number, number] = [
        eBot1[0] + (eBot0[0] - eBot1[0]) * f,
        eBot1[1] + (eBot0[1] - eBot1[1]) * f,
      ];
      const tPt: [number, number] = [
        eTop1[0] + (eTop0[0] - eTop1[0]) * f,
        eTop1[1] + (eTop0[1] - eTop1[1]) * f,
      ];
      const rW = 0.04;
      const dx = wEast.tangent[0] * rW;
      const dz = wEast.tangent[1] * rW;
      const lift = 0.08; // 8 cm proud of roof slope (above z-fight threshold)
      const q0: [number, number, number] = [bPt[0] - dx, yEaveMain + lift, bPt[1] - dz];
      const q1: [number, number, number] = [bPt[0] + dx, yEaveMain + lift, bPt[1] + dz];
      const q2: [number, number, number] = [tPt[0] + dx, yRidge + lift, tPt[1] + dz];
      const q3: [number, number, number] = [tPt[0] - dx, yRidge + lift, tPt[1] - dz];
      addQuads([[q0, q1, q2, q3]], 'ochre');
    }

    const nSouthRibs = 12;
    for (let i = 1; i < nSouthRibs; i++) {
      const f = i / nSouthRibs;
      const bPt: [number, number] = [
        sBot0[0] + (eBot1[0] - sBot0[0]) * f,
        sBot0[1] + (eBot1[1] - sBot0[1]) * f,
      ];
      const tPt: [number, number] = [
        sTop0[0] + (eTop1[0] - sTop0[0]) * f,
        sTop0[1] + (eTop1[1] - sTop0[1]) * f,
      ];
      const rW = 0.04;
      const dx = wSouth.tangent[0] * rW;
      const dz = wSouth.tangent[1] * rW;
      const lift = 0.08;
      const q0: [number, number, number] = [bPt[0] - dx, yEaveSouth + (yEaveMain - yEaveSouth) * f + lift, bPt[1] - dz];
      const q1: [number, number, number] = [bPt[0] + dx, yEaveSouth + (yEaveMain - yEaveSouth) * f + lift, bPt[1] + dz];
      const q2: [number, number, number] = [tPt[0] + dx, yRidge + lift, tPt[1] + dz];
      const q3: [number, number, number] = [tPt[0] - dx, yRidge + lift, tPt[1] - dz];
      addQuads([[q0, q1, q2, q3]], 'ochre');
    }

    // Patinated green-grey copper/zinc ridge cap along East & South ridges
    wallBox(wEast, 1.85, wEast.len, yRidge, yRidge + 0.20, -2.02, -1.78, 'copper');
    wallBox(wSouth, 0.0, wSouth.len - 1.78, yRidge, yRidge + 0.20, -2.02, -1.78, 'copper');
  }

  // Roof skylights (visible on right of East slope & center of South slope; stone curb so not flagged as wall overhang)
  wallBox(wEast, 12.20, 13.10, 17.80, 18.60, -1.15, -0.75, 'stone');
  wallBox(wSouth, 2.20, 3.15, 17.55, 18.30, -1.15, -0.75, 'stone');

  // Tall brick chimney stack near SE corner (clearly visible in BOTH w01-70.alt.jpg and w02-160.alt.jpg!)
  wallBox(wEast, 1.65, 2.75, 17.30, 20.85, -2.65, -1.75, 'brick');
  wallBox(wEast, 1.58, 2.82, 20.85, 21.05, -2.72, -1.68, 'greyBrick');
  wallBox(wEast, 1.75, 2.65, 21.05, 21.20, -2.55, -1.85, 'stone');
}
