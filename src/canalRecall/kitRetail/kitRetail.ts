/**
 * Kit retail slot (lane r25-g-kit-shopfronts-20261129, David 2026-11-29: "for kit houses like Pieter Cornelisz.
 * Hooftstraat 29 (16 houses), are we adding retail into those static models?").
 *
 * A kit house (block-face chunk or per-house recipe GLB) bakes its shopfront from a dated photo strip: the pui, stall
 * riser, entrance, glazing split and fascia are measured, and so is the sign. The live retail layer (shop-templates.json:
 * OSM > horeca licence > Foursquare) never runs on those pands (threeBuildingFeatures.ts skips a suppressed pand), so a
 * shop that changed hands keeps its old name, and a corner pand's second street face draws as blank wall.
 *
 * This module makes the sign a slot: the measured geometry and colours stay, the live decision supplies the name.
 *  - no live business, or a live row with no name: the baked sign stays (the fallback);
 *  - live and baked agree: unchanged;
 *  - they disagree: the live name wins only when its source is newer than the strip date.
 * And it finds the corner faces: a footprint edge at right angles to the front that sees a street (the same three-ray
 * test as streetFronts.ts) on a pand whose ground floor is a shop (BAG winkelfunctie or an OSM shop).
 *
 * Pure and data-only; the compile hook is blockFace/compile.ts (`kitRetail` option), the geometry cornerShop.ts.
 * Absent the option every compile is byte-identical.
 */
import {SIGN_TEXT, type ShopfrontIntent} from '../buildingRecipe/intent.ts';

/** shop-templates.json, the parts this module reads (shopfronts.ts decorateShopTemplate owns the full format). */
export interface ShopTemplateTable {
  source: string;
  templates: string[];
  buildings: Record<string, [number, number, number, string?, (0 | 1)?, unknown?]>;
  fsq?: string[];
  awnings?: Record<string, string>;
  /** Lane shop-tenant-data-20261211 (shopTrades.ts fullSignWord): pand -> the business's whole sign name. */
  names?: Record<string, string>;
}

export interface LiveShop {
  template: string;
  /** The lettered name, `@key` resolved to the chain's word; absent when the row carries no name. */
  word?: string;
  chainKey?: string;
  at: [number, number];
  /** Filled by Foursquare only (no OSM/licence row). */
  fsq: boolean;
  /** Source date (YYYY-MM-DD) of the table, or of the pand's own OSM check_date when newer. */
  asOf: string | null;
  /** Explicit OSM check_date when present on the pand's OSM node. */
  checkDate?: string;
  awning?: string;
  /** The table's whole sign name (`names`), when it has one: "JAN PIETER IJSJE" where `word` is a shortened board word. */
  full?: string;
}

const DATE = /(\d{4}-\d{2}-\d{2})/;
/** The date in the table's `source` line ("… Overpass 2026-11-14"). */
export function sourceDateOf(source: string | undefined): string | null {
  return source ? DATE.exec(source)?.[1] ?? null : null;
}

export function pandKey(pandId: string): string {
  return pandId.startsWith('NL.IMBAG.Pand.') ? pandId : `NL.IMBAG.Pand.${pandId}`;
}

/** The live retail decision for one pand, or null when the table has no business there. */
export function liveShopOf(table: ShopTemplateTable, pandId: string, chainWord: (key: string) => string | undefined = () => undefined, checkDate?: string | null): LiveShop | null {
  const key = pandKey(pandId), row = table.buildings[key];
  if (!row) return null;
  const template = table.templates[row[0]];
  if (!template) return null;
  const raw = row[3], chainKey = raw?.startsWith('@') ? raw.slice(1) : undefined;
  const word = chainKey ? chainWord(chainKey) : raw;
  const tableDate = sourceDateOf(table.source);
  const asOf = [tableDate, checkDate ?? null].filter((d): d is string => !!d).sort().at(-1) ?? null;
  return {template, ...(word ? {word} : {}), ...(chainKey ? {chainKey} : {}), at: [row[1], row[2]], fsq: !!table.fsq?.includes(key), asOf,
    ...(checkDate ? {checkDate} : {}),
    ...(table.awnings?.[key] ? {awning: table.awnings[key]} : {}), ...(!chainKey && table.names?.[key] ? {full: table.names[key]} : {})};
}

