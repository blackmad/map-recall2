/**
 * The index of the shopfront gallery (public/canal-drive/shopfronts.html): a card per generic front and per chain, with
 * how many buildings use it now and one to ride to. The pictures come from the page itself (shopfront-thumbs-3d.ts),
 * which draws each front with the game's own code.
 *
 *   node --import tsx scripts/retail-ground/shopfront-gallery.ts [--index=public/canal-drive/shopfronts-data/index.json]
 */
import fs from 'node:fs';
import path from 'node:path';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const G = globalThis as { __canalRecallRetailReal?: boolean; __canalRecallRetailBrand?: boolean };
G.__canalRecallRetailReal = true; G.__canalRecallRetailBrand = true;
const { RETAIL_TEMPLATES, CHAIN_TEMPLATES, CHAIN_TYPE_TEMPLATES, REAL_ONLY_TEMPLATES, realAccepted, TEMPLATE_LOOKS } = await import('../../src/canalRecall/retailTemplates.ts');
const { listedKind } = await import('../../src/canalRecall/roomKit/shopSlot.ts');
const { chainLogo, TEMPLATE_CHAIN_LOGO, TEMPLATE_WORDMARK } = await import('../../src/canalRecall/retailChainLogos.ts');
const { RETAIL_CHAINS, chainOwnFront } = await import('../../src/canalRecall/retailChains.ts');
const { ACCEPTED_BRANDS } = await import('../../src/canalRecall/retailBrandStyles.ts');
const { buildShopfrontIndex } = await import('../../src/canalRecall/shopfrontIndex.ts');
type RetailTemplate = import('../../src/canalRecall/retailTemplates.ts').RetailTemplate;

const INDEX = arg('index') ?? 'public/canal-drive/shopfronts-data/index.json';
const PICTURES = 'https://raw.githubusercontent.com/blackmad/map-recall2-screenshots/main/ui/shopfronts/3d/';

// Real matched Amsterdam business names for generic templates (zero 'WINKEL' placeholders!)
const WORDS: Partial<Record<RetailTemplate, string>> = {
  brownBar: 'PAPENEILAND', bakery: 'VERHAGEN', doner: 'KEBAB HOUSE', books: 'KOOKBOEKHANDEL',
  greengrocer: 'SENER', bike: 'DAMSKO', coffeeshop: 'BLUEBIRD', toko: 'TOKO JOYCE',
  turkishBakery: 'FIRIN', nuts: 'NOTENBAR', waffle: 'VAN WONDEREN', pancake: 'PANCAKES',
  smartshop: 'KOKOPELLI', frites: 'VLEMINCKX', cheese: 'DE KAASKAMER', souvenir: 'HOLLAND HOUSE',
  tobacco: 'HAJÉNIUS', phone: 'GSM CENTER', gelato: 'MASSIMO', butcher: 'POUW',
  exchange: 'POTT CHANGE', tattoo: 'SALON SERPENT', snackbar: 'DE KROKET',
  hairdresser: 'HOFMAN KAPPERS', florist: 'FLEURMONDE', apotheek: 'DE RUYTER',
  eatery: 'PASTAI', takeaway: 'HET FRIETHUYS', boutique: 'ATELIER NOORD',
  salon: 'KAPPERSHUIS', minimarket: 'AVONDMARKT', beautySalon: 'STUDIO GLOW',
  jeweller: 'KENNETH', furnishing: 'HUIS & STIJL', laundry: 'SUPERVORM',
  fishmonger: 'MOLENAAR', gallery: 'GALERIE PRINS', famHoreca: 'DE KROON',
  famGoods: 'WINKEL', famServices: 'STUDIO WEST', famHealth: 'FYSIOWEST',
  famFood: 'OLIJCK', coffeeBar: 'TRAKTEREN', hotel: 'HOTEL PRINSEN',
  dentalClinic: 'TANDARTS JORDAAN', fitness: 'STUDIO KRACHT', homeShop: 'DE KASSTUGA',
  deli: 'CAULILS', wineShop: 'CHABROL', electronics: 'RADIO HOLI',
  hardware: 'GUNTERS & MEUSER', opticien: 'BRILLENHUIS', tailor: 'ATELIER GOUD',
  drugstore: 'OMNIA', secondHand: 'LAURA DOLS', sportsShop: 'SMIT CRUYFF',
  recordShop: 'CONCERTO', cocktailBar: 'VESPER', toyShop: 'SPEELGOEDHUIS',
  petShop: 'DIERENVRIEND', queerBar: 'PAMELA', stationery: 'VLIEGER',
  veterinary: 'DIERENKLINIEK', chocolatier: 'PUCCINI BOMBONI',
  lighting: 'ELECTRO WALST', appliance: 'WITGOEDHUIS',
  pizzeria: 'LA PERLA', japanese: 'FOU FOW', asian: 'NAM KEE',
  indian: 'KOH-I-NOOR', steakhouse: 'CASTELL', mexican: 'LOS PILONES',
  locksmith: 'SLEUTELKLUIS', estateAgent: 'MAKELAARDIJ', travelAgency: 'REISBURO',
  garage: 'AUTOBEDRIJF', copyShop: 'COPY CENTER', erotic: 'CONDOMERIE',
  office: 'ADVOCATEN', practice: 'HUISARTSEN',
  shoeShop: 'SCHOENEN', bags: 'TASSEN', kidsClothes: 'KINDERKLEDING', lingerie: 'LINGERIE', daycare: 'KINDEROPVANG',
  casino: 'CASINO', yoga: 'YOGA', vape: 'VAPE SHOP', carpet: 'TAPIJT', musicStore: 'MUZIEK',
};
const NAMES: Record<string, string> = {
  ah: 'Albert Heijn', hema: 'HEMA', febo: 'FEBO', sla: 'SLA', stach: 'Stach',
  moneyTransfer: 'Money transfer', gallgall: 'Gall & Gall', mcdonalds: "McDonald's",
  brownBar: 'Brown cafe', redLight: 'Red-light window', toko: 'Toko',
  turkishBakery: 'Turkish bakery', smartshop: 'Smartshop', coffeeshop: 'Coffeeshop',
  famGoods: 'Shop, trade unknown',
};

