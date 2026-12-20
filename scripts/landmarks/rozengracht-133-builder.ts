import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {disc, getSink, poly, put, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import {frameRing, timberWindow} from './wallen-more-kit';
import lettering from './rozengracht-133-lettering.json';
import source from './rozengracht-133-footprints.json';

/**
 * ROZENGRECHT 133 (BAG pand 0363100012175002, BAG 1930; queue rozengracht-ab794b31, feedback ab794b31
 * "this building could use custom"): the Roothaan house — the parish and club house built 1928/29 to a design by
 * H.W. Valk for the R.C. parish of De Zaaier across the Rozengracht (municipal monument 215011), now the PESCA
 * restaurant on the Rozengracht with homes on Rozenstraat 144 and Tweede Rozendwarsstraat 5. A deep corner block:
 * the tall dark-brown-brick Rozengracht front (facade ring edge 0, 11.0 m, faces 337 deg) with the PESCA shopfront,
 * the round-arch side entrance under a canted white oriel that rises above the eaves, and five storeys of white
 * sash windows under a cornice at ~21.3 m; the redder-brick Rozenstraat rear (edge 14, 12.3 m, faces 157 deg) with
 * four window axes, a wide vehicle entrance and a stone plaque. The long ENE and WSW sides are party walls against
 * BAG 0363100012174999 (1913), 0363100012174902 (1984), 0363100012173496 (1894) and 0363100012175006 (1928).
 *
 * Read from the rectified Gemeente Amsterdam panorama recording_2025-07-03_08-35-58_01399 (2025-07-03, front,
 * 50 px/m, crop bottom = pavement, crop top 20.1 m) with its night alt view b_20241216_0911_Track02_Sphere_00064,
 * the aimed and pitched views of the same panorama (eaves and top row above the crop), TMX7316010203-001675_pano_0000_004648
 * (2020-04-24, rear; sun-washed) and close rear views recording_2025-07-03_08-35-58_01260 / b_20241216_0911_Track19_Sphere_00054.
 * Tints white-balanced on the white window frames; the 2025 crops carry a cyan cast. Per item in
 * rozengracht-133-inventory.json.
 * INFERRED: the top storey (F5, 20.2-21.1 m) and the eaves at ~21.3 m sit above the rectified crop's top (20.1 m);
 * their heights follow the aimed view and the 3DBAG shell top (21.31 m front, roof max 21.96 m NAP). The rear
 * storey lines follow the front's floor system (the 2020 rear crop is sun-washed). The oriel's foot height is
 * approximate (+-0.5 m: the projecting bay parallaxes in the rectified crop). The small service door at the
 * rear's SSW end (crop edge). SIMPLIFIED: the oriel cheeks are single flat panes per storey; the loggia railing
 * under the oriel is five bars; the blade-sign bracket on the front's left pier is a plain dark box (the lit neon
 * seen at night belongs to the neighbour); the rear windows' louvered upper panels are four slats; the wall
 * anchor is a disc with a cross. NOT DRAWN: the four small basement lights in the PESCA plinth (too small at
 * rider distance), the no-parking signs and graffiti in the vehicle entrance (temporary), the PESCA terrace
 * furniture, gold stanchions and string lights (temporary street furniture), the foundation inscription over the
 * arch and the plaque's lettering (not legible in the crops).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FRONT = 0, REAR = 14;

/** Compass bearing of a shell surface's outward normal (native x east, y up, z south). */
function bearingOf(s: Surface): number {
  const r = s.rings[0];
  let nx = 0, nz = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
}

/** A frame parallel to `f`, `out` metres in front of its wall plane (for bay faces). */
const frameAt = (f: Frame, out: number): Frame => ({
  origin: [f.origin[0] + f.n[0] * out, f.origin[1] + f.n[1] * out],
  tangent: f.tangent,
  n: f.n,
});

/** An axis-aligned box in the wall frame: w along the tangent, h up, spanning out..out+d out of the wall, centred at t. */
function box(b: BuildingTools, f: Frame, t: number, y0: number, w: number, h: number, d: number, out: number, colour: string) {
  const g = new T.BoxGeometry(w, h, d).translate(0, h / 2, d / 2 + out);
  g.rotateY(Math.atan2(f.n[0], f.n[1]));
  g.translate(f.origin[0] + f.tangent[0] * t, y0, f.origin[1] + f.tangent[1] * t);
  b.add(g, colour);
}

type Cmd = {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number};
const MIN_PT = 0.006;

/**
 * One sign line in relief from this builder's own lettering JSON (PESCA): glyph outlines extruded `d` out of the
 * wall plane at `out`, centred on t, glyph box bottom at y, scaled uniformly to `width`. Same contract as
 * wallen-more-kit's signText but reading rozengracht-133-lettering.json.
 */
function signLine(b: BuildingTools, f: Frame, text: string, t: number, y: number, out: number, o: {width: number; height?: number; d: number; colour: string}): [number, number] {
  const line = (lettering.lines as Record<string, {font: string; commands: Cmd[]}>)[text];
  if (!line) throw new Error(`no lettering outline for "${text}" (run rozengracht-133-lettering.ts)`);
  const p = new T.ShapePath();
  for (const c of line.commands) {
    if (c.type === 'M') p.moveTo(c.x!, c.y!);
    else if (c.type === 'L') p.lineTo(c.x!, c.y!);
    else if (c.type === 'Q') p.quadraticCurveTo(c.x1!, c.y1!, c.x!, c.y!);
    else if (c.type === 'C') p.bezierCurveTo(c.x1!, c.y1!, c.x2!, c.y2!, c.x!, c.y!);
    else if (c.type === 'Z') p.currentPath?.closePath();
  }
  const outlines = p.toShapes(false).map(s => s.extractPoints(3));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const o2 of outlines) for (const pt of o2.shape) {
    x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x); y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y);
  }
  const scale = Math.min(o.width / (x1 - x0), o.height ? o.height / (y1 - y0) : Infinity);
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
  const shapes: T.Shape[] = [];
  for (const o2 of outlines) {
    const pts = clean(o2.shape);
    if (!pts) continue;
    const sh = new T.Shape(pts);
    for (const h of o2.holes) {
      const hp = clean(h);
      if (hp) sh.holes.push(new T.Path(hp));
    }
    shapes.push(sh);
  }
  const geom = new T.ExtrudeGeometry(shapes, {depth: o.d, bevelEnabled: false, curveSegments: 2});
  put(b, f, geom, t, y, out, o.colour);
  return [(x1 - x0) * scale, (y1 - y0) * scale];
}