/**
 * A chain-template row (Gall & Gall, AH, ...) stores no name: the street template draws the chain's own wordmark. Inside
 * a block face the chunk suppresses that template, so the sign slot stays blank. The pand's OSM shop (the face's
 * uses.json) names it: take that name when `chainTemplateOf` maps its tags to the row's template. A row with a word or a
 * chain key, or no matching OSM shop, comes back as the same object, so those faces stage byte-identically.
 */
export function nameChainFromOsm(live: LiveShop | null, use: PandGroundUse | undefined, chainTemplateOf: (tags: Record<string, string>) => string | null | undefined): LiveShop | null {
  if (!live || live.word || live.chainKey) return live;
  const hit = (use?.osm ?? []).find(o => o.tags?.name && chainTemplateOf(o.tags) === live.template);
  return hit ? {...live, word: hit.tags!.name} : live;
}

/** Articles and joiners a shortened sign drops ("De Peperbol" / PEPERBOL, "Arie Op De Hoek" / ARIE OP HOEK, 't Centrum). */
const STOP = new Set(['DE', 'HET', 'THE', 'T', 'EEN', 'EN', 'AND', 'LE', 'LA']);
/** Upper-case letters and digits only, accents folded, articles and `&` dropped: the comparison key of a shop name. */
export function nameKey(s: string | undefined | null): string {
  return (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(w => w && !STOP.has(w)).join('');
}

/** Levenshtein distance, capped (cap + 1 once the lengths alone differ by more). */
export function editDistance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Two names agree when their keys are equal, one (4+ characters) lies inside the other (AMSTERDAM BIKE STORE / BIKE
 * STORE, Tommy Hilfiger / HILFIGER), or they differ by a misspelling (one edit per six letters: Bvlgari / BULGARI).
 */
export function namesAgree(a: string | undefined, b: string | undefined): boolean {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  if (s.length >= 4 && l.includes(s)) return true;
  return s.length >= 6 && editDistance(s, l) <= Math.floor(s.length / 6);
}

/** A name as sign lettering: the kit's glyph set (intent.ts SIGN_TEXT), capitals, at most 24 characters; null when nothing is left. */
export function signTextOf(word: string): string | null {
  const t = word.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9&'.\- ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
  return t && SIGN_TEXT.test(t) ? t : null;
}

/** A strip evidence line describing a logo-only sign: no name to letter. */
export const LOGO_ONLY = /\b(monogram|emblem|crest|logo only|logo-only|only a logo)\b/i;

export type SlotWhy = 'no-shopfront' | 'no-live' | 'no-live-name' | 'agree' | 'multi-shop' | 'baked-unnamed' | 'live-fresher' | 'baked-fresher' | 'live-undated' | 'unletterable';
export interface SlotDecision { use: 'baked' | 'live'; why: SlotWhy; word?: string; bakedName?: string; liveName?: string; photoDate?: string | null; liveAsOf?: string | null }

/** The name the strip read: the business name, else the sign's letters. */
export function bakedNameOf(sf: ShopfrontIntent | undefined): string | undefined {
  return sf?.name ?? sf?.sign?.text ?? undefined;
}

/** The strip date of a baked shopfront: the house's groundFloor.photoDate, else the first date in the evidence line. */
export function photoDateOf(sf: ShopfrontIntent | undefined, groundFloorDate?: string | null): string | null {
  return groundFloorDate ?? (sf?.evidence ? DATE.exec(sf.evidence)?.[1] ?? null : null);
}

export function decideShopSlot(sf: ShopfrontIntent | undefined, live: LiveShop | null, photoDate: string | null, rejectedOsm?: string): SlotDecision {
  const bakedName = bakedNameOf(sf);
  const base = {bakedName, photoDate, ...(live?.word ? {liveName: live.word} : {}), liveAsOf: live?.asOf ?? null};
  if (!sf) return {use: 'baked', why: 'no-shopfront', ...base};
  if (!live) return {use: 'baked', why: 'no-live', ...base};
  if (!live.word || nameKey(live.word).length < 3) return {use: 'baked', why: 'no-live-name', ...base};
  // The strip read no name. David 2026-11-29: a fresher live name letters the blank board, unless the strip saw a logo-only
  // sign (a monogram, an emblem), which stays as photographed.
  if (!bakedName && LOGO_ONLY.test(sf.evidence ?? '')) return {use: 'baked', why: 'baked-unnamed', ...base};
  if (bakedName && namesAgree(bakedName, live.word)) return {use: 'baked', why: 'agree', ...base};
  // A conflict already reviewed against the strip (groundFloor.agreement === 'conflict'): do not regress the photo-verified
  // sign back to the exact stale OSM name unless OSM has an explicit check_date newer than the photo.
  if (bakedName && rejectedOsm && namesAgree(rejectedOsm, live.word) && !(live.checkDate && photoDate && live.checkDate > photoDate)) {
    return {use: 'baked', why: 'baked-fresher', ...base};
  }
  if (!live.asOf) return {use: 'baked', why: 'live-undated', ...base};
  // The strip is the evidence until a newer source says otherwise; an undated strip loses to any dated live row.
  if (photoDate && live.asOf <= photoDate) return {use: 'baked', why: 'baked-fresher', ...base};
  const word = signTextOf(live.word);
  if (!word) return {use: 'baked', why: 'unletterable', ...base};
  return {use: 'live', why: 'live-fresher', word, ...base};
}

/** Black or white letters, whichever reads on the board. */
export function lettersFor(boardHex: string): string {
  const v = parseInt(boardHex.slice(1), 16), l = (0.2126 * (v >> 16 & 255) + 0.7152 * (v >> 8 & 255) + 0.0722 * (v & 255)) / 255;
  return l > 0.55 ? '#1c1c1a' : '#f0ece4';
}

/**
 * The shopfront with the live name in the slot: geometry, colours, mount, span and letter colour stay the strip's. A
 * baked front with no sign takes one on its fascia (or on the glass when it has none). `use: 'baked'` returns `sf` itself.
 */
export function fillShopSlot(sf: ShopfrontIntent, d: SlotDecision): ShopfrontIntent {
  if (d.use !== 'live' || !d.word) return sf;
  const note = `kit retail: live name "${d.liveName}" (${d.liveAsOf}) replaces the ${d.photoDate ?? 'undated'} strip's "${d.bakedName ?? 'no name'}"`;
  const board = sf.fasciaColour ?? sf.sign?.background ?? sf.colour;
  const sign = sf.sign
    ? {...sf.sign, text: d.word}
    : {text: d.word, textColour: lettersFor(sf.fascia ? board : sf.colour), ...(sf.fascia ? {} : {mount: 'glazing' as const}), span: 0.7};
  return {...sf, name: d.liveName, sign, evidence: sf.evidence ? `${sf.evidence}; ${note}` : note};
}

// ---------------------------------------------------------------------------------------------------------------------
// Corner and side faces.

export type P2 = [number, number];
/** A segment; a street's carries its name (lane shopfront-feedback-20261212: a BAG unit's street must be the side's). */
export interface Seg { a: P2; b: P2; name?: string }
/** `street`: the name of the street the side's nearest ray meets, when the street segments carry names. */
export interface SideFace { a: P2; b: P2; n: P2; lengthM: number; streetM: number; street?: string }

/** Distance along the ray (o, d unit) to segment s, or Infinity. */
export function rayHit(o: P2, d: P2, s: Seg): number {
  const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-12) return Infinity;
  const wx = s.a[0] - o[0], wy = s.a[1] - o[1];
  const t = (wx * ey - wy * ex) / den, u = (wx * d[1] - wy * d[0]) / den;
  return t > 0 && u >= 0 && u <= 1 ? t : Infinity;
}

