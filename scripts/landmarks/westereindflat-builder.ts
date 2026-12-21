import * as T from 'three';
import {holedWall, type HoledOpening, type WallQuad} from '../../src/canalRecall/landmarks/holedWall';
import type {BuildingTools} from './cultural-builders';
import footprints from './westereindflat-footprints.json';

type Colour = Parameters<BuildingTools['add']>[1];
type Pt2 = [number, number];

const H_MAIN = 29.32;
const H_COPING = 29.54;
const H_TOWER = 32.10;
const H_TOWER_COPING = 32.32;
const PLINTH_LOW = 3.10;
const PLINTH_HIGH = 5.95;
const STOREY_H = 2.85;
const FLOOR_YS = Array.from({length: 9}, (_, i) => PLINTH_LOW + i * STOREY_H); // 3.10, 5.95, 8.80, ..., 25.90

interface WallFrame {
  ax: number;
  az: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  len: number;
  angle: number;
}

function makeWall(a: Pt2, b: Pt2): WallFrame {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  const nx = -uz;
  const nz = ux;
  const angle = Math.atan2(nx, nz);
  return {ax: a[0], az: a[1], ux, uz, nx, nz, len, angle};
}

function subWall(w: WallFrame, t0: number, t1: number): WallFrame {
  const a: Pt2 = [w.ax + t0 * w.ux, w.az + t0 * w.uz];
  const b: Pt2 = [w.ax + t1 * w.ux, w.az + t1 * w.uz];
  return makeWall(a, b);
}

function wallPt(w: WallFrame, t: number, y: number, o: number): [number, number, number] {
  return [w.ax + t * w.ux + o * w.nx, y, w.az + t * w.uz + o * w.nz];
}

