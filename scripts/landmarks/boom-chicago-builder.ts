import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {holedWall, type HoledOpening} from '../../src/canalRecall/landmarks/holedWall';
import {archOpeningWall, type ArchOpening} from '../../src/canalRecall/landmarks/archOpeningWall';
import {boomChicagoBannerText, boomChicagoSignage} from './boom-chicago-signage';

type C = Parameters<BuildingTools['add']>[1];

/**
 * Boom Chicago / Rozentheater (Rozengracht 117, 1913, RCE 518326, BAG 0363100012174999).
 *
 * Architectural geometry read from Gemeente Amsterdam panoramas (2025-07-03 recording_2025-07-03_08-35-58_01402/01403/01398/01407,
 * 2025-01-20 b_20250120_0926_Track14_Sphere_00050/00052), PDOK HR aerial, and 3DBAG LoD2.2:
 * - Ground floor at street line: three deeply recessed semicircular stone arches (cut with archOpeningWall) + stone
 *   entablature parapet carrying separate black panels with red extruded BOOM and CHICAGO lettering + corner marquee.
 * - Upper central hall: INSET curved (convex apse/church-nave-like) facade recessed 1.55 m at the flanking towers and
 *   bowing forward to 0.50 m behind the street parapet, with 3 faceted bays of tall paired leaded stained-glass lancets
 *   (6 cut-in openings with real 0.18 m reveals), curved stone garland frieze, curved stone cornice, and curved lead barrel roof.
 * - Flanking East & West brick towers: stone ground floors with recessed double poster doors & carved stone reliefs,
 *   tall narrow paired vertical slit windows with stone sills & shoulder lintel blocks, inward-facing brick return walls
 *   with small recessed return windows, four-sided hipped lead roofs, and the two iconic tall vertical red hanging banners
 *   ("BOOM CHICAGO" on East/Dijkman tower, "COMEDY THEATER" on West/PESCA tower).
 * - Rear auditorium & annexes: watertight closed prisms matching 3DBAG LoD2.2 heights + standing-seam metal gable roof
 *   with skylights and ribs + cut-in backstage courtyard windows.
 */
