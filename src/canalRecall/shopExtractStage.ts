// Lane shopdata-20261217 (feedback triage 2026-12-17, lane 2 "shop data", 33 notes): join rules applied to the published
// shop-templates extract to stage a corrected one. Each step fixes a class of note at its join, never one shop:
//
//   restoreStaleness  The `stale` / `staleSure` / `gapSure` maps (retailStaleness.ts) were missing from the published
//                     extract: build-templates.ts rewrites the stage from scratch and staleness.ts --stage had not been
//                     re-run after it, so every swap the staleness score had settled (Bilder & de Clercq -> Fest,
//                     IJscuypje De Clercqstraat -> Cheech & Chong's, Flowers & Powers, the Jan Pieter IJsje gap fill) was
//                     lost. Notes 2d5109da, 9d0e94b4, ed8e0628, 4c8f913e. build-templates.ts now carries them forward too.
//   joinWords         signWord turns punctuation into a space, so a possessive or stylised name lettered a lone letter:
//                     RAM S ROTI, FAT PHILL S, "Balanz~S" -> BALANZ S (note 62dfcbce read it as a cut sign). The lone S
//                     joins its word; an elided l' / d' goes (L ENCADREUR -> ENCADREUR).
//   refineFromFsq     Trades OSM's tag loses: a row's own business in Foursquare (same name, within MATCH_FSQ_M) whose
//                     category is a luggage store, a yoga or pilates studio, a carpet store, children's clothing, or a
//                     simit bakery takes that trade's template (shopKinds2.ts refinedTemplateForFsq). Notes 78ec4674,
//                     6bc0a2d5, 62dfcbce, ab430234, 0cfdfeb7.
//   seatMissing       unitTenants.ts's `missing` list (a business two fresh sources agree on at a BAG unit, on a pand
//                     with no row) was a review list only: it is seated as a row at the unit's point when its category
//                     names a template. Note 91bd835d (Jantje / Meneer van Galen). Rows go on the `fsq` list, so
//                     `?retailFsq=0` drops them with the other second-source rows.
//   primaryByArea     A pand's one row went to whichever business won hosting, so a 71 m2 snack bar held the front of
//                     an 866 m2 supermarket (Snackcorner over Ekoplaza, fc1fd29c) and a bakery the corner café
//                     (Louf over Binnenvisser, d1ee9058). The row goes to the unit business on the largest BAG unit when
//                     it is at least AREA_RATIO times the row's and AREA_MIN_M2.
//   chainDuplicates   markDuplicates (retailStaleness.ts) skips chains, so a chain drawn on a second pand near its
//                     branch was never caught (two Stach fronts on Nieuwe Spiegelstraat, 6a3bae59). A chain row whose
//                     own pand holds none of the chain's addresses, while another row of the chain within CHAIN_DUP_M
//                     holds one, is dropped.
//
// Pure: scripts/retail-ground/stage-shop-fixes.ts stages with it; shopExtractStage.test.ts pins every reported shop.

import { parseGroundAddress, sameGroundAddress, looseSameName, type GroundAddress } from './retailStaleness.js';
import { sameName } from './retailSources.js';
import { CHAIN_TEMPLATES, templateForTags } from './retailTemplates.js';
import { fsqTags } from './retailFsq.js';
import { refinedTemplateForFsq, refinedTemplateForTags } from './shopKinds2.js';
import { fullSignWord } from './shopTrades.js';
import type { ShopTemplateExtract } from './shopfronts.js';

export type FsqPlace = [string, string, number, number, string | null, number[], string | null, string | null];
export type FsqFile = { labels: string[]; places: FsqPlace[] };
export type BagUnit = [number, number, string, string, number, number, number, number, string];
export type BagUnits = { streets: string[]; uses: string[]; units: BagUnit[] };
export type MissingTenant = { unit: string; pand: string; name: string; sign: string; category?: string; freshness: number; lastSeen?: string; sources: string[]; row: string | null };
export type StaleMaps = Pick<ShopTemplateExtract, 'stale' | 'staleSure' | 'gapSure'>;
export type Row = ShopTemplateExtract['buildings'][string];

