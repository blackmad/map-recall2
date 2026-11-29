/**
 * Lean face pipeline, stage 4 (faces-and-smoothness plan, Part 1): designs + partition -> today's block-face intent.
 *
 * A face is described as a few DESIGNS and a list of PLOTS. A design is either
 *   - shared: an inline face-local house type (`HouseTypeIntent`: one body, named crown/ground/palette variants), placed
 *     by every plot of the design with per-plot overrides (crown variant, mirror, storeys, a measured wall that differs);
 *   - own: one house's full `HouseDesign` (a mixed shopping street, where every house has its own design).
 * Shared designs are written as inline `types`, never `sameAs`: `sameAs` has no mirror, and `continuity.identical`
 * accepts only `sameAs` members (design correction 5 of the executor brief). Identical plots resolve to identical house
 * intents, so the compile's instancing plan (blockFace/instancing.ts) puts them in one group.
 *
 * `expandToIntent` is pure and the only way the pipeline writes an intent; `designsFromIntent` is its inverse on a
 * lane-authored face (the round-trip test, and the calibration's answer key for partition and design fields).
 */
import type {IntentSource} from '../../buildingRecipe/intent.ts';
import type {BlockFaceHouse, BlockFaceIntent, GroundFloorUse, HouseDesign, RhythmSpec} from '../intent.ts';
import {resolveFaceTypes} from '../intent.ts';
import {CROWN_BODY_KEYS, CROWN_KEYS, GROUND_KEYS, type HousePlacement, type HouseTypeIntent} from '../houseType.ts';
import {defaultTypeLoader, type TypeLoader} from '../typeLibrary.ts';

export interface LeanDesign {
  id: string;
  /** Shared design: an inline face-local house type. */
  type?: HouseTypeIntent;
  /** Own design: one house's full design (with `sameAs` followers when several plots repeat it exactly). */
  design?: HouseDesign;
}

export interface LeanPlot {
  /** Not part of the intent: the author's `eaves: row` (continuity measures it at the row's cornice line). */
  eavesAtRow?: true;
  pandId: string;
  slug: string;
  address: string;
  groundFloor: GroundFloorUse;
  /** The design this plot draws. */
  design: string;
  /** Shared design: the placement minus its `type` (crown variant, mirror, storeys, measured palette, overrides). */
  placement?: Omit<HousePlacement, 'type'>;
  /** Own design repeated on a later plot: overrides over the first plot's design (written as `sameAs`). */
  overrides?: BlockFaceHouse['overrides'];
  /** Own design: the full rhythm; shared design: what this plot states over the type's rhythm (citation, rows). */
  rhythm?: Partial<RhythmSpec>;
}

export interface FaceDesigns {
  face: string;
  street: string;
  sources: IntentSource[];
  designs: LeanDesign[];
  plots: LeanPlot[];
  continuity: BlockFaceIntent['continuity'];
  schemaLimits?: BlockFaceIntent['schemaLimits'];
  limitations?: string[];
  wallRefit?: BlockFaceIntent['wallRefit'];
  authoring?: BlockFaceIntent['authoring'];
}