/** Storey lines read off the front crop (m above pavement); F5 and the eaves are above the crop top (inferred). */
const F1 = [6.5, 2.3], F2 = [10.1, 2.1], F3 = [13.4, 1.9], F4 = [16.8, 1.4], F5 = [20.2, 0.9];
const ROWS = [F1, F2, F3, F4];
const WALL_AXES = [5.0, 6.45, 7.9, 9.4];
const EAVES = 20.95;

export function buildRozengracht133(_w: number, _d: number, b: BuildingTools) {
  // The 3DBAG LoD2.2 shell carries the massing and roofs; its walls take the front's dark brown brick, except the
  // south-east-facing rear walls, which take the redder Rozenstraat brick. Steep SE-facing roof surfaces (the rear
  // mansard slope above the 12.33 m rear eaves) take the rear brick too; flat roofs stay slate.
  addShell(b, src as never, {
    wall: 'brick',
    roof: 'slate',
    wallFor: (s: Surface) => (bearingOf(s) > 120 && bearingOf(s) < 200 ? 'greyBrick' : 'brick'),
    roofFor: (s: Surface) => {
      const r = s.rings[0];
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b2 = r[(i + 1) % r.length];
        nx += (a[1] - b2[1]) * (a[2] + b2[2]);
        ny += (a[2] - b2[2]) * (a[0] + b2[0]);
        nz += (a[0] - b2[0]) * (a[1] + b2[1]);
      }
      const horiz = Math.hypot(nx, nz), bearing = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
      return horiz > Math.abs(ny) * 1.2 && bearing > 120 && bearing < 200 ? 'greyBrick' : 'slate';
    },
  });
  const sink0 = getSink();
  setSink(0.10); // trim buries its back 10 cm into the shell wall (3DBAG walls sit ~1 cm off the BAG ring)
  const front = ringFrame(src.facadeRing, FRONT);
  frontFacade(b, front.f, front.len);
  const rear = ringFrame(src.facadeRing, REAR);
  // the 3DBAG rear wall stands 1.2 cm proud of the BAG ring plane: draw the rear facade on a frame 8 cm forward
  // so every detail clears the shell wall by more than the z-fight near band
  rearFacade(b, frameAt(rear.f, 0.08), rear.len);
  setSink(sink0);
}