/** A Foursquare record names a row's business within this (m). */
export const MATCH_FSQ_M = 40;
/** A Foursquare record counts as current from this refresh date (a trade outlives a refresh; the year before FSQ_FRESH_FROM). */
export const FSQ_TRADE_FROM = '2023-01-01';
export const AREA_RATIO = 1.5, AREA_MIN_M2 = 120;
/** BAG files kiosks, parking and placeholder units at 1 m2: below this an area says nothing. */
export const AREA_PLACEHOLDER_M2 = 10;
/** The looser name match (looseSameName: one edit, a shared prefix) counts only this close (m). */
export const LOOSE_M = 15;
/** One business by name: sameName anywhere in range, looseSameName only within LOOSE_M (Orchidee Beauty Care is not CORE 40). */
export const nameMatch = (word: string, name: string, d: number): boolean => sameName(word, name) || (d <= LOOSE_M && looseSameName(word, name))
  || CHAIN_RENAMES.some(c => sameName(word, c.now) && sameName(name, c.was));
/** Chains renamed since a source last saw a branch: the old name in Foursquare is the new chain's branch. */
export const CHAIN_RENAMES: ReadonlyArray<{ was: string; now: string; source: string }> = [
  // OSM letters the Haarlemmerstraat 165 branch Ekoplaza; Foursquare (refreshed 2026-11) still files it as Marqt. Marqt's
  // stores went to Ekoplaza's owner in 2023 and were rebranded (note fc1fd29c, "primarily a marqt/ekoplaza").
  { was: 'Marqt', now: 'Ekoplaza', source: 'feedback fc1fd29c; OSM vs FSQ at Haarlemmerstraat 165' },
];
export const CHAIN_DUP_M = 40;
/** Rows within this of each other are one span of a business, never a duplicate (m). */
export const SPAN_M = 15;

export const distM = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot((a[0] - b[0]) * 67967, (a[1] - b[1]) * 111320);

export type StageLog = { step: string; pand: string; was: string; now: string; why: string };

/** A small grid over FSQ places so each row looks only near itself. */
export class FsqIndex {
  private cells = new Map<string, FsqPlace[]>();
  constructor(readonly file: FsqFile) { for (const p of file.places) { const k = this.key(p[3], p[2]); (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(p); } }
  private key(lng: number, lat: number) { return `${Math.floor(lng / 0.001)}|${Math.floor(lat / 0.0007)}`; }
  near(lng: number, lat: number, m: number): Array<{ p: FsqPlace; d: number; labels: string[] }> {
    const out: Array<{ p: FsqPlace; d: number; labels: string[] }> = [];
    const cx = Math.floor(lng / 0.001), cy = Math.floor(lat / 0.0007);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of this.cells.get(`${cx + i}|${cy + j}`) ?? []) {
      const d = distM([p[3], p[2]], [lng, lat]);
      if (d <= m) out.push({ p, d, labels: p[5].map(x => this.file.labels[x]) });
    }
    return out.sort((a, b) => a.d - b.d);
  }
}

/** BAG units by ground-floor address and by pand. */
export class BagIndex {
  readonly byPand = new Map<string, Array<{ addr: GroundAddress; m2: number; at: [number, number]; use: string }>>();
  private byKey = new Map<string, { pands: string[]; m2: number; at: [number, number] }>();
  constructor(readonly bag: BagUnits) {
    for (const [si, nr, letter, toev, use, m2, lng, lat, pands] of bag.units) {
      if (/^\d/.test(toev ?? '')) continue; // an upper floor
      const addr = parseGroundAddress(bag.streets[si], `${nr}${letter ?? ''}`);
      if (!addr) continue;
      const ids = pands.split(',').filter(Boolean).map(p => `NL.IMBAG.Pand.${p}`);
      const u = { addr, m2, at: [lng, lat] as [number, number], use: bag.uses[use] ?? '' };
      for (const id of ids) (this.byPand.get(id) ?? this.byPand.set(id, []).get(id)!).push(u);
      this.byKey.set(`${addr.street}|${addr.nr}|${addr.letter}`, { pands: ids, m2, at: u.at });
    }
  }
  /** The unit an address names: exact, else (no letter) the number's letterless unit. */
  unit(addr: GroundAddress | null): { pands: string[]; m2: number; at: [number, number] } | undefined {
    if (!addr || addr.upper) return undefined;
    return this.byKey.get(`${addr.street}|${addr.nr}|${addr.letter}`) ?? (addr.letter ? undefined : this.byKey.get(`${addr.street}|${addr.nr}|`));
  }
}

