/**
 * House types for street surveys (Stage 1 of docs/research/sol-canalhouse-salvage-20261010.md §4.3).
 *
 * A 19th-century row repeats a few house fronts: one upper body, a handful of crowns (dormer, gable, tower), and a
 * ground floor that is a named residential variant (door left/right, stoop) or, on a shop street, a different shop
 * on every house. A `HouseTypeIntent` writes the body ONCE, names its crown, ground and palette variants, and carries
 * the rhythm spec and the strip evidence. A `HousePlacement` on a block-face house picks a type and its variants:
 * crown, ground (named, or a per-house `shopfront`/`groundFront`), palette, mirror, storey count, door bay, visual
 * module span, and several modules per BAG pand (one front per module). Two placements may form a pair module whose
 * crown straddles their party wall (`pair`).
 *
 * Placement resolves to today's `HouseDesign` (blockFace/intent.ts) before anything metric happens, so fitting,
 * compiling, gates, interference, the GLB audit and the review sheet are unchanged; a face without types resolves
 * byte-identically. Stage 2 (content-hash instancing of the resolved slots) is a re-encoding after compile and is not
 * part of this module.
 */
import type {CanalHouseIntent, FrontIntent, GroundFrontIntent, PaletteIntent, RetailSlotIntent, ShopfrontIntent} from '../buildingRecipe/intent.ts';
import {frontGrid} from '../buildingRecipe/intent.ts';
import {mirrorStripeZone} from '../buildingRecipe/brickStripes.ts';
import type {HouseDesign, RhythmSpec} from './intent.ts';

/** Everything above the cornice line: a crown variant sets exactly these (and nothing else). */
export const CROWN_KEYS = ['gable', 'crownCap', 'crownCapSpan', 'crownCapRise', 'crownShoulder', 'crownNeckWidth', 'crownShoulderRise', 'crownCapCornice', 'crownCapRatio', 'crownCapWidth', 'crownEdge', 'crownAt', 'crownBays', 'crownRise', 'crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck', 'crownFinial',
  'atticWindows', 'atticShape', 'atticLight', 'atticSize', 'dormers', 'dormerStyle', 'dormerAt', 'dormerParty', 'dormerCap', 'gableOrnament', 'roofFront', 'crownGroups', 'tower', 'towers', 'hoist', 'parapet', 'eavesOverhang', 'dormerSize', 'dormerWindow', 'dormerLights', 'renderedGable', 'dormerBody', 'dormerHoist', 'shouldered', 'crownHalf', 'atticWindowWidth'] as const;
/**
 * Body fields a crown variant may also set (a gabled variant drops the cornice its cornice variant has). `windowHead` and
 * `windowSurround` (round 4, Ruyschstraat 323/355/371): the gabled houses of a row carry square heads with keystones
 * where their cornice neighbours have relieving arches; a variant that does not set them keeps the body's (byte-identical).
 */
export const CROWN_BODY_KEYS = ['cornice', 'windowHead', 'windowSurround'] as const;
/** The ground storey (with souterrain/stoop): a ground variant or a per-house shop sets these. */
export const GROUND_KEYS = ['doorBay', 'doorArch', 'basement', 'souterrain', 'tallGround', 'shopfront', 'retailSlot', 'groundFront', 'shutters', 'groundCanopy', 'doorReveal', 'extraDoorBays', 'doorPairs', 'doorRow', 'stoop', 'basementDoor', 'doorSurround', 'stoopRails', 'pairTransom', 'wideGround'] as const;
/** Keys a type never sets: identity and frontage split come from the face/placement. */
const PLACEMENT_KEYS = ['id', 'street', 'share'] as const;
type CrownKey = typeof CROWN_KEYS[number];
type GroundKey = typeof GROUND_KEYS[number];

/**
 * The type's per-storey lists (`storeyHeights`, `windowHeights`, `headLines`, per-storey `bays`) for a house with more or
 * fewer storeys than its type (auto-place draws the storeys its eaves give: the Jordaan cornice house is authored with
 * four, Bloemgracht fronts read three to five). The ground and the top storey keep their entries; an added storey
 * repeats the one under the top, a removed one is taken from under the top. Before this, such a house failed validation
 * ("one share per storey"), so no installed face changes.
 */
