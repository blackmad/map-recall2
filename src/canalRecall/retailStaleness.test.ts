// Lane shop-tenant-data-20261211 (R6b): staleness score. `node --import tsx --test src/canalRecall/retailStaleness.test.ts`
// The two named regressions are David's notes 2d5109da (Flowers & Powers, De Clercqstraat 24-H, now Stacks Deli) and
// 9d0e94b4 (IJscuypje's old De Clercqstraat 30-H node; the shop moved to Da Costakade 30, Cheech & Chong's took 30).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isFsqRecent, looseSameName, markDuplicates, monthsBefore, parseGroundAddress, retiredLabel, sameBagBay, sameGroundAddress, scoreStaleness, shopStaleEnabled, shopStaleMode, successorWord, sureSuccessor, type Evidence, type StaleRow } from './retailStaleness.js';
import {
  cleanGemeentebladName,
  decodeXmlEntities,
  gemeentebladTags,
  isActiveGemeentebladStatus,
  isNegativeGemeentebladStatus,
  parseBedrijfLine,
  parseGemeentebladNoticeXml,
  parseGemeentebladSru,
  resolveGemeentebladNotices,
  type GemeentebladNotice,
} from './gemeentebladHoreca.js';

const TODAY = '2026-12-11';

test('ground-floor addresses', () => {
  const a = parseGroundAddress('De Clercqstraat', '24-H'), b = parseGroundAddress('De Clercqstraat 24H'), c = parseGroundAddress('de clercqstraat 24');
  assert.ok(a && b && c);
  assert.ok(sameGroundAddress(a, b) && sameGroundAddress(a, c));
  assert.equal(parseGroundAddress('De Clercqstraat 34-3')!.upper, true);
  assert.equal(parseGroundAddress('De Clercqstraat 30hs')!.upper, false);
  assert.equal(parseGroundAddress('Jan Pieter Heijestraat 119A')!.letter, 'A');
  assert.ok(!sameGroundAddress(parseGroundAddress('Jan Pieter Heijestraat 119A'), parseGroundAddress('Jan Pieter Heijestraat 119B')));
  assert.ok(sameGroundAddress(parseGroundAddress('Eerste Hugo de Grootstraat 2'), parseGroundAddress('1e Hugo de Grootstraat', '2')));
  assert.equal(parseGroundAddress('Kinkerstraat'), null);
  assert.ok(sameGroundAddress(parseGroundAddress('Le Smash, De Clercqstraat 34-H Amsterdam'.split(', ')[1]), parseGroundAddress('De Clercqstraat', '34')));
});

test('2d5109da Flowers & Powers: Overture puts Stacks Deli at 24H, FSQ saw it after the florist', () => {
  const near: Evidence[] = [
    { source: 'fsq', id: 'f1', name: 'flowers + powers', d: 11, addr: null, date: '2025-12-10', front: true },
    { source: 'overture', id: 'o1', name: 'Stacks Deli', d: 16, addr: 'De Clercqstraat 24H', conf: 0.96, via: ['meta', 'Overture'], front: true, tags: { shop: 'deli', name: 'Stacks Deli' } },
    { source: 'fsq', id: 'f2', name: 'Stacks Deli', d: 33, addr: null, date: '2026-10-12', front: true },
    { source: 'overture', id: 'o2', name: 'Mondzorgpraktijk De Gezonde Lach', d: 19, addr: 'De Clercqstraat 24', conf: 0.34, via: ['meta', 'Overture'], front: false },
  ];
  const s = scoreStaleness({ name: 'Flowers & Powers', street: 'De Clercqstraat', housenumber: '24-H', near }, TODAY);
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor?.name, 'Stacks Deli');
  // The florist's own 2025-12-10 sighting predates the deli's: it no longer offsets it.
  assert.ok(!s.signals.some(g => g.kind === 'fsqFresh'));
  // Without the dated sighting, Overture alone only asks for a check at most.
  assert.notEqual(scoreStaleness({ name: 'Flowers & Powers', street: 'De Clercqstraat', housenumber: '24-H', near: near.filter(e => e.id !== 'f2') }, TODAY).verdict, 'stale');
});

test('9d0e94b4 IJscuypje: another business at its address and the same chain listed round the corner', () => {
  const near: Evidence[] = [
    { source: 'fsq', id: 'c', name: "Cheech & Chong's 2e", d: 6, addr: 'De Clercqstraat 30hs', date: '2025-10-29', front: true, tags: { amenity: 'cafe', name: "Cheech & Chong's 2e" } },
    { source: 'fsq', id: 'i', name: 'IJscuypje', d: 21, addr: 'Da Costakade 30HS', date: '2026-07-13', front: true },
  ];
  const s = scoreStaleness({ name: 'IJscuypje', street: 'De Clercqstraat', housenumber: '30-H', chain: true, near }, TODAY);
  assert.deepEqual(s.signals.map(g => g.kind).sort(), ['moved', 'superseded']);
  // A chain branch reads stale on evidence about its own address.
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor?.id, 'c');
  // The branch at Da Costakade 30 is confirmed by the same record.
  const t = scoreStaleness({ name: 'IJscuypje', street: 'Da Costakade', housenumber: '30', chain: true, near }, TODAY);
  assert.equal(t.verdict, 'ok');
});

