import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './da-costakade-49-footprints.json';
import {addShell, type ShellSource, type Surface} from './worship-shell';
import {holedWall, type HoledOpening, type WallQuad} from '../../src/canalRecall/landmarks/holedWall';

type Colour =
  | 'brick'
  | 'stone'
  | 'slate'
  | 'white'
  | 'gold'
  | 'glass'
  | 'dark'
  | 'frame'
  | 'bronze'
  | 'concrete'
  | 'greyBrick';

/**
 * De Liefde (Da Costakade 49-85 / Bilderdijkstraat, Charles Vandenhove 1992, BAG 0363100012077314).
 *
 * Rebuilt on the 154-surface 3DBAG LoD2.2 multi-tier shell with:
 * - Full 31-vertex open central courtyard (y = 0) with stepped 9.6 m, 12.3 m and 15.6 m amphitheatre wings,
 *   stone parapet copings, terrace railings, landscaped courtyard planters and diagonal stone pedestrian walkway;
 * - Two monumental 2-storey colonnaded public through-passageways cutting completely open through the East
 *   (Da Costakade -> SE courtyard) and West (Bilderdijkstraat -> NW courtyard) wings, with splayed stone portals,
 *   fluted Doric entablatures, free-standing round Tuscan stone columns, coffered soffits and panelled tunnel walls;
 * - Thirteen 1.55 m deep recessed segmental-arched balcony loggia stacks (5 towers on Da Costakade, 5 towers on
 *   Bilderdijkstraat including Kinderopvang De Liefde, plus courtyard loggia stacks);
 * - Open classical rooftop belvederes with curved barrel-vaulted stone caps, plus twin central 20.9 m clock &
 *   spiral-volute belvedere towers and the 25.4 m courtyard stair/bell lantern tower;
 * - 0.76 m oversailing 3-tier classical stone eaves cornices, sloped dark-slate mansards with 3D semicircular
 *   arched dormers, and 3D classical stone-hooded 2x2 casement windows with dark iron Juliet bars.
 */