export function resizePerStorey<F extends {storeyHeights?: number[]; windowHeights?: 'diminishing' | number[]; headLines?: number[]; bays: number | number[]; balconies?: FrontIntent['balconies']}>(f: F, from: number, to: number): F {
  const fit = (a: number[]) => {
    if (a.length !== from || from < 2 || to < 2) return a;
    const mid = a.slice(1, -1), top = a[a.length - 1];
    while (mid.length < to - 2) mid.push(mid.length ? mid[mid.length - 1] : a[0]);
    return [a[0], ...mid.slice(0, to - 2), top];
  };
  const out = {...f};
  // A souterrain front may weight its souterrain first (one entry more than `storeys`, buildingRecipe/fit.ts): that entry
  // stays and the storeys after it resize as usual (Keizersgracht 596-620, 2026-11-10: three- and five-storey canal houses
  // of a four-storey souterrain type failed validation). Every other list is resized exactly as before.
  const souterrainFirst = (f as {souterrain?: unknown}).souterrain === true && Array.isArray(f.storeyHeights) && f.storeyHeights.length === from + 1;
  if (souterrainFirst) out.storeyHeights = [f.storeyHeights![0], ...fit(f.storeyHeights!.slice(1))];
  else if (Array.isArray(f.storeyHeights)) out.storeyHeights = fit(f.storeyHeights);
  if (Array.isArray(f.windowHeights)) out.windowHeights = fit(f.windowHeights);
  if (Array.isArray(f.headLines)) out.headLines = fit(f.headLines);
  if (Array.isArray(f.bays)) out.bays = fit(f.bays);
  // Fewer storeys: balcony storeys follow the same rule (a four-storey balcony-axis type drawn with three keeps balconies
  // on 1-2): storey n of the new front takes old storey src(n). Before this, a balcony storey at or over the new count
  // failed validation, so no installed face changes. More storeys keep the type's list (Hasebroekstraat 1-37: the
  // 1904 balcony type drawn with five storeys has balconies on 1-3, the installed look).
  if (f.balconies && from >= 2 && to >= 2 && to < from) {
    const src = (n: number) => n === 0 ? 0 : n === to - 1 ? from - 1 : n, b = f.balconies;
    const keep = (l: number[]) => Array.from({length: to}, (_, n) => n).filter(n => l.includes(src(n)));
    const storeyBays = b.storeyBays && Object.fromEntries(Array.from({length: to}, (_, n) => n).filter(n => b.storeyBays![String(src(n))]).map(n => [String(n), b.storeyBays![String(src(n))]]));
    out.balconies = {...b, storeys: keep(b.storeys), ...(b.styleStoreys ? {styleStoreys: keep(b.styleStoreys)} : {}), ...(storeyBays ? {storeyBays} : {})};
  }
  return out;
}

/** The upper body: bays, storeys, windows, balconies, bay windows, bands, surrounds, cornice. Written once per type. */
export type BodyIntent = Omit<FrontIntent, CrownKey | GroundKey | typeof PLACEMENT_KEYS[number]>;
/** Placement overrides of body fields: a value replaces the type's, `null` removes it. */
export type BodyOverrides = {[K in keyof BodyIntent]?: BodyIntent[K] | null};
/** A crown variant. `pair: true` = the crown straddles the party wall of a pair module; it is authored for the LEFT member. */
export type CrownIntent = Partial<Pick<FrontIntent, CrownKey | typeof CROWN_BODY_KEYS[number]>> & {gable: FrontIntent['gable']; pair?: boolean; note?: string};
/** A named ground variant (residential rows). Shop streets give a per-house shop in the placement instead. */
export type GroundVariant = Partial<Pick<FrontIntent, GroundKey>> & {note?: string};

export interface HouseTypeIntent {
  schemaVersion: 1;
  kind: 'house-type';
  /** Slug, unique on the face, e.g. `nassau-1897-stucco-cornice`. */
  id: string;
  description: string;
  /** Storey counts and BAG frontage widths (m) the type was read on; a placement outside is reported as a deviation. */
  fit?: {widthM?: [number, number]; storeys?: number[]};
  body: BodyIntent;
  /** Named crown variants; at least one. */
  crowns: Record<string, CrownIntent>;
  /** Named ground variants (door left/right, stoop). Optional: a shop street gives every house its own shopfront. */
  grounds?: Record<string, GroundVariant>;
  /** Named palettes (wall, frames, door, stone...); the first is the default. */
  palettes: Record<string, PaletteIntent>;
  roof: CanalHouseIntent['roof'];
  /** Rhythm spec of the type (houses inherit it; a placement overrides single fields, e.g. its citation). */
  rhythm: Partial<RhythmSpec>;
  /** Where the type was read: face, pands (last 6 digits are fine) and what on the strip shows it. */
  evidence: {face: string; pands: string[]; citation: string}[];
  notes?: string[];
}

/** One module of a placement (several house modules in one BAG pand: one front per module, left to right). */
export interface ModulePlacement {
  crown?: string;
  ground?: string | {shopfront: ShopfrontIntent} | {retailSlot: RetailSlotIntent | true} | {groundFront: GroundFrontIntent};
  mirror?: boolean;
  doorBay?: number | null;
  /** Share of the pand's frontage (default: equal shares). */
  share?: number;
  /** Body fields this module changes (e.g. no balcony stack on the end module); `null` removes the type's field. Reported as a type deviation. */
  overrides?: BodyOverrides;
}