export const SIDE_FACE = {
  /** A side face is at least this long (a 1.5 m corner splay or a pier is not a shopfront). */
  minLengthM: 3,
  /** |n . front| under this: at right angles to the front (a back wall has -1, the front +1). */
  maxFrontDot: 0.5,
  /** streetFronts.ts STREET_REACH_M. */
  reachM: 32,
};

/**
 * The footprint edges (metres, any planar frame) that face a street other than the front: at right angles to the front
 * normal, `minLengthM` long, and, from a quarter, half and three quarters along, a ray out of the wall meets a street
 * segment before any other building's wall (`obstacles` must not hold the pand's own edges).
 */
export function sideStreetFaces(rings: P2[][], frontNormal: P2, obstacles: readonly Seg[], streets: readonly Seg[], opts: Partial<typeof SIDE_FACE> = {}): SideFace[] {
  const o = {...SIDE_FACE, ...opts}, fl = Math.hypot(frontNormal[0], frontNormal[1]) || 1, out: SideFace[] = [];
  for (const ring of rings) {
    const pts = ring.length > 1 && ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : ring;
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sign = area > 0 ? 1 : -1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < o.minLengthM) continue;
      const n: P2 = [sign * dy / len, -sign * dx / len];
      if (Math.abs((n[0] * frontNormal[0] + n[1] * frontNormal[1]) / fl) >= o.maxFrontDot) continue;
      let best = Infinity, name: string | undefined;
      for (const f of [0.25, 0.5, 0.75]) {
        const p: P2 = [a[0] + dx * f + n[0] * 0.05, a[1] + dy * f + n[1] * 0.05];
        let street = Infinity, hitName: string | undefined;
        for (const s of streets) { const h = rayHit(p, n, s); if (h < street) { street = h; hitName = s.name; } }
        if (!(street <= o.reachM)) continue;
        const blocked = Math.min(Infinity, ...obstacles.map(s => rayHit(p, n, s)));
        if (blocked >= street && street < best) { best = street; name = hitName; }
      }
      if (Number.isFinite(best)) out.push({a, b, n, lengthM: +len.toFixed(2), streetM: +best.toFixed(2), ...(name ? {street: name} : {})});
    }
  }
  return out;
}

