// Chains with their own fronts (lane retail-real-20261115): every chain with 3+ Amsterdam shop POIs, counted from the
// template Overpass answer by scripts/retail-real/fetch-chain-logos.ts and tabled by build-chain-logos.ts in
// retailChains.gen.ts (key, names, brand:wikidata, the shop type's template, fascia and letter colours). Round 6's ten
// chain templates (ah, jumbo, ...) keep theirs; every other chain draws its type's template (supermarket aisles, a
// fast-food counter, a clothes shop's mannequins) under its own board, logo and colours. The template extract carries
// the chain as the word '@<key>' (build-templates.ts), so its row format is unchanged. Pure.
import { RETAIL_CHAINS_GEN } from './retailChains.gen.js';
import type { RetailTemplate } from './retailTemplates.js';
import type { GoodsKind } from './retailGoods.js';

export type RetailChain = {
  name: string; word: string; wikidata?: string; names: string[]; template: RetailTemplate; fascia: string; letters: string; pois: number;
  /** Lane chain-logos2-20261120: the chain's own pui frame and awning colours (chain-overrides.json), drawn wherever the
   *  pand has no measured frame or awning of its own (Simon Meijssen's amber-glazed pilasters and brown awning). */
  frame?: string; awning?: string;
  /** Lane shopfront-feedback-20261123 (David: "Bever: sports clothes", "Samsonite: luggage"): the window goods kind the
   *  chain shows in place of its template's (chain-overrides.json `goods`), where the template draws goods at all. */
  goods?: GoodsKind;
};
export const RETAIL_CHAINS: Record<string, RetailChain> = RETAIL_CHAINS_GEN as Record<string, RetailChain>;
const byWikidata = new Map<string, string>(), byName = new Map<string, string>();
const normChainName = (v: string): string => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9&'. -]+/g, ' ').replace(/\s+/g, ' ').trim();
const prefixEntries: Array<{ norm: string; key: string }> = [];
for (const [k, c] of Object.entries(RETAIL_CHAINS)) {
  if (c.wikidata) byWikidata.set(c.wikidata, k);
  for (const n of c.names) {
    const low = n.trim().toLowerCase(), norm = normChainName(n);
    byName.set(low, k);
    if (norm && !byName.has(norm)) byName.set(norm, k);
    if (norm.length >= 4) prefixEntries.push({ norm, key: k });
  }
}
// Longest prefix first so "ekoplaza foodmarqt" matches before "ekoplaza", "intertoys xl" before "intertoys".
prefixEntries.sort((a, b) => b.norm.length - a.norm.length);
/** Prefix-safe major Dutch chains whose OSM nodes frequently carry a street/branch suffix (e.g. "Ekoplaza Waterlooplein",
 *  "Intertoys Bilderdijkstraat", "Ekoplaza Foodmarqt Bilderdijkstraat", "MediaMarkt Arena"). */
const PREFIX_MATCH_CHAINS: ReadonlySet<string> = new Set([
  'ekoplaza', 'ekoplaza-foodmarqt', 'intertoys', 'intertoys-xl', 'lidl', 'aldi', 'vomar', 'spar', 'spar-city',
  'dekamarkt', 'plus', 'holland-and-barrett', 'mediamarkt', 'praxis', 'praxis-city', 'gamma', 'karwei', 'blokker',
  'xenos', 'zeeman', 'wibra', 'flying-tiger-copenhagen', 'dille-and-kamille', 'rituals', 'specsavers', 'pearle',
  'hans-anders', 'eye-wish', 'vodafone', 'odido', 'kpn', 'burger-king', 'kfc', 'subway', 'new-york-pizza', 'domino-s',
  'starbucks', 'bagels-and-beans', 'vlaamsch-broodhuys', 'simon-levelt', 'bakker-bart', 'het-zwarte-fietsenplan',
]);
/** The chain an OSM node's tags name (brand:wikidata, exact brand/name/short_name, or known Dutch chain prefix with
 *  branch/location suffix), or null. */
export function chainForTags(tags: Record<string, string>): string | null {
  const id = tags['brand:wikidata']; if (id && byWikidata.has(id)) return byWikidata.get(id)!;
  const candidates = [tags.brand, tags.name, tags.short_name].filter((v): v is string => !!v && !!v.trim());
  for (const v of candidates) {
    const exact = byName.get(v.trim().toLowerCase()) ?? byName.get(normChainName(v));
    if (exact) return exact;
  }
  for (const v of candidates) {
    const norm = normChainName(v);
    for (const p of prefixEntries) {
      if (!PREFIX_MATCH_CHAINS.has(p.key)) continue;
      if (norm.startsWith(p.norm + ' ') || norm.startsWith(p.norm + '-')) return p.key;
    }
  }
  return null;
}
/** The chain key a staged template word names ('@lidl'), or null. */
export const chainOfWord = (word: string | undefined): string | null => (word && word.startsWith('@') ? word.slice(1) : null);
/** A pand unit's chain: its '@<key>', else the chain of the unit's own template whose name is exactly the unit's. */
export function unitChainKey(template: string, word: string | undefined): string | null {
  if (!word) return null;
  const key = chainOfWord(word);
  if (key) return RETAIL_CHAINS[key] ? key : null;
  const name = word.trim().toUpperCase();
  return Object.keys(RETAIL_CHAINS).find(k => RETAIL_CHAINS[k].template === template && RETAIL_CHAINS[k].word.toUpperCase() === name) ?? null;
}
/** Lane chain-logos-20261116 (David 2026-11-16, "BENU has specific branding we are missing"): chains that draw their own
 *  board, letters and logo under their type's template even where that template's real look has not won its blind
 *  (Benu's pands are apotheek fronts, which otherwise letter APOTHEEK), and even where that template is real-only
 *  (lane chain-logos2). Its goods still follow the template. */
