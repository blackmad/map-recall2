/**
 * Kiosk kit (#180): the small freestanding food and flower kiosks a rider passes at bridges, squares and quays (Dr Falafel,
 * the herring stands, Bloemenmarkt stalls), built from one typed set of parts with per-kiosk measurements and branding.
 *
 * Why: a kiosk is 5-20 m2 and rarely more than 3.5 m tall, but it is recognised by things the building kits never draw:
 * a white-framed glazed wall, a fold-up serving hatch whose flap becomes the awning, a striped valance, a sign board with
 * the stand's name, a trailer's wheels and drawbar, a flower stall's glass-house on a barge. Each variant is a recipe of
 * these parts; a kiosk spec gives measured sizes, panel order per face, roof and branding.
 *
 * Frame: kiosk-local metres, y up, plan centre at the origin, FRONT FACE TOWARDS +Z (the three.js facade convention), so
 * the front viewer's right is +X. `place()` turns that into the landmark GLB frame (x east, z south) given the plan centre
 * and the front's outward compass bearing. Every part is a closed box/prism/cylinder or a flat quad set; trim stands at
 * least 5 cm off the surface it decorates or is recessed into the frame (no coplanar overlaps).
 *
 * Variants (`KioskVariant`):
 *   glass         modern glass-and-steel kiosk: plinth, corner posts, mullions, glazed/solid/door infill, flat slab roof.
 *   herring       wooden herring/fish kiosk: boarded walls, serving hatch with fold-up flap (or fixed awning), hip/gable roof.
 *   trailer       food trailer or cart: body on a chassis with wheels and an A-frame drawbar, hatch and flap, barrel roof.
 *   flower-stall  Bloemenmarkt stall: pontoon hull at the quay, glass-house with a pitched glass roof, open front with
 *                 tiered flower displays, a front fascia board. With `roof: {kind: 'greenhouse'}` the roof is a row of
 *                 glass gables (bays, ridge caps, valley gutters, gable ends with bars), and `landDepth`, `front` give the
 *                 Bloemenmarkt's quay-side deck, battered hull, roller tube, fascia panels and front posts; unset, the
 *                 output is byte-identical to the original variant (pinned digests in kioskKit.test.ts).
 */
import {BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, ShapeGeometry, ShapePath, ShapeUtils, Vector2, Vector3, Path, Shape} from 'three';

export type Pt = [number, number];
export type KioskVariant = 'glass' | 'herring' | 'trailer' | 'flower-stall';
export type FaceName = 'front' | 'back' | 'left' | 'right';
export const FACES: readonly FaceName[] = ['front', 'right', 'back', 'left'];

/** Every part carries a role; a kiosk builder maps roles to palette colours (each with a measured tint). */
export type KioskRole =
  | 'plinth' | 'frame' | 'glass' | 'solid' | 'door' | 'board' | 'void' | 'counter' | 'flap' | 'strut'
  | 'awning' | 'awningStripe' | 'roof' | 'fascia' | 'sign' | 'lettering' | 'chassis' | 'wheel' | 'hull' | 'deck'
  | 'display' | 'bloomA' | 'bloomB' | 'bloomC' | 'bloomD' | 'foliage' | 'pole' | 'trim' | 'corner' | 'screen' | 'green'
  /** glazing that is cladding, not a window in a wall: a greenhouse roof's slopes and gable triangles */
  | 'roofGlass'
  /** the members of a roof that are structure on the roof, not a window in a wall: a greenhouse roof's glazing bars, ridge caps and gutters */
  | 'roofFrame'
  /** see-through interior (`KioskSpec.interior`): the room's floor, ceiling and the inside lining of its closed walls,
   *  a counter's worktop, a poster hanging behind the glass */
  | 'floor' | 'ceiling' | 'lining' | 'worktop' | 'poster'
  /** window vinyl (`KioskPanel.decals`): the light, accent and dark colours of a decal stuck on the glass */
  | 'vinyl' | 'vinylAccent' | 'vinylDark';
export interface KioskPart { role: KioskRole; geometry: BufferGeometry }

/**
 * One infill panel of a face, left to right as seen from outside. `width` is relative: the panels of a face share the
 * clear length between the corner posts (less the mullions) in proportion to it.
 *   glass  glazed panel recessed in the frame         solid  closed panel (painted/clad), recessed
 *   door   glazed door (a mid rail and a handle bar)  board  vertical-boarded timber panel (herring kiosks)
 *   hatch  serving hatch: board below the counter, open (dark) above it, board above the hatch head; see `KioskHatch`
 *   grille steel bar gate: vertical bars (role strut) every ~0.11 m in the frame plane, dark recess behind
 *   shuttered  closed for the night: board below `sill`, glass above, a diamond-lattice roll grille (role screen) over
 *          the whole panel as flat diagonal strips 5 cm proud
 *   louvre solid panel whose part above `louvreFrom` (metres above ground) carries horizontal vent slats (role frame)
 *          every ~0.09 m, standing 5 cm proud of the panel
 */
export interface KioskPanel {
  kind: 'glass' | 'solid' | 'door' | 'board' | 'hatch' | 'grille' | 'louvre' | 'shuttered'; width: number;
  /** shuttered: top of the boarded lower part (metres above ground), the lower part's role (default board: a white roller
   *  shutter is 'counter' or any role) and the grille pattern (default diamond) */
  sill?: number; lowerRole?: KioskRole; lattice?: 'diamond' | 'square';
  lettering?: KioskLettering | KioskLettering[];
  louvreFrom?: number;
  /** glass/solid: draw the infill in this role instead (a poster behind glass, a coloured board); absent = the kind */
  role?: KioskRole;
  /** solid: a glazed light in the closed panel from `sill` to `head` (metres above ground), `inset` in from the panel's
   *  sides (default 0.08), ringed by a 5 cm frame 3 cm proud; with `box` a closed roller-shutter box `box` tall (role trim)
   *  standing 8 cm proud above the head (a stall's end window with its shutter rolled up) */
  window?: {sill: number; head: number; inset?: number; box?: number;
    /** glass front this far (m) behind the infill's face, the light's sides lined in the panel's role from the infill's back
     *  to the glass (a real reveal; lane stickers 2026-12-17); absent: the glass 2 cm behind the face, inside the infill */
    reveal?: number};
  /** solid: horizontal seams (heights above ground) between the leaves of a lift-up or two-part shutter, drawn as 3 cm
   *  strips (role frame) 2 cm proud of the panel */
  seams?: number[];
  /** glass/door: leave the opaque pane out so the room behind (`KioskSpec.interior`, required) reads through the
   *  opening; lettering and decals then stand on the open glass plane as vinyl */
  clear?: boolean;
  /** window vinyl on the panel's glass: flat shapes in panel-local metres (see `KioskDecal`) */
  decals?: KioskDecal[];
}
/**
 * A flat vinyl shape stuck on a panel's glass (a shop's decal), facing out: a rectangle (turned `angleDeg` about its
 * centre), an ellipse or a five-pointed star (inner radius 0.45 of the outer, one point up before turning), centred
 * `along` from the panel centre (viewer's right +), `bottom`..`bottom + height` metres above ground before turning.
 * `layer` 0 lies on the glass plane (only on a clear panel, where no pane shares it), 1 stands 5 cm proud of it (the
 * default on an opaque pane), 2 another 5 cm; overlapping shapes go on different layers. On a sign board
 * (`KioskSign.decals`) layer 0 lies 5 cm off the board, in the plane of its lettering, and each layer adds 5 cm.
 */
export interface KioskDecal {
  role: KioskRole; shape: 'rect' | 'ellipse' | 'star' | 'outline'; along: number; bottom: number; width: number; height: number;
  angleDeg?: number; layer?: 0 | 1;
  /** shape 'outline' only: a closed line of [right, up] fractions 0..1 of `width` and `height`, and the holes in it, in the
   *  same fractions (painted letters and tags on a stall's closed wall; Stubbe's Haring) */
  points?: [number, number][]; holes?: [number, number][][];
}
/** Glyph outlines of one line of text at any scale, in opentype path commands (y down), so the kit needs no font file. */
export interface KioskOutline {
  /** the face these outlines come from and its licence, for the record */
  font: string;
  commands: {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number}[];
}
/**
 * See-through interior of a glazed kiosk: the floor, the ceiling under the roof, a lining on the inside of every panel
 * that is not clear glass, and fittings standing against the inside of a face (counters, wall units, appliances,
 * hanging posters). Unset, nothing inside is drawn and the panes stay opaque.
 */
export interface KioskInterior {
  floor: KioskRole; ceiling: KioskRole; lining: KioskRole;
  fittings?: KioskFitting[];
}
/** A box against the inside of `face`: centred `along` (seen from outside, viewer's right +), `y0`..`y1` above ground,
 *  `depth` deep into the room, its outer side `off` metres (default 0.1) inside the frame's inner plane. */