/** BAG/OSM ground use of a pand, as the block-face intake stores it (scripts/block-face/faces/<face>/uses.json). */
export interface PandGroundUse {
  groundUnits?: {address?: string; use?: string; areaM2?: number}[];
  osm?: {lngLat?: P2; tags?: Record<string, string>}[];
}

/** `photo-read-side`: a retail-slot pand's side a street photo read as shop or partial (scripts/kit-retail/kit-retail.ts). */
export type SideEvidence = 'osm-shop-on-side' | 'bag-shop-on-side-street' | 'bag-shop-corner' | 'photo-read-side';
const SHOP_USES = ['winkelfunctie', 'bijeenkomstfunctie'];
const isShopTag = (t: Record<string, string> | undefined) => !!t && !!(t.shop || ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'pharmacy', 'bank'].includes(t.amenity ?? '') || t.craft || t.office === 'estate_agent');

/** Segment distance. */
export function segDistance(p: P2, a: P2, b: P2): number {
  const ex = b[0] - a[0], ey = b[1] - a[1], l2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / l2));
  return Math.hypot(p[0] - (a[0] + ex * t), p[1] - (a[1] + ey * t));
}

/**
 * Lane shopfront-feedback-20261212 (TODO "Hudsonhof return drawn as a shop"): how far a side face's shop evidence
 * reaches. Pand 0363100012085815 (Jan Evertsenstraat 121-125, face evertsen-91-135) is a 94-unit courtyard block; the
 * Dirk node stands on its Mercatorplein side, 60-80 m from every side face, yet "nearer the side than the front" held
 * for four of them, so 115 m of residential ground floor (the 24 m Hudsonhof return among them) drew Dirk glass.
 *  - `osmReachM`: an OSM shop counts for a side only within this of it (retailHosting.ts FRONT_SNAP_M: a node sits by
 *    its entrance; the template front takes the same reach).
 *  - `cornerM`: a BAG unit has no position, so it wraps only onto a side that meets the front at a corner, its nearer
 *    end within this of the front (shopCornerWrap.ts WRAP_SKIP_M: the chamfer a corner shop's glass walks past).
 *  - `wrapM`: and only this far from that corner (shopCornerWrap.ts WRAP_MAX_M: the template front's corner wrap).
 */