test('confirmations: a recent check_date, a valid licence, a panorama match', () => {
  const rival: Evidence = { source: 'fsq', id: 'r', name: 'Other', d: 5, addr: 'Kinkerstraat 10', date: '2025-07-01', front: true };
  const base: StaleRow = { name: 'Bakker Jan', street: 'Kinkerstraat', housenumber: '10', near: [rival] };
  assert.equal(scoreStaleness(base, TODAY).verdict, 'stale');
  assert.equal(scoreStaleness({ ...base, checkDate: '2025-09-01' }, TODAY).verdict, 'ok');
  assert.equal(scoreStaleness({ ...base, near: [rival, { source: 'read', id: 'p', name: 'Bakker Jan', d: 0, date: '2025-10-14', status: 'match', conf: 0.9 }] }, TODAY).verdict, 'ok');
  const lic: Evidence = { source: 'horeca', id: 'h', name: 'Bakker Jan', d: 3, addr: 'Kinkerstraat 10-H Amsterdam', date: '2025-08-01', end: '2030-01-01', status: 'Verleend' };
  assert.equal(scoreStaleness({ ...base, horeca: true, near: [rival, lic] }, TODAY).verdict, 'ok');
  // A rival on an upper floor or out of the shop trades never supersedes.
  assert.equal(scoreStaleness({ ...base, near: [{ ...rival, addr: 'Kinkerstraat 10-2' }] }, TODAY).verdict, 'ok');
  assert.equal(scoreStaleness({ ...base, near: [{ ...rival, front: false }] }, TODAY).verdict, 'ok');
});

test('closed records and no source', () => {
  const closed: Evidence = { source: 'fsqClosed', id: 'x', name: 'Bakker Jan', d: 4, addr: 'Kinkerstraat 10', date: '2025-02-01' };
  const s = scoreStaleness({ name: 'Bakker Jan', street: 'Kinkerstraat', housenumber: '10', near: [closed] }, TODAY);
  assert.ok(s.signals.some(g => g.kind === 'fsqClosed') && s.signals.some(g => g.kind === 'noSource'));
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor, undefined);
  // Checked in OSM after FSQ closed it: kept.
  assert.equal(scoreStaleness({ name: 'Bakker Jan', street: 'Kinkerstraat', housenumber: '10', checkDate: '2025-09-01', near: [closed] }, TODAY).verdict, 'ok');
});

test('duplicates: the weaker of two same-name rows', () => {
  const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]) * 1e5;
  const rows = [
    { name: 'Bakker Jan', at: [4.87, 52.37] as [number, number], score: { score: -2, verdict: 'ok' as const, signals: [{ kind: 'fsqFresh' as const, w: -2 }] } },
    { name: 'Bakker Jan', at: [4.8702, 52.37] as [number, number], score: { score: 1, verdict: 'ok' as const, signals: [{ kind: 'noSource' as const, w: 1 }] } },
  ];
  markDuplicates(rows, dist);
  assert.equal(rows[0].score.score, -2);
  assert.equal(rows[1].score.score, 3);
  assert.equal(rows[1].score.verdict, 'stale');
});

test('the flag is off by default', () => {
  // Default-on for the sure tier since 2026-12-11; `=0` turns every swap off, `=all` draws the review list too.
  assert.equal(shopStaleMode(''), 'sure');
  assert.equal(shopStaleMode('?shopStale=1'), 'sure');
  assert.equal(shopStaleMode('?shopStale=all'), 'all');
  assert.equal(shopStaleMode('?shopStale=0'), 'off');
  assert.equal(shopStaleMode(null, '0'), 'off');
  assert.equal(shopStaleEnabled('?shopStale=0'), false);
  assert.equal(shopStaleEnabled(''), true);
});

test('one business under two spellings is never its own successor', () => {
  assert.ok(looseSameName('Angus Steak House', 'Angus American Steakhouse'));
  assert.ok(looseSameName('Firma Stroop', 'Fa. Stroop Stroopwafels'));
  assert.ok(looseSameName('Attila Turkish Food', 'Atilla Turkish Food'));
  assert.ok(!looseSameName('Flowers & Powers', 'Stacks Deli'));
  assert.ok(!looseSameName('IJscuypje', "Cheech & Chong's 2e"));
  assert.ok(!looseSameName('Pizza Roma', 'Pizza Napoli'));
  assert.ok(!looseSameName('Thai Kitchen', 'Turkish Kitchen'));
});

test('spot-check fixes: Louf/Loof, a hotel address, a far record with the row address, a near record at the next number', () => {
  assert.ok(looseSameName('Louf - Oud West', 'Loof (bakkerij)'));
  const row: StaleRow = { name: 'Ciel Bleu', street: 'Ferdinand Bolstraat', housenumber: '333', near: ['Le Camelia', 'Yamazato', 'Sazanka'].map((n, i) => ({ source: 'fsq' as const, id: `h${i}`, name: n, d: 5, addr: 'Ferdinand Bolstraat 333', date: '2026-11-04', front: true })) };
  assert.equal(scoreStaleness(row, TODAY).verdict, 'ok');
  const near: Evidence[] = [
    { source: 'fsq', id: 'g', name: 'Gall & Gall Amstelveenseweg', d: 37, addr: 'Amstelveenseweg 95', date: '2026-06-13', front: true },
    { source: 'fsq', id: 'k', name: 'Warme bakkers Klopper & Stolk', d: 4, addr: 'Amstelveenseweg 93', date: '2026-11-13', front: true },
  ];
  const s = scoreStaleness({ name: 'Klopper and Stolk', street: 'Amstelveenseweg', housenumber: '95', near }, TODAY);
  assert.equal(s.verdict, 'ok');
  assert.ok(s.signals.some(g => g.kind === 'fsqFresh'));
});

