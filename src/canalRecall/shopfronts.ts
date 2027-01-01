// Shopfronts where the shops really are.
//
// A random third of the city's ground floors used to be shops, so a busy shopping
// street (Clercqstraat, Rozengracht) looked like a quiet residential one and vice versa.
// `scripts/build-shopfronts.ts` places every OSM shop, café, restaurant and bar on the
// building it belongs to, picks a shopfront that matches what it sells, and marks the
// buildings along a busy stretch as likely shops too. At runtime the building decorator
// stamps `shopKind` (a shopfront) or `shopQuiet` (no shop) onto each feature, so the mesh
// builder, which runs in a worker, needs nothing but the feature.

import { withChainWords } from './chainWords.js';
import type { ShopKind } from './bayTextures.js';
import { hotelPlainSkips } from './hotelFront.js';

/**
 * `colours`: a named business's own sign and awning colour, per building. `signatures`: the
 * businesses the game labels on the map (or chains of 3+ branches), whose building gets a 3D
 * awning and blade sign at their OSM point [lng, lat].
 */
export type ShopfrontExtract = {
  version: 1; kinds: ShopKind[]; buildings: Record<string, number>; colours?: Record<string, string>; signatures?: Record<string, [number, number]>;
  /** Supermarket chain stores (scripts/build-supermarkets.ts): building id -> [chain key, lng, lat] of the store's OSM point. */
  chains?: Record<string, [string, number, number]>;
};

/**
 * A supermarket chain's shopfront: the fascia board's colour, the logo panel at the entrance
 * end with its inner mark, and a short brand word in blocky capitals on the fascia.
 */
export type ChainLook = { name: string; fascia: string; logo: string; mark: string; letters: string; word: string };

/**
 * The chains in Amsterdam's OSM data (2026-10, ground-floor stores incl. XL / to go / city formats: 134 Albert
 * Heijn, 30 Jumbo, 19 Lidl, 19 Spar, 18 Vomar, 16 Dirk, 16 Ekoplaza, 8 Aldi, 5 DekaMarkt, 5 Plus). Colours are the fills of
 * each chain's logo SVG on Wikimedia Commons (via its Wikidata P154), except Dirk, whose logo is
 * a PNG (its red is the familiar Dirk red, not measured).
 */
export const SUPERMARKET_CHAINS: Record<string, ChainLook> = {
  ah: { name: 'Albert Heijn', fascia: '#00a0e2', logo: '#ffffff', mark: '#00a0e2', letters: '#ffffff', word: 'AH' },
  jumbo: { name: 'Jumbo', fascia: '#ffcc00', logo: '#1d1d1b', mark: '#ffcc00', letters: '#1d1d1b', word: 'JUMBO' },
  lidl: { name: 'Lidl', fascia: '#0050aa', logo: '#fff000', mark: '#e60a14', letters: '#fff000', word: 'LIDL' },
  aldi: { name: 'Aldi', fascia: '#001e78', logo: '#00b4dc', mark: '#c80000', letters: '#ffffff', word: 'ALDI' },
  dirk: { name: 'Dirk', fascia: '#e30613', logo: '#ffffff', mark: '#e30613', letters: '#ffffff', word: 'DIRK' },
  vomar: { name: 'Vomar', fascia: '#fc0816', logo: '#ffffff', mark: '#fc0816', letters: '#ffffff', word: 'VOMAR' },
  ekoplaza: { name: 'Ekoplaza', fascia: '#00803c', logo: '#95c11f', mark: '#702483', letters: '#ffffff', word: 'EKOPLAZA' },
  spar: { name: 'Spar', fascia: '#157946', logo: '#ec1b24', mark: '#ffffff', letters: '#ffffff', word: 'SPAR' },
  dekamarkt: { name: 'DekaMarkt', fascia: '#e41f13', logo: '#ffffff', mark: '#e41f13', letters: '#ffffff', word: 'DEKA' },
  plus: { name: 'Plus', fascia: '#227647', logo: '#7fbb1d', mark: '#e3131d', letters: '#ffffff', word: 'PLUS' },
};