function quadsToGeometry(w: WallFrame, quads: WallQuad[]): T.BufferGeometry | null {
  if (!quads.length) return null;
  const pos: number[] = [];
  for (const q of quads) {
    const p0 = wallPt(w, q.pts[0][0], q.pts[0][1], q.pts[0][2]);
    const p1 = wallPt(w, q.pts[1][0], q.pts[1][1], q.pts[1][2]);
    const p2 = wallPt(w, q.pts[2][0], q.pts[2][1], q.pts[2][2]);
    const p3 = wallPt(w, q.pts[3][0], q.pts[3][1], q.pts[3][2]);
    pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function addWallBox(
  tools: BuildingTools,
  w: WallFrame,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  o0: number,
  o1: number,
  c: Colour,
) {
  const bw = Math.abs(t1 - t0);
  const bh = Math.abs(y1 - y0);
  const bd = Math.abs(o1 - o0);
  if (bw < 1e-4 || bh < 1e-4 || bd < 1e-4) return;
  const tm = (t0 + t1) / 2;
  const om = (o0 + o1) / 2;
  const [x, , z] = wallPt(w, tm, 0, om);
  tools.box(x, Math.min(y0, y1), z, bw, bh, bd, c, w.angle);
}

/** Add a semicircular projecting balcony slab + curved railing or solid concrete parapet. */
function addSemicircularBalcony(
  tools: BuildingTools,
  w: WallFrame,
  tCenter: number,
  floorY: number,
  width: number,
  solidParapet: boolean,
) {
  const r = width / 2;
  const segs = 6;
  const slabH = 0.16;
  const yBot = floorY - 0.08;
  const yTop = yBot + slabH;
  const pos: number[] = [];
  const arcPts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI * (1 - i / segs); // PI (left: -r, 0) -> 0 (right: +r, 0)
    arcPts.push([tCenter + r * Math.cos(a), r * Math.sin(a)]);
  }
  const backL: [number, number] = [tCenter - r, -0.08];
  const backR: [number, number] = [tCenter + r, -0.08];
  const center: [number, number] = [tCenter, -0.08];
  const emitTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    pos.push(...a, ...b, ...c);
  };
  for (let i = 0; i < segs; i++) {
    const p0 = arcPts[i];
    const p1 = arcPts[i + 1];
    // Top (+Y): (center, p0, p1) has normal +Y in right-handed (t, y, o)
    emitTri(wallPt(w, center[0], yTop, center[1]), wallPt(w, p0[0], yTop, p0[1]), wallPt(w, p1[0], yTop, p1[1]));
    // Bottom (-Y): (center, p1, p0) has normal -Y
    emitTri(wallPt(w, center[0], yBot, center[1]), wallPt(w, p1[0], yBot, p1[1]), wallPt(w, p0[0], yBot, p0[1]));
    // Outer rim (+o)
    const a0 = wallPt(w, p0[0], yBot, p0[1]);
    const a1 = wallPt(w, p1[0], yBot, p1[1]);
    const b1 = wallPt(w, p1[0], yTop, p1[1]);
    const b0 = wallPt(w, p0[0], yTop, p0[1]);
    emitTri(a0, a1, b1);
    emitTri(a0, b1, b0);
  }
  emitTri(wallPt(w, center[0], yTop, center[1]), wallPt(w, backL[0], yTop, backL[1]), wallPt(w, arcPts[0][0], yTop, arcPts[0][1]));
  emitTri(wallPt(w, center[0], yTop, center[1]), wallPt(w, arcPts[segs][0], yTop, arcPts[segs][1]), wallPt(w, backR[0], yTop, backR[1]));
  emitTri(wallPt(w, center[0], yBot, center[1]), wallPt(w, arcPts[0][0], yBot, arcPts[0][1]), wallPt(w, backL[0], yBot, backL[1]));
  emitTri(wallPt(w, center[0], yBot, center[1]), wallPt(w, backR[0], yBot, backR[1]), wallPt(w, arcPts[segs][0], yBot, arcPts[segs][1]));

  const slabGeo = new T.BufferGeometry();
  slabGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  slabGeo.computeVertexNormals();
  tools.add(slabGeo, 'stone');

  const rRail = r - 0.04;
  const rIn = rRail - (solidParapet ? 0.10 : 0.05);
  const emitCurvedBand = (y0: number, y1: number, col: Colour) => {
    const bpos: number[] = [];
    const emitQuad = (
      a: [number, number, number],
      b: [number, number, number],
      c: [number, number, number],
      d: [number, number, number],
    ) => {
      bpos.push(...a, ...b, ...c, ...a, ...c, ...d);
    };
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * (1 - i / segs);
      const a1 = Math.PI * (1 - (i + 1) / segs);
      const o0t = tCenter + rRail * Math.cos(a0), o0o = rRail * Math.sin(a0);
      const o1t = tCenter + rRail * Math.cos(a1), o1o = rRail * Math.sin(a1);
      const i0t = tCenter + rIn * Math.cos(a0), i0o = rIn * Math.sin(a0);
      const i1t = tCenter + rIn * Math.cos(a1), i1o = rIn * Math.sin(a1);
      // Outer face (+o)
      emitQuad(wallPt(w, o0t, y0, o0o), wallPt(w, o1t, y0, o1o), wallPt(w, o1t, y1, o1o), wallPt(w, o0t, y1, o0o));
      // Inner face (-o)
      emitQuad(wallPt(w, i1t, y0, i1o), wallPt(w, i0t, y0, i0o), wallPt(w, i0t, y1, i0o), wallPt(w, i1t, y1, i1o));
      // Top cap (+Y): (i0, o0, o1, i1) -> normal +Y!
      emitQuad(wallPt(w, i0t, y1, i0o), wallPt(w, o0t, y1, o0o), wallPt(w, o1t, y1, o1o), wallPt(w, i1t, y1, i1o));
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(bpos, 3));
    g.computeVertexNormals();
    tools.add(g, col);
  };

  if (solidParapet) {
    emitCurvedBand(floorY + 0.08, floorY + 0.86, 'concrete');
    emitCurvedBand(floorY + 0.96, floorY + 1.02, 'stone');
  } else {
    emitCurvedBand(floorY + 0.94, floorY + 1.02, 'stone');
    // 3 slender vertical railing posts anchored directly onto the slab (yBot + slabH -> top rail)
    for (let k = 1; k <= 3; k++) {
      const a = Math.PI * (1 - k / 4);
      const pt = tCenter + (rRail - 0.025) * Math.cos(a);
      const po = (rRail - 0.025) * Math.sin(a);
      addWallBox(tools, w, pt - 0.024, pt + 0.024, yTop - 0.01, floorY + 0.96, po - 0.024, po + 0.024, 'stone');
    }
  }
}

interface BaySpec {
  kind: 'wide4' | 'wide3' | 'narrow1' | 'balcony';
  t0: number;
  t1: number;
  ventBox?: boolean;
}