/** What a shop with a listed room is, in the words of the page (roomKit/listedRooms.ts). */
const ROOM_NAMES: Record<string, string> = {
  bistro: 'French, Dutch and fine dining', mezze: 'Middle Eastern, Greek and African', pizzeria: 'Italian and pizza', tapas: 'Spanish and Latin American', grill: 'steak and grill', burgerBar: 'burgers and chicken',
  brownBar: 'eating pub', coffeeBar: 'specialty coffee', synths: 'synthesizers', warung: 'Surinamese and Indonesian kitchen', cafe: 'lunch and sandwiches', menswear: "men's clothes", womenswear: "women's clothes", asian: 'Chinese, Thai and other Asian', housewares: 'gifts and home', bags: 'bags and accessories',
};

const dir = 'public/canal-drive/materials/retail-logos';
const extract = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8'));
const chainProv = JSON.parse(fs.readFileSync(path.join(dir, 'chain-provenance.json'), 'utf8')) as Record<string, { wikidata?: string; source?: string }>;
const tplProv = (JSON.parse(fs.readFileSync(path.join(dir, 'provenance.json'), 'utf8')) as { logos: Record<string, { page?: string }> }).logos;
const provByWikidata = new Map(Object.values(chainProv).filter(p => p.wikidata && p.source).map(p => [p.wikidata!, p.source!]));
const logoSource = (key: string, kind: 'chain' | 'template'): string | undefined => {
  if (kind === 'template') return (TEMPLATE_WORDMARK[key] ? chainProv[TEMPLATE_WORDMARK[key]]?.source : undefined) ?? tplProv[key]?.page ?? (chainLogo(TEMPLATE_CHAIN_LOGO[key] ?? '') ? chainProv[TEMPLATE_CHAIN_LOGO[key]]?.source : undefined);
  const c = RETAIL_CHAINS[key];
  return chainProv[key]?.source ?? (c?.wikidata ? provByWikidata.get(c.wikidata) : undefined);
};
const index = buildShopfrontIndex({
  extract, chainTemplates: CHAIN_TEMPLATES, chainTypeTemplates: CHAIN_TYPE_TEMPLATES, chains: RETAIL_CHAINS, names: NAMES, words: WORDS,
  brandAccepted: k => ACCEPTED_BRANDS.includes(k), logoSource, thumbBase: PICTURES,
  roomOf: (t, name) => listedKind(t, name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')),
  roomNames: ROOM_NAMES,
});
/** Whether the game draws the front at all: some types wait for a chain or for a verdict. */
const drawn = ({ kind, id, template }: { kind: string; id: string; template: string }): boolean => {
  const t = template as RetailTemplate, own = kind === 'chain' && !!RETAIL_CHAINS[id] && chainOwnFront(id);
  return (RETAIL_TEMPLATES as readonly string[]).includes(t) && !!TEMPLATE_LOOKS[t] && (!(REAL_ONLY_TEMPLATES as readonly string[]).includes(t) || realAccepted(t) || own);
};
const entries = index.map(e => (drawn(e) ? { ...e, drawn: true } : { ...e, drawn: false, thumb: null }));
fs.mkdirSync(path.dirname(INDEX), { recursive: true });
fs.writeFileSync(INDEX, JSON.stringify({ version: 1, source: extract.source, entries }, null, 1) + '\n');
console.log(`${entries.length} fronts in ${INDEX}, ${entries.filter(e => !e.drawn).length} not drawn by the game yet`);
