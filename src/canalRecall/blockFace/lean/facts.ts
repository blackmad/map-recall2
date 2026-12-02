/**
 * Lean face pipeline, stage 1 (seed, no model): the numbers a face's strip and its records give before anyone looks.
 * The I/O (strip, measureFace, wall fit, crops) is scripts/block-face/lean/facts.ts; this module holds the record types
 * and the pure decisions: which eaves to trust, the ground use from BAG + OSM, and the measured draft of one plot.
 */
import type {GroundFloorUse} from '../intent.ts';
import type {PandMeasure} from '../typeDraft.ts';

export interface PlotFacts {
  pandId: string;
  slug: string;
  address: string;
  builtYear: number | null;
  widthM: number;
  /** Strip pixel columns of the plot. */
  px: [number, number];
  eaves: {bagM: number; skylineM: number | null; useM: number; why: string; readM?: number};
  crown: {widthM: number; riseM: number} | null;
  /** 3DBAG roof max (m above the pand ground, `facts.heights.roofMaxM`): the dormer rule's survey rise (reconcile.ts). */
  roofMaxM?: number | null;
  /** Round 13 (groundStripes.ts measureStripePitch, run-face stage 1c): the ground storey's stripe pitch, when one reads. */
  groundStripe?: {pitchM: number; stripeM: number; corr: number} | null;
  storeys: {bag: number | null; strip: number};
  /** Window columns and storey lines read off the strip (measureFace); null when unread. */
  windowCols: number | null;
  pitchColumns: number | null;
  windowWidthM: number | null;
  storey: PandMeasure['storey'];
  /** Upper window storeys read off the strip, counted independently of any author (self-check). */
  upperWindowRows: number | null;
  glazing: number | null;
  /** Measured colours: the wall by wallFit (foliage dropped, dominant cluster), the rest by stripPalette medians. */
  wall: {hex: string; pick: string; brickSplit: boolean; neutralised: boolean; pixels: number; family?: {name: string; how: string; measured: string}} | null;
  /** Round 3 front read (frontRead.ts): the wall family by eye, and whether a gable rises over the whole width. */
  family?: import('./frontRead.ts').WallFamily;
  gableOverFullWidth?: boolean;
  /** Round 5 front read: gable, step cap, window heads, ground, erker and columns by eye (reconcile.ts holds the design to them). */
  read?: import('./frontRead.ts').FrontReadFields;
  /** Widths (m) of the strip's window-column runs, left to right (a wide two-light window reads as one wide run). */
  windowColWidthsM?: number[];
  /** Round 4 (white.ts): the strip's cornice band under the cornice line the pipeline uses, median sRGB; absent = unread. */
  corniceBand?: string;
  palette: PandMeasure['palette'];
  bandRunsM: [number, number][];
  /** Strip structure (balcony stack, bay, open axes). */
  structure: {balconies: boolean; bayWidthM: number; openAxes: number; why: string} | null;
  /** Rijksmonument register: gable kind and named elements, when the pand is a monument. */
  register: {gable?: string; elements?: string[]} | null;
  roofType: string | null;
  ground: GroundFloorUse;
  /** The pand carries a retail-template shopfront in the game today (shopfronts.json). */
  retailTemplate: boolean;
  /** Strip quality of the span (blown / dark shares, usable). */
  quality: {usable: number; bad: string[]} | null;
}

export interface FaceFacts {
  face: string;
  street: string;
  stripDate: string;
  pixelsPerMetre: number;
  strip: {width: number; height: number; heightM: number; image: string};
  plots: PlotFacts[];
}

const BAG_USE: Record<string, GroundFloorUse['use']> = {woonfunctie: 'residential', winkelfunctie: 'shop', kantoorfunctie: 'office', bijeenkomstfunctie: 'other', gezondheidszorgfunctie: 'services', onderwijsfunctie: 'other', logiesfunctie: 'other', industriefunctie: 'other', sportfunctie: 'other', overige: 'other'};
const OSM_USE = (category: string): GroundFloorUse['use'] => /amenity=restaurant|amenity=fast_food/.test(category) ? 'restaurant' : /amenity=cafe/.test(category) ? 'cafe'
  : /amenity=(bar|pub)/.test(category) ? 'bar' : /^shop=/.test(category) ? 'shop' : /office=/.test(category) ? 'office' : 'services';

/** Ground use from the intake's uses.json entry: an OSM business wins (photo unconfirmed), else the BAG ground units. */
export function groundUseOf(u: {groundUnits?: {use: string}[]; osm?: {name?: string; category?: string; type?: string; id?: number}[]} | undefined, photoDate: string): GroundFloorUse {
  const bag = [...new Set((u?.groundUnits ?? []).map(g => g.use))];
  const osm = u?.osm?.[0];
  if (osm?.category) return {use: OSM_USE(osm.category), ...(osm.name ? {name: osm.name} : {}), category: osm.category, ...(bag.length ? {bag} : {}), photoDate, agreement: 'osm-only'};
  const uses = bag.map(b => BAG_USE[b] ?? 'other'), use = uses.find(x => x !== 'residential') ?? uses[0] ?? 'residential';
  return {use, bag: bag.length ? bag : ['none'], photoDate, agreement: 'bag-only'};
}