export interface KioskFitting { face: FaceName; along: number; width: number; y0: number; y1: number; depth: number; off?: number; role: KioskRole }
export interface KioskFace { panels: KioskPanel[] }
export interface KioskHatch {
  /** height of the counter / bottom of the opening and of its top (metres above ground) */
  sill: number; head: number;
  /** counter shelf depth out from the wall */
  counterDepth: number;
  /** 'flap': the hatch door hinged at the head, swung up and out by `flapAngleDeg` from hanging (90 = horizontal);
   *  'awning': a fixed sloped canvas awning `awningDepth` deep above the head with a `valance` drop; 'none' */
  cover: 'flap' | 'awning' | 'none';
  flapAngleDeg?: number; awningDepth?: number; awningDrop?: number; valance?: number;
  /** canvas stripes across the awning (alternating awning/awningStripe); 0 or undefined = plain */
  stripes?: number;
  /** a glass display case standing on the counter, `height` tall and `depth` deep (centred on the wall plane); across the
   *  opening less 10 cm, or `width` wide centred `along` from the panel centre */
  vitrine?: {height: number; depth: number; along?: number; width?: number};
  /** corrugated or ribbed cladding on the board below the counter: flat vertical strips (`role`) `width` wide every
   *  `pitch` metres, 5 cm proud of the board */
  ribs?: {pitch: number; width: number; role: KioskRole};
  /** goods in the opening (plants, bowls, a cup stack, a coffee machine): boxes centred `along` from the panel centre,
   *  `width` wide, `y0`..`y1` above ground, `out0`..`out1` metres along the outward normal from the wall plane (negative
   *  is inside; the dark back of the opening is at -0.25) */
  items?: {along: number; width: number; y0: number; y1: number; out0: number; out1: number; role: KioskRole}[];
  /** role of the panel part above the hatch head (default 'board'; menu chalkboards are 'void') */
  aboveRole?: KioskRole;
}
export type KioskRoof =
  | {kind: 'flat'; thickness: number; overhang: number; /** a second, inset slab on top (upstand/roof light) */ upstand?: {inset: number; height: number};
     /** planted (sedum/grass) roof: a vegetation layer `height` tall inset from the slab edge, tufts of taller grass */
     green?: {inset: number; height: number; tufts?: number};
     /** metal band round the slab edge, standing 5 cm proud: bottom above the slab underside and height */
     band?: {bottom: number; height: number};
     /** a round flue/vent cap on the roof at (along, across) from the plan centre */
     flue?: {along: number; across: number; height: number; radius: number}}
  | {kind: 'gable' | 'hip'; rise: number; overhang: number; eaveThickness: number; ridge: 'width' | 'depth'}
  | {kind: 'barrel'; rise: number; overhang: number; segments?: number}
  /** greenhouse (Bloemenmarkt stalls): `bays` glass gables side by side across the width, each ridge running front to
   *  back; glass slopes (role roofGlass) with flat glazing bars every `barPitch` metres down the slope, a ridge cap, valley
   *  gutters (role frame); the gable triangles at the front and back ends in `frontEnd` /
   *  `backEnd` (default roofGlass; a glazed end also gets a mullion and frame bars on its raking edges); `overhang` beyond
   *  front and back */
  | {kind: 'greenhouse'; bays: number; rise: number; overhang: number; barPitch: number; frontEnd?: KioskRole; backEnd?: KioskRole;
     /** glazing bars (sill, mullion, raking bars) on an end whose infill is a flat panel standing for glass; default: on the
      *  ends drawn in glass roles */
     endBars?: {front?: boolean; back?: boolean}};
/** Text in the 5x7 pixel face, uppercase A-Z, 0-9, space and . ' & -; centred on (along, bottom) of its face/panel. */
export interface KioskLettering { text: string; height: number; maxWidth?: number; bottom: number; along?: number; role?: KioskRole;
  /** painted lettering: one flat quad per glyph rectangle 5 cm off the board (2 triangles instead of a 12-triangle block) */
  flat?: boolean;
  /** draw `text` from these font outlines instead of the 5x7 face: flat, 5 cm off the surface, the outline's box scaled
   *  uniformly to `height` (or `maxWidth` when tighter), its bottom at `bottom`, centred on `along` */
  outline?: KioskOutline;
  /** outline lettering only: the glyphs' width against their height (0.6 draws a condensed face from a normal one; `maxWidth`
   *  applies to the stretched line); default 1 */
  stretch?: number }
export interface KioskSign {
  face: FaceName; along: number; bottom: number; width: number; height: number;
  /** how far the board's front stands proud of the wall plane (>= 0.05) */
  proud: number;
  lettering?: KioskLettering | KioskLettering[];
  /** 'wall' fixed to the face; 'roof' standing on the roof edge above the face (a top board); 'ridge' standing on the
   *  plan centre line (a board on the roof ridge), 6 cm thick and lettered on both sides */
  mount?: 'wall' | 'roof' | 'ridge';
  /** the board's role (default 'sign'): a white end panel beside cream boards */
  role?: KioskRole;
  /** painted shapes on a wall or roof board's face (stars, a logo's discs), `along` from the board centre (see `KioskDecal`) */
  decals?: KioskDecal[];
  /** a flat ornament at each end of the board (leaping fish, emblems): a lozenge `width` x `height`, 6 cm thick, leaning
   *  outward by `leanDeg` */
  finials?: {role: KioskRole; width: number; height: number; leanDeg: number;
    /** 'lozenge' (default) or 'fish': a leaping-fish cut-out (head up, forked tail at the foot) in the same box;
     *  `eyeRole` draws a round eye 1 cm proud on both sides (a white-and-blue enamel fish) */
    shape?: 'lozenge' | 'fish'; eyeRole?: KioskRole};
}
export interface KioskSpec {
  variant: KioskVariant;
  /** along the front, and front-to-back (metres) */
  width: number; depth: number;
  /** top of the walls / underside of the roof (metres above ground) */
  wallHeight: number;
  plinth: number;
  /** corner post and mullion section; frame depth into the wall */
  post: number; mullion: number; frameDepth: number;
  /** height of the bottom and head rails of the frame */
  baseRail: number; headRail: number;
  faces: Record<FaceName, KioskFace>;
  roof: KioskRoof;
  hatch?: KioskHatch & {face: FaceName};
  signs?: KioskSign[];
  /** trailer: chassis height (body floor), wheel radius, wheel positions along the width, drawbar length (towards -X) */
  trailer?: {floor: number; wheelRadius: number; wheelsAt: number[]; drawbar: number};
  /** role of the four corner posts (default 'frame'; the 2016 city kiosks have dark corners on white frames) */
  cornerRole?: KioskRole;
  /** freestanding framed screens in front of a face (windbreaks / swung-out shutter leaves): centred `along`, standing
   *  `out` metres in front of the wall plane, turned `angleDeg` about their centre (0 = parallel to the face); the lower
   *  `solidHeight` is a closed panel (role screen), above it a frame (role screen) round clear glass */
  screens?: {face: FaceName; along: number; width: number; height: number; solidHeight: number; out: number; angleDeg?: number}[];
  /** the room behind clear glass panels (`KioskPanel.clear`) */
  interior?: KioskInterior;
  /** a stone platform under the kiosk, `margin` wider on every side and `height` tall */
  platform?: {margin: number; height: number};
  /** boxes on the roof (plant, cooling units, planters): centre along/across from the plan centre, size, height */
  roofBoxes?: {along: number; across: number; width: number; depth: number; height: number; role?: KioskRole}[];
  /** canvas awnings on the faces (shop awnings, retractable sunshades) */
  awnings?: KioskAwning[];
  /** closed awning cassettes / roller boxes on a face: a box centred `along`, from `top - height` to `top`, standing
   *  `proud` metres out of the wall plane (role trim unless given); the awning itself is rolled in */
  cassettes?: {face: FaceName; along: number; width: number; top: number; height: number; proud: number; role?: KioskRole}[];
  /** flower stall: hull below the deck, and tiered displays across the open front */
  stall?: {hullDepth: number; hullOverhang: number; tiers: number; tierDepth: number; tierRise: number; openFace: FaceName;
    /** the part of the plan on the quay (metres from the open face inward): no hull under it (Bloemenmarkt stalls stand
     *  part on the pontoon, part on the pavement); absent = hull under the whole plan */
    landDepth?: number;
    /** spacing of the bloom boxes along each tier and of the buckets along the front (default 0.55 / 0.7 m); a long row of
     *  stalls spaces them wider to stay in its triangle budget */
    bloomPitch?: number; bucketPitch?: number;
    /** street front of an open stall: the retracted awning's roller tube along the head (radius), a printed fascia band
     *  hanging under it (height, panel roles left to right), steel posts at the open front (count, >= 2) */
    front?: {tube?: number; fascia?: {height: number; roles: KioskRole[]}; posts?: number}};
}

// ---------------------------------------------------------------------------------------------------------------------
// plan helpers

/** Minimum-area rectangle of a small plan ring (native x east, z south). `frontNear` picks which side is the front: the
 *  side whose outward normal bearing is nearest it; otherwise the first long side. Width runs along the front. */
export function minimumRectangle(ring: Pt[], frontNear?: number): {centre: Pt; width: number; depth: number; frontBearing: number} {
  let best: {area: number; e: Pt; n: Pt; e0: number; e1: number; n0: number; n1: number} | null = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) continue;
    const e: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: Pt = [-e[1], e[0]];
    const pe = ring.map(p => p[0] * e[0] + p[1] * e[1]), pn = ring.map(p => p[0] * n[0] + p[1] * n[1]);
    const r = {e, n, e0: Math.min(...pe), e1: Math.max(...pe), n0: Math.min(...pn), n1: Math.max(...pn), area: 0};
    r.area = (r.e1 - r.e0) * (r.n1 - r.n0);
    if (!best || r.area < best.area - 1e-9) best = r;
  }
  if (!best) throw Error('degenerate ring');
  const {e, n, e0, e1, n0, n1} = best;
  const mid = [(e0 + e1) / 2, (n0 + n1) / 2];
  const centre: Pt = [e[0] * mid[0] + n[0] * mid[1], e[1] * mid[0] + n[1] * mid[1]];
  const le = e1 - e0, ln = n1 - n0;
  // four outward normals with the extent of the side they belong to and the depth behind them
  const sides = [
    {dir: n, width: le, depth: ln}, {dir: [-n[0], -n[1]] as Pt, width: le, depth: ln},
    {dir: e, width: ln, depth: le}, {dir: [-e[0], -e[1]] as Pt, width: ln, depth: le},
  ].map(s => ({...s, bearing: bearingOf(s.dir)}));
  const angDiff = (a: number, b: number) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const pick = frontNear === undefined ? sides.slice().sort((a, b) => b.width - a.width)[0]
    : sides.slice().sort((a, b) => angDiff(a.bearing, frontNear) - angDiff(b.bearing, frontNear))[0];
  return {centre, width: pick.width, depth: pick.depth, frontBearing: pick.bearing};
}