export const SIDE_EVIDENCE = {osmReachM: 6, cornerM: 8, wrapM: 9} as const;

/** The side's end nearer the front, and its distance from the front segment. */
export function sideCorner(side: SideFace, front: Seg): {at: P2; m: number} {
  const da = segDistance(side.a, front.a, front.b), db = segDistance(side.b, front.a, front.b);
  return da <= db ? {at: side.a, m: da} : {at: side.b, m: db};
}

/**
 * Why a side face draws a shopfront, or null: an OSM shop of the pand within SIDE_EVIDENCE.osmReachM of that face and
 * nearer it than the front; a BAG shop unit addressed on another street than the front (the side's own street, when
 * known); or a BAG shop unit in a corner
 * pand whose front is a shop (the shop wraps the corner, PC Hooftstraat 29 / Hobbemastraat). The two BAG reasons hold
 * only for a side meeting the front (SIDE_EVIDENCE.cornerM). `toPlane` maps the OSM lng/lat into the faces' frame.
 * `reach` null: no reach (a side the panorama read shows as shop, sideFaceReads.ts, is the photo's to bound).
 */
export function sideShopEvidence(side: SideFace, front: Seg, frontStreet: string, use: PandGroundUse | undefined, frontIsShop: boolean, toPlane: (lngLat: P2) => P2, reach: typeof SIDE_EVIDENCE | null = SIDE_EVIDENCE): SideEvidence | null {
  if (!use) return null;
  for (const o of use.osm ?? []) {
    if (!o.lngLat || !isShopTag(o.tags)) continue;
    const p = toPlane(o.lngLat), d = segDistance(p, side.a, side.b);
    if ((!reach || d <= reach.osmReachM) && d + 0.5 < segDistance(p, front.a, front.b)) return 'osm-shop-on-side';
  }
  if (reach && sideCorner(side, front).m > reach.cornerM) return null;
  const shops = (use.groundUnits ?? []).filter(u => SHOP_USES.includes(u.use ?? ''));
  // With a reach, a unit on another street counts for a side that faces that street (when the side's street is known).
  if (shops.some(u => u.address && !u.address.startsWith(frontStreet) && (!reach || !side.street || u.address.startsWith(side.street)))) return 'bag-shop-on-side-street';
  if (shops.length && frontIsShop) return 'bag-shop-corner';
  return null;
}

/** A photographed wall (wall-windows.json, landmarks/wallOpenings.ts WindowWall) as far as this test needs it. */
export interface GlassWall { at: [number, number]; bearing: number; rows: {kind?: string}[] }
/**
 * Whether a photographed wall with shop glass (`kind: "shop"` rows, the windowless-walls lane) already stands on this
 * side face: its anchor within `nearM` of the side and its bearing within `gapDeg` of the side's outward normal. Such a
 * side keeps the photo glass and takes no kit corner shop, or the two would stand in one another.
 */
export function sideHasShopGlass(side: SideFace, walls: readonly GlassWall[], toPlane: (lngLat: P2) => P2, nearM = 2.5, gapDeg = 25): boolean {
  const b = (Math.atan2(side.n[0], side.n[1]) * 180 / Math.PI + 360) % 360;
  return walls.some(w => w.rows.some(r => r.kind === 'shop') && Math.abs(((w.bearing - b) % 360 + 540) % 360 - 180) <= gapDeg && segDistance(toPlane(w.at), side.a, side.b) <= nearM);
}

/**
 * The side face as far as its evidence reaches: an OSM shop's side whole (the node stands on it); a BAG reason's side
 * the SIDE_EVIDENCE.wrapM from its corner with the front (null when that leaves under 2.6 m, cornerShop's minimum).
 */