function frontFacade(b: BuildingTools, f: Frame, len: number) {
  stoneArchSection(b, f);
  oriel(b, f);
  pescaShopfront(b, f, len);
  upperWindows(b, f);
  // string course between F4 and the top storey, and the cornice under the eaves (shell wall top 21.31 m);
  // both inset 6 cm from the wall ends so their end faces stay clear of the shell's corner faces
  slab(b, f, len / 2, 18.3, len - 0.12, 0.15, 0.10, 'stone', 0.04);
  slab(b, f, len / 2, EAVES, len - 0.12, 0.25, 0.20, 'stone', 0.02);
}

/**
 * The left stone section (t 0.6-3.3): grey natural-stone face with the round-arch side entrance (opening t 1.15-3.3,
 * springing 2.1 m, crown 3.25 m) in a voussoir ring with a keystone, the stone band with the foundation inscription
 * over it (4.2-4.45 m), the white sign box on the pier (t 0.8-1.3, 3.0-4.0 m) and the plain dark blade bracket
 * (t 0.75-1.35, 3.35-4.25 m). The arch reads as a reveal: voussoirs 20 cm forward, stone face 8 cm, dark interior
 * 4 cm, red door 6 cm inside it. Panes and door fills carry no sink (a sunk pane reads as buried to the audit).
 */
function stoneArchSection(b: BuildingTools, f: Frame) {
  const t0 = 0.6, t1 = 3.3, ax0 = 1.15, ax1 = 3.3, spring = 2.1, r = (ax1 - ax0) / 2, cx = (ax0 + ax1) / 2;
  const arc = (rad: number, n = 12): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 1; i < n; i++) {
      const a = Math.PI - (Math.PI * i) / n;
      pts.push([cx + rad * Math.cos(a), spring + rad * Math.sin(a)]);
    }
    return pts;
  };
  // stone face with the arch cut out (poly hole), 8 cm forward of the wall plane
  const face: [number, number][] = [[t0, 0], [t1, 0], [t1, 4.45], [t0, 4.45]];
  const hole: [number, number][] = [[ax0, 0], [ax0, spring], ...arc(r), [ax1, spring], [ax1, 0]];
  poly(b, f, 0, 0, face, 0.06, 'stone', 0.02, [hole]);
  // dark interior filling the opening and the red varnished door deep in it (no sink: panes stay proud)
  const s0 = getSink();
  setSink(0);
  const inner: [number, number][] = [[ax0, 0], [ax0, spring], ...arc(r - 0.02), [ax1, spring], [ax1, 0]];
  poly(b, f, 0, 0, inner, 0.02, 'dark', 0.10);
  slab(b, f, cx, 0.05, 1.5, 2.2, 0.03, 'red', 0.14);
  setSink(s0, true);
  // voussoir ring around the arch, 20 cm forward, with a keystone
  const ro = r + 0.32;
  const ring: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - (Math.PI * i) / 12;
    ring.push([cx + ro * Math.cos(a), spring + ro * Math.sin(a)]);
  }
  for (let i = 12; i >= 0; i--) {
    const a = Math.PI - (Math.PI * i) / 12;
    ring.push([cx + r * Math.cos(a), spring + r * Math.sin(a)]);
  }
  poly(b, f, 0, 0, ring, 0.10, 'stone', 0.18);
  slab(b, f, cx, spring + r - 0.05, 0.26, 0.42, 0.12, 'stone', 0.22);
  // stone band with the foundation inscription over the arch section
  slab(b, f, (t0 + t1) / 2, 4.2, t1 - t0, 0.25, 0.12, 'stone', 0.06);
  // white sign box on the pier and the plain dark blade bracket
  slab(b, f, 1.05, 3.0, 0.5, 1.0, 0.14, 'white', 0.08);
  box(b, f, 1.05, 3.35, 0.5, 0.9, 0.30, 0.02, 'bronze');
}

/**
 * The canted brick oriel (erker) over the arch (t 1.35-3.25): a recessed dark loggia with an iron railing at 4.6-5.9 m,
 * a dark/brick polygonal corbel hood at 5.9-6.5 m, then the solid half-hexagonal brick bay 6.5 m up — a front face
 * 60 cm out with two 45-degree cheek faces back to the wall — with a white sash window on each face at every storey.
 * Above the main eaves the brick bay keeps rising (to ~22.6 m, 3DBAG left-zone top 23.5 m) with the top-storey window
 * and a polygonal stone coping cap; that upper part is inferred from the aimed view.
 */
