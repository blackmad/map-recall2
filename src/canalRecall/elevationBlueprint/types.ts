/**
 * Direct Coordinate Elevation Blueprint (`FacadeBlueprint`) for Amsterdam block faces.
 *
 * Instead of compressing a street facade into ~290 indirect ratio/enum flags and fighting a heuristic layout
 * solver (`fit.ts`) with 25 post-hoc settles, a `FacadeBlueprint` describes each unique architectural series
 * directly in the rectified facade's `(t, y, out)` metre frame:
 *   - `t` runs left-to-right along the plot/series (either metres or normalized fraction 0..1 when `tMode: 'frac'`);
 *   - `y` runs up from the shared street datum (metres);
 *   - `out` runs outward from the primary wall plane (metres; negative = recessed into wall).
 *
 * Compiles directly to standard block-face `chunk.glb` (`cityLook` slot tags, per-pand `pandRanges`, BAG
 * footprints, party-wall trimming, `audit:glb` clean) AND emits `GroundFloorDraw` slot records for retail.
 */

export type WallSlotKind = 'brick' | 'stucco' | 'painted-brick' | 'stone';
export type RoofMaterialKind = 'slate' | 'red-tile' | 'black-tile' | 'zinc' | 'bitumen';
export type HeadShape = 'flat' | 'segmental' | 'round' | 'pointed' | 'relieving' | 'oculus';
export type RetailMode = 'A' | 'B';
export type RetailShopStyle = 'standard' | 'timber-multipane' | 'red-light' | 'arched-arcade';

export interface BlueprintPalette {
  wall: string;
  wallMaterial?: WallSlotKind;
  /** Optional subtle two-tone mottled brick / weathered variation (used on secondary accent bands or courses). */
  wallAlt?: string;
  /** Optional distinct ground-storey material/colour (cream stucco, painted pui, dark stone base). */
  groundWall?: string;
  groundWallMaterial?: WallSlotKind;
  plinth?: string;
  frame?: string;
  sash?: string;
  stone?: string;
  band?: string;
  /** Independent window arch-ring colour (never overloaded with band/wall!). */
  arch?: string;
  tympanum?: string;
  /** Independent cornice colour (matches wall, dark timber, or cream paint). */
  cornice?: string;
  frieze?: string;
  balcony?: string;
  rail?: string;
  erker?: string;
  door?: string;
  roof?: string;
  roofMaterial?: RoofMaterialKind;
  dormer?: string;
  dormerTrim?: string;
  /** Base measured glass hex; compiler derives subtle per-pane variations (sky-lit / interior / warm curtain). */
  glass?: string;
  /** Optional white point measured from the rectified strip for cityLook sunny exposure. */
  whitePoint?: string;
}

export interface ArchRingSpec {
  colour?: string;
  thicknessM?: number;
  style?: 'solid' | 'blocks' | 'springers';
  keystone?: boolean;
  springers?: boolean;
  tympanum?: 'dark' | 'wall' | string;
}

export interface SillSpec {
  h?: number;
  out?: number;
  colour?: string;
  consoles?: boolean;
  /** Baked dark shadow strip under the sill (default 0.08 m). */
  shadowM?: number;
}

export interface SurroundSpec {
  kind: 'none' | 'lintel' | 'keystone' | 'architrave' | 'eared' | 'jack-blocks' | 'full-frame' | 'pilasters' | 'hood' | 'aedicule';
  colour?: string;
  widthM?: number;
  outM?: number;
}

export interface ShutterSpec {
  colour: string;
  /** Which sides of the window have timber shutters (default 'both'). */
  side?: 'both' | 'left' | 'right';
}

export interface StoopSpec {
  landingH: number;
  depthM?: number;
  flight?: 'front' | 'left' | 'right' | 'double' | 'inset';
  steps?: number;
  rail?: 'iron' | 'stone' | 'none';
  stoneColour?: string;
  railColour?: string;
  /** Optional pale sandstone impost/springer blocks flanking a recessed round-arched portiek. */
  impostColour?: string;
}

