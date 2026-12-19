/**
 * Bespoke slots (the 2D sweep of 2026-12-18; owner: "get rid of all the 2d storefront looks"; driver
 * scripts/block-face/bespoke-slot-migrate.ts). The retail-slot migration (retailSlotMigrate.ts) left 167 block-face
 * shopfronts baked on purpose (`bespokeReasons`: a measured luxury display, a drawn brand logo, an arched head, a house
 * with a historic ground front). This decides, per bespoke front, whether it is handed to the live layer:
 *
 * - `retail-slot`: the front becomes an open retail bay (retailSlotMigrate.ts `slotOfShopfront`) and the live layer
 *   draws today's tenant into it: a brand logo whose business is not the live tenant, on a front a slot can express;
 *   and a construction hoarding or an empty, to-let shop read off the photo (the hoarding is not architecture, and its
 *   colour is not the pui's: no paint hint), when the pand has a named live tenant.
 * - `keep`: the front stays exactly as it is, with the reason. A front a slot cannot express (an arched head, a
 *   historic ground front, a `bespoke` display); a logo with no named live record or of the live tenant; a hoarding or
 *   empty shop on a pand with no named live tenant (the live layer would draw its vacant front, a black void:
 *   PC Hooftstraat 45, frame 2026-12-18).
 *
 * (A lit-room variant for the kept fronts, `shopfront.room`, was tried on lane/2d-i and rejected: it read emptier than
 * the dressed fronts it replaced.)
 *
 * Names are never invented: the live names come from the shop-templates extract only, matched exactly (`liveMatches`).
 * A logo that names the live tenant's brand under another spelling (`aliasMatches`: Bvlgari / BULGARI, Boss / Hugo
 * Boss, Zegna / ERMENEGILDO) is kept: the bespoke logo is right, and better than the live sign, which would draw the
 * extract's spelling (or its typo, MASSIMU DUTTI).
 * Pure: the driver supplies the live names and the logo lookup.
 */
import type {ShopfrontIntent} from '../buildingRecipe/intent.ts';
import {signLogoFor} from '../buildingRecipe/signLogos.ts';
import {bespokeReasons, hintOfShopfront, slotOfShopfront, type FaceHint, type ShopfrontEdit} from './retailSlotMigrate.ts';

/** Tokens a shop name carries in one source and drops in another (Schaap en Citroen / SCHAAP CITROEN, Dolce & Gabbana). */
const FILLER = new Set(['EN', 'AND', 'THE', 'CO']);

/** A name as comparable tokens: capitals, accents folded, `&` and punctuation dropped, filler words dropped. */
export function nameKey(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().split(/\s+/).filter(t => t && !FILLER.has(t)).join(' ');
}

/** True when the sign names one of the live names exactly (as `nameKey`s). */
export const liveMatches = (sign: string, live: readonly string[]): boolean => live.some(n => nameKey(n) === nameKey(sign) && nameKey(sign) !== '');

/**
 * One brand, several spellings (as `nameKey`s): a house's own spelling, a line name, a short name, and spellings the
 * shop-templates extract carries (its typos included). The first is the group's name.
 */
export const BRAND_ALIASES: readonly (readonly string[])[] = [
  ['BVLGARI', 'BULGARI'],
  ['ZEGNA', 'ERMENEGILDO ZEGNA', 'ERMENEGILDO'],
  ['HUGO BOSS', 'BOSS', 'HUGO'],
  ['MASSIMO DUTTI', 'MASSIMU DUTTI'],
  ['VAN CLEEF ARPELS', 'VAN CLEEF'],
];

const canonicalKey = (s: string): string => { const k = nameKey(s); return BRAND_ALIASES.find(g => g.includes(k))?.[0] ?? k; };

/** `inner` occurs in `outer` as a run of whole tokens. */
const containsTokens = (outer: string, inner: string): boolean => (` ${outer} `).includes(` ${inner} `);

/**
 * True when the sign names one of the live names' brand under another spelling: the same alias group
 * (`BRAND_ALIASES`), or one name a run of whole tokens of the other (VAN CLEEF in VAN CLEEF ARPELS, BOSS in HUGO BOSS),
 * that run at least 4 letters long. Case, accents, `&` and filler words are ignored (`nameKey`).
 */
export function aliasMatches(sign: string, live: readonly string[]): boolean {
  const s = canonicalKey(sign);
  if (!s) return false;
  return live.some(n => {
    const l = canonicalKey(n);
    if (!l) return false;
    if (l === s) return true;
    const [short, long] = l.length <= s.length ? [l, s] : [s, l];
    return short.replace(/ /g, '').length >= 4 && containsTokens(long, short);
  });
}

/** The reason a logo of the live tenant's brand, under another spelling, is kept. */
export const ALIAS_KEEP = 'same brand as live tenant (alias); bespoke logo kept';

/** The photo shows the shop closed for works or empty: a hoarding over the ground floor, empty windows, a to-let board. */
export const TEMPORARY_FRONT = /\bhoarding\b|\bempty windows?\b|\bto-let\b/i;

export type BespokeAction =
  | {kind: 'retail-slot'; why: string}
  /** Left exactly as it is; the reason is the record. */
  | {kind: 'keep'; why: string};