test('a registered company name is never lettered as the successor', () => {
  const near: Evidence[] = [{ source: 'horeca', id: 'h', name: 'Geldersekade BV', d: 3, addr: 'Geldersekade 111-H Amsterdam', date: '2024-02-01', status: 'Verleend', end: '2029-01-01', tags: { amenity: 'restaurant', name: 'Geldersekade BV' } }];
  const s = scoreStaleness({ name: 'Los Pilones', street: 'Geldersekade', housenumber: '111-H', near }, TODAY);
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor, undefined);
});

test('?shopStale=1 swaps a row even when a compiled world cell already stamped it; off leaves it', async () => {
  const { setShopTemplates, decorateShopTemplate } = await import('./shopfronts.js');
  const id = 'NL.IMBAG.Pand.0363100012156758';
  setShopTemplates({ version: 1, templates: ['florist'], buildings: { [id]: [0, 4.8717, 52.371369, 'FLOWERS POWERS'] }, stale: { [id]: ['deli', 4.8717, 52.371369, 'STACKS DELI'] } });
  const baked = { type: 'Feature', geometry: null, properties: { id, shopTemplate: ['florist', 4.8717, 52.371369, 'FLOWERS POWERS'] } } as any;
  const g = globalThis as { __canalRecallShopStale?: boolean };
  try {
    g.__canalRecallShopStale = false;
    assert.deepEqual(decorateShopTemplate(baked).properties.shopTemplate, ['florist', 4.8717, 52.371369, 'FLOWERS POWERS']);
    g.__canalRecallShopStale = true;
    assert.deepEqual(decorateShopTemplate(baked).properties.shopTemplate, ['deli', 4.8717, 52.371369, 'STACKS DELI']);
  } finally { delete g.__canalRecallShopStale; setShopTemplates(null); }
});

test('a licence still in force is not outweighed by a newer neighbour at the same number (Roz, JPH 119, frames3)', () => {
  const near: Evidence[] = [
    { source: 'horeca', id: 'h1', name: 'Grillroom Shoarma "ROZ"', d: 1, addr: 'Jan Pieter Heijestraat 119-H Amsterdam', date: '2025-01-01', status: 'Verleend', front: true },
    { source: 'fsq', id: 'f1', name: 'Gebrouwen door Vrouwen BAR', d: 7, addr: 'Jan Pieter Heijestraat 119D', date: '2026-11-14', front: true },
  ];
  const s = scoreStaleness({ name: 'Roz', street: 'Jan Pieter Heijestraat', housenumber: '119', near }, TODAY);
  assert.ok(s.signals.some(g => g.kind === 'licenceValid'));
  assert.notEqual(s.verdict, 'stale');
});

test('successorWord keeps a name whole up to 18 letters (4c8f913e Jan Pieter IJsje), else signWord cuts it', () => {
  assert.equal(successorWord('Jan Pieter IJsje'), 'JAN PIETER IJSJE');
  assert.equal(successorWord("Cheech & Chong's 2e"), 'CHEECH CHONGS');
  assert.equal(successorWord("Coffeeshop Cheech & Chong's"), 'CHEECH CHONGS');
  assert.equal(successorWord('Stacks Deli'), 'STACKS DELI');
  assert.equal(successorWord("It's a Pleasure (partly read)"), 'ITS A PLEASURE');
  assert.equal(successorWord('Gebrouwen door Vrouwen BAR'), 'GEBROUWEN DOOR');
  // successor spot-check 2026-12-11: no word is cut mid-way, trade words go first.
  assert.equal(successorWord('Bierproeflokaal In de Wildeman'), 'WILDEMAN');
  assert.equal(successorWord('Maru Japanse Kitchen & Bar'), 'MARU');
  assert.equal(successorWord("L'antica Da Michele"), 'ANTICA DA MICHELE');
  assert.equal(successorWord('Café Restaurant Amice'), 'RESTAURANT AMICE');
});

test('a panorama read naming another business is the successor; the coffeeshop register types a "coffee shop" (9d0e94b4)', () => {
  const base: Evidence[] = [
    { source: 'overture', id: 'o1', name: "Second Cheech and Chong's", d: 2, addr: 'De Clercqstraat 30', conf: 0.99, via: ['meta', 'BrightQuery', 'Overture'], status: 'open', front: true, tags: { amenity: 'cafe', name: "Second Cheech and Chong's" } },
    { source: 'fsq', id: 'f1', name: "Cheech & Chong's 2e", d: 7, addr: 'De Clercqstraat 30hs', date: '2025-10-29', front: true, tags: { amenity: 'cafe', name: "Cheech & Chong's 2e" } },
  ];
  const row = (near: Evidence[]): StaleRow => ({ name: 'IJscuypje', street: 'De Clercqstraat', housenumber: '30-H', chain: true, near });
  // FSQ and Overture alone: a café.
  assert.equal(scoreStaleness(row(base), TODAY).successor?.tags?.amenity, 'cafe');
  assert.equal(scoreStaleness(row(base), TODAY).successor?.tags?.shop, undefined);
  // A licensed coffeeshop at the address types it.
  const reg: Evidence = { source: 'horeca', id: 'h1', name: 'Coffeeshop X', d: 3, addr: 'De Clercqstraat 30-H Amsterdam', date: '2024-01-01', end: '2027-01-01', status: 'Verleend', front: true, tags: { shop: 'cannabis', name: 'Coffeeshop X' } };
  assert.equal(scoreStaleness(row([...base, reg]), TODAY).successor?.tags?.shop, 'cannabis');
  // An ended licence does not.
  assert.equal(scoreStaleness(row([...base, { ...reg, end: '2025-01-01' }]), TODAY).successor?.tags?.shop, undefined);
  // The panorama read wins, and is the name lettered.
  const rd: Evidence = { source: 'read', id: 'p', name: "Coffeeshop Cheech & Chong's", d: 0, date: '2025-07-03', status: 'other', conf: 0.95, tags: { shop: 'cannabis', name: "Coffeeshop Cheech & Chong's" } };
  const s = scoreStaleness(row([...base, rd]), TODAY);
  assert.equal(s.successor?.source, 'read');
  assert.equal(s.successor?.tags?.shop, 'cannabis');
  assert.equal(s.verdict, 'stale');
});