function orielPrism(b: BuildingTools, f: Frame, c: number, halfWall: number, halfFront: number, out: number, y0: number, h: number, colour: string, extra = 0) {
  const hw = halfWall + extra, hf = halfFront + extra, od = out + extra;
  const back = 0.10 + extra * 0.5; // slightly varied bury depth so back faces never overlap
  const sh2 = new T.Shape();
  sh2.moveTo(c - hw, back);
  sh2.lineTo(c - hw, 0);
  sh2.lineTo(c - hf, -od);
  sh2.lineTo(c + hf, -od);
  sh2.lineTo(c + hw, 0);
  sh2.lineTo(c + hw, back);
  sh2.closePath();
  const g2 = new T.ExtrudeGeometry(sh2, {depth: h, bevelEnabled: false});
  g2.rotateX(-Math.PI / 2);
  g2.rotateY(Math.atan2(f.n[0], f.n[1]));
  g2.translate(f.origin[0], y0, f.origin[1]);
  b.add(g2, colour);
}

function oriel(b: BuildingTools, f: Frame) {
  const c = 2.3, halfFront = 0.55, halfWall = 0.95, out = 0.60;
  // recessed loggia under the bay: dark face, five railing bars and a top rail (no sink on the dark face)
  const s0 = getSink();
  setSink(0);
  slab(b, f, c, 4.6, halfWall * 2, 1.3, 0.02, 'dark', 0.02);
  setSink(s0, true);
  for (let k = -2; k <= 2; k++) slab(b, f, c + k * 0.42, 4.6, 0.05, 1.25, 0.05, 'bronze', 0.10);
  slab(b, f, c, 5.8, halfWall * 2, 0.06, 0.06, 'bronze', 0.10);
  // polygonal corbel soffit under the bay + solid half-hexagonal brick bay rising from 6.08 m up to 22.62 m
  const top = 22.6;
  orielPrism(b, f, c, halfWall, halfFront, out, 5.9, 0.20, 'dark', 0.02);
  orielPrism(b, f, c, halfWall, halfFront, out, 6.08, top - 6.06, 'brick', 0);
  // stone string course wrapping the oriel at F4/F5 (18.3 m) and stone coping cap at the top
  orielPrism(b, f, c, halfWall, halfFront, out, 18.3, 0.15, 'stone', 0.05);
  orielPrism(b, f, c, halfWall, halfFront, out, top, 0.25, 'stone', 0.06);
  // windows on the three faces at every storey (front face wide, cheeks narrow); no sink, so each window's back
  // touches its bay face plane exactly (setInWindows then cuts reveals into the brick faces)
  const ff = frameAt(f, out);
  const sOriel = getSink();
  setSink(0);
  for (const [y0, h] of [...ROWS, F5]) {
    timberWindow(b, ff, c, y0, halfFront * 2 - 0.3, h, {cols: 2, rows: 2, frame: 'frame', sill: 'stone', fw: 0.06});
    for (const s of [-1, 1]) {
      const cf = cheekFrame(f, c, s, halfWall, halfFront, out);
      timberWindow(b, cf, 0, y0, 0.5, h, {cols: 1, rows: 2, frame: 'frame', sill: null, fw: 0.05});
    }
  }
  setSink(sOriel, true);
}

/** The frame of an oriel cheek: turned 45 degrees about the vertical, centred on the cheek's midpoint. */
function cheekFrame(f: Frame, c: number, s: number, halfWall: number, halfFront: number, out: number): Frame {
  // wall corner at (c + s*halfWall, 0), front corner at (c + s*halfFront, out); midpoint and directions in (t, out)
  const mt = c + s * (halfWall + halfFront) / 2, mo = out / 2;
  const dt = (halfFront - halfWall) * s, dout = out; // wall->front direction in (t, out)
  const L = Math.hypot(dt, dout);
  const tt: [number, number] = [f.tangent[0] * (dt / L) + f.n[0] * (dout / L), f.tangent[1] * (dt / L) + f.n[1] * (dout / L)];
  // outward normal: perpendicular to tt, pointing away from the bay centre (positive t side for s = +1)
  const nt: [number, number] = [f.tangent[0] * (dout / L) * s + f.n[0] * (-dt / L) * s, f.tangent[1] * (dout / L) * s + f.n[1] * (-dt / L) * s];
  // ensure n points away from the wall (positive dot with f.n)
  const dot = nt[0] * f.n[0] + nt[1] * f.n[1];
  const sgn = dot < 0 ? -1 : 1;
  return {
    origin: [f.origin[0] + f.tangent[0] * mt + f.n[0] * mo, f.origin[1] + f.tangent[1] * mt + f.n[1] * mo],
    tangent: [tt[0] * sgn, tt[1] * sgn],
    n: [nt[0] * sgn, nt[1] * sgn],
  };
}