const tplName = (ext: ShopTemplateExtract, i: number): string => ext.templates[i] ?? `#${i}`;
const tplIndex = (ext: ShopTemplateExtract, t: string): number => { let i = ext.templates.indexOf(t); if (i < 0) { ext.templates.push(t); i = ext.templates.length - 1; } return i; };
/** The word a row letters: the `names` map's full word, else the staged word. */
export const rowWord = (ext: ShopTemplateExtract, pand: string): string => ext.names?.[pand] ?? ext.buildings[pand]?.[3] ?? '';
const isChainRow = (ext: ShopTemplateExtract, r: Row): string | null => {
  const t = tplName(ext, r[0]);
  if ((CHAIN_TEMPLATES as readonly string[]).includes(t)) return t;
  return r[3]?.startsWith('@') ? r[3].slice(1) : null;
};

/** Step 1: the staleness maps, for the pands that still have a row. */
export function restoreStaleness(ext: ShopTemplateExtract, st: StaleMaps): { stale: number; staleSure: number; gapSure: number; noRow: number } {
  const stale: NonNullable<ShopTemplateExtract['stale']> = {};
  let noRow = 0;
  for (const [p, v] of Object.entries(st.stale ?? {})) { if (ext.buildings[p]) stale[p] = v; else noRow++; }
  const keep = (l?: readonly string[]) => (l ?? []).filter(p => stale[p]);
  ext.stale = stale; ext.staleSure = keep(st.staleSure); ext.gapSure = keep(st.gapSure);
  if (!Object.keys(stale).length) { delete ext.stale; delete ext.staleSure; delete ext.gapSure; }
  return { stale: Object.keys(stale).length, staleSure: ext.staleSure?.length ?? 0, gapSure: ext.gapSure?.length ?? 0, noRow };
}

/** The sign word with a possessive or stylised lone S joined to its word and an elided l' / d' dropped. */
export function joinedWord(word: string): string {
  if (!word || word.startsWith('@')) return word;
  return word.replace(/^[LD] (?=[A-Z]{3})/, '').replace(/([A-Z0-9]) S(?= |$)/g, '$1S');
}
/** Step 2: lone letters in row and unit words. */
export function joinWords(ext: ShopTemplateExtract, log: StageLog[]): number {
  let n = 0;
  for (const [p, r] of Object.entries(ext.buildings)) {
    const w = rowWord(ext, p), j = joinedWord(w);
    if (j !== w && r) { ext.names ??= {}; ext.names[p] = j; log.push({ step: 'joinWords', pand: p, was: w, now: j, why: 'lone letter' }); n++; }
  }
  for (const [p, us] of Object.entries(ext.units ?? {})) for (const u of us) {
    const j = joinedWord(u[5] ?? '');
    if (j !== (u[5] ?? '')) { log.push({ step: 'joinWords', pand: p, was: `unit ${u[5]}`, now: j, why: 'lone letter' }); u[5] = j; n++; }
  }
  return n;
}

/** Step 3: trades Foursquare names that OSM's tag lost. */
export function refineFromFsq(ext: ShopTemplateExtract, fsq: FsqIndex, log: StageLog[]): number {
  let n = 0;
  for (const [p, r] of Object.entries(ext.buildings)) {
    const w = rowWord(ext, p);
    if (!w || isChainRow(ext, r)) continue;
    const cur = ext.refine?.[p] ?? ext.trade?.[p] ?? tplName(ext, r[0]);
    const hit = fsq.near(r[1], r[2], MATCH_FSQ_M).find(h => !h.p[7] && (h.p[6] ?? '') >= FSQ_TRADE_FROM && nameMatch(w, h.p[1], h.d) && refinedTemplateForFsq(h.p[1], h.labels));
    // OSM's name alone can say it (Simit Paleis is a restaurant in Foursquare too).
    const t = hit ? refinedTemplateForFsq(hit.p[1], hit.labels) : refinedTemplateForTags({ name: w, amenity: /^(eatery|takeaway|doner|restaurant|fastFood|cafe|coffeeBar|famHoreca)$/.test(cur) ? 'restaurant' : '' });
    if (!t || t === cur || (t !== 'turkishBakery' && !hit)) continue;
    ext.refine ??= {}; ext.refine[p] = t; n++;
    log.push({ step: 'refineFromFsq', pand: p, was: `${cur} ${w}`, now: t, why: hit ? `fsq:${hit.p[0]} ${hit.p[1]} (${hit.labels[0]})` : 'name' });
  }
  return n;
}