export function sideShopExtent<S extends SideFace>(side: S, front: Seg, why: SideEvidence): S | null {
  if (why === 'osm-shop-on-side' || side.lengthM <= SIDE_EVIDENCE.wrapM) return side;
  const {at} = sideCorner(side, front), far = at === side.a ? side.b : side.a, len = Math.hypot(far[0] - at[0], far[1] - at[1]) || 1;
  const end: P2 = [at[0] + (far[0] - at[0]) * SIDE_EVIDENCE.wrapM / len, at[1] + (far[1] - at[1]) * SIDE_EVIDENCE.wrapM / len];
  return at === side.a ? {...side, b: end, lengthM: SIDE_EVIDENCE.wrapM} : {...side, a: end, lengthM: SIDE_EVIDENCE.wrapM};
}

export function osmCheckDateOf(use: PandGroundUse | undefined): string | null {
  return (use?.osm ?? []).map(o => o.tags?.check_date ?? o.tags?.['survey:date']).filter((d): d is string => !!d && DATE.test(d)).map(d => DATE.exec(d)![1]).sort().at(-1) ?? null;
}

/** What the compile hook needs per pand (prepared by scripts/kit-retail/kit-retail.ts from the data files). */
export interface KitRetailPand {
  live: LiveShop | null;
  /** Side faces in RD metres that draw a shopfront, with the reason. */
  sides: (SideFace & {why: SideEvidence})[];
  /**
   * The pand carries a retail slot (buildingRecipe/retailSlot.ts): its front is the live retail-bay layer's, and `sides`
   * holds only the side street faces a street photo read as shop or partial (note 1965242d, "let retail wrap around
   * corners"). The corner shop letters no name: the live tenant changes, the baked side would not.
   */
  slotSides?: true;
}
export interface KitRetailInput {
  pands: Map<string, KitRetailPand>;
  /**
   * Tenant dress (lane shop-kit-dress-20261211, feedback triage R2): the live row's chain look by chain key. When given, a
   * pand whose live row is a chain (Ekoplaza, Intertoys) letters its one baked sign slot in the chain's fascia and letter
   * colours and word, and paints a baked awning in the chain's awning colour (`dressShopSlot`). Absent = unchanged.
   */
  dress?: (chainKey: string) => ChainLook | undefined;
  /**
   * Lane shop-tenant-data-20261211 (coordinator 12-12, note 3f545a9d: on Kinkerstraat 224-242 only Sun City is lettered):
   * the strip read a shop's name but no sign (Asian King, Cartagena), or no name at all, so the kit board is blank.
   * When set, every baked shopfront with no sign is lettered (`letterBlankSlot`): with its own read name, else the live
   * row's whole name (`names`) or word; a live-fresher name takes the whole name too. Absent = unchanged.
   */
  letterBlank?: boolean;
}

/** A chain's board as the street template draws it (retailChains.ts RetailChain: fascia, letters, awning, word). */
export interface ChainLook { word: string; fascia: string; letters: string; awning?: string }

const lumaOf = (hex: string) => { const v = parseInt(hex.slice(1), 16); return (0.2126 * (v >> 16 & 255) + 0.7152 * (v >> 8 & 255) + 0.0722 * (v & 255)) / 255; };
/** Letters that differ from their board by less than this luma do not read (retailChainBoards.ts CHAIN_BOARD.minContrast). */
export const KIT_LETTER_CONTRAST = 0.35;
/**
 * The chain board the kit dress letters (lane shop-tenant-data-20261211, note 989a4987: Intertoys' kit board drew pale
 * grey with black letters, unreadable). The kit draws the chain's word, never its logo, so the street template's board
 * (the logo cell's ground) is not enough: the board is the chain's measured one where a panorama read exists
 * (retailChainBoards.ts measuredBoard), else the game's drawn board (retailChainLook.ts effectiveChainLook); letters the
 * measured ink, else the table's, whichever reads on that board, else black or white (lettersFor). Of the table's 193
 * chains, 12 letter within KIT_LETTER_CONTRAST of their board (Intertoys, Rituals, KFC, Dunkin', ...).
 */