/** Compass bearing of a native (east, south) direction. */
export const bearingOf = (d: Pt) => ((Math.atan2(d[0], -d[1]) * 180 / Math.PI) + 360) % 360;

/** Matrix taking kiosk-local (front +Z) to native (x east, z south) for a plan centre and front bearing. */
export function placement(centre: Pt, frontBearingDeg: number): Matrix4 {
  const b = frontBearingDeg * Math.PI / 180;
  return new Matrix4().makeTranslation(centre[0], 0, centre[1]).multiply(new Matrix4().makeRotationY(Math.PI - b));
}

// ---------------------------------------------------------------------------------------------------------------------
// face frames: each face has an outward normal, an along axis (left to right seen from outside) and its plane offset

const FACE_ANGLE: Record<FaceName, number> = {front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2};
export function faceLength(s: KioskSpec, f: FaceName) { return f === 'front' || f === 'back' ? s.width : s.depth; }
function faceOffset(s: KioskSpec, f: FaceName) { return f === 'front' || f === 'back' ? s.depth / 2 : s.width / 2; }

/** Box on a face: centred `along` (from the face centre, viewer's right +), from `y0` to `y1`, its depth band from `out0`
 *  to `out1` metres along the outward normal measured from the wall plane (negative = inside the wall). */
function faceBox(s: KioskSpec, f: FaceName, along: number, width: number, y0: number, y1: number, out0: number, out1: number): BufferGeometry {
  const g = new BoxGeometry(width, y1 - y0, out1 - out0);
  g.translate(along, (y0 + y1) / 2, faceOffset(s, f) + (out0 + out1) / 2);
  g.rotateY(FACE_ANGLE[f]);
  return g;
}

/** One flat quad facing out of a face, from along a0..a1 and y0..y1, at `out` metres off the wall plane. */
function faceQuad(s: KioskSpec, f: FaceName, a0: number, a1: number, y0: number, y1: number, out: number): BufferGeometry {
  return faceSolid(s, f, [[a0, y0, out], [a1, y0, out], [a1, y1, out], [a0, y0, out], [a1, y1, out], [a0, y1, out]]);
}

/** A quad strip / closed solid from face-local points (along, y, out) per triangle: used for the sloped flap and awning. */
function faceSolid(s: KioskSpec, f: FaceName, tris: [number, number, number][]): BufferGeometry {
  const g = new BufferGeometry();
  const pos: number[] = [];
  for (const [a, y, o] of tris) pos.push(a, y, faceOffset(s, f) + o);
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.rotateY(FACE_ANGLE[f]);
  g.computeVertexNormals();
  return g;
}

/** A thin slab between four face-local corners (a sloped board), closed: top, bottom and four edges. */
function slab(s: KioskSpec, f: FaceName, c: [number, number, number][], thick: number, up: [number, number, number]): BufferGeometry {
  const t = c.map(([a, y, o]) => [a + up[0] * thick, y + up[1] * thick, o + up[2] * thick] as [number, number, number]);
  const q = (p: [number, number, number][], i: number[]) => [p[i[0]], p[i[1]], p[i[2]], p[i[0]], p[i[2]], p[i[3]]];
  const tris: [number, number, number][] = [
    ...q(t, [0, 1, 2, 3]), ...q(c, [3, 2, 1, 0]),
    ...[0, 1, 2, 3].flatMap(i => {const j = (i + 1) % 4; return [c[i], c[j], t[j], c[i], t[j], t[i]];}),
  ];
  return fixWinding(faceSolid(s, f, tris));
}

/** Re-wind every triangle of a closed convex-ish solid so its normal points away from the solid's centroid. */
function fixWinding(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position').array as Float32Array;
  let cx = 0, cy = 0, cz = 0;
  const n = p.length / 3;
  for (let i = 0; i < p.length; i += 3) {cx += p[i]; cy += p[i + 1]; cz += p[i + 2];}
  cx /= n; cy /= n; cz /= n;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], ay = p[i + 1], az = p[i + 2];
    const ux = p[i + 3] - ax, uy = p[i + 4] - ay, uz = p[i + 5] - az, vx = p[i + 6] - ax, vy = p[i + 7] - ay, vz = p[i + 8] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (ax + p[i + 3] + p[i + 6]) / 3 - cx, my = (ay + p[i + 4] + p[i + 7]) / 3 - cy, mz = (az + p[i + 5] + p[i + 8]) / 3 - cz;
    if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) {const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t;}
  }
  g.getAttribute('position').needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------
// lettering: 5x7 pixel glyphs, each covered by a few rectangles (greedy), each rectangle a raised block (5 faces)

const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['111', '010', '010', '010', '010', '010', '111'], J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['0', '0', '0', '0', '0', '0', '1'], "'": ['1', '1', '0', '0', '0', '0', '0'], '-': ['000', '000', '000', '111', '000', '000', '000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'], ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

/** Greedy rectangle cover of a glyph bitmap: [col, row(from top), w, h] per rectangle. Covers every '1' exactly once. */
export function glyphRects(rows: string[]): [number, number, number, number][] {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const used = rows.map(r => [...r.padEnd(w, '0')].map(c => c !== '1'));
  const out: [number, number, number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (used[y][x]) continue;
    let rw = 0;
    while (x + rw < w && !used[y][x + rw]) rw++;
    let rh = 1;
    while (y + rh < h && used[y + rh].slice(x, x + rw).every(u => !u)) rh++;
    for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) used[yy][xx] = true;
    out.push([x, y, rw, rh]);
  }
  return out;
}

/** Width in pixels of a text in the 5x7 face (one pixel gap between glyphs). */
export function textPixels(text: string) {
  return [...text.toUpperCase()].reduce((s, ch) => s + (GLYPHS[ch]?.[0].length ?? 3) + 1, 0) - 1;
}

/** Raised letter blocks for `text` on a face plane at `surfaceOut` (metres along the normal from the wall plane),
 *  standing `relief` proud of it; centred at `along`, bottom at `bottom`, glyph height `height` (scaled to maxWidth). */