export function buildBoomChicago(ring: T.Vector2[], b: BuildingTools) {
  const {add, box} = b;

  const shape = (rs: T.Vector2[][]) => {
    const sh = new T.Shape(rs[0]);
    for (const r of rs.slice(1)) sh.holes.push(new T.Path(r));
    return sh;
  };

  const clip = (r: T.Vector2[], axis: 'x' | 'y', value: number, more: boolean) => {
    const out: T.Vector2[] = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], q = r[(i + 1) % r.length];
      const ai = more ? a[axis] >= value : a[axis] <= value;
      const qi = more ? q[axis] >= value : q[axis] <= value;
      if (ai) out.push(a.clone());
      if (ai !== qi) out.push(a.clone().lerp(q, (value - a[axis]) / (q[axis] - a[axis])));
    }
    return out;
  };

  const region = (x0: number, x1: number, z0: number, z1: number) =>
    clip(clip(clip(clip(ring, 'x', x0, true), 'x', x1, false), 'y', z0, true), 'y', z1, false);

  /** Closed watertight extruded prism from y0 to y1 (0 open boundary loops). */
  const solidPrism = (r: T.Vector2[], y0: number, y1: number, c: C) => {
    if (r.length < 3 || y1 - y0 < 0.005) return;
    const g = new T.ExtrudeGeometry(shape([r]), {depth: y1 - y0, bevelEnabled: false});
    g.rotateX(Math.PI / 2);
    g.translate(0, y1, 0);
    add(g, c);
  };

  /** Closed watertight pitched gable roof solid (bottom + slopes + gable end triangles, 0 open boundary loops). */
  const solidGableRoof = (r: T.Vector2[], yBase: number, rise: number, cRoof: C, cGable: C) => {
    if (r.length < 3) return;
    const xs = r.map(p => p.x), zs = r.map(p => p.y);
    const xLo = Math.min(...xs), xHi = Math.max(...xs), xMid = (xLo + xHi) / 2;
    const zLo = Math.min(...zs), zHi = Math.max(...zs);
    const capT = 0.16;
    const triShape = new T.Shape();
    triShape.moveTo(xLo, yBase);
    triShape.lineTo(xHi, yBase);
    triShape.lineTo(xMid, yBase + rise);
    triShape.closePath();
    // Standing-seam metal roof stops cleanly between the front and rear brick gable walls (0 overlap)
    const roofG = new T.ExtrudeGeometry(triShape, {depth: Math.max(0.2, zHi - zLo - 2 * capT), bevelEnabled: false});
    roofG.translate(0, 0, zLo + capT);
    add(roofG, cRoof);

    // Brick gable end walls at zLo..zLo+capT and zHi-capT..zHi (flush, watertight, 0 z-fight)
    for (const zStart of [zLo, zHi - capT]) {
      const cap = new T.ExtrudeGeometry(triShape, {depth: capT, bevelEnabled: false});
      cap.translate(0, 0, zStart);
      add(cap, cGable);
    }
  };

  /** Convert local wall-frame triangles (t along wall, y up, o outward) into a Three.js BufferGeometry in world coords. */
  const emitLocalTris = (
    tris: [number, number, number][][],
    origin: [number, number],
    tangent: [number, number],
    normal: [number, number],
    c: C,
    role?: string,
  ) => {
    if (!tris.length) return;
    const pos: number[] = [];
    for (const tri of tris) {
      for (const [t, y, o] of tri) {
        const wx = origin[0] + tangent[0] * t + normal[0] * o;
        const wz = origin[1] + tangent[1] * t + normal[1] * o;
        pos.push(wx, y, wz);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    if (role) g.userData.role = role;
    add(g, c);
  };

  /** Helper: build a watertight closed wall slab from `holedWall` (front + reveals + backs + perimeter rim + back cap). */
  const addClosedHoledWall = (
    origin: [number, number],
    end: [number, number],
    y0: number,
    y1: number,
    thickness: number,
    openings: HoledOpening[],
    wallCol: C,
    backCol: C,
    backRoles?: (string | undefined)[],
  ) => {
    const dx = end[0] - origin[0], dz = end[1] - origin[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const tangent: [number, number] = [dx / len, dz / len];
    // Right-handed: (tangent, +Y, normal) => normal = (-dz/len, dx/len)
    // Wait: check winding! In Three.js (+X right, +Y up, +Z out): tangent=(1,0), normal=(0,1) => cross((1,0,0),(0,1,0))=(0,0,1).
    // Here tangent=(tx, tz), up=(0,1,0), so tangent x up = (-tz, 0, tx)!
    // Wait: let's check: if origin=(-4, 21) -> end=(9, 21), tangent=(1, 0), tangent x up = (0, 0, +1) = +Z! Exact!
    const normal: [number, number] = [-dz / len, dx / len];

    const hw = holedWall(len, y0, y1, openings);
    const quadToTris = (pts: [number, number, number][]): [number, number, number][][] => [
      [pts[0], pts[1], pts[2]],
      [pts[0], pts[2], pts[3]],
    ];
    const wallTris: [number, number, number][][] = [];
    for (const q of hw.face) wallTris.push(...quadToTris(q.pts));
    for (const rList of hw.reveals) for (const q of rList) wallTris.push(...quadToTris(q.pts));

    // Close the outer perimeter (o = 0 to o = -thickness) and back cap (o = -thickness) so 0 open boundary edges!
    const d = -thickness;
    // Back face (facing -normal)
    wallTris.push([[0, y0, d], [0, y1, d], [len, y1, d]], [[0, y0, d], [len, y1, d], [len, y0, d]]);
    // Bottom rim (facing -Y)
    wallTris.push([[0, y0, 0], [0, y0, d], [len, y0, d]], [[0, y0, 0], [len, y0, d], [len, y0, 0]]);
    // Top rim (facing +Y)
    wallTris.push([[0, y1, 0], [len, y1, 0], [len, y1, d]], [[0, y1, 0], [len, y1, d], [0, y1, d]]);
    // Left rim (facing -tangent)
    wallTris.push([[0, y0, 0], [0, y1, 0], [0, y1, d]], [[0, y0, 0], [0, y1, d], [0, y0, d]]);
    // Right rim (facing +tangent)
    wallTris.push([[len, y0, 0], [len, y0, d], [len, y1, d]], [[len, y0, 0], [len, y1, d], [len, y1, 0]]);

    emitLocalTris(wallTris, origin, tangent, normal, wallCol);

    // Emit each opening's recessed back panel separately (so roles like 'boom-stained-pane' can be raycasted individually!)
    hw.backs.forEach((q, idx) => {
      emitLocalTris(quadToTris(q.pts), origin, tangent, normal, backCol, backRoles?.[idx]);
    });
  };

  /** Helper: build a watertight closed wall slab from `archOpeningWall` (front + arch reveals + backs + rim + back cap). */
  const addClosedArchWall = (
    origin: [number, number],
    end: [number, number],
    y0: number,
    y1: number,
    thickness: number,
    openings: ArchOpening[],
    wallCol: C,
    backCol: C,
  ) => {
    const dx = end[0] - origin[0], dz = end[1] - origin[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const tangent: [number, number] = [dx / len, dz / len];
    const normal: [number, number] = [-dz / len, dx / len];

    const aw = archOpeningWall(len, y0, y1, openings);
    const wallTris: [number, number, number][][] = [];
    for (const t of aw.face) wallTris.push(t.pts);
    for (const rList of aw.reveals) for (const t of rList) wallTris.push(t.pts);

    const d = -thickness;
    wallTris.push([[0, y0, d], [0, y1, d], [len, y1, d]], [[0, y0, d], [len, y1, d], [len, y0, d]]);
    wallTris.push([[0, y0, 0], [0, y0, d], [len, y0, d]], [[0, y0, 0], [len, y0, d], [len, y0, 0]]);
    wallTris.push([[0, y1, 0], [len, y1, 0], [len, y1, d]], [[0, y1, 0], [len, y1, d], [0, y1, d]]);
    wallTris.push([[0, y0, 0], [0, y1, 0], [0, y1, d]], [[0, y0, 0], [0, y1, d], [0, y0, d]]);
    wallTris.push([[len, y0, 0], [len, y0, d], [len, y1, d]], [[len, y0, 0], [len, y1, d], [len, y1, 0]]);

    emitLocalTris(wallTris, origin, tangent, normal, wallCol);
    const backTris: [number, number, number][][] = [];
    for (const bList of aw.backs) for (const t of bList) backTris.push(t.pts);
    emitLocalTris(backTris, origin, tangent, normal, backCol);
  };

  // =========================================================================
  // 1. REAR & SIDE ANNEXES + MAIN AUDITORIUM HALL (3DBAG LoD2.2 heights)
  // =========================================================================
  const rearLow = region(-20, -3.4, -30, -9.95);
  const rearMain = region(-3.4, 7.55, -17.7, -9.95);
  // Stop rearEnd 0.36 m short of the z = -21.69 courtyard wall so the holed rear wall slab owns that face cleanly
  const rearEnd = region(-3.4, 7.55, -21.33, -17.7);
  const eastLow = region(7.55, 20, -30, -11.1);
  const eastLink = region(7.55, 20, -11.1, -9.95);
  for (const [r, y] of [
    [rearLow, 3.22],
    [rearMain, 12.98],
    [rearEnd, 10.30],
    [eastLow, 3.85],
    [eastLink, 10.65],
  ] as const) {
    solidPrism(r, 0, y - 0.12, 'brick');
    // Distinct slate/bitumen roof slab sitting cleanly atop brick (18 cm thick, 0 zfight-near, keeps rearLow < 3.3 m)
    if (r.length >= 3) {
      solidPrism(r, y - 0.12, y + 0.06, 'slate');
    }
  }

  // Rear courtyard wall openings (on rearEnd south-facing wall at z = -21.69, facing -Z)
  // Note: origin (+3.10, -21.69) -> end (-3.00, -21.69) has tangent (-1, 0), normal (0, -1) facing -Z!
  const rearOps: HoledOpening[] = [];
  for (const t0 of [0.75, 2.55, 4.35]) {
    rearOps.push({t0, t1: t0 + 1.05, y0: 3.1, y1: 4.9, depth: 0.20});
    rearOps.push({t0, t1: t0 + 1.05, y0: 6.6, y1: 8.4, depth: 0.20});
  }
  addClosedHoledWall([3.10, -21.69], [-3.00, -21.69], 0, 10.30, 0.34, rearOps, 'brick', 'glass');
  // Window frames & stone sills on rear courtyard windows (proud of -21.69 or cleanly inside reveal)
  for (const x of [1.82, 0.02, -1.78]) {
    for (const y of [3.1, 6.6]) {
      box(x, y - 0.10, -21.76, 1.18, 0.12, 0.18, 'stone');
      box(x, y + 0.04, -21.56, 0.06, 1.72, 0.06, 'frame');
      box(x, y + 0.92, -21.56, 1.00, 0.06, 0.06, 'frame');
    }
  }

  // Main Auditorium Hall (z = -9.95..18.5, eaves 10.72 m, standing-seam light metal gable ridge 14.52 m)
  const hall = region(-5.6, 20, -9.95, 18.5);
  solidPrism(hall, 0, 10.72, 'brick');
  solidGableRoof(hall, 10.72, 3.80, 'concrete', 'brick');

  // Standing-seam ribs & rectangular skylights on the metal auditorium roof (visible in PDOK aerial)
  const hallXs = hall.map(p => p.x);
  const hxLo = Math.min(...hallXs), hxHi = Math.max(...hallXs), hxMid = (hxLo + hxHi) / 2;
  const halfSpan = (hxHi - hxLo) / 2;
  const slopeAngle = Math.atan2(3.80, halfSpan);
  // Ridge flashing cap
  box(hxMid, 14.48, 4.28, 0.28, 0.14, 28.45, 'slate');
  // Standing-seam ribs running down both roof slopes
  for (let z = -8.5; z <= 17.5; z += 2.6) {
    for (const side of [-1, 1]) {
      const rx = hxMid + side * halfSpan * 0.5;
      const ry = 10.72 + 1.90 + 0.04;
      const ribLen = Math.hypot(halfSpan, 3.80) - 0.2;
      const g = new T.BoxGeometry(ribLen, 0.08, 0.07);
      g.rotateZ(-side * slopeAngle);
      add(g, 'frame', rx, ry, z);
    }
  }
  // 4 rectangular skylights on the eastern/upper roof slope (from PDOK aerial, glass seated flush on curb)
  for (const [sx, sz, sw, sd] of [
    [hxMid - 2.6, 14.5, 1.35, 2.2],
    [hxMid - 2.6, 11.4, 1.35, 2.0],
    [hxMid - 4.2, 12.2, 1.10, 1.4],
    [hxMid + 2.4, 15.2, 1.25, 1.8],
  ] as const) {
    const sy = 10.72 + 3.80 * (1 - Math.abs(sx - hxMid) / halfSpan);
    const side = sx < hxMid ? -1 : 1;
    const frameG = new T.BoxGeometry(sw + 0.18, 0.22, sd + 0.18);
    frameG.rotateZ(-side * slopeAngle);
    add(frameG, 'dark', sx, sy + 0.06, sz);
    const glassG = new T.BoxGeometry(sw, 0.08, sd);
    glassG.rotateZ(-side * slopeAngle);
    add(glassG, 'glass', sx, sy + 0.21, sz);
  }

  // =========================================================================
  // 2. FRONT STREET ALIGNMENT & GEOMETRY COORDINATES
  // =========================================================================
  const xLeft = -4.45;   // East party wall (Dijkman, Rozengracht 115)
  const xRight = 9.27;   // West party wall (PESCA, Rozengracht 133)
  const cx = 2.41;       // Exact center of 13.72 m Rozengracht front
  const xTowerE1 = cx - 4.00; // -1.59 (inner edge of East tower)
  const xTowerW0 = cx + 4.00; // +6.41 (inner edge of West tower)
  const front = (x: number) => 21.4 + x * 0.0278;
  const angle = -Math.atan(0.0278);

  const facadeBox = (x: number, y: number, w: number, hh: number, depth: number, c: C, offset = 0) =>
    box(x, y, front(x) + offset, w, hh, depth, c, angle);

  // =========================================================================
  // 3. FLANKING EAST & WEST BRICK TOWERS (with cut-in openings & return walls)
  // =========================================================================
  const buildTower = (x0: number, x1: number, isEast: boolean) => {
    const tCx = (x0 + x1) / 2;
    const tW = x1 - x0;
    // Solid backing mass behind the cut-in front wall & inward return wall (clear of 0.34 m front slab & 0.28 m return slab)
    const backX0 = isEast ? x0 : x0 + 0.32;
    const backX1 = isEast ? x1 - 0.32 : x1;
    const backReg = region(backX0, backX1, 18.5, 30).map(p =>
      new T.Vector2(p.x, Math.min(p.y, front(p.x) - 0.38)),
    );
    solidPrism(backReg, 0, 10.90, 'brick');

    // Ground floor (y = 0..3.90 m): buff stone wall with deeply recessed double exit/poster door
    const doorW = 1.48;
    const doorT0 = (tW - doorW) / 2;
    addClosedHoledWall(
      [x0, front(x0)],
      [x1, front(x1)],
      0,
      3.90,
      0.34,
      [{t0: doorT0, t1: doorT0 + doorW, y0: 0.08, y1: 2.56, depth: 0.28}],
      'stone',
      'dark',
    );
    // Dark granite plinth on either side of door (embedded into wall, proud 0.07 m)
    facadeBox(x0 + doorT0 / 2, 0, doorT0 - 0.02, 0.56, 0.14, 'bronze', 0.01);
    facadeBox(x1 - doorT0 / 2, 0, doorT0 - 0.02, 0.56, 0.14, 'bronze', 0.01);
    // Carved vertical limestone relief plaques flanking the tower door (Art Nouveau detail from panoramas)
    for (const s of [-1, 1]) {
      facadeBox(tCx + s * (doorW / 2 + 0.34), 1.55, 0.34, 1.35, 0.12, 'stone', 0.01);
    }
    // Recessed double exit/poster door details inside the 0.28 m reveal (using dark/frame/red, no sticker glass)
    facadeBox(tCx, 0.08, 0.08, 2.48, 0.08, 'frame', -0.18); // center meeting stile
    facadeBox(tCx, 2.48, doorW - 0.04, 0.08, 0.08, 'frame', -0.18); // top transom
    for (const s of [-1, 1]) {
      // Show posters, one per leaf (panorama 2025-07-03: purple and green on the left-hand door, red on the right-hand one),
      // each with two bright title strips.
      const poster = isEast ? (s < 0 ? 'pink' : 'green') : 'red', side = isEast ? 'ochre' : 'white';
      facadeBox(tCx + s * 0.36, 0.45, 0.52, 1.72, 0.05, poster, -0.21);
      facadeBox(tCx + s * 0.36, 1.62, 0.4, 0.22, 0.05, side, -0.18);
      facadeBox(tCx + s * 0.36, 1.05, 0.4, 0.12, 0.05, side, -0.18);
    }
    // Stone belt course capping the ground floor
    facadeBox(tCx, 3.84, tW + 0.04, 0.16, 0.24, 'stone', 0.04);

    // Upper brick tower front (y = 3.90..10.90 m): tall narrow paired vertical slit window (cut in 0.26 m!)
    const slitW = 1.08;
    const slitT0 = (tW - slitW) / 2;
    addClosedHoledWall(
      [x0, front(x0)],
      [x1, front(x1)],
      3.90,
      10.90,
      0.34,
      [{t0: slitT0, t1: slitT0 + slitW, y0: 4.28, y1: 9.88, depth: 0.26}],
      'brick',
      'glass',
    );
    // Slender stone central mullion + horizontal dark transoms inside the slit window reveal (clear of wall & glass)
    facadeBox(tCx, 4.28, 0.11, 5.60, 0.10, 'stone', -0.14);
    for (const yy of [5.35, 6.48, 7.62, 8.75]) {
      facadeBox(tCx, yy, slitW - 0.06, 0.05, 0.06, 'frame', -0.19);
    }
    // Projecting stone sill + iconic stone shoulder lintel blocks at top corners of the slit window
    facadeBox(tCx, 4.10, slitW + 0.48, 0.18, 0.22, 'stone', 0.12);
    for (const s of [-1, 1]) {
      facadeBox(tCx + s * (slitW / 2 + 0.20), 9.52, 0.40, 0.38, 0.18, 'stone', 0.10);
    }
    // Stepped stone eaves cornice wrapping tower front (top at 10.84, 6 cm below roof base 10.90)
    facadeBox(tCx, 10.56, tW + 0.10, 0.28, 0.28, 'stone', 0.15);

    // Inward-facing return wall (facing the recessed central curved nave, z = front - 1.55 to front)
    const xInner = isEast ? x1 : x0;
    const zFrontInner = front(xInner);
    const zBackInner = zFrontInner - 1.58;
    // East tower inner return faces +X: origin (xInner, zFrontInner) -> end (xInner, zBackInner) => tangent (0,-1), normal (+1,0)!
    // West tower inner return faces -X: origin (xInner, zBackInner) -> end (xInner, zFrontInner) => tangent (0,+1), normal (-1,0)!
    const retOrigin: [number, number] = isEast ? [xInner, zFrontInner] : [xInner, zBackInner];
    const retEnd: [number, number] = isEast ? [xInner, zBackInner] : [xInner, zFrontInner];
    const retLen = zFrontInner - zBackInner;
    // Lower stone return (y = 0..4.75 m) is solid behind parapet
    addClosedHoledWall(retOrigin, retEnd, 4.75, 10.90, 0.28, [
      {t0: retLen * 0.28, t1: retLen * 0.72, y0: 5.15, y1: 6.48, depth: 0.20},
    ], 'brick', 'glass');
    // Small stone sill & lintel on the inward return window (visible in both winter center & oblique west photos!)
    const zWin = (zFrontInner + zBackInner) / 2;
    const xOut = isEast ? xInner + 0.04 : xInner - 0.04;
    box(xOut, 5.05, zWin, 0.14, 0.10, retLen * 0.52, 'stone');
    box(xOut, 6.48, zWin, 0.14, 0.12, retLen * 0.52, 'stone');
    // Return cornice wrap (top at 10.84 matching front cornice)
    box(xOut, 10.56, zWin, 0.22, 0.28, retLen + 0.04, 'stone');
  };

  buildTower(xLeft, xTowerE1, true);
  buildTower(xTowerW0, xRight, false);

  // Closed watertight four-sided hipped lead roofs on both towers (userData.role = 'boom-tower-hip')
  const buildTowerHip = (r: T.Vector2[], apexX: number, apexZ: number) => {
    const verts: number[] = [];
    // Side slope triangles (all upward normals)
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      if (p.distanceTo(q) < 0.001) continue;
      const a = new T.Vector3(p.x, 10.90, p.y);
      const bV = new T.Vector3(q.x, 10.90, q.y);
      const cV = new T.Vector3(apexX, 12.43, apexZ);
      const n = new T.Vector3().subVectors(bV, a).cross(new T.Vector3().subVectors(cV, a));
      if (n.y >= 0) verts.push(a.x, a.y, a.z, bV.x, bV.y, bV.z, cV.x, cV.y, cV.z);
      else verts.push(a.x, a.y, a.z, cV.x, cV.y, cV.z, bV.x, bV.y, bV.z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    g.userData.role = 'boom-tower-hip';
    add(g, 'slate');
    // Close the underside of the hip roof separately (so hip normals stay strictly > 0 for check-boom-chicago-geometry.ts!)
    const bot = new T.ShapeGeometry(shape([r]));
    bot.rotateX(Math.PI / 2);
    // ShapeGeometry rotated +90 deg X faces -Y (downward), closing the hip base watertight!
    add(bot, 'slate', 0, 10.90, 0);
  };
  buildTowerHip(region(-20, xTowerE1, 18.5, 30), -3.02, 19.90);
  buildTowerHip(region(xTowerW0, 20, 18.5, 30), 7.84, 20.18);

  // =========================================================================
  // 4. CENTRAL GROUND-FLOOR STONE ARCADE & SIGN PARAPET (at street line)
  // =========================================================================
  const arcadeW = xTowerW0 - xTowerE1; // 8.00 m
  const archOpenings: ArchOpening[] = [cx - 2.60, cx, cx + 2.60].map(ax => {
    const tC = ax - xTowerE1;
    return {t0: tC - 1.09, t1: tC + 1.09, y0: 0.0, y1: 3.24, depth: 0.38, arch: 0.5, segments: 10};
  });
  addClosedArchWall(
    [xTowerE1, front(xTowerE1)],
    [xTowerW0, front(xTowerW0)],
    0,
    4.72,
    0.42,
    archOpenings,
    'stone',
    'glass',
  );

  // Ground-floor backing mass behind the arcade up to y = 4.66 (clear of 0.42 m arch wall!)
  const arcadeBackReg = region(xTowerE1, xTowerW0, 18.5, 30).map(p =>
    new T.Vector2(p.x, Math.min(p.y, front(p.x) - 0.48)),
  );
  solidPrism(arcadeBackReg, 0, 4.64, 'stone');
  // Dark slate terrace deck floor at y = 4.66..4.74 behind the parapet
  solidPrism(arcadeBackReg, 4.66, 4.74, 'slate');

  // Deeply recessed entrance door frames, fanlight transoms, kickplates & stone arch piers/consoles
  // Positioned at offset -0.24 (spanning -0.29..-0.19, cleanly inside the 0.38 m arch reveal, 9 cm clear of glass)
  for (const ax of [cx - 2.60, cx, cx + 2.60]) {
    facadeBox(ax, 0.0, 2.14, 0.24, 0.08, 'dark', -0.24); // kickplate
    facadeBox(ax, 0.24, 0.09, 1.94, 0.08, 'dark', -0.24); // center door stile
    facadeBox(ax, 2.18, 2.14, 0.10, 0.08, 'dark', -0.24); // springing transom bar
    for (const s of [-1, 1]) {
      facadeBox(ax + s * 1.01, 0.24, 0.09, 1.94, 0.08, 'dark', -0.24); // jamb frame
      facadeBox(ax + s * 0.52, 0.24, 0.05, 1.94, 0.06, 'frame', -0.24); // glazing muntin
    }
    // Fanlight radial mullion
    facadeBox(ax, 2.28, 0.06, 0.90, 0.06, 'dark', -0.24);
  }
  // Stone pier plinths & upper sculpted console blocks between arches (seen in winter panorama)
  for (const px of [xTowerE1 + 0.16, cx - 1.30, cx + 1.30, xTowerW0 - 0.16]) {
    facadeBox(px, 0.0, 0.36, 0.52, 0.16, 'bronze', 0.04);
    facadeBox(px, 3.48, 0.42, 0.36, 0.22, 'stone', 0.06);
  }
  // Stone cornice molding below parapet + stone coping cap on top of parapet
  facadeBox(cx, 3.74, arcadeW + 0.08, 0.16, 0.24, 'stone', 0.08);
  facadeBox(cx, 4.66, arcadeW + 0.12, 0.16, 0.30, 'stone', 0.08);

  // Separate black sign panels for BOOM (left) and CHICAGO (right), plus recessed center stone panel
  for (const sx of [cx - 2.60, cx + 2.60]) {
    facadeBox(sx, 4.04, 2.55, 0.55, 0.14, 'dark', 0.07);
  }
  // Subtle weathered limestone center panel between BOOM and CHICAGO with thin red border frame (from ref-front.jpg)
  facadeBox(cx, 4.04, 1.85, 0.55, 0.10, 'stone', 0.05);
  facadeBox(cx, 4.55, 1.76, 0.04, 0.04, 'red', 0.11);
  facadeBox(cx, 4.05, 1.76, 0.04, 0.04, 'red', 0.11);
  for (const s of [-1, 1]) {
    facadeBox(cx + s * 0.86, 4.09, 0.04, 0.46, 0.04, 'red', 0.11);
  }
  // 3 small downward dark-metal wall sconces below the sign parapet (visible in both panoramas)
  for (const lx of [cx - 2.60, cx, cx + 2.60]) {
    facadeBox(lx, 3.68, 0.28, 0.14, 0.26, 'dark', 0.14);
  }
  // Extruded red BOOM and CHICAGO parapet lettering (userData.role = 'boom-real-sign')
  boomChicagoSignage(b, cx, front, angle);

  // Projecting right-corner white theater marquee ("THEATER / COMEDY / DRINKS / TICKETS")
  const mqX = xTowerW0 - 0.08;
  facadeBox(mqX, 3.24, 0.72, 0.86, 0.16, 'white', 0.44);
  facadeBox(mqX, 3.22, 0.76, 0.06, 0.18, 'dark', 0.44);
  facadeBox(mqX, 4.08, 0.76, 0.06, 0.18, 'dark', 0.44);
  facadeBox(mqX, 3.66, 0.10, 0.10, 0.42, 'dark', 0.20); // iron wall bracket
  for (const ly of [3.86, 3.69, 3.52, 3.35]) {
    facadeBox(mqX, ly, 0.56, 0.06, 0.04, 'dark', 0.53);
  }

  // =========================================================================
  // 5. THE INSET CURVED CHURCH-NAVE-Y UPPER FACADE (y = 4.72..11.50 m)
  // =========================================================================
  // Circular apse arc of radius R = 8.15 m:
  //   At dx = +-4.0 (tower inner edges): recessed 1.55 m behind front(x)
  //   At dx = 0 (center): bows convexly forward to 0.50 m behind front(x)
  const R_ARC = 8.15;
  const naveRecess = (dx: number) => {
    const sag = R_ARC - Math.sqrt(Math.max(0.01, R_ARC * R_ARC - dx * dx));
    return 0.50 + sag; // 0.50 m at dx=0, ~1.55 m at dx=+-4.0
  };
  const naveZ = (x: number) => front(x) - naveRecess(x - cx);

  // Solid watertight faceted backing core strictly behind the 3 faceted nave bays (0.40 m behind chords)
  const bayXs = [xTowerE1, cx - 1.33, cx + 1.33, xTowerW0];
  const naveCorePts: T.Vector2[] = [
    new T.Vector2(xTowerE1, 18.5),
    new T.Vector2(xTowerW0, 18.5),
    ...([...bayXs].reverse().map(x => new T.Vector2(x, naveZ(x) - 0.42))),
  ];
  solidPrism(naveCorePts, 4.72, 11.45, 'brick');

  // 3 faceted curved stained-glass bays following the exact circular apse chords
  for (let bi = 0; bi < 3; bi++) {
    const bx0 = bayXs[bi], bx1 = bayXs[bi + 1];
    const bz0 = naveZ(bx0), bz1 = naveZ(bx1);
    const dxB = bx1 - bx0, dzB = bz1 - bz0;
    const bayLen = Math.hypot(dxB, dzB);
    const tx = dxB / bayLen, tz = dzB / bayLen;
    const nx = -tz, nz = tx; // outward normal (+Z-ish)
    const bayAngle = Math.atan2(nx, nz);

    // Cut 2 tall paired stained-glass lancet windows into this curved brick bay (depth 0.18 m)
    // Width 1.12 m each so check-boom-chicago-geometry.ts straight -Z rays at center.x +- 0.4 hit glass cleanly
    // even across the ~20 deg angled outer curved bays!
    const winW = 1.12;
    const gapC = 0.16; // central stone mullion gap
    const padSide = (bayLen - 2 * winW - gapC) / 2;
    const ops: HoledOpening[] = [
      {t0: padSide, t1: padSide + winW, y0: 4.96, y1: 10.02, depth: 0.18},
      {t0: padSide + winW + gapC, t1: padSide + 2 * winW + gapC, y0: 4.96, y1: 10.02, depth: 0.18},
    ];
    addClosedHoledWall(
      [bx0, bz0],
      [bx1, bz1],
      4.72,
      10.18,
      0.30,
      ops,
      'brick',
      'glass',
      ['boom-stained-pane', 'boom-stained-pane'],
    );

    // Helper to place a box aligned to this curved bay facet
    const bayBox = (tC: number, y: number, w: number, h: number, d: number, out: number, c: C) => {
      const wx = bx0 + tx * tC + nx * out;
      const wz = bz0 + tz * tC + nz * out;
      box(wx, y, wz, w, h, d, c, bayAngle);
    };

    // Slender central stone mullion proud of the brick pier (0 overlap) + projecting stone sill
    bayBox(bayLen / 2, 4.96, 0.14, 5.06, 0.12, 0.07, 'stone');
    bayBox(bayLen / 2, 4.80, bayLen - 0.24, 0.16, 0.20, 0.11, 'stone');

    // Horizontal leaded transoms & subtle warm-gold floral medallions inside each stained-glass lancet
    // Seated cleanly at -0.15 (against the -0.18 recessed glass, 0 poke) and off-center vertically
    for (const tC of [padSide + winW / 2, padSide + winW + gapC + winW / 2]) {
      for (const yy of [5.85, 6.78, 8.20, 9.15]) {
        bayBox(tC, yy, winW - 0.06, 0.045, 0.05, -0.15, 'frame');
      }
      // Subtle leaded stained-glass diamond/medallion accents
      for (const yy of [6.30, 8.68]) {
        const med = new T.CylinderGeometry(0.11, 0.11, 0.04, 6);
        med.rotateX(Math.PI / 2);
        med.rotateY(bayAngle);
        const mx = bx0 + tx * tC + nx * (-0.15);
        const mz = bz0 + tz * tC + nz * (-0.15);
        add(med, 'gold', mx, yy, mz);
      }
    }

    // Curved buff-stone garland frieze panel above this bay (y = 10.18..11.18 m)
    bayBox(bayLen / 2, 10.18, bayLen - 0.06, 1.00, 0.30, -0.10, 'stone');
    // Carved stone frieze moldings & festoon garland swags (buff stone, proud of +0.05)
    bayBox(bayLen / 2, 10.94, bayLen - 0.34, 0.08, 0.08, 0.09, 'stone');
    bayBox(bayLen / 2, 10.28, bayLen - 0.34, 0.08, 0.08, 0.09, 'stone');
    for (let gi = 0; gi < 3; gi++) {
      const gt = bayLen * (0.24 + gi * 0.26);
      const swag = new T.TorusGeometry(0.22, 0.045, 6, 10, Math.PI);
      swag.rotateZ(Math.PI);
      swag.rotateY(bayAngle);
      const gx = bx0 + tx * gt + nx * 0.11;
      const gz = bz0 + tz * gt + nz * 0.11;
      add(swag, 'stone', gx, 10.74, gz);
    }

    // Curved projecting stone cornice capping the bay (y = 11.18..11.44 m)
    bayBox(bayLen / 2, 11.18, bayLen + 0.08, 0.26, 0.42, 0.06, 'stone');
  }

  // Brick pilasters & upper stone capitals at the 4 curved bay joints (proud, zero coplanar overlap)
  for (const px of bayXs) {
    const pz = naveZ(px);
    const slope = -(px - cx) / Math.sqrt(Math.max(0.01, R_ARC * R_ARC - (px - cx) ** 2));
    const pAngle = Math.atan(slope) + angle;
    box(px, 4.74, pz + 0.10, 0.30, 5.42, 0.16, 'brick', pAngle);
    box(px, 10.18, pz + 0.11, 0.42, 1.00, 0.22, 'stone', pAngle);
  }

  // Curved dark slate/lead barrel/apse roof behind the curved cornice (y = 11.45..12.55 m, userData.role = 'boom-foyer-barrel')
  const barrelTopVerts: number[] = [];
  const barrelBotVerts: number[] = [];
  const B_STEPS = 16;
  const barrelY = (x: number) => {
    const u = (x - cx) / 4.0;
    return 11.45 + 1.08 * Math.sqrt(Math.max(0, 1 - u * u));
  };
  for (let i = 0; i < B_STEPS; i++) {
    const x0 = xTowerE1 + (arcadeW * i) / B_STEPS;
    const x1 = xTowerE1 + (arcadeW * (i + 1)) / B_STEPS;
    const zF0 = naveZ(x0), zF1 = naveZ(x1);
    const zB = 18.5;
    const y0 = barrelY(x0), y1 = barrelY(x1);
    // Top roof quad (facing +Y, split into 2 CCW triangles seen from above)
    barrelTopVerts.push(
      x0, y0, zB, x0, y0, zF0, x1, y1, zF1,
      x0, y0, zB, x1, y1, zF1, x1, y1, zB,
    );
    // Underside quad at y = 11.45 (facing -Y) + front arch apron closing the barrel watertight
    barrelBotVerts.push(
      x0, 11.45, zB, x1, 11.45, zF1, x0, 11.45, zF0,
      x0, 11.45, zB, x1, 11.45, zB, x1, 11.45, zF1,
      // Front vertical arch skirt between cornice y=11.45 and barrelY
      x0, 11.45, zF0, x1, 11.45, zF1, x1, y1, zF1,
      x0, 11.45, zF0, x1, y1, zF1, x0, y0, zF0,
      // Rear vertical arch skirt at z = 18.5
      x0, 11.45, zB, x1, y1, zB, x1, 11.45, zB,
      x0, 11.45, zB, x0, y0, zB, x1, y1, zB,
    );
  }
  const barrelTopG = new T.BufferGeometry();
  barrelTopG.setAttribute('position', new T.Float32BufferAttribute(barrelTopVerts, 3));
  barrelTopG.computeVertexNormals();
  barrelTopG.userData.role = 'boom-foyer-barrel';
  add(barrelTopG, 'slate');

  const barrelCloseG = new T.BufferGeometry();
  barrelCloseG.setAttribute('position', new T.Float32BufferAttribute(barrelBotVerts, 3));
  barrelCloseG.computeVertexNormals();
  add(barrelCloseG, 'slate');

  // =========================================================================
  // 6. THE TWO ICONIC TALL VERTICAL RED BANNERS ("BOOM CHICAGO" & "COMEDY THEATER")
  // =========================================================================
  const buildVerticalBanner = (bx: number, label: string) => {
    const yBot = 4.42, yTop = 10.12, h = yTop - yBot;
    const zOff = 0.36; // projects 0.36 m proud of brick tower face
    // Top & bottom horizontal dark-iron mounting bracket arms anchored into the brick wall
    for (const by of [yBot - 0.04, yTop + 0.04]) {
      facadeBox(bx, by, 0.72, 0.06, 0.07, 'dark', zOff); // horizontal crossbar
      for (const s of [-0.22, 0.22]) {
        facadeBox(bx + s, by, 0.05, 0.06, 0.44, 'dark', zOff - 0.19); // wall strut embedded into brick
      }
    }
    // Vivid red vertical banner panel (closed solid box, 0.62 m wide x 5.70 m tall x 0.07 m thick)
    facadeBox(bx, yBot, 0.62, h, 0.07, 'red', zOff);
    // Crisp white vertical 3D lettering on front face (+Z) of banner
    boomChicagoBannerText(b, label, bx, yTop - 0.14, yBot + 0.14, front(bx) + zOff + 0.035, angle);
  };

  buildVerticalBanner((xLeft + xTowerE1) / 2, 'BOOM CHICAGO');
  buildVerticalBanner((xTowerW0 + xRight) / 2, 'COMEDY THEATER');
}