// The register's horeca categories that keep a street front (staleness.ts LICENCE_TAGS / SPEC_TAGS).
const LICENCE_TAGS: Record<string, Record<string, string>> = {
  'Café': { amenity: 'bar' }, Restaurant: { amenity: 'restaurant' }, Eethuis: { amenity: 'restaurant' }, 'Eetcafé': { amenity: 'restaurant' }, Fastfood: { amenity: 'fast_food' },
  'Fastfood restaurant': { amenity: 'fast_food' }, Snackbar: { amenity: 'fast_food' }, Cafetaria: { amenity: 'fast_food' }, Grillroom: { amenity: 'fast_food' }, Afhaalrestaurant: { amenity: 'fast_food' },
  Broodjeszaak: { amenity: 'fast_food', cuisine: 'sandwich' }, Lunchroom: { amenity: 'cafe' }, Koffiehuis: { amenity: 'cafe' }, Tearoom: { amenity: 'cafe' }, IJssalon: { amenity: 'ice_cream' }, Coffeeshop: { shop: 'cannabis' },
};
/** OSM-style tags for a fused tenant's category (an FSQ path, `shop=x` / `amenity=x`, or a licence category), or null. */
export function tenantTags(name: string, category: string | undefined): Record<string, string> | null {
  if (!category) return null;
  if (category.includes(' > ')) return fsqTags(name, [category]);
  const kv = /^(shop|amenity|leisure|craft|healthcare)=(.+)$/.exec(category);
  if (kv) return { [kv[1]]: kv[2], name };
  return LICENCE_TAGS[category] ? { ...LICENCE_TAGS[category], name } : null;
}
/** Step 4: the businesses two fresh sources agree on at a BAG unit of a pand with no row. */
export function seatMissing(ext: ShopTemplateExtract, missing: readonly MissingTenant[], bag: BagIndex, log: StageLog[]): number {
  let n = 0;
  const fsqList = new Set(ext.fsq ?? []);
  for (const m of missing) {
    if (ext.buildings[m.pand]) continue;
    const tags = tenantTags(m.name, m.category);
    const t = tags && templateForTags(tags);
    if (!t) continue;
    const unit = bag.unit(parseGroundAddress(m.unit));
    const at = unit?.at ?? bag.byPand.get(m.pand)?.[0]?.at;
    if (!at) continue;
    ext.buildings[m.pand] = [tplIndex(ext, t), at[0], at[1], m.sign || fullSignWord(m.name)];
    const refine = refinedTemplateForTags(tags!) ?? (m.category?.includes(' > ') ? refinedTemplateForFsq(m.name, [m.category]) : null);
    if (refine) { ext.refine ??= {}; ext.refine[m.pand] = refine; }
    fsqList.add(m.pand); n++;
    log.push({ step: 'seatMissing', pand: m.pand, was: '-', now: `${t}${refine ? `/${refine}` : ''} ${m.sign}`, why: `${m.unit}: ${m.sources.join('+')} ${m.category ?? ''}` });
  }
  ext.fsq = [...fsqList];
  return n;
}

/** The BAG unit area a named business holds on `pand`: its Foursquare address (same name, within MATCH_FSQ_M) on one of the pand's units. */
function areaOf(word: string, pand: string, near: [number, number], fsq: FsqIndex, bag: BagIndex): number | undefined {
  if (!word || word.startsWith('@')) return undefined;
  const units = bag.byPand.get(pand) ?? [];
  for (const h of fsq.near(near[0], near[1], MATCH_FSQ_M + 20)) {
    if (h.p[7] || !h.p[4] || !nameMatch(word, h.p[1], h.d)) continue;
    const a = parseGroundAddress(h.p[4]);
    const u = a && units.find(x => sameGroundAddress(x.addr, a));
    if (u) return u.m2 >= AREA_PLACEHOLDER_M2 ? u.m2 : undefined;
  }
  return undefined;
}
/** Step 5: the row goes to the business on the pand's largest BAG unit. */
export function primaryByArea(ext: ShopTemplateExtract, fsq: FsqIndex, bag: BagIndex, log: StageLog[]): number {
  let n = 0;
  for (const [p, us] of Object.entries(ext.units ?? {})) {
    const r = ext.buildings[p];
    if (!r || us.length < 2 || ext.spans?.[p]) continue;
    const w = rowWord(ext, p);
    const own = areaOf(r[3] ?? w, p, [r[1], r[2]], fsq, bag) ?? areaOf(w, p, [r[1], r[2]], fsq, bag);
    if (own === undefined) continue;
    let best: { u: (typeof us)[number]; m2: number } | undefined;
    for (const u of us) {
      if (!u[5] || u[5] === r[3] || u[5] === w || looseSameName(u[5], w)) continue;
      const m2 = areaOf(u[5], p, [(u[1] + u[3]) / 2, (u[2] + u[4]) / 2], fsq, bag);
      if (m2 !== undefined && (!best || m2 > best.m2)) best = { u, m2 };
    }
    if (!best || best.m2 < AREA_MIN_M2 || best.m2 < own * AREA_RATIO) continue;
    const u = best.u;
    ext.buildings[p] = [u[0], +((u[1] + u[3]) / 2).toFixed(7), +((u[2] + u[4]) / 2).toFixed(7), u[5]] as Row;
    if (r[4] === 1) ext.buildings[p][4] = 1;
    for (const k of ['trade', 'names', 'refine'] as const) if (ext[k]?.[p]) delete ext[k]![p];
    if (ext.stale?.[p]) { delete ext.stale[p]; ext.staleSure = ext.staleSure?.filter(x => x !== p); ext.gapSure = ext.gapSure?.filter(x => x !== p); }
    n++;
    log.push({ step: 'primaryByArea', pand: p, was: `${tplName(ext, r[0])} ${w} (${own} m2)`, now: `${tplName(ext, u[0])} ${u[5]} (${best.m2} m2)`, why: 'largest BAG unit' });
  }
  return n;
}