test('retiredLabel: the old name label near a retired front goes; others stay (2d5109da)', () => {
  const gone: Array<[number, number, string]> = [[4.8717, 52.371369, 'FLOWERS POWERS']];
  assert.ok(retiredLabel('Flowers & Powers', [4.87172, 52.37138], gone));
  assert.ok(!retiredLabel('Mook pancakes', [4.87172, 52.37138], gone));
  assert.ok(!retiredLabel('Flowers & Powers', [4.88, 52.37138], gone));
});

test('withoutStaleLabels is the same array with the flag off', async () => {
  const { setShopTemplates, withoutStaleLabels } = await import('./shopfronts.js');
  const id = 'NL.IMBAG.Pand.0363100012156758';
  setShopTemplates({ version: 1, templates: ['florist'], buildings: { [id]: [0, 4.8717, 52.371369, 'FLOWERS POWERS'] }, stale: { [id]: ['deli', 4.8717, 52.371369, 'STACKS DELI'] } } as any);
  const pois = [{ text: 'Flowers & Powers', lngLat: [4.87172, 52.37138] as [number, number] }, { text: 'Mook pancakes', lngLat: [4.8713, 52.3712] as [number, number] }];
  const g = globalThis as { __canalRecallShopStale?: boolean };
  try {
    g.__canalRecallShopStale = false;
    assert.equal(withoutStaleLabels(pois), pois);
    g.__canalRecallShopStale = true;
    assert.deepEqual(withoutStaleLabels(pois).map(p => p.text), ['Mook pancakes']);
  } finally { delete g.__canalRecallShopStale; setShopTemplates(null); }
});

test('boardWord: a fixed-word look (GELATO) letters a successor\'s own word only when asked (4c8f913e)', async () => {
  const { boardWord, TEMPLATE_LOOKS } = await import('./retailTemplates.js');
  assert.equal(boardWord(TEMPLATE_LOOKS.gelato, 'JAN PIETER IJSJE'), 'GELATO');
  assert.equal(boardWord(TEMPLATE_LOOKS.gelato, 'JAN PIETER IJSJE', true), 'JAN PIETER IJSJE');
  assert.equal(boardWord(TEMPLATE_LOOKS.gelato, undefined, true), 'GELATO');
  assert.equal(boardWord(TEMPLATE_LOOKS.coffeeshop, 'CHEECH CHONGS'), 'CHEECH CHONGS');
});

test('the decorator marks a successor row ownWord only with the flag on', async () => {
  const { setShopTemplates, decorateShopTemplate } = await import('./shopfronts.js');
  const id = 'NL.IMBAG.Pand.0363100012161535';
  setShopTemplates({ version: 1, templates: ['boutique'], buildings: { [id]: [0, 4.864167, 52.362715] }, stale: { [id]: ['gelato', 4.864167, 52.362715, 'JAN PIETER IJSJE'] } } as any);
  const f = { type: 'Feature', geometry: null, properties: { id } } as any;
  const g = globalThis as { __canalRecallShopStale?: boolean };
  try {
    g.__canalRecallShopStale = false;
    assert.equal(decorateShopTemplate(f).properties.shopOwnWord, undefined);
    g.__canalRecallShopStale = true;
    const p = decorateShopTemplate(f).properties;
    assert.equal(p.shopOwnWord, 1);
    assert.deepEqual(p.shopTemplate, ['gelato', 4.864167, 52.362715, 'JAN PIETER IJSJE']);
  } finally { delete g.__canalRecallShopStale; setShopTemplates(null); }
});

test('successor spot-check 2026-12-11: 18 and 18A are two fronts; an old licence is the old operator; FSQ types a licence', () => {
  // Property Of... (Utrechtsestraat 18A) is still there; Pita Queen is at 18.
  const pita: Evidence = { source: 'horeca', id: 'h', name: 'Pita Queen', d: 6, addr: 'Utrechtsestraat 18 Amsterdam', date: '2024-02-01', end: '2027-02-01', status: 'Verleend', front: true, tags: { amenity: 'cafe', name: 'Pita Queen' } };
  assert.notEqual(scoreStaleness({ name: 'Property Of...', street: 'Utrechtsestraat', housenumber: '18A', near: [pita] }, TODAY).verdict, 'stale');
  const bb = scoreStaleness({ name: 'Bar Bitterbal', street: 'Utrechtsestraat', housenumber: '18', near: [pita, { source: 'fsq', id: 'f', name: 'Pita Queen', d: 4, date: '2025-11-01', front: true, tags: { amenity: 'fast_food', name: 'Pita Queen' } }] }, TODAY);
  assert.equal(bb.successor?.name, 'Pita Queen');
  assert.equal(bb.successor?.tags?.amenity, 'fast_food');
  // Café 't Helletje: its operator's 2009 licence is not a successor.
  const old: Evidence = { source: 'horeca', id: 'o', name: 'Pieter Kors Cafébedrijf', d: 3, addr: 'Stationsweg 13 Weesp', date: '2009-12-28', status: 'Verleend', front: true, tags: { amenity: 'bar', name: 'Pieter Kors Cafébedrijf' } };
  assert.ok(!scoreStaleness({ name: "Café 't Helletje", street: 'Stationsweg', housenumber: '13', near: [old] }, TODAY).signals.some(g => g.kind === 'superseded'));
});