/** Build a residential facade zone (y0..y1) with cut-in windows, mullions, vent boxes, and semicircular balconies. */
function buildResidentialZone(
  tools: BuildingTools,
  w: WallFrame,
  y0: number,
  y1: number,
  startStorey: number,
  bays: BaySpec[],
  wallCol: Colour = 'white',
) {
  const openings: HoledOpening[] = [];
  const meta: {kind: BaySpec['kind']; storey: number; bay: BaySpec; floorY: number}[] = [];

  for (let s = startStorey; s < FLOOR_YS.length; s++) {
    const floorY = FLOOR_YS[s];
    if (floorY + 0.5 < y0 || floorY + 2.4 > y1) continue;
    for (const bay of bays) {
      if (bay.t0 < 0.05 || bay.t1 > w.len - 0.05) continue;
      if (bay.kind === 'balcony') {
        openings.push({t0: bay.t0, t1: bay.t1, y0: floorY + 0.08, y1: floorY + 2.50, depth: 0.62});
      } else {
        openings.push({t0: bay.t0, t1: bay.t1, y0: floorY + 0.65, y1: floorY + 2.45, depth: 0.20});
      }
      meta.push({kind: bay.kind, storey: s, bay, floorY});
    }
  }

  const hw = holedWall(w.len, y0, y1, openings);
  const faceGeo = quadsToGeometry(w, hw.face);
  if (faceGeo) tools.add(faceGeo, wallCol);

  const windowReveals: WallQuad[] = [];
  const balconyReveals: WallQuad[] = [];
  const glassBacks: WallQuad[] = [];
  const blueDoorPanels: WallQuad[] = [];

  for (let i = 0; i < meta.length; i++) {
    const m = meta[i];
    const op = openings[i];
    if (m.kind === 'balcony') {
      balconyReveals.push(...hw.reveals[i]);
      const ySplit = op.y0 + 0.82;
      const d = -op.depth;
      blueDoorPanels.push({
        pts: [[op.t0, op.y0, d], [op.t1, op.y0, d], [op.t1, ySplit, d], [op.t0, ySplit, d]],
        normal: [0, 0, 1],
      });
      glassBacks.push({
        pts: [[op.t0, ySplit, d], [op.t1, ySplit, d], [op.t1, op.y1, d], [op.t0, op.y1, d]],
        normal: [0, 0, 1],
      });
      // Vertical steel-blue door mullion anchored to top/bottom reveal
      const tm = (op.t0 + op.t1) / 2;
      addWallBox(tools, w, tm - 0.04, tm + 0.04, op.y0, op.y1, d, d + 0.09, 'blue');
      addSemicircularBalcony(tools, w, tm, m.floorY, op.t1 - op.t0, m.storey === startStorey);
    } else {
      windowReveals.push(...hw.reveals[i]);
      glassBacks.push(hw.backs[i]);
      // Crisp bronze-grey mullions anchored to reveal jambs/head/sill (zero detached-minor)
      const yMid = (op.y0 + op.y1) / 2;
      addWallBox(tools, w, op.t0, op.t1, yMid - 0.035, yMid + 0.035, -0.19, -0.09, 'frame');
      const cols = m.kind === 'wide4' ? 4 : m.kind === 'wide3' ? 3 : 1;
      for (let c = 1; c < cols; c++) {
        const tc = op.t0 + ((op.t1 - op.t0) * c) / cols;
        addWallBox(tools, w, tc - 0.03, tc + 0.03, op.y0, op.y1, -0.19, -0.09, 'frame');
      }
      if (m.bay.ventBox) {
        const vt = op.t1 - 0.35;
        addWallBox(tools, w, vt - 0.21, vt + 0.21, m.floorY + 0.12, m.floorY + 0.54, -0.06, 0.16, 'stone');
      }
    }
  }

  const winRevGeo = quadsToGeometry(w, windowReveals);
  if (winRevGeo) tools.add(winRevGeo, 'frame');
  const balRevGeo = quadsToGeometry(w, balconyReveals);
  if (balRevGeo) tools.add(balRevGeo, 'stone');
  const glassGeo = quadsToGeometry(w, glassBacks);
  if (glassGeo) tools.add(glassGeo, 'glass');
  const blueGeo = quadsToGeometry(w, blueDoorPanels);
  if (blueGeo) tools.add(blueGeo, 'blue');
}

/** Generate standard Westereindflat unit bays [wide4 + narrow1 + balcony] with >= 0.34 m piers so openings stay distinct. */
function makeUnitBays(startT: number, unitCount: number, unitW: number, mirror = false): BaySpec[] {
  const bays: BaySpec[] = [];
  for (let i = 0; i < unitCount; i++) {
    const u0 = startT + i * unitW;
    if (!mirror) {
      // [0.35 pier | 3.30 wide4 | 0.36 pier | 0.90 narrow1 | 0.36 pier | 1.66 balcony | ~1.30 pier]
      bays.push({kind: 'wide4', t0: u0 + 0.35, t1: u0 + 3.65, ventBox: true});
      bays.push({kind: 'narrow1', t0: u0 + 4.01, t1: u0 + 4.91});
      bays.push({kind: 'balcony', t0: u0 + 5.27, t1: u0 + 6.93});
    } else {
      bays.push({kind: 'balcony', t0: u0 + 1.25, t1: u0 + 2.91});
      bays.push({kind: 'narrow1', t0: u0 + 3.27, t1: u0 + 4.17});
      bays.push({kind: 'wide4', t0: u0 + 4.53, t1: u0 + 7.83, ventBox: true});
    }
  }
  return bays;
}

