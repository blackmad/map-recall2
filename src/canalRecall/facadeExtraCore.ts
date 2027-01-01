// Core of the facade extras: the wall frame and context types, the deterministic hash, and the
// triangle sink every component draws into. Split out of facadeExtras.ts so the component
// families (facadeExtras.ts, facadeOrnaments.ts) can share it without importing each other.

import type { ArchitecturalRecipe } from './streetAppearance.js';
import type { FacadeStyle } from './genericFacades.js';
import type { WallLayout } from './facadeLayout.js';
import type { Openings } from './facadeOpenings.js';
import type { StoopIntent } from './buildingRecipe/stoop.ts';
import { CONTACT_SHADE } from './wallShadeGrid.js';

export type V3 = [number, number, number];
export type FlatTri = { p: V3[]; hex: string; n: V3; texture?: 'glass-block'; uv?: [number, number][]; /** The primitive that drew it (look/thinFade.ts owner classes); absent for wall quads, slopes and profiles. */ prim?: 'box' | 'strip';
  /** Contact shade (`?contactShade=1`, wallShadeGrid.ts): a factor folded into the colour (a soffit 0.68, a face meeting
   *  the wall 0.85). Absent: 1. The lit path has no other channel for it (it ignores `tint.a`). */
  ao?: number };
/** Contact shade: a part projecting from its wall, registered when drawn (wallShadeGrid.ts CONTACT_SHADE.register).
 *  `a0..a1` along the frame, `z` its underside, `out` its projection; `crown`: drawn by a crown-group component. */
export type ShadeRect = { f: WallFrame; a0: number; a1: number; z: number; out: number; crown: boolean };
/** Contact shade's state on a sink (null with the flag off): the registered parts, the added undersides (outside the
 *  triangle budget, capped), and what the runner sets before each component: the wall's base and whether it is a crown. */