test('the default tier: a read, a recent licence at the same lettered address, or FSQ backed by Overture there', async () => {
  const lic = (date: string, addr: string): Evidence => ({ source: 'horeca', id: 'h', name: 'Pita Queen', d: 3, addr, date, end: '2028-01-01', status: 'Verleend', front: true, tags: { amenity: 'fast_food', name: 'Pita Queen' } });
  const row = (near: Evidence[], hn = '18'): StaleRow => ({ name: 'Bar Bitterbal', street: 'Utrechtsestraat', housenumber: hn, near });
  const sure = (r: StaleRow) => sureSuccessor(r, scoreStaleness(r, TODAY));
  assert.equal(sure(row([lic('2024-02-01', 'Utrechtsestraat 18 Amsterdam')])), true);
  assert.equal(sure(row([lic('2024-02-01', 'Utrechtsestraat 18-H Amsterdam')])), true, 'H is the ground floor, not a letter');
  assert.equal(sure(row([lic('2024-02-01', 'Utrechtsestraat 18B Amsterdam')])), false, '18B is another front');
  assert.equal(sure(row([lic('2021-05-01', 'Utrechtsestraat 18 Amsterdam')])), false, 'licence before 2022');
  const fsq: Evidence = { source: 'fsq', id: 'f', name: 'Pita Queen', d: 4, addr: null, date: '2025-11-01', front: true, tags: { amenity: 'fast_food', name: 'Pita Queen' } };
  assert.equal(sure(row([fsq])), false, 'FSQ alone');
  assert.equal(sure(row([fsq, { source: 'overture', id: 'o', name: 'Pita Queen', d: 5, addr: 'Utrechtsestraat 18', conf: 0.95, via: ['meta'], status: 'open', front: true }])), true);
  // Cheech & Chong's rests on a panorama read.
  const rd: Evidence = { source: 'read', id: 'p', name: "Coffeeshop Cheech & Chong's", d: 0, date: '2025-07-03', status: 'other', conf: 0.95, tags: { shop: 'cannabis', name: "Coffeeshop Cheech & Chong's" } };
  assert.equal(sure({ name: 'IJscuypje', street: 'De Clercqstraat', housenumber: '30-H', chain: true, near: [rd] }), true);
  // The decorator: the sure tier by default, everything under all, nothing under 0.
  const { setShopTemplates, decorateShopTemplate } = await import('./shopfronts.js');
  const a = 'NL.IMBAG.Pand.1', b = 'NL.IMBAG.Pand.2';
  setShopTemplates({ version: 1, templates: ['florist'], buildings: { [a]: [0, 4.87, 52.37, 'OLD A'], [b]: [0, 4.88, 52.37, 'OLD B'] }, stale: { [a]: ['deli', 4.87, 52.37, 'NEW A'], [b]: ['deli', 4.88, 52.37, 'NEW B'] }, staleSure: [a] } as any);
  const g = globalThis as { __canalRecallShopStale?: unknown };
  const word = (id: string) => (decorateShopTemplate({ type: 'Feature', geometry: null, properties: { id } } as any).properties.shopTemplate as unknown[])[3];
  try {
    g.__canalRecallShopStale = 'sure';
    assert.deepEqual([word(a), word(b)], ['NEW A', 'OLD B']);
    g.__canalRecallShopStale = 'all';
    assert.deepEqual([word(a), word(b)], ['NEW A', 'NEW B']);
    g.__canalRecallShopStale = 'off';
    assert.deepEqual([word(a), word(b)], ['OLD A', 'OLD B']);
  } finally { delete g.__canalRecallShopStale; setShopTemplates(null); }
});