export interface HousePlacement {
  type: string;
  /** Crown variant (default for every module). */
  crown?: string;
  /** Ground: a named variant, or this house's own shop / historic ground front (written as seen, never mirrored). */
  ground?: ModulePlacement['ground'];
  palette?: string;
  /**
   * This pand's own measured colours over the named palette (strip medians from scripts/block-face/palette-from-strip.ts):
   * a row of one type is rarely one brick. Only colour slots; `evidence` (the measurement) is required. Absent = the
   * named palette unchanged.
   */
  measuredPalette?: MeasuredPalette;
  /**
   * House-palette fields this pand changes over its named palette (one wall per house): a measured wall colour with
   * `wallTint: "measured"` or `wallMaterial: "painted-brick"` (drawn as measured, no 0.3-0.6 lightness clamp), frames,
   * stone. Unlike a front's `overrides.palette.brick` (a 3 cm facing over the type's wall, double the wall triangles and
   * still clamped) this recolours the house's own wall. Reported as a type deviation. Absent = byte-identical.
   */
  paletteOverrides?: Partial<PaletteIntent>;
  /** Left-right mirror of the type as seen from the street (door, balconies, crown placement, dormers, bay widths). */
  mirror?: boolean;
  /** Full storeys incl. ground when this house has one more/less than the type. */
  storeys?: number;
  /** Door bay as seen from the street (after mirroring); `null` = no door. */
  doorBay?: number | null;
  /**
   * Visual house module vs the BAG pand: the window grid spans `{from, to}` of the pand's frontage (fractions from the
   * viewer's left, -0.5..1.5) because the visual party wall (pilaster, downpipe, band joint) is not where BAG puts it.
   * The rest of the front stays plain wall. Needs `evidence` (strip columns).
   */
  visualSpan?: {from: number; to: number; evidence: string};
  /** Several house modules in this pand (one front each, left to right); the fields above are their defaults. */
  modules?: ModulePlacement[];
  /**
   * Fronts of this pand on its other walls, after the row's own: a corner house's side street, or a wing that stands back
   * from the row (Jan Evertsenstraat 52-56). Written in full, `street` naming a front of the pand's facts
   * (scripts/block-face/add-front.ts); the type's body, crown and mirroring do not apply. Absent = byte-identical.
   */
  extraFronts?: FrontIntent[];
  /** Pair module: this house is the left or right half of a pair whose crown straddles the party wall. */
  pair?: 'left' | 'right';
  /** Body fields this house changes; `null` removes the type's field (absent = the type's). */
  overrides?: BodyOverrides;
  /**
   * This house's roof over the type's (`RoofIntent`: source, form, pitch, hip, evidence, and the material when the
   * orthophoto shows this house's roof in another covering than the type's, Kinkerstraat 33-47 red tile beside slate).
   * Absent = the type's roof, byte-identical. A material or hip override needs evidence.
   */
  roof?: Partial<CanalHouseIntent['roof']>;
}

/** Colour slots a placement may measure per pand (`HousePlacement.measuredPalette`). */
export const MEASURED_PALETTE_KEYS = ['brick', 'frame', 'stone', 'band', 'cornice', 'door'] as const;
export type MeasuredPalette = Partial<Pick<PaletteIntent, typeof MEASURED_PALETTE_KEYS[number]>> & {evidence: string};
/** House-palette fields a placement may override (`paletteOverrides`); values are checked by the house intent validation. */
export const PALETTE_OVERRIDE_KEYS = ['brick', 'frame', 'door', 'shutters', 'stone', 'band', 'cornice', 'wallMaterial', 'stoneMaterial', 'wallTint', 'whitePoint', 'glassBlock', 'roofTint'] as const;

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const flipFrac = (s: {from: number; to: number}) => ({from: +(1 - s.to).toFixed(4), to: +(1 - s.from).toFixed(4)});

/**
 * Left-right mirror of one front as seen from the street. Every side-specific field is flipped; a field that cannot be
 * flipped one-to-one (balconies on storeys with different bay counts) is an error, never a silent copy.
 */