/** The eaves the pipeline uses: the strip skyline under clean sky when it reads (and is within 2.5 m of 3DBAG), else 3DBAG. */
export function chooseEaves(bagM: number, skylineM: number | null): {useM: number; why: string} {
  if (skylineM !== null && skylineM > 6 && Math.abs(skylineM - bagM) <= 2.5) return {useM: skylineM, why: `strip skyline ${skylineM} m (3DBAG ${bagM.toFixed(2)})`};
  return {useM: +bagM.toFixed(2), why: skylineM === null ? '3DBAG (skyline unread)' : `3DBAG (skyline ${skylineM} m disagrees by more than 2.5 m)`};
}

/**
 * The measured draft of one plot: what code can say about its front, for the author call to correct (never to invent
 * from). Storey heights are split between the ground top and the eaves at the strip's floor lines when they read.
 */
export function measuredDraft(p: PlotFacts): Record<string, unknown> {
  const storeys = p.storeys.strip || p.storeys.bag || Math.max(2, Math.round(p.eaves.useM / 3.1));
  const prof = p.storey;
  let storeyHeights: number[] | undefined;
  if (prof && prof.floorM.length >= 2 && prof.floorM.length === storeys) {
    const lines = [0, ...prof.floorM];
    storeyHeights = lines.slice(1).map((v, k) => +(v - lines[k]).toFixed(2));
  }
  return {
    storeys, ...(storeyHeights ? {storeyHeights} : {}),
    ...(p.windowCols ? {bays: p.windowCols} : p.pitchColumns ? {bays: p.pitchColumns} : {}),
    eavesM: p.eaves.useM, widthM: p.widthM,
    ...(p.crown ? {crownOverEaves: p.crown} : {}),
    ...(prof ? {sillM: prof.sillM, headM: prof.headM} : {}),
    wallMeasured: p.wall?.hex ?? null, ...(p.family ? {wallFamily: p.family} : {}), ...(p.gableOverFullWidth ? {gableOverFullWidth: true} : {}), stucco: p.palette.stucco, accentMeasured: p.palette.accent, frameMeasured: p.palette.frame,
    ...(p.structure ? {balconyStackSeen: p.structure.balconies, baySeenM: p.structure.bayWidthM} : {}),
    ...(p.register?.gable ? {registerGable: p.register.gable} : {}),
    roof3dbag: p.roofType, builtYear: p.builtYear,
    ...(p.read ? {frontRead: readForDraft(p.read)} : {}),
  };
}

/** The front read as the author sees it in the draft: the stated fields only ("unsure" and unsure counts left out). */
export function readForDraft(r: import('./frontRead.ts').FrontReadFields): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (r.gable !== 'unsure') o.gable = r.gable;
  if (r.gable === 'step' && r.stepCap !== 'none') o.stepCap = r.stepCap;
  // Only flat vs arched: the read confuses a square window under a brick arch (relieving) with an arched window
  // (segmental): schuyt-18-34 read "segmental" on every plot and the author drew arched windows under square-headed
  // ones' hoods (blind rubric 20/30 on window dressings, round 5). The kind stays the author's, from the image.
  if (r.windowHead !== 'unsure') o.windowHeads = r.windowHead === 'flat' ? 'flat' : 'arched';
  if (r.ground !== 'unsure') o.ground = r.ground;
  if (r.erker !== 'unsure' && r.erker !== 'none') o.erker = r.erker;
  if (r.colsSure) o.windowOpenings = r.wideCols ? `${r.cols} (${r.wideCols} wide)` : r.cols;
  // Round B item 2: only what changes the description; the code settles the rest (frontAnswers.ts).
  if (r.frame && r.frame !== 'unsure') o.frames = r.frame;
  if (r.roof === 'tree' || r.roof === 'not-in-frame') o.roof = `not seen (${r.roof === 'tree' ? 'a tree hides it' : 'cut off by the photo'}): draw the cornice only, no gable, dormers or roof form you cannot see`;
  if (r.groundRun && r.groundRun !== 'own') o.groundRun = r.groundRun === 'shop-run' ? 'one shopfront runs across this plot and its neighbour' : 'one stucco ground band runs across this plot and its neighbour';
  if (r.transient && r.transient !== 'none') o.inFrontNow = `${r.transient}: not the building; draw what stands behind it in the plain period default of its series, never the ${r.transient}`;
  return o;
}