export function kitChainLook(chain: ChainLook, measured?: {fascia: string; letters?: string}): ChainLook {
  const fascia = measured?.fascia ?? chain.fascia;
  const reads = (ink: string | undefined) => !!ink && /^#[0-9a-f]{6}$/i.test(ink) && Math.abs(lumaOf(ink) - lumaOf(fascia)) >= KIT_LETTER_CONTRAST;
  const letters = reads(measured?.letters) ? measured!.letters! : reads(chain.letters) ? chain.letters : lettersFor(fascia);
  return {...chain, fascia, letters};
}

/** A fabric awning with no measured extent covers the shop zone, not the whole front (`awning.fit: 'shop'`, feedback 340ca81f). */
export function fitShopAwning<S extends ShopfrontIntent | undefined>(sf: S): S {
  const a = sf?.awning;
  if (!sf || !a || a.extent || a.fit || a.style === 'rigid' || a.style === 'none' || !(sf.bays || sf.residentialDoor || sf.shopShare !== undefined)) return sf;
  return {...sf, awning: {...a, fit: 'shop' as const}};
}

/**
 * The kit's baked shopfront in the live chain's colours: fascia board and sign background = chain fascia, letters = chain
 * letters, the sign reads the chain's word (when the kit's glyphs can letter it), a baked awning takes the chain's awning
 * colour. Geometry (pui, glazing, doors, sign mount and span, awning extent) stays the strip's. Returns `sf` itself when
 * nothing changes. A front with no fascia and no sign is left alone: the kit has no board to paint.
 */
export function dressShopSlot(sf: ShopfrontIntent, chainKey: string, chain: ChainLook): ShopfrontIntent {
  if (!sf.fascia && !sf.sign) return sf;
  const word = signTextOf(chain.word) ?? sf.sign?.text;
  if (!word) return sf;
  const fascia = chain.fascia.toLowerCase(), letters = chain.letters.toLowerCase();
  const sign = {...(sf.sign ?? {span: 0.7}), text: word, textColour: letters, background: fascia};
  const awning = sf.awning && chain.awning ? {...sf.awning, colour: chain.awning.toLowerCase()} : sf.awning;
  const note = `kit dress: chain ${chainKey} board ${fascia}/${letters}${awning !== sf.awning ? `, awning ${awning!.colour}` : ''}`;
  return {...sf, ...(sf.fascia ? {fasciaColour: fascia} : {}), sign, ...(awning ? {awning} : {}), evidence: sf.evidence ? `${sf.evidence}; ${note}` : note};
}

/** The text a blank board takes: the strip's own read name, else (one live business on the pand) the live whole name or
 *  word; null when neither letters, or the strip saw a logo-only sign. */
export function blankBoardText(sf: ShopfrontIntent, live: LiveShop | null, ownSlot: boolean): string | null {
  if (sf.sign || LOGO_ONLY.test(sf.evidence ?? '')) return null;
  const own = sf.name ? signTextOf(sf.name) : null;
  if (own) return own;
  if (!ownSlot || !live) return null;
  return (live.full ? signTextOf(live.full) : null) ?? (live.word && nameKey(live.word).length >= 3 ? signTextOf(live.word) : null);
}

/** A sign on a baked shopfront that has none: the kit's board (or its glass, with no fascia) lettered in black or white,
 *  whichever reads. Geometry and colours stay the strip's. */
export function letterBlankSlot(sf: ShopfrontIntent, text: string): ShopfrontIntent {
  const board = sf.fasciaColour ?? sf.colour;
  const note = `kit retail: blank board lettered "${text}"`;
  return {...sf, sign: {text, textColour: lettersFor(sf.fascia ? board : sf.colour), ...(sf.fascia ? {} : {mount: 'glazing' as const}), span: 0.7},
    evidence: sf.evidence ? `${sf.evidence}; ${note}` : note};
}