export function mirrorFront(f: FrontIntent): FrontIntent {
  // An alternating row (`repeat.mirrorAlternate`) is mirrored as a whole by laying its modules in the other order
  // (fit.ts `repeat.mirrored`): the module stays as authored, only the side-specific front-wide fields cannot follow.
  if (f.repeat?.mirrorAlternate) {
    const sided = (['lisenes', 'brickStripes', 'shopfront', 'retailSlot', 'groundFront', 'gridAt', 'crownAt', 'crownBays', 'crownGroups', 'tower', 'dormerAt', 'bayWindows', 'stairLight', 'loggia'] as const).filter(k => f[k] !== undefined);
    if (sided.length) throw Error(`${f.id}: repeat.mirrorAlternate with ${sided.join(', ')} inside a mirrored type`);
    const {mirrored, ...repeat} = f.repeat;
    return {...f, repeat: mirrored ? repeat : {...repeat, mirrored: true}};
  }
  const out: FrontIntent = {...f};
  const bays = Array.isArray(f.bays) ? f.bays : Array(f.storeys).fill(f.bays), grid = frontGrid(f);
  const flipAxis = (a: number) => grid - 1 - a;
  const flipAxes = (s: {from: number; to: number}) => ({from: flipAxis(s.to), to: flipAxis(s.from)});
  const sameCount = (storeys: number[], what: string) => {
    const n = bays[storeys[0]];
    if (storeys.some(s => bays[s] !== n)) throw Error(`${f.id}: cannot mirror ${what} over storeys with different bay counts`);
    return n;
  };
  if (f.doorBay !== null && f.doorBay !== undefined) out.doorBay = bays[0] - 1 - f.doorBay;
  if (f.basementDoor !== undefined) out.basementDoor = bays[0] - 1 - f.basementDoor;
  if (f.doorRow) out.doorRow = {...f.doorRow, from: 1 - f.doorRow.to, to: 1 - f.doorRow.from};
  if (f.wideGround) out.wideGround = flipAxes(f.wideGround);
  if (f.extraDoorBays) out.extraDoorBays = f.extraDoorBays.map(b => bays[0] - 1 - b).sort((p, q) => p - q);
  if (f.bayWidths) out.bayWidths = [...f.bayWidths].reverse();
  if (f.bayFill) out.bayFill = [...f.bayFill].reverse();
  if (f.axisHeads) out.axisHeads = Object.fromEntries(Object.entries(f.axisHeads).map(([k, v]) => [String(flipAxis(Number(k))), v]));
  if (f.axisSizes) out.axisSizes = Object.fromEntries(Object.entries(f.axisSizes).map(([k, v]) => [String(flipAxis(Number(k))), v]));
  if (f.axisWindows) out.axisWindows = Object.fromEntries(Object.entries(f.axisWindows).map(([k, v]) => [String(flipAxis(Number(k))), v]));
  if (f.storeyBayWidths) out.storeyBayWidths = Object.fromEntries(Object.entries(f.storeyBayWidths).map(([k, v]) => [k, [...v].reverse()]));
  if (f.storeyAxes) out.storeyAxes = Object.fromEntries(Object.entries(f.storeyAxes).map(([k, v]) => [k, v.map(flipAxis).sort((p, q) => p - q)]));
  if (f.crownAt) out.crownAt = flipFrac(f.crownAt);
  if (f.crownHalf) out.crownHalf = f.crownHalf === 'left' ? 'right' : 'left';
  if (f.crownBays) out.crownBays = flipAxes(f.crownBays);
  if (f.crownGroups) out.crownGroups = f.crownGroups.map(flipAxes).reverse();
  if (f.tower?.corner) throw Error(`${f.id}: a corner tower stands on the pand's own corner; it is not part of a mirrored type`);
  if (f.tower) out.tower = {...f.tower, bays: flipAxes(f.tower.bays!)};
  if (f.lisenes) {
    const {leftEnd, rightEnd, at, ...rest} = f.lisenes;
    // Inner lisenes stand on bay edges: edge k of a G-axis grid is edge G - k mirrored.
    out.lisenes = {...(rightEnd ? {leftEnd: rightEnd} : {}), ...(leftEnd ? {rightEnd: leftEnd} : {}), ...(at ? {at: at.map(k => grid - k).sort((p, q) => p - q)} : {}), ...rest};
  }
  if (f.brickStripes) out.brickStripes = f.brickStripes.map(mirrorStripeZone);
  if (f.stairLight) out.stairLight = {...f.stairLight, axis: flipAxis(f.stairLight.axis)};
  if (f.towers) out.towers = f.towers.map(t => ({...t, bays: {from: flipAxis(t.bays.to), to: flipAxis(t.bays.from)}}));
  if (f.rosettes) out.rosettes = f.rosettes.map(r => ({...r, bays: r.bays.map(flipAxis).sort((p, q) => p - q)}));
  if (f.loggia) out.loggia = {...f.loggia, axes: f.loggia.axes.map(flipAxis).sort((p, q) => p - q)};
  if (f.paintedStoreys?.panels) out.paintedStoreys = {...f.paintedStoreys, panels: f.paintedStoreys.panels.map(q => ({...q, axis: flipAxis(q.axis)}))};
  if (f.friezeVents?.axes) out.friezeVents = {...f.friezeVents, axes: f.friezeVents.axes.map(flipAxis).sort((p, q) => p - q)};
  if (f.dormerAt) out.dormerAt = f.dormerAt.map(flipFrac).reverse();
  // Dormer indices count left to right as drawn: a mirrored front reverses them (with its dormerAt spans).
  if (f.dormerCap && f.dormers) out.dormerCap = {...f.dormerCap, dormers: f.dormerCap.dormers.map(i => f.dormers! - 1 - i).sort((p, q) => p - q)};
  if (f.gridAt) out.gridAt = flipFrac(f.gridAt);
  if (f.balconies) {
    const n = sameCount(f.balconies.storeys, 'balconies'), flip = (l: number[]) => l.map(b => n - 1 - b).sort((p, q) => p - q);
    out.balconies = {...f.balconies, bays: flip(f.balconies.bays), ...(f.balconies.storeyBays ? {storeyBays: Object.fromEntries(Object.entries(f.balconies.storeyBays).map(([k, v]) => [k, flip(v)]))} : {})};
  }
  if (f.bayWindows?.bays) out.bayWindows = {...f.bayWindows, bays: flipAxes(f.bayWindows.bays), ...(f.bayWindows.oriel?.twin ? {oriel: {...f.bayWindows.oriel, twin: flipAxes(f.bayWindows.oriel.twin)}} : {})};
  else if (f.bayWindows) { const n = sameCount(f.bayWindows.storeys, 'bay windows'); out.bayWindows = {...f.bayWindows, bay: n - 1 - f.bayWindows.bay!}; }  if (f.groundFront) out.groundFront = {...f.groundFront, bays: [...f.groundFront.bays].reverse(), ...(f.groundFront.bayWeights ? {bayWeights: [...f.groundFront.bayWeights].reverse()} : {})};
  if (f.shopfront) {
    const sf = f.shopfront;
    if (sf.sign || sf.residentialDoor || sf.bays || sf.awning?.extent || (sf.entrance && /left|right/.test(sf.entrance))) throw Error(`${f.id}: a type ground with lettering or a side-specific shop cannot be mirrored; give the shop per house`);
  }
  if (f.retailSlot && typeof f.retailSlot === 'object') {
    const rs = f.retailSlot;
    if (rs.residentialDoor || rs.bays || rs.awning?.extent) throw Error(`${f.id}: a type ground with a side-specific retailSlot cannot be mirrored; give the retailSlot per house`);
  }
  return out;
}