function letteringParts(s: KioskSpec, f: FaceName, l: KioskLettering, surfaceOut: number, relief = 0.05): BufferGeometry[] {
  if (l.outline) return [outlineLettering(s, f, l, surfaceOut + relief)];
  const text = l.text.toUpperCase();
  for (const ch of text) if (!GLYPHS[ch]) throw Error(`kiosk lettering: no glyph for "${ch}" in "${l.text}"`);
  let px = l.height / 7;
  const wPx = textPixels(text);
  if (l.maxWidth && wPx * px > l.maxWidth) px = l.maxWidth / wPx;
  const out: BufferGeometry[] = [];
  let u = (l.along ?? 0) - wPx * px / 2;
  for (const ch of text) {
    const rows = GLYPHS[ch];
    for (const [cx, cy, cw, chh] of glyphRects(rows)) {
      const a0 = u + cx * px, y1 = l.bottom + (7 - cy) * px;
      // the block starts 1 cm inside the surface so its back never shows a gap; front stands `relief` proud
      if (l.flat) out.push(faceQuad(s, f, a0 + cw * px * 0.03, a0 + cw * px * 0.97, y1 - chh * px + px * 0.03, y1 - px * 0.03, surfaceOut + relief));
      else out.push(faceBox(s, f, a0 + cw * px / 2, cw * px * 0.94, y1 - chh * px + px * 0.03, y1 - px * 0.03, surfaceOut - 0.01, surfaceOut + relief));
    }
    u += (rows[0].length + 1) * px;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// the kiosk

/** Clear spans of a face's panels between the corner posts: [centre along, width] per panel, and mullion centres. */
export function panelLayout(s: KioskSpec, f: FaceName): {panels: [number, number][]; mullions: number[]} {
  const L = faceLength(s, f), clear = L - 2 * s.post, ps = s.faces[f].panels;
  if (!ps.length) return {panels: [], mullions: []};
  const free = clear - (ps.length - 1) * s.mullion, tot = ps.reduce((a, p) => a + p.width, 0);
  if (free <= 0) throw Error(`face ${f}: mullions fill the face`);
  let u = -clear / 2;
  const panels: [number, number][] = [], mullions: number[] = [];
  ps.forEach((p, i) => {
    const w = free * p.width / tot;
    panels.push([u + w / 2, w]);
    u += w;
    if (i < ps.length - 1) {mullions.push(u + s.mullion / 2); u += s.mullion;}
  });
  return {panels, mullions};
}

export function buildKiosk(s: KioskSpec): KioskPart[] {
  const parts: KioskPart[] = [];
  const add = (role: KioskRole, g: BufferGeometry) => parts.push({role, geometry: g});
  const floor = s.trailer?.floor ?? 0;
  const W = s.width, D = s.depth, H = s.wallHeight;
  if (H <= floor + s.baseRail + s.headRail + 0.3) throw Error('wallHeight too low');
  const recess = 0.06, infill = 0.03;

  // base: plinth (glass/herring), deck + hull (flower stall), chassis + wheels + drawbar (trailer)
  // the platform's underside sits 2 cm below ground so it never shares the plinth's bottom plane
  if (s.platform) add('deck', new BoxGeometry(W + 2 * s.platform.margin, s.platform.height + 0.02, D + 2 * s.platform.margin).translate(0, (s.platform.height - 0.02) / 2, 0));
  if (s.plinth > 0) add('plinth', new BoxGeometry(W, s.plinth, D).translate(0, s.plinth / 2, 0));
  const base = Math.max(s.plinth, floor);
  if (s.trailer) {
    const t = s.trailer;
    add('chassis', new BoxGeometry(W * 0.9, 0.12, D * 0.8).translate(0, floor - 0.06, 0));
    for (const x of t.wheelsAt) for (const z of [-1, 1]) {
      const wheel = new CylinderGeometry(t.wheelRadius, t.wheelRadius, 0.18, 12).rotateX(Math.PI / 2);
      add('wheel', wheel.translate(x, t.wheelRadius, z * (D / 2 - 0.12)));
    }
    // A-frame drawbar towards -X, its two arms meeting at the hitch on a jockey wheel stand
    const hitch: [number, number, number] = [-W / 2 - t.drawbar, floor - 0.25, 0];
    for (const z of [-1, 1]) add('chassis', beam([-W / 2 + 0.05, floor - 0.08, z * D * 0.32], hitch, 0.07));
    add('chassis', new BoxGeometry(0.06, floor - 0.25, 0.06).translate(hitch[0] + 0.15, (floor - 0.25) / 2, 0));
  }
  if (s.stall) {
    const st = s.stall, o = st.hullOverhang;
    if (st.landDepth !== undefined) {
      // hull only under the water part, away from the open face, under a 14 cm deck slab: the hull's top 3 cm above the
      // slab's underside and 4 cm inside its edges (no shared or 2-3 cm planes), 7 cm below the ground so the walls' feet
      // stand clear of it; its sides batter inward 13 degrees like a barge's, so no hull face is a vertical wall plane that
      // a neighbouring stall's glass could be judged against
      const land = Math.max(0, Math.min(faceOffset(s, st.openFace) * 2 - 0.2, st.landDepth));
      const wet = faceOffset(s, st.openFace) * 2 - land, across = faceLength(s, st.openFace);
      const top = -0.07, bottom = -st.hullDepth - 0.02, batter = (top - bottom) * Math.tan(13 * Math.PI / 180);
      const a0 = -(across + 2 * o - 0.08) / 2, a1 = -a0, o0 = -land - wet - o + 0.04, o1 = -land;
      const ring = (y: number, k: number) => [[a0 + k, y, o0 + k], [a1 - k, y, o0 + k], [a1 - k, y, o1 - k], [a0 + k, y, o1 - k]];
      const T = ring(top, 0), B = ring(bottom, Math.min(batter, (a1 - a0) / 4, (o1 - o0) / 4));
      const tris: [number, number, number][] = [T[0], T[1], T[2], T[0], T[2], T[3], B[0], B[2], B[1], B[0], B[3], B[2]] as [number, number, number][];
      for (let i = 0; i < 4; i++) {const j = (i + 1) % 4; tris.push(T[i] as [number, number, number], B[i] as [number, number, number], B[j] as [number, number, number], T[i] as [number, number, number], B[j] as [number, number, number], T[j] as [number, number, number]);}
      const hull = faceSolid(s, st.openFace, tris);
      add('hull', fixWinding(hull));
      add('deck', new BoxGeometry(W + 2 * o, 0.14, D + 2 * o).translate(0, -0.03, 0));
    } else {
      add('hull', new BoxGeometry(W + 2 * o, st.hullDepth, D + 2 * o).translate(0, -st.hullDepth / 2 - 0.02, 0));
      add('deck', new BoxGeometry(W + 2 * o, 0.06, D + 2 * o).translate(0, 0.01, 0));
    }
  }

  // corner posts
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    add(s.cornerRole ?? 'frame', new BoxGeometry(s.post, H - base, s.post).translate(sx * (W / 2 - s.post / 2), (base + H) / 2, sz * (D / 2 - s.post / 2)));

  for (const f of FACES) {
    const face = s.faces[f];
    const L = faceLength(s, f), clear = L - 2 * s.post;
    const open = s.stall?.openFace === f;
    // rails across the clear length (the open stall front keeps only its head beam)
    if (!open) add('frame', faceBox(s, f, 0, clear, base, base + s.baseRail, -s.frameDepth, 0));
    add('frame', faceBox(s, f, 0, clear, H - s.headRail, H, -s.frameDepth, 0));
    if (open) continue;
    const {panels, mullions} = panelLayout(s, f);
    for (const m of mullions) add('frame', faceBox(s, f, m, s.mullion, base + s.baseRail, H - s.headRail, -s.frameDepth, 0));
    const y0 = base + s.baseRail, y1 = H - s.headRail;
    face.panels.forEach((p, i) => {
      const [c, w] = panels[i];
      const back = -recess - infill, front = -recess;
      if (p.clear && (!s.interior || (p.kind !== 'glass' && p.kind !== 'door'))) throw Error(`face ${f}: a clear panel is glass or a door, on a kiosk with an interior`);
      if (p.kind === 'solid' && p.window) solidWindow(s, f, p, c, w, y0, y1, back, front, add);
      else if (p.kind === 'glass' && p.clear) { /* open: the interior reads through */ }
      else if (p.kind === 'glass' || p.kind === 'solid') add(p.role ?? p.kind, faceBox(s, f, c, w, y0, y1, back, front));
      if (p.kind === 'solid') for (const h of p.seams ?? []) add('frame', faceBox(s, f, c, w - 0.04, h - 0.015, h + 0.015, front, front + 0.02));
      else if (p.kind === 'door') {
        if (!p.clear) add('glass', faceBox(s, f, c, w, y0, y1, back, front));
        // door stiles stand 5 cm proud of the glass, inside the frame depth
        add('door', faceBox(s, f, c, w, y0 + (y1 - y0) * 0.42, y0 + (y1 - y0) * 0.42 + 0.08, front, front + 0.05));
        add('door', faceBox(s, f, c + w * 0.36, 0.04, y0 + 0.9, y0 + 1.25, front + 0.05, front + 0.1));
      } else if (p.kind === 'board') {
        add('board', faceBox(s, f, c, w, y0, y1, back, front));
        // vertical battens every ~0.3 m, 5 cm proud of the boards
        const n = Math.max(1, Math.round(w / 0.3));
        for (let k = 1; k < n; k++) add('frame', faceBox(s, f, c - w / 2 + w * k / n, 0.035, y0, y1, front, front + 0.05));
      } else if (p.kind === 'shuttered') {
        const sill = Math.max(y0, Math.min(y1, p.sill ?? y0));
        if (sill > y0) add(p.lowerRole ?? 'board', faceBox(s, f, c, w, y0, sill, back, front));
        if (sill < y1) add('glass', faceBox(s, f, c, w, sill, y1, back, front));
        add('screen', latticeStrips(s, f, c, w, y0, y1, front + 0.05, p.lattice === 'square' ? 0.12 : 0.32, 0.025, p.lattice === 'square'));
      } else if (p.kind === 'louvre') {
        add('solid', faceBox(s, f, c, w, y0, y1, back, front));
        const from = Math.max(y0, Math.min(y1, p.louvreFrom ?? y0));
        const n = Math.floor((y1 - from) / 0.09);
        for (let k = 0; k < n; k++) add('frame', faceBox(s, f, c, w - 0.04, from + k * 0.09 + 0.02, from + k * 0.09 + 0.055, front, front + 0.05));
      } else if (p.kind === 'grille') {
        add('void', faceBox(s, f, c, w, y0, y1, -0.4, -0.37));
        const n = Math.max(2, Math.round(w / 0.11));
        for (let k = 0; k < n; k++) add('strut', faceBox(s, f, c - w / 2 + (k + 0.5) * w / n, 0.025, y0, y1, -0.05, -0.02));
      } else if (p.kind === 'hatch') {
        const h = s.hatch;
        if (!h || h.face !== f) throw Error(`hatch panel on ${f} without a matching hatch spec`);
        add('board', faceBox(s, f, c, w, y0, h.sill, back, front));
        add(h.aboveRole ?? 'board', faceBox(s, f, c, w, h.head, y1, back, front));
        // the opening: a dark interior set 0.25 m back, with reveals
        add('void', faceBox(s, f, c, w, h.sill, h.head, -0.35, -0.25));
        for (const side of [-1, 1]) add('frame', faceBox(s, f, c + side * (w / 2 - 0.02), 0.04, h.sill, h.head, -0.25, 0));
        add('counter', faceBox(s, f, c, w + 0.1, h.sill - 0.05, h.sill, -0.25, h.counterDepth));
        if (h.vitrine) add('glass', faceBox(s, f, c + (h.vitrine.along ?? 0), h.vitrine.width ?? w - 0.1, h.sill, h.sill + h.vitrine.height, -Math.min(0.2, h.vitrine.depth / 2), h.vitrine.depth / 2));
        if (h.ribs) {
          const n = Math.floor(w / h.ribs.pitch), a0 = c - (n - 1) * h.ribs.pitch / 2;
          for (let k = 0; k < n; k++) {
            const a = a0 + k * h.ribs.pitch;
            add(h.ribs.role, faceQuad(s, f, a - h.ribs.width / 2, a + h.ribs.width / 2, y0, h.sill - 0.05, front + 0.05));
          }
        }
        for (const it of h.items ?? []) add(it.role, faceBox(s, f, c + it.along, it.width, it.y0, it.y1, it.out0, it.out1));
        hatchCover(s, f, c, w, h, add);
      }
      for (const l of lines(p.lettering)) for (const g of letteringParts(s, f, {...l, along: c + (l.along ?? 0)}, front)) add(l.role ?? 'lettering', g);
      for (const d of p.decals ?? []) {
        const layer = d.layer ?? (p.clear ? 0 : 1);
        if (layer === 0 && !p.clear) throw Error(`face ${f}: a layer-0 decal needs a clear panel (it lies on the glass plane)`);
        add(d.role, decal(s, f, {...d, along: c + d.along}, front + 0.05 * layer));
      }
    });
  }
  if (s.interior) interior(s, s.interior, add);

  if (s.stall) stallFront(s, add);
  for (const sc of s.screens ?? []) screen(s, sc, add);
  for (const aw of s.awnings ?? []) awning(s, aw, add);
  for (const k of s.cassettes ?? []) add(k.role ?? 'trim', faceBox(s, k.face, k.along, k.width, k.top - k.height, k.top, 0, k.proud));
  const roofTop = s.wallHeight + (s.roof.kind === 'flat' ? s.roof.thickness : 0);
  for (const r of s.roofBoxes ?? []) add(r.role ?? 'trim', new BoxGeometry(r.width, r.height, r.depth).translate(r.along, roofTop + r.height / 2, -r.across));
  roof(s, add);
  for (const sign of s.signs ?? []) {
    const f = sign.face;
    if (sign.proud < 0.05) throw Error('sign boards stand at least 5 cm proud');
    const top = sign.bottom + sign.height;
    if (sign.mount === 'ridge') {
      const mid = -faceOffset(s, f), opp: FaceName = ({front: 'back', back: 'front', left: 'right', right: 'left'} as const)[f];
      add('sign', faceBox(s, f, sign.along, sign.width, sign.bottom, top, mid - 0.03, mid + 0.03));
      for (const l of lines(sign.lettering)) {
        for (const g of letteringParts(s, f, {...l, along: sign.along + (l.along ?? 0)}, mid + 0.03)) add(l.role ?? 'lettering', g);
        // the back of the board, read from the opposite side: along mirrors, the surface is the other side of the board
        for (const g of letteringParts(s, opp, {...l, along: -(sign.along + (l.along ?? 0))}, -faceOffset(s, opp) + 0.03)) add(l.role ?? 'lettering', g);
      }
      if (sign.finials?.shape === 'fish') for (const side of [-1, 1]) {
        const fi = sign.finials;
        for (const [role, g] of fishFinial(fi)) {
          g.rotateZ(-side * fi.leanDeg * Math.PI / 180);
          g.translate(sign.along + side * (sign.width / 2 + fi.width * 0.35), sign.bottom, faceOffset(s, f) + mid);
          g.rotateY(FACE_ANGLE[f]);
          add(role, g);
        }
      } else if (sign.finials) for (const side of [-1, 1]) {
        const fi = sign.finials, g = new BufferGeometry();
        const P: [number, number, number][] = [[0, 0, 0.03], [fi.width / 2, fi.height / 2, 0.03], [0, fi.height, 0.03], [-fi.width / 2, fi.height / 2, 0.03]];
        const Q = P.map(([x, y]) => [x, y, -0.03] as [number, number, number]);
        const tri: number[] = [];
        const push = (...v: [number, number, number][]) => {for (const p of v) tri.push(...p);};
        push(P[0], P[1], P[2], P[0], P[2], P[3], Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]);
        for (let i = 0; i < 4; i++) {const j = (i + 1) % 4; push(P[i], Q[i], Q[j], P[i], Q[j], P[j]);}
        g.setAttribute('position', new Float32BufferAttribute(tri, 3));
        fixWinding(g);
        g.rotateZ(-side * fi.leanDeg * Math.PI / 180);
        g.translate(sign.along + side * (sign.width / 2 + fi.width * 0.35), sign.bottom, faceOffset(s, f) + mid);
        g.rotateY(FACE_ANGLE[f]);
        add(fi.role, g);
      }
      continue;
    }
    const front = sign.mount === 'roof' ? overhangOf(s) : sign.proud;
    add(sign.role ?? 'sign', faceBox(s, f, sign.along, sign.width, sign.bottom, top, front - 0.04, front));
    for (const l of lines(sign.lettering)) for (const g of letteringParts(s, f, {...l, along: sign.along + (l.along ?? 0)}, front)) add(l.role ?? 'lettering', g);
    for (const d of sign.decals ?? []) add(d.role, decal(s, f, {...d, along: sign.along + d.along}, front + 0.05 * (1 + (d.layer ?? 0))));
  }
  return parts;
}

/** A closed solid panel with a glazed light: closed infill below the sill and above the head (and beside the light),
 *  glass in the light, a frame ring proud of the infill, and an optional roller-shutter box above the head. */
function solidWindow(s: KioskSpec, f: FaceName, p: KioskPanel, c: number, w: number, y0: number, y1: number, back: number, front: number,
  add: (r: KioskRole, g: BufferGeometry) => void) {
  const win = p.window!, role = p.role ?? 'solid', inset = win.inset ?? 0.08;
  const sill = Math.max(y0 + 0.05, Math.min(win.sill, y1 - 0.1)), head = Math.max(sill + 0.1, Math.min(win.head, y1 - 0.02));
  const gw = w - 2 * inset;
  if (gw <= 0.1) throw Error('window inset leaves no glass');
  add(role, faceBox(s, f, c, w, y0, sill, back, front));
  add(role, faceBox(s, f, c, w, head, y1, back, front));
  for (const side of [-1, 1]) add(role, faceBox(s, f, c + side * (w - inset) / 2, inset, sill, head, back, front));
  if (win.reveal === undefined) add('glass', faceBox(s, f, c, gw, sill, head, back - 0.02, front - 0.02));
  else {
    const gFront = front - win.reveal, gBack = gFront - (front - back);
    if (gFront > back) throw Error('window reveal shallower than the infill: the glass would stand inside it');
    add('glass', faceBox(s, f, c, gw, sill, head, gBack, gFront));
    // the lining: four quads facing into the light, from the infill's back to the glass front (the infill's own sides line
    // the light from its face to its back)
    const a0 = c - gw / 2, a1 = c + gw / 2;
    add(role, faceSolid(s, f, liningQuads([[a0, sill], [a1, sill], [a1, head], [a0, head]], back, gFront)));
  }
  const fw = 0.05;
  add('frame', faceBox(s, f, c, gw + 2 * fw, sill - fw, sill, front, front + 0.03));
  add('frame', faceBox(s, f, c, gw + 2 * fw, head, head + fw, front, front + 0.03));
  for (const side of [-1, 1]) add('frame', faceBox(s, f, c + side * (gw + fw) / 2, fw, sill, head, front, front + 0.03));
  if (win.box) add('trim', faceBox(s, f, c, gw + 2 * fw, head + fw, Math.min(y1, head + fw + win.box), front, front + 0.08));
}

/** Quads lining a counter-clockwise (along, y) outline from depth o0 back to o1, each facing into the outline. */
export function liningQuads(outline: Pt[], o0: number, o1: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < outline.length; k++) {
    const [a, y] = outline[k], [a2, y2] = outline[(k + 1) % outline.length];
    // inward normal (-dy, da); the triangle (p, q, r) faces where (q - p) x (r - p) points
    const P: [number, number, number] = [a, y, o0], Q: [number, number, number] = [a2, y2, o0], R: [number, number, number] = [a2, y2, o1], S: [number, number, number] = [a, y, o1];
    const u = [Q[0] - P[0], Q[1] - P[1], 0], v = [R[0] - P[0], R[1] - P[1], R[2] - P[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2]];
    const inward = n[0] * -(y2 - y) + n[1] * (a2 - a) > 0;
    out.push(...(inward ? [P, Q, R, P, R, S] : [P, R, Q, P, S, R]));
  }
  return out;
}