const pick = <T extends object>(o: T, keys: readonly string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));
const omit = <T extends object>(o: T, keys: readonly string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

/** Today's block-face intent for a set of designs and their plots (pure). */
export function expandToIntent(d: FaceDesigns): BlockFaceIntent {
  const byId = new Map(d.designs.map(x => [x.id, x]));
  const firstOf = new Map<string, string>();
  const houses: BlockFaceHouse[] = d.plots.map(p => {
    const des = byId.get(p.design);
    if (!des) throw Error(`plot ${p.pandId}: no design ${p.design}`);
    const base = {pandId: p.pandId, slug: p.slug, address: p.address};
    if (des.type) {
      if (p.overrides) throw Error(`plot ${p.pandId}: a shared design takes placement overrides, not design overrides`);
      return {...base, type: {type: des.type.id, ...(p.placement ?? {})}, groundFloor: p.groundFloor, rhythm: (p.rhythm ?? {}) as RhythmSpec};
    }
    if (!des.design) throw Error(`design ${des.id}: needs a type or a design`);
    const first = firstOf.get(des.id);
    if (!first) {
      firstOf.set(des.id, p.pandId);
      if (p.overrides) throw Error(`plot ${p.pandId}: the first plot of own design ${des.id} cannot have overrides`);
      return {...base, design: des.design, groundFloor: p.groundFloor, rhythm: p.rhythm as RhythmSpec};
    }
    return {...base, sameAs: first, ...(p.overrides ? {overrides: p.overrides} : {}), groundFloor: p.groundFloor, rhythm: p.rhythm as RhythmSpec};
  });
  const used = new Set(d.plots.map(p => p.design));
  const types = d.designs.filter(x => x.type && used.has(x.id)).map(x => x.type!);
  return {
    schemaVersion: 1, kind: 'block-face', id: d.face, street: d.street, sources: d.sources,
    ...(d.authoring ? {authoring: d.authoring} : {}),
    ...(types.length ? {types} : {}),
    houses,
    ...(d.limitations?.length ? {limitations: d.limitations} : {}),
    ...(d.schemaLimits?.length ? {schemaLimits: d.schemaLimits} : {}),
    continuity: d.continuity,
    ...(d.wallRefit ? {wallRefit: d.wallRefit} : {}),
  };
}

/** A lane-authored face as designs (library types inlined): the inverse of `expandToIntent`. */
export function designsFromIntent(face: BlockFaceIntent, load: TypeLoader = defaultTypeLoader): FaceDesigns {
  const types = new Map(resolveFaceTypes(face, load).map(t => [t.id, t]));
  const designs: LeanDesign[] = [...types.values()].map(t => ({id: t.id, type: t}));
  const ownOf = new Map<string, string>();
  const plots: LeanPlot[] = face.houses.map(h => {
    const base = {pandId: h.pandId, slug: h.slug, address: h.address, groundFloor: h.groundFloor, rhythm: h.rhythm};
    if (h.type) { const {type, ...placement} = h.type; return {...base, design: type, placement}; }
    if (h.design) { const id = `own-${h.pandId.slice(-6)}`; designs.push({id, design: h.design}); ownOf.set(h.pandId, id); return {...base, design: id}; }
    const id = ownOf.get(h.sameAs!);
    if (!id) throw Error(`${h.pandId}: sameAs ${h.sameAs} is not an earlier own design`);
    return {...base, design: id, ...(h.overrides ? {overrides: h.overrides} : {})};
  });
  return {face: face.id, street: face.street, sources: face.sources, designs, plots, continuity: face.continuity,
    ...(face.schemaLimits ? {schemaLimits: face.schemaLimits} : {}), ...(face.limitations ? {limitations: face.limitations} : {}),
    ...(face.wallRefit ? {wallRefit: face.wallRefit} : {}), ...(face.authoring ? {authoring: face.authoring} : {})};
}

/**
 * A shared design from one authored house design: the body is the first front minus identity, crown and ground fields;
 * `crowns` names the crown variants (the first is the design's own crown), `grounds` the ground variants.
 */
export function typeFromDesign(a: {id: string; description: string; design: HouseDesign; rhythm: Partial<RhythmSpec>; evidence: HouseTypeIntent['evidence'];
  crowns?: Record<string, Record<string, unknown>>; grounds?: Record<string, Record<string, unknown>>; paletteName?: string; notes?: string[]}): HouseTypeIntent {
  const f = a.design.fronts[0] as unknown as Record<string, unknown>;
  if (!f) throw Error(`design ${a.id}: no front`);
  // The design's own window dressing stays in the body; only a named variant may override it (CROWN_BODY_KEYS, round 4).
  const crownKeys = [...CROWN_KEYS, 'cornice'] as readonly string[], variantKeys = [...CROWN_KEYS, ...CROWN_BODY_KEYS] as readonly string[];
  const own = {gable: f.gable, ...pick(f, crownKeys)} as HouseTypeIntent['crowns'][string];
  const crowns: HouseTypeIntent['crowns'] = {main: own};
  for (const [name, c] of Object.entries(a.crowns ?? {})) if (name !== 'main') crowns[name] = {gable: (c.gable ?? own.gable) as HouseTypeIntent['crowns'][string]['gable'], ...pick(c, variantKeys)};
  const ground = pick(f, GROUND_KEYS as readonly string[]);
  const grounds: NonNullable<HouseTypeIntent['grounds']> = {main: ground};
  for (const [name, g] of Object.entries(a.grounds ?? {})) if (name !== 'main') grounds[name] = pick(g, GROUND_KEYS as readonly string[]);
  const body = omit(f, ['id', 'street', 'share', ...crownKeys, ...(GROUND_KEYS as readonly string[])]) as unknown as HouseTypeIntent['body'];
  return {schemaVersion: 1, kind: 'house-type', id: a.id, description: a.description, body, crowns, grounds,
    palettes: {[a.paletteName ?? 'measured']: a.design.palette}, roof: a.design.roof, rhythm: a.rhythm, evidence: a.evidence,
    ...(a.notes?.length ? {notes: a.notes} : a.design.notes?.length ? {notes: a.design.notes} : {})};
}

/** Plot groups of a face as authored: plots placing one type, or one own design and its `sameAs` followers. */
export function authoredGroups(d: FaceDesigns): string[][] {
  const g = new Map<string, string[]>();
  for (const p of d.plots) g.set(p.design, [...(g.get(p.design) ?? []), p.pandId]);
  return [...g.values()];
}