/**
 * The PESCA shopfront (t 3.3-11.04): rusticated grey stone plinth 0-2.1 m with joint lines, four tall white-framed
 * display windows 2.1-5.4 m (axes 4.95, 6.85, 8.75, 10.6) with a transom bar at 3.3 m, dark fluted pilasters with
 * gold ball finials between them at 3.3 m, white dividers above the balls, and the PESCA sign in gold channel
 * letters on a dark band at 5.5-6.3 m. The four small basement lights in the plinth are not drawn (too small).
 */
function pescaShopfront(b: BuildingTools, f: Frame, len: number) {
  const t0 = 3.3;
  slab(b, f, (t0 + len - 0.06) / 2, 0, len - t0 - 0.06, 2.06, 0.06, 'stone', 0.02); // plinth, inset from the wall end
  for (let y = 0.35; y < 2.1; y += 0.35) slab(b, f, (t0 + len - 0.06) / 2, y, len - t0 - 0.06, 0.03, 0.02, 'bronze', 0.10); // rustication joints
  const axes = [4.8, 6.4, 8.0, 9.6];
  for (const t of axes) {
    timberWindow(b, f, t, 2.1, 1.3, 3.3, {cols: 3, rows: 3, frame: 'frame', sill: null, fw: 0.09});
    slab(b, f, t, 3.25, 1.3, 0.1, 0.06, 'frame', 0.10); // transom bar
  }
  // four small basement lights in the plinth under the display units (night alt view), glass on the plinth face
  for (const t of [4.7, 6.25, 8.0, 9.75]) {
    timberWindow(b, f, t, 0.5, 0.5, 0.75, {cols: 1, rows: 1, frame: 'frame', sill: null, fw: 0.05, out: 0.08});
  }
  // pilasters with gold balls between and beside the units, white dividers above the balls
  for (const t of [4.0, 5.6, 7.2, 8.8, 10.4]) {
    slab(b, f, t, 2.1, 0.18, 1.2, 0.10, 'dark', 0.04);
    disc(b, f, t, 3.38, 0.09, 0.12, 'gold', 0.10);
    slab(b, f, t, 3.3, 0.12, 2.1, 0.06, 'frame', 0.06);
  }
  // PESCA sign: gold channel letters mounted directly on the dark-brown brick wall above the shopfront
  signLine(b, f, 'PESCA', 7.2, 5.62, -0.02, {width: 3.1, height: 0.58, d: 0.12, colour: 'gold'});
}

/** Five storeys of white sash windows on the front wall on four shared axes (F5 inferred above the crop top). */
function upperWindows(b: BuildingTools, f: Frame) {
  // No sink: sills and frames sit flush on the wall plane so setInWindows can cut brick reveals without zfight against sunk sills.
  const s0 = getSink();
  setSink(0);
  for (const t of WALL_AXES) {
    for (const [y0, h] of [F1, F2, F3]) {
      timberWindow(b, f, t, y0, 1.15, h, {cols: 2, rows: 3, frame: 'frame', sill: 'stone', fw: 0.07});
    }
  }
  // F4/F5 share the wall axes: the aimed view (w02-337.alt.jpg) shows the four columns running straight through all
  // five storeys; the earlier per-row reads differed by <=0.35 m inside the sun glare of the rectified crop.
  for (const t of WALL_AXES) {
    timberWindow(b, f, t, F4[0], 1.15, F4[1], {cols: 2, rows: 2, frame: 'frame', sill: 'stone', fw: 0.07});
    timberWindow(b, f, t, F5[0], 1.0, F5[1], {cols: 2, rows: 1, frame: 'frame', sill: 'stone', fw: 0.06});
  }
  setSink(s0, true);
}