const pick = <T extends object>(o: T, keys: readonly string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));

/** Problems with a type definition (keys in the right slot, variants present, evidence). */
export function typeProblems(t: HouseTypeIntent): string[] {
  const p: string[] = [], at = `type ${t?.id ?? '?'}`;
  if (t?.kind !== 'house-type' || t.schemaVersion !== 1) p.push(`${at}: kind must be "house-type", schemaVersion 1`);
  if (!/^[a-z0-9-]+$/.test(t?.id ?? '')) p.push(`${at}: id must be a lowercase slug`);
  if (!t?.description) p.push(`${at}: description required`);
  for (const k of Object.keys(t?.body ?? {})) if ((CROWN_KEYS as readonly string[]).includes(k) || (GROUND_KEYS as readonly string[]).includes(k) || (PLACEMENT_KEYS as readonly string[]).includes(k)) p.push(`${at}.body.${k}: belongs in a ${(CROWN_KEYS as readonly string[]).includes(k) ? 'crown' : (GROUND_KEYS as readonly string[]).includes(k) ? 'ground' : 'placement'}`);
  if (!t?.body?.storeys) p.push(`${at}.body: storeys required`);
  const crowns = Object.entries(t?.crowns ?? {});
  if (!crowns.length) p.push(`${at}.crowns: at least one crown variant`);
  for (const [name, c] of crowns) {
    if (!c?.gable) p.push(`${at}.crowns.${name}: gable required`);
    for (const k of Object.keys(c ?? {})) if (![...CROWN_KEYS, ...CROWN_BODY_KEYS, 'pair', 'note'].includes(k)) p.push(`${at}.crowns.${name}.${k}: not a crown field (${[...CROWN_KEYS, ...CROWN_BODY_KEYS].join(', ')})`);
  }
  for (const [name, g] of Object.entries(t?.grounds ?? {})) for (const k of Object.keys(g ?? {})) if (!(GROUND_KEYS as readonly string[]).includes(k) && k !== 'note') p.push(`${at}.grounds.${name}.${k}: not a ground field (${GROUND_KEYS.join(', ')})`);
  if (!Object.keys(t?.palettes ?? {}).length) p.push(`${at}.palettes: at least one palette`);
  if (!t?.roof?.material) p.push(`${at}.roof.material required`);
  if (!t?.evidence?.length || t.evidence.some(e => !e.citation || !e.pands?.length)) p.push(`${at}.evidence: face, pands and a strip citation per entry`);
  if (t?.fit?.widthM && !(t.fit.widthM[0] > 0 && t.fit.widthM[1] >= t.fit.widthM[0])) p.push(`${at}.fit.widthM: [min, max]`);
  return p;
}