/** One explicit opening in plot-local `(t, y)` coordinates (`t0..t1` as fraction 0..1 of plot width unless `tUnits: 'm'`). */
export interface BlueprintOpening {
  /** Left & right edges: 0..1 fraction of plot width (default) or metres when `tUnits === 'm'`. */
  t0: number;
  t1: number;
  tUnits?: 'frac' | 'm';
  /** Bottom (sill) and top (head/crown) height in metres above street level. */
  y0: number;
  y1: number;
  kind: 'window' | 'door' | 'french' | 'garage' | 'blind' | 'shop-window' | 'shop-door';
  head?: HeadShape;
  /** Arch rise in metres (defaults by head shape if omitted). */
  archRiseM?: number;
  /** Wall recess depth in metres (default 0.18 m for windows, 0.28 m for doors/portieken). */
  recessM?: number;
  frameW?: number;
  frameColour?: string;
  sashColour?: string;
  /** [cols, rows] pane grid below the transom. */
  panes?: [number, number];
  /** Transom height as fraction of opening height from y0 (e.g. 0.72 for Dutch toplight). */
  transomAt?: number;
  /** Pane columns in the upper toplight (default same as cols or 1). */
  toplightCols?: number;
  mullionW?: number;
  sill?: SillSpec | false;
  archRing?: ArchRingSpec;
  surround?: SurroundSpec;
  /** Optional traditional Dutch wooden window shutters (luiken) flanking the opening. */
  shutters?: ShutterSpec;
  /** Low iron sill-height window guard rail (without turning the window into a French door). */
  guardRail?: boolean;
  /** Door-specific options. */
  leaves?: 1 | 2;
  panels?: boolean;
  glazedUpper?: number;
  doorColour?: string;
  fanlight?: { h: number; panes?: number; arched?: boolean };
  stoop?: StoopSpec;
  /** Optional deterministic glass variant override: 'sky' | 'mid' | 'dark' | 'warm' | hex. */
  glassTone?: string;
}

/** Compact storey row helper: expands cleanly into explicit `BlueprintOpening`s on exact bay centres & widths. */
export interface StoreyRowSpec {
  y0: number;
  y1: number;
  /** Bay centres as 0..1 fraction of plot width. */
  bays: number[];
  /** Uniform bay width (fraction of plot width) or per-bay width array. */
  width: number | number[];
  /** Per-bay height override `[y0, y1]` (e.g. small stair window on bay 0). */
  bayY?: Record<number, [number, number]>;
  kind?: BlueprintOpening['kind'];
  bayKind?: Record<number, BlueprintOpening['kind']>;
  head?: HeadShape;
  bayHead?: Record<number, HeadShape>;
  panes?: [number, number];
  bayPanes?: Record<number, [number, number]>;
  transomAt?: number;
  toplightCols?: number;
  recessM?: number;
  frameW?: number;
  frameColour?: string;
  sill?: SillSpec | false;
  archRing?: ArchRingSpec;
  surround?: SurroundSpec;
  baySurround?: Record<number, SurroundSpec>;
  shutters?: ShutterSpec;
  guardRailBays?: number[];
  bayGlass?: Record<number, string>;
}

/** Horizontal band / string course / speklagen / plinth cap / spandrel band. */
export interface BandSpec {
  y0: number;
  y1: number;
  t0?: number;
  t1?: number;
  outM?: number;
  colour?: string;
  slot?: WallSlotKind | 'stone' | 'frame' | 'paint';
  style?: 'flat' | 'dentil' | 'blocks' | 'rusticated' | 'tile-accent';
  /** Contact shade band height immediately below this band (default 0.08 m when outM >= 0.05). */
  shadowUnderM?: number;
}

/** Extra wall zone / battered pier / spandrel / pilaster / quoin strip / rendered panel / downpipe. */
export interface WallZoneSpec {
  kind: 'rect' | 'polygon' | 'pilaster' | 'quoins' | 'downpipe' | 'stripes';
  /** For rect/pilaster/quoins/stripes: fractional t0..t1 (0..1) and metre y0..y1. */
  t0?: number;
  t1?: number;
  y0?: number;
  y1?: number;
  /** For polygon: `[tFrac, yM][]` vertices in plot-local space (handles battered Amsterdam School piers!). */
  pts?: [number, number][];
  outM?: number;
  colour?: string;
  slot?: WallSlotKind | 'stone' | 'frame' | 'paint' | 'door';
  /** For stripes: course pitch & stripe height in metres. */
  pitchM?: number;
  stripeM?: number;
  /** For downpipe: fractional t position (default 0.015 or 0.985). */
  t?: number;
  shadowUnderM?: number;
}