export type SinkContact = { rects: ShadeRect[]; faces: FlatTri[]; base: number; crown: boolean };
/** Wall frame: origin at the wall's start (ground of this building), x along, y outward. */
export type WallFrame = { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number; len: number };
export type ExtraContext = {
  /** Where the wall mesh really draws window cells on this wall (metres along `f`, height): [a0, a1, z0, z1]. A window of
   *  the bay grid whose middle lies outside them is not drawn (the facet stays plain, a neighbour or a shopfront's end cut
   *  the column, or the grid runs past the wall), so it gets no sill, head, frame or balcony. Absent: not checked. */
  glassCells?: ReadonlyArray<readonly [number, number, number, number]>;
  /** The wall carries on past this end as a bare strip (bentFrontFacets.ts stripsBesideParty): a window over the end has no trim. */
  bareStart?: boolean; bareEnd?: boolean;
  /** The lowest wall drawn on this frame: above `base` where a lower neighbour or wing stands against it. No band hangs
   *  under it. Absent: not checked. */
  wallFootZ?: number;
  recipe?: ArchitecturalRecipe;
  runStart?: boolean; runEnd?: boolean;
  /** cornerFit (feedbackLateFlags.ts, default on): which ends of this facet are a street corner (the ring turns onto another
   *  street wall there, not a party wall), for corner pieces (corner-sculpture, school-tower). Absent with `?cornerFit=0`. */
  streetCornerEnds?: { start: boolean; end: boolean };
  /** One eligible facet owns a defining balcony stack for its continuous wall run. */
  assemblyOwner?: boolean;
  /** One owner emits all eligible facets of a continuous shop canopy, atomically. */
  canopyOwner?: boolean;
  /** The renderer installed a complete cut ground frontage; generic dressing is incompatible. */
  groundFrontageActive?: boolean;
  canopyFrames?: readonly WallFrame[];
  id: string; style: FacadeStyle; wallKey: string; f: WallFrame; base: number; top: number;
  layout: WallLayout; wallHex: string; accentHex: string; roofKind?: string; /** The planned roof draws a gable or cornice crown on this wall. */ crownOnWall?: true; groundLevel: boolean;
  /**
   * The building's period when it differs from the layout style: the bay looks lay every pre-1915
   * house out as `canal`, but a known 19th-century house should still get 19th-century stucco.
   * Absent: the layout style.
   */
  period?: FacadeStyle;
  /** This wall faces a street (the mesh's door-wall test). Absent: it does when it has a door. */
  streetSide?: boolean;
  /** Where this building's painted windows and door sit in a bay (facadeOpenings.ts). Absent: guessed from id and style. */
  openings?: Openings;
  /** Lane C (the window flags on, facadeExtras.ts dressWall): a part that hangs on a window (WINDOW_PARTS) is drawn on
   *  the windows the zeros openings chose, at the width, sill and head of the window actually drawn (windowPartPlan). */
  windowFit?: true;
  /** The ground floor is a shopfront: no ground-floor window dressing. */
  shopfront?: boolean;
  /** The pand holds a shop somewhere, also on its quiet runs (shopRun.ts): no access galleries (note 9d56fb6a). */
  shopPand?: true;
  /** Wall-extra component ids the monuments register states for this pand: their dice are set to certain (registerRecipe.ts). */
  registerForce?: readonly string[];
  /** Route A's field-forced parts (houseSpec/routeAFields.ts fieldsDraw): dressed on every wall before the dice trim. */
  statedFirst?: readonly string[];
  /** Lane 1 step e (houseLine/rowFront.ts ROW_FRONT_EXTRAS): only these extras may draw (subtract before adding); absent, all. */
  onlyExtras?: readonly string[];
  /** Nobody lives here (threeBuildingMesh.ts `notHome`): the dice draw no part of a home (facadeExtras.ts HOME_EXTRAS). */
  notHome?: boolean;
  /** Lane WG step 2 (houseSpec/routeAFields.ts): a stated band's height (m); floor-cornices and string-courses draw it. */
  bandM?: number;
  /** The house spec's stoop (decorate.ts `specStoop`, buildingRecipe/stoop.ts): the 'stoop' component draws it typed. */
  stoop?: StoopIntent;
  /** `?stoops=1` (canalStoops.ts): a panorama read says this house has no stoop; the dice stoops draw nothing. */
  noStoop?: true;
  /** Generated flats of 1945-1984 (postwarKit/fronts.ts): the block's balcony stacks, floor bands and window panels, which
   *  replace the dice's. Absent: as before. */
  postwarFront?: import('./postwarKit/fronts.js').PostwarFront;
  /** Upper storeys a street photo shows balconies on (houseLine/readFronts.ts; [] = seen, none). Absent: the dice. */
  readBalconies?: readonly number[];
  /** Whether a street photo of the row shows bay windows (houseLine/readFronts.ts). Absent: the dice. */
  readBay?: boolean;
  /** `?stoops=1` (canalStoops.ts, round 3): the raised door over a stated stoop's landing (absolute z); the stoop wall's
   *  door-frame parts (door-surround, door-pediment, portiek...) frame it instead of the painted door. */
  liftDoorFrame?: { z0: number; z1: number; hw?: number };
  /** The door span the opening helpers report (facadeOrnaments doorSpans), set from `liftDoorFrame` for door-frame parts. */
  doorAt?: { z0: number; z1: number; hw?: number };
  /** Pavement depth in front of this wall for the stoop (wall to street centreline less half a carriageway), metres. */
  stoopReachM?: number;
  /** House rows (lane R): the series this wall's building draws; the extras' dice roll on it, so members agree. */
  seriesId?: string;
  /** One design per run (`?runDesign=1`, look/runDesign.ts): the run seed the crown-group parts roll on (every other part
   *  rolls on the pand). Absent: as before. */
  crownSeed?: string;
  /** Run bands (note 85ec8220, Da Costabuurt: "do all the buildings on this block really not line up consistently with
   *  the white stripes?"): a house in a wall run (`?runDesign=houses`, the default) rolls its floor-line bands on the run
   *  seed and draws them at the run's nominal floor lines (groundM, storeyM: the style's pitch times the run's scale), cut
   *  around its own windows, so one builder's terrace has one set of stripes. Absent: per-house dice and lines, as before. */
  bandRun?: { seed: string; groundM: number; storeyM: number };
  /** A house in no wall run that shares a party wall: a row of single designs. Its own dice put no pale floor bands on it
   *  (LONE_BAND_IDS): they stop at both party walls, and no neighbour has them (Edmond Halleylaan, 2026-12-22). */
  loneInRow?: true;
  /** A house of this wall's run is described and draws only the bands its record states: the dice put none (RUN_BAND_IDS)
   *  on its neighbours, where they would stop at the party wall (Jan van Galenstraat, 2026-12-26). */
  runStated?: true;
  /** Design units (`?designUnits=1`): a segment member's street wall; it takes the row budget so a wide plot dresses every
   *  window as its narrow neighbours do (one design per segment). */
  designMember?: true;
  /** House rows: the series' stated dressing on this wall (threeBuildingMesh rowDressOnEdge). `windows`: the record's
   *  boxes in this edge's metres with their storey and head; `heads`: spans (edge metres) over the grid's windows. */
  rowDress?: RowDressContext;
  /** The post-1965 housing kit (`?postwarKit=1`, postwarKit/kit.ts): its balcony and pier colours. The kit owns this wall's
   *  balconies and gets the row budget. Absent: as before. */
  postwarKit?: { balconyHex: string; pierHex: string;
    /** Round 2 (postwarKit/kit.ts): the read's erker count and plan, and its glazed stairs. Absent: as round 1. */
    erkerCount?: number; erkerPlan?: 'box' | 'canted' | 'round'; stair?: 'glazed-strip' | 'glazed-tower'; stairCount?: number;
    /** Round 2, curved fronts: this facet continues the previous (start) / next (end) facet of a curved run, so a band
     *  runs on through the joint instead of stopping short of it. */
    joinStart?: boolean; joinEnd?: boolean; curved?: boolean;
    /** Round 2b: the bearing of the wall the features were read on (components.ts onReadFace). */
    faceBearing?: number };
};
export type RowHeadKind = { shape?: string; dressing?: string };
export type RowDressContext = {
  cornice?: string;
  /** A stated timber cornice (RowDesign.corniceDress): `row-cornice` draws it in place of the kind's moulding. */
  corniceDress?: import('./houseSpec/row/types.js').RowCorniceDress;
  windows?: Array<{ x0: number; x1: number; z0: number; z1: number; storey: number } & RowHeadKind>;
  heads?: Array<{ x0: number; x1: number; storeys?: number[] } & RowHeadKind>;
  /** A stoop up to a bel-etage street door over a souterrain, the door at this end of the wall as laid out (x grows). */
  stoop?: { end: 'start' | 'end' | 'centre'; /** false: the raised door only, no steps read. */ steps?: false;
    /** The read street door's place on this wall (m along x), when the record states it: the stoop stands at the bel-etage
     *  window nearest it, on this wall only (a front drawn as several walls has one stoop). */
    at?: number; /** `at` is the read door index's place itself (the painted cells' window there), not a nearest-window hint. */ exact?: true;
    /** The flight's form (absent: straight out between stone cheeks) and an iron railing (absent: none). */
    form?: 'straight' | 'side' | 'double'; railing?: true;
    /** The door's stated doorcase (RowGround.doorcase): pilasters, entablature or pediment, fanlight. */
    doorcase?: import('./houseSpec/row/types.js').RowDoorcase };
  /** The street door's stated doorcase (RowGround.doorcase on a front without a stoop): row-doorcase draws it. */
  doorcase?: import('./houseSpec/row/types.js').RowDoorcase;
  /** The stated balcony: renderer upper storeys (1 = the first upper row) and axis. */
  balcony?: { storeys: number[]; axis: 'centre' | 'all' };
  /** The stated erker (row-erker): renderer rows (0 = ground), plan, roof balcony, and its axis on this wall (m along x):
   *  the front's centre, on the wall of the run that holds it. */
  erker?: { storeys: number[]; kind: 'box' | 'canted'; roofBalcony?: true; width?: 'full'; end?: 'start' | 'end'; at: number };
  /** Upper windows' share of their axis pitch, frames included (a row type's window width). */
  windowShare?: number;
  /** The stated window joinery (row-sash): the window kind, white frame and bar widths (m), panes per sash. */
  glazing?: { kind: string; frameM: number; barM: number; panes?: number };
  /** Floor lines (m over the wall's base) when the storeys follow stated window heights (row-floors). */
  floorsM?: number[];
  /** Ground storeys faced apart from the wall (row-ground-wall), on this wall's x: the facing's colour and its top. */
  groundWalls?: Array<{ x0: number; x1: number; hex: string; top: 'plain' | 'ledge' | 'scrolled' }>;
  /** Stated basement fronts (row-basement): a stone plinth over the souterrain with arched doorways, on this wall's x. */
  basements?: Array<{ x0: number; x1: number; hex: string; head: 'round' | 'segmental'; doors: Array<[number, number]> }>;
  /** Stated warehouse loading-door bays (row-warehouse-bay), on this wall's x. */
  warehouseBays?: Array<{
    x0: number; x1: number; shutterHex?: string; groundShutters?: boolean; shutterStoreys?: number[];
    quoins?: boolean; archedImposts?: boolean; hoist?: boolean; sideBays?: number;
    groundDoorHex?: string; frameHex?: string; sideFrameHex?: string; sideShape?: 'arch' | 'square';
    continuousShaft?: boolean; variant?: 'pakhuis' | 'modern-split';
  }>;
  /** Buurt kit paired casements: the white mullion parting each window, a share of its width (row-glazing). */
  mullionShare?: number;
  /** One stated shop opening (row-shopfront): its frame colour and the entrance's end of this wall as laid out. */
  shopFront?: { frameHex: string; doorEnd: 'start' | 'end' | 'centre' };
};
export type RoofContext = { id: string; style: FacadeStyle; rect: { cx: number; cy: number; ux: number; uy: number; len: number; wid: number }; z: number; wallHex: string; notHome?: boolean };