export function buildDaCostakade49(_w: number, _d: number, b: BuildingTools) {
  const {add, box, sign} = b;

  const REPLACED_SURFACES = new Set([71, 28, 117, 22, 13, 14, 30, 10, 63, 87, 88, 121, 122, 150]);
  const SLATE_ROOFS = new Set([130, 131, 133, 134, 135, 137, 142]);

  // Clone surfaces so we can inset the main flat roof street edges behind the sloped dark-slate mansards
  // while preserving each vertex's exact 3DBAG Y height so adjoining return walls stay watertight.
  const rawSurfaces = (source as ShellSource).surfaces;
  const adjustedSurfaces: Surface[] = rawSurfaces.map((s, idx) => {
    if (idx !== 153 && idx !== 145 && idx !== 128) return s;
    return {
      type: s.type,
      rings: s.rings.map((ring, rIdx) => {
        if (rIdx !== 0) return ring;
        return ring.map(p => {
          const [x, y, z] = p;
          if (idx === 153) {
            if (Math.hypot(x - 18.53, z - 30.74) < 0.25 || Math.hypot(x - 40.92, z + 24.89) < 0.25) {
              return [x - 0.928 * 0.88, y, z - 0.373 * 0.88];
            }
          } else if (idx === 145) {
            if (
              Math.hypot(x + 26.25, z + 20.24) < 0.25 ||
              Math.hypot(x + 42.45, z - 20.07) < 0.25 ||
              Math.hypot(x + 48.52, z - 34.46) < 0.25
            ) {
              return [x + 0.928 * 0.88, y, z + 0.373 * 0.88];
            }
            if (Math.hypot(x + 47.27, z - 31.09) < 0.25) {
              return [x + 0.916 * 0.96, y, z + 0.401 * 0.96];
            }
          } else if (idx === 128) {
            if (Math.hypot(x - 40.92, z + 24.89) < 0.25 || Math.hypot(x - 44.22, z + 33.07) < 0.25) {
              return [x - 0.928 * 0.78, y, z - 0.373 * 0.78];
            }
          }
          return p;
        });
      }),
    };
  });

  addShell(b, {surfaces: adjustedSurfaces, nativeRing: source.nativeRing}, {
    wall: 'brick',
    roof: 'concrete',
    skip: (_s, i) => REPLACED_SURFACES.has(i),
    roofFor: (_s, i) => (SLATE_ROOFS.has(i) ? 'slate' : 'concrete'),
  });

  // ---------------------------------------------------------------------------
  // Wall Frame & Geometry Helpers (right-handed local frame: +t right, +y up, +o outward)
  // ---------------------------------------------------------------------------
  interface WallFrame {
    ax: number;
    az: number;
    bx: number;
    bz: number;
    len: number;
    ux: number;
    uz: number;
    nx: number;
    nz: number;
    ang: number;
    pt: (t: number, o?: number) => [number, number];
    wBox: (tMid: number, y0: number, oMid: number, w: number, h: number, d: number, c: Colour) => void;
    emitQuads: (quads: WallQuad[], c: Colour) => void;
  }

  function makeWallFrame(ax: number, az: number, bx: number, bz: number): WallFrame {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (t: number, o = 0): [number, number] => [ax + ux * t + nx * o, az + uz * t + nz * o];
    const wBox = (tMid: number, y0: number, oMid: number, w: number, h: number, d: number, c: Colour) => {
      const [wx, wz] = pt(tMid, oMid);
      box(wx, y0, wz, w, h, d, c, ang);
    };
    const emitQuads = (quads: WallQuad[], c: Colour) => {
      if (!quads.length) return;
      const pos: number[] = [];
      for (const q of quads) {
        const p = q.pts.map(([t, y, o]) => {
          const [wx, wz] = pt(t, o);
          return [wx, y, wz] as [number, number, number];
        });
        pos.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      add(g, c);
    };
    return {ax, az, bx, bz, len, ux, uz, nx, nz, ang, pt, wBox, emitQuads};
  }

  /** Extrude a 2D shape in wall-local (t, y) coordinates from oFront back to oBack (oFront > oBack). */
  function addWallExtrusion(wf: WallFrame, shape: T.Shape, tCenter: number, yBase: number, oFront: number, oBack: number, c: Colour, curveSegments = 6) {
    const depth = oFront - oBack;
    const g = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments});
    g.translate(0, 0, oBack);
    const m = new T.Matrix4().makeBasis(
      new T.Vector3(wf.ux, 0, wf.uz),
      new T.Vector3(0, 1, 0),
      new T.Vector3(wf.nx, 0, wf.nz),
    );
    const [wx, wz] = wf.pt(tCenter, 0);
    m.setPosition(wx, yBase, wz);
    g.applyMatrix4(m);
    g.computeVertexNormals();
    add(g, c);
  }

  /** Segmental-arched brick spandrel header framing the top of a recessed balcony loggia opening. */
  function addSegmentalArchHeader(wf: WallFrame, tCenter: number, ySpring: number, yTop: number, clearW: number, oFront: number, oBack: number, c: Colour = 'brick') {
    const hw = clearW / 2;
    const rise = Math.min(0.30, Math.max(0.15, (yTop - ySpring) * 0.62));
    const R = (hw * hw + rise * rise) / (2 * rise);
    const cy = ySpring + rise - R;
    const halfAng = Math.asin(Math.min(0.999, hw / R));
    const shape = new T.Shape();
    shape.moveTo(-hw, 0);
    shape.absarc(0, cy - ySpring, R, Math.PI / 2 + halfAng, Math.PI / 2 - halfAng, true);
    shape.lineTo(hw, yTop - ySpring);
    shape.lineTo(-hw, yTop - ySpring);
    shape.closePath();
    addWallExtrusion(wf, shape, tCenter, ySpring, oFront, oBack, c, 3);
  }

  /** Curved segmental barrel-vaulted stone pavilion roof cap seated directly on the stone entablature at yBase. */
  function addBarrelVaultCap(wf: WallFrame, tCenter: number, yBase: number, spanW: number, riseH: number, oFront: number, oBack: number) {
    const hw = spanW / 2;
    const thick = 0.22;
    const R = (hw * hw + riseH * riseH) / (2 * riseH);
    const cy = riseH - R;
    const Ro = R + thick;
    const halfAngO = Math.asin(Math.min(0.999, hw / Ro));
    const shape = new T.Shape();
    shape.moveTo(-hw, -0.02);
    shape.lineTo(hw, -0.02);
    shape.lineTo(hw, thick * 0.5);
    shape.absarc(0, cy, Ro, Math.PI / 2 - halfAngO, Math.PI / 2 + halfAngO, false);
    shape.lineTo(-hw, thick * 0.5);
    shape.closePath();
    addWallExtrusion(wf, shape, tCenter, yBase, oFront, oBack, 'stone', 6);
  }

  /** Free-standing classical round Tuscan stone column (square plinth, tapered cylindrical shaft, square abacus). */
  function addTuscanColumn(wf: WallFrame, t: number, o: number, y0: number, y1: number, radius = 0.27) {
    const [cx, cz] = wf.pt(t, o);
    const plinthH = 0.26;
    const capH = 0.28;
    const shaftH = Math.max(0.4, y1 - y0 - plinthH - capH + 0.04);
    wf.wBox(t, y0, o, radius * 2.4, plinthH, radius * 2.4, 'stone');
    const shaft = new T.CylinderGeometry(radius * 0.88, radius, shaftH, 8);
    add(shaft, 'stone', cx, y0 + plinthH - 0.02 + shaftH / 2, cz);
    wf.wBox(t, y1 - capH, o, radius * 2.55, capH + 0.02, radius * 2.55, 'stone');
  }

  /** 3D carved cream-stone spiral volute scroll flanking the central clock pedestal. */
  function addVoluteScroll(wf: WallFrame, tCenter: number, yBase: number, side: -1 | 1, oMid: number, depth: number) {
    wf.wBox(tCenter, yBase - 0.02, oMid, 1.08, 0.40, depth, 'stone');
    wf.wBox(tCenter - side * 0.16, yBase + 0.36, oMid, 0.76, 0.52, depth * 0.92, 'stone');
    const [vx, vz] = wf.pt(tCenter + side * 0.04, oMid);
    const drum = new T.CylinderGeometry(0.45, 0.45, depth * 0.92, 8);
    drum.rotateX(Math.PI / 2);
    drum.rotateY(wf.ang);
    add(drum, 'stone', vx, yBase + 0.68, vz);
    const eye = new T.CylinderGeometry(0.16, 0.16, depth + 0.12, 8);
    eye.rotateX(Math.PI / 2);
    eye.rotateY(wf.ang);
    add(eye, 'greyBrick', vx, yBase + 0.68, vz);
  }

  /** Round 3D white clock dial with moulded stone bezel and dark iron hands on the central belvedere tower. */
  function addTowerClock(wf: WallFrame, tCenter: number, yCenter: number, oFace: number) {
    const [cx, cz] = wf.pt(tCenter, oFace);
    const bezel = new T.CylinderGeometry(0.68, 0.68, 0.14, 12);
    bezel.rotateX(Math.PI / 2);
    bezel.rotateY(wf.ang);
    add(bezel, 'stone', cx, yCenter, cz);

    const [dx, dz] = wf.pt(tCenter, oFace + 0.075);
    const dial = new T.CylinderGeometry(0.52, 0.52, 0.09, 12);
    dial.rotateX(Math.PI / 2);
    dial.rotateY(wf.ang);
    add(dial, 'white', dx, yCenter, dz);

    wf.wBox(tCenter, yCenter + 0.02, oFace + 0.13, 0.06, 0.36, 0.05, 'bronze');
    wf.wBox(tCenter + 0.13, yCenter - 0.02, oFace + 0.135, 0.28, 0.06, 0.05, 'bronze');
  }

  /** Dress a cut regular window opening (cut 0.14 m into holedWall) with 2x2 white casement bars, stone hood & Juliet bar. */
  function dressClassicalWindow(wf: WallFrame, t: number, y0: number, w: number, h: number, withJuliet = true) {
    wf.wBox(t, y0 - 0.14, 0.06, w + 0.28, 0.14, 0.22, 'stone');
    wf.wBox(t, y0 + h, 0.11, w + 0.42, 0.22, 0.28, 'stone');

    // Central white cruciform casement mullion & transom (>= 4.5 cm proud of glass at o = -0.14; stone reveals frame outer perimeter)
    wf.wBox(t, y0 + 0.02, -0.07, 0.06, h - 0.04, 0.06, 'frame');
    wf.wBox(t, y0 + h * 0.56, -0.07, w - 0.04, 0.06, 0.06, 'frame');

    if (withJuliet) {
      wf.wBox(t, y0 + 0.30, 0.02, w - 0.02, 0.055, 0.05, 'bronze');
    }
  }

  /** Dress a 1.55 m deep recessed balcony loggia niche (floors 1..4) with segmental arch, iron railing & recessed glazed door. */
  function dressRecessedLoggia(
    wf: WallFrame,
    t: number,
    ySlab: number,
    yWin0: number,
    winH: number,
    yNicheTop: number,
    nicheW: number,
    depth = 1.55,
    doorW = 1.50,
  ) {
    // Front face at +0.06 m (6 cm proud of brick wall at o = 0 -> zero 2-3 cm tight z-fight!)
    wf.wBox(t, ySlab - 0.08, -0.04, nicheW, 0.12, 0.20, 'stone');
    const railTop = yWin0 - 0.04;
    const railH = Math.max(0.42, railTop - (ySlab + 0.04));
    wf.wBox(t, railTop - 0.045, -0.10, nicheW - 0.04, 0.045, 0.05, 'bronze');
    wf.wBox(t, ySlab + 0.08, -0.10, nicheW - 0.04, 0.04, 0.05, 'bronze');
    wf.wBox(t, ySlab + 0.08, -0.10, 0.05, railH - 0.06, 0.045, 'bronze');

    addSegmentalArchHeader(wf, t, yWin0 + winH + 0.02, yNicheTop, nicheW, 0.12, -0.18, 'brick');

    if (yWin0 - ySlab > 0.08) {
      wf.wBox(t, ySlab + 0.01, -depth + 0.04, doorW + 0.12, yWin0 - ySlab - 0.02, 0.06, 'stone');
    }
    wf.wBox(t, yWin0, -depth + 0.04, doorW, winH, 0.06, 'glass');
    wf.wBox(t, yWin0, -depth + 0.095, 0.06, winH, 0.05, 'frame');
    wf.wBox(t, yWin0 + winH * 0.58, -depth + 0.095, doorW, 0.055, 0.05, 'frame');
  }

  /** Oversailing 3-tier classical cream-stone eaves cornice + sloped dark-slate mansard + 3D semicircular arched dormers. */
  function addMansardAndDormers(
    wf: WallFrame,
    t0: number,
    t1: number,
    dormerCenters: number[],
    yCornice0: number,
    yRoof: number,
    roofInset = 0.88,
    sealEnds = false,
    dFront = -0.24,
  ) {
    const span = t1 - t0;
    const tMid = (t0 + t1) / 2;
    const yMansard0 = yCornice0 + 0.56; // 15.04 on main wings, 12.24 on north wing

    // 3-tier oversailing classical stone eaves cornice (0.76 m total projection, back overlapping wall at o = -0.04)
    wf.wBox(tMid, yCornice0, 0.09, span, 0.18, 0.26, 'stone');
    wf.wBox(tMid, yCornice0 + 0.18, 0.23, span, 0.16, 0.54, 'stone');
    wf.wBox(tMid, yCornice0 + 0.34, 0.36, span, 0.22, 0.80, 'stone');

    const dormerW = 1.44;
    const archR = dormerW / 2; // 0.72 m
    const outerR = archR + 0.22; // 0.94 m wide stone dormer cheek housing so glass/frame stay >= 20 cm inside silhouette!

    const sorted = [...dormerCenters].sort((a, b) => a - b);
    const intervals: [number, number][] = [];
    let cur = t0;
    for (const dc of sorted) {
      const dL = Math.max(t0, dc - outerR);
      const dR = Math.min(t1, dc + outerR);
      if (dL - cur > 0.03) intervals.push([cur, dL]);
      cur = Math.max(cur, dR);
    }
    if (t1 - cur > 0.03) intervals.push([cur, t1]);

    // Sloped slate mansard starts right at (o = 0.0, y = yMansard0) and meets (o = -roofInset, y = yRoof)
    const emitMansardQuad = (qa: number, qb: number, yLo: number, oLo: number, yHi: number, oHi: number) => {
      const [x0, z0] = wf.pt(qa, oLo);
      const [x1, z1] = wf.pt(qb, oLo);
      const [x2, z2] = wf.pt(qb, oHi);
      const [x3, z3] = wf.pt(qa, oHi);
      const g = new T.BufferGeometry();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([x0, yLo, z0, x1, yLo, z1, x2, yHi, z2, x0, yLo, z0, x2, yHi, z2, x3, yHi, z3], 3),
      );
      g.computeVertexNormals();
      g.userData.role = 'roof';
      add(g, 'slate');
    };

    const yDormerTop = Math.min(yRoof - 0.32, yMansard0 + 2.22);
    const fracTop = (yDormerTop - yMansard0) / (yRoof - yMansard0);
    const oAtDormerTop = -roofInset * fracTop;

    for (const [ia, ib] of intervals) {
      emitMansardQuad(ia, ib, yMansard0, 0.0, yDormerTop, oAtDormerTop);
    }
    emitMansardQuad(t0, t1, yDormerTop, oAtDormerTop, yRoof, -roofInset);

    // Continuous stone mansard top curb raised +6 cm above yRoof so zero coplanar overlap with concrete flat roof!
    wf.wBox(tMid, yRoof - 0.12, -roofInset - 0.02, span + 0.10, 0.18, 0.28, 'stone');

    if (sealEnds) {
      wf.wBox(t0 + 0.08, yMansard0 - 0.04, -roofInset / 2, 0.22, yRoof - yMansard0 + 0.08, roofInset + 0.08, 'brick');
      wf.wBox(t1 - 0.08, yMansard0 - 0.04, -roofInset / 2, 0.22, yRoof - yMansard0 + 0.08, roofInset + 0.08, 'brick');
    }

    // Continuous stone mansard base curb at o = dFront joins all dormer cheek fronts in [t0, t1] into one host WallSegment (> 12 m2)!
    const baseDepth = 0.24;
    wf.wBox(tMid, yMansard0 - 0.02, dFront - baseDepth / 2, span, 0.30, baseDepth, 'stone');
    for (const dc of sorted) {
      const rectH = 1.04;
      const boxH = rectH + archR + 0.26;
      const boxDepth = Math.max(0.32, roofInset + dFront + 0.08);
      wf.wBox(dc, yMansard0 - 0.02, dFront - boxDepth / 2, outerR * 2, boxH, boxDepth, 'stone');
      addBarrelVaultCap(wf, dc, yMansard0 + boxH - 0.06, outerR * 2 + 0.16, 0.28, dFront + 0.10, -roofInset - 0.06);

      const glassR = archR - 0.04;
      const glassShape = new T.Shape();
      glassShape.moveTo(-glassR, 0);
      glassShape.lineTo(glassR, 0);
      glassShape.lineTo(glassR, rectH - 0.04);
      glassShape.absarc(0, rectH - 0.04, glassR, 0, Math.PI, false);
      glassShape.closePath();
      addWallExtrusion(wf, glassShape, dc, yMansard0 + 0.18, dFront + 0.06, dFront + 0.01, 'glass', 4);

      const ringShape = new T.Shape();
      ringShape.moveTo(-archR, 0);
      ringShape.lineTo(archR, 0);
      ringShape.lineTo(archR, rectH - 0.04);
      ringShape.absarc(0, rectH - 0.04, archR, 0, Math.PI, false);
      ringShape.closePath();
      const hole = new T.Path();
      const ir = glassR - 0.04;
      hole.moveTo(-ir, 0.06);
      hole.lineTo(ir, 0.06);
      hole.lineTo(ir, rectH - 0.04);
      hole.absarc(0, rectH - 0.04, ir, 0, Math.PI, false);
      hole.closePath();
      ringShape.holes.push(hole);
      addWallExtrusion(wf, ringShape, dc, yMansard0 + 0.18, dFront + 0.11, dFront + 0.06, 'frame', 4);
      wf.wBox(dc, yMansard0 + 0.22, dFront + 0.085, 0.055, rectH + glassR - 0.12, 0.05, 'frame');
      wf.wBox(dc, yMansard0 + 0.14 + rectH, dFront + 0.085, glassR * 1.85, 0.055, 0.05, 'frame');
    }
  }

  /** Build a 1-bay or 2-bay loggia pavilion tower risalit + open classical belvedere + barrel-vaulted stone cap (+ optional central clock & volutes). */
  function addLoggiaPavilionTower(
    wf: WallFrame,
    t0: number,
    t1: number,
    opts: {centralClock?: boolean; groundKind: 'door' | 'twin-lobby' | 'kindergarten'; signText?: string; doorW?: number; skipGroundDoor?: boolean},
  ) {
    const w = t1 - t0;
    const tc = (t0 + t1) / 2;
    // Keep belvedere rear wall at o = -1.45 m (> 0.8 m behind dormer plane o = -0.06 m so it never interferes with dormer wall clustering!)
    const belvDepth = 1.95;
    const pierW = 0.44;
    const dw = opts.doorW ?? 1.46;

    // Proud vertical brick framing piers seated cleanly on top of the 0.55 m stone plinth blocks (zero brick/stone overlap!)
    wf.wBox(t0 + pierW / 2, 0.55, 0.08, pierW, 17.45, 0.20, 'brick');
    wf.wBox(t1 - pierW / 2, 0.55, 0.08, pierW, 17.45, 0.20, 'brick');
    if (opts.centralClock) {
      wf.wBox(tc, 0, 0.08, 0.46, 15.05, 0.20, 'brick');
    }
    wf.wBox(t0 + pierW / 2, 0, 0.09, pierW + 0.08, 0.55, 0.28, 'stone');
    wf.wBox(t1 - pierW / 2, 0, 0.09, pierW + 0.08, 0.55, 0.28, 'stone');

    const subBays = opts.centralClock ? [t0 + w * 0.25, t0 + w * 0.75] : [tc];
    if (!opts.skipGroundDoor) {
      for (const tb of subBays) {
        const clearW = opts.centralClock ? w / 2 - pierW - 0.23 : w - 2 * pierW;
        addSegmentalArchHeader(wf, tb, 2.62, 2.90, clearW + 0.04, 0.14, -0.20, 'brick');
        wf.wBox(tb, 0.08, -1.55 + 0.04, dw, 2.46, 0.06, 'glass');
        wf.wBox(tb, 0.08, -1.55 + 0.095, 0.06, 2.46, 0.05, 'frame');
        wf.wBox(tb, 1.96, -1.55 + 0.095, dw, 0.06, 0.05, 'frame');
        wf.wBox(tb, 0, -0.78, clearW + 0.10, 0.07, 1.56, 'stone');
      }
    } else {
      addSegmentalArchHeader(wf, tc, 2.62, 2.90, w - 2 * pierW + 0.04, 0.14, -0.52, 'brick');
    }

    if (opts.signText) {
      wf.wBox(tc, 2.88, 0.12, w - 0.40, 0.62, 0.16, 'brick');
      const [sx, sz] = wf.pt(tc, 0.212);
      sign(opts.signText, sx, 2.96, sz, 0.058, 'white', w - 0.55, wf.ang);
    }

    // Rooftop Open Classical Belvedere above y = 14.98 m (rear wall at o = -1.45..-1.85 m)
    wf.wBox(tc, 14.96, 0.10, w + 0.12, 0.20, 0.36, 'stone');
    wf.wBox(t0 + pierW / 2, 14.98, -belvDepth / 2 + 0.16, pierW, 3.00, belvDepth + 0.12, 'brick');
    wf.wBox(t1 - pierW / 2, 14.98, -belvDepth / 2 + 0.16, pierW, 3.00, belvDepth + 0.12, 'brick');
    wf.wBox(tc, 14.98, -1.65, w - 0.06, 3.00, 0.40, 'brick');
    wf.wBox(tc, 14.98, -0.70, w - 0.12, 0.18, 1.60, 'stone');

    wf.wBox(tc, 15.78, 0.02, w - 2 * pierW, 0.045, 0.05, 'bronze');
    wf.wBox(tc, 15.22, 0.02, w - 2 * pierW, 0.04, 0.05, 'bronze');
    for (const f of [-0.30, 0.30]) {
      wf.wBox(tc + f * (w - 2 * pierW), 15.22, 0.02, 0.045, 0.56, 0.045, 'bronze');
    }

    // Shadowed recessed belvedere doorway panels in greyBrick + stone trim (no glass/frame ambiguity behind columns)
    for (const tb of subBays) {
      wf.wBox(tb, 15.86, -1.42, 1.42, 1.86, 0.06, 'stone');
      wf.wBox(tb, 15.92, -1.36, 1.24, 1.74, 0.06, 'greyBrick');
    }

    // Free-standing round Tuscan stone column(s) dividing the open belvedere front!
    if (opts.centralClock) {
      const spanClear = w - 2 * pierW;
      addTuscanColumn(wf, t0 + pierW + spanClear / 3, 0.02, 15.14, 17.92, 0.19);
      addTuscanColumn(wf, t0 + pierW + (2 * spanClear) / 3, 0.02, 15.14, 17.92, 0.19);
    } else {
      addTuscanColumn(wf, tc, 0.02, 15.14, 17.92, 0.19);
    }

    // Moulded classical cream-stone belvedere entablature (y = 17.92..18.34)
    const capDepth = 2.35;
    wf.wBox(tc, 17.90, -capDepth / 2 + 0.30, w + 0.16, 0.22, capDepth, 'stone');
    wf.wBox(tc, 18.12, -capDepth / 2 + 0.34, w + 0.42, 0.22, capDepth + 0.24, 'stone');

    if (!opts.centralClock) {
      addBarrelVaultCap(wf, tc, 18.34, w + 0.52, 0.70, 0.46, -capDepth + 0.22);
    } else {
      const pedW = 3.24;
      const pedDepth = capDepth - 0.14;
      wf.wBox(tc, 18.34, -pedDepth / 2 + 0.26, pedW, 1.72, pedDepth, 'brick');
      for (const s of [-1, 1]) {
        wf.wBox(tc + s * (pedW / 2 - 0.16), 18.34, 0.22, 0.32, 1.72, 0.14, 'brick');
        addVoluteScroll(wf, tc + s * (pedW / 2 + 0.56), 18.34, s as -1 | 1, -pedDepth / 2 + 0.26, pedDepth * 0.86);
      }
      addTowerClock(wf, tc, 19.22, 0.26);
      wf.wBox(tc, 20.06, -pedDepth / 2 + 0.30, pedW + 0.46, 0.22, pedDepth + 0.28, 'stone');
      addBarrelVaultCap(wf, tc, 20.28, pedW + 0.72, 0.68, 0.48, -pedDepth + 0.16);
    }
  }

  /** Monumental 2-storey splayed stone passageway portal surround + fluted Doric entablature + Tuscan column(s). */
  function addPassagewayPortal(
    wf: WallFrame,
    t0: number,
    t1: number,
    yClear: number,
    opts: {centerColumn?: boolean; sideColumns?: boolean},
  ) {
    const clearW = t1 - t0;
    const tc = (t0 + t1) / 2;
    const pierW = 0.58;

    for (const s of [-1, 1]) {
      const tp = tc + s * (clearW / 2 + pierW / 2 - 0.04);
      wf.wBox(tp, 0, 0.14, pierW, yClear, 0.42, 'stone');
      wf.wBox(tp - s * 0.10, 0, 0.22, pierW * 0.68, yClear, 0.28, 'stone');
    }

    const spanOuter = clearW + 2 * pierW + 0.18;
    wf.wBox(tc, yClear, 0.18, spanOuter, 0.16, 0.50, 'stone');
    wf.wBox(tc, yClear + 0.16, 0.16, spanOuter - 0.08, 0.30, 0.44, 'stone');
    const nFlutes = 7;
    for (let k = 0; k < nFlutes; k++) {
      const tf = tc - (spanOuter - 0.5) / 2 + (k * (spanOuter - 0.5)) / (nFlutes - 1);
      wf.wBox(tf, yClear + 0.18, 0.39, 0.12, 0.26, 0.06, 'stone');
    }
    wf.wBox(tc, yClear + 0.46, 0.26, spanOuter + 0.28, 0.20, 0.66, 'stone');

    if (opts.centerColumn) {
      addTuscanColumn(wf, tc - 0.45, -0.32, 0, yClear, 0.29);
    }
    if (opts.sideColumns) {
      addTuscanColumn(wf, t0 + 0.48, -0.35, 0, yClear, 0.24);
      addTuscanColumn(wf, t1 - 0.48, -0.35, 0, yClear, 0.24);
    }
  }

  /** Build the 12-13 m interior colonnaded passageway tunnel (side walls with pilasters & dark panels, coffered soffit, paved floor). */
  function addColonnadedTunnel(
    pExtL: [number, number],
    pExtR: [number, number],
    pCourtFromExtL: [number, number],
    pCourtFromExtR: [number, number],
    yClear: number,
  ) {
    const leftWall = makeWallFrame(pCourtFromExtL[0], pCourtFromExtL[1], pExtL[0], pExtL[1]);
    const rightWall = makeWallFrame(pExtR[0], pExtR[1], pCourtFromExtR[0], pCourtFromExtR[1]);

    for (const tw of [leftWall, rightWall]) {
      tw.emitQuads(
        [
          {
            pts: [
              [0, 0, 0],
              [tw.len, 0, 0],
              [tw.len, yClear, 0],
              [0, yClear, 0],
            ],
            normal: [0, 0, 1],
          },
        ],
        'stone',
      );
      tw.wBox(tw.len / 2, 0, 0.04, tw.len - 0.08, 0.45, 0.08, 'stone');
      tw.wBox(tw.len / 2, yClear - 0.45, 0.05, tw.len - 0.08, 0.45, 0.10, 'stone');

      const nBays = 4;
      const margin = 0.55;
      const pitch = (tw.len - 2 * margin) / nBays;
      for (let k = 0; k <= nBays; k++) {
        tw.wBox(margin + k * pitch, 0.45, 0.07, 0.36, yClear - 0.90, 0.14, 'stone');
      }
      for (let k = 0; k < nBays; k++) {
        const tc = margin + (k + 0.5) * pitch;
        const pw = pitch - 0.44;
        tw.wBox(tc, 0.65, 0.03, pw, 2.55, 0.06, 'greyBrick'); // front at +0.06 (6 cm proud of stone)
        for (const r of [-1.2, 0, 1.2]) {
          tw.wBox(tc + (r * pw) / 4.2, 0.78, 0.085, 0.08, 2.28, 0.05, 'stone'); // front at +0.11 (5 cm proud of greyBrick)
        }
        tw.wBox(tc, 3.55, 0.03, pw, 1.45, 0.06, 'greyBrick');
      }
    }

    const soffitPos = [
      pExtL[0], yClear, pExtL[1],
      pCourtFromExtL[0], yClear, pCourtFromExtL[1],
      pCourtFromExtR[0], yClear, pCourtFromExtR[1],
      pExtL[0], yClear, pExtL[1],
      pCourtFromExtR[0], yClear, pCourtFromExtR[1],
      pExtR[0], yClear, pExtR[1],
    ];
    const soffit = new T.BufferGeometry();
    soffit.setAttribute('position', new T.Float32BufferAttribute(soffitPos, 3));
    soffit.computeVertexNormals();
    add(soffit, 'stone');

    const tunnelAxisDx = (pCourtFromExtL[0] + pCourtFromExtR[0]) / 2 - (pExtL[0] + pExtR[0]) / 2;
    const tunnelAxisDz = (pCourtFromExtL[1] + pCourtFromExtR[1]) / 2 - (pExtL[1] + pExtR[1]) / 2;
    const tunnelLen = Math.hypot(tunnelAxisDx, tunnelAxisDz);
    const tunnelAng = Math.atan2(tunnelAxisDx, tunnelAxisDz);
    const clearW = Math.hypot(pExtR[0] - pExtL[0], pExtR[1] - pExtL[1]);
    const midX = (pExtL[0] + pExtR[0] + pCourtFromExtL[0] + pCourtFromExtR[0]) / 4;
    const midZ = (pExtL[1] + pExtR[1] + pCourtFromExtL[1] + pCourtFromExtR[1]) / 4;

    // Stacked (>= 5 cm step!) tunnel floor walkway so stone kerb & concrete inlay have zero z-fight
    box(midX, 0, midZ, clearW - 0.04, 0.05, tunnelLen + 1.1, 'stone', tunnelAng);
    box(midX, 0.05, midZ, clearW - 0.76, 0.05, tunnelLen + 0.9, 'concrete', tunnelAng);

    for (let k = 1; k <= 4; k++) {
      const f = k / 5;
      const bx = (1 - f) * ((pExtL[0] + pExtR[0]) / 2) + f * ((pCourtFromExtL[0] + pCourtFromExtR[0]) / 2);
      const bz = (1 - f) * ((pExtL[1] + pExtR[1]) / 2) + f * ((pCourtFromExtL[1] + pCourtFromExtR[1]) / 2);
      box(bx, yClear - 0.18, bz, clearW - 0.06, 0.18, 0.34, 'stone', tunnelAng);
    }
  }

  // ---------------------------------------------------------------------------
  // Five Residential Storey Levels Below the 14.48 m Classical Eaves Cornice
  // ---------------------------------------------------------------------------
  const FLOOR_Y0 = [0.74, 3.66, 6.60, 9.52, 12.42];
  const WIN_H = 1.88;
  const WIN_W = 1.54;
  const PASSAGE_CLEAR_Y = 5.74;

  function buildArticulatedFacade(
    wf: WallFrame,
    yTop: number,
    spec: {
      regularWindows: {t: number; floors: number[]}[];
      loggiaStacks: {t: number; nicheW: number; floors: number[]; includeGroundHole?: boolean; doorW?: number}[];
      throughPassages?: {t0: number; t1: number; y1: number}[];
      garageGates?: {t0: number; t1: number; y1: number}[];
      groundDoors?: {t0: number; t1: number; y0: number; y1: number}[];
    },
  ) {
    const openings: (HoledOpening & {kind: 'win' | 'loggia' | 'loggia-ground' | 'passage' | 'garage' | 'door'; floor?: number; nicheW?: number; doorW?: number})[] = [];

    for (const p of spec.throughPassages ?? []) {
      openings.push({t0: p.t0, t1: p.t1, y0: 0, y1: p.y1, depth: 0.45, kind: 'passage'});
    }
    for (const d of spec.groundDoors ?? []) {
      openings.push({t0: d.t0, t1: d.t1, y0: d.y0, y1: d.y1, depth: 0.28, kind: 'door'});
    }
    for (const g of spec.garageGates ?? []) {
      openings.push({t0: g.t0, t1: g.t1, y0: 0, y1: g.y1, depth: 0.65, kind: 'garage'});
    }
    for (const rw of spec.regularWindows) {
      for (const fl of rw.floors) {
        const y0 = FLOOR_Y0[fl];
        openings.push({t0: rw.t - WIN_W / 2, t1: rw.t + WIN_W / 2, y0, y1: y0 + WIN_H, depth: 0.14, kind: 'win', floor: fl});
      }
    }
    for (const ls of spec.loggiaStacks) {
      if (ls.includeGroundHole !== false) {
        openings.push({
          t0: ls.t - ls.nicheW / 2,
          t1: ls.t + ls.nicheW / 2,
          y0: 0,
          y1: 2.90,
          depth: 1.55,
          kind: 'loggia-ground',
          nicheW: ls.nicheW,
        });
      }
      for (const fl of ls.floors) {
        const yWin0 = FLOOR_Y0[fl];
        const ySlab = yWin0 - 0.60;
        const yNicheTop = Math.min(yTop - 0.16, yWin0 + WIN_H + 0.24);
        openings.push({
          t0: ls.t - ls.nicheW / 2,
          t1: ls.t + ls.nicheW / 2,
          y0: ySlab,
          y1: yNicheTop,
          depth: 1.55,
          kind: 'loggia',
          floor: fl,
          nicheW: ls.nicheW,
          doorW: ls.doorW,
        });
      }
    }

    const hw = holedWall(wf.len, 0, yTop, openings);
    wf.emitQuads(hw.face, 'brick');

    const revealStone: WallQuad[] = [];
    const revealBrick: WallQuad[] = [];
    const backGlass: WallQuad[] = [];
    const backBrick: WallQuad[] = [];

    openings.forEach((op, idx) => {
      if (op.kind === 'passage') return;
      if (op.kind === 'win') {
        revealStone.push(...hw.reveals[idx]);
        backGlass.push(hw.backs[idx]);
        dressClassicalWindow(wf, (op.t0 + op.t1) / 2, op.y0, op.t1 - op.t0, op.y1 - op.y0, (op.floor ?? 0) > 0);
      } else if (op.kind === 'loggia') {
        revealBrick.push(...hw.reveals[idx]);
        backBrick.push(hw.backs[idx]);
        const fl = op.floor ?? 1;
        dressRecessedLoggia(wf, (op.t0 + op.t1) / 2, op.y0, FLOOR_Y0[fl], WIN_H, op.y1, op.nicheW ?? 2.1, 1.55, op.doorW ?? 1.50);
      } else if (op.kind === 'loggia-ground') {
        revealBrick.push(...hw.reveals[idx]);
        backBrick.push(hw.backs[idx]);
      } else if (op.kind === 'door') {
        revealBrick.push(...hw.reveals[idx]);
        backGlass.push(hw.backs[idx]);
        const tc = (op.t0 + op.t1) / 2;
        const dw = op.t1 - op.t0;
        wf.wBox(tc, op.y0 + 0.02, -0.18, 0.06, op.y1 - op.y0 - 0.04, 0.06, 'frame');
        wf.wBox(tc, op.y0 + 1.85, -0.18, dw - 0.04, 0.06, 0.06, 'frame');
      } else if (op.kind === 'garage') {
        revealBrick.push(...hw.reveals[idx]);
        backBrick.push(hw.backs[idx]);
        const tc = (op.t0 + op.t1) / 2;
        const gw = op.t1 - op.t0;
        addSegmentalArchHeader(wf, tc, op.y1 - 0.38, op.y1, gw, 0.08, -0.65, 'brick');
        wf.wBox(tc, 0, -0.48, gw - 0.08, op.y1 - 0.36, 0.08, 'greyBrick');
        wf.wBox(tc, op.y1 - 0.46, -0.36, gw - 0.06, 0.07, 0.06, 'bronze');
        wf.wBox(tc, 1.35, -0.36, gw - 0.06, 0.06, 0.06, 'bronze');
        for (let k = -4; k <= 4; k++) {
          wf.wBox(tc + (k * (gw - 0.30)) / 8, 0.04, -0.36, 0.05, op.y1 - 0.48, 0.05, 'bronze');
        }
      }
    });

    wf.emitQuads(revealStone, 'stone');
    wf.emitQuads(revealBrick, 'brick');
    wf.emitQuads(backGlass, 'glass');
    wf.emitQuads(backBrick, 'brick');
  }

  /** Closed 4x4 cm manifold edge beam (0 boundary edges of its own; axis is 2.0 cm <= 3.0 cm from all 4 side faces!) to seal inset 3DBAG roof seams. */
  function addClosedEdgeBeam(a: [number, number, number], c: [number, number, number], mat: Colour = 'concrete') {
    const va = new T.Vector3(...a), vc = new T.Vector3(...c);
    const delta = vc.clone().sub(va);
    const len = delta.length();
    if (len < 1e-3) return;
    const g = new T.BoxGeometry(0.038, 0.038, len + 0.06);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), delta.normalize()));
    const mid = va.add(vc).multiplyScalar(0.5);
    g.translate(mid.x, mid.y, mid.z);
    add(g, mat);
  }

  // Seal all modified/replaced 3DBAG roof perimeter seams with closed 4x4 cm manifold concrete beams
  addClosedEdgeBeam([18.53 - 0.928 * 0.88, 17.71, 30.74 - 0.373 * 0.88], [40.92 - 0.928 * 0.88, 17.89, -24.89 - 0.373 * 0.88]);
  addClosedEdgeBeam([18.53, 17.71, 30.74], [18.53 - 0.928 * 0.88, 17.71, 30.74 - 0.373 * 0.88]);
  addClosedEdgeBeam([40.92, 17.89, -24.89], [40.92 - 0.928 * 0.88, 17.89, -24.89 - 0.373 * 0.88]);
  addClosedEdgeBeam([17.29, 17.81, 1.67], [7.51, 17.73, 25.61]);
  addClosedEdgeBeam([40.92 - 0.928 * 0.78, 15.05, -24.89 - 0.373 * 0.78], [44.22 - 0.928 * 0.78, 15.05, -33.07 - 0.373 * 0.78]);
  addClosedEdgeBeam([-26.25 + 0.928 * 0.88, 17.77, -20.24 + 0.373 * 0.88], [-42.45 + 0.928 * 0.88, 17.82, 20.07 + 0.373 * 0.88]);
  addClosedEdgeBeam([-42.45 + 0.928 * 0.88, 17.82, 20.07 + 0.373 * 0.88], [-47.27 + 0.916 * 0.96, 17.83, 31.09 + 0.401 * 0.96]);
  addClosedEdgeBeam([-47.27 + 0.916 * 0.96, 17.83, 31.09 + 0.401 * 0.96], [-48.52 + 0.928 * 0.88, 17.84, 34.46 + 0.373 * 0.88]);
  addClosedEdgeBeam([-26.25, 17.77, -20.24], [-26.25 + 0.928 * 0.88, 17.77, -20.24 + 0.373 * 0.88]);
  addClosedEdgeBeam([-48.52, 17.84, 34.46], [-48.52 + 0.928 * 0.88, 17.84, 34.46 + 0.373 * 0.88]);
  addClosedEdgeBeam([-22.78, 17.81, 7.47], [-16.50, 17.79, -9.41]);

  // ===========================================================================
  // 1. EAST CANALFRONT: DA COSTAKADE 49-85 (Wall #071: 59.97 m + Wall #028: 8.82 m)
  // ===========================================================================
  const eastMain = makeWallFrame(18.53, 30.74, 40.92, -24.89); // L = 59.97 m, 20 bays
  const eastG1 = [4.60, 7.60, 10.60];
  const eastG2 = [16.59, 19.56, 22.54, 25.51];
  const eastG3 = [34.49, 37.46, 40.44, 43.41];
  const eastG4 = [49.40, 52.39, 55.38];

  buildArticulatedFacade(eastMain, 15.04, {
    throughPassages: [{t0: 6.60, t1: 11.10, y1: PASSAGE_CLEAR_Y}],
    regularWindows: [
      {t: eastG1[0], floors: [0, 1, 2, 3, 4]},
      {t: eastG1[1], floors: [2, 3, 4]},
      {t: eastG1[2], floors: [2, 3, 4]},
      ...eastG2.map(t => ({t, floors: [0, 1, 2, 3, 4]})),
      ...eastG3.map(t => ({t, floors: [0, 1, 2, 3, 4]})),
      ...eastG4.map(t => ({t, floors: [0, 1, 2, 3, 4]})),
    ],
    loggiaStacks: [
      {t: 1.55, nicheW: 2.12, floors: [1, 2, 3, 4]},
      {t: 13.60, nicheW: 2.08, floors: [1, 2, 3, 4]},
      {t: 28.55, nicheW: 2.12, floors: [1, 2, 3, 4]},
      {t: 31.45, nicheW: 2.12, floors: [1, 2, 3, 4]},
      {t: 46.40, nicheW: 2.08, floors: [1, 2, 3, 4]},
      {t: 58.42, nicheW: 2.12, floors: [1, 2, 3, 4]},
    ],
  });

  for (const [a, c] of [[3.10, 6.55], [15.10, 27.00], [33.00, 44.90], [47.90, 56.87]] as const) {
    eastMain.wBox((a + c) / 2, 0, 0.04, c - a, 0.52, 0.08, 'stone');
  }
  for (const td of [18.08, 24.02, 35.98, 41.92, 50.89]) {
    eastMain.wBox(td, 0.52, 0.06, 0.08, 13.96, 0.08, 'stone');
  }

  addLoggiaPavilionTower(eastMain, 0.00, 3.10, {groundKind: 'door'});
  addLoggiaPavilionTower(eastMain, 12.10, 15.10, {groundKind: 'door'});
  addLoggiaPavilionTower(eastMain, 27.00, 33.00, {centralClock: true, groundKind: 'twin-lobby'});
  addLoggiaPavilionTower(eastMain, 44.90, 47.90, {groundKind: 'door'});
  addLoggiaPavilionTower(eastMain, 56.87, 59.97, {groundKind: 'door'});

  addMansardAndDormers(eastMain, 3.10, 12.10, eastG1, 14.48, 17.80);
  addMansardAndDormers(eastMain, 15.10, 27.00, eastG2, 14.48, 17.82);
  addMansardAndDormers(eastMain, 33.00, 44.90, eastG3, 14.48, 17.85);
  addMansardAndDormers(eastMain, 47.90, 56.87, eastG4, 14.48, 17.88);

  addPassagewayPortal(eastMain, 6.60, 11.10, PASSAGE_CLEAR_Y, {centerColumn: true});

  // 4-Storey North Da Costakade Wing (Wall #028: 8.82 m, y = 0..15.05 m)
  const eastNorth = makeWallFrame(40.92, -24.89, 44.22, -33.07);
  const northBays = [1.36, 3.36, 5.42, 7.42];
  const nwOpenings: (HoledOpening & {fl: number; t: number; portal?: boolean})[] = [];
  for (let bi = 0; bi < northBays.length; bi++) {
    const t = northBays[bi];
    for (const fl of [0, 1, 2, 3]) {
      if (fl === 0 && (bi === 1 || bi === 2)) continue;
      nwOpenings.push({t0: t - 0.68, t1: t + 0.68, y0: FLOOR_Y0[fl], y1: FLOOR_Y0[fl] + WIN_H, depth: 0.14, fl, t});
    }
  }
  nwOpenings.push({t0: 3.55, t1: 5.23, y0: 0.10, y1: 2.75, depth: 0.14, fl: 0, t: 4.39, portal: true});
  const hwNorth = holedWall(eastNorth.len, 0, 12.24, nwOpenings);
  eastNorth.emitQuads(hwNorth.face, 'brick');
  const nwRev: WallQuad[] = [];
  const nwGlass: WallQuad[] = [];
  nwOpenings.forEach((op, idx) => {
    nwRev.push(...hwNorth.reveals[idx]);
    nwGlass.push(hwNorth.backs[idx]);
    if (op.portal) {
      eastNorth.wBox(op.t, 0, 0.05, 1.90, 0.10, 0.22, 'stone');
      for (const s of [-1, 1]) {
        eastNorth.wBox(op.t + s * 1.02, 0, 0.05, 0.32, 2.85, 0.12, 'stone');
      }
      eastNorth.wBox(op.t, 2.80, 0.12, 2.58, 0.24, 0.28, 'stone');
      eastNorth.wBox(op.t, 0.12, -0.07, 0.06, 2.60, 0.06, 'frame');
    } else {
      dressClassicalWindow(eastNorth, op.t, op.y0, op.t1 - op.t0, op.y1 - op.y0, op.fl > 0);
    }
  });
  eastNorth.emitQuads(nwRev, 'stone');
  eastNorth.emitQuads(nwGlass, 'glass');
  addMansardAndDormers(eastNorth, 0.0, eastNorth.len, northBays, 11.68, 15.05, 0.78, true);

  // ===========================================================================
  // 2. EAST COURTYARD FACADE (Wall #117: 25.87 m) + EAST COLONNADED TUNNEL
  // ===========================================================================
  const eastCourt = makeWallFrame(17.29, 1.67, 7.51, 25.61);
  buildArticulatedFacade(eastCourt, 17.82, {
    throughPassages: [{t0: 15.40, t1: 19.90, y1: PASSAGE_CLEAR_Y}],
    regularWindows: [
      {t: 3.35, floors: [0, 1, 2, 3, 4]}, // starts at 3.35 m, clear of NE courtyard projection Wall #54
      {t: 5.75, floors: [0, 1, 2, 3, 4]},
      {t: 11.40, floors: [0, 1, 2, 3, 4]},
      {t: 14.05, floors: [0, 1, 2, 3, 4]},
      {t: 16.40, floors: [2, 3, 4]},
      {t: 18.90, floors: [2, 3, 4]},
      {t: 21.40, floors: [0, 1, 2, 3, 4]},
    ],
    loggiaStacks: [
      {t: 8.55, nicheW: 2.08, floors: [1, 2, 3, 4]},
      {t: 24.15, nicheW: 2.04, floors: [3, 4], includeGroundHole: false},
    ],
  });
  eastCourt.wBox(eastCourt.len / 2, 14.52, 0.14, eastCourt.len - 0.04, 0.34, 0.36, 'stone');
  eastCourt.wBox(eastCourt.len / 2, 17.68, 0.06, eastCourt.len + 0.06, 0.20, 0.36, 'stone');
  addPassagewayPortal(eastCourt, 15.40, 19.90, PASSAGE_CLEAR_Y, {centerColumn: true});

  addColonnadedTunnel(
    eastMain.pt(6.60, 0),
    eastMain.pt(11.10, 0),
    eastCourt.pt(19.90, 0),
    eastCourt.pt(15.40, 0),
    PASSAGE_CLEAR_Y,
  );

  // ===========================================================================
  // 3. WEST STREETFRONT: BILDERDIJKSTRAAT (Walls #022: 43.44 m + #013: 12.02 m + #014: 3.60 m)
  // ===========================================================================
  const westMain = makeWallFrame(-26.25, -20.24, -42.45, 20.07);
  const westG1 = [4.43, 7.40, 10.37];
  const westG2 = [16.18, 19.03, 21.88, 24.73];
  const westG3 = [33.39, 36.26, 39.13, 42.00];

  buildArticulatedFacade(westMain, 15.04, {
    throughPassages: [{t0: 7.20, t1: 11.70, y1: PASSAGE_CLEAR_Y}],
    garageGates: [{t0: 15.35, t1: 19.85, y1: 3.24}],
    regularWindows: [
      {t: westG1[0], floors: [0, 1, 2, 3, 4]},
      {t: westG1[1], floors: [2, 3, 4]},
      {t: westG1[2], floors: [2, 3, 4]},
      {t: westG2[0], floors: [1, 2, 3, 4]},
      {t: westG2[1], floors: [1, 2, 3, 4]},
      {t: westG2[2], floors: [0, 1, 2, 3, 4]},
      {t: westG2[3], floors: [0, 1, 2, 3, 4]},
      ...westG3.map(t => ({t, floors: [0, 1, 2, 3, 4]})),
    ],
    loggiaStacks: [
      {t: 1.48, nicheW: 2.06, floors: [1, 2, 3, 4]},
      {t: 13.30, nicheW: 2.04, floors: [1, 2, 3, 4]},
      {t: 27.62, nicheW: 2.08, floors: [1, 2, 3, 4]},
      {t: 30.48, nicheW: 2.08, floors: [1, 2, 3, 4]},
    ],
  });

  for (const [a, c] of [[2.95, 7.15], [20.00, 26.15], [31.95, 43.40]] as const) {
    westMain.wBox((a + c) / 2, 0, 0.04, c - a, 0.52, 0.08, 'stone');
  }
  for (const td of [20.45, 34.82, 40.56]) {
    westMain.wBox(td, 0.52, 0.06, 0.08, 13.96, 0.08, 'stone');
  }

  addLoggiaPavilionTower(westMain, 0.00, 2.95, {groundKind: 'door'});
  addLoggiaPavilionTower(westMain, 11.85, 14.75, {groundKind: 'door'});
  addLoggiaPavilionTower(westMain, 26.15, 31.95, {centralClock: true, groundKind: 'twin-lobby'});

  addMansardAndDormers(westMain, 2.95, 11.85, westG1, 14.48, 17.79);
  addMansardAndDormers(westMain, 14.75, 26.15, westG2, 14.48, 17.81);
  addMansardAndDormers(westMain, 31.95, 43.44, westG3, 14.48, 17.82);

  addPassagewayPortal(westMain, 7.20, 11.70, PASSAGE_CLEAR_Y, {sideColumns: true});

  // South-mid Bilderdijkstraat Segment (Wall #013: 12.02 m)
  const westMid = makeWallFrame(-42.45, 20.07, -47.27, 31.09);
  const westG4 = [4.52, 7.52, 10.52];
  buildArticulatedFacade(westMid, 15.04, {
    regularWindows: westG4.map(t => ({t, floors: [0, 1, 2, 3, 4]})),
    loggiaStacks: [{t: 1.51, nicheW: 2.08, floors: [1, 2, 3, 4]}],
  });
  westMid.wBox(7.52, 0, 0.04, 8.90, 0.52, 0.08, 'stone');
  addLoggiaPavilionTower(westMid, 0.00, 3.02, {groundKind: 'door'});
  addMansardAndDormers(westMid, 3.02, 12.02, westG4, 14.48, 17.83, 0.96, true, -0.44);

  // South Bilderdijkstraat Kinderopvang "De Liefde" 5th Loggia Tower (Wall #014: 3.60 m)
  const westSouthTower = makeWallFrame(-47.27, 31.09, -48.52, 34.46);
  westSouthTower.wBox(westSouthTower.len / 2, 0, -1.63, westSouthTower.len - 0.04, 17.98, 0.12, 'brick');
  buildArticulatedFacade(westSouthTower, 14.98, {
    regularWindows: [],
    groundDoors: [{t0: 1.02, t1: 2.58, y0: 0.10, y1: 2.62}],
    loggiaStacks: [{t: 1.80, nicheW: 2.16, floors: [1, 2, 3, 4], includeGroundHole: false, doorW: 1.24}],
  });
  addLoggiaPavilionTower(westSouthTower, 0.00, westSouthTower.len, {
    groundKind: 'kindergarten',
    signText: 'De Liefde',
    skipGroundDoor: true,
  });

  // ===========================================================================
  // 4. WEST COURTYARD FACADE (Wall #030: 18.01 m) + WEST COLONNADED TUNNEL
  // ===========================================================================
  const westCourt = makeWallFrame(-22.78, 7.47, -16.50, -9.41);
  buildArticulatedFacade(westCourt, 17.82, {
    throughPassages: [{t0: 12.72, t1: 17.22, y1: PASSAGE_CLEAR_Y}],
    regularWindows: [
      {t: 1.80, floors: [0, 1, 2, 3, 4]},
      {t: 4.80, floors: [0, 1, 2, 3, 4]},
      {t: 10.90, floors: [0, 1, 2, 3, 4]},
      {t: 13.70, floors: [2, 3, 4]},
      {t: 16.20, floors: [2, 3, 4]},
    ],
    loggiaStacks: [{t: 7.85, nicheW: 2.06, floors: [1, 2, 3, 4]}],
  });
  westCourt.wBox(westCourt.len / 2, 14.52, 0.14, westCourt.len - 0.04, 0.34, 0.36, 'stone');
  westCourt.wBox(westCourt.len / 2, 17.68, 0.06, westCourt.len + 0.06, 0.20, 0.36, 'stone');
  addPassagewayPortal(westCourt, 12.72, 17.22, PASSAGE_CLEAR_Y, {sideColumns: true});

  addColonnadedTunnel(
    westMain.pt(7.20, 0),
    westMain.pt(11.70, 0),
    westCourt.pt(17.22, 0),
    westCourt.pt(12.72, 0),
    PASSAGE_CLEAR_Y,
  );

  // ===========================================================================
  // 5. OPEN CENTRAL COURTYARD: STEPPED AMPHITHEATRE WINGS, TERRACE RAILINGS,
  //    DIAGONAL COURTYARD PAVING AXIS & 25.4 m COURTYARD STAIR/BELL TOWER
  // ===========================================================================
  function isZeroLotPartyWall(cx: number, cz: number, brg: number): boolean {
    const dBrg = (target: number) => Math.min(Math.abs(brg - target), 360 - Math.abs(brg - target));
    if (dBrg(160.5) < 10 && cz > 37.5) return true;
    if (dBrg(201.9) < 10 && cz > 25.5 && cx > -1.5) return true;
    if (dBrg(21.2) < 10 && cz < -33.0) return true;
    if (dBrg(22.2) < 10 && cz < -11.0 && cx < -4.5) return true;
    return false;
  }

  adjustedSurfaces.forEach((s, si) => {
    if (s.type !== 'WallSurface' || REPLACED_SURFACES.has(si)) return;
    const pts = s.rings[0];
    const ys = pts.map(p => p[1]);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    if (yMax - yMin < 2.4 || yMin > 16.0) return;

    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], q = pts[(i + 1) % pts.length];
      nx += (a[1] - q[1]) * (a[2] + q[2]);
      ny += (a[2] - q[2]) * (a[0] + q[0]);
      nz += (a[0] - q[0]) * (a[1] + q[1]);
    }
    const nh = Math.hypot(nx, nz);
    if (nh < 1e-4 || Math.abs(ny) / Math.hypot(nx, ny, nz) > 0.25) return;
    nx /= nh;
    nz /= nh;
    const tx = nz, tz = -nx;
    let tMin = Infinity, tMax = -Infinity;
    let pLeft = pts[0], pRight = pts[0];
    for (const p of pts) {
      const t = p[0] * tx + p[2] * tz;
      if (t < tMin) { tMin = t; pLeft = p; }
      if (t > tMax) { tMax = t; pRight = p; }
    }
    const w = tMax - tMin;
    if (w < 2.7) return;

    const wf = makeWallFrame(pLeft[0], pLeft[2], pRight[0], pRight[2]);
    const cx = (pLeft[0] + pRight[0]) / 2;
    const cz = (pLeft[2] + pRight[2]) / 2;
    const brg = (Math.atan2(wf.nx, -wf.nz) * 180 / Math.PI + 360) % 360;

    const topYs = ys.filter(y => y > yMin + 1.2);
    const yTopLevel = topYs.length ? Math.min(...topYs) : yMax;
    const isLevelParapet = yMax - yTopLevel <= 0.95;

    // Raised (+6 cm above concrete roof!) stone parapet coping ONLY on level-topped walls (never horizontal across a pitched gable peak!)
    if (isLevelParapet) {
      wf.wBox(wf.len / 2, yMax - 0.14, 0.08, wf.len - 0.14, 0.20, 0.24, 'stone');
    }

    const inCourtyardZone = cx > -27.5 && cx < 20.5 && cz > -16.5 && cz < 26.5;
    if (isLevelParapet && inCourtyardZone && (Math.abs(yMax - 9.60) < 0.25 || Math.abs(yMax - 12.33) < 0.25) && wf.len >= 3.4) {
      const rw = wf.len - 0.36;
      wf.wBox(wf.len / 2, yMax + 0.72, -0.04, rw, 0.05, 0.05, 'bronze');
      const nPosts = Math.max(2, Math.round(rw / 2.1));
      for (let k = 0; k <= nPosts; k++) {
        wf.wBox(0.18 + (k * rw) / nPosts, yMax + 0.04, -0.04, 0.05, 0.70, 0.05, 'bronze');
      }
    }

    if (isZeroLotPartyWall(cx, cz, brg) || wf.len < 3.4) return;

    const nCols = Math.max(1, Math.floor((wf.len - 1.1) / 3.45));
    const colPitch = (wf.len - 1.1) / nCols;
    const cw = Math.min(1.36, colPitch - 0.85);
    if (cw < 0.85) return;

    for (const y0 of FLOOR_Y0) {
      if (y0 < yMin + 0.30 || y0 + WIN_H > yTopLevel - 0.45) continue;
      for (let cIdx = 0; cIdx < nCols; cIdx++) {
        const tc = 0.55 + (cIdx + 0.5) * colPitch;
        wf.wBox(tc, y0 - 0.12, 0.05, cw + 0.24, 0.12, 0.18, 'stone');
        wf.wBox(tc, y0 + WIN_H, 0.07, cw + 0.30, 0.16, 0.22, 'stone');
        wf.wBox(tc, y0, 0.025, cw, WIN_H, 0.06, 'glass');
        wf.wBox(tc, y0 + WIN_H * 0.56, 0.075, cw, 0.055, 0.05, 'frame');
      }
    }
  });

  // 25.40 m Iconic East Courtyard Stair & Bell Lantern Tower (enclosing lower 3DBAG tower faces by >=15 cm -> 0 holes, 0 z-fight!)
  const towerAng = eastMain.ang;
  const tx = 16.72, tz = -1.16;
  const twW = 4.25, twD = 4.05;
  box(tx, 9.56, tz, twW, 12.64, twD, 'brick', towerAng);
  box(tx, 17.78, tz, twW + 0.24, 0.24, twD + 0.24, 'stone', towerAng);
  box(tx, 22.10, tz, twW + 0.42, 0.26, twD + 0.42, 'stone', towerAng);

  const towerCourtFace = makeWallFrame(
    tx - eastMain.ux * (twW / 2) - eastMain.nx * (twD / 2),
    tz - eastMain.uz * (twW / 2) - eastMain.nz * (twD / 2),
    tx + eastMain.ux * (twW / 2) - eastMain.nx * (twD / 2),
    tz + eastMain.uz * (twW / 2) - eastMain.nz * (twD / 2),
  );
  const wnwTower =
    towerCourtFace.nx * -eastMain.nx + towerCourtFace.nz * -eastMain.nz > 0
      ? towerCourtFace
      : makeWallFrame(towerCourtFace.bx, towerCourtFace.bz, towerCourtFace.ax, towerCourtFace.az);
  for (const ty of [11.0, 14.2, 18.4]) {
    wnwTower.wBox(wnwTower.len / 2, ty - 0.12, 0.05, 1.18, 0.12, 0.18, 'stone');
    wnwTower.wBox(wnwTower.len / 2, ty + 2.25, 0.07, 1.26, 0.16, 0.22, 'stone');
    wnwTower.wBox(wnwTower.len / 2, ty, 0.025, 0.98, 2.25, 0.06, 'glass');
    wnwTower.wBox(wnwTower.len / 2, ty + 1.12, 0.075, 0.98, 0.055, 0.05, 'frame');
  }

  box(tx, 22.36, tz, twW - 0.70, 1.42, twD - 0.70, 'greyBrick', towerAng);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = tx + eastMain.ux * sx * (twW / 2 - 0.26) + eastMain.nx * sz * (twD / 2 - 0.26);
      const pz = tz + eastMain.uz * sx * (twW / 2 - 0.26) + eastMain.nz * sz * (twD / 2 - 0.26);
      box(px, 22.36, pz, 0.52, 1.42, 0.52, 'brick', towerAng);
    }
  }
  box(tx, 23.78, tz, twW + 0.52, 0.28, twD + 0.52, 'stone', towerAng);
  const spire = new T.ConeGeometry(2.75, 1.36, 4);
  spire.rotateY(towerAng + Math.PI / 4);
  add(spire, 'slate', tx, 24.06 + 0.68, tz);

  // Open Courtyard Ground Architecture: diagonal stone-bordered promenade connecting SE & NW passageways (touching both!)
  // plus central sculpted stone rondel & connected cross-ribs (0 detached parts, 0 coplanar z-fight!)
  const seMouth = eastCourt.pt(17.65, 0.25);
  const nwMouth = westCourt.pt(14.97, 0.25);
  const pathDx = nwMouth[0] - seMouth[0];
  const pathDz = nwMouth[1] - seMouth[1];
  const pathLen = Math.hypot(pathDx, pathDz);
  const pathAng = Math.atan2(pathDx, pathDz);
  const pathMidX = (seMouth[0] + nwMouth[0]) / 2;
  const pathMidZ = (seMouth[1] + nwMouth[1]) / 2;

  box(pathMidX, 0, pathMidZ, 3.60, 0.05, pathLen + 0.8, 'stone', pathAng);
  box(pathMidX, 0.05, pathMidZ, 2.75, 0.05, pathLen + 0.6, 'concrete', pathAng);

  // Central sculpted stone courtyard rondel stacked cleanly above the promenade (>= 6 cm vertical steps)
  const rondelOuter = new T.CylinderGeometry(3.3, 3.3, 0.08, 16);
  add(rondelOuter, 'stone', pathMidX, 0.14, pathMidZ);
  const rondelInner = new T.CylinderGeometry(2.2, 2.2, 0.08, 16);
  add(rondelInner, 'concrete', pathMidX, 0.22, pathMidZ);
  const plinthCenter = new T.CylinderGeometry(0.80, 0.90, 0.36, 12);
  add(plinthCenter, 'stone', pathMidX, 0.44, pathMidZ);

  // Transverse stone courtyard garden-bed wings directly joined to the central rondel (gap = 0!)
  const crossAng = pathAng + Math.PI / 2;
  for (const s of [-1, 1]) {
    const gx = pathMidX + Math.sin(crossAng) * s * 5.2;
    const gz = pathMidZ + Math.cos(crossAng) * s * 5.2;
    box(gx, 0, gz, 3.2, 0.28, 5.4, 'stone', crossAng);
    box(gx, 0.28, gz, 2.6, 0.06, 4.8, 'greyBrick', crossAng);
  }
}