/** Projecting balcony with brackets, slab, guard rail, and baked underside contact shadow. */
export interface BalconySpec {
  t0: number;
  t1: number;
  floorY: number;
  depthM?: number;
  slabH?: number;
  brackets?: 'iron' | 'stone-console' | 'timber' | 'none';
  rail?: 'iron' | 'turned' | 'stone-balustrade' | 'solid';
  railH?: number;
  colour?: string;
  railColour?: string;
  /** Baked underside shadow band height on wall below the balcony (default 0.35 m). */
  shadowUnderM?: number;
}

/** Projecting bay window / erker across one or more storeys. */
export interface ErkerSpec {
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  depthM?: number;
  plan?: 'box' | 'canted' | 'segmental' | 'round';
  /** Heights of horizontal floor spandrels inside a multi-storey erker. */
  storeys?: [number, number][];
  apronH?: number;
  headH?: number;
  cap?: 'flat' | 'hip' | 'balcony' | 'none';
  colour?: string;
  apronColour?: string;
  frameColour?: string;
  panes?: [number, number];
  transomAt?: number;
  railH?: number;
  railColour?: string;
  shadowUnderM?: number;
}

export interface CorniceSpec {
  style: 'none' | 'simple' | 'profiled' | 'entablature' | 'overhang' | 'parapet' | 'brick-corbel' | 'frieze';
  y0: number;
  y1: number;
  projM?: number;
  consoles?: number;
  dentils?: boolean;
  colour?: string;
  friezeColour?: string;
  material?: 'brick' | 'stone' | 'paint';
  /** Interrupt cornice automatically wherever a crown rises through the eaves line (default true!). */
  stopAtCrowns?: boolean;
  /** Baked dark contact-shade band directly under the cornice (default 0.24 m). */
  shadowUnderM?: number;
}

export interface CrownSpec {
  /** Span as fraction of plot width `[t0, t1]` (default `[0, 1]`). */
  t0?: number;
  t1?: number;
  /**
   * Direct polygon outline `[uFracInSpan, yAboveEavesM][]` from left base to right base (u=0..1).
   * When provided, draws the EXACT traced/symmetrized gable silhouette!
   */
  outline?: [number, number][];
  /** Or semantic preset if no explicit outline is given. */
  kind?:
    | 'pointed'
    | 'stepped'
    | 'neck'
    | 'bell'
    | 'shouldered'
    | 'pediment'
    | 'parapet-block'
    | 'bargeboard'
    | 'arch-crest'
    | 'segmental'
    | 'spout'
    | 'trapezoid'
    | 'dormer'
    | 'crest'
    | 'brick-tower'
    | 'pedimented-box';
  /** Cap profile for flush 1890s Oud-West brick hoist towers (`kind: 'brick-tower'`). */
  towerCap?: 'stepped' | 'curved' | 'flat';
  riseM?: number;
  steps?: number;
  neckFrac?: number;
  shoulderM?: number;
  flatTopFrac?: number;
  /** Allow wide paired/fanlight attic windows inside gables (overrides narrow 1.05m loft clamp). */
  wideAttic?: boolean;
  wallColour?: string;
  wallSlot?: WallSlotKind;
  coping?: { h?: number; outM?: number; colour?: string };
  bargeboard?: { w?: number; outM?: number; colour?: string };
  finial?: { style: 'knob' | 'spike' | 'vase' | 'crest' | 'pediment'; h?: number; colour?: string };
  scrolls?: { colour?: string; h?: number };
  /** Classic Dutch hoisting beam (hijsbalk) protruding below the gable peak. */
  hoistBeam?: boolean | { yFrac?: number; colour?: string };
  /** Explicit attic openings inside (or straddling the eaves of) this crown! */
  openings?: BlueprintOpening[];
  /** Optional horizontal trim/stripes clipped to the crown polygon. */
  bands?: { yAboveEavesM: number; h: number; colour?: string }[];
  /** Whether this crown interrupts the eaves cornice (default true for flush brick gables). */
  breaksCornice?: boolean;
}

export interface DormerSpec {
  tCenter: number;
  widthM: number;
  sillY: number;
  riseM: number;
  setbackM?: number;
  style: 'pediment' | 'pagoda' | 'flat' | 'box' | 'pointed' | 'bargeboard' | 'arched';
  bodyColour?: string;
  trimColour?: string;
  roofColour?: string;
  panes?: [number, number];
}

export interface ChimneySpec {
  t: number;
  y0: number;
  w?: number;
  h?: number;
  d?: number;
  setbackM?: number;
  colour?: string;
}