test('Gemeenteblad (Nieuw) exploitatievergunning: Poyito supersedes Kinkerstraat 142-H, leaves 142A-H untouched, and outranks horeca/FSQ', () => {
  const poyito: Evidence = {
    source: 'gemeenteblad', id: 'gmb-2026-589761', name: 'Poyito', d: 4,
    addr: 'Kinkerstraat 142-H', date: '2026-12-18', status: 'Aanvraag', front: true,
    tags: { amenity: 'fast_food', name: 'Poyito' }, pands: ['0363100012237340'],
  };
  const takumi: StaleRow = {
    name: 'Takumi Ramen', street: 'Kinkerstraat', housenumber: '142-H',
    pand: 'NL.IMBAG.Pand.0363100012237340', edited: '2025-08-01', near: [poyito],
  };
  const s = scoreStaleness(takumi, '2026-12-20');
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor?.source, 'gemeenteblad');
  assert.equal(s.successor?.name, 'Poyito');
  assert.equal(sureSuccessor(takumi, s, '2026-12-20'), true);

  // Neighbouring bay 142A-H (different letter and BAG pand) is never touched.
  const meatBalls: StaleRow = {
    name: 'Meat Balls', street: 'Kinkerstraat', housenumber: '142A-H',
    pand: 'NL.IMBAG.Pand.0363100012236035', near: [poyito],
  };
  assert.equal(scoreStaleness(meatBalls, '2026-12-20').verdict, 'ok');

  // Withdrawn Gemeenteblad notice (Ingetrokken) does not supersede.
  const withdrawn = scoreStaleness({ ...takumi, near: [{ ...poyito, status: 'Ingetrokken' }] }, '2026-12-20');
  assert.equal(withdrawn.verdict, 'ok');

  // Active Gemeenteblad notice outranks an older horeca licence or FSQ record for the same bay.
  const olderHoreca: Evidence = {
    source: 'horeca', id: 'h1', name: 'Old Noodle Bar', d: 4,
    addr: 'Kinkerstraat 142-H', date: '2026-02-01', status: 'Verleend', front: true,
    tags: { amenity: 'restaurant', name: 'Old Noodle Bar' },
  };
  const ranked = scoreStaleness({ ...takumi, near: [olderHoreca, poyito] }, '2026-12-20');
  assert.equal(ranked.successor?.source, 'gemeenteblad');
  assert.equal(ranked.successor?.name, 'Poyito');

  // Same-name Gemeenteblad notice confirms the existing tenant.
  const confirmed = scoreStaleness({
    name: 'Poyito', street: 'Kinkerstraat', housenumber: '142-H',
    near: [poyito, { source: 'fsq', id: 'f0', name: 'Takumi Ramen', d: 4, addr: 'Kinkerstraat 142-H', date: '2026-05-01', front: true }],
  }, '2026-12-20');
  assert.equal(confirmed.verdict, 'ok');
  assert.ok(confirmed.signals.some(g => g.kind === 'gemeentebladValid'));
});

test('FSQ 18-month recency rule beats OSM at the same BAG unit; older FSQ does not', () => {
  assert.equal(monthsBefore('2026-12-20', 18), '2025-06-20');
  assert.equal(monthsBefore('2026-08-31', 6), '2026-02-28');
  assert.equal(isFsqRecent('2025-06-20', '2026-12-20'), true);
  assert.equal(isFsqRecent('2025-06-19', '2026-12-20'), false);

  const fsqFresh: Evidence = {
    source: 'fsq', id: 'f1', name: 'New Cafe', d: 3, addr: 'Overtoom 100',
    date: '2026-06-01', front: true, tags: { amenity: 'cafe', name: 'New Cafe' },
    pands: ['0363100012100001'], unitKey: 'overtoom|100|',
  };
  const row: StaleRow = {
    name: 'Old Shop', street: 'Overtoom', housenumber: '100',
    pand: 'NL.IMBAG.Pand.0363100012100001', unitKey: 'overtoom|100|',
    edited: '2024-03-01', near: [fsqFresh],
  };
  const s = scoreStaleness(row, '2026-12-20');
  assert.equal(s.verdict, 'stale');
  assert.equal(s.successor?.name, 'New Cafe');
  // Within 18 months + exact address + matching BAG bay -> sureSuccessor is true even without Overture.
  assert.equal(sureSuccessor(row, s, '2026-12-20'), true);

  // Older than 18 months (2025-06-19 vs 2026-12-20): does NOT beat OSM.
  const staleFsq = scoreStaleness({ ...row, near: [{ ...fsqFresh, date: '2025-06-19' }] }, '2026-12-20');
  assert.notEqual(staleFsq.verdict, 'stale');
  assert.equal(sureSuccessor(row, staleFsq, '2026-12-20'), false);

  // OSM checked AFTER the FSQ refresh still wins.
  const osmNewer = scoreStaleness({ ...row, checkDate: '2026-09-01' }, '2026-12-20');
  assert.equal(osmNewer.verdict, 'ok');
});

test('BAG unit decides the bay & simultaneous FSQ refreshes do not steal a neighbour (Dubble & Monks, Bilderdijkstraat 46)', () => {
  // Different BAG pand / unitKey blocks an FSQ rival even with identical street+number text.
  assert.equal(sameBagBay({ pand: 'NL.IMBAG.Pand.0363100012129802' }, { pands: ['0363100012129802'] }), true);
  assert.equal(sameBagBay({ pand: 'NL.IMBAG.Pand.0363100012129802' }, { pands: ['0363100012065764'] }), false);
  assert.equal(sameBagBay({ unitKey: 'bilderdijkstraat|46|' }, { unitKey: 'bilderdijkstraat|46|A' }), false);

  const rivalOtherBay: Evidence = {
    source: 'fsq', id: 'f2', name: 'Dubble', d: 4, addr: 'Bilderdijkstraat 46',
    date: '2026-10-30', front: true, tags: { amenity: 'cafe', name: 'Dubble' },
    pands: ['0363100012065764'], unitKey: 'bilderdijkstraat|46|A',
  };
  const monksRow: StaleRow = {
    name: 'Monks Coffee Roasters', street: 'Bilderdijkstraat', housenumber: '46',
    pand: 'NL.IMBAG.Pand.0363100012129802', unitKey: 'bilderdijkstraat|46|',
    near: [rivalOtherBay],
  };
  assert.equal(scoreStaleness(monksRow, '2026-12-20').verdict, 'ok');

  // Even without distinct BAG units, two live neighbours refreshed 5 days apart in FSQ do not supersede each other.
  const monksFsq: Evidence = {
    source: 'fsq', id: 'm1', name: 'Monks Coffee Roasters', d: 2, addr: 'Bilderdijkstraat 46',
    date: '2026-10-25', front: true, tags: { amenity: 'cafe', name: 'Monks Coffee Roasters' },
  };
  const dubbleFsq: Evidence = {
    source: 'fsq', id: 'd1', name: 'Dubble', d: 4, addr: 'Bilderdijkstraat 46',
    date: '2026-10-30', front: true, tags: { amenity: 'cafe', name: 'Dubble' },
  };
  const coexisting = scoreStaleness({
    name: 'Monks Coffee Roasters', street: 'Bilderdijkstraat', housenumber: '46',
    near: [monksFsq, dubbleFsq],
  }, '2026-12-20');
  assert.equal(coexisting.verdict, 'ok');
  assert.equal(coexisting.successor, undefined);
});