/** Step 6: a chain row on a pand none of the chain's addresses names, beside a row of the chain on its address. */
export function chainDuplicates(ext: ShopTemplateExtract, fsq: FsqIndex, bag: BagIndex, log: StageLog[]): number {
  const rows = Object.entries(ext.buildings).flatMap(([p, r]) => { const c = isChainRow(ext, r); return c ? [{ p, r, c }] : []; });
  const drop = new Set<string>();
  for (const a of rows) {
    const mates = rows.filter(b => b.c === a.c && distM([a.r[1], a.r[2]], [b.r[1], b.r[2]]) <= CHAIN_DUP_M);
    if (mates.length < 2) continue;
    // The chain's own addresses near by (Foursquare, open), as BAG units and their pands.
    const homes = new Set<string>();
    for (const h of fsq.near(a.r[1], a.r[2], CHAIN_DUP_M + 30)) {
      if (h.p[7] || !h.p[4] || !sameName(a.c.replace(/-/g, ' '), h.p[1])) continue;
      for (const pd of bag.unit(parseGroundAddress(h.p[4]))?.pands ?? []) homes.add(pd);
    }
    if (!homes.size || homes.has(a.p)) continue;
    // Kept: a mate on a home pand, or within SPAN_M of one (a span over the next pand).
    const kept = mates.filter(b => homes.has(b.p));
    if (!kept.length || kept.some(b => distM([a.r[1], a.r[2]], [b.r[1], b.r[2]]) <= SPAN_M)) continue;
    drop.add(a.p);
    log.push({ step: 'chainDuplicates', pand: a.p, was: `${tplName(ext, a.r[0])} ${a.r[3] ?? ''}`.trim(), now: '-', why: `${a.c} is at ${kept.map(b => b.p.slice(-8)).join(',')} by its address` });
  }
  for (const p of drop) {
    delete ext.buildings[p];
    for (const k of ['trade', 'names', 'refine', 'stale', 'spans', 'units', 'boards', 'bikes', 'awnings'] as const) if ((ext as Record<string, unknown>)[k] && (ext[k] as Record<string, unknown>)[p]) delete (ext[k] as Record<string, unknown>)[p];
  }
  return drop.size;
}

export type StageInputs = { staleness: StaleMaps; fsq: FsqFile; bag: BagUnits; missing: readonly MissingTenant[] };
/** Every step, in order, on a deep copy of `published`. */
export function stageShopExtract(published: ShopTemplateExtract, inp: StageInputs): { ext: ShopTemplateExtract; log: StageLog[]; counts: Record<string, number> } {
  const ext = JSON.parse(JSON.stringify(published)) as ShopTemplateExtract;
  const log: StageLog[] = [];
  const fsq = new FsqIndex(inp.fsq), bag = new BagIndex(inp.bag);
  const st = restoreStaleness(ext, inp.staleness);
  const counts: Record<string, number> = { staleRestored: st.stale, staleSure: st.staleSure, gapSure: st.gapSure, staleNoRow: st.noRow };
  counts.chainDuplicates = chainDuplicates(ext, fsq, bag, log);
  counts.primaryByArea = primaryByArea(ext, fsq, bag, log);
  counts.seatMissing = seatMissing(ext, inp.missing, bag, log);
  counts.refineFromFsq = refineFromFsq(ext, fsq, log);
  counts.joinWords = joinWords(ext, log);
  return { ext, log, counts };
}