export interface RoofSpec {
  form: 'flat' | 'mansard' | 'saddle' | 'hip';
  eavesM?: number;
  ridgeAboveEavesM?: number;
  mansardSetbackM?: number;
  material?: RoofMaterialKind;
  colour?: string;
  dormers?: DormerSpec[];
  chimneys?: ChimneySpec[];
}

// ---------------------------------------------------------------------------------------------------------------------
// Unified Ground-Floor Retail Slots ("Host Owns Frame, Retail Fills Slots")
// ---------------------------------------------------------------------------------------------------------------------

export type GoodsDisplayKind =
  | 'none'
  | 'grocer'
  | 'bakery'
  | 'cafe'
  | 'clothing'
  | 'books'
  | 'liquor'
  | 'pharmacy'
  | 'barber'
  | 'florist'
  | 'electronics'
  | 'sports'
  | 'gallery'
  | 'mixed';

export interface RetailSignSlot {
  kind: 'fascia-band' | 'in-opening' | 'glass-letters' | 'wall-letters' | 'blade' | 'none';
  t0?: number;
  t1?: number;
  y0?: number;
  y1?: number;
  /** Host background colour for the fascia/band. */
  colour?: string;
  textColour?: string;
  blade?: { t: number; y: number; w?: number; h?: number; colour?: string; glyph?: string };
}

export interface RetailAwningSpec {
  t0: number;
  t1: number;
  y: number;
  projM?: number;
  dropM?: number;
  style: 'straight' | 'markies' | 'canopy';
  colour: string;
  stripeColour?: string;
  valanceH?: number;
}

export interface RetailTenantSlot {
  name?: string;
  /** Short legible sign text (defaults to uppercase name). */
  signText?: string;
  category?: string;
  chain?: string;
  /** Brand accent colour (used modestly in Mode A for chains, more boldly in Mode B). */
  brandColour?: string;
  brandTextColour?: string;
  goods?: GoodsDisplayKind;
  /** Subtle warm interior back-wall tone (Mode A muted, Mode B brighter). */
  interiorTone?: string;
  /** Provenance: 'osm' | 'photo' | 'fsq' | 'bag'. */
  source?: string;
}

export interface RetailOpeningSlot {
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  kind: 'shop-window' | 'shop-door' | 'residential-door' | 'window';
  head?: HeadShape;
  panes?: [number, number];
  transomAt?: number;
  toplightCols?: number;
  frameColour?: string;
  recessM?: number;
  /** Optional crimson/warm curtain glow inside glazed De Wallen showcase doors/windows. */
  curtainColour?: string;
}

/**
 * Host-owned ground-floor retail architecture + decoupled tenant fill.
 * Can attach to a single plot OR to a multi-plot `GroundRunSpec`.
 */
export interface BlueprintRetailHost {
  y0?: number;
  y1: number;
  /** Architectural shopfront style: historic timber multipane, De Wallen red-light showcase, arched arcade, or standard. */
  shopStyle?: RetailShopStyle;
  /** Pui/ground-floor masonry/timber frame colour. */
  puiColour: string;
  puiMaterial?: WallSlotKind | 'paint';
  /** Optional timber/stone pilasters dividing the ground-floor bays. */
  pilasters?: { colour?: string; widthM?: number };
  plinthH?: number;
  plinthColour?: string;
  /** Optional cornice/beam capping the ground storey. */
  capBand?: { h: number; outM?: number; colour?: string };
  openings: RetailOpeningSlot[];
  signSlot: RetailSignSlot;
  /** Optional extra shop sign slots + tenants on wide multi-shop BAG pands (e.g. Jan Pieter Heijestraat 82-94). */
  extraSigns?: (RetailSignSlot & { tenant?: RetailTenantSlot })[];
  awning?: RetailAwningSpec;
  extraAwnings?: RetailAwningSpec[];
  tenant?: RetailTenantSlot;
}

/** Continuous multi-plot ground floor spanning adjacent plots (e.g. Frans Halsstraat 4711 factory, multi-pand shop). */
export interface GroundRunSpec {
  id: string;
  /** 1-based plot indices covered (contiguous). */
  plots: number[];
  /** Shared ground-floor top height (m). */
  y1: number;
  colour: string;
  material?: WallSlotKind | 'paint';
  plinthH?: number;
  plinthColour?: string;
  capBand?: { h: number; outM?: number; colour?: string };
  /** Optional continuous sign lettering across the whole run (e.g. "VOORHEEN EAU DE COLOGNE FABRIEK 4711"). */
  runSign?: { text: string; y0: number; y1: number; t0?: number; t1?: number; colour?: string };
}