const SAMPLE_GEMEENTEBLAD_SRU = `<?xml version="1.0" encoding="UTF-8"?>
<sru:searchRetrieveResponse xmlns:sru="http://docs.oasis-open.org/ns/search-ws/sruResponse" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:overheidwetgeving="http://standaarden.overheid.nl/wetgeving/" xmlns:gzd="http://standaarden.overheid.nl/sru">
  <sru:numberOfRecords>3</sru:numberOfRecords>
  <sru:records>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589761</dcterms:identifier>
          <dcterms:title>Aanvraag (Nieuw) exploitatievergunning horecabedrijf - Kinkerstraat 142-H in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
          <overheidwetgeving:locatiepunt>52.3665209512887 4.8691731183936</overheidwetgeving:locatiepunt>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589761/1/xml/gmb-2026-589761.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589861</dcterms:identifier>
          <dcterms:title>Besluit (Nieuw) exploitatievergunning horecabedrijf Verleend - Leidsekruisstraat 24 in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
          <overheidwetgeving:locatiepunt>52.3635506286699 4.88484352847294</overheidwetgeving:locatiepunt>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589861/1/xml/gmb-2026-589861.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
    <sru:record>
      <sru:recordData><gzd:gzd>
        <gzd:originalData><overheidwetgeving:meta>
          <dcterms:identifier>gmb-2026-589999</dcterms:identifier>
          <dcterms:title>Besluit (Nieuw) exploitatievergunning horecabedrijf Ingetrokken - Overtoom 10 in Amsterdam</dcterms:title>
          <dcterms:modified>2026-12-18</dcterms:modified>
        </overheidwetgeving:meta></gzd:originalData>
        <gzd:enrichedData>
          <gzd:itemUrl manifestation="xml">https://repository.overheid.nl/frbr/officielepublicaties/gmb/2026/gmb-2026-589999/1/xml/gmb-2026-589999.xml</gzd:itemUrl>
        </gzd:enrichedData>
      </gzd:gzd></sru:recordData>
    </sru:record>
  </sru:records>
</sru:searchRetrieveResponse>`;

test('parseGemeentebladSru extracts id, date, status, nieuw flag, xmlUrl, and [lng, lat]', () => {
  const res = parseGemeentebladSru(SAMPLE_GEMEENTEBLAD_SRU);
  assert.equal(res.total, 3);
  assert.equal(res.entries.length, 3);
  assert.equal(res.entries[0].id, 'gmb-2026-589761');
  assert.equal(res.entries[0].kind, 'aanvraag');
  assert.equal(res.entries[0].status, 'Aanvraag');
  assert.equal(res.entries[0].nieuw, true);
  assert.deepEqual(res.entries[0].at, [4.869173, 52.366521]);

  assert.equal(res.entries[1].kind, 'besluit');
  assert.equal(res.entries[1].status, 'Verleend');

  assert.equal(res.entries[2].kind, 'besluit');
  assert.equal(res.entries[2].status, 'Ingetrokken');
  assert.equal(res.entries[2].at, null);
  assert.equal(isActiveGemeentebladStatus(res.entries[0].status), true);
  assert.equal(isActiveGemeentebladStatus(res.entries[1].status), true);
  assert.equal(isNegativeGemeentebladStatus(res.entries[2].status), true);
});

test('parseBedrijfLine handles standard, empty postcode, empty city, and hyphenated business names', () => {
  assert.deepEqual(
    parseBedrijfLine('Aanvraag (Nieuw) exploitatievergunning voor bedrijf Poyito - Kinkerstraat 142-H - 1053EG - Amsterdam'),
    { rawName: 'Poyito', address: 'Kinkerstraat 142-H', postcode: '1053EG', city: 'Amsterdam' },
  );
  assert.deepEqual(
    parseBedrijfLine('Besluit (Nieuw) exploitatievergunning voor bedrijf Marktbar Amstel 1 - Waterlooplein 14 - - AMSTERDAM'),
    { rawName: 'Marktbar Amstel 1', address: 'Waterlooplein 14', postcode: '', city: 'AMSTERDAM' },
  );
  assert.deepEqual(
    parseBedrijfLine('Aanvraag (Nieuw) exploitatievergunning voor bedrijf The Ballpark Boat House B.V. - Ossenmarkt 12a - 1381LX - '),
    { rawName: 'The Ballpark Boat House B.V.', address: 'Ossenmarkt 12a', postcode: '1381LX', city: '' },
  );
  assert.deepEqual(
    parseBedrijfLine('Besluit (Nieuw) exploitatievergunning voor bedrijf Bar - Bistro De Kroeg - Overtoom 455-H - 1054KH - Amsterdam'),
    { rawName: 'Bar - Bistro De Kroeg', address: 'Overtoom 455-H', postcode: '1054KH', city: 'Amsterdam' },
  );
  assert.equal(parseBedrijfLine('Besluit (Verlenging) exploitatievergunning voor bedrijf Foo - Dam 1 - 1012JS - Amsterdam'), null);
});