/** Build a flat roof polygon from 2D vertices (x, z) at height y, facing +Y. */
function addFlatPolygon(tools: BuildingTools, ring: Pt2[], y: number, col: Colour) {
  const shape = new T.Shape();
  shape.moveTo(ring[0][0], -ring[0][1]);
  for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
  shape.closePath();
  const g = new T.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  g.computeVertexNormals();
  tools.add(g, col);
}

/** Build a simple cut-in wall with openings and explicit materials. */
function buildCutWall(
  tools: BuildingTools,
  w: WallFrame,
  y0: number,
  y1: number,
  wallCol: Colour,
  openings: {t0: number; t1: number; y0: number; y1: number; depth: number; backCol: Colour | null; revealCol: Colour}[],
) {
  const hw = holedWall(
    w.len,
    y0,
    y1,
    openings.map(o => ({t0: o.t0, t1: o.t1, y0: o.y0, y1: o.y1, depth: o.depth})),
  );
  const fGeo = quadsToGeometry(w, hw.face);
  if (fGeo) tools.add(fGeo, wallCol);
  const revByCol = new Map<Colour, WallQuad[]>();
  const backByCol = new Map<Colour, WallQuad[]>();
  for (let i = 0; i < openings.length; i++) {
    const o = openings[i];
    if (!revByCol.has(o.revealCol)) revByCol.set(o.revealCol, []);
    revByCol.get(o.revealCol)!.push(...hw.reveals[i]);
    if (o.backCol) {
      if (!backByCol.has(o.backCol)) backByCol.set(o.backCol, []);
      backByCol.get(o.backCol)!.push(hw.backs[i]);
    }
  }
  for (const [col, qs] of revByCol) {
    const g = quadsToGeometry(w, qs);
    if (g) tools.add(g, col);
  }
  for (const [col, qs] of backByCol) {
    const g = quadsToGeometry(w, qs);
    if (g) tools.add(g, col);
  }
}