/** Optional return wall for corner buildings (wraps the architecture onto the side street!). */
export interface CornerWrapSpec {
  /** Which side of the plot faces the cross street: 'left' (t=0 edge) or 'right' (t=W edge). */
  side: 'left' | 'right';
  /** How far back along the side street to detail (m; clamped to actual BAG side edge length). */
  maxLengthM?: number;
  /** Storeys/openings on the side elevation (same schema!). */
  storeyRows?: StoreyRowSpec[];
  openings?: BlueprintOpening[];
  bands?: BandSpec[];
  balconies?: BalconySpec[];
  cornice?: CorniceSpec;
  roof?: RoofSpec;
  retail?: BlueprintRetailHost;
}

/** Independent sub-house slice inside a single wide BAG pand that groups 2–3 distinct narrow Amsterdam houses. */
export interface SubFacadeSpec {
  /** Horizontal slice [t0, t1] as 0..1 fraction of the parent plot width. */
  t0: number;
  t1: number;
  eavesM: number;
  palette: BlueprintPalette;
  groundHeightM?: number;
  plinthH?: number;
  wallZones?: WallZoneSpec[];
  bands?: BandSpec[];
  storeyRows?: StoreyRowSpec[];
  openings?: BlueprintOpening[];
  balconies?: BalconySpec[];
  erkers?: ErkerSpec[];
  cornice?: CorniceSpec;
  crowns?: CrownSpec[];
  roof?: RoofSpec;
  retail?: BlueprintRetailHost;
  downpipes?: boolean;
}

/** Reusable architectural series definition (authored once, instanced/mirrored across plots). */
export interface BlueprintSeries {
  id: string;
  description?: string;
  eavesM: number;
  palette: BlueprintPalette;
  /** Optional distinct ground-storey background finish height (e.g. cream stucco from 0 to 3.8 m). */
  groundHeightM?: number;
  plinthH?: number;
  wallZones?: WallZoneSpec[];
  bands?: BandSpec[];
  storeyRows?: StoreyRowSpec[];
  openings?: BlueprintOpening[];
  balconies?: BalconySpec[];
  erkers?: ErkerSpec[];
  cornice?: CorniceSpec;
  crowns?: CrownSpec[];
  roof?: RoofSpec;
  retail?: BlueprintRetailHost;
  /** Optional 2–3 independent sub-houses when one BAG pandId merges multiple narrow historic facades! */
  subFacades?: SubFacadeSpec[];
  /** Subtle vertical downpipes at plot edges (default: left edge on terraced houses). */
  downpipes?: boolean;
  /** Subtle historic wrought-iron wall tie anchors (muurankers) at floor levels on 17th-c brick facades. */
  wallAnchors?: boolean;
}

export interface BlueprintPlot {
  pandId: string;
  address?: string;
  series: string;
  /** Mirror all t coordinates left-to-right (1 - t) for Amsterdam's classic mirror-pair rows! */
  mirror?: boolean;
  eavesM?: number;
  paletteOverrides?: Partial<BlueprintPalette>;
  groundHeightM?: number;
  plinthH?: number;
  /** Extra or replacement fields per plot. */
  storeyRows?: StoreyRowSpec[];
  extraZones?: WallZoneSpec[];
  extraBands?: BandSpec[];
  extraOpenings?: BlueprintOpening[];
  replaceGroundOpenings?: BlueprintOpening[];
  balconies?: BalconySpec[];
  erkers?: ErkerSpec[];
  cornice?: CorniceSpec;
  crowns?: CrownSpec[];
  roof?: RoofSpec;
  retail?: BlueprintRetailHost | null;
  /** If this plot participates in a face-level continuous ground run, reference its id. */
  groundRunId?: string;
  cornerWrap?: CornerWrapSpec;
}

export interface ElevationBlueprint {
  schemaVersion: 1;
  kind: 'elevation-blueprint';
  face: string;
  street: string;
  stripDate: string;
  authorNote?: string;
  series: BlueprintSeries[];
  plots: BlueprintPlot[];
  groundRuns?: GroundRunSpec[];
}