/**
 * The Rozenstraat rear. The 3DBAG shell puts the rear wall top at 12.33 m (the tall front block rises behind it);
 * above the eaves a steep mansard slope (a 3DBAG RoofSurface) carries the top window row — left to the shell and
 * coloured brick via roofFor, its windows not detailed (tilted-frame gap, see hand-back). On the vertical rear
 * wall: the wide vehicle entrance at the ENE end, a small service door at the SSW end (inferred), the white stone
 * plaque at 5.2-5.8 m, and two storeys of white sash windows with louvered upper panels on four axes — F1 sills
 * 7.3 m read off the crop, F2 sills 10.3 m inferred (the 2020 crop is sun-washed). Storey lines otherwise follow
 * the front system.
 */
const REAR_AXES = [0.85, 4.2, 8.15, 11.1];
const REAR_F1 = [7.3, 2.6], REAR_F2 = [10.2, 1.7];
const REAR_EAVES = 12.05;

function rearFacade(b: BuildingTools, f: Frame, len: number) {
  vehicleEntrance(b, f);
  // small service door at the SSW end (inferred: the crop edge cuts it)
  const s0 = getSink();
  setSink(0);
  slab(b, f, 0.75, 0, 0.9, 2.3, 0.02, 'dark', 0.03);
  setSink(s0, true);
  frameRing(b, f, 0.75, 0, 0.9, 2.3, 0.08, 0.08, 'stone', 0.05);
  // two storeys of white sash windows with louvered upper panels on four axes
  for (const t of REAR_AXES) {
    for (const [y0, h] of [REAR_F1, REAR_F2]) {
      const sashH = h * 0.62;
      timberWindow(b, f, t, y0, 1.4, sashH, {cols: 2, rows: 2, frame: 'frame', sill: 'stone', fw: 0.09});
      // louvered upper panel: four white slats over a dark back (no sink on the dark back)
      const s1 = getSink();
      setSink(0);
      slab(b, f, t, y0 + sashH, 1.24, h - sashH, 0.02, 'dark', 0.05);
      setSink(s1, true);
      const n = 4, lh = (h - sashH) / n;
      for (let k = 0; k < n; k++) slab(b, f, t, y0 + sashH + k * lh + lh * 0.15, 1.24, lh * 0.55, 0.03, 'frame', 0.07);
    }
  }
  // white stone plaque (lettering not legible in the crops) and the iron wall anchor (disc with a cross, inferred height)
  slab(b, f, 10.05, 5.2, 1.9, 0.6, 0.05, 'white', 0.04);
  disc(b, f, 10.1, 11.3, 0.20, 0.06, 'bronze', 0.05);
  const plus: [number, number][] = [[-0.45, -0.06], [-0.06, -0.06], [-0.06, -0.45], [0.06, -0.45], [0.06, -0.06], [0.45, -0.06], [0.45, 0.06], [0.06, 0.06], [0.06, 0.45], [-0.06, 0.45], [-0.06, 0.06], [-0.45, 0.06]];
  poly(b, f, 10.1, 11.3, plus, 0.05, 'bronze', 0.05);
  // cornice at the rear eaves (shell rear wall top 12.33 m)
  slab(b, f, len / 2, REAR_EAVES, len - 0.12, 0.18, 0.16, 'stone', 0.02);
}

/**
 * The wide vehicle entrance at the rear's ENE end (t 6.5-12.3, head 3.9 m): dark interior, black steel lintel and
 * posts stepping forward, and the grey roller shutter part-way down (t 7.1-10.0, 0-1.3 m). Signs and graffiti
 * are temporary and not drawn.
 */
function vehicleEntrance(b: BuildingTools, f: Frame) {
  const t0 = 6.5, t1 = 12.2, c = (t0 + t1) / 2, w = t1 - t0;
  const s0 = getSink();
  setSink(0);
  slab(b, f, c, 0, w, 3.9, 0.02, 'dark', 0.03);
  slab(b, f, 8.55, 0, 2.9, 1.3, 0.03, 'concrete', 0.12); // roller shutter part-way down
  setSink(s0, true);
  slab(b, f, c, 3.7, w, 0.25, 0.15, 'dark', 0.08); // lintel, kept inside the wall ends
  slab(b, f, t0 + 0.075, 0, 0.15, 3.7, 0.15, 'dark', 0.08); // posts
  slab(b, f, t1 - 0.075, 0, 0.15, 3.7, 0.15, 'dark', 0.08);
}