export function hash01(text: string): number {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Triangles a box adds without its optional bottom or back (front, two sides, top: four faces). */
export const BOX_TRIS = 8;

/**
 * Collects flat-coloured geometry as triangles within a triangle budget. A box is five faces
 * (back omitted, bottom optional), a strip is a thin proud plate drawn as its front and top only.
 * `begin`/`commit` make a component atomic: if any part of it does not fit, none of it is kept,
 * so a cornice never stops halfway along a wall.
 */
/** A box this deep (out of the wall) or deeper, starting this high over the wall's base, gets an underside by default. */
export const UNDERSIDE_DEPTH_M = 0.12;
export const UNDERSIDE_LIFT_M = 1.2;
/** `?extraUndersides=0` (or globalThis.__canalRecallExtraUndersides = false) leaves bottoms to the components. */
export function extraUndersidesOn(): boolean {
  const g = globalThis as { location?: { search?: string }; __canalRecallExtraUndersides?: unknown; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallExtraUndersides === 'boolean') return g.__canalRecallExtraUndersides;
  if (/[?&]extraUndersides=(0|false|off)\b/.test(g.location?.search ?? '')) return false;
  return g.process?.env?.EXTRA_UNDERSIDES !== '0';
}
/** `ExtraSink.flowers`; freePlants/housePlants.ts finds the boxes of a chunk by them. */
export const BLOSSOMS = 4, FLOWER_LEAVES = '#47743a';
export class ExtraSink {
  readonly tris: FlatTri[] = [];
  /** Primitives (boxes, strips, slopes) accepted so far. */
  boxes = 0;
  /** Contact shade (`?contactShade=1`): set by the mesher; null keeps every output byte-identical. */
  contact: SinkContact | null = null;
  private mark: { tris: number; boxes: number; failed: boolean; rects: number; faces: number } | null = null;
  /** Shop verticals (shopVerticals.ts, notes 62d018c1, a775e12d): while set, a box or strip starts no lower than this z
   *  (a pilaster stops at the shop board's cap) and one wholly under it is left out. null (default): as before. */
  floorZ: number | null = null;
  /** Undersides (note 6494c6aa, David 2026-12-18: "why didn't we fix (systemically) the missing bottom of balconies?"):
   *  the wall's base z, set by the mesher. A box that projects UNDERSIDE_DEPTH_M or more and starts UNDERSIDE_LIFT_M or
   *  more above it gets its bottom face even when the component did not ask, whenever the budget has room: a rider
   *  looks up at every balcony, bay and canopy. null (Node audits, `?extraUndersides=0`): only asked-for bottoms. */
  undersideBase: number | null = null;
  /** Railing sides waiting for `drawSides`, each with the triangle count its railing ended at. */
  private readonly sides: Array<{ at: number; tris: FlatTri[] }> = [];
  /** `budget`: triangles. */
  constructor(public budget: number) {}
  private fits(n: number): boolean {
    if (this.tris.length + n <= this.budget) return true;
    if (this.mark) this.mark.failed = true;
    return false;
  }
  /** Triangles still free. */
  room(): number { return Math.max(0, this.budget - this.tris.length); }
  /** Start an all-or-nothing group. */
  begin() { this.mark = { tris: this.tris.length, boxes: this.boxes, failed: false, rects: this.contact?.rects.length ?? 0, faces: this.contact?.faces.length ?? 0 }; }
  /** End the group: keep it if every part fitted, else drop all of it. Returns whether it was kept. */
  commit(): boolean {
    const m = this.mark; this.mark = null;
    if (!m || !m.failed) return true;
    this.tris.length = m.tris; this.boxes = m.boxes; this.dropSides();
    if (this.contact) { this.contact.rects.length = m.rects; this.contact.faces.length = m.faces; }
    return false;
  }
  /** Contact shade's lengths, for `rollback` (a component taken out again after it drew). */
  contactMark(): [number, number] { return [this.contact?.rects.length ?? 0, this.contact?.faces.length ?? 0]; }
  /** Take a drawn component out again: triangles, primitives and (contact shade) its registered parts and undersides. */
  rollback(tris: number, boxes: number, contact: [number, number]) {
    this.tris.length = tris; this.boxes = boxes; this.dropSides();
    if (this.contact) { this.contact.rects.length = contact[0]; this.contact.faces.length = contact[1]; }
  }
  /**
   * A box in a wall frame: x along [a0, a1], y outward [o0, o1], z up [z0, z1]. The back face is
   * omitted (it is against the wall) unless `back`: a parapet standing above the roof needs it.
   */
  box(f: WallFrame, a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, bottom = false, back = false): boolean {
    if (this.floorZ !== null) { if (z1 <= this.floorZ + 1e-6) return true; z0 = Math.max(z0, this.floorZ); }
    if (!bottom && this.undersideBase !== null && o1 - o0 >= UNDERSIDE_DEPTH_M && z0 >= this.undersideBase + UNDERSIDE_LIFT_M
      && this.tris.length + BOX_TRIS + 2 + (back ? 2 : 0) <= this.budget) bottom = true;
    if (this.mark?.failed || !this.fits(BOX_TRIS + (bottom ? 2 : 0) + (back ? 2 : 0))) return false;
    this.boxes++;
    const P = (a: number, o: number, z: number): V3 => [f.x0 + f.ux * a + f.nx * o, f.y0 + f.uy * a + f.ny * o, z];
    const N = (a: number, o: number, z: number): V3 => [f.ux * a + f.nx * o, f.uy * a + f.ny * o, z];
    const first = this.tris.length;
    this.face([P(a0, o1, z0), P(a1, o1, z0), P(a1, o1, z1), P(a0, o1, z1)], N(0, 1, 0), hex, 'box');
    this.face([P(a0, o0, z0), P(a0, o1, z0), P(a0, o1, z1), P(a0, o0, z1)], N(-1, 0, 0), hex, 'box');
    this.face([P(a1, o0, z0), P(a1, o1, z0), P(a1, o1, z1), P(a1, o0, z1)], N(1, 0, 0), hex, 'box');
    this.face([P(a0, o0, z1), P(a1, o0, z1), P(a1, o1, z1), P(a0, o1, z1)], [0, 0, 1], hex, 'box');
    if (bottom) this.face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o1, z0), P(a0, o1, z0)], [0, 0, -1], hex, 'box');
    if (back) this.face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o0, z1), P(a0, o0, z1)], N(0, -1, 0), hex, 'box');
    if (this.contact) this.contactBox(first, f, a0, a1, o0, o1, z0, hex, bottom, P);
    return true;
  }
  /**
   * Contact shade for a box just drawn (its last 8-12 triangles: front, two sides, top, then bottom and back if asked).
   * A box standing on the wall that projects far enough registers a shade term on it; its sides and top meet the wall
   * in a re-entrant corner (CONTACT_SHADE.faces.reentrant), and a raised one gets an underside (soffit), added outside
   * the budget when it had none.
   */
  private contactBox(first: number, f: WallFrame, a0: number, a1: number, o0: number, o1: number, z0: number, hex: string, bottom: boolean, P: (a: number, o: number, z: number) => V3) {
    const c = this.contact!, R = CONTACT_SHADE.register, F = CONTACT_SHADE.faces;
    if (o0 > R.attachM || a1 - a0 < R.minWidthM) return;
    const projects = o1 >= R.projectM;
    if ((projects || (c.crown && o1 >= R.crownProjectM)) && z0 > c.base + R.liftM) c.rects.push({ f, a0, a1, z: z0, out: o1, crown: c.crown });
    if (!projects) return;
    for (let i = first + 2; i < first + BOX_TRIS; i++) this.tris[i].ao = F.reentrant;
    const raised = z0 >= c.base + F.aboveM;
    if (!raised) return;
    if (bottom) { this.tris[first + BOX_TRIS].ao = F.soffit; this.tris[first + BOX_TRIS + 1].ao = F.soffit; return; }
    if (c.faces.length + 2 > F.cap) return;
    const at = this.tris.length;
    this.face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o1, z0), P(a0, o1, z0)], [0, 0, -1], hex, 'box');
    const added = this.tris.splice(at);
    for (const t of added) t.ao = F.soffit;
    c.faces.push(...added);
  }
  /**
   * A thin proud plate (a frame, a glazing bar, a band a few centimetres out): its front and top
   * only, four triangles. Its sides would be slivers a few pixels wide at street distance. The top
   * runs back `depth` from the front (default: to the wall, a solid ledge); a railing standing
   * free of the wall passes its own thickness.
   */
  strip(f: WallFrame, a0: number, a1: number, out: number, z0: number, z1: number, hex: string, depth = out): boolean {
    if (this.floorZ !== null) { if (z1 <= this.floorZ + 1e-6) return true; z0 = Math.max(z0, this.floorZ); }
    if (this.mark?.failed || !this.fits(4)) return false;
    this.boxes++;
    const P = (a: number, o: number, z: number): V3 => [f.x0 + f.ux * a + f.nx * o, f.y0 + f.uy * a + f.ny * o, z];
    this.face([P(a0, out, z0), P(a1, out, z0), P(a1, out, z1), P(a0, out, z1)], [f.nx, f.ny, 0], hex, 'strip');
    const back = Math.max(0, out - depth);
    this.face([P(a0, back, z1), P(a1, back, z1), P(a1, out, z1), P(a0, out, z1)], [0, 0, 1], hex, 'strip');
    return true;
  }
  /** A flat wall ornament with a shaped outline, such as an open triangular pediment. */
  wallQuad(f: WallFrame, points: readonly [number, number][], out: number, hex: string): boolean {
    if (points.length !== 4 || this.mark?.failed || !this.fits(2)) return false;
    this.boxes++;
    this.face(points.map(([a, z]) => [f.x0 + f.ux * a + f.nx * out, f.y0 + f.uy * a + f.ny * out, z]), [f.nx, f.ny, 0], hex);
    return true;
  }
  /** Repeating fixed-colour painted glass cells, still charged to the wall triangle budget. */
  glassBlockQuad(f: WallFrame, points: readonly [number, number][], out: number, cellM: number, startM: number, bottomM: number): boolean {
    const first=this.tris.length;
    if(!this.wallQuad(f,points,out,'#ffffff'))return false;
    for(const tri of this.tris.slice(first)){
      tri.texture='glass-block';
      tri.uv=tri.p.map(([x,y,z])=>[((x-f.x0)*f.ux+(y-f.y0)*f.uy+startM)/cellM,(z-bottomM)/cellM]);
    }
    return true;
  }
  /** A free quad in world coordinates (a raking stair rail), wound to face `n`: two triangles. */
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, hex: string): boolean {
    if (this.mark?.failed || !this.fits(2)) return false;
    this.boxes++;
    this.face([a, b, c, d], n, hex);
    return true;
  }
  /**
   * The two sides of a railing that stands `out` metres before the wall, back to the wall: a top rail, a foot rail and one
   * middle bar each, flat and seen from both sides. Held apart (24 triangles) until `drawSides`, after every part has had its room:
   * counted in the budget they cost other fronts their floor bands (check:band-steps, 2026-12-27).
   */
  railSides(f: WallFrame, a0: number, a1: number, out: number, z0: number, z1: number, hex: string): boolean {
    if (this.mark?.failed) return false;
    const at = this.tris.length;
    const P = (a: number, o: number, z: number): V3 => [f.x0 + f.ux * a + f.nx * o, f.y0 + f.uy * a + f.ny * o, z], mid = out / 2;
    for (const a of [a0, a1]) for (const [o0, o1, lo, hi] of [[0, out, z1 - 0.06, z1], [0, out, z0 + 0.08, z0 + 0.12], [mid - 0.02, mid + 0.02, z0, z1 - 0.06]])
      for (const s of [1, -1]) this.face([P(a, o0, lo), P(a, o1, lo), P(a, o1, hi), P(a, o0, hi)], [f.ux * s, f.uy * s, 0], hex);
    this.sides.push({ at, tris: this.tris.splice(at) });
    return true;
  }
  /** The held railing sides, drawn over any budget. Once, when nothing else is to be added. */
  drawSides() { for (const s of this.sides) this.tris.push(...s.tris); this.sides.length = 0; }
  /** Sides whose railing was taken out again go with it. */
  private dropSides() { while (this.sides.length && this.sides[this.sides.length - 1].at > this.tris.length) this.sides.pop(); }
  /** A sloped quad (a hood or a canopy): from (a0..a1, o0, zWall) at the wall to (o1, zOut) outside. */
  slope(f: WallFrame, a0: number, a1: number, o0: number, o1: number, zWall: number, zOut: number, hex: string): boolean {
    if (this.mark?.failed || !this.fits(2)) return false;
    this.boxes++;
    const P = (a: number, o: number, z: number): V3 => [f.x0 + f.ux * a + f.nx * o, f.y0 + f.uy * a + f.ny * o, z];
    const n: V3 = [f.nx * (zWall - zOut), f.ny * (zWall - zOut), o1 - o0];
    this.face([P(a0, o0, zWall), P(a1, o0, zWall), P(a1, o1, zOut), P(a0, o1, zOut)], n, hex);
    return true;
  }
  /**
   * Flowers in a window box, for the eight triangles of a plain box (so no other part of the house loses its room): leaves
   * hanging over its edge, closed at the ends, and four blossoms on them, one of them in the second colour.
   */
  flowers(f: WallFrame, a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, [main, second]: readonly [string, string]): boolean {
    if (this.mark?.failed || !this.fits(BOX_TRIS)) return false;
    this.boxes++;
    const P = (a: number, o: number, z: number): V3 => [f.x0 + f.ux * a + f.nx * o, f.y0 + f.uy * a + f.ny * o, z];
    // The rider looks up at a box, so the plants hang a hand's breadth over its front edge: standing in it only their tips showed.
    const lip = o1 + 0.07, low = z0 - 0.1, back = (o0 + o1) / 2, ridge = z0 + (z1 - z0) * 0.8, step = (a1 - a0) / BLOSSOMS;
    /** A point `t` of the way up the leaves, lifted a finger off them. */
    const on = (a: number, t: number): V3 => P(a, lip + (back - lip) * t + 0.012, low + (ridge - low) * t + 0.008);
    const n: V3 = [f.nx * (ridge - low), f.ny * (ridge - low), lip - back];
    this.face([P(a0, lip, low), P(a1, lip, low), P(a1, back, ridge), P(a0, back, ridge)], n, FLOWER_LEAVES);
    for (const [a, side] of [[a0, -1], [a1, 1]] as const) this.face([P(a, o0, z0), P(a, lip, low), P(a, back, ridge)], [f.ux * side, f.uy * side, 0], FLOWER_LEAVES);
    for (let i = 0; i < BLOSSOMS; i++) {
      // Wide end up, then wide end down, so that the leaves show between them.
      const l = a0 + (i - 0.08) * step + (i ? 0 : 0.08 * step), r = a0 + (i + 1.08) * step - (i === BLOSSOMS - 1 ? 0.08 * step : 0), m = (l + r) / 2;
      this.face(i % 2 ? [on(l, 0.12), on(r, 0.12), on(m, 0.92)] : [on(l, 0.98), on(m, 0.18), on(r, 0.98)], n, i % 3 === 1 ? second : main);
    }
    return true;
  }
  /** Extrude a convex outward/up cross-section along a wall, including both end caps. */
  wallProfile(f: WallFrame, profile: readonly (readonly [number, number])[], hex: string, join: {startSkew?:number;endSkew?:number;startCap?:boolean;endCap?:boolean} = {}): boolean {
    const count=profile.length;
    const caps=Number(join.startCap!==false)+Number(join.endCap!==false);
    if(count<3||this.mark?.failed||!this.fits(2*count+caps*(count-2)))return false;
    this.boxes++;
    const p=(a:number,o:number,z:number):V3=>{const along=a+o*(a===0?(join.startSkew??0):(join.endSkew??0));return [f.x0+f.ux*along+f.nx*o,f.y0+f.uy*along+f.ny*o,z];};
    // Positive signed area means outward normals are right of each profile edge.
    const sign=profile.reduce((sum,[o,z],i)=>{const next=profile[(i+1)%count];return sum+o*next[1]-next[0]*z;},0)>=0?1:-1;
    for(let i=0;i<count;i++){
      const [o,z]=profile[i], [q,w]=profile[(i+1)%count];
      this.face([p(0,o,z),p(f.len,o,z),p(f.len,q,w),p(0,q,w)],[f.nx*(w-z)*sign,f.ny*(w-z)*sign,(o-q)*sign],hex);
    }
    for(const [a,direction] of [[0,-1],[f.len,1]])for(let i=1;i<count-1;i++){
      if(a===0&&join.startCap===false||a!==0&&join.endCap===false)continue;
      const points=[profile[0],profile[i],profile[i+1]].map(([o,z])=>p(a,o,z));
      const skew=a===0?(join.startSkew??0):(join.endSkew??0);
      const n:V3=[(f.ux-skew*f.nx)*direction,(f.uy-skew*f.ny)*direction,0];
      this.face(points,n,hex);
    }
    return true;
  }
  private face(q: V3[], n: V3, hex: string, prim?: 'box' | 'strip') {
    const [A, B, C, D] = q;
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const flip = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0, l = Math.hypot(...n) || 1, nn: V3 = [n[0] / l, n[1] / l, n[2] / l];
    this.tris.push(prim ? { p: flip ? [A, C, B] : [A, B, C], hex, n: nn, prim } : { p: flip ? [A, C, B] : [A, B, C], hex, n: nn });
    if(D)this.tris.push(prim ? { p: flip ? [A, D, C] : [A, C, D], hex, n: nn, prim } : { p: flip ? [A, D, C] : [A, C, D], hex, n: nn });
  }
}

/** A component's probability: one number, or one per style (a style left out never gets it). */
export type Chance = number | Partial<Record<FacadeStyle, number>>;
export type WallComponent = {
  id: string; styles: readonly FacadeStyle[]; p: Chance; build: (c: ExtraContext, s: ExtraSink, r: number) => void;
  /** One roll per building, so every wall of a house agrees (a cornice, shutters, a band course). */
  wide?: boolean;
  /** All or nothing: dropped whole when it does not fit the budget. */
  atomic?: boolean;
  /** At most one component of a group per wall (one crowning cornice, one door surround). */
  group?: string;
  /** Only on a wall that faces a street. */
  street?: boolean;
  /** How far above the wall top it may reach, metres (vases on a cornice, a corner tower). Default 0.6. */
  rise?: number;
};
export type RoofComponent = { id: string; styles: readonly FacadeStyle[]; p: number; build: (c: RoofContext, s: ExtraSink, r: number) => void };

export const chanceFor = (p: Chance, style: FacadeStyle): number => typeof p === 'number' ? p : p[style] ?? 0;