export interface ResolvedPlacement { design: HouseDesign; rhythm: Partial<RhythmSpec>; deviations: string[] }

/**
 * Resolve one placement to a house design. `street` is the face street; `widthM` (optional) the BAG frontage width for
 * the fit-range check. Throws on unknown variants; returns type deviations (overrides, out-of-range widths/storeys).
 */
export function resolvePlacement(t: HouseTypeIntent, place: HousePlacement, street: string, widthM?: number): ResolvedPlacement {
  const deviations: string[] = [];
  const modules: ModulePlacement[] = place.modules?.length ? place.modules : [{}];
  const fronts = modules.map((m, k): FrontIntent => {
    const crownName = m.crown ?? place.crown ?? Object.keys(t.crowns)[0];
    const crown = t.crowns[crownName];
    if (!crown) throw Error(`type ${t.id}: no crown variant "${crownName}" (has ${Object.keys(t.crowns).join(', ')})`);
    if (crown.pair && !place.pair) throw Error(`type ${t.id}: crown "${crownName}" straddles a party wall; the placement must be one half of a pair`);
    const groundRef = m.ground ?? place.ground;
    let ground: Partial<FrontIntent> = {}, perHouse: Partial<FrontIntent> = {};
    if (typeof groundRef === 'string') {
      const g = t.grounds?.[groundRef];
      if (!g) throw Error(`type ${t.id}: no ground variant "${groundRef}" (has ${Object.keys(t.grounds ?? {}).join(', ') || 'none'})`);
      ground = pick(g, GROUND_KEYS);
    } else if (groundRef) perHouse = groundRef;
    else if (t.grounds && Object.keys(t.grounds).length) ground = pick(Object.values(t.grounds)[0], GROUND_KEYS);
    const overrides = {...(place.overrides ?? {}), ...(m.overrides ?? {})};
    for (const key of Object.keys(overrides)) {
      if ((CROWN_KEYS as readonly string[]).includes(key) || (GROUND_KEYS as readonly string[]).includes(key)) throw Error(`type ${t.id}: override ${key} is a crown/ground field; add a variant instead`);
      const was = (t.body as Record<string, unknown>)[key], now = (overrides as Record<string, unknown>)[key];
      if (JSON.stringify(was) !== JSON.stringify(now)) deviations.push(`${modules.length > 1 ? `module ${k}: ` : ''}${key} ${JSON.stringify(now)} (type: ${JSON.stringify(was) ?? 'unset'})`);
    }
    // Type order: body, crown, type ground; then the house: storeys, overrides; then mirror; then as-seen fields.
    let f: FrontIntent = {id: modules.length > 1 ? `m${k}` : 'front0', street, ...(modules.length > 1 ? {share: m.share ?? +(1 / modules.length).toFixed(4)} : {}),
      ...(t.body as Omit<FrontIntent, 'id' | 'street' | 'gable' | 'doorBay' | 'basement'>), ...pick(crown, [...CROWN_KEYS, ...CROWN_BODY_KEYS]), ...ground} as FrontIntent;
    if (!has(f, 'doorBay')) f.doorBay = null;
    if (!has(f, 'basement')) f.basement = 'none';
    if (!has(f, 'hoist')) f.hoist = false;
    // A gable crown that drops the body's cornice (`cornice: "none"`) drops its measured entablature with it: the band is
    // the cornice's (Keizersgracht 608, a neck gable of the frieze-cornice canal type). Such a front failed validation
    // before ("entablature needs a cornice"), so no installed face changes.
    if (f.cornice === 'none' && f.entablature && crown.cornice === 'none') delete f.entablature;
    // A souterrain-first storey list (one entry more than the storeys) on a front whose ground has no souterrain (a
    // house's own shop over the type's stoop ground, Keizersgracht 600) drops the souterrain weight; such a front failed
    // validation before, so no installed face changes.
    if (Array.isArray(f.storeyHeights) && f.storeyHeights.length === t.body.storeys + 1 && !(f.souterrain === true && f.basement !== 'none')) f.storeyHeights = f.storeyHeights.slice(1);
    if (place.storeys !== undefined) { f.storeys = place.storeys; if (place.storeys !== t.body.storeys) { deviations.push(`storeys ${place.storeys} (type: ${t.body.storeys})`); f = resizePerStorey(f, t.body.storeys, place.storeys); } }
    f = {...f, ...overrides} as FrontIntent;
    // A `null` override removes the type's body field (a row house without the type's box frames or lisenes).
    for (const [key, v] of Object.entries(overrides)) if (v === null) delete (f as unknown as Record<string, unknown>)[key];
    if (m.mirror ?? place.mirror) f = mirrorFront(f);
    // The visual module is read off the strip as seen, so it is applied after mirroring.
    if (place.visualSpan) f.gridAt = {from: place.visualSpan.from, to: place.visualSpan.to};
    // As-seen fields (never mirrored): the house's own shop/ground front and an explicit door bay.
    if (perHouse && Object.keys(perHouse).length) { if ('shopfront' in perHouse) { delete f.groundFront; delete f.retailSlot; } if ('retailSlot' in perHouse) { delete f.groundFront; delete f.shopfront; } if ('groundFront' in perHouse) { delete f.shopfront; delete f.retailSlot; f.basement = 'none'; } f = {...f, ...perHouse}; }
    const door = m.doorBay !== undefined ? m.doorBay : place.doorBay;
    if (door !== undefined) f.doorBay = door;
    // A house's own ground (a shop with a residential door) keeps the type's measured door reveal (its default ground's
    // `doorReveal`, #239) on the door it still has; `doorReveal: null` in the house's ground drops it.
    if (perHouse && Object.keys(perHouse).length) {
      const typeReveal = t.grounds && Object.keys(t.grounds).length ? Object.values(t.grounds)[0].doorReveal : undefined;
      if ((f as {doorReveal?: unknown}).doorReveal === null) delete f.doorReveal;
      else if (typeReveal && !('doorReveal' in perHouse) && !f.groundFront && !f.doorArch && (f.shopfront ? !!f.shopfront.residentialDoor : f.retailSlot ? !!(typeof f.retailSlot === 'object' && f.retailSlot.residentialDoor) : f.doorBay !== null)) f.doorReveal = typeReveal;
    }
    return f;
  });
  const paletteName = place.palette ?? Object.keys(t.palettes)[0], named = t.palettes[paletteName];
  if (!named) throw Error(`type ${t.id}: no palette "${paletteName}" (has ${Object.keys(t.palettes).join(', ')})`);
  const measured = place.measuredPalette ? Object.fromEntries(MEASURED_PALETTE_KEYS.filter(k => place.measuredPalette![k] !== undefined).map(k => [k, place.measuredPalette![k]!])) : {};
  const layered: PaletteIntent = Object.keys(measured).length ? {...named, ...measured} : named;
  const palette: PaletteIntent = place.paletteOverrides ? {...layered, ...place.paletteOverrides} : layered;
  if (place.paletteOverrides) deviations.push(`palette ${JSON.stringify(place.paletteOverrides)} (type palette ${paletteName})`);
  const storeys = place.storeys ?? t.body.storeys;
  if (t.fit?.storeys && !t.fit.storeys.includes(storeys)) deviations.push(`storeys ${storeys} outside the type's ${t.fit.storeys.join('/')}`);
  const perModule = widthM !== undefined ? widthM / modules.length : undefined;
  if (t.fit?.widthM && perModule !== undefined && (perModule < t.fit.widthM[0] - 0.25 || perModule > t.fit.widthM[1] + 0.25)) deviations.push(`module width ${perModule.toFixed(2)} m outside the type's ${t.fit.widthM.join('-')} m`);
  const tag = `type ${t.id}${modules.length > 1 ? ` x${modules.length} modules` : ''}: crown ${modules.map(m => m.crown ?? place.crown ?? Object.keys(t.crowns)[0]).join('/')}` +
    `${modules.some(m => (m.mirror ?? place.mirror)) ? ', mirrored' : ''}${place.pair ? `, pair ${place.pair}` : ''}, palette ${paletteName}${Object.keys(measured).length ? ` + measured ${Object.entries(measured).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}`;
  const roof = place.roof && Object.keys(place.roof).length ? {...t.roof, ...place.roof} : t.roof;
  return {design: {fronts: place.extraFronts ? [...fronts, ...place.extraFronts] : fronts, roof, palette, notes: [tag, ...(deviations.length ? [`type deviations: ${deviations.join('; ')}`] : [])]}, rhythm: t.rhythm, deviations};
}

/** Problems with the placements of a face: unknown types, pairs that do not pair, visual spans without evidence. */
export function placementProblems(types: Map<string, HouseTypeIntent>, houses: {pandId: string; type?: HousePlacement}[], street?: string): string[] {
  const p: string[] = [];
  houses.forEach((h, i) => {
    const pl = h.type, at = `house ${h.pandId.slice(-6)}.type`;
    if (!pl) return;
    const t = types.get(pl.type);
    if (!t) { p.push(`${at}: unknown type ${pl.type}`); return; }
    if (pl.visualSpan) {
      const s = pl.visualSpan;
      if (!(s.from >= -0.5 && s.to <= 1.5 && s.to - s.from >= 0.5)) p.push(`${at}.visualSpan: {from, to} fractions of the frontage, -0.5 <= from, to <= 1.5, at least 0.5 wide`);
      if (!s.evidence) p.push(`${at}.visualSpan: needs evidence (strip columns of the visual party walls)`);
    }
    if (pl.measuredPalette) {
      const mp = pl.measuredPalette as Record<string, unknown>;
      if (!mp.evidence) p.push(`${at}.measuredPalette: needs evidence (the strip measurement)`);
      for (const [k, v] of Object.entries(mp)) {
        if (k === 'evidence') continue;
        if (!(MEASURED_PALETTE_KEYS as readonly string[]).includes(k)) p.push(`${at}.measuredPalette.${k}: not a colour slot (${MEASURED_PALETTE_KEYS.join(', ')})`);
        else if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) p.push(`${at}.measuredPalette.${k}: a #rrggbb colour`);
      }
    }
    if (pl.paletteOverrides !== undefined) {
      const o = pl.paletteOverrides as Record<string, unknown>;
      if (!o || typeof o !== 'object' || Array.isArray(o) || !Object.keys(o).length) p.push(`${at}.paletteOverrides: an object of house-palette fields`);
      else for (const k of Object.keys(o)) if (!PALETTE_OVERRIDE_KEYS.includes(k as typeof PALETTE_OVERRIDE_KEYS[number])) p.push(`${at}.paletteOverrides.${k}: not a house-palette field (${PALETTE_OVERRIDE_KEYS.join(', ')})`);
    }
    if (pl.roof !== undefined) {
      if (!pl.roof || typeof pl.roof !== 'object' || Array.isArray(pl.roof)) p.push(`${at}.roof: an object (source, form, pitchDeg, hip, material, evidence)`);
      else for (const k of Object.keys(pl.roof)) if (!['source', 'form', 'pitchDeg', 'hip', 'material', 'evidence'].includes(k)) p.push(`${at}.roof.${k}: not a placement roof field (source, form, pitchDeg, hip, material, evidence)`);
      if (pl.roof?.source === 'front' && !pl.roof.evidence) p.push(`${at}.roof.source front needs evidence (what on the strip shows the roof form)`);
      if ((pl.roof?.material !== undefined || pl.roof?.hip !== undefined) && !pl.roof.evidence) p.push(`${at}.roof: a material or hip override needs evidence (the orthophoto or strip that shows it)`);
    }
    if (pl.modules && pl.modules.length < 2) p.push(`${at}.modules: two or more modules (one module is the placement itself)`);
    if (pl.modules && pl.visualSpan) p.push(`${at}: visualSpan and modules are alternatives`);
    if (pl.extraFronts) {
      const ids = new Set(pl.modules ? pl.modules.map((_, k) => `m${k}`) : ['front0']);
      if (!Array.isArray(pl.extraFronts) || !pl.extraFronts.length) p.push(`${at}.extraFronts: one or more fronts`);
      else for (const f of pl.extraFronts) {
        if (!f.id || ids.has(f.id)) p.push(`${at}.extraFronts: front id "${f.id}" is missing or taken`);
        ids.add(f.id);
        if (street !== undefined && f.street === street) p.push(`${at}.extraFronts.${f.id}: is on the row's own street; use modules`);
      }
    }
    const shares = pl.modules?.filter(m => m.share !== undefined).map(m => m.share!) ?? [];
    if (shares.length && (shares.length !== pl.modules!.length || Math.abs(shares.reduce((a, b) => a + b, 0) - 1) > 0.01)) p.push(`${at}.modules: give every module a share (summing to 1) or none`);
    if (pl.pair) {
      const j = pl.pair === 'left' ? i + 1 : i - 1, other = houses[j]?.type;
      if (!other || other.pair !== (pl.pair === 'left' ? 'right' : 'left')) p.push(`${at}.pair: the ${pl.pair === 'left' ? 'next' : 'previous'} house must be the ${pl.pair === 'left' ? 'right' : 'left'} half`);
      else {
        if (other.type !== pl.type || (other.crown ?? '') !== (pl.crown ?? '')) p.push(`${at}.pair: both halves use the same type and crown`);
        if (!!other.mirror === !!pl.mirror) p.push(`${at}.pair: the right half is the mirror of the left (exactly one of the two is mirrored)`);
      }
      const crown = t.crowns[pl.crown ?? Object.keys(t.crowns)[0]];
      if (crown && !crown.pair) p.push(`${at}.pair: crown ${pl.crown} is not a pair crown (crowns.${pl.crown}.pair)`);
      if (pl.pair === 'left' && pl.mirror) p.push(`${at}.pair: a pair crown is authored for the left half; mirror the right half`);
    }
  });
  return p;
}