/** Brand Wikidata ids (OSM brand:wikidata) of each chain's formats: XL, to go, city, express. */
const CHAIN_WIKIDATA: Record<string, string> = {
  Q1653985: 'ah', Q77971185: 'ah', Q78163765: 'ah', Q2262314: 'jumbo', Q124846605: 'jumbo', Q151954: 'lidl', Q41171373: 'aldi',
  Q17502722: 'dirk', Q3202837: 'vomar', Q47017915: 'ekoplaza', Q140024015: 'ekoplaza', Q610492: 'spar', Q124630664: 'spar', Q12321004: 'spar',
  Q124630660: 'spar', Q2489350: 'dekamarkt', Q1978981: 'plus',
};
const CHAIN_NAMES: Array<[RegExp, string]> = [[/^(albert heijn|ah\b)/, 'ah'], [/^jumbo\b/, 'jumbo'], [/^lidl\b/, 'lidl'], [/^aldi\b/, 'aldi'], [/^dirk\b/, 'dirk'], [/^vomar\b/, 'vomar'], [/^ekoplaza\b/, 'ekoplaza'], [/^spar\b/, 'spar'], [/^deka(markt)?\b/, 'dekamarkt'], [/^plus\b/, 'plus']];

/** The supermarket chain an OSM supermarket, convenience, or organic store belongs to, or null for an independent. */
export function chainForTags(tags: Record<string, string>): string | null {
  if (tags.shop !== 'supermarket' && tags.shop !== 'convenience' && tags.shop !== 'organic' && tags.shop !== 'health_food') return null;
  const byId = CHAIN_WIKIDATA[tags['brand:wikidata'] ?? ''];
  if (byId) return byId;
  for (const raw of [tags.brand, tags.name, tags.short_name]) {
    if (!raw) continue;
    const label = raw.trim().toLowerCase();
    const hit = CHAIN_NAMES.find(([re]) => re.test(label));
    if (hit) return hit[1];
  }
  return null;
}

/** Sign colours for businesses with no colour of their own in OSM: deep shop-sign colours that read on brick. */
export const SIGN_COLOURS = ['#1f4d3a', '#1c3a5e', '#7a1f2b', '#c9a227', '#2a6f6f', '#222222', '#8a3b12', '#4b2c5e', '#b8442c', '#2f5d8a', '#5a6b2a', '#d6c7a1'];

