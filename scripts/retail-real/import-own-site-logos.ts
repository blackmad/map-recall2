/**
 * Logos of local chains, taken from the chains' own sites (blackmad/map-recall2-screenshots, branch chain-logos-20261222:
 * a file per chain and sources.json). Writes each as data/retail-ground/chain-logos/<key>.png with its provenance, adds the
 * chains chains-counted.json does not have, and the boards the white ones need; build-chain-logos.ts then packs them.
 *   node --import tsx scripts/retail-real/import-own-site-logos.ts <dir>   (then build-chain-logos.ts --publish --incremental)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = process.argv[2], D = 'data/retail-ground';
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(f, 'utf8')) as T;
const sources = read<Record<string, { url: string; page: string; note?: string }>>(path.join(dir, 'sources.json'));
/** Not a sign: a symbol alone, or an anniversary logo. These keep the name in letters. */
const LEAVE = new Set(['adidas', 'lululemon', 'pazzi', 'joe-and-the-juice', 'schoonenberg', 'pizza-beppe']);
/** Chains the count did not have: the name, the template its shops have in the extract, its Wikidata item's kind of shop, other spellings. */
const NEW: Record<string, [name: string, template: string, kind: string, names?: string[]]> = {
  'abn-amro': ['ABN AMRO', 'office', 'bank'], 'asn-bank': ['ASN Bank', 'office', 'bank'], rabobank: ['Rabobank', 'office', 'bank'], shurgard: ['Shurgard', 'office', 'storage_rental', ['Shurgard Self Storage']],
  autotaalglas: ['Autotaalglas', 'garage', 'car_repair'], carglass: ['Carglass', 'garage', 'car_repair'], 'kwik-fit': ['Kwik Fit', 'garage', 'car_repair', ['KwikFit']],
  'basic-fit': ['Basic-Fit', 'fitness', 'fitness_centre', ['Basic Fit']], plts: ['PLTS', 'fitness', 'fitness_centre'], sportcity: ['SportCity', 'fitness', 'fitness_centre'],
  bershka: ['Bershka', 'boutique', 'clothes'], cos: ['COS', 'boutique', 'clothes'], diesel: ['Diesel', 'boutique', 'clothes'], 'ms-mode': ['MS Mode', 'boutique', 'clothes'], 'pull-and-bear': ['Pull & Bear', 'boutique', 'clothes'],
  stradivarius: ['Stradivarius', 'boutique', 'clothes'], 'tommy-hilfiger': ['Tommy Hilfiger', 'boutique', 'clothes'], 'urban-outfitters': ['Urban Outfitters', 'boutique', 'clothes'],
  calzedonia: ['Calzedonia', 'lingerie', 'clothes'], livera: ['Livera', 'lingerie', 'clothes'], ecco: ['ECCO', 'shoeShop', 'shoes'], coolblue: ['Coolblue', 'appliance', 'electronics'],
  'cannibale-royale': ['Cannibale Royale', 'eatery', 'restaurant', ['Cannibale Royale du Nord', 'Cannibale Royale Lange Niezel']], gauchos: ['Gauchos', 'steakhouse', 'restaurant'], takumi: ['Takumi', 'japanese', 'restaurant', ['Takumi Ramen']], chatime: ['Chatime', 'coffeeBar', 'cafe'],
  'd-reizen': ['D-reizen', 'travelAgency', 'travel_agency', ['D Reizen']], tui: ['TUI', 'travelAgency', 'travel_agency'], 'tours-and-tickets': ['Tours & Tickets', 'travelAgency', 'travel_agency'],
  'saint-jean': ['Saint-Jean', 'bakery', 'bakery', ['Saint Jean']], sundays: ["Sunday's", 'beautySalon', 'beauty'], swapfiets: ['Swapfiets', 'bike', 'bicycle'], warmteservice: ['Warmteservice', 'hardware', 'trade'],
};
/** The template of chains the count has under a kind that no longer says what their shops are. */
const TEMPLATE: Record<string, string> = { bagelboy: 'takeaway', burgerbar: 'steakhouse', burgermeester: 'steakhouse', 'de-japanner': 'eatery', geldmaat: 'exchange', goudwisselkantoor: 'exchange', maoz: 'takeaway', 'mr-sushi': 'japanese', 'poke-perfect': 'eatery', printerette: 'copyShop',
  'screaming-beans': 'coffeeBar', sushito: 'japanese', 'the-lebanese-sajeria': 'eatery', 'the-seafood-bar': 'eatery', 'we-are-labels': 'boutique' };