/** A flat convex vinyl shape facing out of face `f` at `out` metres off the wall plane (a triangle fan). */
function decal(s: KioskSpec, f: FaceName, d: KioskDecal, out: number): BufferGeometry {
  if (d.shape === 'outline') return outlineDecal(s, f, d, out);
  const cx = d.along, cy = d.bottom + d.height / 2, a = (d.angleDeg ?? 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const ring: Pt[] = d.shape === 'ellipse'
    ? Array.from({length: 16}, (_, k) => [Math.cos(2 * Math.PI * k / 16) * d.width / 2, Math.sin(2 * Math.PI * k / 16) * d.height / 2] as Pt)
    : d.shape === 'star'
      ? Array.from({length: 10}, (_, k) => {const r = k % 2 ? 0.45 : 1, t = Math.PI / 2 + Math.PI * k / 5; return [Math.cos(t) * r * d.width / 2, Math.sin(t) * r * d.height / 2] as Pt;})
      : [[-d.width / 2, -d.height / 2], [d.width / 2, -d.height / 2], [d.width / 2, d.height / 2], [-d.width / 2, d.height / 2]];
  const pts = ring.map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca] as Pt);
  const tris: [number, number, number][] = [];
  // a star is concave: fan it from its centre (one triangle per edge); convex shapes fan from their first corner
  if (d.shape === 'star') for (let k = 0; k < pts.length; k++) tris.push([cx, cy, out], [...pts[k], out], [...pts[(k + 1) % pts.length], out]);
  else for (let k = 1; k + 1 < pts.length; k++) tris.push([...pts[0], out], [...pts[k], out], [...pts[k + 1], out]);
  return faceSolid(s, f, tris);
}