/** A business's colour: its OSM colour if tagged, else one picked by its name (every branch of a chain alike). */
export function businessColour(name: string, tagged?: string): string {
  if (tagged && /^#[0-9a-f]{6}$/i.test(tagged)) return tagged.toLowerCase();
  let h = 2166136261;
  for (const c of name.trim().toLowerCase()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return SIGN_COLOURS[(h >>> 0) % SIGN_COLOURS.length];
}

/** Whether a business's stored colour is one `businessColour` picked by name, not one its OSM tags state. */
export const isPickedColour = (hex: string): boolean => SIGN_COLOURS.includes(hex.toLowerCase());

/** The shopfront for an OSM POI's tags, or null when it is not a ground-floor business. */
export function shopKindForTags(tags: Record<string, string>): ShopKind | null {
  const amenity = tags.amenity, shop = tags.shop;
  if (amenity === 'cafe' || amenity === 'ice_cream') return 'shopCafe';
  if (amenity === 'bar' || amenity === 'pub') return 'shopBar';
  if (amenity === 'restaurant' || amenity === 'fast_food') return 'shopCafe';
  if (amenity === 'pharmacy' || amenity === 'bank') return 'shopWindow';
  if (!shop || shop === 'vacant' || shop === 'no') return null;
  if (['bakery', 'pastry', 'cheese', 'deli', 'greengrocer', 'butcher', 'seafood', 'confectionery', 'chocolate', 'coffee', 'tea', 'spices', 'farm'].includes(shop)) return 'shopDeli';
  if (['florist', 'garden_centre', 'plant'].includes(shop)) return 'shopFlorist';
  if (shop === 'bicycle') return 'shopBike';
  if (['supermarket', 'convenience', 'chemist', 'variety_store', 'hardware', 'doityourself'].includes(shop)) return 'groundShop';
  return 'shopWindow';
}

import { groundFloorFor } from './groundFloor/extract.js';
import { shopAnchorsFor, shopRunOn } from './shopRun.js';
import { retailFsqOn } from './retailFsq.js';
import { retiredLabel, shopStaleAllows, shopStaleOn, sureTierOf } from './retailStaleness.js';
import { shopFillOn, shopSpanOn } from './shopSpan.js';
import { spanDoorsOn, spanEvenOn } from './spanDoors.js';
import { homeDoorsOn } from './homeDoors.js';
import { hostPuiOn, shopHostOn } from './groundFloor/synth.js';
import { refinedTemplate } from './shopKinds2.js';
import { shopTradesOn, tradedTemplate } from './shopTrades.js';
import { modelFrontOf, modelFrontsOn } from './modelFronts.js';
import { openBaysOf } from './retailBays/table.js';
import { retailBaysOn } from './retailBays/flag.js';
import { chainFrontOnceOn, chainUnitsOn, legacyChainFate, type ChainFate } from './chainFrontOnce.js';
import { CHAIN_TEMPLATES, RETAIL_TEMPLATES } from './retailTemplates.js';
import { RETAIL_CHAINS } from './retailChains.js';
import { paintedShopRow, paintedShopsOn } from './paintedShops.js';
import { specLiveOn } from './storefrontLive.js';
import { LIVE_FRONTS } from './storefrontLive.generated.js';
import { specBeside, specFitOn, type FrontSpecStamp, type UnitRow } from './storefrontSpecFit.js';

type GeoFeature = { type: 'Feature'; properties: Record<string, unknown>; geometry: unknown };
let extract: ShopfrontExtract | null = null;

/** Shopfront templates (lane retail-ground, `?retailGround=1`): pand id -> [template index, lng, lat, sign word?]. */
/** buildings: [template index, lng, lat, word ('' none), 1 = the front goes on the node's nearest open wall, not a street wall]. */
/** paint: pand id -> the pui paint measured on a street panorama (measure-pui.ts, receipts in data/retail-ground/pui-paint.json);
 *  prior: an unmeasured plain shop -> its street's measured prior (retailPuiPaint.ts streetPriors). */
/** Lane retail-real: a red-light row's audit (lane R, data/retail-ground/dewallen-redlight-audit.json): the measured window
 *  front (`s` its span [lng0, lat0, lng1, lat1], doors, tube, curtains, frame) or `x: 1`, closed or not a window. */
export type RedLightRow = { s?: [number, number, number, number]; d?: number; t?: 'run' | 'doors' | 'none'; c?: 'drawn' | 'gathered'; f?: string; x?: 1 };
export type ShopTemplateExtract = { version: 1; templates: string[]; /** Lane retail-r3: pand id -> "#board/#letters" measured on its panorama (measure-board.ts). */ boards?: Record<string, string>; buildings: Record<string, [number, number, number, string?, (0 | 1)?, RedLightRow?]>; paint?: Record<string, string>; prior?: Record<string, string>; /** Round 5b: the measured pands whose reading was dark. */ dark?: string[]; /** Round 6: bike shops' class (retailBikes.ts bikeCode). */ bikes?: Record<string, string>; /** The pavement before each wall of a bike shop (bikeRoom.ts). */ bikeRoom?: Record<string, [number, number, number][]>; /** Round 7: measured awning colour per pand (measure-awning.ts). */ awnings?: Record<string, string>; /** Lane retail-real round 6 (sign reads, retailSignReads.ts): pands whose read front is an unsigned shop (vacant or unreadable, or a kind no template draws), and pands with no shopfront at all. */ neutral?: string[]; quiet?: string[]; /** Lane r25-a-fsq: rows only Foursquare OS Places filled (retailFsq.ts; `?retailFsq=0` ignores them). */ fsq?: string[];
  /** Lane r25-d (shopSpan.ts): each member of a business over several buildings -> the whole run [lng0, lat0, lng1, lat1];
   *  the members whose row the span added (`?shopSpan=0` ignores both); the fill's rows (`?shopFill=0` ignores them). */
  spans?: Record<string, [number, number, number, number]>; spanAdded?: string[]; fill?: string[];
  /** Lane shop-interiors-20261211: refined templates (shopKinds2.ts), drawn only with `?shopKinds2=1`. */
  refine?: Record<string, string>;
  /** Lane r25-h (spanDoors.ts): a span member's street door bay on the span line [lng0, lat0, lng1, lat1, leaf hex?]
   *  (`?spanDoors=0` ignores it); the span's one ground storey (m) and one board "#board/#letters[/#frame]"
   *  (`?spanEven=0` ignores both). */
  /** homeDoors.ts (`?homeDoors=0` ignores it): the homes' street doors, [lng, lat, leaves (0 = one), leaf hex?, porch?]; empty: a photo shows none. */
  homeDoors?: Record<string, ReadonlyArray<readonly [number, number, number?, (string | 0)?, string?]>>;
  /** The shop's own door beside them, where a photo shows it. */
  homeShopDoor?: Record<string, readonly [number, number]>;
  /** Pands whose shop fills the whole street run on a photo. */
  homeWhole?: readonly string[];
  /** How much street wall (m) the one named shop of a building with other shop addresses may fill (shopFit.ts shopReachM). */
  reach?: Record<string, number>;
  spanDoors?: Record<string, [number, number, number, number] | [number, number, number, number, string]>; spanGround?: Record<string, number>; spanBoards?: Record<string, string>;
  /** Lane shop-tenant-data (retailStaleness.ts): a row scored stale -> the business a dated source now puts at its
   *  address, [template name, lng, lat, word, nearest?] (`?shopStale=1` draws it; off, the row is as staged). */
  stale?: Record<string, [string, number, number, string, (0 | 1)?]>;
  /** The default-on tier of `stale` (retailStaleness.ts sureSuccessor): drawn by default; the rest only with `?shopStale=all`. */
  staleSure?: string[];
  /** Gap fills in the default tier (retailStaleness.ts sureGap; `?shopGapSure=0` drops them). */
  gapSure?: string[];
  /** Lane shop-tenant-data (shopTrades.ts, `?shopTrades=0` ignores both): a row the registers re-trade -> its template
   *  name (Uncommon a coffeeBar, Sleutelkluis a locksmith); a row's full sign word where the staged one was cut or the
   *  look's fixed word stood in (LUNCHROOM WILHELMINA, MIUZ), lettered on any look. */
  trade?: Record<string, string>; names?: Record<string, string>;
  /** Lane shop-host-fit (scripts/retail-ground/template-units.ts, groundFloor/units.ts; drawn by `shopHost`, default on): a pand
   *  holding several businesses -> one unit each, [template index, lng0, lat0, lng1, lat1, word] on its street wall. */
  units?: Record<string, Array<[number, number, number, number, number, string]>>;
  /** Lane fsq-units-20261212 (template-units.ts): per pand, the indices into `units` an FSQ add at another BAG address unit holds; drawn beside the pand's own row, gone with `?retailFsq=0`. */
  fsqUnits?: Record<string, number[]> };
let templates: ShopTemplateExtract | null = null, darkReads: Set<string> = new Set(), neutralReads: Set<string> = new Set(), quietReads: Set<string> = new Set(), fsqRows: Set<string> = new Set(), spanRows: Set<string> = new Set(), fillRows: Set<string> = new Set(), staleSure: Set<string> = new Set();
/** Install the template extract (only the flag's loader calls this); null removes it. Absent = nothing stamped. */
/**
 * `?shopStale` (lane shop-tenant-data, note 2d5109da): the map's name labels without the businesses whose front now
 * carries a successor (Flowers & Powers over Stacks Deli's board). Off, or with no successors, `pois` comes back as is.
 */
export function withoutStaleLabels<T extends { text: string; lngLat: [number, number] }>(pois: T[]): T[] {
  if (!templates?.stale || !shopStaleOn()) return pois;
  const gone: Array<[number, number, string]> = [];
  for (const id of Object.keys(templates.stale)) { const r = templates.buildings[id]; if (r?.[3] && shopStaleAllows(id, staleSure)) gone.push([r[1], r[2], r[3]]); }
  return gone.length ? pois.filter(p => !retiredLabel(p.text, p.lngLat, gone)) : pois;
}

export function setShopTemplates(data: ShopTemplateExtract | null): void {
  templates = data && Array.isArray(data.templates) && data.buildings ? withChainWords(data) : null;
  darkReads = new Set(templates?.dark ?? []);
  neutralReads = new Set(templates?.neutral ?? []); quietReads = new Set(templates?.quiet ?? []);
  fsqRows = new Set(templates?.fsq ?? []);
  spanRows = new Set(templates?.spanAdded ?? []); fillRows = new Set(templates?.fill ?? []);
  staleSure = sureTierOf(templates ?? {});
}
/**
 * Stamp `shopTemplate` ([name, lng, lat, word?, nearest?, redLight audit?]) on a pand the template extract lists, and `puiPaint` (a hex)
 * on a pand whose shopfront paint was measured, or whose street's measured prior it takes; the same feature otherwise.
 */
export function decorateShopTemplate<T extends GeoFeature>(feature: T): T {
  if (!templates) return feature;
  const id = String(feature.properties.id ?? '');
  // Round 6 sign reads: the read front outranks the OSM shopfront extract (decorateShopfront keeps a stamped kind).
  if (feature.properties.shopKind === undefined && feature.properties.shopQuiet === undefined && (neutralReads.has(id) || quietReads.has(id))) {
    const paint = templates.paint?.[id] ?? templates.prior?.[id];
    feature = { ...feature, properties: { ...feature.properties, ...(quietReads.has(id) ? { shopQuiet: true } : { shopKind: 'groundShop', ...(paint && /^#[0-9a-f]{6}$/i.test(paint) ? { puiPaint: paint } : {}) }) } };
  }
  // Lane r25-a-fsq-20261129: with `?retailFsq=0` a row only FSQ filled is not there (the pand draws as before FSQ).
  // Lane r25-d: a row only a span or the fill added is not there with `?shopSpan=0` / `?shopFill=0`.
  let row = (fsqRows.has(id) && !retailFsqOn()) || (spanRows.size && spanRows.has(id) && !shopSpanOn()) || (fillRows.size && fillRows.has(id) && !shopFillOn()) ? undefined : templates.buildings[id];
  // A front read by hand (storefrontLive.ts): its colours outrank what a script measured there.
  const look = specLiveOn() ? LIVE_FRONTS[id] : undefined;
  const paint = look?.paint ?? templates.paint?.[id] ?? templates.prior?.[id];
  let span = row && templates.spans && shopSpanOn() ? templates.spans[id] : undefined;
  // Lane shop-tenant-data (`?shopStale=1`, retailStaleness.ts): a stale row draws its successor (template by name).
  const succ = row && templates.stale?.[id] && shopStaleAllows(id, staleSure) ? templates.stale[id] : undefined;
  if (succ) row = succ[4] === 1 ? [0, succ[1], succ[2], succ[3], 1] : [0, succ[1], succ[2], succ[3]];
  // Lane shop-tenant-data (`?shopTrades=0` off, shopTrades.ts): the registers' trade and the full sign word.
  const trade = row && !succ && shopTradesOn() ? templates.trade?.[id] : undefined;
  const full = row && !succ && shopTradesOn() ? templates.names?.[id] : undefined;
  if (full && row) { const r = row.slice() as typeof row; r[3] = full; row = r; }
  // Lane chain-fronts-specs-20261212 (`?specFit=0` off, storefrontSpecFit.ts): a storefront spec's pand keeps its other
  // businesses, each over its own stretch beside the spec (Salvo Italian beside De Aardige Pers, note 093d1931).
  const fp = feature.properties;
  // Lane fsq-units-20261212: a pand's FSQ units (TTH Oldenbarneveldt beside the Frederik Hendrikstraat AH) count only
  // with `?retailFsq` on; off, the pand's units are exactly those before the lane (none when only its own row is left).
  const fsqIdx = templates.fsqUnits?.[id], fsqOn = !!fsqIdx?.length && retailFsqOn();
  const pandUnits = !fsqIdx?.length || fsqOn ? templates.units?.[id] : ((r) => (r && r.length > 1 ? r : undefined))(templates.units?.[id]?.filter((_, i) => !fsqIdx.includes(i)));
  const beside = specFitOn() && Array.isArray(fp.frontSpec) && typeof fp.frontCarrier === 'string' && fp.shopTemplate === undefined ? specBeside(fp.frontCarrier, fp.frontSpec as FrontSpecStamp, pandUnits as UnitRow[] | undefined, row) : null;
  if (beside) { row = beside.row as NonNullable<typeof row>; span = undefined; }
  // A compiled world-v1 cell arrives with its shopTemplate already stamped (scripts/world/pipeline.ts runs this decorator
  // at compile time), so the successor overrides that stamp; without the flag a stamped feature is left as it came.
  const name = row && (feature.properties.shopTemplate === undefined || succ || trade || full) ? succ?.[0] ?? refinedTemplate(tradedTemplate(templates.templates[row[0]], trade), templates.refine?.[id]) : undefined;
  let spanPaint = paint, spanDark = darkReads.has(id) && !!templates.paint?.[id];
  if (name && span && spanEvenOn() && templates.spans) {
    const key = span.join(',');
    // Note 997f4167 (Bloemenweelde 12111602 + 12132346): unify puiPaint and puiDark across all pands of one shop span
    // so adjacent buildings of the same business never draw in two different colours.
    const sibs = Object.entries(templates.spans).filter(([, sp]) => sp.join(',') === key).map(([sid]) => sid).sort();
    const darkSib = sibs.find(sid => darkReads.has(sid) && templates!.paint?.[sid]);
    const paintSib = darkSib ?? sibs.find(sid => templates!.paint?.[sid]);
    if (paintSib) { spanPaint = templates.paint![paintSib]; spanDark = darkReads.has(paintSib); }
  }
  const stamp = spanPaint && /^#[0-9a-f]{6}$/i.test(spanPaint) && feature.properties.puiPaint === undefined;
  const bike = name && !succ ? templates.bikes?.[id] : undefined, awning = name ? look?.awning ?? templates.awnings?.[id] : undefined;
  // Lane retail-r3-20261129: the pand's own board measured on its panorama (retailShopBoard.ts; `?shopBoard=0` ignores it).
  // Lane r25-h: a span member takes the span's one board (and its frame colour) with `?spanEven` on.
  // Lane fb-shop-extent-20261213 (notes 7089a49b, 838bed6c): when a span member lacks an explicit `spanBoards` entry,
  // inherit a shared board from its span siblings (matching the same span run) so adjacent pands never show mixed colours.
  let rawSpanBoard = name && span && spanEvenOn() ? templates.spanBoards?.[id] : undefined;
  if (name && span && spanEvenOn() && !rawSpanBoard && templates.spans) {
    const key = span.join(',');
    for (const [sid, sp] of Object.entries(templates.spans)) {
      if (sp.join(',') !== key) continue;
      if (templates.spanBoards?.[sid]) { rawSpanBoard = templates.spanBoards[sid]; break; }
      if (!rawSpanBoard && templates.boards?.[sid]) rawSpanBoard = templates.boards[sid];
    }
  }
  const spanBoard = rawSpanBoard ? /^(#[0-9a-f]{6}\/#[0-9a-f]{6})(?:\/(#[0-9a-f]{6}))?$/i.exec(rawSpanBoard) : null;
  const board = name ? spanBoard?.[1] ?? look?.board ?? templates.boards?.[id] : undefined;
  const spanDoor = name && span && spanDoorsOn() ? templates.spanDoors?.[id] : undefined, spanGround = name && span && spanEvenOn() ? templates.spanGround?.[id] : undefined;
  const homeDoors = name && !span && homeDoorsOn() ? look?.doors ?? templates.homeDoors?.[id] : undefined;
  // Lane ground-floor (`?groundFloor=1`): the pand's ground-floor record, from the extract only the flag's loader installs.
  // Not keyed on `name`: a feature that arrives with its shopTemplate already stamped still takes its record.
  const gf = row && feature.properties.groundFloor === undefined ? groundFloorFor(id) : undefined;
  // Lane shop-host-fit: the pand's ground-floor units, each business its own piece of the street wall (`shopHost`, default
  // on: stamped on a pand of several units; `?hostPui=1` stamps every pand's).
  const named = (u: readonly [number, number, number, number, number, string?]) => templates!.templates[u[0]] ? [[templates!.templates[u[0]], u[1], u[2], u[3], u[4], u[5]] as const] : [];
  // Batch 2 (chainFrontOnce.ts chainUnits, `?chainUnits=0` off) + lane fb-shop-extent-20261213 (note f3fd3d12, GSM West):
  // stamp `shopUnits` for any multi-unit pand when `chainUnitsOn()` so the mesher clamps the primary shop to its own unit
  // width instead of flooding the whole multi-bay block, while `chainUnitsBeside` still draws extra fronts only for chains/FSQ.
  const multiUnit = !beside && name && !span && !hostPuiOn() && (chainUnitsOn() || shopHostOn()) && row ? fsqOn || (pandUnits?.length ?? 0) > 1 : false;
  const units = beside && name ? beside.units.flatMap(named) : name && !span && (hostPuiOn() || multiUnit) ? pandUnits?.flatMap((u, i) => templates!.templates[u[0]] ? [fsqOn && fsqIdx!.includes(i) ? [templates!.templates[u[0]], u[1], u[2], u[3], u[4], u[5], 1] as const : [templates!.templates[u[0]], u[1], u[2], u[3], u[4], u[5]] as const] : []) : undefined;
  // Live retail in custom buildings (`?retailBays=1`, retailBays/): the covering model's open bays. A pand with no live
  // tenant still takes them, so its bays draw the lit vacant shell (retailBays/mesh.ts VACANT_BAY_TEMPLATE) rather than
  // the model's black void (note 9990deb9: 56 of 765 open-bay pands had no row and stayed voids).
  const bays = retailBaysOn() ? openBaysOf(id) : [];
  if (!name && !stamp && !gf) return bays.length ? { ...feature, properties: { ...feature.properties, retailBays: bays } } : feature;
  // Lane shop-interiors-20261211 (`?modelFronts=1`, modelFronts.ts): the board's foot where a bespoke model covers the pand.
  const modelFront = name && modelFrontsOn() ? modelFrontOf(id) : undefined;
  // The pand's live units so each business fills its own stretch of a bay. Stamped whether or not the row was stamped at
  // compile time.
  const bayUnits = bays.length && !units?.length ? templates.units?.[id] : undefined;
  return { ...feature, properties: { ...feature.properties, ...(bays.length ? { retailBays: bays, ...(bayUnits?.length ? { shopUnits: bayUnits.map(u => [templates!.templates[u[0]], u[1], u[2], u[3], u[4], ...(u[5] ? [u[5]] : [])]) } : {}) } : {}), ...(modelFront !== undefined ? { modelFront } : {}), ...(gf ? { groundFloor: gf } : {}), ...(name && span ? { shopSpan: span } : {}), ...(name && !span && !units?.length && templates.reach?.[id] && !templates.homeWhole?.includes(id) ? { shopReach: templates.reach[id] } : {}), ...(beside && name ? { shopBesideSpec: 1 } : {}), ...(units?.length ? { shopUnits: units } : {}), ...(spanDoor ? { shopSpanDoor: spanDoor } : {}), ...(homeDoors ? { shopHomeDoors: homeDoors, ...(templates.homeShopDoor?.[id] ? { shopHomeShopDoor: templates.homeShopDoor[id] } : {}), ...(templates.homeWhole?.includes(id) ? { shopHomeWhole: 1 } : {}) } : {}), ...(spanGround ? { shopSpanGround: spanGround } : {}), ...(spanBoard?.[2] ? { shopSpanFrame: spanBoard[2] } : {}), ...((succ || full) && row![3] ? { shopOwnWord: 1 } : {}), ...(name ? { shopTemplate: row![5] ? [name, row![1], row![2], row![3] ?? '', row![4] === 1 ? 1 : 0, row![5]] : [name, row![1], row![2], ...(row![3] || row![4] ? [row![3] ?? ''] : []), ...(row![4] === 1 ? [1] : [])] } : {}), ...(bike ? { bikeShop: bike } : {}), ...(name && templates.bikeRoom?.[id] ? { bikeRoom: templates.bikeRoom[id] } : {}), ...(awning ? { shopAwning: awning } : {}), ...(board ? { shopBoard: board } : {}), ...(name && look?.wall && !feature.properties.facadeMappedColour ? { facadeMappedColour: look.wall } : {}), ...(stamp ? { puiPaint: spanPaint, ...(spanDark ? { puiDark: 1 } : {}) } : {}) } };
}

/** Install the published extract; null removes it (every building falls back to the old random shops). */
export function setShopfronts(data: ShopfrontExtract | null): void {
  extract = data && Array.isArray(data.kinds) && data.buildings ? data : null;
}


/**
 * Stamp a building's shopfront (`shopKind`) or, once the extract is in, `shopQuiet` on the rest.
 * A chain supermarket gets `shopChain` ([key, lng, lat]) and, unless the block's ground floor also
 * holds a café or food shop, the shop window in its fascia colour.
 */
export function decorateShopfront<T extends GeoFeature>(feature: T): T {
  return withShopAnchors(withPaintedShop(decorateShopfrontOnly(feature)));
}
/**
 * Lane 2d-f (`?paintedShops=0` off, paintedShops.ts): a shop pand with a painted kind and no template row takes the
 * template its kind stands for, so it draws a 3D front, not the painted cell. Needs the template extract (the flag's
 * loader of retailGround); otherwise, or off, the same feature.
 */
function withPaintedShop<T extends GeoFeature>(feature: T): T {
  if (!templates || !paintedShopsOn()) return feature;
  const p = feature.properties, row = paintedShopRow(p, feature.geometry, !!extract?.chains?.[String(p.id ?? '')]);
  return row ? { ...feature, properties: { ...p, shopTemplate: row, shopPainted: p.shopKind } } : feature;
}
/**
 * Lane shop-band-ground (`?shopRun=1`, shopRun.ts): a pand's ground-floor business points as `shopAnchors`, so the
 * mesher (in a worker) can keep the shop ground on the runs that hold a shop. Only with the flag on and the anchor
 * extract installed; otherwise the same feature.
 */
function withShopAnchors<T extends GeoFeature>(feature: T): T {
  if (!shopRunOn() || feature.properties.shopAnchors !== undefined) return feature;
  const at = shopAnchorsFor(String(feature.properties.id ?? ''));
  return at ? { ...feature, properties: { ...feature.properties, shopAnchors: at } } : feature;
}
const chainFates = new Map<string, ChainFate>();
let chainFatesFor: ShopTemplateExtract | null = null;
/** Lane chain-fronts-specs-20261212: what an old chain front with no retail row becomes (chainFrontOnce.ts), once per pand. */
function chainFateOf(id: string, chain: [string, number, number]): ChainFate {
  if (chainFatesFor !== templates) { chainFates.clear(); chainFatesFor = templates; }
  let fate = chainFates.get(id);
  if (!fate) chainFates.set(id, fate = legacyChainFate(id, chain[0], chain[1], chain[2], templates!.buildings, templates!.templates, RETAIL_TEMPLATES, RETAIL_CHAINS));
  return fate;
}
function decorateShopfrontOnly<T extends GeoFeature>(feature: T): T {
  if (!extract) return decorateShopTemplate(feature);
  feature = decorateShopTemplate(feature);
  const p = feature.properties;
  if (p.shopKind !== undefined || p.shopQuiet !== undefined) return feature;
  const index = extract.buildings[String(p.id ?? '')];
  const kind = index === undefined ? undefined : extract.kinds[index];
  const id = String(p.id ?? ''), chain = extract.chains?.[id], look = chain ? SUPERMARKET_CHAINS[chain[0]] : undefined;
  // A block whose ground floor also holds cafés or a bakery keeps those fronts in their own colours.
  const mixed = !!kind && kind !== 'groundShop' && kind !== 'shopWindow';
  // Lane chain-fronts-specs-20261212 (chainFrontOnce.ts, `?chainFrontOnce=0` off): a chain pand with no retail row of its
  // own either leaves its store to the sibling that holds the row (no `shopChain`, so no second fascia) or takes one.
  const fate = chain && look && templates && p.shopTemplate === undefined && chainFrontOnceOn() ? chainFateOf(id, chain) : undefined;
  if (chain && look) return { ...feature, properties: { ...p, shopKind: mixed ? kind : 'shopWindow', ...(fate?.fate === 'drop' ? {} : { shopChain: chain }), ...(fate?.fate === 'move' ? { shopTemplate: fate.row } : {}), ...(mixed ? (extract.colours?.[id] ? { shopColour: extract.colours[id] } : {}) : { shopColour: look.fascia }) } };
  const colour = extract.colours?.[id], at = extract.signatures?.[id];
  // Lane fb-shop-extent-20261213 (note ecaaec22, AH 0363100012237139): a pand that already has a stamped `shopTemplate`
  // is a confirmed ground-floor shop even when `shopfronts.json` lacks it; never mark it `shopQuiet: true`.
  // A hotel's row draws no shopfront (hotelFront.ts), so it is no shop either: marked as one, its street wall drew painted
  // shop windows with nothing behind them (notes fb253929 SWEETS and d4c6f05d; 245 hotels). A hotel with a café or shop of its own keeps its shop floor.
  const row = Array.isArray(p.shopTemplate) ? String(p.shopTemplate[0]) : undefined;
  const hotelOnly = row !== undefined && hotelPlainSkips(row) && !(Array.isArray(p.shopUnits) && p.shopUnits.some(u => u[0] !== 'hotel'));
  const resolvedKind = kind ?? (row !== undefined && !hotelOnly ? 'groundShop' : undefined);
  return { ...feature, properties: { ...p, ...(resolvedKind ? { shopKind: resolvedKind } : { shopQuiet: true }), ...(colour ? { shopColour: colour } : {}), ...(at ? { shopSignature: at } : {}) } };
}