/** Boards for logos drawn in white; the others sit on white, or on the logo's own plate. */
const BOARD: Record<string, string> = { '30ml': '#1d1d1b', autotaalglas: '#123a6b', burgerbar: '#1d1d1b', 'cannibale-royale': '#1d1d1b', 'de-japanner': '#1d1d1b', 'doppio-espresso': '#3a2a22', 'maxi-zoo': '#1d1d1b', menspire: '#1d1d1b', 'mr-sushi': '#1d1d1b', chatime: '#4a2f7a',
  'old-amsterdam-cheese-store': '#1f1c1a', sportcity: '#1d1d1b', 'technische-unie': '#1d1d1b', 'the-breakfast-club': '#1d1d1b', warmteservice: '#1d1d1b', yoyo: '#1d1d1b', sushito: '#ffffff', shurgard: '#cf0a2c', 'the-color': '#ffffff', 'the-seafood-bar': '#ffffff', printerette: '#ffffff', kaldi: '#ffffff', 'the-lebanese-sajeria': '#ffffff', diesel: '#d5001c', 'd-reizen': '#ff7a00' };

type Counted = { key: string; name: string; n: number; wikidata: string; kinds: Record<string, number>; names: Record<string, number> };
const counted = read<Counted[]>(`${D}/chains-counted.json`), prov = read<Record<string, Record<string, unknown>>>(`${D}/chain-logos/provenance.json`), over = read<Record<string, Record<string, unknown>>>(`${D}/chain-overrides.json`);
const byKey = new Map(counted.map(c => [c.key, c])); let n = 0;
for (const f of fs.readdirSync(dir).sort()) {
  const key = f.replace(/\.\w+$/, ''), src = sources[key]; if (f.endsWith('.json') || !src || LEAVE.has(key)) continue;
  const file = path.join(dir, f), svg = f.endsWith('.svg'), m = await sharp(file).metadata();
  const drawn = svg ? sharp(file, { density: Math.max(10, Math.min(2400, 72 * 900 / Math.max(m.width!, m.height!))) }) : sharp(file);
  const inked = await sharp(await drawn.ensureAlpha().png().toBuffer()).trim({ threshold: 10 }).png().toBuffer();
  await sharp(inked).resize({ width: 960, height: 480, fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9 }).toFile(`${D}/chain-logos/${key}.png`);
  const add = NEW[key];
  if (add && !byKey.has(key)) { const c: Counted = { key, name: add[0], n: 3, wikidata: '', kinds: { [add[2]]: 3 }, names: { [add[0]]: 3, ...Object.fromEntries((add[3] ?? []).map(v => [v, 2])) } }; counted.push(c); byKey.set(key, c); }
  prov[key] = { name: byKey.get(key)!.name, pois: byKey.get(key)!.n, source: src.page, renderUrl: src.url, licence: 'Trademark of the chain', fetched: '2026-12-22', area: 9500 };
  const t = add?.[1] ?? TEMPLATE[key];
  if (t || BOARD[key]) over[key] = { ...over[key], ...(t ? { template: t } : {}), ...(BOARD[key] ? { fascia: BOARD[key], ...(BOARD[key] !== '#ffffff' ? { letters: '#ffffff' } : {}) } : {}) }; n++;
}
over.grapedistrict = { ...over.grapedistrict, frame: '#46525a' }; // was typed into the generated table
fs.writeFileSync(`${D}/chains-counted.json`, JSON.stringify(counted)); fs.writeFileSync(`${D}/chain-logos/provenance.json`, JSON.stringify(prov, null, 1) + '\n'); fs.writeFileSync(`${D}/chain-overrides.json`, JSON.stringify(over, null, 1) + '\n');
console.log(`${n} logos, ${counted.length} chains counted`);