/** A flat painted shape with a free outline and holes, facing out of face `f`. */
function outlineDecal(s: KioskSpec, f: FaceName, d: KioskDecal, out: number): BufferGeometry {
  if (!d.points || d.points.length < 3) throw Error(`face ${f}: an outline decal needs at least 3 points`);
  const a = (d.angleDeg ?? 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cy = d.bottom + d.height / 2;
  const at = ([u, v]: [number, number]) => { const x = (u - 0.5) * d.width, y = (v - 0.5) * d.height; return new Vector2(d.along + x * ca - y * sa, cy + x * sa + y * ca); };
  const shape = new Shape(d.points.map(at));
  for (const h of d.holes ?? []) shape.holes.push(new Path(h.map(at)));
  const p = new ShapeGeometry(shape).toNonIndexed().getAttribute('position').array as Float32Array, tris: [number, number, number][] = [];
  for (let i = 0; i < p.length; i += 3) tris.push([p[i], p[i + 1], out]);
  return faceSolid(s, f, tris);
}

/** Flat font-outline lettering facing out of face `f` at `out`: one triangulated shape set (holes kept). */
function outlineLettering(s: KioskSpec, f: FaceName, l: KioskLettering, out: number): BufferGeometry {
  const path = new ShapePath();
  for (const c of l.outline!.commands) {
    if (c.type === 'M') path.moveTo(c.x!, -c.y!);
    else if (c.type === 'L') path.lineTo(c.x!, -c.y!);
    else if (c.type === 'Q') path.quadraticCurveTo(c.x1!, -c.y1!, c.x!, -c.y!);
    else if (c.type === 'C') path.bezierCurveTo(c.x1!, -c.y1!, c.x2!, -c.y2!, c.x!, -c.y!);
    else if (c.type === 'Z') path.currentPath?.closePath();
  }
  const shapes = path.toShapes();
  if (!shapes.length) throw Error(`kiosk lettering: empty outline for "${l.text}"`);
  const g = new ShapeGeometry(shapes, 3).toNonIndexed();
  g.computeBoundingBox();
  const bb = g.boundingBox!, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const sx = l.stretch ?? 1, k = Math.min(l.height / h, l.maxWidth ? l.maxWidth / (w * sx) : Infinity), cx = (bb.min.x + bb.max.x) / 2;
  const p = g.getAttribute('position').array as Float32Array, tris: [number, number, number][] = [];
  for (let i = 0; i < p.length; i += 9) {
    const t = [0, 3, 6].map(j => [(l.along ?? 0) + (p[i + j] - cx) * k * sx, l.bottom + (p[i + j + 1] - bb.min.y) * k, out] as [number, number, number]);
    // drop slivers the triangulator leaves on collinear outline points (zero area after scaling)
    // (and those that collapse on the exporter's 1 mm grid)
    const m = t.map(([a, y]) => [Math.round(a * 1000), Math.round(y * 1000)]);
    if (Math.abs((m[1][0] - m[0][0]) * (m[2][1] - m[0][1]) - (m[1][1] - m[0][1]) * (m[2][0] - m[0][0])) < 1) continue;
    tris.push(...t);
  }
  return faceSolid(s, f, tris);
}

/** One flat quad facing INTO the room from face `f` (a lining, seen through the glass of the other faces). */
function faceQuadIn(s: KioskSpec, f: FaceName, a0: number, a1: number, y0: number, y1: number, out: number): BufferGeometry {
  return faceSolid(s, f, [[a0, y0, out], [a1, y1, out], [a1, y0, out], [a0, y0, out], [a0, y1, out], [a1, y1, out]]);
}

/** The room behind clear glass: floor, ceiling, a lining inside every face span not taken by clear glass, fittings. */
function interior(s: KioskSpec, it: KioskInterior, add: (r: KioskRole, g: BufferGeometry) => void) {
  const base = Math.max(s.plinth, s.trailer?.floor ?? 0), H = s.wallHeight;
  // the room's walls stand 10 cm inside the frame's inner plane (clear of the same-facing inner side of the closed infill,
  // which is 1 cm inside it); floor 10 cm over the plinth, ceiling 10 cm under the roof slab (clear of their 2-8 cm band)
  const inset = s.frameDepth + 0.1, x = s.width / 2 - inset, z = s.depth / 2 - inset, yf = base + 0.1, yc = H - 0.1;
  const plan = (y: number, up: boolean) => {
    const g = new BufferGeometry(), P = [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
    g.setAttribute('position', new Float32BufferAttribute((up ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).flatMap(i => P[i]), 3));
    g.computeVertexNormals();
    return g;
  };
  add(it.floor, plan(yf, true));
  add(it.ceiling, plan(yc, false));
  for (const f of FACES) {
    const ps = s.faces[f].panels, half = (f === 'front' || f === 'back' ? x : z);
    if (!ps.length || s.stall?.openFace === f) continue;
    const {panels} = panelLayout(s, f);
    // runs of panels that are not clear glass, widened over the mullions between them and out to the room's corners
    let run: [number, number] | null = null;
    const flush = () => { if (run) add(it.lining, faceQuadIn(s, f, Math.max(-half, run[0]), Math.min(half, run[1]), yf, yc, -inset)); run = null; };
    ps.forEach((p, i) => {
      const [c, w] = panels[i], a0 = i === 0 ? -half : c - w / 2 - s.mullion / 2, a1 = i === ps.length - 1 ? half : c + w / 2 + s.mullion / 2;
      if (p.clear) { flush(); return; }
      run = run ? [run[0], a1] : [a0, a1];
    });
    flush();
  }
  for (const ft of it.fittings ?? []) {
    const o1 = -s.frameDepth - (ft.off ?? 0.1);
    add(ft.role, faceBox(s, ft.face, ft.along, ft.width, ft.y0, ft.y1, o1 - ft.depth, o1));
  }
}

/** The outline of a leaping fish in a `w` x `h` box (foot centre at the origin, head up): forked tail at the foot. */
export function fishOutline(w: number, h: number): Pt[] {
  return ([[0, 1], [0.3, 0.84], [0.5, 0.6], [0.36, 0.36], [0.1, 0.22], [0.46, 0], [0, 0.1], [-0.46, 0], [-0.1, 0.22],
    [-0.36, 0.36], [-0.5, 0.6], [-0.3, 0.84]] as Pt[]).map(([x, y]) => [x * w, y * h]);
}

/** A fish finial: the outline extruded 6 cm about z = 0, plus an eye disc each side when `eyeRole` is set. */
function fishFinial(fi: NonNullable<KioskSign['finials']>): [KioskRole, BufferGeometry][] {
  let ring = fishOutline(fi.width, fi.height);
  if (ShapeUtils.isClockWise(ring.map(([x, y]) => new Vector2(x, y)))) ring = ring.slice().reverse();
  const t = 0.03, tri: number[] = [];
  const P = ring.map(([x, y]) => [x, y, t] as [number, number, number]), Q = ring.map(([x, y]) => [x, y, -t] as [number, number, number]);
  const push = (...v: [number, number, number][]) => {for (const p of v) tri.push(...p);};
  for (const [a, b, d] of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) {
    const ccw = (ring[b][0] - ring[a][0]) * (ring[d][1] - ring[a][1]) - (ring[b][1] - ring[a][1]) * (ring[d][0] - ring[a][0]) > 0;
    if (ccw) push(P[a], P[b], P[d], Q[a], Q[d], Q[b]); else push(P[a], P[d], P[b], Q[a], Q[b], Q[d]);
  }
  for (let i = 0; i < ring.length; i++) {const j = (i + 1) % ring.length; push(P[i], Q[i], Q[j], P[i], Q[j], P[j]);}
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  const out: [KioskRole, BufferGeometry][] = [[fi.role, g]];
  if (fi.eyeRole) {
    const r = Math.min(fi.width, fi.height) * 0.08;
    out.push([fi.eyeRole, new CylinderGeometry(r, r, 2 * t + 0.02, 8).rotateX(Math.PI / 2).translate(0.12 * fi.width, 0.74 * fi.height, 0)]);
  }
  return out;
}

const lines = (l?: KioskLettering | KioskLettering[]) => l === undefined ? [] : Array.isArray(l) ? l : [l];

function overhangOf(s: KioskSpec) { return s.roof.overhang + 0.05; }

function hatchCover(s: KioskSpec, f: FaceName, c: number, w: number, h: KioskHatch, add: (r: KioskRole, g: BufferGeometry) => void) {
  if (h.cover === 'flap') {
    // the hatch door, hinged at the head, swung up and out; two struts from the wall to its outer edge
    const a = (h.flapAngleDeg ?? 75) * Math.PI / 180, len = h.head - h.sill;
    const tipY = h.head - Math.cos(a) * len, tipO = 0.06 + Math.sin(a) * len;
    const corners: [number, number, number][] = [[c - w / 2, h.head, 0.06], [c + w / 2, h.head, 0.06], [c + w / 2, tipY, tipO], [c - w / 2, tipY, tipO]];
    add('flap', slab(s, f, corners, 0.04, [0, Math.sin(a), -Math.cos(a)]));
    for (const side of [-1, 1]) {
      const g = faceStrut(s, f, [c + side * (w / 2 - 0.08), h.head - 0.45, 0.02], [c + side * (w / 2 - 0.08), tipY - 0.01, tipO - 0.06], 0.03);
      add('strut', g);
    }
  } else if (h.cover === 'awning') {
    awning(s, {face: f, along: c, width: w + 0.1, top: h.head + 0.15, depth: h.awningDepth ?? 0.8, drop: h.awningDrop ?? 0.35, valance: h.valance ?? 0.18, stripes: h.stripes}, add);
  }
}

/** A sloped canvas awning on a face: from the wall at `top` out `depth` metres falling `drop`, with a valance; striped
 *  across its width in `stripes` bands alternating awning / awningStripe. */
export interface KioskAwning { face: FaceName; along: number; width: number; top: number; depth: number; drop: number; valance: number; stripes?: number }
function awning(s: KioskSpec, a: KioskAwning, add: (r: KioskRole, g: BufferGeometry) => void) {
  const n = Math.max(1, a.stripes ?? 1), f = a.face;
  for (let k = 0; k < n; k++) {
    const a0 = a.along - a.width / 2 + a.width * k / n, a1 = a.along - a.width / 2 + a.width * (k + 1) / n;
    const role: KioskRole = k % 2 ? 'awningStripe' : 'awning';
    add(role, slab(s, f, [[a0, a.top, 0.06], [a1, a.top, 0.06], [a1, a.top - a.drop, 0.06 + a.depth], [a0, a.top - a.drop, 0.06 + a.depth]], 0.02, [0, 1, 0]));
    if (a.valance > 0) add(role, faceBox(s, f, (a0 + a1) / 2, a1 - a0, a.top - a.drop - a.valance, a.top - a.drop + 0.01, a.depth + 0.04, a.depth + 0.08));
  }
  // the roller box on the wall the canvas comes out of
  add('trim', faceBox(s, f, a.along, a.width + 0.04, a.top - 0.06, a.top + 0.1, 0, 0.14));
}

function stallFront(s: KioskSpec, add: (r: KioskRole, g: BufferGeometry) => void) {
  const st = s.stall!, f = st.openFace, L = faceLength(s, f), clear = L - 2 * s.post;
  // tiered display benches rising away from the open front, each carrying blooms in four colours
  const blooms: KioskRole[] = ['bloomA', 'bloomB', 'bloomC', 'bloomD'];
  for (let t = 0; t < st.tiers; t++) {
    const o1 = -0.15 - t * st.tierDepth, o0 = o1 - st.tierDepth, y = 0.45 + t * st.tierRise;
    add('display', faceBox(s, f, 0, clear - 0.1, 0.04, y, o0, o1));
    const n = Math.max(2, Math.round(clear / (st.bloomPitch ?? 0.55)));
    for (let k = 0; k < n; k++) {
      const a = -clear / 2 + (k + 0.5) * clear / n;
      add(blooms[(k + t) % 4], faceBox(s, f, a, clear / n * 0.8, y, y + 0.22, o0 + 0.06, o1 - 0.06));
    }
  }
  // buckets on the deck in front of the stall, under the fascia
  const n = Math.max(2, Math.round(clear / (st.bucketPitch ?? 0.7)));
  for (let k = 0; k < n; k++) {
    const a = -clear / 2 + (k + 0.5) * clear / n;
    add('display', faceBox(s, f, a, 0.32, 0.04, 0.34, 0.05, 0.37));
    add(blooms[(k + 2) % 4], faceBox(s, f, a, 0.4, 0.34, 0.62, 0.01, 0.41));
  }
  const fr = st.front;
  if (!fr) return;
  const H = s.wallHeight, r = fr.tube ?? 0;
  // the roller tube of the retracted awning, along the head of the open front, in front of the head rail
  if (r > 0) {
    const tube = new CylinderGeometry(r, r, L - 0.04, 10).rotateZ(Math.PI / 2);
    tube.translate(0, H - s.headRail / 2, faceOffset(s, f) + r + 0.06);
    add('trim', tube.rotateY(FACE_ANGLE[f]));
  }
  // printed fascia band under the head rail, set 2 cm out from the wall plane (behind the tube)
  const fasciaBottom = fr.fascia ? H - s.headRail - fr.fascia.height : H - s.headRail;
  if (fr.fascia && fr.fascia.roles.length) {
    const m = fr.fascia.roles.length, w = clear / m;
    fr.fascia.roles.forEach((role, k) => add(role, faceBox(s, f, -clear / 2 + (k + 0.5) * w, w - 0.02, fasciaBottom, H - s.headRail, 0.01, 0.03)));
  }
  // steel posts across the open front (the corner posts are the outer two)
  const posts = Math.max(2, fr.posts ?? 2);
  for (let k = 1; k < posts - 1; k++) add('frame', faceBox(s, f, -L / 2 + s.post / 2 + k * (L - s.post) / (posts - 1), s.post * 0.8, 0.04, fasciaBottom, -s.post * 0.8, 0));
}

/** Diamond lattice as flat strips (two triangles each) in a plane `out` metres off the wall, clipped to the panel. */
function latticeStrips(s: KioskSpec, f: FaceName, c: number, w: number, y0: number, y1: number, out: number, pitch = 0.32, bar = 0.025, square = false): BufferGeometry {
  // keep the strips' edges inside the panel: inset by the bar width
  w -= 2 * bar; y0 += bar; y1 -= bar;
  const pos: number[] = [], h = y1 - y0;
  const seg = (a0: number, b0: number, a1: number, b1: number) => {
    // a strip from (a0,b0) to (a1,b1) in (along, y), `bar` wide across its direction
    const dx = a1 - a0, dy = b1 - b0, l = Math.hypot(dx, dy), nx = -dy / l * bar / 2, ny = dx / l * bar / 2;
    const P = [[a0 + nx, b0 + ny], [a1 + nx, b1 + ny], [a1 - nx, b1 - ny], [a0 - nx, b0 - ny]];
    for (const i of [0, 2, 1, 0, 3, 2]) pos.push(P[i][0], P[i][1], faceOffset(s, f) + out);
  };
  // lines along +45 and -45 degrees through the panel rectangle, clipped (Liang-Barsky on the box)
  const clip = (px: number, py: number, dx: number, dy: number) => {
    let t0 = -Infinity, t1 = Infinity;
    for (const [p, q] of [[-dx, px - (c - w / 2)], [dx, (c + w / 2) - px], [-dy, py - y0], [dy, y1 - py]]) {
      if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    }
    return t1 - t0 > 0.05 ? [px + dx * t0, py + dy * t0, px + dx * t1, py + dy * t1] : null;
  };
  if (square) {
    // a square grid: verticals and horizontals; the crossings overlap in one plane (same material, no fight between colours)
    for (let a = c - w / 2 + pitch / 2; a < c + w / 2; a += pitch) seg(a, y0, a, y1);
    for (let y = y0 + pitch / 2; y < y1; y += pitch) seg(c - w / 2, y, c + w / 2, y);
  } else for (const dir of [1, -1]) for (let k = -Math.ceil((w + h) / pitch); k <= Math.ceil((w + h) / pitch); k++) {
    const r = clip(c + k * pitch, y0, dir, 1);
    if (r) seg(r[0], r[1], r[2], r[3]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.rotateY(FACE_ANGLE[f]);
  g.computeVertexNormals();
  return g;
}

function screen(s: KioskSpec, sc: NonNullable<KioskSpec['screens']>[number], add: (r: KioskRole, g: BufferGeometry) => void) {
  const t = 0.05, bar = 0.06, f = sc.face, parts: [KioskRole, BufferGeometry][] = [];
  // authored about the screen's own centre on the face, then turned and moved out
  const at = (g: BufferGeometry) => g;
  parts.push(['screen', at(new BoxGeometry(sc.width, sc.solidHeight, t).translate(0, sc.solidHeight / 2, 0))]);
  parts.push(['screen', new BoxGeometry(bar, sc.height - sc.solidHeight, t).translate(-sc.width / 2 + bar / 2, (sc.height + sc.solidHeight) / 2, 0)]);
  parts.push(['screen', new BoxGeometry(bar, sc.height - sc.solidHeight, t).translate(sc.width / 2 - bar / 2, (sc.height + sc.solidHeight) / 2, 0)]);
  parts.push(['screen', new BoxGeometry(sc.width, bar, t).translate(0, sc.height - bar / 2, 0)]);
  parts.push(['glass', new BoxGeometry(sc.width - 2 * bar, sc.height - sc.solidHeight - bar, 0.012).translate(0, (sc.height - bar + sc.solidHeight) / 2, 0)]);
  for (const [role, g] of parts) {
    g.rotateY(-(sc.angleDeg ?? 0) * Math.PI / 180);
    g.translate(sc.along, 0, faceOffset(s, f) + sc.out);
    g.rotateY(FACE_ANGLE[f]);
    add(role, g);
  }
}

function faceStrut(s: KioskSpec, f: FaceName, a: [number, number, number], b: [number, number, number], r: number) {
  const g = beam(a, b, r);
  g.translate(0, 0, faceOffset(s, f));
  g.rotateY(FACE_ANGLE[f]);
  return g;
}

/** A square bar between two points (kiosk-local, or face-local before the face transform). */
function beam(a: [number, number, number], b: [number, number, number], r: number): BufferGeometry {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
  const g = new BoxGeometry(r, l, r);
  const m = new Matrix4();
  const dir = [dx / l, dy / l, dz / l];
  // rotate +Y onto dir
  const ax = [dir[2], 0, -dir[0]], al = Math.hypot(ax[0], ax[2]), ang = Math.acos(Math.max(-1, Math.min(1, dir[1])));
  if (al > 1e-9) m.makeRotationAxis(new Vector3(ax[0] / al, 0, ax[2] / al), ang);
  else if (dir[1] < 0) m.makeRotationX(Math.PI);
  g.applyMatrix4(m);
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

function roof(s: KioskSpec, add: (r: KioskRole, g: BufferGeometry) => void) {
  const r = s.roof, W = s.width, D = s.depth, H = s.wallHeight;
  if (r.kind === 'flat') {
    add('fascia', new BoxGeometry(W + 2 * r.overhang, r.thickness, D + 2 * r.overhang).translate(0, H + r.thickness / 2, 0));
    if (r.band) {
      const w2 = W / 2 + r.overhang, d2 = D / 2 + r.overhang, y0 = H + r.band.bottom, y1 = y0 + r.band.height;
      for (const sz of [-1, 1]) add('trim', new BoxGeometry(2 * w2 + 0.1, y1 - y0, 0.05).translate(0, (y0 + y1) / 2, sz * (d2 + 0.025)));
      for (const sx of [-1, 1]) add('trim', new BoxGeometry(0.05, y1 - y0, 2 * d2).translate(sx * (w2 + 0.025), (y0 + y1) / 2, 0));
    }
    const top = H + r.thickness;
    if (r.green) {
      const gw = W + 2 * r.overhang - 2 * r.green.inset, gd = D + 2 * r.overhang - 2 * r.green.inset;
      add('green', new BoxGeometry(gw, r.green.height, gd).translate(0, top + r.green.height / 2, 0));
      // tufts of taller grass: low pyramids scattered on a fixed lattice (deterministic)
      const n = r.green.tufts ?? 0;
      for (let k = 0; k < n; k++) {
        const fx = ((k * 0.618034) % 1) - 0.5, fz = ((k * 0.381966 + 0.27) % 1) - 0.5, h = 0.16 + 0.18 * ((k * 0.7548777) % 1);
        const tuft = new CylinderGeometry(0.06, 0.34, h, 6).translate(fx * (gw - 0.6), top + r.green.height + h / 2, fz * (gd - 0.6));
        add('foliage', tuft);
      }
    }
    if (r.flue) add('pole', new CylinderGeometry(r.flue.radius, r.flue.radius, r.flue.height, 8).translate(r.flue.along, top + r.flue.height / 2, -r.flue.across));
    if (r.upstand) add('roof', new BoxGeometry(W + 2 * r.overhang - 2 * r.upstand.inset, r.upstand.height, D + 2 * r.overhang - 2 * r.upstand.inset).translate(0, H + r.thickness + r.upstand.height / 2, 0));
    return;
  }
  if (r.kind === 'barrel') {
    const n = r.segments ?? 6, w2 = W / 2 + r.overhang, d2 = D / 2 + r.overhang, t = 0.05;
    // a low arch across the depth (trailer roofs curve side to side), extruded along the width
    const prof = (k: number): [number, number] => {const a = Math.PI * k / n; return [-Math.cos(a) * d2, H + Math.sin(a) * r.rise];};
    const tris: number[] = [];
    const quad = (p: number[][]) => {for (const i of [0, 1, 2, 0, 2, 3]) tris.push(...p[i]);};
    for (let k = 0; k < n; k++) {
      const [z0, y0] = prof(k), [z1, y1] = prof(k + 1);
      quad([[-w2, y0 + t, z0], [-w2, y1 + t, z1], [w2, y1 + t, z1], [w2, y0 + t, z0]]); // top (re-wound below)
      for (const x of [-w2, w2]) {
        // end caps: the arch segment and the wedge down to the eave line
        quad([[x, y0, z0], [x, y1, z1], [x, y1 + t, z1], [x, y0 + t, z0]]);
        for (const i of [0, 1, 2]) tris.push(...[[x, H, 0], [x, y0, z0], [x, y1, z1]][i]);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(tris, 3));
    add('roof', windOutward(g, [0, H - 0.5, 0]));
    // the ceiling the arch springs from
    add('fascia', new BoxGeometry(W + 2 * r.overhang, 0.06, D + 2 * r.overhang).translate(0, H - 0.03 + 0.001, 0));
    return;
  }
  if (r.kind === 'greenhouse') { greenhouseRoof(s, r, add); return; }
  // gable / hip with eaves; ridge along the width (gable ends left/right) or the depth (gable ends front/back)
  const along = r.ridge === 'width', a = (along ? W : D) / 2 + r.overhang, b = (along ? D : W) / 2 + r.overhang;
  const y0 = H + r.eaveThickness, y1 = y0 + r.rise;
  const ridgeHalf = r.kind === 'hip' ? Math.max(0, a - b) : a;
  const P = (x: number, y: number, z: number) => along ? [x, y, z] : [z, y, x];
  const v = {
    e00: P(-a, y0, -b), e10: P(a, y0, -b), e11: P(a, y0, b), e01: P(-a, y0, b),
    r0: P(-ridgeHalf, y1, 0), r1: P(ridgeHalf, y1, 0),
  };
  const tri: number[][] = [
    v.e01, v.e11, v.r1, v.e01, v.r1, v.r0, // slope towards +b
    v.e10, v.e00, v.r0, v.e10, v.r0, v.r1, // slope towards -b
    v.e00, v.e01, v.r0, v.e11, v.e10, v.r1, // ends (hip triangles or gable triangles)
    v.e00, v.e10, v.e11, v.e00, v.e11, v.e01, // soffit (faces down)
  ];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(tri.flat(), 3));
  add('roof', windOutward(g, [0, (y0 + y1) / 2 - 0.01, 0]));
  // eave board: a thin closed slab under the roof edge all round
  add('fascia', new BoxGeometry(along ? 2 * a : 2 * b, r.eaveThickness, along ? 2 * b : 2 * a).translate(0, H + r.eaveThickness / 2, 0));
}

/** Glass gables side by side across the width, ridges front to back (see the `greenhouse` roof kind). */
function greenhouseRoof(s: KioskSpec, r: Extract<KioskRoof, {kind: 'greenhouse'}>, add: (r: KioskRole, g: BufferGeometry) => void) {
  const W = s.width, D = s.depth, H = s.wallHeight, n = Math.max(1, Math.round(r.bays)), bw = W / n, half = bw / 2;
  const z0 = -D / 2 - r.overhang, z1 = D / 2 + r.overhang, len = z1 - z0;
  const slope = Math.hypot(half, r.rise), ang = Math.atan2(r.rise, half);
  const bars = Math.max(1, Math.round(len / Math.max(0.3, r.barPitch)));
  for (let k = 0; k < n; k++) {
    const xa = -W / 2 + k * bw, xm = xa + half;
    for (const side of [-1, 1]) {
      // one slope: a single glass sheet on the eave-to-ridge line, facing up (the exporter draws it double-sided). A sheet,
      // not a slab: a slab's end faces would stand in the gable plane as a thin raking band the gable glass sits outside of
      const cx = xm + side * half / 2, cy = H + r.rise / 2, turn = -side * ang;
      const sheet = new BufferGeometry();
      const S = [[-slope / 2, 0, z0], [-slope / 2, 0, z1], [slope / 2, 0, z1], [slope / 2, 0, z0]];
      sheet.setAttribute('position', new Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => S[i]), 3));
      sheet.rotateZ(turn).translate(cx, cy, 0);
      sheet.computeVertexNormals();
      add('roofGlass', sheet);
      // glazing bars: flat strips 3.5 cm above the glass (clear of the 3 cm z-fight band), running down the slope
      const pos: number[] = [], y = 0.035, w = 0.025;
      for (let j = 1; j < bars; j++) {
        const z = z0 + j * len / bars;
        const P = [[-slope / 2, y, z - w], [-slope / 2, y, z + w], [slope / 2, y, z + w], [slope / 2, y, z - w]];
        for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...P[i]);
      }
      if (pos.length) {
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(pos, 3));
        g.rotateZ(turn).translate(cx, cy, 0);
        g.computeVertexNormals();
        add('roofFrame', g);
      }
    }
    // ridge cap and valley gutters come in two lengths butted 2 cm apart at mid-depth (no member longer than ~7.5 m)
    for (const h of [-1, 1]) add('roofFrame', new BoxGeometry(0.07, 0.07, len / 2 - 0.01).translate(xm, H + r.rise, h * (len / 4 + 0.005)));
    // the gable triangles, 2 cm inside each end of the slopes
    for (const [z, role, bars] of [[z1 - 0.04, r.frontEnd ?? 'roofGlass', r.endBars?.front], [z0 + 0.04, r.backEnd ?? 'roofGlass', r.endBars?.back]] as [number, KioskRole, boolean | undefined][]) {
      // a closed triangular prism 4 cm thick, its base 1 cm above the wall head (no shared plane with the head rail); a
      // glazed gable stands on a 7 cm sill beam instead, so the glass starts above the wall it crowns
      const glazed = role === 'roofGlass' || role === 'glass', foot = H + (glazed ? 0.08 : 0.01), out = z > 0 ? 0.07 : -0.07;
      const tri = new BufferGeometry(), e = 0.02;
      const A = [xa + 0.02, foot], B = [xa + bw - 0.02, foot], C = [xm, H + r.rise - 0.02];
      const q: number[] = [...A, z + e, ...B, z + e, ...C, z + e, ...A, z - e, ...C, z - e, ...B, z - e];
      for (const [a, b] of [[A, B], [B, C], [C, A]]) q.push(a[0], a[1], z - e, b[0], b[1], z - e, b[0], b[1], z + e, a[0], a[1], z - e, b[0], b[1], z + e, a[0], a[1], z + e);
      tri.setAttribute('position', new Float32BufferAttribute(q, 3));
      add(role, windOutward(tri, [xm, (2 * foot + H + r.rise) / 3, z]));
      if (!(bars ?? glazed)) continue;
      // the sill beam, a mullion up the middle and bars just inside the raking edges, 5 cm proud of the triangle; all clear of the wall head by 5 mm, so roof structure shares no plane with the wall frame
      add('roofFrame', new BoxGeometry(bw - 0.04, 0.07, 0.05).translate(xm, H + 0.04, z + out));
      add('roofFrame', new BoxGeometry(0.05, r.rise - 0.1, 0.05).translate(xm, foot + (r.rise - 0.1) / 2, z + out));
      const k = (foot - H) / r.rise, L = Math.hypot(half, r.rise), ix = r.rise / L * 0.03, iy = half / L * 0.03;
      for (const side of [-1, 1]) add('roofFrame', beam([xm + side * (half * (1 - k) - ix), foot - iy, z + out], [xm - side * ix, H + r.rise - iy, z + out], 0.05));
    }
  }
  // valley gutters between the bays and along the two outer eaves
  for (let k = 0; k <= n; k++) {
    const x = Math.max(-W / 2 + 0.06, Math.min(W / 2 - 0.06, -W / 2 + k * bw));
    for (const h of [-1, 1]) add('roofFrame', new BoxGeometry(0.12, 0.08, len / 2 + 0.01).translate(x, H + 0.045, h * (len / 4 + 0.015)));
  }
}

function windOutward(g: BufferGeometry, c: [number, number, number]) {
  const p = g.getAttribute('position').array as Float32Array;
  for (let i = 0; i < p.length; i += 9) {
    const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (p[i] + p[i + 3] + p[i + 6]) / 3 - c[0], my = (p[i + 1] + p[i + 4] + p[i + 7]) / 3 - c[1], mz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3 - c[2];
    if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) {const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t;}
  }
  g.computeVertexNormals();
  return g;
}

/** Triangles of a part list. */
export function triangleCount(parts: KioskPart[]) {
  return parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count : p.geometry.getAttribute('position').count) / 3, 0);
}

/** Build and place: parts in native (x east, z south) metres for a plan centre and front bearing. */
export function placedKiosk(s: KioskSpec, centre: Pt, frontBearingDeg: number): KioskPart[] {
  const m = placement(centre, frontBearingDeg);
  return buildKiosk(s).map(p => ({role: p.role, geometry: p.geometry.applyMatrix4(m)}));
}