test('cleanGemeentebladName strips trailing corporate operator suffix after slash', () => {
  assert.equal(cleanGemeentebladName('Starbucks (Amsterdam Zuid Station) / SSP Nederland B.V.'), 'Starbucks (Amsterdam Zuid Station)');
  assert.equal(cleanGemeentebladName('Novotel Nederland B.V.'), 'Novotel Nederland B.V.');
  assert.equal(cleanGemeentebladName('Poyito'), 'Poyito');
});

test('parseGemeentebladNoticeXml parses Poyito (Kinkerstraat 142-H) and XML entities', () => {
  const xml = `<officiele-publicatie><gemeenteblad>
    <kop><titel>Aanvraag (Nieuw) exploitatievergunning horecabedrijf - Kinkerstraat 142-H in Amsterdam</titel></kop>
    <zakelijke-mededeling><zakelijke-mededeling-tekst><tekst>
      <al>Stadsdeel: West</al>
      <al>Aanvraag (Nieuw) exploitatievergunning voor bedrijf Poyito - Kinkerstraat 142-H - 1053EG - Amsterdam</al>
      <al>Soort bedrijf: Alcoholvrij bedrijf - buiten Centrum</al>
      <al>Soort inrichting: Fastfood</al>
      <al>Kenmerk gemeente: Z/26/3286873</al>
    </tekst></zakelijke-mededeling-tekst></zakelijke-mededeling>
  </gemeenteblad></officiele-publicatie>`;
  const n = parseGemeentebladNoticeXml(xml, { id: 'gmb-2026-589761', date: '2026-12-18', at: [4.869173, 52.366521] });
  assert.ok(n);
  assert.equal(n.name, 'Poyito');
  assert.equal(n.address, 'Kinkerstraat 142-H');
  assert.equal(n.postcode, '1053EG');
  assert.equal(n.kind, 'aanvraag');
  assert.equal(n.status, 'Aanvraag');
  assert.equal(n.kenmerk, 'Z/26/3286873');
  assert.equal(n.front, true);
  assert.deepEqual(n.tags, { amenity: 'fast_food', name: 'Poyito' });

  assert.equal(decodeXmlEntities('Caf&eacute; &amp; Bar &#39;t IJ'), 'Caf&eacute; & Bar \'t IJ');
  assert.equal(gemeentebladTags('Alcohol verstrekkend bedrijf', 'Hotel (Horeca V)', 'Novotel').front, false);
  assert.equal(gemeentebladTags('Alcoholvrij bedrijf', 'buurtcentrum', 'Mensa Mensa').front, false);
  assert.deepEqual(gemeentebladTags('Alcoholvrij', 'IJssalon', 'Gelato').tags, { amenity: 'ice_cream', name: 'Gelato' });
  assert.deepEqual(gemeentebladTags('Coffeeshop', 'Coffeeshop', 'Boerejongens').tags, { shop: 'cannabis', name: 'Boerejongens' });
});

test('resolveGemeentebladNotices upgrades Aanvraag to Verleend and drops withdrawn applications', () => {
  const mk = (over: Partial<GemeentebladNotice>): GemeentebladNotice => ({
    id: 'gmb-1', date: '2026-10-01', kind: 'aanvraag', status: 'Aanvraag',
    name: 'Poyito', rawName: 'Poyito', address: 'Kinkerstraat 142-H', postcode: '1053EG', city: 'Amsterdam',
    kenmerk: 'Z/26/1', at: [4.869173, 52.366521], front: true, tags: { amenity: 'fast_food', name: 'Poyito' },
    ...over,
  });
  const resolved = resolveGemeentebladNotices([
    mk({ id: 'gmb-1', date: '2026-10-01', kind: 'aanvraag', status: 'Aanvraag', kenmerk: 'Z/26/1', at: [4.869173, 52.366521] }),
    mk({ id: 'gmb-2', date: '2026-11-15', kind: 'besluit', status: 'Verleend', kenmerk: 'Z/26/1', at: null }),
    mk({ id: 'gmb-3', date: '2026-10-10', name: 'Ghost Bar', address: 'Overtoom 10-H', kenmerk: 'Z/26/2' }),
    mk({ id: 'gmb-4', date: '2026-11-20', kind: 'besluit', status: 'Ingetrokken', name: 'Ghost Bar', address: 'Overtoom 10-H', kenmerk: 'Z/26/2' }),
    mk({ id: 'gmb-5', date: '2026-12-18', name: 'Koz Fresh Deli', address: 'Overtoom 455-H', kenmerk: 'Z/26/3' }),
  ]);
  assert.deepEqual(resolved.map(r => [r.id, r.name, r.status]), [
    ['gmb-5', 'Koz Fresh Deli', 'Aanvraag'],
    ['gmb-2', 'Poyito', 'Verleend'],
  ]);
  assert.deepEqual(resolved[1].at, [4.869173, 52.366521]);
});