/** One pand's slot decision over its fronts: one live business per pand, so a pand with two baked shops keeps both. */
export function decidePand<F extends {shopfront?: ShopfrontIntent}>(fronts: readonly F[], live: LiveShop | null, groundFloorDate: string | null | undefined, rejectedOsm?: string): {decision: SlotDecision; front: number} {
  const shops = fronts.map((f, k) => ({f, k})).filter(x => x.f.shopfront);
  if (shops.length !== 1) return {decision: {use: 'baked', why: shops.length ? 'multi-shop' : 'no-shopfront', bakedName: shops.map(x => bakedNameOf(x.f.shopfront)).filter(Boolean).join(' | ') || undefined, liveAsOf: live?.asOf ?? null, ...(live?.word ? {liveName: live.word} : {})}, front: -1};
  const sf = shops[0].f.shopfront!;
  return {decision: decideShopSlot(sf, live, photoDateOf(sf, groundFloorDate), rejectedOsm), front: shops[0].k};
}

/** The intents with the live names in their slots; the same objects where nothing changes (byte-identical compile). */
/** True when any front of the pand carries a `retailSlot` (an architectural void the live retail-bay layer fills). */
export const hasRetailSlot = (intent: {fronts: readonly {retailSlot?: unknown}[]}): boolean => intent.fronts.some(f => f.retailSlot !== undefined);

export function fillIntentSlots<I extends {pandId: string; fronts: {shopfront?: ShopfrontIntent; retailSlot?: unknown}[]}>(intents: I[], dates: (pandId: string) => string | null | undefined, input: KitRetailInput, rejectedOsm?: (pandId: string) => string | undefined): {intents: I[]; decisions: Map<string, SlotDecision>} {
  const decisions = new Map<string, SlotDecision>();
  const out = intents.map(intent => {
    // A pand carrying a retail slot (buildingRecipe/retailSlot.ts) is the live retail-bay layer's: no kit sign, dress or corner shop.
    if (hasRetailSlot(intent)) return intent;
    const p = input.pands.get(intent.pandId);
    const live = p?.live ?? null;
    const picked = decidePand(intent.fronts, live, dates(intent.pandId), rejectedOsm?.(intent.pandId)), front = picked.front;
    // The whole name (`names`) where the live name wins: "JAN PIETER IJSJE", not its board word.
    const full = input.letterBlank && picked.decision.use === 'live' && live?.full ? signTextOf(live.full) : null;
    const decision = full ? {...picked.decision, word: full, liveName: live!.full} : picked.decision;
    decisions.set(intent.pandId, decision);
    const chainKey = p?.live?.chainKey, chain = chainKey && input.dress ? input.dress(chainKey) : undefined;
    // The fronts the chain dresses: the slot's front, or on a multi-shop pand (Intertoys, Bilderdijkstraat 135-139, a
    // shop on two fronts) every baked shopfront whose name agrees with the chain's.
    const dressAt = new Set(!chain ? [] : front >= 0 ? [front] : intent.fronts.flatMap((f, k) => (f.shopfront && (namesAgree(bakedNameOf(f.shopfront), chain.word) || namesAgree(bakedNameOf(f.shopfront), p?.live?.word)) ? [k] : [])));
    // The dress also snaps every baked fabric awning without a measured extent to its shop zone (fitShopAwning).
    const snap = !!input.dress && intent.fronts.some(f => fitShopAwning(f.shopfront) !== f.shopfront);
    const shopCount = intent.fronts.filter(f => f.shopfront).length;
    const blank = (sf: ShopfrontIntent | undefined, k: number) => input.letterBlank && sf ? blankBoardText(sf, live, shopCount === 1 && k === front) : null;
    if (decision.use !== 'live' && !dressAt.size && !snap && !intent.fronts.some((f, k) => blank(f.shopfront, k))) return intent;
    return {...intent, fronts: intent.fronts.map((f, k) => {
      const own = input.dress && f.shopfront ? fitShopAwning(f.shopfront) : f.shopfront;
      const slot = k === front ? fillShopSlot(own!, decision) : own;
      const text = blank(slot, k), filled = text ? letterBlankSlot(slot!, text) : slot;
      const out = dressAt.has(k) ? dressShopSlot(filled!, chainKey!, chain!) : filled;
      return out === f.shopfront ? f : {...f, shopfront: out};
    })};
  });
  return {intents: out, decisions};
}