export function buildWestereindflat(tools: BuildingTools) {
  const ring = footprints.facadeRing as Pt2[];
  const edges = ring.map((p, i) => makeWall(p, ring[(i + 1) % ring.length]));

  // =========================================================================
  // 1. WEST MAIN WALL (edge 15, 57.81 m: w02-269 north 33.1m + w04-269 south 24.71m)
  // =========================================================================
  const w15North = subWall(edges[15], 0, 16.55);
  const w15South = subWall(edges[15], 16.55, edges[15].len);

  buildCutWall(tools, w15North, 0, PLINTH_LOW, 'concrete', []);
  addWallBox(tools, w15North, 3.09, 3.51, 2.40, 2.82, -0.06, 0.16, 'stone');
  addWallBox(tools, w15North, 11.36, 11.78, 2.40, 2.82, -0.06, 0.16, 'stone');
  buildResidentialZone(tools, w15North, PLINTH_LOW, H_MAIN, 0, makeUnitBays(0, 2, 8.275));

  const w15SouthBays: BaySpec[] = [
    ...makeUnitBays(0, 2, 8.275),
    ...makeUnitBays(16.55, 2, 8.20),
    {kind: 'wide4', t0: 33.30, t1: 36.65, ventBox: true},
    {kind: 'wide4', t0: 37.10, t1: 40.45, ventBox: true},
  ];
  buildResidentialZone(tools, w15South, PLINTH_HIGH, H_MAIN, 1, w15SouthBays);

  const plinthSouthOpenings = [
    {t0: 1.05, t1: 1.85, y0: 2.05, y1: 3.95, depth: 0.22, backCol: 'glass' as Colour, revealCol: 'frame' as Colour},
    {t0: 2.65, t1: 3.45, y0: 2.05, y1: 3.95, depth: 0.22, backCol: 'glass' as Colour, revealCol: 'frame' as Colour},
    {t0: 5.05, t1: 8.95, y0: 0.02, y1: 3.60, depth: 2.40, backCol: 'dark' as Colour, revealCol: 'concrete' as Colour},
    // 3-pane horizontal over-canopy lobby transom window band (w02-269.jpg)
    {t0: 5.05, t1: 8.95, y0: 4.18, y1: 5.05, depth: 0.22, backCol: 'glass' as Colour, revealCol: 'frame' as Colour},
    {t0: 9.30, t1: 15.95, y0: 1.05, y1: 3.60, depth: 0.22, backCol: 'glass' as Colour, revealCol: 'frame' as Colour},
    // Open through-building pedestrian underpass ("opgetild", w04-269.jpg -> w03-89, declared in throughPassages)
    {t0: 16.65, t1: 23.85, y0: 0.0, y1: 4.15, depth: 0.01, backCol: null, revealCol: 'concrete' as Colour},
    // Daycare storefront: 4 timber-framed bays
    {t0: 24.60, t1: 28.20, y0: 0.15, y1: 3.90, depth: 0.22, backCol: 'glassShop' as Colour, revealCol: 'ochre' as Colour},
    {t0: 28.55, t1: 32.15, y0: 0.15, y1: 3.90, depth: 0.22, backCol: 'glassShop' as Colour, revealCol: 'ochre' as Colour},
    {t0: 32.50, t1: 36.10, y0: 0.15, y1: 3.90, depth: 0.22, backCol: 'glassShop' as Colour, revealCol: 'ochre' as Colour},
    {t0: 36.45, t1: 40.35, y0: 0.15, y1: 3.90, depth: 0.22, backCol: 'glassShop' as Colour, revealCol: 'ochre' as Colour},
  ];
  buildCutWall(tools, w15South, 0, PLINTH_HIGH, 'concrete', plinthSouthOpenings);

  // Over-canopy lobby transom mullions (3 panes)
  for (let i = 1; i <= 2; i++) {
    const tc = 5.05 + (3.90 * i) / 3;
    addWallBox(tools, w15South, tc - 0.035, tc + 0.035, 4.18, 5.05, -0.19, -0.09, 'frame');
  }

  // Open through-building pedestrian underpass: continuous concrete soffit, side walls, ground plane, and 3 piloti columns
  addWallBox(tools, w15South, 16.65, 23.85, 4.15, 4.35, -10.76, -0.08, 'concrete');
  addWallBox(tools, w15South, 16.40, 16.65, 0.0, 4.15, -10.76, -0.08, 'concrete');
  addWallBox(tools, w15South, 23.85, 24.10, 0.0, 4.15, -10.76, -0.08, 'concrete');
  addWallBox(tools, w15South, 16.65, 23.85, 0.0, 0.06, -10.76, -0.08, 'stone');
  addWallBox(tools, w15South, 20.05, 20.65, 0.0, 4.16, -0.75, -0.15, 'concrete');
  addWallBox(tools, w15South, 20.05, 20.65, 0.0, 4.16, -5.60, -5.00, 'concrete');
  addWallBox(tools, w15South, 20.05, 20.65, 0.0, 4.16, -10.65, -10.05, 'concrete');

  // Plinth window & lobby mullions (anchored cleanly to reveal edges)
  addWallBox(tools, w15South, 1.05, 1.85, 2.96, 3.03, -0.19, -0.09, 'frame');
  addWallBox(tools, w15South, 2.65, 3.45, 2.96, 3.03, -0.19, -0.09, 'frame');
  addWallBox(tools, w15South, 9.30, 15.95, 2.28, 2.35, -0.19, -0.09, 'frame');
  for (let i = 1; i < 6; i++) {
    const tc = 9.30 + (6.65 * i) / 6;
    addWallBox(tools, w15South, tc - 0.035, tc + 0.035, 1.05, 3.60, -0.19, -0.09, 'frame');
  }
  // Red accent stripe & entrance steps inside recessed lobby
  addWallBox(tools, w15South, 5.05, 8.95, 1.05, 1.32, -2.40, -2.30, 'red');
  addWallBox(tools, w15South, 5.05, 8.95, 0.0, 0.35, -2.40, -1.50, 'stone');
  addWallBox(tools, w15South, 5.05, 8.95, 0.35, 0.70, -2.40, -1.95, 'stone');
  // CANTILEVERED FLAT WHITE CONCRETE ENTRANCE CANOPY
  addWallBox(tools, w15South, 4.95, 15.10, 3.60, 3.96, -0.10, 2.35, 'white');
  addWallBox(tools, w15South, 4.95, 15.10, 3.96, 4.02, -0.10, 2.35, 'stone');

  // Plinth vent boxes under upper Units 3-6 + south double bay
  for (const vt of [3.30, 11.57, 19.85, 28.05, 36.30]) {
    addWallBox(tools, w15South, vt - 0.21, vt + 0.21, 5.25, 5.67, -0.06, 0.16, 'stone');
  }

  // Daycare storefront mullions, bright blue spandrel band, and slim white entrance canopy
  for (const [t0, t1] of [[24.60, 28.20], [28.55, 32.15], [32.50, 36.10], [36.45, 40.35]]) {
    addWallBox(tools, w15South, t0, t1, 2.65, 3.15, -0.18, -0.08, 'blue');
    for (let k = 1; k <= 3; k++) {
      const tc = t0 + ((t1 - t0) * k) / 4;
      addWallBox(tools, w15South, tc - 0.035, tc + 0.035, 0.15, 3.90, -0.19, -0.07, 'ochre');
    }
  }
  addWallBox(tools, w15South, 28.40, 36.30, 2.48, 2.64, -0.08, 1.05, 'white');

  // =========================================================================
  // 2. WEST NORTH WALL (edge 11, w05-269, 12.96 m)
  // =========================================================================
  const w11 = edges[11];
  buildCutWall(tools, w11, 0, PLINTH_LOW, 'concrete', [
    {t0: 11.75, t1: 12.65, y0: 0.02, y1: 2.25, depth: 0.20, backCol: 'blue', revealCol: 'stone'},
  ]);
  addWallBox(tools, w11, 4.10, 4.52, 2.40, 2.82, -0.06, 0.16, 'stone');
  addWallBox(tools, w11, 7.90, 8.32, 2.40, 2.82, -0.06, 0.16, 'stone');
  const w11Bays: BaySpec[] = [
    {kind: 'narrow1', t0: 0.25, t1: 0.95},
    {kind: 'wide4', t0: 1.32, t1: 4.52, ventBox: true},
    {kind: 'wide4', t0: 4.92, t1: 8.12, ventBox: true},
    {kind: 'narrow1', t0: 8.50, t1: 9.35},
    {kind: 'balcony', t0: 9.72, t1: 11.40},
  ];
  buildResidentialZone(tools, w11, PLINTH_LOW, H_MAIN, 0, w11Bays);

  // =========================================================================
  // 3. WEST PROJECTING GLAZED STAIRWELL BAY (edges 12, 13, 14)
  // =========================================================================
  const wStairN = edges[12];
  const wStairW = edges[13];
  const wStairS = edges[14];

  buildCutWall(tools, wStairN, 0, PLINTH_LOW, 'concrete', []);
  buildCutWall(tools, wStairS, 0, PLINTH_LOW, 'concrete', []);
  buildCutWall(tools, wStairW, 0, PLINTH_LOW, 'concrete', [
    {t0: 0.35, t1: 2.78, y0: 0.04, y1: 2.55, depth: 0.22, backCol: 'glass', revealCol: 'blue'},
  ]);
  addWallBox(tools, wStairW, 1.52, 1.61, 0.04, 2.55, -0.19, -0.08, 'blue');
  addWallBox(tools, wStairW, 0.30, 2.83, 2.58, 2.76, -0.06, 0.25, 'blue');

  // Continuous full-height dark-framed curtain-wall glazing on the west stairwell bay (west-bump-2025.jpg)
  buildCutWall(tools, wStairW, PLINTH_LOW, H_MAIN, 'white', [
    {t0: 0.22, t1: 2.91, y0: PLINTH_LOW + 0.08, y1: H_MAIN - 0.35, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  buildCutWall(tools, wStairN, PLINTH_LOW, H_MAIN, 'white', [
    {t0: 0.26, t1: 1.78, y0: PLINTH_LOW + 0.08, y1: H_MAIN - 0.35, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  buildCutWall(tools, wStairS, PLINTH_LOW, H_MAIN, 'white', [
    {t0: 0.26, t1: 1.78, y0: PLINTH_LOW + 0.08, y1: H_MAIN - 0.35, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  // Continuous vertical bronze-grey curtain-wall mullions + dark spandrel transoms at every floor/landing
  for (const tc of [1.11, 2.02]) {
    addWallBox(tools, wStairW, tc - 0.035, tc + 0.035, PLINTH_LOW + 0.08, H_MAIN - 0.35, -0.19, -0.08, 'frame');
  }
  for (let s = 0; s < FLOOR_YS.length; s++) {
    const fy = FLOOR_YS[s];
    // Dark floor-slab spandrel bar (replaces bright white floor interrupts)
    if (s > 0) {
      addWallBox(tools, wStairW, 0.22, 2.91, fy - 0.08, fy + 0.12, -0.19, -0.07, 'slate');
      addWallBox(tools, wStairN, 0.26, 1.78, fy - 0.08, fy + 0.12, -0.19, -0.07, 'slate');
      addWallBox(tools, wStairS, 0.26, 1.78, fy - 0.08, fy + 0.12, -0.19, -0.07, 'slate');
    }
    // Mid-storey bronze-grey transom
    addWallBox(tools, wStairW, 0.22, 2.91, fy + 1.38, fy + 1.44, -0.19, -0.08, 'frame');
    addWallBox(tools, wStairN, 0.26, 1.78, fy + 1.38, fy + 1.44, -0.19, -0.08, 'frame');
    addWallBox(tools, wStairS, 0.26, 1.78, fy + 1.38, fy + 1.44, -0.19, -0.08, 'frame');
  }

  // =========================================================================
  // 4. NORTH END WALL (edge 10, w07-359, 10.87 m)
  // =========================================================================
  const wNorth = edges[10];
  buildCutWall(tools, wNorth, 0, PLINTH_LOW, 'concrete', [
    {t0: 1.10, t1: 3.10, y0: 1.50, y1: 2.55, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
    {t0: 7.70, t1: 9.70, y0: 1.50, y1: 2.55, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  const northBays: BaySpec[] = [
    {kind: 'wide3', t0: 0.35, t1: 3.15, ventBox: true},
    {kind: 'narrow1', t0: 3.52, t1: 4.35},
    {kind: 'balcony', t0: 4.72, t1: 6.36},
    {kind: 'wide3', t0: 7.55, t1: 10.50},
  ];
  buildResidentialZone(tools, wNorth, PLINTH_LOW, H_MAIN, 0, northBays);

  // =========================================================================
  // 5. SOUTH END WALL (edges 0..4, w06-179, total 10.87 m)
  // =========================================================================
  buildCutWall(tools, edges[0], 0, PLINTH_HIGH, 'concrete', [
    {t0: 0.55, t1: 2.75, y0: 2.00, y1: 3.80, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  buildResidentialZone(tools, edges[0], PLINTH_HIGH, H_MAIN, 1, [
    {kind: 'wide3', t0: 0.30, t1: 2.95, ventBox: true},
  ]);

  buildCutWall(tools, edges[1], 0, PLINTH_HIGH, 'concrete', []);
  buildCutWall(tools, edges[1], PLINTH_HIGH, H_MAIN, 'white', []);

  buildCutWall(tools, edges[2], 0, PLINTH_HIGH, 'concrete', [
    {t0: 1.20, t1: 3.05, y0: 2.00, y1: 3.80, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  buildResidentialZone(tools, edges[2], PLINTH_HIGH, H_MAIN, 1, [
    {kind: 'narrow1', t0: 0.30, t1: 1.15},
    {kind: 'balcony', t0: 1.52, t1: 3.18},
  ]);

  buildCutWall(tools, edges[3], 0, PLINTH_HIGH, 'concrete', []);
  buildCutWall(tools, edges[3], PLINTH_HIGH, H_MAIN, 'white', []);

  buildCutWall(tools, edges[4], 0, PLINTH_HIGH, 'concrete', [
    {t0: 0.55, t1: 2.75, y0: 2.00, y1: 3.80, depth: 0.20, backCol: 'glass', revealCol: 'frame'},
  ]);
  buildResidentialZone(tools, edges[4], PLINTH_HIGH, H_MAIN, 1, [
    {kind: 'wide3', t0: 0.35, t1: 2.98, ventBox: true},
  ]);

  // =========================================================================
  // 6. EAST NORTH WALL (edge 9, w01-89, 40.91 m — inferred)
  // =========================================================================
  const wEastN = edges[9];
  const eastNPlinthOps = [];
  for (let i = 0; i < 5; i++) {
    const u0 = i * 8.18;
    eastNPlinthOps.push({t0: u0 + 1.20, t1: u0 + 3.60, y0: 1.45, y1: 2.50, depth: 0.20, backCol: 'glass' as Colour, revealCol: 'frame' as Colour});
    eastNPlinthOps.push({t0: u0 + 4.80, t1: u0 + 7.00, y0: 1.45, y1: 2.50, depth: 0.20, backCol: 'glass' as Colour, revealCol: 'frame' as Colour});
  }
  buildCutWall(tools, wEastN, 0, PLINTH_LOW, 'concrete', eastNPlinthOps);
  buildResidentialZone(tools, wEastN, PLINTH_LOW, H_MAIN, 0, makeUnitBays(0, 5, 8.18, true));

  // =========================================================================
  // 7. EAST SOUTH WALL (edge 5, w03-89, 24.81 m — inferred)
  // =========================================================================
  const wEastS = edges[5];
  buildCutWall(tools, wEastS, 0, PLINTH_HIGH, 'concrete', [
    {t0: 1.20, t1: 4.80, y0: 1.20, y1: 3.70, depth: 0.22, backCol: 'glass', revealCol: 'frame'},
    {t0: 6.00, t1: 9.60, y0: 1.20, y1: 3.70, depth: 0.22, backCol: 'glass', revealCol: 'frame'},
    {t0: 10.80, t1: 15.20, y0: 1.20, y1: 3.70, depth: 0.22, backCol: 'glass', revealCol: 'frame'},
    // Open east exit of through-building pedestrian underpass (matches west portal, declared in throughPassages)
    {t0: 17.15, t1: 24.15, y0: 0.0, y1: 4.15, depth: 0.01, backCol: null, revealCol: 'concrete'},
  ]);
  buildResidentialZone(tools, wEastS, PLINTH_HIGH, H_MAIN, 1, makeUnitBays(0, 3, 8.27, true));

  // =========================================================================
  // 8. EAST PROJECTING STAIRWELL & ELEVATOR TOWER (edges 6, 7, 8 -> H_TOWER = 32.10 m)
  // =========================================================================
  const wTowerS = edges[6];
  const wTowerE = edges[7];
  const wTowerN = edges[8];

  buildCutWall(tools, wTowerS, 0, PLINTH_HIGH, 'concrete', []);
  buildCutWall(tools, wTowerN, 0, PLINTH_HIGH, 'concrete', []);
  buildCutWall(tools, wTowerE, 0, PLINTH_HIGH, 'concrete', [
    {t0: 1.10, t1: 3.10, y0: 0.04, y1: 2.65, depth: 0.22, backCol: 'blue', revealCol: 'stone'},
    {t0: 4.20, t1: 7.10, y0: 1.80, y1: 3.90, depth: 0.22, backCol: 'glass', revealCol: 'frame'},
  ]);

  const towerEOps: {t0: number; t1: number; y0: number; y1: number; depth: number; backCol: Colour; revealCol: Colour}[] = [];
  const towerSideOps: {t0: number; t1: number; y0: number; y1: number; depth: number; backCol: Colour; revealCol: Colour}[] = [];
  for (let s = 1; s < FLOOR_YS.length; s++) {
    const fy = FLOOR_YS[s];
    towerEOps.push({t0: 0.85, t1: 2.55, y0: fy + 0.35, y1: fy + 2.55, depth: 0.22, backCol: 'glass', revealCol: 'frame'});
    towerEOps.push({t0: 3.25, t1: 4.95, y0: fy + 0.35, y1: fy + 2.55, depth: 0.22, backCol: 'glass', revealCol: 'frame'});
    towerEOps.push({t0: 5.65, t1: 7.35, y0: fy + 0.35, y1: fy + 2.55, depth: 0.22, backCol: 'glass', revealCol: 'frame'});
    towerSideOps.push({t0: 0.45, t1: 1.55, y0: fy + 0.35, y1: fy + 2.55, depth: 0.22, backCol: 'glass', revealCol: 'frame'});
  }
  towerEOps.push({t0: 0.85, t1: 7.35, y0: 29.60, y1: 31.10, depth: 0.22, backCol: 'glass', revealCol: 'frame'});
  buildCutWall(tools, wTowerE, PLINTH_HIGH, H_TOWER, 'white', towerEOps);
  buildCutWall(tools, wTowerS, PLINTH_HIGH, H_TOWER, 'white', towerSideOps);
  buildCutWall(tools, wTowerN, PLINTH_HIGH, H_TOWER, 'white', towerSideOps);

  // =========================================================================
  // 9. ROOF DECK, PERIMETER METAL COPING, ELEVATOR PENTHOUSE & ROOF VENT STACKS
  // =========================================================================
  addFlatPolygon(tools, ring, H_MAIN - 0.10, 'slate');

  for (let i = 0; i < edges.length; i++) {
    if (i === 6 || i === 7 || i === 8) continue;
    const e = edges[i];
    addWallBox(tools, e, -0.04, e.len + 0.04, H_MAIN, H_COPING, -0.32, 0.06, 'slate');
  }

  // Elevator penthouse seated cleanly on roof deck (unified #e8ebe8 off-white via sandstone slot matching east stairwell tower)
  addWallBox(tools, wTowerE, 0.02, wTowerE.len - 0.02, H_MAIN - 0.10, H_TOWER, -6.50, -2.02, 'sandstone');
  addWallBox(tools, wTowerE, -0.05, wTowerE.len + 0.05, H_TOWER, H_TOWER_COPING, -6.55, 0.06, 'slate');

  // Rooftop ventilation stacks seated cleanly on roof deck (y = H_MAIN - 0.10)
  const wMainRef = edges[15];
  for (const tPos of [-10.0, 2.5, 16.0, 40.0, 52.0]) {
    addWallBox(tools, wMainRef, tPos - 0.55, tPos + 0.55, H_MAIN - 0.10, H_MAIN + 1.15, -6.20, -4.80, 'stone');
    addWallBox(tools, wMainRef, tPos - 0.60, tPos + 0.60, H_MAIN + 1.15, H_MAIN + 1.25, -6.25, -4.75, 'slate');
  }
}