export interface BespokeDecision {
  pandId: string; address?: string; where: string; reasons: string[]; action: BespokeAction;
  /** The live names the decision read (empty: none on record). */
  live: string[];
  /** What the photo read of a front handed to the live layer (`retail-slot`): kept, as the retail-slot migration keeps its hints. */
  hint?: FaceHint;
}

/**
 * One bespoke front's action. `groundFront`: the house carries a historic ground front; `live`: the named live tenants
 * on its pand (empty when none is on record).
 */
export function decideBespoke(sf: Partial<ShopfrontIntent>, groundFront: boolean, live: readonly string[], logo: (text: string) => unknown = signLogoFor): BespokeAction {
  // An arched head is no bar since 2026-12-18: the slot keeps it (retailSlot.ts `retailFanlight`); a rigid canopy or a two-storey shop with one is.
  const slotable = !(sf.head && (sf.awning?.style === 'rigid' || sf.storeys === 2)) && !groundFront && !sf.bespoke;
  const temporary = sf.evidence ? TEMPORARY_FRONT.exec(sf.evidence)?.[0] : undefined;
  if (temporary && slotable) {
    return live.length ? {kind: 'retail-slot', why: `temporary front on the photo (${temporary}); live ${live.join(' / ')}`}
      : {kind: 'keep', why: `temporary front on the photo (${temporary}) and no named live tenant: the live layer would draw a vacant front`};
  }
  const text = sf.sign && typeof sf.sign === 'object' ? sf.sign.text : undefined;
  if (text && logo(text) && live.length && !liveMatches(text, live)) {
    if (aliasMatches(text, live)) return {kind: 'keep', why: `logo ${text}: ${ALIAS_KEEP} (${live.join(' / ')})`};
    if (slotable) return {kind: 'retail-slot', why: `logo ${text} is not the live tenant (${live.join(' / ')})`};
    return {kind: 'keep', why: `logo ${text} is not the live tenant (${live.join(' / ')}), but a slot cannot express the front`};
  }
  return {kind: 'keep', why: !slotable ? 'a slot cannot express the front (historic ground front, bespoke display, or an arched head under a canopy or over two storeys)' : text && logo(text) ? (live.length ? `logo ${text} is the live tenant` : `logo ${text}, no named live record`) : 'measured display, no stale logo'};
}

export interface BespokeResult { intent: any; decisions: BespokeDecision[]; edits: ShopfrontEdit[] }

/**
 * Apply the bespoke-slot actions to a face intent (a deep copy). `liveFor(pandId)`: the named live tenants of a pand.
 * Only `retail-slot` fronts are edited; every other front is recorded and left as it is. `keeps`: fronts the driver
 * holds back (keyed `<pandId>/<where>`), with the reason (a slot that broke a gate).
 */
export function applyBespokeSlots(input: any, liveFor: (pandId: string) => string[], logo: (text: string) => unknown = signLogoFor, keeps: Readonly<Record<string, string>> = {}): BespokeResult {
  const intent = structuredClone(input), decisions: BespokeDecision[] = [], edits: ShopfrontEdit[] = [];
  const hasGroundFront = (h: any) => !!(h.design?.fronts?.some((f: any) => f.groundFront) || h.overrides?.fronts?.some((f: any) => f?.groundFront)
    || (h.type?.ground && typeof h.type.ground === 'object' && 'groundFront' in h.type.ground) || h.type?.modules?.some((m: any) => m.ground && typeof m.ground === 'object' && 'groundFront' in m.ground));
  for (const h of intent.houses ?? []) {
    const gf = hasGroundFront(h), live = liveFor(h.pandId);
    const holders: {obj: any; where: string}[] = [];
    (h.design?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `design.fronts[${i}]`}); });
    (h.overrides?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `overrides.fronts[${i}]`}); });
    if (h.type?.ground && typeof h.type.ground === 'object' && h.type.ground.shopfront) holders.push({obj: h.type.ground, where: 'type.ground'});
    (h.type?.modules ?? []).forEach((m: any, i: number) => { if (m.ground && typeof m.ground === 'object' && m.ground.shopfront) holders.push({obj: m.ground, where: `type.modules[${i}].ground`}); });
    for (const {obj, where} of holders) {
      const sf = obj.shopfront as Partial<ShopfrontIntent>;
      const reasons = bespokeReasons(sf, gf, logo);
      if (!reasons.length) continue;
      const held = keeps[`${h.pandId}/${where}`];
      const action: BespokeAction = held ? {kind: 'keep', why: held} : decideBespoke(sf, gf, live, logo);
      const at = {pandId: h.pandId, ...(h.address ? {address: h.address} : {}), where};
      decisions.push({...at, reasons, action, live: [...live], ...(action.kind === 'retail-slot' ? {hint: hintOfShopfront(sf, at)} : {})});
      if (action.kind !== 'retail-slot') continue;
      const full = slotOfShopfront(sf), {paint: _paint, ...unpainted} = full, slot = TEMPORARY_FRONT.test(sf.evidence ?? '') ? unpainted : full;
      edits.push({shopfront: sf, key: 'retailSlot', value: slot, ownKey: {paint: 'colour'}});
      const out: any = {};
      for (const [k, v] of Object.entries(obj)) if (k === 'shopfront') out.retailSlot = slot; else out[k] = v;
      for (const k of Object.keys(obj)) delete obj[k];
      Object.assign(obj, out);
    }
  }
  return {intent, decisions, edits};
}