export const CHAINS_OWN_FRONT: ReadonlySet<string> = new Set(['benu',
  // Lane chain-logos2-20261120 (David's Shopfronts notes of 2026-11-20, "find logo"): chains of a real-only type template
  // that has not won its blind (fast food, restaurant, optician, telecom, liquor, variety) drew no front at all; these
  // draw it under their own board and logo (round n's window, not the type's goods).
  'new-york-pizza', 'domino-s', 'subway', 'de-pizzabakkers', 'pearle', 'odido', 'grapedistrict', 'gamma', 'blokker',
  // Lane shopfront-feedback-20261123 (David's Shopfronts notes of 2026-11-23, "Logo?" x 24): the same, for every chain
  // he named whose logo was tabled but whose type template (fast food, restaurant, optician, telecom, variety, exchange,
  // Turkish bakery) has not won, so the board drew no logo or nothing at all.
  'praxis', 'praxis-city', 'burger-king', 'kfc', 'pets-place', 'taco-mundo', 'beter-horen', 'dille-and-kamille',
  'flying-tiger-copenhagen', 'pipoos', 'specsavers', 'wagamama', 'beter-bed', 'dunkin', 'mediamarkt', 'halal-fried-chicken',
  'intertoys', 'papa-john-s', 'vodafone', 'xenos', 'gwk-travelex', 'bakkerij-kara-firin',
  // Storefronts 2.0: complete 209/209 chain coverage on shopfronts.html and in-game.
  'pizza-beppe', 'the-breakfast-club', 'eye-wish', 'jysk', 'kpn', 'leen-bakker', 'loetje', 'rataplan', 'salsa-shop',
  'ace-and-tate', 'bouwmaat', 'kwantum', 'pontmeyer', 'technische-unie', 'wok-to-walk', 'hans-anders', 'karwei', 'makker',
  'wok-to-go', 'johnny-s-burger-company', 'kwalitaria', 'toolstation', 'keuken-kampioen', 'keukenconcurrent', 'kvik',
  'maxi-zoo', 'sanistunter', 'schoonenberg', 'smullers', 'tk-maxx', 'used-products', 'dirck-iii', 'eazie', 'grandoptical',
  'intertoys-xl', 'julia-s',
  // Lane shops-onesource-20261211: Het Zwarte Fietsenplan drew as a plain bike shop (the bike template has not won, so
  // the chain's colours never applied); four 2025 panoramas show dark capitals on a white fascia
  // (data/retail-ground/chain-board-receipts.json).
  'het-zwarte-fietsenplan',
  // Lane fb-shop-extent-20261213 (note 00147b04): ensure Ekoplaza & Ekoplaza Foodmarqt always draw their own chain front.
  'ekoplaza', 'ekoplaza-foodmarqt',
  // Logos from the chains' own sites (import-own-site-logos.ts, 2026-12-22): local chains that were lettered in plain type.
  'abn-amro', 'asn-bank', 'autotaalglas', 'bagelboy', 'basic-fit', 'bershka', 'burgerbar', 'burgermeester', 'calzedonia', 'cannibale-royale', 'carglass', 'chatime', 'coolblue', 'cos',
  'd-reizen', 'de-japanner', 'diesel', 'ecco', 'gauchos', 'geldmaat', 'gollem', 'goudwisselkantoor', 'hizi-hair', 'kinki', 'kwik-fit', 'livera', 'maoz', 'menspire', 'mr-sushi', 'ms-mode',
  'plts', 'poke-perfect', 'printerette', 'pull-and-bear', 'rabobank', 'saint-jean', 'screaming-beans', 'shurgard', 'sportcity', 'stradivarius', 'sundays', 'sushito', 'swapfiets', 'takumi',
  'the-color', 'the-lebanese-sajeria', 'the-seafood-bar', 'tommy-hilfiger', 'tours-and-tickets', 'tui', 'urban-outfitters', 'warmteservice', 'we-are-labels',
  'holland-and-barrett', 'joe-and-the-juice',
  // Round 4 rides (2026-12-22): colours known, but the hairdresser's, bike shop's and pharmacy's own look was drawn.
  'de-stadsfiets', 'pieter-bas', 'brainwash', 'service-apotheek']);
export const chainOwnFront = (key: string): boolean => CHAINS_OWN_FRONT.has(key);
